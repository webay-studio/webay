// T-104 모양 늘리기 묶음 (e-course). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md.
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// T-110 커리큘럼·시간표·수강료 + 새 블록 비교표·교재 (variants_r0.12.json)
//  - 커리큘럼 17~28: kinds['커리큘럼'] 반복 군집(brands≥2) 24가지를 크기순으로 보고 빈칸만 새로 만들었다.
//    겹쳐서 건너뛴 군집: 1번째(왼쪽 글 줄 목록 → 기존 4), 4번째(제목 왼쪽 글 → 기존 4·16), 5·8번째(사진 포스터 카드 → 기존 11),
//    6번째(꾸민 카드 3칸 → 기존 8), 16번째(어두운 상담 띠 → 상담 블록 몫), 20번째(사진 옆 글 → 23번과 같은 꼴),
//    21번째(지점 알약 버튼 → 25번과 같은 꼴), 22·23번째(탭 배너·팝업 → 메인배너·팝업 몫), 24번째(가운데 흐린 카드 → 기존 7).
//  - 시간표 13·14, 수강료 9·10: brands=1 군집 중 기존과 다른 것.
//  - 비교표 1~6: kinds['비교표·표 안내'] 반복 5가지 + 1. 교재 1~3: kinds['교재·도서'] 참고.
// 모양(배치·비율·칸 수)만 참고했다. 학원 실제 사진·문구는 쓰지 않는다.
import { esc, safeUrl, isBlank } from '../../util.js';
import { list, str, head, titleInputs, photos } from '../parts.js';
import { 커리큘럼, 시간표, 수강료 } from '../info.js';

// ───────── 새 입력 항목 (기본값 없음: 기존 모양은 그대로) ─────────
const addInputs = (def, more) => { for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(커리큘럼, {
  사진: { label: '곁들일 사진 목록 (모양 18·21·23, 비우면 학원 사진)', type: 'list' },
});
// 항목 안의 새 값: 커리큘럼 {사진, 목록[], 링크} · 시간표 {개강, 상태, 선생님, 장소, 정원, 금액, 링크} · 수강료 {정가, 버튼글자, 링크}
void 시간표; void 수강료;

// ───────── 작은 도우미 ─────────
const pad2 = (n) => String(n).padStart(2, '0');
const href = (link) => esc(safeUrl(link));
const objs = (v) => list(v).map((x) => (typeof x === 'string' ? { 제목: x } : x)).filter((x) => x && typeof x === 'object');
const items = (c) => objs(c.props.항목);
const strList = (v) => (typeof v === 'string' ? v.split(/\n|·/) : list(v)).map((x) => str(typeof x === 'string' ? x : x?.글 ?? x?.제목).trim()).filter((s) => !isBlank(s));
const pics = (c) => { const own = photos(c.props.사진); return own.length ? own : photos(c.academy?.사진); };
const pic = (p, cls = '') => `<img${cls ? ` class="${cls}"` : ''} src="${href(p.그림)}" alt="${esc(p.설명)}" loading="lazy">`;
const p_ = (s, cls) => (isBlank(s) ? '' : `<p${cls ? ` class="${cls}"` : ''}>${esc(s)}</p>`);
const span = (s, cls) => (isBlank(s) ? '' : `<span class="${cls}">${esc(s)}</span>`);
const dayText = (v) => (Array.isArray(v) ? v.join('·') : str(v));

// ═════════════════ 커리큘럼 17~28 ═════════════════
// 17: 소개글 왼쪽 + 오른쪽 줄 목록 (군집 3)
const cu17 = (c) => c.wrap(`<div class="e17-wrap">${head(c)}<ul class="e17-list">${items(c).map((s) => `<li><h4>${esc(s.제목)}${span(s.대상, 'e17-for')}</h4>${p_(s.글)}</li>`).join('')}</ul></div>`);

// 18: 대상 라벨 + 제목 + 아래 그림, 세로선 4칸 (군집 2)
const cu18 = (c) => {
  const ps = pics(c);
  return c.wrap(`${head(c)}<div class="e18-grid">${items(c).map((s, i) => {
    const p = photos(s.사진)[0] ?? ps[i];
    return `<article class="e18-col">${span(s.대상, 'e18-for')}<h4>${esc(s.제목)}</h4>${p_(s.글)}${p ? `<figure class="e18-pic">${pic(p)}</figure>` : ''}</article>`;
  }).join('')}</div>`);
};

// 19: 번호 제목 줄 + 회색 정보칸 2개 (군집 9)
const cu19 = (c) => c.wrap(`${head(c)}<ol class="e19-list">${items(c).map((s, i) => {
  const boxes = [['대상', s.대상], ['내용', s.글]].filter(([, v]) => !isBlank(v));
  return `<li><div class="e19-top"><span class="e19-no">${esc(isBlank(s.단계) ? i + 1 : s.단계)}</span><h4>${esc(s.제목)}</h4></div>${boxes.length ? `<div class="e19-boxes">${boxes.map(([k, v]) => `<div><b>${k}</b><span>${esc(v)}</span></div>`).join('')}</div>` : ''}</li>`;
}).join('')}</ol>`);

// 20: 어두운 판 · 위 제목/소개 · 아래 세 칸 단계 (군집 10)
const cu20 = (c) => c.wrap(`<div class="e20-panel">${head(c)}<div class="e20-cols">${items(c).map((s, i) => `<article><p class="e20-lab">${pad2(i + 1)}${isBlank(s.대상) ? '' : ` · ${esc(s.대상)}`}</p><h4>${esc(s.제목)}</h4>${p_(s.글)}</article>`).join('')}</div></div>`);

// 21: 왼쪽 사진 + 오른쪽 대표색 판 안 번호 줄 (군집 11)
const cu21 = (c) => {
  const p = pics(c)[0];
  const rows = items(c).map((s, i) => `<li><span class="e21-no">${pad2(i + 1)}</span><b>${esc(s.제목)}</b>${span(s.글, 'e21-t')}</li>`).join('');
  return c.wrap(`<div class="e21-wrap${p ? '' : ' no-pic'}">${p ? `<figure class="e21-pic">${pic(p)}</figure>` : ''}<div class="e21-panel">${head(c)}<ol class="e21-rows">${rows}</ol></div></div>`);
};

// 22: 가운데 정렬 기둥 카드 (군집 12)
const cu22 = (c) => c.wrap(`${head(c)}<div class="e22-grid">${items(c).map((s) => `<article><h4>${esc(s.제목)}</h4>${span(s.대상, 'e22-for')}${p_(s.글)}</article>`).join('')}</div>`);

// 23: 연한 바탕 판 · 왼쪽 글 목록 + 오른쪽 사진 모음 (군집 13)
const cu23 = (c) => {
  const ps = pics(c).slice(0, 4);
  const lis = items(c).map((s) => `<li><b>${esc(s.제목)}</b>${span(s.대상, 'e23-for')}</li>`).join('');
  const fig = ps.length ? `<div class="e23-pics n${ps.length}">${ps.map((p) => `<figure>${pic(p)}</figure>`).join('')}</div>` : '';
  return c.wrap(`<div class="e23-box${fig ? '' : ' no-pic'}"><div class="e23-copy">${head(c)}<ul class="e23-list">${lis}</ul></div>${fig}</div>`);
};

// 24: 왼쪽 대상 칸 + 오른쪽 긴 설명 (문서형, 군집 14)
const cu24 = (c) => c.wrap(`${head(c)}<div class="e24-doc">${items(c).map((s, i) => {
  const dots = strList(s.목록);
  return `<div class="e24-row"><p class="e24-tag">${esc(isBlank(s.대상) ? `STEP ${pad2(i + 1)}` : s.대상)}</p><div class="e24-body"><h4>${esc(s.제목)}</h4>${p_(s.글)}${dots.length ? `<ul>${dots.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}</div></div>`;
}).join('')}</div>`);

// 25: 어두운 판 · 대상별 과정 칩 (군집 15)
const cu25 = (c) => {
  const groups = new Map();
  for (const s of items(c)) { const k = isBlank(s.대상) ? '전체 과정' : str(s.대상); groups.set(k, [...(groups.get(k) ?? []), s]); }
  const body = [...groups].map(([k, arr]) => `<div class="e25-g"><p class="e25-k">${esc(k)}</p><ul>${arr.map((s) => `<li>${isBlank(s.링크) ? esc(s.제목) : `<a href="${href(s.링크)}">${esc(s.제목)}</a>`}</li>`).join('')}</ul></div>`).join('');
  return c.wrap(`<div class="e25-panel">${head(c)}${body}</div>`);
};

// 26: 번호 동그라미 빠른 안내 칸 3열 (군집 17)
const cu26 = (c) => c.wrap(`${head(c)}<div class="e26-grid">${items(c).map((s, i) => {
  const inner = `<span class="e26-no">${pad2(i + 1)}</span><span class="e26-txt"><b>${esc(s.제목)}</b>${span(s.대상, 'e26-for')}</span>${isBlank(s.링크) ? '' : '<span class="e26-go" aria-hidden="true">→</span>'}`;
  return isBlank(s.링크) ? `<div class="e26-cell">${inner}</div>` : `<a class="e26-cell" href="${href(s.링크)}">${inner}</a>`;
}).join('')}</div>`);

// 27: 과정 표 (군집 18) — 휴대폰에서는 줄마다 카드로 쌓는다
const cu27 = (c) => {
  const all = items(c);
  const cols = [['단계', (s, i) => (isBlank(s.단계) ? i + 1 : s.단계)], ['과정', (s) => s.제목], ['대상', (s) => s.대상], ['내용', (s) => s.글]]
    .filter(([, f]) => all.some((s, i) => !isBlank(f(s, i))));
  return c.wrap(`${head(c)}<table class="e-tbl e27-tbl"><thead><tr>${cols.map(([k]) => `<th scope="col">${k}</th>`).join('')}</tr></thead><tbody>${all.map((s, i) => `<tr>${cols.map(([k, f]) => `<td data-th="${k}">${esc(f(s, i))}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
};

// 28: 가운데 흰 판 · 흐름 화살표 칩 (군집 25)
const cu28 = (c) => c.wrap(`<div class="e28-card">${head(c)}<ol class="e28-flow">${items(c).map((s, i) => `<li><span class="e28-no">${pad2(i + 1)}</span><b>${esc(s.제목)}</b>${span(s.대상, 'e28-for')}</li>`).join('')}</ol></div>`);

// 표를 휴대폰에서 카드로 쌓는 공통 규칙 (가로 넘침 없음)
const STACK = (sel) => `@media (max-width: 720px) {
  ${sel} thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  ${sel}, ${sel} tbody, ${sel} tr, ${sel} td { display: block; width: 100%; }
  ${sel} tr { padding: 14px 4px; border-bottom: 1px solid var(--line); }
  ${sel} td { display: grid; grid-template-columns: 6.5em minmax(0, 1fr); gap: 10px; padding: 4px 0 !important; border: 0 !important; text-align: left !important; overflow-wrap: anywhere; }
  ${sel} td::before { content: attr(data-th); font-size: .82rem; font-weight: 700; color: var(--muted); }
  ${sel} td[data-th=""] { grid-template-columns: minmax(0, 1fr); }
  ${sel} td[data-th=""]::before { display: none; }
}`;

const CU_CSS = `/* 커리큘럼 17~28 (T-110) */
.sec-curri :is(.e17-list, .e19-list, .e21-rows, .e23-list, .e28-flow, .e24-body ul, .e25-g ul) { list-style: none; margin: 0; padding: 0; }
/* 17 */
.sec-curri.v17 .e17-wrap { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: clamp(32px, 6vw, 96px); align-items: start; }
.sec-curri.v17 .sec-head { margin: 0; }
.sec-curri.v17 .e17-list li { padding: 18px 0; border-bottom: 1px solid var(--line); }
.sec-curri.v17 .e17-list li:first-child { padding-top: 4px; }
.sec-curri.v17 .e17-list h4 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; margin: 0; font-size: 1rem; }
.sec-curri.v17 .e17-for { font-size: .8rem; font-weight: 600; color: var(--brand-text); }
.sec-curri.v17 .e17-list p { margin: 4px 0 0; font-size: .9rem; }
/* 18 */
.sec-curri.v18 .e18-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); }
.sec-curri.v18 .e18-col { display: flex; flex-direction: column; min-width: 0; padding: 4px 24px 0; border-left: 1px solid var(--line); }
.sec-curri.v18 .e18-col:first-child { border-left: 0; padding-left: 0; }
.sec-curri.v18 .e18-for { font-size: .78rem; color: var(--muted); }
.sec-curri.v18 .e18-col h4 { margin: 6px 0 0; font-weight: 600; line-height: 1.45; }
.sec-curri.v18 .e18-col p { font-size: .9rem; }
.sec-curri.v18 .e18-pic { margin: auto 0 0; padding-top: 24px; }
.sec-curri.v18 .e18-pic img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius); }
/* 19 */
.sec-curri.v19 .e19-list { display: grid; gap: 28px; }
.sec-curri.v19 .e19-top { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
.sec-curri.v19 .e19-no { width: 26px; height: 26px; font-size: .8rem; }
.sec-curri.v19 .e19-top h4 { margin: 0; font-size: 1.02rem; }
.sec-curri.v19 .e19-boxes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.sec-curri.v19 .e19-boxes > div { display: grid; grid-template-columns: 4.5em minmax(0, 1fr); gap: 12px; align-items: center; padding: 16px 18px; background: var(--bg-alt); border-radius: calc(var(--radius) / 2); font-size: .9rem; }
.sec-curri.v19 .e19-boxes > div:only-child { grid-column: 1 / -1; }
.sec-curri.v19 .e19-boxes b { font-size: .82rem; }
.sec-curri.v19 .e19-boxes span { color: var(--muted); }
/* 20 */
.sec-curri.v20 .e20-panel { --text: var(--dark-text); --muted: var(--dark-muted); --brand-text: var(--dark-ink); padding: clamp(32px, 5vw, 56px); background: var(--dark-bg); color: var(--dark-text); border-radius: var(--radius); }
.sec-curri.v20 .sec-head { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px 48px; align-items: start; text-align: left; }
.sec-curri.v20 .sec-head > * { margin: 0; }
.sec-curri.v20 .e20-cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); border-top: 1px solid rgb(255 255 255 / .16); }
.sec-curri.v20 .e20-cols article { padding: 24px 24px 4px; border-left: 1px solid rgb(255 255 255 / .16); }
.sec-curri.v20 .e20-cols article:first-child { padding-left: 0; border-left: 0; }
.sec-curri.v20 .e20-lab { margin: 0 0 10px; font-size: .74rem; font-weight: 700; letter-spacing: .08em; color: var(--dark-ink); }
.sec-curri.v20 .e20-cols h4 { margin: 0 0 8px; color: var(--dark-text); }
.sec-curri.v20 .e20-cols p:not(.e20-lab) { margin: 0; font-size: .9rem; color: var(--dark-muted); }
/* 21 */
.sec-curri.v21 .e21-wrap { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0; align-items: stretch; }
.sec-curri.v21 .e21-wrap.no-pic { grid-template-columns: minmax(0, 1fr); }
.sec-curri.v21 .e21-pic { margin: 0; min-height: 280px; }
.sec-curri.v21 .e21-pic img { width: 100%; height: 100%; object-fit: cover; border-radius: var(--radius) 0 0 var(--radius); display: block; }
.sec-curri.v21 .e21-panel { --text: var(--brand-contrast); --muted: color-mix(in srgb, var(--brand-contrast) 75%, transparent); padding: clamp(28px, 4vw, 48px); background: var(--brand); color: var(--brand-contrast); border-radius: 0 var(--radius) var(--radius) 0; }
.sec-curri.v21 .no-pic .e21-panel { border-radius: var(--radius); }
.sec-curri.v21 .e21-panel .sec-head { margin-bottom: 1.5rem; }
.sec-curri.v21 .e21-rows { display: grid; gap: 8px; }
.sec-curri.v21 .e21-rows li { display: grid; grid-template-columns: 2.4em auto minmax(0, 1fr); gap: 4px 14px; align-items: baseline; padding: 12px 16px; border: 1px solid color-mix(in srgb, var(--brand-contrast) 22%, transparent); border-radius: calc(var(--radius) / 2); font-size: .92rem; }
.sec-curri.v21 .e21-no { font-weight: 800; font-size: .8rem; }
.sec-curri.v21 .e21-t { color: color-mix(in srgb, var(--brand-contrast) 78%, transparent); font-size: .86rem; }
/* 22 */
.sec-curri.v22 .e22-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 16px; }
.sec-curri.v22 .e22-grid article { display: grid; align-content: start; justify-items: center; gap: 8px; min-height: 200px; padding: 26px 16px; text-align: center; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); }
.sec-curri.v22 .e22-grid h4 { width: 100%; margin: 0 0 6px; padding-bottom: 14px; border-bottom: 1px solid var(--line); }
.sec-curri.v22 .e22-for { font-weight: 700; font-size: .92rem; }
.sec-curri.v22 .e22-grid p { margin: 0; font-size: .84rem; }
/* 23 */
.sec-curri.v23 .e23-box { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(28px, 5vw, 64px); align-items: center; padding: clamp(28px, 5vw, 56px); background: var(--brand-soft); border-radius: var(--radius); }
.sec-curri.v23 .e23-box.no-pic { grid-template-columns: minmax(0, 1fr); }
.sec-curri.v23 .sec-head { margin-bottom: 1.5rem; }
.sec-curri.v23 .e23-list { display: grid; gap: 10px; }
.sec-curri.v23 .e23-list li { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; padding-left: 16px; border-left: 3px solid var(--brand); }
.sec-curri.v23 .e23-for { padding: 2px 10px; border-radius: 999px; background: var(--surface); color: var(--brand-text); font-size: .78rem; font-weight: 600; }
.sec-curri.v23 .e23-pics { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; padding: 10px; background: var(--surface); border-radius: var(--radius); box-shadow: var(--shadow); }
.sec-curri.v23 .e23-pics.n1 { grid-template-columns: minmax(0, 1fr); }
.sec-curri.v23 .e23-pics.n3 figure:first-child { grid-column: 1 / -1; }
.sec-curri.v23 .e23-pics figure { margin: 0; }
.sec-curri.v23 .e23-pics img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: calc(var(--radius) / 2); }
.sec-curri.v23 .e23-pics.n3 figure:first-child img { aspect-ratio: 16 / 7; }
/* 24 */
.sec-curri.v24 .e24-doc { display: grid; gap: 40px; }
.sec-curri.v24 .e24-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 3fr); gap: 16px 48px; align-items: start; }
.sec-curri.v24 .e24-tag { margin: 0; padding: 6px 12px; background: var(--brand-soft); color: var(--brand-text); font-size: .86rem; font-weight: 700; border-radius: 4px; }
.sec-curri.v24 .e24-body h4 { margin: 4px 0 6px; font-size: 1rem; }
.sec-curri.v24 .e24-body p { margin: 0; line-height: var(--leading); }
.sec-curri.v24 .e24-body ul { display: grid; gap: 4px; margin-top: 12px; font-size: .92rem; color: var(--muted); }
.sec-curri.v24 .e24-body li::before { content: '· '; color: var(--brand-text); font-weight: 800; }
/* 25 */
.sec-curri.v25 .e25-panel { padding: clamp(28px, 4vw, 48px); background: var(--dark-bg); color: var(--dark-text); border-radius: calc(var(--radius) * 1.5); --text: var(--dark-text); --muted: var(--dark-muted); }
.sec-curri.v25 .sec-head { text-align: center; margin-bottom: 2rem; }
.sec-curri.v25 .e25-g + .e25-g { margin-top: 24px; }
.sec-curri.v25 .e25-k { margin: 0 0 12px; font-size: .88rem; font-weight: 700; }
.sec-curri.v25 .e25-k::before { content: ''; display: inline-block; width: 6px; height: 6px; margin-right: 8px; vertical-align: middle; border-radius: 50%; background: var(--dark-accent); }
.sec-curri.v25 .e25-g ul { display: flex; flex-wrap: wrap; gap: 8px; }
.sec-curri.v25 .e25-g li > * , .sec-curri.v25 .e25-g li { font-size: .86rem; }
.sec-curri.v25 .e25-g li { padding: 7px 16px; border-radius: 999px; background: var(--dark-surface); border: 1px solid rgb(255 255 255 / .14); }
.sec-curri.v25 .e25-g a { color: inherit; text-decoration: none; }
/* 26 */
.sec-curri.v26 .e26-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.sec-curri.v26 .e26-cell { display: flex; align-items: center; gap: 14px; min-width: 0; padding: 18px 20px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); color: inherit; text-decoration: none; transition: transform .2s ease, box-shadow .2s ease; }
.sec-curri.v26 a.e26-cell:hover { transform: translateY(-2px); box-shadow: var(--shadow-hover); }
.sec-curri.v26 .e26-no { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); font-size: .74rem; font-weight: 800; }
.sec-curri.v26 .e26-txt { display: grid; min-width: 0; flex: 1; }
.sec-curri.v26 .e26-txt b { overflow-wrap: anywhere; }
.sec-curri.v26 .e26-for { font-size: .8rem; color: var(--muted); }
.sec-curri.v26 .e26-go { color: var(--brand-text); font-weight: 700; }
/* 27 */
.sec-curri.v27 .e27-tbl { width: 100%; border-collapse: collapse; border-top: 2px solid var(--text); font-size: .95rem; }
.sec-curri.v27 .e27-tbl th { padding: 14px 16px; background: var(--bg-alt); border-bottom: 1px solid var(--line); font-size: .86rem; font-weight: 700; text-align: left; }
.sec-curri.v27 .e27-tbl td { padding: 16px; border-bottom: 1px solid var(--line); vertical-align: top; }
.sec-curri.v27 .e27-tbl td[data-th="단계"] { width: 5em; font-weight: 800; color: var(--brand-text); }
.sec-curri.v27 .e27-tbl td[data-th="과정"] { font-weight: 700; }
.sec-curri.v27 .e27-tbl td[data-th="내용"] { color: var(--muted); }
${STACK('.sec-curri.v27 .e27-tbl')}
/* 28 */
.sec-curri.v28 .e28-card { max-width: 820px; margin: 0 auto; padding: clamp(28px, 5vw, 56px); background: var(--surface); border-radius: calc(var(--radius) * 1.5); box-shadow: var(--shadow-hover); text-align: center; }
.sec-curri.v28 .sec-head { text-align: center; }
.sec-curri.v28 .e28-flow { display: flex; flex-wrap: wrap; justify-content: center; gap: 14px 30px; }
.sec-curri.v28 .e28-flow li { position: relative; display: grid; justify-items: center; align-content: start; gap: 6px; width: 120px; padding: 16px 8px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--bg-alt); }
.sec-curri.v28 .e28-flow li + li::before { content: '›'; position: absolute; left: -22px; top: 50%; transform: translateY(-50%); color: var(--muted); font-size: 1.2rem; }
.sec-curri.v28 .e28-no { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 10px; background: var(--brand-soft); color: var(--brand-text); font-size: .78rem; font-weight: 800; }
.sec-curri.v28 .e28-flow b { font-size: .9rem; line-height: 1.35; overflow-wrap: anywhere; }
.sec-curri.v28 .e28-for { font-size: .74rem; color: var(--muted); }
@media (max-width: 960px) {
  .sec-curri.v18 .e18-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: 32px; }
  .sec-curri.v18 .e18-col:nth-child(odd) { border-left: 0; padding-left: 0; }
  .sec-curri.v26 .e26-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 720px) {
  .sec-curri.v17 .e17-wrap, .sec-curri.v21 .e21-wrap, .sec-curri.v23 .e23-box, .sec-curri.v24 .e24-row, .sec-curri.v20 .sec-head { grid-template-columns: minmax(0, 1fr); }
  .sec-curri.v18 .e18-grid, .sec-curri.v19 .e19-boxes, .sec-curri.v26 .e26-grid { grid-template-columns: minmax(0, 1fr); }
  .sec-curri.v18 .e18-col { padding: 0 0 24px; border-left: 0; border-bottom: 1px solid var(--line); }
  .sec-curri.v18 .e18-pic { padding-top: 16px; }
  .sec-curri.v20 .e20-cols article { padding: 20px 0 4px; border-left: 0; border-top: 1px solid rgb(255 255 255 / .16); }
  .sec-curri.v20 .e20-cols article:first-child { border-top: 0; }
  .sec-curri.v21 .e21-pic { min-height: 0; }
  .sec-curri.v21 .e21-pic img { aspect-ratio: 16 / 10; border-radius: var(--radius) var(--radius) 0 0; }
  .sec-curri.v21 .e21-panel { border-radius: 0 0 var(--radius) var(--radius); }
  .sec-curri.v21 .e21-rows li { grid-template-columns: 2.4em minmax(0, 1fr); }
  .sec-curri.v21 .e21-t { grid-column: 2; }
  .sec-curri.v24 .e24-doc { gap: 28px; }
  .sec-curri.v24 .e24-tag { justify-self: start; }
  .sec-curri.v28 .e28-flow { flex-direction: column; align-items: center; gap: 30px; }
  .sec-curri.v28 .e28-flow li { width: min(100%, 240px); }
  .sec-curri.v28 .e28-flow li + li::before { content: '⌄'; left: 50%; top: -26px; transform: translateX(-50%); line-height: 1; }
}`;

// ═════════════════ 시간표 13·14 ═════════════════
// 13: 대상별 카드 · 머리 띠 + 개강일 배지 + 반 이름 / 시간 (시간표 군집 4, brands 1)
const tt13 = (c) => {
  const groups = new Map();
  for (const it of items(c)) { const k = isBlank(it.대상) ? '' : str(it.대상); groups.set(k, [...(groups.get(k) ?? []), it]); }
  const cards = [...groups].map(([k, arr]) => `<article class="t13-card"><div class="t13-head"><p>${k ? esc(k) : '전체 반'}</p><span>${pad2(arr.length)}</span></div><ul>${arr.map((it) => {
    const badge = isBlank(it.개강) ? dayText(it.요일) : str(it.개강);
    return `<li>${isBlank(badge) ? '' : `<span class="t13-badge">${esc(badge)}</span>`}<div class="t13-row"><b>${esc(it.반)}</b><span class="t13-time">${esc(it.시간)}</span></div></li>`;
  }).join('')}</ul></article>`).join('');
  return c.wrap(`${head(c)}<div class="t13-grid">${cards}</div>`);
};

// 14: 모집 반 카드 2열 · 대상/상태 배지 + 정보 줄 + 자세히 링크 (시간표 군집 9, brands 1)
const tt14 = (c) => c.wrap(`${head(c)}<div class="t14-grid">${items(c).map((it) => {
  const info = [['요일', dayText(it.요일)], ['시간', it.시간], ['선생님', it.선생님], ['강의실', it.장소], ['정원', it.정원], ['수강료', it.금액]].filter(([, v]) => !isBlank(v));
  const top = `${span(it.대상, 't14-for')}${span(it.상태, 't14-state')}`;
  return `<article class="t14-card">${top ? `<div class="t14-top">${top}</div>` : ''}<h4>${esc(it.반)}</h4><dl>${info.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${isBlank(it.링크) ? '' : `<a class="t14-more" href="${href(it.링크)}">자세히 보기 <span aria-hidden="true">›</span></a>`}</article>`;
}).join('')}</div>`);

const TT_CSS = `/* 시간표 13·14 (T-110) */
.sec-timetable.v13 .t13-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 20px; }
.sec-timetable.v13 .t13-card { overflow: hidden; background: var(--surface); border: var(--card-line); border-top: 4px solid var(--brand); border-radius: var(--radius); }
.sec-timetable.v13 .t13-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 18px 24px; background: var(--brand-soft); }
.sec-timetable.v13 .t13-head p { margin: 0; font-size: 1.25rem; font-weight: 700; color: var(--brand-text); }
.sec-timetable.v13 .t13-head span { font-weight: 800; color: var(--brand-text); }
.sec-timetable.v13 .t13-card ul { list-style: none; margin: 0; padding: 0 24px; }
.sec-timetable.v13 .t13-card li { padding: 18px 0; border-bottom: 1px solid var(--line); }
.sec-timetable.v13 .t13-card li:last-child { border-bottom: 0; }
.sec-timetable.v13 .t13-badge { display: inline-block; margin-bottom: 10px; padding: 3px 10px; border-radius: 4px; background: var(--brand-soft); color: var(--brand-text); font-size: .8rem; font-weight: 700; }
.sec-timetable.v13 .t13-row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 4px 16px; }
.sec-timetable.v13 .t13-row b { font-size: 1.05rem; }
.sec-timetable.v13 .t13-time { font-size: 1.05rem; color: var(--muted); font-variant-numeric: tabular-nums; }
.sec-timetable.v14 .t14-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.sec-timetable.v14 .t14-card { display: flex; flex-direction: column; min-width: 0; padding: 24px 26px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); }
.sec-timetable.v14 .t14-top { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
.sec-timetable.v14 .t14-for { padding: 2px 10px; border-radius: 4px; background: var(--brand-soft); color: var(--brand-text); font-size: .78rem; font-weight: 700; }
.sec-timetable.v14 .t14-state { margin-left: auto; padding: 2px 10px; border-radius: 999px; border: 1px solid var(--brand); color: var(--brand-text); font-size: .76rem; font-weight: 700; }
.sec-timetable.v14 .t14-card h4 { margin: 0 0 14px; font-size: 1.3rem; }
.sec-timetable.v14 dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 16px; margin: 0 0 18px; font-size: .9rem; }
.sec-timetable.v14 dl div { display: flex; gap: 10px; min-width: 0; }
.sec-timetable.v14 dt { flex: none; color: var(--muted); }
.sec-timetable.v14 dt::before { content: ''; display: inline-block; width: 5px; height: 5px; margin-right: 6px; vertical-align: middle; border-radius: 50%; background: var(--brand); }
.sec-timetable.v14 dd { margin: 0; font-weight: 600; overflow-wrap: anywhere; }
.sec-timetable.v14 .t14-more { margin-top: auto; padding-top: 14px; border-top: 1px solid var(--line); font-size: .88rem; font-weight: 600; color: var(--brand-text); text-decoration: none; }
@media (max-width: 720px) {
  .sec-timetable.v14 .t14-grid { grid-template-columns: minmax(0, 1fr); }
  .sec-timetable.v13 .t13-card ul, .sec-timetable.v13 .t13-head { padding-left: 18px; padding-right: 18px; }
}
@media (max-width: 420px) { .sec-timetable.v14 dl { grid-template-columns: minmax(0, 1fr); } }`;

// ═════════════════ 수강료 9·10 ═════════════════
// 9: 왼쪽 정렬 가격 카드 · 정가 줄긋기 + 점 목록 (수강료 군집 8, brands 1)
const fe9 = (c) => c.wrap(`${head(c)}<div class="f9-grid">${items(c).map((f) => {
  const dots = strList(f.글);
  return `<article class="f9-card"><h4>${esc(f.과정)}</h4>${p_(f.횟수, 'f9-cnt')}<div class="f9-price">${isBlank(f.정가) ? '' : `<s>${esc(f.정가)}</s>`}<strong class="amt">${esc(f.금액)}</strong></div>${dots.length ? `<ul>${dots.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}</article>`;
}).join('')}</div>`);

// 10: 가로 큰 카드 · 왼쪽 과정·혜택 / 오른쪽 가격·버튼 (수강료 군집 10, brands 1)
const fe10 = (c) => c.wrap(`${head(c)}<div class="f10-list">${items(c).map((f) => {
  const dots = strList(f.글);
  const btn = isBlank(f.링크) && isBlank(f.버튼글자) ? '' : `<a class="f10-btn" href="${href(f.링크 || '#consult')}">${esc(isBlank(f.버튼글자) ? '상담 신청' : f.버튼글자)} <span aria-hidden="true">›</span></a>`;
  return `<article class="f10-card"><div class="f10-main"><h4>${esc(f.과정)}</h4>${dots.length ? `<ul>${dots.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}</div><div class="f10-side">${p_(f.횟수, 'f10-cnt')}${isBlank(f.정가) ? '' : `<s>${esc(f.정가)}</s>`}<strong class="amt">${esc(f.금액)}</strong>${btn}</div></article>`;
}).join('')}</div>`);

const FE_CSS = `/* 수강료 9·10 (T-110) */
.sec-fees.v9 .f9-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); gap: 16px; }
.sec-fees.v9 .f9-card { min-width: 0; padding: 24px 22px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); }
.sec-fees.v9 .f9-card h4 { margin: 0; font-size: 1.15rem; }
.sec-fees.v9 .f9-cnt { margin: 4px 0 0; font-size: .84rem; color: var(--muted); }
.sec-fees.v9 .f9-price { display: grid; gap: 2px; margin: 18px 0 16px; }
.sec-fees.v9 .f9-price s { font-size: .86rem; color: var(--muted); }
.sec-fees.v9 .f9-price .amt { font-size: 1.6rem; color: var(--text); font-variant-numeric: tabular-nums; }
.sec-fees.v9 .f9-card ul { list-style: none; margin: 0; padding: 14px 0 0; border-top: 1px solid var(--line); display: grid; gap: 4px; font-size: .86rem; color: var(--muted); }
.sec-fees.v9 .f9-card li::before { content: '•'; margin-right: 6px; color: var(--brand-text); }
.sec-fees.v10 .f10-list { display: grid; gap: 16px; }
.sec-fees.v10 .f10-card { display: grid; grid-template-columns: minmax(0, 3fr) minmax(220px, 2fr); overflow: hidden; border: 2px solid var(--brand); border-radius: var(--radius); background: var(--surface); }
.sec-fees.v10 .f10-main { padding: 26px 30px; }
.sec-fees.v10 .f10-main h4 { margin: 0 0 14px; font-size: 1.35rem; color: var(--brand-text); }
.sec-fees.v10 .f10-main ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.sec-fees.v10 .f10-main li { position: relative; padding-left: 22px; }
.sec-fees.v10 .f10-main li::before { content: ''; position: absolute; left: 2px; top: .35em; width: 10px; height: 6px; border-left: 2px solid var(--brand); border-bottom: 2px solid var(--brand); transform: rotate(-45deg); }
.sec-fees.v10 .f10-side { display: grid; align-content: center; justify-items: start; gap: 4px; padding: 26px 30px; background: var(--bg-alt); }
.sec-fees.v10 .f10-cnt { margin: 0; font-size: .9rem; font-weight: 600; }
.sec-fees.v10 .f10-side s { font-size: .9rem; color: var(--muted); }
.sec-fees.v10 .f10-side .amt { font-size: 1.8rem; color: var(--text); font-variant-numeric: tabular-nums; }
.sec-fees.v10 .f10-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; width: 100%; min-height: var(--btn-h); margin-top: 12px; padding: 0 18px; border-radius: var(--btn-radius); background: var(--brand); color: var(--brand-contrast); font-weight: 700; text-decoration: none; }
@media (max-width: 720px) {
  .sec-fees.v10 .f10-card { grid-template-columns: minmax(0, 1fr); }
  .sec-fees.v10 .f10-main, .sec-fees.v10 .f10-side { padding: 22px 20px; }
}`;

// ═════════════════ 새 블록: 비교표 ═════════════════
const CMP_SAMPLE = {
  제목: '과정별 한눈에 비교',
  소개: '학년과 목표에 맞는 반을 표로 비교해 보세요.',
  열: ['구분', '기본반', '심화반', '내신 집중반'],
  행: [
    ['대상', '중1~중2', '중2~중3', '고1~고2'],
    ['수업 횟수', '주 2회', '주 3회', '주 3회 + 주말'],
    ['반 인원', '8명', '6명', '6명'],
    ['교재', '개념서', '심화 문제집', '학교별 기출'],
    ['클리닉', '○', '○', '○'],
    ['모의고사', '–', '○', '○'],
  ],
  강조열: 3,
  아래글: '반 배정은 레벨 테스트 후 상담으로 정합니다.',
  탭: ['중등', '고등', '방학 특강'],
  사진: ['images/class1.jpg'],
  버튼글자: '전체 과정 보기', 버튼링크: '#curriculum',
};
const cmpCols = (c) => list(c.props.열).map((x) => str(typeof x === 'string' ? x : x?.이름 ?? x?.제목));
/** 행 → 칸 배열 (배열 · {칸:[…]} · {열이름: 값} 모두 받음) */
const cmpRows = (c) => {
  const cols = cmpCols(c);
  return list(c.props.행).map((r) => (Array.isArray(r) ? r : Array.isArray(r?.칸) ? r.칸 : r && typeof r === 'object' ? cols.map((k) => r[k]) : [r]))
    .map((r) => r.map((x) => str(x))).filter((r) => r.some((x) => !isBlank(x)));
};
const cmpWidth = (c) => Math.max(cmpCols(c).length, ...cmpRows(c).map((r) => r.length), 1);
const hiCol = (c) => { const n = Number(c.props.강조열); return Number.isInteger(n) && n > 0 ? n - 1 : -1; };
const cmpNote = (c) => p_(c.props.아래글, 'cm-note');
const cmpBtn = (c) => (isBlank(c.props.버튼글자) ? '' : `<p class="cm-btnrow"><a class="cm-btn" href="${href(c.props.버튼링크 || '#')}">${esc(c.props.버튼글자)} <span aria-hidden="true">›</span></a></p>`);
/** 기본 표. opts.num: 앞에 번호 열, opts.first: 첫 칸을 th 로 */
const cmpTable = (c, cls, opts = {}) => {
  const cols = cmpCols(c); const w = cmpWidth(c); const hi = hiCol(c);
  const names = Array.from({ length: w }, (_, j) => cols[j] ?? '');
  const hasHead = names.some((x) => !isBlank(x));
  const thead = hasHead ? `<thead><tr>${opts.num ? '<th scope="col" class="cm-num">번호</th>' : ''}${names.map((k, j) => `<th scope="col"${j === hi ? ' class="hi"' : ''}>${esc(k)}</th>`).join('')}</tr></thead>` : '';
  const rows = cmpRows(c).map((r, i) => `<tr>${opts.num ? `<td class="cm-num" data-th="">${i + 1}</td>` : ''}${names.map((k, j) => {
    const v = r[j] ?? '';
    const mark = v === '○' || v === 'O' ? ' mk-on' : v === '–' || v === '-' || v === '×' || v === 'X' ? ' mk-off' : '';
    const cl = `${j === hi ? 'hi' : ''}${mark}`.trim();
    return j === 0 && opts.first ? `<th scope="row" data-th="${esc(k)}"${cl ? ` class="${cl}"` : ''}>${esc(v)}</th>` : `<td data-th="${esc(k)}"${cl ? ` class="${cl}"` : ''}>${esc(v)}</td>`;
  }).join('')}</tr>`).join('');
  return `<table class="cm-tbl ${cls}">${thead}<tbody>${rows}</tbody></table>`;
};

// 1: 기본 줄 표 · 위 굵은 선 + 가운데 칸 + 아래 버튼 (군집 1)
const cm1 = (c) => c.wrap(`${head(c)}${cmpTable(c, 'cm1')}${cmpNote(c)}${cmpBtn(c)}`);
// 2: 왼쪽 사진 + 오른쪽 번호 줄 (군집 2)
const cm2 = (c) => {
  const p = photos(c.props.사진)[0];
  const rows = cmpRows(c).map((r, i) => `<li><span class="cm2-no">${pad2(i + 1)}</span><div><b>${esc(r[0])}</b>${r.slice(1).filter((x) => !isBlank(x)).length ? `<span>${r.slice(1).filter((x) => !isBlank(x)).map(esc).join(' · ')}</span>` : ''}</div></li>`).join('');
  return c.wrap(`<div class="cm2-wrap${p ? '' : ' no-pic'}">${p ? `<figure class="cm2-pic">${pic(p)}</figure>` : ''}<div>${head(c)}<ol class="cm2-list">${rows}</ol>${cmpNote(c)}</div></div>`);
};
// 3: 열마다 상자로 나란히 비교 (군집 3) — 첫 열은 '구분'으로 본다(3열 이상일 때)
const cm3 = (c) => {
  const cols = cmpCols(c); const rows = cmpRows(c); const w = cmpWidth(c);
  const lead = w >= 3;
  const start = lead ? 1 : 0; const hi = hiCol(c);
  const boxes = Array.from({ length: w - start }, (_, k) => k + start).map((j) => {
    const lis = rows.filter((r) => !isBlank(r[j])).map((r) => `<li>${lead && !isBlank(r[0]) ? `<b>${esc(r[0])}</b>` : ''}<span>${esc(r[j])}</span></li>`).join('');
    return `<article class="cm3-box${j === hi ? ' hi' : ''}">${isBlank(cols[j]) ? '' : `<h4>${esc(cols[j])}</h4>`}<ul>${lis}</ul></article>`;
  }).join('');
  return c.wrap(`${head(c)}<div class="cm3-grid">${boxes}</div>${cmpNote(c)}`);
};
// 4: 게시판형 줄 표 · 번호 열 + 연한 머리줄 (군집 4)
const cm4 = (c) => c.wrap(`${head(c)}${cmpTable(c, 'cm4', { num: true })}${cmpNote(c)}`);
// 5: 대표색 머리줄 · 첫 칸 강조 · ○/– 표시 (군집 5)
const cm5 = (c) => c.wrap(`${head(c)}${cmpTable(c, 'cm5', { first: true })}${cmpNote(c)}`);
// 6: 어두운 바탕 · 가운데 제목 + 탭 + 표 (군집 6, brands 1)
const cm6 = (c) => {
  const tabs = list(c.props.탭).map((t) => str(typeof t === 'string' ? t : t?.글자 ?? t?.이름)).filter((t) => !isBlank(t));
  return c.wrap(`${head(c)}${tabs.length ? `<div class="cm6-tabs">${tabs.map((t, i) => `<span${i === 0 ? ' class="on"' : ''}>${esc(t)}</span>`).join('')}</div>` : ''}<div class="cm6-box">${cmpTable(c, 'cm6', { first: true })}</div>${cmpNote(c)}`, 'dark');
};

const 비교표 = {
  type: '비교표', kind: 'section', slug: 'compare', label: '비교표',
  easyName: '비교표·표 안내', group: '수업 안내', desc: '반·과정·혜택을 열과 행으로 나란히 비교하는 표',
  inputs: {
    ...titleInputs(CMP_SAMPLE.제목),
    열: { label: '열 이름 목록 (첫 칸은 보통 "구분")', type: 'list', default: CMP_SAMPLE.열 },
    행: { label: '행 목록 [[칸, 칸, …]] (○ 는 있음, – 는 없음으로 보임)', type: 'list', default: CMP_SAMPLE.행 },
    강조열: { label: '대표색으로 칠할 열 번호 (1부터, 비우면 없음)', type: 'number' },
    아래글: { label: '표 아래 작은 안내 한 줄', type: 'text' },
    사진: { label: '옆 사진 (모양 2)', type: 'list', default: '{학원.사진}' },
    탭: { label: '위 탭 이름 목록 (모양 6, 첫째가 켜짐)', type: 'list' },
    버튼글자: { label: '아래 버튼 글자 (모양 1)', type: 'text' },
    버튼링크: { label: '아래 버튼 링크 (모양 1)', type: 'link' },
  },
  sample: CMP_SAMPLE,
  emptyWhen: (p) => list(p.행).length === 0, emptyReason: '표에 넣을 행이 하나도 없습니다',
  variants: [
    { id: 1, name: '기본 줄 표', 묶음: '줄 표', usage: 10, source: 'shots/65fcd007445c/p2_s02.jpg', html: cm1 },
    { id: 2, name: '사진 옆 번호 줄', 묶음: '사진 강조', usage: 2, source: 'shots/bedd3b8ed04c/p0_s10.jpg', html: cm2 },
    { id: 3, name: '열마다 상자 비교', 묶음: '나란히 비교', usage: 2, source: 'shots/89d814932b9d/p1_s03.jpg', html: cm3 },
    { id: 4, name: '게시판형 번호 표', 묶음: '줄 표', usage: 2, source: 'shots/63777222a374/p2_s02.jpg', html: cm4 },
    { id: 5, name: '색 머리줄 ○ 표', 묶음: '색 강조', usage: 2, source: 'shots/f48641f2612f/p1_s11.jpg', html: cm5 },
    { id: 6, name: '어두운 바탕 탭 표', 묶음: '어두운 바탕', usage: 1, source: 'shots/07f0f0b0ea1f/p1_s08.jpg', html: cm6 },
  ],
  css: `/* 비교표 (T-110) */
.sec-compare .cm-tbl { width: 100%; border-collapse: collapse; font-size: .93rem; font-variant-numeric: tabular-nums; }
.sec-compare .cm-tbl :is(th, td) { padding: 14px 12px; border-bottom: 1px solid var(--line); text-align: center; vertical-align: middle; }
.sec-compare .cm-tbl thead th { font-size: .86rem; font-weight: 700; }
.sec-compare .cm-tbl .hi { background: var(--brand-soft); color: var(--brand-text); font-weight: 700; }
.sec-compare .cm-tbl .mk-on { color: var(--brand-text); font-weight: 800; }
.sec-compare .cm-tbl .mk-off { color: var(--muted); }
.sec-compare .cm-note { margin: 16px 0 0; font-size: .84rem; color: var(--muted); }
.sec-compare .cm-note::before { content: '※ '; }
/* 1 */
.sec-compare .cm1 { border-top: 2px solid var(--text); }
.sec-compare .cm1 thead th { color: var(--muted); }
.sec-compare .cm-btnrow { margin: 28px 0 0; text-align: center; }
.sec-compare .cm-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 22px; border: 1px solid var(--line); border-radius: var(--btn-radius); color: var(--text); font-size: .9rem; text-decoration: none; }
.sec-compare .cm-btn:hover { border-color: var(--text); }
/* 2 */
.sec-compare .cm2-wrap { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: clamp(28px, 5vw, 72px); align-items: center; }
.sec-compare .cm2-wrap.no-pic { grid-template-columns: minmax(0, 1fr); }
.sec-compare .cm2-pic { margin: 0; }
.sec-compare .cm2-pic img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius); }
.sec-compare .cm2-list { list-style: none; margin: 0; padding: 0; }
.sec-compare .cm2-list li { display: grid; grid-template-columns: 3em minmax(0, 1fr); gap: 12px; padding: 14px 0; border-bottom: 1px solid var(--line); }
.sec-compare .cm2-no { font-weight: 800; color: var(--brand-text); }
.sec-compare .cm2-list div { display: grid; gap: 2px; }
.sec-compare .cm2-list span:not(.cm2-no) { font-size: .9rem; color: var(--muted); }
/* 3 */
.sec-compare .cm3-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 0; border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; }
.sec-compare .cm3-box { min-width: 0; border-left: 1px solid var(--line); }
.sec-compare .cm3-box:first-child { border-left: 0; }
.sec-compare .cm3-box h4 { margin: 0; padding: 14px 20px; background: var(--bg-alt); border-bottom: 1px solid var(--line); font-size: .95rem; }
.sec-compare .cm3-box.hi h4 { background: var(--brand); color: var(--brand-contrast); }
.sec-compare .cm3-box ul { list-style: none; margin: 0; padding: 16px 20px 20px; display: grid; gap: 8px; font-size: .9rem; }
.sec-compare .cm3-box li { display: grid; grid-template-columns: 6em minmax(0, 1fr); gap: 10px; }
.sec-compare .cm3-box li:not(:has(b)) { grid-template-columns: minmax(0, 1fr); }
.sec-compare .cm3-box li b { font-weight: 600; color: var(--muted); font-size: .84rem; }
/* 4 */
.sec-compare .cm4 { border-top: 1px solid var(--text); font-size: .9rem; }
.sec-compare .cm4 thead th { background: var(--bg-alt); }
.sec-compare .cm4 :is(th, td) { padding: 12px 10px; }
.sec-compare .cm4 td:nth-child(2) { text-align: left; font-weight: 600; }
.sec-compare .cm4 .cm-num { width: 4em; color: var(--muted); }
/* 5 */
.sec-compare .cm5 thead th { background: var(--brand); color: var(--brand-contrast); border-bottom: 0; padding: 16px 12px; }
/* 강조 열 머리 칸: 대표색 줄 속에서 글자색·바탕색을 뒤집어 어떤 대표색이든 대비를 지킨다 (T-118) */
.sec-compare .cm5 thead th.hi { background: var(--text); color: var(--bg); }
.sec-compare .cm5 tbody :is(th, td) { padding: 16px 12px; border-left: 1px dashed var(--line); }
.sec-compare .cm5 tbody :is(th, td):first-child { border-left: 0; }
.sec-compare .cm5 tbody th { font-weight: 700; color: var(--brand-text); }
.sec-compare .cm5 tbody .mk-on { font-size: 1.1rem; }
/* 6 */
.sec-compare.v6 .sec-head { text-align: center; }
.sec-compare .cm6-tabs { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: -8px 0 24px; }
.sec-compare .cm6-tabs span { padding: 10px 22px; border-radius: calc(var(--radius) / 2); background: var(--surface); border: 1px solid var(--line); font-size: .9rem; font-weight: 600; color: var(--muted); }
.sec-compare .cm6-tabs .on { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }
.sec-compare .cm6-box { max-width: 880px; margin: 0 auto; padding: 8px; background: var(--surface); border-radius: var(--radius); }
.sec-compare .cm6 thead th { background: var(--brand); color: var(--brand-contrast); }
.sec-compare .cm6 tbody th { font-weight: 600; }
/* 어두운 바탕의 강조 열: 흐린 대표색 글자 대신 밝은 본문 글자 + 옅은 바탕, 머리 칸은 뒤집기 (T-118) */
.sec-compare .cm6 .hi { background: color-mix(in srgb, var(--text) 9%, transparent); color: var(--text); font-weight: 800; }
.sec-compare .cm6 thead th.hi { background: var(--text); color: var(--bg); }
.sec-compare.v6 .cm-note { text-align: center; }
@media (max-width: 720px) {
  .sec-compare .cm2-wrap { grid-template-columns: minmax(0, 1fr); }
  .sec-compare .cm3-box { border-left: 0; border-top: 1px solid var(--line); }
  .sec-compare .cm3-box:first-child { border-top: 0; }
  .sec-compare .cm-tbl th[scope="row"] { display: block; width: 100%; padding: 0 0 6px !important; border: 0 !important; text-align: left !important; font-size: 1rem; }
  .sec-compare .cm-tbl .hi { background: none; }
  .sec-compare .cm5 tbody tr { border-left: 4px solid var(--brand); padding-left: 12px; }
  .sec-compare .cm6-box { padding: 4px 14px; }
}
${STACK('.sec-compare .cm-tbl')}
@media (max-width: 720px) {
  .sec-compare .cm-tbl tr > td:first-child:not(.cm-num), .sec-compare .cm-tbl tr > .cm-num + td { grid-template-columns: minmax(0, 1fr); padding-bottom: 6px !important; font-size: 1rem; font-weight: 700; color: inherit; }
  .sec-compare .cm-tbl tr > td:first-child:not(.cm-num)::before, .sec-compare .cm-tbl tr > .cm-num + td::before { display: none; }
}`,
};

// ═════════════════ 새 블록: 교재 ═════════════════
const BOOK_SAMPLE = {
  제목: '수업 교재 안내',
  소개: '반마다 쓰는 교재와 학원에서 직접 만든 자료입니다.',
  항목: [
    { 제목: '개념 완성 노트', 대상: '중등', 저자: '학원 연구팀', 글: '단원별 핵심 개념과 기본 유형을 한 권에 정리했습니다.', 그림: 'images/book.jpg', 링크: '#consult' },
    { 제목: '내신 기출 모음', 대상: '고1~고2', 저자: '학원 연구팀', 글: '학교별 최근 3년 기출을 유형별로 묶었습니다.' },
    { 제목: '수능 실전 모의고사', 대상: '고3', 글: '실전 시간에 맞춰 푸는 회차별 모의고사입니다.' },
    { 제목: '어휘 매일 30', 대상: '전 학년', 글: '하루 30개씩 외우는 단어장입니다.' },
  ],
};
const books = (c) => objs(c.props.항목).filter((b) => !isBlank(b.제목));
/** 표지: 그림이 있으면 사진, 없으면 대표색 책 모양 칸(제목을 표지에 적는다) */
const cover = (b, cls = '') => {
  const p = photos(b.그림)[0];
  return p ? `<figure class="bk-cover ${cls}">${pic({ ...p, 설명: p.설명 || b.제목 })}</figure>`
    : `<figure class="bk-cover bk-ph ${cls}" aria-hidden="true"><span class="bk-t">${esc(b.제목)}</span>${isBlank(b.대상) ? '' : `<span class="bk-s">${esc(b.대상)}</span>`}</figure>`;
};
const bookLink = (b, txt = '자세히 보기') => (isBlank(b.링크) ? '' : `<a class="bk-link" href="${href(b.링크)}">${esc(isBlank(b.링크글자) ? txt : b.링크글자)} <span aria-hidden="true">›</span></a>`);

// 1: 표지 격자 · 아래 제목 (군집 2)
const bk1 = (c) => c.wrap(`${head(c)}<div class="bk1-grid">${books(c).map((b) => `<article>${cover(b)}${span(b.대상, 'bk-for')}<h4>${isBlank(b.링크) ? esc(b.제목) : `<a href="${href(b.링크)}">${esc(b.제목)}</a>`}</h4>${p_(b.저자, 'bk-by')}</article>`).join('')}</div>`);
// 2: 표지 옆 정보 카드 2열 (군집 3, brands 1)
const bk2 = (c) => c.wrap(`${head(c)}<div class="bk2-grid">${books(c).map((b) => `<article class="bk2-card">${cover(b)}<div class="bk2-info">${span(b.대상, 'bk-for')}<h4>${esc(b.제목)}</h4>${p_(b.저자, 'bk-by')}${p_(b.글, 'bk-text')}${bookLink(b)}</div></article>`).join('')}</div>`);
// 3: 큰 카드 2칸 · 가운데 제목 + 큰 표지 (군집 7, brands 1)
const bk3 = (c) => c.wrap(`${head(c)}<div class="bk3-grid">${books(c).map((b) => `<article class="bk3-card"><h4>${esc(b.제목)}</h4>${p_(b.글, 'bk-text')}${cover(b, 'bk3-cover')}${bookLink(b)}</article>`).join('')}</div>`);

const 교재 = {
  type: '교재', kind: 'section', slug: 'books', label: '교재',
  easyName: '교재·도서', group: '수업 안내', desc: '수업에서 쓰는 교재와 자체 제작 도서를 표지와 함께',
  inputs: {
    ...titleInputs(BOOK_SAMPLE.제목),
    항목: { label: '교재 목록 [{제목, 대상, 저자, 글, 그림, 링크}] (그림이 없으면 대표색 책 모양)', type: 'list', default: BOOK_SAMPLE.항목 },
  },
  sample: BOOK_SAMPLE,
  emptyWhen: (p) => objs(p.항목).filter((b) => !isBlank(b.제목)).length === 0, emptyReason: '교재가 하나도 없습니다',
  variants: [
    { id: 1, name: '표지 격자', 묶음: '표지 격자', usage: 2, source: 'shots/b223dc1ab5f0/p0_s06.jpg', html: bk1 },
    { id: 2, name: '표지 옆 정보 카드', 묶음: '좌우 나눔', usage: 1, source: 'shots/60fbbd4e5bf5/p0_s06.jpg', html: bk2 },
    { id: 3, name: '큰 카드 가운데 표지', 묶음: '큰 카드', usage: 1, source: 'shots/0ba92a5ae0c6/p1_s04.jpg', html: bk3 },
  ],
  css: `/* 교재 (T-110) */
.sec-books h4 { margin: 0; }
.sec-books .bk-cover { position: relative; margin: 0; aspect-ratio: 3 / 4; overflow: hidden; border-radius: 4px 8px 8px 4px; box-shadow: 0 10px 24px -12px color-mix(in srgb, var(--text) 45%, transparent); }
.sec-books .bk-cover img { display: block; width: 100%; height: 100%; object-fit: cover; }
.sec-books .bk-ph { display: flex; flex-direction: column; justify-content: space-between; padding: 18% 12% 12% 20%; background: var(--brand); color: var(--brand-contrast); }
.sec-books .bk-ph::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 9%; background: color-mix(in srgb, var(--brand) 70%, var(--text)); }
.sec-books .bk-ph::after { content: ''; position: absolute; left: 20%; right: 12%; top: 11%; height: 2px; background: color-mix(in srgb, var(--brand-contrast) 55%, transparent); }
.sec-books .bk-t { font-weight: 800; font-size: clamp(.9rem, 1.4vw, 1.15rem); line-height: 1.3; overflow-wrap: anywhere; }
.sec-books .bk-s { font-size: .74rem; opacity: .8; }
.sec-books .bk-for { display: inline-block; font-size: .78rem; font-weight: 700; color: var(--brand-text); }
.sec-books .bk-by { margin: 4px 0 0; font-size: .82rem; color: var(--muted); }
.sec-books .bk-text { margin: 8px 0 0; font-size: .9rem; color: var(--muted); line-height: var(--leading); }
.sec-books .bk-link { display: inline-flex; align-items: center; gap: 4px; margin-top: 14px; padding: 6px 14px; border: 1px solid var(--line); border-radius: 999px; font-size: .84rem; font-weight: 600; color: var(--text); text-decoration: none; }
.sec-books .bk-link:hover { border-color: var(--brand); color: var(--brand-text); }
/* 1 */
.sec-books .bk1-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(46%, 180px), 1fr)); gap: 32px 24px; }
.sec-books .bk1-grid article { min-width: 0; }
.sec-books .bk1-grid .bk-cover { margin-bottom: 14px; }
.sec-books .bk1-grid h4 { margin-top: 2px; font-size: 1rem; }
.sec-books .bk1-grid h4 a { color: inherit; text-decoration: none; }
/* 2 */
.sec-books .bk2-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.sec-books .bk2-card { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: 22px; align-items: start; padding: 22px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); }
.sec-books .bk2-card .bk-t { font-size: .82rem; }
.sec-books .bk2-info h4 { margin-top: 4px; font-size: 1.08rem; }
/* 3 */
.sec-books .bk3-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); gap: 20px; }
.sec-books .bk3-card { display: flex; flex-direction: column; align-items: center; padding: 36px 28px; text-align: center; background: var(--surface); border-radius: calc(var(--radius) * 1.5); box-shadow: var(--shadow); }
.sec-books .bk3-card h4 { font-size: var(--h-card); }
.sec-books .bk3-card .bk-text { max-width: 34em; }
.sec-books .bk3-cover { width: min(76%, 220px); margin-top: 24px; }
@media (max-width: 720px) {
  .sec-books .bk2-grid { grid-template-columns: minmax(0, 1fr); }
  .sec-books .bk2-card { grid-template-columns: 92px minmax(0, 1fr); gap: 16px; padding: 18px; }
  .sec-books .bk2-card .bk-ph { padding: 14% 8% 8% 16%; }
  .sec-books .bk2-card .bk-t { font-size: .7rem; }
  .sec-books .bk2-card .bk-s { display: none; }
}`,
};

export default {
  blocks: [비교표, 교재],
  shapes: [
    {
      type: '커리큘럼',
      variants: [
        { id: 17, name: '소개글 옆 줄 목록', 묶음: '좌우 나눔', usage: 10, source: 'shots/c78ba7ea37b3/p1_s03.jpg', html: cu17 },
        { id: 18, name: '세로선 4칸 · 아래 그림', 묶음: '사진 강조', usage: 19, source: 'shots/67f3428bcbf7/p2_s01.jpg', html: cu18 },
        { id: 19, name: '번호 제목 + 회색 칸', 묶음: '목록형', usage: 5, source: 'shots/19be7c4840d5/p1_s01.jpg', html: cu19 },
        { id: 20, name: '어두운 판 세 칸 단계', 묶음: '어두운 바탕', usage: 5, source: 'shots/bfcdbfbd76c3/p0_s04.jpg', html: cu20 },
        { id: 21, name: '사진 + 색 판 단계 줄', 묶음: '사진 강조', usage: 4, source: 'shots/f6c7d5387d48/p0_s03.jpg', html: cu21 },
        { id: 22, name: '가운데 기둥 카드', 묶음: '카드 격자', usage: 3, source: 'shots/97cf8a1b287c/p1_s02.jpg', html: cu22 },
        { id: 23, name: '연한 판 · 글과 사진', 묶음: '사진 강조', usage: 3, source: 'shots/b2789da02ca3/p2_s01.jpg', html: cu23 },
        { id: 24, name: '대상 칸 + 긴 설명', 묶음: '좌우 나눔', usage: 3, source: 'shots/4f545cd89091/p2_s00.jpg', html: cu24 },
        { id: 25, name: '대상별 과정 칩', 묶음: '어두운 바탕', usage: 3, source: 'shots/6ceb270123c9/p0_s02.jpg', html: cu25 },
        { id: 26, name: '번호 빠른 안내 칸', 묶음: '카드 격자', usage: 2, source: 'shots/88a5974c225c/p2_s03.jpg', html: cu26 },
        { id: 27, name: '과정 표', 묶음: '목록형', usage: 3, source: 'shots/53520a3751b0/p1_s02.jpg', html: cu27 },
        { id: 28, name: '흐름 화살표 칩', 묶음: '가운데 정렬', usage: 2, source: 'shots/3c44161d09cb/p1_s03.jpg', html: cu28 },
      ],
      css: CU_CSS,
    },
    {
      type: '시간표',
      variants: [
        { id: 13, name: '대상별 개강일 줄', 묶음: '목록형', usage: 1, source: 'shots/6a3899535172/p2_s07.jpg', html: tt13 },
        { id: 14, name: '모집 반 정보 카드', 묶음: '카드 격자', usage: 1, source: 'shots/ff505a6c1ec8/p1_s02.jpg', html: tt14 },
      ],
      css: TT_CSS,
    },
    {
      type: '수강료',
      variants: [
        { id: 9, name: '왼쪽 정렬 가격 카드', 묶음: '카드 격자', usage: 1, source: 'shots/b2f30bf8d675/p0_s20.jpg', html: fe9 },
        { id: 10, name: '가로 카드 · 오른쪽 가격', 묶음: '좌우 나눔', usage: 1, source: 'shots/efbd32a0c766/p1_s07.jpg', html: fe10 },
      ],
      css: FE_CSS,
    },
  ],
};
