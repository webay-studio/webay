// SupabaseStore 시험: 진짜 @supabase/supabase-js 클라이언트에 가짜 fetch(메모리 Storage 서버)를 끼운다.
// 실제 Supabase 에는 아무 요청도 가지 않는다.
import { createClient } from '@supabase/supabase-js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { storeKind } from '../config';
import { StoreRecords } from '../db/store-records';
import { commitDraft, draftPartKey, readDraftMeta, readDraftPart, savePart } from '../figcraft-draft';
import { publishSite } from '../publish';
import { serveSite } from '../serve';
import { keys, loadState } from '../sites';
import { getStore, setStoreForTest } from '../store';
import { decodeKey, encodeKey, STORAGE_BUCKET, SupabaseStore } from '../store/supabase';
import { getJson, putJson, textOf } from '../store/types';
import { tempStore } from './helpers';

const URL_ = 'https://fake.supabase.co';
/** Supabase 서버가 받는 키 글자 (supabase/storage 의 VALID_OBJECT_KEY) */
const SERVER_KEY = /^[A-Za-z0-9_/!.*'() &$=@;:+,?-]*$/;

type Failure = 'forbidden' | 'network' | 'no-bucket';

/** 메모리 Storage 서버. legacy=true 면 옛 오류 모양(HTTP 400 + statusCode), 아니면 새 모양(code). */
function fakeStorage(opts: { legacy?: boolean; maxPage?: number } = {}) {
  const files = new Map<string, { body: Uint8Array; type: string }>();
  const requests: Array<{ method: string; url: URL; cache?: string; headers: Headers }> = [];
  const state: { fail?: Failure } = {};

  const error = (status: number, code: string, message: string) =>
    Response.json(
      opts.legacy ? { statusCode: String(status), error: code, message } : { statusCode: String(status), code, error: code, message },
      { status: opts.legacy ? 400 : status },
    );

  const fetch_ = async (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
    const url = new URL(String(input));
    const method = init.method ?? 'GET';
    const headers = new Headers(init.headers);
    requests.push({ method, url, cache: init.cache, headers });
    if (state.fail === 'network') throw new TypeError('fetch failed');
    if (state.fail === 'forbidden') return error(403, 'AccessDenied', 'new row violates row-level security policy');
    const route = decodeURIComponent(url.pathname).replace('/storage/v1/object/', '');

    if (method === 'POST' && route === `list/${STORAGE_BUCKET}`) {
      const { prefix, limit, offset } = JSON.parse(String(init.body)) as { prefix: string; limit: number; offset: number };
      const dir = prefix && !prefix.endsWith('/') ? `${prefix}/` : prefix;
      const rows = new Map<string, { name: string; id: string | null }>();
      for (const key of files.keys()) {
        if (!key.startsWith(dir)) continue;
        const [name, ...rest] = key.slice(dir.length).split('/');
        rows.set(rest.length ? `${name}/` : name, { name, id: rest.length ? null : key });
      }
      const sorted = [...rows.values()].sort((a, b) => a.name.localeCompare(b.name));
      return Response.json(sorted.slice(offset, offset + Math.min(limit, opts.maxPage ?? limit)));
    }

    if (state.fail === 'no-bucket') return error(404, 'NoSuchBucket', 'Bucket not found');
    if (method === 'DELETE' && route === STORAGE_BUCKET) {
      const { prefixes } = JSON.parse(String(init.body)) as { prefixes: string[] };
      return Response.json(prefixes.filter((p) => files.delete(p)).map((name) => ({ name })));
    }

    const key = route.slice(STORAGE_BUCKET.length + 1);
    if (!SERVER_KEY.test(key)) return error(400, 'InvalidKey', `Invalid key: ${key}`);
    if (method === 'GET') {
      const hit = files.get(key);
      if (!hit) return error(404, opts.legacy ? 'not_found' : 'NoSuchKey', 'Object not found');
      return new Response(hit.body as unknown as BodyInit, { headers: { 'content-type': hit.type } });
    }
    if (method === 'POST') {
      if (headers.get('x-upsert') !== 'true' && files.has(key)) {
        return error(409, opts.legacy ? 'Duplicate' : 'ResourceAlreadyExists', 'The resource already exists');
      }
      files.set(key, { body: new Uint8Array(init.body as Uint8Array), type: headers.get('content-type') ?? '' });
      return Response.json({ Id: key, Key: `${STORAGE_BUCKET}/${key}` });
    }
    throw new Error(`가짜 서버가 모르는 요청: ${method} ${route}`);
  };

  const client = createClient(URL_, 'fake-secret', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: fetch_ as typeof fetch },
  });
  return { store: new SupabaseStore(client), files, requests, state };
}

const text = async (p: Promise<Uint8Array | null>) => {
  const b = await p;
  return b ? textOf(b) : null;
};

afterEach(() => {
  vi.unstubAllEnvs();
  setStoreForTest(undefined);
});

describe('키 바꾸기', () => {
  it('서버가 받는 글자로 바꾸고 그대로 되돌린다', () => {
    for (const key of ['sites/u1/images/우리 학원 사진-2.PNG', 'a/b_c!d%e#f?g&h+i.json', 'x/😀/[1]{2}~.txt', 'published/saebom/index.html']) {
      const enc = encodeKey(key);
      expect(enc).toMatch(SERVER_KEY);
      expect(enc).not.toMatch(/[_%#?]/);
      expect(decodeKey(enc)).toBe(key);
    }
    expect(encodeKey('published/saebom/index.html')).toBe('published/saebom/index.html');
  });
});

describe.each([['옛 오류 모양', true], ['새 오류 모양', false]])('SupabaseStore (%s)', (_name, legacy) => {
  it('get·put·del, 한글 이름, 덮어쓰기', async () => {
    const { store, requests } = fakeStorage({ legacy });
    expect(await store.get('sites/u1/없음.json')).toBeNull();
    await store.put('sites/u1/images/교실 사진_1.jpg', 'A');
    expect(await text(store.get('sites/u1/images/교실 사진_1.jpg'))).toBe('A');
    await store.put('sites/u1/images/교실 사진_1.jpg', 'B');
    expect(await text(store.get('sites/u1/images/교실 사진_1.jpg'))).toBe('B');
    await store.put('empty.txt', '');
    expect(await text(store.get('empty.txt'))).toBe('');
    await putJson(store, 'j.json', { 이름: '새봄' });
    expect(await getJson(store, 'j.json')).toEqual({ 이름: '새봄' });
    await store.del('j.json');
    await store.del('j.json'); // 없어도 오류 아님
    expect(await store.get('j.json')).toBeNull();

    const upload = requests.find((r) => r.method === 'POST')!;
    expect(upload.headers.get('cache-control')).toBe('max-age=0');
    expect(upload.headers.get('content-type')).toBe('image/jpeg');
    const reads = requests.filter((r) => r.method === 'GET');
    expect(reads.every((r) => r.cache === 'no-store')).toBe(true);
    expect(new Set(reads.map((r) => r.url.searchParams.get('cacheNonce'))).size).toBe(reads.length);
  });

  it('putIfAbsent: 이미 있으면 false, 동시에 불러도 한쪽만 true', async () => {
    const { store } = fakeStorage({ legacy });
    expect(await store.putIfAbsent('claims/한글.json', '1')).toBe(true);
    expect(await store.putIfAbsent('claims/한글.json', '2')).toBe(false);
    expect(await text(store.get('claims/한글.json'))).toBe('1');
    const both = await Promise.all([store.putIfAbsent('c.json', 'x'), store.putIfAbsent('c.json', 'y')]);
    expect(both.sort()).toEqual([false, true]);
  });

  it('list: 하위 폴더와 다음 쪽까지, 원래 키로', async () => {
    const { store } = fakeStorage({ legacy, maxPage: 40 }); // 서버가 한 쪽을 더 적게 줘도 다 모은다
    const many = Array.from({ length: 230 }, (_, i) => `sites/u_1/images/사진${i}.png`);
    const deep = ['sites/u_1/figcraft-draft/parts/rev-1/0', 'sites/u_1/site.json'];
    for (const k of [...many, ...deep, 'sites/ux1/site.json']) await store.put(k, '.');
    expect((await store.list('sites/u_1/')).sort()).toEqual([...many, ...deep].sort());
    expect((await store.list('sites/u_1/images/')).length).toBe(230);
    expect((await store.list('sites/u_1/images/사진22')).length).toBe(11); // 폴더 중간까지의 prefix
    expect(await store.list('sites/none/')).toEqual([]);
    expect((await store.list('')).length).toBe(233);
  });

  it.each<Failure>(['forbidden', 'network', 'no-bucket'])('%s 오류는 없음·이미 있음으로 보지 않고 던진다', async (fail) => {
    const { store, state } = fakeStorage({ legacy });
    state.fail = fail;
    await expect(store.get('a.json')).rejects.toThrow('읽기 실패');
    await expect(store.put('a.json', '1')).rejects.toThrow('쓰기 실패');
    await expect(store.putIfAbsent('a.json', '1')).rejects.toThrow('새로 쓰기 실패');
    await expect(store.del('a.json')).rejects.toThrow('지우기 실패');
    if (fail !== 'no-bucket') await expect(store.list('a/')).rejects.toThrow('목록 실패');
    else await expect(store.get('a.json')).rejects.toThrow('create-storage-bucket');
  });
});

describe('storeKind 고르기', () => {
  const sb = { NEXT_PUBLIC_SUPABASE_URL: URL_, SUPABASE_SECRET_KEY: 's' };
  const prod = { VERCEL: '1', VERCEL_ENV: 'production' };

  it('로컬·테스트 기본은 file', () => {
    expect(storeKind({})).toBe('file');
    expect(storeKind(sb)).toBe('file');
    expect(storeKind({ ...sb, VERCEL: '1', VERCEL_ENV: 'preview' })).toBe('file');
    expect(storeKind({ ...sb, VERCEL_ENV: 'production' })).toBe('file');
  });

  it('Vercel 운영 + Supabase 설정이면 supabase', () => {
    expect(storeKind({ ...prod, ...sb })).toBe('supabase');
    expect(storeKind({ ...prod, ...sb, STORE: ' ' })).toBe('supabase');
    expect(storeKind({ ...prod, NEXT_PUBLIC_SUPABASE_URL: URL_, SUPABASE_SERVICE_ROLE_KEY: 's' })).toBe('supabase');
    expect(storeKind({ ...prod, NEXT_PUBLIC_SUPABASE_URL: URL_ })).toBe('file');
  });

  it('STORE 를 적으면 그 값', () => {
    expect(storeKind({ ...prod, ...sb, STORE: 'file' })).toBe('file');
    expect(storeKind({ ...prod, ...sb, STORE: 'blob' })).toBe('blob');
    expect(storeKind({ STORE: 'supabase' })).toBe('supabase');
    expect(() => storeKind({ STORE: 's3' })).toThrow();
  });

  it('getStore: supabase 면 SupabaseStore, 설정이 없으면 원인을 기록하고 던진다', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('STORE', 'supabase');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    setStoreForTest(undefined);
    expect(() => getStore()).toThrow('SUPABASE_SECRET_KEY');
    expect(log).toHaveBeenCalled();
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', URL_);
    vi.stubEnv('SUPABASE_SECRET_KEY', 'fake');
    expect(getStore()).toBeInstanceOf(SupabaseStore);
    log.mockRestore();
  });
});

describe('SupabaseStore 로 서비스 흐름', () => {
  const env = async (legacy = true) => ({ ...fakeStorage({ legacy }), records: new StoreRecords(await tempStore()) });
  const imagesOf = async (store: SupabaseStore, u: string) => (await store.list(keys.imagesPrefix(u))).sort();

  it('처음 여는 계정 → 예시, 다시 열면 저장본', async () => {
    const { store, records } = await env();
    const first = await loadState(store, records, 'u1');
    expect(first.has).toBe(true);
    const images = await imagesOf(store, 'u1');
    expect(images.length).toBeGreaterThan(0);
    const again = await loadState(store, records, 'u1');
    expect(again.site).toEqual(first.site);
    expect(await imagesOf(store, 'u1')).toEqual(images);
  });

  it('저장본만 있고 파일이 없는 계정(지금 실서비스 상태) → 내용은 그대로, 사진을 되살린다', async () => {
    const { store, records, files } = await env(false);
    const first = await loadState(store, records, 'u1');
    const images = await imagesOf(store, 'u1');
    files.clear();
    const healed = await loadState(store, records, 'u1');
    expect(healed.academy).toEqual(first.academy);
    const after = await imagesOf(store, 'u1');
    expect(after.length).toBeGreaterThan(0);
    expect(images).toEqual(expect.arrayContaining(after));
  });

  it('버킷이 없으면 실패하고, 만든 뒤에는 스스로 채워진다', async () => {
    const { store, records, state } = await env();
    state.fail = 'no-bucket';
    await expect(loadState(store, records, 'u1')).rejects.toThrow('버킷이 없어요');
    state.fail = undefined;
    expect((await loadState(store, records, 'u1')).has).toBe(true);
    expect((await imagesOf(store, 'u1')).length).toBeGreaterThan(0);
  });

  it('공개 → 서버가 읽어 내보낸다', async () => {
    const { store, records } = await env();
    await publishSite(store, records, 'u1', 'saebom', { env: {} });
    const res = await serveSite(store, 'saebom', '');
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('<html');
    expect((await serveSite(store, 'saebom', 'none')).status).toBe(404);
  });

  it('새 편집 화면 초안 저장·다시 저장', async () => {
    const { store } = await env();
    for (const rev of ['rev-00000001', 'rev-00000002']) {
      await savePart(store, 'u1', { rev, index: 0, data: 'QUJD' });
      await commitDraft(store, 'u1', { rev, count: 1, name: '초안.figcraft' });
    }
    expect((await readDraftMeta(store, 'u1'))?.rev).toBe('rev-00000002');
    expect(await readDraftPart(store, 'u1', 'rev-00000002', 0)).toBe('QUJD');
    expect(await store.get(draftPartKey('u1', 'rev-00000001', 0))).toBeNull();
  });
});
