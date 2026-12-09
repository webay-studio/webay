// T-104 모양 늘리기 묶음 (f-trust). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md.
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// 맡은 것(T-111): 합격실적 13~26 (조사 반복 22가지 기준), 후기 13~16 (brands=1 군집).
// 근거: analysis2/variants_r0.12.json kinds['합격실적'·'후기'], 캡처 경로는 design-assets 기준.
// 배치·비율·여백만 참고했다. 실제 학생 이름·학교 사진·문구는 쓰지 않는다(내용은 학원.json 의 실적·후기에서).
//
// 합격실적 군집 처리 (군집 번호 = brands 큰 순)
//   0 → 13 머리 좌우 + 요약 줄       1 → 14 색 바탕 포스터 + 동그라미   2 → 15 가운데 메달 칸
//   3 → 16 가로 넘김 카드            4 → 17 왼쪽 큰 글 + 오른쪽 목록    5 → 18 어두운 바탕 안내 카드
//   6 → 19 사진 배경 + 글 카드 줄    7 → 20 사진 위 카드 3칸            9 → 21 분류별 명단 2단
//   10 → 22 월계 장식 카드 2칸       12 → 23 어두운 큰 숫자 + 이름표   13 → 24 사진 배경 가운데 합계
//   20 → 25 어두운 한 줄 흐름 띠     21 → 26 합격률 카드 줄
//   건너뜀: 8(수상 로고 그림 + 글 목록 ≈ 4번), 11(사진 카드 + 팝업 ≈ 20번), 14(대회 로고 띠: 로고 블록 몫),
//           15(제목 띠만), 16(긴 글 명단 ≈ 1·4번), 17(후기 영상: 영상 블록 몫), 18(대표 사례 ≈ 12번), 19(사람 사진 옆 글 ≈ 17번)
// 후기 (brands=1 군집): 13 → 13 어두운 펼침 목록, 12 → 14 별점 한 줄 목록, 37 → 15 배지 카드 넘김, 22 → 16 큰 글 카드 2장
import { esc, safeUrl, isBlank } from '../../util.js';
import { 합격실적, 후기 } from '../trust.js';
import { head, stars, tags } from '../parts.js';

const list = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (v == null ? '' : String(v));
const arrow = '<span class="ft-arr" aria-hidden="true">→</span>';

function addInputs(def, more) {
  for (const [k, d] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = d;
}
addInputs(합격실적, {
  라벨: { label: '제목 위 작은 라벨(모양 13·17·24·26, 선택)', type: 'text' },
  배경사진: { label: '배경 사진(모양 19·24, 비우면 어두운 바탕)', type: 'image' },
  버튼글자: { label: '버튼 글자(모양 17·24·26, 선택)', type: 'text' },
  버튼링크: { label: '버튼 이동할 곳', type: 'link' },
});
addInputs(후기, {
  라벨: { label: '제목 위 작은 라벨(선택)', type: 'text' },
  버튼글자: { label: '버튼 글자(선택)', type: 'text' },
  버튼링크: { label: '버튼 이동할 곳', type: 'link' },
});

// ── 공용 조각 ──────────────────────────────────────────────
const items = (p) => list(p.항목).map((r) => (typeof r === 'string' ? { 제목: r } : r ?? {})).filter((r) => !isBlank(r.제목) || !isBlank(r.숫자));
const big = (r) => (isBlank(r.숫자) ? str(r.연도) : str(r.숫자));
/** "1,200명" → 큰 숫자 + 작은 단위. 숫자가 없으면 글 그대로 */
const numHtml = (s) => {
  const m = str(s).match(/^(\D*?)(\d[\d,.]*)(.*)$/);
  return m ? `${m[1] ? `<small>${esc(m[1])}</small>` : ''}${esc(m[2])}${m[3] ? `<small>${esc(m[3])}</small>` : ''}` : esc(s);
};
const opt = (v, html) => (isBlank(v) ? '' : html);
const label = (c, cls = 'ft-label') => opt(c.props.라벨, `<p class="${cls}">${esc(c.props.라벨)}</p>`);
const title = (c) => c.atom('제목', 2, { 글: c.props.제목 });
const intro = (c) => opt(c.props.소개, c.atom('본문', 1, { 글: c.props.소개 }));
const button = (c, v = 1) => opt(c.props.버튼글자, `<div class="ft-btn">${c.atom('버튼', v, { 글자: c.props.버튼글자, 링크: c.props.버튼링크 || '#' })}</div>`);
const more = (r, text = '자세히 보기') => opt(r.링크, `<a class="ft-more" href="${esc(safeUrl(r.링크))}">${text}${arrow}</a>`);
const bgPhoto = (c) => opt(c.props.배경사진, `<img class="ft-bg" src="${esc(safeUrl(c.props.배경사진))}" alt="" loading="lazy">`);
/** 왼쪽 라벨·제목 / 오른쪽 소개 */
const headSplit = (c) => `<div class="ft-hsplit"><div>${label(c)}${title(c)}</div>${opt(c.props.소개, `<div class="ft-hsplit-r">${intro(c)}</div>`)}</div>`;
const headCenter = (c, pill = false) => `<div class="sec-head ft-hcenter">${opt(c.props.라벨, `<p class="${pill ? 'ft-pill' : 'ft-label'}">${esc(c.props.라벨)}</p>`)}${title(c)}${intro(c)}</div>`;
const SVG_LAUREL = (flip) => `<svg class="ft-laurel${flip ? ' r' : ''}" viewBox="0 0 24 64" aria-hidden="true"><path d="M18 62C6 50 4 30 12 4" fill="none" stroke="currentColor" stroke-width="1.6"/>${[10, 20, 30, 40, 50].map((y, i) => `<ellipse cx="${7 + i * .4}" cy="${y}" rx="5" ry="2.4" transform="rotate(-35 ${7 + i * .4} ${y})" fill="currentColor"/><ellipse cx="${15 + i * .3}" cy="${y + 4}" rx="4.4" ry="2" transform="rotate(30 ${15 + i * .3} ${y + 4})" fill="currentColor"/>`).join('')}</svg>`;

// ═════════════════════════════════════════════════════════
// 합격실적 13~26
// ═════════════════════════════════════════════════════════
const rs13 = (c) => {
  const cells = items(c.props).map((r) => `<div class="rf13-cell"><span>${esc(r.제목)}</span>${opt(big(r), `<b>${esc(big(r))}</b>`)}</div>`).join('');
  return c.wrap(`${headSplit(c)}<div class="rf13-row">${cells}</div>`, 'rf-tint');
};

const rs14 = (c) => {
  const its = items(c.props);
  const year = its.map((r) => str(r.연도)).find((y) => !isBlank(y));
  const badges = its.slice(0, 4).filter((r) => !isBlank(big(r))).map((r) => `<div class="rf14-badge"><b>${numHtml(big(r))}</b><span>${esc(r.제목)}</span></div>`).join('');
  const rows = its.map((r) => `<li><strong>${esc(r.제목)}</strong>${opt(r.글, `<span>${esc(r.글)}</span>`)}</li>`).join('');
  return c.wrap(`<div class="rf14-top">${opt(year, `<p class="rf14-year">${esc(year)}</p>`)}<div class="rf14-title">${title(c)}</div>${intro(c)}</div>${badges ? `<div class="rf14-badges">${badges}</div>` : ''}<ul class="rf14-list">${rows}</ul>`, 'tone-brand');
};

const rs15 = (c) => {
  const cells = items(c.props).map((r) => `<div class="rf15-cell"><span class="rf15-medal" aria-hidden="true"><i>★</i></span><p class="rf15-name">${esc(r.제목)}</p>${opt(big(r), `<b>${esc(big(r))}</b>`)}${opt(r.글, `<span>${esc(r.글)}</span>`)}</div>`).join('');
  return c.wrap(`${headCenter(c)}<div class="rf15-grid">${cells}</div>`);
};

const rs16 = (c) => {
  const cards = items(c.props).map((r) => `<article class="rf16-card">${opt(r.연도, `<span class="rf16-year">${esc(r.연도)}</span>`)}${opt(r.숫자, `<b>${numHtml(r.숫자)}</b>`)}<h4>${esc(r.제목)}</h4>${opt(r.글, `<p>${esc(r.글)}</p>`)}${more(r)}</article>`).join('');
  return c.wrap(`${head(c)}<div class="rf16-track" tabindex="0" aria-label="실적 넘겨 보기">${cards}</div>`);
};

const rs17 = (c) => {
  const rows = items(c.props).map((r) => `<li class="rf17-row"><div><strong>${esc(r.제목)}</strong>${opt(r.글, `<span>${esc(r.글)}</span>`)}</div>${opt(big(r), `<b>${numHtml(big(r))}</b>`)}</li>`).join('');
  return c.wrap(`<div class="rf17-grid"><div class="rf17-left">${label(c)}${title(c)}${intro(c)}${button(c, 1)}</div><ul class="rf17-list">${rows}</ul></div>`);
};

const rs18 = (c) => {
  const cards = items(c.props).map((r) => `<article class="rf18-card">${opt(r.연도, `<span class="rf18-year">${esc(r.연도)}</span>`)}<h4>${esc(r.제목)}${opt(r.숫자, ` <em>${esc(r.숫자)}</em>`)}</h4>${opt(r.글, `<p>${esc(r.글)}</p>`)}${more(r, '보기')}</article>`).join('');
  return c.wrap(`${headSplit(c)}<div class="rf18-grid">${cards}</div>`, 'dark');
};

const rs19 = (c) => {
  const cards = items(c.props).map((r) => `<article class="rf19-card"><h4>${esc(r.제목)}</h4>${opt(big(r), `<b>${numHtml(big(r))}</b>`)}${opt(r.글, `<p>${esc(r.글)}</p>`)}</article>`).join('');
  return c.wrap(`${bgPhoto(c)}<div class="rf19-in">${headSplit(c)}<div class="rf19-grid">${cards}</div></div>`, `dark rf-photo${isBlank(c.props.배경사진) ? '' : ' has-bg'}`);
};

const rs20 = (c) => {
  const cards = items(c.props).map((r) => {
    const top = isBlank(r.사진)
      ? `<div class="rf20-top">${opt(big(r), `<b>${numHtml(big(r))}</b>`)}</div>`
      : `<img class="rf20-img" src="${esc(safeUrl(r.사진))}" alt="${esc(r.제목)}" loading="lazy">`;
    return `<article class="rf20-card">${top}<div class="rf20-body">${opt(r.연도, `<span class="rf20-year">${esc(r.연도)}</span>`)}<h4>${esc(r.제목)}</h4>${opt(r.글, `<p>${esc(r.글)}</p>`)}${more(r)}</div></article>`;
  }).join('');
  return c.wrap(`${head(c)}<div class="rf20-grid">${cards}</div>`);
};

const rs21 = (c) => {
  const its = items(c.props);
  const key = (r) => str(r.분류).trim() || str(r.연도).trim() || '실적';
  const groups = [...new Set(its.map(key))].map((k) => [k, its.filter((r) => key(r) === k)]);
  const cols = groups.map(([k, rs]) => `<div class="rf21-group"><h4>${esc(k)} <small>${rs.length}건</small></h4><ul>${rs.map((r) => `<li><div><strong>${esc(r.제목)}</strong>${opt(r.숫자, ` <span class="tag">${esc(r.숫자)}</span>`)}</div>${opt(r.글, `<span>${esc(r.글)}</span>`)}</li>`).join('')}</ul></div>`).join('');
  return c.wrap(`${head(c)}<div class="rf21-cols${groups.length === 1 ? ' one' : ''}">${cols}</div>`);
};

const rs22 = (c) => {
  const cards = items(c.props).map((r) => `<article class="rf22-card">${SVG_LAUREL(false)}<div class="rf22-body"><h4>${[r.연도, r.제목].filter((x) => !isBlank(x)).map(esc).join(' ')}</h4>${opt(r.숫자, `<b>${esc(r.숫자)}</b>`)}${opt(r.글, `<p>${esc(r.글)}</p>`)}</div>${SVG_LAUREL(true)}</article>`).join('');
  return c.wrap(`${head(c)}<div class="rf22-grid">${cards}</div>`);
};

const rs23 = (c) => {
  const cells = items(c.props).map((r, i) => `<div class="rf23-cell${i === 0 ? ' on' : ''}">${opt(big(r), `<b>${numHtml(big(r))}</b>`)}<span class="rf23-tag">${esc(r.제목)}</span>${opt(r.글, `<p>${esc(r.글)}</p>`)}</div>`).join('');
  return c.wrap(`${head(c)}<div class="rf23-grid">${cells}</div>`, 'dark');
};

const rs24 = (c) => {
  const its = items(c.props);
  const tag = isBlank(c.props.라벨) ? its.map((r) => str(r.연도)).find((y) => !isBlank(y)) : c.props.라벨;
  const line = its.map((r) => `<li>${esc(r.제목)}${opt(r.숫자, ` <b>${esc(r.숫자)}</b>`)}</li>`).join('');
  return c.wrap(`${bgPhoto(c)}<div class="rf24-in">${opt(tag, `<p class="rf24-tag">${esc(tag)}</p>`)}${opt(c.props.소개, `<p class="rf24-sub">${esc(c.props.소개)}</p>`)}<div class="rf24-title">${title(c)}</div><ul class="rf24-line">${line}</ul>${button(c, 1)}</div>`, `dark rf-photo${isBlank(c.props.배경사진) ? '' : ' has-bg'}`);
};

const rs25 = (c) => {
  const one = items(c.props).map((r) => `<li>${esc(r.제목)}${opt(big(r), ` <b>${esc(big(r))}</b>`)}</li>`).join('');
  const n = items(c.props).length;
  return c.wrap(`<div class="rf25-band"><div class="rf25-head">${title(c)}</div><div class="rf25-view"><ul class="rf25-track" style="--rf-dur:${Math.max(12, n * 5)}s">${one}</ul><ul class="rf25-track" aria-hidden="true" style="--rf-dur:${Math.max(12, n * 5)}s">${one}</ul></div></div>`, 'dark');
};

const rs26 = (c) => {
  const cards = items(c.props).map((r) => `<article class="rf26-card">${opt(r.연도, `<span class="rf26-year">${esc(r.연도)}</span>`)}<p class="rf26-name">${esc(r.제목)}</p>${opt(r.숫자, `<b>${numHtml(r.숫자)}</b>`)}${opt(r.글, `<span class="rf26-sub">${esc(r.글)}</span>`)}</article>`).join('');
  return c.wrap(`${headCenter(c, true)}<div class="rf26-row">${cards}</div>${opt(c.props.버튼글자, `<div class="rf26-btn">${button(c, 1)}</div>`)}`, 'rf-tint');
};

const RESULTS_CSS = `.sec-results .ft-arr { display: inline-block; margin-left: 6px; transition: transform .2s ease; }
.sec-results a:hover > .ft-arr { transform: translateX(3px); }
.sec-results .ft-label { margin: 0 0 12px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); color: var(--brand-text); }
.sec-results .ft-pill { display: inline-block; margin: 0 0 14px; padding: 4px 14px; border-radius: 99px; background: var(--brand-soft); color: var(--brand-text); font-size: 12px; font-weight: 700; letter-spacing: var(--label-tracking); }
.sec-results .ft-more { display: inline-flex; align-items: center; min-height: 44px; font-size: 14px; font-weight: 600; color: var(--brand-text); text-decoration: none; }
.sec-results .ft-btn { margin-top: 24px; }
.sec-results .ft-hsplit { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 24px 48px; align-items: end; margin-bottom: 36px; }
.sec-results .ft-hsplit .a-title { margin: 0; }
.sec-results .ft-hsplit-r .a-text { margin: 0; color: var(--muted); }
.sec-results .ft-hcenter { text-align: center; }
.sec-results.rf-tint { background: var(--bg-alt); }
.sec-results .rf13-row { display: flex; flex-wrap: wrap; gap: 14px 48px; padding-top: 22px; border-top: 1px solid var(--line); }
.sec-results .rf13-cell { display: grid; gap: 4px; min-width: 0; }
.sec-results .rf13-cell span { font-size: 12px; color: var(--muted); }
.sec-results .rf13-cell b { font-size: clamp(22px, 2.4vw, 30px); line-height: 1.2; color: var(--brand-text); }
.sec-results.v14 .rf14-top { text-align: center; }
.sec-results.v14 .rf14-year { display: inline-block; margin: 0 0 10px; padding: 4px 16px; border: 1px solid currentColor; border-radius: 99px; font-size: 13px; font-weight: 700; }
.sec-results.v14 .rf14-title .a-title { margin: 0 0 10px; font-size: clamp(30px, 5vw, 56px); font-weight: 800; }
.sec-results.v14 .rf14-badges { display: flex; flex-wrap: wrap; justify-content: center; gap: 16px; margin: 28px 0; }
.sec-results.v14 .rf14-badge { display: flex; flex-direction: column; align-items: center; justify-content: center; width: 128px; aspect-ratio: 1; padding: 10px; border-radius: 50%; background: var(--surface); color: var(--text); text-align: center; box-shadow: var(--shadow); }
.sec-results.v14 .rf14-badge b { font-size: 24px; line-height: 1.15; overflow-wrap: anywhere; }
.sec-results.v14 .rf14-badge b small { font-size: .6em; }
.sec-results.v14 .rf14-badge span { margin-top: 4px; font-size: 12px; line-height: 1.3; color: var(--muted); }
.sec-results.v14 .rf14-list { columns: 2; column-gap: 40px; margin: 0; padding: 20px 24px; list-style: none; border-radius: var(--radius); background: var(--surface); color: var(--text); }
.sec-results.v14 .rf14-list li { break-inside: avoid; display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px dashed var(--line); font-size: 14px; }
.sec-results.v14 .rf14-list li span { color: var(--muted); text-align: right; }
.sec-results.v15 .rf15-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 32px 20px; max-width: 980px; margin: 0 auto; text-align: center; }
.sec-results.v15 .rf15-cell { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.sec-results.v15 .rf15-medal { position: relative; display: flex; align-items: center; justify-content: center; width: 72px; height: 72px; margin: 22px 0 12px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); box-shadow: inset 0 0 0 5px color-mix(in srgb, var(--brand-contrast) 30%, transparent); }
.sec-results.v15 .rf15-medal::before, .sec-results.v15 .rf15-medal::after { content: ''; position: absolute; top: -22px; width: 16px; height: 30px; background: var(--brand-soft); z-index: -1; }
.sec-results.v15 .rf15-medal::before { left: 18px; transform: skewX(18deg); }
.sec-results.v15 .rf15-medal::after { right: 18px; transform: skewX(-18deg); }
.sec-results.v15 .rf15-medal i { font-style: normal; font-size: 28px; }
.sec-results.v15 .rf15-name { margin: 0; font-size: 15px; color: var(--muted); }
.sec-results.v15 .rf15-cell b { font-size: 26px; color: var(--brand-text); }
.sec-results.v15 .rf15-cell > span { font-size: 13px; color: var(--muted); }
.sec-results.v16 .rf16-track { display: flex; gap: 16px; overflow-x: auto; padding: 4px 2px 12px; scroll-snap-type: x mandatory; }
.sec-results.v16 .rf16-card { flex: 0 0 min(280px, 80%); scroll-snap-align: start; display: flex; flex-direction: column; gap: 6px; padding: 24px 22px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); }
.sec-results.v16 .rf16-year { align-self: flex-start; padding: 2px 10px; border-radius: 99px; background: var(--brand-soft); color: var(--brand-text); font-size: 12px; font-weight: 700; }
.sec-results.v16 .rf16-card b { font-size: 34px; line-height: 1.2; color: var(--brand-text); }
.sec-results.v16 .rf16-card b small { font-size: .5em; margin-left: 2px; }
.sec-results.v16 .rf16-card h4 { margin: 0; font-size: 17px; }
.sec-results.v16 .rf16-card p { margin: 0; color: var(--muted); font-size: 14px; }
.sec-results.v17 .rf17-grid { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 32px 64px; align-items: start; }
.sec-results.v17 .rf17-left .a-title { margin: 0 0 14px; font-size: clamp(28px, 3.6vw, 44px); line-height: 1.25; }
.sec-results.v17 .rf17-left .a-text { color: var(--muted); }
.sec-results.v17 .rf17-list { margin: 0; padding: 0; list-style: none; border-top: 2px solid var(--text); }
.sec-results.v17 .rf17-row { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 20px 4px; border-bottom: 1px solid var(--line); }
.sec-results.v17 .rf17-row strong { display: block; font-size: 17px; }
.sec-results.v17 .rf17-row span { font-size: 14px; color: var(--muted); }
.sec-results.v17 .rf17-row b { flex: none; font-size: 30px; color: var(--brand-text); }
.sec-results.v17 .rf17-row b small { font-size: .5em; margin-left: 2px; }
.sec-results.v18 .rf18-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; }
.sec-results.v18 .rf18-card { display: flex; flex-direction: column; gap: 8px; padding: 22px 20px 12px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
.sec-results.v18 .rf18-year { font-size: 12px; color: var(--muted); }
.sec-results.v18 .rf18-card h4 { margin: 0; font-size: 18px; line-height: 1.4; }
.sec-results.v18 .rf18-card h4 em { font-style: normal; color: var(--accent-text, var(--brand-text)); }
.sec-results.v18 .rf18-card p { flex: 1; margin: 0; font-size: 14px; color: var(--muted); }
.sec-results.rf-photo { position: relative; overflow: hidden; }
.sec-results.rf-photo .ft-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: 0; }
.sec-results.rf-photo.has-bg::before { content: ''; position: absolute; inset: 0; z-index: 1; background: linear-gradient(90deg, rgba(0, 0, 0, .78), rgba(0, 0, 0, .45)); }
.sec-results.rf-photo .rf19-in, .sec-results.rf-photo .rf24-in { position: relative; z-index: 2; }
.sec-results.v19:not(.has-bg) { background: radial-gradient(120% 140% at 100% 0%, color-mix(in srgb, var(--brand) 55%, transparent), transparent 60%), var(--bg); }
.sec-results.v19 .rf19-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; }
.sec-results.v19 .rf19-card { padding: 22px 20px; border: 1px solid rgba(255, 255, 255, .22); border-radius: var(--radius); background: rgba(255, 255, 255, .08); backdrop-filter: blur(4px); }
.sec-results.v19 .rf19-card h4 { margin: 0 0 8px; font-size: 16px; color: var(--text); }
.sec-results.v19 .rf19-card b { display: block; font-size: 32px; line-height: 1.2; color: var(--text); }
.sec-results.v19 .rf19-card b small { font-size: .5em; margin-left: 2px; }
.sec-results.v19 .rf19-card p { margin: 8px 0 0; font-size: 14px; color: var(--muted); }
.sec-results.v20 .rf20-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
.sec-results.v20 .rf20-card { display: flex; flex-direction: column; overflow: hidden; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); }
.sec-results.v20 .rf20-img, .sec-results.v20 .rf20-top { display: flex; align-items: center; justify-content: center; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; background: var(--brand-soft); }
.sec-results.v20 .rf20-top b { font-size: clamp(32px, 4vw, 48px); color: var(--brand-text); }
.sec-results.v20 .rf20-top b small { font-size: .5em; margin-left: 2px; }
.sec-results.v20 .rf20-body { display: flex; flex-direction: column; flex: 1; gap: 4px; padding: 18px 20px 8px; }
.sec-results.v20 .rf20-year { font-size: 12px; color: var(--muted); }
.sec-results.v20 .rf20-body h4 { margin: 0; font-size: 17px; }
.sec-results.v20 .rf20-body p { flex: 1; margin: 0; font-size: 14px; color: var(--muted); }
.sec-results.v20 .rf20-body .ft-more { border-top: 1px solid var(--line); margin-top: 12px; }
.sec-results.v21 .rf21-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px 40px; align-items: start; }
.sec-results.v21 .rf21-cols.one { grid-template-columns: 1fr; }
.sec-results.v21 .rf21-group h4 { margin: 0 0 4px; padding-bottom: 10px; border-bottom: 2px solid var(--text); font-size: 16px; }
.sec-results.v21 .rf21-group h4 small { font-weight: 500; color: var(--brand-text); }
.sec-results.v21 .rf21-group ul { margin: 0; padding: 0; list-style: none; }
.sec-results.v21 .rf21-group li { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--line); font-size: 14px; }
.sec-results.v21 .rf21-group li > span { color: var(--muted); }
.sec-results.v22 .rf22-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
.sec-results.v22 .rf22-card { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 22px 26px; background: var(--surface); border: 1.5px solid color-mix(in srgb, var(--brand) 40%, var(--line)); border-radius: var(--radius); text-align: center; }
.sec-results.v22 .ft-laurel { flex: none; width: 22px; height: 60px; color: color-mix(in srgb, var(--brand) 35%, transparent); }
.sec-results.v22 .ft-laurel.r { transform: scaleX(-1); }
.sec-results.v22 .rf22-body { flex: 1; min-width: 0; }
.sec-results.v22 .rf22-body h4 { margin: 0 0 4px; font-size: 18px; }
.sec-results.v22 .rf22-body b { display: block; font-size: 26px; color: var(--brand-text); }
.sec-results.v22 .rf22-body p { margin: 4px 0 0; font-size: 14px; color: var(--muted); }
.sec-results.v23 .rf23-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 32px; }
.sec-results.v23 .rf23-cell b { display: block; font-size: clamp(48px, 6vw, 80px); font-weight: 800; line-height: 1; letter-spacing: -.02em; color: var(--text); }
.sec-results.v23 .rf23-cell b small { font-size: .42em; margin-left: 4px; font-weight: 700; }
.sec-results.v23 .rf23-cell.on b { color: var(--accent-text, var(--brand-text)); }
.sec-results.v23 .rf23-tag { display: inline-flex; align-items: center; justify-content: center; width: 100%; min-height: 52px; margin: 16px 0 14px; padding: 6px 16px; border: 3px solid color-mix(in srgb, var(--text) 45%, transparent); border-radius: 99px; font-size: 16px; font-weight: 700; text-align: center; }
.sec-results.v23 .rf23-cell.on .rf23-tag { border-color: var(--accent-text, var(--brand-text)); }
.sec-results.v23 .rf23-cell p { margin: 0; font-size: 14px; line-height: 1.7; color: var(--muted); }
.sec-results.v24 .rf24-in { display: flex; flex-direction: column; align-items: center; padding: 40px 0; text-align: center; }
.sec-results.v24 .rf24-tag { margin: 0 0 18px; padding: 8px 26px; border: 1px solid var(--accent-text, var(--brand-text)); color: var(--accent-text, var(--brand-text)); font-weight: 700; }
.sec-results.v24 .rf24-sub { margin: 0 0 10px; font-size: 16px; color: var(--muted); }
.sec-results.v24 .rf24-title .a-title { margin: 0; font-size: clamp(28px, 4vw, 48px); }
.sec-results.v24 .rf24-line { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 0; margin: 26px 0 0; padding: 0; list-style: none; }
.sec-results.v24 .rf24-line li { padding: 0 18px; font-size: 15px; }
.sec-results.v24 .rf24-line li + li { border-left: 1px solid var(--line); }
.sec-results.v24 .rf24-line b { color: var(--accent-text, var(--brand-text)); }
.sec-results.v25 .rf25-band { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 32px; }
.sec-results.v25 .rf25-head .a-title { margin: 0; font-size: 22px; white-space: nowrap; }
.sec-results.v25 .rf25-view { display: flex; overflow: hidden; -webkit-mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent); mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent); }
.sec-results.v25 .rf25-track { display: flex; flex: none; gap: 56px; margin: 0; padding: 0 28px; list-style: none; animation: rf25roll var(--rf-dur, 20s) linear infinite; }
.sec-results.v25 .rf25-track li { white-space: nowrap; font-size: 22px; font-weight: 700; }
.sec-results.v25 .rf25-track b { color: var(--accent-text, var(--brand-text)); }
.sec-results.v25 .rf25-view:hover .rf25-track { animation-play-state: paused; }
@keyframes rf25roll { to { transform: translateX(-100%); } }
@media (prefers-reduced-motion: reduce) { .sec-results.v25 .rf25-track { animation: none; } .sec-results.v25 .rf25-track[aria-hidden] { display: none; } .sec-results.v25 .rf25-view { overflow-x: auto; } }
.sec-results.v26 .rf26-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 14px; max-width: 1040px; margin: 0 auto; }
.sec-results.v26 .rf26-card { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 22px 16px; background: var(--surface); border-radius: var(--radius); box-shadow: var(--shadow); text-align: center; }
.sec-results.v26 .rf26-year { font-size: 11px; font-weight: 700; letter-spacing: var(--label-tracking); color: var(--brand-text); }
.sec-results.v26 .rf26-name { margin: 0; font-size: 15px; font-weight: 700; }
.sec-results.v26 .rf26-card b { font-family: var(--font-head); font-size: 40px; font-weight: 500; line-height: 1.15; }
.sec-results.v26 .rf26-card b small { font-size: .55em; }
.sec-results.v26 .rf26-sub { font-size: 12px; color: var(--muted); }
.sec-results.v26 .rf26-btn { display: flex; justify-content: center; }
@media (max-width: 900px) {
  .sec-results .ft-hsplit, .sec-results.v17 .rf17-grid { grid-template-columns: 1fr; }
  .sec-results.v20 .rf20-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 720px) {
  .sec-results .ft-hsplit { gap: 12px; margin-bottom: 24px; }
  .sec-results.v14 .rf14-list { columns: 1; padding: 12px 16px; }
  .sec-results.v14 .rf14-badge { width: 104px; }
  .sec-results.v14 .rf14-badge b { font-size: 20px; }
  .sec-results.v15 .rf15-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 12px; }
  .sec-results.v17 .rf17-row b { font-size: 24px; }
  .sec-results.v20 .rf20-grid, .sec-results.v21 .rf21-cols, .sec-results.v22 .rf22-grid { grid-template-columns: 1fr; }
  .sec-results.v22 .rf22-card { padding: 18px 14px; }
  .sec-results.v23 .rf23-grid { gap: 28px; }
  .sec-results.v24 .rf24-line { flex-direction: column; gap: 8px; }
  .sec-results.v24 .rf24-line li + li { border-left: 0; }
  .sec-results.v25 .rf25-band { grid-template-columns: 1fr; gap: 14px; }
  .sec-results.v25 .rf25-track li { font-size: 18px; }
  .sec-results.v26 .rf26-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-results.v26 .rf26-card b { font-size: 32px; }
}`;

// ═════════════════════════════════════════════════════════
// 후기 13~16
// ═════════════════════════════════════════════════════════
const reviews = (p) => list(p.항목).map((r) => (typeof r === 'string' ? { 글: r } : r ?? {})).filter((r) => !isBlank(r.글));
const who = (r) => `<span class="rv-who">${esc(isBlank(r.이름) ? '학부모' : r.이름)}</span>`;
const starHtml = (r) => opt(r.별점, `<span class="stars" aria-label="별점 ${esc(r.별점)}">${stars(r.별점)}</span>`);
const tagList = (r) => (r.태그 ? [].concat(r.태그).filter((t) => !isBlank(t)) : []);
/** 제목이 없으면 글 앞부분을 제목처럼 */
const shortTitle = (r) => (isBlank(r.제목) ? (str(r.글).length > 40 ? `${str(r.글).slice(0, 40)}…` : str(r.글)) : str(r.제목));

const rv13 = (c) => {
  const rows = reviews(c.props).map((r, i) => `<details class="rf-acc"${i === 0 ? ' open' : ''}><summary><span class="rf-acc-t">${esc(shortTitle(r))}</span><span class="rf-acc-meta">${who(r)}${opt(r.날짜, `<time>${esc(r.날짜)}</time>`)}</span></summary><div class="rf-acc-body">${starHtml(r)}<p>${esc(r.글)}</p>${more(r, '후기 전체 보기')}</div></details>`).join('');
  return c.wrap(`${headCenter(c)}<div class="rf-acc-list">${rows}</div>`, 'dark');
};

const rv14 = (c) => {
  const link = isBlank(c.props.버튼링크) ? '' : `<a class="rf14-all" href="${esc(safeUrl(c.props.버튼링크))}">${esc(isBlank(c.props.버튼글자) ? '전체보기' : c.props.버튼글자)} ›</a>`;
  const rows = reviews(c.props).map((r) => `<li><div class="rf14-meta">${starHtml(r)}${who(r)}${tags(tagList(r))}</div><p>${esc(r.글)}</p></li>`).join('');
  return c.wrap(`<div class="rf14-head">${title(c)}${link}</div>${intro(c)}<ul class="rf14-rows">${rows}</ul>`);
};

const rv15 = (c) => {
  const cards = reviews(c.props).map((r) => `<article class="rf15-card"><span class="rf15-q" aria-hidden="true">“</span><div class="rf15-tags">${tags(tagList(r))}${starHtml(r)}</div>${opt(r.제목, `<h4>${esc(r.제목)}</h4>`)}<p>${esc(r.글)}</p><footer>${who(r)}</footer></article>`).join('');
  return c.wrap(`${headCenter(c, true)}<div class="rf15-track" tabindex="0" aria-label="후기 넘겨 보기">${cards}</div>`);
};

const rv16 = (c) => {
  const cards = reviews(c.props).map((r, i) => `<article class="rf16-card${i % 2 ? ' alt' : ''}"><p class="rf16-who">${who(r)}${tags(tagList(r))}</p><p class="rf16-txt">${esc(r.글)}</p>${starHtml(r)}${more(r, '후기')}</article>`).join('');
  return c.wrap(`<div class="rf16-head">${label(c, 'ft-label')}${title(c)}${intro(c)}</div><div class="rf16-grid">${cards}</div>${button(c, 2)}`, 'rf-tint');
};

const REVIEW_CSS = `.sec-reviews .ft-arr { display: inline-block; margin-left: 6px; }
.sec-reviews .ft-label { margin: 0 0 12px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); color: var(--brand-text); }
.sec-reviews .ft-pill { display: inline-block; margin: 0 0 14px; padding: 4px 14px; border-radius: 99px; background: var(--brand-soft); color: var(--brand-text); font-size: 12px; font-weight: 700; }
.sec-reviews .ft-more { display: inline-flex; align-items: center; min-height: 44px; font-size: 14px; font-weight: 600; color: var(--brand-text); text-decoration: none; }
.sec-reviews .ft-btn { margin-top: 28px; }
.sec-reviews .ft-hcenter { text-align: center; }
.sec-reviews.rf-tint { background: var(--bg-alt); }
.sec-reviews.v13 .rf-acc-list { max-width: 880px; margin: 0 auto; border-top: 1px solid var(--brand-text); }
.sec-reviews.v13 .rf-acc { border-bottom: 1px solid var(--line); }
.sec-reviews.v13 .rf-acc summary { display: flex; justify-content: space-between; align-items: center; gap: 16px; min-height: 52px; padding: 10px 4px; cursor: pointer; list-style: none; }
.sec-reviews.v13 .rf-acc summary::-webkit-details-marker { display: none; }
.sec-reviews.v13 .rf-acc summary::after { content: '⌄'; flex: none; color: var(--muted); transition: transform .2s ease; }
.sec-reviews.v13 .rf-acc[open] summary::after { transform: rotate(180deg); }
.sec-reviews.v13 .rf-acc-t { flex: 1; min-width: 0; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-reviews.v13 .rf-acc[open] .rf-acc-t { color: var(--brand-text); }
.sec-reviews.v13 .rf-acc-meta { display: flex; gap: 16px; flex: none; font-size: 13px; color: var(--muted); }
.sec-reviews.v13 .rf-acc-body { margin: 0 4px 16px; padding: 16px 18px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
.sec-reviews.v13 .rf-acc-body p { margin: 6px 0 0; line-height: 1.7; }
.sec-reviews.v14 .rf14-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding-bottom: 12px; border-bottom: 2px solid var(--text); }
.sec-reviews.v14 .rf14-head .a-title { margin: 0; font-size: clamp(22px, 2.6vw, 30px); }
.sec-reviews.v14 .rf14-all { flex: none; display: inline-flex; align-items: center; min-height: 44px; font-size: 14px; color: var(--muted); text-decoration: none; }
.sec-reviews.v14 > .sec-inner > .a-text { margin: 12px 0 0; color: var(--muted); }
.sec-reviews.v14 .rf14-rows { margin: 0; padding: 0; list-style: none; }
.sec-reviews.v14 .rf14-rows li { padding: 16px 0; border-bottom: 1px solid var(--line); }
.sec-reviews.v14 .rf14-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; font-size: 13px; }
.sec-reviews.v14 .rf14-rows p { margin: 6px 0 0; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-reviews.v15 .rf15-track { display: flex; gap: 18px; overflow-x: auto; padding: 4px 2px 14px; scroll-snap-type: x mandatory; }
.sec-reviews.v15 .rf15-card { flex: 0 0 calc((100% - 36px) / 3); min-width: 260px; scroll-snap-align: start; display: flex; flex-direction: column; padding: 22px 22px 18px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); }
.sec-reviews.v15 .rf15-q { font-family: var(--font-head); font-size: 44px; line-height: .6; height: 22px; color: var(--brand-text); opacity: .35; }
.sec-reviews.v15 .rf15-tags { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 8px 0; }
.sec-reviews.v15 .rf15-card h4 { margin: 0 0 6px; font-size: 15px; }
.sec-reviews.v15 .rf15-card p { flex: 1; margin: 0 0 14px; font-size: 14px; line-height: 1.7; color: var(--muted); }
.sec-reviews.v15 .rf15-card footer { padding-top: 10px; border-top: 1px solid var(--line); }
.sec-reviews.v16 .rf16-head { margin-bottom: 32px; }
.sec-reviews.v16 .rf16-head .a-title { margin: 0 0 10px; font-size: clamp(28px, 3.6vw, 42px); line-height: 1.3; }
.sec-reviews.v16 .rf16-head .a-text { color: var(--muted); }
.sec-reviews.v16 .rf16-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 18px; }
.sec-reviews.v16 .rf16-card { display: flex; flex-direction: column; gap: 10px; min-height: 200px; padding: 30px 28px 18px; background: var(--surface); border-radius: calc(var(--radius) * 1.5); }
.sec-reviews.v16 .rf16-card.alt { background: var(--brand-soft); }
.sec-reviews.v16 .rf16-who { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0; font-size: 12px; }
.sec-reviews.v16 .rf16-txt { flex: 1; margin: 0; font-size: clamp(19px, 2vw, 24px); font-weight: 700; line-height: 1.5; }
@media (max-width: 720px) {
  .sec-reviews.v13 .rf-acc summary { flex-wrap: wrap; gap: 4px 12px; }
  .sec-reviews.v13 .rf-acc-t { flex-basis: 100%; white-space: normal; }
  .sec-reviews.v15 .rf15-card { flex-basis: 82%; min-width: 0; }
  .sec-reviews.v16 .rf16-grid { grid-template-columns: 1fr; }
  .sec-reviews.v16 .rf16-card { min-height: 0; padding: 22px 20px 14px; }
}`;

const S = 'shots';
export default {
  blocks: [],
  shapes: [
    {
      type: '합격실적',
      variants: [
        { id: 13, name: '머리 좌우 + 요약 줄', 묶음: '머리 좌우', usage: 24, source: `${S}/00a539051ca5/p1_s01.jpg`, html: rs13 },
        { id: 14, name: '색 바탕 포스터 + 동그라미', 묶음: '색 바탕 강조', usage: 10, source: `${S}/74109f29a4a3/p2_s05.jpg`, html: rs14 },
        { id: 15, name: '가운데 메달 칸', 묶음: '가운데 정렬', usage: 8, source: `${S}/376d07fc9550/p0_s03.jpg`, html: rs15 },
        { id: 16, name: '가로 넘김 카드', 묶음: '넘김·흐름', usage: 6, source: 'shots2/d9668402655c/pg200_n06.jpg', html: rs16 },
        { id: 17, name: '왼쪽 큰 글 + 오른쪽 목록', 묶음: '머리 좌우', usage: 6, source: `${S}/376d07fc9550/p0_s01.jpg`, html: rs17 },
        { id: 18, name: '어두운 바탕 안내 카드', 묶음: '어두운·사진 바탕', usage: 6, source: `${S}/88a5974c225c/p0_s16.jpg`, html: rs18 },
        { id: 19, name: '사진 배경 + 글 카드 줄', 묶음: '어두운·사진 바탕', usage: 5, source: `${S}/f56a7eddf241/p0_s04.jpg`, html: rs19 },
        { id: 20, name: '사진 위 카드 3칸', 묶음: '카드 격자', usage: 4, source: `${S}/6620753a842f/p1_s14.jpg`, html: rs20 },
        { id: 21, name: '분류별 명단 2단', 묶음: '목록형', usage: 3, source: `${S}/00a539051ca5/p1_s02.jpg`, html: rs21 },
        { id: 22, name: '월계 장식 카드 2칸', 묶음: '카드 격자', usage: 3, source: `${S}/de38d892509d/p1_s02.jpg`, html: rs22 },
        { id: 23, name: '큰 숫자 + 테두리 이름표', 묶음: '어두운·사진 바탕', usage: 3, source: `${S}/1815d7a76d9a/p2_s03.jpg`, html: rs23 },
        { id: 24, name: '사진 배경 가운데 합계', 묶음: '어두운·사진 바탕', usage: 3, source: `${S}/a006a166b2f5/p0_s03.jpg`, html: rs24 },
        { id: 25, name: '한 줄 흐르는 띠', 묶음: '넘김·흐름', usage: 2, source: `${S}/32539bd47ce6/p0_s04.jpg`, html: rs25 },
        { id: 26, name: '합격률 카드 줄', 묶음: '가운데 정렬', usage: 2, source: `${S}/5d459705398c/p0_s02.jpg`, html: rs26 },
      ],
      css: RESULTS_CSS,
    },
    {
      type: '후기',
      variants: [
        { id: 13, name: '어두운 펼침 목록', 묶음: '목록형', usage: 1, source: `${S}/07f0f0b0ea1f/p1_s17.jpg`, html: rv13 },
        { id: 14, name: '별점 한 줄 목록', 묶음: '목록형', usage: 1, source: `${S}/cbf9afd7bda2/p0_s05.jpg`, html: rv14 },
        { id: 15, name: '배지 카드 넘김', 묶음: '카드', usage: 1, source: `${S}/c03055fabb9f/p1_s09.jpg`, html: rv15 },
        { id: 16, name: '큰 글 카드 2장', 묶음: '카드', usage: 1, source: `${S}/ff505a6c1ec8/p0_s18.jpg`, html: rv16 },
      ],
      css: REVIEW_CSS,
    },
  ],
};
