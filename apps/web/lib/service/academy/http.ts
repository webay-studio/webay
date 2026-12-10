// /api/admin/* 공통: 로그인 확인(401), 다른 사이트에서 보낸 변경 요청 막기(403), 저장소 고르기.
import { ApiError } from '../errors';
import { requireUser, withApi } from '../http';
import { getRecords } from '../db';
import { getStore } from '../store';
import { repoFor, type AcademyRepo } from './repository';

export interface AdminCtx {
  u: string;
  repo: AcademyRepo;
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * 바꾸는 요청(POST/PUT/PATCH/DELETE)에 Origin 이 붙어 오면 요청 받은 주소와 같아야 한다.
 * 공개 사이트(<slug>.webay.art)는 같은 사이트로 쳐서 로그인 쿠키가 따라가므로, 남의 공개 페이지가
 * 원장님 브라우저로 관리 API 를 부르는 것을 여기서 막는다.
 */
export function assertSameOrigin(req: Request): void {
  if (SAFE_METHODS.has(req.method)) return;
  const origin = req.headers.get('origin');
  if (!origin) return;
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? new URL(req.url).host;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new ApiError(403, '허용되지 않은 요청이에요.');
  }
  if (originHost !== host) throw new ApiError(403, '허용되지 않은 요청이에요.');
}

export function adminApi(req: Request, fn: (ctx: AdminCtx) => Promise<unknown>): Promise<Response> {
  return withApi(async () => {
    const u = await requireUser(req);
    assertSameOrigin(req);
    return Response.json(await fn({ u, repo: repoFor(getStore(), getRecords()) }));
  });
}
