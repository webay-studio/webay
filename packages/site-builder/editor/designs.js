// 완성 디자인 목록. 디자인 하나 = 스타일(색·글꼴·모서리·배경·간격·폭·그림자) + 모양(블록 종류 → 모양 번호)
//   모양 값은 번호 하나 또는 번호 배열. 배열이면 한 페이지에서 그 종류가 나온 순서대로 적용한다
//   (예: 특장점: [1, 2] → 첫 특장점은 1, 둘째는 2. 배열보다 많이 나오면 마지막 번호를 쓴다).
//   + (선택) 영역순서: 홈 화면에 깔 기본 섹션 구성. 블록 종류 글자 또는 { type, variant?, props? } 목록.
//     칸의 props 는 섹션의 `디자인값`으로 들어간다(사용자 props 와 따로 둔다. 그릴 때 { ...디자인값, ...props } — 사용자 값이 이긴다).
// 내용(글·사진·목록)은 건드리지 않고, 블록에 그 모양 번호가 있을 때만 모양을 바꾼다.
// 영역순서는 applyDesign(site, design, { 영역순서: true }) 로 부를 때만 쓴다 (기본 동작은 그대로).
// 모양 번호는 src/blocks 에 실제 있는 것만 쓴다 (test/editor.test.js 가 디자인 파일마다 검사한다).
// 디자인 하나 만들기: README '디자인 하나 만들기' 절 참고.
// 간격·폭은 '고급'(문서 공통 수치: 영역 여백 96~120·모바일 64, 콘텐츠 폭 1160), 그림자는 넓고 옅은 '고급' 또는 없음.
import { REGISTRY } from '../src/blocks/index.js';

import charcoal from './designs/charcoal.js';
import navy from './designs/navy.js';
import deepgreen from './designs/deepgreen.js';
import burgundy from './designs/burgundy.js';
import sky from './designs/sky.js';
import black from './designs/black.js';
import mint from './designs/mint.js';
import olive from './designs/olive.js';
import yellow from './designs/yellow.js';
import mono from './designs/mono.js';
import orange from './designs/orange.js';
// T-104 조합 근거표(docs/plans/t104-combos.md) 48개
import c01 from './designs/c01.js';
import c02 from './designs/c02.js';
import c03 from './designs/c03.js';
import c04 from './designs/c04.js';
import c05 from './designs/c05.js';
import c06 from './designs/c06.js';
import c07 from './designs/c07.js';
import c08 from './designs/c08.js';
import c09 from './designs/c09.js';
import c10 from './designs/c10.js';
import c11 from './designs/c11.js';
import c12 from './designs/c12.js';
import c13 from './designs/c13.js';
import c14 from './designs/c14.js';
import c15 from './designs/c15.js';
import c16 from './designs/c16.js';
import c17 from './designs/c17.js';
import c18 from './designs/c18.js';
import c19 from './designs/c19.js';
import c20 from './designs/c20.js';
import c21 from './designs/c21.js';
import c22 from './designs/c22.js';
import c23 from './designs/c23.js';
import c24 from './designs/c24.js';
import c25 from './designs/c25.js';
import c26 from './designs/c26.js';
import c27 from './designs/c27.js';
import c28 from './designs/c28.js';
import c29 from './designs/c29.js';
import c30 from './designs/c30.js';
import c31 from './designs/c31.js';
import c32 from './designs/c32.js';
import c33 from './designs/c33.js';
import c34 from './designs/c34.js';
import c35 from './designs/c35.js';
import c36 from './designs/c36.js';
import c37 from './designs/c37.js';
import c38 from './designs/c38.js';
import c39 from './designs/c39.js';
import c40 from './designs/c40.js';
import c41 from './designs/c41.js';
import c42 from './designs/c42.js';
import c43 from './designs/c43.js';
import c44 from './designs/c44.js';
import c45 from './designs/c45.js';
import c46 from './designs/c46.js';
import c47 from './designs/c47.js';
import c48 from './designs/c48.js';

/**
 * 디자인 순서 (설계표 4-2의 11종). 디자인 하나 = editor/designs/<id>.js 파일 하나.
 *  - 첫 칸은 첫화면 예시(samples/첫화면)와 맞춰야 해서 charcoal 이다(test/editor.test.js 검사).
 *  - 앞 7칸은 옛 목록 순서(차콜·남색·딥그린·브라운→버건디·하늘·블랙·민트)를 이어받고, 새로 생긴 4종을 뒤에 붙였다.
 */
export const DESIGN_FILES = [
  charcoal, navy, deepgreen, burgundy, sky, black, mint, olive, yellow, mono, orange,
  // T-104: 조사에서 함께 나온 조합 48개 (근거표 순서)
  c01, c02, c03, c04, c05, c06, c07, c08, c09, c10, c11, c12, c13, c14, c15, c16, c17, c18, c19, c20, c21, c22, c23, c24, c25, c26, c27, c28, c29, c30, c31, c32, c33, c34, c35, c36, c37, c38, c39, c40, c41, c42, c43, c44, c45, c46, c47, c48,
];

/** 화면·API 에 나가는 디자인 값만 남긴다 (파일 관리용 조합·등록·대체·근거는 뺀다) */
const strip = ({ 조합, 등록, 대체, 근거, ...d }) => d;

/** 목록에 나오는 디자인: 등록: true 인 파일만, DESIGN_FILES 순서대로. (대체 값은 옛 7종 중 어떤 id 를 이어받았는지 남긴 기록) */
export const DESIGNS = DESIGN_FILES.filter((d) => d.등록).map(strip);

/** 디자인이 정하는 TOP 10용 스타일 항목. 다른 디자인으로 바꾸면 새 디자인에 없는 값은 지운다(전 디자인의 다크 영역 등이 남지 않게). */
export const DESIGN_ONLY_KEYS = ['영역라벨', '강조색', '제목세리프', '다크영역', '바탕교차'];

/** 영역순서 한 칸 → { type, variant?, props? } */
const layoutItem = (x) => (typeof x === 'string' ? { type: x } : x);

/** 사용자가 고친 내용이 있는 섹션인가 (props 에 비어 있지 않은 값이 하나라도 있으면 고친 것으로 본다. 디자인값은 보지 않는다) */
export function isEdited(sec) {
  const blank = (v) => v == null || v === '' || (Array.isArray(v) && v.length === 0) || (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0);
  return Object.values(sec?.props ?? {}).some((v) => !blank(v));
}

/**
 * 디자인의 영역순서로 홈(첫 페이지) 섹션을 새로 짤 계획을 세운다. 사이트는 바꾸지 않는다.
 * 규칙:
 *  - 영역순서의 각 칸은 지금 홈에 같은 종류 섹션이 있으면 그 섹션(내용·보이기 그대로)을 위에서부터 차례로 다시 쓴다.
 *  - 없으면 예시 섹션(props 없음 = 블록 기본값·학원.json 값으로 채운 예시)을 새로 깐다.
 *  - 어느 쪽이든 칸의 props 는 `디자인값`으로(이전 디자인값은 통째로 바뀜), 칸의 variant 는 variant 로 넣는다.
 *  - 지금 홈에 있지만 영역순서에 없는 섹션은 빠진다. 그중 사용자가 고친 내용(props)이 있는 섹션이 'lost'다.
 *  - lost 가 하나라도 있으면 applyDesign 은 { 지워도됨: true } 없이는 섹션을 바꾸지 않고 오류를 낸다(경고 후 확인).
 */
export function planLayout(site, design) {
  const order = (design.영역순서 ?? []).map(layoutItem).filter((x) => REGISTRY.has(x.type));
  const home = site.페이지?.[0];
  if (!order.length || !home) return { sections: home?.섹션 ?? [], lost: [], added: [] };
  const pool = (home.섹션 ?? []).map((sec, i) => ({ sec, i, used: false }));
  const added = [];
  const sections = order.map((item) => {
    const hit = pool.find((p) => !p.used && p.sec.type === item.type);
    let sec;
    if (hit) { hit.used = true; sec = structuredClone(hit.sec); } else { added.push(item.type); sec = { type: item.type }; }
    if (item.variant !== undefined) sec.variant = item.variant;
    setDesignValues(sec, item.props);
    return sec;
  });
  const lost = pool.filter((p) => !p.used && isEdited(p.sec)).map((p) => ({ 순서: p.i + 1, type: p.sec.type }));
  return { sections, lost, added };
}

/** 섹션의 디자인값을 통째로 바꾼다 (값이 없으면 지운다 — 이전 디자인의 값이 남지 않게) */
function setDesignValues(sec, props) {
  if (props && Object.keys(props).length) sec.디자인값 = structuredClone(props);
  else delete sec.디자인값;
}

/**
 * 영역순서로 섹션 구성을 바꾸지 않을 때도 디자인값은 같은 규칙으로 입힌다:
 * 홈에서 종류별 n 번째 섹션 ↔ 영역순서에서 그 종류의 n 번째 칸. 맞는 칸이 없는 섹션·다른 페이지 섹션은 디자인값을 지운다.
 */
function assignDesignValues(site, design) {
  const order = (design.영역순서 ?? []).map(layoutItem);
  (site.페이지 ?? []).forEach((page, pi) => {
    const seen = {};
    for (const sec of page.섹션 ?? []) {
      const n = seen[sec.type] = (seen[sec.type] ?? -1) + 1;
      const item = pi === 0 ? order.filter((x) => x.type === sec.type)[n] : undefined;
      setDesignValues(sec, item?.props);
    }
  });
}

export class LayoutWarning extends Error {
  constructor(lost, message) {
    super(message ?? `디자인의 영역 순서로 바꾸면 직접 고친 섹션 ${lost.length}개가 지워집니다: ${lost.map((l) => `${l.순서}번 ${l.type}`).join(', ')}. 그래도 바꾸려면 확인해 주세요.`);
    this.name = 'LayoutWarning';
    this.lost = lost;
  }
}

/** 디자인 모양 값(번호 또는 번호 배열)에서 n 번째(0부터) 섹션에 쓸 번호 */
export const shapeAt = (m, n) => (Array.isArray(m) ? m[Math.min(n, m.length - 1)] : m);

/**
 * 디자인을 사이트에 입힌 새 사이트를 돌려준다 (원본은 그대로). 내용(props)은 건드리지 않는다.
 * opts.영역순서 = true 이고 디자인에 영역순서가 있으면 홈 섹션 구성도 그 순서로 바꾼다 (planLayout 규칙).
 *   이때 고친 내용이 지워지는 섹션이 있으면 opts.지워도됨 = true 가 아닐 때 LayoutWarning 을 던진다.
 */
export function applyDesign(site, design, opts = {}) {
  const next = structuredClone(site);
  const kept = Object.fromEntries(Object.entries(next.스타일 ?? {}).filter(([k]) => !DESIGN_ONLY_KEYS.includes(k)));
  next.스타일 = { ...kept, ...design.스타일 };
  if (opts.영역순서 && design.영역순서?.length && next.페이지?.length) {
    const plan = planLayout(next, design);
    if (plan.lost.length && !opts.지워도됨) throw new LayoutWarning(plan.lost);
    next.페이지[0].섹션 = plan.sections;
    // 홈 밖 페이지에 남은 이전 디자인값은 지운다
    for (const page of next.페이지.slice(1)) for (const sec of page.섹션 ?? []) delete sec.디자인값;
  } else assignDesignValues(next, design);
  for (const page of next.페이지 ?? []) {
    const seen = {}; // 이 페이지에서 종류별로 몇 번째인지
    for (const sec of page.섹션 ?? []) {
      const n = seen[sec.type] = (seen[sec.type] ?? -1) + 1;
      const v = shapeAt(design.모양[sec.type], n);
      const def = REGISTRY.get(sec.type);
      if (v !== undefined && def?.variants.some((x) => x.id === v)) sec.variant = v;
    }
  }
  return next;
}

/** 화면 목록용: 이름과 스타일만 (모양 번호는 서버 안에서만 쓴다). 영역순서가 있으면 있다는 표시만. */
export const designList = () => DESIGNS.map(({ id, 이름, 스타일, 영역순서 }) => ({ id, 이름, 스타일, ...(영역순서?.length ? { 영역순서있음: true } : {}) }));
