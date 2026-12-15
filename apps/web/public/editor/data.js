// 화면 없이 쓰는 계산 모음: 입력 항목이 실제로 어디에 저장되는지(학원 정보인지, 이 영역 안인지) 찾아 준다.
import { plainOf } from './rich.js';
export const REF = /^\{학원\.([^}.]+)\}$/;
export const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
export const norm = (s) => String(s).replace(/\s+/g, ' ').trim();

/** 값 하나를 가리키는 손잡이: get() 읽기, set(v) 쓰기. own=false 면 기본값(바꾸면 복사본이 만들어짐). */
export const ptr = (container, key, own = true) => ({ get: () => container[key], set: (v) => { container[key] = v; }, own });

/** 이 영역의 입력 항목(key)이 실제로 값을 갖는 곳 */
export function propPtr(sec, def, academy, key) {
  const d = def.inputs[key];
  const raw = sec.props?.[key];
  // 사용자 값이 없으면 디자인값(디자인이 정한 값), 그것도 없으면 블록 기본값. 디자인값·기본값을 고치면 props 에 복사본이 생긴다.
  const base = sec.디자인값?.[key] !== undefined ? sec.디자인값[key] : d.default;
  const src = raw !== undefined ? raw : base;
  if (typeof src === 'string' && REF.test(src)) return { ...ptr(academy, src.match(REF)[1]), fromAcademy: true };
  if (raw !== undefined) return ptr(sec.props, key);
  return {
    get: () => base, own: false,
    set: (v) => { sec.props ??= {}; sec.props[key] = v; },
  };
}

/** 목록 손잡이에서 바꿀 수 있는 배열을 얻는다 (없으면 만들고, 기본값이면 복사본으로 바꿔서) */
export function mutableList(p) {
  let v = p.get();
  if (!Array.isArray(v)) { v = []; p.set(v); } else if (p.own === false) { v = clone(v); p.set(v); }
  return v;
}

const IMAGE_KEYS = ['사진', '그림', '이미지', '로고'];
const BOOL_KEYS = ['고정', '대표'];
const NUM_KEYS = ['별점'];
export const itemFieldType = (k, isArray) => (isArray ? 'lines' : IMAGE_KEYS.includes(k) ? 'image' : BOOL_KEYS.includes(k) ? 'bool' : NUM_KEYS.includes(k) ? 'number' : k === '글' || k === '내용' || k === '본문' ? 'longtext' : 'text');

/** "강사 목록 [{이름, 사진, 약력[], 과목[], 대표}]" 같은 이름표에서 항목 칸을 읽는다 */
export function parseItemKeys(rawLabel) {
  const m = /\{([^}]*)\}/.exec(rawLabel ?? '');
  if (!m) return null;
  const keys = m[1].split(',').map((s) => s.trim()).filter(Boolean).map((s) => ({ key: s.replace(/\[\]$/, ''), array: s.endsWith('[]') }));
  return keys.length ? keys : null;
}
export const itemNoun = (label) => String(label).replace(/\s*(목록|들)$/, '').replace(/\(.*\)/, '').trim() || '항목';

/** 번호 옵션: "카드 모양: 1 사진 위 / 2 사진 옆" → [{id:1,name:'사진 위'}] */
export function parseOptions(rawLabel, ids) {
  const after = String(rawLabel ?? '').split(':').slice(1).join(':');
  const found = after.split('/').map((s) => /^\s*(\d+)\s*(.+?)\s*$/.exec(s)).filter(Boolean).map((m) => ({ id: Number(m[1]), name: m[2] }));
  return found.length ? found : (ids ?? []).map((n) => ({ id: n, name: `${n}번` }));
}

/** 이 영역에서 글자 하나하나가 어디에 저장돼 있는지 모두 모은다 (화면에서 눌렀을 때 찾기 위해) */
export function leavesOf(sec, def, academy) {
  const out = [];
  const walk = (v, p) => {
    if (typeof v === 'string') { if (!/\{학원\./.test(v) && v.trim()) out.push({ value: v, set: p.set, own: p.own }); return; }
    if (Array.isArray(v)) v.forEach((x, i) => walk(x, ptr(v, i, p.own !== false)));
    else if (isObj(v)) for (const k of Object.keys(v)) walk(v[k], ptr(v, k, p.own !== false));
  };
  if (def) for (const k of Object.keys(def.inputs)) {
    let p = propPtr(sec, def, academy, k);
    const v = p.get();
    // 화면에서 직접 글을 고칠 땐 이 영역만 바뀌게 한다(학원 이름 등 공통 정보는 “학원 정보”에서 고침)
    if (p.fromAcademy && typeof v === 'string') p = { ...p, set: (nv) => { sec.props ??= {}; sec.props[k] = nv; } };
    if (p.own === false && Array.isArray(v)) continue; // 기본 목록은 복사 전에 건드리지 않는다
    walk(v, p);
  }
  for (const k of Object.keys(academy)) walk(academy[k], ptr(academy, k));
  return out;
}

/** 목록 칸: 항목이 2개 이상인 목록 입력을 모두 모은다. 기본 목록도 포함한다(고칠 때 p.set 으로 복사본을 만든다). */
export function listsOf(sec, def, academy) {
  const out = [];
  if (!def) return out;
  for (const k of Object.keys(def.inputs)) {
    if (def.inputs[k].type !== 'list') continue;
    const p = propPtr(sec, def, academy, k);
    const v = p.get();
    if (!Array.isArray(v) || v.length < 2) continue;
    out.push({ key: k, p, items: v });
  }
  return out;
}
const IMG_PATH = /\.(jpe?g|png|webp|gif|svg)$/i;
/** 항목 하나의 대표 글자 칸(목록 항목을 화면에서 찾는 열쇠). 사진 경로와 학원 정보 참조는 뺀다. */
export function itemKeyField(it) {
  if (typeof it === 'string') return undefined; // 글만 있는 항목은 그 글 자체가 열쇠다
  if (!isObj(it)) return undefined;
  return Object.keys(it).find((k) => typeof it[k] === 'string' && it[k].trim() && !IMG_PATH.test(it[k]) && !/\{학원\./.test(it[k]));
}
export const itemKeyText = (it) => (typeof it === 'string' ? (IMG_PATH.test(it) ? '' : it) : isObj(it) ? (it[itemKeyField(it)] ?? '') : '');
/** 새 항목: 지난 항목과 같은 칸 모양, 글은 비우고 대표 칸에만 안내 글을 넣는다(안내 글이 있어야 화면에서 바로 찾아 고칠 수 있다) */
export const NEW_ITEM_TEXT = '여기를 눌러 내용을 쓰세요';
export const NEW_ITEM_BODY = '내용을 여기에 쓰세요';
export function blankItem(sample) {
  if (typeof sample === 'string') return NEW_ITEM_TEXT;
  const o = {}; const key = itemKeyField(sample);
  for (const [k, v] of Object.entries(sample)) {
    if (Array.isArray(v)) o[k] = [];
    else if (typeof v === 'boolean') o[k] = false;
    // 글 칸도 안내 글을 넣는다: 글이 비면 화면이 그 항목을 빼 버린다(항목이 안 보이는 문제)
    else if (typeof v === 'string') o[k] = k === key ? NEW_ITEM_TEXT : (v.trim() && !IMG_PATH.test(v) && !/\{학원\./.test(v) ? NEW_ITEM_BODY : '');
  }
  return o;
}

/** 화면에서 읽은 글자(줄바꿈 포함)와 같은 값을 가진 저장 위치 */
export function findLeaf(leaves, text) {
  const t = norm(text);
  return t ? leaves.find((l) => norm(plainOf(l.value)) === t) : undefined;
}

/** 스타일 묶음 */
// 색 조합: 수집한 사이트(515곳)의 강조색(버튼·제목·배너 배경 중 채도 있는 색)을 색 계열별로 묶은 빈도순. usage = 그 색을 강조색으로 쓴 사이트 수.
// 기존 조합은 그대로 두고, 가까운 색(RGB 거리 40 미만)이 있으면 usage만 붙였다. 배경은 화면에서 고를 수 있는 3가지로 맞췄다.
export const COLOR_SETS = [
  { name: '선명한 주황', 대표색: '#f29300', 배경: '흰색', usage: 41 },
  { name: '깊은 남색', 대표색: '#09214b', 배경: '흰색', usage: 20 },
  { name: '선명한 파랑', 대표색: '#007aff', 배경: '흰색', usage: 15 },
  { name: '밝은 노랑', 대표색: '#ffc800', 배경: '흰색', usage: 13 },
  { name: '선명한 빨강', 대표색: '#f9423a', 배경: '흰색', usage: 10 },
  { name: '바다 파랑', 대표색: '#0069a6', 배경: '흰색', usage: 10 },
  { name: '진한 빨강', 대표색: '#ca151d', 배경: '흰색', usage: 10 },
  { name: '따뜻한 주황', 대표색: '#e0662b', 배경: '연한대표색', usage: 8 },
  { name: '청록', 대표색: '#0f9d8a', 배경: '연한회색', usage: 8 },
  { name: '연보라', 대표색: '#ab9aff', 배경: '연한대표색', usage: 8 },
  { name: '하늘 파랑', 대표색: '#2f6fed', 배경: '흰색', usage: 6 },
  { name: '진한 파랑', 대표색: '#395cc1', 배경: '흰색', usage: 6 },
  { name: '깊은 바다 파랑', 대표색: '#004269', 배경: '흰색', usage: 6 },
  { name: '짙은 숲 초록', 대표색: '#0d5d4c', 배경: '흰색', usage: 5 },
  { name: '코발트', 대표색: '#003fa7', 배경: '흰색', usage: 4 },
  { name: '로즈 핑크', 대표색: '#e0457b', 배경: '흰색', usage: 3 },
  { name: '선명한 보라', 대표색: '#832fff', 배경: '흰색', usage: 3 },
  { name: '숲 초록', 대표색: '#2e9d5b', 배경: '흰색', usage: 2 },
  { name: '짙은 남색', 대표색: '#1f3a8a', 배경: '연한회색', usage: 2 },
  { name: '라벤더 보라', 대표색: '#7a4fd6', 배경: '연한대표색' },
  { name: '차분한 회색', 대표색: '#3d4756', 배경: '연한회색' },
];
// 글꼴 모음: 무료로 쓸 수 있는 글꼴만. font_combos.json 빈도순(고딕 = Pretendard 177곳 + Noto Sans KR 156곳, 같은 모음으로 묶음).
export const FONT_SETS = [
  { key: '고딕', name: '깔끔한 고딕', family: "'Pretendard','Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif", usage: 333 },
  { key: '나눔고딕', name: '정돈된 나눔 고딕', family: "'Nanum Gothic','Apple SD Gothic Neo','Malgun Gothic',sans-serif", usage: 19 },
  { key: 'S코어드림', name: '또렷한 드림 글씨', family: "'S-CoreDream-4Regular','S-Core Dream','Apple SD Gothic Neo',sans-serif", usage: 3 },
  { key: '지마켓산스', name: '산뜻한 지마켓 글씨', family: "'GmarketSansMedium','Gmarket Sans','Apple SD Gothic Neo',sans-serif", usage: 2 },
  { key: '명조', name: '단정한 명조', family: "'Noto Serif KR','Nanum Myeongjo','AppleMyungjo','Batang',serif" },
  { key: '둥근고딕', name: '부드러운 둥근 글씨', family: "'나눔스퀘어라운드','NanumSquareRound','Nanum Square Round','Jua','Apple SD Gothic Neo','Malgun Gothic',sans-serif" },
];

/** usage(몇 곳에서 쓰는 모양·조합인지)는 0 이상의 정수일 때만 쓴다. 아니면 없는 셈. */
export const cleanUsage = (n) => (Number.isInteger(n) && n >= 0 ? n : undefined);

/** 모양 카드에 붙일 'N곳 사용'. usage 가 없으면 빈 문자열(표시 안 함). */
export const usageLabel = (v) => {
  const n = cleanUsage(v?.usage);
  return n === undefined ? '' : `${n}곳 사용`;
};

/** usage 큰 순(빈도순)으로 정렬. usage 가 없는 항목은 원래 순서를 지키며 뒤로 간다. 원본 배열은 바꾸지 않는다. */
export const sortByUsage = (list) => list
  .map((x, i) => ({ x, i }))
  .sort((a, b) => (cleanUsage(b.x.usage) ?? -1) - (cleanUsage(a.x.usage) ?? -1) || a.i - b.i)
  .map(({ x }) => x);

// ───────── 모양 바꾸기: 묶음 탭 · 정렬 · 빠른 넘기기 ─────────
/** 묶음이 없는 모양이 들어가는 칸 이름 */
export const NO_GROUP = '기본';
export const groupOf = (v) => (typeof v?.묶음 === 'string' && v.묶음 ? v.묶음 : NO_GROUP);

/** 묶음 탭 목록: [{ name: '전체', count }, …묶음별(모양 많은 순, 같으면 먼저 나온 순)]. 묶음이 하나뿐이면 '전체'만. */
export function shapeTabs(variants) {
  const counts = new Map();
  for (const v of variants) counts.set(groupOf(v), (counts.get(groupOf(v)) ?? 0) + 1);
  const groups = [...counts].map(([name, count], i) => ({ name, count, i }))
    .sort((a, b) => (a.name === NO_GROUP) - (b.name === NO_GROUP) || b.count - a.count || a.i - b.i)
    .map(({ name, count }) => ({ name, count }));
  return [{ name: '전체', count: variants.length }, ...(groups.length > 1 ? groups : [])];
}

/** 모양 정렬: 'usage' = 많이 쓰는 순(usage 없는 건 번호 순으로 뒤), 'id' = 번호 순. 원본은 그대로 둔다. */
export const sortShapes = (variants, mode = 'usage') => (mode === 'id' ? [...variants].sort((a, b) => a.id - b.id) : sortByUsage(variants));

/** 같은 묶음 안에서 이전(-1)/다음(+1) 모양 번호. 많이 쓰는 순으로 돌고, 끝에서는 처음으로 돌아간다. 같은 묶음에 하나뿐이면 null. */
export function neighborShape(variants, curId, dir) {
  const cur = variants.find((v) => v.id === curId) ?? variants[0];
  if (!cur) return null;
  const ring = sortShapes(variants.filter((v) => groupOf(v) === groupOf(cur)));
  if (ring.length < 2) return null;
  const k = ring.findIndex((v) => v.id === cur.id);
  return ring[(k + (dir < 0 ? -1 : 1) + ring.length) % ring.length].id;
}

/** 편집 화면 문구: '학원 419곳을 분석한 416가지 모양' (숫자는 서버가 센 실제 값) */
export const freeShapesLine = (schema) => `학원 ${schema.researchSites}곳을 분석한 ${Number(schema.shapeCount).toLocaleString('ko-KR')}가지 모양`;

/** 모양 카드의 '조사 N곳'(조사한 학원 중 이 모양을 쓴 곳 수). usage 가 없으면 빈 문자열. */
export const surveyLabel = (v) => {
  const n = cleanUsage(v?.usage);
  return n === undefined ? '' : `조사 ${n.toLocaleString('ko-KR')}곳`;
};

/** 디자인 줄 머리 문구. 조사 곳 수는 '400여 곳'처럼 백 단위로 내려 말한다. N 은 서버가 센 실제 등록 개수. */
export const designHeadline = ({ count = 0, researchSites = 0 } = {}) => {
  const sites = researchSites >= 100 ? `${Math.floor(researchSites / 100) * 100}여 곳` : `${researchSites}곳`;
  return `학원 ${sites} 조사로 만든 디자인 ${count.toLocaleString('ko-KR')}가지 · 모두 무료`;
};
/** 디자인이 묶음 칩(null = 전체)에 맞는가. 칩 축 '첫 화면' → 묶음.첫화면, '색' → 묶음.색 */
export const designMatches = (d, f) => !f || d?.묶음?.[f.축 === '첫 화면' ? '첫화면' : f.축] === f.이름;
