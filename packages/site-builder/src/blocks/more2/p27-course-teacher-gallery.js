// T-197 (T-190 몫 6/7) 새 모양 묶음 (p27-course-teacher-gallery). 이 파일은 이 몫 작업자만 고친다.
// 맡은 것: 커리큘럼 9 · 강사소개 9 · 갤러리 9 (docs/research/academy-shape-gaps-1000.md '새 모양 필요 목록').
// 새 모양 번호 401~427 (커리큘럼 401~409 · 강사소개 410~418 · 갤러리 419~427).
// 모양(배치·칸 수·비율)만 참고했다. 학원 실제 사진·로고·문구는 쓰지 않는다. 내용은 props(항목·사진·제목…)에서 오고 빈 값이면 그 조각을 뺀다.
// 소개 문구·이름에 숫자(곳 수·개수) 쓰지 않는다.
// 군집 → 처리 (27개 모두 새 모양, 같은 모양·제외 없음: 기존 모양과 거리가 반경 0.12 밖)
//   커리큘럼: 11972→401 9271→402 10743→403 10806→404 12218→405 11496→406 12323→407 12802→408 17039→409
//   강사소개: 18145→410 12605→411 11111→412 11660→413 8950→414 9238→415 10500→416 11303→417 17850→418
//   갤러리:   17565→419 11052→420 13808→421 9332→422 9531→423 10791→424 9708→425 13962→426 15977→427
import { esc, safeUrl, isBlank } from '../../util.js';
import { list, str, photos, img } from '../parts.js';

// ───────── 작은 도우미 ─────────
const ok = (v) => !isBlank(v);
const T = (v) => esc(str(v));
const pad2 = (n) => String(n).padStart(2, '0');
const p_ = (v, cls = '') => (ok(v) ? `<p${cls ? ` class="${cls}"` : ''}>${T(v)}</p>` : '');
const span = (v, cls) => (ok(v) ? `<span class="${cls}">${T(v)}</span>` : '');
const stepOf = (s, i) => (ok(s.단계) ? str(s.단계) : pad2(i + 1));
const sec = (c) => (ok(c.props.제목) || ok(c.props.소개) || ok(c.props.라벨)
  ? `<div class="sec-head">${ok(c.props.라벨) ? `<p class="x27-lab">${T(c.props.라벨)}</p>` : ''}${ok(c.props.제목) ? c.atom('제목', 2, { 글: c.props.제목 }) : ''}${ok(c.props.소개) ? c.atom('본문', 1, { 글: c.props.소개 }) : ''}</div>`
  : '');
const btn = (c, cls = 'x27-btn') => (ok(c.props.버튼글자) ? `<div class="${cls}">${c.atom('버튼', 1, { 글자: c.props.버튼글자, 링크: c.props.버튼링크 || '#' })}</div>` : '');
// 커리큘럼: 항목 = [{제목, 글, 대상, 단계, 사진, 링크}]
const items = (c) => list(c.props.항목).map((s) => (typeof s === 'string' ? { 제목: s } : s ?? {})).filter((s) => ok(s.제목) || ok(s.글));
const itemPic = (s) => photos(s.사진)[0] ?? null;
// 강사소개: 항목 = [{이름, 과목[], 약력[], 한마디, 사진}]
const teachers = (c) => list(c.props.항목).filter((t) => t && ok(t.이름));
const tPic = (t) => { const p = typeof t.사진 === 'string' ? t.사진 : t.사진?.그림; return ok(p) ? esc(safeUrl(p)) : ''; };
const subjOf = (t) => list(t.과목).filter(ok).map(str).join(' · ');
const subjLine = (t, cls) => (ok(subjOf(t)) ? `<span class="${cls}">${T(subjOf(t))}</span>` : '');
const bioBlock = (t, cls) => {
  const b = list(t.약력).filter(ok).map(str);
  return `${ok(t.한마디) ? `<p class="${cls}-say">${T(t.한마디)}</p>` : ''}${b.length ? `<ul class="${cls}">${b.map((x) => `<li>${T(x)}</li>`).join('')}</ul>` : ''}`;
};
const av = (t, cls) => (tPic(t)
  ? `<img class="x27-av ${cls}" src="${tPic(t)}" alt="${T(t.이름)} 강사" loading="lazy">`
  : `<div class="x27-av x27-ini ${cls}" aria-hidden="true">${T(str(t.이름).trim().slice(0, 1))}</div>`);
// 갤러리: 항목 = 사진 목록 [{그림, 설명, 제목}]
const gpics = (c) => photos(c.props.항목);
const gcap = (p) => str(ok(p.제목) ? p.제목 : p.설명);
const gcapEl = (p, tag = 'figcaption') => (ok(gcap(p)) ? `<${tag}>${T(gcap(p))}</${tag}>` : '');
const gfig = (p, cls) => `<figure class="${cls}">${img(p)}${gcapEl(p)}</figure>`;

// ═════════════════ 커리큘럼 401~409 ═════════════════
const q401 = (c) => c.wrap(`${sec(c)}<div class="q401-table" role="table">${items(c).map((s) => `<div class="q401-row" role="row"><b role="cell">${T(s.제목)}</b><span role="cell">${T(s.글)}</span>${span(s.대상, 'q401-for')}</div>`).join('')}</div>${btn(c)}`);

const q402 = (c) => c.wrap(`${sec(c)}<div class="q402-list">${items(c).map((s) => {
  const p = itemPic(s);
  return `<article class="q402-card">${p ? `<figure class="q402-pic">${img(p)}</figure>` : ''}<div class="q402-copy">${span(s.대상, 'q402-for')}<h4>${T(s.제목)}</h4>${p_(s.글)}${ok(s.링크) ? `<a class="q402-go" href="${esc(safeUrl(s.링크))}">자세히 보기</a>` : ''}</div></article>`;
}).join('')}</div>`);

const q403 = (c) => c.wrap(`${sec(c)}<div class="q403-acc">${items(c).map((s, i) => `<details${i === 0 ? ' open' : ''}><summary><span class="q403-no">${stepOf(s, i)}</span><b>${T(s.제목)}</b>${span(s.대상, 'q403-for')}</summary>${p_(s.글, 'q403-body')}</details>`).join('')}</div>`);

const q404 = (c) => c.wrap(`${sec(c)}<ol class="q404-tl">${items(c).map((s, i) => `<li><span class="q404-dot">${T(stepOf(s, i))}</span><div>${span(s.대상, 'q404-for')}<h4>${T(s.제목)}</h4>${p_(s.글)}</div></li>`).join('')}</ol>${btn(c, 'x27-btn q404-btn')}`);

const q405 = (c) => c.wrap(`${sec(c)}<div class="q405-grid">${items(c).map((s, i) => {
  const p = itemPic(s);
  return `<article class="q405-card"><div class="q405-pic${p ? '' : ' q405-ph'}">${p ? img(p) : `<span>${T(stepOf(s, i))}</span>`}</div>${span(s.대상, 'q405-badge')}<h4>${T(s.제목)}</h4>${p_(s.글)}</article>`;
}).join('')}</div>`);

const q406 = (c) => c.wrap(`${sec(c)}<ul class="q406-list">${items(c).map((s, i) => `<li><span class="q406-ic" aria-hidden="true">${T(stepOf(s, i))}</span><div><b>${T(s.제목)}</b>${p_(s.글)}</div>${span(s.대상, 'q406-for')}</li>`).join('')}</ul>`);

const q407 = (c) => c.wrap(`${sec(c)}<div class="q407-grid">${items(c).map((s, i) => `<article class="q407-card"><p class="q407-no">${T(stepOf(s, i))}</p><h4>${T(s.제목)}</h4>${p_(s.글)}${span(s.대상, 'q407-for')}</article>`).join('')}</div>`);

const q408 = (c) => c.wrap(`<div class="q408-wrap"><div class="q408-l">${sec(c)}${btn(c, 'x27-btn q408-btn')}</div><div class="q408-grid">${items(c).map((s) => `<article class="q408-card">${span(s.대상, 'q408-for')}<b>${T(s.제목)}</b>${p_(s.글)}</article>`).join('')}</div></div>`);

const q409 = (c) => c.wrap(`${sec(c)}<div class="q409-grid">${items(c).map((s, i) => `<article class="q409-card"><div class="q409-top">${span(s.대상, 'q409-badge')}<span class="q409-no">${T(stepOf(s, i))}</span></div><h4>${T(s.제목)}</h4>${p_(s.글)}</article>`).join('')}</div>`);

// ═════════════════ 강사소개 410~418 ═════════════════
const q410 = (c) => c.wrap(`${sec(c)}<div class="q410-list">${teachers(c).map((t, i) => `<details${i === 0 ? ' open' : ''}><summary>${av(t, 'q410-av')}<span><b>${T(t.이름)}</b>${subjLine(t, 'q410-sub')}</span></summary>${bioBlock(t, 'q410-bio')}</details>`).join('')}</div>`);

const q411 = (c) => c.wrap(`<div class="q411-wrap">${sec(c)}<div class="q411-rows">${teachers(c).map((t) => `<article class="q411-row">${av(t, 'q411-av')}<div><h4>${T(t.이름)}</h4>${subjLine(t, 'q411-sub')}${p_(t.한마디, 'q411-say')}</div></article>`).join('')}</div></div>`);

const q412 = (c) => {
  const ts = teachers(c);
  const lead = ts[0];
  return c.wrap(`${sec(c)}${lead ? `<div class="q412-tabs" role="list">${ts.map((t, i) => `<span role="listitem" class="${i === 0 ? 'on' : ''}">${T(t.이름)}</span>`).join('')}</div><div class="q412-panel">${av(lead, 'q412-av')}<div><h3>${T(lead.이름)}</h3>${subjLine(lead, 'q412-sub')}${bioBlock(lead, 'q412-bio')}</div></div>` : ''}`);
};

const q413 = (c) => c.wrap(`${sec(c)}<div class="q413-rail">${teachers(c).map((t) => `<article class="q413-card">${av(t, 'q413-av')}<h4>${T(t.이름)}</h4>${subjLine(t, 'q413-sub')}</article>`).join('')}</div>`);

const q414 = (c) => c.wrap(`<div class="q414-wrap">${sec(c)}<ol class="q414-list">${teachers(c).map((t, i) => `<li><span class="q414-no">${pad2(i + 1)}</span><b>${T(t.이름)}</b>${subjLine(t, 'q414-sub')}</li>`).join('')}</ol></div>`);

const q415 = (c) => c.wrap(`${sec(c)}<div class="q415-rail">${teachers(c).map((t) => `<figure class="q415-fig">${av(t, 'q415-av')}<figcaption><b>${T(t.이름)}</b>${subjLine(t, 'q415-sub')}</figcaption></figure>`).join('')}</div>`);

const q416 = (c) => c.wrap(`${sec(c)}<div class="q416-grid">${teachers(c).map((t) => `<article class="q416-card"><div class="q416-top">${av(t, 'q416-av')}<div><h4>${T(t.이름)}</h4>${subjLine(t, 'q416-sub')}</div></div>${bioBlock(t, 'q416-bio')}</article>`).join('')}</div>`);

const q417 = (c) => c.wrap(`<div class="q417-wrap">${sec(c)}<div class="q417-list">${teachers(c).map((t) => `<div class="q417-row">${av(t, 'q417-av')}<div><b>${T(t.이름)}</b>${subjLine(t, 'q417-sub')}${p_(t.한마디, 'q417-say')}</div></div>`).join('')}</div></div>`, 'dark');

const q418 = (c) => c.wrap(`${sec(c)}<div class="q418-grid">${teachers(c).map((t) => {
  const p = tPic(t);
  return `<article class="q418-card${p ? ' has-pic' : ''}">${p ? `<img class="q418-bg" src="${p}" alt="" loading="lazy"><span class="q418-shade" aria-hidden="true"></span>` : ''}<div class="q418-copy"><b>${T(t.이름)}</b>${subjLine(t, 'q418-sub')}</div></article>`;
}).join('')}</div>`);

// ═════════════════ 갤러리 419~427 ═════════════════
const q419 = (c) => c.wrap(`${sec(c)}<div class="q419-grid">${gpics(c).map((p) => gfig(p, 'q419-fig')).join('')}</div>`);

const q420 = (c) => c.wrap(`${sec(c)}<div class="q420-grid">${gpics(c).map((p) => `<figure class="q420-card">${gcapEl(p)}${img(p)}</figure>`).join('')}</div>`);

const q421 = (c) => c.wrap(`${sec(c)}<div class="q421-rail">${gpics(c).map((p) => gfig(p, 'q421-fig')).join('')}</div>${btn(c, 'x27-btn q421-btn')}`);

const q422 = (c) => c.wrap(`${sec(c)}<div class="q422-rail">${gpics(c).map((p) => gfig(p, 'q422-fig')).join('')}</div>`, 'dark');

const q423 = (c) => c.wrap(`<div class="q423-wrap"><div class="q423-copy">${sec(c)}${btn(c, 'x27-btn q423-btn')}</div><div class="q423-rail">${gpics(c).map((p) => gfig(p, 'q423-fig')).join('')}</div></div>`);

const q424 = (c) => c.wrap(`${sec(c)}<div class="q424-list">${gpics(c).map((p) => `<figure class="q424-fig">${img(p)}${gcapEl(p, 'figcaption')}</figure>`).join('')}</div>`);

const q425 = (c) => c.wrap(`${sec(c)}<div class="q425-pair">${gpics(c).slice(0, 2).map((p) => gfig(p, 'q425-fig')).join('')}</div>`);

const q426 = (c) => c.wrap(`${sec(c)}<div class="q426-row">${gpics(c).slice(0, 3).map((p) => gfig(p, 'q426-fig')).join('')}</div>`);

const q427 = (c) => {
  const ps = gpics(c);
  const tabs = [...new Set(ps.map((p) => str(p.분류)).filter(ok))];
  return c.wrap(`${sec(c)}${tabs.length ? `<div class="q427-tabs">${tabs.map((t, i) => `<span class="${i === 0 ? 'on' : ''}">${T(t)}</span>`).join('')}</div>` : ''}<div class="q427-grid">${ps.map((p) => gfig(p, 'q427-fig')).join('')}</div>`);
};

// ───────── 모양 등록 도우미 ─────────
const V = (id, name, 묶음, kind, cluster, sd, brands, source, html) => ({ id, name, 묶음, usage: brands, source, 조사: [{ kind, cluster, sd, brands }], html });

// ───────── CSS ─────────
const CU = '.sec-curri';
const TE = '.sec-teachers';
const GA = '.sec-gallery';

const CSS_CU = `/* 커리큘럼 401~409 (T-197) */
${CU} .x27-lab { margin: 0 0 10px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); color: var(--brand-text); }
${CU} .x27-btn { margin-top: 24px; }
${CU} .q401-table { border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; }
${CU} .q401-row { display: grid; grid-template-columns: 1.2fr 2fr 1fr; gap: 12px; align-items: center; padding: 16px 20px; border-top: 1px solid var(--line); }
${CU} .q401-row:first-child { border-top: 0; }
${CU} .q401-row b { color: var(--text); }
${CU} .q401-row span:not(.q401-for) { color: var(--muted); }
${CU} .q401-for { color: var(--brand-text); font-weight: 600; font-size: .9rem; }
${CU} .q402-list { display: grid; gap: 14px; }
${CU} .q402-card { display: grid; grid-template-columns: 200px 1fr; gap: 20px; align-items: center; padding: 16px; border: 1px solid var(--line); border-radius: var(--radius); }
${CU} .q402-pic img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius); }
${CU} .q402-card h4 { margin: 6px 0; }
${CU} .q402-card p { margin: 0; color: var(--muted); }
${CU} .q402-for { color: var(--brand-text); font-weight: 600; font-size: .9rem; }
${CU} .q402-go { display: inline-block; margin-top: 10px; color: var(--brand-text); font-weight: 600; text-decoration: none; }
${CU} .q403-acc details { border-bottom: 1px solid var(--line); }
${CU} .q403-acc summary { display: flex; align-items: center; gap: 14px; padding: 16px 4px; cursor: pointer; list-style: none; }
${CU} .q403-acc summary::-webkit-details-marker { display: none; }
${CU} .q403-no { min-width: 2.2em; color: var(--brand-text); font-weight: 800; }
${CU} .q403-acc summary b { flex: 1; color: var(--text); }
${CU} .q403-for { color: var(--muted); font-size: .9rem; }
${CU} .q403-body { margin: 0 0 16px 48px; color: var(--muted); }
${CU} .q404-tl { list-style: none; margin: 0; padding: 0; }
${CU} .q404-tl li { position: relative; display: grid; grid-template-columns: 56px 1fr; gap: 16px; padding-bottom: 22px; }
${CU} .q404-tl li::before { content: ""; position: absolute; left: 27px; top: 56px; bottom: 0; width: 2px; background: var(--line); }
${CU} .q404-tl li:last-child::before { display: none; }
${CU} .q404-dot { display: flex; align-items: center; justify-content: center; width: 56px; height: 56px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); font-weight: 800; }
${CU} .q404-tl h4 { margin: 8px 0 4px; }
${CU} .q404-tl p { margin: 0; color: var(--muted); }
${CU} .q404-for { display: block; color: var(--brand-text); font-size: .9rem; font-weight: 600; }
${CU} .q404-btn { margin-top: 8px; }
${CU} .q405-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
${CU} .q405-card { overflow: hidden; border: 1px solid var(--line); border-radius: var(--radius); background: var(--bg); }
${CU} .q405-pic { aspect-ratio: 16 / 10; background: var(--brand-soft); }
${CU} .q405-pic img { display: block; width: 100%; height: 100%; object-fit: cover; }
${CU} .q405-ph { display: flex; align-items: center; justify-content: center; color: var(--brand-text); font-size: 1.6rem; font-weight: 800; }
${CU} .q405-badge { display: inline-block; margin: 14px 16px 0; padding: 3px 10px; border-radius: 999px; background: var(--brand-soft); color: var(--brand-text); font-size: .8rem; font-weight: 700; }
${CU} .q405-card h4 { margin: 8px 16px 4px; }
${CU} .q405-card p { margin: 0 16px 16px; color: var(--muted); }
${CU} .q406-list { list-style: none; margin: 0; padding: 0; }
${CU} .q406-list li { display: flex; align-items: flex-start; gap: 14px; padding: 16px 0; border-bottom: 1px solid var(--line); }
${CU} .q406-list li > div { flex: 1; }
${CU} .q406-list p { margin: 4px 0 0; color: var(--muted); }
${CU} .q406-ic { display: flex; flex: 0 0 36px; align-items: center; justify-content: center; height: 36px; border-radius: 50%; background: var(--brand-soft); color: var(--brand-text); font-size: .85rem; font-weight: 800; }
${CU} .q406-for { color: var(--brand-text); font-size: .9rem; font-weight: 600; white-space: nowrap; }
${CU} .q407-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; text-align: center; }
${CU} .q407-card { padding: 24px 16px; border-top: 3px solid var(--brand); background: var(--bg); }
${CU} .q407-no { margin: 0; color: var(--brand-text); font-size: 2.2rem; font-weight: 800; }
${CU} .q407-card p { color: var(--muted); }
${CU} .q407-for { display: block; margin-top: 8px; color: var(--brand-text); font-size: .9rem; font-weight: 600; }
${CU} .q408-wrap { display: grid; grid-template-columns: 1fr 1.4fr; gap: 40px; align-items: start; }
${CU} .q408-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
${CU} .q408-card { padding: 18px; border-radius: var(--radius); background: var(--brand-soft); }
${CU} .q408-card b { display: block; margin: 6px 0; color: var(--text); }
${CU} .q408-card p { margin: 0; color: var(--muted); }
${CU} .q408-for { color: var(--brand-text); font-size: .9rem; font-weight: 600; }
${CU} .q409-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
${CU} .q409-card { padding: 22px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--bg); }
${CU} .q409-top { display: flex; align-items: center; justify-content: space-between; }
${CU} .q409-badge { padding: 3px 10px; border-radius: 6px; background: var(--brand); color: var(--brand-contrast); font-size: .8rem; font-weight: 700; }
${CU} .q409-no { color: var(--brand-text); font-size: 1.4rem; font-weight: 800; }
${CU} .q409-card h4 { margin: 14px 0 6px; }
${CU} .q409-card p { margin: 0; color: var(--muted); }
@media (max-width: 720px) {
  ${CU} .q401-row, ${CU} .q402-card, ${CU} .q405-grid, ${CU} .q408-wrap, ${CU} .q409-grid { grid-template-columns: 1fr; }
  ${CU} .q401-row { gap: 4px; }
  ${CU} .q407-grid { grid-template-columns: repeat(2, 1fr); }
  ${CU} .q408-grid { grid-template-columns: 1fr; }
  ${CU} .q406-for { white-space: normal; }
}
`;

const CSS_TE = `/* 강사소개 410~418 (T-197) */
${TE} .x27-lab { margin: 0 0 10px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); color: var(--brand-text); }
${TE} .x27-av { display: block; width: 88px; height: 88px; border-radius: 50%; object-fit: cover; flex: 0 0 auto; }
${TE} .x27-ini { display: flex; align-items: center; justify-content: center; background: var(--brand-soft); color: var(--brand-text); font-weight: 800; font-size: 1.4rem; }
${TE} .x27-btn { margin-top: 24px; }
${TE} .q410-list details { margin-bottom: 10px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--bg); }
${TE} .q410-list summary { display: flex; align-items: center; gap: 14px; padding: 14px 16px; cursor: pointer; list-style: none; }
${TE} .q410-list summary::-webkit-details-marker { display: none; }
${TE} .q410-av { width: 52px; height: 52px; font-size: 1.1rem; }
${TE} .q410-list summary span { display: flex; flex-direction: column; }
${TE} .q410-list summary b { color: var(--text); }
${TE} .q410-sub { color: var(--muted); font-size: .9rem; }
${TE} .q410-bio, ${TE} .q410-bio-say { margin: 0 16px 16px 82px; color: var(--muted); }
${TE} .q411-wrap { display: grid; grid-template-columns: 1fr 1.3fr; gap: 40px; align-items: start; }
${TE} .q411-row { display: flex; align-items: center; gap: 16px; padding: 14px 0; border-bottom: 1px solid var(--line); }
${TE} .q411-av { width: 72px; height: 72px; }
${TE} .q411-row h4 { margin: 0; color: var(--text); }
${TE} .q411-sub { display: block; color: var(--muted); font-size: .9rem; }
${TE} .q411-say { margin: 6px 0 0; color: var(--muted); }
${TE} .q412-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin: 20px 0; }
${TE} .q412-tabs span { padding: 8px 16px; border: 1px solid var(--line); border-radius: 999px; color: var(--muted); font-weight: 600; }
${TE} .q412-tabs .on { border-color: var(--brand); background: var(--brand); color: var(--brand-contrast); }
${TE} .q412-panel { display: grid; grid-template-columns: 200px 1fr; gap: 28px; padding: 24px; border-radius: var(--radius); background: var(--brand-soft); }
${TE} .q412-av { width: 200px; height: 200px; }
${TE} .q412-panel h3 { margin: 0 0 4px; color: var(--text); }
${TE} .q412-sub { display: block; color: var(--muted); font-size: .9rem; }
${TE} .q412-bio, ${TE} .q412-bio-say { color: var(--muted); }
${TE} .q413-rail { display: flex; gap: 18px; overflow-x: auto; scroll-snap-type: x proximity; padding-bottom: 8px; }
${TE} .q413-card { flex: 0 0 200px; text-align: center; scroll-snap-align: start; }
${TE} .q413-av { width: 200px; height: 240px; border-radius: var(--radius); }
${TE} .q413-card h4 { margin: 10px 0 2px; color: var(--text); }
${TE} .q413-sub { display: block; color: var(--muted); font-size: .9rem; }
${TE} .q414-wrap { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; align-items: start; }
${TE} .q414-list { list-style: none; margin: 0; padding: 0; }
${TE} .q414-list li { display: grid; grid-template-columns: 48px 1fr; gap: 4px 14px; align-items: baseline; padding: 14px 0; border-bottom: 1px solid var(--line); }
${TE} .q414-no { grid-row: span 2; color: var(--brand-text); font-weight: 800; }
${TE} .q414-list b { color: var(--text); }
${TE} .q414-sub { grid-column: 2; color: var(--muted); font-size: .9rem; }
${TE} .q415-rail { display: flex; gap: 20px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 8px 0 16px; }
${TE} .q415-fig { flex: 0 0 150px; margin: 0; text-align: center; scroll-snap-align: start; }
${TE} .q415-av { width: 150px; height: 150px; }
${TE} .q415-fig figcaption { margin-top: 10px; color: var(--text); }
${TE} .q415-sub { display: block; color: var(--muted); font-size: .9rem; }
${TE} .q416-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
${TE} .q416-card { padding: 20px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--bg); }
${TE} .q416-top { display: flex; align-items: center; gap: 16px; }
${TE} .q416-av { width: 72px; height: 72px; }
${TE} .q416-top h4 { margin: 0; color: var(--text); }
${TE} .q416-sub { display: block; color: var(--muted); font-size: .9rem; }
${TE} .q416-bio, ${TE} .q416-bio-say { color: var(--muted); }
${TE} .q417-list { margin-top: 20px; }
${TE} .q417-row { display: flex; align-items: center; gap: 16px; padding: 16px 0; border-top: 1px solid var(--line); }
${TE} .q417-av { width: 64px; height: 64px; }
${TE} .q417-row b { color: var(--text); }
${TE} .q417-sub { display: block; color: var(--muted); font-size: .9rem; }
${TE} .q417-say { margin: 6px 0 0; color: var(--muted); }
${TE} .q418-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
${TE} .q418-card { position: relative; display: flex; align-items: flex-end; min-height: 260px; overflow: hidden; border: 1px solid var(--line); border-radius: var(--radius); background: var(--brand-soft); }
${TE} .q418-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
${TE} .q418-shade { position: absolute; inset: 0; background: linear-gradient(transparent 30%, rgba(0, 0, 0, .75)); }
${TE} .q418-copy { position: relative; padding: 18px; color: var(--text); }
${TE} .q418-card.has-pic .q418-copy { color: #fff; }
${TE} .q418-copy b { font-size: 1.05rem; }
${TE} .q418-sub { display: block; font-size: .9rem; opacity: .95; }
@media (max-width: 720px) {
  ${TE} .q411-wrap, ${TE} .q412-panel, ${TE} .q414-wrap, ${TE} .q416-grid { grid-template-columns: 1fr; }
  ${TE} .q412-av { width: 140px; height: 140px; }
  ${TE} .q418-grid { grid-template-columns: 1fr 1fr; }
  ${TE} .q410-bio, ${TE} .q410-bio-say { margin-left: 16px; }
}
`;

const CSS_GA = `/* 갤러리 419~427 (T-197) */
${GA} .x27-lab { margin: 0 0 10px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); color: var(--brand-text); }
${GA} .x27-btn { margin-top: 20px; }
${GA} .q419-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; }
${GA} .q419-fig { margin: 0; }
${GA} .q419-fig img { display: block; width: 100%; aspect-ratio: 1 / 1; object-fit: cover; border-radius: var(--radius); }
${GA} .q420-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
${GA} .q420-card { margin: 0; }
${GA} .q420-card figcaption { margin-bottom: 8px; color: var(--text); font-weight: 700; }
${GA} .q420-card img { display: block; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; border-radius: var(--radius); }
${GA} .q421-rail, ${GA} .q422-rail { display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 8px; }
${GA} .q421-fig, ${GA} .q422-fig { flex: 0 0 260px; margin: 0; scroll-snap-align: start; }
${GA} .q421-fig img, ${GA} .q422-fig img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius); }
${GA} .q421-fig figcaption, ${GA} .q422-fig figcaption { margin-top: 8px; color: var(--muted); }
${GA} .q423-wrap { display: grid; grid-template-columns: 1fr 1.6fr; gap: 32px; align-items: center; }
${GA} .q423-rail { display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x proximity; }
${GA} .q423-fig { flex: 0 0 200px; margin: 0; scroll-snap-align: start; }
${GA} .q423-fig img { display: block; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; border-radius: var(--radius); }
${GA} .q424-list { display: grid; gap: 22px; }
${GA} .q424-fig { margin: 0; }
${GA} .q424-fig img { display: block; width: 100%; aspect-ratio: 21 / 9; object-fit: cover; border-radius: var(--radius); }
${GA} .q424-fig figcaption { margin-top: 8px; color: var(--text); font-weight: 600; }
${GA} .q425-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
${GA} .q425-fig { margin: 0; }
${GA} .q425-fig img { display: block; width: 100%; aspect-ratio: 4 / 5; object-fit: cover; border-radius: var(--radius); }
${GA} .q425-fig figcaption { margin-top: 8px; color: var(--muted); }
${GA} .q426-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; align-items: end; }
${GA} .q426-fig { margin: 0; text-align: center; }
${GA} .q426-fig img { display: block; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; border-radius: var(--radius); }
${GA} .q426-fig figcaption { margin-top: 8px; color: var(--muted); }
${GA} .q427-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 18px; }
${GA} .q427-tabs span { padding: 8px 16px; border: 1px solid var(--line); border-radius: 999px; color: var(--muted); font-weight: 600; }
${GA} .q427-tabs .on { border-color: var(--brand); background: var(--brand); color: var(--brand-contrast); }
${GA} .q427-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
${GA} .q427-fig { margin: 0; }
${GA} .q427-fig img { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; border-radius: var(--radius); }
@media (max-width: 720px) {
  ${GA} .q419-grid { grid-template-columns: repeat(2, 1fr); }
  ${GA} .q420-grid { grid-template-columns: repeat(2, 1fr); }
  ${GA} .q423-wrap, ${GA} .q425-pair { grid-template-columns: 1fr; }
  ${GA} .q426-row { grid-template-columns: repeat(2, 1fr); }
  ${GA} .q424-fig img { aspect-ratio: 4 / 3; }
}
`;

// ───────── 모양 목록 ─────────
const CU_KIND = '커리큘럼';
const TE_KIND = '강사소개';
const GA_KIND = '갤러리';
const SRC = {
  c401: 'shots/3e02284b75e6/p0_s06.jpg', c402: 'shots/496e91177e60/p0_s01.jpg', c403: 'shots/3d94870a4247/p2_s00.jpg',
  c404: 'shots/c9ed70a68a71/p0_s00.jpg', c405: 'shots/92dbfea606b6/p0_s07.jpg', c406: 'shots/8048f3e29c94/p2_s11.jpg',
  c407: 'shots/df523f4395a1/p2_s04.jpg', c408: 'shots/3d98cc87edff/p2_s19.jpg', c409: 'shots/7e62a6f7dc6d/p0_s06.jpg',
  t410: 'shots/04b77b8d82e5/p1_s02.jpg', t411: 'shots/cfb02aa60633/p1_s06.jpg', t412: 'shots/f153b4d42158/p0_s04.jpg',
  t413: 'shots/afac161f6d32/p0_s04.jpg', t414: 'shots/04fcd0be8092/p2_s01.jpg', t415: 'shots/aa086d596098/p0_s06.jpg',
  t416: 'shots/dddf587aa6d2/p0_s31.jpg', t417: 'shots/175090747619/p0_s05.jpg', t418: 'shots/5096162459ea/p0_s25.jpg',
  g419: 'shots/60e73ac40bc3/p2_s03.jpg', g420: 'shots/cd7f6f43e777/p1_s06.jpg', g421: 'shots/194405e7878a/p0_s07.jpg',
  g422: 'shots/98fa331c936b/p0_s05.jpg', g423: 'shots/b5bea4966db0/p0_s15.jpg', g424: 'shots/c8f8e8227326/p0_s03.jpg',
  g425: 'shots/1eda1a7dff34/p0_s04.jpg', g426: 'shots/81cc7e53f362/p0_s05.jpg', g427: 'shots/8a8ba72e72ea/p1_s01.jpg',
};

const SHAPES_CU = [
  V(401, '표형 과정 목록', '표·목록', CU_KIND, 4, 11972, 12, SRC.c401, q401),
  V(402, '사진 카드 세로 목록', '카드 격자', CU_KIND, 17, 9271, 4, SRC.c402, q402),
  V(403, '펼침 목록 과정', '표·목록', CU_KIND, 30, 10743, 3, SRC.c403, q403),
  V(404, '세로 단계 타임라인', '단계 도표', CU_KIND, 31, 10806, 3, SRC.c404, q404),
  V(405, '사진 위 배지 카드 3열', '카드 격자', CU_KIND, 38, 12218, 2, SRC.c405, q405),
  V(406, '번호 아이콘 줄 목록', '표·목록', CU_KIND, 37, 11496, 2, SRC.c406, q406),
  V(407, '가운데 숫자 4열', '단계 도표', CU_KIND, 39, 12323, 2, SRC.c407, q407),
  V(408, '좌 제목 우 2×2 카드', '좌우 나눔', CU_KIND, 51, 12802, 2, SRC.c408, q408),
  V(409, '배지 3열 카드', '카드 격자', CU_KIND, 52, 17039, 2, SRC.c409, q409),
];
const SHAPES_TE = [
  V(410, '펼침 강사 카드', '카드 격자', TE_KIND, 18, 18145, 3, SRC.t410, q410),
  V(411, '좌우 강사 줄', '좌우 나눔', TE_KIND, 21, 12605, 3, SRC.t411, q411),
  V(412, '탭 강사 패널', '탭·패널', TE_KIND, 28, 11111, 3, SRC.t412, q412),
  V(413, '가로 넘김 강사 카드', '가로 넘김', TE_KIND, 29, 11660, 3, SRC.t413, q413),
  V(414, '숫자 강사 목록', '표·목록', TE_KIND, 41, 8950, 2, SRC.t414, q414),
  V(415, '원형 사진 넘김', '가로 넘김', TE_KIND, 42, 9238, 2, SRC.t415, q415),
  V(416, '2열 강사 카드', '카드 격자', TE_KIND, 44, 10500, 2, SRC.t416, q416),
  V(417, '어두운 띠 강사 줄', '어두운 바탕', TE_KIND, 45, 11303, 2, SRC.t417, q417),
  V(418, '사진 바탕 3열 강사', '카드 격자', TE_KIND, 46, 17850, 2, SRC.t418, q418),
];
const SHAPES_GA = [
  V(419, '사진 격자 5열', '사진 격자', GA_KIND, 8, 17565, 5, SRC.g419, q419),
  V(420, '제목 위 4열 사진', '사진 격자', GA_KIND, 14, 11052, 3, SRC.g420, q420),
  V(421, '가로 넘김 설명 사진', '가로 넘김', GA_KIND, 15, 13808, 3, SRC.g421, q421),
  V(422, '어두운 가로 넘김', '어두운 바탕', GA_KIND, 16, 9332, 3, SRC.g422, q422),
  V(423, '좌 글 우 가로 사진', '좌우 나눔', GA_KIND, 17, 9531, 2, SRC.g423, q423),
  V(424, '세로 넓은 사진 목록', '가로 넘김', GA_KIND, 20, 10791, 2, SRC.g424, q424),
  V(425, '큰 두 장 가로', '사진 격자', GA_KIND, 24, 9708, 2, SRC.g425, q425),
  V(426, '가운데 세 장', '사진 격자', GA_KIND, 25, 13962, 2, SRC.g426, q426),
  V(427, '탭 필터 사진 목록', '탭·패널', GA_KIND, 26, 15977, 2, SRC.g427, q427),
];

export default {
  blocks: [],
  shapes: [
    { type: CU_KIND, variants: SHAPES_CU, css: CSS_CU },
    { type: TE_KIND, variants: SHAPES_TE, css: CSS_TE },
    { type: GA_KIND, variants: SHAPES_GA, css: CSS_GA },
  ],
  covered: [],
};
