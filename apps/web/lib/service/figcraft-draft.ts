// figcraft 편집 화면의 자동 저장(초안): 로그인한 사용자마다 한 벌만 둔다. 편집기 문서(.figcraft, 사진 포함)를 조각으로 나눠 저장한다.
// 흐름: (1) part 로 조각을 새 번호(rev) 자리에 쓴다 → (2) commit 로 조각 수를 확인하고 초안 기록을 새 번호로 바꾼 뒤 이전 조각을 지운다.
// 조각을 나누는 이유: Vercel 요청 본문 한도(4.5MB) 때문. 조각 하나는 base64 3,000,000 글자 이하다.
// 다른 사용자 것은 키에 사용자 id 가 들어가고, 라우트가 로그인한 id 만 쓰므로 읽을 수 없다.
import { ApiError } from './errors';
import { getJson, putJson, textOf, type Store } from './store/types';

/** 조각 하나의 base64 글자 수 상한 (4의 배수. 조각마다 요청 본문이 4.5MB 안에 든다) */
export const DRAFT_PART_CHARS = 3_000_000;
/** 초안 조각 수 상한 (약 36MB base64 = 파일 약 27MB) */
export const DRAFT_MAX_PARTS = 12;
/** 주소 이름 글자 수 상한 */
const SLUG_MAX = 100;

const REV = /^[A-Za-z0-9-]{8,64}$/;
const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;

export interface DraftMeta {
  /** 이 초안의 조각 묶음 번호 */
  rev: string;
  /** 조각 수 */
  count: number;
  /** 파일 이름 (편집기가 준 이름) */
  name: string;
  /** 저장할 때 입력돼 있던 주소 이름 */
  slug: string | null;
  /** PartsPanel 이 쓰는 페이지 틀 id (복원 뒤에도 같은 틀을 쓰게 한다) */
  pageFrameId: number | string | null;
  savedAt: string;
}

export const draftMetaKey = (u: string) => `sites/${u}/figcraft-draft/meta.json`;
export const draftPartsPrefix = (u: string) => `sites/${u}/figcraft-draft/parts/`;
export const draftPartPrefix = (u: string, rev: string) => `${draftPartsPrefix(u)}${rev}/`;
export const draftPartKey = (u: string, rev: string, index: number) => `${draftPartPrefix(u, rev)}${index}`;

export function checkRev(v: unknown): string {
  if (typeof v !== 'string' || !REV.test(v)) throw new ApiError(400, '초안 번호가 올바르지 않아요.');
  return v;
}

export function checkIndex(v: unknown, count = DRAFT_MAX_PARTS): number {
  const n = typeof v === 'string' ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n >= count) throw new ApiError(400, '초안 조각 번호가 올바르지 않아요.');
  return n;
}

export async function readDraftMeta(store: Store, u: string): Promise<DraftMeta | null> {
  return getJson<DraftMeta>(store, draftMetaKey(u));
}

/** 초안 조각 하나 (base64 글자). 번호가 현재 초안과 다르면 없는 것으로 본다. */
export async function readDraftPart(store: Store, u: string, rev: unknown, index: unknown): Promise<string> {
  const r = checkRev(rev);
  const i = checkIndex(index);
  const bytes = await store.get(draftPartKey(u, r, i));
  if (!bytes) throw new ApiError(404, '저장해 둔 조각을 찾지 못했어요. 새로고침해 주세요.');
  return textOf(bytes);
}

/** 조각 하나를 쓴다. data 는 base64 글자 조각이다. */
export async function savePart(store: Store, u: string, body: { rev?: unknown; index?: unknown; data?: unknown }): Promise<{ ok: true }> {
  const rev = checkRev(body.rev);
  const index = checkIndex(body.index);
  if (typeof body.data !== 'string' || body.data.length === 0) throw new ApiError(400, '저장할 내용이 비어 있어요.');
  if (body.data.length > DRAFT_PART_CHARS) throw new ApiError(413, '저장 조각이 너무 커요.');
  if (body.data.length % 4 !== 0 || !BASE64.test(body.data)) throw new ApiError(400, '저장 내용을 읽지 못했어요.');
  await store.put(draftPartKey(u, rev, index), body.data, 'text/plain; charset=utf-8');
  return { ok: true };
}

/**
 * 조각을 다 보냈으면 초안 기록을 새 번호로 바꾼다. 조각이 빠져 있으면 거절한다(이전 초안은 그대로 남는다).
 * 기록을 바꾼 뒤 이전 번호와 남은 조각은 지운다.
 */
export async function commitDraft(
  store: Store,
  u: string,
  body: { rev?: unknown; count?: unknown; name?: unknown; slug?: unknown; pageFrameId?: unknown },
  now: () => string = () => new Date().toISOString(),
): Promise<DraftMeta> {
  const rev = checkRev(body.rev);
  const count = checkIndex(body.count, DRAFT_MAX_PARTS + 1);
  if (count < 1) throw new ApiError(400, '저장 조각이 없어요.');
  const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 200) : 'draft.figcraft';
  const slug = typeof body.slug === 'string' && body.slug.trim() ? body.slug.trim().slice(0, SLUG_MAX) : null;
  const pf = body.pageFrameId;
  const pageFrameId = typeof pf === 'number' || typeof pf === 'string' ? pf : null;

  // 조각이 전부 있는지 확인 (하나라도 빠지면 기록을 바꾸지 않는다)
  const have = new Set(await store.list(draftPartPrefix(u, rev)));
  for (let i = 0; i < count; i++) {
    if (!have.has(draftPartKey(u, rev, i))) throw new ApiError(400, '저장 조각이 빠졌어요. 다시 저장해 주세요.');
  }

  const meta: DraftMeta = { rev, count, name, slug, pageFrameId, savedAt: now() };
  await putJson(store, draftMetaKey(u), meta);

  // 이번 번호가 아닌 조각은 모두 지운다 (이전 초안과 중간에 실패한 올림의 조각)
  for (const key of await store.list(draftPartsPrefix(u))) {
    if (!key.startsWith(draftPartPrefix(u, rev))) await store.del(key);
  }
  return meta;
}
