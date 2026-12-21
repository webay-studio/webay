// W1 메뉴·첫 화면 A (docs/plans/top10-designs-spec.md 3장). 이 파일은 이 몫 작업자만 고친다.
// 할 일: 상단메뉴 12·13, 메인배너 11·12·13
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// 근거 캡처(…/analysis2/quality/sheets/): 43c5d9d55dda(메뉴 12·배너 11), 0b7ceee41d89(메뉴 13·배너 12),
// c096ea139edc(배너 13), b2f30bf8d675(배너 13 아주크게). 구조·비율·여백만 따랐고 문구·사진·로고는 쓰지 않았다.
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { 상단메뉴, 메인배너 } from '../sections.js';

// ───────── 새 입력 항목 ─────────
// shapes 는 모양과 CSS 만 더하므로, 새 모양이 읽는 입력은 블록 정의의 inputs 에 '없는 것만' 덧붙인다.
// 기본값(default)을 두지 않아 기존 모양의 props·HTML 은 그대로다. 비었을 때의 값은 아래 html 에서 정한다.
// 다른 묶음이 같은 이름을 먼저 더했으면 그것을 그대로 쓴다(덮어쓰지 않음).
const addInputs = (def, more) => { for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(상단메뉴, {
  버튼글자: { label: '오른쪽 버튼 글자 (모양 12·13, 비우면 "상담 신청")', type: 'text' },
  버튼링크: { label: '오른쪽 버튼 이동할 곳 (모양 12·13)', type: 'link' },
  버튼모양: { label: '오른쪽 버튼 모양 (모양 12)', type: 'text', options: ['채움', '테두리'] },
  윗띠: { label: '맨 위 얇은 안내 띠 글 (모양 12·13, 비우면 띠 없음)', type: 'text' },
  색면: { label: '메뉴 바탕을 보조색 면으로 (모양 12, 메인배너 색면과 함께 쓴다)', type: 'text', options: ['보조색'] },
});
addInputs(메인배너, {
  라벨: { label: '제목 위 작은 라벨 (모양 11·12. "배지 | 영문"처럼 | 로 나누면 앞은 배지)', type: 'text' },
  버튼2글자: { label: '둘째 버튼 글자 (모양 11·12·13, 비우면 없음)', type: 'text' },
  버튼2링크: { label: '둘째 버튼 이동할 곳', type: 'link' },
  체크: { label: '체크 줄 목록 ["…", "…"] (모양 11, 비우면 학원 특징 3개)', type: 'list' },
  메모: { label: '사진 위 작은 메모 카드 [{제목, 글}] (모양 11, 최대 2개)', type: 'list' },
  강조단어: { label: '그라데이션으로 칠할 낱말 (모양 12)', type: 'text' },
  알림: { label: '제목 위 알림 글 (모양 13)', type: 'text' },
  알림링크: { label: '알림을 누르면 갈 곳 (모양 13)', type: 'link' },
  점목록: { label: '아래 짧은 점 목록 ["…"] (모양 13, 비우면 학원 실적 3개)', type: 'list' },
  크기: { label: '제목 크기 (모양 13)', type: 'text', options: ['크게', '아주크게'] },
  색면: { label: '첫 화면 바탕을 보조색 면으로 크게 (모양 13. 밝은 보조색용: 글은 검정, 버튼은 검정 채움)', type: 'text', options: ['보조색'] },
});

// ───────── 작은 도우미 ─────────
const asList = (v) => (Array.isArray(v) ? v : []);
const text = (v) => (v == null ? '' : String(v));
/** 같은 페이지 안(#…)이면 →, 다른 페이지·바깥이면 ↗ (설계표 2장 규칙) */
const arrow = (link) => (text(link).startsWith('#') ? '→' : '↗');
const arrowSpan = (link) => `<span class="w1-ar" aria-hidden="true">${arrow(link)}</span>`;
/** 제목 글: *낱말* 은 강조색, 줄바꿈 \n 은 <br> */
const hl = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
const titleLines = (s) => text(s).split(/\r?\n/).map(hl);
const photoOf = (v) => {
  const f = (Array.isArray(v) ? v : isBlank(v) ? [] : [v])[0];
  return !f ? '' : typeof f === 'string' ? f : text(f.그림);
};
const itemText = (x) => (typeof x === 'string' ? x : text(x?.제목 ?? x?.글));
/** props 목록이 없으면(undefined) 학원 데이터에서 n개. 빈 목록 []을 직접 쓰면 숨긴다. */
const listOr = (val, fallback, n) => (val === undefined ? asList(fallback) : asList(val)).map(itemText).filter((s) => !isBlank(s)).slice(0, n);
const btn = (cls, label, link) => (isBlank(label) ? '' : `<a class="a-btn ${cls}" href="${esc(safeUrl(link || '#'))}">${esc(label)}${arrowSpan(link || '#')}</a>`);

// ───────── 상단메뉴 12·13 ─────────
const navLinks = (props) => asList(props.메뉴).map((m) => `<a href="${esc(safeUrl(m.링크))}"${m.현재 ? ' aria-current="page"' : ''}>${esc(m.글자)}</a>`).join('');
function navBar(ctx, id) {
  const p = ctx.props;
  const label = p.버튼글자 ?? '상담 신청';
  const link = p.버튼링크 || '#consult';
  const line = id === 12 && p.버튼모양 === '테두리';
  const face = id === 12 && p.색면 === '보조색';
  const tel = isBlank(ctx.academy.전화) ? '' : `<a href="${esc(telHref(ctx.academy.전화))}">${esc(ctx.academy.전화)}</a>`;
  const top = isBlank(p.윗띠) ? '' : `<div class="nav-top"><div class="nav-top-in"><span>${esc(p.윗띠)}</span>${tel}</div></div>`;
  const cta = isBlank(label) ? '' : `<a class="nav-cta${line ? ' line' : ''}" href="${esc(safeUrl(link))}">${esc(label)}${arrowSpan(link)}</a>`;
  return `<header class="sec-nav v${id}${line ? ' cta-line' : ''}${face ? ' face2' : ''}">${top}<div class="nav-in">${ctx.atom('로고', 3, {})}<nav>${navLinks(p)}</nav>${cta}</div></header>`;
}
const NAV_CSS = `/* 상단메뉴 12·13: 로고 / 가운데 메뉴 / 오른쪽 버튼 한 줄 (W1) */
.sec-nav:is(.v12, .v13) .nav-in { flex-wrap: nowrap; gap: 32px; min-height: 72px; padding-top: 0; padding-bottom: 0; }
.sec-nav:is(.v12, .v13) nav { justify-content: center; gap: 4px 32px; flex-wrap: nowrap; min-width: 0; }
.sec-nav:is(.v12, .v13) nav a { font-size: .97rem; white-space: nowrap; padding: 6px 0; }
.sec-nav:is(.v12, .v13) .nav-cta { flex: none; display: inline-flex; align-items: center; gap: 10px; height: 40px; padding: 0 18px; border-radius: var(--btn-radius); font-weight: 700; font-size: .93rem; text-decoration: none; white-space: nowrap; background: var(--brand); color: var(--brand-contrast); border: 1.5px solid var(--brand); transition: filter .15s; }
.sec-nav:is(.v12, .v13) .nav-cta:hover { filter: brightness(.93); }
.sec-nav.v12 .nav-cta.line { background: transparent; color: var(--brand-text); border-color: var(--brand-text); }
.sec-nav .w1-ar, .sec-hero .w1-ar { font-weight: 400; }
.sec-nav .nav-top { background: var(--brand); color: var(--brand-contrast); font-size: 12px; letter-spacing: .02em; }
.sec-nav .nav-top-in { max-width: var(--width); margin: 0 auto; padding: 7px 20px; display: flex; justify-content: space-between; gap: 16px; }
.sec-nav .nav-top-in span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-nav .nav-top a { color: inherit; text-decoration: none; white-space: nowrap; font-weight: 600; }
.sec-nav.v13 { --text: var(--dark-text); --muted: var(--dark-muted); background: var(--dark-bg); border-bottom-color: color-mix(in srgb, var(--dark-text) 12%, transparent); }
.sec-nav.v13 nav a { color: var(--dark-muted); font-weight: 500; }
.sec-nav.v13 nav a:hover, .sec-nav.v13 nav a[aria-current] { color: var(--dark-text); }
.sec-nav.v13 .nav-cta { background: var(--dark-text); color: var(--dark-bg); border-color: var(--dark-text); border-radius: 999px; }
/* 12 색면(props.색면 = '보조색'): 밝은 보조색 면 위 메뉴. 글은 검정 계열, 버튼은 검정 채움 + 보조색 글 */
body .sec-nav.v12.face2 { --face-ink: #111317; background: var(--brand-2); border-bottom-color: transparent; }
.sec-nav.v12.face2 nav a { color: var(--face-ink); }
.sec-nav.v12.face2 nav a:hover, .sec-nav.v12.face2 nav a[aria-current] { text-decoration: underline; text-underline-offset: 6px; text-decoration-thickness: 2px; }
.sec-nav.v12.face2 .a-logo, .sec-nav.v12.face2 .a-logo * { color: var(--face-ink); }
.sec-nav.v12.face2 .nav-cta { background: var(--face-ink); color: var(--brand-2); border-color: var(--face-ink); }
.sec-nav.v12.face2 .nav-cta.line { background: transparent; color: var(--face-ink); }
@media (max-width: 860px) {
  .sec-nav:is(.v12, .v13) .nav-in { flex-wrap: wrap; justify-content: space-between; gap: 0 16px; min-height: 0; padding-top: 10px; }
  .sec-nav:is(.v12, .v13) nav { order: 3; flex: 1 0 100%; justify-content: flex-start; gap: 22px; overflow-x: auto; scrollbar-width: none; padding: 4px 0 6px; }
  .sec-nav:is(.v12, .v13) nav::-webkit-scrollbar { display: none; }
  .sec-nav:is(.v12, .v13) .nav-cta { height: 36px; padding: 0 14px; }
  .sec-nav .nav-top-in span { font-size: 11.5px; }
}`;

// ───────── 메인배너 11: 왼쪽 글(라벨·2줄 제목·버튼 2개·체크) / 오른쪽 그림 카드 ─────────
function labelRow(label) {
  if (isBlank(label)) return '';
  const [badge, ...rest] = text(label).split('|').map((s) => s.trim());
  const sub = rest.filter(Boolean).join(' · ');
  return `<p class="hero-label"><span class="hero-badge">${esc(badge)}</span>${sub ? `<span class="hero-label-en">${esc(sub)}</span>` : ''}</p>`;
}
function hero11(ctx) {
  const p = ctx.props;
  const lines = titleLines(p.제목);
  const title = `<h1 class="hero-h">${lines.map((l, i) => (i === 0 ? `<span>${l}</span>` : `<span class="hero-em">${l}</span>`)).join('<br>')}</h1>`;
  const checks = listOr(p.체크, ctx.academy.특징, 3);
  const memos = asList(p.메모).slice(0, 2).map((m) => (typeof m === 'string' ? { 제목: m } : m ?? {})).filter((m) => !isBlank(m.제목));
  const img = photoOf(p.사진);
  const pic = img
    ? `<img src="${esc(safeUrl(img))}" alt="${esc(text(p.제목).replace(/\*/g, ''))}" loading="eager">`
    : '<span class="hero-art" aria-hidden="true"></span>';
  return ctx.wrap(`<div class="hero-copy">${labelRow(p.라벨)}${title}${isBlank(p.본문) ? '' : `<p class="hero-text">${esc(p.본문).replace(/\r?\n/g, '<br>')}</p>`}`
    + `<div class="hero-btns">${btn('fill', p.버튼글자, p.버튼링크)}${btn('line', p.버튼2글자, p.버튼2링크)}</div>`
    + `${checks.length ? `<ul class="hero-checks">${checks.map((c) => `<li><span class="ck" aria-hidden="true"></span>${esc(c)}</li>`).join('')}</ul>` : ''}</div>`
    + `<div class="hero-visual"><figure class="hero-card">${pic}</figure>${memos.map((m, i) => `<div class="hero-memo m${i + 1}"><b>${esc(m.제목)}</b>${isBlank(m.글) ? '' : `<span>${esc(m.글)}</span>`}</div>`).join('')}</div>`);
}

// ───────── 메인배너 12: 가운데 큰 제목(72) + pill 라벨 + 강조 단어 그라데이션 ─────────
function hero12(ctx) {
  const p = ctx.props;
  let title = titleLines(p.제목).join('<br>');
  const word = text(p.강조단어).trim();
  if (word) { const w = esc(word); const at = title.indexOf(w); if (at >= 0) title = `${title.slice(0, at)}<span class="hero-grad">${w}</span>${title.slice(at + w.length)}`; }
  const label = isBlank(p.라벨) ? '' : `<p class="hero-pill"><span class="dot" aria-hidden="true"></span>${esc(text(p.라벨).replace(/\s*\|\s*/g, ' · '))}</p>`;
  const link2 = isBlank(p.버튼2글자) ? '' : `<a class="hero-tlink" href="${esc(safeUrl(p.버튼2링크 || '#'))}">${esc(p.버튼2글자)}${arrowSpan(p.버튼2링크 || '#')}</a>`;
  return ctx.wrap(`<div class="hero-copy">${label}<h1 class="hero-h">${title}</h1>${isBlank(p.본문) ? '' : `<p class="hero-text">${esc(p.본문).replace(/\r?\n/g, '<br>')}</p>`}<div class="hero-btns">${btn('fill pill', p.버튼글자, p.버튼링크)}${link2}</div></div>`);
}

// ───────── 메인배너 13: 왼쪽 큰 제목(사진 없음) + 알림 pill + 점 목록 ─────────
function hero13(ctx) {
  const p = ctx.props;
  const huge = p.크기 === '아주크게';
  let title = titleLines(p.제목).join('<br>');
  // 아주크게: 끝 마침표 자리에 주색 점 (글 끝에 마침표가 없으면 점만 붙인다)
  if (huge) title = `${title.replace(/\.$/, '')}<span class="hero-dot" aria-hidden="true"></span>`;
  const notice = isBlank(p.알림) ? '' : `<a class="hero-notice" href="${esc(safeUrl(p.알림링크 || '#'))}">${esc(p.알림)}${arrowSpan(p.알림링크 || '#')}</a>`;
  const dots = listOr(p.점목록, ctx.academy.실적, 3);
  const cls = [huge ? 'huge' : '', p.색면 === '보조색' ? 'face2' : ''].filter(Boolean).join(' ');
  return ctx.wrap(`<div class="hero-copy">${notice}<h1 class="hero-h">${title}</h1>${isBlank(p.본문) ? '' : `<p class="hero-text">${esc(p.본문).replace(/\r?\n/g, '<br>')}</p>`}`
    + `<div class="hero-btns">${btn(huge ? 'fill pill' : 'fill', p.버튼글자, p.버튼링크)}${btn(huge ? 'line pill' : 'line', p.버튼2글자, p.버튼2링크)}</div>`
    + `${dots.length ? `<ul class="hero-dots">${dots.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}</div>`, cls);
}

const HERO_CSS = `/* 메인배너 11·12·13 공통 (W1) */
.sec-hero:is(.v11, .v12, .v13) .hero-h { margin: 0; font-family: var(--font-head); font-size: var(--h-hero); font-weight: var(--h-weight); letter-spacing: var(--h-tracking); line-height: 1.22; color: var(--text); word-break: keep-all; }
.sec-hero:is(.v11, .v12, .v13) .hero-h em { font-style: normal; color: var(--accent); }
.sec-hero:is(.v11, .v12, .v13) .hero-text { margin: 24px 0 0; font-size: 1.06rem; line-height: var(--leading); color: var(--muted); max-width: 34em; }
.sec-hero:is(.v11, .v12, .v13) .hero-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 36px; }
.sec-hero:is(.v11, .v12, .v13) .hero-btns:empty { display: none; }
.sec-hero:is(.v11, .v12, .v13) .a-btn { gap: 18px; padding: 0 24px; }
.sec-hero .a-btn.pill { border-radius: 999px; }
/* 11: 5:5 두 칸. 라벨 배지 + 영문, 둘째 줄 강조, 체크 줄, 오른쪽 그림 카드 + 메모 카드 */
.sec-hero.v11 { padding-top: clamp(64px, 8vw, 104px); padding-bottom: clamp(64px, 8vw, 104px); }
.sec-hero.v11 .sec-inner { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: clamp(32px, 5vw, 72px); align-items: center; }
.sec-hero.v11 .hero-label { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin: 0 0 28px; font-size: var(--label-size); letter-spacing: var(--label-tracking); font-weight: 700; color: var(--brand-text); }
.sec-hero.v11 .hero-badge { display: inline-block; padding: 5px 10px; border-radius: 6px; background: var(--brand-soft); color: var(--brand-text); border: 1px solid color-mix(in srgb, var(--brand-text) 14%, transparent); }
.sec-hero.v11 .hero-label-en { text-transform: uppercase; }
.sec-hero.v11 .hero-h { font-size: clamp(34px, 3.9vw, 52px); line-height: 1.28; }
.sec-hero.v11 .hero-em { color: var(--brand-text); background: linear-gradient(transparent 80%, color-mix(in srgb, var(--accent) 22%, transparent) 80%); }
.sec-hero.v11 .hero-checks { list-style: none; display: flex; flex-wrap: wrap; gap: 10px 20px; margin: 32px 0 0; padding: 0; font-size: 13.5px; color: var(--text); }
.sec-hero.v11 .hero-checks li { display: inline-flex; align-items: center; gap: 8px; }
.sec-hero.v11 .ck { width: 22px; height: 22px; flex: none; border-radius: 50%; background: var(--brand-soft); position: relative; }
.sec-hero.v11 .ck::after { content: ''; position: absolute; left: 7.5px; top: 5px; width: 5px; height: 9px; border: solid var(--brand-text); border-width: 0 2px 2px 0; transform: rotate(45deg); }
.sec-hero.v11 .hero-visual { position: relative; padding: 24px 0; }
.sec-hero.v11 .hero-card { margin: 0; aspect-ratio: 5 / 4; border-radius: var(--radius); overflow: hidden; box-shadow: var(--shadow-hover); background: var(--brand); }
.sec-hero.v11 .hero-card img { width: 100%; height: 100%; object-fit: cover; }
.sec-hero.v11 .hero-art { display: block; width: 100%; height: 100%;
  background: radial-gradient(120% 90% at 85% 10%, color-mix(in srgb, var(--brand-2) 30%, transparent), transparent 55%),
    linear-gradient(color-mix(in srgb, var(--brand-contrast) 8%, transparent) 1px, transparent 1px) 0 0 / 40px 40px,
    linear-gradient(90deg, color-mix(in srgb, var(--brand-contrast) 8%, transparent) 1px, transparent 1px) 0 0 / 40px 40px,
    linear-gradient(160deg, var(--brand), color-mix(in srgb, var(--brand) 62%, var(--dark-bg))); }
.sec-hero.v11 .hero-memo { position: absolute; display: grid; gap: 2px; max-width: 62%; padding: 14px 18px; background: var(--surface); color: var(--text); border: 1px solid var(--line); border-radius: 12px; box-shadow: var(--shadow-hover); }
.sec-hero.v11 .hero-memo b { font-size: .95rem; }
.sec-hero.v11 .hero-memo span { font-size: 11.5px; letter-spacing: .04em; color: var(--muted); }
.sec-hero.v11 .hero-memo.m1 { top: 0; right: -16px; }
.sec-hero.v11 .hero-memo.m2 { bottom: 0; left: -28px; }
@media (max-width: 860px) {
  .sec-hero.v11 .sec-inner { grid-template-columns: 1fr; }
  .sec-hero.v11 .hero-memo.m1 { right: 12px; }
  .sec-hero.v11 .hero-memo.m2 { left: 12px; }
}
/* 12: 가운데 1단, 위아래 여백 160, 제목 72, 강조 단어 그라데이션, 채운 pill + 글자 링크 */
.sec-hero.v12 { position: relative; overflow: hidden; text-align: center; padding-top: clamp(96px, 12vw, 160px); padding-bottom: clamp(96px, 12vw, 160px); }
.sec-hero.v12::before { content: ''; position: absolute; left: 50%; top: 42%; width: min(900px, 120vw); aspect-ratio: 2 / 1; transform: translate(-50%, -50%); background: radial-gradient(closest-side, color-mix(in srgb, var(--brand) 16%, transparent), transparent); pointer-events: none; }
.sec-hero.v12 .sec-inner { position: relative; }
.sec-hero.v12 .hero-copy { max-width: 920px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; }
.sec-hero.v12 .hero-pill { display: inline-flex; align-items: center; gap: 10px; margin: 0 0 32px; padding: 7px 16px; border-radius: 999px; border: 1px solid color-mix(in srgb, var(--brand) 35%, transparent); background: color-mix(in srgb, var(--brand) 8%, transparent); font-size: 13px; font-weight: 600; letter-spacing: .06em; color: var(--text); }
.sec-hero.v12 .hero-pill .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--brand); }
.sec-hero.v12 .hero-h { font-size: clamp(40px, 7vw, 72px); line-height: 1.18; }
.sec-hero.v12 .hero-grad { background: linear-gradient(90deg, var(--brand), var(--brand-2)); -webkit-background-clip: text; background-clip: text; color: transparent; }
.sec-hero.v12 .hero-text { margin-left: auto; margin-right: auto; }
.sec-hero.v12 .hero-btns { justify-content: center; align-items: center; gap: 12px 28px; }
.sec-hero.v12 .hero-tlink { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font-weight: 600; color: var(--brand-text); text-decoration: none; }
.sec-hero.v12 .hero-tlink:hover { text-decoration: underline; }
/* 13: 왼쪽 1단(폭 720), 알림 pill, 아래 1px 선 + 점 목록. 아주크게는 80/800 + 주색 점 */
.sec-hero.v13 { padding-top: clamp(80px, 10vw, 128px); padding-bottom: clamp(72px, 9vw, 112px); }
.sec-hero.v13 .hero-copy { max-width: 720px; }
.sec-hero.v13 .hero-notice { display: inline-flex; align-items: center; gap: 8px; max-width: 100%; margin: 0 0 28px; padding: 6px 14px; border-radius: 999px; background: var(--brand-soft); color: var(--brand-text); font-size: 13px; font-weight: 600; text-decoration: none; }
.sec-hero.v13 .hero-notice:hover { filter: brightness(.97); }
.sec-hero.v13 .hero-dots { list-style: none; display: flex; flex-wrap: wrap; gap: 8px 24px; margin: 48px 0 0; padding: 20px 0 0; border-top: 1px solid var(--line); font-size: 12.5px; color: var(--muted); }
.sec-hero.v13 .hero-dots li { display: inline-flex; align-items: center; gap: 8px; }
.sec-hero.v13 .hero-dots li::before { content: ''; width: 5px; height: 5px; border-radius: 50%; background: var(--brand); flex: none; }
.sec-hero.v13.huge .hero-copy { max-width: 1040px; }
.sec-hero.v13.huge .hero-h { font-size: clamp(48px, 8.4vw, 80px); font-weight: 800; line-height: 1.12; letter-spacing: -0.04em; }
.sec-hero.v13 .hero-dot { display: inline-block; width: .2em; height: .2em; margin-left: .06em; border-radius: 50%; background: var(--brand-2); vertical-align: baseline; }
@media (max-width: 560px) { .sec-hero.v13.huge .hero-h { font-size: clamp(32px, 8.6vw, 44px); } }
.sec-hero.v13.huge .a-btn.fill { box-shadow: 0 10px 24px color-mix(in srgb, var(--brand) 22%, transparent); }
/* 13 색면(props.색면 = '보조색'): 첫 화면 전체를 밝은 보조색 면으로, 아래 가운데가 내려온 V 끝선(근거 캡처 b2f30bf8d675).
   글은 검정 계열(--face-ink), 흐린 글도 검정 78%. 채움 버튼은 검정 + 보조색 글, 테두리 버튼은 검정 선·글. 점은 검정으로 바꾼다. */
body .sec-hero.v13.face2 { --face-ink: #111317; --face-v: clamp(40px, 7vw, 104px);
  --text: var(--face-ink); --muted: color-mix(in srgb, var(--face-ink) 78%, var(--brand-2)); --line: color-mix(in srgb, var(--face-ink) 22%, var(--brand-2));
  --brand: var(--face-ink); --brand-contrast: var(--brand-2); --brand-text: var(--face-ink); --accent: var(--face-ink); --brand-soft: color-mix(in srgb, var(--face-ink) 8%, var(--brand-2));
  background: var(--brand-2); color: var(--face-ink);
  display: flex; flex-direction: column; justify-content: center; min-height: min(860px, calc(100svh - 72px));
  padding-top: clamp(64px, 8vw, 104px); padding-bottom: calc(clamp(64px, 7vw, 96px) + var(--face-v));
  clip-path: polygon(0 0, 100% 0, 100% calc(100% - var(--face-v)), 56% 100%, 44% 100%, 0 calc(100% - var(--face-v))); }
.sec-hero.v13.face2 .sec-inner { width: 100%; }
.sec-hero.v13.face2 .hero-dot { background: var(--face-ink); }
body .sec-hero.v13.face2 .a-btn.fill { background: var(--face-ink); color: var(--brand-2); border-color: var(--face-ink); box-shadow: none; }
body .sec-hero.v13.face2 .a-btn.line { background: transparent; color: var(--face-ink); border-color: var(--face-ink); }
.sec-hero.v13.face2 .hero-dots { border-top-color: var(--line); color: var(--muted); }
@media (max-width: 640px) {
  .sec-hero:is(.v11, .v12, .v13) .hero-btns { margin-top: 28px; }
  .sec-hero:is(.v11, .v13) .hero-btns .a-btn { flex: 1 1 auto; }
  .sec-hero.v13 .hero-dots { margin-top: 36px; }
}`;

export default {
  blocks: [],
  shapes: [
    {
      type: '상단메뉴',
      variants: [
        { id: 12, name: '오른쪽 상담 버튼', html: (ctx) => navBar(ctx, 12) },
        { id: 13, name: '어두운 한 줄', html: (ctx) => navBar(ctx, 13) },
      ],
      css: NAV_CSS,
    },
    {
      type: '메인배너',
      variants: [
        { id: 11, name: '라벨·버튼 2개·체크', html: hero11 },
        { id: 12, name: '가운데 큰 제목', html: hero12 },
        { id: 13, name: '왼쪽 큰 제목(사진 없음)', html: hero13 },
      ],
      css: HERO_CSS,
    },
  ],
};
