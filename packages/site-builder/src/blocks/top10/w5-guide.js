// W5 안내·절차 (docs/plans/top10-designs-spec.md 3장). 이 파일은 이 몫 작업자만 고친다.
// 할 일: 입학절차(1~2), 개강안내(1~2), 바로가기카드(1), 지점안내(1~3)
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// 근거 캡처(…/analysis2/quality/sheets/): 43c5d9d55dda(입학절차 1·바로가기카드 1), bdf0a2fd802f(개강안내 1·입학절차 2),
// c096ea139edc(개강안내 2), 65fcd007445c(지점안내 1·2), 28a4c8a9e294(지점안내 3).
// 구조·비율·여백만 따랐고 문구·사진·로고는 쓰지 않았다. 기본값의 글은 모두 지어낸 예시다.
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { mapLink } from '../parts.js';

// ───────── 작은 도우미 ─────────
const asList = (v) => (Array.isArray(v) ? v : []);
const text = (v) => (v == null ? '' : String(v));
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
/** 같은 페이지 안(#…)이면 →, 다른 페이지·바깥이면 ↗ (설계표 2장 규칙) */
const arrow = (link) => (text(link).startsWith('#') ? '→' : '↗');
const ar = (ch) => `<span class="w5-ar" aria-hidden="true">${ch}</span>`;
/** 제목 글: *낱말* 은 강조색 글자, 줄바꿈 \n 은 줄 나눔 */
const hl = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
const br = (s) => esc(s).replace(/\r?\n/g, '<br>');
const two = (i) => String(i + 1).padStart(2, '0');
const btn = (cls, label, link) => (isBlank(label) ? '' : `<a class="a-btn ${cls}" href="${esc(safeUrl(link || '#'))}">${esc(label)}${ar(arrow(link || '#'))}</a>`);
/** 사진 값: 글자 하나 / {그림} / 목록 모두 받아 첫 장의 경로만 */
const photoOf = (v) => {
  const f = (Array.isArray(v) ? v : isBlank(v) ? [] : [v])[0];
  return !f ? '' : typeof f === 'string' ? f : text(f.그림);
};

/** 공통 머리: 라벨(선택) + 제목(둘째 줄부터 강조색) + 소개. 라벨을 쓰면 스타일 '영역라벨'의 자동 라벨은 숨긴다. */
function head(c) {
  const p = c.props;
  const lines = text(p.제목).split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length && isBlank(p.라벨) && isBlank(p.소개)) return '';
  const kicker = isBlank(p.라벨) ? '' : `<p class="w5-kicker">${esc(p.라벨)}</p>`;
  const title = lines.length ? `<h2 class="a-title t2 w5-h">${lines.map((l, i) => (i === 0 ? hl(l) : `<span class="w5-em">${hl(l)}</span>`)).join('<br>')}</h2>` : '';
  const intro = isBlank(p.소개) ? '' : `<p class="w5-intro">${br(p.소개)}</p>`;
  return `<div class="sec-head w5-head${kicker ? ' has-kicker' : ''}">${kicker}${title}${intro}</div>`;
}
/** 설계표의 '머리(왼쪽 제목 / 오른쪽 설명)' 모양: 머리배치를 '위아래'로 고르지 않았으면 옆으로 놓는다 */
const sideHead = (c) => (c.props.머리배치 === '위아래' ? '' : 'head-side');

// 선 아이콘 (24 격자, 글자색을 따른다)
const ICON = {
  달력: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  상담: '<path d="M20 12a7.5 7.5 0 0 1-11 6.6L4 20l1.4-4.3A7.5 7.5 0 1 1 20 12Z"/><path d="M9 12h.01M12 12h.01M15 12h.01"/>',
  시험: '<path d="M8 4h8l1 2h2v14H5V6h2l1-2Z"/><path d="M9 12l2 2 4-4M9 17h6"/>',
  결과: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  등원: '<path d="M4 11.5 12 5l8 6.5V20H4v-8.5Z"/><path d="M10 20v-5h4v5"/>',
  확인: '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.8-5"/>',
  위치: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>',
  전화: '<path d="M6.5 4h3l1.5 4-2 1.3a11 11 0 0 0 5.7 5.7L16 13l4 1.5v3A2 2 0 0 1 18 19.5 14.5 14.5 0 0 1 4.5 6 2 2 0 0 1 6.5 4Z"/>',
  건물: '<path d="M4 20V6l8-3v17M12 9l8 3v8M2 20h20M7 8h2M7 12h2M7 16h2M15 14h2M15 17h2"/>',
};
const ORDER = ['달력', '시험', '상담', '등원', '확인', '결과'];
const icon = (name, cls = 'w5-ic') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name] ?? ICON.확인}</svg>`;

const HEAD_INPUTS = (label, title, intro) => ({
  라벨: { label: '제목 위 작은 영문 라벨 (비우면 없음)', type: 'text', default: label },
  제목: { label: '영역 제목 (줄바꿈하면 둘째 줄은 강조색)', type: 'text', default: title },
  소개: { label: '소개글(선택)', type: 'longtext', default: intro },
});
const HEAD_CSS = (s) => `/* 공통 머리 (W5) */
${s} .w5-kicker { display: flex; align-items: center; gap: 10px; margin: 0 0 14px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); line-height: 1.4; color: var(--brand-text); text-transform: uppercase; }
${s} .w5-kicker::before { content: ''; width: 18px; height: 1px; background: currentColor; }
${s} .sec-head.has-kicker::before { content: none; }
${s} .w5-h { margin: 0 0 .45em; }
${s} .w5-h em, ${s} .w5-em { font-style: normal; color: var(--accent); }
${s} .w5-intro { margin: 0; max-width: 560px; color: var(--muted); font-size: .97rem; line-height: 1.7; }
@media (min-width: 768px) {
  .sec.head-side${s} .w5-kicker { grid-column: 1 / -1; margin-bottom: 14px; }
  .sec.head-side${s} .w5-intro { justify-self: end; }
}
${s} .w5-ar { font-weight: 400; }`;

// ═════════ 입학 절차 ═════════
const steps = (p) => asList(p.항목).map((x) => (typeof x === 'string' ? { 제목: x } : obj(x))).filter((x) => !isBlank(x.제목)).slice(0, 6);

function admission1(c) {
  const p = c.props;
  const list = steps(p);
  const cards = list.map((s, i) => `<li class="ad-card"><span class="ad-no">${two(i)}</span><h3>${esc(s.제목)}</h3>${isBlank(s.글) ? '' : `<p>${br(s.글)}</p>`}</li>`).join('');
  const b = btn('fill', p.버튼글자, p.버튼링크);
  return c.wrap(`${head(c)}<ol class="ad-cards n${list.length}">${cards}</ol>${b ? `<div class="ad-btns">${b}</div>` : ''}`, sideHead(c));
}
function admission2(c) {
  const p = c.props;
  const list = steps(p);
  const flow = list.map((s, i) => `${i ? '<li class="ad-sep" aria-hidden="true">›</li>' : ''}<li class="ad-step"><span class="ad-box">${icon(ICON[s.아이콘] ? s.아이콘 : ORDER[i % ORDER.length])}</span><b>${esc(s.제목)}</b>${isBlank(s.글) ? '' : `<small>${esc(s.글)}</small>`}</li>`).join('');
  const b = btn('fill', p.버튼글자, p.버튼링크);
  return c.wrap(`${head(c)}<div class="ad-panel"><ol class="ad-flow">${flow}</ol>${b ? `<div class="ad-btns">${b}</div>` : ''}</div>`);
}

const 입학절차 = {
  type: '입학절차', kind: 'section', slug: 'admission', label: '입학 절차',
  easyName: '입학 절차', group: '수업 안내', desc: '상담부터 등원까지 입학 단계를 순서대로 안내',
  inputs: {
    ...HEAD_INPUTS('Admission Guide', '첫 상담부터 등원까지,\n네 단계면 충분합니다.', '상담 예약부터 반 배정까지, 실제로 거치는 입학 과정을 순서대로 안내합니다.'),
    항목: {
      label: '단계 [{제목, 글, 아이콘}] (3~5개. 아이콘: 달력·시험·상담·등원·확인·결과, 모양 2만)', type: 'list',
      default: [
        { 제목: '상담 예약', 글: '전화나 상담 신청으로 편한 시간을 정합니다.' },
        { 제목: '레벨 테스트', 글: '지금 실력과 공부 습관을 함께 확인합니다.' },
        { 제목: '결과 상담', 글: '테스트 결과를 바탕으로 학습 방향을 안내합니다.' },
        { 제목: '반 배정 · 등원', 글: '맞는 반을 정하고 첫 수업 일정을 알려 드립니다.' },
      ],
    },
    버튼글자: { label: '버튼 글자 (비우면 버튼 없음)', type: 'text', default: '입학 상담 신청' },
    버튼링크: { label: '버튼 이동할 곳', type: 'link', default: '#consult' },
  },
  variants: [
    { id: 1, name: '단계 카드', html: admission1 },
    { id: 2, name: '아이콘 흐름', html: admission2 },
  ],
  emptyWhen: (p) => steps(p).length === 0, emptyReason: '입학 단계(항목)가 하나도 없습니다',
  css: `${HEAD_CSS('.sec-admission')}
/* 입학절차 1: 4열 단계 카드 + 원 배지 */
.sec-admission .ad-cards { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--card-gap); }
.sec-admission .ad-cards.n3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.sec-admission .ad-cards.n5 { grid-template-columns: repeat(5, minmax(0, 1fr)); }
.sec-admission .ad-card { background: var(--surface); border: var(--card-line); border-radius: var(--radius); padding: 28px 24px 30px; box-shadow: var(--shadow); }
.sec-admission .ad-no { display: inline-grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; background: var(--brand-soft); color: var(--brand-text); font-size: 13px; font-weight: 700; letter-spacing: .02em; margin-bottom: 22px; }
.sec-admission .ad-card h3 { margin: 0 0 8px; font-size: clamp(18px, 1.6vw, 20px); }
.sec-admission .ad-card p { margin: 0; color: var(--muted); font-size: .93rem; line-height: 1.65; }
.sec-admission .ad-btns { margin-top: 32px; display: flex; gap: 12px; flex-wrap: wrap; }
.sec-admission .ad-btns .a-btn { gap: 12px; }
/* 입학절차 2: 가운데 머리 + 아이콘 상자를 › 로 잇는 흐름 */
.sec-admission.v2 .sec-head { text-align: center; }
.sec-admission.v2 .w5-kicker { justify-content: center; }
.sec-admission.v2 .w5-kicker::after { content: ''; width: 18px; height: 1px; background: currentColor; }
.sec-admission.v2 .w5-intro { margin-inline: auto; }
.sec-admission .ad-panel { max-width: 960px; margin: 0 auto; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 44px 32px 40px; }
.sec-admission .ad-flow { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-start; row-gap: 28px; }
.sec-admission .ad-step { width: 136px; display: grid; justify-items: center; text-align: center; gap: 6px; }
.sec-admission .ad-box { display: grid; place-items: center; width: 64px; height: 64px; border-radius: calc(var(--radius) * .9); background: var(--brand-soft); color: var(--brand-text); margin-bottom: 8px; }
.sec-admission .ad-box .w5-ic { width: 28px; height: 28px; }
.sec-admission .ad-step b { font-size: 1rem; line-height: 1.4; }
.sec-admission .ad-step small { color: var(--muted); font-size: .84rem; line-height: 1.55; }
.sec-admission .ad-sep { align-self: flex-start; height: 64px; display: grid; place-items: center; width: 24px; color: var(--muted); font-size: 22px; }
.sec-admission.v2 .ad-btns { justify-content: center; margin-top: 36px; }
@media (max-width: 1024px) {
  .sec-admission .ad-cards, .sec-admission .ad-cards.n3, .sec-admission .ad-cards.n5 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 640px) {
  .sec-admission .ad-cards, .sec-admission .ad-cards.n3, .sec-admission .ad-cards.n5 { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .sec-admission .ad-card { display: grid; grid-template-columns: 36px minmax(0, 1fr); column-gap: 16px; padding: 20px; }
  .sec-admission .ad-no { grid-row: span 2; margin: 0; }
  .sec-admission .ad-btns .a-btn { flex: 1 1 100%; }
  .sec-admission .ad-panel { padding: 28px 16px; }
  .sec-admission .ad-flow { flex-direction: column; align-items: stretch; row-gap: 0; }
  .sec-admission .ad-step { width: auto; grid-template-columns: 48px minmax(0, 1fr); justify-items: start; text-align: left; column-gap: 14px; row-gap: 2px; }
  .sec-admission .ad-box { grid-row: span 2; width: 48px; height: 48px; margin: 0; }
  .sec-admission .ad-box .w5-ic { width: 22px; height: 22px; }
  .sec-admission .ad-step b { align-self: end; }
  .sec-admission .ad-step small { align-self: start; }
  .sec-admission .ad-sep { width: 48px; height: 28px; transform: rotate(90deg); }
}`,
};

// ═════════ 개강 안내 ═════════
const openings = (p) => asList(p.항목).map(obj).filter((x) => !isBlank(x.제목));
const isClosed = (s) => /마감|종료|완료/.test(text(s));

function opening1(c) {
  const list = openings(c.props);
  const cards = list.map((o) => {
    const badges = `${isBlank(o.상태) ? '' : `<span class="op-state${isClosed(o.상태) ? ' off' : ''}">${esc(o.상태)}</span>`}${isBlank(o.분류) ? '' : `<span class="op-cat">${esc(o.분류)}</span>`}`;
    const classes = asList(o.반).map((x) => (typeof x === 'string' ? { 이름: x } : obj(x))).filter((x) => !isBlank(x.이름)).slice(0, 4);
    const cls = classes.length ? `<div class="op-classes">${classes.map((x) => `<a href="${esc(safeUrl(x.링크 || '#'))}"><span>${esc(x.이름)}</span>${ar('›')}</a>`).join('')}</div>` : '';
    const btns = `${btn('fill', o.버튼글자, o.버튼링크)}${btn('line', o.버튼2글자, o.버튼2링크)}`;
    return `<article class="op-card"><div class="op-title">${badges}<h3>${esc(o.제목)}</h3></div>`
      + `${isBlank(o.글) ? '' : `<p class="op-text">${br(o.글)}</p>`}`
      + `${isBlank(o.날짜) ? '' : `<p class="op-date">${icon('달력')}<span>${esc(o.날짜)}</span></p>`}`
      + `${cls}${btns ? `<div class="op-btns${o.버튼글자 && o.버튼2글자 ? ' two' : ''}">${btns}</div>` : ''}</article>`;
  }).join('');
  return c.wrap(`${head(c)}<div class="op-stack">${cards}</div>`);
}
function opening2(c) {
  const o = openings(c.props)[0];
  if (!o) return c.wrap('');
  const link = o.버튼링크 || asList(o.반).map(obj).find((x) => !isBlank(x.링크))?.링크 || '';
  const inner = `${isBlank(o.상태) ? '' : `<span class="op-state${isClosed(o.상태) ? ' off' : ''}">${esc(o.상태)}</span>`}`
    + `<span class="op-line"><b>${esc(o.제목)}</b>${isBlank(o.날짜) ? '' : `<span class="op-bar-date">${esc(o.날짜)}</span>`}</span>`;
  return c.wrap(link
    ? `<a class="op-bar" href="${esc(safeUrl(link))}">${inner}<span class="op-go" aria-hidden="true">${arrow(link) === '↗' ? '↗' : '→'}</span></a>`
    : `<div class="op-bar">${inner}</div>`);
}

const 개강안내 = {
  type: '개강안내', kind: 'section', slug: 'opening', label: '개강 안내',
  easyName: '개강·모집 안내', group: '소식·자료', desc: '모집 중인 반과 개강 날짜를 카드나 한 줄 띠로',
  inputs: {
    ...HEAD_INPUTS('', '', ''),
    항목: {
      label: '개강 일정 [{상태, 분류, 제목, 글, 날짜, 반: [{이름, 링크}], 버튼글자, 버튼링크, 버튼2글자, 버튼2링크}] (모양 2는 첫 번째만 한 줄로)', type: 'list',
      default: [
        {
          상태: '모집 중', 분류: '중등', 제목: '예비 중1 겨울 정규반', 글: '초등 과정을 정리하고 중학 첫 학기를 미리 준비하는 8주 과정입니다. 레벨 테스트 후 반을 배정합니다.',
          날짜: '12월 14일(월) 개강 · 주 2회', 반: [{ 이름: '예비 중1 기본반', 링크: '#consult' }, { 이름: '예비 중1 심화반', 링크: '#consult' }],
          버튼글자: '과정 자세히 보기', 버튼링크: '#curriculum', 버튼2글자: '상담 신청', 버튼2링크: '#consult',
        },
        {
          상태: '추가 모집', 분류: '고등', 제목: '고1 내신 대비 주말반', 글: '진행 중인 반에 자리가 생겨 몇 명을 더 받습니다. 수업 진도는 상담 때 안내합니다.',
          날짜: '매주 토요일 10:00', 반: [{ 이름: '고1 주말 A반', 링크: '#consult' }, { 이름: '고1 주말 B반', 링크: '#consult' }],
        },
      ],
    },
  },
  variants: [
    { id: 1, name: '일정 카드 쌓기', html: opening1 },
    { id: 2, name: '한 줄 알림 띠', html: opening2 },
  ],
  emptyWhen: (p) => openings(p).length === 0, emptyReason: '개강 일정(항목)이 하나도 없습니다',
  css: `${HEAD_CSS('.sec-opening')}
/* 개강안내 1: 폭 960 일정 카드를 쌓는다. 카드 위 3px 보조색 선 */
.sec-opening .sec-head, .sec-opening .op-stack { max-width: 960px; margin-inline: auto; }
.sec-opening .op-stack { display: grid; gap: 20px; }
.sec-opening .op-card { background: var(--surface); border: var(--card-line); border-top: 3px solid var(--brand-2); border-radius: var(--radius); box-shadow: var(--shadow); padding: 28px 32px 30px; min-width: 0; }
.sec-opening .op-title { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 8px; margin-bottom: 10px; }
.sec-opening .op-title h3 { margin: 0 0 0 4px; font-size: clamp(19px, 1.8vw, 22px); }
.sec-opening .op-state { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 11px; border-radius: 999px; background: var(--text); color: var(--bg); font-size: 12.5px; font-weight: 700; white-space: nowrap; }
.sec-opening .op-state::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: var(--brand-2); }
.sec-opening .op-state.off { background: transparent; color: var(--muted); box-shadow: inset 0 0 0 1px var(--line); }
.sec-opening .op-state.off::before { background: var(--muted); }
.sec-opening .op-cat { display: inline-flex; align-items: center; height: 26px; padding: 0 10px; border-radius: 6px; background: var(--brand-soft); color: var(--brand-text); font-size: 12.5px; font-weight: 700; white-space: nowrap; }
.sec-opening .op-text { margin: 0 0 14px; color: var(--muted); font-size: .95rem; line-height: 1.7; }
.sec-opening .op-date { display: inline-flex; align-items: center; gap: 8px; margin: 0 0 18px; padding: 6px 12px; border-radius: 8px; background: var(--brand-soft); color: var(--brand-text); font-size: .88rem; font-weight: 600; }
.sec-opening .op-date .w5-ic { width: 16px; height: 16px; flex: none; }
.sec-opening .op-classes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.sec-opening .op-classes a { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px; padding: 0 16px; border: var(--card-line); border-left: 3px solid var(--brand); border-radius: 8px; color: var(--text); text-decoration: none; font-weight: 600; font-size: .93rem; transition: border-color .2s, background .2s; }
.sec-opening .op-classes a:hover { background: var(--brand-soft); }
.sec-opening .op-classes a span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-opening .op-classes .w5-ar { color: var(--muted); font-size: 1.2em; }
.sec-opening .op-btns { display: flex; gap: 10px; margin-top: 20px; }
.sec-opening .op-btns.two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.sec-opening .op-btns .a-btn { gap: 10px; }
/* 어두운 바탕의 테두리 버튼: 대표색 글자(겨우 4.5:1)는 흐려 보여 바탕 글자색(약 15:1)으로 또렷하게 */
.sec-opening.dark .op-btns .a-btn.line { color: var(--text); border-color: color-mix(in srgb, var(--text) 45%, transparent); }
/* 개강안내 2: 메인배너 위아래의 얇은 알림 띠 (높이 48~56) */
.sec-opening.v2 { padding-top: 14px; padding-bottom: 14px; }
.sec-opening .op-bar { display: flex; align-items: center; gap: 14px; min-height: 52px; max-width: 960px; margin: 0 auto; padding: 8px 10px 8px 10px; border: var(--card-line); border-radius: 999px; background: var(--surface); color: var(--text); text-decoration: none; }
a.op-bar:hover { border-color: var(--brand-text); }
.sec-opening .op-bar .op-state { flex: none; height: 32px; padding: 0 14px; }
.sec-opening .op-line { flex: 1; min-width: 0; display: flex; align-items: baseline; gap: 12px; overflow: hidden; white-space: nowrap; }
.sec-opening .op-line b { font-weight: 700; overflow: hidden; text-overflow: ellipsis; }
.sec-opening .op-bar-date { color: var(--muted); font-size: .9rem; }
.sec-opening .op-go { flex: none; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); font-size: 15px; }
@media (max-width: 640px) {
  .sec-opening .op-card { padding: 22px 18px 22px; }
  .sec-opening .op-title h3 { flex-basis: 100%; margin: 4px 0 0; }
  .sec-opening .op-classes { grid-template-columns: minmax(0, 1fr); }
  .sec-opening .op-btns, .sec-opening .op-btns.two { display: grid; grid-template-columns: minmax(0, 1fr); }
  .sec-opening .op-bar { border-radius: 14px; gap: 10px; }
  .sec-opening .op-bar .op-state { height: 28px; padding: 0 10px; font-size: 12px; }
  .sec-opening .op-bar-date { display: none; }
}`,
};

// ═════════ 바로가기 카드 ═════════
const linkItems = (p) => asList(p.항목).map(obj).filter((x) => !isBlank(x.제목)).slice(0, 4);

function links1(c) {
  const list = linkItems(c.props);
  const cards = list.map((x) => {
    const inner = `<span class="lk-top"><span class="lk-label">${esc(x.라벨)}</span><span class="lk-ar" aria-hidden="true">↗</span></span><h3>${esc(x.제목)}</h3>${isBlank(x.글) ? '' : `<p>${esc(x.글)}</p>`}`;
    return isBlank(x.링크) ? `<div class="lk-card">${inner}</div>` : `<a class="lk-card" href="${esc(safeUrl(x.링크))}">${inner}</a>`;
  }).join('');
  return c.wrap(`${head(c)}<div class="lk-grid n${list.length}">${cards}</div>`, sideHead(c));
}

const 바로가기카드 = {
  type: '바로가기카드', kind: 'section', slug: 'links', label: '바로가기 카드',
  easyName: '바로가기 카드', group: '소식·자료', desc: '일정·공지·오시는 길처럼 자주 찾는 곳으로 가는 카드',
  inputs: {
    ...HEAD_INPUTS('Information', '자주 찾는 안내를\n한곳에 모았습니다.', '일정과 소식, 찾아오는 길을 카드 하나씩 눌러 바로 확인하세요.'),
    항목: {
      label: '카드 [{라벨, 제목, 글, 링크}] (2~4개. 카드 전체가 링크)', type: 'list',
      default: [
        { 라벨: 'Calendar', 제목: '학사 일정', 글: '이번 달 수업·시험 일정 보기', 링크: '#schedule' },
        { 라벨: 'Notice', 제목: '공지사항', 글: '학원의 새 소식 확인하기', 링크: '#notice' },
        { 라벨: 'Location', 제목: '오시는 길', 글: '{학원.주소}', 링크: '#map' },
      ],
    },
  },
  variants: [{ id: 1, name: '정보 3카드', html: links1 }],
  emptyWhen: (p) => linkItems(p).length === 0, emptyReason: '바로가기 카드(항목)가 하나도 없습니다',
  css: `${HEAD_CSS('.sec-links')}
/* 바로가기카드 1: 영문 라벨 + 우상단 ↗ / 제목 / 한 줄. 카드 전체가 링크 */
.sec-links .lk-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--card-gap); }
.sec-links .lk-grid.n2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.sec-links .lk-grid.n4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.sec-links .lk-card { display: flex; flex-direction: column; min-height: 176px; padding: 26px 26px 28px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); color: var(--text); text-decoration: none; transition: transform .25s ease, box-shadow .25s ease, border-color .25s ease; min-width: 0; }
.sec-links a.lk-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-hover); border-color: color-mix(in srgb, var(--brand-text) 40%, var(--line)); }
.sec-links .lk-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: auto; padding-bottom: 28px; }
.sec-links .lk-label { font-size: 12px; font-weight: 700; letter-spacing: var(--label-tracking); text-transform: uppercase; color: var(--brand-text); }
.sec-links .lk-ar { font-size: 17px; color: var(--muted); transition: color .2s, transform .2s; }
.sec-links a.lk-card:hover .lk-ar { color: var(--brand-text); transform: translate(2px, -2px); }
.sec-links .lk-card h3 { margin: 0 0 6px; }
.sec-links .lk-card p { margin: 0; color: var(--muted); font-size: .92rem; line-height: 1.6; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (max-width: 1024px) { .sec-links .lk-grid.n4 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) {
  .sec-links .lk-grid, .sec-links .lk-grid.n2, .sec-links .lk-grid.n4 { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .sec-links .lk-card { min-height: 0; padding: 20px 20px 22px; }
  .sec-links .lk-top { padding-bottom: 16px; }
}`,
};

// ═════════ 지점 안내 ═════════
const branches = (p) => asList(p.항목).map(obj).filter((x) => !isBlank(x.이름));
const badgesOf = (b) => asList(isBlank(b.배지) ? [] : Array.isArray(b.배지) ? b.배지 : [b.배지]).map(text).filter((s) => s.trim()).slice(0, 2);
const goLink = (b) => b.링크 || (isBlank(b.주소) ? '' : mapLink(b.주소));
/** 사진이 없으면 같은 톤의 빈 그림 칸(건물 아이콘)을 둔다. 깨진 그림 대신. */
const photoBox = (b, cls = 'br-ph') => {
  const src = photoOf(b.사진);
  return `<div class="${cls}">${src ? `<img src="${esc(safeUrl(src))}" alt="${esc(b.이름)} 건물 사진" loading="lazy">` : `<span class="br-noimg">${icon('건물')}</span>`}</div>`;
};
const infoRows = (b) => {
  const rows = [];
  if (!isBlank(b.주소)) rows.push(`<li>${icon('위치')}<span>${esc(b.주소)}</span></li>`);
  if (!isBlank(b.전화)) rows.push(`<li>${icon('전화')}<a href="${esc(telHref(b.전화))}">${esc(b.전화)}</a></li>`);
  return rows.length ? `<ul class="br-info">${rows.join('')}</ul>` : '';
};
const badgeRow = (b) => { const bs = badgesOf(b); return bs.length ? `<p class="br-badges">${bs.map((s) => `<span>${esc(s)}</span>`).join('')}</p>` : ''; };

/** 카드 규칙(조합 10): 사진 4:3 → 이름 1줄 → 배지 1~2 → 주소·전화 → 아래 선 + "위치·안내 →" */
function branchCard(b) {
  const link = goLink(b);
  return `<article class="br-card">${photoBox(b)}<div class="br-body"><h3 class="br-name" title="${esc(b.이름)}">${esc(b.이름)}</h3>${badgeRow(b)}${infoRows(b)}</div>`
    + `${link ? `<a class="br-go" href="${esc(safeUrl(link))}" aria-label="${esc(b.이름)} 위치·안내"><span>위치·안내</span>${ar('→')}</a>` : ''}</article>`;
}
function branch1(c) {
  const list = branches(c.props);
  return c.wrap(`${head(c)}<div class="br-grid">${list.map(branchCard).join('')}</div>`);
}
function branch2(c) {
  const list = branches(c.props);
  if (!list.some((b) => !isBlank(b.묶음))) return branch1(c);
  const groups = new Map();
  for (const b of list) { const k = text(b.묶음).trim(); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(b); }
  const rows = [...groups].map(([name, items]) => {
    const home = items.find((b) => !isBlank(b.홈페이지))?.홈페이지;
    const homeBtn = home ? `<a class="br-home" href="${esc(safeUrl(home))}">홈페이지 바로가기${ar('→')}</a>` : '';
    return `<div class="br-group"><div class="br-gh">${name ? `<h3>${esc(name)}</h3>` : ''}${homeBtn}</div><div class="br-grid">${items.map(branchCard).join('')}</div></div>`;
  }).join('');
  return c.wrap(`${head(c)}<div class="br-groups">${rows}</div>`);
}
/** 지점 이름 탭(라디오 + CSS, JS 없음) → 왼쪽 지도 그림 / 오른쪽 사진 → 이름·주소·전화 */
function branch3(c) {
  const list = branches(c.props).slice(0, MAX_TABS);
  const key = `br${hash(list.map((b) => b.이름).join('|'))}`;
  const tabs = list.length > 1;
  const radios = tabs ? list.map((b, i) => `<input class="br-r" type="radio" name="${key}" id="${key}-${i}"${i ? '' : ' checked'}>`).join('') : '';
  const labels = tabs ? `<div class="br-tabs" role="presentation">${list.map((b, i) => `<label for="${key}-${i}">${esc(b.이름)}</label>`).join('')}</div>` : '';
  const panels = list.map((b) => {
    const map = isBlank(b.주소) ? '' : mapLink(b.주소);
    const mapImg = photoOf(b.지도그림);
    const mapBox = `<${map ? `a href="${esc(safeUrl(map))}" target="_blank" rel="noopener"` : 'div'} class="br-map">${mapImg ? `<img src="${esc(safeUrl(mapImg))}" alt="${esc(b.이름)} 약도" loading="lazy">` : `<span class="br-map-art" aria-hidden="true"><span class="br-pin">${icon('위치')}</span></span>`}${map ? `<span class="br-map-go">지도에서 보기 ↗</span>` : ''}</${map ? 'a' : 'div'}>`;
    const btns = `${map ? `<a class="a-btn line" href="${esc(safeUrl(map))}" target="_blank" rel="noopener">지도에서 위치 확인${ar('↗')}</a>` : ''}${isBlank(b.홈페이지) ? '' : `<a class="a-btn fill" href="${esc(safeUrl(b.홈페이지))}">홈페이지${ar(arrow(b.홈페이지))}</a>`}`;
    return `<div class="br-p"><div class="br-media">${mapBox}${photoBox(b, 'br-ph br-photo')}</div>`
      + `<div class="br-detail"><div><h3>${esc(b.이름)}</h3>${badgeRow(b)}</div>${infoRows(b)}${btns ? `<div class="br-btns">${btns}</div>` : ''}</div></div>`;
  }).join('');
  return c.wrap(`${head(c)}<div class="br-tabbox${tabs ? '' : ' one'}">${radios}${labels}<div class="br-panels">${panels}</div></div>`);
}
const MAX_TABS = 10;
const hash = (s) => { let h = 5381; for (const ch of s) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(36); };
const tabCss = Array.from({ length: MAX_TABS }, (_, i) => {
  const n = i + 1;
  return `.sec-branch .br-r:nth-of-type(${n}):checked ~ .br-panels > .br-p:nth-child(${n}) { display: grid; }
.sec-branch .br-r:nth-of-type(${n}):checked ~ .br-tabs > label:nth-child(${n}) { color: var(--text); border-bottom-color: var(--brand-text); }
.sec-branch .br-r:nth-of-type(${n}):focus-visible ~ .br-tabs > label:nth-child(${n}) { outline: 2px solid var(--brand-text); outline-offset: 2px; }`;
}).join('\n');

const 지점안내 = {
  type: '지점안내', kind: 'section', slug: 'branch', label: '지점 안내',
  easyName: '지점 안내', group: '학원 알리기', desc: '여러 지점·관의 사진, 주소, 전화를 카드로',
  inputs: {
    ...HEAD_INPUTS('Branches', '가까운 지점을\n찾아보세요.', '지점마다 맡은 학년과 연락처를 확인할 수 있습니다.'),
    항목: {
      label: '지점 [{묶음, 이름, 사진, 배지[], 주소, 전화, 링크, 홈페이지, 지도그림}] (묶음은 모양 2, 지도그림은 모양 3에서 씀)', type: 'list',
      default: [
        { 묶음: '본원', 이름: '본관', 사진: '', 배지: ['초등', '중등'], 주소: '{학원.주소}', 전화: '{학원.전화}', 링크: '', 홈페이지: '#' },
        { 묶음: '본원', 이름: '고등관', 사진: '', 배지: ['고등'], 주소: '서울시 가나구 다라로 18, 5층', 전화: '02-123-4568', 링크: '' },
        { 묶음: '본원', 이름: '입시관', 사진: '', 배지: ['고등', '재수'], 주소: '서울시 가나구 다라로 20, 2층', 전화: '02-123-4569', 링크: '' },
        { 묶음: '마바점', 이름: '마바점 초중등관', 사진: '', 배지: ['초등', '중등'], 주소: '서울시 마바구 사아로 7, 4층', 전화: '02-987-6543', 링크: '', 홈페이지: '#' },
        { 묶음: '마바점', 이름: '마바점 고등관', 사진: '', 배지: ['고등'], 주소: '서울시 마바구 사아로 9, 3층', 전화: '02-987-6544', 링크: '' },
      ],
    },
  },
  variants: [
    { id: 1, name: '지점 카드 격자', html: branch1 },
    { id: 2, name: '묶음별 카드', html: branch2 },
    { id: 3, name: '탭 + 지도', html: branch3 },
  ],
  emptyWhen: (p) => branches(p).length === 0, emptyReason: '지점(항목)이 하나도 없습니다',
  warn: (p) => (branches(p).some((b) => isBlank(photoOf(b.사진))) ? '사진이 없는 지점은 빈 그림 칸으로 나옵니다. 건물·입구 사진을 넣으면 더 좋아요' : ''),
  css: `${HEAD_CSS('.sec-branch')}
/* 지점안내 1: 카드 격자 (사진 4:3, 이름 1줄, 배지 1~2, 아래 선 + →) */
.sec-branch .br-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--card-gap); }
.sec-branch .br-card { display: flex; flex-direction: column; min-width: 0; background: var(--surface); border: var(--card-line); border-radius: var(--radius); overflow: hidden; transition: transform .25s ease, box-shadow .25s ease; }
.sec-branch .br-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-hover); }
.sec-branch .br-ph { aspect-ratio: 4 / 3; background: color-mix(in srgb, var(--brand-soft) 70%, var(--surface)); overflow: hidden; }
.sec-branch .br-ph img { width: 100%; height: 100%; object-fit: cover; transition: transform .5s ease; }
.sec-branch .br-card:hover .br-ph img { transform: scale(1.03); }
.sec-branch .br-noimg { display: grid; place-items: center; width: 100%; height: 100%; color: color-mix(in srgb, var(--brand-text) 45%, transparent); }
.sec-branch .br-noimg .w5-ic { width: 40px; height: 40px; }
.sec-branch .br-body { padding: 18px 18px 16px; flex: 1; }
.sec-branch .br-name { margin: 0 0 8px; font-size: clamp(17px, 1.5vw, 20px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-branch .br-badges { display: flex; gap: 4px; margin: 0 0 12px; }
.sec-branch .br-badges span { display: inline-flex; align-items: center; height: 20px; padding: 0 6px; border-radius: 3px; background: var(--brand); color: var(--brand-contrast); font-size: 11.5px; font-weight: 700; }
.sec-branch .br-info { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
.sec-branch .br-info li { display: grid; grid-template-columns: 15px minmax(0, 1fr); gap: 7px; align-items: start; color: var(--muted); font-size: .86rem; line-height: 1.55; }
.sec-branch .br-info .w5-ic { width: 15px; height: 15px; margin-top: .18em; }
.sec-branch .br-info a { color: inherit; text-decoration: none; }
.sec-branch .br-go { display: flex; align-items: center; justify-content: space-between; min-height: 46px; padding: 0 18px; border-top: var(--card-line); color: var(--text); font-size: .88rem; font-weight: 600; text-decoration: none; }
.sec-branch .br-go:hover { color: var(--brand-text); }
.sec-branch .br-go .w5-ar { font-size: 1.1em; }
/* 지점안내 2: 줄마다 왼쪽 묶음 이름 + 테두리 버튼 / 오른쪽 카드 */
.sec-branch .br-group { display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: 28px; padding: 28px 0; border-top: var(--card-line); }
.sec-branch .br-group:last-child { border-bottom: var(--card-line); }
.sec-branch .br-gh h3 { margin: 0 0 14px; font-size: clamp(18px, 1.6vw, 20px); }
.sec-branch .br-home { display: inline-flex; align-items: center; gap: 10px; min-height: 40px; padding: 0 14px; border: var(--card-line); border-radius: var(--btn-radius); background: var(--surface); color: var(--text); font-size: .86rem; font-weight: 600; text-decoration: none; white-space: nowrap; }
.sec-branch .br-home:hover { border-color: var(--brand-text); color: var(--brand-text); }
.sec-branch .br-group .br-grid { grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); }
/* 지점안내 3: 글자 탭(현재 탭 주색 밑줄) → 지도 그림 / 사진 → 이름·주소·전화 */
.sec-branch .br-r { position: absolute; opacity: 0; pointer-events: none; width: 1px; height: 1px; }
.sec-branch .br-tabs { display: flex; gap: 4px 28px; flex-wrap: wrap; margin-bottom: 24px; border-bottom: var(--card-line); }
.sec-branch .br-tabs label { padding: 10px 0 12px; margin-bottom: -1px; border-bottom: 2px solid transparent; color: var(--muted); font-weight: 600; cursor: pointer; white-space: nowrap; transition: color .2s, border-color .2s; }
.sec-branch .br-tabs label:hover { color: var(--text); }
.sec-branch .br-p { display: none; gap: 24px; }
.sec-branch .br-tabbox.one .br-p { display: grid; }
${tabCss}
.sec-branch .br-media { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: var(--card-gap); }
.sec-branch .br-map { position: relative; display: block; min-height: 320px; border-radius: var(--radius); overflow: hidden; border: var(--card-line); background: var(--surface); text-decoration: none; color: var(--text); }
.sec-branch .br-map img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.sec-branch .br-map-art { position: absolute; inset: 0; display: grid; place-items: center; background:
  linear-gradient(115deg, transparent 46%, color-mix(in srgb, var(--brand-text) 14%, transparent) 46% 49%, transparent 49%),
  linear-gradient(20deg, transparent 62%, color-mix(in srgb, var(--muted) 18%, transparent) 62% 64%, transparent 64%),
  repeating-linear-gradient(0deg, transparent 0 39px, color-mix(in srgb, var(--muted) 12%, transparent) 39px 40px),
  repeating-linear-gradient(90deg, transparent 0 39px, color-mix(in srgb, var(--muted) 12%, transparent) 39px 40px),
  color-mix(in srgb, var(--brand-soft) 55%, var(--surface)); }
.sec-branch .br-pin { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); box-shadow: 0 8px 20px rgba(0,0,0,.18); }
.sec-branch .br-pin .w5-ic { width: 24px; height: 24px; }
.sec-branch .br-map-go { position: absolute; left: 14px; bottom: 14px; padding: 6px 12px; border-radius: 999px; background: var(--surface); box-shadow: 0 4px 14px rgba(0,0,0,.1); font-size: .84rem; font-weight: 600; }
.sec-branch .br-photo { aspect-ratio: auto; min-height: 320px; border-radius: var(--radius); }
.sec-branch .br-detail { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr) auto; gap: 16px 32px; align-items: center; padding-top: 4px; }
.sec-branch .br-detail h3 { margin: 0 0 8px; }
.sec-branch .br-detail .br-badges { margin: 0; }
.sec-branch .br-detail .br-info li { font-size: .93rem; }
.sec-branch .br-btns { display: flex; gap: 10px; flex-wrap: wrap; }
.sec-branch .br-btns .a-btn { gap: 10px; }
@media (max-width: 1024px) {
  .sec-branch .br-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .sec-branch .br-detail { grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); }
  .sec-branch .br-btns { grid-column: 1 / -1; }
}
@media (max-width: 860px) {
  .sec-branch .br-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-branch .br-group { grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .sec-branch .br-gh { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .sec-branch .br-gh h3 { margin: 0; }
}
@media (max-width: 640px) {
  .sec-branch .br-grid, .sec-branch .br-group .br-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .sec-branch .br-body { padding: 14px 12px 12px; }
  .sec-branch .br-name { font-size: 16px; }
  .sec-branch .br-info li { font-size: .8rem; }
  .sec-branch .br-go { min-height: 42px; padding: 0 12px; font-size: .84rem; }
  .sec-branch .br-tabs { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; gap: 22px; }
  .sec-branch .br-tabs::-webkit-scrollbar { display: none; }
  .sec-branch .br-media { grid-template-columns: minmax(0, 1fr); }
  .sec-branch .br-map, .sec-branch .br-photo { min-height: 0; aspect-ratio: 4 / 3; }
  .sec-branch .br-detail { grid-template-columns: minmax(0, 1fr); }
  .sec-branch .br-btns .a-btn { flex: 1 1 100%; }
}
@media (max-width: 400px) {
  .sec-branch .br-grid, .sec-branch .br-group .br-grid { grid-template-columns: minmax(0, 1fr); }
}`,
};

export default {
  blocks: [입학절차, 개강안내, 바로가기카드, 지점안내],
  shapes: [],
};
