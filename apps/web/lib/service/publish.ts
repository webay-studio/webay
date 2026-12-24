// 공개: 저장본을 정적 파일로 만들어 published/<주소>/ 에 두고, <주소>.<루트도메인> 을 Vercel 에 붙인다.
// 주소 이름은 처음 공개할 때 한 번 차지한다(기록 저장소의 유일 제약). 다시 공개하면 같은 주소에 덮어쓴다.
// 공개 파일(HTML·사진 복사본)은 Store(파일)에, 주소·공개 시각은 Records(표)에 둔다.
import { createHash } from 'node:crypto';
import { getRecords, type Records, type SiteMeta } from './db';
import { isHosted, rootDomain } from './config';
import { prepareForPublish } from './academy/publicize';
import { attachSubdomain, type AttachResult } from './domains';
import { ApiError } from './errors';
import { subPageFiles } from './figcraft-pages';
import { referencedAssets } from './figcraft-upload';
import { mimeOf } from './files';
import { bestEffort, mapLimit, STORE_PARALLEL } from './parallel';
import { clearPublishMode, NEW_EDITOR_CODE, NEW_EDITOR_MESSAGE, publishedByFigcraft } from './publish-mode';
import { textOf, type Store } from './store/types';
import { keys, loadState, readMeta, safeRender } from './sites';
import { slugProblem } from './slug';

type Env = Record<string, string | undefined>;
type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

/** 공개가 끝난 뒤 청소에 쓰는 시간 상한 */
const CLEANUP_MS = 8_000;

const NOT_MINE = '이미 다른 사람이 쓰는 주소예요.';
const OTHER_SLUG = (slug: string) => `이미 정한 주소(${slug})가 있어요. 같은 주소로만 다시 공개할 수 있어요.`;

/** 주소를 쓸 수 있는지 미리 본다 (저장하지 않는다). */
// code: 화면이 나눠 보는 값. taken = 다른 사람이 이미 씀, bad = 쓸 수 없는 이름(형식·금지어·이미 정한 주소와 다름).
export type SlugCheck = { ok: true } | { ok: false; code: 'taken' | 'bad'; reason: string };

export async function checkSlug(records: Records, u: string, slug: string): Promise<SlugCheck> {
  const problem = slugProblem(slug);
  if (problem) return { ok: false, code: 'bad', reason: problem };
  const meta = await readMeta(records, u);
  if (meta.slug) return meta.slug === slug ? { ok: true } : { ok: false, code: 'bad', reason: OTHER_SLUG(meta.slug) };
  const owner = await records.slugOwner(slug);
  if (owner && owner !== u) return { ok: false, code: 'taken', reason: NOT_MINE };
  return { ok: true };
}

export interface PublishResult {
  slug: string;
  publishedAt: string;
  domain: string;
  mode: AttachResult['mode'];
}

/**
 * style.css 는 내용의 해시를 붙인 이름으로 바꿔 낸다. 같은 이름에 덮어쓰면, index.html 을 바꾸기 전에 실패했을 때
 * 예전 첫 화면이 새 모양표를 쓰게 되어 깨진다.
 */
function versionStyle(files: Record<string, string>): Record<string, string> {
  const css = files['style.css'];
  if (css === undefined) return files;
  const name = `style-${createHash('sha256').update(css).digest('hex').slice(0, 10)}.css`;
  return Object.fromEntries(
    Object.entries(files).map(([file, text]) =>
      file === 'style.css' ? [name, text] : [file, text.replaceAll('<link rel="stylesheet" href="style.css">', `<link rel="stylesheet" href="${name}">`)],
    ),
  );
}

/**
 * 지금 공개된 화면이 쓰는 모양표와 assets/ 사진. 다시 공개한 뒤에도 방문자는 잠시 직전 index.html(serve.ts 의 캐시)을
 * 볼 수 있어, 이것들은 이번 청소에서 한 번 더 남긴다. 첫 화면이 새 편집 화면의 것이면 모양표는 하위 페이지에서 찾는다.
 */
async function liveFiles(store: Store, slug: string): Promise<string[]> {
  const read = async (rel: string) => {
    const body = await store.get(keys.published(slug, rel));
    return body ? textOf(body) : '';
  };
  const styleOf = (html: string) => /href="(style(?:-[0-9a-f]+)?\.css)"/.exec(html)?.[1];
  const first = await read('index.html');
  let style = styleOf(first);
  if (!style) {
    const prefix = keys.publishedPrefix(slug);
    const [sub] = subPageFiles((await store.list(prefix)).map((key) => key.slice(prefix.length)));
    if (sub) style = styleOf(await read(sub));
  }
  return [...referencedAssets(first), ...(style ? [style] : [])];
}

/**
 * 저장본을 공개한다. 그리기 → 주소 차지 → 사진 → 모양표 → 하위 페이지 → 도메인 연결 → index.html → 기록 → 청소 순서.
 * index.html 을 마지막에 바꾸므로 중간에 실패해도 공개된 첫 화면은 그대로이고, 다시 누르면 된다.
 * 마지막 공개가 새 편집 화면이었으면 confirm 없이는 409 (예전 디자인으로 덮어쓰기 때문).
 */
export async function publishSite(store: Store, records: Records, u: string, slug: string, opts: { env?: Env; fetch?: FetchLike; confirm?: boolean; cleanupMs?: number } = {}): Promise<PublishResult> {
  const problem = slugProblem(slug);
  if (problem) throw new ApiError(400, problem);
  const meta: SiteMeta = await readMeta(records, u);
  if (meta.slug && meta.slug !== slug) throw new ApiError(400, OTHER_SLUG(meta.slug));

  // loadState 는 저장본·사진을 고쳐 쓸 수 있으므로 확인은 그 앞에서 한다
  if (!opts.confirm && (await publishedByFigcraft(store, u))) throw new ApiError(409, NEW_EDITOR_MESSAGE, NEW_EDITOR_CODE);

  const { site, academy } = await loadState(store, records, u);
  // 상담폼 접수 주소·공지 블록 등 공개용으로 다듬은 사본을 그린다 (저장본은 그대로)
  const r = safeRender(prepareForPublish(site, academy, slug), academy, {});
  if (!r.ok) throw new ApiError(400, `공개 전에 고칠 곳이 있어요: ${r.errors[0] ?? ''}`.trim());

  if (!meta.slug && (await records.claimSlug(slug, u, new Date().toISOString())) === 'taken') throw new ApiError(409, NOT_MINE);

  const files = versionStyle(r.files);
  const names = new Set<string>(Object.keys(files));
  // 파일을 덮어쓰기 전에 읽는다
  for (const rel of await liveFiles(store, slug)) names.add(rel);
  const write = (name: string, body: string | Uint8Array) => store.put(keys.published(slug, name), body, mimeOf(name));
  // 사진은 이 사용자의 것만 복사한다
  const imgPrefix = keys.imagesPrefix(u);
  await mapLimit(await store.list(imgPrefix), STORE_PARALLEL, async (key) => {
    const rel = `images/${key.slice(imgPrefix.length)}`;
    const bytes = await store.get(key);
    if (!bytes) return;
    await write(rel, bytes);
    names.add(rel);
  });
  const { 'index.html': first, ...rest } = files;
  // 모양표를 다 쓴 다음에 그것을 가리키는 하위 페이지를 쓴다 (중간에 실패해도 없는 모양표를 가리키지 않게)
  const isPage = ([name]: [string, string]) => name.endsWith('.html');
  const writeAll = (entries: [string, string][]) => mapLimit(entries, STORE_PARALLEL, ([name, content]) => write(name, content));
  await writeAll(Object.entries(rest).filter((e) => !isPage(e)));
  await writeAll(Object.entries(rest).filter(isPage));

  const domain = await attachSubdomain(slug, opts);
  await write('index.html', first);
  const publishedAt = new Date().toISOString();
  await records.putMeta(u, { slug, publishedAt });
  await clearPublishMode(store, u);

  // 이번에 없는 것은 지운다 (새 편집 화면이 올린 assets/ 도 직전 화면이 쓰던 것만 빼고 여기서 치워진다). 못 지워도 공개는 성공이다.
  await bestEffort('공개 뒤 청소', opts.cleanupMs ?? CLEANUP_MS, async (alive) => {
    const prefix = keys.publishedPrefix(slug);
    const old = (await store.list(prefix)).filter((key) => !names.has(key.slice(prefix.length)));
    await mapLimit(old, STORE_PARALLEL, async (key) => {
      if (alive()) await store.del(key);
    });
  });
  return { slug, publishedAt, domain: domain.domain, mode: domain.mode };
}

/** 사이트 주소 (운영: https://<slug>.<루트>, 로컬: http://<slug>.localhost:<포트>) */
export function publicUrl(slug: string, port: string, env: Env = process.env): string {
  return isHosted(env) ? `https://${slug}.${rootDomain(env)}` : `http://${slug}.localhost:${port}`;
}

/** 내 사이트 요약. store 는 호출 모양을 맞추려고 받을 뿐 쓰지 않는다 (기록은 records → 기본값 getRecords()). */
export async function siteSummary(_store: Store, u: string, port: string, records: Records = getRecords()): Promise<{ slug: string | null; publishedAt: string | null; url: string | null }> {
  const meta = await readMeta(records, u);
  return { slug: meta.slug, publishedAt: meta.publishedAt, url: meta.slug ? publicUrl(meta.slug, port) : null };
}
