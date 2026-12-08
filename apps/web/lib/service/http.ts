// 라우트 핸들러 공통: JSON 응답, 오류 모양, 세션 확인, 요청 본문 읽기.
import { isHosted, sessionSecret } from './config';
import { ApiError } from './errors';
import { MAX_UPLOAD_BYTES } from './files';
import { readSessionToken, sessionCookie, signSession, verifySession } from './session';

export const jsonError = (status: number, error: string): Response => Response.json({ error }, { status });

/** 오류를 {error:'한국어'} + 4xx 로 바꾼다. 예상 밖 오류는 기록만 하고 일반 문장을 보낸다. */
export async function withApi(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof ApiError) return jsonError(e.status, e.message);
    console.error('[webay]', e);
    return jsonError(500, '처리 중 문제가 생겼어요. 잠시 뒤 다시 해 주세요.');
  }
}

/** 세션 쿠키가 맞으면 사용자 id, 아니면 null */
export function currentUser(req: Request): string | null {
  return verifySession(readSessionToken(req.headers.get('cookie')), sessionSecret());
}

export function requireUser(req: Request): string {
  const id = currentUser(req);
  if (!id) throw new ApiError(401, '로그인이 필요해요.');
  return id;
}

/** 로그인 성공 응답: 본문 + 세션 쿠키 */
export function sessionJson(userId: string, body: unknown): Response {
  const token = signSession(userId, sessionSecret());
  return Response.json(body, { headers: { 'set-cookie': sessionCookie(token, isHosted()) } });
}

/** JSON 본문 읽기. 비어 있으면 빈 객체. 깨졌으면 400. */
export async function readJson(req: Request): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (!text.trim()) return {};
  try {
    const v = JSON.parse(text);
    if (v && typeof v === 'object' && !Array.isArray(v)) return v as Record<string, unknown>;
  } catch {
    // 아래에서 같은 오류로 처리
  }
  throw new ApiError(400, '보내 주신 내용을 읽지 못했어요.');
}

/** 원본 바이트 읽기 (사진 올리기). 너무 크면 413. */
export async function readBytes(req: Request, limit = MAX_UPLOAD_BYTES): Promise<Uint8Array> {
  if (Number(req.headers.get('content-length') ?? 0) > limit) throw new ApiError(413, '사진이 너무 커요. 25MB 이하로 올려 주세요.');
  const buf = new Uint8Array(await req.arrayBuffer());
  if (buf.byteLength > limit) throw new ApiError(413, '사진이 너무 커요. 25MB 이하로 올려 주세요.');
  return buf;
}

/** 로컬 개발 서버의 포트 (주소 만들 때 씀). */
export function portOf(req: Request): string {
  return new URL(req.url).port || '3000';
}
