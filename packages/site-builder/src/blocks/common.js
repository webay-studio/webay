// 모든 섹션 블록이 함께 받는 공통 props (블록 inputs 에 따로 적지 않아도 된다).
//   머리배치: '왼쪽제목' 이면 머리(.sec-head)를 왼쪽 제목 / 오른쪽 설명으로 놓는다. 없으면 지금처럼 위아래로 쌓는다.
//   바탕: 영역 하나의 바탕 톤. '흰색' / '미색' / '대표색' / '어두움' / '밝게'. 대표색·어두움은 글·선·카드·버튼 색 변수를 뒤집는다.
//         '밝게'는 흰 바탕(tone-light). 원래 색 바탕인 모양(메인배너 3)은 흰 바탕 + 대표색 글자로 바뀐다.
//   더보기: { 글자, 링크 } 이면 영역 아래에 '자세히 보기 ↗' 링크 줄을 그린다. 링크가 비면 그리지 않는다.
// 값이 없으면 아무것도 바뀌지 않는다(기존 모양 그대로).
import { esc, safeUrl, isBlank, isPlainObject } from '../util.js';

export const SECTION_COMMON_INPUTS = {
  머리배치: { label: '머리 배치', type: 'text', options: ['위아래', '왼쪽제목'] },
  바탕: { label: '영역 바탕', type: 'text', options: ['흰색', '미색', '대표색', '어두움', '밝게'] },
  더보기: { label: '영역 아래 링크 { 글자, 링크 }', type: 'object', keys: ['글자', '링크'] },
};

/** 바탕 값 → 섹션 클래스. 어두움은 스타일 '다크영역'과 같은 .dark 를 쓴다(규칙 하나). */
export const TONE_CLASS = { 흰색: 'tone-white', 미색: 'tone-cream', 대표색: 'tone-brand', 어두움: 'dark', 밝게: 'tone-light' };

/** 공통 props → 섹션에 더할 클래스 목록 (바탕 클래스는 render.js 가 따로 붙인다) */
export const headClass = (props) => (props?.머리배치 === '왼쪽제목' ? 'head-side' : '');

/** 더보기 링크 줄 HTML. 링크가 없으면 빈 글자. */
export function moreLink(more) {
  if (!isPlainObject(more) || isBlank(more.링크)) return '';
  const text = isBlank(more.글자) ? '자세히 보기' : String(more.글자);
  return `<p class="sec-more"><a href="${esc(safeUrl(more.링크))}">${esc(text)}<span aria-hidden="true"> ↗</span></a></p>`;
}

/** 공통 props 검사 (validate.js 가 부른다). 문제 글 목록을 돌려준다. */
export function checkCommonProp(key, val, where) {
  const def = SECTION_COMMON_INPUTS[key];
  if (def.options) return def.options.includes(val) ? [] : [`${where} › props.${key}: ${JSON.stringify(val)}은(는) 고를 수 없는 값입니다. 고를 수 있는 값: ${def.options.join(' / ')}`];
  if (!isPlainObject(val)) return [`${where} › props.${key}: { "글자": "자세히 보기", "링크": "notice.html" } 같은 { } 객체여야 합니다 (지금 값: ${JSON.stringify(val)}).`];
  const out = [];
  for (const [k, v] of Object.entries(val)) {
    if (!def.keys.includes(k)) out.push(`${where} › props.${key}.${k}: 없는 항목입니다. 쓸 수 있는 항목: ${def.keys.join(', ')}`);
    else if (typeof v !== 'string') out.push(`${where} › props.${key}.${k}: 글자여야 합니다 (지금 값: ${JSON.stringify(v)}).`);
  }
  return out;
}
