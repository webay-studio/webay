// T-192 (T-190 몫 1/7) 묶음 (p22-hero3). 이 파일은 이 몫 작업자만 고친다.
// 맡은 영역: 메인배너 21 · 통이미지(글이 그림 안) 1 → 메인배너 블록 · 중간 띠 배너 1 → 띠배너 블록. 조사 군집 23개.
// 근거: docs/research/academy-shape-gaps-1000.md '새 모양 필요 목록', design-assets-1000 variants_r0.12.json (cluster = 배열 순서).
// 모양(배치·칸 수·비율)만 참고했다. 학원 실제 사진·로고·문구는 쓰지 않는다(샘플 사진·색면·props 만).
// 빈 값은 그 조각을 빼고 그린다. 글은 esc() 로 감싼다.
//
// 군집 → 처리 (23개: 새 12, 같은 모양 1, 제외 1 … 아래 covered 참고)
//   메인배너 401  ← 13336(c27)  어두운 바탕 사진 옆 글 + 알약 버튼
//   메인배너 402  ← 통이미지 9218(c3) + 16443(c26)  사진 가로 넘김 띠
//   메인배너 403  ← 12537(c32) 11920(c44) 16572(c48) 12466(c79)  사진 4~6열 격자
//   메인배너 404  ← 13261(c45)  1열 혜택 표형 목록
//   메인배너 405  ← 17814(c51) 9233(c72)  3열 카드 + 질문 아코디언
//   메인배너 406  ← 10989(c73)  영상 배너 + 카드 4
//   메인배너 407  ← 11723(c74) 14633(c82)  슬라이더 점 + 카드 탭
//   메인배너 408  ← 11657(c75) 15812(c83) 16782(c84)  색 바탕 영상 두 칸
//   메인배너 409  ← 11680(c76) 11681(c77)  좌우 분할 카드 격자
//   메인배너 410  ← 12214(c78)  3열 아이콘 카드 + 카카오 버튼
//   메인배너 411  ← 12621(c80)  어두운 3칸 카드 띠
//   띠배너 413    ← 중간 띠 배너 18035(c14)  3열 카드 띠 (사진 많음)
//   covered 미기록: 14639(c33, 메인배너#407 과 같음) · 15362(c25, 뉴스 포털 전체 캡처) — 번호 충돌로 보류
import { esc, safeUrl, isBlank } from '../../util.js';
import { list, photos, img } from '../parts.js';

// ───────── 공용 조각 ─────────
const pad2 = (n) => String(n).padStart(2, '0');
const feats = (c, n) => list(c.academy.특징).map((f) => (typeof f === 'string' ? { 제목: f } : f ?? {})).filter((f) => !isBlank(f.제목)).slice(0, n);
const courses = (c, n) => list(c.academy.커리큘럼).map((x) => (typeof x === 'string' ? { 제목: x } : x ?? {})).filter((x) => !isBlank(x.제목)).slice(0, n);
const items = (c, n) => { const f = feats(c, n); return f.length ? f : courses(c, n).map((x) => ({ 제목: x.제목, 글: x.글 })); };
const title = (c) => (isBlank(c.props.제목) ? '' : c.atom('제목', 1, { 글: c.props.제목 }));
const body = (c) => (isBlank(c.props.본문) ? '' : c.atom('본문', 1, { 글: c.props.본문 }));
const label = (c, cls) => (isBlank(c.props.라벨) ? '' : `<p class="${cls}">${esc(c.props.라벨)}</p>`);
const btn1 = (c) => (isBlank(c.props.버튼글자) ? '' : c.atom('버튼', 1, { 글자: c.props.버튼글자, 링크: c.props.버튼링크 || '#consult' }));
const btn2 = (c) => (isBlank(c.props.버튼2글자) ? '' : c.atom('버튼', 2, { 글자: c.props.버튼2글자, 링크: c.props.버튼2링크 || '#' }));
const btns = (c, cls) => { const h = btn1(c) + btn2(c); return h ? `<div class="${cls}">${h}</div>` : ''; };
const ph = (c) => photos(c.props.사진);
const figs = (ps, cls) => ps.map((p) => `<figure class="${cls}">${img(p, `${cls}-img`)}</figure>`).join('');
const card = (c, cls, n, withBody = true) => items(c, n).map((f, i) => `<article class="${cls}-card">${i ? '' : ''}<p class="${cls}-no">${pad2(i + 1)}</p><h3>${esc(f.제목)}</h3>${withBody && !isBlank(f.글) ? `<p class="${cls}-d">${esc(f.글)}</p>` : ''}</article>`).join('');
const link = (h, d = '#') => esc(safeUrl(isBlank(h) ? d : h));

// ───────── 401: 어두운 바탕 · 사진 옆 글 + 알약 버튼 (군집 27) ─────────
const h401 = (c) => {
  const [p] = ph(c);
  const chips = feats(c, 3);
  return c.wrap(`<div class="p401-box${p ? '' : ' no-img'}"><div class="p401-copy">${label(c, 'p401-label')}${title(c)}${body(c)}${chips.length ? `<ul class="p401-chips">${chips.map((f) => `<li>${esc(f.제목)}</li>`).join('')}</ul>` : ''}${btns(c, 'p401-btns')}</div>${p ? `<figure class="p401-fig">${img(p, 'p401-img')}</figure>` : ''}</div>`);
};

// ───────── 402: 사진 가로 넘김 띠 · 제목 + 한 줄 사진 (통이미지 9218 · 군집 26) ─────────
const h402 = (c) => {
  const ps = ph(c);
  const shown = ps.length ? ps : [];
  return c.wrap(`<div class="p402-head">${label(c, 'p402-label')}${title(c)}</div>${shown.length ? `<div class="p402-track" tabindex="0" aria-label="사진 가로로 넘겨 보기">${shown.map((p) => `<figure>${img(p, 'p402-img')}</figure>`).join('')}</div>` : ''}${btns(c, 'p402-btns')}`);
};

// ───────── 403: 사진 4~6열 격자 + 위 제목 (군집 32·44·48·79) ─────────
const h403 = (c) => {
  const ps = ph(c).slice(0, 8);
  const cols = ps.length >= 6 ? 6 : ps.length >= 4 ? 4 : 3;
  return c.wrap(`<div class="p403-head">${title(c)}${body(c)}</div>${ps.length ? `<ul class="p403-grid" style="--cols:${cols}">${ps.map((p, i) => `<li>${img(p, 'p403-img')}${i === 0 ? `<span class="p403-no">${pad2(1)}</span>` : ''}</li>`).join('')}</ul>` : ''}${btns(c, 'p403-btns')}`);
};

// ───────── 404: 1열 혜택 표형 목록 (군집 45) ─────────
const h404 = (c) => {
  const rows = items(c, 6);
  return c.wrap(`${title(c)}${body(c)}${rows.length ? `<table class="p404-table"><tbody>${rows.map((f, i) => `<tr><th scope="row">${pad2(i + 1)}</th><td>${esc(f.제목)}${isBlank(f.글) ? '' : `<span>${esc(f.글)}</span>`}</td></tr>`).join('')}</tbody></table>` : ''}${btns(c, 'p404-btns')}`);
};

// ───────── 405: 3열 카드 + 질문 아코디언 (군집 51·72) ─────────
const h405 = (c) => {
  const cs = items(c, 6);
  return c.wrap(`${title(c)}${cs.length ? `<div class="p405-grid">${cs.map((f, i) => `<details class="p405-item"${i === 0 ? ' open' : ''}><summary>${esc(f.제목)}</summary>${isBlank(f.글) ? '' : `<p>${esc(f.글)}</p>`}</details>`).join('')}</div>` : ''}${btns(c, 'p405-btns')}`);
};

// ───────── 406: 영상 배너 + 카드 4 (군집 73) ─────────
const h406 = (c) => {
  const [p] = ph(c);
  return c.wrap(`<div class="p406-box">${p ? `<figure class="p406-media">${img(p, 'p406-img')}<span class="p406-play" aria-hidden="true">▶</span></figure>` : ''}<div class="p406-copy">${label(c, 'p406-label')}${title(c)}${body(c)}${btns(c, 'p406-btns')}</div></div><div class="p406-cards">${card(c, 'p406', 4, false)}</div>`);
};

// ───────── 407: 슬라이더 점 + 카드 탭 (군집 74·82) ─────────
const h407 = (c) => {
  const [p] = ph(c);
  const cs = items(c, 4);
  return c.wrap(`<div class="p407-stage">${p ? `<figure class="p407-fig">${img(p, 'p407-img')}</figure>` : ''}<div class="p407-copy">${label(c, 'p407-label')}${title(c)}${body(c)}</div></div>${cs.length ? `<ul class="p407-tabs" role="tablist">${cs.map((f, i) => `<li role="tab" aria-selected="${i === 0}"${i === 0 ? ' class="on"' : ''}><b>${pad2(i + 1)}</b>${esc(f.제목)}</li>`).join('')}</ul>` : ''}<div class="p407-dots" aria-hidden="true">${cs.map((_, i) => `<i${i === 0 ? ' class="on"' : ''}></i>`).join('')}</div>`);
};

// ───────── 408: 색 바탕 영상 두 칸 (군집 75·83·84) ─────────
const h408 = (c) => {
  const cs = items(c, 3);
  return c.wrap(`<div class="p408-head">${label(c, 'p408-label')}${title(c)}</div><div class="p408-pair">${cs.map((f, i) => `<article class="p408-card k${i % 2}"><span class="p408-play" aria-hidden="true">▶</span><h3>${esc(f.제목)}</h3>${isBlank(f.글) ? '' : `<p>${esc(f.글)}</p>`}</article>`).join('')}</div>${btns(c, 'p408-btns')}`);
};

// ───────── 409: 좌우 분할 카드 격자 (군집 76·77) ─────────
const h409 = (c) => {
  const cs = items(c, 6);
  return c.wrap(`<div class="p409-head">${title(c)}${body(c)}</div>${cs.length ? `<div class="p409-grid">${cs.map((f) => `<article class="p409-card"><div class="p409-side"><h3>${esc(f.제목)}</h3></div><div class="p409-main">${isBlank(f.글) ? '' : `<p>${esc(f.글)}</p>`}</div></article>`).join('')}</div>` : ''}${btns(c, 'p409-btns')}`);
};

// ───────── 410: 3열 아이콘 카드 + 카카오 버튼 (군집 78) ─────────
const h410 = (c) => {
  const cs = items(c, 3);
  return c.wrap(`${title(c)}${cs.length ? `<div class="p410-grid">${cs.map((f, i) => `<article class="p410-card"><span class="p410-ic" aria-hidden="true">${['◎', '▦', '✎'][i % 3]}</span><h3>${esc(f.제목)}</h3>${isBlank(f.글) ? '' : `<p>${esc(f.글)}</p>`}</article>`).join('')}</div>` : ''}${btns(c, 'p410-btns')}`);
};

// ───────── 411: 어두운 3칸 카드 띠 (군집 80) ─────────
const h411 = (c) => {
  const cs = items(c, 3);
  return c.wrap(`${title(c)}${cs.length ? `<div class="p411-row">${cs.map((f) => `<article class="p411-card"><h3>${esc(f.제목)}</h3>${isBlank(f.글) ? '' : `<p>${esc(f.글)}</p>`}<a class="p411-go" href="${link(c.props.버튼링크, '#consult')}">${esc(isBlank(c.props.버튼글자) ? '자세히 보기' : c.props.버튼글자)} ›</a></article>`).join('')}</div>` : ''}`);
};

// ───────── 413 (띠배너): 3열 카드 띠 · 사진 많음 (중간 띠 18035) ─────────
const h413 = (c) => {
  const cs = items(c, 3);
  const [p] = ph(c);
  return c.wrap(`<div class="p413-band">${p ? `<figure class="p413-fig">${img(p, 'p413-img')}</figure>` : ''}<div class="p413-copy">${label(c, 'p413-label')}${title(c)}${body(c)}</div></div>${cs.length ? `<div class="p413-row">${cs.map((f, i) => `<article class="p413-card k${i}"><h3>${esc(f.제목)}</h3>${isBlank(f.글) ? '' : `<p>${esc(f.글)}</p>`}</article>`).join('')}</div>` : ''}${btns(c, 'p413-btns')}`);
};

// ───────── 414: 풀폭 사진 슬라이더 + 아래 제목 탭 (군집 25 · 1열 12카드 슬라이더, 캡처는 뉴스 포털 메인 영역) ─────────
const h414 = (c) => {
  const [p] = ph(c);
  const cs = items(c, 4);
  return c.wrap(`<div class="p414-stage${p ? '' : ' no-img'}">${p ? `<figure class="p414-fig">${img(p, 'p414-img')}</figure>` : ''}<div class="p414-copy">${label(c, 'p414-label')}${title(c)}${body(c)}${btns(c, 'p414-btns')}</div></div>${cs.length ? `<ol class="p414-tabs">${cs.map((f, i) => `<li${i === 0 ? ' class="on"' : ''}><b>${pad2(i + 1)} / ${pad2(cs.length)}</b>${esc(f.제목)}</li>`).join('')}</ol>` : ''}`);
};
const CSS_414 = `
/* 414 */
.sec-hero.v414 .p414-stage { position: relative; min-height: 420px; display: flex; align-items: flex-end; border-radius: var(--radius); overflow: hidden; background: var(--dark-bg); color: var(--dark-text); }
.sec-hero.v414 .p414-fig { position: absolute; inset: 0; margin: 0; }
.sec-hero.v414 .p414-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sec-hero.v414 .p414-stage::after { content: ""; position: absolute; inset: 0; background: linear-gradient(to top, rgba(0,0,0,.78), rgba(0,0,0,.15)); }
.sec-hero.v414 .p414-copy { position: relative; z-index: 1; max-width: 640px; padding: 40px clamp(20px, 4vw, 48px); min-width: 0; overflow-wrap: anywhere; }
.sec-hero.v414 .p414-stage.no-img { min-height: 0; background: var(--bg-alt); color: var(--text); }
.sec-hero.v414 .p414-stage.no-img::after { display: none; }
.sec-hero.v414 .p414-label { margin: 0 0 10px; color: #ffffff; font-weight: 700; }
.sec-hero.v414 .p414-stage .a-title, .sec-hero.v414 .p414-stage .a-text { color: #ffffff; }
.sec-hero.v414 .p414-stage.no-img .a-title, .sec-hero.v414 .p414-stage.no-img .a-text { color: var(--text); }
.sec-hero.v414 .p414-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 22px; }
.sec-hero.v414 .p414-tabs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; list-style: none; margin: 12px 0 0; padding: 0; }
.sec-hero.v414 .p414-tabs li { min-width: 0; padding: 12px 10px; border-top: 3px solid var(--line); color: var(--muted); font-size: .9rem; overflow-wrap: anywhere; }
.sec-hero.v414 .p414-tabs li.on { border-top-color: var(--brand); color: var(--text); font-weight: 700; }
.sec-hero.v414 .p414-tabs b { display: block; font-size: .8rem; color: var(--brand-text, var(--brand)); }
@media (max-width: 720px) { .sec-hero.v414 .p414-stage { min-height: 340px; } .sec-hero.v414 .p414-tabs { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
`;

// ───────── CSS (모두 .sec-hero.v4xx / .sec-midband.v413 로 범위 제한, 색은 변수만) ─────────
const CSS_HERO = `
/* 401 */
.sec-hero.v401 .p401-box { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 24px; align-items: center; padding: 48px clamp(20px, 4vw, 56px); border-radius: var(--radius); background: var(--dark-bg); color: var(--dark-text); overflow: hidden; }
.sec-hero.v401 .p401-box.no-img { grid-template-columns: minmax(0, 1fr); }
.sec-hero.v401 .p401-copy { min-width: 0; overflow-wrap: anywhere; }
.sec-hero.v401 .p401-label { margin: 0 0 12px; color: var(--accent); font-weight: 700; }
.sec-hero.v401 .a-title, .sec-hero.v401 .a-text { color: var(--dark-text); }
.sec-hero.v401 .p401-chips { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; margin: 22px 0 0; padding: 0; }
.sec-hero.v401 .p401-chips li { padding: 6px 14px; border-radius: 999px; border: 1px solid var(--dark-text); font-size: .85rem; }
.sec-hero.v401 .p401-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 26px; }
.sec-hero.v401 .p401-img { width: 100%; height: 100%; min-height: 300px; object-fit: cover; display: block; border-radius: var(--radius); }
.sec-hero.v401 .p401-fig { margin: 0; }
@media (max-width: 720px) { .sec-hero.v401 .p401-box { grid-template-columns: minmax(0, 1fr); padding: 32px 20px; } .sec-hero.v401 .p401-img { min-height: 0; aspect-ratio: 4 / 3; } }

/* 402 */
.sec-hero.v402 .p402-head { margin-bottom: 20px; }
.sec-hero.v402 .p402-label { margin: 0 0 8px; color: var(--brand-text, var(--brand)); font-weight: 700; }
.sec-hero.v402 .p402-track { display: flex; gap: 14px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 8px; margin: 0 -20px; padding-left: 20px; padding-right: 20px; }
.sec-hero.v402 .p402-track figure { flex: 0 0 min(260px, 70%); margin: 0; scroll-snap-align: start; }
.sec-hero.v402 .p402-img { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; display: block; border-radius: var(--radius); background: var(--bg-alt); }
.sec-hero.v402 .p402-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 20px; }
@media (max-width: 720px) { .sec-hero.v402 .p402-track figure { flex-basis: 72%; } }

/* 403 */
.sec-hero.v403 .p403-head { margin-bottom: 24px; }
.sec-hero.v403 .p403-grid { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); gap: 10px; list-style: none; margin: 0; padding: 0; }
.sec-hero.v403 .p403-grid li { position: relative; min-width: 0; }
.sec-hero.v403 .p403-img { width: 100%; aspect-ratio: 1 / 1; object-fit: cover; display: block; border-radius: var(--radius); }
.sec-hero.v403 .p403-no { position: absolute; left: 8px; top: 8px; padding: 2px 8px; border-radius: 999px; background: var(--dark-bg); color: var(--dark-text); font-size: .75rem; font-weight: 700; }
.sec-hero.v403 .p403-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 22px; }
@media (max-width: 720px) { .sec-hero.v403 .p403-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }

/* 404 */
.sec-hero.v404 .p404-table { width: 100%; border-collapse: collapse; margin-top: 22px; table-layout: fixed; }
.sec-hero.v404 .p404-table th, .sec-hero.v404 .p404-table td { padding: 14px 12px; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; overflow-wrap: anywhere; }
.sec-hero.v404 .p404-table th { width: 56px; color: var(--brand-text, var(--brand)); font-weight: 800; }
.sec-hero.v404 .p404-table td span { display: block; margin-top: 4px; color: var(--muted); font-size: .9rem; }
.sec-hero.v404 .p404-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 22px; }
@media (max-width: 720px) { .sec-hero.v404 .p404-table th { width: 40px; } }

/* 405 */
.sec-hero.v405 .p405-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 24px; }
.sec-hero.v405 .p405-item { min-width: 0; padding: 16px 18px; border-radius: var(--radius); background: var(--bg-alt); }
.sec-hero.v405 .p405-item summary { cursor: pointer; font-weight: 700; color: var(--text); overflow-wrap: anywhere; }
.sec-hero.v405 .p405-item p { margin: 10px 0 0; color: var(--muted); }
.sec-hero.v405 .p405-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 22px; }
@media (max-width: 720px) { .sec-hero.v405 .p405-grid { grid-template-columns: minmax(0, 1fr); } }

/* 406 */
.sec-hero.v406 .p406-box { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; align-items: center; }
.sec-hero.v406 .p406-media { position: relative; margin: 0; border-radius: var(--radius); overflow: hidden; }
.sec-hero.v406 .p406-img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; display: block; }
.sec-hero.v406 .p406-play { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; background: var(--brand); color: var(--brand-contrast); }
.sec-hero.v406 .p406-copy { min-width: 0; }
.sec-hero.v406 .p406-label { margin: 0 0 10px; color: var(--brand-text, var(--brand)); font-weight: 700; }
.sec-hero.v406 .p406-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 22px; }
.sec-hero.v406 .p406-cards { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-top: 24px; }
.sec-hero.v406 .p406-card { min-width: 0; padding: 16px; border-radius: var(--radius); background: var(--bg-alt); }
.sec-hero.v406 .p406-no { margin: 0 0 6px; color: var(--brand-text, var(--brand)); font-weight: 800; }
.sec-hero.v406 .p406-card h3 { margin: 0; font-size: 1rem; overflow-wrap: anywhere; }
@media (max-width: 720px) { .sec-hero.v406 .p406-box { grid-template-columns: minmax(0, 1fr); } .sec-hero.v406 .p406-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

/* 407 */
.sec-hero.v407 .p407-stage { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; align-items: center; }
.sec-hero.v407 .p407-fig { margin: 0; }
.sec-hero.v407 .p407-img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; display: block; border-radius: var(--radius); }
.sec-hero.v407 .p407-copy { min-width: 0; }
.sec-hero.v407 .p407-label { margin: 0 0 10px; color: var(--brand-text, var(--brand)); font-weight: 700; }
.sec-hero.v407 .p407-tabs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; list-style: none; margin: 24px 0 0; padding: 0; }
.sec-hero.v407 .p407-tabs li { min-width: 0; padding: 12px 10px; border-top: 3px solid var(--line); color: var(--muted); font-size: .9rem; overflow-wrap: anywhere; }
.sec-hero.v407 .p407-tabs li.on { border-top-color: var(--brand); color: var(--text); font-weight: 700; }
.sec-hero.v407 .p407-tabs b { display: block; font-size: .8rem; color: var(--brand-text, var(--brand)); }
.sec-hero.v407 .p407-dots { display: flex; gap: 6px; justify-content: center; margin-top: 14px; }
.sec-hero.v407 .p407-dots i { width: 8px; height: 8px; border-radius: 50%; background: var(--line); }
.sec-hero.v407 .p407-dots i.on { background: var(--brand); }
@media (max-width: 720px) { .sec-hero.v407 .p407-stage { grid-template-columns: minmax(0, 1fr); } .sec-hero.v407 .p407-tabs { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

/* 408 */
.sec-hero.v408 { }
.sec-hero.v408 .p408-head { margin-bottom: 22px; padding: 28px clamp(20px, 4vw, 40px) 0; border-radius: var(--radius) var(--radius) 0 0; background: var(--accent); color: var(--dark-bg); }
.sec-hero.v408 .p408-label { margin: 0 0 8px; font-weight: 700; }
.sec-hero.v408 .p408-head .a-title { color: var(--dark-bg); }
.sec-hero.v408 .p408-pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.sec-hero.v408 .p408-card { position: relative; min-width: 0; min-height: 200px; padding: 26px; border-radius: var(--radius); background: var(--dark-bg); color: var(--dark-text); }
.sec-hero.v408 .p408-card.k1 { background: var(--bg-alt); color: var(--text); }
.sec-hero.v408 .p408-card h3 { margin: 0; font-size: 1.3rem; line-height: 1.3; overflow-wrap: anywhere; }
.sec-hero.v408 .p408-card p { margin: 10px 0 0; }
.sec-hero.v408 .p408-play { position: absolute; right: 18px; top: 18px; width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; background: var(--brand); color: var(--brand-contrast); font-size: .8rem; }
.sec-hero.v408 .p408-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 18px; }
@media (max-width: 720px) { .sec-hero.v408 .p408-pair { grid-template-columns: minmax(0, 1fr); } }

/* 409 */
.sec-hero.v409 .p409-head { margin-bottom: 22px; }
.sec-hero.v409 .p409-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.sec-hero.v409 .p409-card { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr); min-width: 0; border-radius: var(--radius); background: var(--bg-alt); overflow: hidden; }
.sec-hero.v409 .p409-side { padding: 20px; background: var(--brand); color: var(--brand-contrast); min-width: 0; }
.sec-hero.v409 .p409-side h3 { margin: 0; font-size: 1.1rem; overflow-wrap: anywhere; color: var(--brand-contrast); }
.sec-hero.v409 .p409-main { padding: 20px; min-width: 0; color: var(--text); }
.sec-hero.v409 .p409-main p { margin: 0; overflow-wrap: anywhere; }
.sec-hero.v409 .p409-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 20px; }
@media (max-width: 720px) { .sec-hero.v409 .p409-grid { grid-template-columns: minmax(0, 1fr); } .sec-hero.v409 .p409-card { grid-template-columns: minmax(0, 1fr); } }

/* 410 */
.sec-hero.v410 .p410-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 24px; }
.sec-hero.v410 .p410-card { min-width: 0; padding: 24px 18px; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--line); text-align: center; }
.sec-hero.v410 .p410-ic { display: grid; place-items: center; width: 52px; height: 52px; margin: 0 auto 12px; border-radius: 50%; background: var(--brand-soft); color: var(--brand-text, var(--brand)); font-size: 1.3rem; }
.sec-hero.v410 .p410-card h3 { margin: 0; font-size: 1.05rem; overflow-wrap: anywhere; }
.sec-hero.v410 .p410-card p { margin: 8px 0 0; color: var(--muted); font-size: .92rem; }
.sec-hero.v410 .p410-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 22px; }
@media (max-width: 720px) { .sec-hero.v410 .p410-grid { grid-template-columns: minmax(0, 1fr); } }

/* 411 */
.sec-hero.v411 { }
.sec-hero.v411 .p411-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 22px; }
.sec-hero.v411 .p411-card { display: flex; flex-direction: column; gap: 8px; min-width: 0; padding: 22px; border-radius: var(--radius); background: var(--dark-bg); color: var(--dark-text); }
.sec-hero.v411 .p411-card h3 { margin: 0; font-size: 1.15rem; overflow-wrap: anywhere; }
.sec-hero.v411 .p411-card p { margin: 0; color: var(--dark-muted, var(--dark-text)); }
.sec-hero.v411 .p411-go { margin-top: auto; color: var(--dark-accent-text); font-weight: 700; text-decoration: none; }
@media (max-width: 720px) { .sec-hero.v411 .p411-row { grid-template-columns: minmax(0, 1fr); } }
`;

const CSS_MID = `
/* 413 (띠배너) */
.sec-midband.v413 .p413-band { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: 20px; align-items: center; padding: 28px clamp(20px, 4vw, 40px); border-radius: var(--radius); background: var(--bg-alt); }
.sec-midband.v413 .p413-band.no-img { grid-template-columns: minmax(0, 1fr); }
.sec-midband.v413 .p413-fig { margin: 0; }
.sec-midband.v413 .p413-img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; display: block; border-radius: var(--radius); }
.sec-midband.v413 .p413-copy { min-width: 0; }
.sec-midband.v413 .p413-label { margin: 0 0 8px; color: var(--brand-text, var(--brand)); font-weight: 700; }
.sec-midband.v413 .p413-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-top: 12px; }
.sec-midband.v413 .p413-card { min-width: 0; padding: 16px; border-radius: var(--radius); background: var(--surface); border-top: 3px solid var(--brand); }
.sec-midband.v413 .p413-card h3 { margin: 0; font-size: 1rem; overflow-wrap: anywhere; }
.sec-midband.v413 .p413-card p { margin: 6px 0 0; color: var(--muted); font-size: .9rem; }
.sec-midband.v413 .p413-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 14px; }
@media (max-width: 720px) { .sec-midband.v413 .p413-band { grid-template-columns: minmax(0, 1fr); } .sec-midband.v413 .p413-row { grid-template-columns: minmax(0, 1fr); } }
`;

// ───────── 모양 목록 ─────────
const K = '메인배너';
const KI = '통이미지(글이 그림 안)';
const KM = '중간 띠 배너(이벤트·홍보)';
const R = (cluster, sd, brands, kind = K) => ({ kind, cluster, sd, brands });
const C = (cluster, sd, brands, by) => ({ kind: K, cluster, sd, brands, by });
const usageOf = (xs) => xs.reduce((s, x) => s + x.brands, 0);

const HERO_SHAPES = [
  { id: 401, name: '어두운 바탕 사진 옆 글', 묶음: '어두운 바탕', source: 'shots/a2a20407947a/p0_s01.jpg', 조사: [R(27, 13336, 4)], html: h401 },
  { id: 402, name: '사진 가로 넘김 띠', 묶음: '사진 강조', source: 'shots/b6cec5e6666b/p1_s06.jpg', 조사: [R(3, 9218, 7, KI), R(26, 16443, 5)], html: h402 },
  { id: 403, name: '사진 4~6열 격자', 묶음: '사진 강조', source: 'shots/4a756a06b473/p0_s01.jpg', 조사: [R(32, 12537, 4), R(44, 11920, 3), R(48, 16572, 3), R(79, 12466, 2)], html: h403 },
  { id: 404, name: '1열 혜택 표형 목록', 묶음: '목록형', source: 'shots/601f3c498d89/p1_s01.jpg', 조사: [R(45, 13261, 3)], html: h404 },
  { id: 405, name: '3열 카드 + 질문 펼침', 묶음: '카드 격자', source: 'shots/af9751138ba8/p2_s01.jpg', 조사: [R(51, 17814, 3), R(72, 9233, 2)], html: h405 },
  { id: 406, name: '영상 배너 + 카드 4', 묶음: '좌우 나눔', source: 'shots/0696333e91f2/p0_s01.jpg', 조사: [R(73, 10989, 2)], html: h406 },
  { id: 407, name: '슬라이더 점 + 카드 탭', 묶음: '카드 격자', source: 'shots/59d7015ffea1/p0_s02.jpg', 조사: [R(74, 11723, 2), R(82, 14633, 2)], html: h407 },
  { id: 408, name: '색 바탕 영상 두 칸', 묶음: '색 바탕', source: 'shots/afac161f6d32/p0_s01.jpg', 조사: [R(75, 11657, 2), R(83, 15812, 2), R(84, 16782, 2)], html: h408 },
  { id: 409, name: '좌우 분할 카드 격자', 묶음: '좌우 나눔', source: 'shots/de5567e0142e/p0_s01.jpg', 조사: [R(76, 11680, 2), R(77, 11681, 2)], html: h409 },
  { id: 410, name: '3열 아이콘 카드', 묶음: '카드 격자', source: 'shots/92dbfea606b6/p0_s03.jpg', 조사: [R(78, 12214, 2)], html: h410 },
  { id: 411, name: '어두운 3칸 카드 띠', 묶음: '어두운 바탕', source: 'shots/eae5098c68ef/p0_s00.jpg', 조사: [R(80, 12621, 2)], html: h411 },
  { id: 414, name: '풀폭 사진 슬라이더 + 제목 탭', 묶음: '사진 강조', source: 'shots/588637a3425c/p0_s01.jpg', 조사: [R(25, 15362, 5)], html: h414 },
];
const MID_SHAPES = [
  { id: 413, name: '사진 띠 + 3칸 카드', 묶음: '카드 격자', source: 'shots/564e59282b10/p0_s03.jpg', 조사: [R(14, 18035, 2, KM)], html: h413 },
];

export default {
  blocks: [],
  shapes: [
    { type: '메인배너', variants: HERO_SHAPES.map((v) => ({ ...v, usage: usageOf(v.조사) })), css: CSS_HERO + CSS_414 },
    { type: '띠배너', variants: MID_SHAPES.map((v) => ({ ...v, usage: usageOf(v.조사) })), css: CSS_MID },
  ],
  covered: [
    C(33, 14639, 4, '메인배너#407'),
  ],
};
