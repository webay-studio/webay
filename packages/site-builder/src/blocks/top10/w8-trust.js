// W8 신뢰 묶음 (docs/plans/top10-designs-spec.md 3장). 이 파일은 이 몫 작업자만 고친다.
// 할 일: 후기 12, 갤러리 12, 합격실적 12, 후기 1·갤러리 9·합격실적 9·강사소개 2·공지소식 6 수정
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// 근거 캡처(…/design-assets/analysis2/quality/sheets/):
//   후기 12 = 5e64c6a07d48 (왼쪽 큰 제목 + 테두리 버튼 / 오른쪽 REVIEW 01~03 카드 3장)
//   갤러리 12 = 56d7f4a19255 (머리 좌우 → 분류 칩 → 6열 정사각 사진 + 작은 캡션 → 더 보기)
//   합격실적 12 = c096ea139edc (사진 + 글 대표 카드 → 1px 선 → 숫자 3칸)
//   강사소개 2·합격실적 9 = 28a4c8a9e294 (3:4 프로필 4열 / 어두운 바탕 큰 합계 + 4열 타일)
//   공지소식 6 = 65fcd007445c (사진 4:3 + 배지 + 제목 1줄 + 아래 선·화살표)
//   후기 1 = 최대 3열·본문 18px / 갤러리 9 = b2789da02ca3 (사진 위 겹친 설명 + 영역 아래 "전체 보기 ↗")
// 기존 모양 고치기는 새 prop 이 하나도 없으면 원래 함수를 그대로 부른다 (다른 디자인 화면이 바뀌지 않게).
import { esc, safeUrl, isBlank } from '../../util.js';
import { 강사소개, 합격실적, 후기, 갤러리 } from '../trust.js';
import { 공지소식 } from '../sections.js';
import { head, photos, stars, tags, initial } from '../parts.js';
import { paramClasses } from '../variants.js';

const list = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (v == null ? '' : String(v));
const num = (v, allowed, def) => (allowed.includes(Number(v)) ? Number(v) : def);
const pad2 = (n) => String(n).padStart(2, '0');
/** 같은 입력이면 같은 id (출력이 매번 같게) */
const hashId = (s) => { let h = 5381; for (const ch of s) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(36); };
const pic = (src, alt, cls) => (isBlank(src)
  ? `<div class="${cls} w8-ph" role="img" aria-label="${esc(alt || '사진')}"></div>`
  : `<img class="${cls}" src="${esc(safeUrl(src))}" alt="${esc(alt)}" loading="lazy">`);
const arrow = '<span class="w8-arr" aria-hidden="true">→</span>';

/** 블록 입력 항목 더하기: 원래 inputs 에 '없는 것만', 기본값 없이 (기존 props·화면 그대로). */
function addInputs(def, more) {
  for (const [k, d] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = d;
}
addInputs(후기, {
  열: { label: '한 줄 카드 수(1번): 1 / 2 / 3 (비우면 자동)', type: 'number', options: [1, 2, 3] },
  라벨: { label: '제목 위 작은 라벨(선택)', type: 'text' },
  버튼글자: { label: '버튼 글자(12번: 왼쪽 테두리 버튼)', type: 'text' },
  버튼링크: { label: '버튼 이동할 곳', type: 'link' },
});
addInputs(갤러리, {
  더보기글자: { label: '영역 아래 버튼 글자(9번, 비우면 전체 보기)', type: 'text' },
  더보기링크: { label: '"더 보기" 이동할 곳(9·12번)', type: 'link' },
});
addInputs(합격실적, {
  열: { label: '한 줄 타일 수(9번): 3 / 4 / 5', type: 'number', options: [3, 4, 5] },
  합계: { label: '위 큰 합계 숫자(9번, 예: 1,240명)', type: 'text' },
  합계글: { label: '합계 아래 한 줄(9번)', type: 'text' },
  대표사진: { label: '대표 사례 사진(12번, 첫 항목 카드)', type: 'image' },
});
addInputs(공지소식, {
  열: { label: '한 줄 카드 수(6번): 3 / 4', type: 'number', options: [3, 4] },
});

// ───────── 후기 1 고치기: 최대 3열 · 본문 18px · 따옴표 1개 ─────────
const origRv1 = 후기.variants.find((v) => v.id === 1);
const rvWho = (r) => `<span class="rv-who">${esc(r.이름 ?? '학부모')}</span>`;
const rvStars = (r) => (isBlank(r.별점) ? '' : `<span class="stars" aria-label="별점 ${esc(r.별점)}">${stars(r.별점)}</span>`);
const review1 = (c) => {
  const p = c.props;
  if (isBlank(p.열)) return origRv1.html(c);
  const cols = num(p.열, [1, 2, 3], 3);
  const cards = list(p.항목).map((r) => `<article class="rv1x-card"><span class="rv1x-q" aria-hidden="true">“</span>${rvStars(r)}<p>${esc(r.글)}</p><footer>${rvWho(r)}${tags(r.태그 ? [].concat(r.태그) : [])}</footer></article>`).join('');
  return c.wrap(`${head(c)}<div class="rv1x-grid" style="--rv-cols:${cols}">${cards}</div>`, 'rv1x');
};

// ───────── 후기 12: 왼쪽 큰 제목 / 오른쪽 3카드 ─────────
const review12 = (c) => {
  const p = c.props;
  const label = isBlank(p.라벨) ? '' : `<p class="w8-label">${esc(p.라벨)}</p>`;
  const btn = isBlank(p.버튼글자) ? '' : `<div class="rv12-btn">${c.atom('버튼', 2, { 글자: p.버튼글자, 링크: p.버튼링크 || '#' })}</div>`;
  const left = `<div class="sec-head rv12-head${label ? ' has-label' : ''}">${label}${c.atom('제목', 2, { 글: p.제목 })}${isBlank(p.소개) ? '' : c.atom('본문', 1, { 글: p.소개 })}${btn}</div>`;
  const cards = list(p.항목).slice(0, 3).map((r, i) => {
    const more = isBlank(r.링크) ? '' : `<a class="rv12-more" href="${esc(safeUrl(r.링크))}">후기 보기${arrow}</a>`;
    return `<article class="rv12-card"><p class="rv12-no">REVIEW ${pad2(i + 1)}</p><span class="rv12-q" aria-hidden="true">“</span>${isBlank(r.제목) ? '' : `<h3 class="rv12-t">${esc(r.제목)}</h3>`}<p class="rv12-txt">${esc(r.글)}</p><footer>${rvWho(r)}${more}</footer></article>`;
  }).join('');
  return c.wrap(`<div class="rv12-grid">${left}<div class="rv12-cards">${cards}</div></div>`);
};

// ───────── 갤러리 9 고치기: 사진 위 겹친 설명 · 영역 아래 "전체 보기 ↗" ─────────
const origGl9 = 갤러리.variants.find((v) => v.id === 9);
const gl9Cls = paramClasses({ cols: 4, card: 'card' });
const gallery9 = (c) => {
  const p = c.props;
  if (isBlank(p.더보기글자) && isBlank(p.더보기링크)) return origGl9.html(c);
  const figs = photos(p.항목).map((x) => `<figure class="gl-card gl9-fig"><img src="${esc(safeUrl(x.그림))}" alt="${esc(x.설명)}" loading="lazy">${isBlank(x.설명) ? '' : `<figcaption>${esc(x.설명)}</figcaption>`}</figure>`).join('');
  const more = `<div class="gl9-more"><a class="a-btn line" href="${esc(safeUrl(p.더보기링크 || '#'))}">${esc(isBlank(p.더보기글자) ? '전체 보기' : p.더보기글자)}<span aria-hidden="true">↗</span></a></div>`;
  return c.wrap(`${head(c)}<div class="gl-grid gl9-grid">${figs}</div>${more}`, `${gl9Cls} gl9x`);
};

// ───────── 갤러리 12: 분류 칩(라디오 + CSS) · 6열 정사각 ─────────
const GL12_MAX = 8; // 분류 칩 최대 수 (CSS 규칙도 이 수만큼 만든다)
const gallery12 = (c) => {
  const p = c.props;
  const items = photos(p.항목);
  const cats = [...new Set(items.map((x) => str(x.분류).trim()).filter(Boolean))].slice(0, GL12_MAX);
  const id = `gl12-${hashId(items.map((x) => x.그림).join('|') + str(p.제목))}`;
  const kOf = (x) => cats.indexOf(str(x.분류).trim()) + 1; // 0 = 분류 없음
  let filter = '';
  if (cats.length > 1) {
    const all = ['전체', ...cats];
    const radios = all.map((_, i) => `<input type="radio" class="gl12-r k${i}" name="${id}" id="${id}-${i}"${i === 0 ? ' checked' : ''}>`).join('');
    const chips = `<div class="gl12-chips" role="group" aria-label="분류 고르기">${all.map((t, i) => `<label for="${id}-${i}" class="k${i}">${esc(t)}</label>`).join('')}</div>`;
    filter = radios + chips;
  }
  const count = new Map();
  const figs = items.map((x) => {
    const k = kOf(x);
    const n = (count.get(k) ?? 0) + 1; count.set(k, n);
    const cap = [k ? cats[k - 1] : '', pad2(n)].filter(Boolean).join(' / ');
    return `<figure class="k${k}"><img src="${esc(safeUrl(x.그림))}" alt="${esc(x.설명 || cap)}" loading="lazy"><figcaption>${esc(cap)}</figcaption></figure>`;
  }).join('');
  const more = isBlank(p.더보기링크) ? '' : `<p class="gl12-more"><a href="${esc(safeUrl(p.더보기링크))}">더 보기${arrow}</a></p>`;
  return c.wrap(`${head(c)}${filter}<div class="gl12-grid">${figs}</div>${more}`, 'head-side');
};

// ───────── 합격실적 9 고치기: 위 큰 합계 · 4열 같은 크기 타일 ─────────
const origRs9 = 합격실적.variants.find((v) => v.id === 9);
const results9 = (c) => {
  const p = c.props;
  if (isBlank(p.열) && isBlank(p.합계) && isBlank(p.합계글)) return origRs9.html(c);
  const cols = num(p.열, [3, 4, 5], 4);
  const total = isBlank(p.합계) && isBlank(p.합계글) ? '' : `<div class="rs9-total">${isBlank(p.합계) ? '' : `<b>${esc(p.합계)}</b>`}${isBlank(p.합계글) ? '' : `<span>${esc(p.합계글)}</span>`}</div>`;
  const tiles = list(p.항목).map((r) => `<div class="rs9-tile"><b>${esc(isBlank(r.숫자) ? r.연도 : r.숫자)}</b><span>${esc(r.제목)}</span></div>`).join('');
  return c.wrap(`${head(c)}${total}<div class="rs9-tiles" style="--rs-cols:${cols}">${tiles}</div>`, 'rs9x');
};

// ───────── 합격실적 12: 대표 사례 카드 + 숫자 3칸 ─────────
const results12 = (c) => {
  const p = c.props;
  const [lead, ...rest] = list(p.항목);
  const l = lead ?? {};
  const label = [l.연도, l.분류].filter((x) => !isBlank(x)).map(esc).join(' · ');
  const link = isBlank(l.링크) ? '' : `<a class="rs12-link" href="${esc(safeUrl(l.링크))}">자세히 보기${arrow}</a>`;
  const card = `<article class="rs12-card${isBlank(p.대표사진) ? ' no-pic' : ''}">${isBlank(p.대표사진) ? '' : `<div class="rs12-pic">${pic(p.대표사진, str(l.제목), 'rs12-img')}</div>`}<div class="rs12-body">${label ? `<p class="rs12-label">${label}</p>` : ''}<h3>${esc(l.제목)}</h3>${isBlank(l.글) ? '' : `<p class="rs12-txt">${esc(l.글)}</p>`}${link}</div></article>`;
  const cells = rest.slice(0, 3).map((r) => {
    const big = isBlank(r.숫자) ? r.제목 : r.숫자;
    const desc = isBlank(r.숫자) ? r.글 : [r.제목, r.글].filter((x) => !isBlank(x)).join(' · ');
    return `<div class="rs12-cell"><b>${esc(big)}</b>${isBlank(desc) ? '' : `<span>${esc(desc)}</span>`}</div>`;
  }).join('');
  return c.wrap(`${head(c)}${card}${cells ? `<div class="rs12-nums">${cells}</div>` : ''}`);
};

// ───────── 강사소개 2 고치기: 3:4 사진 · 최대 4열 · 이름 + 직함 / 오른쪽 소속 ─────────
const origTc2 = 강사소개.variants.find((v) => v.id === 2);
const teacher2 = (c) => {
  const items = list(c.props.항목);
  if (!items.some((t) => !isBlank(t?.직함) || !isBlank(t?.소속))) return origTc2.html(c);
  const cards = items.map((t) => {
    const photo = isBlank(t.사진) ? `<div class="tc2x-pic w8-ph" role="img" aria-label="${esc(t.이름)} 강사"><span>${initial(t.이름)}</span></div>` : `<img class="tc2x-pic" src="${esc(safeUrl(t.사진))}" alt="${esc(str(t.이름))} 강사" loading="lazy">`;
    const name = `<div class="tc2x-name"><h4>${esc(t.이름)}${isBlank(t.직함) ? '' : ` <small>${esc(t.직함)}</small>`}</h4>${isBlank(t.소속) ? '' : `<span class="tc2x-org">${esc(t.소속)}</span>`}</div>`;
    const bio = list(t.약력).length ? `<ul>${list(t.약력).map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : '';
    const tg = list(t.과목).length ? `<div class="tags">${tags(t.과목)}</div>` : '';
    return `<article class="tc tc2x">${photo}<div class="tc-body">${name}${tg}${bio}</div></article>`;
  }).join('');
  return c.wrap(`${head(c)}<div class="tr-grid tc2x-grid">${cards}</div>`, 'tc2x-sec');
};

// ───────── 공지소식 6 고치기: 3~4열 · 사진 4:3 · 배지 · 제목 1줄 · 아래 선 + → ─────────
const origNt6 = 공지소식.variants.find((v) => v.id === 6);
const noticeItems = (props) => {
  const all = list(props.항목).map((n) => (typeof n === 'string' ? { 제목: n } : n ?? {}));
  all.sort((a, b) => Number(!!b.고정) - Number(!!a.고정)); // 고정 공지 먼저 (나머지 순서 유지)
  return all;
};
const notice6 = (c) => {
  const p = c.props;
  const items = noticeItems(p);
  if (isBlank(p.열) && !items.some((n) => list(n.배지).length || !isBlank(n.배지) || !isBlank(n.사진))) return origNt6.html(c);
  const cols = num(p.열, [3, 4], 3);
  const want = Number(p.개수) || cols;
  const shown = items.slice(0, Math.max(cols, Math.floor(want / cols) * cols));
  const cards = shown.map((n) => {
    const badges = [...(n.고정 ? ['고정'] : []), ...[].concat(n.배지 ?? [])].filter((b) => !isBlank(b)).slice(0, 2);
    const inner = `${pic(n.사진, str(n.제목), 'nt6-img')}<div class="nt6-body">${badges.length ? `<div class="nt6-badges">${badges.map((b, i) => `<span class="nt6-badge${i === 0 && n.고정 ? ' pin' : ''}">${esc(b)}</span>`).join('')}</div>` : ''}<h4 class="nt6-t">${esc(n.제목)}</h4><div class="nt6-foot"><time>${esc(n.날짜 ?? '')}</time>${arrow}</div></div>`;
    return `<article class="nt6-card">${isBlank(n.링크) ? `<div class="nt6-in">${inner}</div>` : `<a class="nt6-in" href="${esc(safeUrl(n.링크))}">${inner}</a>`}</article>`;
  }).join('');
  return c.wrap(`<div class="sec-head">${c.atom('제목', 2, { 글: p.제목 })}</div><div class="nt6-grid" style="--nt-cols:${cols}">${cards}</div>`, 'nt6x');
};

// ───────── CSS (색·글꼴·모서리·그림자는 변수만) ─────────
const COMMON = `.w8-ph { background: var(--brand-soft); }
.w8-arr { display: inline-block; margin-left: 6px; transition: transform .2s ease; }
a:hover > .w8-arr, a:hover .w8-arr { transform: translateX(3px); }`;

const REVIEW_CSS = `${COMMON}
/* 후기 1 고침 (열 지정 시): 최대 3열, 본문 18px, 따옴표 장식 1개 */
.sec-reviews.rv1x .rv1x-grid { display: grid; grid-template-columns: repeat(var(--rv-cols, 3), minmax(0, 1fr)); gap: 24px; }
.sec-reviews.rv1x .rv1x-card { position: relative; display: flex; flex-direction: column; margin: 0; padding: 36px 28px 24px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); }
.sec-reviews.rv1x .rv1x-q { font-family: var(--font-head); font-size: 56px; line-height: .6; height: 28px; color: var(--brand-text); opacity: .3; }
.sec-reviews.rv1x .rv1x-card p { flex: 1; margin: 12px 0 20px; font-size: 18px; line-height: 1.75; color: var(--text); }
.sec-reviews.rv1x .rv1x-card footer { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding-top: 16px; border-top: 1px solid var(--line); }
@media (max-width: 900px) { .sec-reviews.rv1x .rv1x-grid { grid-template-columns: repeat(min(var(--rv-cols, 3), 2), minmax(0, 1fr)); } }
@media (max-width: 640px) { .sec-reviews.rv1x .rv1x-grid { grid-template-columns: 1fr; gap: 16px; } .sec-reviews.rv1x .rv1x-card p { font-size: 17px; } }
/* 후기 12: 왼쪽 큰 제목(4) / 오른쪽 카드 3장(8) */
.sec-reviews.v12 .rv12-grid { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 8fr); gap: clamp(32px, 5vw, 72px); align-items: start; }
.sec-reviews.v12 .rv12-head { margin: 0; text-align: left; }
.sec-reviews.v12 .rv12-head.has-label::before { content: none; }
.sec-reviews.v12 .w8-label { margin: 0 0 14px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); line-height: 1.4; color: var(--brand-text); text-transform: uppercase; }
.sec-reviews.v12 .rv12-head .a-title { white-space: pre-line; font-size: var(--h-sec); }
.sec-reviews.v12 .rv12-head .a-text { color: var(--muted); }
.sec-reviews.v12 .rv12-btn { margin-top: 28px; }
.sec-reviews.v12 .rv12-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.sec-reviews.v12 .rv12-card { display: flex; flex-direction: column; min-width: 0; padding: 24px 22px 18px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); transition: box-shadow .25s ease, transform .25s ease; }
.sec-reviews.v12 .rv12-card:hover { box-shadow: var(--shadow-hover); transform: translateY(-3px); }
.sec-reviews.v12 .rv12-no { margin: 0 0 18px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); color: var(--brand-text); }
.sec-reviews.v12 .rv12-q { font-family: var(--font-head); font-size: 40px; line-height: .6; height: 20px; color: var(--muted); opacity: .5; }
.sec-reviews.v12 .rv12-t { margin: 10px 0 10px; font-size: var(--h-card); font-weight: 700; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sec-reviews.v12 .rv12-txt { flex: 1; margin: 10px 0 20px; font-size: 15px; line-height: 1.7; color: var(--muted); }
.sec-reviews.v12 .rv12-card footer { display: flex; justify-content: space-between; align-items: center; gap: 8px; min-height: 44px; padding-top: 12px; border-top: 1px solid var(--line); }
.sec-reviews.v12 .rv12-more { display: inline-flex; align-items: center; min-height: 44px; font-size: 14px; font-weight: 600; color: var(--text); text-decoration: none; white-space: nowrap; }
@media (max-width: 1024px) { .sec-reviews.v12 .rv12-grid { grid-template-columns: 1fr; } }
@media (max-width: 760px) { .sec-reviews.v12 .rv12-cards { grid-template-columns: 1fr; } }`;

const GALLERY_CSS = `${COMMON}
/* 갤러리 9 고침 (더보기 지정 시): 사진 위 겹친 설명 + 아래 버튼 */
.sec-gallery.gl9x .gl9-fig { position: relative; padding: 0; overflow: hidden; }
.sec-gallery.gl9x .gl9-fig img { display: block; border-radius: 0; aspect-ratio: 4 / 3; transition: transform .5s ease; }
.sec-gallery.gl9x .gl9-fig:hover img { transform: scale(1.03); }
.sec-gallery.gl9x .gl9-fig figcaption { position: absolute; left: 0; right: 0; bottom: 0; margin: 0; padding: 40px 16px 14px; font-size: 14px; font-weight: 600; color: var(--dark-text); background: linear-gradient(transparent, color-mix(in srgb, var(--dark-bg) 82%, transparent)); text-align: left; }
.sec-gallery.gl9x .gl9-more { display: flex; justify-content: center; margin-top: 40px; }
.sec-gallery.gl9x .gl9-more .a-btn { gap: 10px; }
@media (max-width: 760px) { .sec-gallery.gl9x .gl9-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; } .sec-gallery.gl9x .gl9-fig figcaption { padding: 28px 10px 10px; font-size: 13px; } }
/* 갤러리 12: 분류 칩 + 6열 정사각 */
.sec-gallery.v12 .gl12-r { position: absolute; opacity: 0; pointer-events: none; }
.sec-gallery.v12 .gl12-chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 24px; }
.sec-gallery.v12 .gl12-chips label { display: inline-flex; align-items: center; min-height: 40px; padding: 0 18px; border: 1px solid var(--line); border-radius: 99px; font-size: 14px; font-weight: 600; color: var(--text); cursor: pointer; white-space: nowrap; transition: background .2s ease, border-color .2s ease, color .2s ease; }
.sec-gallery.v12 .gl12-chips label:hover { border-color: var(--text); }
.sec-gallery.v12 .gl12-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; }
.sec-gallery.v12 .gl12-grid figure { margin: 0; min-width: 0; }
.sec-gallery.v12 .gl12-grid img { display: block; aspect-ratio: 1 / 1; border-radius: var(--radius); }
.sec-gallery.v12 .gl12-grid figcaption { margin-top: 8px; font-size: 12px; letter-spacing: .02em; color: var(--muted); }
.sec-gallery.v12 .gl12-more { display: flex; justify-content: flex-end; margin: 28px 0 0; }
.sec-gallery.v12 .gl12-more a { display: inline-flex; align-items: center; min-height: 44px; font-weight: 600; color: var(--text); text-decoration: none; }
${Array.from({ length: GL12_MAX + 1 }, (_, i) => `.sec-gallery.v12 .gl12-r.k${i}:checked ~ .gl12-chips label.k${i} { background: var(--text); border-color: var(--text); color: var(--bg); }`).join('\n')}
${Array.from({ length: GL12_MAX }, (_, j) => `.sec-gallery.v12 .gl12-r.k${j + 1}:checked ~ .gl12-grid > figure:not(.k${j + 1}) { display: none; }`).join('\n')}
.sec-gallery.v12 .gl12-r:focus-visible ~ .gl12-chips { outline: 2px solid var(--brand-text); outline-offset: 4px; border-radius: 99px; }
@media (max-width: 1024px) { .sec-gallery.v12 .gl12-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
@media (max-width: 640px) { .sec-gallery.v12 .gl12-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; } .sec-gallery.v12 .gl12-chips { flex-wrap: nowrap; overflow-x: auto; padding-bottom: 4px; } }`;

const RESULTS_CSS = `${COMMON}
/* 합격실적 9 고침: 큰 합계 + 같은 크기 타일 N열 (월계 장식 없음) */
.sec-results.rs9x .rs9-total { display: flex; flex-direction: column; align-items: center; gap: 8px; margin: 0 0 40px; text-align: center; }
.sec-results.rs9x .rs9-total b { font-family: var(--font-head); font-size: clamp(44px, 7vw, 80px); font-weight: 800; line-height: 1.05; letter-spacing: -.02em; color: var(--text); }
.sec-results.rs9x .rs9-total span { font-size: 16px; color: var(--muted); }
.sec-results.rs9x .rs9-tiles { display: grid; grid-template-columns: repeat(var(--rs-cols, 4), minmax(0, 1fr)); gap: 12px; }
.sec-results.rs9x .rs9-tile { display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 6px; min-height: 120px; padding: 20px 12px; text-align: center; background: var(--surface); border: var(--card-line); border-radius: var(--radius); }
.sec-results.rs9x .rs9-tile b { font-size: clamp(22px, 2.4vw, 30px); line-height: 1.2; color: var(--text); }
.sec-results.rs9x .rs9-tile span { font-size: 14px; color: var(--muted); overflow-wrap: anywhere; }
@media (max-width: 760px) { .sec-results.rs9x .rs9-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); } .sec-results.rs9x .rs9-tile { min-height: 100px; } }
/* 합격실적 12: 대표 사례 카드(사진 / 글) → 1px 선 → 숫자 3칸 */
.sec-results.v12 .rs12-card { display: grid; grid-template-columns: minmax(0, 11fr) minmax(0, 9fr); overflow: hidden; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); }
.sec-results.v12 .rs12-card.no-pic { grid-template-columns: 1fr; }
.sec-results.v12 .rs12-pic { min-height: 240px; }
.sec-results.v12 .rs12-img { display: block; width: 100%; height: 100%; aspect-ratio: 16 / 10; object-fit: cover; }
.sec-results.v12 .rs12-body { display: flex; flex-direction: column; justify-content: center; padding: clamp(24px, 4vw, 48px); }
.sec-results.v12 .rs12-label { margin: 0 0 10px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); color: var(--muted); }
.sec-results.v12 .rs12-body h3 { margin: 0 0 12px; font-size: var(--h-card); font-weight: 700; line-height: 1.4; }
.sec-results.v12 .rs12-txt { margin: 0 0 20px; font-size: 15px; line-height: 1.7; color: var(--muted); }
.sec-results.v12 .rs12-link { display: inline-flex; align-items: center; align-self: flex-start; min-height: 44px; font-weight: 600; color: var(--text); text-decoration: none; }
.sec-results.v12 .rs12-nums { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 32px; margin-top: 40px; padding-top: 32px; border-top: 1px solid var(--line); }
.sec-results.v12 .rs12-cell b { display: block; margin-bottom: 8px; font-size: 28px; font-weight: 800; line-height: 1.25; color: var(--text); overflow-wrap: anywhere; }
.sec-results.v12 .rs12-cell span { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 14px; line-height: 1.6; color: var(--muted); }
@media (max-width: 760px) { .sec-results.v12 .rs12-card { grid-template-columns: 1fr; } .sec-results.v12 .rs12-pic { min-height: 0; } .sec-results.v12 .rs12-nums { grid-template-columns: 1fr; gap: 20px; margin-top: 28px; padding-top: 24px; } .sec-results.v12 .rs12-cell b { font-size: 24px; margin-bottom: 4px; } }`;

const TEACHER_CSS = `${COMMON}
/* 강사소개 2 고침 (직함·소속 있을 때): 사진 3:4, 최대 4열, 이름 + 직함 / 오른쪽 소속 */
.sec-teachers .tc2x-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px; }
.sec-teachers .tc2x { display: flex; flex-direction: column; border: var(--card-line); }
.sec-teachers .tc2x .tc2x-pic { display: flex; align-items: center; justify-content: center; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; object-position: top; font-size: 3rem; font-weight: 800; color: var(--brand-text); }
.sec-teachers .tc2x .tc-body { flex: 1; padding: 18px 20px 20px; }
.sec-teachers .tc2x-name { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-bottom: 8px; }
.sec-teachers .tc2x-name h4 { margin: 0; min-width: 0; }
.sec-teachers .tc2x-name small { margin-left: 4px; font-size: 13px; font-weight: 500; color: var(--muted); }
.sec-teachers .tc2x-org { flex: none; max-width: 50%; font-size: 13px; color: var(--muted); text-align: right; overflow-wrap: anywhere; }
@media (max-width: 1024px) { .sec-teachers .tc2x-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 760px) { .sec-teachers .tc2x-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; } .sec-teachers .tc2x .tc-body { padding: 14px; } .sec-teachers .tc2x-name { flex-direction: column; gap: 2px; } .sec-teachers .tc2x-org { max-width: none; text-align: left; } .sec-teachers .tc2x ul { font-size: 13px; } }`;

const NOTICE_CSS = `${COMMON}
/* 공지소식 6 고침: 3~4열 · 사진 4:3 · 배지 1~2 · 제목 1줄 · 아래 선 + → */
.sec-notice.nt6x .nt6-grid { display: grid; grid-template-columns: repeat(var(--nt-cols, 3), minmax(0, 1fr)); gap: 20px; }
.sec-notice.nt6x .nt6-card { min-width: 0; overflow: hidden; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); transition: transform .25s ease, box-shadow .25s ease; }
.sec-notice.nt6x .nt6-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-hover); }
.sec-notice.nt6x .nt6-in { display: flex; flex-direction: column; height: 100%; color: var(--text); text-decoration: none; }
.sec-notice.nt6x .nt6-img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
.sec-notice.nt6x .nt6-body { display: flex; flex-direction: column; flex: 1; padding: 18px 20px 0; }
.sec-notice.nt6x .nt6-badges { display: flex; gap: 6px; margin-bottom: 10px; }
.sec-notice.nt6x .nt6-badge { padding: 3px 10px; border-radius: 99px; font-size: 12px; font-weight: 700; background: var(--brand-soft); color: var(--brand-text); }
.sec-notice.nt6x .nt6-badge.pin { background: var(--brand); color: var(--brand-contrast); }
.sec-notice.nt6x .nt6-t { flex: 1; margin: 0 0 16px; font-size: 17px; font-weight: 700; line-height: 1.45; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sec-notice.nt6x .nt6-foot { display: flex; justify-content: space-between; align-items: center; min-height: 48px; border-top: 1px solid var(--line); color: var(--muted); }
.sec-notice.nt6x .nt6-in:hover .w8-arr { transform: translateX(3px); color: var(--text); }
@media (max-width: 1024px) { .sec-notice.nt6x .nt6-grid { grid-template-columns: repeat(min(var(--nt-cols, 3), 2), minmax(0, 1fr)); } }
@media (max-width: 560px) { .sec-notice.nt6x .nt6-grid { grid-template-columns: 1fr; gap: 16px; } }`;

export default {
  blocks: [],
  shapes: [
    {
      type: '후기',
      variants: [
        { id: 1, replace: true, name: '카드 격자', html: review1 },
        { id: 12, name: '왼쪽 제목 + 3카드', html: review12 },
      ],
      css: REVIEW_CSS,
    },
    {
      type: '갤러리',
      variants: [
        { id: 9, replace: true, name: '4칸 카드', html: gallery9 },
        { id: 12, name: '필터 칩 6열', html: gallery12 },
      ],
      css: GALLERY_CSS,
    },
    {
      type: '합격실적',
      variants: [
        { id: 9, replace: true, name: '5칸 숫자 타일', html: results9 },
        { id: 12, name: '대표 사례 + 숫자 줄', html: results12 },
      ],
      css: RESULTS_CSS,
    },
    { type: '강사소개', variants: [{ id: 2, replace: true, name: '격자', html: teacher2 }], css: TEACHER_CSS },
    { type: '공지소식', variants: [{ id: 6, replace: true, name: '사진 3칸 카드', html: notice6 }], css: NOTICE_CSS },
  ],
};
