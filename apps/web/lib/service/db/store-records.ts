// 기록 저장소 (파일·Blob 위의 json). 키 모양은 지금까지 쓰던 것과 같아서 기존 데이터를 그대로 읽는다.
// 서버 키·URL 이 없을 때(개발·시험), 또는 STORE=blob 만 쓸 때 쓴다.
import { getJson, putJson, type Store } from '../store/types';
import type { Inquiry, Notice } from '../academy/types';
import type { ClaimResult, Records, SiteDocs, SiteMeta } from './types';

const JSON_TYPE = 'application/json; charset=utf-8';

export const recordKeys = {
  site: (u: string) => `sites/${u}/site.json`,
  academy: (u: string) => `sites/${u}/academy.json`,
  meta: (u: string) => `sites/${u}/meta.json`,
  notices: (u: string) => `sites/${u}/notices.json`,
  claim: (slug: string) => `slugs/${slug}.json`,
  inquiriesPrefix: (u: string) => `inquiries/${u}/`,
  inquiry: (u: string, id: string) => `inquiries/${u}/${id}.json`,
};

const SAFE_ID = /^[A-Za-z0-9_-]{1,80}$/;

export class StoreRecords implements Records {
  constructor(private readonly store: Store) {}

  async getDocs(u: string): Promise<SiteDocs | null> {
    const site = await getJson<SiteDocs['site']>(this.store, recordKeys.site(u));
    const academy = await getJson<SiteDocs['academy']>(this.store, recordKeys.academy(u));
    return site && academy ? { site, academy } : null;
  }

  async putDocs(u: string, docs: SiteDocs): Promise<void> {
    await putJson(this.store, recordKeys.site(u), docs.site);
    await putJson(this.store, recordKeys.academy(u), docs.academy);
  }

  getMeta(u: string): Promise<SiteMeta | null> {
    return getJson<SiteMeta>(this.store, recordKeys.meta(u));
  }

  putMeta(u: string, meta: SiteMeta): Promise<void> {
    return putJson(this.store, recordKeys.meta(u), meta);
  }

  async claimSlug(slug: string, owner: string, claimedAt: string): Promise<ClaimResult> {
    const body = JSON.stringify({ owner, claimedAt }, null, 2) + '\n';
    if (await this.store.putIfAbsent(recordKeys.claim(slug), body, JSON_TYPE)) return 'claimed';
    return (await this.slugOwner(slug)) === owner ? 'mine' : 'taken';
  }

  async slugOwner(slug: string): Promise<string | null> {
    return (await getJson<{ owner: string }>(this.store, recordKeys.claim(slug)))?.owner ?? null;
  }

  async publishedOwner(slug: string): Promise<string | null> {
    const owner = await this.slugOwner(slug);
    if (!owner) return null;
    return (await this.getMeta(owner))?.slug === slug ? owner : null;
  }

  getNotices(u: string): Promise<Notice[] | null> {
    return getJson<Notice[]>(this.store, recordKeys.notices(u));
  }

  putNotices(u: string, list: Notice[]): Promise<void> {
    return putJson(this.store, recordKeys.notices(u), list);
  }

  async listInquiries(u: string): Promise<Inquiry[]> {
    const out: Inquiry[] = [];
    for (const key of await this.store.list(recordKeys.inquiriesPrefix(u))) {
      if (!key.endsWith('.json')) continue;
      const inq = await getJson<Inquiry>(this.store, key);
      if (inq) out.push(inq);
    }
    return out;
  }

  getInquiry(u: string, id: string): Promise<Inquiry | null> {
    if (!SAFE_ID.test(id)) return Promise.resolve(null);
    return getJson<Inquiry>(this.store, recordKeys.inquiry(u, id));
  }

  putInquiry(u: string, inquiry: Inquiry): Promise<void> {
    if (!SAFE_ID.test(inquiry.id)) throw new Error('잘못된 상담 id');
    return putJson(this.store, recordKeys.inquiry(u, inquiry.id), inquiry);
  }
}
