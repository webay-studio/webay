// 파라미터 기반 변형 도우미.
// 기존 변형(html 함수)은 건드리지 않고, 정해진 값 몇 개(칸 수, 사진 위치, 카드 모양, 정렬, 배경)만 골라
// 새 변형을 "데이터처럼" 만든다. 섹션 래퍼(.sec)에 pv-* 클래스를 붙이고, 그 CSS는 PARAM_CSS 한 곳에 모아 둔다.
//
// 사용 예 (블록 정의의 variants 배열 안에 넣기):
//   paramVariant({
//     id: 4, name: '가운데 정렬 격자', body: (c) => `…안쪽 HTML…`,
//     params: { cols: 3, align: 'center', bg: 'tint' },
//     usage: 2, source: '학원 A 시안 참고',   // 둘 다 선택
//   })

const OPTIONS = {
  cols: [2, 3, 4],            // 격자 칸 수 (격자로 그리는 블록에 적용)
  photo: ['top', 'side'],     // 사진 위 / 사진 옆 (카드형 블록에 적용)
  card: ['card', 'plain'],    // 카드 테두리·그림자 있음 / 없음
  align: ['left', 'center'],  // 글 정렬
  bg: ['plain', 'tint'],      // 바탕 흰색 / 연한 대표색
};

export const isUsage = (n) => Number.isInteger(n) && n >= 0;

/** 파라미터 객체 → pv-* 클래스 문자열. 모르는 이름이나 범위 밖 값이면 바로 에러. */
export function paramClasses(params = {}) {
  return Object.entries(params).map(([k, v]) => {
    if (!(k in OPTIONS)) throw new Error(`알 수 없는 파라미터: ${k} (쓸 수 있는 것: ${Object.keys(OPTIONS).join(', ')})`);
    if (!OPTIONS[k].includes(v)) throw new Error(`${k} 값은 ${OPTIONS[k].join(', ')} 중 하나여야 합니다 (받은 값: ${v})`);
    return `pv-${k}-${v}`;
  }).join(' ');
}

/**
 * 새 변형 하나를 만든다.
 * body(ctx) 는 변형 안쪽 HTML을 돌려준다(기존 변형 함수를 그대로 불러 써도 된다).
 * usage 는 0 이상의 정수, source 는 글자. 잘못되면 에러.
 */
export function paramVariant({ id, name, body, params = {}, usage, source }) {
  if (usage !== undefined && !isUsage(usage)) throw new Error(`${name}: usage 는 0 이상의 정수여야 합니다 (받은 값: ${usage})`);
  if (source !== undefined && typeof source !== 'string') throw new Error(`${name}: source 는 글자여야 합니다`);
  const classes = paramClasses(params);
  const v = { id, name, html: (c) => c.wrap(body(c), classes) };
  if (usage !== undefined) v.usage = usage;
  if (source !== undefined) v.source = source;
  return v;
}

/** 파라미터 클래스가 붙은 섹션을 꾸미는 공용 CSS. 블록마다 다르게 쓰이는 공통 이름(grid, card, tc)에 맞춰 적용된다. */
export const PARAM_CSS = `/* 파라미터 기반 변형 (variants.js) */
.sec.pv-cols-2 [class*="grid"] { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.sec.pv-cols-3 [class*="grid"] { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.sec.pv-cols-4 [class*="grid"] { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.sec.pv-photo-side .tc { display: flex; gap: 16px; align-items: flex-start; }
.sec.pv-photo-side .tc > img, .sec.pv-photo-side .tc > .ph { width: 40%; flex: none; aspect-ratio: 1 / 1; }
.sec.pv-card-plain [class*="card"], .sec.pv-card-plain .tc { box-shadow: none; border: 0; background: transparent; }
.sec.pv-align-center { text-align: center; }
.sec.pv-bg-tint { background: var(--brand-soft); }
`;
