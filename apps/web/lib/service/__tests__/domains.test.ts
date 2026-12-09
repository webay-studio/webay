import { describe, expect, it, vi } from 'vitest';
import { attachSubdomain } from '../domains';

const VERCEL_ENV = { VERCEL_TOKEN: 'tok', VERCEL_PROJECT_ID: 'prj_1', VERCEL_TEAM_ID: 'team_1' };

describe('서브도메인 연결 (Vercel)', () => {
  it('토큰·프로젝트가 없으면 아무 요청도 하지 않는 로컬 모드', async () => {
    const fetch = vi.fn();
    const r = await attachSubdomain('soo', { env: {}, fetch });
    expect(r).toEqual({ mode: 'local', domain: 'soo.webay.art', attached: false });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('POST /v10/projects/{id}/domains 를 팀 옵션과 함께 부른다', async () => {
    const fetch = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => new Response('{}', { status: 200 }));
    const r = await attachSubdomain('soo', { env: { ...VERCEL_ENV, ROOT_DOMAIN: 'webay.art' }, fetch });
    expect(r).toEqual({ mode: 'vercel', domain: 'soo.webay.art', attached: true });
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.vercel.com/v10/projects/prj_1/domains?teamId=team_1');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer tok');
    expect(JSON.parse(init.body as string)).toEqual({ name: 'soo.webay.art' });
  });

  it('이미 붙어 있으면(409) 성공으로 본다', async () => {
    const fetch = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => new Response('{}', { status: 409 }));
    const r = await attachSubdomain('soo', { env: VERCEL_ENV, fetch });
    expect(r.attached).toBe(true);
  });

  it('그 밖의 실패는 오류로 돌려준다', async () => {
    const fetch = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => new Response('{}', { status: 403 }));
    await expect(attachSubdomain('soo', { env: VERCEL_ENV, fetch })).rejects.toThrow(/403/);
  });

  it('팀 ID 가 없으면 쿼리를 붙이지 않는다', async () => {
    const fetch = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => new Response('{}', { status: 200 }));
    await attachSubdomain('soo', { env: { VERCEL_TOKEN: 't', VERCEL_PROJECT_ID: 'p' }, fetch });
    expect(fetch.mock.calls[0]?.[0]).toBe('https://api.vercel.com/v10/projects/p/domains');
  });
});
