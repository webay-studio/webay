// W3 특장점·소개 (docs/plans/top10-designs-spec.md 3장). 이 파일은 이 몫 작업자만 고친다.
// 할 일: 특장점 블록(1~5), 학원소개 3·8 수정
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// 근거 캡처(구조·비율·여백만 따름, 문구·사진·로고는 쓰지 않음):
//   특장점 1 sheets/43c5d9d55dda (FOCUS / 01 카드)   특장점 2 sheets/43c5d9d55dda 학습관리, sheets/c096ea139edc
//   특장점 3 sheets/0b7ceee41d89 학습 시스템        특장점 4 sheets/5e64c6a07d48, sheets/b2f30bf8d675
//   특장점 5 조합 4(윗선 3칸)                       학원소개 3·8 sheets/56d7f4a19255
import { esc, safeUrl, isBlank, isPlainObject } from '../../util.js';
import { list, str, head, photos, img } from '../parts.js';
import { paramVariant } from '../variants.js';
import { ph } from '../extra.js';
import { 학원소개 } from '../info.js';
import { LABEL_EN } from '../../style.js';

// 스타일 '영역라벨'의 영문 이름. style.js 는 다른 몫과 같이 쓰는 파일이라 없을 때만 여기서 더한다.
if (!('특장점' in LABEL_EN)) LABEL_EN.특장점 = 'FEATURES';

// ───────── 공용 조각 ─────────
const two = (i) => String(i + 1).padStart(2, '0');
/** 제목 글: *낱말* 은 강조색, \n 뒤 둘째 줄은 강조색(보조색 → 없으면 대표색 글자) */
const em = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
const titleHtml = (t) => {
  const [first, ...rest] = str(t).split(/\r?\n/);
  return `${em(first)}${rest.length ? `<br><span class="ln2">${rest.map(em).join('<br>')}</span>` : ''}`;
};
/** 섹션 머리: 라벨(선택) + 제목(둘째 줄 강조) + 소개. 라벨을 직접 쓰면 스타일 '영역라벨'의 자동 라벨 대신 쓴다. */
const featHead = (c) => {
  const p = c.props;
  if (isBlank(p.제목) && isBlank(p.소개) && isBlank(p.라벨)) return '';
  const lab = isBlank(p.라벨) ? '' : `<p class="tt-label">${esc(p.라벨)}</p>`;
  return `<div class="sec-head${lab ? ' has-label' : ''}">${lab}${isBlank(p.제목) ? '' : `<h2 class="a-title t2">${titleHtml(p.제목)}</h2>`}${isBlank(p.소개) ? '' : c.atom('본문', 1, { 글: p.소개 })}</div>`;
};

// 선 아이콘(24px, currentColor). 항목.아이콘 이 이 이름이면 그림, 아니면 글자(이모지 등) 그대로.
const ICONS = {
  과녁: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  설계: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  책: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5"/>',
  그래프: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
  체크: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.2l2.4 2.4 4.6-4.9"/>',
  사람: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.3"/><path d="M15.5 14.2A4.5 4.5 0 0 1 20.5 19"/>',
  시계: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  반복: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5"/><path d="M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5"/><path d="M4 20v-4.5h4.5"/>',
  별: '<path d="M12 3.8l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z"/>',
  말: '<path d="M4 5h16v11H9l-5 4V5z"/>',
};
const icon = (name) => {
  if (isBlank(name)) return '';
  const d = ICONS[str(name)];
  return d ? `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>` : esc(name);
};
const PHOTO_ICON = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="M21 16l-5.2-5.2L6 19"/></svg>';
const CHECK = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';
const CHEVRON = '<svg viewBox="0 0 32 20" width="32" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4l12 9 12-9"/><path d="M4 10l12 9 12-9" opacity=".45"/></svg>';
const checks = (arr, cls = 'ft-checks') => {
  const xs = list(arr).filter((s) => !isBlank(s));
  return xs.length ? `<ul class="${cls}">${xs.map((s) => `<li>${CHECK}<span>${esc(s)}</span></li>`).join('')}</ul>` : '';
};
const para = (s, cls = '') => (isBlank(s) ? '' : `<p${cls ? ` class="${cls}"` : ''}>${esc(s).replace(/\r?\n/g, '<br>')}</p>`);

// ───────── 특장점 ─────────
// 항목: {라벨, 제목, 글, 아이콘, 목록[], 사진, 카드: {라벨, 글}}
//   라벨: 1번은 'FOCUS / 01' 의 앞부분, 3번은 영문 라벨 열, 4번은 말풍선 질문
//   카드: 4번에서 사진이 없을 때 반대편 어두운 강조 카드
// 학원.json 에 특장점 항목이 없어서, 비어 있으면 아래 예시를 보여 준다(학원 이름·실제 문구 아님).
const EXAMPLE = [
  { 라벨: 'DIAGNOSE', 아이콘: '과녁', 제목: '출발점부터 정확하게', 글: '첫 수업 전에 지금 실력과 약한 단원을 함께 확인하고, 어디서부터 시작할지 정합니다.', 목록: ['단원별 진단 평가', '학습 습관 상담', '목표 함께 정하기'], 카드: { 라벨: 'STEP 01', 글: '지금 위치를 알아야\n가야 할 길이 보입니다.' } },
  { 라벨: 'DESIGN', 아이콘: '설계', 제목: '나에게 맞춘 학습 설계', 글: '진도와 목표에 맞춰 수업·과제·복습 계획을 한 사람씩 따로 세웁니다.', 목록: ['개인별 주간 계획표', '수준별 과제 배정', '월 1회 계획 점검'], 카드: { 라벨: 'STEP 02', 글: '같은 반이어도\n계획은 모두 다릅니다.' } },
  { 라벨: 'FEEDBACK', 아이콘: '반복', 제목: '끝까지 확인하는 관리', 글: '틀린 문제는 다시 풀어 확인하고, 결과는 매달 보호자께 알려 드립니다.', 목록: ['오답 다시 풀기', '주간 확인 테스트', '월간 학습 보고서'], 카드: { 라벨: 'STEP 03', 글: '배운 것이 내 것이 될 때까지\n함께 확인합니다.' } },
];
const items = (p) => list(p.항목).filter((it) => isPlainObject(it) && !(isBlank(it.제목) && isBlank(it.글)));

const featCard = (it, i) => `<article class="ft-card"><p class="ft-lab">${esc(isBlank(it.라벨) ? 'POINT' : it.라벨)} / ${two(i)}</p>${isBlank(it.아이콘) ? '' : `<span class="ft-ic">${icon(it.아이콘)}</span>`}<h3>${esc(it.제목)}</h3>${para(it.글)}</article>`;

const featRow = (it, i) => `<li><span class="ft-no">${two(i)}</span><div><h3>${esc(it.제목)}</h3>${para(it.글)}</div></li>`;

const sysRow = (it, i) => `<li><span class="ft-sharp">#${i + 1}</span><span class="ft-ic">${icon(isBlank(it.아이콘) ? '체크' : it.아이콘)}</span><span class="ft-en">${esc(it.라벨)}</span><h3>${esc(it.제목)}</h3>${para(it.글)}</li>`;

const sideLink = (p) => (isBlank(p.링크) ? '' : `<p class="ft-link"><a href="${esc(safeUrl(p.링크))}">${esc(isBlank(p.링크글자) ? '자세히 보기' : p.링크글자)}<span aria-hidden="true"> →</span></a></p>`);

// 사진 → (빈사진 '사진자리'면) 학원.사진 중 i번째(돌려 씀) → 중립 사진 자리 → 강조 카드 → (좌우 배치일 때만) 제목으로 만든 카드.
// 가운데 정렬은 카드가 없으면 그리지 않는다.
// 빈사진 기본값: 좌우 배치 = '사진자리'(연한 바탕 + 아이콘), 가운데 정렬 = '강조카드'(어두운 카드, 지금 모양 그대로).
const zigHole = (it) => `<div class="ft-vis"><div class="ft-phold" role="img" aria-label="사진 자리">${ICONS[str(it.아이콘)] ? icon(it.아이콘) : PHOTO_ICON}<span>사진</span></div></div>`;
const zigVisual = (it, i, center, hole, shared = []) => {
  const pic = photos(it.사진)[0] ?? (hole && shared.length ? shared[i % shared.length] : undefined);
  if (pic) return `<div class="ft-vis">${img(pic, 'ft-photo')}</div>`;
  if (hole) return zigHole(it);
  const card = isPlainObject(it.카드) ? it.카드 : {};
  if (center && isBlank(card.글)) return '';
  const text = isBlank(card.글) ? it.제목 : card.글;
  return `<div class="ft-vis"><div class="ft-dcard"><p class="ft-dlab">${esc(isBlank(card.라벨) ? `POINT ${two(i)}` : card.라벨)}</p>${para(text, 'ft-dtext')}</div></div>`;
};
const zigRow = (it, i, bubble, center, hole, shared) => {
  const mark = bubble
    ? `<p class="ft-big">${two(i)}<i aria-hidden="true"></i></p>${isBlank(it.라벨) ? '' : `<p class="ft-bubble">${esc(it.라벨)}</p>`}`
    : `<span class="ft-badge">${two(i)}</span>`;
  return `<li class="ft-zrow"><div class="ft-txt">${mark}<h3>${titleHtml(it.제목)}</h3>${para(it.글)}${checks(it.목록)}</div>${zigVisual(it, i, center, hole, shared)}</li>`;
};

const featLine = (it, i) => `<article class="ft-col"><p class="ft-no">${two(i)}</p><h3>${esc(it.제목)}</h3>${para(it.글)}</article>`;

const 특장점 = {
  type: '특장점', kind: 'section', slug: 'feat', label: '특장점',
  easyName: '우리 학원 특장점', group: '학원 알리기', desc: '다른 학원과 다른 점을 번호·카드·줄 목록으로',
  inputs: {
    라벨: { label: '라벨(제목 위 작은 영문, 선택)', type: 'text' },
    제목: { label: '섹션 제목 (줄바꿈하면 둘째 줄 강조)', type: 'text', default: '공부하는 방식이\n결과를 바꿉니다' },
    소개: { label: '소개글(선택)', type: 'longtext' },
    항목: { label: '특장점 목록 [{라벨, 제목, 글, 아이콘, 목록[], 사진, 카드{라벨, 글}}]', type: 'list', default: EXAMPLE },
    링크글자: { label: '모양 2 왼쪽 링크 글자', type: 'text' },
    링크: { label: '모양 2 왼쪽 링크 주소', type: 'link' },
    라벨모양: { label: '모양 4 번호 표시', type: 'text', options: ['배지', '말풍선'], default: '배지' },
    정렬: { label: '모양 4 정렬 (가운데면 한 줄로 쌓기)', type: 'text', options: ['왼쪽', '가운데'], default: '왼쪽' },
    빈사진: { label: '모양 4 사진이 없을 때 (비우면 왼쪽 정렬 = 사진자리, 가운데 = 강조카드)', type: 'text', options: ['사진자리', '강조카드'] },
  },
  emptyWhen: (p) => items(p).length === 0,
  emptyReason: '특장점 "항목"이 비어 있습니다',
  variants: [
    { id: 1, name: '라벨 3카드',
      html: (c) => { const xs = items(c.props); return c.wrap(`${featHead(c)}<div class="ft-cards n${Math.min(xs.length, 4)}">${xs.map(featCard).join('')}</div>`); } },
    { id: 2, name: '왼쪽 제목 · 번호 리스트',
      html: (c) => c.wrap(`<div class="ft-split"><div class="ft-side">${featHead(c)}${sideLink(c.props)}</div><ol class="ft-rows">${items(c.props).map(featRow).join('')}</ol></div>`) },
    { id: 3, name: '표형 시스템 리스트',
      // 기본 바탕은 '어두움'. props.바탕 을 고르면 그 바탕을 따른다.
      html: (c) => c.wrap(`${featHead(c)}<ol class="ft-sys">${items(c.props).map(sysRow).join('')}</ol>`, isBlank(c.props.바탕) ? 'dark' : '') },
    { id: 4, name: '지그재그 번호 블록',
      html: (c) => {
        const center = c.props.정렬 === '가운데';
        const bubble = c.props.라벨모양 === '말풍선';
        const hole = (c.props.빈사진 ?? (center ? '강조카드' : '사진자리')) === '사진자리';
        const shared = photos(c.academy?.사진); // 항목 사진이 비면 학원 사진으로 채워 빈 사진 칸이 안 보이게
        const rows = items(c.props).map((it, i) => zigRow(it, i, bubble, center, hole, shared));
        return c.wrap(`${featHead(c)}<ol class="ft-zig">${center ? rows.join(`<li class="ft-chev" aria-hidden="true">${CHEVRON}</li>`) : rows.join('')}</ol>`, center ? 'ft-center' : '');
      } },
    { id: 5, name: '윗선 3칸',
      html: (c) => { const xs = items(c.props); return c.wrap(`${featHead(c)}<div class="ft-lines n${Math.min(xs.length, 4)}">${xs.map(featLine).join('')}</div>`); } },
  ],
  css: `.sec-feat .sec-head.has-label::before { display: none; }
@media (min-width: 768px) { .sec.head-side .sec-head > .tt-label { grid-column: 1 / -1; } }
.sec-feat .tt-label, .sec-about .tt-label { margin: 0 0 14px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); line-height: 1.4; color: var(--brand-text); text-transform: uppercase; }
.sec-feat .a-title .ln2, .sec-feat .ft-zig h3 .ln2 { color: var(--accent); }
.sec-feat h3 { margin: 0; }
.sec-feat p { margin: 0; }
.sec-feat .ft-card p:not(.ft-lab), .sec-feat .ft-rows p, .sec-feat .ft-sys p, .sec-feat .ft-col p:not(.ft-no), .sec-feat .ft-txt > p:not(.ft-big):not(.ft-bubble) { color: var(--muted); }
/* 1 라벨 3카드 */
.sec-feat .ft-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--card-gap); }
.sec-feat .ft-cards.n4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.sec-feat .ft-cards.n2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.sec-feat .ft-cards.n1 { grid-template-columns: minmax(0, 1fr); }
.sec-feat .ft-card { background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 28px 28px 32px; transition: transform .25s ease, box-shadow .25s ease; }
.sec-feat .ft-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-hover); }
.sec-feat .ft-lab { font-size: 12px; font-weight: 700; letter-spacing: var(--label-tracking); text-transform: uppercase; color: var(--brand-text); }
.sec-feat .ft-ic { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 32px; height: 32px; border-radius: 8px; background: var(--brand-soft); color: var(--brand-text); font-size: 16px; line-height: 1; }
.sec-feat .ft-card .ft-ic { margin-top: 20px; }
.sec-feat .ft-card h3 { margin-top: 20px; font-size: var(--h-card); }
.sec-feat .ft-card h3 + p { margin-top: 10px; }
/* 2 왼쪽 제목 · 번호 리스트 */
.sec-feat .ft-split { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 6fr); gap: clamp(32px, 6vw, 88px); align-items: start; }
.sec.sec-feat.v2 .sec-head { display: block; margin-bottom: 0; }
.sec-feat .ft-link { margin-top: 28px; }
.sec-feat .ft-link a { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; font-weight: 600; color: var(--brand-text); text-decoration: none; }
.sec-feat .ft-link a:hover { text-decoration: underline; }
.sec-feat .ft-rows { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--line); }
.sec-feat .ft-rows li { display: grid; grid-template-columns: 56px minmax(0, 1fr); gap: 12px; padding: 28px 4px; border-bottom: 1px solid var(--line); }
.sec-feat .ft-rows .ft-no { font-weight: 700; color: var(--brand-text); font-variant-numeric: tabular-nums; line-height: 1.6; }
.sec-feat .ft-rows h3 { font-size: 1.125rem; font-weight: 700; }
.sec-feat .ft-rows h3 + p { margin-top: 6px; }
/* 3 표형 시스템 리스트 (기본 어두움) */
@media (min-width: 768px) {
  .sec.sec-feat.v3 .sec-head { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); column-gap: clamp(32px, 5vw, 80px); align-items: start; }
  .sec.sec-feat.v3 .sec-head > :not(.tt-label) { grid-column: 2; }
  .sec.sec-feat.v3 .sec-head > .tt-label, .sec.sec-feat.v3 .sec-head::before { grid-column: 1; grid-row: 1 / span 2; }
}
.alt-bg .sec.sec-feat.v3.dark { background-color: var(--dark-bg); }
.sec-feat .ft-sys { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--line); }
.sec-feat .ft-sys li { display: grid; grid-template-columns: 40px 36px minmax(88px, 1.1fr) minmax(0, 1.6fr) minmax(0, 3fr); gap: 16px; align-items: center; padding: 24px 0; border-bottom: 1px solid var(--line); }
.sec-feat .ft-sys .ft-sharp { font-size: 12px; color: var(--muted); font-variant-numeric: tabular-nums; }
.sec-feat .ft-sys .ft-ic { background: transparent; color: var(--brand-text); }
.sec-feat .ft-sys .ft-en { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
.sec-feat .ft-sys h3 { font-size: 1.0625rem; font-weight: 700; }
.sec-feat .ft-sys p { font-size: .9375rem; }
/* 4 지그재그 번호 블록 */
.sec-feat .ft-zig { list-style: none; margin: 0; padding: 0; display: grid; gap: clamp(56px, 8vw, 104px); }
.sec-feat .ft-zrow { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(32px, 6vw, 80px); align-items: center; }
.sec-feat .ft-zrow:nth-child(even) .ft-txt { order: 2; }
.sec-feat .ft-badge { display: inline-flex; align-items: center; justify-content: center; min-width: 40px; height: 26px; padding: 0 10px; border-radius: 99px; background: var(--brand); color: var(--brand-contrast); font-size: 13px; font-weight: 700; font-variant-numeric: tabular-nums; }
.sec-feat .ft-big { font-size: clamp(40px, 5vw, 56px); font-weight: 800; line-height: 1; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }
.sec-feat .ft-big i { display: inline-block; width: .2em; height: .2em; margin-left: .06em; border-radius: 50%; background: var(--accent); }
.sec-feat .ft-bubble { display: inline-block; position: relative; margin-top: 18px !important; padding: 8px 16px; border-radius: 10px; background: var(--dark-bg); color: var(--dark-text); font-weight: 700; }
.sec-feat .ft-bubble::after { content: ''; position: absolute; left: 20px; bottom: -6px; width: 12px; height: 12px; background: inherit; transform: rotate(45deg); }
.sec-feat .ft-txt h3 { margin-top: 20px; font-size: clamp(24px, 2.6vw, 32px); font-weight: var(--h-weight); }
.sec-feat .ft-txt h3 + p { margin-top: 16px; }
.sec-feat .ft-checks { list-style: none; margin: 20px 0 0; padding: 0; display: grid; gap: 10px; }
.sec-feat .ft-checks li { display: flex; gap: 8px; align-items: flex-start; }
.sec-feat .ft-checks svg { flex: none; margin-top: .3em; color: var(--brand-text); }
.sec-feat .ft-photo { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius); }
.sec-feat .ft-dcard { display: flex; flex-direction: column; justify-content: flex-end; min-height: 240px; aspect-ratio: 4 / 3; padding: clamp(24px, 4vw, 40px); border-radius: var(--radius); background: var(--dark-bg); color: var(--dark-text); box-shadow: var(--shadow); }
.sec-feat .ft-phold { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; aspect-ratio: 4 / 3; border-radius: var(--radius); background: color-mix(in srgb, var(--brand) 5%, #ffffff); border: var(--card-line); color: var(--muted); font-size: .85rem; letter-spacing: var(--label-tracking); }
.sec-feat .ft-phold svg { width: 32px; height: 32px; color: var(--brand-text); opacity: .7; }
.sec-feat.dark .ft-phold { background: var(--dark-surface); }
.sec-feat.dark .ft-dcard { background: var(--dark-surface); border: 1px solid var(--line); }
.sec-feat .ft-dlab { font-size: 12px; font-weight: 700; letter-spacing: var(--label-tracking); color: var(--dark-muted); }
.sec-feat .ft-dtext { margin-top: 12px !important; font-size: clamp(20px, 2.2vw, 26px); font-weight: 700; line-height: 1.4; letter-spacing: -0.02em; color: var(--dark-text) !important; }
.sec-feat.ft-center .sec-head { text-align: center; }
.sec-feat.ft-center .ft-zig { gap: 28px; }
.sec-feat.ft-center .ft-zrow { grid-template-columns: minmax(0, 1fr); max-width: 640px; margin: 0 auto; text-align: center; gap: 28px; }
.sec-feat.ft-center .ft-zrow:nth-child(even) .ft-txt { order: 0; }
.sec-feat.ft-center .ft-checks { justify-items: center; }
.sec-feat.ft-center .ft-bubble::after { left: calc(50% - 6px); }
.sec-feat .ft-chev { display: flex; justify-content: center; color: var(--muted); }
/* 5 윗선 3칸 */
.sec-feat .ft-lines { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(24px, 4vw, 48px); }
.sec-feat .ft-lines.n4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.sec-feat .ft-lines.n2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.sec-feat .ft-lines.n1 { grid-template-columns: minmax(0, 1fr); }
.sec-feat .ft-col { border-top: 2px solid var(--brand); padding-top: 24px; }
.sec-feat .ft-col .ft-no { font-size: 14px; font-weight: 700; color: var(--brand-text); font-variant-numeric: tabular-nums; }
.sec-feat .ft-col h3 { margin-top: 12px; font-size: var(--h-card); font-weight: var(--h-weight); }
.sec-feat .ft-col h3 + p { margin-top: 10px; }
/* 좁은 화면 */
@media (max-width: 960px) {
  .sec-feat .ft-cards.n4, .sec-feat .ft-lines.n4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-feat .ft-sys li { grid-template-columns: 32px 36px minmax(0, 1fr); row-gap: 6px; }
  .sec-feat .ft-sys h3 { grid-column: 3; }
  .sec-feat .ft-sys p { grid-column: 3; }
}
@media (max-width: 767px) {
  .sec-feat .ft-split { grid-template-columns: minmax(0, 1fr); gap: 32px; }
  .sec-feat .ft-zrow { grid-template-columns: minmax(0, 1fr); gap: 24px; }
  .sec-feat .ft-zrow:nth-child(even) .ft-txt { order: 0; }
}
@media (max-width: 640px) {
  .sec-feat .ft-cards, .sec-feat .ft-cards.n2, .sec-feat .ft-cards.n4, .sec-feat .ft-lines, .sec-feat .ft-lines.n2, .sec-feat .ft-lines.n4 { grid-template-columns: minmax(0, 1fr); }
  .sec-feat .ft-card { padding: 24px; }
  .sec-feat .ft-rows li { grid-template-columns: 40px minmax(0, 1fr); padding: 22px 0; }
  .sec-feat .ft-sys li { grid-template-columns: 28px 32px minmax(0, 1fr); gap: 10px; padding: 20px 0; }
  .sec-feat .ft-dcard { min-height: 200px; }
}`,
};

// ───────── 학원소개 3·8 수정 ─────────
// 새 입력(숫자모양·기호·라벨)을 학원소개 입력 목록에 더한다. 값이 없으면 지금 모양 그대로 그린다.
// (shapes 는 입력을 더할 수 없어서 여기서 원래 정의의 inputs 에 없는 키만 더한다.)
const ABOUT_INPUTS = {
  라벨: { label: '라벨(제목 위 작은 영문, 선택. 모양 3 작게·모양 8)', type: 'text' },
  숫자모양: { label: '모양 3 숫자 모양', type: 'text', options: ['크게', '작게'] },
  기호: { label: '모양 8 줄 앞 기호', type: 'text', options: ['+', '체크'] },
};
for (const [k, v] of Object.entries(ABOUT_INPUTS)) if (!(k in 학원소개.inputs)) 학원소개.inputs[k] = v;

const nums = (c) => list(c.props.숫자).filter((n) => isPlainObject(n) && !isBlank(n.숫자));
const body = (c) => (isBlank(c.props.본문) ? '' : c.atom('본문', 1, { 글: c.props.본문 }));
const aboutLabel = (c) => (isBlank(c.props.라벨) ? '' : `<p class="tt-label">${esc(c.props.라벨)}</p>`);

// 3 원래 모양 (info.js 와 같은 HTML)
const about3Big = (c) => c.wrap(`${head(c)}${body(c)}<div class="ab-nums">${nums(c).map((n) => `<div><b>${esc(n.숫자)}</b><span>${esc(n.제목)}</span></div>`).join('')}</div>`);
// 3 작게: 왼쪽 라벨 열 / 오른쪽 제목·본문·숫자 한 줄(위 1px 선, 숫자 24)
const about3Small = (c) => {
  const lab = aboutLabel(c);
  return c.wrap(`<div class="ab-sm${lab ? ' ab-lab-on' : ''}"><div class="ab-sm-l">${lab}</div><div class="ab-sm-r">${head(c)}${body(c)}<dl class="ab-snums">${nums(c).map((n) => `<div><dt>${esc(n.숫자)}</dt><dd>${esc(n.제목)}</dd></div>`).join('')}</dl></div></div>`);
};

// 8 원래 모양 (info.js 와 같은 HTML) + 기호를 고르면 기호 줄 목록
const abIntro = (c) => `${head(c)}${body(c)}`;
const abRows = (c) => `<dl class="ab-rows">${list(c.props.특징).map((f) => `<div><dt>${esc(f.제목)}</dt><dd>${esc(f.글)}</dd></div>`).join('')}</dl>`;
const abPhoto = (c) => { const p = photos(c.props.사진)[0]; return p ? img(p, 'ab-pimg') : ph('ab-pimg'); };
const PLUS = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>';
const abMarks = (c) => {
  const mark = c.props.기호 === '체크' ? CHECK : PLUS;
  return `<ul class="ab-marks">${list(c.props.특징).filter((f) => isPlainObject(f) && !isBlank(f.제목)).map((f) => `<li><span class="ab-mk">${mark}</span><span><b>${esc(f.제목)}</b>${isBlank(f.글) ? '' : `<span>${esc(f.글)}</span>`}</span></li>`).join('')}</ul>`;
};
const about8 = paramVariant({ id: 8, name: '사진 옆 · 특징 줄', usage: 8, source: 'variants.json about-05·10', params: { photo: 'side', card: 'plain', align: 'left', bg: 'plain' },
  body: (c) => `<div class="tc">${abPhoto(c)}<div>${abIntro(c)}${abRows(c)}</div></div>` });
const about8Marks = paramVariant({ id: 8, name: '사진 옆 · 특징 줄', params: { photo: 'side', card: 'plain', align: 'left', bg: 'plain' },
  body: (c) => `<div class="tc ab-sp${isBlank(c.props.라벨) ? '' : ' ab-lab-on'}">${abPhoto(c)}<div>${aboutLabel(c)}${abIntro(c)}${abMarks(c)}</div></div>` });

const ABOUT_CSS = `/* 학원소개 3 작게 (숫자모양: 작게) */
.sec-about .ab-sm { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2.4fr); column-gap: clamp(32px, 5vw, 80px); position: relative; }
.sec-about .ab-sm-l .tt-label { margin: 0; }
.sec-about .ab-sm .sec-head { margin-bottom: 1.25rem; }
@media (min-width: 768px) {
  .sec-about .ab-sm:not(.ab-lab-on) .sec-head::before { position: absolute; left: 0; top: 0; max-width: 28%; }
}
.sec-about .ab-lab-on .sec-head::before { display: none; }
.sec-about .ab-snums { display: flex; flex-wrap: wrap; gap: 16px clamp(28px, 5vw, 64px); margin: 28px 0 0; padding-top: 24px; border-top: 1px solid var(--line); }
.sec-about .ab-snums dt { font-size: 24px; font-weight: 700; line-height: 1.2; letter-spacing: -0.02em; color: var(--text); font-variant-numeric: tabular-nums; }
.sec-about .ab-snums dd { margin: 6px 0 0; font-size: 13px; color: var(--muted); }
@media (max-width: 767px) {
  .sec-about .ab-sm { grid-template-columns: minmax(0, 1fr); }
  .sec-about .ab-sm-l:empty { display: none; }
  .sec-about .ab-sm-l .tt-label { margin-bottom: 14px; }
}
/* 학원소개 8 기호 줄 (기호: + / 체크) */
.sec-about .tc.ab-sp { gap: clamp(28px, 5vw, 64px); align-items: center; }
.sec.pv-photo-side .tc.ab-sp > img, .sec.pv-photo-side .tc.ab-sp > .ph { width: 48%; aspect-ratio: 4 / 3; border-radius: var(--radius); object-fit: cover; }
.sec-about .tc.ab-sp > div { flex: 1; min-width: 0; }
.sec-about .ab-marks { list-style: none; margin: 24px 0 0; padding: 0; border-top: 1px solid var(--line); }
.sec-about .ab-marks li { display: flex; gap: 12px; align-items: flex-start; padding: 14px 2px; border-bottom: 1px solid var(--line); }
.sec-about .ab-mk { flex: none; display: inline-flex; margin-top: .3em; color: var(--brand-text); }
.sec-about .ab-marks b { font-weight: 600; }
.sec-about .ab-marks b + span { display: block; margin-top: 2px; font-size: .9375rem; color: var(--muted); }
@media (max-width: 640px) {
  .sec.pv-photo-side .tc.ab-sp { flex-direction: column; align-items: stretch; }
  .sec.pv-photo-side .tc.ab-sp > img, .sec.pv-photo-side .tc.ab-sp > .ph { width: 100%; }
}`;

export default {
  blocks: [특장점],
  shapes: [
    { type: '학원소개',
      variants: [
        { id: 3, replace: true, name: '숫자로 소개', html: (c) => (c.props.숫자모양 === '작게' ? about3Small(c) : about3Big(c)) },
        { id: 8, replace: true, name: '사진 옆 · 특징 줄', html: (c) => (isBlank(c.props.기호) ? about8.html(c) : about8Marks.html(c)) },
      ],
      css: ABOUT_CSS },
  ],
};
