import { describe, expect, it } from 'vitest';
import { hashPassword, loginIdProblem, passwordProblem, verifyPassword } from '../password';

describe('비밀번호 해시', () => {
  it('맞는 비밀번호만 통과한다', async () => {
    const h = await hashPassword('correct-horse');
    expect(await verifyPassword('correct-horse', h)).toBe(true);
    expect(await verifyPassword('correct-horse!', h)).toBe(false);
    expect(await verifyPassword('', h)).toBe(false);
  });

  it('원문을 저장하지 않고 같은 비밀번호도 매번 다른 해시가 된다(salt)', async () => {
    const a = await hashPassword('same-password');
    const b = await hashPassword('same-password');
    expect(a).not.toContain('same-password');
    expect(a).not.toBe(b);
    expect(a.startsWith('scrypt$')).toBe(true);
  });

  it('형식이 깨진 저장값은 거부한다', async () => {
    expect(await verifyPassword('x', 'md5$abc$def')).toBe(false);
    expect(await verifyPassword('x', 'scrypt$$')).toBe(false);
    expect(await verifyPassword('x', 'garbage')).toBe(false);
  });
});

describe('아이디·비밀번호 규칙', () => {
  it('아이디는 영문 소문자·숫자 4~20자', () => {
    expect(loginIdProblem('abcd')).toBeNull();
    expect(loginIdProblem('user2026')).toBeNull();
    expect(loginIdProblem('abc')).toMatch(/4~20자/);
    expect(loginIdProblem('Admin1')).toMatch(/4~20자/);
    expect(loginIdProblem('a'.repeat(21))).toMatch(/4~20자/);
    expect(loginIdProblem('has-dash')).toMatch(/4~20자/);
    expect(loginIdProblem(undefined)).toMatch(/4~20자/);
  });

  it('비밀번호는 최소 8자', () => {
    expect(passwordProblem('1234567')).toMatch(/8자 이상/);
    expect(passwordProblem('12345678')).toBeNull();
    expect(passwordProblem(12345678)).toMatch(/8자 이상/);
  });
});
