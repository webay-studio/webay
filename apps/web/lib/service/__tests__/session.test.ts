import { describe, expect, it } from 'vitest';
import { readSessionToken, SESSION_TTL_SEC, signSession, verifySession } from '../session';

const SECRET = 'test-secret-1';
const NOW = 1_800_000_000;

describe('세션 쿠키 서명', () => {
  it('서명한 사용자 id 를 그대로 돌려준다', () => {
    const t = signSession('soo', SECRET, NOW);
    expect(verifySession(t, SECRET, NOW + 10)).toBe('soo');
  });

  it('다른 비밀값으로 만든 토큰은 거부한다', () => {
    const t = signSession('soo', 'other-secret', NOW);
    expect(verifySession(t, SECRET, NOW)).toBeNull();
  });

  it('내용을 바꾸면 거부한다 (사용자 id 위조)', () => {
    const t = signSession('soo', SECRET, NOW);
    const [payload, sig] = t.split('.');
    const forged = Buffer.from(JSON.stringify({ u: 'admin', exp: NOW + 999 })).toString('base64url');
    expect(verifySession(`${forged}.${sig}`, SECRET, NOW)).toBeNull();
    expect(verifySession(`${payload}x.${sig}`, SECRET, NOW)).toBeNull();
  });

  it('서명 자리를 비우거나 형식이 아니면 거부한다', () => {
    const t = signSession('soo', SECRET, NOW);
    expect(verifySession(t.split('.')[0] + '.', SECRET, NOW)).toBeNull();
    expect(verifySession('no-dot-here', SECRET, NOW)).toBeNull();
    expect(verifySession('', SECRET, NOW)).toBeNull();
    expect(verifySession(null, SECRET, NOW)).toBeNull();
    expect(verifySession(undefined, SECRET, NOW)).toBeNull();
  });

  it('만료된 토큰은 거부한다', () => {
    const t = signSession('soo', SECRET, NOW);
    expect(verifySession(t, SECRET, NOW + SESSION_TTL_SEC)).toBeNull();
    expect(verifySession(t, SECRET, NOW + SESSION_TTL_SEC - 1)).toBe('soo');
  });

  it('쿠키 헤더에서 세션 값만 꺼낸다', () => {
    const t = signSession('soo', SECRET, NOW);
    expect(readSessionToken(`theme=dark; webay_session=${t}; x=1`)).toBe(t);
    expect(readSessionToken('theme=dark')).toBeNull();
    expect(readSessionToken(null)).toBeNull();
  });
});
