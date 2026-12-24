// figcraft 편집 화면의 '올리기': 내보낸 HTML 과 사진을 이 사용자의 사이트 주소(<slug>)에 공개한다.
// 흐름:
//   (1) step=begin  : HTML·주소·예시 검사를 모두 하고, 주소를 차지하고, HTML 을 임시 자리에 두고, 아직 없는 사진 목록을 돌려준다.
//   (2) step=assets : begin 을 거친 번호만. 없는 사진만 published/<slug>/assets/ 에 바로 쓴다 (더하기만 해서 지금 공개본은 그대로).
//   (3) step=finish : 사진이 다 있는지 보고, 표시를 남기고, index.html 을 마지막에 한 번 바꾸고, 기록한 뒤 청소한다.
// 사진을 나눠 보내는 이유: Vercel 요청 본문 한도(4.5MB) 때문. base64 는 크기가 1.33배라 조각마다 한도 안에 든다.
// 청소는 새 공개가 만든 assets/<해시> 중 안 쓰는 것만 지운다 (직전 첫 화면이 쓰던 것은 다음 공개 때까지 남긴다). 예전 방식으로 공개한 하위 페이지·사진은 남기고,
// 새 첫 화면에서 갈 수 있게 링크를 넣는다 (figcraft-pages.ts).
import { attachSubdomain, type AttachResult } from './domains';
import { ApiError } from './errors';
import { addConsult } from './figcraft-consult';
import { linkSubPages, subPageFiles, titleOfPage, type SubPage } from './figcraft-pages';
import { mimeOf, isSafeRelPath } from './files';
import type { Records } from './db';
import { bestEffort, mapLimit, STORE_PARALLEL } from './parallel';
import { markFigcraftPublish } from './publish-mode';
import { getJson, putJson, textOf, type Store } from './store/types';
import { keys, readMeta } from './sites';
import { findSampleIssues, SAMPLE_LEFT_CODE, SAMPLE_LEFT_MESSAGE } from './sample-check';
import { slugProblem } from './slug';

type Env = Record<string, string | undefined>;
type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

/** 사진 한 장의 원본 크기 상한 (디코드 후). base64 로 4,000,000 글자 → 요청 한 번에 한 장은 항상 들어간다. */
export const FIG_MAX_ASSET_BYTES = 3_000_000;
/** 사진 한 번 요청의 base64 글자 수 상한 (Vercel 요청 본문 4.5MB 안에 머물도록) */
export const FIG_MAX_PART_CHARS = 4_000_000;
/** HTML 상한 (글자 수) */
export const FIG_MAX_HTML_CHARS = 4_000_000;
/** 사이트 한 번에 받는 사진 수 상한 */
export const FIG_MAX_ASSETS = 300;

/** 사진 이름: assets/<영문·숫자 해시>.<png|jpg|jpeg|webp|gif>. svg 는 같은 주소에서 스크립트가 돌 수 있어 받지 않는다. */
const ASSET_PATH = /^assets\/[A-Za-z0-9]{6,64}\.(png|jpe?g|webp|gif)$/i;
const UPLOAD_ID = /^[A-Za-z0-9-]{8,64}$/;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** 이보다 오래된 임시 자리는 버려진 것으로 보고 치운다 */
export const FIG_STAGE_TTL_MS = 60 * 60 * 1000;
/** 공개가 끝난 뒤 청소에 쓰는 시간 상한 */
export const FIG_CLEANUP_MS = 8_000;

/** 임시 자리 (사용자별). 파일 이름은 <올리기 번호>.<시작 시각>.html|json — 저장소에 수정 시각이 없어서 이름에 적는다. */
export const stagePrefix = (u: string) => `sites/${u}/figcraft-upload/`;
const STAGE_NAME = /^([A-Za-z0-9-]{8,64})\.(\d+)\.(html|json)$/;

/** begin 이 남기는 기록. 이 파일이 있어야 begin 을 거친 번호다 (HTML 을 다 쓴 뒤 마지막에 쓴다). */
interface StageMeta { slug: string; assets: string[] }
interface Stage extends StageMeta { htmlKey: string; metaKey: string }

async function findStage(store: Store, u: string, id: string): Promise<Stage> {
  const prefix = stagePrefix(u);
  let found: { key: string; at: number } | null = null;
  for (const key of await store.list(prefix)) {
    const m = STAGE_NAME.exec(key.slice(prefix.length));
    if (m && m[1] === id && m[3] === 'json' && (!found || Number(m[2]) > found.at)) found = { key, at: Number(m[2]) };
  }
  const meta = found && (await getJson<StageMeta>(store, found.key));
  if (!found || !meta) throw new ApiError(400, '올리기를 처음부터 다시 해 주세요.');
  return { ...meta, metaKey: found.key, htmlKey: found.key.replace(/json$/, 'html') };
}

export function checkUploadId(v: unknown): string {
  if (typeof v !== 'string' || !UPLOAD_ID.test(v)) throw new ApiError(400, '올리기 번호가 올바르지 않아요. 다시 올려 주세요.');
  return v;
}

/** 파일 머리글(시그니처)이 확장자와 맞는지 본다. 사진이 아닌 것을 사진 이름으로 올리지 못하게 한다. */
export function looksLikeImage(ext: string, bytes: Uint8Array): boolean {
  const head = (n: number) => Array.from(bytes.subarray(0, n));
  const s = (n: number) => String.fromCharCode(...bytes.subarray(0, n));
  switch (ext.toLowerCase()) {
    case 'png': return head(4).join(',') === '137,80,78,71';
    case 'jpg':
    case 'jpeg': return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case 'gif': return s(4) === 'GIF8';
    case 'webp': return s(4) === 'RIFF' && bytes.length >= 12 && String.fromCharCode(...bytes.subarray(8, 12)) === 'WEBP';
    default: return false;
  }
}

/** 엄격한 base64 디코드. 형식이 틀리면 400. */
export function decodeBase64(data: unknown, label: string): Uint8Array {
  if (typeof data !== 'string' || data.length === 0 || data.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(data)) {
    throw new ApiError(400, `사진 내용을 읽지 못했어요: ${label}`);
  }
  return new Uint8Array(Buffer.from(data, 'base64'));
}

/** 사진 목록 검사: 경로·확장자·머리글·크기. 통과하면 디코드한 바이트를 돌려준다. */
export function checkAssets(list: unknown): Array<{ path: string; bytes: Uint8Array }> {
  if (!Array.isArray(list)) throw new ApiError(400, '사진 목록이 올바르지 않아요.');
  if (list.length > FIG_MAX_ASSETS) throw new ApiError(400, '사진이 너무 많아요. 나눠서 올려 주세요.');
  const out: Array<{ path: string; bytes: Uint8Array }> = [];
  let chars = 0;
  for (const item of list) {
    if (!isObj(item) || typeof item.path !== 'string' || typeof item.data !== 'string') {
      throw new ApiError(400, '사진 정보가 올바르지 않아요.');
    }
    const path = item.path as string;
    const data = item.data as string;
    if (!ASSET_PATH.test(path) || !isSafeRelPath(path)) throw new ApiError(400, `사진 이름이 올바르지 않아요: ${path}`);
    const bytes = decodeBase64(data, path);
    if (bytes.byteLength === 0) throw new ApiError(400, `빈 사진이에요: ${path}`);
    if (bytes.byteLength > FIG_MAX_ASSET_BYTES) throw new ApiError(413, `사진이 너무 커요 (한 장 3MB 이하): ${path}`);
    const ext = path.slice(path.lastIndexOf('.') + 1);
    if (!looksLikeImage(ext, bytes)) throw new ApiError(400, `사진 파일 내용이 확장자와 달라요: ${path}`);
    chars += data.length;
    if (chars > FIG_MAX_PART_CHARS) throw new ApiError(413, '한 번에 보낸 사진이 너무 커요. 나눠서 올려 주세요.');
    out.push({ path, bytes });
  }
  return out;
}

const FONT_CSS = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.css';

/** HTML 에서 스크립트를 빼고, 이 페이지가 스크립트를 못 돌리게 CSP 를 넣는다. */
export function prepareHtml(html: string): string {
  const noScript = html.replace(/<script\b[\s\S]*?<\/script\s*>/gi, '').replace(/<script\b[^>]*\/?>/gi, '');
  const csp = "default-src 'none'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; font-src 'self' data: https://cdn.jsdelivr.net; script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'self'";
  // 편집기와 같은 글꼴(Pretendard)이 없는 방문자에게도 줄바꿈이 같게 보이도록 웹폰트를 건다.
  const meta = `<meta http-equiv="Content-Security-Policy" content="${csp}"><link rel="stylesheet" href="${FONT_CSS}">`;
  if (/<head\b[^>]*>/i.test(noScript)) return noScript.replace(/<head\b[^>]*>/i, (m) => `${m}${meta}`);
  return `<!doctype html><html><head><meta charset="utf-8">${meta}</head><body>${noScript}</body></html>`;
}

/** HTML 이 쓰는 사진 경로 (assets/…) 목록 */
export function referencedAssets(html: string): string[] {
  const found = new Set<string>();
  for (const m of html.matchAll(/(?:^|["'(\s=,])(assets\/[A-Za-z0-9._/-]+)/g)) found.add(m[1]);
  return [...found];
}

export interface FinishOptions {
  env?: Env;
  fetch?: FetchLike;
  /** 공개 시각 (테스트) */
  now?: () => string;
  /** 청소에 쓸 시간 상한 (테스트) */
  cleanupMs?: number;
}

/** HTML 이 쓰는 사진 경로를 모두 검사해서 돌려준다. */
function neededAssets(html: string): string[] {
  const needed = referencedAssets(html);
  for (const rel of needed) if (!isSafeRelPath(rel) || !ASSET_PATH.test(rel)) throw new ApiError(400, `사진 경로가 올바르지 않아요: ${rel}`);
  if (needed.length > FIG_MAX_ASSETS) throw new ApiError(400, '사진이 너무 많아요. 사진을 줄인 뒤 다시 공개해 주세요.');
  return needed;
}

const listRel = async (store: Store, prefix: string): Promise<Set<string>> =>
  new Set((await store.list(prefix)).map((key) => key.slice(prefix.length)));

const TAKEN = '이미 다른 사람이 쓰는 주소예요.';
const otherSlug = (slug: string) => `이미 정한 주소(${slug})가 있어요. 같은 주소로만 올릴 수 있어요.`;

/** 1단계: 검사하고 주소를 차지한 뒤 HTML 을 임시 자리에 둔다. 아직 올리지 않은 사진 목록을 돌려준다. 공개본은 안 바뀐다. */
export async function beginUpload(
  store: Store,
  records: Records,
  u: string,
  body: { uploadId?: unknown; html?: unknown; slug?: unknown },
): Promise<{ ok: true; slug: string; missing: string[] }> {
  const id = checkUploadId(body.uploadId);
  if (typeof body.html !== 'string' || !body.html.trim()) throw new ApiError(400, '올릴 내용이 비어 있어요.');
  if (body.html.length > FIG_MAX_HTML_CHARS) throw new ApiError(413, '페이지 내용이 너무 커요.');

  const meta = await readMeta(records, u);
  const asked = typeof body.slug === 'string' ? body.slug : '';
  if (meta.slug && asked && asked !== meta.slug) throw new ApiError(400, otherSlug(meta.slug));
  const slug = meta.slug ?? asked;
  const problem = slugProblem(slug);
  if (problem) throw new ApiError(400, problem);

  const needed = neededAssets(body.html);
  const issues = await findSampleIssues(records, u, body.html);
  if (issues.length) throw new ApiError(400, SAMPLE_LEFT_MESSAGE, SAMPLE_LEFT_CODE, issues);

  // 주소 차지 (처음 올릴 때만). publish.ts 와 같은 기록 규칙.
  if (!meta.slug && (await records.claimSlug(slug, u, new Date().toISOString())) === 'taken') throw new ApiError(409, TAKEN);

  const base = `${stagePrefix(u)}${id}.${Date.now()}`;
  await store.put(`${base}.html`, body.html, 'text/html; charset=utf-8');
  await putJson(store, `${base}.json`, { slug, assets: needed } satisfies StageMeta);

  // 임시 자리를 쓴 다음에 본다: 그 사이 다른 공개의 청소가 이 사진들을 남기게
  const have = needed.length ? await listRel(store, keys.publishedPrefix(slug)) : new Set<string>();
  return { ok: true, slug, missing: needed.filter((rel) => !have.has(rel)) };
}

/** 2단계: 없는 사진을 공개 자리의 assets/ 에 쓴다. 이름이 내용의 해시라서 이미 있으면 덮어쓰지 않는다. */
export async function uploadAssets(store: Store, u: string, uploadId: unknown, list: unknown): Promise<{ ok: true; count: number }> {
  const id = checkUploadId(uploadId);
  const assets = checkAssets(list);
  const stage = await findStage(store, u, id);
  const allowed = new Set(stage.assets);
  for (const a of assets) if (!allowed.has(a.path)) throw new ApiError(400, `이 페이지에서 쓰지 않는 사진이에요: ${a.path}`);
  await mapLimit(assets, STORE_PARALLEL, (a) => store.putIfAbsent(keys.published(stage.slug, a.path), a.bytes, mimeOf(a.path)));
  return { ok: true, count: assets.length };
}

/** 남아 있는 하위 페이지와 그 이름. 저장본의 페이지 순서·이름을 먼저 쓰고, 저장본에 없으면 그 파일의 제목을 읽는다. */
async function subPages(store: Store, records: Records, u: string, slug: string, files: Set<string>): Promise<SubPage[]> {
  const rest = new Set(subPageFiles(files));
  if (!rest.size) return [];
  // loadState 는 저장본을 고쳐 쓸 수 있어 쓰지 않는다
  const site = (await records.getDocs(u))?.site as { 페이지?: Array<{ id?: unknown; 제목?: unknown }> } | undefined;
  const out: SubPage[] = [];
  for (const page of Array.isArray(site?.페이지) ? site.페이지 : []) {
    const file = `${page?.id}.html`;
    if (typeof page?.제목 === 'string' && page.제목.trim() && rest.delete(file)) out.push({ file, title: page.제목.trim() });
  }
  const others = [...rest];
  const titles = new Map<string, string>();
  await mapLimit(others, STORE_PARALLEL, async (file) => {
    const body = await store.get(keys.published(slug, file));
    titles.set(file, (body && titleOfPage(textOf(body))) || file.replace(/\.html$/i, ''));
  });
  return [...out, ...others.map((file) => ({ file, title: titles.get(file)! }))];
}

/**
 * 공개가 끝난 뒤의 청소: 안 쓰는 assets/<해시> 와 끝난·오래된 임시 자리.
 * inUse 는 이번 화면과 직전 화면의 사진. 방문자는 잠시 직전 index.html(serve.ts 의 캐시)을 볼 수 있다.
 * files 는 index.html 을 바꾸기 전에 본 공개 목록이라, 그 뒤에 올라온 사진은 지우지 않는다.
 */
async function cleanUp(store: Store, u: string, slug: string, uploadId: string, files: Set<string>, inUse: string[], alive: () => boolean): Promise<void> {
  const keep = new Set(inUse);
  const prefix = stagePrefix(u);
  const done: string[] = [];
  for (const key of await store.list(prefix)) {
    const m = STAGE_NAME.exec(key.slice(prefix.length));
    if (!m || m[1] === uploadId || Date.now() - Number(m[2]) > FIG_STAGE_TTL_MS) done.push(key);
    // 다른 창에서 올리는 중인 것의 사진은 남긴다
    else if (m[3] === 'json') for (const rel of (await getJson<StageMeta>(store, key))?.assets ?? []) keep.add(rel);
  }
  // 그 사이 다른 공개가 index.html 을 바꿨을 수 있다
  const live = await store.get(keys.published(slug, 'index.html'));
  for (const rel of live ? referencedAssets(textOf(live)) : []) keep.add(rel);
  const unused = [...files].filter((rel) => ASSET_PATH.test(rel) && !keep.has(rel)).map((rel) => keys.published(slug, rel));
  await mapLimit([...unused, ...done], STORE_PARALLEL, async (key) => {
    if (alive()) await store.del(key);
  });
}

/** 3단계: begin 에서 검사한 HTML 을 공개한다. index.html 은 마지막에 한 번만 바뀐다. */
export async function finishUpload(
  store: Store,
  records: Records,
  u: string,
  body: { uploadId?: unknown },
  opts: FinishOptions = {},
): Promise<{ slug: string; publishedAt: string; domain: string; mode: AttachResult['mode'] }> {
  const id = checkUploadId(body.uploadId);
  // HTML·주소는 요청이 아니라 임시 자리의 것만 쓴다 (검사를 건너뛸 수 없게)
  const stage = await findStage(store, u, id);
  const { slug } = stage;
  const staged = await store.get(stage.htmlKey);
  if (!staged) throw new ApiError(400, '올리기를 처음부터 다시 해 주세요.');
  const html = textOf(staged);

  const meta = await readMeta(records, u);
  if (meta.slug && meta.slug !== slug) throw new ApiError(400, otherSlug(meta.slug));
  if (!meta.slug && (await records.claimSlug(slug, u, new Date().toISOString())) === 'taken') throw new ApiError(409, TAKEN);

  const needed = neededAssets(html);
  const files = await listRel(store, keys.publishedPrefix(slug));
  const missing = needed.filter((rel) => !files.has(rel));
  if (missing.length) throw new ApiError(400, `사진이 빠졌어요. 다시 올려 주세요: ${missing[0]}`);

  const page = linkSubPages(addConsult(prepareHtml(html), slug), await subPages(store, records, u, slug, files));
  // 도메인 연결이 실패하면 화면이 안 바뀐 채로 알린다
  const domain = await attachSubdomain(slug, opts);

  const previous = await store.get(keys.published(slug, 'index.html'));
  const inUse = [...needed, ...(previous ? referencedAssets(textOf(previous)) : [])];

  // 공개 파일을 바꾸기 전에 표시부터 남긴다 (중간에 실패해도 예전 공개가 모르고 덮지 않게)
  await markFigcraftPublish(store, u, slug);
  await store.put(keys.published(slug, 'index.html'), page, 'text/html; charset=utf-8');
  const publishedAt = (opts.now ?? (() => new Date().toISOString()))();
  await records.putMeta(u, { slug, publishedAt });

  await bestEffort('공개 뒤 청소', opts.cleanupMs ?? FIG_CLEANUP_MS, (alive) => cleanUp(store, u, slug, id, files, inUse, alive));
  return { slug, publishedAt, domain: domain.domain, mode: domain.mode };
}
