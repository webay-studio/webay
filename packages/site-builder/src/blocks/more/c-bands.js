// T-104 모양 늘리기 묶음 (c-bands). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md.
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// T-108 (모양 늘리기 C: 푸터·띠 종류)
//   푸터 11~20 · 숫자띠 4~8 · 슬로건띠 4~6 · 새 블록 띠배너(midband) 1~9
// 근거: analysis2/variants_r0.12.json kinds['푸터'·'숫자 카운터 띠'·'슬로건·제목 띠'·'중간 띠 배너(이벤트·홍보)'].
// 배치·비율·여백만 참고했다. 색·글꼴·모서리는 CSS 변수만 쓴다. 빈 값이면 그 조각은 그리지 않는다.
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { list, str, photos, img } from '../parts.js';
import { 푸터 } from '../sections.js';
import { TONE_CLASS } from '../common.js';
import w4 from '../top10/w4-bands.js';

const addInputs = (def, more) => { for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
const 숫자띠 = w4.blocks.find((b) => b.type === '숫자띠');
const 슬로건띠 = w4.blocks.find((b) => b.type === '슬로건띠');

// ── 공용 조각 ──────────────────────────────────────────────
/** *낱말* → 강조 글자, 줄바꿈 → <br> */
const hl = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>').replace(/\r?\n/g, '<br>');
const brs = (s) => esc(s).replace(/\r?\n/g, '<br>');
const arrow = (href) => (/^https?:\/\//i.test(str(href)) ? '↗' : '→');
const ext = (href) => (/^https?:/i.test(str(href)) ? ' rel="noopener"' : '');
const firstPhoto = (v) => photos(v)[0];

// ═════════════════════════════════════════════════════════
// 푸터 11~20
// ═════════════════════════════════════════════════════════
addInputs(푸터, {
  정보줄: { label: '사업자 정보 줄 ["대표 : 홍길동", "사업자등록번호 : 000-00-00000"] (모양 11~20)', type: 'list' },
  상담문구: { label: '상담 안내 문구 (모양 15·16·20)', type: 'text', default: '공부 고민, 지금 바로 상담해 보세요' },
});

/** 바탕(공통 props) 이 있으면 그 톤, 없으면 모양별 기본 클래스. .sec 가 있어야 톤 색 변수가 걸린다 */
const ftWrap = (c, id, defTone, inner, extra = '') => {
  const tone = TONE_CLASS[c.props.바탕] ?? defTone;
  return `<footer class="sec-footer v${id} cb-ft sec${tone ? ` ${tone}` : ''}${extra ? ` ${extra}` : ''}"><div class="ft-in">${inner}</div></footer>`;
};
const logo = (c, v = 3) => `<div class="cb-logo">${c.atom('로고', v, {})}</div>`;
/** 학원 정보(상호·주소·전화·운영시간) + 정보줄. 빈 값은 뺀다 */
function infoParts(c) {
  const a = c.academy;
  const base = [['상호', a.이름], ['주소', a.주소], ['전화', a.전화], ['운영시간', a.운영시간]]
    .filter(([, v]) => !isBlank(v))
    .map(([k, v]) => ({ k, v: k === '전화' ? `<a href="${esc(telHref(v))}">${esc(v)}</a>` : esc(v) }));
  const more = list(c.props.정보줄).map(str).map((s) => s.trim()).filter(Boolean).map((s) => ({ k: '', v: esc(s) }));
  return [...base, ...more];
}
const infoInline = (c) => { const ps = infoParts(c); return ps.length ? `<p class="cb-info">${ps.map((x) => `<span>${x.k ? `<b>${x.k}</b> ` : ''}${x.v}</span>`).join('')}</p>` : ''; };
const infoRows = (c) => { const ps = infoParts(c); return ps.length ? `<ul class="cb-rows">${ps.map((x) => `<li>${x.k ? `<b>${x.k}</b>` : ''}<span>${x.v}</span></li>`).join('')}</ul>` : ''; };
const menuItems = (c) => list(c.pages).filter((pg) => pg && !isBlank(pg.file));
const menuRow = (c, cls = 'cb-menu') => { const m = menuItems(c); return m.length ? `<nav class="${cls}" aria-label="바닥 메뉴">${m.map((pg) => `<a href="${esc(safeUrl(pg.file))}">${esc(pg.제목)}</a>`).join('')}</nav>` : ''; };
const hostName = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return str(url); } };
const snsItems = (c) => list(c.props.SNS).map((s) => (typeof s === 'string' ? { 링크: s } : s ?? {}))
  .map((s) => ({ 링크: str(s.링크 ?? s.주소), 글자: str(s.이름) }))
  .filter((s) => !isBlank(s.링크))
  .map((s) => ({ ...s, 글자: isBlank(s.글자) ? hostName(s.링크) : s.글자 }));
const snsRow = (c, cls = 'cb-sns') => { const s = snsItems(c); return s.length ? `<p class="${cls}">${s.map((x) => `<a href="${esc(safeUrl(x.링크))}" rel="noopener">${esc(x.글자)}</a>`).join('')}</p>` : ''; };
/** SNS 를 동그라미 첫 글자로 */
const snsDots = (c) => { const s = snsItems(c); return s.length ? `<p class="cb-dots">${s.map((x) => `<a href="${esc(safeUrl(x.링크))}" rel="noopener" aria-label="${esc(x.글자)}"><span aria-hidden="true">${esc(x.글자.slice(0, 1))}</span></a>`).join('')}</p>` : ''; };
const copy = (c) => (isBlank(c.props.저작권) ? '' : `<small class="cb-copy">${esc(c.props.저작권)}</small>`);
/** 전화·카카오 상담 버튼 두 개 (없는 쪽은 뺀다) */
const ctaBtns = (c) => {
  const a = c.academy;
  const b = [
    isBlank(a.전화) ? '' : `<a class="a-btn fill cb-btn" href="${esc(telHref(a.전화))}">전화 상담 ${esc(a.전화)}</a>`,
    isBlank(a.카카오채널) ? '' : `<a class="a-btn line cb-btn" href="${esc(safeUrl(a.카카오채널))}" rel="noopener">카카오톡 상담</a>`,
  ].join('');
  return b ? `<div class="cb-btns">${b}</div>` : '';
};
const ctaText = (c) => (isBlank(c.props.상담문구) ? '' : `<p class="cb-cta">${esc(c.props.상담문구)}</p>`);

const footerShapes = [
  {
    id: 11, name: '위 링크 막대 + 정보', 묶음: '밝은 바탕', usage: 13, source: 'shots/968cfdd2cae5/p0_s12.jpg',
    html: (c) => {
      const bar = [menuRow(c), snsRow(c)].join('');
      return ftWrap(c, 11, '', `${bar ? `<div class="cb-bar">${bar}</div>` : ''}<div class="cb-split">${logo(c)}<div class="cb-body">${infoInline(c)}${copy(c)}</div></div>`, 'cb-soft');
    },
  },
  {
    id: 12, name: '로고 + 정보 여러 줄', 묶음: '어두운 바탕', usage: 146, source: 'shots/16d5e63b1b62/p0_s13.jpg',
    html: (c) => ftWrap(c, 12, 'dark', `<div class="cb-split">${logo(c)}<div class="cb-body">${infoInline(c)}${snsRow(c)}${copy(c)}</div></div>`),
  },
  {
    id: 13, name: '공지 + 고객센터', 묶음: '정보 많은', usage: 3, source: 'shots/3c44161d09cb/p0_s05.jpg',
    html: (c) => {
      const a = c.academy;
      const news = list(a.공지).filter((n) => n && !isBlank(n.제목)).slice(0, 3);
      const left = news.length ? `<div class="cb-news"><p class="cb-h">공지사항</p><ul>${news.map((n) => `<li><span>${esc(n.제목)}</span>${isBlank(n.날짜) ? '' : `<time>${esc(n.날짜)}</time>`}</li>`).join('')}</ul></div>` : '';
      const right = isBlank(a.전화) && isBlank(a.운영시간) ? '' : `<div class="cb-desk"><p class="cb-h">고객센터</p>${isBlank(a.전화) ? '' : `<a class="cb-bigtel" href="${esc(telHref(a.전화))}">${esc(a.전화)}</a>`}${isBlank(a.운영시간) ? '' : `<p class="cb-hours">${esc(a.운영시간)}</p>`}</div>`;
      const top = left || right ? `<div class="cb-top${left && right ? '' : ' cb-one'}">${left}${right}</div>` : '';
      return ftWrap(c, 13, 'dark', `${top}<div class="cb-mid"><div>${logo(c, 1)}${infoInline(c)}</div>${snsDots(c)}</div>${copy(c) ? `<div class="cb-end">${copy(c)}</div>` : ''}`);
    },
  },
  {
    id: 14, name: '한글 열 제목 4칸', 묶음: '여러 칸', usage: 7, source: 'shots/2df9bf6bd539/p0_s02.jpg',
    html: (c) => {
      const a = c.academy;
      const m = menuItems(c);
      const cols = [
        `<div class="cb-col cb-col-brand">${logo(c)}${isBlank(a.소개) ? '' : `<p class="cb-intro">${esc(str(a.소개).split(/\r?\n/)[0])}</p>`}${snsRow(c)}</div>`,
        m.length ? `<div class="cb-col"><p class="cb-h">바로가기</p><ul>${m.map((pg) => `<li><a href="${esc(safeUrl(pg.file))}">${esc(pg.제목)}</a></li>`).join('')}</ul></div>` : '',
        isBlank(a.주소) ? '' : `<div class="cb-col"><p class="cb-h">오시는 길</p><ul><li>${esc(a.주소)}</li></ul></div>`,
        isBlank(a.전화) && isBlank(a.운영시간) ? '' : `<div class="cb-col"><p class="cb-h">상담 문의</p><ul>${isBlank(a.전화) ? '' : `<li><a class="cb-strong" href="${esc(telHref(a.전화))}">${esc(a.전화)}</a></li>`}${isBlank(a.운영시간) ? '' : `<li>${esc(a.운영시간)}</li>`}</ul></div>`,
      ].filter(Boolean);
      return ftWrap(c, 14, 'dark', `<div class="cb-cols" style="--cb-n:${cols.length - 1}">${cols.join('')}</div>${copy(c) ? `<div class="cb-end">${copy(c)}</div>` : ''}`);
    },
  },
  {
    id: 15, name: '상담 버튼 + 정보(어두운)', 묶음: '상담 버튼', usage: 12, source: 'shots/d5ea2b7fb6ec/p0_s25.jpg',
    html: (c) => ftWrap(c, 15, 'dark', `<div class="cb-split cb-split-end"><div class="cb-body">${logo(c, 1)}${menuRow(c)}${infoInline(c)}${copy(c)}</div><div class="cb-side">${ctaText(c)}${ctaBtns(c)}</div></div>`),
  },
  {
    id: 16, name: '상담 버튼 + 정보(밝은)', 묶음: '상담 버튼', usage: 9, source: 'shots/e09b7804e72f/p0_s18.jpg',
    html: (c) => {
      const a = c.academy;
      const box = ctaText(c) || ctaBtns(c) ? `<div class="cb-callbox">${ctaText(c)}${isBlank(a.운영시간) ? '' : `<p class="cb-hours">${esc(a.운영시간)}</p>`}${ctaBtns(c)}</div>` : '';
      return ftWrap(c, 16, 'tone-white', `${box}<div class="cb-split">${logo(c)}<div class="cb-body">${menuRow(c)}${infoInline(c)}${snsRow(c)}${copy(c)}</div></div>`);
    },
  },
  {
    id: 17, name: '사업자 정보 접기', 묶음: '밝은 바탕', usage: 5, source: 'shots/886b38c0aaa8/p0_s06.jpg',
    html: (c) => {
      const rows = infoRows(c);
      return ftWrap(c, 17, 'tone-cream', `<div class="cb-line">${logo(c, 1)}${menuRow(c)}${snsRow(c)}</div>${rows ? `<details class="cb-fold"><summary>사업자 정보 보기</summary>${rows}</details>` : ''}${copy(c)}`);
    },
  },
  {
    id: 18, name: '가운데 큰 이름', 묶음: '가운데 정렬', usage: 3, source: 'shots/b2789da02ca3/p1_s07.jpg',
    html: (c) => {
      const a = c.academy;
      return ftWrap(c, 18, 'tone-white', `${isBlank(a.이름) ? logo(c) : `<p class="cb-name">${esc(a.이름)}</p>`}${menuRow(c)}${infoInline(c)}${snsRow(c)}${copy(c)}`);
    },
  },
  {
    id: 19, name: '사진 줄 + 정보', 묶음: '사진·색 바탕', usage: 3, source: 'shots/9885c1df4976/p0_s11.jpg',
    html: (c) => {
      const ps = photos(c.academy.사진).slice(0, 3);
      const strip = ps.length ? `<ul class="cb-photos cb-n${ps.length}">${ps.map((p) => `<li>${img(p, 'cb-ph')}${isBlank(p.설명) ? '' : `<span>${esc(p.설명)}</span>`}</li>`).join('')}</ul>` : '';
      return ftWrap(c, 19, 'tone-white', `${strip}<div class="cb-split">${logo(c)}<div class="cb-body">${infoInline(c)}${snsRow(c)}${copy(c)}</div></div>`);
    },
  },
  {
    id: 20, name: '대표색 상담 문구', 묶음: '사진·색 바탕', usage: 2, source: 'shots/43c5d9d55dda/p0_s07.jpg',
    html: (c) => {
      const call = ctaText(c) || ctaBtns(c) ? `<div class="cb-hero">${ctaText(c)}${ctaBtns(c)}</div>` : '';
      return ftWrap(c, 20, 'tone-brand', `${call}<div class="cb-split">${logo(c, 1)}<div class="cb-body">${menuRow(c)}${infoInline(c)}${snsRow(c)}${copy(c)}</div></div>`);
    },
  },
];

const FOOTER_CSS = `/* 푸터 11~20 (T-108) */
.sec-footer.cb-ft { padding: clamp(44px, 5vw, 72px) 20px clamp(28px, 3vw, 40px); color: var(--muted); font-size: .9rem; line-height: 1.7; }
.sec-footer.cb-ft a, .sec-footer.cb-ft .a-logo { color: var(--text); }
.sec-footer.cb-ft.tone-white, .sec-footer.cb-ft.tone-light, .sec-footer.cb-ft.tone-cream { border-top: 1px solid var(--line); }
.sec-footer.cb-soft { background: color-mix(in srgb, var(--text) 5%, var(--bg)); border-top: 1px solid var(--line); }
.sec-footer.cb-ft .ft-in { display: block; text-align: left; }
.sec-footer.cb-ft .a-logo img { max-height: 40px; width: auto; }
.sec-footer .cb-split { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 8fr); gap: 20px clamp(24px, 4vw, 64px); align-items: start; }
.sec-footer .cb-split-end { grid-template-columns: minmax(0, 7fr) minmax(0, 4fr); align-items: center; }
.sec-footer .cb-body > * + * { margin-top: 12px; }
.sec-footer .cb-info { margin: 0; display: flex; flex-wrap: wrap; gap: 2px 18px; }
.sec-footer .cb-info span { overflow-wrap: anywhere; }
.sec-footer .cb-info b { font-weight: 600; color: var(--text); }
.sec-footer .cb-info a { text-decoration: none; }
.sec-footer .cb-menu { display: flex; flex-wrap: wrap; gap: 4px 22px; }
.sec-footer .cb-menu a { text-decoration: none; font-weight: 600; min-height: 32px; display: inline-flex; align-items: center; }
.sec-footer .cb-menu a:hover, .sec-footer .cb-sns a:hover { opacity: .75; }
.sec-footer .cb-sns { margin: 0; display: flex; flex-wrap: wrap; gap: 4px 16px; }
.sec-footer .cb-sns a { font-size: .86rem; text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1px; }
.sec-footer .cb-copy { display: block; font-size: .78rem; }
.sec-footer .cb-h { margin: 0 0 14px; font-family: var(--font-head); font-size: 1.05rem; font-weight: 700; color: var(--text); }
.sec-footer .cb-end { margin-top: clamp(28px, 4vw, 44px); padding-top: 18px; border-top: 1px solid var(--line); }
/* 11: 위 링크 막대 */
.sec-footer.v11 .cb-bar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px 24px; margin: calc(-1 * clamp(20px, 2.4vw, 36px)) 0 clamp(28px, 3.4vw, 44px); padding-bottom: 14px; border-bottom: 1px solid var(--line); }
.sec-footer.v11 .cb-menu a { font-weight: 500; }
/* 12: 로고 + 정보 여러 줄 */
.sec-footer.v12 .cb-info { flex-direction: column; gap: 4px; }
.sec-footer.v12 .cb-info span + span { margin: 0; }
/* 13: 공지 + 고객센터 */
.sec-footer.v13 .cb-top { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 4fr); gap: 32px clamp(32px, 7vw, 120px); padding-bottom: clamp(32px, 4vw, 48px); margin-bottom: clamp(28px, 4vw, 44px); border-bottom: 1px solid var(--line); }
.sec-footer.v13 .cb-top.cb-one { grid-template-columns: minmax(0, 1fr); }
.sec-footer.v13 .cb-news ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.sec-footer.v13 .cb-news li { display: flex; justify-content: space-between; gap: 16px; color: var(--text); }
.sec-footer.v13 .cb-news li span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-footer.v13 .cb-news time { flex: none; color: var(--muted); font-variant-numeric: tabular-nums; }
.sec-footer .cb-bigtel { display: inline-block; font-family: var(--font-head); font-size: clamp(28px, 3vw, 38px); font-weight: 800; letter-spacing: -0.02em; line-height: 1.2; text-decoration: none; font-variant-numeric: tabular-nums; }
.sec-footer.v13 .cb-bigtel { color: var(--brand-text); }
.sec-footer .cb-hours { margin: 8px 0 0; font-size: .86rem; }
.sec-footer.v13 .cb-mid { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; }
.sec-footer.v13 .cb-mid .cb-logo { margin-bottom: 12px; }
.sec-footer .cb-dots { margin: 0; display: flex; gap: 10px; flex: none; }
.sec-footer .cb-dots a { width: 44px; height: 44px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: var(--surface); color: var(--text); font-weight: 700; text-decoration: none; }
/* 14: 한글 열 제목 4칸 */
.sec-footer.v14 .cb-cols { display: grid; grid-template-columns: minmax(0, 4fr) repeat(var(--cb-n, 3), minmax(0, 3fr)); gap: 32px clamp(24px, 4vw, 56px); align-items: start; }
.sec-footer.v14 .cb-col ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.sec-footer.v14 .cb-col ul a { color: var(--muted); text-decoration: none; }
.sec-footer.v14 .cb-col ul a:hover { color: var(--text); }
.sec-footer.v14 .cb-col ul a.cb-strong { color: var(--text); font-weight: 700; }
.sec-footer.v14 .cb-intro { margin: 14px 0 0; }
.sec-footer.v14 .cb-col-brand .cb-sns { margin-top: 12px; }
/* 15·16·20: 상담 버튼 */
.sec-footer .cb-cta { margin: 0; font-family: var(--font-head); font-size: clamp(19px, 1.9vw, 24px); font-weight: 700; line-height: 1.4; color: var(--text); }
.sec-footer .cb-btns { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
.sec-footer.cb-ft a.a-btn.fill { color: var(--brand-contrast); }
.sec-footer.cb-ft a.a-btn.line { color: var(--brand-text); }
.sec-footer .cb-btn { min-height: 48px; }
.sec-footer.v15 .cb-body .cb-logo { margin-bottom: 4px; }
.sec-footer.v15 .cb-side { padding: clamp(20px, 2.4vw, 28px); border: 1px solid var(--line); border-radius: var(--radius); }
.sec-footer.v16 .cb-callbox { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 4px 32px; margin-bottom: clamp(32px, 4vw, 48px); padding: clamp(24px, 3vw, 36px); border-radius: var(--radius); background: var(--brand-soft); }
.sec-footer.v16 .cb-callbox .cb-cta, .sec-footer.v16 .cb-callbox .cb-hours { grid-column: 1; }
.sec-footer.v16 .cb-callbox .cb-btns { grid-column: 2; grid-row: 1 / span 2; margin: 0; }
/* 17: 사업자 정보 접기 */
.sec-footer.v17 .cb-line { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 32px; }
.sec-footer.v17 .cb-line .cb-menu { flex: 1 1 auto; }
.sec-footer.v17 .cb-fold { margin-top: 20px; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
.sec-footer.v17 .cb-fold summary { cursor: pointer; min-height: 48px; display: flex; align-items: center; font-weight: 600; color: var(--text); }
.sec-footer.v17 .cb-fold summary::after { content: '+'; margin-left: auto; font-size: 1.2em; }
.sec-footer.v17 .cb-fold[open] summary::after { content: '−'; }
.sec-footer .cb-rows { list-style: none; margin: 0 0 16px; padding: 0; display: grid; gap: 6px; }
.sec-footer .cb-rows li { display: flex; gap: 12px; }
.sec-footer .cb-rows b { flex: none; min-width: 5em; font-weight: 600; color: var(--text); }
.sec-footer .cb-rows span { min-width: 0; overflow-wrap: anywhere; }
.sec-footer.v17 .cb-copy { margin-top: 16px; }
/* 18: 가운데 큰 이름 */
.sec-footer.v18 .ft-in { text-align: center; }
.sec-footer.v18 .ft-in > * + * { margin-top: 16px; }
.sec-footer.v18 .cb-name { margin: 0; font-family: var(--font-head); font-size: clamp(32px, 4.4vw, 56px); font-weight: 800; letter-spacing: -0.04em; line-height: 1.15; color: var(--text); }
.sec-footer.v18 :is(.cb-menu, .cb-info, .cb-sns) { justify-content: center; }
.sec-footer.v18 .cb-logo { display: flex; justify-content: center; }
/* 19: 사진 줄 */
.sec-footer.v19 .cb-photos { list-style: none; margin: 0 0 clamp(32px, 4vw, 48px); padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.sec-footer.v19 .cb-photos.cb-n1 { grid-template-columns: minmax(0, 1fr); }
.sec-footer.v19 .cb-photos.cb-n2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.sec-footer.v19 .cb-photos li { position: relative; overflow: hidden; border-radius: var(--radius); }
.sec-footer.v19 .cb-ph { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; }
.sec-footer.v19 .cb-photos span { position: absolute; left: 10px; bottom: 10px; padding: 2px 10px; border-radius: 99px; background: var(--bg); color: var(--text); font-size: .78rem; font-weight: 600; }
/* 20: 대표색 상담 문구 */
.sec-footer.v20 .cb-hero { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px 32px; padding-bottom: clamp(28px, 4vw, 44px); margin-bottom: clamp(28px, 4vw, 44px); border-bottom: 1px solid var(--line); }
.sec-footer.v20 .cb-cta { font-size: clamp(22px, 2.6vw, 32px); }
.sec-footer.v20 .cb-btns { margin: 0; }
.sec-footer.v20 .a-btn { border-radius: 999px; }
@media (max-width: 900px) {
  .sec-footer.v14 .cb-cols { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-footer.v14 .cb-col-brand { grid-column: 1 / -1; }
}
@media (max-width: 720px) {
  .sec-footer :is(.cb-split, .cb-split-end) { grid-template-columns: minmax(0, 1fr); }
  .sec-footer.v13 .cb-top { grid-template-columns: minmax(0, 1fr); }
  .sec-footer.v13 .cb-mid { flex-direction: column; }
  .sec-footer.v16 .cb-callbox { grid-template-columns: minmax(0, 1fr); }
  .sec-footer.v16 .cb-callbox .cb-btns { grid-column: 1; grid-row: auto; margin-top: 12px; }
  .sec-footer.v19 .cb-photos { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-footer.v19 .cb-photos li:nth-child(3) { display: none; }
  .sec-footer .cb-btns .a-btn { flex: 1 1 100%; }
}
@media (max-width: 520px) { .sec-footer.v14 .cb-cols { grid-template-columns: minmax(0, 1fr); } }`;

// ═════════════════════════════════════════════════════════
// 숫자띠 4~8
// ═════════════════════════════════════════════════════════
addInputs(숫자띠, {
  사진: { label: '사진 (6번, 첫 장)', type: 'image', default: '{학원.사진}' },
  버튼글자: { label: '버튼 글자 (7번)', type: 'text', default: '상담 신청하기' },
  링크: { label: '버튼 링크 (7번, 비면 전화 걸기)', type: 'link' },
});
/** "120명+" → ["120", "명+"] */
const splitNum = (s) => { const m = /^\s*([+\-]?[\d][\d.,:~]*)\s*(.*)$/.exec(str(s)); return m ? [m[1], m[2].trim()] : [str(s).trim(), '']; };
const statItems = (p) => list(p.항목).map((r) => {
  if (r == null || typeof r !== 'object' || isBlank(str(r.숫자).trim())) return null;
  const [num, unit] = r.단위 == null ? splitNum(r.숫자) : [str(r.숫자).trim(), str(r.단위)];
  return { num, unit, label: str(r.라벨 ?? r.제목) };
}).filter(Boolean);
const numHtml = (r, cls = 'cs-num') => `<p class="${cls}"><b>${esc(r.num)}</b>${r.unit ? `<span>${esc(r.unit)}</span>` : ''}</p>`;
const statHead = (p, cls = '') => {
  const h = [
    isBlank(p.라벨) ? '' : `<p class="cs-label">${esc(p.라벨)}</p>`,
    isBlank(str(p.제목).trim()) ? '' : `<h2 class="cs-title">${hl(p.제목)}</h2>`,
    isBlank(p.소개) ? '' : `<p class="cs-sub">${brs(p.소개)}</p>`,
  ].join('');
  return h ? `<div class="cs-head${cls ? ` ${cls}` : ''}">${h}</div>` : '';
};
const statBtn = (c) => {
  const p = c.props;
  if (isBlank(p.버튼글자)) return '';
  const href = isBlank(p.링크) ? (isBlank(c.academy.전화) ? '' : telHref(c.academy.전화)) : safeUrl(p.링크);
  return href ? `<a class="a-btn fill cs-btn" href="${esc(href)}"${ext(href)}>${esc(p.버튼글자)}<span aria-hidden="true"> ${arrow(href)}</span></a>` : '';
};

const statShapes = [
  {
    id: 4, name: '왼쪽 제목 + 숫자 줄', 묶음: '좌우 나눔', usage: 5, source: 'shots/78668aa4accc/p0_s02.jpg',
    html: (c) => {
      const it = statItems(c.props).slice(0, 6);
      const head = statHead(c.props);
      return c.wrap(`<div class="cs-side${head ? '' : ' cs-nohead'}">${head}<ul class="cs-lines">${it.map((r) => `<li>${r.label ? `<p class="cs-lab">${esc(r.label)}</p>` : '<span></span>'}${numHtml(r)}</li>`).join('')}</ul></div>`);
    },
  },
  {
    id: 5, name: '큰 숫자 카드', 묶음: '카드형', usage: 15, source: 'shots/78668aa4accc/p0_s09.jpg',
    html: (c) => {
      const it = statItems(c.props).slice(0, 4);
      return c.wrap(`${statHead(c.props, 'cs-center')}<div class="cs-cards cs-n${it.length}">${it.map((r) => `<div class="cs-card">${numHtml(r)}${r.label ? `<p class="cs-lab">${esc(r.label)}</p>` : ''}</div>`).join('')}</div>`);
    },
  },
  {
    id: 6, name: '사진 옆 숫자', 묶음: '사진 함께', usage: 2, source: 'shots/e7300e81f4c6/p0_s03.jpg',
    html: (c) => {
      const it = statItems(c.props).slice(0, 4);
      const ph = firstPhoto(c.props.사진);
      return c.wrap(`<div class="cs-photo${ph ? '' : ' cs-nophoto'}">${ph ? `<div class="cs-ph">${img(ph)}</div>` : ''}<div class="cs-text">${statHead(c.props)}<div class="cs-grid">${it.map((r) => `<div class="cs-cell">${numHtml(r)}${r.label ? `<p class="cs-lab">${esc(r.label)}</p>` : ''}</div>`).join('')}</div></div></div>`);
    },
  },
  {
    id: 7, name: '대표색 카드 + 버튼', 묶음: '색 바탕', usage: 2, source: 'shots/43c5d9d55dda/p0_s06.jpg',
    html: (c) => {
      const it = statItems(c.props).slice(0, 4);
      const btn = statBtn(c);
      return c.wrap(`${statHead(c.props, 'cs-center')}<div class="cs-cards cs-n${it.length}">${it.map((r) => `<div class="cs-card">${r.label ? `<p class="cs-lab">${esc(r.label)}</p>` : ''}${numHtml(r)}</div>`).join('')}</div>${btn ? `<p class="cs-btnrow">${btn}</p>` : ''}`, isBlank(c.props.바탕) ? 'tone-brand' : '');
    },
  },
  {
    id: 8, name: '가운데 제목 + 원형 숫자', 묶음: '가운데 정렬', usage: 2, source: 'shots/fdc523231f16/p0_s09.jpg',
    html: (c) => {
      const it = statItems(c.props).slice(0, 4);
      return c.wrap(`${statHead(c.props, 'cs-center')}<ul class="cs-rings cs-n${it.length}">${it.map((r) => `<li><div class="cs-ring">${numHtml(r)}</div>${r.label ? `<p class="cs-lab">${esc(r.label)}</p>` : ''}</li>`).join('')}</ul>`, isBlank(c.props.바탕) ? 'tone-cream' : '');
    },
  },
];

const STAT_CSS = `/* 숫자띠 4~8 (T-108) */
.sec-stats .cs-head { margin-bottom: clamp(28px, 4vw, 48px); }
.sec-stats .cs-head.cs-center { text-align: center; max-width: 760px; margin-left: auto; margin-right: auto; }
.sec-stats .cs-label { margin: 0 0 12px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); color: var(--brand-text); text-transform: uppercase; }
.sec-stats .cs-title { margin: 0; font-size: var(--h-sec); font-weight: var(--h-weight); color: var(--text); }
.sec-stats .cs-title em { font-style: normal; color: var(--accent); }
.sec-stats .cs-sub { margin: 14px 0 0; color: var(--muted); }
.sec-stats .cs-num { margin: 0; font-family: var(--font-head); font-weight: 800; letter-spacing: -0.04em; line-height: 1.05; color: var(--brand-text); overflow-wrap: anywhere; }
.sec-stats .cs-num b { font-weight: inherit; }
.sec-stats .cs-num span { margin-left: .08em; font-size: .45em; font-weight: 700; letter-spacing: -0.01em; color: var(--text); }
.sec-stats .cs-lab { margin: 0; font-size: 15px; line-height: 1.5; color: var(--muted); }
/* 4: 왼쪽 제목 + 오른쪽 줄 목록 */
.sec-stats .cs-side { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); column-gap: clamp(32px, 6vw, 96px); align-items: start; }
.sec-stats .cs-side.cs-nohead { grid-template-columns: minmax(0, 1fr); }
.sec-stats .cs-side .cs-head { margin: 0; }
.sec-stats .cs-lines { list-style: none; margin: 0; padding: 0; }
.sec-stats .cs-lines li { display: flex; justify-content: space-between; align-items: center; gap: 20px; padding: clamp(18px, 2.4vw, 30px) 0; border-top: 1px solid var(--line); }
.sec-stats .cs-lines li:last-child { border-bottom: 1px solid var(--line); }
.sec-stats .cs-lines .cs-lab { font-size: clamp(15px, 1.3vw, 18px); color: var(--text); }
.sec-stats .cs-lines .cs-num { font-size: clamp(36px, 4.6vw, 60px); color: var(--text); text-align: right; flex: none; }
.sec-stats .cs-lines .cs-num span { vertical-align: top; font-size: .32em; }
/* 5·7: 카드 */
.sec-stats .cs-cards { display: grid; grid-template-columns: repeat(var(--n, 4), minmax(0, 1fr)); gap: var(--card-gap, 16px); }
.sec-stats .cs-cards.cs-n1 { --n: 1; } .sec-stats .cs-cards.cs-n2 { --n: 2; } .sec-stats .cs-cards.cs-n3 { --n: 3; } .sec-stats .cs-cards.cs-n4 { --n: 4; }
.sec-stats .cs-card { min-width: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 28px; min-height: clamp(180px, 20vw, 260px); padding: clamp(22px, 2.6vw, 34px); border-radius: var(--radius); }
.sec-stats.v5 .cs-card { background: var(--text); color: var(--bg); }
.sec-stats.v5 .cs-card .cs-num { font-size: clamp(40px, 3.8vw, 60px); white-space: nowrap; overflow-wrap: normal; color: var(--bg); }
.sec-stats.v5 .cs-card .cs-num span { color: var(--bg); opacity: .8; }
.sec-stats.v5 .cs-card .cs-lab { color: var(--bg); opacity: .85; text-align: center; font-weight: 600; }
.sec-stats.v7 .cs-card { justify-content: flex-start; gap: 14px; min-height: 0; border: 1px solid var(--line); background: color-mix(in srgb, var(--surface) 10%, transparent); text-align: center; }
.sec-stats.v7 .cs-card .cs-num { font-size: clamp(36px, 4vw, 52px); color: var(--text); }
.sec-stats.v7 .cs-card .cs-lab { color: var(--text); font-weight: 600; }
.sec-stats .cs-btnrow { margin: clamp(28px, 4vw, 44px) 0 0; text-align: center; }
.sec-stats .cs-btn { border-radius: 999px; padding: 0 2em; }
/* 6: 사진 옆 숫자 */
.sec-stats .cs-photo { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: clamp(28px, 5vw, 72px); align-items: center; }
.sec-stats .cs-photo.cs-nophoto { grid-template-columns: minmax(0, 1fr); }
.sec-stats .cs-ph { overflow: hidden; border-radius: var(--radius); }
.sec-stats .cs-ph img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
.sec-stats .cs-photo .cs-head { margin-bottom: clamp(20px, 3vw, 32px); }
.sec-stats .cs-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 24px; }
.sec-stats .cs-cell { padding: 18px 0; border-top: 2px solid var(--brand); }
.sec-stats .cs-cell .cs-num { font-size: clamp(32px, 3.6vw, 46px); }
.sec-stats .cs-cell .cs-lab { margin-top: 6px; }
/* 8: 원형 숫자 */
.sec-stats .cs-rings { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; justify-content: center; gap: clamp(20px, 4vw, 56px); }
.sec-stats .cs-rings li { display: flex; flex-direction: column; align-items: center; gap: 14px; text-align: center; width: clamp(140px, 16vw, 200px); }
.sec-stats .cs-ring { width: 100%; aspect-ratio: 1; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: var(--surface); border: 3px solid var(--brand); box-shadow: var(--shadow); padding: 8px; }
.sec-stats .cs-ring .cs-num { font-size: clamp(30px, 3.4vw, 44px); }
.sec-stats .cs-rings .cs-lab { font-weight: 600; color: var(--text); }
@media (max-width: 720px) {
  .sec-stats :is(.cs-side, .cs-photo) { grid-template-columns: minmax(0, 1fr); row-gap: 28px; }
  .sec-stats .cs-cards { grid-template-columns: repeat(min(var(--n, 4), 2), minmax(0, 1fr)); }
  .sec-stats.v5 .cs-card .cs-num { font-size: clamp(28px, 8.6vw, 46px); }
  .sec-stats .cs-card { min-height: 150px; padding: 18px 16px; }
  .sec-stats .cs-rings { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 16px; }
  .sec-stats .cs-rings li { width: auto; }
  .sec-stats .cs-ring .cs-num { font-size: clamp(24px, 7.4vw, 34px); }
}`;

// ═════════════════════════════════════════════════════════
// 슬로건띠 4~6
// ═════════════════════════════════════════════════════════
addInputs(슬로건띠, { 사진: { label: '바탕 사진 (6번, 첫 장)', type: 'image', default: '{학원.사진}' } });
const oneLine = (t) => str(t).split(/\r?\n/).map((s) => s.trim()).filter(Boolean).join(' ');
const firstPara = (s) => str(s).split(/\r?\n\s*\r?\n/).map((x) => x.trim()).filter(Boolean)[0] ?? '';
const sloganLink = (p, cls) => {
  if (isBlank(p.링크)) return '';
  return `<a class="${cls}" href="${esc(safeUrl(p.링크))}"${ext(p.링크)}>${esc(isBlank(p.링크글자) ? '자세히 보기' : p.링크글자)}<span aria-hidden="true"> ${arrow(p.링크)}</span></a>`;
};

const sloganShapes = [
  {
    id: 4, name: '한 줄 문장 띠', 묶음: '가벼운 띠', usage: 83, source: 'shots/8271c8150768/p0_s05.jpg',
    html: (c) => {
      const p = c.props;
      return c.wrap(`<div class="cg-line">${isBlank(p.라벨) ? '' : `<p class="cg-label">${esc(p.라벨)}</p>`}<h2 class="cg-title">${hl(oneLine(p.제목))}</h2></div>`);
    },
  },
  {
    id: 5, name: '어두운 한 줄 + 링크', 묶음: '어두운 바탕', usage: 9, source: 'shots/ef4e0a5d6b97/p0_s06.jpg',
    html: (c) => {
      const p = c.props;
      const sub = firstPara(p.글);
      const link = sloganLink(p, 'cg-pill');
      return c.wrap(`<div class="cg-row"><div class="cg-copy"><h2 class="cg-title">${hl(oneLine(p.제목))}</h2>${sub ? `<p class="cg-sub">${brs(sub)}</p>` : ''}</div>${link}</div>`, isBlank(p.바탕) ? 'dark' : '');
    },
  },
  {
    id: 6, name: '사진 바탕 문장', 묶음: '사진 바탕', usage: 3, source: 'shots/047b5c52eeb7/p2_s08.jpg',
    html: (c) => {
      const p = c.props;
      const ph = firstPhoto(p.사진);
      const sub = firstPara(p.글);
      return c.wrap(`${ph ? `<div class="cg-bg" aria-hidden="true">${img({ ...ph, 설명: '' })}</div>` : ''}<div class="cg-over">${isBlank(p.라벨) ? '' : `<p class="cg-label">${esc(p.라벨)}</p>`}<h2 class="cg-title">${hl(p.제목)}</h2>${sub ? `<p class="cg-sub">${brs(sub)}</p>` : ''}${sloganLink(p, 'cg-pill')}</div>`, ph ? 'cg-photo' : (isBlank(p.바탕) ? 'dark' : ''));
    },
  },
];

const SLOGAN_CSS = `/* 슬로건띠 4~6 (T-108) */
.sec-slogan .cg-title { margin: 0; font-weight: var(--h-weight); color: var(--text); }
.sec-slogan .cg-title em { font-style: normal; color: var(--accent); }
.sec-slogan .cg-label { margin: 0 0 10px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); color: var(--brand-text); text-transform: uppercase; }
.sec-slogan .cg-sub { margin: 10px 0 0; color: var(--muted); }
.sec-slogan .cg-pill { display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-height: 48px; padding: 0 26px; border-radius: 999px; border: 1.5px solid currentColor; color: var(--text); font-weight: 700; text-decoration: none; flex: none; }
.sec-slogan .cg-pill:hover { background: var(--text); color: var(--bg); }
/* 4: 한 줄 문장 띠 (위아래 얇은 선, 작은 높이) */
.sec-slogan.v4 { padding-top: clamp(28px, 4vw, 48px); padding-bottom: clamp(28px, 4vw, 48px); }
.sec-slogan .cg-line { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: center; gap: 6px 24px; padding: clamp(18px, 2.4vw, 28px) 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); text-align: center; }
.sec-slogan .cg-line .cg-label { margin: 0; }
.sec-slogan.v4 .cg-title { font-size: clamp(20px, 2.4vw, 30px); letter-spacing: -0.02em; }
/* 5: 어두운 한 줄 + 링크 */
.sec-slogan.v5 { padding-top: clamp(36px, 4.4vw, 56px); padding-bottom: clamp(36px, 4.4vw, 56px); }
.sec-slogan .cg-row { display: flex; align-items: center; justify-content: space-between; gap: 20px 40px; }
.sec-slogan .cg-copy { min-width: 0; }
.sec-slogan.v5 .cg-title { font-size: clamp(22px, 2.6vw, 32px); }
/* 6: 사진 바탕 */
.sec-slogan.v6 { position: relative; overflow: hidden; padding-top: clamp(72px, 9vw, 128px); padding-bottom: clamp(72px, 9vw, 128px); }
.sec-slogan.v6 > .sec-inner { position: static; animation: none; } /* 등장 효과의 transform 이 사진 바탕을 안쪽 상자에 가두지 않게 */
.sec-slogan .cg-bg { position: absolute; inset: 0; }
.sec-slogan .cg-bg img { width: 100%; height: 100%; object-fit: cover; }
.sec-slogan.cg-photo .cg-bg::after { content: ''; position: absolute; inset: 0; background: color-mix(in srgb, var(--dark-bg) 62%, transparent); }
.sec-slogan.cg-photo { --text: var(--dark-text); --muted: var(--dark-muted); --brand-text: var(--dark-ink); --accent: var(--dark-accent); --bg: var(--dark-bg); color: var(--dark-text); }
.sec-slogan .cg-over { position: relative; text-align: center; max-width: 820px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; }
.sec-slogan.v6 .cg-title { font-size: clamp(28px, 4.4vw, 52px); font-weight: 800; letter-spacing: -0.03em; line-height: 1.25; }
.sec-slogan.v6 .cg-sub { margin-top: 18px; max-width: 40em; }
.sec-slogan.v6 .cg-pill { margin-top: 28px; }
@media (max-width: 720px) {
  .sec-slogan .cg-row { flex-direction: column; align-items: flex-start; }
  .sec-slogan .cg-line { flex-direction: column; align-items: center; }
}`;

// ═════════════════════════════════════════════════════════
// 새 블록: 띠배너 (중간 홍보 띠) 1~9
// ═════════════════════════════════════════════════════════
const mbPhoto = (p) => firstPhoto(p.사진);
const mbBadge = (p) => (isBlank(p.라벨) ? '' : `<span class="mb-badge">${esc(p.라벨)}</span>`);
const mbTitle = (p) => `<h2 class="mb-title">${hl(p.제목)}</h2>`;
const mbText = (p) => (isBlank(p.글) ? '' : `<p class="mb-text">${brs(p.글)}</p>`);
const mbBtn = (p, cls = 'fill') => (isBlank(p.링크) || isBlank(p.버튼글자) ? '' : `<a class="a-btn ${cls} mb-btn" href="${esc(safeUrl(p.링크))}"${ext(p.링크)}>${esc(p.버튼글자)}<span aria-hidden="true"> ${arrow(p.링크)}</span></a>`);
const mbImg = (ph) => `<div class="mb-ph">${img(ph)}</div>`;
const tone = (c, cls) => (isBlank(c.props.바탕) ? cls : '');

const 띠배너 = {
  type: '띠배너', kind: 'section', slug: 'midband', label: '중간 띠 배너',
  easyName: '중간 홍보 띠', group: '소식·자료', desc: '특강·이벤트·설명회를 영역 사이에 한 줄 띠로 알리기',
  inputs: {
    라벨: { label: '작은 표시 (EVENT·모집중 등, 선택)', type: 'text', default: 'EVENT' },
    제목: { label: '제목 (줄바꿈 가능, *낱말* 은 강조색)', type: 'longtext', default: '겨울방학 특강 *선착순 모집*' },
    글: { label: '글 (선택)', type: 'longtext', default: '12월 15일부터 접수합니다. 첫 수업은 무료로 들어 보세요.' },
    버튼글자: { label: '버튼 글자', type: 'text', default: '자세히 보기' },
    링크: { label: '버튼 링크 (비면 버튼 없음)', type: 'link' },
    사진: { label: '사진 (첫 장, 비면 사진 없이)', type: 'image', default: '{학원.사진}' },
  },
  sample: { 라벨: 'EVENT', 제목: '겨울방학 특강\n*선착순 20명* 모집', 글: '12월 15일부터 접수합니다. 첫 수업은 무료로 들어 보세요.', 버튼글자: '신청하기', 링크: '#consult', 사진: 'images/class1.jpg' },
  emptyWhen: (p) => isBlank(str(p.제목).trim()), emptyReason: '띠 배너 제목이 비어 있습니다',
  variants: [
    {
      id: 1, name: '글 왼쪽 + 사진 오른쪽', 묶음: '사진 함께', usage: 5, source: 'shots/49dc5646bc21/p0_s03.jpg',
      html: (c) => {
        const p = c.props; const ph = mbPhoto(p);
        return c.wrap(`<div class="mb-split${ph ? '' : ' mb-nophoto'}"><div class="mb-copy">${mbBadge(p)}${mbTitle(p)}${mbText(p)}${mbBtn(p)}</div>${ph ? mbImg(ph) : ''}</div>`, tone(c, 'dark'));
      },
    },
    {
      id: 2, name: '둥근 카드 띠', 묶음: '카드형', usage: 12, source: 'shots/a6eed17e6ed8/p0_s08.jpg',
      html: (c) => {
        const p = c.props; const ph = mbPhoto(p);
        return c.wrap(`<div class="mb-card${ph ? '' : ' mb-nophoto'}"><div class="mb-copy">${mbBadge(p)}${mbTitle(p)}${mbText(p)}${mbBtn(p)}</div>${ph ? mbImg(ph) : ''}</div>`);
      },
    },
    {
      id: 3, name: '가운데 글 + 버튼', 묶음: '가운데 정렬', usage: 3, source: 'shots/e09b7804e72f/p0_s05.jpg',
      html: (c) => { const p = c.props; return c.wrap(`<div class="mb-center">${mbBadge(p)}${mbTitle(p)}${mbText(p)}${mbBtn(p)}</div>`, tone(c, 'tone-cream')); },
    },
    {
      id: 4, name: '사진 바탕 띠', 묶음: '사진 바탕', usage: 2, source: 'shots/d73b6aead39a/p0_s09.jpg',
      html: (c) => {
        const p = c.props; const ph = mbPhoto(p);
        return c.wrap(`${ph ? `<div class="mb-bg" aria-hidden="true">${img({ ...ph, 설명: '' })}</div>` : ''}<div class="mb-over">${mbBadge(p)}${mbTitle(p)}${mbText(p)}${mbBtn(p, 'line')}</div>`, ph ? 'mb-photo' : tone(c, 'dark'));
      },
    },
    {
      id: 5, name: '사진 왼쪽 + 글 카드', 묶음: '사진 함께', usage: 5, source: 'shots/901067b33a22/p0_s25.jpg',
      html: (c) => {
        const p = c.props; const ph = mbPhoto(p);
        return c.wrap(`<div class="mb-pair${ph ? '' : ' mb-nophoto'}">${ph ? mbImg(ph) : ''}<div class="mb-copy">${mbBadge(p)}${mbTitle(p)}${mbText(p)}${mbBtn(p, 'line')}</div></div>`, tone(c, 'tone-cream'));
      },
    },
    {
      id: 6, name: '얇은 알림 띠', 묶음: '가벼운 띠', usage: 1, source: 'shots/0ba92a5ae0c6/p0_s02.jpg',
      html: (c) => {
        const p = c.props;
        const link = isBlank(p.링크) || isBlank(p.버튼글자) ? '' : `<a class="mb-pill" href="${esc(safeUrl(p.링크))}"${ext(p.링크)}>${esc(p.버튼글자)}<span aria-hidden="true"> ${arrow(p.링크)}</span></a>`;
        return c.wrap(`<div class="mb-thin">${mbBadge(p)}<p class="mb-title">${hl(oneLine(p.제목))}</p>${link}</div>`, tone(c, 'dark'));
      },
    },
    {
      id: 7, name: '대표색 띠 + 둥근 버튼', 묶음: '색 바탕', usage: 2, source: 'shots/9e65e587ed1c/p0_s06.jpg',
      html: (c) => { const p = c.props; return c.wrap(`<div class="mb-row"><div class="mb-copy">${mbBadge(p)}${mbTitle(p)}${mbText(p)}</div>${mbBtn(p)}</div>`, tone(c, 'tone-brand')); },
    },
    {
      id: 8, name: '가운데 제목 + 넓은 사진', 묶음: '가운데 정렬', usage: 2, source: 'shots/333de62d7cf3/p0_s06.jpg',
      html: (c) => {
        const p = c.props; const ph = mbPhoto(p);
        return c.wrap(`<div class="mb-center">${mbBadge(p)}${mbTitle(p)}${mbText(p)}</div>${ph ? `<div class="mb-wide">${img(ph)}${mbBtn(p) ? `<div class="mb-wide-btn">${mbBtn(p)}</div>` : ''}</div>` : (mbBtn(p) ? `<p class="mb-center">${mbBtn(p)}</p>` : '')}`);
      },
    },
    {
      id: 9, name: '쿠폰 모양 띠', 묶음: '카드형', usage: 1, source: 'shots/4ff8d179d120/p0_s04.jpg',
      html: (c) => {
        const p = c.props;
        const stub = mbBtn(p) || mbBadge(p);
        return c.wrap(`<div class="mb-coupon${stub ? '' : ' mb-nostub'}"><div class="mb-copy">${mbBtn(p) ? mbBadge(p) : ''}${mbTitle(p)}${mbText(p)}</div>${stub ? `<div class="mb-stub">${mbBtn(p) || mbBadge(p)}</div>` : ''}</div>`, tone(c, 'tone-cream'));
      },
    },
  ],
  css: `.sec-midband { padding-top: clamp(40px, 5vw, 72px); padding-bottom: clamp(40px, 5vw, 72px); }
.sec-midband .mb-badge { display: inline-block; margin-bottom: 14px; padding: 3px 12px; border-radius: 99px; background: var(--brand); color: var(--brand-contrast); font-size: .78rem; font-weight: 700; letter-spacing: .06em; }
.sec-midband .mb-title { margin: 0; font-family: var(--font-head); font-size: clamp(24px, 3vw, 38px); font-weight: 800; letter-spacing: -0.03em; line-height: 1.25; color: var(--text); }
.sec-midband .mb-title em { font-style: normal; color: var(--accent); }
.sec-midband .mb-text { margin: 12px 0 0; color: var(--muted); }
.sec-midband .mb-btn { margin-top: 22px; }
.sec-midband .mb-ph { overflow: hidden; border-radius: var(--radius); }
.sec-midband .mb-ph img { width: 100%; height: 100%; object-fit: cover; }
/* 1: 글 왼쪽 + 사진 오른쪽 */
.sec-midband .mb-split { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 4fr); gap: 24px clamp(28px, 5vw, 64px); align-items: center; }
.sec-midband .mb-split .mb-ph img { aspect-ratio: 4 / 3; }
.sec-midband :is(.mb-split, .mb-card, .mb-pair).mb-nophoto { grid-template-columns: minmax(0, 1fr); }
/* 2: 둥근 카드 */
.sec-midband .mb-card { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: stretch; overflow: hidden; border-radius: calc(var(--radius) * 2); background: var(--brand-soft); }
.sec-midband .mb-card .mb-copy { padding: clamp(28px, 4vw, 52px); align-self: center; }
.sec-midband .mb-card .mb-ph { border-radius: 0; min-height: 220px; }
.sec-midband .mb-card .mb-badge { background: var(--text); color: var(--bg); }
/* 3·8: 가운데 */
.sec-midband .mb-center { text-align: center; max-width: 760px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; }
/* 4: 사진 바탕 */
.sec-midband.v4 { position: relative; overflow: hidden; }
.sec-midband.v4 > .sec-inner { position: static; animation: none; } /* 사진이 띠 전체에 깔리게 */
.sec-midband .mb-bg { position: absolute; inset: 0; }
.sec-midband .mb-bg img { width: 100%; height: 100%; object-fit: cover; }
.sec-midband.mb-photo .mb-bg::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, color-mix(in srgb, var(--dark-bg) 82%, transparent), color-mix(in srgb, var(--dark-bg) 30%, transparent)); }
.sec-midband.mb-photo { --text: var(--dark-text); --muted: var(--dark-muted); --brand-text: var(--dark-ink); --accent: var(--dark-accent); --bg: var(--dark-bg); color: var(--dark-text); }
.sec-midband.mb-photo .a-btn.line { color: var(--dark-text); border-color: var(--dark-text); }
.sec-midband .mb-over { position: relative; max-width: 620px; padding: clamp(12px, 2vw, 28px) 0; }
/* 5: 사진 왼쪽 + 글 카드 */
.sec-midband .mb-pair { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: stretch; gap: 0; border-radius: var(--radius); overflow: hidden; background: var(--surface); box-shadow: var(--shadow); }
.sec-midband .mb-pair .mb-ph { border-radius: 0; min-height: 240px; }
.sec-midband .mb-pair .mb-copy { padding: clamp(28px, 4vw, 52px); align-self: center; }
/* 6: 얇은 알림 띠 */
.sec-midband.v6 { padding-top: 16px; padding-bottom: 16px; }
.sec-midband .mb-thin { display: flex; align-items: center; gap: 12px 20px; }
.sec-midband .mb-thin .mb-badge { margin: 0; flex: none; }
.sec-midband .mb-thin .mb-title { flex: 1 1 auto; min-width: 0; font-size: clamp(16px, 1.5vw, 19px); font-weight: 700; letter-spacing: -0.01em; }
.sec-midband .mb-pill { flex: none; display: inline-flex; align-items: center; min-height: 40px; padding: 0 18px; border: 1px solid var(--text); border-radius: 999px; color: var(--text); font-size: .9rem; font-weight: 600; text-decoration: none; }
.sec-midband .mb-pill:hover { background: var(--text); color: var(--bg); }
/* 7: 대표색 띠 + 둥근 버튼 */
.sec-midband .mb-row { display: flex; align-items: center; justify-content: space-between; gap: 20px 40px; }
.sec-midband .mb-row .mb-copy { min-width: 0; }
.sec-midband .mb-row .mb-btn { margin: 0; flex: none; border-radius: 999px; }
.sec-midband.v7 .mb-badge { background: var(--bg); color: var(--text); }
/* 8: 넓은 사진 */
.sec-midband .mb-wide { position: relative; margin-top: clamp(24px, 3vw, 40px); overflow: hidden; border-radius: var(--radius); }
.sec-midband .mb-wide img { width: 100%; aspect-ratio: 21 / 8; object-fit: cover; }
.sec-midband .mb-wide-btn { position: absolute; left: 50%; bottom: clamp(16px, 2.4vw, 28px); transform: translateX(-50%); }
.sec-midband .mb-wide-btn .mb-btn { margin: 0; border-radius: 999px; box-shadow: var(--shadow); white-space: nowrap; }
/* 9: 쿠폰 */
.sec-midband .mb-coupon { display: grid; grid-template-columns: minmax(0, 1fr) auto; border: 2px dashed var(--brand); border-radius: var(--radius); background: var(--surface); }
.sec-midband .mb-coupon.mb-nostub { grid-template-columns: minmax(0, 1fr); }
.sec-midband .mb-coupon .mb-copy { padding: clamp(24px, 3.4vw, 44px); }
.sec-midband .mb-stub { display: flex; align-items: center; justify-content: center; padding: 24px clamp(24px, 3vw, 44px); border-left: 2px dashed var(--brand); background: var(--brand-soft); }
.sec-midband .mb-stub .mb-btn { margin: 0; }
.sec-midband .mb-stub .mb-badge { margin: 0; }
@media (max-width: 720px) {
  .sec-midband :is(.mb-split, .mb-card, .mb-pair) { grid-template-columns: minmax(0, 1fr); }
  .sec-midband .mb-card .mb-ph, .sec-midband .mb-pair .mb-ph { min-height: 0; }
  .sec-midband :is(.mb-card, .mb-pair) .mb-ph img { aspect-ratio: 16 / 9; }
  .sec-midband .mb-pair .mb-ph { order: -1; }
  .sec-midband .mb-row { flex-direction: column; align-items: flex-start; }
  .sec-midband .mb-thin { flex-wrap: wrap; }
  .sec-midband .mb-thin .mb-title { flex-basis: 100%; order: 2; }
  .sec-midband .mb-thin .mb-pill { order: 3; }
  .sec-midband .mb-wide img { aspect-ratio: 4 / 3; }
  .sec-midband .mb-coupon { grid-template-columns: minmax(0, 1fr); }
  .sec-midband .mb-stub { border-left: 0; border-top: 2px dashed var(--brand); }
}`,
};

export default {
  blocks: [띠배너],
  shapes: [
    { type: '푸터', variants: footerShapes, css: FOOTER_CSS },
    { type: '숫자띠', variants: statShapes, css: STAT_CSS },
    { type: '슬로건띠', variants: sloganShapes, css: SLOGAN_CSS },
  ],
};
