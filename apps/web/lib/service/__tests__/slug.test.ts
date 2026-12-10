import { describe, expect, it } from 'vitest';
import { RESERVED_SLUGS, slugProblem, isSlugShape } from '../slug';
import { checkSlug, publishSite } from '../publish';
import { tempEnv } from './helpers';

describe('주소 이름 규칙', () => {
  it('소문자 영문·숫자·하이픈, 3~30자는 통과', () => {
    expect(slugProblem('soo-academy')).toBeNull();
    expect(slugProblem('abc')).toBeNull();
    expect(slugProblem('a'.repeat(30))).toBeNull();
    expect(slugProblem('r2d2')).toBeNull();
  });

  it('길이·문자·하이픈 위치를 막는다', () => {
    expect(slugProblem('ab')).toMatch(/3~30자/);
    expect(slugProblem('a'.repeat(31))).toMatch(/3~30자/);
    expect(slugProblem('Soo')).toMatch(/소문자/);
    expect(slugProblem('soo_academy')).toMatch(/소문자/);
    expect(slugProblem('soo.academy')).toMatch(/소문자/);
    expect(slugProblem('-soo')).toMatch(/하이픈/);
    expect(slugProblem('soo-')).toMatch(/하이픈/);
    expect(slugProblem('')).toMatch(/적어/);
    expect(slugProblem(undefined)).toMatch(/적어/);
  });

  it('금지어는 모두 막는다', () => {
    for (const word of ['www', 'demo', 'admin', 'api', 'app', 'mail', 'studio', 'login', 'signup', 'my', 'static', 'assets', 'blog', 'help', 'support', 'dev', 'test', 'vercel']) {
      expect(RESERVED_SLUGS.has(word)).toBe(true);
    }
    expect(slugProblem('vercel')).toMatch(/쓸 수 없어요/);
    expect(slugProblem('admin')).toMatch(/쓸 수 없어요/);
    expect(slugProblem('demo')).toMatch(/쓸 수 없어요/);
  });

  it('읽기 경로용 형식 검사는 하이픈 위치와 길이를 본다', () => {
    expect(isSlugShape('soo-academy')).toBe(true);
    expect(isSlugShape('-soo')).toBe(false);
    expect(isSlugShape('ab')).toBe(false);
    expect(isSlugShape('../etc')).toBe(false);
  });
});

describe('주소 중복 (두 사용자)', () => {
  it('처음 공개한 사람이 주소를 갖고, 다른 사람은 확인에서도 공개에서도 막힌다', async () => {
    const { store, records } = await tempEnv();
    expect(await checkSlug(records, 'alice01', 'shared-name')).toEqual({ ok: true });
    await publishSite(store, records, 'alice01', 'shared-name', { env: {} });

    expect(await checkSlug(records, 'bobby01', 'shared-name')).toEqual({ ok: false, code: 'taken', reason: '이미 다른 사람이 쓰는 주소예요.' });
    await expect(publishSite(store, records, 'bobby01', 'shared-name', { env: {} })).rejects.toMatchObject({ status: 409 });
  });

  it('금지어는 공개도 막는다', async () => {
    const { store, records } = await tempEnv();
    await expect(publishSite(store, records, 'alice01', 'www', { env: {} })).rejects.toMatchObject({ status: 400 });
    expect((await checkSlug(records, 'alice01', 'api')).ok).toBe(false);
  });
});
