// 로그인 세션: 사용자 id 와 만료 시각을 HMAC-SHA256 으로 서명한 값을 httpOnly 쿠키에 넣는다.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { SESSION_COOKIE } from './config';

export const SESSION_TTL_SEC = 60 * 60 * 24 * 30;

const nowSec = () => Math.floor(Date.now() / 1000);

/** 토큰 = base64url(JSON{u,exp}) + '.' + base64url(HMAC) */
export function signSession(userId: string, secret: string, now = nowSec()): string {
  const payload = Buffer.from(JSON.stringify({ u: userId, exp: now + SESSION_TTL_SEC })).toString('base64url');
  const sig = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

/** 맞으면 사용자 id, 위조·만료·형식 오류면 null */
export function verifySession(token: string | null | undefined, secret: string, now = nowSec()): string | null {
  if (!token) return null;
  const dot = token.lastIndexOf('.');
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const given = Buffer.from(token.slice(dot + 1), 'base64url');
  const expected = createHmac('sha256', secret).update(payload).digest();
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  let data: unknown;
  try {
    data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object') return null;
  const { u, exp } = data as { u?: unknown; exp?: unknown };
  if (typeof u !== 'string' || typeof exp !== 'number' || exp <= now) return null;
  return u;
}

/** Cookie 헤더에서 세션 토큰만 꺼낸다 */
export function readSessionToken(cookieHeader: string | null | undefined): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === SESSION_COOKIE) return rest.join('=') || null;
  }
  return null;
}

/** Set-Cookie 값. 운영에서는 Secure 를 붙인다. */
export function sessionCookie(token: string, secure: boolean): string {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SEC}${secure ? '; Secure' : ''}`;
}

export function clearSessionCookie(secure: boolean): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`;
}
