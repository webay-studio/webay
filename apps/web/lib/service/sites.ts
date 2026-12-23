// 사용자별 사이트 상태. 편집 내용·공개 기록(주소 등)은 Records(표), 사진·미리보기는 Store(파일)에 둔다.
// 모든 함수는 세션에서 얻은 사용자 id(u)만 받는다 → 다른 사람의 자료에 닿을 길이 없다.
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  buildSchema, checkProject, designApply as designApplyOf, designPreviews as designPreviewsOf, designsPayload, pageList, thumbDocs, tryRender,
  exampleOf, exampleFilePath, exampleIds, imageRefs, planHeal, matchDesign, pristineSource, FIRST_SCREEN, DESIGNS,
} from '@webay/site-builder';
import { ApiError } from './errors';
import { IMAGE_EXT, MAX_UPLOAD_BYTES, isSafeFileName, mimeOf } from './files';
import type { Records, SiteDocs, SiteMeta } from './db/types';
import type { Store } from './store/types';

type Doc = Record<string, unknown>;

/** 미리보기 그림·링크의 기준 주소 (편집기 화면이 이 경로로 미리보기를 불러온다) */
export const PREVIEW_BASE = '/api/editor/preview/';
/** 미리보기 안의 디자인 예시 사진 주소 (?id=&name=) */
export const WEB_SAMPLE_BASE = '/api/editor/design-sample';

/** 파일 저장소 키 모음 (편집 내용·공개 기록은 db/ 의 Records 가 맡는다) */
export const keys = {
  imagesPrefix: (u: string) => `sites/${u}/images/`,
  image: (u: string, name: string) => `sites/${u}/images/${name}`,
  previewPrefix: (u: string) => `sites/${u}/preview/`,
  preview: (u: string, name: string) => `sites/${u}/preview/${name}`,
  publishedPrefix: (slug: string) => `published/${slug}/`,
  published: (slug: string, rel: string) => `published/${slug}/${rel}`,
};

export type { SiteMeta };

const isObj = (v: unknown): v is Doc => !!v && typeof v === 'object' && !Array.isArray(v);

function needDocs(site: unknown, academy: unknown): void {
  if (!isObj(site) || !isObj(academy)) throw new ApiError(400, '보내 주신 사이트 내용이 올바르지 않아요.');
}

export async function readMeta(records: Records, u: string): Promise<SiteMeta> {
  return (await records.getMeta(u)) ?? { slug: null, publishedAt: null };
}

/** prefix 아래에서 keep 에 없는 것을 지운다 (keep 은 prefix 를 뗀 이름) */
export async function removeUnder(store: Store, prefix: string, keep: ReadonlySet<string>): Promise<void> {
  for (const key of await store.list(prefix)) {
    if (!keep.has(key.slice(prefix.length))) await store.del(key);
  }
}

// ── 첫 화면 예시 (packages/site-builder/samples/첫화면) ──
// 실행 위치에 따라 경로가 달라서 후보를 차례로 본다.
const SAMPLE_CANDIDATES = [
  'packages/site-builder/samples/첫화면', // 저장소 루트에서 실행
  '../../packages/site-builder/samples/첫화면', // apps/web 에서 실행 (next dev, 테스트)
  'node_modules/@webay/site-builder/samples/첫화면',
];
let sampleDirCache: string | undefined;

function sampleDir(): string {
  if (sampleDirCache) return sampleDirCache;
  for (const c of SAMPLE_CANDIDATES) {
    const dir = path.resolve(process.cwd(), c);
    if (existsSync(path.join(dir, '사이트.json'))) return (sampleDirCache = dir);
  }
  throw new Error('첫 화면 예시 파일(samples/첫화면)을 찾지 못했어요.');
}

export async function readSampleDocs(): Promise<{ site: Doc; academy: Doc; dir: string }> {
  const dir = sampleDir();
  const site = JSON.parse(await readFile(path.join(dir, '사이트.json'), 'utf8')) as Doc;
  const academy = JSON.parse(await readFile(path.join(dir, '학원.json'), 'utf8')) as Doc;
  return { site, academy, dir };
}

/** 처음 시작하거나 '처음부터'를 누르면: 예시 내용과 사진으로 되돌린다. 사용자가 올린 사진은 지운다. */
export async function resetSite(store: Store, records: Records, u: string): Promise<{ has: true; site: Doc; academy: Doc }> {
  const { site, academy, dir } = await readSampleDocs();
  await removeUnder(store, keys.imagesPrefix(u), new Set());
  await removeUnder(store, keys.previewPrefix(u), new Set());
  await records.putDocs(u, { site, academy });
  await copySampleImages(store, u, dir, new Set());
  return { has: true, site, academy };
}

/** 예시 사진 한 장의 원본 파일: 먼저 preferId 예시 폴더, 그다음 첫 화면, 그다음 나머지 예시. 없으면 null. */
function sampleImageFile(name: string, preferId: string | null): string | null {
  if (!isSafeFileName(name)) return null;
  if (preferId) {
    const own = exampleFilePath(preferId, `images/${name}`);
    if (own) return own;
  }
  const first = path.join(sampleDir(), 'images', name);
  if (existsSync(first)) return first;
  for (const id of exampleIds()) {
    const file = exampleFilePath(id, `images/${name}`);
    if (file) return file;
  }
  return null;
}

/**
 * 저장된 내용의 사진·디자인을 고친다 (깨진 그림·첫 화면 초기화 방지). 판단은 site-builder 의 planHeal.
 * - 손대지 않은 첫 화면(새봄) + 저장된 스타일이 예시가 있는 디자인과 같음 → 그 디자인의 예시로 바꾼다 (사진 유무와 상관없이, 디자인 유지)
 * - 그 밖 → 내용은 그대로 두고, 사진 파일이 없으면 같은 이름의 원본(같은 예시 폴더 우선)을 되돌린다
 * 직접 고친 내용은 바꾸지 않는다.
 */
async function healSaved(store: Store, records: Records, u: string, saved: SiteDocs): Promise<{ has: true; site: Doc; academy: Doc }> {
  const site = saved.site as Doc;
  const academy = saved.academy as Doc;
  const src = pristineSource(site, academy);
  const firstScreen = src === FIRST_SCREEN;
  const prefer = src && !firstScreen ? src : null;
  const design = firstScreen ? matchDesign(site.스타일, DESIGNS, (await readSampleDocs()).site.스타일 as Doc) : null;
  const prefix = keys.imagesPrefix(u);
  const have = new Set((await store.list(prefix)).map((k) => k.slice(prefix.length)));
  const refs: string[] = imageRefs(site, academy);
  const missingNames = refs.map((r) => r.slice('images/'.length)).filter((n) => !have.has(n));
  const sampleHave = new Set(missingNames.filter((n) => sampleImageFile(n, prefer) !== null));
  const plan = planHeal({
    firstScreen,
    design: design ? { id: design.id as string, hasExample: exampleOf(design.id as string) !== null } : null,
    refs, have, sampleHave,
  });
  if (plan.action === 'design-example') {
    const r = await designApply(store, u, site, academy, (design as Doc).id, { 지워도됨: true });
    if (r && isObj(r.site) && isObj(r.academy)) {
      await records.putDocs(u, { site: r.site as Doc, academy: r.academy as Doc });
      return { has: true, site: r.site as Doc, academy: r.academy as Doc };
    }
  }
  for (const name of plan.names as string[]) {
    const file = sampleImageFile(name, prefer);
    if (file) await store.put(keys.image(u, name), new Uint8Array(await readFile(file)), mimeOf(name));
  }
  return { has: true, site, academy };
}

/** 예시 폴더의 사진을 이 사용자 자리에 옮긴다. skip 에 있는 이름(이미 있는 사진)은 덮어쓰지 않는다. */
async function copySampleImages(store: Store, u: string, dir: string, skip: ReadonlySet<string>): Promise<void> {
  const imgDir = path.join(dir, 'images');
  const names = existsSync(imgDir) ? await readdir(imgDir) : [];
  for (const name of names) {
    if (!isSafeFileName(name) || skip.has(name)) continue;
    const bytes = new Uint8Array(await readFile(path.join(imgDir, name)));
    await store.put(keys.image(u, name), bytes, mimeOf(name));
  }
}

/** 편집 화면이 처음 여는 내용: 저장본이 있으면 사진을 확인해서 그것, 없으면 예시 */
export async function loadState(store: Store, records: Records, u: string): Promise<{ has: true; site: Doc; academy: Doc }> {
  const saved = await records.getDocs(u);
  if (saved) return healSaved(store, records, u, saved);
  return resetSite(store, records, u);
}

export function schema(): Record<string, unknown> {
  // dir 은 서버 폴더 경로였다. 웹에서는 사용자 폴더가 없으므로 null.
  return { ...buildSchema(), dir: null };
}

/** 디자인 목록: 목록 + 묶음 + 묶음 칩 + 등록 개수 (편집기 디자인 줄) */
export function designs(): Record<string, unknown> {
  return designsPayload() as Record<string, unknown>;
}

/** 지금 내용에 디자인을 입힌 미리보기. ids 를 주면 그 디자인만 그린다(화면에 보이는 것만). */
export function designPreviews(site: unknown, academy: unknown, ids?: unknown): { docs: string[]; ids: string[] } {
  needDocs(site, academy);
  const list = Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string') : undefined;
  return designPreviewsOf(site, academy, list, PREVIEW_BASE, WEB_SAMPLE_BASE) as { docs: string[]; ids: string[] };
}

/**
 * 디자인 하나를 입힌 결과. 예시가 있으면 { site, academy } 이고, 그 예시의 사진을 이 사용자의 사진 자리에 복사한다
 * (확인이 필요하면 warning·lost 만 돌려주고 아무것도 바꾸지 않는다).
 */
export async function designApply(store: Store, u: string, site: unknown, academy: unknown, id: unknown, opts: { 영역순서?: unknown; 지워도됨?: unknown } = {}): Promise<Record<string, unknown>> {
  if (!isObj(site)) throw new ApiError(400, '보내 주신 사이트 내용이 올바르지 않아요.');
  const dId = typeof id === 'string' ? id : '';
  const r = designApplyOf(site, dId, { 영역순서: opts.영역순서 === true, 지워도됨: opts.지워도됨 === true, academy: isObj(academy) ? academy : undefined });
  if (!r) throw new ApiError(400, '없는 디자인입니다.');
  if (!('warning' in r)) {
    const ex = exampleOf(dId);
    for (const name of ex?.images ?? []) {
      const file = exampleFilePath(dId, `images/${name}`);
      if (file) await store.put(keys.image(u, name), new Uint8Array(await readFile(file)), mimeOf(name));
    }
  }
  return r as Record<string, unknown>;
}

/** 디자인 예시의 사진 한 장 (미리보기 안에서 부른다). 없으면 null. */
export async function designSample(id: string, name: string): Promise<{ body: Uint8Array; type: string } | null> {
  const file = exampleFilePath(id, name);
  if (!file) return null;
  return { body: new Uint8Array(await readFile(file)), type: mimeOf(file) };
}

export async function thumbs(body: Doc): Promise<{ docs: string[] }> {
  const items = Array.isArray(body.items) ? body.items : [];
  const { academy: demo } = await readSampleDocs();
  const academy = isObj(body.academy) ? body.academy : undefined;
  return { docs: thumbDocs({ items, style: body.style, academy }, demo, PREVIEW_BASE) };
}

/** 검사만 한다 (저장 전). 검사 중 예상 밖 오류도 사용자 문장으로 바꾼다. */
function safeCheck(site: unknown, academy: unknown): string[] {
  try {
    return checkProject(site, academy) as string[];
  } catch {
    return ['사이트 내용을 확인하지 못했어요. 값을 다시 살펴 주세요.'];
  }
}

/** 그려 보기도 예상 밖 오류를 사용자 문장으로 바꾼다. */
export function safeRender(site: unknown, academy: unknown, opts: Record<string, unknown>): { ok: boolean; errors: string[]; files: Record<string, string> } {
  try {
    const r = tryRender(site, academy, opts) as { ok: boolean; errors: string[]; files?: Record<string, string> };
    return { ok: r.ok, errors: r.errors, files: r.files ?? {} };
  } catch {
    return { ok: false, errors: ['사이트를 그리지 못했어요. 내용을 다시 살펴 주세요.'], files: {} };
  }
}

export async function saveSite(records: Records, u: string, site: unknown, academy: unknown): Promise<{ ok: boolean; errors?: string[] }> {
  needDocs(site, academy);
  const errors = safeCheck(site, academy);
  if (errors.length) return { ok: false, errors };
  await records.putDocs(u, { site: site as Doc, academy: academy as Doc });
  return { ok: true };
}

/** 미리보기: 그려서 이 사용자의 미리보기 자리에 저장한다 (서버 메모리에 두지 않는다). */
export async function renderPreview(store: Store, u: string, site: unknown, academy: unknown): Promise<{ ok: boolean; errors?: string[]; pages?: unknown }> {
  needDocs(site, academy);
  const r = safeRender(site, academy, { mark: true });
  if (!r.ok) return { ok: false, errors: r.errors };
  for (const [name, content] of Object.entries(r.files)) {
    await store.put(keys.preview(u, name), content, mimeOf(name));
  }
  await removeUnder(store, keys.previewPrefix(u), new Set(Object.keys(r.files)));
  return { ok: true, pages: pageList(site) };
}

/** 미리보기 파일 하나 (사진은 이 사용자의 사진 자리에서만 찾는다). 없으면 null. */
export async function readPreview(store: Store, u: string, file: string): Promise<{ body: Uint8Array; type: string } | null> {
  if (!file.split('/').every(isSafeFileName)) return null;
  const key = file.startsWith('images/') ? keys.image(u, file.slice('images/'.length)) : keys.preview(u, file);
  const body = await store.get(key);
  return body ? { body, type: mimeOf(file) } : null;
}

/** 사진 올리기: 확장자·크기 확인 후 '없을 때만' 써서 같은 이름은 뒤에 번호를 붙인다. */
export async function uploadImage(store: Store, u: string, rawName: string, bytes: Uint8Array): Promise<{ ok: true; path: string }> {
  const ext = path.extname(rawName).toLowerCase();
  if (!(IMAGE_EXT as readonly string[]).includes(ext)) throw new ApiError(400, '사진 파일(png, jpg, webp, gif, svg)만 올릴 수 있어요.');
  if (bytes.byteLength === 0) throw new ApiError(400, '빈 파일이에요. 다른 사진을 골라 주세요.');
  if (bytes.byteLength > MAX_UPLOAD_BYTES) throw new ApiError(413, '사진이 너무 커요. 25MB 이하로 올려 주세요.');
  const base = path.basename(rawName, path.extname(rawName)).replace(/[^0-9A-Za-z가-힣_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'image';
  for (let n = 1; n < 1000; n++) {
    const name = n === 1 ? `${base}${ext}` : `${base}-${n}${ext}`;
    if (await store.putIfAbsent(keys.image(u, name), bytes, mimeOf(name))) return { ok: true, path: `images/${name}` };
  }
  throw new ApiError(409, '같은 이름의 사진이 너무 많아요. 이름을 바꿔 올려 주세요.');
}
