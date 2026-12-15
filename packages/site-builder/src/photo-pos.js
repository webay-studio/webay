// 사진의 보이는 위치 (사이트.json › 사진위치: { "사진 경로": "x% y%" }).
// 칸이 없는 사진은 그대로 둔다(가운데 = 예전과 같은 출력). 모양(블록)마다 고치지 않고,
// 렌더가 끝난 섹션 HTML 에서 <img src> 와 인라인 background-image 를 한 곳에서 맞춘다.
import { esc, safeUrl } from './util.js';

const POS_RE = /^(\d{1,3}(?:\.\d{1,2})?)% (\d{1,3}(?:\.\d{1,2})?)%$/;

/** "x% y%" 를 0~100 으로 자른 정규 글자로. 숫자 % 두 개가 아니면 null (주입 방지: 다른 글자는 받지 않는다). */
export function normalizePos(v) {
  if (typeof v !== 'string') return null;
  const m = POS_RE.exec(v.trim());
  if (!m) return null;
  const clamp = (n) => Math.min(100, Math.max(0, Number(n)));
  return `${clamp(m[1])}% ${clamp(m[2])}%`;
}

/** 사진위치 칸을 { 이스케이프된 src: 정규 위치 } 표로 바꾼다. 쓸 수 없는 값은 버린다. */
export function posTable(map) {
  const table = new Map();
  if (!map || typeof map !== 'object' || Array.isArray(map)) return table;
  for (const [path, v] of Object.entries(map)) {
    const pos = normalizePos(v);
    if (pos && typeof path === 'string' && path) table.set(esc(safeUrl(path)), pos);
  }
  return table;
}

const IMG_TAG = /<img\b[^>]*>/g;
const STYLE_ATTR = /\sstyle="([^"]*)"/;
const URL_IN = /url\((['"]?)([^'")]*)\1\)/g;

/** 섹션 HTML 한 덩이에 사진 위치를 입힌다. 표가 비어 있으면 입력을 그대로 돌려준다(같은 문자열). */
export function applyPhotoPos(html, table) {
  if (!table || table.size === 0 || (!html.includes('<img') && !html.includes('url('))) return html;
  let out = html.replace(IMG_TAG, (tag) => {
    const src = /\ssrc="([^"]*)"/.exec(tag);
    const pos = src && table.get(src[1]);
    if (!pos) return tag;
    const st = STYLE_ATTR.exec(tag);
    if (st) return tag.replace(STYLE_ATTR, ` style="${st[1]};object-position:${pos}"`);
    return tag.replace('<img', `<img style="object-position:${pos}"`);
  });
  // 인라인 배경 사진: background-image 를 쓰는 style 에서 그 사진의 위치를 함께 준다
  out = out.replace(/\sstyle="([^"]*)"/g, (whole, css) => {
    if (!/background(-image)?\s*:/.test(css) || !css.includes('url(')) return whole;
    let hit = null;
    for (const m of css.matchAll(URL_IN)) { const p = table.get(m[2]); if (p) { hit = p; break; } }
    return hit ? ` style="${css};background-position:${hit}"` : whole;
  });
  return out;
}
