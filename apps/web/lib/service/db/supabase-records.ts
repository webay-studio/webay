// 기록 저장소 (Supabase Postgres). 서버에서만 쓴다: secret key 로 접근해 RLS 를 우회한다.
// 표 모양은 supabase/migrations/20261210000000_init.sql 과 같아야 한다.
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Inquiry, Notice } from '../academy/types';
import { RecordsError, type ClaimResult, type Doc, type Records, type SiteDocs, type SiteMeta } from './types';

/** PostgreSQL 유일 제약 위반 코드 */
export const UNIQUE_VIOLATION = '23505';

type Failable = { error: { message: string; code?: string } | null };

/** 오류가 있으면 한국어 문장으로 바꿔 던진다. 자세한 원인은 서버 기록에만 남긴다. */
function must<T extends Failable>(r: T): T {
  if (r.error) {
    console.error('[webay] records', r.error);
    throw new RecordsError('기록을 저장하지 못했어요. 잠시 뒤 다시 해 주세요.', r.error.code);
  }
  return r;
}

/** 빈 값 {}: 공개 기록만 담으려고 만든 줄의 site·academy (아직 저장본 없음) */
const isEmptyDoc = (d: unknown) => !d || Object.keys(d as Doc).length === 0;

const noticeRow = (u: string, n: Notice) => ({
  owner: u,
  id: n.id,
  date: n.날짜,
  title: n.제목,
  body: n.글,
  pinned: n.고정,
  created_at: n.createdAt,
  updated_at: n.updatedAt,
});

const toNotice = (r: Doc): Notice => ({
  id: r.id as string,
  날짜: r.date as string,
  제목: r.title as string,
  글: r.body as string,
  고정: r.pinned as boolean,
  createdAt: r.created_at as string,
  updatedAt: r.updated_at as string,
});

const inquiryRow = (u: string, q: Inquiry) => ({
  id: q.id,
  owner: u,
  slug: q.slug,
  name: q.이름,
  phone: q.전화,
  grade: q.학년,
  message: q.문의,
  is_read: q.read,
  read_at: q.readAt,
  created_at: q.createdAt,
});

const toInquiry = (r: Doc): Inquiry => ({
  id: r.id as string,
  slug: r.slug as string,
  이름: r.name as string,
  전화: r.phone as string,
  학년: r.grade as string,
  문의: r.message as string,
  createdAt: r.created_at as string,
  read: r.is_read as boolean,
  readAt: (r.read_at as string | null) ?? null,
});

export class SupabaseRecords implements Records {
  constructor(private readonly db: SupabaseClient) {}

  async getDocs(u: string): Promise<SiteDocs | null> {
    const r = must(await this.db.from('sites').select('site, academy').eq('owner', u).maybeSingle());
    if (!r.data || (isEmptyDoc(r.data.site) && isEmptyDoc(r.data.academy))) return null;
    return { site: r.data.site as Doc, academy: r.data.academy as Doc };
  }

  async putDocs(u: string, docs: SiteDocs): Promise<void> {
    // upsert 는 보낸 칸만 바꾼다 → slug·published_at 은 그대로 남는다
    must(
      await this.db
        .from('sites')
        .upsert({ owner: u, site: docs.site, academy: docs.academy, updated_at: new Date().toISOString() }, { onConflict: 'owner' }),
    );
  }

  async getMeta(u: string): Promise<SiteMeta | null> {
    const r = must(await this.db.from('sites').select('slug, published_at').eq('owner', u).maybeSingle());
    if (!r.data) return null;
    return { slug: (r.data.slug as string | null) ?? null, publishedAt: (r.data.published_at as string | null) ?? null };
  }

  async putMeta(u: string, meta: SiteMeta): Promise<void> {
    // slug·published_at 만 담아 upsert 할 수 없다: Postgres 는 ON CONFLICT 로 넘어가기 전에 site·academy 의 NOT NULL 을 본다.
    // 그래서 줄이 없을 때만 빈 줄을 만들고(새 편집 화면만 쓴 계정, 있으면 아무것도 안 바뀜) 두 칸만 update 한다.
    must(await this.db.from('sites').upsert({ owner: u, site: {}, academy: {} }, { onConflict: 'owner', ignoreDuplicates: true }));
    must(await this.db.from('sites').update({ slug: meta.slug, published_at: meta.publishedAt }).eq('owner', u));
    if (meta.slug) must(await this.db.from('slugs').update({ published: true }).eq('slug', meta.slug).eq('owner', u));
  }

  async claimSlug(slug: string, owner: string, claimedAt: string): Promise<ClaimResult> {
    const r = await this.db.from('slugs').insert({ slug, owner, claimed_at: claimedAt });
    if (!r.error) return 'claimed';
    // 같은 이름이 이미 있으면 유일 제약이 막는다. 누구 것인지 보고 mine / taken 으로 나눈다.
    if (r.error.code !== UNIQUE_VIOLATION) must(r);
    return (await this.slugOwner(slug)) === owner ? 'mine' : 'taken';
  }

  async slugOwner(slug: string): Promise<string | null> {
    const r = must(await this.db.from('slugs').select('owner').eq('slug', slug).maybeSingle());
    return (r.data?.owner as string | undefined) ?? null;
  }

  async publishedOwner(slug: string): Promise<string | null> {
    const r = must(await this.db.from('slugs').select('owner, published').eq('slug', slug).maybeSingle());
    return r.data?.published ? (r.data.owner as string) : null;
  }

  async getNotices(u: string): Promise<Notice[] | null> {
    const r = must(await this.db.from('notices').select('*').eq('owner', u));
    // 줄이 하나도 없으면 '한 번도 저장 안 함'으로 본다 → 호출하는 쪽이 학원 json 의 공지에서 다시 만든다
    if (!r.data?.length) return null;
    return (r.data as Doc[]).map(toNotice);
  }

  async putNotices(u: string, list: Notice[]): Promise<void> {
    const ids = list.map((n) => n.id);
    if (list.length) must(await this.db.from('notices').upsert(list.map((n) => noticeRow(u, n)), { onConflict: 'owner,id' }));
    // 목록에 없는 공지는 지운다
    const gone = this.db.from('notices').delete().eq('owner', u);
    must(await (ids.length ? gone.not('id', 'in', `(${ids.map((id) => `"${id}"`).join(',')})`) : gone));
  }

  async listInquiries(u: string): Promise<Inquiry[]> {
    const r = must(await this.db.from('inquiries').select('*').eq('owner', u));
    return ((r.data ?? []) as Doc[]).map(toInquiry);
  }

  async getInquiry(u: string, id: string): Promise<Inquiry | null> {
    const r = must(await this.db.from('inquiries').select('*').eq('owner', u).eq('id', id).maybeSingle());
    return r.data ? toInquiry(r.data as Doc) : null;
  }

  async putInquiry(u: string, inquiry: Inquiry): Promise<void> {
    must(await this.db.from('inquiries').upsert(inquiryRow(u, inquiry), { onConflict: 'id' }));
  }
}
