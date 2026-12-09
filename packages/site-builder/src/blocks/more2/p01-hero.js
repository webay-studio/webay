// T-104 2단계(한 학원 모양까지 전부) 묶음 (p01-hero). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-121): 조사 영역 '메인배너'(variants_r0.12.json) 군집 0~75 → 메인배너 모양 101~113.
// 모양(배치·비율·칸 수)만 참고했다. 학원 실제 사진·로고·문구는 쓰지 않는다. 사진은 props.사진(기본 {학원.사진})만 쓰고, 없으면 색면.
// 군집 → 처리
//   새 모양: 37→101  39→102  41→103  46→104  49→105  50→106  56→107  57→108  63→109  67→110  70→111  74→112  75→113
//   같은 모양(covered): 0~9·13~20·22~25·28·32~35·40 (b1·b2 가 근거로 쓴 군집), 11·36·38·42·45·48·54·65
//   제외(covered): 팝업 10·12·26·27·30·44·52·59·62·64·66·72 / 강사소개 21·71·73 / 지도 29·61 / 학원소개 47·55
//                  시간표 51·68 / 강좌 목록 43 / 게시판 58 / 페이지 전체·빈 캡처 31·53·60·69
import { esc, safeUrl, isBlank, telHref } from '../../util.js';

const list = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (v == null ? '' : String(v));

// ───────── 공용 조각 ─────────
const photos = (c) => (Array.isArray(c.props.사진) ? c.props.사진 : isBlank(c.props.사진) ? [] : [c.props.사진])
  .map((p) => (typeof p === 'string' ? { src: p, alt: '' } : { src: p?.그림 ?? '', alt: p?.설명 ?? '' }))
  .filter((p) => !isBlank(p.src));
const img = (p, cls, eager = true) => `<img class="${cls}" src="${esc(safeUrl(p.src))}" alt="${esc(p.alt)}" loading="${eager ? 'eager' : 'lazy'}">`;
const bgStyle = (p) => (p ? ` style="--p1-img:url('${esc(safeUrl(p.src))}')"` : '');
const label = (s, cls = 'p1-label') => (isBlank(s) ? '' : `<p class="${cls}">${esc(s)}</p>`);
const title = (c) => (isBlank(c.props.제목) ? '' : c.atom('제목', 1, { 글: c.props.제목 }));
const body = (c) => (isBlank(c.props.본문) ? '' : c.atom('본문', 1, { 글: c.props.본문 }));
const btn1 = (c) => (isBlank(c.props.버튼글자) ? '' : c.atom('버튼', 1, { 글자: c.props.버튼글자, 링크: c.props.버튼링크 || '#consult' }));
const btn2 = (c) => (isBlank(c.props.버튼2글자) ? '' : c.atom('버튼', 2, { 글자: c.props.버튼2글자, 링크: c.props.버튼2링크 || '#' }));
const btns = (c) => { const h = btn1(c) + btn2(c); return h ? `<div class="p1-btns">${h}</div>` : ''; };
const copy = (c, cls = '', opt = {}) => `<div class="hero-copy p1-copy${cls ? ` ${cls}` : ''}">${opt.noLabel ? '' : label(c.props.라벨)}${title(c)}${opt.noBody ? '' : body(c)}${opt.noBtn ? '' : btns(c)}</div>`;
const feats = (c, n) => list(c.academy.특징).map((f) => (typeof f === 'string' ? { 제목: f } : f ?? {})).filter((f) => !isBlank(f.제목)).slice(0, n);
const courses = (c, n) => list(c.academy.커리큘럼).map((x) => (typeof x === 'string' ? { 제목: x } : x ?? {})).filter((x) => !isBlank(x.제목)).slice(0, n);
const results = (c, n) => list(c.academy.실적).filter((x) => !isBlank(x?.제목)).slice(0, n);
const notices = (c, n) => list(c.academy.공지).filter((x) => !isBlank(x?.제목)).slice(0, n);
/** 바로가기: props.바로가기 [{글자, 링크}] → 없으면 커리큘럼 제목 */
const quick = (c, n) => {
  const own = list(c.props.바로가기).map((q) => (typeof q === 'string' ? { 글자: q } : q ?? {})).filter((q) => !isBlank(q.글자));
  return (own.length ? own : courses(c, n).map((x) => ({ 글자: x.제목, 링크: '#curriculum' }))).slice(0, n);
};
const href = (h, d = '#') => esc(safeUrl(isBlank(h) ? d : h));
const firstVideo = (c) => { const v = list(c.academy.영상)[0]; return typeof v === 'string' ? v : v?.주소 ?? ''; };
const ICONS = ['◎', '▦', '✎', '◷', '⌂', '☎'];

// ───────── 101: 혜택 번호 카드 3 + 넓은 버튼 (+ 오른쪽 세로 바로가기) ─────────
const h101 = (c) => {
  const fs = feats(c, 3);
  const cards = fs.length ? `<div class="p101-cards" style="--n:${fs.length}">${fs.map((f, i) => `<article class="p101-card${i === 1 ? ' on' : ''}"><p class="p101-no">혜택 ${String(i + 1).padStart(2, '0')}</p><h3>${esc(f.제목)}</h3>${isBlank(f.글) ? '' : `<p class="p101-d">${esc(f.글)}</p>`}${isBlank(f.아이콘) ? '' : `<span class="p101-ic" aria-hidden="true">${esc(f.아이콘)}</span>`}</article>`).join('')}</div>` : '';
  const wide = isBlank(c.props.버튼글자) ? '' : `<a class="p101-wide" href="${href(c.props.버튼링크, '#consult')}">${esc(c.props.버튼글자)}</a>`;
  const qs = quick(c, 6);
  const side = qs.length ? `<nav class="p101-side" aria-label="바로가기">${qs.map((q) => `<a href="${href(q.링크)}">${esc(q.글자)}</a>`).join('')}</nav>` : '';
  return c.wrap(`<div class="p101-grid${side ? '' : ' solo'}"><div class="p101-main">${copy(c, '', { noBtn: true })}${cards}${wide}</div>${side}</div>`, 'dark');
};

// ───────── 102: 대표색 바탕 + 해시태그 칩 + 아이콘 격자 ─────────
const h102 = (c) => {
  const tags = [...list(c.academy.과목), ...courses(c, 3).map((x) => x.제목)].filter((t) => !isBlank(t)).slice(0, 3);
  const chips = tags.length ? `<ul class="p102-chips">${tags.map((t) => `<li>#${esc(t)}</li>`).join('')}</ul>` : '';
  const fs = feats(c, 6);
  const grid = fs.length ? `<ul class="p102-icons">${fs.map((f, i) => `<li><span class="p102-ic" aria-hidden="true">${esc(isBlank(f.아이콘) ? ICONS[i % ICONS.length] : f.아이콘)}</span><b>${esc(f.제목)}</b></li>`).join('')}</ul>` : '';
  return c.wrap(`<div class="p102-grid${grid ? '' : ' solo'}"><div class="p102-left">${chips}${copy(c, '', { noLabel: true })}</div>${grid ? `<div class="p102-right">${label(c.props.라벨, 'p102-note')}${grid}</div>` : ''}</div>`, 'tone-brand');
};

// ───────── 103: 대표색 바탕 + 오른쪽 인물 사진 + 쪽 번호 ─────────
const h103 = (c) => {
  const ps = photos(c);
  const p = ps[0];
  const link = isBlank(c.props.버튼글자) ? '' : `<a class="p103-link" href="${href(c.props.버튼링크, '#consult')}">${esc(c.props.버튼글자)}<span aria-hidden="true"> ›</span></a>`;
  const count = ps.length >= 2 ? `<span class="p103-count">1 / ${ps.length}</span>` : '';
  const fig = p ? `<figure class="p103-fig">${img(p, 'p103-img')}${count}${isBlank(p.alt) ? '' : `<figcaption>${esc(p.alt)}</figcaption>`}</figure>` : '';
  return c.wrap(`<div class="p103-grid${fig ? '' : ' solo'}"><div class="hero-copy p1-copy">${label(c.props.라벨)}${title(c)}${body(c)}${link}</div>${fig}</div>`, 'tone-brand');
};

// ───────── 104: 연한 그라데이션 + 가운데 제목 + 지점(과정) 버튼 격자 ─────────
const h104 = (c) => {
  const qs = quick(c, 12);
  const grid = qs.length ? `<nav class="p104-grid" aria-label="바로가기">${qs.map((q) => `<a href="${href(q.링크)}">${esc(q.글자)}<span aria-hidden="true">+</span></a>`).join('')}</nav>` : '';
  return c.wrap(`<span class="p104-orb" aria-hidden="true"></span>${copy(c, '', { noBtn: !!grid })}${grid}<p class="p104-down" aria-hidden="true">scroll down</p>`);
};

// ───────── 105: 가운데 제목 + 홍보 카드 + 아래 아이콘 띠 ─────────
const h105 = (c) => {
  const n = notices(c, 1)[0];
  const cs = courses(c, 1)[0];
  const promo = n ?? cs;
  const card = promo ? `<a class="p105-card" href="${href(n ? '#notice' : '#curriculum')}">${label(n ? n.날짜 : cs.대상, 'p105-tag')}<b>${esc(promo.제목)}</b>${isBlank(promo.글) ? '' : `<span>${esc(promo.글)}</span>`}</a>` : '';
  const qs = quick(c, 4);
  const band = qs.length ? `<nav class="p105-band" aria-label="바로가기">${qs.map((q, i) => `<a href="${href(q.링크)}"><span aria-hidden="true">${ICONS[i % ICONS.length]}</span>${esc(q.글자)}</a>`).join('')}</nav>` : '';
  return c.wrap(`<div class="p105-top">${copy(c)}${card}</div>${band}`);
};

// ───────── 106: 대표색 바탕 + 체크 목록 + 흰 카드 3 ─────────
const h106 = (c) => {
  const own = list(c.props.체크).map(str).filter((t) => !isBlank(t));
  const checks = (own.length ? own : courses(c, 3).map((x) => [x.제목, x.글].filter((v) => !isBlank(v)).join(' — '))).slice(0, 4);
  const ul = checks.length ? `<ul class="p106-checks">${checks.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
  const fs = feats(c, 3);
  const cards = fs.length ? `<div class="p106-cards" style="--n:${fs.length}">${fs.map((f, i) => `<article class="p106-card"><span class="p106-ic" aria-hidden="true">${esc(isBlank(f.아이콘) ? ICONS[i] : f.아이콘)}</span><h3>${esc(f.제목)}</h3>${isBlank(f.글) ? '' : `<p>${esc(f.글)}</p>`}</article>`).join('')}</div>` : '';
  return c.wrap(`<div class="hero-copy p1-copy">${label(c.props.라벨)}${title(c)}${body(c)}${ul}${btns(c)}</div>${cards}`, 'tone-brand');
};

// ───────── 107: 어두운 바탕 + 가운데 제목 + 큰 영상 틀 + 바로가기 알약 ─────────
const h107 = (c) => {
  const p = photos(c)[0];
  const v = firstVideo(c);
  const frame = p || !isBlank(v)
    ? `<a class="p107-frame${p ? '' : ' no-img'}" href="${href(v, '#video')}"${isBlank(v) ? '' : ' target="_blank" rel="noopener"'}>${p ? img({ src: p.src, alt: '' }, 'p107-img') : ''}<span class="p107-play" aria-hidden="true"></span><span class="p107-cap">${esc(isBlank(v) ? (p.alt || '둘러보기') : '영상 보기')}</span></a>`
    : '';
  const qs = quick(c, 4);
  const pills = qs.length ? `<nav class="p107-pills" aria-label="바로가기">${qs.map((q) => `<a href="${href(q.링크)}">${esc(q.글자)}</a>`).join('')}</nav>` : btns(c);
  return c.wrap(`${copy(c, '', { noBtn: true })}${frame}${pills}`, 'dark');
};

// ───────── 108: 가운데 두 줄 제목 + 연도 실적 3칸 + 아래 소식 띠 ─────────
const h108 = (c) => {
  const rs = results(c, 3);
  const cols = rs.length ? `<ul class="p108-cols" style="--n:${rs.length}">${rs.map((r) => `<li>${isBlank(r.연도) || isBlank(r.숫자) ? '' : `<span class="p108-y">${esc(r.연도)}</span>`}<b>${esc(isBlank(r.숫자) ? (r.연도 ?? '') : r.숫자)}</b><span class="p108-t">${esc(r.제목)}</span>${isBlank(r.글) ? '' : `<small>${esc(r.글)}</small>`}</li>`).join('')}</ul>` : '';
  const n = notices(c, 1)[0];
  const strip = n ? `<a class="p108-strip" href="#notice"><span class="p108-badge">소식</span><b>${esc(n.제목)}</b><span class="p108-go">${esc(isBlank(c.props.버튼글자) ? '자세히' : c.props.버튼글자)} ›</span></a>` : btns(c);
  return c.wrap(`${copy(c, '', { noBtn: true })}<span class="p108-smile" aria-hidden="true"></span>${cols}${strip}`);
};

// ───────── 109: 색 홍보 카드 3장 (카드마다 아래 버튼) ─────────
const h109 = (c) => {
  const cs = courses(c, 3);
  const items = cs.length ? cs : feats(c, 3).map((f) => ({ 제목: f.제목, 글: f.글 }));
  const cards = items.length ? `<div class="p109-cards" style="--n:${items.length}">${items.map((x, i) => `<article class="p109-card k${i}">${isBlank(x.대상) ? '' : `<p class="p109-tag">${esc(x.대상)}</p>`}<h3>${esc(x.제목)}</h3>${isBlank(x.글) ? '' : `<p class="p109-d">${esc(x.글)}</p>`}<a class="p109-btn" href="${href(c.props.버튼링크, '#consult')}">${esc(isBlank(c.props.버튼글자) ? '자세히 보기' : c.props.버튼글자)} ›</a></article>`).join('')}</div>` : '';
  return c.wrap(`${copy(c, 'p109-head', { noBtn: !!cards })}${cards}`);
};

// ───────── 110: 색 띠 큰 제목 + 동그라미 배지 6칸 ─────────
const h110 = (c) => {
  const items = [...courses(c, 6).map((x) => ({ 제목: x.제목, 짧게: x.대상 })), ...feats(c, 6).map((f) => ({ 제목: f.제목, 짧게: f.아이콘 }))].slice(0, 6);
  const grid = items.length ? `<ul class="p110-grid">${items.map((x) => `<li><span class="p110-badge" aria-hidden="true">${esc(isBlank(x.짧게) ? str(x.제목).slice(0, 2) : x.짧게)}</span><b>${esc(x.제목)}</b><a href="${href(c.props.버튼링크, '#curriculum')}">자세히</a></li>`).join('')}</ul>` : '';
  return c.wrap(`<div class="p110-band">${copy(c, '', { noBtn: !!grid })}</div>${grid}`);
};

// ───────── 111: 둥근 모서리 대표색 배너 + 전화 줄 + 쪽 표시 ─────────
const h111 = (c) => {
  const ps = photos(c);
  const p = ps[0];
  const tel = isBlank(c.academy.전화) ? '' : `<a class="p111-tel" href="${esc(telHref(c.academy.전화))}">문의전화 : ${esc(c.academy.전화)}</a>`;
  const pager = ps.length >= 2 ? `<div class="p111-pager" aria-hidden="true"><span class="p111-bar"><i style="width:${Math.round(100 / ps.length)}%"></i></span><span>1 / ${ps.length}</span></div>` : '';
  return c.wrap(`<div class="p111-box${p ? '' : ' no-img'}"><div class="p111-copy">${copy(c)}${tel}${pager}</div>${p ? `<figure class="p111-fig">${img(p, 'p111-img')}</figure>` : ''}</div>`);
};

// ───────── 112: 대표색 바탕 + 아주 큰 가운데 제목 + 아래 상담 띠 ─────────
const h112 = (c) => {
  const strip = isBlank(c.props.버튼글자) ? '' : `<a class="p112-strip" href="${href(c.props.버튼링크, '#consult')}">${esc(c.props.버튼글자)}<span aria-hidden="true">›</span></a>`;
  return c.wrap(`<div class="p112-stage"><span class="p112-dots l" aria-hidden="true"></span><span class="p112-dots r" aria-hidden="true"></span>${copy(c, '', { noBtn: true })}</div>${strip}`, 'tone-brand');
};

// ───────── 113: 사진 배너 + 아래 바로가기 칸 + 소식 카드 ─────────
const h113 = (c) => {
  const p = photos(c)[0];
  const a = c.academy;
  const tiles = [
    notices(c, 1).length ? ['📢', '공지사항', '#notice'] : null,
    isBlank(c.props.버튼글자) ? null : ['☎', c.props.버튼글자, c.props.버튼링크 || '#consult'],
    isBlank(a.전화) ? null : ['📞', '전화 문의', telHref(a.전화)],
    courses(c, 1).length ? ['✎', '수업 안내', '#curriculum'] : null,
  ].filter(Boolean);
  const ns = notices(c, 3);
  const news = ns.length ? `<div class="p113-news"><p class="p113-tag">소식</p><ul>${ns.map((n) => `<li><a href="#notice">${esc(n.제목)}</a>${isBlank(n.날짜) ? '' : `<time>${esc(n.날짜)}</time>`}</li>`).join('')}</ul></div>` : '';
  const under = tiles.length || news ? `<div class="p113-under${news ? '' : ' no-news'}${tiles.length ? '' : ' no-tiles'}">${tiles.length ? `<nav class="p113-tiles" aria-label="바로가기">${tiles.map(([i, t, h]) => `<a href="${esc(safeUrl(h))}"><span aria-hidden="true">${i}</span><b>${esc(t)}</b></a>`).join('')}</nav>` : ''}${news}</div>` : '';
  return c.wrap(`<div class="p113-banner${p ? '' : ' no-img'}">${copy(c, '', { noBtn: true })}${p ? `<figure class="p113-fig">${img(p, 'p113-img')}</figure>` : ''}</div>${under}`);
};

// ───────── CSS (색·글꼴·모서리는 변수만) ─────────
const CSS = `/* p01 공용 */
.sec-hero .p1-copy { min-width: 0; overflow-wrap: anywhere; }
.sec-hero .p1-label { margin: 0 0 12px; font-size: var(--label-size, .9rem); font-weight: 700; letter-spacing: var(--label-tracking, 0); color: var(--brand-text, var(--brand)); }
.sec-hero.tone-brand .p1-label, .sec-hero.dark .p1-label { color: var(--accent); }
.sec-hero .p1-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 26px; }

/* 101: 혜택 번호 카드 3 + 넓은 버튼 */
.sec-hero.v101 .p101-grid { display: grid; grid-template-columns: minmax(0, 1fr) 170px; gap: 32px; align-items: start; }
.sec-hero.v101 .p101-grid.solo { grid-template-columns: minmax(0, 1fr); }
.sec-hero.v101 .p101-main { text-align: center; min-width: 0; }
.sec-hero.v101 .a-text { margin-left: auto; margin-right: auto; }
.sec-hero.v101 .p101-cards { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 14px; margin: 36px 0 0; }
.sec-hero.v101 .p101-card { position: relative; padding: 26px 20px 64px; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--line); text-align: center; overflow: hidden; }
.sec-hero.v101 .p101-card.on { background: var(--accent); color: #ffffff; border-color: var(--accent); }
.sec-hero.v101 .p101-no { margin: 0 0 8px; font-size: .85rem; opacity: .8; }
.sec-hero.v101 .p101-card.on .p101-no, .sec-hero.v101 .p101-card.on .p101-d { opacity: 1; }
.sec-hero.v101 .p101-card h3 { margin: 0 0 8px; font-size: 1.2rem; line-height: 1.35; }
.sec-hero.v101 .p101-d { margin: 0; font-size: .92rem; opacity: .85; }
.sec-hero.v101 .p101-ic { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); font-size: 1.6rem; opacity: .9; }
.sec-hero.v101 .p101-wide { display: block; max-width: 520px; margin: 28px auto 0; padding: 16px 24px; border-radius: 999px; background: var(--accent); color: #ffffff; font-weight: 800; text-decoration: none; font-size: 1.1rem; }
.sec-hero.v101 .p101-side { display: flex; flex-direction: column; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--line); overflow: hidden; }
.sec-hero.v101 .p101-side a { padding: 12px 16px; color: var(--text); text-decoration: none; font-size: .9rem; border-bottom: 1px solid var(--line); }
.sec-hero.v101 .p101-side a:last-child { border-bottom: 0; }
@media (max-width: 720px) { .sec-hero.v101 .p101-grid { grid-template-columns: minmax(0, 1fr); } .sec-hero.v101 .p101-cards { grid-template-columns: minmax(0, 1fr); } .sec-hero.v101 .p101-card { padding-bottom: 56px; }
  .sec-hero.v101 .p101-side { flex-direction: row; flex-wrap: wrap; background: none; border: 0; gap: 8px; } .sec-hero.v101 .p101-side a { border: 1px solid var(--line); border-radius: 999px; padding: 8px 14px; } }

/* 102: 해시태그 칩 + 아이콘 격자 */
.sec-hero.v102 .p102-grid { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 48px; align-items: center; }
.sec-hero.v102 .p102-grid.solo { grid-template-columns: minmax(0, 1fr); }
.sec-hero.v102 .p102-chips { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; margin: 0 0 18px; padding: 0; }
.sec-hero.v102 .p102-chips li { padding: 5px 14px; border-radius: 999px; border: 1px solid var(--line); font-size: .85rem; font-weight: 600; }
.sec-hero.v102 .p102-right { position: relative; padding: 28px; border-radius: var(--radius); background: var(--surface); }
.sec-hero.v102 .p102-note { position: absolute; top: -14px; right: 20px; margin: 0; padding: 6px 14px; border-radius: var(--radius); background: var(--text); color: var(--bg); font-size: .82rem; font-weight: 700; }
.sec-hero.v102 .p102-icons { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px 12px; list-style: none; margin: 0; padding: 0; }
.sec-hero.v102 .p102-icons li { display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; font-size: .88rem; }
.sec-hero.v102 .p102-ic { display: grid; place-items: center; width: 52px; height: 52px; border-radius: 14px; background: var(--brand-soft); font-size: 1.5rem; }
@media (max-width: 720px) { .sec-hero.v102 .p102-grid { grid-template-columns: minmax(0, 1fr); gap: 36px; } .sec-hero.v102 .p102-right { padding: 24px 14px; } }

/* 103: 대표색 바탕 + 인물 + 쪽 번호 */
.sec-hero.v103 .sec-inner { position: relative; }
.sec-hero.v103 .p103-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, .8fr); gap: 40px; align-items: end; }
.sec-hero.v103 .p103-grid.solo { grid-template-columns: minmax(0, 1fr); }
.sec-hero.v103 .p103-grid > .p1-copy { align-self: center; }
.sec-hero.v103 .p103-link { display: inline-block; margin-top: 26px; font-size: 1.2rem; font-weight: 700; color: var(--text); text-decoration: underline; text-underline-offset: 6px; }
.sec-hero.v103 .p103-count { position: absolute; top: 14px; right: 14px; z-index: 1; padding: 4px 12px; border-radius: 999px; background: color-mix(in srgb, var(--dark-bg) 72%, transparent); color: var(--dark-text); font-size: .85rem; font-weight: 700; }
.sec-hero.v103 .p103-fig { position: relative; margin: 0; border-radius: var(--radius) var(--radius) 0 0; overflow: hidden; aspect-ratio: 4 / 4.2; }
.sec-hero.v103 .p103-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sec-hero.v103 .p103-fig figcaption { position: absolute; right: 16px; bottom: 16px; padding: 6px 12px; border-radius: var(--radius); background: var(--surface); color: var(--text); font-size: .9rem; font-weight: 700; }
@media (max-width: 720px) { .sec-hero.v103 .p103-grid { grid-template-columns: minmax(0, 1fr); gap: 28px; } .sec-hero.v103 .p103-fig { aspect-ratio: 4 / 3; } }

/* 104: 그라데이션 + 지점 버튼 격자 */
.sec-hero.v104 { position: relative; overflow: hidden; isolation: isolate; background: linear-gradient(160deg, var(--brand-soft), var(--bg) 70%); text-align: center; }
.sec-hero.v104 .p104-orb { position: absolute; z-index: -1; left: 50%; top: 50%; width: min(70vw, 620px); aspect-ratio: 1; transform: translate(-50%, -50%); border-radius: 50%; background: radial-gradient(circle at 35% 30%, var(--surface), color-mix(in srgb, var(--brand) 18%, var(--bg)) 70%); opacity: .7; }
.sec-hero.v104 .p1-copy { max-width: 760px; margin: 0 auto; }
.sec-hero.v104 .a-text { margin-left: auto; margin-right: auto; }
.sec-hero.v104 .p1-btns { justify-content: center; }
.sec-hero.v104 .p104-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; max-width: 760px; margin: 36px auto 0; }
.sec-hero.v104 .p104-grid a { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 12px 16px; border: 1px solid color-mix(in srgb, var(--text) 30%, transparent); color: var(--text); text-decoration: none; font-size: .92rem; background: color-mix(in srgb, var(--surface) 40%, transparent); }
.sec-hero.v104 .p104-grid a:hover { background: var(--surface); }
.sec-hero.v104 .p104-down { margin: 40px 0 0; font-size: .75rem; letter-spacing: .1em; color: var(--muted); }
@media (max-width: 720px) { .sec-hero.v104 .p104-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

/* 105: 가운데 제목 + 홍보 카드 + 아이콘 띠 */
.sec-hero.v105 { padding-bottom: 0; background: linear-gradient(180deg, var(--bg), var(--brand-soft)); }
.sec-hero.v105 .p105-top { text-align: center; }
.sec-hero.v105 .p1-copy { max-width: 760px; margin: 0 auto; }
.sec-hero.v105 .a-text { margin-left: auto; margin-right: auto; }
.sec-hero.v105 .p1-btns { justify-content: center; }
.sec-hero.v105 .p105-card { display: flex; flex-direction: column; gap: 8px; max-width: 560px; margin: 36px auto 0; padding: 28px 32px; border-radius: var(--radius) var(--radius) 0 0; background: var(--dark-bg); color: var(--dark-text); text-decoration: none; }
.sec-hero.v105 .p105-tag { align-self: center; margin: 0; padding: 4px 14px; border-radius: 999px; background: var(--accent); color: #ffffff; font-size: .82rem; font-weight: 800; }
.sec-hero.v105 .p105-card b { font-size: 1.6rem; line-height: 1.3; }
.sec-hero.v105 .p105-card span { color: var(--dark-muted); }
.sec-hero.v105 .p105-band { display: grid; grid-template-columns: repeat(auto-fit, minmax(0, 1fr)); grid-auto-flow: column; margin: 0 -20px; background: var(--brand); }
.sec-hero.v105 .p105-band a { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 18px 8px; color: var(--brand-contrast); text-decoration: none; font-size: .9rem; text-align: center; }
.sec-hero.v105 .p105-band a span { font-size: 1.4rem; }
@media (max-width: 720px) { .sec-hero.v105 .p105-card { padding: 22px 18px; } .sec-hero.v105 .p105-card b { font-size: 1.25rem; } .sec-hero.v105 .p105-band a { font-size: .8rem; padding: 14px 4px; } }

/* 106: 대표색 + 체크 목록 + 흰 카드 3 */
.sec-hero.v106 { text-align: center; }
.sec-hero.v106 .p1-copy { max-width: 820px; margin: 0 auto; }
.sec-hero.v106 .a-text { margin-left: auto; margin-right: auto; }
.sec-hero.v106 .p1-btns { justify-content: center; }
.sec-hero.v106 .p106-checks { display: inline-flex; flex-direction: column; gap: 8px; list-style: none; margin: 22px 0 0; padding: 0; text-align: left; }
.sec-hero.v106 .p106-checks li { position: relative; padding-left: 28px; }
.sec-hero.v106 .p106-checks li::before { content: '✓'; position: absolute; left: 0; top: 1px; display: grid; place-items: center; width: 19px; height: 19px; border-radius: 50%; background: var(--accent); color: var(--bg); font-size: .72rem; font-weight: 900; }
.sec-hero.v106 .p106-cards { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 260px)); justify-content: center; gap: 16px; margin-top: 40px; }
.sec-hero.v106 .p106-card { padding: 28px 20px; border-radius: var(--radius); background: var(--tone-brand-on, var(--text)); color: var(--tone-brand-bg, var(--bg)); }
.sec-hero.v106 .p106-ic { font-size: 1.8rem; }
.sec-hero.v106 .p106-card h3 { margin: 12px 0 6px; font-size: 1.1rem; }
.sec-hero.v106 .p106-card p { margin: 0; font-size: .9rem; opacity: .8; }
@media (max-width: 720px) { .sec-hero.v106 .p106-cards { grid-template-columns: minmax(0, 1fr); } }

/* 107: 제목 + 큰 영상 틀 + 알약 */
.sec-hero.v107 { text-align: center; }
.sec-hero.v107 .p1-copy { max-width: 820px; margin: 0 auto; }
.sec-hero.v107 .a-text { margin-left: auto; margin-right: auto; }
.sec-hero.v107 .p107-frame { position: relative; display: block; max-width: 860px; margin: 32px auto 0; aspect-ratio: 16 / 9; border-radius: var(--radius); overflow: hidden; background: var(--dark-surface, var(--brand-soft)); border: 1px solid var(--line); }
.sec-hero.v107 .p107-img { width: 100%; height: 100%; object-fit: cover; display: block; filter: brightness(.6); }
.sec-hero.v107 .p107-play { position: absolute; left: 50%; top: 50%; width: 76px; height: 76px; transform: translate(-50%, -50%); border-radius: 50%; background: color-mix(in srgb, var(--dark-bg) 50%, transparent); border: 2px solid var(--dark-text); }
.sec-hero.v107 .p107-play::after { content: ''; position: absolute; left: 30px; top: 24px; border-style: solid; border-width: 14px 0 14px 22px; border-color: transparent transparent transparent var(--dark-text); }
.sec-hero.v107 .p107-cap { position: absolute; left: 16px; bottom: 14px; color: var(--dark-text); font-size: .9rem; font-weight: 600; }
.sec-hero.v107 .p107-pills, .sec-hero.v107 .p1-btns { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 24px; }
.sec-hero.v107 .p107-pills a { padding: 9px 20px; border-radius: 999px; border: 1px solid color-mix(in srgb, var(--dark-text) 50%, transparent); color: var(--dark-text); text-decoration: none; font-size: .9rem; }
@media (max-width: 720px) { .sec-hero.v107 .p107-play { width: 56px; height: 56px; } .sec-hero.v107 .p107-play::after { left: 22px; top: 17px; border-width: 10px 0 10px 16px; } }

/* 108: 두 줄 제목 + 연도 실적 3칸 + 소식 띠 */
.sec-hero.v108 { text-align: center; }
.sec-hero.v108 .p1-copy { max-width: 760px; margin: 0 auto; }
.sec-hero.v108 .a-text { margin-left: auto; margin-right: auto; }
.sec-hero.v108 .p1-btns { justify-content: center; }
.sec-hero.v108 .p108-smile { display: block; width: 44px; height: 12px; margin: 14px auto 0; border-bottom: 3px solid var(--brand); border-radius: 0 0 50% 50%; }
.sec-hero.v108 .p108-cols { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 24px; list-style: none; margin: 36px 0 0; padding: 0; }
.sec-hero.v108 .p108-cols li { display: flex; flex-direction: column; gap: 4px; }
.sec-hero.v108 .p108-cols b { font-size: clamp(2rem, 4vw, 3rem); line-height: 1.1; }
.sec-hero.v108 .p108-t { font-weight: 700; }
.sec-hero.v108 .p108-y { align-self: center; padding: 2px 10px; border-radius: 999px; background: var(--brand-soft); color: var(--text); font-size: .8rem; font-weight: 700; }
.sec-hero.v108 .p108-cols small { color: var(--muted); }
.sec-hero.v108 .p108-strip { display: flex; align-items: center; gap: 16px; margin-top: 40px; padding: 16px 22px; border-radius: var(--radius); background: var(--brand-soft); color: var(--text); text-decoration: none; text-align: left; }
.sec-hero.v108 .p108-badge { flex: none; padding: 3px 10px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-size: .8rem; font-weight: 700; }
.sec-hero.v108 .p108-strip b { flex: 1; min-width: 0; }
.sec-hero.v108 .p108-go { flex: none; padding: 6px 14px; border-radius: 999px; background: var(--surface); font-size: .85rem; font-weight: 700; }
@media (max-width: 720px) { .sec-hero.v108 .p108-cols { grid-template-columns: minmax(0, 1fr); gap: 20px; } .sec-hero.v108 .p108-strip { flex-wrap: wrap; gap: 10px; } }

/* 109: 색 홍보 카드 3장 */
.sec-hero.v109 .p109-head { text-align: center; max-width: 760px; margin: 0 auto 32px; }
.sec-hero.v109 .p109-head .a-text { margin-left: auto; margin-right: auto; }
.sec-hero.v109 .p109-head .p1-btns { justify-content: center; }
.sec-hero.v109 .p109-cards { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 14px; }
.sec-hero.v109 .p109-card { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 26px 20px 20px; border-radius: var(--radius); text-align: center; min-height: 240px; }
.sec-hero.v109 .p109-card.k0 { background: var(--brand); color: var(--brand-contrast); }
.sec-hero.v109 .p109-card.k1 { background: var(--accent); color: #ffffff; }
.sec-hero.v109 .p109-card.k1 :is(.p109-tag, .p109-d) { opacity: 1; }
.sec-hero.v109 .p109-card.k2 { background: var(--brand-soft); color: var(--text); }
.sec-hero.v109 .p109-tag { margin: 0; font-size: .85rem; opacity: .85; }
.sec-hero.v109 .p109-card h3 { margin: 0; font-size: 1.6rem; line-height: 1.25; }
.sec-hero.v109 .p109-d { margin: 0; opacity: .85; }
.sec-hero.v109 .p109-btn { margin-top: auto; width: 100%; padding: 12px; border-radius: var(--radius); background: var(--surface); color: var(--text); font-weight: 700; text-decoration: none; }
.sec-hero.v109 .p109-card.k2 .p109-btn { background: var(--brand); color: var(--brand-contrast); }
@media (max-width: 720px) { .sec-hero.v109 .p109-cards { grid-template-columns: minmax(0, 1fr); } .sec-hero.v109 .p109-card { min-height: 0; } .sec-hero.v109 .p109-btn { margin-top: 10px; } }

/* 110: 색 띠 큰 제목 + 동그라미 배지 */
.sec-hero.v110 { padding-top: 0; }
.sec-hero.v110 .p110-band { margin: 0 -20px; padding: 48px 20px; background: var(--accent); color: #ffffff; text-align: center; }
.sec-hero.v110 .p110-band .a-title, .sec-hero.v110 .p110-band .a-text, .sec-hero.v110 .p110-band .p1-label { color: #ffffff; }
.sec-hero.v110 .p110-band .a-title { display: inline-block; padding: 6px 18px; background: var(--dark-bg); color: color-mix(in srgb, var(--accent) 50%, #ffffff); }
.sec-hero.v110 .p110-band .a-text { margin-left: auto; margin-right: auto; font-weight: 700; }
.sec-hero.v110 .p110-band .p1-btns { justify-content: center; }
.sec-hero.v110 .p110-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; list-style: none; margin: 32px 0 0; padding: 0; }
.sec-hero.v110 .p110-grid li { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 24px 12px; border-radius: var(--radius); background: var(--bg-alt); text-align: center; }
.sec-hero.v110 .p110-badge { display: grid; place-items: center; width: 96px; height: 96px; border-radius: 50%; background: var(--surface); color: var(--text); border: 4px solid var(--brand); font-weight: 900; font-size: 1rem; line-height: 1.2; padding: 8px; box-sizing: border-box; overflow: hidden; }
.sec-hero.v110 .p110-grid a { padding: 3px 12px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-size: .78rem; text-decoration: none; }
@media (max-width: 720px) { .sec-hero.v110 .p110-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .sec-hero.v110 .p110-badge { width: 76px; height: 76px; font-size: .85rem; } }

/* 111: 둥근 모서리 배너 + 전화 */
.sec-hero.v111 .p111-box { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); align-items: end; gap: 24px; padding: 56px 0 0 clamp(24px, 5vw, 72px); border-radius: 0 0 clamp(60px, 10vw, 140px) 0; background: var(--brand); color: var(--brand-contrast); overflow: hidden; }
.sec-hero.v111 .p111-box.no-img { grid-template-columns: minmax(0, 1fr); padding-right: clamp(24px, 5vw, 72px); padding-bottom: 48px; }
.sec-hero.v111 .p111-copy { align-self: center; padding-bottom: 40px; min-width: 0; }
.sec-hero.v111 .a-title, .sec-hero.v111 .a-text, .sec-hero.v111 .p1-label { color: var(--brand-contrast); }
.sec-hero.v111 .a-btn.fill { background: var(--brand-contrast); color: var(--brand); border-color: var(--brand-contrast); }
.sec-hero.v111 .a-btn.line { color: var(--brand-contrast); border-color: var(--brand-contrast); }
.sec-hero.v111 .p111-tel { display: inline-block; margin-top: 26px; font-size: 1.3rem; font-weight: 800; color: color-mix(in srgb, var(--accent) 50%, var(--brand-contrast)); text-decoration: none; }
.sec-hero.v111 .p111-pager { display: flex; align-items: center; gap: 12px; margin-top: 22px; font-size: .85rem; }
.sec-hero.v111 .p111-bar { width: 90px; height: 2px; background: color-mix(in srgb, var(--brand-contrast) 30%, transparent); }
.sec-hero.v111 .p111-bar i { display: block; height: 100%; background: var(--brand-contrast); }
.sec-hero.v111 .p111-fig { margin: 0; height: 100%; min-height: 320px; }
.sec-hero.v111 .p111-img { width: 100%; height: 100%; object-fit: cover; display: block; border-radius: var(--radius) 0 0 0; }
@media (max-width: 720px) { .sec-hero.v111 .p111-box { grid-template-columns: minmax(0, 1fr); padding: 36px 22px 0; border-radius: 0 0 60px 0; } .sec-hero.v111 .p111-copy { padding-bottom: 8px; } .sec-hero.v111 .p111-fig { min-height: 0; aspect-ratio: 4 / 3; margin: 0 -22px; } .sec-hero.v111 .p111-img { border-radius: 0; } .sec-hero.v111 .p111-box.no-img { padding-bottom: 36px; } }

/* 112: 아주 큰 가운데 제목 + 상담 띠 */
.sec-hero.v112 { padding-bottom: 0; }
.sec-hero.v112 .p112-stage { position: relative; padding: 24px 0 56px; text-align: center; }
.sec-hero.v112 .p1-copy { position: relative; max-width: 860px; margin: 0 auto; }
.sec-hero.v112 .a-title { font-size: clamp(2.4rem, 7vw, 5rem); line-height: 1.12; }
.sec-hero.v112 .a-text { margin-left: auto; margin-right: auto; }
.sec-hero.v112 .p112-dots { position: absolute; top: 30%; width: 90px; height: 120px; background-image: radial-gradient(circle, color-mix(in srgb, var(--text) 45%, transparent) 2.5px, transparent 3px); background-size: 18px 18px; opacity: .6; }
.sec-hero.v112 .p112-dots.l { left: 4%; } .sec-hero.v112 .p112-dots.r { right: 4%; }
.sec-hero.v112 .p112-strip { display: flex; justify-content: center; align-items: center; gap: 12px; margin: 0 -20px; padding: 20px; background: var(--accent); color: var(--dark-bg); font-size: 1.3rem; font-weight: 800; text-decoration: none; }
.sec-hero.v112 .p112-strip span { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: var(--dark-bg); color: var(--accent); font-size: 1.1rem; }
@media (max-width: 720px) { .sec-hero.v112 .p112-dots { display: none; } .sec-hero.v112 .p112-strip { font-size: 1.05rem; } }

/* 113: 사진 배너 + 바로가기 칸 + 소식 카드 */
.sec-hero.v113 .p113-banner { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, .8fr); gap: 24px; align-items: end; padding: 40px clamp(20px, 4vw, 56px) 0; border-radius: var(--radius); background: var(--bg-alt); overflow: hidden; }
.sec-hero.v113 .p113-banner.no-img { grid-template-columns: minmax(0, 1fr); padding-bottom: 40px; }
.sec-hero.v113 .p113-banner .p1-copy { align-self: center; padding-bottom: 32px; }
.sec-hero.v113 .p113-fig { margin: 0; aspect-ratio: 4 / 3; border-radius: var(--radius) var(--radius) 0 0; overflow: hidden; }
.sec-hero.v113 .p113-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sec-hero.v113 .p113-under { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: 16px; margin-top: 16px; }
.sec-hero.v113 .p113-under.no-news, .sec-hero.v113 .p113-under.no-tiles { grid-template-columns: minmax(0, 1fr); }
.sec-hero.v113 .p113-tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.sec-hero.v113 .p113-tiles a { display: flex; flex-direction: column; gap: 8px; padding: 18px; border-radius: var(--radius); background: var(--bg-alt); color: var(--text); text-decoration: none; }
.sec-hero.v113 .p113-tiles span { font-size: 1.4rem; }
.sec-hero.v113 .p113-news { padding: 22px 26px; border-radius: var(--radius); background: var(--dark-bg); color: var(--dark-text); }
.sec-hero.v113 .p113-tag { display: inline-block; margin: 0 0 10px; padding: 2px 10px; border-radius: 999px; background: var(--accent); color: #ffffff; font-size: .78rem; font-weight: 700; }
.sec-hero.v113 .p113-news ul { list-style: none; margin: 0; padding: 0; }
.sec-hero.v113 .p113-news li { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid color-mix(in srgb, var(--dark-text) 18%, transparent); }
.sec-hero.v113 .p113-news li:last-child { border-bottom: 0; }
.sec-hero.v113 .p113-news a { color: var(--dark-text); text-decoration: none; min-width: 0; overflow-wrap: anywhere; }
.sec-hero.v113 .p113-news time { flex: none; color: var(--dark-muted); font-size: .85rem; }
@media (max-width: 720px) { .sec-hero.v113 .p113-banner, .sec-hero.v113 .p113-under { grid-template-columns: minmax(0, 1fr); } .sec-hero.v113 .p113-banner { padding: 28px 20px 0; } .sec-hero.v113 .p113-news li { flex-direction: column; gap: 2px; } }
`;

// ───────── 조사 근거 (variants_r0.12.json kinds['메인배너'].clusters[번호]) ─────────
const K = '메인배너';
const R = (cluster, sd, brands = 1) => ({ kind: K, cluster, sd, brands });
const C = (cluster, sd, brands, by) => ({ kind: K, cluster, sd, brands, by });

export default {
  blocks: [],
  shapes: [
    {
      type: '메인배너',
      variants: [
        { id: 101, name: '혜택 번호 카드 3 + 넓은 버튼', 묶음: '어두운 바탕', usage: 1, source: 'shots/d9668402655c/p1_s02.jpg', 조사: [R(37, 1605)], html: h101 },
        { id: 102, name: '해시태그 칩 + 아이콘 격자', 묶음: '색 바탕', usage: 1, source: 'shots/dbc19ecf4774/p0_s01.jpg', 조사: [R(39, 1933)], html: h102 },
        { id: 103, name: '색 바탕 + 인물 + 쪽 번호', 묶음: '색 바탕', usage: 1, source: 'shots/b075428749e6/p1_s01.jpg', 조사: [R(41, 2868)], html: h103 },
        { id: 104, name: '가운데 제목 + 지점 버튼 격자', 묶음: '가운데 정렬', usage: 1, source: 'shots/28a4c8a9e294/p0_s01.jpg', 조사: [R(46, 6658)], html: h104 },
        { id: 105, name: '홍보 카드 + 아이콘 띠', 묶음: '가운데 정렬', usage: 1, source: 'shots/a711b5b87b5f/p0_s00.jpg', 조사: [R(49, 1024)], html: h105 },
        { id: 106, name: '체크 목록 + 흰 카드 3', 묶음: '색 바탕', usage: 1, source: 'shots/a711b5b87b5f/p1_s01.jpg', 조사: [R(50, 1040)], html: h106 },
        { id: 107, name: '제목 + 큰 영상 틀', 묶음: '어두운 바탕', usage: 1, source: 'shots/19bf8d45a02d/p0_s01.jpg', 조사: [R(56, 668)], html: h107 },
        { id: 108, name: '연도 실적 3칸 + 소식 띠', 묶음: '가운데 정렬', usage: 1, source: 'shots/38e38dcd1788/p0_s02.jpg', 조사: [R(57, 849)], html: h108 },
        { id: 109, name: '색 홍보 카드 3장', 묶음: '카드 줄', usage: 1, source: 'shots/6620753a842f/p0_s02.jpg', 조사: [R(63, 2447)], html: h109 },
        { id: 110, name: '색 띠 제목 + 동그라미 배지', 묶음: '카드 줄', usage: 1, source: 'shots/fe84954341e5/p0_s00.jpg', 조사: [R(67, 4358)], html: h110 },
        { id: 111, name: '둥근 모서리 배너 + 전화', 묶음: '좌우 나눔', usage: 1, source: 'shots/f4f19d474efa/p0_s01.jpg', 조사: [R(70, 4551)], html: h111 },
        { id: 112, name: '아주 큰 제목 + 상담 띠', 묶음: '색 바탕', usage: 1, source: 'shots/19be7c4840d5/p0_s00.jpg', 조사: [R(74, 4816)], html: h112 },
        { id: 113, name: '배너 + 바로가기 칸 + 소식', 묶음: '좌우 나눔', usage: 1, source: 'shots/a597213d0362/p0_s01.jpg', 조사: [R(75, 4993)], html: h113 },
      ],
      css: CSS,
    },
  ],
  covered: [
    // 같은 모양 (1단계 b1·b2 가 근거로 쓴 군집 + 기존 모양과 사실상 같은 군집)
    C(0, 5487, 38, '메인배너#17'), C(1, 61, 35, '메인배너#18'), C(2, 1949, 26, '메인배너#19'), C(3, 8645, 26, '메인배너#20'),
    C(4, 2686, 19, '메인배너#21'), C(5, 1780, 15, '메인배너#22'), C(6, 6418, 10, '메인배너#24'), C(7, 4478, 10, '메인배너#25'),
    C(8, 6052, 10, '메인배너#26'), C(9, 1375, 6, '메인배너#27'), C(11, 7154, 5, '메인배너#1'), C(13, 8497, 4, '메인배너#30'),
    C(14, 1374, 3, '메인배너#23'), C(15, 2753, 3, '메인배너#28'), C(16, 4487, 3, '메인배너#29'), C(17, 358, 3, '메인배너#31'),
    C(18, 3, 3, '메인배너#33'), C(19, 1102, 3, '메인배너#34'), C(20, 4379, 3, '메인배너#35'), C(22, 6819, 3, '메인배너#36'),
    C(23, 7503, 3, '메인배너#37'), C(24, 8569, 3, '메인배너#38'), C(25, 4226, 2, '메인배너#32'), C(28, 150, 2, '메인배너#39'),
    C(32, 4734, 2, '메인배너#41'), C(33, 5966, 2, '메인배너#42'), C(34, 6368, 2, '메인배너#43'), C(35, 6553, 2, '메인배너#44'),
    C(36, 1224, 1, '메인배너#20'), C(38, 1646, 1, '메인배너#16'), C(40, 2799, 1, '메인배너#49'), C(42, 5209, 1, '메인배너#19'),
    C(45, 6313, 1, '메인배너#9'), C(48, 20, 1, '메인배너#45'), C(54, 1065, 1, '메인배너#24'), C(65, 2661, 1, '메인배너#45'),
    // 제외 (다른 영역이거나 빈 캡처)
    C(10, 6208, 5, '제외:다른 영역(팝업)'), C(12, 4238, 4, '제외:다른 영역(팝업)'), C(26, 276, 2, '제외:다른 영역(팝업)'),
    C(27, 135, 2, '제외:다른 영역(팝업)'), C(30, 2357, 2, '제외:다른 영역(팝업)'), C(44, 5581, 1, '제외:다른 영역(팝업)'),
    C(52, 153, 1, '제외:다른 영역(팝업)'), C(59, 1589, 1, '제외:다른 영역(팝업)'), C(62, 2356, 1, '제외:다른 영역(팝업)'),
    C(64, 2630, 1, '제외:다른 영역(팝업)'), C(66, 4332, 1, '제외:다른 영역(팝업)'), C(72, 4699, 1, '제외:다른 영역(팝업)'),
    C(21, 5640, 3, '제외:다른 영역(강사소개)'), C(71, 4628, 1, '제외:다른 영역(강사소개)'), C(73, 4750, 1, '제외:다른 영역(강사소개)'),
    C(29, 1862, 2, '제외:다른 영역(지도)'), C(61, 2046, 1, '제외:다른 영역(지도)'),
    C(47, 17, 1, '제외:다른 영역(학원소개)'), C(55, 478, 1, '제외:다른 영역(학원소개)'),
    C(51, 79, 1, '제외:다른 영역(시간표)'), C(68, 4442, 1, '제외:다른 영역(시간표)'),
    C(43, 5355, 1, '제외:다른 영역(강좌 목록)'), C(58, 1475, 1, '제외:다른 영역(게시판)'),
    C(31, 4484, 2, '제외:페이지 전체 캡처'), C(69, 4481, 1, '제외:페이지 전체 캡처'),
    C(53, 272, 1, '제외:빈 캡처'), C(60, 1720, 1, '제외:빈 캡처'),
  ],
};
