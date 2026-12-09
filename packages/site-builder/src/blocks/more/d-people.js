// T-104 모양 늘리기 묶음 (d-people). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md.
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// T-109 강사소개·학원소개 (variants_r0.12.json kinds['강사소개'] 반복 군집 20가지, kinds['학원소개'] 반복 군집 18가지).
// 강사소개 새 모양 12~24 (13개). 건너뛴 군집: 4번째(2칸 사진 옆 약력 → 기존 10), 14번째(가운데 한 명씩 → 새 20),
//   15번째(가운데 큰 제목 글 → 기존 5), 17번째(아이콘 줄 넘김 → 새 14), 18번째(왼쪽 제목 나눔 → 새 21), 20번째(숫자 넘김 → 새 22).
// 학원소개 새 모양 11~22 (12개). 건너뛴 군집: 3번째(배경 사진 글 → 기존 6·7), 11번째(가운데 제목 + 사진 → 기존 9),
//   16번째(아이콘 줄 → 새 17), 17번째(사진 넘김 → 새 15), 18번째(사진 + 글 한 단 → 기존 1).
// 모양(배치·비율·칸 수)만 참고했다. 학원 실제 사진·문구는 쓰지 않는다.
// 사진 없는 강사는 이름 첫 글자를 대표색 칸에 그린다. 빈 값은 그 조각을 빼고 그린다.
import { esc, safeUrl, isBlank } from '../../util.js';
import { list, str, head, photos, img, initial } from '../parts.js';

// 근거 캡처 경로 (design-assets 기준)
const S = (p) => `shots/${p}.jpg`;

// ───────── 강사 공용 조각 ─────────
const teachers = (c) => list(c.props.항목).filter((t) => t && !isBlank(t.이름));
const tPic = (t) => { const p = typeof t.사진 === 'string' ? t.사진 : t.사진?.그림; return isBlank(p) ? '' : p; };
/** 강사 사진, 없으면 이름 첫 글자를 대표색 칸에 */
const av = (t, cls = '') => {
  const p = tPic(t);
  return p
    ? `<img class="dp-av ${cls}" src="${esc(safeUrl(p))}" alt="${esc(str(t.이름))} 강사" loading="lazy">`
    : `<div class="dp-av dp-ini ${cls}" aria-hidden="true"><span>${initial(t.이름)}</span></div>`;
};
const subj = (t) => list(t.과목).filter((s) => !isBlank(s)).map(str);
const bio = (t) => list(t.약력).filter((s) => !isBlank(s)).map(str);
const subjLine = (t, cls = 'dp-sub') => (subj(t).length ? `<p class="${cls}">${esc(subj(t).join(' · '))}</p>` : '');
const bioList = (t, cls = 'dp-bio') => (bio(t).length ? `<ul class="${cls}">${bio(t).map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : '');
/** 한마디: 따로 적은 한마디·소개가 없으면 첫 약력 */
const say = (t) => [t.한마디, t.소개, bio(t)[0]].find((v) => !isBlank(v)) ?? '';
const name = (t, tag = 'h4', cls = '') => `<${tag}${cls ? ` class="${cls}"` : ''}>${esc(t.이름)}</${tag}>`;
const pad2 = (i) => String(i + 1).padStart(2, '0');

// 12: 프로필 줄 · 약력 두 칸 (군집 1, 22곳)
const t12 = (c) => c.wrap(`${head(c)}<div class="dt12-list">${teachers(c).map((t) => `<article class="dt12-row">${av(t, 'dt12-av')}<div class="dt12-main"><div class="dt12-top">${name(t)}${subjLine(t)}</div>${bioList(t, 'dp-bio dt12-bio')}</div></article>`).join('')}</div>`);

// 13: 이름 펼침 목록 (군집 2, 7곳 — 이름 줄을 눌러 한 명씩 본다)
const t13 = (c) => c.wrap(`${head(c)}<div class="dt13-list">${teachers(c).map((t, i) => `<details class="dt13-item"${i === 0 ? ' open' : ''}><summary>${av(t, 'dt13-mini')}<span class="dt13-nm">${esc(t.이름)}</span>${subjLine(t, 'dp-sub dt13-sub')}<span class="dt13-arrow" aria-hidden="true"></span></summary><div class="dt13-body">${av(t, 'dt13-big')}<div>${name(t)}${subjLine(t)}${bioList(t)}</div></div></details>`).join('')}</div>`);

// 14: 세로 사진 카드 넘김 (군집 3, 5곳)
const t14 = (c) => c.wrap(`${head(c)}<div class="dt14-row">${teachers(c).map((t) => `<article class="dt14-card">${av(t, 'dt14-av')}<div class="dt14-txt">${subjLine(t)}${name(t)}${isBlank(say(t)) ? '' : `<p class="dt14-say">${esc(say(t))}</p>`}</div></article>`).join('')}</div>`);

// 15: 큰 제목 + 글 카드 3칸 (군집 5, 5곳)
const t15 = (c) => c.wrap(`${head(c)}<div class="dt15-grid">${teachers(c).map((t) => `<article class="dt15-card">${subjLine(t, 'dp-sub dt15-sub')}${name(t)}${bioList(t)}</article>`).join('')}</div>`);

// 16: 과목 줄 + 6칸 사진 카드 (군집 6, 4곳)
const t16 = (c) => {
  const ts = teachers(c);
  const all = [...new Set(ts.flatMap(subj))];
  const chips = all.length > 1 ? `<ul class="dt16-chips" aria-label="담당 과목">${all.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : '';
  return c.wrap(`${head(c)}${chips}<div class="dt16-grid">${ts.map((t) => `<article class="dt16-card">${av(t, 'dt16-av')}<div class="dt16-txt">${name(t)}${subjLine(t)}</div></article>`).join('')}</div>`);
};

// 17: 표로 보기 (군집 7, 4곳)
const t17 = (c) => c.wrap(`${head(c)}<table class="dt17-table"><thead><tr><th scope="col">선생님</th><th scope="col">과목</th><th scope="col">약력</th></tr></thead><tbody>${teachers(c).map((t) => `<tr><th scope="row"><span class="dt17-who">${av(t, 'dt17-av')}${esc(t.이름)}</span></th><td data-k="과목">${esc(subj(t).join(', '))}</td><td data-k="약력">${esc(bio(t).join(' · '))}</td></tr>`).join('')}</tbody></table>`);

// 18: 과목 위 · 사진 아래 카드 (군집 8, 3곳)
const t18 = (c) => c.wrap(`${head(c)}<div class="dt18-grid">${teachers(c).map((t) => `<article class="dt18-card"><div class="dt18-txt">${subjLine(t, 'dp-sub dt18-sub')}${isBlank(say(t)) ? '' : `<p class="dt18-say">${esc(say(t))}</p>`}<i class="dt18-bar" aria-hidden="true"></i><h4>${esc(t.이름)}<small>선생님</small></h4></div>${av(t, 'dt18-av')}</article>`).join('')}</div>`);

// 19: 동그란 사진 6칸 (군집 9, 3곳)
const t19 = (c) => c.wrap(`${head(c)}<div class="dt19-grid">${teachers(c).map((t) => `<article class="dt19-card">${av(t, 'dt19-av')}${name(t)}${subjLine(t)}</article>`).join('')}</div>`);

// 20: 한 명씩 · 한마디 크게 (군집 10·14, 3+2곳)
const t20 = (c) => c.wrap(`${head(c)}<div class="dt20-row">${teachers(c).map((t) => `<figure class="dt20-card">${isBlank(say(t)) ? '' : `<blockquote>${esc(say(t))}</blockquote>`}<figcaption>${av(t, 'dt20-av')}<span><b>${esc(t.이름)}</b>${subjLine(t)}</span></figcaption></figure>`).join('')}</div>`);

// 21: 왼쪽 제목 + 사진 카드 줄 (군집 11·18, 3+2곳)
const t21 = (c) => {
  const ts = teachers(c);
  return c.wrap(`<div class="dt21-split"><div class="dt21-side">${head(c)}<p class="dt21-stat"><b>${ts.length}</b><span>명의 선생님</span></p></div><div class="dt21-row">${ts.map((t) => `<article class="dt21-card"><div class="dt21-txt">${subjLine(t)}${name(t)}</div>${av(t, 'dt21-av')}</article>`).join('')}</div></div>`);
};

// 22: 숫자 + 명단 (군집 12·20, 2+2곳)
const t22 = (c) => {
  const ts = teachers(c);
  const n = new Set(ts.flatMap(subj)).size;
  const stats = [[`${ts.length}명`, '함께하는 선생님'], n ? [`${n}과목`, '담당 과목'] : null].filter(Boolean);
  return c.wrap(`${head(c)}<div class="dt22-stats">${stats.map(([b, s]) => `<p><b>${esc(b)}</b><span>${esc(s)}</span></p>`).join('')}</div><ol class="dt22-list">${ts.map((t) => `<li><div class="dt22-nm">${name(t)}${subjLine(t)}</div>${bio(t).length ? `<p class="dt22-bio">${esc(bio(t).join(' · '))}</p>` : ''}</li>`).join('')}</ol>`);
};

// 23: 어두운 바탕 · 번호 4칸 카드 (군집 13·19, 2+2곳)
const t23 = (c) => c.wrap(`${head(c)}<div class="dt23-grid">${teachers(c).map((t, i) => `<article class="dt23-card"><span class="dt23-no">${pad2(i)}</span>${av(t, 'dt23-av')}<div class="dt23-txt">${subjLine(t)}${name(t)}${bioList(t)}</div></article>`).join('')}</div>`, 'dark');

// 24: 왼쪽 소개 + 오른쪽 명단 (군집 16, 2곳)
const t24 = (c) => c.wrap(`<div class="dt24-split"><div class="dt24-side">${head(c)}</div><div class="dt24-list">${teachers(c).map((t) => `<article class="dt24-row">${av(t, 'dt24-av')}<div><div class="dt24-top">${name(t)}${subjLine(t)}</div>${bio(t).length ? `<p class="dt24-bio">${esc(bio(t).join(' · '))}</p>` : ''}</div></article>`).join('')}</div></div>`);

const TEACHER_CSS = `.sec-teachers .dp-av { display: block; width: 100%; aspect-ratio: 1 / 1; object-fit: cover; border-radius: var(--radius); background: var(--brand-soft); }
.sec-teachers .dp-ini { display: flex; align-items: center; justify-content: center; color: var(--brand); font-weight: 800; font-size: clamp(1.4rem, 4vw, 3rem); background: linear-gradient(135deg, var(--brand-soft), color-mix(in srgb, var(--brand) 22%, var(--surface))); }
.sec-teachers .dp-sub { margin: 0; color: var(--brand-text); font-weight: 700; font-size: .9rem; }
.sec-teachers .dp-bio { margin: 8px 0 0; padding-left: 1.1em; color: var(--muted); font-size: .93rem; }
.sec-teachers :is(.dt12-row, .dt13-body, .dt14-card, .dt15-card, .dt16-card, .dt18-card, .dt19-card, .dt20-card, .dt21-card, .dt22-list li, .dt23-card, .dt24-row) h4 { margin: 0; font-size: 1.15rem; }
/* 12 */
.sec-teachers.v12 .dt12-list { border-top: 2px solid var(--text); }
.sec-teachers.v12 .dt12-row { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 28px; padding: 26px 0; border-bottom: 1px solid var(--line); align-items: start; }
.sec-teachers.v12 .dt12-top { display: flex; flex-wrap: wrap; gap: 4px 14px; align-items: baseline; }
.sec-teachers.v12 .dt12-top h4 { font-size: 1.35rem; }
.sec-teachers.v12 .dt12-bio { columns: 2; column-gap: 32px; max-width: 760px; }
.sec-teachers.v12 .dt12-bio li { break-inside: avoid; margin-bottom: 4px; }
@media (max-width: 720px) { .sec-teachers.v12 .dt12-row { grid-template-columns: 84px minmax(0, 1fr); gap: 16px; padding: 18px 0; } .sec-teachers.v12 .dt12-bio { columns: 1; } }
/* 13 */
.sec-teachers.v13 .dt13-list { display: grid; gap: 10px; max-width: 900px; margin: 0 auto; }
.sec-teachers.v13 .dt13-item { border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); overflow: hidden; }
.sec-teachers.v13 summary { display: flex; align-items: center; gap: 14px; padding: 12px 18px; cursor: pointer; list-style: none; }
.sec-teachers.v13 summary::-webkit-details-marker { display: none; }
.sec-teachers.v13 .dt13-item[open] summary { background: var(--brand-soft); }
.sec-teachers.v13 .dt13-mini { width: 40px; flex: none; border-radius: 50%; font-size: 1rem; }
.sec-teachers.v13 .dt13-nm { font-weight: 700; font-size: 1.05rem; }
.sec-teachers.v13 .dt13-sub { flex: 1; min-width: 0; }
.sec-teachers.v13 .dt13-arrow { margin-left: auto; width: 10px; height: 10px; border-right: 2px solid var(--muted); border-bottom: 2px solid var(--muted); transform: rotate(45deg); transition: transform .2s; flex: none; }
.sec-teachers.v13 .dt13-item[open] .dt13-arrow { transform: rotate(-135deg); }
.sec-teachers.v13 .dt13-body { display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: 24px; padding: 22px 18px; }
.sec-teachers.v13 .dt13-body h4 { font-size: 1.3rem; margin-bottom: 4px; }
@media (max-width: 720px) { .sec-teachers.v13 .dt13-body { grid-template-columns: 1fr; } .sec-teachers.v13 .dt13-big { max-width: 200px; } .sec-teachers.v13 .dt13-sub { display: none; } }
/* 14 */
.sec-teachers.v14 .dt14-row { display: flex; gap: 18px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 10px; }
.sec-teachers.v14 .dt14-card { flex: 0 0 calc((100% - 54px) / 4); min-width: 200px; scroll-snap-align: start; }
.sec-teachers.v14 .dt14-av { aspect-ratio: 3 / 4; }
.sec-teachers.v14 .dt14-txt { padding: 12px 2px 0; }
.sec-teachers.v14 .dt14-txt h4 { margin-top: 2px; }
.sec-teachers.v14 .dt14-say { margin: 6px 0 0; color: var(--muted); font-size: .9rem; }
@media (max-width: 720px) { .sec-teachers.v14 .dt14-card { flex-basis: 68%; min-width: 0; } }
/* 15 */
.sec-teachers.v15 .sec-head :is(h1, h2) { font-size: clamp(1.8rem, 4vw, 2.8rem); }
.sec-teachers.v15 .dt15-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; }
.sec-teachers.v15 .dt15-card { padding: 26px 24px; border-radius: var(--radius); background: var(--brand-soft); }
.sec-teachers.v15 .dt15-sub { display: inline-block; margin-bottom: 12px; padding: 3px 12px; border-radius: 99px; background: var(--brand); color: var(--brand-contrast); font-size: .82rem; }
.sec-teachers.v15 .dt15-card h4 { font-size: 1.3rem; }
/* 16 */
.sec-teachers.v16 .dt16-chips { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; margin: 0 0 22px; padding: 0; }
.sec-teachers.v16 .dt16-chips li { padding: 6px 16px; border: 1px solid var(--line); border-radius: 99px; font-size: .9rem; background: var(--surface); }
.sec-teachers.v16 .dt16-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 14px; }
.sec-teachers.v16 .dt16-card { border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); overflow: hidden; }
.sec-teachers.v16 .dt16-av { border-radius: 0; aspect-ratio: 4 / 5; }
.sec-teachers.v16 .dt16-txt { padding: 10px 12px 12px; }
.sec-teachers.v16 .dt16-txt h4 { font-size: 1rem; }
@media (max-width: 1000px) { .sec-teachers.v16 .dt16-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 720px) { .sec-teachers.v16 .dt16-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
/* 17 */
.sec-teachers.v17 .dt17-table { width: 100%; border-collapse: collapse; border-top: 2px solid var(--text); font-size: .95rem; }
.sec-teachers.v17 .dt17-table :is(th, td) { padding: 12px 14px; border-bottom: 1px solid var(--line); text-align: left; vertical-align: middle; }
.sec-teachers.v17 thead th { background: var(--brand-soft); font-weight: 700; white-space: nowrap; }
.sec-teachers.v17 tbody td { color: var(--muted); }
.sec-teachers.v17 .dt17-who { display: inline-flex; align-items: center; gap: 10px; font-weight: 700; white-space: nowrap; }
.sec-teachers.v17 .dt17-av { width: 36px; border-radius: 50%; font-size: .95rem; }
@media (max-width: 720px) {
  .sec-teachers.v17 thead { display: none; }
  .sec-teachers.v17 .dt17-table, .sec-teachers.v17 tbody, .sec-teachers.v17 tr, .sec-teachers.v17 tbody :is(th, td) { display: block; width: auto; }
  .sec-teachers.v17 tr { padding: 10px 0; border-bottom: 1px solid var(--line); }
  .sec-teachers.v17 .dt17-table tbody :is(th, td) { border: 0; padding: 3px 4px; }
  .sec-teachers.v17 td[data-k]:empty { display: none; }
}
/* 18 */
.sec-teachers.v18 .dt18-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
.sec-teachers.v18 .dt18-card { position: relative; min-height: 280px; padding: 20px 18px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); overflow: hidden; }
.sec-teachers.v18 .dt18-txt { position: relative; z-index: 1; width: 62%; display: flex; flex-direction: column; gap: 8px; height: 100%; }
.sec-teachers.v18 .dt18-sub { color: var(--brand); }
.sec-teachers.v18 .dt18-say { margin: 0; color: var(--muted); font-size: .88rem; }
.sec-teachers.v18 .dt18-bar { display: block; width: 28px; height: 2px; background: var(--brand); margin-top: auto; }
.sec-teachers.v18 .dt18-card h4 { font-size: 1.35rem; line-height: 1.25; }
.sec-teachers.v18 .dt18-card h4 small { display: block; font-size: 1rem; font-weight: 500; }
.sec-teachers.v18 .dt18-av { position: absolute; right: 0; bottom: 0; width: 52%; aspect-ratio: 3 / 4; border-radius: var(--radius) 0 0 0; }
@media (max-width: 1000px) { .sec-teachers.v18 .dt18-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 720px) { .sec-teachers.v18 .dt18-grid { grid-template-columns: 1fr; } .sec-teachers.v18 .dt18-card { min-height: 220px; } .sec-teachers.v18 .dt18-av { width: 40%; } }
/* 19 */
.sec-teachers.v19 .dt19-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 180px)); justify-content: center; gap: 28px 16px; text-align: center; }
.sec-teachers.v19 .dt19-av { width: 120px; margin: 0 auto 12px; border-radius: 50%; box-shadow: 0 0 0 4px var(--surface), 0 0 0 5px var(--line); }
.sec-teachers.v19 .dt19-card .dp-sub { margin-top: 4px; font-weight: 500; }
@media (max-width: 720px) { .sec-teachers.v19 .dt19-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .sec-teachers.v19 .dt19-av { width: 96px; } }
/* 20 */
.sec-teachers.v20 .sec-head { text-align: center; }
.sec-teachers.v20 .dt20-row { display: flex; gap: 20px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 10px; }
.sec-teachers.v20 .dt20-card { flex: 0 0 min(520px, 86%); scroll-snap-align: center; margin: 0; padding: 36px 32px 28px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); text-align: center; display: flex; flex-direction: column; justify-content: space-between; gap: 22px; }
.sec-teachers.v20 blockquote { position: relative; margin: 0; padding-top: 34px; font-size: 1.25rem; font-weight: 600; line-height: 1.5; }
.sec-teachers.v20 blockquote::before { content: '\\201C'; position: absolute; top: -14px; left: 50%; transform: translateX(-50%); font-size: 4rem; line-height: 1; color: var(--brand); font-family: Georgia, serif; }
.sec-teachers.v20 figcaption { display: inline-flex; align-items: center; justify-content: center; gap: 12px; text-align: left; }
.sec-teachers.v20 .dt20-av { width: 52px; flex: none; border-radius: 50%; font-size: 1.2rem; }
@media (max-width: 720px) { .sec-teachers.v20 .dt20-card { padding: 28px 20px 22px; } .sec-teachers.v20 blockquote { font-size: 1.08rem; } }
/* 21 */
.sec-teachers.v21 .dt21-split { display: grid; grid-template-columns: minmax(220px, 300px) minmax(0, 1fr); gap: 40px; align-items: center; }
.sec-teachers.v21 .dt21-side .sec-head { text-align: left; margin-bottom: 18px; }
.sec-teachers.v21 .dt21-stat { display: inline-flex; flex-direction: column; align-items: center; justify-content: center; width: 150px; aspect-ratio: 1; margin: 0; border-radius: 50%; border: 10px solid var(--brand); }
.sec-teachers.v21 .dt21-stat b { font-size: 2.4rem; line-height: 1; color: var(--brand-text); }
.sec-teachers.v21 .dt21-stat span { font-size: .85rem; color: var(--muted); }
.sec-teachers.v21 .dt21-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 240px)); gap: 14px; }
.sec-teachers.v21 .dt21-card { display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); overflow: hidden; }
.sec-teachers.v21 .dt21-txt { padding: 14px 16px 8px; }
.sec-teachers.v21 .dt21-txt .dp-sub { color: var(--muted); font-weight: 500; }
.sec-teachers.v21 .dt21-av { margin-top: auto; border-radius: 0; aspect-ratio: 1 / 1; }
@media (max-width: 860px) { .sec-teachers.v21 .dt21-split { grid-template-columns: 1fr; gap: 24px; } .sec-teachers.v21 .dt21-stat { width: 120px; border-width: 8px; } }
@media (max-width: 720px) { .sec-teachers.v21 .dt21-row { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
/* 22 */
.sec-teachers.v22 .dt22-stats { display: flex; flex-wrap: wrap; gap: 14px; margin-bottom: 24px; }
.sec-teachers.v22 .dt22-stats p { flex: 1 1 180px; margin: 0; padding: 20px; border-radius: var(--radius); background: var(--brand-soft); text-align: center; }
.sec-teachers.v22 .dt22-stats b { display: block; font-size: 2rem; color: var(--brand-text); line-height: 1.2; }
.sec-teachers.v22 .dt22-stats span { color: var(--muted); font-size: .9rem; }
.sec-teachers.v22 .dt22-list { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--line); counter-reset: dt22; }
.sec-teachers.v22 .dt22-list li { display: grid; grid-template-columns: minmax(160px, 260px) minmax(0, 1fr); gap: 16px; padding: 14px 4px; border-bottom: 1px solid var(--line); align-items: baseline; }
.sec-teachers.v22 .dt22-nm { display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap; }
.sec-teachers.v22 .dt22-bio { margin: 0; color: var(--muted); }
@media (max-width: 720px) { .sec-teachers.v22 .dt22-list li { grid-template-columns: 1fr; gap: 4px; } }
/* 23 */
.sec-teachers.v23 .dt23-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
.sec-teachers.v23 .dt23-card { position: relative; border-radius: var(--radius); background: var(--surface); border-top: 4px solid var(--brand); overflow: hidden; }
.sec-teachers.v23 .dt23-no { position: absolute; top: 10px; left: 12px; z-index: 1; padding: 2px 10px; border-radius: 99px; background: var(--brand); color: var(--brand-contrast); font-weight: 800; font-size: .85rem; }
.sec-teachers.v23 .dt23-av { border-radius: 0; aspect-ratio: 4 / 5; }
.sec-teachers.v23 .dt23-txt { padding: 14px 16px 18px; }
.sec-teachers.v23 .dt23-txt h4 { margin-top: 2px; }
@media (max-width: 1000px) { .sec-teachers.v23 .dt23-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 480px) { .sec-teachers.v23 .dt23-grid { grid-template-columns: 1fr; } .sec-teachers.v23 .dt23-av { aspect-ratio: 16 / 10; } }
/* 24 */
.sec-teachers.v24 .dt24-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr); gap: 48px; align-items: start; }
.sec-teachers.v24 .dt24-side { position: sticky; top: 90px; }
.sec-teachers.v24 .dt24-side .sec-head { text-align: left; margin-bottom: 0; }
.sec-teachers.v24 .dt24-list { display: grid; gap: 12px; }
.sec-teachers.v24 .dt24-row { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 16px; align-items: center; padding: 14px 16px; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--line); }
.sec-teachers.v24 .dt24-av { border-radius: 50%; font-size: 1.4rem; }
.sec-teachers.v24 .dt24-top { display: flex; flex-wrap: wrap; gap: 2px 10px; align-items: baseline; }
.sec-teachers.v24 .dt24-bio { margin: 4px 0 0; color: var(--muted); font-size: .9rem; }
@media (max-width: 860px) { .sec-teachers.v24 .dt24-split { grid-template-columns: 1fr; gap: 20px; } .sec-teachers.v24 .dt24-side { position: static; } }`;

// ───────── 학원소개 공용 조각 ─────────
const feats = (c) => list(c.props.특징).map((f) => (typeof f === 'string' ? { 제목: f } : f ?? {})).filter((f) => !isBlank(f.제목));
const nums = (c) => list(c.props.숫자).filter((n) => n && !isBlank(n.숫자));
const pics = (c) => photos(c.props.사진);
const bodyText = (c) => (isBlank(c.props.본문) ? '' : c.atom('본문', 1, { 글: c.props.본문 }));
const intro = (c) => `${head(c)}${bodyText(c)}`;
const ic = (f, i, cls = 'da-ic') => `<span class="${cls}" aria-hidden="true">${esc(isBlank(f.아이콘) ? i + 1 : f.아이콘)}</span>`;
const fText = (f) => (isBlank(f.글) ? '' : `<p>${esc(f.글)}</p>`);
const checks = (c) => (feats(c).length ? `<ul class="da-checks">${feats(c).map((f) => `<li><b>${esc(f.제목)}</b>${isBlank(f.글) ? '' : ` <span>${esc(f.글)}</span>`}</li>`).join('')}</ul>` : '');

// 11: 인사말 글 · 서명 (군집 1, 54곳)
const a11 = (c) => {
  const fs = feats(c);
  const sign = isBlank(c.academy?.이름) ? '' : `<p class="da11-sign">${esc(c.academy.이름)}</p>`;
  return c.wrap(`<div class="da11-letter">${intro(c)}${fs.length ? `<div class="da11-paras">${fs.map((f) => `<p><b>${esc(f.제목)}</b>${isBlank(f.글) ? '' : ` — ${esc(f.글)}`}</p>`).join('')}</div>` : ''}${sign}</div>`);
};

// 12: 사진 두 장 + 글 (군집 2, 8곳)
const a12 = (c) => {
  const ps = pics(c).slice(0, 2);
  const fig = ps.length ? `<div class="da12-pics n${ps.length}">${ps.map((p) => img(p, 'da12-img')).join('')}</div>` : '';
  return c.wrap(`<div class="da12-split${fig ? '' : ' solo'}">${fig}<div class="da12-txt">${intro(c)}${checks(c)}</div></div>`);
};

// 13: 글 + 특징 카드 2칸 (군집 4, 7곳)
const a13 = (c) => {
  const fs = feats(c);
  const cards = fs.length ? `<div class="da13-cards">${fs.map((f, i) => `<article>${ic(f, i)}<h4>${esc(f.제목)}</h4>${fText(f)}</article>`).join('')}</div>` : '';
  return c.wrap(`<div class="da13-split${cards ? '' : ' solo'}"><div class="da13-txt">${intro(c)}</div>${cards}</div>`);
};

// 14: 가운데 큰 문장 (군집 5, 6곳)
const a14 = (c) => {
  const fs = feats(c);
  return c.wrap(`<div class="da14-in">${head(c)}${isBlank(c.props.본문) ? '' : `<div class="da14-big">${bodyText(c)}</div>`}${fs.length ? `<ul class="da14-chips">${fs.map((f, i) => `<li>${ic(f, i)}${esc(f.제목)}</li>`).join('')}</ul>` : ''}</div>`);
};

// 15: 사진 띠 + 글 (군집 6·17, 6+2곳)
const a15 = (c) => {
  const ps = pics(c).slice(0, 5);
  const fs = feats(c);
  return c.wrap(`${intro(c)}${ps.length ? `<div class="da15-strip" style="--da15-n:${ps.length}">${ps.map((p) => `<figure>${img(p, 'da15-img')}${isBlank(p.설명) ? '' : `<figcaption>${esc(p.설명)}</figcaption>`}</figure>`).join('')}</div>` : ''}${fs.length ? `<div class="da15-feats">${fs.map((f) => `<div><h4>${esc(f.제목)}</h4>${fText(f)}</div>`).join('')}</div>` : ''}`);
};

// 16: 인사말 카드 · 따옴표 (군집 7, 5곳)
const a16 = (c) => {
  const fs = feats(c);
  return c.wrap(`<div class="da16-card"><span class="da16-q" aria-hidden="true">“</span>${intro(c)}${fs.length ? `<div class="da16-note">${fs.map((f) => `<p><b>${esc(f.제목)}</b>${isBlank(f.글) ? '' : ` ${esc(f.글)}`}</p>`).join('')}</div>` : ''}</div>`);
};

// 17: 아이콘 한 줄 띠 (군집 8·16, 5+2곳)
const a17 = (c) => {
  const fs = feats(c);
  return c.wrap(`${intro(c)}${fs.length ? `<div class="da17-band">${fs.map((f, i) => `<div class="da17-item">${ic(f, i)}<div><h4>${esc(f.제목)}</h4>${fText(f)}</div></div>`).join('')}</div>` : ''}`);
};

// 18: 큰 사진 + 겹친 카드 (군집 9, 4곳)
const a18 = (c) => {
  const p = pics(c)[0];
  const fs = feats(c).slice(0, 3);
  const cards = fs.length ? `<div class="da18-cards">${fs.map((f, i) => `<article>${ic(f, i)}<h4>${esc(f.제목)}</h4>${fText(f)}</article>`).join('')}</div>` : '';
  const top = p ? `${intro(c)}<div class="da18-photo">${img(p, 'da18-img')}</div>` : `<div class="da18-pan">${intro(c)}</div>`;
  return c.wrap(`${top}${cards}`, fs.length ? '' : 'da18-nocards');
};

// 19: 글·버튼 + 오른쪽 사진 (군집 10, 4곳)
const a19 = (c) => {
  const p = pics(c)[0];
  return c.wrap(`<div class="da19-split${p ? '' : ' solo'}"><div class="da19-txt">${intro(c)}${checks(c)}<div class="da19-btn">${c.atom('버튼', 1, { 글자: '상담 신청하기', 링크: '#consult' })}</div></div>${p ? `<div class="da19-pic">${img(p, 'da19-img')}</div>` : ''}</div>`);
};

// 20: 번호 붙은 4칸 카드 (군집 12, 4곳)
const a20 = (c) => {
  const fs = feats(c);
  return c.wrap(`${intro(c)}${fs.length ? `<div class="da20-grid">${fs.map((f, i) => `<article><span class="da20-no">${pad2(i)}</span><h4>${esc(f.제목)}</h4>${fText(f)}</article>`).join('')}</div>` : ''}`);
};

// 21: 어두운 바탕 · 글과 숫자 (군집 13, 4곳)
const a21 = (c) => {
  const ns = nums(c);
  const fs = feats(c);
  const right = ns.length
    ? `<dl class="da21-nums">${ns.map((n) => `<div><dt>${esc(n.제목)}</dt><dd>${esc(n.숫자)}</dd></div>`).join('')}</dl>`
    : fs.length ? `<div class="da21-feats">${fs.map((f, i) => `<article>${ic(f, i)}<div><h4>${esc(f.제목)}</h4>${fText(f)}</div></article>`).join('')}</div>` : '';
  const left = `${intro(c)}${ns.length ? checks(c) : ''}`;
  return c.wrap(`<div class="da21-split${right ? '' : ' solo'}"><div class="da21-txt">${left}</div>${right}</div>`, 'dark');
};

// 22: 가운데 제목 + 사진 카드 3칸 (군집 14, 3곳)
const a22 = (c) => {
  const ps = pics(c);
  const fs = feats(c);
  const items = fs.length ? fs.map((f, i) => ({ f, p: ps[i] })) : ps.slice(0, 3).map((p) => ({ f: { 제목: p.설명 }, p }));
  const card = ({ f, p }, i) => `<article>${p ? img(p, 'da22-img') : `<div class="da22-ph" aria-hidden="true">${esc(isBlank(f.아이콘) ? pad2(i) : f.아이콘)}</div>`}${isBlank(f.제목) && isBlank(f.글) ? '' : `<div class="da22-txt">${isBlank(f.제목) ? '' : `<h4>${esc(f.제목)}</h4>`}${fText(f)}</div>`}</article>`;
  return c.wrap(`<div class="da22-head">${intro(c)}</div>${items.length ? `<div class="da22-grid">${items.map(card).join('')}</div>` : ''}`);
};

const ABOUT_CSS = `.sec-about .da-ic { display: inline-flex; flex: none; width: 2.6em; height: 2.6em; border-radius: 50%; align-items: center; justify-content: center; background: var(--brand-soft); color: var(--brand); font-weight: 800; }
.sec-about .da-checks { list-style: none; margin: 18px 0 0; padding: 0; display: grid; gap: 10px; }
.sec-about .da-checks li { position: relative; padding-left: 28px; }
.sec-about .da-checks li::before { content: ''; position: absolute; left: 4px; top: .35em; width: 7px; height: 12px; border-right: 2px solid var(--brand); border-bottom: 2px solid var(--brand); transform: rotate(45deg); }
.sec-about .da-checks span { color: var(--muted); }
.sec-about :is(.da13-cards, .da15-feats, .da17-item, .da18-cards, .da20-grid, .da21-feats, .da22-txt) h4 { margin: 0 0 4px; font-size: 1.08rem; }
.sec-about :is(.da13-cards, .da15-feats, .da17-item, .da18-cards, .da20-grid, .da21-feats, .da22-txt) p { margin: 0; color: var(--muted); font-size: .94rem; }
/* 11 */
.sec-about.v11 .da11-letter { max-width: 860px; }
.sec-about.v11 .sec-head { text-align: left; }
.sec-about.v11 .da11-paras { margin-top: 22px; display: grid; gap: 10px; }
.sec-about.v11 .da11-paras p { margin: 0; color: var(--muted); }
.sec-about.v11 .da11-paras b { color: var(--text); }
.sec-about.v11 .da11-sign { margin: 28px 0 0; font-weight: 700; text-align: right; }
.sec-about.v11 .da11-sign::before { content: ''; display: inline-block; width: 28px; height: 1px; margin-right: 10px; vertical-align: middle; background: var(--muted); }
/* 12 */
.sec-about.v12 .da12-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 48px; align-items: center; }
.sec-about.v12 .da12-split.solo { grid-template-columns: 1fr; max-width: 860px; }
.sec-about.v12 .da12-txt .sec-head { text-align: left; }
.sec-about.v12 .da12-pics { display: grid; grid-template-columns: 1.3fr 1fr; gap: 14px; align-items: start; }
.sec-about.v12 .da12-pics.n1 { grid-template-columns: 1fr; }
.sec-about.v12 .da12-img { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; border-radius: var(--radius); }
.sec-about.v12 .da12-pics.n2 .da12-img:nth-child(2) { margin-top: 56px; aspect-ratio: 4 / 5; }
.sec-about.v12 .da12-pics.n1 .da12-img { aspect-ratio: 4 / 3; }
@media (max-width: 860px) { .sec-about.v12 .da12-split { grid-template-columns: 1fr; gap: 24px; } .sec-about.v12 .da12-pics.n2 .da12-img:nth-child(2) { margin-top: 28px; } }
/* 13 */
.sec-about.v13 .da13-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); gap: 48px; align-items: start; }
.sec-about.v13 .da13-split.solo { grid-template-columns: 1fr; }
.sec-about.v13 .da13-txt .sec-head { text-align: left; }
.sec-about.v13 .da13-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.sec-about.v13 .da13-cards article { padding: 22px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
.sec-about.v13 .da13-cards .da-ic { margin-bottom: 12px; }
@media (max-width: 860px) { .sec-about.v13 .da13-split { grid-template-columns: 1fr; gap: 24px; } }
@media (max-width: 480px) { .sec-about.v13 .da13-cards { grid-template-columns: 1fr; } }
/* 14 */
.sec-about.v14 .da14-in { max-width: 900px; margin: 0 auto; text-align: center; }
.sec-about.v14 .da14-big { font-size: clamp(1.2rem, 2.6vw, 1.75rem); font-weight: 700; line-height: 1.55; }
.sec-about.v14 .da14-big > * { font-size: inherit; font-weight: inherit; line-height: inherit; }
.sec-about.v14 .da14-chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; list-style: none; margin: 28px 0 0; padding: 0; }
.sec-about.v14 .da14-chips li { display: inline-flex; align-items: center; gap: 8px; padding: 6px 16px 6px 6px; border: 1px solid var(--line); border-radius: 99px; background: var(--surface); font-weight: 600; }
.sec-about.v14 .da14-chips .da-ic { width: 2em; height: 2em; font-size: .9rem; }
/* 15 */
.sec-about.v15 .da15-strip { display: grid; grid-template-columns: repeat(var(--da15-n), minmax(0, 1fr)); gap: 12px; margin-top: 24px; }
.sec-about.v15 .da15-strip figure { margin: 0; }
.sec-about.v15 .da15-img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; border-radius: var(--radius); display: block; }
.sec-about.v15 figcaption { margin-top: 6px; font-size: .85rem; color: var(--muted); text-align: center; }
.sec-about.v15 .da15-feats { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 20px; margin-top: 28px; padding-top: 22px; border-top: 1px solid var(--line); }
@media (max-width: 720px) { .sec-about.v15 .da15-strip { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; } .sec-about.v15 .da15-strip figure { flex: 0 0 62%; scroll-snap-align: start; } }
/* 16 */
.sec-about.v16 .da16-card { position: relative; max-width: 980px; margin: 0 auto; padding: 48px 52px; border: 1px solid var(--line); border-radius: calc(var(--radius) * 2); background: var(--surface); box-shadow: var(--shadow); }
.sec-about.v16 .da16-q { position: absolute; top: 18px; right: 32px; font-size: 5rem; line-height: 1; color: var(--brand); opacity: .35; font-family: Georgia, serif; }
.sec-about.v16 .sec-head { text-align: left; }
.sec-about.v16 .da16-note { margin-top: 24px; padding: 18px 22px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--brand-soft); display: grid; gap: 6px; }
.sec-about.v16 .da16-note p { margin: 0; color: var(--brand-text); }
@media (max-width: 720px) { .sec-about.v16 .da16-card { padding: 32px 20px; } .sec-about.v16 .da16-q { right: 16px; font-size: 3.6rem; } }
/* 17 */
.sec-about.v17 .da17-band { display: grid; grid-auto-columns: minmax(0, 1fr); grid-auto-flow: column; margin-top: 22px; padding: 22px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
.sec-about.v17 .da17-item { display: flex; gap: 14px; align-items: flex-start; padding: 0 22px; }
.sec-about.v17 .da17-item + .da17-item { border-left: 1px solid var(--line); }
@media (max-width: 720px) { .sec-about.v17 .da17-band { grid-auto-flow: row; grid-template-columns: 1fr; padding: 0; } .sec-about.v17 .da17-item { padding: 16px 4px; } .sec-about.v17 .da17-item + .da17-item { border-left: 0; border-top: 1px solid var(--line); } }
/* 18 */
.sec-about.v18 .da18-photo { margin-top: 22px; }
.sec-about.v18 .da18-img { display: block; width: 100%; aspect-ratio: 21 / 9; object-fit: cover; border-radius: var(--radius); }
.sec-about.v18 .da18-pan { padding: 48px 44px 110px; border-radius: var(--radius); background: var(--brand-soft); }
.sec-about.v18 .da18-pan .sec-head { text-align: left; }
.sec-about.v18.da18-nocards .da18-pan { padding-bottom: 48px; }
.sec-about.v18 .da18-cards { position: relative; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin: -80px 32px 0; }
.sec-about.v18 .da18-cards article { padding: 22px; border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow-hover); border: 1px solid var(--line); }
.sec-about.v18 .da18-cards .da-ic { margin-bottom: 10px; }
@media (max-width: 720px) { .sec-about.v18 .da18-img { aspect-ratio: 4 / 3; } .sec-about.v18 .da18-cards { margin: -40px 12px 0; } .sec-about.v18 .da18-pan { padding: 28px 20px 64px; } }
/* 19 */
.sec-about.v19 .da19-split { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 52px; align-items: center; }
.sec-about.v19 .da19-split.solo { grid-template-columns: 1fr; max-width: 860px; }
.sec-about.v19 .sec-head { text-align: left; }
.sec-about.v19 .sec-head :is(h1, h2) { font-size: clamp(1.8rem, 3.6vw, 2.6rem); }
.sec-about.v19 .da19-btn { margin-top: 26px; }
.sec-about.v19 .da19-btn :is(a, .a-btn) { border-radius: 99px; }
.sec-about.v19 .da19-img { display: block; width: 100%; aspect-ratio: 4 / 5; object-fit: cover; border-radius: var(--radius); }
@media (max-width: 860px) { .sec-about.v19 .da19-split { grid-template-columns: 1fr; gap: 24px; } .sec-about.v19 .da19-img { aspect-ratio: 4 / 3; } }
/* 20 */
.sec-about.v20 .da20-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-top: 22px; }
.sec-about.v20 .da20-grid article { padding: 24px 22px; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--line); }
.sec-about.v20 .da20-no { display: block; margin-bottom: 14px; font-size: 2rem; font-weight: 800; line-height: 1; color: var(--brand); }
/* 21 */
.sec-about.v21 .da21-split { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 56px; align-items: center; }
.sec-about.v21 .da21-split.solo { grid-template-columns: 1fr; max-width: 860px; }
.sec-about.v21 .sec-head { text-align: left; }
.sec-about.v21 .da21-nums { margin: 0; display: grid; }
.sec-about.v21 .da21-nums > div { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 16px 0; border-bottom: 1px solid var(--line); }
.sec-about.v21 .da21-nums > div:first-child { border-top: 1px solid var(--line); }
.sec-about.v21 .da21-nums dt { color: var(--muted); }
.sec-about.v21 .da21-nums dd { margin: 0; font-size: 2rem; font-weight: 800; color: var(--brand); line-height: 1.1; }
.sec-about.v21 .da21-feats { display: grid; gap: 12px; }
.sec-about.v21 .da21-feats article { display: flex; gap: 14px; padding: 16px; border-radius: var(--radius); background: var(--surface); }
@media (max-width: 860px) { .sec-about.v21 .da21-split { grid-template-columns: 1fr; gap: 24px; } }
/* 22 */
.sec-about.v22 .da22-head { max-width: 760px; margin: 0 auto; text-align: center; }
.sec-about.v22 .da22-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; margin-top: 28px; }
.sec-about.v22 .da22-grid article { border-radius: var(--radius); background: var(--surface); border: 1px solid var(--line); overflow: hidden; }
.sec-about.v22 :is(.da22-img, .da22-ph) { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
.sec-about.v22 .da22-ph { display: flex; align-items: center; justify-content: center; font-size: 2.4rem; font-weight: 800; color: var(--brand); background: linear-gradient(135deg, var(--brand-soft), color-mix(in srgb, var(--brand) 22%, var(--surface))); }
.sec-about.v22 .da22-txt { padding: 18px 20px 20px; text-align: center; }`;

export default {
  blocks: [],
  shapes: [
    {
      type: '강사소개',
      variants: [
        { id: 12, name: '프로필 줄 · 약력 두 칸', 묶음: '목록형', usage: 22, source: S('eca59f796ac9/p0_s11'), html: t12 },
        { id: 13, name: '이름 펼침 목록', 묶음: '목록형', usage: 7, source: S('0f6a1a1cd4da/p2_s02'), html: t13 },
        { id: 14, name: '세로 사진 카드 넘김', 묶음: '사진 강조', usage: 5, source: S('b223dc1ab5f0/p0_s04'), html: t14 },
        { id: 15, name: '큰 제목 + 글 카드 3칸', 묶음: '글 위주', usage: 5, source: S('9dd0b4b3d037/p0_s15'), html: t15 },
        { id: 16, name: '과목 줄 + 6칸 사진 카드', 묶음: '사진 강조', usage: 4, source: S('7958125870b1/p0_s05'), html: t16 },
        { id: 17, name: '표로 보기', 묶음: '목록형', usage: 4, source: S('229bfc782b0f/p2_s03'), html: t17 },
        { id: 18, name: '과목 위 · 사진 아래 카드', 묶음: '카드 격자', usage: 3, source: S('311fca87eb6a/p2_s04'), html: t18 },
        { id: 19, name: '동그란 사진 6칸', 묶음: '카드 격자', usage: 3, source: S('69638fa6f637/p0_s03'), html: t19 },
        { id: 20, name: '한 명씩 · 한마디 크게', 묶음: '글 위주', usage: 3, source: S('e8a2bc965d8f/p0_s04'), html: t20 },
        { id: 21, name: '왼쪽 제목 + 사진 카드 줄', 묶음: '좌우 나눔', usage: 3, source: S('e98ef5902445/p0_s03'), html: t21 },
        { id: 22, name: '숫자 + 명단', 묶음: '글 위주', usage: 2, source: S('05efa64b54dd/p1_s02'), html: t22 },
        { id: 23, name: '어두운 바탕 · 번호 카드', 묶음: '어두운 바탕', usage: 2, source: S('4ef278ba3beb/p2_s03'), html: t23 },
        { id: 24, name: '왼쪽 소개 + 오른쪽 명단', 묶음: '좌우 나눔', usage: 2, source: S('4ef278ba3beb/p2_s04'), html: t24 },
      ],
      css: TEACHER_CSS,
    },
    {
      type: '학원소개',
      variants: [
        { id: 11, name: '인사말 글 · 서명', 묶음: '글 위주', usage: 54, source: S('86de80d45605/p1_s01'), html: a11 },
        { id: 12, name: '사진 두 장 + 글', 묶음: '사진 강조', usage: 8, source: S('ba57207af294/p0_s02'), html: a12 },
        { id: 13, name: '글 + 특징 카드 2칸', 묶음: '좌우 나눔', usage: 7, source: S('3d2b5ec0681d/p2_s06'), html: a13 },
        { id: 14, name: '가운데 큰 문장', 묶음: '글 위주', usage: 6, source: S('fe84954341e5/p1_s03'), html: a14 },
        { id: 15, name: '사진 띠 + 글', 묶음: '사진 강조', usage: 6, source: S('67f3428bcbf7/p1_s03'), html: a15 },
        { id: 16, name: '인사말 카드 · 따옴표', 묶음: '글 위주', usage: 5, source: S('b2789da02ca3/p1_s03'), html: a16 },
        { id: 17, name: '아이콘 한 줄 띠', 묶음: '카드·띠', usage: 5, source: S('99b24cd97e17/p1_s11'), html: a17 },
        { id: 18, name: '큰 사진 + 겹친 카드', 묶음: '사진 강조', usage: 4, source: S('ba57207af294/p1_s03'), html: a18 },
        { id: 19, name: '글·버튼 + 오른쪽 사진', 묶음: '좌우 나눔', usage: 4, source: S('7d86828fe0dc/p0_s01'), html: a19 },
        { id: 20, name: '번호 붙은 카드 줄', 묶음: '카드·띠', usage: 4, source: S('49dc5646bc21/p2_s12'), html: a20 },
        { id: 21, name: '어두운 바탕 · 글과 숫자', 묶음: '좌우 나눔', usage: 4, source: S('c78ba7ea37b3/p0_s29'), html: a21 },
        { id: 22, name: '가운데 제목 + 사진 카드', 묶음: '카드·띠', usage: 3, source: S('a711b5b87b5f/p1_s04'), html: a22 },
      ],
      css: ABOUT_CSS,
    },
  ],
};
