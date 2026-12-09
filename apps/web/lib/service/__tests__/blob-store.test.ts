import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sdk = vi.hoisted(() => ({
  list: vi.fn(),
  put: vi.fn(),
  del: vi.fn(),
}));
vi.mock('@vercel/blob', () => sdk);

import { BlobStore, baseFromToken, baseFromUrl } from '../store/blob';

const BASE = 'https://abc123.public.blob.vercel-storage.com';
const TOKEN = 'vercel_blob_rw_ABC123_secretsecret';

// 가짜 Blob 공개 주소: files 에 있는 것만 200, 나머지는 404
let files: Map<string, string>;
const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
  const body = files.get(String(url));
  if (body === undefined) return new Response('not found', { status: 404 });
  return new Response(init?.method === 'HEAD' ? null : body, { status: 200 });
});

beforeEach(() => {
  files = new Map();
  sdk.list.mockReset();
  sdk.put.mockReset();
  sdk.del.mockReset();
  fetchMock.mockClear();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('BlobStore 읽기는 list 없이 주소로 바로', () => {
  it('BLOB_BASE_URL 이 있으면 get 할 때 list 를 한 번도 부르지 않는다', async () => {
    files.set(`${BASE}/sites/u1/site.json`, '{"a":1}');
    const s = new BlobStore(TOKEN, { baseUrl: `${BASE}/` });
    for (let i = 0; i < 5; i++) {
      const b = await s.get('sites/u1/site.json');
      expect(new TextDecoder().decode(b!)).toBe('{"a":1}');
    }
    expect(await s.get('sites/u1/none.json')).toBeNull();
    expect(sdk.list).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledWith(`${BASE}/sites/u1/site.json`, expect.anything());
  });

  it('주소를 모르면 처음 1회만 list 로 알아내 기억한다', async () => {
    sdk.list.mockResolvedValue({ blobs: [{ url: `${BASE}/x/y.json`, pathname: 'x/y.json' }], hasMore: false });
    files.set(`${BASE}/a.json`, 'A');
    const s = new BlobStore('not-a-vercel-token');
    const got = await Promise.all([s.get('a.json'), s.get('a.json'), s.get('b.json')]);
    expect(got.map((b) => (b ? new TextDecoder().decode(b) : null))).toEqual(['A', 'A', null]);
    await s.get('a.json');
    expect(sdk.list).toHaveBeenCalledTimes(1);
    expect(sdk.list).toHaveBeenCalledWith(expect.objectContaining({ limit: 1 }));
  });

  it('저장소가 비어 있으면 토큰에서 주소를 만든다', async () => {
    sdk.list.mockResolvedValue({ blobs: [], hasMore: false });
    const s = new BlobStore(TOKEN);
    expect(await s.get('a.json')).toBeNull();
    expect(await s.get('a.json')).toBeNull();
    expect(sdk.list).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenLastCalledWith(`${BASE}/a.json`, expect.anything());
  });

  it('put 결과 주소로 기본 주소를 배우면 list 없이 읽는다', async () => {
    sdk.put.mockImplementation(async (key: string, body: string) => {
      files.set(`${BASE}/${key}`, body);
      return { url: `${BASE}/${key}`, pathname: key };
    });
    const s = new BlobStore(TOKEN);
    await s.put('sites/u2/site.json', 'hello');
    expect(new TextDecoder().decode((await s.get('sites/u2/site.json'))!)).toBe('hello');
    expect(sdk.list).not.toHaveBeenCalled();
  });

  it('putIfAbsent: 이미 있으면 false, 확인에 list 를 쓰지 않는다', async () => {
    files.set(`${BASE}/k.json`, 'old');
    sdk.put.mockRejectedValue(new Error('already exists'));
    const s = new BlobStore(TOKEN, { baseUrl: BASE });
    expect(await s.putIfAbsent('k.json', 'new')).toBe(false);
    await expect(s.putIfAbsent('other.json', 'new')).rejects.toThrow('already exists');
    expect(sdk.list).not.toHaveBeenCalled();
  });

  it('del 은 주소로 지우고 list 를 쓰지 않는다', async () => {
    const s = new BlobStore(TOKEN, { baseUrl: BASE });
    await s.del('sites/u1/site.json');
    expect(sdk.del).toHaveBeenCalledWith(`${BASE}/sites/u1/site.json`, { token: TOKEN });
    expect(sdk.list).not.toHaveBeenCalled();
  });

  it('Store.list 는 그대로 list 로 모든 키를 모은다', async () => {
    sdk.list
      .mockResolvedValueOnce({ blobs: [{ url: `${BASE}/p/1`, pathname: 'p/1' }], hasMore: true, cursor: 'c' })
      .mockResolvedValueOnce({ blobs: [{ url: `${BASE}/p/2`, pathname: 'p/2' }], hasMore: false });
    const s = new BlobStore(TOKEN, { baseUrl: BASE });
    expect(await s.list('p/')).toEqual(['p/1', 'p/2']);
    expect(sdk.list).toHaveBeenCalledTimes(2);
  });

  it('잘못된 키는 막는다', async () => {
    const s = new BlobStore(TOKEN, { baseUrl: BASE });
    await expect(s.get('../x')).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('기본 주소 알아내기', () => {
  it('토큰과 주소에서', () => {
    expect(baseFromToken(TOKEN)).toBe(BASE);
    expect(baseFromToken('엉뚱한값')).toBeNull();
    expect(baseFromUrl(`${BASE}/a/b.json`, 'a/b.json')).toBe(BASE);
    expect(baseFromUrl(`${BASE}/a/b-XyZ.json`, 'a/b.json')).toBeNull();
  });
});
