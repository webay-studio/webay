// figcraft 편집 화면의 '올리기': 내보낸 HTML 과 사진을 이 사용자의 사이트 주소(<slug>)에 공개한다.
// 흐름: (1) step=assets 로 사진을 나눠 임시 자리에 쓴다 → (2) step=finish 로 HTML 을 받아 검사하고 공개 자리에 옮긴다.
// 사진을 나눠 보내는 이유: Vercel 요청 본문 한도(4.5MB) 때문. base64 는 크기가 1.33배라 조각마다 한도 안에 든다.
// 저장은 기존 Store·Records 를 그대로 쓴다 (공개 자리 published/<slug>/, 기록 putMeta). 공개 방식은 publish.ts 와 같다.
import { attachSubdomain, type AttachResult } from './domains';
import { ApiError } from './errors';
import { addConsult } from './figcraft-consult';
import { mimeOf, isSafeRelPath } from './files';
import type { Records } from './db';
import { markFigcraftPublish } from './publish-mode';
import type { Store } from './store/types';
import { keys, readMeta, removeUnder } from './sites';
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

/** 임시 자리 키 (사용자·올리기 번호별) */
export const stageKey = (u: string, id: string, rel: string) => `sites/${u}/figcraft-upload/${id}/${rel}`;
export const stagePrefix = (u: string, id: string) => `sites/${u}/figcraft-upload/${id}/`;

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

/** 1단계: 사진을 임시 자리에 쓴다. */
export async function uploadAssets(store: Store, u: string, uploadId: unknown, list: unknown): Promise<{ ok: true; count: number }> {
  const id = checkUploadId(uploadId);
  const assets = checkAssets(list);
  for (const a of assets) await store.put(stageKey(u, id, a.path), a.bytes, mimeOf(a.path));
  return { ok: true, count: assets.length };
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

export interface FinishResult {
  slug: string;
  url: string;
  publishedAt: string;
  domain: string;
  mode: AttachResult['mode'];
}

export interface FinishOptions {
  env?: Env;
  fetch?: FetchLike;
  /** 주소 만들기 전 사이트 주소 사용 가능 여부 점검용 (테스트) */
  now?: () => string;
}

/** 2단계: HTML 을 공개한다. 사진은 HTML 이 쓰는 것만 옮긴다. */
export async function finishUpload(
  store: Store,
  records: Records,
  u: string,
  body: { uploadId?: unknown; html?: unknown; slug?: unknown },
  opts: FinishOptions = {},
): Promise<{ slug: string; publishedAt: string; domain: string; mode: AttachResult['mode'] }> {
  const id = checkUploadId(body.uploadId);
  if (typeof body.html !== 'string' || !body.html.trim()) throw new ApiError(400, '올릴 내용이 비어 있어요.');
  if (body.html.length > FIG_MAX_HTML_CHARS) throw new ApiError(413, '페이지 내용이 너무 커요.');

  const meta = await readMeta(records, u);
  const asked = typeof body.slug === 'string' ? body.slug : '';
  if (meta.slug && asked && asked !== meta.slug) throw new ApiError(400, `이미 정한 주소(${meta.slug})가 있어요. 같은 주소로만 올릴 수 있어요.`);
  const slug = meta.slug ?? asked;
  const problem = slugProblem(slug);
  if (problem) throw new ApiError(400, problem);

  // 사진 확인: HTML 이 쓰는 사진이 모두 임시 자리에 있어야 한다.
  const prefix = stagePrefix(u, id);
  const staged = new Map<string, string>();
  for (const key of await store.list(prefix)) staged.set(key.slice(prefix.length), key);
  const needed = referencedAssets(body.html);
  const missing = needed.filter((rel) => !staged.has(rel));
  if (missing.length) throw new ApiError(400, `사진이 빠졌어요. 다시 올려 주세요: ${missing[0]}`);
  for (const rel of needed) if (!isSafeRelPath(rel) || !ASSET_PATH.test(rel)) throw new ApiError(400, `사진 경로가 올바르지 않아요: ${rel}`);

  const issues = await findSampleIssues(records, u, body.html);
  if (issues.length) throw new ApiError(400, SAMPLE_LEFT_MESSAGE, SAMPLE_LEFT_CODE, issues);

  // 주소 차지 (처음 올릴 때만). publish.ts 와 같은 기록 규칙.
  if (!meta.slug && (await records.claimSlug(slug, u, new Date().toISOString())) === 'taken') {
    throw new ApiError(409, '이미 다른 사람이 쓰는 주소예요.');
  }

  // 공개 파일을 바꾸기 전에 표시부터 남긴다 (중간에 실패해도 예전 공개가 모르고 덮지 않게)
  await markFigcraftPublish(store, u, slug);
  const keep = new Set<string>(['index.html']);
  await store.put(keys.published(slug, 'index.html'), addConsult(prepareHtml(body.html), slug), 'text/html; charset=utf-8');
  for (const rel of needed) {
    const bytes = await store.get(staged.get(rel)!);
    if (!bytes) throw new ApiError(400, `사진을 찾지 못했어요: ${rel}`);
    await store.put(keys.published(slug, rel), bytes, mimeOf(rel));
    keep.add(rel);
  }
  // 이전 공개본 중 이번에 없는 것은 지운다 (publish.ts 와 같은 방식)
  await removeUnder(store, keys.publishedPrefix(slug), keep);
  for (const key of staged.values()) await store.del(key);

  const domain = await attachSubdomain(slug, opts);
  const publishedAt = (opts.now ?? (() => new Date().toISOString()))();
  await records.putMeta(u, { slug, publishedAt });
  return { slug, publishedAt, domain: domain.domain, mode: domain.mode };
}
