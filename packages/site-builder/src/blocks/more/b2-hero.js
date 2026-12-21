// T-104 모양 늘리기 묶음 (b2-hero). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md.
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// 맡은 것(T-107): 메인배너 반복 군집(brands ≥ 2) 크기순 19~36번째 + 통이미지(글이 그림 안) 반복 4가지 + brands=1 하나.
// 근거: analysis2/variants_r0.12.json, 캡처 경로는 design-assets 기준. 모양(배치·비율)만 참고, 사진·문구는 쓰지 않는다.
// 통이미지형은 그림 안에 글을 굽지 않고 '사진 + 위에 겹친 글'로 만든다.
//
// 군집별 처리 (순위 = 반복 군집 크기순)
//   19 → 32 사진 + 왼쪽 색 면            20 → 33 사진 배경 + 바로가기 알약     21 → 34 큰 사진 + 재생 버튼
//   22 → 35 낮은 사진 띠 + 색 기둥       23 건너뜀(강사 사진 목록: 강사소개 블록 몫)
//   24 → 36 리본 라벨 + 아주 큰 제목     25 → 37 세로 포스터 카드 줄           26 → 38 색 카드 두 장
//   27·28 건너뜀(사진 위 팝업 창: 팝업 블록 몫)   29 → 39 어두운 상자 + 튀어나온 사진, 40 큰 흐린 글자 + 사진
//   30 건너뜀(약도·길 안내: 지도 블록 몫)  31 건너뜀(영상 팝업 + 바로가기 칸: 팝업·영상 몫)
//   32 건너뜀(어두운 큰 사진 + 작은 글 = 기존 1번)
//   33 → 41 사진 + 전화·카톡 버튼        34 → 42 어두운 바탕 큰 두 줄           35 → 43 어두운 영상 배너
//   36 → 44 큰 띠 + 옆 작은 카드
//   통이미지 1 → 45 큰 글 띠 + 작은 주석, 2 → 46 큰 글 + 넓은 버튼, 3 → 47 사진 위 인용 카드, 5 → 48 사진 칸 + 아이콘 바로가기
//   brands=1 (메인배너 41번째 군집) → 49 색 바탕 + 아래 사진 + 동그라미
import { esc, safeUrl, isBlank } from '../../util.js';
import { 메인배너 } from '../sections.js';

const list = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (v == null ? '' : String(v));

function addInputs(def, more) {
  for (const [k, d] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = d;
}
addInputs(메인배너, {
  라벨: { label: '제목 위 작은 라벨(선택)', type: 'text' },
  버튼2글자: { label: '둘째 버튼 글자(선택, 테두리 버튼)', type: 'text' },
  버튼2링크: { label: '둘째 버튼 이동할 곳', type: 'link' },
  바로가기: { label: '바로가기 버튼 [{글자, 링크}] (모양 33·48, 비우면 33은 커리큘럼에서)', type: 'list' },
  카드제목: { label: '옆 카드 제목(모양 38·44, 비우면 커리큘럼 첫째)', type: 'text' },
  카드라벨: { label: '옆 카드 위 작은 라벨(모양 38·44, 선택)', type: 'text' },
  카드글: { label: '옆 카드 설명(모양 38·44)', type: 'text' },
  강조단어: { label: '제목에서 강조색으로 칠할 낱말 (모양 46)', type: 'text' },
  큰글자: { label: '배경에 크게 흐리게 깔 글자(모양 40·43, 비우면 학원 이름)', type: 'text' },
  주석: { label: '맨 아래 작은 주석 한 줄(모양 45, 선택)', type: 'text' },
  배지: { label: '동그라미 배지 글(모양 49, 비우면 "처음 오셨나요?")', type: 'text' },
});

// ───────── 공용 조각 ─────────
const SRC = (p) => p; // 근거 경로는 design-assets 기준
const photos = (v) => (Array.isArray(v) ? v : isBlank(v) ? [] : [v])
  .map((p) => (typeof p === 'string' ? p : p?.그림 ?? '')).filter((p) => !isBlank(p));
const altOf = (c) => str(c.props.제목).replace(/\*/g, '');
const img = (src, alt, cls) => `<img class="${cls}" src="${esc(safeUrl(src))}" alt="${esc(alt)}" loading="eager">`;
/** 칸 안 배경 사진(장식, 모양 48 칸). 없으면 빈 문자열 */
const bgImg = (src, cls) => (isBlank(src) ? '' : `<img class="${cls}" src="${esc(safeUrl(src))}" alt="" aria-hidden="true" loading="eager">`);
/** 섹션 바탕 사진: <section style="--bx-img:url(…)"> (글 묶음 애니메이션의 transform 에 갇히지 않게 섹션에 직접 깐다) */
const bgAttr = (src) => (isBlank(src) ? '' : ` style="--bx-img:url('${esc(safeUrl(src))}')"`);
const bgWrap = (c, inner, src, extra = '') => c.wrap(inner, ['bx-photo', src ? '' : 'no-img', extra].filter(Boolean).join(' '), bgAttr(src));
const label = (s, cls = 'bx-label') => (isBlank(s) ? '' : `<p class="${cls}">${esc(s)}</p>`);
const title = (c) => (isBlank(c.props.제목) ? '' : c.atom('제목', 1, { 글: c.props.제목 }));
const body = (c) => (isBlank(c.props.본문) ? '' : c.atom('본문', 1, { 글: c.props.본문 }));
const btn1 = (c) => (isBlank(c.props.버튼글자) ? '' : c.atom('버튼', 1, { 글자: c.props.버튼글자, 링크: c.props.버튼링크 || '#consult' }));
const btn2 = (c) => (isBlank(c.props.버튼2글자) ? '' : c.atom('버튼', 2, { 글자: c.props.버튼2글자, 링크: c.props.버튼2링크 || '#' }));
const btns = (c, extra = '') => { const h = btn1(c) + btn2(c) + extra; return h ? `<div class="bx-btns">${h}</div>` : ''; };
const copy = (c, cls = '', opt = {}) => `<div class="hero-copy bx-copy${cls ? ' ' + cls : ''}">${opt.noLabel ? '' : label(c.props.라벨)}${title(c)}${opt.noBody ? '' : body(c)}${opt.noBtn ? '' : btns(c)}</div>`;
const courses = (c) => list(c.academy.커리큘럼).filter((x) => !isBlank(x?.제목));
const quickOf = (c) => list(c.props.바로가기).map((q) => (typeof q === 'string' ? { 글자: q } : q ?? {})).filter((q) => !isBlank(q.글자));
const firstVideo = (c) => { const v = list(c.academy.영상)[0]; return typeof v === 'string' ? v : v?.주소 ?? ''; };
const bigWord = (c) => (isBlank(c.props.큰글자) ? str(c.academy.이름) : str(c.props.큰글자));
const play = (href, text = '영상 보기') => `<a class="bx-play" href="${esc(safeUrl(href))}" target="_blank" rel="noopener"><span class="bx-play-i" aria-hidden="true"></span><span class="bx-play-t">${esc(text)}</span></a>`;

// ───────── 32: 사진 + 왼쪽 색 면 (색 면 안 글은 오른쪽 정렬) ─────────
const h32 = (c) => {
  const src = photos(c.props.사진)[0];
  return bgWrap(c, `<div class="b32-panel">${copy(c, 'bx-onbrand')}</div>`, src);
};

// ───────── 33: 사진 배경 + 가운데 제목 + 바로가기 알약 ─────────
const h33 = (c) => {
  const src = photos(c.props.사진)[0];
  const own = quickOf(c);
  const qs = (own.length ? own : courses(c).map((x) => ({ 글자: x.제목, 링크: '#curriculum' }))).slice(0, 8);
  const pills = qs.length ? `<nav class="b33-pills" aria-label="바로가기">${qs.map((q) => `<a href="${esc(safeUrl(q.링크 || '#'))}">${esc(q.글자)}</a>`).join('')}</nav>` : '';
  return bgWrap(c, `<div class="bx-dark b33-in">${copy(c)}${pills}</div>`, src);
};

// ───────── 34: 둥근 큰 사진 + 재생 버튼, 아래 글 두 칸 ─────────
const h34 = (c) => {
  const src = photos(c.props.사진)[0];
  const v = firstVideo(c);
  const fig = isBlank(src) ? '' : `<figure class="b34-fig">${img(src, altOf(c), 'b34-img')}${isBlank(v) ? '' : play(v)}</figure>`;
  const right = body(c) + btns(c);
  return c.wrap(`${fig}<div class="b34-row${right ? '' : ' solo'}"><div class="hero-copy bx-copy">${label(c.props.라벨)}${title(c)}</div>${right ? `<div class="b34-side">${right}</div>` : ''}</div>`);
};

// ───────── 35: 낮은 사진 띠 + 왼쪽 색 기둥(제목) ─────────
const h35 = (c) => {
  const src = photos(c.props.사진)[0];
  return c.wrap(`<div class="b35-band"><div class="b35-col">${copy(c, 'bx-onbrand', { noBody: true, noBtn: true })}</div>${isBlank(src) ? '' : `<div class="b35-pic">${img(src, altOf(c), 'b35-img')}</div>`}</div>${body(c) || btns(c) ? `<div class="b35-under">${body(c)}${btns(c)}</div>` : ''}`);
};

// ───────── 36: 리본 라벨 + 아주 큰 제목 (연한 바탕, 가운데) ─────────
const h36 = (c) => {
  const p = c.props;
  const ribbon = isBlank(p.라벨) ? '' : `<p class="b36-ribbon">${esc(p.라벨)}</p>`;
  return c.wrap(`<span class="b36-hex" aria-hidden="true"></span><div class="hero-copy bx-copy">${ribbon}${title(c)}${isBlank(p.본문) ? '' : `<div class="b36-line">${body(c)}</div>`}${btns(c)}</div>`);
};

// ───────── 37: 세로 포스터 카드 줄 (첫 장 = 배너 글, 나머지 = 커리큘럼) ─────────
const h37 = (c) => {
  const first = `<article class="b37-card b37-main bx-onbrand">${copy(c, '', { noBody: false })}</article>`;
  const more = courses(c).slice(0, 3).map((x) => `<article class="b37-card bx-dark">${isBlank(x.대상) ? '' : `<p class="b37-tag">${esc(x.대상)}</p>`}<h3 class="b37-t">${esc(x.제목)}</h3>${isBlank(x.글) ? '' : `<p class="b37-d">${esc(x.글)}</p>`}<a class="b37-more" href="#curriculum">자세히 보기<span aria-hidden="true">→</span></a></article>`).join('');
  return c.wrap(`<div class="b37-row" style="--b37-n:${1 + Math.min(3, courses(c).length)}">${first}${more}</div>`);
};

// ───────── 38: 색 카드 두 장 (어두운 카드 + 연한 대표색 카드) ─────────
const sideCard = (c) => {
  const p = c.props;
  const cs = courses(c)[0] ?? {};
  const t = isBlank(p.카드제목) ? str(cs.제목) : p.카드제목;
  const d = isBlank(p.카드글) ? str(isBlank(p.카드제목) ? cs.글 : '') : p.카드글;
  const lab = isBlank(p.카드라벨) ? str(isBlank(p.카드제목) ? cs.대상 : '') : p.카드라벨;
  return isBlank(t) ? null : { t, d, lab };
};
const h38 = (c) => {
  const s = sideCard(c);
  const right = s ? `<aside class="b38-card b38-soft">${label(s.lab)}<h2 class="b38-t">${esc(s.t)}</h2>${isBlank(s.d) ? '' : `<p class="b38-d">${esc(s.d)}</p>`}${isBlank(c.props.버튼2글자) ? '' : `<div class="bx-btns">${btn2(c)}</div>`}</aside>` : '';
  const leftCopy = `<div class="hero-copy bx-copy">${label(c.props.라벨)}${title(c)}${body(c)}${btn1(c) ? `<div class="bx-btns">${btn1(c)}</div>` : ''}</div>`;
  return c.wrap(`<div class="b38-grid${right ? '' : ' solo'}"><div class="b38-card b38-dark bx-dark"><span class="b38-ring" aria-hidden="true"></span>${leftCopy}</div>${right}</div>`);
};

// ───────── 39: 어두운 상자 + 튀어나온 사진 ─────────
const h39 = (c) => {
  const src = photos(c.props.사진)[0];
  return c.wrap(`<div class="b39-stage${src ? '' : ' no-img'}"><div class="b39-box bx-dark">${copy(c)}</div>${isBlank(src) ? '' : `<figure class="b39-fig">${img(src, altOf(c), 'b39-img')}</figure>`}</div>`);
};

// ───────── 40: 큰 흐린 글자 + 사진 (왼쪽 사진, 오른쪽 띠 제목 + 연도 목록) ─────────
const h40 = (c) => {
  const src = photos(c.props.사진)[0];
  const rows = list(c.academy.실적).filter((x) => !isBlank(x?.제목)).slice(0, 3)
    .map((x) => `<li><b>${esc(x.숫자 ?? x.연도 ?? '')}</b><span>${esc(x.제목)}</span></li>`).join('');
  const word = bigWord(c);
  return c.wrap(`<div class="b40-box${src ? '' : ' no-img'}">${isBlank(word) ? '' : `<span class="b40-word" aria-hidden="true">${esc(word)}</span>`}${isBlank(src) ? '' : `<figure class="b40-fig">${img(src, altOf(c), 'b40-img')}</figure>`}<div class="hero-copy bx-copy b40-copy">${label(c.props.라벨)}${title(c)}${rows ? `<ul class="b40-list">${rows}</ul>` : ''}${body(c)}${btns(c)}</div></div>`);
};

// ───────── 41: 사진 가운데 + 전화·카톡 버튼 ─────────
const h41 = (c) => {
  const src = photos(c.props.사진)[0];
  const a = c.academy;
  const tel = isBlank(a.전화) ? '' : `<a class="a-btn fill b41-tel" href="tel:${esc(str(a.전화).replace(/[^0-9+]/g, ''))}"><span aria-hidden="true">☎</span>바로 전화하기</a>`;
  const kakao = isBlank(a.카카오채널) ? '' : `<a class="a-btn line b41-kakao" href="${esc(safeUrl(a.카카오채널))}" target="_blank" rel="noopener"><span aria-hidden="true">💬</span>카카오톡 문의</a>`;
  const actions = tel || kakao ? `<div class="bx-btns">${tel}${kakao}</div>` : btns(c);
  return bgWrap(c, `<div class="hero-copy bx-copy bx-dark">${label(c.props.라벨)}${title(c)}${body(c)}${actions}</div>`, src);
};

// ───────── 42: 어두운 바탕 큰 두 줄 (가운데, 높게) ─────────
const h42 = (c) => c.wrap(`<div class="hero-copy bx-copy bx-dark">${label(c.props.라벨)}${title(c)}${body(c)}${btns(c)}</div>`);

// ───────── 43: 어두운 영상 배너 (흐린 사진 + 큰 흐린 글자 + 재생 버튼) ─────────
const h43 = (c) => {
  const src = photos(c.props.사진)[0];
  const v = firstVideo(c);
  const word = bigWord(c);
  return bgWrap(c, `${isBlank(word) ? '' : `<span class="b43-word" aria-hidden="true">${esc(word)}</span>`}<div class="b43-in bx-dark">${copy(c)}${isBlank(v) ? '' : play(v)}</div>`, src);
};

// ───────── 44: 큰 띠 + 옆 작은 카드 ─────────
const h44 = (c) => {
  const p = c.props;
  const s = sideCard(c);
  const stat = list(c.academy.실적).find((x) => !isBlank(x?.숫자) && !isBlank(x?.제목));
  const pill = isBlank(p.라벨) ? '' : `<p class="b44-pill">${esc(p.라벨)}</p>`;
  const statBox = stat ? `<div class="b44-stat"><b>${esc(stat.숫자)}</b><span>${esc(stat.제목)}</span></div>` : '';
  const src = photos(p.사진)[1] ?? photos(p.사진)[0];
  const right = s ? `<aside class="b44-side">${label(s.lab)}<h2 class="b44-t">${esc(s.t)}</h2>${isBlank(s.d) ? '' : `<p class="b44-d">${esc(s.d)}</p>`}${isBlank(src) ? '' : img(src, '', 'b44-img')}</aside>` : '';
  return c.wrap(`<div class="b44-grid${right ? '' : ' solo'}"><div class="b44-main bx-dark"><div class="hero-copy bx-copy">${pill}${title(c)}${body(c)}${btns(c)}</div>${statBox}</div>${right}</div>`);
};

// ───────── 45 (통이미지 1): 큰 글 띠 + 작은 주석 ─────────
const h45 = (c) => {
  const src = photos(c.props.사진)[0];
  const note = isBlank(c.props.주석) ? '' : `<p class="b45-note">${esc(c.props.주석)}</p>`;
  return bgWrap(c, `<div class="hero-copy bx-copy bx-dark">${label(c.props.라벨, 'b45-lead')}${title(c)}${body(c)}${btns(c)}${note}</div>`, src);
};

// ───────── 46 (통이미지 2): 큰 글 + 넓은 버튼 (대표색 덮은 사진) ─────────
const markWord = (html, word) => (isBlank(word) ? html : html.split(esc(word)).join(`<em>${esc(word)}</em>`));
const h46 = (c) => {
  const p = c.props;
  const src = photos(p.사진)[0];
  const t = isBlank(p.제목) ? '' : markWord(c.atom('제목', 1, { 글: p.제목 }), p.강조단어);
  const wide = isBlank(p.버튼글자) ? '' : `<a class="b46-wide" href="${esc(safeUrl(p.버튼링크 || '#consult'))}">${esc(p.버튼글자)}<span aria-hidden="true">›</span></a>`;
  return bgWrap(c, `<div class="hero-copy bx-copy bx-onbrand">${label(p.라벨)}${t}${body(c)}${wide}</div>`, src);
};

// ───────── 47 (통이미지 3): 사진 위 인용 카드 ─────────
const h47 = (c) => {
  const p = c.props;
  const src = photos(p.사진)[0];
  const rv = list(c.academy.후기)[0];
  const who = rv && !isBlank(rv.이름) ? `<p class="b47-who">- ${esc(rv.이름)} -</p>` : '';
  return bgWrap(c, `<figure class="b47-card">${label(p.라벨, 'b47-head')}${isBlank(p.제목) ? '' : `<blockquote class="b47-q">${title(c)}</blockquote>`}${body(c)}${who}${btns(c)}</figure>`, src);
};

// ───────── 48 (통이미지 5): 사진 칸(글 겹침) + 오른쪽 동그라미 바로가기 ─────────
const QUICK_ICON = ['◎', '▦', '✎', '◷', '⌂', '☎'];
const h48 = (c) => {
  const pics = photos(c.props.사진);
  const items = courses(c).slice(0, 3);
  const tile = (inner, i, extra = '') => `<div class="b48-tile${extra}">${bgImg(pics[i], 'b48-bg')}<div class="b48-tx">${inner}</div></div>`;
  const tiles = [tile(`${label(c.props.라벨)}${title(c)}${btns(c)}`, 0, ' b48-main bx-dark'),
    ...items.map((x, i) => tile(`${isBlank(x.대상) ? '' : `<p class="b48-tag">${esc(x.대상)}</p>`}<h3>${esc(x.제목)}</h3>${isBlank(x.글) ? '' : `<p>${esc(x.글)}</p>`}`, i + 1, ' bx-dark'))].join('');
  const qs = quickOf(c).slice(0, 6);
  const quick = qs.length ? `<nav class="b48-quick" aria-label="바로가기">${qs.map((q, i) => `<a href="${esc(safeUrl(q.링크 || '#'))}"><span class="b48-ic" aria-hidden="true">${QUICK_ICON[i % QUICK_ICON.length]}</span>${esc(q.글자)}</a>`).join('')}</nav>` : '';
  return c.wrap(`<div class="b48-grid${quick ? '' : ' no-quick'}"><div class="b48-tiles" style="--b48-n:${1 + items.length}">${tiles}</div>${quick}</div>`);
};

// ───────── 49 (brands=1): 색 바탕 + 아래 사진 + 동그라미 배지 ─────────
const h49 = (c) => {
  const p = c.props;
  const src = photos(p.사진)[0];
  const badge = `<a class="b49-badge" href="${esc(safeUrl(p.버튼링크 || '#consult'))}"><span aria-hidden="true">🔔</span>${esc(isBlank(p.배지) ? '처음 오셨나요?' : p.배지)}</a>`;
  return c.wrap(`<div class="hero-copy bx-copy bx-onbrand">${label(p.라벨)}${title(c)}${body(c)}${btns(c)}</div><div class="b49-stage">${isBlank(src) ? '' : `<figure class="b49-fig">${img(src, altOf(c), 'b49-img')}</figure>`}${badge}</div>`);
};

// ───────── CSS (색·글꼴·모서리는 변수만) ─────────
const CSS = `/* B2 공용: 라벨·버튼 줄·배경 사진·어두운/대표색 위 글자 */
.sec-hero .bx-label { margin: 0 0 14px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); line-height: 1.4; color: var(--brand-text); }
.sec-hero .bx-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 28px; }
.sec-hero .bx-copy { min-width: 0; overflow-wrap: anywhere; }
.sec-hero .bx-dark { --text: var(--dark-text); --muted: var(--dark-muted); --brand: var(--dark-ink); --brand-contrast: var(--dark-ink-contrast); --brand-text: var(--dark-ink); --accent: var(--dark-accent); color: var(--dark-text); }
.sec-hero .bx-dark .a-title, .sec-hero .bx-dark .a-text { color: var(--dark-text); }
.sec-hero .bx-dark .bx-label { color: var(--dark-accent); }
.sec-hero .bx-dark .a-btn.fill { background: var(--dark-btn); color: var(--dark-btn-text); border-color: var(--dark-btn); }
.sec-hero .bx-dark .a-btn.line { color: var(--dark-text); border-color: color-mix(in srgb, var(--dark-text) 60%, transparent); }
.sec-hero .bx-onbrand { color: var(--brand-contrast); }
.sec-hero .bx-onbrand .a-title, .sec-hero .bx-onbrand .a-text, .sec-hero .bx-onbrand .bx-label { color: var(--brand-contrast); }
.sec-hero .bx-onbrand .a-btn.fill { background: var(--brand-contrast); color: var(--brand); border-color: var(--brand-contrast); }
.sec-hero .bx-onbrand .a-btn.line { color: var(--brand-contrast); border-color: color-mix(in srgb, var(--brand-contrast) 65%, transparent); }
.sec-hero .bx-play { display: inline-flex; align-items: center; gap: 12px; color: var(--dark-text); text-decoration: none; font-weight: 600; }
.sec-hero .bx-play-i { position: relative; flex: none; width: 56px; height: 56px; border-radius: 50%; background: color-mix(in srgb, var(--dark-bg) 55%, transparent); border: 1.5px solid color-mix(in srgb, var(--dark-text) 70%, transparent); }
.sec-hero .bx-play-i::after { content: ''; position: absolute; left: 22px; top: 18px; border-style: solid; border-width: 10px 0 10px 16px; border-color: transparent transparent transparent var(--dark-text); }
.sec-hero .bx-play:hover .bx-play-i { background: color-mix(in srgb, var(--dark-bg) 80%, transparent); }
/* 사진을 섹션 바탕에 깔고 글을 얹는 모양 공통 */
.sec-hero.bx-photo { position: relative; overflow: hidden; isolation: isolate; background-image: var(--bx-img, none); background-size: cover; background-position: center; }

/* 32: 사진 + 왼쪽 색 면 (글 오른쪽 정렬) */
.sec-hero.v32 { padding: 0; min-height: 440px; display: flex; }
.sec-hero.v32 .sec-inner { width: 100%; max-width: none; display: flex; }
.sec-hero.v32 .b32-panel { width: min(46%, 620px); display: flex; align-items: center; justify-content: flex-end; padding: 56px clamp(28px, 4vw, 64px); background: color-mix(in srgb, var(--brand) 88%, transparent); text-align: right; }
.sec-hero.v32 .b32-panel .bx-copy { max-width: 440px; }
.sec-hero.v32 .b32-panel .a-title { position: relative; padding-bottom: 18px; margin-bottom: 18px; }
.sec-hero.v32 .b32-panel .a-title::after { content: ''; position: absolute; right: 0; bottom: 0; width: 44px; height: 2px; background: currentColor; }
.sec-hero.v32 .b32-panel .a-text { margin-left: auto; font-size: 1rem; }
.sec-hero.v32 .bx-btns { justify-content: flex-end; }
.sec-hero.v32.no-img { background: var(--brand-soft); }
@media (max-width: 720px) { .sec-hero.v32 { min-height: 460px; align-items: flex-end; } .sec-hero.v32 .sec-inner { align-items: flex-end; } .sec-hero.v32 .b32-panel { width: 100%; padding: 32px 22px; } }

/* 33: 사진 배경 + 가운데 제목 + 알약 바로가기 */
.sec-hero.v33 { min-height: 400px; display: flex; align-items: center; background-color: var(--dark-bg); }
.sec-hero.v33 .sec-inner { width: 100%; }
.sec-hero.v33::before { content: ''; position: absolute; inset: 0; z-index: -1; background: color-mix(in srgb, var(--dark-bg) 62%, transparent); }
@media (max-width: 720px) { .sec-hero.v33::before { background: color-mix(in srgb, var(--dark-bg) 78%, transparent); } }
.sec-hero.v33 .b33-in { text-align: center; }
.sec-hero.v33 .bx-copy { max-width: 760px; margin: 0 auto; }
.sec-hero.v33 .a-text { margin-left: auto; margin-right: auto; }
.sec-hero.v33 .bx-btns { justify-content: center; }
.sec-hero.v33 .b33-pills { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; max-width: 880px; margin: 32px auto 0; }
.sec-hero.v33 .b33-pills a { display: inline-flex; align-items: center; min-height: 40px; padding: 0 18px; border-radius: 99px; border: 1px solid color-mix(in srgb, var(--dark-text) 55%, transparent); background: color-mix(in srgb, var(--dark-bg) 35%, transparent); color: var(--dark-text); font-size: .92rem; font-weight: 600; text-decoration: none; }
.sec-hero.v33 .b33-pills a:hover { background: var(--dark-text); color: var(--dark-bg); }
@media (max-width: 720px) { .sec-hero.v33 .b33-pills a { min-height: 44px; padding: 0 14px; } }

/* 34: 둥근 큰 사진 + 재생 버튼, 아래 제목 / 본문·버튼 */
.sec-hero.v34 .b34-fig { position: relative; margin: 0 0 clamp(28px, 4vw, 48px); }
.sec-hero.v34 .b34-img { display: block; width: 100%; aspect-ratio: 16 / 7; object-fit: cover; border-radius: calc(var(--radius) * 2); }
.sec-hero.v34 .bx-play { position: absolute; right: clamp(16px, 2.5vw, 32px); bottom: clamp(16px, 2.5vw, 32px); }
.sec-hero.v34 .bx-play-t { padding: 6px 12px; border-radius: 99px; background: color-mix(in srgb, var(--dark-bg) 55%, transparent); font-size: .9rem; }
.sec-hero.v34 .b34-row { display: grid; grid-template-columns: minmax(0, 6fr) minmax(0, 5fr); gap: clamp(24px, 5vw, 72px); align-items: end; }
.sec-hero.v34 .b34-row.solo { grid-template-columns: 1fr; }
.sec-hero.v34 .bx-copy .a-title { margin-bottom: 0; }
.sec-hero.v34 .b34-side .a-text { margin: 0; color: var(--muted); }
.sec-hero.v34 .b34-side .bx-btns { margin-top: 20px; }
@media (max-width: 720px) { .sec-hero.v34 .b34-row { grid-template-columns: 1fr; gap: 16px; } .sec-hero.v34 .b34-img { aspect-ratio: 4 / 3; } .sec-hero.v34 .bx-play-t { display: none; } }

/* 35: 낮은 사진 띠 + 왼쪽 색 기둥 */
.sec-hero.v35 { padding-top: clamp(16px, 3vw, 32px); }
.sec-hero.v35 .b35-band { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 8fr); min-height: 240px; border-radius: var(--radius); overflow: hidden; background: var(--brand-soft); }
.sec-hero.v35 .b35-band:not(:has(.b35-pic)) { grid-template-columns: 1fr; }
.sec-hero.v35 .b35-col { display: flex; align-items: center; padding: 32px clamp(24px, 3vw, 44px); background: var(--brand) repeating-linear-gradient(135deg, transparent 0 10px, color-mix(in srgb, var(--brand-contrast) 10%, transparent) 10px 12px); }
.sec-hero.v35 .b35-col .a-title { margin: 0; font-size: clamp(26px, 3.2vw, 40px); }
.sec-hero.v35 .b35-pic { min-width: 0; }
.sec-hero.v35 .b35-img { display: block; width: 100%; height: 100%; min-height: 240px; object-fit: cover; }
.sec-hero.v35 .b35-under { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px 32px; margin-top: 28px; }
.sec-hero.v35 .b35-under .a-text { margin: 0; color: var(--muted); max-width: 40em; }
.sec-hero.v35 .b35-under .bx-btns { margin-top: 0; }
@media (max-width: 720px) { .sec-hero.v35 .b35-band { grid-template-columns: 1fr; } .sec-hero.v35 .b35-img { min-height: 0; aspect-ratio: 16 / 9; } .sec-hero.v35 .b35-col { padding: 24px 22px; } }

/* 36: 리본 라벨 + 아주 큰 제목 (연한 바탕) */
.sec-hero.v36 { position: relative; overflow: hidden; background: linear-gradient(180deg, var(--brand-soft), var(--bg)); text-align: center; padding-top: clamp(56px, 8vw, 104px); padding-bottom: clamp(56px, 8vw, 104px); }
.sec-hero.v36 .b36-hex { position: absolute; left: 50%; top: 50%; width: min(78vw, 720px); aspect-ratio: 1; transform: translate(-50%, -50%); border: 2px solid color-mix(in srgb, var(--brand) 22%, transparent); clip-path: polygon(25% 3%, 75% 3%, 100% 50%, 75% 97%, 25% 97%, 0 50%); background: color-mix(in srgb, var(--brand) 6%, transparent); pointer-events: none; }
.sec-hero.v36 .bx-copy { position: relative; max-width: 900px; margin: 0 auto; }
.sec-hero.v36 .b36-ribbon { display: inline-block; margin: 0 0 22px; padding: 10px 28px; background: var(--brand); color: var(--brand-contrast); font-weight: 700; letter-spacing: .02em; box-shadow: 6px 6px 0 color-mix(in srgb, var(--brand) 35%, transparent); }
.sec-hero.v36 .a-title { font-size: clamp(40px, 8vw, 96px); line-height: 1.08; color: var(--brand-text); }
.sec-hero.v36 .b36-line { margin: 28px auto 0; padding-top: 22px; border-top: 2px solid var(--brand-text); max-width: 640px; }
.sec-hero.v36 .b36-line .a-text { margin: 0 auto; font-size: 1.15rem; }
.sec-hero.v36 .bx-btns { justify-content: center; }

/* 37: 세로 포스터 카드 줄 */
.sec-hero.v37 .b37-row { display: grid; grid-template-columns: repeat(var(--b37-n, 4), minmax(0, 1fr)); gap: 16px; }
.sec-hero.v37 .b37-card { display: flex; flex-direction: column; min-height: 400px; padding: clamp(22px, 2.4vw, 32px); border-radius: var(--radius); background: var(--dark-bg); min-width: 0; }
.sec-hero.v37 .b37-main { background: var(--brand); }
.sec-hero.v37 .b37-main .a-title { font-size: clamp(26px, 2.6vw, 36px); }
.sec-hero.v37 .b37-main .a-text { font-size: .98rem; }
.sec-hero.v37 .b37-main .bx-btns { margin-top: auto; padding-top: 20px; }
.sec-hero.v37 .b37-main .bx-copy { display: flex; flex-direction: column; flex: 1; }
.sec-hero.v37 .b37-tag { margin: 0 0 12px; font-size: .85rem; color: var(--dark-muted); }
.sec-hero.v37 .b37-t { margin: 0 0 12px; font-family: var(--font-head); font-size: clamp(24px, 2.4vw, 34px); font-weight: var(--h-weight); line-height: 1.2; color: var(--dark-accent); overflow-wrap: anywhere; }
.sec-hero.v37 .b37-d { margin: 0; color: var(--dark-text); opacity: .9; }
.sec-hero.v37 .b37-more { display: inline-flex; align-items: center; justify-content: space-between; gap: 16px; align-self: flex-start; margin-top: auto; padding: 8px 16px; border: 1px solid color-mix(in srgb, var(--dark-text) 55%, transparent); border-radius: 99px; color: var(--dark-text); font-size: .88rem; text-decoration: none; }
@media (max-width: 960px) { .sec-hero.v37 .b37-row { grid-template-columns: repeat(2, minmax(0, 1fr)); } .sec-hero.v37 .b37-card { min-height: 300px; } }
@media (max-width: 560px) { .sec-hero.v37 .b37-row { grid-template-columns: 1fr; } .sec-hero.v37 .b37-card { min-height: 0; } .sec-hero.v37 .b37-more { margin-top: 20px; } }

/* 38: 색 카드 두 장 */
.sec-hero.v38 .b38-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(12px, 1.6vw, 20px); }
.sec-hero.v38 .b38-grid.solo { grid-template-columns: 1fr; }
.sec-hero.v38 .b38-card { position: relative; overflow: hidden; display: flex; flex-direction: column; justify-content: center; min-height: 380px; padding: clamp(28px, 4vw, 56px); border-radius: var(--radius); min-width: 0; }
.sec-hero.v38 .b38-dark { background: var(--dark-bg); }
.sec-hero.v38 .b38-ring { position: absolute; right: -60px; top: 50%; width: 200px; height: 200px; transform: translateY(-50%); border-radius: 50%; border: 28px solid color-mix(in srgb, var(--dark-text) 14%, transparent); pointer-events: none; }
.sec-hero.v38 .b38-dark .bx-copy { position: relative; }
.sec-hero.v38 .b38-dark .a-btn.fill { border-radius: 99px; }
.sec-hero.v38 .b38-soft { background: var(--brand-soft); color: var(--text); }
.sec-hero.v38 .b38-t { margin: 0 0 12px; font-family: var(--font-head); font-size: clamp(28px, 3.2vw, 44px); font-weight: var(--h-weight); line-height: 1.2; color: var(--brand-text); overflow-wrap: anywhere; }
.sec-hero.v38 .b38-d { margin: 0; color: var(--muted); font-size: 1.05rem; }
.sec-hero.v38 .b38-soft .a-btn { border-radius: 99px; }
@media (max-width: 720px) { .sec-hero.v38 .b38-grid { grid-template-columns: 1fr; } .sec-hero.v38 .b38-card { min-height: 0; } }

/* 39: 어두운 상자 + 튀어나온 사진 */
.sec-hero.v39 .b39-stage { position: relative; display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 4fr); align-items: end; padding-top: 40px; }
.sec-hero.v39 .b39-stage.no-img { grid-template-columns: 1fr; padding-top: 0; }
.sec-hero.v39 .b39-box { grid-column: 1 / -1; grid-row: 1; display: flex; align-items: center; justify-content: center; min-height: 340px; padding: clamp(32px, 5vw, 64px) clamp(24px, 34%, 420px) clamp(32px, 5vw, 64px) clamp(24px, 5vw, 64px); border-radius: var(--radius); background: var(--dark-bg); text-align: center; }
.sec-hero.v39 .b39-stage.no-img .b39-box { padding-right: clamp(24px, 5vw, 64px); }
.sec-hero.v39 .bx-btns { justify-content: center; }
.sec-hero.v39 .a-text { margin-left: auto; margin-right: auto; }
.sec-hero.v39 .b39-fig { grid-column: 2; grid-row: 1; position: relative; z-index: 1; margin: -40px clamp(16px, 3vw, 40px) 0 0; align-self: stretch; }
.sec-hero.v39 .b39-img { display: block; width: 100%; height: calc(100% + 40px); min-height: 380px; object-fit: cover; border-radius: var(--radius); box-shadow: var(--shadow-hover); }
@media (max-width: 720px) { .sec-hero.v39 .b39-stage { grid-template-columns: 1fr; padding-top: 0; } .sec-hero.v39 .b39-box { grid-column: 1; padding: 32px 22px 96px; min-height: 0; } .sec-hero.v39 .b39-fig { grid-column: 1; grid-row: 2; margin: -72px 22px 0; } .sec-hero.v39 .b39-img { height: auto; min-height: 0; aspect-ratio: 4 / 3; } }

/* 40: 큰 흐린 글자 + 사진 (회색 상자, 띠 제목, 숫자 목록) */
.sec-hero.v40 .b40-box { position: relative; overflow: hidden; display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: clamp(24px, 4vw, 56px); align-items: center; padding: clamp(28px, 4vw, 56px); border-radius: var(--radius); background: var(--bg-alt); border-bottom: 6px solid var(--brand); }
.sec-hero.v40 .b40-box.no-img { grid-template-columns: 1fr; }
.sec-hero.v40 .b40-word { position: absolute; right: clamp(12px, 3vw, 40px); bottom: -.18em; font-family: var(--font-head); font-size: clamp(56px, 10vw, 140px); font-weight: 900; line-height: 1; letter-spacing: -.02em; color: var(--text); opacity: .06; white-space: nowrap; pointer-events: none; }
.sec-hero.v40 .b40-fig { position: relative; margin: 0; }
.sec-hero.v40 .b40-img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius); }
.sec-hero.v40 .b40-copy { position: relative; }
.sec-hero.v40 .b40-copy .a-title { display: inline; padding: .06em .3em; background: var(--dark-bg); color: var(--dark-text); line-height: 1.6; -webkit-box-decoration-break: clone; box-decoration-break: clone; font-size: clamp(26px, 3.2vw, 40px); }
.sec-hero.v40 .b40-list { list-style: none; margin: 28px 0 0; padding: 0; display: grid; gap: 10px; }
.sec-hero.v40 .b40-list li { display: flex; gap: 16px; align-items: baseline; }
.sec-hero.v40 .b40-list b { min-width: 4.5em; color: var(--brand-text); }
.sec-hero.v40 .b40-copy .a-text { margin-top: 20px; color: var(--muted); }
@media (max-width: 720px) { .sec-hero.v40 .b40-box { grid-template-columns: 1fr; padding: 22px 20px 40px; } }

/* 41: 사진 가운데 + 전화·카톡 버튼 */
.sec-hero.v41 { min-height: 520px; display: flex; align-items: center; text-align: center; background-color: var(--dark-bg); }
.sec-hero.v41::before { content: ''; position: absolute; inset: 0; z-index: -1; background: linear-gradient(180deg, color-mix(in srgb, var(--dark-bg) 45%, transparent), color-mix(in srgb, var(--dark-bg) 70%, transparent)); }
.sec-hero.v41 .sec-inner { width: 100%; }
.sec-hero.v41 .bx-copy { max-width: 760px; margin: 0 auto; }
.sec-hero.v41 .a-title { font-size: clamp(30px, 4.4vw, 56px); }
.sec-hero.v41 .a-text { margin-left: auto; margin-right: auto; }
.sec-hero.v41 .bx-btns { justify-content: center; }
.sec-hero.v41 .bx-btns .a-btn { min-width: 180px; }
@media (max-width: 720px) { .sec-hero.v41 { min-height: 460px; } .sec-hero.v41 .bx-btns .a-btn { flex: 1 1 100%; } }

/* 42: 어두운 바탕 큰 두 줄 */
.sec-hero.v42 { min-height: 560px; display: flex; align-items: center; text-align: center; background: radial-gradient(60% 70% at 50% 50%, color-mix(in srgb, var(--dark-text) 6%, var(--dark-bg)), var(--dark-bg)); }
.sec-hero.v42 .sec-inner { width: 100%; }
.sec-hero.v42 .bx-copy { max-width: 820px; margin: 0 auto; }
.sec-hero.v42 .bx-label { color: var(--dark-accent); }
.sec-hero.v42 .a-title { font-size: clamp(32px, 4.6vw, 60px); line-height: 1.3; }
.sec-hero.v42 .a-text { margin-left: auto; margin-right: auto; color: var(--dark-muted); }
.sec-hero.v42 .bx-btns { justify-content: center; }
@media (max-width: 720px) { .sec-hero.v42 { min-height: 420px; } }

/* 43: 어두운 영상 배너 */
.sec-hero.v43 { min-height: 520px; display: flex; align-items: center; background-color: var(--dark-bg); }
.sec-hero.v43::before { content: ''; position: absolute; inset: 0; z-index: -2; background: color-mix(in srgb, var(--dark-bg) 78%, transparent); }
.sec-hero.v43 .sec-inner { width: 100%; }
.sec-hero.v43 .b43-word { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: -1; font-family: var(--font-head); font-size: clamp(64px, 13vw, 200px); font-weight: 900; line-height: 1; white-space: nowrap; color: transparent; -webkit-text-stroke: 1px color-mix(in srgb, var(--dark-text) 22%, transparent); pointer-events: none; }
.sec-hero.v43 .b43-in { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 32px; }
.sec-hero.v43 .bx-copy { max-width: 640px; }
.sec-hero.v43 .a-title { font-size: clamp(30px, 4.4vw, 56px); }
.sec-hero.v43 .a-text { color: var(--dark-muted); }
.sec-hero.v43 .bx-play-i { width: 88px; height: 88px; background: var(--dark-btn); border: 0; }
.sec-hero.v43 .bx-play-i::after { left: 34px; top: 28px; border-width: 16px 0 16px 26px; border-color: transparent transparent transparent var(--dark-btn-text); }
@media (max-width: 720px) { .sec-hero.v43 { min-height: 440px; } .sec-hero.v43 .bx-play-i { width: 64px; height: 64px; } .sec-hero.v43 .bx-play-i::after { left: 25px; top: 20px; border-width: 12px 0 12px 19px; } }

/* 44: 큰 띠 + 옆 작은 카드 */
.sec-hero.v44 .b44-grid { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: clamp(12px, 1.6vw, 20px); }
.sec-hero.v44 .b44-grid.solo { grid-template-columns: 1fr; }
.sec-hero.v44 .b44-main { display: flex; align-items: center; justify-content: space-between; gap: 28px; padding: clamp(28px, 4vw, 52px); border-radius: var(--radius); background: var(--dark-bg); min-width: 0; }
.sec-hero.v44 .b44-pill { display: inline-block; margin: 0 0 16px; padding: 6px 16px; border: 1px solid color-mix(in srgb, var(--dark-text) 60%, transparent); border-radius: 99px; font-size: .85rem; font-weight: 600; }
.sec-hero.v44 .a-title { font-size: clamp(26px, 3vw, 40px); }
.sec-hero.v44 .a-text { color: var(--dark-muted); }
.sec-hero.v44 .b44-stat { flex: none; display: grid; gap: 4px; justify-items: center; min-width: 150px; padding: 22px 20px; border-radius: calc(var(--radius) * .7); background: var(--dark-accent); color: #ffffff; text-align: center; }
.sec-hero.v44 .b44-stat b { font-size: 1.8rem; line-height: 1.1; }
.sec-hero.v44 .b44-stat span { font-size: .85rem; font-weight: 600; }
.sec-hero.v44 .b44-side { position: relative; overflow: hidden; display: flex; flex-direction: column; padding: clamp(24px, 3vw, 36px); border-radius: var(--radius); background: var(--brand-soft); min-width: 0; }
.sec-hero.v44 .b44-side .bx-label { margin-bottom: 8px; }
.sec-hero.v44 .b44-t { margin: 0 0 8px; font-family: var(--font-head); font-size: var(--h-card); font-weight: var(--h-weight); color: var(--brand-text); overflow-wrap: anywhere; }
.sec-hero.v44 .b44-d { margin: 0 0 16px; color: var(--muted); font-size: .95rem; }
.sec-hero.v44 .b44-img { display: block; width: 100%; margin-top: auto; aspect-ratio: 16 / 9; object-fit: cover; border-radius: calc(var(--radius) * .7); }
@media (max-width: 860px) { .sec-hero.v44 .b44-grid { grid-template-columns: 1fr; } .sec-hero.v44 .b44-main { flex-direction: column; align-items: flex-start; } .sec-hero.v44 .b44-stat { justify-items: start; text-align: left; } }

/* 45: 큰 글 띠 + 작은 주석 (어두운 그라데이션 덮은 사진) */
.sec-hero.v45 { min-height: 440px; display: flex; align-items: center; text-align: center; background-color: var(--dark-bg); }
.sec-hero.v45::before { content: ''; position: absolute; inset: 0; z-index: -1; background: linear-gradient(180deg, color-mix(in srgb, var(--dark-bg) 88%, transparent) 0%, color-mix(in srgb, var(--dark-bg) 72%, transparent) 55%, color-mix(in srgb, var(--brand) 70%, var(--dark-bg)) 100%); }
.sec-hero.v45 .sec-inner { width: 100%; }
.sec-hero.v45 .bx-copy { max-width: 880px; margin: 0 auto; }
.sec-hero.v45 .b45-lead { margin: 0 0 20px; font-size: clamp(18px, 2.2vw, 26px); font-weight: 500; line-height: 1.5; color: var(--dark-text); opacity: .9; }
.sec-hero.v45 .a-title { font-size: clamp(34px, 5.4vw, 68px); font-weight: 800; line-height: 1.2; }
.sec-hero.v45 .a-text { margin-left: auto; margin-right: auto; color: var(--dark-muted); }
.sec-hero.v45 .bx-btns { justify-content: center; }
.sec-hero.v45 .b45-note { margin: 28px auto 0; max-width: 46em; font-size: .8rem; line-height: 1.6; color: var(--dark-muted); }

/* 46: 큰 글 + 넓은 버튼 (대표색 덮은 사진) */
.sec-hero.v46 { text-align: center; background-color: var(--brand); padding-top: clamp(56px, 7vw, 96px); padding-bottom: clamp(56px, 7vw, 96px); }
.sec-hero.v46::before { content: ''; position: absolute; inset: 0; z-index: -1; background: color-mix(in srgb, var(--brand) 88%, transparent); }
.sec-hero.v46 .bx-copy { max-width: 860px; margin: 0 auto; }
.sec-hero.v46 .a-title { font-size: clamp(30px, 4.6vw, 56px); line-height: 1.3; }
.sec-hero.v46 .a-title em { font-style: normal; color: var(--brand-contrast); background: linear-gradient(transparent 62%, color-mix(in srgb, var(--accent) 70%, transparent) 62%); padding: 0 .1em; }
.sec-hero.v46 .a-text { margin-left: auto; margin-right: auto; }
.sec-hero.v46 .b46-wide { display: flex; align-items: center; justify-content: center; gap: 16px; max-width: 720px; min-height: 76px; margin: 36px auto 0; padding: 0 28px; border-radius: calc(var(--radius) * 1.4); background: var(--brand-contrast); color: var(--brand); font-size: clamp(18px, 2.2vw, 26px); font-weight: 800; text-decoration: none; box-shadow: 0 8px 0 color-mix(in srgb, var(--dark-bg) 25%, transparent); transition: transform .15s ease, box-shadow .15s ease; }
.sec-hero.v46 .b46-wide:hover { transform: translateY(3px); box-shadow: 0 5px 0 color-mix(in srgb, var(--dark-bg) 25%, transparent); }
.sec-hero.v46 .b46-wide span { font-size: 1.4em; line-height: 1; }
@media (max-width: 720px) { .sec-hero.v46 .b46-wide { min-height: 60px; } }

/* 47: 사진 위 인용 카드 */
.sec-hero.v47 { background-color: var(--bg-alt); padding-top: clamp(48px, 7vw, 96px); padding-bottom: clamp(48px, 7vw, 96px); }
.sec-hero.v47::before { content: ''; position: absolute; inset: 0; z-index: -1; background: color-mix(in srgb, var(--bg-alt) 45%, transparent); backdrop-filter: blur(3px); }
.sec-hero.v47 .b47-card { max-width: 760px; margin: 0 auto; padding: clamp(32px, 5vw, 56px) clamp(24px, 5vw, 64px); border-radius: calc(var(--radius) * 1.6); background: var(--surface); box-shadow: var(--shadow-hover); text-align: center; color: var(--text); }
.sec-hero.v47 .b47-head { margin: 0 0 8px; font-size: clamp(20px, 2.4vw, 28px); font-weight: 800; color: var(--brand-text); }
.sec-hero.v47 .b47-q { margin: 0; }
.sec-hero.v47 .b47-q .a-title { font-size: clamp(24px, 3vw, 36px); }
.sec-hero.v47 .b47-q .a-title::before { content: '“'; } .sec-hero.v47 .b47-q .a-title::after { content: '”'; }
.sec-hero.v47 .a-text { margin-left: auto; margin-right: auto; color: var(--muted); line-height: 1.8; }
.sec-hero.v47 .b47-who { margin: 22px 0 0; color: var(--muted); font-size: .92rem; }
.sec-hero.v47 .bx-btns { justify-content: center; }

/* 48: 사진 칸(글 겹침) + 오른쪽 동그라미 바로가기 */
.sec-hero.v48 .b48-grid { --b48-brand: var(--brand); display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 16px; }
.sec-hero.v48 .b48-grid.no-quick { grid-template-columns: 1fr; }
.sec-hero.v48 .b48-tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.sec-hero.v48 .b48-grid.no-quick .b48-tiles { grid-template-columns: repeat(var(--b48-n, 4), minmax(0, 1fr)); }
.sec-hero.v48 .b48-tile { position: relative; overflow: hidden; isolation: isolate; display: flex; align-items: flex-end; min-height: 200px; padding: 22px; border-radius: var(--radius); background: var(--dark-bg); min-width: 0; }
.sec-hero.v48 .b48-bg { position: absolute; inset: 0; z-index: -2; width: 100%; height: 100%; object-fit: cover; pointer-events: none; }
.sec-hero.v48 .b48-tile::before { content: ''; position: absolute; inset: 0; z-index: -1; background: linear-gradient(0deg, color-mix(in srgb, var(--dark-bg) 85%, transparent), color-mix(in srgb, var(--dark-bg) 25%, transparent)); }
.sec-hero.v48 .b48-main::before { background: color-mix(in srgb, var(--b48-brand) 88%, transparent); }
.sec-hero.v48 .b48-tx { min-width: 0; overflow-wrap: anywhere; }
.sec-hero.v48 .b48-tx .a-title { font-size: clamp(22px, 2.2vw, 30px); margin-bottom: 0; }
.sec-hero.v48 .b48-tx .bx-btns { margin-top: 16px; }
.sec-hero.v48 .b48-tx h3 { margin: 0 0 4px; font-family: var(--font-head); font-size: var(--h-card); color: var(--dark-text); }
.sec-hero.v48 .b48-tx p { margin: 0; font-size: .9rem; color: var(--dark-text); opacity: .9; }
.sec-hero.v48 .b48-tx .b48-tag { display: inline-block; margin-bottom: 8px; padding: 2px 10px; border-radius: 99px; background: var(--dark-accent); color: #ffffff; font-size: .78rem; font-weight: 700; opacity: 1; }
.sec-hero.v48 .b48-quick { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-content: center; gap: 20px 12px; padding: 24px 16px; border-radius: var(--radius); background: var(--bg-alt); }
.sec-hero.v48 .b48-quick a { display: grid; justify-items: center; gap: 8px; color: var(--text); font-size: .88rem; font-weight: 600; text-align: center; text-decoration: none; min-width: 0; overflow-wrap: anywhere; }
.sec-hero.v48 .b48-ic { display: grid; place-items: center; width: 64px; height: 64px; border-radius: 50%; background: var(--surface); border: 1px solid var(--line); color: var(--brand-text); font-size: 1.5rem; transition: background .2s ease, color .2s ease; }
.sec-hero.v48 .b48-quick a:hover .b48-ic { background: var(--brand); color: var(--brand-contrast); }
@media (max-width: 960px) { .sec-hero.v48 .b48-grid { grid-template-columns: 1fr; } .sec-hero.v48 .b48-grid.no-quick .b48-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 560px) { .sec-hero.v48 .b48-tiles, .sec-hero.v48 .b48-grid.no-quick .b48-tiles { grid-template-columns: 1fr; } .sec-hero.v48 .b48-tile { min-height: 160px; } .sec-hero.v48 .b48-ic { width: 52px; height: 52px; } }

/* 49: 색 바탕 + 아래 사진 + 동그라미 배지 */
.sec-hero.v49 { background: linear-gradient(160deg, var(--brand), color-mix(in srgb, var(--brand) 70%, var(--dark-bg))); text-align: center; padding-bottom: 0; overflow: hidden; }
.sec-hero.v49 .bx-copy { max-width: 820px; margin: 0 auto; }
.sec-hero.v49 .a-title { font-size: clamp(32px, 5vw, 64px); line-height: 1.2; }
.sec-hero.v49 .a-text { margin-left: auto; margin-right: auto; font-size: 1.1rem; }
.sec-hero.v49 .bx-btns { justify-content: center; }
.sec-hero.v49 .b49-stage { position: relative; max-width: 760px; margin: 40px auto 0; min-height: 80px; }
.sec-hero.v49 .b49-fig { margin: 0 auto; max-width: 520px; }
.sec-hero.v49 .b49-img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 50% 50% 0 0 / 30% 30% 0 0; }
.sec-hero.v49 .b49-badge { position: absolute; right: 0; top: 10%; display: grid; place-content: center; gap: 4px; width: 150px; height: 150px; padding: 16px; border-radius: 50%; background: var(--surface); color: var(--brand-text); font-weight: 800; font-size: 1.05rem; line-height: 1.3; text-align: center; text-decoration: none; box-shadow: var(--shadow-hover); }
.sec-hero.v49 .b49-badge span { font-size: 1.6rem; }
.sec-hero.v49 .b49-stage:not(:has(.b49-fig)) .b49-badge { position: static; margin: 0 auto 40px; }
@media (max-width: 720px) { .sec-hero.v49 .b49-badge { width: 112px; height: 112px; font-size: .88rem; right: -4px; top: -24px; } .sec-hero.v49 .b49-badge span { font-size: 1.2rem; } }`;

const M = 'shots/';
export default {
  blocks: [],
  shapes: [
    {
      type: '메인배너',
      variants: [
        { id: 32, name: '사진 + 왼쪽 색 면', 묶음: '사진 위 글', usage: 2, source: SRC(`${M}0bb492ba2330/p1_s01.jpg`), html: h32 },
        { id: 33, name: '사진 + 바로가기 알약', 묶음: '사진 위 글', usage: 3, source: SRC(`${M}6c0f716523fd/p0_s00.jpg`), html: h33 },
        { id: 34, name: '큰 사진 + 재생 버튼', 묶음: '사진 강조', usage: 3, source: SRC(`${M}ff505a6c1ec8/p0_s02.jpg`), html: h34 },
        { id: 35, name: '낮은 사진 띠 + 색 기둥', 묶음: '사진 강조', usage: 3, source: SRC(`${M}f466cef3305b/p2_s00.jpg`), html: h35 },
        { id: 36, name: '리본 라벨 + 아주 큰 제목', 묶음: '가운데 큰 글', usage: 3, source: SRC(`${M}a6377a9381ab/p1_s01.jpg`), html: h36 },
        { id: 37, name: '세로 포스터 카드 줄', 묶음: '색 카드', usage: 3, source: SRC(`${M}e98ef5902445/p0_s00.jpg`), html: h37 },
        { id: 38, name: '색 카드 두 장', 묶음: '색 카드', usage: 3, source: SRC(`${M}25c9f44de52e/p0_s00.jpg`), html: h38 },
        { id: 39, name: '어두운 상자 + 튀어나온 사진', 묶음: '어두운 바탕', usage: 2, source: SRC(`${M}42a9bcb58b86/p1_s02.jpg`), html: h39 },
        { id: 40, name: '큰 흐린 글자 + 사진', 묶음: '사진 강조', usage: 2, source: SRC(`${M}42a9bcb58b86/p1_s02.jpg`), html: h40 },
        { id: 41, name: '사진 + 전화·카톡 버튼', 묶음: '사진 위 글', usage: 2, source: SRC(`${M}a006a166b2f5/p0_s01.jpg`), html: h41 },
        { id: 42, name: '어두운 바탕 큰 두 줄', 묶음: '어두운 바탕', usage: 2, source: SRC(`${M}8cd0f9c1862b/p0_s01.jpg`), html: h42 },
        { id: 43, name: '어두운 영상 배너', 묶음: '어두운 바탕', usage: 2, source: SRC(`${M}74109f29a4a3/p0_s01.jpg`), html: h43 },
        { id: 44, name: '큰 띠 + 옆 작은 카드', 묶음: '색 카드', usage: 2, source: SRC(`${M}311fca87eb6a/p0_s02.jpg`), html: h44 },
        { id: 45, name: '큰 글 띠 + 작은 주석', 묶음: '가운데 큰 글', usage: 23, source: SRC(`${M}49dc5646bc21/p2_s19.jpg`), html: h45 },
        { id: 46, name: '큰 글 + 넓은 버튼', 묶음: '가운데 큰 글', usage: 11, source: SRC(`${M}49dc5646bc21/p2_s17.jpg`), html: h46 },
        { id: 47, name: '사진 위 인용 카드', 묶음: '사진 위 글', usage: 3, source: SRC(`${M}b59846ee9186/p0_s04.jpg`), html: h47 },
        { id: 48, name: '사진 칸 + 동그라미 메뉴', 묶음: '색 카드', usage: 9, source: SRC(`${M}9d112c8f360a/p0_s03.jpg`), html: h48 },
        { id: 49, name: '색 바탕 + 동그라미 배지', 묶음: '가운데 큰 글', usage: 1, source: SRC(`${M}3d2b5ec0681d/p0_s02.jpg`), html: h49 },
      ],
      css: CSS,
    },
  ],
};
