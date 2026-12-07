import { describe, expect, it } from 'vitest';
import { login, signup } from '../accounts';
import { tempStore } from './helpers';

describe('가입·로그인', () => {
  it('가입하면 로그인이 된다', async () => {
    const store = await tempStore();
    expect(await signup(store, 'soo2026', 'password-1')).toEqual({ id: 'soo2026' });
    expect(await login(store, 'soo2026', 'password-1')).toEqual({ id: 'soo2026' });
  });

  it('같은 아이디로 다시 가입하면 막는다', async () => {
    const store = await tempStore();
    await signup(store, 'soo2026', 'password-1');
    await expect(signup(store, 'soo2026', 'password-2')).rejects.toMatchObject({ status: 409 });
  });

  it('동시에 같은 아이디로 가입해도 한 명만 성공한다', async () => {
    const store = await tempStore();
    const results = await Promise.allSettled([signup(store, 'racer01', 'password-1'), signup(store, 'racer01', 'password-2')]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  });

  it('틀린 비밀번호·없는 아이디는 같은 한국어 문장으로 막는다', async () => {
    const store = await tempStore();
    await signup(store, 'soo2026', 'password-1');
    const wrongPw = login(store, 'soo2026', 'nope-nope');
    const noUser = login(store, 'nobody1', 'password-1');
    await expect(wrongPw).rejects.toMatchObject({ status: 401, message: '아이디 또는 비밀번호가 맞지 않아요.' });
    await expect(noUser).rejects.toMatchObject({ status: 401, message: '아이디 또는 비밀번호가 맞지 않아요.' });
  });

  it('규칙에 맞지 않는 가입 값은 400 한국어 오류', async () => {
    const store = await tempStore();
    await expect(signup(store, 'ab', 'password-1')).rejects.toMatchObject({ status: 400 });
    await expect(signup(store, 'soo2026', 'short')).rejects.toMatchObject({ status: 400, message: expect.stringContaining('8자') });
  });

  it('비밀번호는 원문이 아니라 해시로 저장된다', async () => {
    const store = await tempStore();
    await signup(store, 'soo2026', 'password-1');
    const { readFile } = await import('node:fs/promises');
    const { join } = await import('node:path');
    const raw = await readFile(join(store['root'] as string, 'users', 'soo2026.json'), 'utf8');
    expect(raw).not.toContain('password-1');
    expect(raw).toContain('scrypt$');
  });
});
