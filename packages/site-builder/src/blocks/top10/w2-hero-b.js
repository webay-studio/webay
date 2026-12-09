// W2 첫 화면 B (docs/plans/top10-designs-spec.md 3장). 이 파일은 이 몫 작업자만 고친다.
// 할 일: 메인배너 14·15·16, 메인배너 2·3 수정, 후기 11
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// 근거 캡처(…/design-assets/): 14 = shots/22d8daee4bd8/p0_s01 (큰 제목 + 실사진, 사진 위 글은 빼고 띠로 내림)
//   15 = shots/5e64c6a07d48/p0_s01 (사진 + 겹친 안내 카드·2×2 칩), 16 = sheets/65fcd007445c (폭 안 둥근 상자 배너 + 점)
//   2 = shots/56d7f4a19255/p0_s01 (넓은 사진 + 캡션 줄 + 밑줄 글자 링크), 3 = sheets/28a4c8a9e294 (가운데 제목 + 테두리 바로가기 격자)
//   후기 11 = sheets/b2789da02ca3 (편지 카드 / 라벨 + 2줄 인용 제목 + 채운 버튼)
import { esc, safeUrl, isBlank } from '../../util.js';
import { 메인배너 } from '../sections.js';
import { 후기 } from '../trust.js';

const list = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (v == null ? '' : String(v));

/**
 * 블록 입력 항목 더하기. 묶음 형식(shapes)은 입력 항목을 못 더하므로, 원래 블록 정의의 inputs 에 '없는 것만' 붙인다.
 * 기본값(default)을 주지 않으므로 기존 모양의 props·화면은 바뀌지 않는다. 다른 묶음이 같은 이름을 먼저 더했으면 그쪽을 쓴다.
 */
function addInputs(def, more) {
  for (const [k, d] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = d;
}
addInputs(메인배너, {
  라벨: { label: '제목 위 작은 라벨(선택)', type: 'text' },
  버튼2글자: { label: '둘째 버튼 글자(선택, 테두리 버튼)', type: 'text' },
  버튼2링크: { label: '둘째 버튼 이동할 곳', type: 'link' },
  버튼모양: { label: '버튼 모양(2번): 채움 / 글자(밑줄 + ↗)', type: 'text', options: ['채움', '글자'] },
  사진비율: { label: '사진 칸 비율(2번): 반반 / 넓게(글 4 : 사진 6)', type: 'text', options: ['반반', '넓게'] },
  캡션좌: { label: '사진 아래 작은 글 왼쪽(2번)', type: 'text' },
  캡션우: { label: '사진 아래 작은 글 오른쪽(2번)', type: 'text' },
  정렬: { label: '글 정렬(3번): 가운데 / 왼쪽', type: 'text', options: ['가운데', '왼쪽'] },
  바로가기: { label: '바로가기 버튼 격자(3번) [{글자, 링크}]', type: 'list' },
  카드제목: { label: '안내 카드 제목(15번)', type: 'text' },
  카드라벨: { label: '안내 카드 위 작은 라벨(15번, 선택)', type: 'text' },
  카드글: { label: '안내 카드 설명(15번)', type: 'text' },
  칩: { label: '안내 카드 고르기 칸(15번) [{글자, 글, 링크}] (비우면 커리큘럼에서 4개)', type: 'list' },
});
addInputs(후기, {
  라벨: { label: '제목 위 작은 라벨(선택)', type: 'text' },
  버튼글자: { label: '버튼 글자(11번, 비우면 상담 신청)', type: 'text' },
  버튼링크: { label: '버튼 이동할 곳(11번)', type: 'link' },
  출처: { label: '카드 아래 작은 안내 한 줄(11번, 선택)', type: 'text' },
});

// ───────── 공용 조각 ─────────
/** 학원.사진 / props.사진 → 그림 경로 목록 (문자열 또는 {그림}) */
const photoList = (v) => (Array.isArray(v) ? v : isBlank(v) ? [] : [v])
  .map((p) => (typeof p === 'string' ? p : p?.그림 ?? '')).filter((p) => !isBlank(p));
const pic = (src, alt, cls) => (isBlank(src)
  ? `<div class="${cls} hx-ph" role="img" aria-label="${esc(alt || '사진')}"><span>사진</span></div>`
  : `<img class="${cls}" src="${esc(safeUrl(src))}" alt="${esc(alt)}" loading="eager">`);
const label = (s, cls = 'hx-label') => (isBlank(s) ? '' : `<p class="${cls}">${esc(s)}</p>`);
const title = (c) => (isBlank(c.props.제목) ? '' : c.atom('제목', 1, { 글: c.props.제목 }));
const body = (c) => (isBlank(c.props.본문) ? '' : c.atom('본문', 1, { 글: c.props.본문 }));
/** 버튼 1~2개: 첫째 채움, 둘째 테두리 */
const buttons = (c) => {
  const p = c.props;
  const a = isBlank(p.버튼글자) ? '' : c.atom('버튼', 1, { 글자: p.버튼글자, 링크: p.버튼링크 || '#consult' });
  const b = isBlank(p.버튼2글자) ? '' : c.atom('버튼', 2, { 글자: p.버튼2글자, 링크: p.버튼2링크 || '#' });
  return a || b ? `<div class="hx-btns">${a}${b}</div>` : '';
};
/** 글자 링크 버튼: 밑줄 + ↗ (다른 페이지로 갈 때) */
const textLink = (글자, 링크) => `<a class="hx-tlink" href="${esc(safeUrl(링크 || '#consult'))}">${esc(글자)}<span aria-hidden="true">↗</span></a>`;

// ───────── 메인배너 2 고치기 (사진 넓게·캡션 줄·글자 링크) ─────────
const orig2 = 메인배너.variants.find((v) => v.id === 2);
const NEW2 = ['라벨', '버튼2글자', '버튼모양', '사진비율', '캡션좌', '캡션우'];
const hero2 = (c) => {
  const p = c.props;
  // 새 prop 이 하나도 없으면 원래 2번 함수 그대로 (다른 디자인 화면이 바뀌지 않게)
  if (NEW2.every((k) => isBlank(p[k]))) return orig2.html(c);
  const btn = p.버튼모양 === '글자'
    ? (isBlank(p.버튼글자) ? '' : `<div class="hx-btns">${textLink(p.버튼글자, p.버튼링크)}</div>`)
    : buttons(c);
  const cap = isBlank(p.캡션좌) && isBlank(p.캡션우) ? '' : `<figcaption class="h2-cap"><span>${esc(p.캡션좌)}</span><span>${esc(p.캡션우)}</span></figcaption>`;
  const src = photoList(p.사진)[0];
  const cls = ['h2x', p.사진비율 === '넓게' ? 'h2-wide' : ''].filter(Boolean).join(' ');
  return c.wrap(`<div class="hero-copy">${label(p.라벨)}${title(c)}${body(c)}${btn}</div><figure class="hero-pic h2-fig">${pic(src, str(p.제목).replace(/\*/g, ''), 'h2-img')}${cap}</figure>`, cls);
};

// ───────── 메인배너 3 고치기 (왼쪽 정렬·바로가기 격자) ─────────
const orig3 = 메인배너.variants.find((v) => v.id === 3);
const quickCols = (n) => (n <= 2 ? 2 : n === 3 || n === 6 || n === 9 ? 3 : 4);
const hero3 = (c) => {
  const p = c.props;
  const quick = list(p.바로가기).map((q) => (typeof q === 'string' ? { 글자: q } : q ?? {})).filter((q) => !isBlank(q.글자));
  if (isBlank(p.라벨) && isBlank(p.버튼2글자) && isBlank(p.정렬) && quick.length === 0) return orig3.html(c);
  const grid = quick.length
    ? `<nav class="h3-quick" style="--h3-cols:${quickCols(quick.length)}" aria-label="바로가기">${quick.map((q) => `<a href="${esc(safeUrl(q.링크 || '#'))}">${esc(q.글자)}<span aria-hidden="true">↗</span></a>`).join('')}</nav>`
    : '';
  const cls = ['h3x', p.정렬 === '왼쪽' ? 'h3-left' : '', quick.length ? 'h3-has-quick' : ''].filter(Boolean).join(' ');
  return c.wrap(`<div class="hero-copy">${label(p.라벨)}${title(c)}${body(c)}${buttons(c)}</div>${grid}`, cls);
};

// ───────── 메인배너 14: 제목 위 · 넓은 사진 띠 ─────────
const hero14 = (c) => {
  const p = c.props;
  const src = photoList(p.사진)[0];
  const right = body(c) + buttons(c);
  return c.wrap(`<div class="h14-top${right ? '' : ' solo'}"><div class="hero-copy h14-copy">${label(p.라벨)}${title(c)}</div>${right ? `<div class="h14-side">${right}</div>` : ''}</div><figure class="h14-fig">${pic(src, str(p.제목).replace(/\*/g, ''), 'h14-img')}</figure>`);
};

// ───────── 메인배너 15: 사진 + 겹친 안내 카드 ─────────
const chipsOf = (c) => {
  const own = list(c.props.칩).map((q) => (typeof q === 'string' ? { 글자: q } : q ?? {})).filter((q) => !isBlank(q.글자));
  if (own.length) return own.slice(0, 4);
  return list(c.academy.커리큘럼).filter((x) => !isBlank(x?.제목)).slice(0, 4)
    .map((x) => ({ 글자: x.제목, 글: x.대상 ?? x.글 ?? '', 링크: '' }));
};
const hero15 = (c) => {
  const p = c.props;
  const src = photoList(p.사진)[0];
  const chips = chipsOf(c);
  const chipHtml = chips.length
    ? `<div class="h15-chips">${chips.map((q, i) => `<a class="h15-chip${i === 0 ? ' on' : ''}" href="${esc(safeUrl(q.링크 || p.버튼링크 || '#consult'))}"${i === 0 ? ' aria-current="true"' : ''}><b>${esc(q.글자)}</b>${isBlank(q.글) ? '' : `<span>${esc(q.글)}</span>`}</a>`).join('')}</div>`
    : '';
  const cta = isBlank(p.버튼글자) ? '' : `<a class="a-btn fill h15-cta" href="${esc(safeUrl(p.버튼링크 || '#consult'))}">${esc(p.버튼글자)}<span aria-hidden="true">→</span></a>`;
  const cardTitle = isBlank(p.카드제목) ? '어떤 수업을 찾으세요?' : p.카드제목;
  const card = `<aside class="h15-card">${label(p.카드라벨)}<h2 class="h15-ct">${esc(cardTitle)}</h2>${isBlank(p.카드글) ? '' : `<p class="h15-cd">${esc(p.카드글)}</p>`}${chipHtml}${cta}</aside>`;
  return c.wrap(`<div class="hero-copy h15-copy">${label(p.라벨)}${title(c)}${body(c)}</div><div class="h15-stage"><figure class="h15-fig">${pic(src, str(p.제목).replace(/\*/g, ''), 'h15-img')}</figure>${card}</div>`);
};

// ───────── 메인배너 16: 상자 배너 (사진 여러 장이면 점으로 넘김, 자동 넘김 없음) ─────────
/** 같은 입력이면 같은 id (출력이 매번 같게) — 사진·제목으로 만든 짧은 해시 */
const hashId = (s) => { let h = 5381; for (const ch of s) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(36); };
const hero16 = (c) => {
  const p = c.props;
  const srcs = photoList(p.사진).slice(0, 5);
  const id = `h16-${hashId(srcs.join('|') + str(p.제목))}`;
  const many = srcs.length > 1;
  const alt = str(p.제목).replace(/\*/g, '');
  const radios = many ? srcs.map((_, i) => `<input type="radio" class="h16-r" name="${id}" id="${id}-${i}"${i === 0 ? ' checked' : ''} aria-label="${i + 1}번째 사진">`).join('') : '';
  const slides = srcs.map((s, i) => `<img class="h16-img h16-s${i}" src="${esc(safeUrl(s))}" alt="${i === 0 ? esc(alt) : ''}" loading="${i === 0 ? 'eager' : 'lazy'}">`).join('');
  const dots = many ? `<div class="h16-dots">${srcs.map((_, i) => `<label for="${id}-${i}" class="h16-d${i}"><span class="sr">${i + 1}번째 사진 보기</span></label>`).join('')}</div>` : '';
  const btn = isBlank(p.버튼글자) ? '' : `<div class="hx-btns">${c.atom('버튼', 1, { 글자: p.버튼글자, 링크: p.버튼링크 || '#consult' })}</div>`;
  return c.wrap(`<div class="h16-box${srcs.length ? '' : ' no-img'}">${radios}${slides}<div class="h16-copy">${label(p.라벨)}${title(c)}${body(c)}${btn}</div>${dots}</div>`);
};

// ───────── 후기 11: 큰 인용 첫 화면 ─────────
const review11 = (c) => {
  const p = c.props;
  const r = list(p.항목)[0] ?? {};
  const who = [r.이름 ?? '학부모', ...[].concat(r.태그 ?? [])].filter((x) => !isBlank(x)).map(esc).join(' · ');
  const btnText = isBlank(p.버튼글자) ? '상담 신청' : p.버튼글자;
  const btn = c.atom('버튼', 1, { 글자: btnText, 링크: p.버튼링크 || '#consult' });
  const head = `<div class="sec-head rv11-head${isBlank(p.라벨) ? '' : ' has-label'}">${label(p.라벨)}${isBlank(p.제목) ? '' : c.atom('제목', 1, { 글: p.제목 })}${isBlank(p.소개) ? '' : c.atom('본문', 1, { 글: p.소개 })}<div class="hx-btns">${btn}</div></div>`;
  const letter = `<figure class="rv11-letter"><span class="rv11-q" aria-hidden="true">“</span><blockquote>${esc(r.글).replace(/\r?\n/g, '<br>')}</blockquote><figcaption>— ${who}</figcaption></figure>`;
  const note = isBlank(p.출처) ? '' : `<p class="rv11-note">${esc(p.출처)}</p>`;
  return c.wrap(`<div class="rv11-grid"><div class="rv11-left">${letter}${note}</div>${head}</div>`);
};

// ───────── CSS (색·글꼴·모서리는 변수만) ─────────
const HERO_CSS = `/* W2 공용: 라벨·버튼 줄·글자 링크·빈 사진 */
.sec-hero .hx-label, .sec-reviews .hx-label { margin: 0 0 16px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); line-height: 1.4; color: var(--brand-text); text-transform: uppercase; }
.sec-hero .hx-btns, .sec-reviews .hx-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 28px; }
.sec-hero .hx-tlink { display: inline-flex; align-items: center; gap: 28px; min-height: 44px; padding-bottom: 4px; font-weight: 600; color: var(--text); text-decoration: none; border-bottom: 1px solid currentColor; }
.sec-hero .hx-tlink span { font-weight: 400; transition: transform .2s ease; }
.sec-hero .hx-tlink:hover span { transform: translate(2px, -2px); }
.sec-hero .hx-ph { display: flex; align-items: center; justify-content: center; background: var(--brand-soft); color: var(--muted); font-size: .9rem; }
/* 2번 고침: 사진 넓게(글 4 : 사진 6) · 캡션 줄 */
.sec-hero.v2.h2x .sec-inner { align-items: center; }
.sec-hero.v2 .h2-fig { margin: 0; min-width: 0; }
.sec-hero.v2 .h2-img { display: block; width: 100%; aspect-ratio: 3 / 2; object-fit: cover; border-radius: var(--radius); }
.sec-hero.v2 .h2-cap { display: flex; justify-content: space-between; gap: 16px; margin-top: 14px; font-size: 11.5px; letter-spacing: var(--label-tracking); text-transform: uppercase; color: var(--muted); }
.sec-hero.v2.h2x .hero-copy .a-text { font-size: 1.05rem; max-width: 30em; color: var(--muted); }
@media (min-width: 761px) { .sec-hero.v2.h2-wide .sec-inner { grid-template-columns: minmax(0, 4fr) minmax(0, 6fr); gap: clamp(40px, 6vw, 88px); } }
/* 3번 고침: 왼쪽 정렬 · 바로가기 격자(테두리 버튼) */
.sec-hero.v3.h3-has-quick { background: linear-gradient(160deg, var(--brand), color-mix(in srgb, var(--brand) 78%, var(--text))); }
.sec-hero.v3.h3-left { text-align: left; }
.sec-hero.v3.h3-left .a-title, .sec-hero.v3.h3-left .a-text { margin-left: 0; }
.sec-hero.v3.h3-left .hx-btns { justify-content: flex-start; }
.sec-hero.v3.h3x .hx-label { color: var(--brand-contrast); opacity: .85; }
.sec-hero.v3.h3x .hx-btns { justify-content: center; }
.sec-hero.v3.h3x.h3-left .hx-btns { justify-content: flex-start; }
.sec-hero.v3 .a-btn.line { color: var(--brand-contrast); border-color: color-mix(in srgb, var(--brand-contrast) 70%, transparent); }
.sec-hero.v3 .h3-quick { display: grid; grid-template-columns: repeat(var(--h3-cols, 4), minmax(0, 1fr)); gap: 12px; max-width: 880px; margin: 48px auto 0; }
.sec-hero.v3.h3-left .h3-quick { margin-left: 0; }
.sec-hero.v3 .h3-quick a { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 52px; padding: 0 18px; border: 1px solid color-mix(in srgb, var(--brand-contrast) 45%, transparent); border-radius: var(--btn-radius); color: var(--brand-contrast); font-weight: 600; text-decoration: none; text-align: left; transition: background .2s ease, border-color .2s ease; }
.sec-hero.v3 .h3-quick a:hover { background: color-mix(in srgb, var(--brand-contrast) 10%, transparent); border-color: var(--brand-contrast); }
.sec-hero.v3 .h3-quick a span { opacity: .8; }
@media (max-width: 640px) { .sec-hero.v3 .h3-quick { grid-template-columns: repeat(2, minmax(0, 1fr)); margin-top: 36px; } .sec-hero.v3 .h3-quick a { padding: 0 14px; font-size: .95rem; } }
/* 3번 바탕 '밝게'(섹션 props.바탕 = '밝게'): 대표색 바탕 대신 미색 바탕 + 대표색 글자 (흑백 디자인용) */
body .sec-hero.v3.tone-light { background: var(--tone-cream); color: var(--text); --brand-text: var(--tone-cream-brand-text); --accent: var(--tone-cream-accent); }
.sec-hero.v3.tone-light .a-title { color: var(--brand-text); }
.sec-hero.v3.tone-light .a-text { color: var(--muted); }
.sec-hero.v3.tone-light .a-btn.fill { background: var(--brand); color: var(--brand-contrast); border-color: var(--brand); }
.sec-hero.v3.tone-light .a-btn.line { color: var(--brand-text); border-color: var(--brand-text); }
.sec-hero.v3.tone-light.h3x .hx-label { color: var(--brand-text); opacity: 1; }
.sec-hero.v3.tone-light .h3-quick a { color: var(--text); border-color: var(--line); background: #ffffff; }
.sec-hero.v3.tone-light .h3-quick a:hover { background: #ffffff; border-color: var(--brand-text); }
/* 14번: 위 2단(제목 / 본문 + 버튼), 아래 폭 가득 사진 띠 16:7 */
.sec-hero.v14 .h14-top { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: clamp(32px, 5vw, 80px); align-items: end; margin-bottom: clamp(40px, 5vw, 64px); }
.sec-hero.v14 .h14-top.solo { grid-template-columns: 1fr; }
.sec-hero.v14 .h14-copy .a-title { margin-bottom: 0; }
.sec-hero.v14 .h14-side .a-text { margin: 0; color: var(--muted); font-size: 1.05rem; max-width: 30em; }
.sec-hero.v14 .h14-side .hx-btns { margin-top: 24px; }
.sec-hero.v14 .h14-fig { margin: 0; }
.sec-hero.v14 .h14-img { display: block; width: 100%; aspect-ratio: 16 / 7; object-fit: cover; border-radius: var(--radius); }
@media (max-width: 760px) { .sec-hero.v14 .h14-top { grid-template-columns: 1fr; gap: 20px; margin-bottom: 32px; } .sec-hero.v14 .h14-img { aspect-ratio: 4 / 3; } }
/* 15번: 사진 박스(60%) + 오른쪽 안내 카드가 사진 가장자리에 48px 겹침 */
.sec-hero.v15 .h15-copy { max-width: 720px; margin-bottom: clamp(32px, 4vw, 48px); }
.sec-hero.v15 .h15-copy .a-text { color: var(--muted); font-size: 1.05rem; }
.sec-hero.v15 .h15-stage { display: grid; grid-template-columns: minmax(0, 6fr) minmax(0, 4fr); align-items: center; }
.sec-hero.v15 .h15-fig { margin: 0; min-width: 0; }
.sec-hero.v15 .h15-img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius); }
.sec-hero.v15 .h15-card { position: relative; z-index: 1; margin-left: -48px; background: var(--surface); color: var(--text); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow-hover); padding: clamp(24px, 3vw, 36px); }
.sec-hero.v15 .h15-card .hx-label { margin-bottom: 10px; }
.sec-hero.v15 .h15-ct { margin: 0 0 8px; font-size: var(--h-card); font-weight: var(--h-weight); }
.sec-hero.v15 .h15-cd { margin: 0; color: var(--muted); font-size: .92rem; line-height: 1.6; }
.sec-hero.v15 .h15-chips { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 20px; }
.sec-hero.v15 .h15-chip { display: flex; flex-direction: column; gap: 2px; min-height: 64px; justify-content: center; padding: 12px 14px; border: var(--card-line); border-radius: calc(var(--radius) * .6); color: var(--text); text-decoration: none; transition: border-color .2s ease, background .2s ease; min-width: 0; }
.sec-hero.v15 .h15-chip b { font-size: .95rem; font-weight: 700; overflow-wrap: anywhere; }
.sec-hero.v15 .h15-chip span { font-size: .8rem; color: var(--muted); overflow-wrap: anywhere; }
.sec-hero.v15 .h15-chip:hover { border-color: var(--brand-text); }
.sec-hero.v15 .h15-chip.on { border: 1.5px solid var(--brand-text); background: var(--brand-soft); }
.sec-hero.v15 .h15-cta { display: flex; width: 100%; margin-top: 20px; }
@media (max-width: 760px) { .sec-hero.v15 .h15-stage { grid-template-columns: 1fr; } .sec-hero.v15 .h15-card { margin: -48px 12px 0; } }
/* 16번: 폭 안의 둥근 사진 상자, 왼쪽 아래 글 + 글 쪽만 어두운 그라데이션 */
.sec-hero.v16 { padding-top: clamp(16px, 3vw, 32px); padding-bottom: clamp(24px, 4vw, 48px); }
.sec-hero.v16 .h16-box { position: relative; overflow: hidden; height: 420px; border-radius: var(--radius); background: var(--dark-bg); }
.sec-hero.v16 .h16-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity .5s ease; }
.sec-hero.v16 .h16-s0 { opacity: 1; }
.sec-hero.v16 .h16-box::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(90deg, color-mix(in srgb, var(--dark-bg) 78%, transparent) 0%, color-mix(in srgb, var(--dark-bg) 40%, transparent) 45%, transparent 75%); }
.sec-hero.v16 .h16-box.no-img::after { display: none; }
.sec-hero.v16 .h16-copy { position: absolute; z-index: 1; left: clamp(24px, 5vw, 56px); right: clamp(24px, 5vw, 56px); bottom: clamp(28px, 5vw, 52px); max-width: 600px;
  --text: var(--dark-text); --muted: var(--dark-muted); --brand: var(--dark-ink); --brand-contrast: var(--dark-ink-contrast); --brand-text: var(--dark-ink); --accent: var(--dark-accent); color: var(--dark-text); }
.sec-hero.v16 .h16-copy .hx-label { color: var(--dark-text); opacity: .85; }
.sec-hero.v16 .h16-copy .a-title { font-size: clamp(28px, 4.2vw, 48px); margin-bottom: .35em; }
.sec-hero.v16 .h16-copy .a-text { color: var(--dark-text); opacity: .9; margin: 0; font-size: 1.05rem; }
.sec-hero.v16 .h16-copy .hx-btns { margin-top: 24px; }
/* 사진 위 채움 버튼: 공통 어두운 바탕 버튼 색 (대표색·보조색이 대비 4.5 이상이면 그 색, 아니면 흰 버튼) */
.sec-hero.v16 .h16-copy .a-btn.fill { background: var(--dark-btn); color: var(--dark-btn-text); border-color: var(--dark-btn); }
.sec-hero.v16 .h16-r { position: absolute; opacity: 0; pointer-events: none; }
.sec-hero.v16 .h16-dots { position: absolute; z-index: 2; right: clamp(20px, 4vw, 40px); bottom: clamp(24px, 4vw, 40px); display: flex; gap: 8px; }
.sec-hero.v16 .h16-dots label { display: block; width: 8px; height: 8px; border-radius: 99px; background: color-mix(in srgb, var(--dark-text) 45%, transparent); cursor: pointer; transition: width .25s ease, background .25s ease; }
.sec-hero.v16 .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
${[1, 2, 3, 4].map((i) => `.sec-hero.v16 .h16-r:nth-of-type(${i + 1}):checked ~ .h16-s${i} { opacity: 1; }`).join('\n')}
${[0, 1, 2, 3, 4].map((i) => `.sec-hero.v16 .h16-r:nth-of-type(${i + 1}):checked ~ .h16-dots .h16-d${i} { width: 24px; background: var(--dark-text); }`).join('\n')}
.sec-hero.v16 .h16-r:focus-visible ~ .h16-dots { outline: 2px solid var(--dark-text); outline-offset: 4px; border-radius: 99px; }
@media (max-width: 640px) { .sec-hero.v16 .h16-box { height: 440px; } .sec-hero.v16 .h16-box::after { background: linear-gradient(0deg, color-mix(in srgb, var(--dark-bg) 85%, transparent) 0%, color-mix(in srgb, var(--dark-bg) 60%, transparent) 55%, transparent 90%); } .sec-hero.v16 .h16-dots { top: 20px; bottom: auto; } }`;

const REVIEW_CSS = `/* 후기 11: 큰 인용 첫 화면. 왼쪽 편지 카드 / 오른쪽 라벨 + 2줄 인용 제목 + 버튼 */
.sec-reviews.v11 .rv11-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(40px, 6vw, 96px); align-items: center; }
.sec-reviews.v11 .rv11-letter { position: relative; margin: 0; padding: clamp(36px, 4vw, 52px) clamp(28px, 4vw, 48px) clamp(28px, 3vw, 40px); background: var(--tone-cream); color: var(--text); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); }
.sec-reviews.v11 .rv11-q { position: absolute; top: clamp(4px, 1vw, 12px); left: clamp(20px, 3vw, 36px); font-family: var(--font-head); font-size: 96px; line-height: 1; color: var(--brand-text); opacity: .22; }
.sec-reviews.v11 .rv11-letter blockquote { position: relative; margin: 0; font-size: 1.08rem; line-height: 1.9; color: var(--text); }
.sec-reviews.v11 .rv11-letter figcaption { margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--line); font-size: .9rem; color: var(--muted); text-align: right; }
.sec-reviews.v11 .rv11-note { margin: 12px 0 0; font-size: .8rem; color: var(--muted); }
.sec-reviews.v11 .rv11-head { margin: 0; }
.sec-reviews.v11 .rv11-head.has-label::before { content: none; }
.sec-reviews.v11 .rv11-head .a-title { white-space: pre-line; font-size: var(--h-sec); }
.sec-reviews.v11 .rv11-head .a-text { color: var(--muted); max-width: 32em; }
@media (max-width: 760px) { .sec-reviews.v11 .rv11-grid { grid-template-columns: 1fr; gap: 32px; } .sec-reviews.v11 .rv11-head { order: -1; } .sec-reviews.v11 .rv11-q { font-size: 72px; } }`;

export default {
  blocks: [],
  shapes: [
    {
      type: '메인배너',
      variants: [
        { id: 2, replace: true, name: '글+사진 두 칸', html: hero2 },
        { id: 3, replace: true, name: '글만(색 배경)', html: hero3 },
        { id: 14, name: '제목 위 · 넓은 사진 띠', html: hero14 },
        { id: 15, name: '사진 + 겹친 안내 카드', html: hero15 },
        { id: 16, name: '상자 배너', html: hero16 },
      ],
      css: HERO_CSS,
    },
    { type: '후기', variants: [{ id: 11, name: '큰 인용 첫 화면', html: review11 }], css: REVIEW_CSS },
  ],
};
