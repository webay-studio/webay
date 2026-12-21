// W9 푸터 (docs/plans/top10-designs-spec.md 3장). 이 파일은 이 몫 작업자만 고친다.
// 할 일: 푸터 3·5 수정(바탕 톤, 열 제목, 링크 ↗)
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// 근거 캡처(…/analysis2/quality/sheets/): b2789da02ca3(푸터 3: 대표색 바탕, 로고 / 정보 / 큰 전화 + 링크 ↗),
// 43c5d9d55dda(푸터 5: 남색 4단, 영문 열 제목, 맨 아래 저작권 줄). 구조·비율·여백만 따랐다.
//
// 기존 모양 고치기: 새 prop(링크[] / 바탕 / 열제목[])이 없으면 원래 html 함수를 그대로 불러서 지금과 똑같이 그린다.
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { 푸터 } from '../sections.js';
import { TONE_CLASS } from '../common.js';

const addInputs = (def, more) => { for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(푸터, {
  링크: { label: '링크 줄 [{글자, 링크}] (모양 3: 큰 전화 아래 ↗ 링크)', type: 'list' },
  열제목: { label: '열 제목 목록 ["MENU", "CONTACT", "FOLLOW"] (모양 5: 채우면 열마다 영문 라벨 제목)', type: 'list' },
});

const asList = (v) => (Array.isArray(v) ? v : []);
const text = (v) => (v == null ? '' : String(v));
/** 같은 페이지 안(#…)이면 →, 다른 페이지·바깥이면 ↗ (설계표 2장 규칙) */
const arrow = (link) => `<span class="w9-ar" aria-hidden="true">${text(link).startsWith('#') ? '→' : '↗'}</span>`;
const linkItems = (list) => asList(list)
  .map((x) => (typeof x === 'string' ? { 글자: x, 링크: x } : x ?? {}))
  .filter((x) => !isBlank(x.링크));
const linkHtml = (x) => `<a href="${esc(safeUrl(x.링크))}"${/^https?:/.test(text(x.링크)) ? ' rel="noopener"' : ''}>${esc(isBlank(x.글자) ? x.링크 : x.글자)}${arrow(x.링크)}</a>`;
const snsItems = (list) => asList(list).map((s) => (typeof s === 'string' ? { 링크: s } : s ?? {})).map((s) => ({ 링크: s.링크 ?? s.주소 ?? '', 글자: s.이름 ?? '' }))
  .filter((s) => !isBlank(s.링크))
  .map((s) => ({ ...s, 글자: isBlank(s.글자) ? hostName(s.링크) : s.글자 }));
const hostName = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; } };

// ───────── 푸터 3 고침: 로고 / 정보 / 큰 전화 + 링크 ↗ ─────────
const foot3Orig = 푸터.variants.find((v) => v.id === 3).html;
function foot3(c) {
  const p = c.props;
  const links = linkItems(p.링크);
  const tone = TONE_CLASS[p.바탕];
  if (!links.length && !tone) return foot3Orig(c);
  const a = c.academy;
  // 푸터는 bare 블록이라 render 가 섹션 클래스를 붙이지 않는다 → 바탕 톤 클래스를 여기서 직접 붙인다(.sec 가 있어야 톤 변수가 걸린다)
  const info = [
    isBlank(a.주소) ? '' : `<p>${esc(a.주소)}</p>`,
    isBlank(a.운영시간) ? '' : `<p>${esc(a.운영시간)}</p>`,
  ].join('');
  const sns = snsItems(p.SNS);
  const right = [
    isBlank(a.전화) ? '' : `<a class="ft3-tel" href="${esc(telHref(a.전화))}">${esc(a.전화)}</a>`,
    links.length || sns.length ? `<p class="ft3-links">${[...links, ...sns].map(linkHtml).join('')}</p>` : '',
  ].join('');
  return `<footer class="sec-footer v3 ft3-cols${tone ? ` sec ${tone}` : ''}"><div class="ft-in"><div class="ft3-row"><div class="ft3-logo">${c.atom('로고', 3, {})}</div><div class="ft3-info">${info}</div><div class="ft3-right">${right}</div></div><small class="ft3-copy">${esc(p.저작권)}</small></div></footer>`;
}
const FOOT3_CSS = `/* 푸터 3 고침 (W9): 링크[]·바탕이 있을 때만 */
.sec-footer.v3.ft3-cols { padding: clamp(48px, 6vw, 72px) 20px clamp(28px, 3vw, 36px); }
.sec-footer.v3.ft3-cols:is(.tone-white, .tone-cream, .tone-brand, .dark) { color: var(--muted); }
.sec-footer.v3.ft3-cols:is(.tone-white, .tone-cream, .tone-brand, .dark) :is(a, .a-logo) { color: var(--text); }
.sec-footer.v3.ft3-cols:is(.tone-white, .tone-cream) { border-top: 1px solid var(--line); }
.sec-footer.v3.ft3-cols .ft-in { display: block; justify-items: normal; text-align: left; }
.sec-footer.v3 .ft3-row { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 5fr) minmax(0, 4fr); gap: 32px clamp(24px, 4vw, 64px); align-items: center; }
.sec-footer.v3 .ft3-logo { display: flex; flex-direction: column; align-items: center; text-align: center; }
.sec-footer.v3 .ft3-info { text-align: center; font-size: .86rem; line-height: 1.7; }
.sec-footer.v3 .ft3-info p { margin: 0; }
.sec-footer.v3 .ft3-right { display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; }
.sec-footer.v3 .ft3-tel { font-size: clamp(26px, 2.6vw, 34px); font-weight: 700; letter-spacing: -0.02em; line-height: 1.2; text-decoration: none; font-variant-numeric: tabular-nums; }
.sec-footer.v3 .ft3-links { display: flex; flex-direction: column; align-items: center; gap: 2px; margin: 0; }
.sec-footer.v3 .ft3-links a { display: inline-flex; align-items: center; gap: 4px; min-height: 36px; font-size: 1.02rem; font-weight: 600; text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 1px; }
.sec-footer.v3 .ft3-links a:hover { opacity: .8; }
.sec-footer.v3 .w9-ar { text-decoration: none; display: inline-block; }
.sec-footer.v3 .ft3-copy { display: block; margin-top: clamp(32px, 4vw, 48px); padding-top: 18px; border-top: 1px solid color-mix(in srgb, currentColor 20%, transparent); font-size: .78rem; opacity: .85; }
@media (max-width: 760px) {
  .sec-footer.v3 .ft3-row { grid-template-columns: 1fr; gap: 24px; }
  .sec-footer.v3 .ft3-copy { text-align: center; }
}`;

// ───────── 푸터 5 고침: 열 제목(영문 라벨) + 로고 / 메뉴 / 연락처 / SNS 4칸, 저작권은 맨 아래 줄 ─────────
const foot5Orig = 푸터.variants.find((v) => v.id === 5).html;
function foot5(c) {
  const p = c.props;
  const heads = asList(p.열제목).map(text);
  if (!heads.some((h) => !isBlank(h))) return foot5Orig(c);
  const a = c.academy;
  const h = (i) => (isBlank(heads[i]) ? '' : `<p class="ft5-h">${esc(heads[i])}</p>`);
  const pages = asList(c.pages);
  const menu = pages.length ? `<ul class="ft5-list">${pages.map((pg) => `<li><a href="${esc(safeUrl(pg.file))}">${esc(pg.제목)}</a></li>`).join('')}</ul>` : '';
  const contact = [
    isBlank(a.전화) ? '' : `<li><a class="ft5-tel" href="${esc(telHref(a.전화))}">${esc(a.전화)}</a></li>`,
    isBlank(a.주소) ? '' : `<li>${esc(a.주소)}</li>`,
    isBlank(a.운영시간) ? '' : `<li>${esc(a.운영시간)}</li>`,
  ].join('');
  const sns = snsItems(p.SNS);
  const cols = [
    `<div class="ft5-col ft5-brand">${c.atom('로고', 1, {})}</div>`,
    menu ? `<div class="ft5-col">${h(0)}${menu}</div>` : '',
    contact ? `<div class="ft5-col">${h(1)}<ul class="ft5-list">${contact}</ul></div>` : '',
    sns.length ? `<div class="ft5-col">${h(2)}<ul class="ft5-list">${sns.map((s) => `<li>${linkHtml(s)}</li>`).join('')}</ul></div>` : '',
  ].filter(Boolean);
  return c.wrap(`<div class="ft5-grid" style="--ft5-n:${cols.length - 1}">${cols.join('')}</div><div class="ft5-bottom"><small>${esc(p.저작권)}</small></div>`, 'ft5-heads');
}
const FOOT5_CSS = `/* 푸터 5 고침 (W9): 열제목[] 이 있을 때만. 바탕(대표색·어두움)은 공통 바탕 톤이 색 변수를 뒤집는다 */
.sec-footer.v5.ft5-heads { padding: clamp(56px, 7vw, 88px) 20px clamp(24px, 3vw, 32px); font-size: .9rem; }
.sec-footer.v5.ft5-heads:is(.tone-brand, .dark) { border-top: 0; }
.sec-footer.v5 .ft5-grid { display: grid; grid-template-columns: minmax(0, 2.2fr) repeat(var(--ft5-n), minmax(0, 3fr)); gap: 32px clamp(24px, 4vw, 56px); align-items: start; } /* 운영시간 '월~금 14:00~22:00 / 토 10:00~18:00' 이 한 줄에 들어가게 정보 열을 넓힘 (T-348) */
.sec-footer.v5 .ft5-h { margin: 0 0 18px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); line-height: 1.4; text-transform: uppercase; color: var(--text); }
.sec-footer.v5 .ft5-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; line-height: 1.6; }
.sec-footer.v5 .ft5-list a { color: var(--muted); text-decoration: none; transition: color .15s; }
.sec-footer.v5 .ft5-list a:hover { color: var(--text); }
.sec-footer.v5 .ft5-list a.ft5-tel { color: var(--text); font-weight: 700; font-variant-numeric: tabular-nums; }
.sec-footer.v5 .w9-ar { margin-left: 3px; font-size: .9em; }
.sec-footer.v5 .ft5-bottom { margin-top: clamp(40px, 5vw, 64px); padding-top: 20px; border-top: 1px solid var(--line); font-size: .78rem; }
@media (max-width: 900px) { .sec-footer.v5 .ft5-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .sec-footer.v5 .ft5-brand { grid-column: 1 / -1; } }
@media (max-width: 520px) { .sec-footer.v5 .ft5-grid { grid-template-columns: 1fr; gap: 28px; } }`;

export default {
  blocks: [],
  shapes: [
    { type: '푸터', variants: [{ id: 3, replace: true, name: '큰 연락처', html: foot3 }], css: FOOT3_CSS },
    { type: '푸터', variants: [{ id: 5, replace: true, name: '4칸 흰 바탕', html: foot5 }], css: FOOT5_CSS },
  ],
};
