// T-104 모양 늘리기 묶음 (b1-hero). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md.
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// T-106 메인배너 앞쪽 군집 (variants_r0.12.json kinds['메인배너'] 반복 군집 크기순 1~18번째) → 새 모양 17~31.
// 겹쳐서 건너뛴 군집: 1번째(사진 전면 + 글 → 기존 1), 12번째(사진 + 겹친 카드 → 기존 15),
//   13번째(사진만 넘김 → 기존 16), 16번째(색 바탕 가운데 큰 제목 → 기존 3·12).
// 모양(배치·비율·칸 수)만 참고했다. 학원 실제 사진·문구는 쓰지 않는다. 사진은 props.사진(기본 {학원.사진})만 쓰고, 없으면 대표색 바탕.
import { esc, safeUrl, isBlank, telHref } from '../../util.js';

const list = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (v == null ? '' : String(v));
const plain = (s) => str(s).replace(/\*/g, '');

// ───────── 공용 조각 ─────────
/** props.사진 → [{src, alt}] (문자열·{그림, 설명}·목록 모두 받음) */
const photos = (c) => (Array.isArray(c.props.사진) ? c.props.사진 : isBlank(c.props.사진) ? [] : [c.props.사진])
  .map((p) => (typeof p === 'string' ? { src: p, alt: '' } : { src: p?.그림 ?? '', alt: p?.설명 ?? '' }))
  .filter((p) => !isBlank(p.src));
const img = (p, cls, eager = false) => `<img class="${cls}" src="${esc(safeUrl(p.src))}" alt="${esc(p.alt)}" loading="${eager ? 'eager' : 'lazy'}">`;
const bgStyle = (p) => (p ? ` style="--hb-img:url('${esc(safeUrl(p.src))}')"` : '');
const label = (s) => (isBlank(s) ? '' : `<p class="hb-label">${esc(s)}</p>`);
const title = (c) => (isBlank(c.props.제목) ? '' : c.atom('제목', 1, { 글: c.props.제목 }));
const body = (c) => (isBlank(c.props.본문) ? '' : c.atom('본문', 1, { 글: c.props.본문 }));
const buttons = (c, cls = '') => {
  const p = c.props;
  const a = isBlank(p.버튼글자) ? '' : c.atom('버튼', 1, { 글자: p.버튼글자, 링크: p.버튼링크 || '#consult' });
  const b = isBlank(p.버튼2글자) ? '' : c.atom('버튼', 2, { 글자: p.버튼2글자, 링크: p.버튼2링크 || '#' });
  return a || b ? `<div class="hb-btns${cls ? ` ${cls}` : ''}">${a}${b}</div>` : '';
};
const copy = (c, cls = '') => `<div class="hero-copy hb-copy${cls ? ` ${cls}` : ''}">${label(c.props.라벨)}${title(c)}${body(c)}${buttons(c)}</div>`;
/** 학원 특징 [{제목, 글, 아이콘}] */
const feats = (c, n) => list(c.academy.특징).map((f) => (typeof f === 'string' ? { 제목: f } : f ?? {})).filter((f) => !isBlank(f.제목)).slice(0, n);
/** 커리큘럼 [{제목, 대상, 글, 단계}] */
const courses = (c, n) => list(c.academy.커리큘럼).map((x) => (typeof x === 'string' ? { 제목: x } : x ?? {})).filter((x) => !isBlank(x.제목)).slice(0, n);
/** 카드 줄에 쓸 항목: 커리큘럼 → 없으면 특징 */
const items = (c, n) => { const a = courses(c, n); return a.length ? a : feats(c, n); };
const sub = (x) => [x.대상, x.글].find((v) => !isBlank(v)) ?? '';

// ───────── 17: 어두운 바탕 + 카드 3장 (가운데 제목) ─────────
const hero17 = (c) => {
  const cards = feats(c, 3);
  const grid = cards.length ? `<div class="hb17-cards">${cards.map((f) => `<article class="hb17-card">${isBlank(f.아이콘) ? '' : `<span class="hb17-ic" aria-hidden="true">${esc(f.아이콘)}</span>`}<h3>${esc(f.제목)}</h3>${isBlank(f.글) ? '' : `<p>${esc(f.글)}</p>`}</article>`).join('')}</div>` : '';
  return c.wrap(`<div class="hero-copy hb-copy hb17-copy">${label(c.props.라벨)}${title(c)}${body(c)}</div>${grid}${buttons(c, 'hb17-btns')}`, 'dark');
};

// ───────── 18: 페이지 머리 띠 (경로 + 왼쪽 제목) ─────────
const hero18 = (c) => {
  const p = photos(c)[0];
  const crumb = `<nav class="hb18-crumb" aria-label="현재 위치"><span>홈</span><span aria-hidden="true">›</span><span>${esc(isBlank(c.props.라벨) ? (c.academy.이름 ?? '학원 소개') : c.props.라벨)}</span></nav>`;
  return c.wrap(`<div class="hb18-in">${crumb}${title(c)}${body(c)}${buttons(c)}</div>`, p ? 'hb-has-img' : '', bgStyle(p));
};

// ───────── 19: 배너 + 아래 탭 띠 ─────────
const hero19 = (c) => {
  const p = photos(c)[0];
  const tabs = items(c, 5);
  const strip = tabs.length ? `<nav class="hb19-tabs" aria-label="바로가기">${tabs.map((t, i) => `<a href="${esc(safeUrl(c.props.버튼링크 || '#consult'))}"${i === 0 ? ' class="on" aria-current="true"' : ''}>${esc(t.제목)}</a>`).join('')}</nav>` : '';
  return c.wrap(`<div class="hb19-stage${p ? '' : ' no-img'}">${copy(c)}${p ? `<figure class="hb19-fig">${img(p, 'hb19-img', true)}</figure>` : ''}</div>${strip}`);
};

// ───────── 20: 가운데 카드 + 양옆 살짝 ─────────
const hero20 = (c) => {
  const ps = photos(c);
  const fs = feats(c, 2);
  // 양옆 카드 사진: 메인 사진이 하나뿐이면 학원 사진 목록에서 채운다 (빈 어두운 칸이 남지 않게)
  const spare = list(c.academy.사진).map((p) => ({ src: typeof p === 'string' ? p : p?.그림 ?? '' })).filter((p) => !isBlank(p.src) && p.src !== ps[0]?.src);
  const side = (i, cls) => {
    const ph = ps[i + 1] ?? spare[i];
    const f = fs[i];
    if (!ph && !f) return '';
    return `<div class="hb20-side ${cls}${ph ? '' : ' no-img'}" aria-hidden="true">${ph ? img({ src: ph.src, alt: '' }, 'hb20-simg') : ''}${f ? `<span>${esc(f.제목)}</span>` : ''}</div>`;
  };
  const main = `<article class="hb20-main">${ps[0] ? img(ps[0], 'hb20-img', true) : ''}${copy(c)}</article>`;
  return c.wrap(`<div class="hb20-row">${side(0, 'l')}${main}${side(1, 'r')}</div>`, 'dark');
};

// ───────── 21: 사진 카드 가로 줄 (가운데 제목) ─────────
const hero21 = (c) => {
  const ps = photos(c).slice(0, 5);
  const link = esc(safeUrl(c.props.버튼링크 || '#consult'));
  const more = isBlank(c.props.버튼글자) ? '' : `<span class="hb21-more">${esc(c.props.버튼글자)}</span>`;
  const cards = ps.length >= 2
    ? ps.map((p, i) => `<a class="hb21-card" href="${link}">${img(p, 'hb21-img', i < 3)}<b>${esc(p.alt || plain(c.props.제목))}</b>${more}</a>`)
    : items(c, 4).map((x) => `<a class="hb21-card no-img" href="${link}"><span class="hb21-ph" aria-hidden="true">${esc(str(x.제목).slice(0, 1))}</span><b>${esc(x.제목)}</b>${more}</a>`);
  return c.wrap(`<div class="hero-copy hb-copy hb21-copy">${label(c.props.라벨)}${title(c)}${body(c)}</div>${cards.length ? `<div class="hb21-row" style="--hb21-n:${cards.length}">${cards.join('')}</div>` : buttons(c)}`);
};

// ───────── 22: 사진 전면 + 아래 가운데 글 ─────────
const hero22 = (c) => {
  const p = photos(c)[0];
  return c.wrap(`${copy(c, 'hb-ondark')}`, p ? 'hb-has-img' : 'hb-no-img', bgStyle(p));
};

// ───────── 23: 배너 + 오른쪽 바로가기 세로 칸 ─────────
const hero23 = (c) => {
  const a = c.academy;
  const p = photos(c)[0];
  const q = [
    isBlank(c.props.버튼글자) ? null : ['상담', c.props.버튼글자, c.props.버튼링크 || '#consult'],
    isBlank(a.전화) ? null : ['전화', a.전화, telHref(a.전화)],
    isBlank(a.카카오채널) ? null : ['카카오톡', '채널 문의', a.카카오채널],
    isBlank(a.운영시간) ? null : ['운영 시간', a.운영시간, '#location'],
  ].filter(Boolean);
  const quick = q.length ? `<nav class="hb23-quick" aria-label="빠른 메뉴"><p class="hb23-qt">빠른 메뉴</p>${q.map(([k, v, h]) => `<a href="${esc(safeUrl(h))}"><b>${esc(k)}</b><span>${esc(v)}</span></a>`).join('')}</nav>` : '';
  const banner = `<div class="hb23-banner${p ? '' : ' no-img'}"><div class="hero-copy hb-copy">${label(c.props.라벨)}${title(c)}${body(c)}${buttons(c)}</div>${p ? img(p, 'hb23-img', true) : ''}</div>`;
  return c.wrap(`<div class="hb23-grid${quick ? '' : ' solo'}">${banner}${quick}</div>`);
};

// ───────── 24: 어두운 띠 + 가운데 제목 ─────────
const hero24 = (c) => {
  const p = photos(c)[0];
  return c.wrap(`<div class="hero-copy hb-copy hb-ondark">${label(c.props.라벨)}${title(c)}${body(c)}${buttons(c)}</div>`, p ? 'hb-has-img' : '', bgStyle(p));
};

// ───────── 25: 왼쪽 글 + 사진 격자 3×2 ─────────
const hero25 = (c) => {
  const all = photos(c);
  // 칸이 비지 않게 6·4·3 장으로 맞춘다
  const ps = all.slice(0, all.length >= 6 ? 6 : all.length >= 4 ? 4 : 3);
  const fs = feats(c, 6);
  const tiles = ps.length >= 3
    ? ps.map((p, i) => `<figure class="hb25-tile">${img(p, 'hb25-img', i < 3)}${isBlank(p.alt) ? '' : `<figcaption>${esc(p.alt)}</figcaption>`}</figure>`)
    : fs.map((f) => `<div class="hb25-tile no-img">${isBlank(f.아이콘) ? '' : `<span aria-hidden="true">${esc(f.아이콘)}</span>`}<b>${esc(f.제목)}</b></div>`);
  const grid = tiles.length ? `<div class="hb25-grid${tiles.length === 4 ? ' two' : ''}">${tiles.join('')}</div>` : '';
  return c.wrap(`<div class="hb25-wrap${grid ? '' : ' solo'}">${copy(c)}${grid}</div>`);
};

// ───────── 26: 사진 콜라주 + 아래 글 ─────────
const hero26 = (c) => {
  const ps = photos(c).slice(0, 6);
  const rows = ps.length >= 2 ? [ps.slice(0, Math.ceil(ps.length / 2)), ps.slice(Math.ceil(ps.length / 2))] : [];
  const collage = rows.length ? `<div class="hb26-collage">${rows.map((r, ri) => `<div class="hb26-row r${ri}">${r.map((p, i) => img(p, `hb26-img w${(i + ri) % 3}`, ri === 0)).join('')}</div>`).join('')}</div>` : '';
  return c.wrap(`${collage}${copy(c)}`, collage ? '' : 'hb-no-img');
};

// ───────── 27: 공지 목록 + 배너 카드 ─────────
const hero27 = (c) => {
  const p = photos(c)[0];
  const ns = list(c.academy.공지).filter((n) => !isBlank(n?.제목)).slice(0, 4);
  const fs = ns.length ? [] : feats(c, 4);
  const rows = ns.length
    ? ns.map((n) => `<li><span class="hb27-t">${esc(n.제목)}</span>${isBlank(n.날짜) ? '' : `<time>${esc(n.날짜)}</time>`}</li>`)
    : fs.map((f) => `<li><span class="hb27-t">${esc(f.제목)}</span>${isBlank(f.글) ? '' : `<time>${esc(f.글)}</time>`}</li>`);
  const box = rows.length ? `<section class="hb27-list" aria-label="${ns.length ? '공지사항' : '학원 특징'}"><h3>${ns.length ? '공지사항' : '학원 특징'}</h3><ul>${rows.join('')}</ul></section>` : '';
  const card = `<div class="hb27-card${p ? '' : ' no-img'}"><div class="hero-copy hb-copy">${label(c.props.라벨)}${title(c)}${body(c)}${buttons(c)}</div>${p ? img(p, 'hb27-img', true) : ''}</div>`;
  return c.wrap(`<div class="hb27-grid${box ? '' : ' solo'}">${box}${card}</div>`);
};

// ───────── 28: 색 바탕 두 칸 + 넓은 버튼 ─────────
const hero28 = (c) => {
  const p = photos(c)[0];
  const btn = isBlank(c.props.버튼글자) ? '' : `<a class="hb28-wide" href="${esc(safeUrl(c.props.버튼링크 || '#consult'))}">${esc(c.props.버튼글자)}<span aria-hidden="true">›</span></a>`;
  return c.wrap(`<div class="hb28-grid${p ? '' : ' solo'}"><div class="hero-copy hb-copy">${label(c.props.라벨)}${title(c)}${body(c)}${btn}</div>${p ? `<figure class="hb28-fig">${img(p, 'hb28-img', true)}</figure>` : ''}</div>`, 'tone-brand');
};

// ───────── 29: 어두운 카드 4장 줄 ─────────
const hero29 = (c) => {
  const xs = items(c, 4);
  const link = esc(safeUrl(c.props.버튼링크 || '#consult'));
  const cards = xs.map((x, i) => `<a class="hb29-card" href="${link}">${isBlank(x.대상) ? '' : `<span class="hb29-tag">${esc(x.대상)}</span>`}<h3>${esc(x.제목)}</h3>${isBlank(x.글) ? '' : `<p>${esc(x.글)}</p>`}<span class="hb29-go">자세히 보기<span aria-hidden="true"> →</span></span><span class="hb29-no" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span></a>`).join('');
  return c.wrap(`<div class="hb29-head">${copy(c)}</div>${cards ? `<div class="hb29-row" style="--hb29-n:${xs.length}">${cards}</div>` : ''}`);
};

// ───────── 30: 큰 사진 + 오른쪽 목록 3개 ─────────
const hero30 = (c) => {
  const ps = photos(c);
  const rv = list(c.academy.후기).filter((r) => !isBlank(r?.글)).slice(0, 3).map((r) => ({ t: r.글, s: [r.이름, r.태그].filter((x) => !isBlank(x)).join(' · ') }));
  const rows = rv.length ? rv : feats(c, 3).map((f) => ({ t: f.제목, s: f.글 ?? '' }));
  const head = rv.length ? '학원 이야기' : '학원 특징';
  const big = `<div class="hb30-big${ps[0] ? '' : ' no-img'}">${ps[0] ? img(ps[0], 'hb30-img', true) : ''}<div class="hero-copy hb-copy hb-ondark">${label(c.props.라벨)}${title(c)}${body(c)}${buttons(c)}</div></div>`;
  const side = rows.length ? `<aside class="hb30-list"><h3>${head}</h3>${rows.map((r, i) => {
    const th = ps[i + 1];
    return `<div class="hb30-item">${th ? img({ src: th.src, alt: '' }, 'hb30-th') : `<span class="hb30-th ph-n" aria-hidden="true">${i + 1}</span>`}<p><b>${esc(r.t)}</b>${isBlank(r.s) ? '' : `<span>${esc(r.s)}</span>`}</p></div>`;
  }).join('')}</aside>` : '';
  return c.wrap(`<div class="hb30-grid${side ? '' : ' solo'}">${big}${side}</div>`);
};

// ───────── 31: 가운데 제목 + 탭 + 카드 ─────────
const hero31 = (c) => {
  const subj = list(c.academy.과목).filter((s) => !isBlank(s)).slice(0, 4);
  const tabs = subj.length ? `<div class="hb31-tabs" aria-hidden="true"><span class="on">전체</span>${subj.map((s) => `<span>${esc(s)}</span>`).join('')}</div>` : '';
  const xs = items(c, 5);
  const link = esc(safeUrl(c.props.버튼링크 || '#consult'));
  const cards = xs.map((x, i) => `<a class="hb31-card" href="${link}"><span class="hb31-step">STEP ${esc(x.단계 ?? i + 1)}</span><h3>${esc(x.제목)}</h3>${isBlank(sub(x)) ? '' : `<p>${esc(sub(x))}</p>`}</a>`).join('');
  return c.wrap(`<div class="hero-copy hb-copy hb31-copy">${label(c.props.라벨)}${title(c)}${body(c)}</div>${tabs}${cards ? `<div class="hb31-row" style="--hb31-n:${xs.length}">${cards}</div>` : ''}${buttons(c, 'hb31-btns')}`);
};

// ───────── CSS (색·글꼴·모서리는 변수만) ─────────
const S = (n) => `.sec-hero.v${n}`;
const CSS = `/* B1 공용 */
.sec-hero .hb-label { margin: 0 0 14px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); line-height: 1.4; color: var(--brand-text); }
.sec-hero .hb-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 24px; }
.sec-hero .hb-copy .a-text { max-width: 36em; }
.sec-hero .hb-copy { min-width: 0; }
/* 사진 위 글: 어두운 톤 변수로 바꿔 끼움 */
.sec-hero .hb-ondark { --text: var(--dark-text); --muted: var(--dark-muted); --brand: var(--dark-ink); --brand-contrast: var(--dark-ink-contrast); --brand-text: var(--dark-ink); --accent: var(--dark-accent); color: var(--dark-text); }
.sec-hero .hb-ondark .a-title, .sec-hero .hb-ondark .a-text { color: var(--dark-text); }
.sec-hero .hb-ondark .hb-label { color: var(--dark-text); opacity: .85; }
.sec-hero .hb-ondark .a-btn.fill { background: var(--dark-btn); color: var(--dark-btn-text); border-color: var(--dark-btn); }
.sec-hero .hb-ondark .a-btn.line { color: var(--dark-text); border-color: var(--dark-text); }
/* 17 어두운 바탕 + 카드 3장 */
${S(17)} { text-align: center; }
${S(17)} .hb17-copy { max-width: 760px; margin: 0 auto; }
${S(17)} .hb17-copy .a-text { margin-left: auto; margin-right: auto; color: var(--muted); }
${S(17)} .hb17-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; max-width: 920px; margin: 40px auto 0; }
${S(17)} .hb17-card { padding: 28px 22px; background: var(--surface); border: 1px solid var(--line); border-top: 3px solid var(--brand); border-radius: var(--radius); }
${S(17)} .hb17-ic { display: block; font-size: 28px; margin-bottom: 10px; }
${S(17)} .hb17-card h3 { margin: 0 0 6px; color: var(--text); }
${S(17)} .hb17-card p { margin: 0; color: var(--muted); font-size: .92rem; line-height: 1.6; }
${S(17)} .hb17-btns { justify-content: center; margin-top: 36px; }
/* 18 페이지 머리 띠 */
${S(18)} { position: relative; background: var(--brand-soft); padding-top: 56px; padding-bottom: 56px; }
${S(18)}.hb-has-img { background: linear-gradient(90deg, color-mix(in srgb, var(--surface) 94%, transparent) 0%, color-mix(in srgb, var(--surface) 80%, transparent) 50%, color-mix(in srgb, var(--surface) 35%, transparent) 100%), var(--hb-img) center / cover; }
${S(18)} .hb18-in { max-width: 640px; }
${S(18)} .hb18-crumb { display: flex; gap: 8px; margin-bottom: 28px; font-size: .85rem; color: var(--muted); }
${S(18)} .a-title { font-size: var(--h-sec); margin-bottom: .3em; }
${S(18)} .a-text { color: var(--muted); font-size: 1.02rem; margin: 0; }
/* 19 배너 + 아래 탭 띠 */
${S(19)} .hb19-stage { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(28px, 4vw, 56px); align-items: center; padding: clamp(28px, 4vw, 48px); background: var(--brand-soft); border-radius: var(--radius) var(--radius) 0 0; }
${S(19)} .hb19-stage.no-img { grid-template-columns: 1fr; }
${S(19)} .hb19-fig { margin: 0; min-width: 0; }
${S(19)} .hb19-img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius); }
${S(19)} .hb19-tabs { display: flex; background: var(--brand); border-radius: 0 0 var(--radius) var(--radius); overflow: hidden; }
${S(19)} .hb19-tabs a { flex: 1 1 0; min-width: 0; display: flex; align-items: center; justify-content: center; min-height: 56px; padding: 8px 12px; color: var(--brand-contrast); text-decoration: none; font-weight: 600; font-size: .95rem; text-align: center; opacity: .78; border-left: 1px solid color-mix(in srgb, var(--brand-contrast) 18%, transparent); }
${S(19)} .hb19-tabs a:first-child { border-left: 0; }
${S(19)} .hb19-tabs a.on, ${S(19)} .hb19-tabs a:hover { opacity: 1; background: color-mix(in srgb, var(--brand-contrast) 14%, transparent); }
/* 20 가운데 카드 + 양옆 살짝 */
${S(20)} { overflow: hidden; }
${S(20)} .hb20-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2.2fr) minmax(0, 1fr); gap: 20px; align-items: center; }
${S(20)} .hb20-main { grid-column: 2; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: stretch; background: var(--surface); border-radius: var(--radius); overflow: hidden; box-shadow: var(--shadow-hover); }
${S(20)} .hb20-main:only-child, ${S(20)} .hb20-main:has(+ .hb20-side):first-child { grid-column: 1 / -1; }
${S(20)} .hb20-main .hb-copy { padding: clamp(24px, 3vw, 40px); align-self: center; }
${S(20)} .hb20-main .a-title { font-size: clamp(26px, 2.6vw, 38px); }
${S(20)} .hb20-main .a-text { font-size: 1rem; color: var(--muted); }
${S(20)} .hb20-main:not(:has(.hb20-img)) { grid-template-columns: 1fr; }
${S(20)} .hb20-img { display: block; width: 100%; height: 100%; min-height: 320px; object-fit: cover; }
${S(20)} .hb20-side { position: relative; height: 300px; border-radius: var(--radius); overflow: hidden; background: var(--brand-soft); opacity: .55; }
${S(20)} .hb20-side.l { grid-column: 1; grid-row: 1; }
${S(20)} .hb20-side.r { grid-column: 3; grid-row: 1; }
${S(20)} .hb20-simg { width: 100%; height: 100%; object-fit: cover; display: block; }
${S(20)} .hb20-side span { position: absolute; left: 16px; right: 16px; bottom: 16px; font-weight: 700; color: var(--text); }
${S(20)} .hb20-side:has(img) span { color: var(--dark-text); text-shadow: 0 1px 4px color-mix(in srgb, var(--dark-bg) 70%, transparent); }
/* 21 사진 카드 가로 줄 */
${S(21)} .hb21-copy { text-align: center; max-width: 720px; margin: 0 auto 36px; }
${S(21)} .hb21-copy .a-title { letter-spacing: .04em; }
${S(21)} .hb21-copy .a-text { margin-left: auto; margin-right: auto; color: var(--muted); }
${S(21)} .hb21-row { display: grid; grid-template-columns: repeat(var(--hb21-n), minmax(0, 1fr)); gap: 14px; }
${S(21)} .hb21-card { display: flex; flex-direction: column; align-items: center; gap: 10px; padding-bottom: 18px; background: var(--bg-alt, var(--brand-soft)); border-radius: var(--radius); overflow: hidden; color: var(--text); text-decoration: none; text-align: center; min-width: 0; }
${S(21)} .hb21-img, ${S(21)} .hb21-ph { display: flex; align-items: center; justify-content: center; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; }
${S(21)} .hb21-ph { background: var(--brand-soft); color: var(--brand-text); font-size: 48px; font-weight: 800; }
${S(21)} .hb21-card b { padding: 0 10px; font-size: .98rem; overflow-wrap: anywhere; }
${S(21)} .hb21-more { padding: 3px 12px; border-radius: 99px; background: var(--brand); color: var(--brand-contrast); font-size: .75rem; font-weight: 600; }
${S(21)} .hb21-card:hover .hb21-img { filter: brightness(.95); }
/* 22 사진 전면 + 아래 가운데 글 */
${S(22)} { display: flex; align-items: flex-end; min-height: 560px; text-align: center; background: var(--dark-bg); }
${S(22)}.hb-has-img { background: linear-gradient(0deg, color-mix(in srgb, var(--dark-bg) 82%, transparent) 0%, color-mix(in srgb, var(--dark-bg) 35%, transparent) 45%, transparent 75%), var(--hb-img) center / cover; }
@media (max-width: 720px) { ${S(22)}.hb-has-img { background: linear-gradient(0deg, color-mix(in srgb, var(--dark-bg) 86%, transparent) 0%, color-mix(in srgb, var(--dark-bg) 74%, transparent) 55%, color-mix(in srgb, var(--dark-bg) 62%, transparent) 100%), var(--hb-img) center / cover; } }
${S(22)}.hb-no-img { min-height: 420px; background: linear-gradient(160deg, var(--brand), color-mix(in srgb, var(--brand) 60%, var(--dark-bg))); }
${S(22)} .sec-inner { width: 100%; }
${S(22)} .hb-copy { max-width: 760px; margin: 0 auto; }
${S(22)} .hb-copy .a-text { margin-left: auto; margin-right: auto; opacity: .9; }
${S(22)} .hb-btns { justify-content: center; }
/* 23 배너 + 오른쪽 바로가기 */
${S(23)} .hb23-grid { display: grid; grid-template-columns: minmax(0, 1fr) 220px; gap: 16px; align-items: stretch; }
${S(23)} .hb23-grid.solo { grid-template-columns: 1fr; }
${S(23)} .hb23-banner { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); align-items: center; gap: 24px; padding: clamp(28px, 4vw, 48px); background: linear-gradient(135deg, var(--brand-soft), color-mix(in srgb, var(--brand) 22%, var(--surface))); border-radius: var(--radius); overflow: hidden; }
${S(23)} .hb23-banner.no-img { grid-template-columns: 1fr; }
${S(23)} .hb23-banner .a-title { font-size: clamp(30px, 3.4vw, 48px); }
${S(23)} .hb23-img { display: block; width: 100%; aspect-ratio: 1 / 1; object-fit: cover; border-radius: var(--radius); }
${S(23)} .hb23-quick { display: flex; flex-direction: column; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; }
${S(23)} .hb23-qt { margin: 0; padding: 14px 16px; background: var(--brand); color: var(--brand-contrast); font-weight: 700; font-size: .9rem; }
${S(23)} .hb23-quick a { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 2px; min-height: 64px; padding: 10px 16px; border-top: 1px solid var(--line); color: var(--text); text-decoration: none; min-width: 0; }
${S(23)} .hb23-quick a:first-of-type { border-top: 0; }
${S(23)} .hb23-quick b { font-size: .82rem; color: var(--brand-text); }
${S(23)} .hb23-quick span { font-size: .92rem; font-weight: 600; overflow-wrap: anywhere; }
${S(23)} .hb23-quick a:hover { background: var(--brand-soft); }
/* 24 어두운 띠 + 가운데 제목 */
${S(24)} { padding-top: 72px; padding-bottom: 72px; text-align: center; background: var(--dark-bg); }
${S(24)}.hb-has-img { background: linear-gradient(color-mix(in srgb, var(--dark-bg) 66%, transparent), color-mix(in srgb, var(--dark-bg) 66%, transparent)), var(--hb-img) center / cover; }
${S(24)} .hb-copy { max-width: 720px; margin: 0 auto; }
${S(24)} .a-title { font-size: var(--h-sec); margin-bottom: .3em; }
${S(24)} .a-text { margin-left: auto; margin-right: auto; opacity: .88; font-size: 1rem; }
${S(24)} .hb-btns { justify-content: center; }
/* 25 왼쪽 글 + 사진 격자 */
${S(25)} .hb25-wrap { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 6fr); gap: clamp(28px, 4vw, 64px); align-items: center; }
${S(25)} .hb25-wrap.solo { grid-template-columns: 1fr; }
${S(25)} .hb25-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
${S(25)} .hb25-grid.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
${S(25)} .hb25-tile { position: relative; margin: 0; aspect-ratio: 1 / 1; border-radius: calc(var(--radius) * .6); overflow: hidden; min-width: 0; }
${S(25)} .hb25-img { width: 100%; height: 100%; object-fit: cover; display: block; }
${S(25)} .hb25-tile figcaption { position: absolute; left: 0; right: 0; bottom: 0; padding: 18px 10px 8px; font-size: .8rem; color: var(--dark-text); background: linear-gradient(0deg, color-mix(in srgb, var(--dark-bg) 75%, transparent), transparent); }
${S(25)} .hb25-tile.no-img { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 12px; background: var(--brand-soft); color: var(--text); text-align: center; }
${S(25)} .hb25-tile.no-img span { font-size: 28px; }
/* 26 사진 콜라주 + 아래 글 */
${S(26)} { background: var(--tone-cream, var(--brand-soft)); overflow: hidden; }
${S(26)} .hb26-collage { display: grid; gap: 12px; margin-bottom: 40px; }
${S(26)} .hb26-row { display: flex; gap: 12px; height: 200px; }
${S(26)} .hb26-row.r0 { margin-right: 12%; }
${S(26)} .hb26-row.r1 { margin-left: 12%; }
${S(26)} .hb26-img { display: block; height: 100%; min-width: 0; object-fit: cover; border-radius: calc(var(--radius) * .6); flex: 1 1 0; }
${S(26)} .hb26-img.w1 { flex-grow: 1.6; }
${S(26)} .hb26-img.w2 { flex-grow: 1.2; }
${S(26)} .hb-copy .a-title { font-size: var(--h-sec); }
${S(26)} .hb-copy .a-text { color: var(--muted); }
/* 27 공지 목록 + 배너 카드 */
${S(27)} .hb27-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px; align-items: stretch; }
${S(27)} .hb27-grid.solo { grid-template-columns: 1fr; }
${S(27)} .hb27-list { padding: 28px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); }
${S(27)} .hb27-list h3 { margin: 0 0 14px; padding-bottom: 12px; border-bottom: 2px solid var(--brand); color: var(--brand-text); }
${S(27)} .hb27-list ul { list-style: none; margin: 0; padding: 0; }
${S(27)} .hb27-list li { display: flex; justify-content: space-between; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--line); font-size: .95rem; }
${S(27)} .hb27-t { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
${S(27)} .hb27-list time { flex: none; color: var(--muted); font-size: .85rem; }
${S(27)} .hb27-card { position: relative; display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); align-items: end; gap: 16px; padding: 32px; background: var(--brand); color: var(--brand-contrast); border-radius: var(--radius); overflow: hidden;
  --text: var(--brand-contrast); --muted: var(--brand-contrast); --brand-text: var(--brand-contrast); }
${S(27)} .hb27-card.no-img { grid-template-columns: 1fr; }
${S(27)} .hb27-card .a-title { font-size: clamp(26px, 2.6vw, 36px); color: var(--brand-contrast); }
${S(27)} .hb27-card .a-text { color: var(--brand-contrast); opacity: .88; font-size: 1rem; }
${S(27)} .hb27-card .a-btn.fill { background: var(--brand-contrast); color: var(--brand); border-color: var(--brand-contrast); }
${S(27)} .hb27-card .a-btn.line { color: var(--brand-contrast); border-color: var(--brand-contrast); }
${S(27)} .hb27-img { display: block; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; border-radius: calc(var(--radius) * .7); }
/* 28 색 바탕 두 칸 + 넓은 버튼 */
${S(28)} .hb28-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(28px, 5vw, 72px); align-items: center; }
${S(28)} .hb28-grid.solo { grid-template-columns: 1fr; }
${S(28)} .a-text { opacity: .9; }
${S(28)} .hb28-wide { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; max-width: 480px; min-height: 64px; margin-top: 32px; padding: 0 28px; border-radius: var(--btn-radius); background: var(--brand); color: var(--brand-contrast); font-weight: 800; font-size: 1.1rem; text-decoration: none; box-shadow: var(--shadow); }
${S(28)} .hb28-wide:hover { filter: brightness(.95); }
${S(28)} .hb28-fig { margin: 0; min-width: 0; }
${S(28)} .hb28-img { display: block; width: 100%; aspect-ratio: 5 / 4; object-fit: cover; border-radius: var(--radius); }
/* 29 어두운 카드 4장 줄 */
${S(29)} .hb29-head { margin-bottom: 32px; }
${S(29)} .hb29-head .a-title { font-size: var(--h-sec); }
${S(29)} .hb29-head .a-text { color: var(--muted); }
${S(29)} .hb29-row { display: grid; grid-template-columns: repeat(var(--hb29-n), minmax(0, 1fr)); gap: 16px; }
${S(29)} .hb29-card { position: relative; display: flex; flex-direction: column; gap: 10px; min-height: 300px; padding: 28px 24px; border-radius: var(--radius); background: linear-gradient(160deg, var(--dark-bg), color-mix(in srgb, var(--dark-bg) 70%, var(--brand))); color: var(--dark-text); text-decoration: none; overflow: hidden; min-width: 0; transition: transform .2s ease; }
${S(29)} .hb29-card:hover { transform: translateY(-3px); }
${S(29)} .hb29-tag { align-self: flex-start; padding: 3px 10px; border-radius: 99px; background: color-mix(in srgb, var(--dark-text) 14%, transparent); font-size: .78rem; font-weight: 600; }
${S(29)} .hb29-card h3 { margin: 6px 0 0; font-size: clamp(22px, 2vw, 28px); color: var(--dark-text); overflow-wrap: anywhere; }
${S(29)} .hb29-card p { margin: 0; color: var(--dark-muted); font-size: .92rem; line-height: 1.6; }
${S(29)} .hb29-go { margin-top: auto; font-size: .88rem; font-weight: 600; color: var(--dark-ink); }
${S(29)} .hb29-no { position: absolute; right: 16px; bottom: 4px; font-size: 64px; font-weight: 800; line-height: 1; color: var(--dark-text); opacity: .08; }
/* 30 큰 사진 + 오른쪽 목록 */
${S(30)} .hb30-grid { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 20px; align-items: stretch; }
${S(30)} .hb30-grid.solo { grid-template-columns: 1fr; }
${S(30)} .hb30-big { position: relative; display: flex; align-items: flex-end; min-height: 440px; border-radius: var(--radius); overflow: hidden; background: var(--dark-bg); }
${S(30)} .hb30-big.no-img { background: linear-gradient(160deg, var(--brand), color-mix(in srgb, var(--brand) 55%, var(--dark-bg))); }
${S(30)} .hb30-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
${S(30)} .hb30-big::after { content: ''; position: absolute; inset: 0; background: linear-gradient(0deg, color-mix(in srgb, var(--dark-bg) 82%, transparent), transparent 65%); pointer-events: none; }
${S(30)} .hb30-big .hb-copy { position: relative; z-index: 1; padding: clamp(24px, 3vw, 40px); }
${S(30)} .hb30-big .a-title { font-size: clamp(28px, 3vw, 44px); }
${S(30)} .hb30-big .a-text { font-size: 1rem; opacity: .9; }
${S(30)} .hb30-list { display: flex; flex-direction: column; gap: 12px; }
${S(30)} .hb30-list h3 { margin: 0 0 4px; font-size: var(--h-card); }
${S(30)} .hb30-item { flex: 1; display: flex; gap: 14px; align-items: center; padding: 14px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); min-width: 0; }
${S(30)} .hb30-th { flex: none; width: 92px; height: 92px; object-fit: cover; border-radius: calc(var(--radius) * .6); }
${S(30)} .hb30-th.ph-n { display: flex; align-items: center; justify-content: center; background: var(--brand-soft); color: var(--brand-text); font-size: 28px; font-weight: 800; }
${S(30)} .hb30-item p { margin: 0; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
${S(30)} .hb30-item b { font-size: .98rem; line-height: 1.5; overflow-wrap: anywhere; }
${S(30)} .hb30-item span { font-size: .85rem; color: var(--muted); }
/* 31 가운데 제목 + 탭 + 카드 */
${S(31)} .hb31-copy { text-align: center; max-width: 720px; margin: 0 auto; }
${S(31)} .hb31-copy .a-title { font-size: var(--h-sec); }
${S(31)} .hb31-copy .a-text { margin-left: auto; margin-right: auto; color: var(--muted); font-size: 1rem; }
${S(31)} .hb31-tabs { display: flex; justify-content: center; flex-wrap: wrap; gap: 4px 28px; margin: 24px 0 28px; border-bottom: 1px solid var(--line); }
${S(31)} .hb31-tabs span { padding: 10px 4px; color: var(--muted); font-weight: 600; border-bottom: 2px solid transparent; margin-bottom: -1px; }
${S(31)} .hb31-tabs span.on { color: var(--brand-text); border-bottom-color: var(--brand); }
${S(31)} .hb31-copy + .hb31-row { margin-top: 32px; }
${S(31)} .hb31-row { display: grid; grid-template-columns: repeat(var(--hb31-n), minmax(0, 1fr)); gap: 14px; }
${S(31)} .hb31-card { display: flex; flex-direction: column; gap: 8px; min-height: 180px; padding: 22px 20px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); color: var(--text); text-decoration: none; box-shadow: var(--shadow); min-width: 0; transition: border-color .2s ease; }
${S(31)} .hb31-card:hover { border-color: var(--brand); }
${S(31)} .hb31-step { align-self: flex-start; padding: 2px 10px; border-radius: 99px; background: var(--brand-soft); color: var(--brand-text); font-size: .75rem; font-weight: 700; letter-spacing: .04em; }
${S(31)} .hb31-card h3 { margin: 4px 0 0; overflow-wrap: anywhere; }
${S(31)} .hb31-card p { margin: 0; color: var(--muted); font-size: .9rem; }
${S(31)} .hb31-btns { justify-content: center; margin-top: 32px; }
@media (max-width: 720px) {
  ${S(17)} .hb17-cards { grid-template-columns: 1fr; margin-top: 28px; }
  ${S(18)} { padding-top: 36px; padding-bottom: 36px; }
  ${S(18)}.hb-has-img { background: linear-gradient(color-mix(in srgb, var(--surface) 86%, transparent), color-mix(in srgb, var(--surface) 86%, transparent)), var(--hb-img) center / cover; }
  ${S(18)} .hb18-crumb { margin-bottom: 18px; }
  ${S(19)} .hb19-stage { grid-template-columns: 1fr; padding: 24px 20px; }
  ${S(19)} .hb19-fig { order: -1; }
  ${S(19)} .hb19-tabs { flex-wrap: wrap; }
  ${S(19)} .hb19-tabs a { flex: 1 1 50%; min-height: 48px; border-left: 0; border-top: 1px solid color-mix(in srgb, var(--brand-contrast) 18%, transparent); font-size: .88rem; }
  ${S(20)} .hb20-row { grid-template-columns: 1fr; }
  ${S(20)} .hb20-side { display: none; }
  ${S(20)} .hb20-main { grid-column: 1; grid-template-columns: 1fr; }
  ${S(20)} .hb20-img { min-height: 0; aspect-ratio: 4 / 3; }
  ${S(21)} .hb21-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  ${S(21)} .hb21-card:nth-child(5) { display: none; }
  ${S(22)} { min-height: 460px; }
  ${S(23)} .hb23-grid, ${S(23)} .hb23-banner { grid-template-columns: 1fr; }
  ${S(23)} .hb23-img { aspect-ratio: 16 / 10; }
  ${S(23)} .hb23-quick { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  ${S(23)} .hb23-qt { grid-column: 1 / -1; }
  ${S(23)} .hb23-quick a, ${S(23)} .hb23-quick a:first-of-type { border-top: 1px solid var(--line); }
  ${S(23)} .hb23-quick a:nth-of-type(even) { border-left: 1px solid var(--line); }
  ${S(24)} { padding-top: 48px; padding-bottom: 48px; }
  ${S(25)} .hb25-wrap { grid-template-columns: 1fr; }
  ${S(25)} .hb25-grid { gap: 6px; }
  ${S(25)} .hb25-tile figcaption { display: none; }
  ${S(26)} .hb26-row { height: 110px; gap: 8px; }
  ${S(26)} .hb26-collage { gap: 8px; margin-bottom: 28px; }
  ${S(26)} .hb26-row.r0 { margin-right: 6%; }
  ${S(26)} .hb26-row.r1 { margin-left: 6%; }
  ${S(27)} .hb27-grid { grid-template-columns: 1fr; }
  ${S(27)} .hb27-card { grid-template-columns: 1fr; padding: 24px; }
  ${S(27)} .hb27-img { aspect-ratio: 16 / 10; }
  ${S(27)} .hb27-list { order: 2; padding: 20px; }
  ${S(28)} .hb28-grid { grid-template-columns: 1fr; }
  ${S(28)} .hb28-fig { order: -1; }
  ${S(28)} .hb28-wide { min-height: 56px; padding: 0 20px; font-size: 1rem; }
  ${S(29)} .hb29-row { grid-template-columns: 1fr; }
  ${S(29)} .hb29-card { min-height: 0; }
  ${S(30)} .hb30-grid { grid-template-columns: 1fr; }
  ${S(30)} .hb30-big { min-height: 380px; }
  ${S(30)} .hb30-th { width: 72px; height: 72px; }
  ${S(31)} .hb31-row { grid-template-columns: 1fr; }
  ${S(31)} .hb31-card { min-height: 0; }
  ${S(31)} .hb31-tabs { gap: 4px 16px; }
}`;

export default {
  blocks: [],
  shapes: [
    {
      type: '메인배너',
      variants: [
        { id: 17, name: '어두운 바탕 + 카드 3장', 묶음: '어두운 바탕', usage: 38, source: ('shots/0f6a1a1cd4da/p0_s02.jpg'), html: hero17 },
        { id: 18, name: '페이지 머리 띠(경로)', 묶음: '띠 배너', usage: 35, source: ('shots/9dd0b4b3d037/p1_s00.jpg'), html: hero18 },
        { id: 19, name: '배너 + 아래 탭 띠', 묶음: '띠 배너', usage: 26, source: ('shots/1ce993780bef/p0_s02.jpg'), html: hero19 },
        { id: 20, name: '가운데 카드 + 양옆 살짝', 묶음: '어두운 바탕', usage: 26, source: ('shots/5e37f4214036/p0_s00.jpg'), html: hero20 },
        { id: 21, name: '사진 카드 가로 줄', 묶음: '카드 줄', usage: 19, source: ('shots/3de57b517619/p0_s02.jpg'), html: hero21 },
        { id: 22, name: '사진 전면 + 아래 가운데 글', 묶음: '사진 강조', usage: 15, source: ('shots/0ba92a5ae0c6/p2_s01.jpg'), html: hero22 },
        { id: 23, name: '배너 + 오른쪽 빠른 메뉴', 묶음: '좌우 나눔', usage: 3, source: ('shots/4ff8d179d120/p0_s01.jpg'), html: hero23 },
        { id: 24, name: '어두운 띠 + 가운데 제목', 묶음: '어두운 바탕', usage: 10, source: ('shots/ef4a5644700e/p0_s00.jpg'), html: hero24 },
        { id: 25, name: '왼쪽 글 + 사진 격자', 묶음: '사진 강조', usage: 10, source: ('shots/146d66e5bff6/p2_s01.jpg'), html: hero25 },
        { id: 26, name: '사진 콜라주 + 아래 글', 묶음: '사진 강조', usage: 10, source: ('shots/8271c8150768/p0_s03.jpg'), html: hero26 },
        { id: 27, name: '공지 목록 + 배너 카드', 묶음: '좌우 나눔', usage: 6, source: ('shots/4ff8d179d120/p0_s02.jpg'), html: hero27 },
        { id: 28, name: '색 바탕 두 칸 + 넓은 버튼', 묶음: '좌우 나눔', usage: 3, source: ('shots/aa5937a3b32a/p0_s09.jpg'), html: hero28 },
        { id: 29, name: '어두운 카드 4장 줄', 묶음: '카드 줄', usage: 3, source: ('shots/9885c1df4976/p0_s01.jpg'), html: hero29 },
        { id: 30, name: '큰 사진 + 오른쪽 목록', 묶음: '좌우 나눔', usage: 4, source: ('shots/e212ddb22e47/p0_s01.jpg'), html: hero30 },
        { id: 31, name: '가운데 제목 + 탭 + 카드', 묶음: '카드 줄', usage: 3, source: ('shots/3d7da021b323/p0_s03.jpg'), html: hero31 },
      ],
      css: CSS,
    },
  ],
};
