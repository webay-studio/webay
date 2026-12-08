// 학원 관리 자료의 '저장소 한 곳'. 학원 관리 모듈은 저장소(Store)를 직접 만지지 않고 이 인터페이스만 쓴다.
// 지금 구현은 기존 Store(STORE=file 기본 / blob) 위의 json 파일이다. 나중에 Neon(Postgres)으로 바꿀 때는
// 이 인터페이스를 구현한 PgAcademyRepo 하나만 새로 만들면 된다.
// 모든 메서드는 첫 인자로 사용자 id(u)를 받는다 → 호출하는 쪽이 세션의 id 만 넘기면 남의 자료에 닿을 길이 없다.
import { userKey, type UserRecord } from '../accounts';
import { isSafeFileName, mimeOf } from '../files';
import { keys, loadState, readMeta, type SiteMeta } from '../sites';
import { getJson, putJson, type Store } from '../store/types';
import type { Inquiry, Notice } from './types';

type Doc = Record<string, unknown>;

export interface AcademyRepo {
  /** 편집 내용(사이트·학원 json). 처음이면 예시로 채워서 돌려준다. */
  loadDocs(u: string): Promise<{ site: Doc; academy: Doc }>;
  saveSite(u: string, site: Doc): Promise<void>;
  saveAcademy(u: string, academy: Doc): Promise<void>;
  readMeta(u: string): Promise<SiteMeta>;

  listImages(u: string): Promise<string[]>;
  getImage(u: string, name: string): Promise<Uint8Array | null>;
  /** 덮어쓴다 */
  putImage(u: string, name: string, bytes: Uint8Array): Promise<void>;
  /** 없을 때만 쓴다. 이미 있으면 false */
  addImage(u: string, name: string, bytes: Uint8Array): Promise<boolean>;
  delImage(u: string, name: string): Promise<void>;

  /** 공지 원본 (id·작성 시각 포함). 아직 없으면 null */
  getNotices(u: string): Promise<Notice[] | null>;
  putNotices(u: string, list: Notice[]): Promise<void>;

  listInquiries(u: string): Promise<Inquiry[]>;
  getInquiry(u: string, id: string): Promise<Inquiry | null>;
  putInquiry(u: string, inq: Inquiry): Promise<void>;

  getUser(u: string): Promise<UserRecord | null>;
  putUser(u: string, rec: UserRecord): Promise<void>;

  /** 공개 주소(slug)의 주인. 차지만 하고 공개 기록이 다르면 null (상담 접수는 공개된 사이트만 받는다) */
  ownerOfPublished(slug: string): Promise<string | null>;
}

const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;

export const academyKeys = {
  notices: (u: string) => `sites/${u}/notices.json`,
  inquiriesPrefix: (u: string) => `inquiries/${u}/`,
  inquiry: (u: string, id: string) => `inquiries/${u}/${id}.json`,
};

/** 지금 쓰는 구현: 기존 Store(파일·Blob) 위의 json */
export class StoreAcademyRepo implements AcademyRepo {
  constructor(private readonly store: Store) {}

  async loadDocs(u: string) {
    const { site, academy } = await loadState(this.store, u);
    return { site, academy };
  }
  saveSite(u: string, site: Doc) {
    return putJson(this.store, keys.site(u), site);
  }
  saveAcademy(u: string, academy: Doc) {
    return putJson(this.store, keys.academy(u), academy);
  }
  readMeta(u: string) {
    return readMeta(this.store, u);
  }

  async listImages(u: string) {
    const prefix = keys.imagesPrefix(u);
    return (await this.store.list(prefix)).map((k) => k.slice(prefix.length)).filter(isSafeFileName);
  }
  getImage(u: string, name: string) {
    if (!isSafeFileName(name)) return Promise.resolve(null);
    return this.store.get(keys.image(u, name));
  }
  putImage(u: string, name: string, bytes: Uint8Array) {
    return this.store.put(keys.image(u, name), bytes, mimeOf(name));
  }
  addImage(u: string, name: string, bytes: Uint8Array) {
    return this.store.putIfAbsent(keys.image(u, name), bytes, mimeOf(name));
  }
  async delImage(u: string, name: string) {
    if (isSafeFileName(name)) await this.store.del(keys.image(u, name));
  }

  getNotices(u: string) {
    return getJson<Notice[]>(this.store, academyKeys.notices(u));
  }
  putNotices(u: string, list: Notice[]) {
    return putJson(this.store, academyKeys.notices(u), list);
  }

  async listInquiries(u: string) {
    const out: Inquiry[] = [];
    for (const key of await this.store.list(academyKeys.inquiriesPrefix(u))) {
      if (!key.endsWith('.json')) continue;
      const inq = await getJson<Inquiry>(this.store, key);
      if (inq) out.push(inq);
    }
    return out;
  }
  getInquiry(u: string, id: string) {
    if (!SAFE_ID.test(id)) return Promise.resolve(null);
    return getJson<Inquiry>(this.store, academyKeys.inquiry(u, id));
  }
  putInquiry(u: string, inq: Inquiry) {
    if (!SAFE_ID.test(inq.id)) throw new Error('잘못된 상담 id');
    return putJson(this.store, academyKeys.inquiry(u, inq.id), inq);
  }

  getUser(u: string) {
    return getJson<UserRecord>(this.store, userKey(u));
  }
  putUser(u: string, rec: UserRecord) {
    return putJson(this.store, userKey(u), rec);
  }

  async ownerOfPublished(slug: string) {
    const claim = await getJson<{ owner: string }>(this.store, keys.claim(slug));
    if (!claim?.owner) return null;
    const meta = await readMeta(this.store, claim.owner);
    return meta.slug === slug ? claim.owner : null;
  }
}

export const repoFor = (store: Store): AcademyRepo => new StoreAcademyRepo(store);
export const isSafeId = (id: string) => SAFE_ID.test(id);
