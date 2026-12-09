// 상담 신청: 공개 사이트의 상담 폼이 보낸 내용을 받아 '전달자(sink)'에게 넘긴다.
// 지금 전달자는 로컬 저장(LocalInquirySink) 하나. 나중에 팀시스템으로 보낼 때는 InquirySink 를 구현해
// setInquirySink 로 바꾸거나, 여러 전달자를 묶는 MultiSink 를 만들어 끼우면 된다.
import { randomUUID } from 'node:crypto';
import { ApiError } from '../errors';
import { isSlugShape } from '../slug';
import type { AcademyRepo } from './repository';
import type { Inquiry } from './types';

export interface InquirySink {
  /** owner = 학원 주인(사용자 id). 실패하면 오류를 던진다. */
  deliver(owner: string, inquiry: Inquiry): Promise<void>;
}

/** 로컬 저장 전달자: 학원 주인의 상담 목록에 쌓는다 (관리 화면이 읽는 곳). */
export class LocalInquirySink implements InquirySink {
  constructor(private readonly repo: AcademyRepo) {}
  deliver(owner: string, inquiry: Inquiry) {
    return this.repo.putInquiry(owner, inquiry);
  }
}

let override: InquirySink | undefined;
/** 전달자 고르기. 따로 정하지 않으면 로컬 저장. */
export function inquirySink(repo: AcademyRepo): InquirySink {
  return override ?? new LocalInquirySink(repo);
}
/** 다른 전달자 끼우기 (테스트·팀시스템 연동). undefined 면 기본으로 돌아간다. */
export function setInquirySink(sink: InquirySink | undefined): void {
  override = sink;
}

const LIMITS = { 이름: 50, 전화: 30, 학년: 20, 문의: 2000 } as const;
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** 폼 칸 이름(name/phone/grade/message)과 한글 이름 둘 다 받는다. */
export function readInquiryFields(body: Record<string, unknown>): { 이름: string; 전화: string; 학년: string; 문의: string; trap: string } {
  return {
    이름: str(body.name ?? body.이름),
    전화: str(body.phone ?? body.전화),
    학년: str(body.grade ?? body.학년),
    문의: str(body.message ?? body.문의),
    trap: str(body.website),
  };
}

/** 상담 신청 받기 (로그인 필요 없음). 공개된 사이트의 주소(slug)로만 받는다. */
export async function submitInquiry(repo: AcademyRepo, slug: string, body: Record<string, unknown>, sink = inquirySink(repo)): Promise<{ ok: true; id: string }> {
  if (!isSlugShape(slug)) throw new ApiError(404, '없는 학원 주소예요.');
  const owner = await repo.ownerOfPublished(slug);
  if (!owner) throw new ApiError(404, '없는 학원 주소예요.');
  const f = readInquiryFields(body);
  // 사람 눈에 안 보이는 칸(website)이 채워졌으면 자동 입력으로 보고 조용히 성공처럼 돌려준다.
  if (f.trap) return { ok: true, id: 'ignored' };
  if (!f.이름) throw new ApiError(400, '이름을 적어 주세요.');
  if (!/^[0-9+\-() ]{7,}$/.test(f.전화)) throw new ApiError(400, '연락처를 숫자로 적어 주세요 (예: 010-1234-5678).');
  for (const [k, max] of Object.entries(LIMITS)) {
    if (f[k as keyof typeof LIMITS].length > max) throw new ApiError(400, `${k}은(는) ${max}자 안으로 적어 주세요.`);
  }
  const inquiry: Inquiry = {
    id: `${Date.now().toString(36)}-${randomUUID().slice(0, 8)}`,
    slug,
    이름: f.이름,
    전화: f.전화,
    학년: f.학년,
    문의: f.문의,
    createdAt: new Date().toISOString(),
    read: false,
    readAt: null,
  };
  await sink.deliver(owner, inquiry);
  return { ok: true, id: inquiry.id };
}
