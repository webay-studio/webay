// 시험용 가짜 로그인 (Supabase 없이 테스트·e2e·로컬에서 쓴다).
// 켜는 법: 환경변수 WEBAY_FAKE_AUTH=1. 단, 운영(isHosted)이면 값이 있어도 절대 켜지지 않는다.
// 쓰는 법: GET /api/auth/fake-login?user=<id> 가 쿠키 webay_fake_user=<id> 를 심는다.
// 이 쿠키가 있으면 currentUser() 는 Supabase 를 보지 않고 그 id 를 사용자로 인정한다.
import { isHosted } from './config';
import { cookieValue } from './cookies';

export const FAKE_AUTH_COOKIE = 'webay_fake_user';
const FAKE_ID = /^[A-Za-z0-9_-]{1,64}$/;

type Env = Record<string, string | undefined>;

export function fakeAuthEnabled(env: Env = process.env): boolean {
  return env.WEBAY_FAKE_AUTH === '1' && !isHosted(env);
}

export function isValidFakeId(id: string): boolean {
  return FAKE_ID.test(id);
}

/** 가짜 로그인이 켜져 있고 쿠키가 맞으면 그 id, 아니면 null */
export function fakeUserFromCookieHeader(header: string | null | undefined, env: Env = process.env): string | null {
  if (!fakeAuthEnabled(env)) return null;
  const id = cookieValue(header, FAKE_AUTH_COOKIE);
  return id && isValidFakeId(id) ? id : null;
}

export function fakeLoginCookie(id: string): string {
  return `${FAKE_AUTH_COOKIE}=${encodeURIComponent(id)}; Path=/; HttpOnly; SameSite=Lax`;
}

export function clearFakeCookie(): string {
  return `${FAKE_AUTH_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}
