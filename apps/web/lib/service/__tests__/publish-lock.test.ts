// 새 편집 화면 공개 잠금: 지금은 열림. 잠금 값을 넣으면 시험에서만 풀림, 실서비스에서는 시험 값이 통하지 않음, 서버는 아무것도 쓰지 않고 거절.
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '../../../app/api/figcraft/upload/route';
import { newEditorPublishLocked, PUBLISH_LOCKED_MESSAGE } from '../publish-lock';

const UNLOCK = { WEBAY_TEST_PUBLISH_UNLOCK: '1', WEBAY_FAKE_AUTH: '1', STORE: 'file' };
const LOCK = { WEBAY_TEST_PUBLISH_LOCK: '1', WEBAY_FAKE_AUTH: '1', STORE: 'file' };

describe('공개 잠금: 값', () => {
  it('지금 값은 열림', () => {
    expect(newEditorPublishLocked({})).toBe(false);
    expect(newEditorPublishLocked({ VERCEL: '1', VERCEL_ENV: 'production', STORE: 'supabase' })).toBe(false);
  });

  it('잠금 값을 넣으면 잠김', () => {
    expect(newEditorPublishLocked({}, true)).toBe(true);
    expect(newEditorPublishLocked({ STORE: 'file', WEBAY_FAKE_AUTH: '1' }, true)).toBe(true);
  });

  it('로컬 시험 서버에서 시험 값이 다 있으면 풀림', () => {
    expect(newEditorPublishLocked(UNLOCK, true)).toBe(false);
  });

  it('로컬 시험 서버에서는 시험 값으로 잠글 수 있고, 둘 다 있으면 잠김', () => {
    expect(newEditorPublishLocked(LOCK)).toBe(true);
    expect(newEditorPublishLocked({ ...UNLOCK, ...LOCK })).toBe(true);
  });

  it.each([
    ['Vercel 운영', { VERCEL: '1', VERCEL_ENV: 'production' }],
    ['Vercel 미리보기', { VERCEL: '1', VERCEL_ENV: 'preview' }],
    ['VERCEL_ENV 만', { VERCEL_ENV: 'production' }],
    ['Supabase 저장소', { STORE: 'supabase' }],
    ['Blob 저장소', { STORE: 'blob' }],
    // Vercel 시스템 환경 변수가 꺼져 있어 VERCEL 이 비고 STORE 도 없는 운영
    ['STORE 없음', { STORE: undefined }],
    ['가짜 로그인 없음', { WEBAY_FAKE_AUTH: undefined }],
  ])('%s: 시험 값이 통하지 않고 잠금 값을 그대로 따름', (_, env) => {
    expect(newEditorPublishLocked({ ...UNLOCK, ...env }, true)).toBe(true);
    expect(newEditorPublishLocked({ ...LOCK, ...env }, false)).toBe(false);
  });
});

describe('공개 잠금: /api/figcraft/upload', () => {
  const PNG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).toString('base64');
  const bodies = {
    begin: { step: 'begin', uploadId: 'upload-0001', slug: 'locktest', html: '<p>hi</p><img src="assets/a1b2c3d4.png">' },
    assets: { step: 'assets', uploadId: 'upload-0001', assets: [{ path: 'assets/a1b2c3d4.png', data: PNG }] },
    finish: { step: 'finish', uploadId: 'upload-0001' },
  };
  const post = (body: unknown, cookie = 'webay_fake_user=alice01') =>
    POST(new Request('http://localhost:3000/api/figcraft/upload', { method: 'POST', headers: { cookie }, body: JSON.stringify(body) }));
  let dir = '';
  const files = async () => (await readdir(dir, { recursive: true, withFileTypes: true })).filter((e) => e.isFile());

  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), 'webay-lock-'));
    vi.stubEnv('WEBAY_DATA_DIR', dir);
    vi.stubEnv('WEBAY_FAKE_AUTH', '1');
    vi.stubEnv('STORE', 'file');
    vi.stubEnv('VERCEL', '');
    vi.stubEnv('VERCEL_ENV', '');
    vi.stubEnv('WEBAY_TEST_PUBLISH_UNLOCK', '');
    vi.stubEnv('WEBAY_TEST_PUBLISH_LOCK', '');
  });
  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(dir, { recursive: true, force: true });
  });

  it.each(['begin', 'assets', 'finish'] as const)('잠겨 있으면 %s 는 같은 안내로 거절하고 아무 파일도 안 씀', async (step) => {
    vi.stubEnv('WEBAY_TEST_PUBLISH_LOCK', '1');
    const res = await post(bodies[step]);
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: PUBLISH_LOCKED_MESSAGE, code: 'publish-locked' });
    expect(await files()).toEqual([]);
  });

  it('시험 값 없이 검사 → 사진 → 공개를 모두 받는다', async () => {
    for (const step of ['begin', 'assets', 'finish'] as const) expect((await post(bodies[step])).status, step).toBe(200);
    expect((await files()).some((e) => e.name === 'a1b2c3d4.png')).toBe(true);
  });

  it.each(['begin', 'assets', 'finish'] as const)('로그인하지 않으면 %s 는 401 이고 아무 파일도 안 씀', async (step) => {
    expect((await post(bodies[step], '')).status).toBe(401);
    expect(await files()).toEqual([]);
  });
});
