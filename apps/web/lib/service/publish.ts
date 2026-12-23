// 공개: 저장본을 정적 파일로 만들어 published/<주소>/ 에 두고, <주소>.<루트도메인> 을 Vercel 에 붙인다.
// 주소 이름은 처음 공개할 때 한 번 차지한다(기록 저장소의 유일 제약). 다시 공개하면 같은 주소에 덮어쓴다.
// 공개 파일(HTML·사진 복사본)은 Store(파일)에, 주소·공개 시각은 Records(표)에 둔다.
import { getRecords, type Records, type SiteMeta } from './db';
import { isHosted, rootDomain } from './config';
import { prepareForPublish } from './academy/publicize';
import { attachSubdomain, type AttachResult } from './domains';
import { ApiError } from './errors';
import { mimeOf } from './files';
import { clearPublishMode, NEW_EDITOR_CODE, NEW_EDITOR_MESSAGE, publishedByFigcraft } from './publish-mode';
import type { Store } from './store/types';
import { keys, loadState, readMeta, removeUnder, safeRender } from './sites';
import { slugProblem } from './slug';

type Env = Record<string, string | undefined>;
type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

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
 * 저장본을 공개한다. 그리기 → 주소 차지 → 파일 쓰기 → 도메인 연결 → 기록 순서. 중간에 실패해도 다시 누르면 된다.
 * 마지막 공개가 새 편집 화면이었으면 confirm 없이는 409 (예전 디자인으로 덮어쓰기 때문).
 */
export async function publishSite(store: Store, records: Records, u: string, slug: string, opts: { env?: Env; fetch?: FetchLike; confirm?: boolean } = {}): Promise<PublishResult> {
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

  const names = new Set<string>();
  for (const [name, content] of Object.entries(r.files)) {
    await store.put(keys.published(slug, name), content, mimeOf(name));
    names.add(name);
  }
  // 사진은 이 사용자의 것만 복사한다
  const imgPrefix = keys.imagesPrefix(u);
  for (const key of await store.list(imgPrefix)) {
    const rel = `images/${key.slice(imgPrefix.length)}`;
    const bytes = await store.get(key);
    if (!bytes) continue;
    await store.put(keys.published(slug, rel), bytes, mimeOf(rel));
    names.add(rel);
  }
  await removeUnder(store, keys.publishedPrefix(slug), names);

  const domain = await attachSubdomain(slug, opts);
  const publishedAt = new Date().toISOString();
  await records.putMeta(u, { slug, publishedAt });
  await clearPublishMode(store, u);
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
