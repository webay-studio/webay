// 시험용 가짜 로그인: WEBAY_FAKE_AUTH=1 일 때만 켜지고, 운영(VERCEL=1 또는 STORE=blob)에서는 값이 있어도 절대 켜지지 않는다.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GET as fakeLogin } from '@/app/api/auth/fake-login/route';
import { fakeAuthEnabled, fakeUserFromCookieHeader } from '../auth-fake';
import { currentUser } from '../http';

const KEYS = ['WEBAY_FAKE_AUTH', 'VERCEL', 'STORE', 'NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'];
const saved: Record<string, string | undefined> = {};

beforeEach(() => {
  for (const k of KEYS) {
    saved[k] = process.env[k];
    delete process.env[k];
  }
});
afterEach(() => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

describe('가짜 로그인은 WEBAY_FAKE_AUTH=1 이고 운영이 아닐 때만 켜진다', () => {
  it('플래그가 없거나 1 이 아니면 꺼짐', () => {
    expect(fakeAuthEnabled({})).toBe(false);
    expect(fakeAuthEnabled({ WEBAY_FAKE_AUTH: '0' })).toBe(false);
    expect(fakeAuthEnabled({ WEBAY_FAKE_AUTH: 'true' })).toBe(false);
  });

  it('로컬(플래그 1, 운영 표시 없음)에서는 켜짐', () => {
    expect(fakeAuthEnabled({ WEBAY_FAKE_AUTH: '1' })).toBe(true);
  });

  it('운영 표시(VERCEL=1, STORE=blob)가 있으면 플래그가 있어도 꺼짐', () => {
    expect(fakeAuthEnabled({ WEBAY_FAKE_AUTH: '1', VERCEL: '1' })).toBe(false);
    expect(fakeAuthEnabled({ WEBAY_FAKE_AUTH: '1', STORE: 'blob' })).toBe(false);
  });

  it('운영에서는 가짜 쿠키가 있어도 사용자로 인정하지 않는다', () => {
    const cookie = 'webay_fake_user=alice01';
    expect(fakeUserFromCookieHeader(cookie, { WEBAY_FAKE_AUTH: '1' })).toBe('alice01');
    expect(fakeUserFromCookieHeader(cookie, { WEBAY_FAKE_AUTH: '1', VERCEL: '1' })).toBeNull();
    expect(fakeUserFromCookieHeader(cookie, { WEBAY_FAKE_AUTH: '1', STORE: 'blob' })).toBeNull();
  });

  it('쿠키 값이 이상하면(공백·기호·너무 긺) 인정하지 않는다', () => {
    const env = { WEBAY_FAKE_AUTH: '1' };
    expect(fakeUserFromCookieHeader('webay_fake_user=../etc', env)).toBeNull();
    expect(fakeUserFromCookieHeader(`webay_fake_user=${'a'.repeat(65)}`, env)).toBeNull();
    expect(fakeUserFromCookieHeader('other=alice01', env)).toBeNull();
  });
});

describe('가짜 로그인 주소 (/api/auth/fake-login)', () => {
  const get = (q: string) => fakeLogin(new Request(`http://localhost:3000/api/auth/fake-login${q}`));

  it('로컬에서 켜면 쿠키를 심고, 그 쿠키로 currentUser 가 같은 id 를 돌려준다', async () => {
    process.env.WEBAY_FAKE_AUTH = '1';
    const r = await get('?user=alice01');
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true, user: { id: 'alice01' } });
    const setCookie = r.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('webay_fake_user=alice01');
    expect(setCookie).toContain('HttpOnly');
    expect(await currentUser(new Request('http://localhost:3000/', { headers: { cookie: 'webay_fake_user=alice01' } }))).toBe('alice01');
  });

  it('id 가 없거나 규칙에 맞지 않으면 400', async () => {
    process.env.WEBAY_FAKE_AUTH = '1';
    expect((await get('')).status).toBe(400);
    expect((await get('?user=' + encodeURIComponent('a b'))).status).toBe(400);
  });

  it('플래그가 꺼져 있으면 404 (주소 자체가 없는 것처럼)', async () => {
    expect((await get('?user=alice01')).status).toBe(404);
  });

  it('운영 표시가 있으면 플래그가 있어도 404, 쿠키도 심지 않는다', async () => {
    process.env.WEBAY_FAKE_AUTH = '1';
    process.env.VERCEL = '1';
    const r = await get('?user=alice01');
    expect(r.status).toBe(404);
    expect(r.headers.get('set-cookie')).toBeNull();
    expect(await currentUser(new Request('http://localhost:3000/', { headers: { cookie: 'webay_fake_user=alice01' } }))).toBeNull();
  });
});

describe('currentUser (Supabase 설정 없음·운영 가짜 쿠키)', () => {
  it('Supabase 설정도 없고 가짜 로그인도 없으면 null (앱은 죽지 않는다)', async () => {
    expect(await currentUser(new Request('http://localhost:3000/'))).toBeNull();
  });

  it('운영에서 가짜 쿠키를 보내도 null', async () => {
    process.env.WEBAY_FAKE_AUTH = '1';
    process.env.STORE = 'blob';
    expect(await currentUser(new Request('http://localhost:3000/', { headers: { cookie: 'webay_fake_user=alice01' } }))).toBeNull();
  });
});
