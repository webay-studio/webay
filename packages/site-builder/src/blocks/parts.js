// 3~5단계 섹션이 함께 쓰는 작은 조각(카드·한 줄 등)과 도우미
import { esc, safeUrl, isBlank } from '../util.js';

export const list = (v) => (Array.isArray(v) ? v : []);
export const str = (v) => (v == null ? '' : String(v));

/** 섹션 공통 입력: 제목 + 소개글(선택) */
export const titleInputs = (defTitle) => ({
  제목: { label: '섹션 제목', type: 'text', default: defTitle },
  소개: { label: '소개글(선택)', type: 'longtext' },
});
/** 카드 모양 입력 (조각 변형 1~3) */
export const cardInput = (names) => ({ label: `카드 모양: ${names.map((n, i) => `${i + 1} ${n}`).join(' / ')}`, type: 'number', default: 1, options: [1, 2, 3] });

export const head = (ctx) => `<div class="sec-head">${ctx.atom('제목', 2, { 글: ctx.props.제목 })}${isBlank(ctx.props.소개) ? '' : ctx.atom('본문', 1, { 글: ctx.props.소개 })}</div>`;

export const cardVariant = (ctx) => [1, 2, 3].includes(Number(ctx.props.카드)) ? Number(ctx.props.카드) : 1;

export const stars = (n) => { const k = Math.max(0, Math.min(5, Math.round(Number(n) || 0))); return '★'.repeat(k) + '☆'.repeat(5 - k); };
export const tags = (arr) => list(arr).map((s) => `<span class="tag">${esc(s)}</span>`).join('');

/** 사진 목록: 문자열 또는 {그림, 설명} 모두 허용 */
export const photos = (v) => list(isBlank(v) ? [] : Array.isArray(v) ? v : [v]).map((p) => (typeof p === 'string' ? { 그림: p, 설명: '' } : p)).filter((p) => !isBlank(p.그림));
export const img = (p, cls = '') => `<img class="${cls}" src="${esc(safeUrl(p.그림))}" alt="${esc(p.설명)}" loading="lazy">`;

export const initial = (name) => esc(str(name).trim().slice(0, 1));
export const mapLink = (addr) => `https://map.naver.com/p/search/${encodeURIComponent(addr)}`;

export const youtubeId = (u) => {
  const m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/.exec(str(u));
  return m ? m[1] : '';
};

/** 뒤에서부터 순서 유지하며 고정(pin) 먼저 */
export const pinFirst = (items) => [...items].sort((a, b) => Number(!!b.고정) - Number(!!a.고정));

export const rollKeyframes = (name, n) => {
  const step = 100 / n;
  return `@keyframes ${name}{${Array.from({ length: n }, (_, i) => `${(i * step).toFixed(2)}%,${((i + 1) * step - step * 0.12).toFixed(2)}%{transform:translateY(${-i * 100}%)}`).join('')}}`;
};
