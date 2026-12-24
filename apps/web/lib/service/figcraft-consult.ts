// 새 편집 화면으로 공개한 홈페이지에 상담 신청 길을 넣는다 (스크립트 없이). 접수는 기존 /api/consult/<slug>.
// T-363 B: 자리만 만들어 둔 것. finishUpload 가 prepareHtml 다음에 부른다.
export function addConsult(html: string, _slug: string): string {
  return html;
}
