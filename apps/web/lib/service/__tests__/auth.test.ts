// 로그인 공용 조각: 쿠키 읽기, 로그인 뒤 돌아갈 주소 검사, Supabase 설정 고르기.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { isProtectedPath, safeNextPath } from '../auth-paths';
import { cookieValue, parseCookieHeader } from '../cookies';
import { pickSupabaseConfig, serverSupabaseConfig } from '../supabase/env';

const KEYS = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'];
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

describe('쿠키 헤더 읽기', () => {
  it('이름=값 쌍을 나누고, 값의 = 와 인코딩을 처리한다', () => {
    expect(parseCookieHeader('a=1; b=x%20y; c=p=q')).toEqual([
      { name: 'a', value: '1' },
      { name: 'b', value: 'x y' },
      { name: 'c', value: 'p=q' },
    ]);
    expect(parseCookieHeader(null)).toEqual([]);
    expect(cookieValue('webay_fake_user=alice01', 'webay_fake_user')).toBe('alice01');
    expect(cookieValue('x=1', 'webay_fake_user')).toBeNull();
  });
});

describe('로그인 뒤 돌아갈 주소', () => {
  it('사이트 안의 경로만 허용하고, 다른 곳으로 보내는 값은 기본(/my)으로 바꾼다', () => {
    expect(safeNextPath('/my/manage')).toBe('/my/manage');
    expect(safeNextPath(null)).toBe('/my');
    expect(safeNextPath('https://evil.example/')).toBe('/my');
    expect(safeNextPath('//evil.example/')).toBe('/my');
    expect(safeNextPath('/\\evil.example')).toBe('/my');
    expect(safeNextPath('my')).toBe('/my');
  });

  it('로그인이 필요한 화면은 /my 와 그 아래', () => {
    expect(isProtectedPath('/my')).toBe(true);
    expect(isProtectedPath('/my/manage')).toBe(true);
    expect(isProtectedPath('/myhome')).toBe(false);
    expect(isProtectedPath('/login')).toBe(false);
    expect(isProtectedPath('/sites/saebom')).toBe(false);
  });
});

describe('Supabase 설정 고르기', () => {
  it('URL 이나 키가 없으면 null', () => {
    expect(pickSupabaseConfig(undefined, 'k')).toBeNull();
    expect(pickSupabaseConfig('https://x.supabase.co', '  ')).toBeNull();
    expect(serverSupabaseConfig()).toBeNull();
  });

  it('공개키는 PUBLISHABLE 을 먼저 쓰고, 없으면 옛 이름 ANON 을 쓴다', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key';
    expect(serverSupabaseConfig()).toEqual({ url: 'https://x.supabase.co', key: 'anon-key' });
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'publishable-key';
    expect(serverSupabaseConfig()).toEqual({ url: 'https://x.supabase.co', key: 'publishable-key' });
  });
});
