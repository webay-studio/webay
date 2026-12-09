// W4 띠 묶음 (docs/plans/top10-designs-spec.md 3장). 이 파일은 이 몫 작업자만 고친다.
// 새 블록 3종: 슬로건띠(1~3), 숫자띠(1~3), 방법공식(1~2)
// 근거 캡처: sheets/43c5d9d55dda(남색 슬로건 띠), sheets/0b7ceee41d89(공식 카드·어두운 숫자 띠·WHY 2단),
//           sheets/b2f30bf8d675(노랑 초대형 띠 + ≫ 공식 줄), shots/22d8daee4bd8/p0_s09(세로선 숫자 띠), sheets/5e64c6a07d48(단색 막대)
// 색·글꼴은 CSS 변수만 쓴다. 바탕 톤·더보기·머리배치는 공통 props(common.js)를 그대로 쓴다.
import { esc, safeUrl, isBlank } from '../../util.js';
import { list, str, head } from '../parts.js';

// ── 공용 조각 ──────────────────────────────────────────────
/** *낱말* → 강조 글자 (atoms.js 제목과 같은 규칙) */
const hl = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
/** 줄바꿈 제목: 줄마다 한 덩어리. emFrom 번째 줄부터 강조색(0이면 강조 없음) */
const titleLines = (t, emFrom = 1) => str(t).split(/\r?\n/).filter((ln) => ln.trim()).map((ln, i) => `<span class="bd-line${emFrom && i >= emFrom ? ' bd-em' : ''}">${hl(ln)}</span>`).join('');
/** 빈 줄로 나눈 문단 목록 */
const paras = (s) => str(s).split(/\r?\n\s*\r?\n/).map((x) => x.trim()).filter(Boolean);
const brs = (s) => esc(s).replace(/\r?\n/g, '<br>');
/** 영역 라벨: 직접 쓰면 그 글, 비면 스타일 '영역라벨'(01 / …) 자동 라벨을 보여 준다(없으면 자리도 차지하지 않음) */
const label = (t) => (isBlank(t) ? '<p class="bd-label bd-auto" aria-hidden="true"></p>' : `<p class="bd-label">${esc(t)}</p>`);
/** 다른 페이지(http…)면 ↗, 같은 사이트 안이면 → */
const arrow = (href) => (/^https?:\/\//i.test(str(href)) ? '↗' : '→');
/** 바탕을 직접 고르지 않았을 때만 모양별 기본 바탕 클래스 */
const toneOr = (c, cls) => (isBlank(c.props.바탕) ? cls : '');

/** 오른쪽으로 가는 세 겹 꺾쇠(≫) 그림 */
const chevrons = '<svg viewBox="0 0 30 14" width="30" height="14" aria-hidden="true" focusable="false"><path d="M2 2l5 5-5 5M11 2l5 5-5 5M20 2l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/**
 * 화살표 칩 공식 조각 (방법공식 2, 슬로건띠 2가 함께 쓴다).
 * 항 목록을 두 개씩 한 줄로 묶고, 항 사이에 진한 pill 칩(≫ 또는 +)을 넣는다.
 */
export function formulaChips(terms, sym = '≫') {
  const items = list(terms).map(str).map((t) => t.trim()).filter(Boolean);
  if (!items.length) return '';
  const chip = sym === '+' ? '<span class="fm-chip fm-plus" aria-label="더하기">+</span>' : `<span class="fm-chip" role="img" aria-label="다음으로">${chevrons}</span>`;
  const rows = [];
  for (let i = 0; i < items.length; i += 2) {
    const pair = items.slice(i, i + 2).map((t) => `<span class="fm-t">${esc(t)}</span>`);
    rows.push(`<p class="fm-row">${pair.join(chip)}</p>`);
  }
  return `<div class="fm-chips">${rows.join('')}</div>`;
}

const BAND_CSS = `
.bd-label { margin: 0 0 14px; font-family: var(--font); font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); line-height: 1.4; color: var(--brand-text); text-transform: uppercase; }
.bd-label.bd-auto { margin: 0; }
.bd-label.bd-auto::before { content: var(--sec-label, none); display: block; margin-bottom: 14px; }
.bd-line { display: block; }
.bd-em { color: var(--accent); }
.bd-title em { font-style: normal; color: var(--accent); }
`;

// ── 슬로건띠 ──────────────────────────────────────────────
const sloganLink = (p, cls = 'sl-link') => {
  if (isBlank(p.링크글자) && isBlank(p.링크)) return '';
  const text = isBlank(p.링크글자) ? '자세히 보기' : p.링크글자;
  if (isBlank(p.링크)) return `<p class="${cls}"><span class="sl-dash" aria-hidden="true"></span><span>${esc(text)}</span></p>`;
  return `<p class="${cls}"><a href="${esc(safeUrl(p.링크))}"><span class="sl-dash" aria-hidden="true"></span><span>${esc(text)}</span><span aria-hidden="true"> ${arrow(p.링크)}</span></a></p>`;
};

const 슬로건띠 = {
  type: '슬로건띠', kind: 'section', slug: 'slogan', label: '슬로건 띠',
  easyName: '슬로건 띠', group: '학원 알리기', desc: '학원이 믿는 한 문장을 크게 보여 주는 띠',
  inputs: {
    라벨: { label: '라벨(제목 위 작은 영문, 선택)', type: 'text', default: 'A DIFFERENT STANDARD' },
    제목: { label: '제목 (줄바꿈 가능, 둘째 줄부터 강조색)', type: 'longtext', default: '한 줄씩 이해하면\n실력은 따라옵니다.' },
    글: { label: '글 (빈 줄로 문단 나눔. 3번은 첫 문단을 굵게)', type: 'longtext', default: '점수의 차이는 문제를 얼마나 많이 풀었는지가 아니라, 한 문제를 얼마나 정확히 이해했는지에서 시작됩니다.\n\n개념을 자기 말로 설명하고 풀이의 근거를 세우면, 처음 보는 문제 앞에서도 흔들리지 않습니다.' },
    공식: { label: '공식 줄 (2번만, 항 목록. 두 개씩 한 줄)', type: 'list', default: ['개념 이해', '반복 연습', '질문하기', '바로 교정'] },
    링크글자: { label: '링크 글자', type: 'text', default: 'OUR METHOD · 수업 방식 보기' },
    링크: { label: '링크 주소 (비면 1번은 글자만, 2번은 버튼 없음)', type: 'link' },
  },
  emptyWhen: (p) => isBlank(str(p.제목).trim()), emptyReason: '슬로건 제목이 비어 있습니다',
  variants: [
    {
      id: 1, name: '2단 슬로건(대표색 띠)',
      html: (c) => c.wrap(`<div class="sl-two">
<div class="sl-left">${label(c.props.라벨)}<h2 class="bd-title sl-title">${titleLines(c.props.제목, 1)}</h2></div>
<div class="sl-right">${paras(c.props.글).map((x) => `<p class="sl-text">${brs(x)}</p>`).join('')}${sloganLink(c.props)}</div>
</div>`, toneOr(c, 'tone-brand')),
    },
    {
      id: 2, name: '가운데 초대형 + 공식 줄',
      html: (c) => c.wrap(`<div class="sl-center">${isBlank(c.props.라벨) ? '' : label(c.props.라벨)}<h2 class="bd-title sl-huge">${titleLines(c.props.제목, 0)}</h2>
${formulaChips(c.props.공식, '≫')}${paras(c.props.글).slice(0, 1).map((x) => `<p class="sl-sub">${brs(x)}</p>`).join('')}${isBlank(c.props.링크) ? '' : `<a class="sl-pill" href="${esc(safeUrl(c.props.링크))}">${esc(isBlank(c.props.링크글자) ? '자세히 보기' : c.props.링크글자)}<span aria-hidden="true"> ${arrow(c.props.링크)}</span></a>`}</div>`, toneOr(c, 'bd-tone-accent')),
    },
    {
      id: 3, name: '2단 문장(글만)',
      html: (c) => {
        const [lead, ...rest] = paras(c.props.글);
        return c.wrap(`<div class="sl-two sl-why">
<div class="sl-left">${label(c.props.라벨)}<h2 class="bd-title sl-title">${titleLines(c.props.제목, 0)}</h2></div>
<div class="sl-right">${lead ? `<p class="sl-lead">${brs(lead)}</p>` : ''}${rest.map((x) => `<p class="sl-text">${brs(x)}</p>`).join('')}${sloganLink(c.props)}</div>
</div>`);
      },
    },
  ],
  css: `${BAND_CSS}
.alt-bg .sec-slogan.alt.tone-brand { background-color: var(--tone-brand-bg); }
.sec-slogan .sl-two { display: grid; grid-template-columns: minmax(0, 6fr) minmax(0, 5fr); column-gap: clamp(40px, 6vw, 96px); align-items: center; }
.sec-slogan .sl-title { margin: 0; font-size: clamp(30px, 3.9vw, 46px); font-weight: var(--h-weight); }
.sec-slogan .sl-text { margin: 0 0 1em; color: var(--muted); }
.sec-slogan .sl-right > :last-child { margin-bottom: 0; }
.sec-slogan .sl-link { margin: 28px 0 0; font-size: 13px; font-weight: 700; letter-spacing: .06em; color: var(--accent); }
.sec-slogan .sl-link, .sec-slogan .sl-link a { display: flex; align-items: center; gap: 12px; }
.sec-slogan .sl-link a { display: inline-flex; min-height: 44px; gap: 12px; text-decoration: none; color: inherit; }
.sec-slogan .sl-link a > span:last-child { margin-left: -6px; }
.sec-slogan .sl-link a:hover { opacity: .8; }
.sec-slogan .sl-dash { display: inline-block; width: 32px; height: 1px; background: currentColor; flex: none; }
/* 3번: 왼쪽 라벨 + 큰 제목 / 오른쪽 굵은 첫 문단 + 회색 문단 */
.sec-slogan.v3 .sl-two { align-items: start; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.sec-slogan.v3 .sl-title { font-size: clamp(30px, 4.2vw, 48px); font-weight: 600; }
.sec-slogan .sl-lead { margin: 0 0 1.1em; font-size: clamp(17px, 1.5vw, 19px); font-weight: 600; line-height: 1.6; color: var(--text); }
.sec-slogan.v3 .sl-right { padding-top: 32px; }
/* 2번: 가운데 초대형 제목 + 공식 줄 + pill 1개. 기본 바탕은 보조색(노랑 등), 글자색은 보조색 밝기에 따라 검정/흰색 */
.sec.bd-tone-accent { --bd-ink: lch(from var(--brand-2) clamp(0, calc((66 - l) * 100), 100) 0 0); background-color: var(--brand-2); color: var(--bd-ink);
  --text: var(--bd-ink); --muted: color-mix(in srgb, var(--bd-ink) 88%, var(--brand-2)); --brand-text: var(--bd-ink); --accent: var(--bd-ink); --line: color-mix(in srgb, var(--bd-ink) 18%, transparent); --bg: var(--brand-2); }
@supports not (color: lch(from red l c h)) { .sec.bd-tone-accent { --bd-ink: var(--dark-bg); } }
.alt-bg .sec-slogan.alt.bd-tone-accent { background-color: var(--brand-2); }
.sec-slogan .sl-center { text-align: center; display: flex; flex-direction: column; align-items: center; }
.sec-slogan .sl-huge { margin: 0; font-size: clamp(40px, 7.4vw, 80px); font-weight: 800; letter-spacing: -0.04em; line-height: 1.15; }
.sec-slogan .sl-center .fm-chips { margin-top: clamp(28px, 4vw, 48px); }
.sec-slogan .sl-sub { margin: clamp(24px, 3vw, 36px) 0 0; max-width: 40em; color: var(--muted); }
.sec-slogan .sl-pill { margin-top: clamp(28px, 3.6vw, 44px); display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-height: var(--btn-h); padding: 0 30px; border-radius: 999px; background: var(--text); color: var(--bg); font-weight: 700; text-decoration: none; transition: transform .15s ease, box-shadow .2s ease; }
.sec-slogan .sl-pill:hover { transform: translateY(-1px); box-shadow: 0 10px 30px rgba(0,0,0,.12); }
@media (max-width: 767px) {
  .sec-slogan .sl-two, .sec-slogan.v3 .sl-two { grid-template-columns: minmax(0, 1fr); row-gap: 24px; }
  .sec-slogan.v3 .sl-right { padding-top: 0; }
}
${FORMULA_CHIP_CSS()}`,
};

// ── 숫자띠 ────────────────────────────────────────────────
/** "120명+" → ["120", "명+"]. 숫자로 시작하지 않으면 통째로 숫자 칸에 둔다 */
const splitNum = (s) => { const m = /^\s*([+\-]?[\d][\d.,:~]*)\s*(.*)$/.exec(str(s)); return m ? [m[1], m[2].trim()] : [str(s).trim(), '']; };
/** 항목 정리: {숫자, 단위, 라벨} 또는 학원.실적의 {숫자: '12명', 제목}. 숫자가 비면 뺀다 */
const statItems = (p) => list(p.항목).map((r) => {
  if (r == null || typeof r !== 'object') return null;
  if (isBlank(str(r.숫자).trim())) return null;
  const [num, unit] = r.단위 == null ? splitNum(r.숫자) : [str(r.숫자).trim(), str(r.단위)];
  return { num, unit, label: str(r.라벨 ?? r.제목) };
}).filter(Boolean);

const statCells = (items, unitFirst) => items.map((r) => `<div class="st-cell"><p class="st-num${unitFirst ? ' st-unit-em' : ''}"><b>${esc(r.num)}</b>${r.unit ? `<span>${esc(r.unit)}</span>` : ''}</p>${r.label ? `<p class="st-lab">${esc(r.label)}</p>` : ''}</div>`).join('');
const statRow = (c) => { const it = statItems(c.props).slice(0, 4); return `<div class="st-row st-n${it.length}">${statCells(it, c.props.강조 === '단위')}</div>`; };
const flush = (c) => (c.props.붙이기 === true ? ' st-flush' : '');

/** 막대: 값 비율로 높이, 대표색 명도 단계(마지막만 원색) */
const MIX = [22, 34, 46, 64, 76, 100];
function statBars(items) {
  const vals = items.map((r) => Number.parseFloat(r.num.replace(/,/g, '')));
  const max = Math.max(...vals.filter((v) => Number.isFinite(v) && v > 0), 0);
  const n = items.length;
  return items.map((r, i) => {
    const v = vals[i];
    const h = max > 0 && Number.isFinite(v) && v > 0 ? Math.max(14, Math.round((v / max) * 100)) : Math.round(((i + 1) / n) * 100);
    const k = i === n - 1 ? 6 : Math.min(5, 1 + Math.floor((i * 5) / Math.max(1, n - 1)));
    return `<div class="st-col"><p class="st-val"><b>${esc(r.num)}</b>${r.unit ? `<span>${esc(r.unit)}</span>` : ''}</p><div class="st-bar st-k${k}${MIX[k - 1] >= 58 ? ' st-ink' : ''}" style="height:${h}%">${r.label ? `<span>${esc(r.label)}</span>` : ''}</div></div>`;
  }).join('');
}

const 숫자띠 = {
  type: '숫자띠', kind: 'section', slug: 'stats', label: '숫자 카운터 띠',
  easyName: '숫자로 보는 학원', group: '믿음 주기', desc: '수강생 수·재등록률처럼 큰 숫자 3~4개를 한 줄로',
  inputs: {
    항목: { label: '숫자 목록 [{숫자, 단위, 라벨}] (학원 실적의 "12명"은 숫자·단위로 나눔)', type: 'list', default: '{학원.실적}' },
    강조: { label: '색으로 칠할 곳 (숫자=대표색, 단위=보조색)', type: 'text', options: ['숫자', '단위'], default: '숫자' },
    붙이기: { label: '위 여백 없이 앞 영역에 붙이기 (2번)', type: 'boolean', default: false },
    라벨: { label: '라벨 (3번, 선택)', type: 'text' },
    제목: { label: '제목 (3번만)', type: 'longtext', default: '해마다 쌓이는\n*성장*의 기록' },
    소개: { label: '소개글 (3번, 선택)', type: 'longtext' },
  },
  // 편집기에서 새로 넣을 때 채워 주는 예시 (실제 사이트 값은 학원 실적에서 온다)
  sample: { 항목: [{ 숫자: '1,200', 단위: '명+', 라벨: '누적 수강생' }, { 숫자: '96', 단위: '%', 라벨: '재등록률' }, { 숫자: '80', 단위: '%+', 라벨: '성적 향상 비율' }, { 숫자: '12', 단위: '년', 라벨: '운영 경력' }] },
  emptyWhen: (p) => statItems(p).length === 0, emptyReason: '숫자가 있는 항목이 없습니다 (학원.json의 "실적"에 "숫자"를 적거나 항목을 직접 쓰세요)',
  variants: [
    { id: 1, name: '세로선 4칸', html: (c) => c.wrap(statRow(c)) },
    { id: 2, name: '어두운 4칸', html: (c) => c.wrap(statRow(c), `${toneOr(c, 'dark')}${flush(c)}`) },
    {
      id: 3, name: '단색 막대 성장',
      html: (c) => {
        const it = statItems(c.props).slice(0, 6);
        const side = `${isBlank(c.props.라벨) ? '' : `<p class="bd-label">${esc(c.props.라벨)}</p>`}${isBlank(str(c.props.제목).trim()) ? '' : head(c)}`;
        return c.wrap(`<div class="st-grow${isBlank(c.props.라벨) ? '' : ' st-own-label'}"><div class="st-side">${side}</div><div class="st-chart"><div class="st-bars st-n${it.length}">${statBars(it)}</div></div></div>`);
      },
    },
  ],
  css: `${BAND_CSS}
.alt-bg .sec-stats.alt.dark { background-color: var(--dark-bg); }
.sec-stats.st-flush { padding-top: 0; }
.sec-stats .st-row { display: grid; grid-template-columns: repeat(var(--n, 4), minmax(0, 1fr)); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
.sec-stats .st-n1 { --n: 1; } .sec-stats .st-n2 { --n: 2; } .sec-stats .st-n3 { --n: 3; } .sec-stats .st-n4 { --n: 4; } .sec-stats .st-n5 { --n: 5; } .sec-stats .st-n6 { --n: 6; }
.sec-stats .st-cell { min-width: 0; padding: clamp(28px, 3.6vw, 44px) clamp(16px, 2.4vw, 32px); border-left: 1px solid var(--line); }
.sec-stats .st-cell:first-child { border-left: 0; padding-left: 0; }
.sec-stats .st-num { margin: 0; font-family: var(--font-head); font-size: clamp(40px, 4.4vw, 53px); font-weight: 800; line-height: 1.05; letter-spacing: -0.04em; color: var(--brand-text); overflow-wrap: anywhere; }
.sec-stats .st-num span { margin-left: .06em; font-size: .6em; font-weight: 700; letter-spacing: -0.02em; color: var(--text); }
.sec-stats .st-num.st-unit-em { color: var(--text); }
.sec-stats .st-num.st-unit-em span { color: var(--accent-text, var(--brand-text)); }
.sec-stats .st-lab { margin: 12px 0 0; font-size: 14px; line-height: 1.5; color: var(--muted); }
/* 2번: 어두운 바탕, 가운데 정렬, 아래 선 없이 위 선만 */
.sec-stats.v2 .st-row { border-bottom: 0; }
.sec-stats.v2 .st-cell, .sec-stats.v2 .st-cell:first-child { text-align: center; padding-left: 12px; padding-right: 12px; }
.sec-stats.v2 .st-num { font-size: clamp(34px, 3.8vw, 46px); font-weight: 700; }
/* 3번: 왼쪽 머리 / 오른쪽 단색 막대 */
.sec-stats .st-grow { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); column-gap: clamp(32px, 5vw, 80px); align-items: center; }
.sec-stats .st-side .sec-head { margin-bottom: 0; }
.sec-stats .st-side .a-title { white-space: pre-line; }
.sec-stats .st-own-label .sec-head::before { content: none; }
.sec-stats .st-chart { padding: clamp(20px, 3vw, 36px); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
.sec-stats .st-bars { display: flex; align-items: flex-end; gap: clamp(6px, 1.2vw, 14px); height: clamp(240px, 28vw, 340px); }
.sec-stats .st-col { flex: 1 1 0; min-width: 0; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; }
.sec-stats .st-val { margin: 0 0 8px; font-family: var(--font-head); font-size: clamp(14px, 1.6vw, 20px); font-weight: 800; letter-spacing: -0.03em; line-height: 1.1; color: var(--text); overflow-wrap: anywhere; }
.sec-stats .st-val span { font-size: .72em; font-weight: 700; color: var(--muted); }
.sec-stats .st-col:last-child .st-val { color: var(--brand-text); }
.sec-stats .st-bar { position: relative; display: flex; align-items: flex-end; min-height: 28px; padding: 8px; border-radius: 6px 6px 0 0; color: var(--text); }
.sec-stats .st-bar.st-ink { color: var(--brand-contrast); }
.sec-stats .st-bar span { font-size: 12px; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
.sec-stats .st-k1 { background: color-mix(in srgb, var(--brand) 22%, var(--surface)); }
.sec-stats .st-k2 { background: color-mix(in srgb, var(--brand) 34%, var(--surface)); }
.sec-stats .st-k3 { background: color-mix(in srgb, var(--brand) 46%, var(--surface)); }
.sec-stats .st-k4 { background: color-mix(in srgb, var(--brand) 64%, var(--surface)); }
.sec-stats .st-k5 { background: color-mix(in srgb, var(--brand) 76%, var(--surface)); }
.sec-stats .st-k6 { background: var(--brand); }
@media (max-width: 767px) {
  .sec-stats .st-grow { grid-template-columns: minmax(0, 1fr); row-gap: 28px; }
}
@media (max-width: 640px) {
  .sec-stats .st-row { grid-template-columns: repeat(min(var(--n, 4), 2), minmax(0, 1fr)); }
  .sec-stats .st-cell { padding: 24px 0 24px 16px; }
  .sec-stats .st-cell:nth-child(odd) { border-left: 0; padding-left: 0; }
  .sec-stats .st-cell:nth-child(n+3) { border-top: 1px solid var(--line); }
  .sec-stats .st-num { font-size: clamp(30px, 9vw, 40px); }
  .sec-stats.v2 .st-cell { padding: 24px 8px; }
  .sec-stats.v2 .st-num { font-size: clamp(28px, 8.4vw, 36px); }
  .sec-stats .st-bar { padding: 6px 4px; }
  .sec-stats .st-bar span { font-size: 11px; }
}`,
};

// ── 방법공식 ──────────────────────────────────────────────
function FORMULA_CHIP_CSS() {
  return `.fm-chips { display: flex; flex-direction: column; align-items: center; gap: clamp(10px, 1.6vw, 18px); }
.fm-row { margin: 0; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: .3em .45em; font-family: var(--font-head); font-size: clamp(24px, 4.2vw, 46px); font-weight: 800; letter-spacing: -0.03em; line-height: 1.2; color: var(--text); }
.fm-chip { display: inline-flex; align-items: center; justify-content: center; height: 1.05em; padding: 0 .42em; border-radius: 999px; background: var(--text); color: var(--bg); flex: none; }
.fm-chip svg { width: .9em; height: auto; }
.fm-chip.fm-plus { font-size: .7em; height: 1.4em; }`;
}

const terms = (p) => list(p.항).map(str).map((t) => t.trim()).filter(Boolean);

const 방법공식 = {
  type: '방법공식', kind: 'section', slug: 'formula', label: '방법 공식',
  easyName: '공부 방법 공식', group: '수업 안내', desc: '이해 + 반복 = 성장처럼 수업 방법을 한 줄 공식으로',
  inputs: {
    라벨: { label: '라벨 (위 작은 영문, 선택)', type: 'text', default: 'THE METHOD' },
    항: { label: '항 목록 (2~5개, 글자)', type: 'list', default: ['이해', '논리', '반복'] },
    결과: { label: '결과 (마지막 항, 주색)', type: 'text', default: '성장' },
    부제: { label: '부제 (아래 작은 글, 선택)', type: 'text', default: 'Understand the principle · Prove the process' },
    기호: { label: '항 사이 기호 (비면 1번은 +, 2번은 ≫)', type: 'text', options: ['+', '≫'] },
  },
  emptyWhen: (p) => terms(p).length === 0 && isBlank(str(p.결과).trim()), emptyReason: '공식의 항과 결과가 모두 비어 있습니다',
  variants: [
    {
      id: 1, name: '카드 공식',
      html: (c) => {
        const p = c.props;
        const sym = p.기호 === '≫' ? '≫' : '+';
        const res = str(p.결과).trim();
        const op = (s) => `<span class="fm-op" aria-hidden="true">${s}</span>`;
        // 기호와 뒤 항을 한 덩어리로 묶어, 좁은 화면에서 줄이 바뀌어도 기호만 홀로 남지 않게 한다
        const ts = terms(p);
        const groups = ts.map((t, i) => (i ? `<span class="fm-g">${op(sym)}<span class="fm-t">${esc(t)}</span></span>` : `<span class="fm-t">${esc(t)}</span>`));
        if (res) groups.push(ts.length ? `<span class="fm-g">${op(sym === '+' ? '=' : '≫')}<span class="fm-t fm-res">${esc(res)}</span></span>` : `<span class="fm-t fm-res">${esc(res)}</span>`);
        const eq = groups.join('');
        return c.wrap(`<div class="fm-card">${isBlank(p.라벨) ? '' : `<p class="bd-label fm-label">${esc(p.라벨)}</p>`}<p class="fm-eq">${eq}</p>${isBlank(p.부제) ? '' : `<p class="fm-sub">${esc(p.부제)}</p>`}</div>`);
      },
    },
    {
      id: 2, name: '화살표 칩 공식',
      html: (c) => {
        const p = c.props;
        const all = [...terms(p), str(p.결과).trim()].filter(Boolean);
        return c.wrap(`<div class="fm-center">${isBlank(p.라벨) ? '' : `<p class="bd-label fm-label">${esc(p.라벨)}</p>`}${formulaChips(all, p.기호 === '+' ? '+' : '≫')}${isBlank(p.부제) ? '' : `<p class="fm-sub">${esc(p.부제)}</p>`}</div>`);
      },
    },
  ],
  css: `${BAND_CSS}
.sec-formula .fm-card { max-width: 960px; margin: 0 auto; padding: clamp(40px, 6vw, 72px) clamp(20px, 4vw, 56px); text-align: center; border: 1px solid var(--line); border-radius: var(--radius); background: color-mix(in srgb, var(--text) 4%, transparent); }
.sec-formula .fm-label { margin-bottom: 18px; }
.sec-formula .fm-eq { margin: 0; display: flex; flex-wrap: wrap; align-items: baseline; justify-content: center; gap: .2em .5em; font-family: var(--font-head); font-size: clamp(26px, 3.6vw, 40px); font-weight: 700; letter-spacing: -0.03em; line-height: 1.25; color: var(--text); }
.sec-formula .fm-g { display: inline-flex; align-items: baseline; gap: .5em; white-space: nowrap; }
.sec-formula .fm-op { font-weight: 400; color: var(--muted); }
.sec-formula .fm-res { color: var(--brand-text); }
.sec-formula .fm-sub { margin: 20px 0 0; font-size: 13px; letter-spacing: .04em; color: var(--muted); }
.sec-formula .fm-center { text-align: center; }
.sec-formula .fm-center .fm-sub { margin-top: 28px; }
${FORMULA_CHIP_CSS()}`,
};

export default {
  blocks: [슬로건띠, 숫자띠, 방법공식],
  shapes: [],
};
