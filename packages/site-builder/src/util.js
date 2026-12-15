// 공통 도우미: HTML 이스케이프, 링크 검사, 값 해석
import { sanitizeRich } from './rich.js';

// 평문은 예전처럼 그대로 이스케이프. '<'가 든 글(꾸민 글)은 허용 태그만 남기는 정리를 거친다.
export function esc(v) {
  const s = String(v ?? '');
  if (s.includes('<')) return sanitizeRich(s);
  return s
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** 이동할 곳: http(s), tel:, mailto:, #앵커, 상대경로만 허용. 나머지는 '#'. */
export function safeUrl(u) {
  const s = String(u ?? '').trim();
  if (!s) return '#';
  if (/^(https?:|tel:|mailto:|#|\/|\.\/|\.\.\/)/i.test(s)) return s;
  if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return '#'; // javascript: 등 차단
  return s;
}

export const telHref = (num) => 'tel:' + String(num ?? '').replace(/[^0-9+]/g, '');

export const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** 'a.b.c' 경로로 값 꺼내기 (루트는 {학원: …}) */
export function getPath(root, path) {
  let cur = root;
  for (const k of path.split('.')) {
    if (cur == null) return undefined;
    cur = cur[k];
  }
  return cur;
}

const REF = /\{([^{}]+)\}/g;

/** 문자열 안의 {학원.이름} 참조 목록 */
export function findRefs(str) {
  return [...String(str).matchAll(REF)].map((m) => m[1].trim());
}

/** 값 안의 {학원.xxx}를 실제 값으로 바꾼다. 문자열 전체가 참조 하나면 원래 값(배열 등) 그대로. */
export function interpolate(value, root) {
  if (typeof value === 'string') {
    const whole = value.match(/^\{([^{}]+)\}$/);
    if (whole) return getPath(root, whole[1].trim()) ?? '';
    return value.replace(REF, (_, p) => {
      const v = getPath(root, p.trim());
      if (v == null) return '';
      return Array.isArray(v) ? v.join(', ') : String(v);
    });
  }
  if (Array.isArray(value)) return value.map((v) => interpolate(v, root));
  if (isPlainObject(value)) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, interpolate(v, root)]));
  }
  return value;
}

export const isBlank = (v) => v == null || v === '' || (Array.isArray(v) && v.length === 0);
