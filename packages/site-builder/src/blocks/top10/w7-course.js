// W7 과정·시간 (docs/plans/top10-designs-spec.md 3장). 이 파일은 이 몫 작업자만 고친다.
// 할 일: 커리큘럼 14·15·16, 시간표 12, 커리큘럼 8·11·수강료 1 수정
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// 근거 캡처(…/analysis2/quality/sheets/, …/shots/): 43c5d9d55dda(커리큘럼 14), 0b7ceee41d89(커리큘럼 15),
// c096ea139edc(커리큘럼 16), 56d7f4a19255(시간표 12·커리큘럼 11 아래줄), 5e64c6a07d48(커리큘럼 8).
// 구조·비율·여백만 따랐고 문구·사진·로고는 쓰지 않았다.
// 기존 모양(커리큘럼 8·11)은 새 props 가 하나도 없으면 원래 html 함수를 그대로 불러 똑같이 그린다.
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { list, str, head, photos, mapLink } from '../parts.js';
import { 커리큘럼, 시간표, 수강료 } from '../info.js';

// ───────── 새 입력 항목 ─────────
// 기본값(default)을 두지 않아 기존 모양의 props·HTML 은 그대로다. 다른 묶음이 같은 이름을 먼저 더했으면 그것을 쓴다.
const addInputs = (def, more) => { for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(커리큘럼, {
  강조: { label: '대표색으로 채울 카드 번호 (모양 14, 비우면 2, 0이면 없음)', type: 'number' },
  아래글: { label: '목록 아래 작은 안내 한 줄 (모양 14·16)', type: 'text' },
  아래줄: { label: '영역 아래 안내 줄 [{이름, 글, 링크}] (모양 11)', type: 'list' },
});
addInputs(시간표, {
  지도링크: { label: '"지도에서 위치 확인" 버튼 주소 (모양 12, 비우면 주소로 네이버 지도 검색)', type: 'link' },
  아래글: { label: '시간표 아래 작은 안내 한 줄 (모양 12)', type: 'text' },
});
// 항목 안의 새 값(목록은 따로 검사하지 않는다): 커리큘럼 항목 {라벨, 링크, 그림, 칩[], 목록[], 사진, 링크[] (모양 16)}

// ───────── 작은 도우미 ─────────
const pad2 = (n) => String(n).padStart(2, '0');
const step = (s, i) => (isBlank(s?.단계) ? i + 1 : s.단계);
/** 같은 페이지 안(#…)이면 →, 다른 페이지·바깥이면 ↗ (설계표 2장 규칙) */
const arrow = (link) => (str(link).startsWith('#') ? '→' : '↗');
const ar = (ch) => `<span class="w7-ar" aria-hidden="true">${ch}</span>`;
const href = (link) => esc(safeUrl(link));
const ORDINAL = ['첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const ordinal = (i) => `${ORDINAL[i] ?? i + 1} 번째 걸음`;
const strList = (v) => list(v).map((x) => (typeof x === 'string' ? x : str(x?.글자 ?? x?.제목 ?? x?.글))).filter((s) => !isBlank(s));
const firstPhoto = (v) => photos(v)[0];
const note = (s) => (isBlank(s) ? '' : `<p class="w7-note">${esc(s)}</p>`);
const items = (c) => list(c.props.항목).filter((s) => s && typeof s === 'object');

// ───────── 커리큘럼 14: 단계 카드 · 가운데 강조 ─────────
function curri14(c) {
  const all = items(c);
  const em = c.props.강조 === undefined || c.props.강조 === null || c.props.강조 === '' ? 2 : Number(c.props.강조);
  const cards = all.map((s, i) => {
    const label = `STEP ${pad2(i + 1)}${isBlank(s.라벨) ? '' : ` / ${esc(s.라벨)}`}`;
    const pic = firstPhoto(s.그림);
    const link = isBlank(s.링크) ? '' : str(s.링크);
    const top = `<div class="c14-top"><span class="c14-label">${label}</span>${link ? ar(arrow(link)) : ''}</div>`;
    const art = pic ? `<figure class="c14-art"><img src="${href(pic.그림)}" alt="${esc(pic.설명)}" loading="lazy"></figure>` : '';
    const body = `${isBlank(s.대상) ? '' : `<p class="c14-for">${esc(s.대상)}</p>`}<h4>${esc(s.제목)}</h4>${isBlank(s.글) ? '' : `<p class="c14-text">${esc(s.글)}</p>`}`;
    const foot = `<div class="c14-foot"><span>${ordinal(i)}</span>${link ? `<a href="${href(link)}">과정 자세히 보기${ar(arrow(link))}</a>` : ''}</div>`;
    return `<article class="c14-card${i + 1 === em ? ' em' : ''}">${top}${art}<div class="c14-body">${body}</div>${foot}</article>`;
  }).join('');
  return c.wrap(`${head(c)}<div class="c14-grid">${cards}</div>${note(c.props.아래글)}`);
}

// ───────── 커리큘럼 15: 큰 번호 3카드 ─────────
function curri15(c) {
  const cards = items(c).map((s, i) => {
    const chips = strList(s.칩).slice(0, 4);
    return `<article class="c15-card"><div class="c15-top">${isBlank(s.라벨) ? '<span></span>' : `<span class="c15-label">${esc(s.라벨)}</span>`}<span class="c15-no" aria-hidden="true">${pad2(i + 1)}</span></div>`
      + `<h4>${esc(s.제목)}</h4>${isBlank(s.대상) ? '' : `<p class="c15-for">${esc(s.대상)}</p>`}${isBlank(s.글) ? '' : `<p class="c15-text">${esc(s.글)}</p>`}`
      + `${chips.length ? `<ul class="c15-chips">${chips.map((t) => `<li><span class="ck" aria-hidden="true"></span>${esc(t)}</li>`).join('')}</ul>` : ''}</article>`;
  }).join('');
  return c.wrap(`${head(c)}<div class="c15-grid">${cards}</div>`);
}

// ───────── 커리큘럼 16: 표형 줄 목록 (대상 / 과정명+설명 / 링크 열) ─────────
function curri16(c) {
  const rows = items(c).map((s) => {
    const links = list(s.링크).map((l) => (typeof l === 'string' ? { 글자: l, 링크: l } : l ?? {})).filter((l) => !isBlank(l.글자) && !isBlank(l.링크));
    const one = typeof s.링크 === 'string' && !isBlank(s.링크) ? [{ 글자: '과정 보기', 링크: s.링크 }] : [];
    const all = links.length ? links : one;
    return `<li><span class="c16-for">${esc(s.대상)}</span><div class="c16-main"><h4>${esc(s.제목)}</h4>${isBlank(s.글) ? '' : `<p>${esc(s.글)}</p>`}</div>`
      + `${all.length ? `<div class="c16-links">${all.map((l) => `<a href="${href(l.링크)}">${esc(l.글자)}${ar('→')}</a>`).join('')}</div>` : '<span class="c16-links"></span>'}</li>`;
  }).join('');
  return c.wrap(`${head(c)}<ul class="c16-box">${rows}</ul>${note(c.props.아래글)}`);
}

// ───────── 커리큘럼 8 수정: 대상 배지 pill · 점 목록 · 하단 링크 줄 ─────────
const orig = (def, id) => def.variants.find((v) => v.id === id);
const CU8 = orig(커리큘럼, 8);
function curri8(c) {
  const all = items(c);
  // 새 값(목록·링크)이 하나도 없으면 원래 모양 그대로
  if (!all.some((s) => strList(s.목록).length || !isBlank(s.링크))) return CU8.html(c);
  const cards = all.map((s, i) => {
    const dots = strList(s.목록);
    const link = isBlank(s.링크) ? '' : str(s.링크);
    return `<article class="tc c8-card">${isBlank(s.대상) ? '' : `<span class="c8-pill">${esc(s.대상)}</span>`}<h4>${esc(s.제목)}</h4>${isBlank(s.글) ? '' : `<p>${esc(s.글)}</p>`}`
      + `${dots.length ? `<ul class="c8-dots">${dots.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}`
      + `<div class="c8-foot"><span>${esc(isBlank(s.라벨) ? `STEP ${pad2(i + 1)}` : s.라벨)}</span>${link ? `<a href="${href(link)}">자세히 보기${ar('→')}</a>` : ''}</div></article>`;
  }).join('');
  return c.wrap(`${head(c)}<div class="cu-grid c8-grid">${cards}</div>`, 'pv-cols-4 c8x');
}

// ───────── 커리큘럼 11 수정: 실제 사진(4:3) · 영역 아래 안내 줄 ─────────
const CU11 = orig(커리큘럼, 11);
function curri11(c) {
  const all = items(c);
  const lines = list(c.props.아래줄).map((x) => (typeof x === 'string' ? { 글: x } : x ?? {})).filter((x) => !isBlank(x.이름) || !isBlank(x.글));
  if (!all.some((s) => firstPhoto(s.사진)) && !lines.length) return CU11.html(c);
  const cards = all.map((s, i) => {
    const p = firstPhoto(s.사진);
    const pic = p ? `<img src="${href(p.그림)}" alt="${esc(p.설명 || s.제목)}" loading="lazy">` : `<div class="ph" aria-hidden="true"></div>`;
    return `<article class="tc c11-card"><span class="c11-no">${esc(pad2(step(s, i)))}</span><figure class="c11-pic">${pic}</figure><h4>${esc(s.제목)}</h4>${isBlank(s.글) ? '' : `<p>${esc(s.글)}</p>`}</article>`;
  }).join('');
  const foot = lines.map((x) => `<div class="c11-line"><b>${esc(x.이름)}</b><span>${esc(x.글)}</span>${isBlank(x.링크) ? '' : `<a href="${href(x.링크)}">${esc(isBlank(x.링크글자) ? '자세히 보기' : x.링크글자)}${ar(arrow(x.링크))}</a>`}</div>`).join('');
  return c.wrap(`${head(c)}<div class="cu-grid c11-grid">${cards}</div>${foot ? `<div class="c11-foot">${foot}</div>` : ''}`, 'pv-photo-top pv-card-plain pv-align-left pv-bg-plain c11x');
}

const CURRI_CSS = `/* 커리큘럼 14·15·16 + 8·11 수정 (W7) */
.sec-curri .w7-ar { font-weight: 400; margin-left: 4px; }
.sec-curri .w7-note { margin: 20px 0 0; font-size: .86rem; color: var(--muted); }
/* 14: 단계 카드 · 가운데 강조 */
.sec-curri .c14-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--card-gap); }
.sec-curri .c14-card { display: flex; flex-direction: column; min-width: 0; padding: 28px 28px 24px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); transition: transform .25s ease, box-shadow .25s ease; }
.sec-curri .c14-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-hover); }
.sec-curri .c14-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 24px; }
.sec-curri .c14-label { display: inline-flex; align-items: center; min-height: 32px; padding: 0 12px; border: 1px solid var(--line); border-radius: 999px; font-size: var(--label-size); font-weight: 700; letter-spacing: .04em; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sec-curri .c14-top .w7-ar { font-size: 1.15rem; color: var(--muted); }
.sec-curri .c14-art { margin: 0 0 24px; aspect-ratio: 16 / 7; display: flex; align-items: center; justify-content: center; }
.sec-curri .c14-art img { max-height: 100%; width: auto; object-fit: contain; }
.sec-curri .c14-body { flex: 1; }
.sec-curri .c14-for { margin: 0 0 8px; font-size: .86rem; font-weight: 700; letter-spacing: .02em; color: var(--brand-text); }
.sec-curri .c14-card h4 { margin: 0 0 10px; }
.sec-curri .c14-text { margin: 0; color: var(--muted); line-height: var(--leading); }
.sec-curri .c14-foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 24px; padding-top: 18px; border-top: 1px solid var(--line); font-size: .9rem; font-weight: 700; }
.sec-curri .c14-foot a { color: inherit; text-decoration: none; white-space: nowrap; }
.sec-curri .c14-foot a:hover { text-decoration: underline; text-underline-offset: 3px; }
.sec-curri .c14-card.em { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }
.sec-curri .c14-card.em :is(h4, .c14-label, .c14-foot) { color: var(--brand-contrast); }
.sec-curri .c14-card.em :is(.c14-text, .c14-top .w7-ar) { color: color-mix(in srgb, var(--brand-contrast) 78%, transparent); }
.sec-curri .c14-card.em .c14-for { color: var(--brand-contrast); }
.sec-curri .c14-card.em :is(.c14-label, .c14-foot) { border-color: color-mix(in srgb, var(--brand-contrast) 28%, transparent); }
/* 15: 큰 번호 3카드 */
.sec-curri .c15-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.sec-curri .c15-card { display: flex; flex-direction: column; min-width: 0; padding: 28px 28px 26px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); }
.sec-curri .c15-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 28px; }
.sec-curri .c15-label { padding-top: 4px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); text-transform: uppercase; color: var(--brand-text); }
.sec-curri .c15-no { font-size: 56px; line-height: 1; font-weight: 800; letter-spacing: -.04em; color: color-mix(in srgb, var(--text) 15%, transparent); }
.sec-curri .c15-card h4 { margin: 0 0 6px; }
.sec-curri .c15-for { margin: 0; font-weight: 600; color: var(--text); }
.sec-curri .c15-text { margin: 16px 0 0; color: var(--muted); line-height: var(--leading); }
.sec-curri .c15-chips { list-style: none; display: flex; flex-wrap: wrap; gap: 8px; margin: auto 0 0; padding: 20px 0 0; border-top: 1px solid var(--line); }
.sec-curri .c15-card .c15-text + .c15-chips, .sec-curri .c15-card .c15-for + .c15-chips { margin-top: 32px; }
.sec-curri .c15-chips li { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 999px; background: var(--brand-soft); color: var(--brand-text); font-size: .8rem; font-weight: 600; }
.sec-curri .c15-chips .ck { width: 9px; height: 5px; border-left: 1.6px solid currentColor; border-bottom: 1.6px solid currentColor; transform: translateY(-2px) rotate(-45deg); }
/* 16: 표형 줄 목록 */
.sec-curri .c16-box { list-style: none; margin: 0; padding: 0; background: var(--surface); border: var(--card-line); border-radius: var(--radius); overflow: hidden; }
.sec-curri .c16-box li { display: grid; grid-template-columns: 160px minmax(0, 1fr) auto; gap: 8px 32px; align-items: center; padding: 28px 32px; }
.sec-curri .c16-box li + li { border-top: 1px solid var(--line); }
.sec-curri .c16-for { font-size: .95rem; font-weight: 700; color: var(--brand-text); }
.sec-curri .c16-main h4 { margin: 0; }
.sec-curri .c16-main p { margin: 4px 0 0; color: var(--muted); line-height: var(--leading); }
.sec-curri .c16-links { display: grid; justify-items: end; gap: 6px; }
.sec-curri .c16-links a { font-size: .93rem; font-weight: 700; color: var(--text); text-decoration: none; border-bottom: 1px solid color-mix(in srgb, var(--text) 30%, transparent); white-space: nowrap; }
.sec-curri .c16-links a:hover { color: var(--brand-text); border-color: currentColor; }
/* 8 수정: 위 주색 선 카드 + 대상 pill + 점 목록 + 하단 링크 줄 */
.sec-curri.c8x .c8-grid { gap: 16px; }
.sec-curri.c8x .c8-card { display: flex; flex-direction: column; min-width: 0; padding: 24px 22px 20px; background: var(--surface); border: var(--card-line); border-top: 4px solid var(--brand); border-radius: var(--radius); }
.sec-curri.c8x .c8-pill { align-self: flex-start; margin-bottom: 16px; padding: 3px 12px; border-radius: 999px; background: var(--brand-soft); color: var(--brand-text); font-size: .78rem; font-weight: 700; }
.sec-curri.c8x .c8-card h4 { margin: 0 0 8px; }
.sec-curri.c8x .c8-card > p { margin: 0; line-height: var(--leading); font-size: .93rem; }
.sec-curri.c8x .c8-dots { list-style: none; margin: 18px 0 0; padding: 0; display: grid; gap: 6px; font-size: .9rem; }
.sec-curri.c8x .c8-dots li { position: relative; padding-left: 14px; }
.sec-curri.c8x .c8-dots li::before { content: ''; position: absolute; left: 2px; top: .7em; width: 4px; height: 4px; border-radius: 50%; background: var(--brand-text); }
.sec-curri.c8x .c8-foot { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: auto; padding-top: 16px; border-top: 1px solid var(--line); font-size: .82rem; color: var(--muted); }
.sec-curri.c8x .c8-card > :nth-last-child(2) { margin-bottom: 24px; }
.sec-curri.c8x .c8-foot a { color: var(--text); font-weight: 700; text-decoration: none; white-space: nowrap; }
.sec-curri.c8x .c8-foot a:hover { color: var(--brand-text); }
/* 11 수정: 사진 4:3 + 아래 안내 줄 */
.sec-curri.c11x .c11-grid { gap: 24px; }
.sec-curri.c11x .c11-card { padding: 0; border: 0; }
.sec-curri.c11x .c11-no { display: block; margin-bottom: 8px; font-size: .78rem; letter-spacing: .06em; color: var(--muted); }
.sec-curri.c11x .c11-pic { margin: 0 0 18px; aspect-ratio: 4 / 3; overflow: hidden; border-radius: var(--radius); background: var(--brand-soft); }
.sec-curri.c11x .c11-pic img, .sec-curri.c11x .c11-pic .ph { width: 100%; height: 100%; object-fit: cover; transition: transform .5s ease; }
.sec-curri.c11x .c11-card:hover .c11-pic img { transform: scale(1.03); }
.sec-curri.c11x .c11-card h4 { margin: 0 0 6px; }
.sec-curri.c11x .c11-card p { margin: 0; font-size: .93rem; }
.sec-curri.c11x .c11-foot { margin-top: 48px; border-top: 1px solid var(--line); }
.sec-curri.c11x .c11-line { display: grid; grid-template-columns: 140px minmax(0, 1fr) auto; gap: 8px 32px; align-items: center; padding: 20px 0; border-bottom: 1px solid var(--line); font-size: .93rem; }
.sec-curri.c11x .c11-line span { color: var(--muted); }
.sec-curri.c11x .c11-line a { font-weight: 700; color: var(--text); text-decoration: none; border-bottom: 1px solid currentColor; white-space: nowrap; }
@media (max-width: 960px) {
  .sec-curri .c14-grid, .sec-curri .c15-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-curri.c8x .c8-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 680px) {
  .sec-curri .c14-grid, .sec-curri .c15-grid, .sec-curri.c8x .c8-grid, .sec-curri.c11x .c11-grid { grid-template-columns: minmax(0, 1fr); }
  .sec-curri .c14-card, .sec-curri .c15-card { padding: 24px 22px 20px; }
  .sec-curri .c15-no { font-size: 48px; }
  .sec-curri .c16-box li { grid-template-columns: minmax(0, 1fr); gap: 6px; padding: 22px 20px; }
  .sec-curri .c16-links { justify-items: start; grid-auto-flow: row; margin-top: 8px; }
  .sec-curri.c11x .c11-line { grid-template-columns: minmax(0, 1fr); gap: 4px; }
  .sec-curri.c11x .c11-line a { justify-self: start; margin-top: 4px; }
}`;

// ───────── 시간표 12: 시간표 · 위치 2단 (대표색 바탕) ─────────
const dayText = (v) => (Array.isArray(v) ? v.join('·') : str(v));
function time12(c) {
  const p = c.props;
  const a = c.academy ?? {};
  const rows = items(c).map((it) => {
    const left = isBlank(dayText(it.요일)) ? str(it.반) : dayText(it.요일);
    const sub = isBlank(dayText(it.요일)) ? str(it.대상) : [it.반, it.대상].filter((x) => !isBlank(x)).join(' · ');
    return `<li><span class="t12-day">${esc(left)}</span><span class="t12-time">${esc(it.시간)}</span>${isBlank(sub) ? '' : `<span class="t12-sub">${esc(sub)}</span>`}</li>`;
  }).join('');
  const addr = str(a.주소);
  const map = !isBlank(p.지도링크) ? str(p.지도링크) : isBlank(addr) ? '' : mapLink(addr);
  const tel = isBlank(a.전화) ? '' : `<a class="t12-tel" href="${esc(telHref(a.전화))}">${esc(a.전화)}</a>`;
  const loc = `<div class="t12-loc"><p class="t12-lab">LOCATION</p>${isBlank(a.이름) ? '' : `<h3 class="t12-name">${esc(a.이름)}</h3>`}`
    + `${isBlank(addr) ? '' : `<p class="t12-addr">${esc(addr)}</p>`}${tel}${isBlank(a.운영시간) || typeof a.운영시간 !== 'string' ? '' : `<p class="t12-hours">${esc(a.운영시간)}</p>`}`
    + `${map ? `<a class="t12-btn" href="${href(map)}" target="_blank" rel="noopener">지도에서 위치 확인${ar('↗')}</a>` : ''}</div>`;
  // 바탕을 따로 고르지 않았으면 대표색 바탕 (설계표: 바탕은 대표색)
  const tone = isBlank(p.바탕) ? 'tone-brand' : '';
  return c.wrap(`${head(c)}<div class="t12-wrap"><div class="t12-sched"><p class="t12-lab">CLASS SCHEDULE</p><ul class="t12-rows">${rows}</ul>${note(p.아래글)}</div>${loc}</div>`, tone);
}
const TIME_CSS = `/* 시간표 12: 가운데 큰 제목 → 시간표 7 : 위치 3 (W7) */
body .sec.sec-timetable.v12.tone-brand { background-color: var(--tone-brand-bg); }
.sec-timetable.v12 .sec-head { text-align: center; max-width: 760px; margin-left: auto; margin-right: auto; }
.sec-timetable.v12 .w7-ar { font-weight: 400; margin-left: 6px; }
.sec-timetable.v12 .t12-wrap { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 3fr); gap: 0; padding-top: 40px; border-top: 1px solid var(--line); }
.sec-timetable.v12 .t12-sched { padding-right: clamp(32px, 5vw, 72px); border-right: 1px solid var(--line); }
.sec-timetable.v12 .t12-loc { padding-left: clamp(32px, 5vw, 56px); }
.sec-timetable.v12 .t12-lab { margin: 0 0 20px; font-size: 12px; font-weight: 700; letter-spacing: .12em; color: var(--muted); }
.sec-timetable.v12 .t12-rows { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--line); }
.sec-timetable.v12 .t12-rows li { display: grid; grid-template-columns: 120px minmax(0, 1fr) auto; gap: 4px 24px; align-items: baseline; padding: 15px 0; border-bottom: 1px solid var(--line); font-size: .95rem; }
.sec-timetable.v12 .t12-day { color: var(--muted); }
.sec-timetable.v12 .t12-time { font-weight: 600; font-variant-numeric: tabular-nums; }
.sec-timetable.v12 .t12-sub { color: var(--muted); font-size: .86rem; text-align: right; }
.sec-timetable.v12 .w7-note { margin: 16px 0 0; font-size: .82rem; color: var(--muted); }
.sec-timetable.v12 .t12-name { margin: 0 0 16px; font-size: var(--h-card); font-weight: var(--h-weight); }
.sec-timetable.v12 .t12-addr, .sec-timetable.v12 .t12-hours { margin: 0 0 10px; font-size: .93rem; line-height: var(--leading); }
.sec-timetable.v12 .t12-hours { color: var(--muted); }
.sec-timetable.v12 .t12-tel { display: inline-block; margin: 0 0 10px; font-size: .93rem; color: inherit; text-decoration: none; font-variant-numeric: tabular-nums; }
.sec-timetable.v12 .t12-btn { display: flex; align-items: center; justify-content: center; width: fit-content; min-height: 48px; margin-top: 18px; padding: 0 20px; border: 1px solid currentColor; border-radius: var(--btn-radius); font-size: .9rem; font-weight: 600; color: inherit; text-decoration: none; transition: background .2s ease, color .2s ease; }
.sec-timetable.v12 .t12-btn:hover { background: var(--text); color: var(--bg); }
@media (max-width: 800px) {
  .sec-timetable.v12 .t12-wrap { grid-template-columns: minmax(0, 1fr); padding-top: 32px; }
  .sec-timetable.v12 .t12-sched { padding-right: 0; border-right: 0; }
  .sec-timetable.v12 .t12-loc { padding: 40px 0 0; margin-top: 40px; border-top: 1px solid var(--line); }
}
@media (max-width: 520px) {
  .sec-timetable.v12 .t12-rows li { grid-template-columns: 84px minmax(0, 1fr); gap: 2px 16px; }
  .sec-timetable.v12 .t12-sub { grid-column: 2; text-align: left; }
  .sec-timetable.v12 .t12-btn { width: 100%; }
}`;

// ───────── 수강료 1 수정: 가로 줄만 · 머리줄 진한 선 (CSS만) ─────────
const FEE1 = orig(수강료, 1);
const FEE_CSS = `/* 수강료 1 수정: 세로선 없이 가로 줄만, 머리줄 2px 진한 선 (W7) */
.sec-fees.v1 .fe-table { border-top: 2px solid var(--text); border-left: 0; border-right: 0; font-variant-numeric: tabular-nums; }
.sec-fees.v1 .fe-table :is(th, td) { border-left: 0; border-right: 0; padding: 18px 16px; vertical-align: middle; }
.sec-fees.v1 .fe-table thead th { padding-top: 14px; padding-bottom: 14px; border-bottom: 2px solid var(--text); font-size: .86rem; letter-spacing: .02em; }
.sec-fees.v1 .fe-table tbody td { border-bottom: 1px solid var(--line); }
.sec-fees.v1 .fe-table :is(th, td):last-child { text-align: right; }
.sec-fees.v1 .fe-table td strong { font-weight: 700; }
.sec-fees.v1 .fe-table small { display: inline-block; margin-top: 4px; line-height: 1.5; }
.sec-fees.v1 .fe-table .amt { font-size: 1.05rem; white-space: nowrap; }
@media (max-width: 520px) { .sec-fees.v1 .fe-table :is(th, td) { padding: 14px 8px; font-size: .93rem; } }`;

export default {
  blocks: [],
  shapes: [
    {
      type: '커리큘럼',
      variants: [
        { id: 14, name: '단계 카드 · 가운데 강조', html: curri14 },
        { id: 15, name: '큰 번호 3카드', html: curri15 },
        { id: 16, name: '표형 줄 목록', html: curri16 },
        { ...CU8, id: 8, replace: true, html: curri8 },
        { ...CU11, id: 11, replace: true, html: curri11 },
      ],
      css: CURRI_CSS,
    },
    { type: '시간표', variants: [{ id: 12, name: '시간표 · 위치 2단', html: time12 }], css: TIME_CSS },
    { type: '수강료', variants: [{ id: 1, replace: true, name: FEE1.name, html: FEE1.html }], css: FEE_CSS },
  ],
};
