// 기록(표로 놓을 자료) 저장소의 모양. 구현은 두 가지다.
//   · StoreRecords   : 기존 Store(로컬 파일 또는 Vercel Blob) 위의 json. 개발·시험, 키가 없을 때 쓴다.
//   · SupabaseRecords: Supabase Postgres (secret key 로 접근, RLS 우회). 서버 키와 URL 이 있으면 쓴다.
// 사진·미리보기·공개 HTML 같은 파일은 여기 없다 (Store 에 그대로 둔다).
// 모든 메서드는 사용자 id(u)를 받는다. Supabase 에서 u 는 auth.users.id(uuid 문자열)다.
import type { Inquiry, Notice } from '../academy/types';

export type Doc = Record<string, unknown>;

/** 사이트 편집 내용 (사이트 json + 학원 json) */
export interface SiteDocs {
  site: Doc;
  academy: Doc;
}

/** 공개 기록: 주소 이름과 공개 시각. 아직 공개 전이면 둘 다 null. */
export interface SiteMeta {
  slug: string | null;
  publishedAt: string | null;
}

/** 주소 차지 결과. claimed = 방금 차지함, mine = 이미 내가 가짐, taken = 다른 사람이 씀 */
export type ClaimResult = 'claimed' | 'mine' | 'taken';

export interface Records {
  /** 편집 내용. 한 번도 저장한 적 없으면 null. */
  getDocs(u: string): Promise<SiteDocs | null>;
  /** 편집 내용을 저장한다 (있으면 덮어쓴다). 공개 기록은 건드리지 않는다. */
  putDocs(u: string, docs: SiteDocs): Promise<void>;
  /** 공개 기록. 없으면 null. */
  getMeta(u: string): Promise<SiteMeta | null>;
  /** 공개 기록을 저장한다. 주소를 먼저 claimSlug 로 차지해 둬야 한다. */
  putMeta(u: string, meta: SiteMeta): Promise<void>;
  /** 주소를 차지한다. 없으면 owner 것으로 만들고 claimed, 이미 owner 것이면 mine, 남의 것이면 taken. */
  claimSlug(slug: string, owner: string, claimedAt: string): Promise<ClaimResult>;
  /** 주소의 주인 (아무도 안 가졌으면 null). */
  slugOwner(slug: string): Promise<string | null>;
  /** 공개된 주소의 주인. 공개 기록이 없으면 null. 상담 접수는 이것으로만 받는다. */
  publishedOwner(slug: string): Promise<string | null>;

  /** 공지 원본. 한 번도 저장한 적 없으면 null. */
  getNotices(u: string): Promise<Notice[] | null>;
  /** 공지 원본을 통째로 바꾼다. */
  putNotices(u: string, list: Notice[]): Promise<void>;

  /** 상담 신청 목록 (정렬은 호출하는 쪽이 한다) */
  listInquiries(u: string): Promise<Inquiry[]>;
  getInquiry(u: string, id: string): Promise<Inquiry | null>;
  /** 상담 신청을 넣거나 고친다 (id 가 같으면 덮어씀) */
  putInquiry(u: string, inquiry: Inquiry): Promise<void>;
}

/** 유일 제약 등으로 저장이 막혔을 때 사용자에게 보여 줄 수 있는 한국어 문장을 담는 오류 */
export class RecordsError extends Error {
  constructor(message: string, public readonly code?: string) {
    super(message);
    this.name = 'RecordsError';
  }
}
