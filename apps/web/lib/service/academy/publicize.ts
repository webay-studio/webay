// 공개하기 직전에 편집 내용을 공개용으로 다듬는다 (저장본은 바꾸지 않고 사본을 돌려준다).
// 블록 정의 파일은 건드리지 않고, 블록에 넣는 자료(props)만 채운다.
// - 상담폼: 접수 주소가 비어 있으면 이 학원의 상담 접수 API(/api/consult/<slug>)를 넣고 보이게 한다.
// - 공지: 학원.공지에 글이 있는데 어느 페이지에도 '공지소식' 블록이 없으면 첫 페이지 푸터 앞에 하나 넣는다.
type Doc = Record<string, unknown>;
type Section = { type?: unknown; props?: Record<string, unknown>; show?: unknown; variant?: unknown };
type Page = { 섹션?: Section[] };

export const consultAction = (slug: string) => `/api/consult/${slug}`;

const blank = (v: unknown) => v === undefined || v === null || (typeof v === 'string' && !v.trim());

export function prepareForPublish(site: Doc, academy: Doc, slug: string): Doc {
  const copy = structuredClone(site) as Doc & { 페이지?: Page[] };
  const pages = Array.isArray(copy.페이지) ? copy.페이지 : [];
  let hasNotice = false;
  for (const page of pages) {
    for (const sec of Array.isArray(page?.섹션) ? page.섹션 : []) {
      if (!sec || typeof sec !== 'object') continue;
      if (sec.type === '상담폼' && blank(sec.props?.보낼주소)) {
        sec.props = { ...(sec.props ?? {}), 보낼주소: consultAction(slug) };
        if (sec.show === undefined) sec.show = true;
      }
      if (sec.type === '공지소식' && sec.show !== false) hasNotice = true;
    }
  }
  const notices = Array.isArray(academy.공지) ? academy.공지 : [];
  const first = pages[0];
  if (!hasNotice && notices.length && first && Array.isArray(first.섹션)) {
    const footer = first.섹션.findIndex((s) => s?.type === '푸터');
    const at = footer < 0 ? first.섹션.length : footer;
    first.섹션.splice(at, 0, { type: '공지소식', variant: 1 });
  }
  return copy;
}
