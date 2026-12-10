// SupabaseRecords 를 가짜(목) 클라이언트로 시험한다. 실제 Supabase 에는 닿지 않는다.
//   · 주소 중복: 유일 제약 위반(23505) → 'taken' → 공개는 409 한국어 오류
//   · 주인 분리: 모든 읽기·쓰기가 owner = 로그인한 사람의 uuid 로 걸린다
//   · 그 밖의 DB 오류는 원인 대신 한국어 문장만 보여 준다
import { describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { RecordsError, SupabaseRecords } from '../db';
import { UNIQUE_VIOLATION } from '../db/supabase-records';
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
