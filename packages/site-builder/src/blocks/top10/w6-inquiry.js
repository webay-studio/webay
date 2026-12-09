// W6 문의 묶음 (docs/plans/top10-designs-spec.md 3장). 이 파일은 이 몫 작업자만 고친다.
// 할 일: 자주묻는질문(1~3), 상담신청 11, 상담신청 8·상담폼 5·지도 2 수정
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// 근거 캡처(…/analysis2/quality/sheets/): 56d7f4a19255(FAQ 1), c096ea139edc(FAQ 2·상담폼 5),
// b2789da02ca3(FAQ 3), 0b7ceee41d89(상담신청 11·지도 2), 5e64c6a07d48(상담신청 8).
// 구조·비율·여백만 따랐고 문구·사진·로고는 쓰지 않았다.
//
// 기존 모양 고치기(상담신청 8·상담폼 5·지도 2): 새 prop 이 없으면 원래 html 함수를 그대로 불러서 지금과 똑같이 그린다.
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { mapLink } from '../parts.js';
import { 상담신청 } from '../sections.js';
import { 상담폼 } from '../extra.js';
import { 지도 } from '../trust.js';

// ───────── 새 입력 항목 (기존 블록) ─────────
// 기본값을 두지 않아 기존 모양의 props·HTML 은 그대로다. 다른 묶음이 같은 이름을 먼저 더했으면 그것을 쓴다.
const addInputs = (def, more) => { for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(상담신청, {
  라벨: { label: '제목 위 작은 영문 라벨 (모양 11)', type: 'text' },
  전화: { label: '전화 번호 목록 ["…", "…"] (모양 11, 비우면 학원 전화)', type: 'list' },
  카톡제목: { label: '카카오톡 카드 제목 (모양 11, 비우면 "카카오톡 상담")', type: 'text' },
  카톡글: { label: '카카오톡 카드 글 (모양 11)', type: 'text' },
  카톡링크: { label: '카카오톡 채널 주소 (모양 11, 비우면 학원 카카오채널)', type: 'link' },
  버튼2글자: { label: '둘째 버튼 글자 (모양 8: 채우면 버튼을 세로로 쌓는다)', type: 'text' },
  버튼2링크: { label: '둘째 버튼 이동할 곳 (모양 8)', type: 'link' },
});
addInputs(상담폼, {
  칸배치: { label: '입력칸 배치 (모양 5: 2열이면 한 줄 2칸, 긴 칸·버튼은 폭 가득)', type: 'text', options: ['1열', '2열'] },
});
addInputs(지도, {
  라벨: { label: '제목 위 작은 영문 라벨 (모양 2 제목왼쪽)', type: 'text' },
  배치: { label: '배치 (모양 2: 제목왼쪽이면 왼쪽 큰 제목 / 오른쪽 지도 + 주소 카드)', type: 'text', options: ['기존', '제목왼쪽'] },
});

// ───────── 작은 도우미 ─────────
const asList = (v) => (Array.isArray(v) ? v : []);
const text = (v) => (v == null ? '' : String(v));
/** 같은 페이지 안(#…)이면 →, 다른 페이지·바깥이면 ↗ (설계표 2장 규칙) */
const arrow = (link) => `<span class="w6-ar" aria-hidden="true">${text(link).startsWith('#') ? '→' : '↗'}</span>`;
const hl = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
const lines = (s) => esc(s).replace(/\r?\n/g, '<br>');
/** 제목: 줄바꿈 \n, 둘째 줄부터 강조(w6-em). *낱말* 은 강조색 */
const titleHtml = (s, tag = 'h2', cls = 'a-title t2') => {
  const ls = text(s).split(/\r?\n/).map(hl);
  return `<${tag} class="${cls} w6-title">${ls.map((l, i) => (i === 0 ? l : `<span class="w6-em">${l}</span>`)).join('<br>')}</${tag}>`;
};
/** 머리: 라벨(있으면 영역 라벨 대신) + 제목 + 소개. 공통 머리 클래스(.sec-head)를 그대로 써서 머리배치·영역라벨과 맞물린다 */
const w6Head = (c, { intro = c.props.소개, title = c.props.제목, cls = '' } = {}) => {
  const label = isBlank(c.props.라벨) ? '' : `<p class="w6-label">${esc(c.props.라벨)}</p>`;
  if (isBlank(title) && !label) return '';
  return `<div class="sec-head w6-head${label ? ' has-label' : ''}${cls ? ` ${cls}` : ''}">${label}${isBlank(title) ? '' : titleHtml(title)}${isBlank(intro) ? '' : `<p class="a-text w6-intro">${lines(intro)}</p>`}</div>`;
};
const ICON = {
  phone: '<svg class="w6-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.5h2.6l1.4 4.1-2 1.4a12 12 0 0 0 6.4 6.4l1.4-2 4.1 1.4v2.6a2 2 0 0 1-2.2 2A17.5 17.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  chat: '<svg class="w6-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5c-4.7 0-8.5 2.9-8.5 6.6 0 2.3 1.5 4.4 3.8 5.6L6.5 20l3.9-2.4c.5.1 1 .1 1.6.1 4.7 0 8.5-2.9 8.5-6.6S16.7 4.5 12 4.5Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  pin: '<svg class="w6-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11Z" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>',
};
const HEAD_CSS = `/* W6 공통 머리: 라벨이 있으면 스타일 영역라벨(::before) 대신 쓴다 */
.w6-head.has-label::before { content: none; }
.w6-label { margin: 0 0 14px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); line-height: 1.4; text-transform: uppercase; color: var(--brand-text); }
.sec.head-side .w6-head .w6-label { grid-column: 1 / -1; margin-bottom: 14px; }
.w6-title { word-break: keep-all; }
.w6-title .w6-em { color: var(--accent); }
.w6-intro { margin: 1rem 0 0; color: var(--muted); max-width: 40em; }
.w6-ar { font-weight: 400; }
.w6-ic { width: 1.1em; height: 1.1em; flex: none; }`;

// ───────── 자주 묻는 질문 (새 블록) ─────────
const FAQ_SAMPLE = [
  { 질문: '처음 시작해도 수업을 따라갈 수 있나요?', 답: '첫 상담에서 지금 수준을 함께 확인하고, 그에 맞는 반과 진도로 시작합니다. 처음이어도 걱정하지 않으셔도 됩니다.' },
  { 질문: '수업은 어떻게 진행되나요?', 답: '소수 인원으로 개념 설명과 문제 풀이를 함께 진행하고, 수업이 끝나면 개인별로 부족한 부분을 짚어 드립니다.' },
  { 질문: '결석하면 보강을 받을 수 있나요?', 답: '미리 알려 주시면 다른 반 수업이나 따로 정한 시간에 보강을 받을 수 있습니다.' },
  { 질문: '상담은 어떻게 신청하나요?', 답: '전화나 카카오톡으로 편한 시간을 알려 주시면 상담 일정을 잡아 드립니다.' },
];
const faqItems = (p) => asList(p.항목)
  .map((x) => (typeof x === 'string' ? { 질문: x } : x ?? {}))
  .filter((x) => !isBlank(x.질문));
/** 아코디언 한 줄: <details>/<summary> 라서 JS 없이 키보드(Tab·Enter·Space)와 스크린리더로 열고 닫힌다 */
const faqRow = (x, open) => `<details class="faq-item"${open ? ' open' : ''}><summary><span class="faq-q">${esc(x.질문)}</span><span class="faq-pm" aria-hidden="true"></span></summary>${isBlank(x.답) ? '' : `<div class="faq-a">${lines(x.답)}</div>`}</details>`;
const faqList = (c) => {
  const first = Number(c.props.처음열기) === 1;
  return `<div class="faq-list">${faqItems(c.props).map((x, i) => faqRow(x, first && i === 0)).join('')}</div>`;
};
const faqNote = (c) => {
  const tel = c.academy.전화;
  const kakao = c.academy.카카오채널;
  const links = [
    isBlank(tel) ? '' : `<a href="${esc(telHref(tel))}">${ICON.phone}${esc(tel)}</a>`,
    isBlank(kakao) ? '' : `<a href="${esc(safeUrl(kakao))}" rel="noopener">${ICON.chat}카카오톡 문의${arrow(kakao)}</a>`,
  ].filter(Boolean);
  if (isBlank(c.props.안내) && !links.length) return '';
  return `<p class="faq-note">${isBlank(c.props.안내) ? '' : `<span>${esc(c.props.안내)}</span>`}${links.join('')}</p>`;
};
const faqCard = (x) => `<article class="faq-card"><span class="faq-bar" aria-hidden="true"></span><h3>${esc(x.질문)}</h3>${isBlank(x.답) ? '' : `<p>${lines(x.답)}</p>`}${isBlank(x.링크) ? '' : `<a class="faq-btn" href="${esc(safeUrl(x.링크))}">${esc(isBlank(x.버튼글자) ? '자세히 보기' : x.버튼글자)}${arrow(x.링크)}</a>`}</article>`;

const 자주묻는질문 = {
  type: '자주묻는질문', kind: 'section', slug: 'faq', label: '자주 묻는 질문',
  // 편집기 화면용 쉬운 이름·설명·그룹 (editor/block-info.js 에 없을 때 블록 정의 값을 쓴다)
  easyName: '자주 묻는 질문', desc: '질문을 누르면 답이 펼쳐지는 목록', group: '상담 받기',
  inputs: {
    라벨: { label: '제목 위 작은 영문 라벨 (예: Q&A)', type: 'text' },
    제목: { label: '섹션 제목 (줄바꿈하면 둘째 줄 강조)', type: 'text', default: '자주 묻는 질문' },
    소개: { label: '소개글(선택)', type: 'longtext' },
    항목: { label: '질문 목록 [{질문, 답, 링크, 버튼글자}] (링크·버튼글자는 모양 3 카드 버튼)', type: 'list', default: FAQ_SAMPLE },
    처음열기: { label: '첫 질문을 펼쳐 둘까요 (0 닫힘 / 1 펼침)', type: 'number', default: 0, options: [0, 1] },
    안내: { label: '아래 한 줄 안내 (모양 2, 전화·카톡 링크가 함께 붙는다)', type: 'text', default: '더 궁금한 점은 편하게 문의해 주세요.' },
  },
  emptyWhen: (p) => faqItems(p).length === 0,
  emptyReason: '질문이 하나도 없습니다 (props.항목이 비어 있음)',
  variants: [
    {
      id: 1, name: '왼쪽 제목 아코디언',
      html: (c) => c.wrap(`<div class="faq-side">${w6Head(c)}${faqList(c)}</div>`),
    },
    {
      id: 2, name: '가운데 좁은 아코디언',
      html: (c) => c.wrap(`<div class="faq-narrow">${w6Head(c)}${faqList(c)}${faqNote(c)}</div>`),
    },
    {
      id: 3, name: '질문 3카드',
      html: (c) => c.wrap(`${w6Head(c)}<div class="faq-cards">${faqItems(c.props).map(faqCard).join('')}</div>`),
    },
  ],
  css: `${HEAD_CSS}
/* 자주 묻는 질문 (W6) */
.sec-faq .faq-list { border-top: 1px solid var(--line); }
.sec-faq .faq-item { border-bottom: 1px solid var(--line); }
.sec-faq .faq-item summary { list-style: none; display: flex; align-items: center; justify-content: space-between; gap: 20px; min-height: 64px; padding: 18px 4px; cursor: pointer; font-weight: 700; font-size: 1.02rem; line-height: 1.5; color: var(--text); border-radius: 4px; }
.sec-faq .faq-item summary::-webkit-details-marker { display: none; }
.sec-faq .faq-item summary:hover .faq-q { color: var(--brand-text); }
.sec-faq .faq-item summary:focus-visible { outline: 2px solid var(--brand-text); outline-offset: 2px; }
.sec-faq .faq-pm { position: relative; flex: none; width: 14px; height: 14px; color: var(--muted); }
.sec-faq .faq-pm::before, .sec-faq .faq-pm::after { content: ''; position: absolute; left: 0; top: 50%; width: 14px; height: 1.5px; margin-top: -.75px; background: currentColor; transition: transform .2s ease; }
.sec-faq .faq-pm::after { transform: rotate(90deg); }
.sec-faq .faq-item[open] .faq-pm::after { transform: rotate(0deg); }
.sec-faq .faq-item[open] .faq-pm { color: var(--brand-text); }
.sec-faq .faq-a { padding: 0 40px 24px 4px; color: var(--muted); line-height: var(--leading); }
.sec-faq .faq-side { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 8fr); gap: clamp(32px, 6vw, 96px); align-items: start; }
.sec-faq .faq-side .sec-head { margin-bottom: 0; }
.sec-faq.v1 .w6-title .w6-em { font-style: italic; font-weight: 500; color: inherit; }
.sec-faq .faq-narrow { max-width: 720px; margin: 0 auto; }
.sec-faq .faq-narrow .sec-head { text-align: center; }
.sec-faq .faq-narrow .w6-intro { margin-left: auto; margin-right: auto; }
.sec-faq .faq-note { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 18px; margin: 24px 0 0; font-size: .94rem; color: var(--muted); }
.sec-faq .faq-note a { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; font-weight: 700; color: var(--text); text-decoration: none; }
.sec-faq .faq-note a:hover { color: var(--brand-text); }
.sec-faq .faq-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--card-gap); }
.sec-faq .faq-card { display: flex; flex-direction: column; align-items: flex-start; padding: 28px 26px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); }
.sec-faq .faq-bar { display: block; width: 24px; height: 2px; margin-bottom: 22px; background: var(--brand-text); }
.sec-faq .faq-card h3 { margin: 0 0 12px; font-size: clamp(18px, 1.6vw, 20px); line-height: 1.4; }
.sec-faq .faq-card p { margin: 0 0 22px; color: var(--muted); font-size: .94rem; line-height: var(--leading); display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
.sec-faq .faq-btn { margin-top: auto; display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 14px; border: 1px solid var(--line); border-radius: var(--btn-radius); font-size: .88rem; font-weight: 600; color: var(--text); text-decoration: none; transition: border-color .15s, color .15s; }
.sec-faq .faq-btn:hover { border-color: var(--brand-text); color: var(--brand-text); }
@media (max-width: 900px) {
  .sec-faq .faq-side { grid-template-columns: 1fr; gap: 28px; }
  .sec-faq .faq-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 640px) {
  .sec-faq .faq-cards { grid-template-columns: 1fr; }
  .sec-faq .faq-item summary { min-height: 56px; padding: 16px 2px; font-size: 1rem; }
  .sec-faq .faq-a { padding-right: 8px; }
}`,
};

// ───────── 상담신청 11: 어두운 큰 카드 안 2단(7:3), 왼쪽 상담 / 오른쪽 카톡 작은 카드 ─────────
function consult11(c) {
  const p = c.props;
  const phones = (p.전화 === undefined ? [c.academy.전화] : asList(p.전화)).map(text).filter((s) => !isBlank(s)).slice(0, 2);
  const kakao = isBlank(p.카톡링크) ? c.academy.카카오채널 : p.카톡링크;
  const pills = phones.map((t, i) => `<a class="cs11-pill${i ? ' line' : ''}" href="${esc(telHref(t))}">${ICON.phone}${esc(t)}</a>`).join('');
  const label = isBlank(p.라벨) ? '' : `<p class="w6-label">${esc(p.라벨)}</p>`;
  const kakaoCard = isBlank(kakao) ? '' : `<aside class="cs11-kakao"><span class="cs11-bubble">${ICON.chat}</span><p class="cs11-en">KAKAO TALK</p><h3>${esc(isBlank(p.카톡제목) ? '카카오톡 상담' : p.카톡제목)}</h3>${isBlank(p.카톡글) ? '' : `<p class="cs11-kt">${esc(p.카톡글)}</p>`}<a class="cs11-kbtn" href="${esc(safeUrl(kakao))}" rel="noopener">카카오톡으로 상담하기${arrow(kakao)}</a></aside>`;
  return c.wrap(`<div class="cs11-card${kakaoCard ? '' : ' solo'}"><div class="cs11-main">${label}${titleHtml(p.제목, 'h2', 'cs11-h')}${isBlank(p.글) ? '' : `<p class="cs11-text">${lines(p.글)}</p>`}${pills ? `<div class="cs11-pills">${pills}</div>` : ''}</div>${kakaoCard}</div>`, '', '', 'consult');
}
const CONSULT11_CSS = `/* 상담신청 11 (W6): 어두운 카드는 영역 바탕과 상관없이 어두운 판 변수로 그린다 */
.sec-consult.v11 { --kakao-bg: #fee500; --kakao-fg: #191919; }
.sec-consult.v11 .cs11-card { --text: var(--dark-text); --muted: var(--dark-muted); --brand-text: var(--dark-ink); --accent: var(--dark-accent); --line: color-mix(in srgb, var(--dark-text) 14%, transparent);
  position: relative; overflow: hidden; display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 3fr); gap: clamp(24px, 4vw, 56px); align-items: center;
  padding: clamp(32px, 5vw, 64px); border-radius: 16px; background: var(--dark-bg); color: var(--dark-text); border: 1px solid var(--line); box-shadow: var(--shadow); }
.sec-consult.v11 .cs11-card::before { content: ''; position: absolute; inset: auto -10% -60% 20%; height: 120%; background: radial-gradient(closest-side, color-mix(in srgb, var(--dark-ink) 22%, transparent), transparent); pointer-events: none; }
.sec-consult.v11 .cs11-card > * { position: relative; }
.sec.dark .sec-consult.v11 .cs11-card, .sec-consult.v11.dark .cs11-card { background: var(--dark-surface); }
.sec-consult.v11 .cs11-card.solo { grid-template-columns: 1fr; }
.sec-consult.v11 .cs11-h { margin: 0; font-size: var(--h-sec); font-weight: var(--h-weight); color: var(--text); }
.sec-consult.v11 .cs11-h .w6-em { color: var(--text); }
.sec-consult.v11 .cs11-text { margin: 18px 0 0; color: var(--muted); max-width: 36em; }
.sec-consult.v11 .cs11-pills { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 32px; }
.sec-consult.v11 .cs11-pill { display: inline-flex; align-items: center; gap: 8px; min-height: 48px; padding: 0 22px; border-radius: 999px; font-weight: 700; text-decoration: none; background: var(--dark-text); color: var(--dark-bg); border: 1px solid var(--dark-text); font-variant-numeric: tabular-nums; transition: filter .15s; }
.sec-consult.v11 .cs11-pill.line { background: transparent; color: var(--dark-text); border-color: color-mix(in srgb, var(--dark-text) 30%, transparent); }
.sec-consult.v11 .cs11-pill:hover { filter: brightness(.92); }
.sec-consult.v11 .cs11-kakao { padding: 26px 24px; border-radius: 12px; background: color-mix(in srgb, var(--dark-text) 5%, transparent); border: 1px solid var(--line); }
.sec-consult.v11 .cs11-bubble { display: inline-flex; color: var(--kakao-bg); font-size: 1.5rem; }
.sec-consult.v11 .cs11-en { margin: 14px 0 6px; font-size: 11px; font-weight: 700; letter-spacing: var(--label-tracking); color: var(--muted); }
.sec-consult.v11 .cs11-kakao h3 { margin: 0; font-size: 1.1rem; color: var(--text); }
.sec-consult.v11 .cs11-kt { margin: 8px 0 0; font-size: .9rem; color: var(--muted); line-height: 1.6; }
.sec-consult.v11 .cs11-kbtn { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; margin-top: 18px; padding: 0 16px; border-radius: 999px; background: var(--kakao-bg); color: var(--kakao-fg); font-size: .88rem; font-weight: 700; text-decoration: none; transition: filter .15s; }
.sec-consult.v11 .cs11-kbtn:hover { filter: brightness(.95); }
@media (max-width: 860px) { .sec-consult.v11 .cs11-card { grid-template-columns: 1fr; } }
@media (max-width: 640px) {
  .sec-consult.v11 .cs11-card { padding: 32px 22px; }
  .sec-consult.v11 .cs11-pill { flex: 1 1 100%; justify-content: center; }
}`;

// ───────── 상담신청 8 고침: 바탕 톤(공통 prop 바탕), 버튼2 가 있으면 왼쪽 큰 제목 / 오른쪽 버튼 세로 ─────────
const consult8Orig = 상담신청.variants.find((v) => v.id === 8).html;
function consult8(c) {
  const p = c.props;
  if (isBlank(p.버튼2글자)) return consult8Orig(c);
  const tel = c.academy.전화;
  const kakao = c.academy.카카오채널;
  const first = !isBlank(tel)
    ? `<a class="a-btn fill" href="${esc(telHref(tel))}">${ICON.phone}전화 ${esc(tel)}</a>`
    : isBlank(kakao) ? '' : `<a class="a-btn fill kakao" href="${esc(safeUrl(kakao))}" rel="noopener">카카오톡 상담${arrow(kakao)}</a>`;
  const link2 = p.버튼2링크 || '#consult-form';
  const second = `<a class="a-btn line" href="${esc(safeUrl(link2))}">${esc(p.버튼2글자)}${arrow(link2)}</a>`;
  return c.wrap(`<div class="cs-copy">${titleHtml(p.제목, 'h2', 'cs8-h')}${isBlank(p.글) ? '' : `<span>${lines(p.글)}</span>`}</div><div class="cs-btns cs8-stack">${first}${second}</div>`, 'cs8-wide', '', 'consult');
}
const CONSULT8_CSS = `/* 상담신청 8 고침 (W6). 바탕을 고르면(tone-*/dark) 고정 색 대신 그 바탕의 글자 색을 쓴다 */
.sec-consult.v8:is(.tone-white, .tone-cream, .tone-brand, .dark) { color: var(--muted); }
.sec-consult.v8:is(.tone-white, .tone-cream, .tone-brand, .dark) .cs-copy strong { color: var(--text); }
.sec-consult.v8.tone-white, .sec-consult.v8.tone-cream { border-block: 1px solid var(--line); }
.sec-consult.v8.cs8-wide { padding-block: clamp(64px, 8vw, 104px); }
.sec-consult.v8.cs8-wide .sec-inner { align-items: center; gap: 32px 64px; }
.sec-consult.v8.cs8-wide .cs-copy { flex: 1 1 420px; gap: 14px; }
.sec-consult.v8 .cs8-h { margin: 0; font-size: var(--h-sec); font-weight: var(--h-weight); color: #fff; }
.sec-consult.v8:is(.tone-white, .tone-cream, .tone-brand, .dark) .cs8-h { color: var(--text); }
.sec-consult.v8 .cs8-h .w6-em { color: inherit; opacity: .92; }
.sec-consult.v8 .cs8-stack { flex: 0 1 300px; flex-direction: column; align-items: stretch; gap: 10px; }
.sec-consult.v8 .cs8-stack .a-btn { justify-content: center; width: 100%; }
.sec-consult.v8:not(:is(.tone-white, .tone-cream, .tone-brand, .dark)) .cs8-stack .a-btn.line { color: #fff; border-color: rgba(255,255,255,.5); }
.sec-consult.v8.tone-brand .cs8-stack .a-btn.line { color: var(--text); border-color: color-mix(in srgb, var(--text) 45%, transparent); }
@media (max-width: 640px) { .sec-consult.v8 .cs8-stack { flex: 1 1 100%; } }`;

// ───────── 상담폼 5 고침: 칸배치 2열 → 한 줄 2칸 격자, 긴 칸(문의)·버튼은 폭 가득 ─────────
const form5Orig = 상담폼.variants.find((v) => v.id === 5).html;
function form5(c) {
  const html = form5Orig(c);
  if (c.props.칸배치 !== '2열') return html;
  // 원래 모양을 그대로 그린 뒤 클래스만 더한다(입력칸·접수 처리 코드를 한 곳에 두려고)
  return html.replace('class="sec sec-form v5', 'class="sec sec-form v5 fm5-2col').replace('class="fm fm-row fm-label"', 'class="fm fm-row fm-label fm-2col"');
}
const FORM5_CSS = `/* 상담폼 5 칸배치 2열 (W6) */
.sec-form.fm5-2col .sec-inner { max-width: min(var(--width), 760px); }
.sec-form .fm-2col { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 16px; padding: clamp(24px, 4vw, 40px); background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); }
.sec-form .fm-2col .fm-area, .sec-form .fm-2col button { grid-column: 1 / -1; }
.sec-form .fm-2col .fm-f { gap: 8px; }
.sec-form .fm-2col input, .sec-form .fm-2col select { min-height: 48px; }
.sec-form .fm-2col input, .sec-form .fm-2col select, .sec-form .fm-2col textarea { border-radius: var(--btn-radius); background: var(--surface); color: var(--text); }
.sec-form .fm-2col input:focus-visible, .sec-form .fm-2col select:focus-visible, .sec-form .fm-2col textarea:focus-visible { outline: 2px solid var(--brand-text); outline-offset: 1px; }
.sec-form .fm-2col button { width: 100%; margin-top: 6px; }
@media (max-width: 640px) { .sec-form .fm-2col { grid-template-columns: 1fr; } }`;

// ───────── 지도 2 고침: 배치 제목왼쪽 → 왼쪽 라벨 + 큰 제목 / 오른쪽 지도 + 아래 주소 카드 ─────────
const map2Orig = 지도.variants.find((v) => v.id === 2).html;
function map2(c) {
  const p = c.props;
  if (p.배치 !== '제목왼쪽') return map2Orig(c);
  const a = c.academy;
  const link = isBlank(p.지도링크) ? mapLink(a.주소) : p.지도링크;
  const map = isBlank(p.지도그림)
    ? `<a class="mp2-map" href="${esc(safeUrl(link))}" rel="noopener" aria-label="지도에서 위치 보기"><span class="mp2-grid" aria-hidden="true"></span><span class="mp2-pin">${ICON.pin}</span></a>`
    : `<a class="mp2-map" href="${esc(safeUrl(link))}" rel="noopener"><img src="${esc(safeUrl(p.지도그림))}" alt="약도" loading="lazy"></a>`;
  const card = `<div class="mp2-card"><span class="mp2-ic">${ICON.pin}</span><div class="mp2-body">${isBlank(a.이름) ? '' : `<p class="mp2-name">${esc(a.이름)}</p>`}${isBlank(a.주소) ? '' : `<p class="mp2-addr">${esc(a.주소)}</p>`}${isBlank(p.교통) ? '' : `<p class="mp2-badge">${esc(p.교통)}</p>`}<p class="mp2-meta">${[isBlank(a.전화) ? '' : `<a href="${esc(telHref(a.전화))}">${esc(a.전화)}</a>`, isBlank(a.운영시간) ? '' : `<span>${esc(a.운영시간)}</span>`].filter(Boolean).join('')}</p><a class="mp2-link" href="${esc(safeUrl(link))}" rel="noopener">지도에서 보기${arrow(link)}</a></div></div>`;
  return c.wrap(`<div class="mp2-side">${w6Head(c)}<div class="mp2-right">${map}${card}</div></div>`, 'mp2-left');
}
const MAP2_CSS = `/* 지도 2 배치 제목왼쪽 (W6) */
.sec-map .mp2-side { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: clamp(32px, 6vw, 96px); align-items: start; }
.sec-map .mp2-side .sec-head { margin-bottom: 0; }
.sec-map .mp2-right { display: grid; gap: 16px; }
.sec-map .mp2-map { position: relative; display: block; aspect-ratio: 16 / 9; overflow: hidden; border-radius: var(--radius); border: var(--card-line); background: var(--brand-soft); }
.sec-map .mp2-map img { width: 100%; height: 100%; object-fit: cover; }
.sec-map .mp2-grid { position: absolute; inset: 0; opacity: .55; background-image: linear-gradient(var(--surface) 2px, transparent 2px), linear-gradient(90deg, var(--surface) 2px, transparent 2px), linear-gradient(35deg, transparent 46%, var(--surface) 46%, var(--surface) 54%, transparent 54%); background-size: 64px 64px, 64px 64px, 100% 100%; }
.sec-map .mp2-pin { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -60%); display: inline-flex; padding: 10px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); font-size: 1.4rem; box-shadow: var(--shadow); }
.sec-map .mp2-card { display: flex; gap: 14px; padding: 24px 26px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); }
.sec-map .mp2-ic { display: inline-flex; color: var(--brand-text); font-size: 1.2rem; padding-top: 2px; }
.sec-map .mp2-body { min-width: 0; }
.sec-map .mp2-body p { margin: 0; }
.sec-map .mp2-name { font-size: .85rem; color: var(--muted); }
.sec-map .mp2-addr { margin-top: 4px !important; font-size: clamp(18px, 1.7vw, 20px); font-weight: 700; line-height: 1.4; color: var(--text); word-break: keep-all; }
.sec-map .mp2-badge { display: inline-block; margin-top: 12px !important; padding: 4px 12px; border-radius: 999px; background: var(--brand-soft); color: var(--brand-text); font-size: .82rem; font-weight: 600; }
.sec-map .mp2-meta { display: flex; flex-wrap: wrap; gap: 4px 16px; margin-top: 12px !important; font-size: .9rem; color: var(--muted); }
.sec-map .mp2-meta a { color: var(--text); text-decoration: none; font-weight: 600; }
.sec-map .mp2-meta:empty { display: none; }
.sec-map .mp2-link { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; margin-top: 6px; font-size: .9rem; font-weight: 700; color: var(--brand-text); text-decoration: none; }
.sec-map .mp2-link:hover { text-decoration: underline; }
@media (max-width: 860px) { .sec-map .mp2-side { grid-template-columns: 1fr; gap: 28px; } }
@media (max-width: 640px) { .sec-map .mp2-card { padding: 20px; } .sec-map .mp2-map { aspect-ratio: 4 / 3; } }`;

export default {
  blocks: [자주묻는질문],
  shapes: [
    { type: '상담신청', variants: [{ id: 11, name: '상담 카드 + 카톡 카드', html: consult11 }], css: `${HEAD_CSS}\n${CONSULT11_CSS}` },
    { type: '상담신청', variants: [{ id: 8, replace: true, name: '어두운 바탕 한 줄', html: consult8 }], css: CONSULT8_CSS },
    { type: '상담폼', variants: [{ id: 5, replace: true, name: '흰 바탕 · 라벨 위', html: form5 }], css: FORM5_CSS },
    { type: '지도', variants: [{ id: 2, replace: true, name: '지도+글 두 칸', html: map2 }], css: `${HEAD_CSS}\n${MAP2_CSS}` },
  ],
};
