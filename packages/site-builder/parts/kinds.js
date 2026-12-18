// 부품 종류(kind) 분류. 블록 종류(type) 42개를 패널에서 쓰는 열여덟 가지 종류로 묶는다.
// 목록(parts/library.json)과 레거시 색인(parts/legacy-index.json)이 이 표를 쓴다. 새 블록 종류가 생기면 여기에 한 줄 추가한다.
// 표에 없는 종류는 'etc'(기타)로 들어간다.

export const KINDS = [
  { kind: 'header', label: '머리글' },
  { kind: 'hero', label: '첫 화면' },
  { kind: 'intro', label: '소개' },
  { kind: 'features', label: '특장점' },
  { kind: 'curriculum', label: '과정·안내' },
  { kind: 'results', label: '합격 실적' },
  { kind: 'reviews', label: '후기' },
  { kind: 'gallery', label: '갤러리·영상' },
  { kind: 'resources', label: '자료실' },
  { kind: 'notice', label: '공지' },
  { kind: 'contact', label: '문의' },
  { kind: 'location', label: '찾아오기' },
  { kind: 'faq', label: '자주 묻는 질문' },
  { kind: 'steps', label: '절차' },
  { kind: 'band', label: '띠' },
  { kind: 'shortcut', label: '바로가기' },
  { kind: 'footer', label: '바닥글' },
  { kind: 'basic', label: '기본 요소' },
  { kind: 'etc', label: '기타' },
];

const KIND_OF_TYPE = {
  상단메뉴: 'header', 하위메뉴탭: 'header',
  메인배너: 'hero',
  학원소개: 'intro', 강사소개: 'intro',
  특장점: 'features', 비교표: 'features', 숫자띠: 'features', 방법공식: 'features',
  커리큘럼: 'curriculum', 수강료: 'curriculum', 시간표: 'curriculum', 교재: 'curriculum',
  합격실적: 'results',
  후기: 'reviews',
  갤러리: 'gallery', 영상: 'gallery',
  자료실: 'resources',
  공지소식: 'notice', 개강안내: 'notice', 안내문: 'notice', 팝업: 'notice',
  상담신청: 'contact', 상담폼: 'contact', 카카오상담: 'contact', 채용폼: 'contact',
  지도: 'location', 지점안내: 'location',
  자주묻는질문: 'faq',
  입학절차: 'steps',
  띠배너: 'band', 슬로건띠: 'band', 제휴로고띠: 'band',
  바로가기카드: 'shortcut',
  푸터: 'footer',
  제목: 'basic', 본문: 'basic', 사진: 'basic', 버튼: 'basic', 전화: 'basic', 주소: 'basic', 로고: 'basic',
};

const LABEL = Object.fromEntries(KINDS.map((k) => [k.kind, k.label]));

/** 블록 종류 이름 → { kind, kindLabel } */
export function kindOf(type) {
  const kind = KIND_OF_TYPE[type] ?? 'etc';
  return { kind, kindLabel: LABEL[kind] };
}
