// 디자인 묶음 표: '✨ 디자인 바꾸기' 줄의 묶음 칩(첫 화면 종류·색)에 쓴다.
// 디자인 파일(designs/*.js)에 칸을 새로 두지 않고, 디자인의 메인배너 모양·영역순서·스타일에서 계산한다.
// 계산이 틀리면 아래 OVERRIDE 에 { 디자인id: { 첫화면, 색 } } 로 직접 적는다 (이 파일 한 곳에서만).
import { REGISTRY } from '../src/blocks/index.js';
import { shapeGroup } from './shape-groups.js';
import { shapeAt } from './designs.js';

/** 칩 순서 (화면에 이 순서로 나온다. 해당 디자인이 하나도 없는 칩은 감춘다) */
export const HERO_KINDS = ['사진 크게', '글+사진', '글 첫화면', '카드·칸', '배너 없이'];
export const COLORS = ['파랑·남색', '초록·청록', '빨강·주황', '보라·분홍', '검정·회색'];

/** 메인배너 1~16(묶음 없이 만든 옛 모양)은 모양을 보고 직접 정했다 */
const HERO_BY_ID = {
  1: '사진 크게', 2: '글+사진', 3: '글 첫화면', 4: '사진 크게', 5: '글+사진', 6: '사진 크게', 7: '사진 크게', 8: '사진 크게',
  9: '사진 크게', 10: '사진 크게', 11: '글+사진', 12: '글 첫화면', 13: '글 첫화면', 14: '사진 크게', 15: '사진 크게', 16: '카드·칸',
};
/** 새 모양은 모양 묶음(shape-groups / 모양 정의의 묶음)으로 나눈다 */
const HERO_BY_GROUP = {
  '사진 위 글': '사진 크게', '사진 강조': '사진 크게', '인물 강조': '사진 크게',
  '좌우 나눔': '글+사진',
  '가운데 큰 글': '글 첫화면', '색 바탕': '글 첫화면', '어두운 바탕': '글 첫화면', '가운데 정렬': '글 첫화면', '색 면 강조': '글 첫화면', '띠 배너': '글 첫화면', '마감 띠': '글 첫화면',
  '카드 줄': '카드·칸', '색 카드': '카드·칸', '색 카드 줄': '카드·칸', '탭 + 카드': '카드·칸', '단계 안내': '카드·칸',
};

/** 직접 정한 값 (계산보다 우선) */
export const OVERRIDE = {};

const item = (x) => (typeof x === 'string' ? { type: x } : x);

/** 디자인의 첫 화면 종류 */
export function heroKind(design) {
  const order = (design.영역순서 ?? []).map(item);
  const hero = order.length ? order.find((x) => x.type === '메인배너') : { variant: shapeAt(design.모양?.메인배너, 0) };
  if (!hero) return '배너 없이';
  const id = hero.variant ?? shapeAt(design.모양?.메인배너, 0);
  if (id == null) return '배너 없이';
  if (HERO_BY_ID[id]) return HERO_BY_ID[id];
  const v = REGISTRY.get('메인배너')?.variants.find((x) => x.id === id);
  const g = HERO_BY_GROUP[shapeGroup('메인배너', v)];
  if (g) return g;
  return /사진|인물|영상/.test(v?.name ?? v?.label ?? '') ? '사진 크게' : '글 첫화면';
}

/** 디자인의 색 계열: 대표색의 색상으로 나눈다. 색기가 거의 없으면(무채색·아주 어두운 회색) '검정·회색' */
export function colorKind(design) {
  const m = /^#?([0-9a-f]{6})$/i.exec(design.스타일?.대표색 ?? '');
  if (!m) return '검정·회색';
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  const max = Math.max(r, g, b), min = Math.min(r, g, b), c = max - min;
  if (c / 255 < 0.12) return '검정·회색';
  let h = max === r ? ((g - b) / c) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
  h = (h * 60 + 360) % 360;
  if (h >= 190 && h < 255) return '파랑·남색';
  if (h >= 45 && h < 190) return '초록·청록'; // 올리브·카키도 초록으로
  if (h >= 255 && h < 335) return '보라·분홍';
  return '빨강·주황';
}

/** 디자인 → { 첫화면, 색 } */
export function designGroups(design) {
  return { 첫화면: heroKind(design), 색: colorKind(design), ...(OVERRIDE[design.id] ?? {}) };
}

/** 화면용 묶음 칩 목록: [{ 축, 이름, 수 }] (수가 0인 칩은 뺀다) */
export function groupChips(designs) {
  const gs = designs.map(designGroups);
  const chips = (축, names, key) => names.map((이름) => ({ 축, 이름, 수: gs.filter((g) => g[key] === 이름).length })).filter((c) => c.수 > 0);
  return [...chips('첫 화면', HERO_KINDS, '첫화면'), ...chips('색', COLORS, '색')];
}
