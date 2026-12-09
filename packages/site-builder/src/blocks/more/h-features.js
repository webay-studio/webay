// T-104 모양 늘리기 묶음 (h-features). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md.
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// T-113 특장점·바로가기카드·자주묻는질문·지점안내 (variants_r0.12.json).
// 특장점 6~21 (16개) ← kinds['특장점·학습시스템'] 반복 군집 17가지.
//   건너뛴 군집: 1번째(제목 + 카드 몇 개 → 기존 1·5), 10번째(단계 원 + 화살표 → 입학절차·방법공식 블록과 겹침).
// 바로가기카드 2~4 (3개) ← kinds['퀵메뉴(바로가기 아이콘)'] 반복 2가지 + 한 곳 모양 1가지.
// 자주묻는질문 4~7 (4개) ← kinds['자주 묻는 질문(FAQ)'] 반복 5가지. 건너뛴 군집: 1번째(왼쪽/가운데 펼침 목록 → 기존 1·2).
// 지점안내 4~5 (2개) ← kinds['지점·캠퍼스 안내'] 반복 3가지(사진 카드 → 기존 1, 넘김 → 기존 1·3) + 한 곳 모양 1가지.
// 모양(배치·비율·칸 수)만 참고했다. 학원 실제 사진·로고·문구는 쓰지 않는다. 빈 값은 그 조각을 빼고 그린다.
import { esc, safeUrl, telHref, isBlank, isPlainObject } from '../../util.js';
import { list, str, photos, img, mapLink } from '../parts.js';

const S = (p) => `shots/${p}.jpg`;

// ───────── 공용 조각 ─────────
const two = (i) => String(i + 1).padStart(2, '0');
const em = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
const br = (s) => esc(s).replace(/\r?\n/g, '<br>');
const para = (s, cls = '') => (isBlank(s) ? '' : `<p${cls ? ` class="${cls}"` : ''}>${br(s)}</p>`);
const hash = (s) => { let h = 5381; for (const ch of s) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(36); };
const goArrow = (link) => (str(link).startsWith('#') ? '→' : '↗');
const linkOr = (link, inner, cls) => (isBlank(link) ? `<div class="${cls}">${inner}</div>` : `<a class="${cls}" href="${esc(safeUrl(link))}">${inner}</a>`);

const ICONS = {
  과녁: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  설계: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  반복: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5"/><path d="M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5"/><path d="M4 20v-4.5h4.5"/>',
  책: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5"/>',
  그래프: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
  사람: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.3"/><path d="M15.5 14.2A4.5 4.5 0 0 1 20.5 19"/>',
  시계: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  별: '<path d="M12 3.8l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z"/>',
  체크: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.2l2.4 2.4 4.6-4.9"/>',
  말: '<path d="M4 5h16v11H9l-5 4V5z"/>',
  달력: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  종: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  위치: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>',
  전화: '<path d="M6.5 4h3l1.5 4-2 1.3a11 11 0 0 0 5.7 5.7L16 13l4 1.5v3A2 2 0 0 1 18 19.5 14.5 14.5 0 0 1 4.5 6 2 2 0 0 1 6.5 4Z"/>',
  연필: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',
  건물: '<path d="M4 20V6l8-3v17M12 9l8 3v8M2 20h20M7 8h2M7 12h2M7 16h2M15 14h2M15 17h2"/>',
  화살: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  재생: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M10.5 9.5v5l4-2.5z"/>',
  사진: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="M21 16l-5.2-5.2L6 19"/>',
};
const CYCLE = ['과녁', '설계', '반복', '책', '그래프', '사람', '시계', '별'];
const svg = (name, size = 24) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] ?? ICONS.체크}</svg>`;
/** 항목.아이콘 이 아는 이름이면 선 그림, 다른 글자(이모지 등)면 그대로, 비면 차례대로 */
const fIcon = (it, i, size = 24) => {
  const n = str(it?.아이콘).trim();
  if (ICONS[n]) return svg(n, size);
  if (n) return `<span class="hf-emo">${esc(n)}</span>`;
  return svg(CYCLE[i % CYCLE.length], size);
};
const CHECK = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';
const checks = (arr, cls = 'hf-checks') => {
  const xs = list(arr).filter((s) => !isBlank(s));
  return xs.length ? `<ul class="${cls}">${xs.map((s) => `<li>${CHECK}<span>${esc(s)}</span></li>`).join('')}</ul>` : '';
};

// ═════════ 특장점 ═════════
const fItems = (c) => list(c.props.항목).filter((it) => isPlainObject(it) && !(isBlank(it.제목) && isBlank(it.글)));
/** 섹션 머리 (W3 와 같은 클래스): 라벨 + 제목(둘째 줄 강조) + 소개 */
const fHead = (c, { intro = true, cls = '' } = {}) => {
  const p = c.props;
  const lab = isBlank(p.라벨) ? '' : `<p class="tt-label">${esc(p.라벨)}</p>`;
  const [first, ...rest] = str(p.제목).split(/\r?\n/);
  const title = isBlank(p.제목) ? '' : `<h2 class="a-title t2">${em(first)}${rest.length ? `<br><span class="ln2">${rest.map(em).join('<br>')}</span>` : ''}</h2>`;
  const sub = intro && !isBlank(p.소개) ? c.atom('본문', 1, { 글: p.소개 }) : '';
  if (!lab && !title && !sub) return '';
  return `<div class="sec-head${lab ? ' has-label' : ''}${cls ? ` ${cls}` : ''}">${lab}${title}${sub}</div>`;
};
/** 항목 사진 → 학원 사진(돌려 씀) → 없음 */
const fPic = (c, it, i) => {
  const own = photos(it?.사진)[0];
  if (own) return own;
  const shared = photos(c.academy?.사진);
  return shared.length ? shared[i % shared.length] : null;
};
const fPhotoBox = (c, it, i, cls) => {
  const p = fPic(c, it, i);
  return p ? `<div class="${cls}">${img(p, 'hf-img')}</div>` : `<div class="${cls} hf-noimg" role="img" aria-label="사진 자리">${fIcon(it, i, 32)}</div>`;
};
const fLink = (c, cls = 'hf-link') => (isBlank(c.props.링크) ? '' : `<a class="${cls}" href="${esc(safeUrl(c.props.링크))}">${esc(isBlank(c.props.링크글자) ? '자세히 보기' : c.props.링크글자)}<span aria-hidden="true"> ${goArrow(c.props.링크)}</span></a>`);
const h3 = (it) => (isBlank(it.제목) ? '' : `<h3>${esc(it.제목)}</h3>`);

// 6 색 윗선 아이콘 카드 (군집 3, 12곳)
const f6 = (c) => c.wrap(`${fHead(c)}<div class="hf6-grid">${fItems(c).map((it, i) => `<article class="hf6-card"><div class="hf6-top"><span class="hf-ic">${fIcon(it, i, 20)}</span>${h3(it)}</div>${para(it.글)}${isBlank(it.라벨) ? '' : `<p class="hf6-tag">${esc(it.라벨)}</p>`}</article>`).join('')}</div>`);

// 7 왼쪽 그림판 · 오른쪽 목록 (군집 2, 13곳)
const f7 = (c) => {
  const xs = fItems(c);
  const pic = photos(c.academy?.사진)[0];
  const vis = pic
    ? `<div class="hf7-vis">${img(pic, 'hf-img')}</div>`
    : `<div class="hf7-vis hf7-board" aria-hidden="true">${xs.slice(0, 6).map((it, i) => `<span>${fIcon(it, i, 28)}</span>`).join('')}</div>`;
  return c.wrap(`<div class="hf7-wrap">${vis}<div class="hf7-txt">${fHead(c)}<ol class="hf7-list">${xs.map((it, i) => `<li><span class="hf-ic">${fIcon(it, i, 20)}</span><div>${h3(it)}${para(it.글)}</div></li>`).join('')}</ol>${fLink(c)}</div></div>`);
};

// 8 왼쪽 글 · 아이콘 카드 줄 (군집 4, 5곳)
const f8 = (c) => c.wrap(`<div class="hf8-wrap"><div class="hf8-side">${fHead(c)}${fLink(c)}</div><ul class="hf8-stack">${fItems(c).map((it, i) => `<li><span class="hf8-ic">${fIcon(it, i, 20)}</span><div>${h3(it)}${para(it.글)}</div></li>`).join('')}</ul></div>`);

// 9 알약 라벨 · 오른쪽 사진 (군집 5, 5곳)
const f9 = (c) => {
  const xs = fItems(c);
  const chips = xs.map((it) => it.라벨).filter((s) => !isBlank(s));
  const chipHtml = chips.length ? `<ul class="hf9-chips">${chips.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : '';
  const rows = `<ul class="hf9-rows">${xs.map((it) => `<li>${CHECK}<div>${isBlank(it.제목) ? '' : `<b>${esc(it.제목)}</b>`}${para(it.글)}</div></li>`).join('')}</ul>`;
  return c.wrap(`<div class="hf9-wrap"><div class="hf9-txt">${fHead(c)}${rows}${fLink(c, 'hf-link hf-btn')}</div><div class="hf9-vis">${fPhotoBox(c, xs[0], 0, 'hf9-ph')}${chipHtml}</div></div>`);
};

// 10 위 탭 · 항목 하나씩 (군집 6, 4곳) — 라디오 + CSS, 스크립트 없음
const MAX_TABS = 8;
const f10 = (c) => {
  const xs = fItems(c).slice(0, MAX_TABS);
  const key = `hf10${hash(xs.map((it) => str(it.제목)).join('|'))}`;
  const radios = xs.map((_, i) => `<input class="hf10-r" type="radio" name="${key}" id="${key}-${i}"${i ? '' : ' checked'}>`).join('');
  const tabs = `<div class="hf10-tabs">${xs.map((it, i) => `<label for="${key}-${i}">${esc(isBlank(it.제목) ? two(i) : it.제목)}</label>`).join('')}</div>`;
  const panels = xs.map((it, i) => {
    const pic = photos(it.사진)[0];
    return `<div class="hf10-p${pic ? ' has-pic' : ''}"><div class="hf10-body"><span class="hf-ic">${fIcon(it, i, 22)}</span>${isBlank(it.라벨) ? '' : `<p class="hf10-lab">${esc(it.라벨)}</p>`}${para(it.글, 'hf10-lead')}${checks(it.목록, 'hf-checks hf10-boxes')}</div>${pic ? img(pic, 'hf-img hf10-img') : ''}</div>`;
  }).join('');
  return c.wrap(`${fHead(c, { cls: 'hf-center' })}<div class="hf10-box">${radios}${tabs}<div class="hf10-panels">${panels}</div></div>`);
};
const TAB10_CSS = Array.from({ length: MAX_TABS }, (_, i) => `.sec-feat.v10 .hf10-r:nth-of-type(${i + 1}):checked ~ .hf10-panels > .hf10-p:nth-child(${i + 1}) { display: grid; }
.sec-feat.v10 .hf10-r:nth-of-type(${i + 1}):checked ~ .hf10-tabs > label:nth-child(${i + 1}) { background: color-mix(in srgb, var(--brand) 78%, #000000); }
.sec-feat.v10 .hf10-r:nth-of-type(${i + 1}):checked ~ .hf10-tabs > label:nth-child(${i + 1})::after { opacity: 1; }
.sec-feat.v10 .hf10-r:nth-of-type(${i + 1}):focus-visible ~ .hf10-tabs > label:nth-child(${i + 1}) { outline: 2px solid var(--brand-text); outline-offset: 2px; }`).join('\n');

// 11 대표색 판 · 큰 글 줄 (군집 7, 4곳)
const f11 = (c) => {
  const p = c.props;
  const xs = fItems(c);
  const lab = isBlank(p.라벨) ? '' : `<p class="hf11-lab">${esc(p.라벨)}</p>`;
  const title = isBlank(p.제목) ? '' : `<h2 class="hf11-q">${br(p.제목)}</h2>`;
  return c.wrap(`<div class="hf11-board">${lab}${title}<ul class="hf11-lines">${xs.map((it) => `<li><b>${esc(isBlank(it.제목) ? it.글 : it.제목)}</b>${isBlank(it.제목) || isBlank(it.글) ? '' : `<span>${esc(it.글)}</span>`}</li>`).join('')}</ul>${para(p.소개, 'hf11-end')}</div>`);
};

// 12 사진 카드 3칸 (군집 8, 3곳)
const f12 = (c) => c.wrap(`${fHead(c)}<div class="hf12-grid">${fItems(c).map((it, i) => `<article class="hf12-card">${fPhotoBox(c, it, i, 'hf12-ph')}<div class="hf12-txt">${isBlank(it.라벨) ? '' : `<p class="hf12-tag">${esc(it.라벨)}</p>`}${h3(it)}${para(it.글)}</div></article>`).join('')}</div>`);

// 13 어두운 판 아이콘 격자 (군집 9, 3곳)
const f13 = (c) => c.wrap(`${fHead(c)}<ul class="hf13-grid">${fItems(c).map((it, i) => `<li><span class="hf13-ic">${fIcon(it, i, 28)}</span>${h3(it)}${para(it.글)}</li>`).join('')}</ul>`, 'dark');

// 14 왼쪽 제목 · 사진 카드 줄 (군집 11, 3곳)
const f14 = (c) => c.wrap(`<div class="hf14-wrap"><div class="hf14-side">${fHead(c)}${fLink(c, 'hf-link hf-pill')}</div><div class="hf14-row">${fItems(c).map((it, i) => `<figure class="hf14-card">${fPhotoBox(c, it, i, 'hf14-ph')}<figcaption>${isBlank(it.제목) ? '' : `<b>${esc(it.제목)}</b>`}${isBlank(it.라벨) ? '' : `<span>${esc(it.라벨)}</span>`}</figcaption></figure>`).join('')}</div></div>`);

// 15 화살표로 잇는 카드 (군집 12, 2곳)
const f15 = (c) => {
  const xs = fItems(c);
  const cards = xs.map((it, i) => `<article class="hf15-card${i === xs.length - 1 ? ' last' : ''}"><div class="hf15-top"><p class="hf15-lab">${esc(isBlank(it.라벨) ? `STEP ${two(i)}` : it.라벨)}</p><span class="hf15-q" aria-hidden="true">“</span></div>${h3(it)}${para(it.글)}</article>`);
  return c.wrap(`${fHead(c)}<div class="hf15-row">${cards.join('<span class="hf15-ar" aria-hidden="true">→</span>')}</div>`);
};

// 16 가운데 제목 · 2칸 연한 카드 (군집 13, 2곳)
const f16 = (c) => c.wrap(`${fHead(c, { cls: 'hf-center' })}<div class="hf16-grid">${fItems(c).map((it) => `<article class="hf16-card"><h3><i aria-hidden="true"></i>${esc(isBlank(it.제목) ? '' : it.제목)}</h3>${para(it.글)}${checks(it.목록)}</article>`).join('')}</div>`);

// 17 세로 선 나눔 · 가운데 아이콘 (군집 16, 2곳)
const f17 = (c) => c.wrap(`${fHead(c, { cls: 'hf-center' })}<div class="hf17-row">${fItems(c).map((it, i) => `<article class="hf17-col"><span class="hf17-ic">${fIcon(it, i, 40)}</span><i class="hf17-slash" aria-hidden="true"></i><p class="hf17-lab">${esc(isBlank(it.라벨) ? 'Point' : it.라벨)}, ${two(i)}</p>${h3(it)}${para(it.글)}</article>`).join('')}</div>`);

// 18 체크 목록 · 아래 한 줄 띠 (군집 16, 2곳)
const f18 = (c) => {
  const xs = fItems(c);
  const bar = isBlank(c.props.소개) ? '' : `<p class="hf18-bar"><span>${xs.length}/${xs.length}</span>${br(c.props.소개)}</p>`;
  return c.wrap(`<div class="hf18-wrap">${fHead(c, { intro: false, cls: 'hf-center' })}<ul class="hf18-list">${xs.map((it) => `<li><span class="hf18-box">${CHECK}</span><div>${isBlank(it.제목) ? '' : `<b>${esc(it.제목)}</b>`}${para(it.글)}</div></li>`).join('')}</ul>${bar}</div>`);
};

// 19 대표색 판 · 흰 카드 (군집 14, 2곳)
const f19 = (c) => c.wrap(`<div class="hf19-board">${fHead(c, { cls: 'hf-center' })}<div class="hf19-grid">${fItems(c).map((it, i) => `<article class="hf19-card"><div>${h3(it)}${para(it.글)}${isBlank(it.라벨) ? '' : `<p class="hf19-tag">${esc(it.라벨)}</p>`}</div><span class="hf19-ic">${fIcon(it, i, 34)}</span></article>`).join('')}</div></div>`);

// 20 어두운 카드 가로 넘김 (군집 15, 2곳)
const f20 = (c) => c.wrap(`${fHead(c)}<div class="hf20-strip" tabindex="0" aria-label="특장점 카드 (옆으로 넘겨 보기)">${fItems(c).map((it, i) => `<article class="hf20-card"><div class="hf20-top"><span class="hf20-no">${two(i)}</span><span class="hf-ic">${fIcon(it, i, 20)}</span></div>${h3(it)}${para(it.글)}${checks(it.목록)}</article>`).join('')}</div>`, 'dark');

// 21 사진 배경 카드 격자 (군집 17, 2곳)
const f21 = (c) => {
  const xs = fItems(c);
  return c.wrap(`${fHead(c)}<div class="hf21-grid n${Math.min(xs.length, 4)}">${xs.map((it, i) => {
    const p = fPic(c, it, i);
    return `<article class="hf21-card${p ? '' : ' no-pic'}">${p ? img(p, 'hf-img') : ''}<div class="hf21-txt">${isBlank(it.라벨) ? '' : `<p class="hf21-tag">${esc(it.라벨)}</p>`}${h3(it)}${para(it.글)}</div></article>`;
  }).join('')}</div>`);
};

const FEAT_CSS = `/* T-113 특장점 공용 */
.sec-feat .hf-ic { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 40px; height: 40px; border-radius: 10px; background: var(--brand-soft); color: var(--brand-text); }
.sec-feat .hf-emo { font-size: 1.3em; line-height: 1; }
.sec-feat .hf-img { display: block; width: 100%; height: 100%; object-fit: cover; }
.sec-feat .hf-noimg { display: grid; place-items: center; background: color-mix(in srgb, var(--brand) 6%, var(--surface)); color: var(--brand-text); }
.sec-feat .hf-center { text-align: center; }
.sec-feat .hf-center .a-text, .sec-feat .hf-center p { margin-left: auto; margin-right: auto; }
.sec-feat .hf-link { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; margin-top: 24px; font-weight: 600; color: var(--brand-text); text-decoration: none; }
.sec-feat .hf-link:hover { text-decoration: underline; }
.sec-feat .hf-btn { padding: 0 22px; border-radius: var(--btn-radius); background: var(--brand); color: var(--brand-contrast); }
.sec-feat .hf-btn:hover { text-decoration: none; filter: brightness(.95); }
.sec-feat .hf-pill { padding: 0 18px; border: 1px solid var(--line); border-radius: 999px; color: var(--text); }
.sec-feat .hf-checks { list-style: none; margin: 16px 0 0; padding: 0; display: grid; gap: 8px; }
.sec-feat .hf-checks li { display: flex; gap: 8px; align-items: flex-start; font-size: .94rem; }
.sec-feat .hf-checks svg { flex: none; margin-top: .25em; color: var(--brand-text); }
/* 6 색 윗선 아이콘 카드 */
.sec-feat.v6 .hf6-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: var(--card-gap); }
.sec-feat.v6 .hf6-card { display: flex; flex-direction: column; gap: 12px; padding: 24px 22px 22px; background: var(--surface); border: var(--card-line); border-top: 3px solid var(--brand); border-radius: var(--radius); box-shadow: var(--shadow); }
.sec-feat.v6 .hf6-top { display: flex; align-items: center; gap: 12px; }
.sec-feat.v6 .hf6-top .hf-ic { width: 36px; height: 36px; }
.sec-feat.v6 .hf6-card h3 { font-size: 1.08rem; }
.sec-feat.v6 .hf6-card p { color: var(--muted); font-size: .94rem; }
.sec-feat.v6 .hf6-card .hf6-tag { margin-top: auto; padding-top: 8px; font-size: 12px; font-weight: 700; letter-spacing: var(--label-tracking); text-transform: uppercase; color: var(--brand-text); }
/* 7 왼쪽 그림판 · 오른쪽 목록 */
.sec-feat.v7 .hf7-wrap { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: clamp(32px, 6vw, 88px); align-items: center; }
.sec-feat.v7 .hf7-vis { aspect-ratio: 5 / 4; border-radius: var(--radius); overflow: hidden; box-shadow: var(--shadow); }
.sec-feat.v7 .hf7-board { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; align-content: center; padding: clamp(24px, 4vw, 48px); background: color-mix(in srgb, var(--brand) 8%, var(--surface)); }
.sec-feat.v7 .hf7-board span { display: grid; place-items: center; aspect-ratio: 1; border-radius: 14px; background: var(--surface); color: var(--brand-text); box-shadow: var(--shadow); }
.sec-feat.v7 .hf7-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 18px; }
.sec-feat.v7 .hf7-list li { display: flex; gap: 14px; align-items: flex-start; }
.sec-feat.v7 .hf7-list h3 { font-size: 1.05rem; }
.sec-feat.v7 .hf7-list p { margin-top: 4px; color: var(--muted); font-size: .94rem; }
/* 8 왼쪽 글 · 아이콘 카드 줄 */
.sec-feat.v8 .hf8-wrap { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: clamp(32px, 6vw, 88px); align-items: center; }
.sec-feat.v8 .hf8-side .sec-head { margin-bottom: 0; }
.sec-feat.v8 .hf8-stack { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.sec-feat.v8 .hf8-stack li { display: flex; gap: 14px; align-items: flex-start; padding: 16px 18px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); }
.sec-feat.v8 .hf8-ic { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 36px; height: 36px; border-radius: 8px; background: var(--dark-bg); color: var(--dark-text); }
.sec-feat.v8 .hf8-stack h3 { font-size: 1rem; }
.sec-feat.v8 .hf8-stack p { margin-top: 2px; color: var(--muted); font-size: .9rem; }
/* 9 알약 라벨 · 오른쪽 사진 */
.sec-feat.v9 .hf9-wrap { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); gap: clamp(32px, 6vw, 80px); align-items: center; }
.sec-feat.v9 .tt-label { display: inline-block; padding: 6px 14px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); text-transform: none; letter-spacing: 0; }
.sec-feat.v9 .hf9-rows { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; }
.sec-feat.v9 .hf9-rows li { display: flex; gap: 10px; align-items: flex-start; }
.sec-feat.v9 .hf9-rows svg { flex: none; margin-top: .3em; color: var(--brand-text); }
.sec-feat.v9 .hf9-rows p { margin-top: 2px; color: var(--muted); font-size: .93rem; }
.sec-feat.v9 .hf9-vis { position: relative; }
.sec-feat.v9 .hf9-ph { aspect-ratio: 4 / 3; border-radius: var(--radius); overflow: hidden; background: color-mix(in srgb, var(--brand) 10%, var(--surface)); }
.sec-feat.v9 .hf9-chips { position: absolute; left: 16px; right: 16px; bottom: 16px; list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
.sec-feat.v9 .hf9-chips li { padding: 6px 12px; border-radius: 999px; background: var(--surface); color: var(--text); font-size: 12px; font-weight: 700; letter-spacing: .04em; box-shadow: var(--shadow); }
/* 10 위 탭 · 항목 하나씩 */
.sec-feat.v10 .hf10-r { position: absolute; opacity: 0; pointer-events: none; width: 1px; height: 1px; }
.sec-feat.v10 .hf10-tabs { display: flex; overflow-x: auto; scrollbar-width: none; border-radius: var(--radius) var(--radius) 0 0; background: var(--brand); }
.sec-feat.v10 .hf10-tabs::-webkit-scrollbar { display: none; }
.sec-feat.v10 .hf10-tabs label { position: relative; flex: 1 0 auto; min-width: 120px; padding: 14px 16px; text-align: center; color: var(--brand-contrast); font-weight: 700; cursor: pointer; white-space: nowrap; transition: background .2s; }
.sec-feat.v10 .hf10-tabs label::after { content: ''; position: absolute; left: 50%; bottom: -7px; width: 14px; height: 14px; margin-left: -7px; background: inherit; transform: rotate(45deg); opacity: 0; }
.sec-feat.v10 .hf10-panels { border: var(--card-line); border-top: 0; border-radius: 0 0 var(--radius) var(--radius); background: var(--surface); }
.sec-feat.v10 .hf10-p { display: none; gap: clamp(24px, 4vw, 48px); padding: clamp(28px, 4vw, 48px); align-items: center; }
.sec-feat.v10 .hf10-p.has-pic { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); }
.sec-feat.v10 .hf10-lab { margin-top: 16px; font-size: 12px; font-weight: 700; letter-spacing: var(--label-tracking); text-transform: uppercase; color: var(--brand-text); }
.sec-feat.v10 .hf10-lead { margin-top: 10px; font-size: clamp(17px, 1.6vw, 20px); font-weight: 600; line-height: 1.6; }
.sec-feat.v10 .hf10-boxes { grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; margin-top: 20px; }
.sec-feat.v10 .hf10-boxes li { padding: 12px 14px; border-radius: 10px; background: color-mix(in srgb, var(--brand) 7%, var(--surface)); }
.sec-feat.v10 .hf10-img { aspect-ratio: 4 / 3; border-radius: var(--radius); }
${TAB10_CSS}
/* 11 대표색 판 · 큰 글 줄 */
.sec-feat.v11 .hf11-board { padding: clamp(36px, 6vw, 80px); border-radius: var(--radius); background: var(--brand); color: var(--brand-contrast); }
.sec-feat.v11 .hf11-lab { font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); text-transform: uppercase; opacity: .85; margin-bottom: 12px; }
.sec-feat.v11 .hf11-q { margin: 0; font-size: clamp(17px, 1.6vw, 20px); font-weight: 600; color: inherit; }
.sec-feat.v11 .hf11-lines { list-style: none; margin: clamp(20px, 3vw, 32px) 0; padding: 0; display: grid; gap: 6px; }
.sec-feat.v11 .hf11-lines b { display: block; font-size: clamp(22px, 3vw, 36px); font-weight: 800; line-height: 1.35; letter-spacing: -0.02em; opacity: .72; transition: opacity .2s; }
.sec-feat.v11 .hf11-lines li:hover b { opacity: 1; }
.sec-feat.v11 .hf11-lines span { display: block; margin: 2px 0 8px; font-size: .92rem; opacity: .8; }
.sec-feat.v11 .hf11-end { font-size: clamp(17px, 1.6vw, 20px); font-weight: 700; line-height: 1.6; }
/* 12 사진 카드 3칸 */
.sec-feat.v12 .hf12-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: var(--card-gap); }
.sec-feat.v12 .hf12-card { overflow: hidden; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); }
.sec-feat.v12 .hf12-ph { aspect-ratio: 16 / 10; overflow: hidden; }
.sec-feat.v12 .hf12-txt { padding: 20px 22px 24px; }
.sec-feat.v12 .hf12-tag { display: inline-block; margin-bottom: 10px; padding: 3px 8px; border-radius: 4px; background: var(--brand-soft); color: var(--brand-text); font-size: 11.5px; font-weight: 700; letter-spacing: .04em; }
.sec-feat.v12 .hf12-txt h3 + p { margin-top: 8px; color: var(--muted); font-size: .94rem; }
/* 13 어두운 판 아이콘 격자 */
.sec-feat.v13 .hf13-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1px; background: var(--line); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; }
.sec-feat.v13 .hf13-grid li { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 28px 18px; text-align: center; background: var(--dark-bg); }
.sec-feat.v13 .hf13-ic { color: var(--dark-ink); }
.sec-feat.v13 .hf13-grid h3 { font-size: 1rem; color: var(--text); }
.sec-feat.v13 .hf13-grid p { font-size: .86rem; color: var(--muted); }
/* 14 왼쪽 제목 · 사진 카드 줄 */
.sec-feat.v14 .hf14-wrap { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 3fr); gap: clamp(28px, 5vw, 64px); align-items: center; }
.sec-feat.v14 .hf14-side .sec-head { margin-bottom: 0; }
.sec-feat.v14 .hf14-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: var(--card-gap); }
.sec-feat.v14 .hf14-card { margin: 0; }
.sec-feat.v14 .hf14-ph { aspect-ratio: 4 / 5; padding: 10px; border-radius: var(--radius); background: color-mix(in srgb, var(--text) 5%, var(--surface)); border: var(--card-line); }
.sec-feat.v14 .hf14-ph .hf-img { border-radius: calc(var(--radius) * .6); }
.sec-feat.v14 figcaption { margin-top: 12px; text-align: center; }
.sec-feat.v14 figcaption b { display: block; font-weight: 700; }
.sec-feat.v14 figcaption span { display: block; margin-top: 2px; font-size: 12px; color: var(--muted); letter-spacing: .04em; }
/* 15 화살표로 잇는 카드 */
.sec-feat.v15 .hf15-row { display: flex; align-items: stretch; gap: 16px; }
.sec-feat.v15 .hf15-card { flex: 1 1 0; min-width: 0; padding: 28px 26px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); }
.sec-feat.v15 .hf15-card.last { border: 2px solid var(--brand); box-shadow: var(--shadow); }
.sec-feat.v15 .hf15-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 18px; }
.sec-feat.v15 .hf15-lab { font-size: 12px; font-weight: 700; letter-spacing: var(--label-tracking); text-transform: uppercase; color: var(--muted); }
.sec-feat.v15 .last .hf15-lab { color: var(--brand-text); }
.sec-feat.v15 .hf15-q { font-size: 40px; line-height: .8; color: var(--line); font-family: Georgia, serif; }
.sec-feat.v15 .hf15-card h3 { font-size: 1.15rem; line-height: 1.5; }
.sec-feat.v15 .hf15-card p { margin-top: 10px; color: var(--muted); font-size: .94rem; }
.sec-feat.v15 .hf15-ar { align-self: center; flex: none; font-size: 22px; color: var(--muted); }
/* 16 가운데 제목 · 2칸 연한 카드 */
.sec-feat.v16 .hf16-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--card-gap); max-width: 980px; margin: 0 auto; }
.sec-feat.v16 .hf16-card { padding: 26px 26px 28px; border-radius: var(--radius); background: color-mix(in srgb, var(--brand) 7%, var(--surface)); }
.sec-feat.v16 .hf16-card h3 { display: flex; align-items: center; gap: 10px; font-size: 1.1rem; }
.sec-feat.v16 .hf16-card h3 i { flex: none; width: 10px; height: 10px; border: 2px solid var(--accent); border-radius: 50%; }
.sec-feat.v16 .hf16-card p { margin-top: 10px; color: var(--muted); font-size: .94rem; }
/* 17 세로 선 나눔 · 가운데 아이콘 */
.sec-feat.v17 .hf17-row { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); }
.sec-feat.v17 .hf17-col { display: flex; flex-direction: column; align-items: center; padding: 8px clamp(16px, 3vw, 40px); text-align: center; }
.sec-feat.v17 .hf17-col + .hf17-col { border-left: 1px solid var(--line); }
.sec-feat.v17 .hf17-ic { color: var(--brand-text); }
.sec-feat.v17 .hf17-slash { display: block; width: 2px; height: 14px; margin: 16px 0 10px; background: var(--accent); transform: rotate(35deg); }
.sec-feat.v17 .hf17-lab { font-size: 13px; color: var(--brand-text); }
.sec-feat.v17 .hf17-col h3 { margin-top: 6px; font-size: 1.05rem; }
.sec-feat.v17 .hf17-col p:last-child { margin-top: 8px; color: var(--muted); font-size: .92rem; max-width: 22em; }
/* 18 체크 목록 · 아래 한 줄 띠 */
.sec-feat.v18 .hf18-wrap { max-width: 620px; margin: 0 auto; }
.sec-feat.v18 .hf18-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.sec-feat.v18 .hf18-list li { display: flex; gap: 14px; align-items: flex-start; padding: 16px 18px; border: 1.5px solid color-mix(in srgb, var(--brand) 45%, var(--line)); border-radius: var(--radius); background: color-mix(in srgb, var(--brand) 5%, var(--surface)); }
.sec-feat.v18 .hf18-box { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 22px; height: 22px; margin-top: 1px; border-radius: 5px; background: var(--brand); color: var(--brand-contrast); }
.sec-feat.v18 .hf18-list p { margin-top: 2px; color: var(--muted); font-size: .9rem; }
.sec-feat.v18 .hf18-bar { display: flex; align-items: center; gap: 12px; margin-top: 24px; padding: 16px 20px; border-radius: var(--radius); background: var(--dark-bg); color: var(--dark-text); font-weight: 700; }
.sec-feat.v18 .hf18-bar span { flex: none; padding: 3px 10px; border-radius: 6px; background: var(--brand); color: var(--brand-contrast); font-size: 12px; }
/* 19 대표색 판 · 흰 카드 */
.sec-feat.v19 .hf19-board { padding: clamp(32px, 5vw, 64px); border-radius: var(--radius); background: var(--brand); }
.sec-feat.v19 .hf19-board .sec-head, .sec-feat.v19 .hf19-board .a-title, .sec-feat.v19 .hf19-board .ln2, .sec-feat.v19 .hf19-board .tt-label, .sec-feat.v19 .hf19-board .sec-head p { color: var(--brand-contrast); }
.sec-feat.v19 .hf19-board .sec-head::before { color: var(--brand-contrast); }
.sec-feat.v19 .hf19-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: var(--card-gap); }
.sec-feat.v19 .hf19-card { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 28px 26px; border-radius: var(--radius); background: var(--surface); color: var(--text); box-shadow: var(--shadow); }
.sec-feat.v19 .hf19-card h3 { font-size: clamp(18px, 1.7vw, 22px); line-height: 1.45; }
.sec-feat.v19 .hf19-card p { margin-top: 8px; color: var(--muted); font-size: .92rem; }
.sec-feat.v19 .hf19-card .hf19-tag { font-size: 12px; letter-spacing: .04em; }
.sec-feat.v19 .hf19-ic { flex: none; display: grid; place-items: center; width: 64px; height: 64px; border-radius: 50%; background: var(--brand-soft); color: var(--brand-text); }
/* 20 어두운 카드 가로 넘김 */
.sec-feat.v20 .hf20-strip { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(260px, calc((100% - 2 * var(--card-gap)) / 3)); gap: var(--card-gap); overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 12px; scrollbar-width: thin; }
.sec-feat.v20 .hf20-strip:focus-visible { outline: 2px solid var(--dark-ink); outline-offset: 4px; }
.sec-feat.v20 .hf20-card { scroll-snap-align: start; padding: 26px 24px 28px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--dark-surface); }
.sec-feat.v20 .hf20-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 26px; }
.sec-feat.v20 .hf20-no { font-size: 13px; font-weight: 700; color: var(--dark-ink); font-variant-numeric: tabular-nums; }
.sec-feat.v20 .hf-ic { background: color-mix(in srgb, var(--dark-text) 8%, transparent); color: var(--dark-ink); }
.sec-feat.v20 .hf20-card p { margin-top: 8px; color: var(--muted); font-size: .93rem; }
.sec-feat.v20 .hf-checks svg { color: var(--dark-ink); }
/* 21 사진 배경 카드 격자 */
.sec-feat.v21 .hf21-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--card-gap); }
.sec-feat.v21 .hf21-grid.n2, .sec-feat.v21 .hf21-grid.n4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.sec-feat.v21 .hf21-grid.n1 { grid-template-columns: minmax(0, 1fr); }
.sec-feat.v21 .hf21-card { position: relative; display: flex; align-items: flex-end; min-height: 300px; overflow: hidden; border-radius: var(--radius); background: var(--dark-bg); color: var(--dark-text); }
.sec-feat.v21 .hf21-card.no-pic { background: linear-gradient(160deg, var(--brand), var(--brand-2)); }
.sec-feat.v21 .hf21-card > img { position: absolute; inset: 0; transition: transform .5s ease; }
.sec-feat.v21 .hf21-card:hover > img { transform: scale(1.04); }
.sec-feat.v21 .hf21-card::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to top, color-mix(in srgb, var(--dark-bg) 92%, transparent) 0%, color-mix(in srgb, var(--dark-bg) 70%, transparent) 45%, color-mix(in srgb, var(--dark-bg) 10%, transparent) 85%); }
.sec-feat.v21 .hf21-txt { position: relative; z-index: 1; padding: 24px; }
.sec-feat.v21 .hf21-tag { font-size: 12px; font-weight: 700; letter-spacing: var(--label-tracking); text-transform: uppercase; color: var(--dark-muted); }
.sec-feat.v21 .hf21-txt h3 { margin-top: 6px; color: var(--dark-text); }
.sec-feat.v21 .hf21-txt p:last-child { margin-top: 8px; font-size: .92rem; color: var(--dark-muted); }
@media (max-width: 960px) {
  .sec-feat.v14 .hf14-wrap { grid-template-columns: minmax(0, 1fr); }
  .sec-feat.v21 .hf21-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 720px) {
  .sec-feat.v7 .hf7-wrap, .sec-feat.v8 .hf8-wrap, .sec-feat.v9 .hf9-wrap { grid-template-columns: minmax(0, 1fr); gap: 28px; }
  .sec-feat.v10 .hf10-p.has-pic { grid-template-columns: minmax(0, 1fr); }
  .sec-feat.v10 .hf10-tabs label { min-width: 0; flex: 0 0 auto; }
  .sec-feat.v14 .hf14-row { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .sec-feat.v15 .hf15-row { flex-direction: column; }
  .sec-feat.v15 .hf15-ar { transform: rotate(90deg); }
  .sec-feat.v16 .hf16-grid, .sec-feat.v21 .hf21-grid, .sec-feat.v21 .hf21-grid.n2, .sec-feat.v21 .hf21-grid.n4 { grid-template-columns: minmax(0, 1fr); }
  .sec-feat.v17 .hf17-row { grid-auto-flow: row; gap: 28px; }
  .sec-feat.v17 .hf17-col + .hf17-col { border-left: 0; border-top: 1px solid var(--line); padding-top: 28px; }
  .sec-feat.v19 .hf19-board { padding: 28px 18px; }
  .sec-feat.v19 .hf19-card { padding: 22px 20px; }
  .sec-feat.v19 .hf19-ic { width: 52px; height: 52px; }
  .sec-feat.v20 .hf20-strip { grid-auto-columns: 82%; }
  .sec-feat.v21 .hf21-card { min-height: 240px; }
}`;

// ═════════ 바로가기 카드 ═════════
const qItems = (c) => list(c.props.항목).filter((x) => isPlainObject(x) && !isBlank(x.제목)).slice(0, 8);
const Q_GUESS = [[/일정|달력|시간표|캘린더/, '달력'], [/공지|소식|알림|뉴스/, '종'], [/오시는|위치|지도|찾아/, '위치'], [/상담|문의|카톡|톡/, '말'], [/전화|연락/, '전화'], [/수강|등록|신청|접수/, '연필'], [/강의|영상|유튜브/, '재생'], [/교재|자료|도서|책/, '책'], [/성적|결과|합격|실적/, '그래프'], [/강사|선생/, '사람'], [/지점|캠퍼스|관/, '건물'], [/사진|갤러리/, '사진']];
const qIcon = (x, size = 28) => {
  const n = str(x.아이콘).trim();
  if (ICONS[n]) return svg(n, size);
  if (n) return `<span class="hf-emo">${esc(n)}</span>`;
  const hit = Q_GUESS.find(([re]) => re.test(`${str(x.제목)} ${str(x.라벨)}`));
  return svg(hit ? hit[1] : '화살', size);
};
/** W5 와 같은 머리 클래스 */
const w5Head = (c, cls = '') => {
  const p = c.props;
  const lines = str(p.제목).split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length && isBlank(p.라벨) && isBlank(p.소개)) return '';
  const kicker = isBlank(p.라벨) ? '' : `<p class="w5-kicker">${esc(p.라벨)}</p>`;
  const title = lines.length ? `<h2 class="a-title t2 w5-h">${lines.map((l, i) => (i === 0 ? em(l) : `<span class="w5-em">${em(l)}</span>`)).join('<br>')}</h2>` : '';
  const intro = isBlank(p.소개) ? '' : `<p class="w5-intro">${br(p.소개)}</p>`;
  return `<div class="sec-head w5-head${kicker ? ' has-kicker' : ''}${cls ? ` ${cls}` : ''}">${kicker}${title}${intro}</div>`;
};

// 2 아이콘 가로 한 줄 (퀵메뉴 군집 1, 4곳)
const q2 = (c) => c.wrap(`${w5Head(c)}<nav class="hq2-row" aria-label="바로가기">${qItems(c).map((x) => linkOr(x.링크, `<span class="hq2-ic">${qIcon(x)}</span><b>${esc(x.제목)}</b>${isBlank(x.라벨) ? '' : `<small>${esc(x.라벨)}</small>`}`, 'hq2-item')).join('')}</nav>`);
// 3 원형 아이콘 띠 (퀵메뉴 군집 2, 3곳)
const q3 = (c) => c.wrap(`<div class="hq3-band">${w5Head(c, 'hq3-head')}<nav class="hq3-row" aria-label="바로가기">${qItems(c).map((x) => linkOr(x.링크, `<span class="hq3-ic">${qIcon(x, 26)}</span><b>${esc(x.제목)}</b>${isBlank(x.글) ? '' : `<small>${esc(x.글)}</small>`}`, 'hq3-item')).join('')}</nav></div>`);
// 4 왼쪽 제목 · 동그라미 링크 (퀵메뉴 군집 6, 1곳)
const q4 = (c) => c.wrap(`<div class="hq4-wrap">${w5Head(c, 'hq4-head')}<nav class="hq4-row" aria-label="바로가기">${qItems(c).map((x) => linkOr(x.링크, `<b>${esc(x.제목)}</b><span aria-hidden="true">${goArrow(x.링크 || '#')}</span>`, 'hq4-item')).join('')}</nav></div>`, 'dark');

const LINKS_CSS = `/* T-113 바로가기카드 2~4 */
.sec-links .hf-emo { font-size: 1.4em; line-height: 1; }
.sec-links.v2 .hq2-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); border-top: var(--card-line); border-bottom: var(--card-line); }
.sec-links.v2 .hq2-item { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 24px 10px; text-align: center; color: var(--text); text-decoration: none; position: relative; }
.sec-links.v2 .hq2-item + .hq2-item::before { content: ''; position: absolute; left: 0; top: 24px; bottom: 24px; width: 1px; background: var(--line); }
.sec-links.v2 .hq2-ic { color: var(--brand-text); transition: transform .2s; }
.sec-links.v2 a.hq2-item:hover .hq2-ic { transform: translateY(-3px); }
.sec-links.v2 .hq2-item b { font-weight: 700; font-size: 1rem; }
.sec-links.v2 .hq2-item small { padding: 2px 10px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-size: 11px; font-weight: 700; }
.sec-links.v3 .hq3-band { padding: clamp(28px, 4vw, 48px); border-radius: var(--radius); background: color-mix(in srgb, var(--brand) 8%, var(--surface)); }
.sec-links.v3 .hq3-head { text-align: center; }
.sec-links.v3 .hq3-head .w5-kicker { justify-content: center; }
.sec-links.v3 .hq3-head .w5-intro { margin-left: auto; margin-right: auto; }
.sec-links.v3 .hq3-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 20px clamp(20px, 4vw, 56px); }
.sec-links.v3 .hq3-item { display: flex; flex-direction: column; align-items: center; gap: 10px; width: 110px; text-align: center; color: var(--text); text-decoration: none; }
.sec-links.v3 .hq3-ic { display: grid; place-items: center; width: 68px; height: 68px; border-radius: 50%; background: var(--surface); color: var(--brand-text); box-shadow: var(--shadow); transition: background .2s, color .2s; }
.sec-links.v3 a.hq3-item:hover .hq3-ic { background: var(--brand); color: var(--brand-contrast); }
.sec-links.v3 .hq3-item b { font-size: .95rem; }
.sec-links.v3 .hq3-item small { font-size: .8rem; color: var(--muted); line-height: 1.45; }
.sec-links.v4 .hq4-wrap { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: clamp(28px, 5vw, 64px); align-items: center; }
.sec-links.v4 .hq4-head { margin-bottom: 0; }
.sec-links.v4 .hq4-row { display: flex; flex-wrap: wrap; gap: 14px; }
.sec-links.v4 .hq4-item { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; width: 124px; height: 124px; padding: 10px; border: 1px solid color-mix(in srgb, var(--dark-text) 35%, transparent); border-radius: 50%; text-align: center; color: var(--dark-text); text-decoration: none; transition: background .2s, border-color .2s; }
.sec-links.v4 a.hq4-item:hover { background: color-mix(in srgb, var(--dark-text) 10%, transparent); border-color: var(--dark-text); }
.sec-links.v4 .hq4-item b { font-size: .93rem; line-height: 1.35; word-break: keep-all; }
.sec-links.v4 .hq4-item span { color: var(--dark-ink); }
@media (max-width: 860px) { .sec-links.v4 .hq4-wrap { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 720px) {
  .sec-links.v2 .hq2-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-links.v2 .hq2-item:nth-child(odd)::before { display: none; }
  .sec-links.v2 .hq2-item:nth-child(n+3) { border-top: var(--card-line); }
  .sec-links.v3 .hq3-item { width: 88px; }
  .sec-links.v3 .hq3-ic { width: 56px; height: 56px; }
  .sec-links.v4 .hq4-row { gap: 10px; }
  .sec-links.v4 .hq4-item { width: 96px; height: 96px; }
  .sec-links.v4 .hq4-item b { font-size: .82rem; }
}`;

// ═════════ 자주 묻는 질문 ═════════
const faqItems = (c) => list(c.props.항목).map((x) => (typeof x === 'string' ? { 질문: x } : isPlainObject(x) ? x : {})).filter((x) => !isBlank(x.질문));
const firstOpen = (c, i) => Number(c.props.처음열기) === 1 && i === 0;
/** W6 와 같은 머리 클래스 */
const w6Head = (c, cls = '') => {
  const p = c.props;
  const label = isBlank(p.라벨) ? '' : `<p class="w6-label">${esc(p.라벨)}</p>`;
  if (isBlank(p.제목) && !label) return '';
  const ls = str(p.제목).split(/\r?\n/).map(em);
  const title = isBlank(p.제목) ? '' : `<h2 class="a-title t2 w6-title">${ls.map((l, i) => (i === 0 ? l : `<span class="w6-em">${l}</span>`)).join('<br>')}</h2>`;
  return `<div class="sec-head w6-head${label ? ' has-label' : ''}${cls ? ` ${cls}` : ''}">${label}${title}${isBlank(p.소개) ? '' : `<p class="a-text w6-intro">${br(p.소개)}</p>`}</div>`;
};
const PLUS = '<span class="hfq-pm" aria-hidden="true"></span>';
const CHEV = '<svg class="hfq-chev" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6l4.5 4.5L12.5 6"/></svg>';
const answer = (x, cls = 'hfq-a') => (isBlank(x.답) ? '' : `<div class="${cls}">${br(x.답)}</div>`);
const contactBtns = (c) => {
  const tel = c.academy?.전화;
  const kakao = c.academy?.카카오채널;
  return [
    isBlank(tel) ? '' : `<a class="hfq-btn" href="${esc(telHref(tel))}">${svg('전화', 16)}${esc(tel)}</a>`,
    isBlank(kakao) ? '' : `<a class="hfq-btn line" href="${esc(safeUrl(kakao))}" rel="noopener">${svg('말', 16)}카카오톡 문의</a>`,
  ].join('');
};

// 4 Q 번호 둥근 막대 (FAQ 군집 2, 5곳)
const faq4 = (c) => c.wrap(`<div class="hfq4-wrap">${w6Head(c, 'hfq-center')}<div class="hfq4-list">${faqItems(c).map((x, i) => `<details class="hfq4-item"${firstOpen(c, i) ? ' open' : ''}><summary><span class="hfq4-no">Q${i + 1}.</span><span class="hfq-q">${esc(x.질문)}</span>${PLUS}</summary>${answer(x)}</details>`).join('')}</div></div>`);
// 5 연한 상자 · 질문과 답 (FAQ 군집 3, 5곳)
const faq5 = (c) => {
  const btns = contactBtns(c);
  const note = isBlank(c.props.안내) ? '' : `<p class="hfq5-note">${esc(c.props.안내)}</p>`;
  return c.wrap(`<div class="hfq5-box">${w6Head(c)}<ul class="hfq5-list">${faqItems(c).map((x) => `<li><b>${esc(x.질문)}</b>${isBlank(x.답) ? '' : `<span>${br(x.답)}</span>`}</li>`).join('')}</ul>${note || btns ? `<div class="hfq5-foot">${note}${btns ? `<div class="hfq5-btns">${btns}</div>` : ''}</div>` : ''}</div>`);
};
// 6 어두운 Q 목록 (FAQ 군집 4, 2곳)
const faq6 = (c) => c.wrap(`<div class="hfq6-wrap">${w6Head(c)}<div class="hfq6-list">${faqItems(c).map((x, i) => `<details class="hfq6-item"${firstOpen(c, i) ? ' open' : ''}><summary><span class="hfq6-no">Q${two(i)}</span><span class="hfq-q">${esc(x.질문)}</span>${CHEV}</summary>${answer(x)}</details>`).join('')}</div></div>`, 'dark');
// 7 번호 동그라미 카드 펼침 (FAQ 군집 5, 2곳)
const faq7 = (c) => c.wrap(`${w6Head(c)}<div class="hfq7-list">${faqItems(c).map((x, i) => `<details class="hfq7-item"${firstOpen(c, i) ? ' open' : ''}><summary><span class="hfq7-no">${two(i)}</span><span class="hfq-q">${esc(x.질문)}</span>${PLUS}</summary>${answer(x, 'hfq-a hfq7-a')}</details>`).join('')}</div>`);

const FAQ_CSS = `/* T-113 자주묻는질문 4~7 */
.sec-faq .hfq-center { text-align: center; }
.sec-faq .hfq-center .w6-intro { margin-left: auto; margin-right: auto; }
.sec-faq :is(.hfq4-item, .hfq6-item, .hfq7-item) summary { list-style: none; display: flex; align-items: center; gap: 12px; cursor: pointer; }
.sec-faq :is(.hfq4-item, .hfq6-item, .hfq7-item) summary::-webkit-details-marker { display: none; }
.sec-faq :is(.hfq4-item, .hfq6-item, .hfq7-item) summary:focus-visible { outline: 2px solid var(--brand-text); outline-offset: 2px; }
.sec-faq .hfq-q { flex: 1; min-width: 0; font-weight: 700; line-height: 1.5; }
.sec-faq .hfq-a { color: var(--muted); line-height: var(--leading); }
.sec-faq .hfq-pm { position: relative; flex: none; width: 28px; height: 28px; border: 1px solid var(--line); border-radius: 50%; color: var(--muted); }
.sec-faq .hfq-pm::before, .sec-faq .hfq-pm::after { content: ''; position: absolute; left: 8px; top: 13px; width: 10px; height: 1.5px; background: currentColor; transition: transform .2s; }
.sec-faq .hfq-pm::after { transform: rotate(90deg); }
.sec-faq details[open] .hfq-pm::after { transform: rotate(0deg); }
.sec-faq details[open] .hfq-pm { color: var(--brand-text); border-color: var(--brand-text); }
.sec-faq .hfq-chev { flex: none; color: var(--muted); transition: transform .2s; }
.sec-faq details[open] .hfq-chev { transform: rotate(180deg); }
/* 4 */
.sec-faq.v4 .hfq4-wrap { max-width: 820px; margin: 0 auto; }
.sec-faq.v4 .hfq4-list { display: grid; gap: 10px; }
.sec-faq.v4 .hfq4-item { border-radius: var(--radius); background: color-mix(in srgb, var(--text) 5%, var(--surface)); }
.sec-faq.v4 .hfq4-item summary { min-height: 60px; padding: 14px 18px; }
.sec-faq.v4 .hfq4-no { flex: none; font-weight: 800; color: var(--brand-text); }
.sec-faq.v4 .hfq-a { padding: 0 22px 20px 52px; }
/* 5 */
.sec-faq.v5 .hfq5-box { padding: clamp(24px, 4vw, 44px); border: var(--card-line); border-radius: var(--radius); background: color-mix(in srgb, var(--text) 3%, var(--surface)); }
.sec-faq.v5 .hfq5-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; }
.sec-faq.v5 .hfq5-list li { position: relative; padding-left: 16px; }
.sec-faq.v5 .hfq5-list li::before { content: ''; position: absolute; left: 0; top: .7em; width: 5px; height: 5px; border-radius: 50%; background: var(--brand-text); }
.sec-faq.v5 .hfq5-list b { display: block; }
.sec-faq.v5 .hfq5-list span { display: block; margin-top: 4px; color: var(--muted); font-size: .94rem; line-height: 1.65; }
.sec-faq.v5 .hfq5-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px 24px; margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--line); }
.sec-faq.v5 .hfq5-note { margin: 0; font-weight: 600; color: var(--accent-text, var(--brand-text)); }
.sec-faq.v5 .hfq5-btns { display: flex; flex-wrap: wrap; gap: 8px; }
.sec-faq .hfq-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 18px; border-radius: var(--btn-radius); background: var(--brand); color: var(--brand-contrast); font-weight: 700; font-size: .92rem; text-decoration: none; border: 1px solid var(--brand); }
.sec-faq .hfq-btn.line { background: var(--surface); color: var(--text); border-color: var(--line); }
/* 6 */
.sec-faq.v6 .hfq6-wrap { max-width: 960px; margin: 0 auto; }
.sec-faq.v6 .hfq6-list { border-top: 1px solid var(--line); }
.sec-faq.v6 .hfq6-item { border-bottom: 1px solid var(--line); }
.sec-faq.v6 .hfq6-item summary { min-height: 64px; padding: 16px 4px; }
.sec-faq.v6 .hfq6-no { flex: none; width: 3em; font-weight: 800; color: var(--dark-accent-text); font-variant-numeric: tabular-nums; }
.sec-faq.v6 .hfq-q { color: var(--text); }
.sec-faq.v6 .hfq-a { padding: 0 32px 22px calc(3em + 16px); }
/* 7 */
.sec-faq.v7 .hfq7-list { display: grid; gap: 12px; max-width: 900px; }
.sec-faq.v7 .hfq7-item { border: var(--card-line); border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
.sec-faq.v7 .hfq7-item[open] { border-color: color-mix(in srgb, var(--brand-text) 40%, var(--line)); }
.sec-faq.v7 .hfq7-item summary { padding: 18px 20px; }
.sec-faq.v7 .hfq7-no { display: grid; place-items: center; flex: none; width: 36px; height: 36px; border-radius: 50%; background: var(--brand-soft); color: var(--brand-text); font-size: 13px; font-weight: 800; font-variant-numeric: tabular-nums; }
.sec-faq.v7 .hfq7-a { margin: 0 20px 20px 68px; padding: 16px 18px; border-radius: calc(var(--radius) * .7); background: var(--dark-bg); color: var(--dark-text); }
@media (max-width: 640px) {
  .sec-faq.v4 .hfq-a { padding: 0 16px 18px; }
  .sec-faq.v6 .hfq-a { padding: 0 4px 20px; }
  .sec-faq.v7 .hfq7-a { margin: 0 14px 14px; }
  .sec-faq.v7 .hfq7-item summary { padding: 14px; }
  .sec-faq.v5 .hfq5-btns, .sec-faq.v5 .hfq-btn { width: 100%; justify-content: center; }
}`;

// ═════════ 지점 안내 ═════════
const brItems = (c) => list(c.props.항목).filter((b) => isPlainObject(b) && !isBlank(b.이름));
const brPhoto = (b) => { const f = (Array.isArray(b.사진) ? b.사진 : isBlank(b.사진) ? [] : [b.사진])[0]; return !f ? '' : typeof f === 'string' ? f : str(f.그림); };
const brBadges = (b) => (Array.isArray(b.배지) ? b.배지 : isBlank(b.배지) ? [] : [b.배지]).map(str).filter((s) => s.trim());
const brGo = (b) => b.링크 || b.홈페이지 || (isBlank(b.주소) ? '' : mapLink(b.주소));

// 4 가운데 아이콘 카드 (지점 군집 1, 7곳)
const br4 = (c) => c.wrap(`${w5Head(c, 'hb-center')}<div class="hb4-grid">${brItems(c).map((b) => {
  const pic = brPhoto(b);
  const go = brGo(b);
  const bs = brBadges(b);
  const inner = `<span class="hb4-ic">${pic ? `<img src="${esc(safeUrl(pic))}" alt="${esc(b.이름)} 사진" loading="lazy">` : svg('건물', 30)}</span><h3>${esc(b.이름)}</h3>${bs.length ? `<p class="hb4-sub">${esc(bs.join(' · '))}</p>` : ''}${isBlank(b.전화) ? '' : `<p class="hb4-tel">${esc(b.전화)}</p>`}${go ? `<span class="hb4-go">자세히 ${goArrow(go)}</span>` : ''}`;
  return go ? `<a class="hb4-card" href="${esc(safeUrl(go))}">${inner}</a>` : `<div class="hb4-card">${inner}</div>`;
}).join('')}</div>`);

// 5 윗선 정보 카드 + 버튼 (지점 군집 6, 1곳)
const br5 = (c) => c.wrap(`${w5Head(c)}<div class="hb5-grid">${brItems(c).map((b) => {
  const go = brGo(b);
  const bs = brBadges(b);
  const rows = [
    isBlank(b.주소) ? '' : `<div><dt>위치</dt><dd>${esc(b.주소)}</dd></div>`,
    bs.length ? `<div><dt>대상</dt><dd>${esc(bs.join(' · '))}</dd></div>` : '',
  ].join('');
  return `<article class="hb5-card">${isBlank(b.묶음) ? '' : `<p class="hb5-group">${esc(b.묶음)}</p>`}<h3>${esc(b.이름)}</h3>${rows ? `<dl class="hb5-info">${rows}</dl>` : ''}${go ? `<a class="hb5-btn" href="${esc(safeUrl(go))}"><span>${esc(b.이름)} 둘러보기</span><span aria-hidden="true">→</span></a>` : ''}${isBlank(b.전화) ? '' : `<a class="hb5-tel" href="${esc(telHref(b.전화))}">상담 ${esc(b.전화)}</a>`}</article>`;
}).join('')}</div>`);

const BRANCH_CSS = `/* T-113 지점안내 4~5 */
.sec-branch .hb-center { text-align: center; }
.sec-branch .hb-center .w5-kicker { justify-content: center; }
.sec-branch .hb-center .w5-intro { margin-left: auto; margin-right: auto; }
.sec-branch.v4 .hb4-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: var(--card-gap); }
.sec-branch.v4 .hb4-card { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 28px 18px 22px; text-align: center; border: var(--card-line); border-radius: calc(var(--radius) * 1.5); background: var(--surface); box-shadow: var(--shadow); color: var(--text); text-decoration: none; transition: transform .25s, box-shadow .25s; min-width: 0; }
.sec-branch.v4 a.hb4-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-hover); }
.sec-branch.v4 .hb4-ic { display: grid; place-items: center; width: 76px; height: 76px; margin-bottom: 8px; border-radius: 50%; overflow: hidden; background: color-mix(in srgb, var(--brand) 10%, var(--surface)); color: var(--brand-text); }
.sec-branch.v4 .hb4-ic img { width: 100%; height: 100%; object-fit: cover; }
.sec-branch.v4 .hb4-card h3 { margin: 0; font-size: 1.08rem; overflow-wrap: anywhere; }
.sec-branch.v4 .hb4-sub { margin: 0; font-size: .85rem; color: var(--muted); }
.sec-branch.v4 .hb4-tel { margin: 0; font-size: .85rem; color: var(--muted); font-variant-numeric: tabular-nums; }
.sec-branch.v4 .hb4-go { margin-top: 10px; font-size: .84rem; font-weight: 700; color: var(--brand-text); }
.sec-branch.v5 .hb5-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: var(--card-gap); }
.sec-branch.v5 .hb5-card { display: flex; flex-direction: column; padding: 24px 24px 22px; border: var(--card-line); border-top: 3px solid var(--brand); background: var(--surface); min-width: 0; }
.sec-branch.v5 .hb5-group { margin: 0 0 6px; font-size: 12px; font-weight: 700; color: var(--accent-text, var(--brand-text)); }
.sec-branch.v5 .hb5-card h3 { margin: 0 0 14px; font-size: clamp(22px, 2vw, 28px); color: var(--brand-text); }
.sec-branch.v5 .hb5-info { margin: 0 0 18px; padding-top: 14px; border-top: 1px solid var(--line); display: grid; gap: 6px; }
.sec-branch.v5 .hb5-info div { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 8px; font-size: .88rem; }
.sec-branch.v5 .hb5-info dt { color: var(--muted); }
.sec-branch.v5 .hb5-info dd { margin: 0; }
.sec-branch.v5 .hb5-btn { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 48px; margin-top: auto; padding: 0 18px; background: var(--dark-bg); color: var(--dark-text); font-weight: 700; font-size: .92rem; text-decoration: none; }
.sec-branch.v5 .hb5-btn:hover { filter: brightness(1.15); }
.sec-branch.v5 .hb5-tel { display: inline-block; margin-top: 12px; font-size: .88rem; font-weight: 700; color: var(--text); text-decoration: underline; text-underline-offset: 3px; }
@media (max-width: 640px) {
  .sec-branch.v4 .hb4-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .sec-branch.v4 .hb4-card { padding: 20px 12px 18px; }
  .sec-branch.v4 .hb4-ic { width: 60px; height: 60px; }
}`;

export default {
  blocks: [],
  shapes: [
    { type: '특장점',
      variants: [
        { id: 6, name: '색 윗선 아이콘 카드', 묶음: '카드 격자', usage: 12, source: S('f27dbfb041ad/p0_s04'), html: f6 },
        { id: 7, name: '왼쪽 그림판 · 오른쪽 목록', 묶음: '좌우 나눔', usage: 13, source: S('a711b5b87b5f/p0_s06'), html: f7 },
        { id: 8, name: '왼쪽 글 · 아이콘 카드 줄', 묶음: '좌우 나눔', usage: 5, source: S('c03055fabb9f/p1_s03'), html: f8 },
        { id: 9, name: '알약 라벨 · 오른쪽 사진', 묶음: '사진 강조', usage: 5, source: S('9dd0b4b3d037/p1_s05'), html: f9 },
        { id: 10, name: '위 탭 · 항목 하나씩', 묶음: '가운데 정렬', usage: 4, source: S('19be7c4840d5/p0_s01'), html: f10 },
        { id: 11, name: '대표색 판 · 큰 글 줄', 묶음: '색 판', usage: 4, source: S('a711b5b87b5f/p0_s02'), html: f11 },
        { id: 12, name: '사진 카드 3칸', 묶음: '사진 강조', usage: 3, source: S('86c123b83087/p0_s09'), html: f12 },
        { id: 13, name: '어두운 판 아이콘 격자', 묶음: '어두운 바탕', usage: 3, source: S('81781560e6d7/p0_s09'), html: f13 },
        { id: 14, name: '왼쪽 제목 · 사진 카드 줄', 묶음: '사진 강조', usage: 3, source: S('e98ef5902445/p0_s05'), html: f14 },
        { id: 15, name: '화살표로 잇는 카드', 묶음: '카드 격자', usage: 2, source: S('a8456a1ce0d7/p0_s06'), html: f15 },
        { id: 16, name: '가운데 제목 · 2칸 연한 카드', 묶음: '가운데 정렬', usage: 2, source: S('901067b33a22/p0_s20'), html: f16 },
        { id: 17, name: '세로 선 나눔 아이콘', 묶음: '가운데 정렬', usage: 2, source: S('00bd00c06784/p0_s01'), html: f17 },
        { id: 18, name: '체크 목록 · 아래 띠', 묶음: '목록형', usage: 2, source: S('3cbbfb9c146c/p0_s03'), html: f18 },
        { id: 19, name: '대표색 판 · 흰 카드', 묶음: '색 판', usage: 2, source: S('6620753a842f/p1_s10'), html: f19 },
        { id: 20, name: '어두운 카드 가로 넘김', 묶음: '어두운 바탕', usage: 2, source: S('d5ea2b7fb6ec/p0_s13'), html: f20 },
        { id: 21, name: '사진 배경 카드 격자', 묶음: '사진 강조', usage: 2, source: S('b50ea1965dd9/p0_s05'), html: f21 },
      ],
      css: FEAT_CSS },
    { type: '바로가기카드',
      variants: [
        { id: 2, name: '아이콘 가로 한 줄', 묶음: '아이콘 줄', usage: 4, source: S('e64398f54173/p0_s02'), html: q2 },
        { id: 3, name: '원형 아이콘 띠', 묶음: '색 띠', usage: 3, source: S('89d814932b9d/p1_s01'), html: q3 },
        { id: 4, name: '왼쪽 제목 · 동그라미 링크', 묶음: '어두운 바탕', usage: 1, source: S('333de62d7cf3/p0_s02'), html: q4 },
      ],
      css: LINKS_CSS },
    { type: '자주묻는질문',
      variants: [
        { id: 4, name: 'Q 번호 둥근 막대', 묶음: '펼침 목록', usage: 5, source: S('21180ac7cd53/p2_s18'), html: faq4 },
        { id: 5, name: '연한 상자 · 질문과 답', 묶음: '상자형', usage: 5, source: S('0b7043933e87/p2_s01'), html: faq5 },
        { id: 6, name: '어두운 Q 목록', 묶음: '어두운 바탕', usage: 2, source: S('7930cdb7f60b/p2_s26'), html: faq6 },
        { id: 7, name: '번호 동그라미 카드', 묶음: '카드형', usage: 2, source: S('88a5974c225c/p2_s04'), html: faq7 },
      ],
      css: FAQ_CSS },
    { type: '지점안내',
      variants: [
        { id: 4, name: '가운데 아이콘 카드', 묶음: '가운데 정렬', usage: 7, source: S('9fcca82a5839/p0_s10'), html: br4 },
        { id: 5, name: '윗선 정보 카드 + 버튼', 묶음: '카드 격자', usage: 1, source: S('6bfb267a1a76/p0_s01'), html: br5 },
      ],
      css: BRANCH_CSS },
  ],
};
