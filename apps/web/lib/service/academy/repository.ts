// 학원 관리 자료의 '저장소 한 곳'. 학원 관리 모듈은 Store·Records 를 직접 만지지 않고 이 인터페이스만 쓴다.
// 표로 가는 것(편집 내용·공지·상담·주소 주인)은 Records(Supabase 또는 파일 json), 사진 파일은 Store 가 맡는다.
// 모든 메서드는 첫 인자로 사용자 id(u)를 받는다 → 호출하는 쪽이 세션의 id 만 넘기면 남의 자료에 닿을 길이 없다.
import type { Records, SiteDocs, SiteMeta } from '../db/types';
import { isSafeFileName, mimeOf } from '../files';
import { keys, loadState, readMeta } from '../sites';
import type { Store } from '../store/types';
import type { Inquiry, Notice } from './types';

export interface AcademyRepo {
  /** 편집 내용(사이트·학원 json). 처음이면 예시로 채워서 돌려준다. */
  loadDocs(u: string): Promise<SiteDocs>;
  /** 편집 내용을 통째로 저장한다 (공개 기록은 그대로) */
  saveDocs(u: string, docs: SiteDocs): Promise<void>;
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

  /** 공개된 주소(slug)의 주인. 공개 기록이 없으면 null (상담 접수는 공개된 사이트만 받는다) */
  ownerOfPublished(slug: string): Promise<string | null>;
}

const SAFE_ID = /^[A-Za-z0-9_-]{1,80}$/;
export const isSafeId = (id: string) => SAFE_ID.test(id);

/** 지금 구현: 편집·공개·공지·상담은 Records, 사진은 Store */
export class AcademyRepository implements AcademyRepo {
  constructor(
    private readonly store: Store,
    private readonly records: Records,
  ) {}

  async loadDocs(u: string) {
    const { site, academy } = await loadState(this.store, this.records, u);
    return { site, academy };
  }
  saveDocs(u: string, docs: SiteDocs) {
    return this.records.putDocs(u, docs);
  }
  readMeta(u: string) {
    return readMeta(this.records, u);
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
    return this.records.getNotices(u);
  }
  putNotices(u: string, list: Notice[]) {
    return this.records.putNotices(u, list);
  }

  listInquiries(u: string) {
    return this.records.listInquiries(u);
  }
  getInquiry(u: string, id: string) {
    if (!SAFE_ID.test(id)) return Promise.resolve(null);
    return this.records.getInquiry(u, id);
  }
  putInquiry(u: string, inq: Inquiry) {
    if (!SAFE_ID.test(inq.id)) throw new Error('잘못된 상담 id');
    return this.records.putInquiry(u, inq);
  }

  ownerOfPublished(slug: string) {
    return this.records.publishedOwner(slug);
  }
}

/** 저장소 두 곳(파일 Store, 기록 Records)으로 저장소 한 곳을 만든다. */
export const repoFor = (store: Store, records: Records): AcademyRepo => new AcademyRepository(store, records);
