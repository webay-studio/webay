// SupabaseRecords 를 가짜(목) 클라이언트로 시험한다. 실제 Supabase 에는 닿지 않는다.
//   · 주소 중복: 유일 제약 위반(23505) → 'taken' → 공개는 409 한국어 오류
//   · 주인 분리: 모든 읽기·쓰기가 owner = 로그인한 사람의 uuid 로 걸린다
//   · 그 밖의 DB 오류는 원인 대신 한국어 문장만 보여 준다
import { describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { RecordsError, SupabaseRecords } from '../db';
import { UNIQUE_VIOLATION } from '../db/supabase-records';
import { beginUpload, finishUpload } from '../figcraft-upload';
import { publishSite } from '../publish';
import { ApiError } from '../errors';
import { tempStore } from './helpers';

type Op = [string, unknown[]];
type Call = { table: string; ops: Op[] };
type Result = { data?: unknown; error?: { message: string; code?: string } | null };
type Respond = (call: Call) => Result;

/** 호출 기록을 남기고, respond 가 정한 결과를 돌려주는 최소 가짜 클라이언트 */
function fakeClient(respond: Respond) {
  const calls: Call[] = [];
  const db = {
    from(table: string) {
      const call: Call = { table, ops: [] };
      calls.push(call);
      const b: Record<string, unknown> = {};
      for (const m of ['select', 'insert', 'upsert', 'update', 'delete', 'eq', 'not', 'maybeSingle']) {
        b[m] = (...args: unknown[]) => {
          call.ops.push([m, args]);
          return b;
        };
      }
      b.then = (resolve: (v: Result) => unknown, reject: (e: unknown) => unknown) =>
        Promise.resolve({ data: null, error: null, ...respond(call) }).then(resolve, reject);
      return b;
    },
  };
  return { client: db as unknown as SupabaseClient, calls };
}

const has = (call: Call, method: string, args?: unknown[]) =>
  call.ops.some(([m, a]) => m === method && (args === undefined || JSON.stringify(a) === JSON.stringify(args)));

const ALICE = '11111111-1111-4111-8111-111111111111';
const BOBBY = '22222222-2222-4222-8222-222222222222';

describe('Supabase 기록: 주소 중복', () => {
  it('유일 제약에 걸리면 남의 주소로 보고 taken, 내 것이면 mine', async () => {
    const taken = fakeClient((call) => {
      if (has(call, 'insert')) return { error: { message: 'duplicate key', code: UNIQUE_VIOLATION } };
      if (has(call, 'select')) return { data: { owner: BOBBY } };
      return {};
    });
    expect(await new SupabaseRecords(taken.client).claimSlug('shared-name', ALICE, 'now')).toBe('taken');

    const mine = fakeClient((call) => {
      if (has(call, 'insert')) return { error: { message: 'duplicate key', code: UNIQUE_VIOLATION } };
      if (has(call, 'select')) return { data: { owner: ALICE } };
      return {};
    });
    expect(await new SupabaseRecords(mine.client).claimSlug('shared-name', ALICE, 'now')).toBe('mine');
  });

  it('처음 쓰는 주소는 claimed', async () => {
    const f = fakeClient(() => ({ error: null }));
    expect(await new SupabaseRecords(f.client).claimSlug('new-name', ALICE, 'now')).toBe('claimed');
  });

  it('공개 단계에서 남의 주소면 409 한국어 오류 (유일 제약 → taken)', async () => {
    const store = await tempStore();
    const f = fakeClient((call) => {
      if (has(call, 'insert')) return { error: { message: 'duplicate key', code: UNIQUE_VIOLATION } };
      if (has(call, 'select') && call.table === 'slugs') return { data: { owner: BOBBY } };
      return {};
    });
    const err = await publishSite(store, new SupabaseRecords(f.client), ALICE, 'shared-name', { env: {} }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 409 });
    expect(String(err.message)).toMatch(/다른 사람이/);
  });

  it('주소 줄을 insert 할 때 owner 는 호출한 사람의 uuid', async () => {
    const f = fakeClient(() => ({ error: null }));
    await new SupabaseRecords(f.client).claimSlug('new-name', ALICE, 'now');
    const insert = f.calls.find((c) => c.table === 'slugs')!;
    expect(has(insert, 'insert', [{ slug: 'new-name', owner: ALICE, claimed_at: 'now' }])).toBe(true);
  });
});

describe('Supabase 기록: 주인 분리', () => {
  it('편집 내용·공지·상담 읽기는 모두 owner = 그 사람 uuid 로 거른다', async () => {
    const f = fakeClient(() => ({ data: null, error: null }));
    const repo = new SupabaseRecords(f.client);
    await repo.getDocs(ALICE);
    await repo.getNotices(ALICE);
    await repo.listInquiries(ALICE);
    await repo.getInquiry(ALICE, 'inq-1');
    for (const call of f.calls) expect(has(call, 'eq', ['owner', ALICE])).toBe(true);
    expect(f.calls.some((c) => c.ops.some(([, a]) => a.includes(BOBBY)))).toBe(false);
  });

  it('남의 상담 id 로 읽으면 결과가 없다 (owner 조건이 같이 걸림)', async () => {
    const f = fakeClient(() => ({ data: null, error: null }));
    expect(await new SupabaseRecords(f.client).getInquiry(BOBBY, 'alice-inq')).toBeNull();
    expect(has(f.calls[0]!, 'eq', ['owner', BOBBY])).toBe(true);
    expect(has(f.calls[0]!, 'eq', ['id', 'alice-inq'])).toBe(true);
  });

  it('사이트 줄의 slug 는 편집 저장(putDocs)으로 지우지 않는다', async () => {
    const f = fakeClient(() => ({ error: null }));
    await new SupabaseRecords(f.client).putDocs(ALICE, { site: {}, academy: {} });
    const upsert = f.calls[0]!.ops.find(([m]) => m === 'upsert')!;
    expect(Object.keys(upsert[1][0] as object)).not.toContain('slug');
    expect(Object.keys(upsert[1][0] as object)).not.toContain('published_at');
  });
});

describe('Supabase 기록: 오류 문장', () => {
  it('DB 오류는 원인 대신 한국어 문장과 코드만 담는다', async () => {
    const f = fakeClient(() => ({ data: null, error: { message: 'permission denied for table sites', code: '42501' } }));
    const err = await new SupabaseRecords(f.client).getDocs(ALICE).catch((e) => e);
    expect(err).toBeInstanceOf(RecordsError);
    expect(err.message).toBe('기록을 저장하지 못했어요. 잠시 뒤 다시 해 주세요.');
    expect(err.code).toBe('42501');
  });
});

type Row = Record<string, unknown>;

/**
 * sites·slugs 표를 흉내 내는 가짜. Postgres 처럼 insert·upsert 는 ON CONFLICT 를 보기 전에 NOT NULL 부터 본다
 * (마이그레이션: sites.site·academy 는 NOT NULL, 기본값 없음). fail 에 '표.동작' 을 넣으면 그 요청이 한 번 실패한다.
 */
function tableClient() {
  const tables: Record<string, Row[]> = { sites: [], slugs: [] };
  const fail = new Set<string>();
  const spec: Record<string, { key: string; required: string[]; defaults: Row }> = {
    sites: { key: 'owner', required: ['site', 'academy'], defaults: { slug: null, published_at: null } },
    slugs: { key: 'slug', required: ['owner'], defaults: { published: false } },
  };
  const db = {
    from(table: string) {
      let op = 'select';
      let value: Row = {};
      let ignore = false;
      let single = false;
      const where: Array<[string, unknown]> = [];
      const run = (): Result => {
        if (fail.delete(`${table}.${op}`)) return { data: null, error: { message: '연결 실패', code: '08006' } };
        const { key, required, defaults } = spec[table]!;
        const rows = tables[table]!;
        const found = () => rows.filter((r) => where.every(([k, v]) => r[k] === v));
        if (op === 'insert' || op === 'upsert') {
          const missing = required.find((c) => value[c] === undefined || value[c] === null);
          if (missing) return { error: { message: `null value in column "${missing}"`, code: '23502' } };
          const old = rows.find((r) => r[key] === value[key]);
          if (!old) rows.push({ ...defaults, ...structuredClone(value) });
          else if (op === 'insert') return { error: { message: 'duplicate key', code: UNIQUE_VIOLATION } };
          else if (!ignore) Object.assign(old, structuredClone(value));
          return { data: null, error: null };
        }
        if (op === 'update') for (const r of found()) Object.assign(r, structuredClone(value));
        const out = structuredClone(found());
        return { data: single ? (out[0] ?? null) : out, error: null };
      };
      const b = {
        select: () => b,
        insert: (v: Row) => ((op = 'insert'), (value = v), b),
        upsert: (v: Row, o?: { ignoreDuplicates?: boolean }) => ((op = 'upsert'), (value = v), (ignore = !!o?.ignoreDuplicates), b),
        update: (v: Row) => ((op = 'update'), (value = v), b),
        eq: (k: string, v: unknown) => (where.push([k, v]), b),
        maybeSingle: () => ((single = true), b),
        then: (resolve: (v: Result) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(run()).then(resolve, reject),
      };
      return b;
    },
  };
  return { client: db as unknown as SupabaseClient, tables, fail };
}

describe('Supabase 기록: 공개 기록 저장', () => {
  const DOCS = { site: { 페이지: [{ id: 'home' }] }, academy: { 이름: '해솔' } };
  const setup = async () => {
    const f = tableClient();
    const records = new SupabaseRecords(f.client);
    await records.claimSlug('haesol', ALICE, 'now');
    return { ...f, records };
  };

  it('가짜 표도 Postgres 처럼 site·academy 없는 upsert 는 줄이 있어도 거절한다', async () => {
    const { client, records } = await setup();
    await records.putDocs(ALICE, DOCS);
    const r = await client.from('sites').upsert({ owner: ALICE, slug: 'haesol' }, { onConflict: 'owner' });
    expect(r.error?.code).toBe('23502');
  });

  it('줄이 있으면 slug·published_at 만 바꾼다. 다시 공개해도 된다', async () => {
    const { records, tables } = await setup();
    await records.putDocs(ALICE, DOCS);
    await records.putMeta(ALICE, { slug: 'haesol', publishedAt: '2026-01-01T00:00:00.000Z' });
    await records.putMeta(ALICE, { slug: 'haesol', publishedAt: '2026-02-02T00:00:00.000Z' });
    expect(await records.getMeta(ALICE)).toEqual({ slug: 'haesol', publishedAt: '2026-02-02T00:00:00.000Z' });
    expect(await records.getDocs(ALICE)).toEqual(DOCS);
    expect(await records.publishedOwner('haesol')).toBe(ALICE);
    expect(tables.sites).toHaveLength(1);
  });

  it('줄이 없으면(새 편집 화면만 쓴 계정) 빈 줄로 남기고, 저장본은 없는 것으로 본다', async () => {
    const { records } = await setup();
    await records.putMeta(ALICE, { slug: 'haesol', publishedAt: '2026-01-01T00:00:00.000Z' });
    await records.putMeta(ALICE, { slug: 'haesol', publishedAt: '2026-02-02T00:00:00.000Z' });
    expect(await records.getDocs(ALICE)).toBeNull();
    expect(await records.getMeta(ALICE)).toEqual({ slug: 'haesol', publishedAt: '2026-02-02T00:00:00.000Z' });
    expect(await records.publishedOwner('haesol')).toBe(ALICE);
    // 나중에 예전 화면에서 저장해도 공개 기록은 남는다
    await records.putDocs(ALICE, DOCS);
    expect(await records.getDocs(ALICE)).toEqual(DOCS);
    expect((await records.getMeta(ALICE))?.slug).toBe('haesol');
  });

  it.each(['sites.upsert', 'sites.update', 'slugs.update'])('%s 가 실패해도 다시 누르면 공개가 끝난다 (새 편집 화면)', async (point) => {
    const { records, fail } = await setup();
    const store = await tempStore();
    const publish = async (uploadId: string) => {
      await beginUpload(store, records, ALICE, { uploadId, html: '<html><body>새 화면</body></html>', slug: 'haesol' });
      return finishUpload(store, records, ALICE, { uploadId }, { env: {} });
    };
    fail.add(point);
    await expect(publish('upload-0001')).rejects.toBeInstanceOf(RecordsError);
    expect(await records.publishedOwner('haesol')).toBeNull();
    await publish('upload-0002');
    expect(await records.publishedOwner('haesol')).toBe(ALICE);
    expect((await records.getMeta(ALICE))?.publishedAt).toBeTruthy();
  });

  it('예전 공개도 저장 실패 뒤 다시 누르면 끝난다', async () => {
    const { records, fail } = await setup();
    const store = await tempStore();
    fail.add('sites.update');
    await expect(publishSite(store, records, ALICE, 'haesol', { env: {} })).rejects.toBeInstanceOf(RecordsError);
    await publishSite(store, records, ALICE, 'haesol', { env: {} });
    expect(await records.publishedOwner('haesol')).toBe(ALICE);
  });
});
