// T-104 2단계(한 학원 모양까지 전부) 묶음 (p19-features). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-140): 조사 영역(variants_r0.12.json)
//   '특장점·학습시스템' 0~46 → 특장점 101~114 / '자주 묻는 질문(FAQ)' 0~22 → 자주묻는질문 101~105
//   '지점·캠퍼스 안내' 0~13 → 지점안내 101~103 / '퀵메뉴(바로가기 아이콘)' 0~7 → 바로가기카드 101
// 배치·칸 수·비율만 참고했다. 학원 실제 사진·로고·문구는 쓰지 않는다. 내용은 props·학원 정보에서 오고 빈 값이면 그 조각을 뺀다.
// 사진: 항목 사진 → 학원 사진(돌려 씀) → 색면.
// 군집 → 처리
//   특장점  새 모양: 17→101 18→102(+FAQ 7) 19→103 21→104 25→105 28→106 31→107 32→108 33→109 36→110 37→111 39→112 44→113 9→114
//           같은 모양: 0→#1 1→#7 2→#6 3→#8 4→#9 5→#10 6→#11 7→#12 8→#13 10→#14 11→#15 12→#16 13→#19 14→#20 15→#17 16→#21 23→#1
//           제외: 20 이벤트 / 22·24·38·43·45·46 빈 캡처 / 26·34·35·40·41 팝업 / 27 배너 / 29 푸터 / 30·42 캡처 없음
//   FAQ     새 모양: 6→101 9→102 15→103 18→104 22→105 (7 → 특장점 102)
//           같은 모양: 0→#1 1→#4 2→#5 3→#6 4→#7 10→#6 20→특장점#21
//           제외: 5·13 캡처 없음 / 8 배너 글자 / 11 게시판 3단 / 12·21 빈 캡처 / 14·16·17 팝업 / 19 게시판 표
//   지점    새 모양: 3→101 7→102 10→103 / 같은 모양: 0→#4 1→#1 2→#1 5→#5 11→#3
//           제외: 4 커리큘럼 / 6 제도 안내 / 8 팝업 / 9 수상 목록 / 12 배너 / 13 학원소개
//   바로가기 새 모양: 7→101 / 같은 모양: 0→#2 1→#3 4→#2 5→#4 / 제외: 2·3 배너에 가림 / 6 강사 띠
import { esc, safeUrl, telHref, isBlank, isPlainObject } from '../../util.js';
import { list, str, photos, img, mapLink } from '../parts.js';

const R = (kind, cluster, sd, brands = 1) => ({ kind, cluster, sd, brands });
const X = (kind, cluster, sd, why, brands = 1) => ({ kind, cluster, sd, brands, by: `제외:${why}` });
const Same = (kind, cluster, sd, by, brands = 1) => ({ kind, cluster, sd, brands, by });
const KF = '특장점·학습시스템';
const KQ = '자주 묻는 질문(FAQ)';
const KB = '지점·캠퍼스 안내';
const KL = '퀵메뉴(바로가기 아이콘)';

// ───────── 작은 도우미 ─────────
const two = (i) => String(i + 1).padStart(2, '0');
const em = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
const br = (s) => esc(s).replace(/\r?\n/g, '<br>');
const para = (s, cls = '') => (isBlank(s) ? '' : `<p${cls ? ` class="${cls}"` : ''}>${br(s)}</p>`);
const hash = (s) => { let h = 5381; for (const ch of s) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(36); };
const obj = (x) => (isPlainObject(x) ? x : {});
const go = (link) => (str(link).startsWith('#') ? '→' : '↗');
const ext = (link) => (/^https?:/i.test(str(link)) ? ' rel="noopener"' : '');
const aOr = (link, inner, cls) => (isBlank(link) ? `<div class="${cls}">${inner}</div>` : `<a class="${cls}" href="${esc(safeUrl(link))}"${ext(link)}>${inner}</a>`);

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
  사진: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="M21 16l-5.2-5.2L6 19"/>',
  말풍선: '<path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z"/>',
};
const CYCLE = ['과녁', '설계', '반복', '책', '그래프', '사람', '시계', '별'];
const svg = (name, size = 24) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] ?? ICONS.체크}</svg>`;
/** 항목.아이콘: 아는 이름이면 선 그림, 다른 글자면 그대로, 비면 차례대로 */
const ic = (it, i, size = 24) => {
  const n = str(it?.아이콘).trim();
  if (ICONS[n]) return svg(n, size);
  if (n) return `<span class="p19-emo">${esc(n)}</span>`;
  return svg(CYCLE[i % CYCLE.length], size);
};
const CHECK = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';
const checks = (arr, cls = 'p19-checks') => {
  const xs = list(arr).filter((s) => !isBlank(s));
  return xs.length ? `<ul class="${cls}">${xs.map((s) => `<li>${CHECK}<span>${esc(s)}</span></li>`).join('')}</ul>` : '';
};

/** 섹션 머리: 라벨 + 제목(둘째 줄 강조) + 소개. 클래스는 W3·W5 와 같다 */
const head = (c, { intro = true, cls = '' } = {}) => {
  const p = c.props;
  const lab = isBlank(p.라벨) ? '' : `<p class="tt-label">${esc(p.라벨)}</p>`;
  const [first, ...rest] = str(p.제목).split(/\r?\n/);
  const title = isBlank(p.제목) ? '' : `<h2 class="a-title t2">${em(first)}${rest.length ? `<br><span class="ln2">${rest.map(em).join('<br>')}</span>` : ''}</h2>`;
  const sub = intro && !isBlank(p.소개) ? c.atom('본문', 1, { 글: p.소개 }) : '';
  if (!lab && !title && !sub) return '';
  return `<div class="sec-head${lab ? ' has-label' : ''}${cls ? ` ${cls}` : ''}">${lab}${title}${sub}</div>`;
};
/** 사진 하나: 주어진 사진 → 학원 사진(i 번째 돌려 씀) → 없음 */
const pickPic = (c, own, i) => {
  const p = photos(own)[0];
  if (p) return p;
  const shared = photos(c.academy?.사진);
  return shared.length ? shared[i % shared.length] : null;
};
/** 사진 칸. 사진이 없으면 색면 + 아이콘 */
const picBox = (c, own, i, cls, it = {}) => {
  const p = pickPic(c, own, i);
  return p ? `<div class="${cls}">${img(p, 'p19-img')}</div>` : `<div class="${cls} p19-noimg" role="img" aria-label="사진 자리">${ic(it, i, 32)}</div>`;
};
/** 배경 사진 style (없으면 빈 글자 → CSS 색면) */
const bgOf = (c, own, i = 0) => {
  const p = pickPic(c, own, i);
  return p ? ` style="background-image:url('${esc(safeUrl(p.그림))}')"` : '';
};
const h3 = (it, cls = '') => (isBlank(it.제목) ? '' : `<h3${cls ? ` class="${cls}"` : ''}>${esc(it.제목)}</h3>`);
const propLink = (c, cls = 'p19-link') => (isBlank(c.props.링크) ? '' : `<a class="${cls}" href="${esc(safeUrl(c.props.링크))}"${ext(c.props.링크)}>${esc(isBlank(c.props.링크글자) ? '자세히 보기' : c.props.링크글자)}<span aria-hidden="true"> ${go(c.props.링크)}</span></a>`);

/** 공통 CSS: 사진·색면·체크 목록 (블록마다 범위를 좁혀 붙인다) */
const BASE_CSS = (s) => `${s} .p19-img { display: block; width: 100%; height: 100%; object-fit: cover; }
${s} .p19-noimg { display: grid; place-items: center; background: linear-gradient(135deg, var(--brand-soft), color-mix(in srgb, var(--brand) 26%, var(--surface))); color: var(--brand-text); }
${s} .p19-emo { font-size: 1.4em; line-height: 1; }
${s} .p19-checks { display: grid; gap: 8px; margin: 14px 0 0; padding: 0; list-style: none; }
${s} .p19-checks li { display: flex; gap: 8px; align-items: flex-start; line-height: 1.55; }
${s} .p19-checks svg { flex: none; margin-top: 4px; color: var(--accent-text, var(--brand-text)); }
${s} .p19-link { display: inline-flex; align-items: center; gap: 6px; margin-top: 22px; font-weight: 700; color: var(--brand-text); text-decoration: none; }
${s} h3 { margin: 0; word-break: keep-all; }
${s} p { word-break: keep-all; overflow-wrap: anywhere; }`;

// ═════════════════════════════════════════════════════════
// 특장점 101~114
// ═════════════════════════════════════════════════════════
const fItems = (c) => list(c.props.항목).filter((it) => isPlainObject(it) && !(isBlank(it.제목) && isBlank(it.글)));

const FEAT = [
  // 군집 17: 넓은 사진 바탕(어둡게) 위에 큰 글 한 항목씩, 옆으로 밀어 넘김 + 아래 번호
  { id: 101, name: '사진 바탕 한 항목씩 넘김', 묶음: '사진 강조', usage: 1, source: 'shots/c2ecd490842c/p0_s10.jpg', 조사: [R(KF, 17, 8762)],
    html: (c) => {
      const xs = fItems(c);
      const slides = xs.map((it, i) => `<li class="f101-s"><p class="f101-no">${isBlank(it.라벨) ? two(i) : esc(it.라벨)}<small> / ${two(xs.length - 1)}</small></p>${h3(it)}${para(it.글)}${checks(it.목록)}</li>`).join('');
      return c.wrap(`<div class="f101-bg"${bgOf(c, null, 0)}></div><div class="f101-in">${head(c)}<ol class="f101-track">${slides}</ol>${xs.length > 1 ? '<p class="f101-hint" aria-hidden="true">옆으로 밀어 다음 항목 보기 →</p>' : ''}</div>`, 'dark');
    } },
  // 군집 18 (+FAQ 7): 왼쪽 큰 제목·번호 목록 / 오른쪽 큰 그림
  { id: 102, name: '왼쪽 큰 제목 · 오른쪽 큰 그림', 묶음: '좌우 나눔', usage: 2, source: 'shots/ff505a6c1ec8/p0_s04.jpg', 조사: [R(KF, 18, 1104), R(KQ, 7, 1112)],
    html: (c) => {
      const xs = fItems(c);
      return c.wrap(`<div class="f102-wrap"><div class="f102-txt">${head(c)}<ol class="f102-list">${xs.map((it, i) => `<li><span class="f102-no">${two(i)}</span><div>${h3(it)}${para(it.글)}</div></li>`).join('')}</ol>${propLink(c)}</div>${picBox(c, xs[0]?.사진, 0, 'f102-vis', xs[0])}</div>`);
    } },
  // 군집 19: 가운데 밑줄 제목, 넓은 사진 위에 겹친 색 상자(번호 목록)
  { id: 103, name: '밑줄 제목 · 사진 위 색 상자', 묶음: '사진 강조', usage: 1, source: 'shots/5b32d1836bba/p1_s02.jpg', 조사: [R(KF, 19, 7026)],
    html: (c) => {
      const xs = fItems(c);
      return c.wrap(`${head(c, { cls: 'f103-head' })}<div class="f103-stage">${picBox(c, null, 0, 'f103-ph', xs[0])}<ol class="f103-box">${xs.map((it, i) => `<li><span>${two(i)}</span><div>${h3(it)}${para(it.글)}</div></li>`).join('')}</ol></div>`);
    } },
  // 군집 21: 사진 바탕(어둡게), 가운데 제목, 반투명 연한 카드 3개
  { id: 104, name: '사진 바탕 · 연한 카드 3개', 묶음: '사진 강조', usage: 1, source: 'shots/a711b5b87b5f/p1_s03.jpg', 조사: [R(KF, 21, 1042)],
    html: (c) => {
      const xs = fItems(c);
      return c.wrap(`<div class="f104-bg"${bgOf(c, null, 1)}></div><div class="f104-in">${head(c, { cls: 'f104-head' })}<div class="f104-cards n${Math.min(xs.length, 4)}">${xs.map((it, i) => `<article class="f104-c"><span class="f104-ic">${ic(it, i, 26)}</span>${h3(it)}${para(it.글)}</article>`).join('')}</div></div>`, 'dark');
    } },
  // 군집 25: 어두운 판, 줄마다 왼쪽 그림 카드 + 오른쪽 큰 이름·글
  { id: 105, name: '어두운 판 · 그림 카드와 큰 이름', 묶음: '어두운 바탕', usage: 1, source: 'shots/0b7ceee41d89/p0_s06.jpg', 조사: [R(KF, 25, 596)],
    html: (c) => c.wrap(`${head(c)}<ol class="f105-rows">${fItems(c).map((it, i) => `<li class="f105-r">${picBox(c, it.사진, i, 'f105-ph', it)}<div class="f105-txt"><p class="f105-no">${isBlank(it.라벨) ? two(i) : esc(it.라벨)}</p>${h3(it, 'f105-name')}${para(it.글)}${checks(it.목록)}</div></li>`).join('')}</ol>`, 'dark') },
  // 군집 28: 진한 색 판 — 왼쪽 제목·체크 글 / 오른쪽 흰 카드(태그)
  { id: 106, name: '색 판 · 체크 글과 흰 카드', 묶음: '색 판', usage: 1, source: 'shots/5e64c6a07d48/p0_s08.jpg', 조사: [R(KF, 28, 4392)],
    html: (c) => {
      const xs = fItems(c);
      const ck = checks(xs.map((it) => it.제목));
      return c.wrap(`<div class="f106-wrap"><div class="f106-side">${head(c)}${ck}${propLink(c)}</div><div class="f106-cards">${xs.map((it, i) => `<article class="f106-c"><p class="f106-tag">${isBlank(it.라벨) ? `POINT ${two(i)}` : esc(it.라벨)}</p>${h3(it)}${para(it.글)}</article>`).join('')}</div></div>`, 'tone-brand');
    } },
  // 군집 31: 2×2 색 타일, 가운데 겹친 원
  { id: 107, name: '2×2 색 타일 · 가운데 원', 묶음: '색 판', usage: 1, source: 'shots/c03055fabb9f/p1_s06.jpg', 조사: [R(KF, 31, 4983)],
    html: (c) => {
      const xs = fItems(c).slice(0, 4);
      const mid = isBlank(c.props.라벨) ? `${xs.length}<small>POINT</small>` : esc(c.props.라벨);
      return c.wrap(`${head(c, { cls: 'f107-head' })}<div class="f107-grid n${xs.length}">${xs.map((it, i) => `<article class="f107-t t${i + 1}"><span class="f107-ic">${ic(it, i, 28)}</span>${h3(it)}${para(it.글)}</article>`).join('')}${xs.length === 4 ? `<p class="f107-mid" aria-hidden="true">${mid}</p>` : ''}</div>`);
    } },
  // 군집 32: 글자 간격을 넓힌 제목, 동그라미 4칸
  { id: 108, name: '띄운 글자 제목 · 동그라미 4칸', 묶음: '가운데 정렬', usage: 1, source: 'shots/047b5c52eeb7/p2_s07.jpg', 조사: [R(KF, 32, 5383)],
    html: (c) => c.wrap(`${head(c, { cls: 'f108-head' })}<ul class="f108-row">${fItems(c).map((it, i) => `<li>${picBox(c, it.사진, i, 'f108-o', it)}${h3(it)}${para(it.글)}</li>`).join('')}</ul>`) },
  // 군집 33: 가운데 큰 아이콘 카드 4칸
  { id: 109, name: '큰 아이콘 카드 4칸', 묶음: '카드 격자', usage: 1, source: 'shots/e7300e81f4c6/p0_s09.jpg', 조사: [R(KF, 33, 5632)],
    html: (c) => c.wrap(`${head(c, { cls: 'f109-head' })}<div class="f109-grid n${Math.min(fItems(c).length, 4)}">${fItems(c).map((it, i) => `<article class="f109-c"><span class="f109-ic">${ic(it, i, 40)}</span>${h3(it)}${para(it.글)}</article>`).join('')}</div>`) },
  // 군집 36: 강조 글자가 큰 연한 카드 8칸(4열)
  { id: 110, name: '강조 글자 연한 카드 8칸', 묶음: '카드 격자', usage: 1, source: 'shots/f48641f2612f/p0_s02.jpg', 조사: [R(KF, 36, 6010)],
    html: (c) => c.wrap(`${head(c, { cls: 'f110-head' })}<div class="f110-grid n${Math.min(fItems(c).length, 4)}">${fItems(c).slice(0, 8).map((it, i) => `<article class="f110-c"><p class="f110-big">${isBlank(it.라벨) ? two(i) : esc(it.라벨)}</p>${h3(it)}${para(it.글)}</article>`).join('')}</div>`) },
  // 군집 37: 사진 카드, 가운데 글과 테두리 버튼 — 3칸 + 2칸 가운데 정렬
  { id: 111, name: '사진 카드 · 테두리 버튼 (3+2)', 묶음: '사진 강조', usage: 1, source: 'shots/f48641f2612f/p0_s04.jpg', 조사: [R(KF, 37, 6012)],
    html: (c) => c.wrap(`${head(c, { cls: 'f111-head' })}<div class="f111-row">${fItems(c).map((it, i) => `<article class="f111-c">${picBox(c, it.사진, i, 'f111-ph', it)}<div class="f111-txt">${h3(it)}${para(it.글)}${isBlank(it.링크) ? '' : `<a class="f111-btn" href="${esc(safeUrl(it.링크))}"${ext(it.링크)}>${esc(isBlank(it.버튼글자) ? '자세히 보기' : it.버튼글자)}</a>`}</div></article>`).join('')}</div>${propLink(c, 'f111-btn is-main')}`) },
  // 군집 39: 단계 알약 제목, 큰 그림 3칸을 세로선으로 나눔
  { id: 112, name: '단계 알약 · 세로선 3칸', 묶음: '가운데 정렬', usage: 1, source: 'shots/dc6bbaf0b385/p0_s12.jpg', 조사: [R(KF, 39, 7013)],
    html: (c) => c.wrap(`${head(c, { cls: 'f112-head' })}<ol class="f112-row">${fItems(c).map((it, i) => `<li><p class="f112-pill">${isBlank(it.라벨) ? `STEP ${two(i)}` : esc(it.라벨)}</p><span class="f112-ic">${ic(it, i, 44)}</span>${h3(it)}${para(it.글)}</li>`).join('')}</ol>`) },
  // 군집 44: 가운데 제목 / 첫 항목 글 + 사진 / 아래 아이콘 카드 4개
  { id: 113, name: '글과 사진 · 아래 아이콘 카드', 묶음: '좌우 나눔', usage: 1, source: 'shots/c2ecd490842c/p0_s03.jpg', 조사: [R(KF, 44, 8755)],
    html: (c) => {
      const [lead, ...rest] = fItems(c);
      if (!lead) return c.wrap(head(c));
      return c.wrap(`${head(c, { cls: 'f113-head' })}<div class="f113-lead"><div class="f113-txt">${isBlank(lead.라벨) ? '' : `<p class="f113-lab">${esc(lead.라벨)}</p>`}${h3(lead)}${para(lead.글)}${checks(lead.목록)}${propLink(c)}</div>${picBox(c, lead.사진, 0, 'f113-ph', lead)}</div>${rest.length ? `<div class="f113-cards n${Math.min(rest.length, 4)}">${rest.slice(0, 4).map((it, i) => `<article class="f113-c"><span class="f113-ic">${ic(it, i + 1, 26)}</span>${h3(it)}${para(it.글)}</article>`).join('')}</div>` : ''}`);
    } },
  // 군집 9: 색 띠 위 단계 원, 원 사이 꺾쇠
  { id: 114, name: '색 띠 · 단계 원과 꺾쇠', 묶음: '색 판', usage: 3, source: 'shots/b2f30bf8d675/p0_s02.jpg', 조사: [R(KF, 9, 1667, 3)],
    html: (c) => {
      const xs = fItems(c);
      const steps = xs.map((it, i) => `<li class="f114-s"><span class="f114-o"><span class="f114-ic">${ic(it, i, 30)}</span><b>${isBlank(it.라벨) ? `STEP ${two(i)}` : esc(it.라벨)}</b></span>${h3(it)}${para(it.글)}</li>`);
      return c.wrap(`${head(c, { cls: 'f114-head' })}<ol class="f114-row">${steps.join('<li class="f114-chev" aria-hidden="true">›</li>')}</ol>`, 'tone-brand');
    } },
];

const FS = '.sec-feat';
const fs = (n) => `${FS}.v${n}`;
const FEAT_CSS = `/* 특장점 101~114 (T-140) */
${[101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114].map((n) => BASE_CSS(fs(n))).join('\n')}
${fs(101)}, ${fs(104)} { position: relative; overflow: hidden; }
${fs(101)} > .sec-inner, ${fs(104)} > .sec-inner { position: static; }
${fs(101)} .f101-bg, ${fs(104)} .f104-bg { position: absolute; inset: 0; background: linear-gradient(135deg, color-mix(in srgb, var(--brand) 55%, #000), #10151f) center / cover no-repeat; }
${fs(101)} .f101-bg::after, ${fs(104)} .f104-bg::after { content: ''; position: absolute; inset: 0; background: rgba(8, 12, 20, .72); }
${fs(101)} .sec-inner > :not(.f101-bg), ${fs(104)} .sec-inner > :not(.f104-bg) { position: relative; }
${fs(101)} .f101-in { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: clamp(28px, 5vw, 72px); align-items: center; min-height: 420px; }
${fs(101)} .sec-head { margin: 0; text-align: left; }
${fs(101)} .f101-track { display: grid; grid-auto-flow: column; grid-auto-columns: 100%; overflow-x: auto; scroll-snap-type: x mandatory; margin: 0; padding: 0; list-style: none; scrollbar-width: none; }
${fs(101)} .f101-track::-webkit-scrollbar { display: none; }
${fs(101)} .f101-s { scroll-snap-align: start; padding: 6px 4px 6px 28px; border-left: 3px solid var(--accent-text, var(--brand-text)); min-width: 0; }
${fs(101)} .f101-no { margin: 0 0 14px; font-size: clamp(2.2rem, 4vw, 3.2rem); font-weight: 800; line-height: 1; color: var(--accent-text, var(--brand-text)); }
${fs(101)} .f101-no small { font-size: 1rem; color: var(--muted); font-weight: 600; }
${fs(101)} .f101-s h3 { font-size: clamp(1.4rem, 2.6vw, 2rem); line-height: 1.3; }
${fs(101)} .f101-s p { margin: 12px 0 0; color: var(--muted); line-height: 1.7; }
${fs(101)} .f101-hint { grid-column: 2; margin: -12px 0 0; font-size: .85rem; color: var(--muted); }
${fs(102)} .f102-wrap { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: clamp(28px, 5vw, 80px); align-items: center; }
${fs(102)} .sec-head { text-align: left; margin-bottom: 28px; }
${fs(102)} .sec-head .a-title { font-size: clamp(2rem, 4vw, 3rem); }
${fs(102)} .f102-list { display: grid; gap: 18px; margin: 0; padding: 0; list-style: none; }
${fs(102)} .f102-list li { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 12px; padding-top: 18px; border-top: 1px solid var(--line); }
${fs(102)} .f102-no { font-weight: 800; color: var(--brand-text); }
${fs(102)} .f102-list p { margin: 6px 0 0; color: var(--muted); }
${fs(102)} .f102-vis { aspect-ratio: 4 / 5; border-radius: calc(var(--radius) * 2); overflow: hidden; }
${fs(103)} .f103-head { text-align: center; }
${fs(103)} .f103-head .a-title { display: inline-block; padding-bottom: 12px; border-bottom: 4px solid var(--brand); }
${fs(103)} .f103-stage { position: relative; padding-bottom: 60px; }
${fs(103)} .f103-ph { aspect-ratio: 21 / 9; border-radius: var(--radius); overflow: hidden; }
${fs(103)} .f103-box { position: absolute; right: clamp(16px, 4vw, 56px); bottom: 0; width: min(460px, 50%); display: grid; gap: 16px; margin: 0; padding: 30px 32px; list-style: none; background: var(--brand); color: var(--brand-contrast); border-radius: var(--radius); box-shadow: var(--shadow); }
${fs(103)} .f103-box li { display: grid; grid-template-columns: 34px minmax(0, 1fr); gap: 10px; }
${fs(103)} .f103-box span { font-weight: 800; opacity: .7; }
${fs(103)} .f103-box h3 { font-size: 1.08rem; color: inherit; }
${fs(103)} .f103-box p { margin: 4px 0 0; opacity: .85; font-size: .94rem; }
${fs(104)} .f104-head { text-align: center; }
${fs(104)} .f104-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--card-gap); }
${fs(104)} .f104-cards.n4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
${fs(104)} .f104-cards.n2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
${fs(104)} .f104-c { display: grid; gap: 10px; justify-items: center; text-align: center; padding: 34px 24px; border-radius: var(--radius); background: rgba(255, 255, 255, .12); border: 1px solid rgba(255, 255, 255, .22); backdrop-filter: blur(6px); min-width: 0; }
${fs(104)} .f104-ic { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 50%; background: rgba(255, 255, 255, .9); color: #1c2330; }
${fs(104)} .f104-c p { margin: 0; color: var(--muted); }
${fs(105)} .f105-rows { display: grid; gap: 22px; margin: 0; padding: 0; list-style: none; }
${fs(105)} .f105-r { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 7fr); gap: clamp(20px, 4vw, 56px); align-items: center; padding: 22px; background: var(--surface); border-radius: var(--radius); }
${fs(105)} .f105-ph { aspect-ratio: 4 / 3; border-radius: calc(var(--radius) * .8); overflow: hidden; }
${fs(105)} .f105-no { margin: 0 0 6px; font-weight: 800; letter-spacing: .08em; color: var(--accent-text, var(--brand-text)); }
${fs(105)} .f105-name { font-size: clamp(1.6rem, 3vw, 2.4rem); line-height: 1.2; }
${fs(105)} .f105-txt > p:not(.f105-no) { margin: 12px 0 0; color: var(--muted); line-height: 1.7; }
${fs(106)} .f106-wrap { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 7fr); gap: clamp(28px, 5vw, 72px); align-items: start; }
${fs(106)} .sec-head { text-align: left; margin-bottom: 10px; }
${fs(106)} .f106-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
${fs(106)} .f106-c { padding: 26px 24px; background: #fff; color: #1c2330; border-radius: var(--radius); min-width: 0; }
${fs(106)} .f106-c h3 { color: #1c2330; }
${fs(106)} .f106-c p { margin: 8px 0 0; color: #5d6675; }
${fs(106)} .f106-c .f106-tag { display: inline-block; margin: 0 0 14px; padding: 4px 12px; border-radius: 999px; background: var(--tone-brand-bg); color: var(--tone-brand-on); font-size: .78rem; font-weight: 700; letter-spacing: .06em; }
${fs(107)} .f107-head { text-align: center; }
${fs(107)} .f107-grid { position: relative; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
${fs(107)} .f107-grid.n3 > :last-child { grid-column: 1 / -1; }
${fs(107)} .f107-grid.n1 { grid-template-columns: 1fr; }
${fs(107)} .f107-t { display: grid; gap: 8px; align-content: center; min-height: 220px; padding: 34px clamp(24px, 4vw, 56px); border-radius: var(--radius); min-width: 0; }
${fs(107)} .f107-t.t1, ${fs(107)} .f107-t.t4 { background: var(--brand); color: var(--brand-contrast); }
${fs(107)} .f107-t.t2, ${fs(107)} .f107-t.t3 { background: var(--brand-soft); color: var(--text); }
${fs(107)} .f107-t.t2, ${fs(107)} .f107-t.t4 { text-align: right; justify-items: end; }
${fs(107)} .f107-t h3 { color: inherit; font-size: 1.2rem; }
${fs(107)} .f107-t p { margin: 0; opacity: .85; max-width: 26em; }
${fs(107)} .f107-mid { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); display: grid; place-items: center; align-content: center; width: 150px; height: 150px; margin: 0; border-radius: 50%; background: var(--surface); border: 8px solid var(--bg); color: var(--brand-text); font-size: 2.6rem; font-weight: 900; line-height: 1; box-shadow: var(--shadow); text-align: center; }
${fs(107)} .f107-mid small { font-size: .8rem; letter-spacing: .14em; margin-top: 4px; }
${fs(108)} .f108-head { text-align: center; }
${fs(108)} .f108-head .a-title { letter-spacing: .18em; }
${fs(108)} .f108-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: clamp(20px, 3vw, 40px); margin: 0; padding: 0; list-style: none; text-align: center; }
${fs(108)} .f108-row li { display: grid; justify-items: center; gap: 8px; min-width: 0; }
${fs(108)} .f108-o { width: min(180px, 100%); aspect-ratio: 1; border-radius: 50%; overflow: hidden; margin-bottom: 10px; box-shadow: 0 0 0 6px var(--brand-soft); }
${fs(108)} .f108-row p { margin: 0; color: var(--muted); }
${fs(109)} .f109-head { text-align: center; }
${fs(109)} .f109-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--card-gap); }
${fs(109)} .f109-grid.n3, ${fs(110)} .f110-grid.n3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
${fs(109)} .f109-grid.n2, ${fs(110)} .f110-grid.n2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
${fs(109)} .f109-grid.n1, ${fs(110)} .f110-grid.n1 { grid-template-columns: minmax(0, 420px); justify-content: center; }
${fs(109)} .f109-c { display: grid; justify-items: center; align-content: start; gap: 10px; padding: 38px 22px; text-align: center; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); min-width: 0; }
${fs(109)} .f109-ic { display: grid; place-items: center; width: 88px; height: 88px; margin-bottom: 8px; border-radius: 50%; background: var(--brand-soft); color: var(--brand-text); }
${fs(109)} .f109-c p { margin: 0; color: var(--muted); font-size: .94rem; }
${fs(110)} .f110-head { text-align: center; }
${fs(110)} .f110-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
${fs(110)} .f110-c { padding: 26px 22px; border-radius: var(--radius); background: color-mix(in srgb, var(--brand-soft) 70%, var(--surface)); min-width: 0; }
${fs(110)} .f110-big { margin: 0 0 12px; font-size: clamp(1.6rem, 2.6vw, 2.1rem); font-weight: 900; line-height: 1.1; color: var(--brand-text); overflow-wrap: anywhere; }
${fs(110)} .f110-c h3 { font-size: 1.02rem; }
${fs(110)} .f110-c p:not(.f110-big) { margin: 6px 0 0; color: var(--muted); font-size: .92rem; }
${fs(111)} .f111-head { text-align: center; }
${fs(111)} .f111-row { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--card-gap); }
${fs(111)} .f111-c { flex: 0 1 calc((100% - var(--card-gap) * 2) / 3); display: flex; flex-direction: column; background: var(--surface); border: var(--card-line); border-radius: var(--radius); overflow: hidden; min-width: 0; }
${fs(111)} .f111-ph { aspect-ratio: 16 / 10; }
${fs(111)} .f111-txt { display: grid; justify-items: center; gap: 8px; padding: 24px 22px 28px; text-align: center; }
${fs(111)} .f111-txt p { margin: 0; color: var(--muted); }
${fs(111)} .f111-btn { display: inline-flex; align-items: center; min-height: 40px; margin-top: 8px; padding: 0 22px; border: 1px solid var(--brand-text); border-radius: 999px; color: var(--brand-text); font-weight: 700; text-decoration: none; }
${fs(111)} .f111-btn:hover { background: var(--brand); color: var(--brand-contrast); border-color: var(--brand); }
${fs(111)} .f111-btn.is-main { display: flex; width: max-content; margin: 32px auto 0; }
${fs(112)} .f112-head { text-align: center; }
${fs(112)} .f112-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); margin: 0; padding: 0; list-style: none; }
${fs(112)} .f112-row li { display: grid; justify-items: center; align-content: start; gap: 12px; padding: 10px clamp(16px, 3vw, 40px); text-align: center; border-left: 1px solid var(--line); min-width: 0; }
${fs(112)} .f112-row li:first-child { border-left: 0; }
${fs(112)} .f112-pill { margin: 0; padding: 6px 18px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-size: .82rem; font-weight: 800; letter-spacing: .08em; }
${fs(112)} .f112-ic { display: grid; place-items: center; width: 110px; height: 110px; margin: 8px 0; border-radius: 50%; background: var(--bg-alt); color: var(--brand-text); }
${fs(112)} .f112-row p:not(.f112-pill) { margin: 0; color: var(--muted); }
${fs(113)} .f113-head { text-align: center; }
${fs(113)} .f113-lead { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(28px, 5vw, 72px); align-items: center; }
${fs(113)} .f113-lab { margin: 0 0 8px; font-weight: 800; color: var(--brand-text); letter-spacing: .06em; }
${fs(113)} .f113-txt h3 { font-size: clamp(1.4rem, 2.4vw, 1.9rem); line-height: 1.3; }
${fs(113)} .f113-txt > p:not(.f113-lab) { margin: 12px 0 0; color: var(--muted); line-height: 1.75; }
${fs(113)} .f113-ph { aspect-ratio: 3 / 2; border-radius: var(--radius); overflow: hidden; }
${fs(113)} .f113-cards { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-top: clamp(32px, 5vw, 56px); }
${fs(113)} .f113-cards.n3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
${fs(113)} .f113-cards.n2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
${fs(113)} .f113-cards.n1 { grid-template-columns: 1fr; }
${fs(113)} .f113-c { display: grid; gap: 8px; align-content: start; padding: 24px 20px; border: var(--card-line); border-radius: var(--radius); background: var(--surface); min-width: 0; }
${fs(113)} .f113-ic { color: var(--brand-text); }
${fs(113)} .f113-c h3 { font-size: 1rem; }
${fs(113)} .f113-c p { margin: 0; color: var(--muted); font-size: .9rem; }
${fs(114)} .f114-head { text-align: center; }
${fs(114)} .f114-row { display: flex; justify-content: center; align-items: flex-start; gap: 8px; margin: 0; padding: 0; list-style: none; }
${fs(114)} .f114-s { flex: 1 1 0; display: grid; justify-items: center; gap: 10px; text-align: center; min-width: 0; max-width: 240px; }
${fs(114)} .f114-o { display: grid; place-items: center; align-content: center; gap: 6px; width: 132px; height: 132px; border-radius: 50%; background: var(--tone-brand-on); color: var(--tone-brand-bg); }
${fs(114)} .f114-o b { font-size: .76rem; letter-spacing: .08em; }
${fs(114)} .f114-s p { margin: 0; color: var(--muted); font-size: .92rem; }
${fs(114)} .f114-chev { flex: none; align-self: flex-start; margin-top: 40px; font-size: 3rem; line-height: 1; opacity: .6; }
@media (max-width: 1024px) {
  ${fs(109)} .f109-grid.n4, ${fs(110)} .f110-grid.n4, ${fs(113)} .f113-cards.n4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  ${fs(111)} .f111-c { flex-basis: calc((100% - var(--card-gap)) / 2); }
  ${fs(114)} .f114-o { width: 104px; height: 104px; }
}
@media (max-width: 720px) {
  ${fs(101)} .f101-in, ${fs(102)} .f102-wrap, ${fs(106)} .f106-wrap, ${fs(113)} .f113-lead { grid-template-columns: 1fr; }
  ${fs(101)} .f101-in { min-height: 0; }
  ${fs(101)} .f101-hint { grid-column: 1; margin: 0; }
  ${fs(102)} .f102-vis { aspect-ratio: 4 / 3; order: -1; }
  ${fs(103)} .f103-stage { padding-bottom: 0; }
  ${fs(103)} .f103-box { position: static; width: auto; margin: -28px 12px 0; padding: 24px 20px; }
  ${fs(104)} .f104-cards, ${fs(104)} .f104-cards.n4, ${fs(104)} .f104-cards.n2 { grid-template-columns: 1fr; }
  ${fs(104)} .f104-c { padding: 24px 18px; }
  ${fs(105)} .f105-r { grid-template-columns: 1fr; padding: 16px; }
  ${fs(106)} .f106-cards, ${fs(107)} .f107-grid { grid-template-columns: 1fr; }
  ${fs(107)} .f107-t { min-height: 0; padding: 26px 22px; }
  ${fs(107)} .f107-t.t2, ${fs(107)} .f107-t.t4 { text-align: left; justify-items: start; }
  ${fs(107)} .f107-t.t2 { background: var(--brand); color: var(--brand-contrast); }
  ${fs(107)} .f107-t.t4 { background: var(--brand-soft); color: var(--text); }
  ${fs(107)} .f107-mid { position: static; transform: none; order: -1; justify-self: center; width: 110px; height: 110px; font-size: 2rem; border-width: 0; }
  ${fs(108)} .f108-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  ${fs(108)} .f108-head .a-title { letter-spacing: .06em; }
  ${fs(109)} .f109-grid[class], ${fs(110)} .f110-grid[class] { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  ${fs(110)} .f110-c { padding: 18px 14px; }
  ${fs(111)} .f111-c { flex-basis: 100%; }
  ${fs(112)} .f112-row li { border-left: 0; border-top: 1px solid var(--line); padding: 26px 8px; }
  ${fs(112)} .f112-row li:first-child { border-top: 0; }
  ${fs(113)} .f113-cards[class] { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  ${fs(114)} .f114-row { flex-direction: column; align-items: center; gap: 4px; }
  ${fs(114)} .f114-s { max-width: none; width: 100%; }
  ${fs(114)} .f114-chev { align-self: center; margin: 0; transform: rotate(90deg); font-size: 2.2rem; }
}
@media (max-width: 420px) {
  ${fs(109)} .f109-grid[class], ${fs(110)} .f110-grid[class], ${fs(113)} .f113-cards[class] { grid-template-columns: 1fr; }
}`;

// ═════════════════════════════════════════════════════════
// 자주묻는질문 101~105
// ═════════════════════════════════════════════════════════
const qItems = (c) => list(c.props.항목).map((x) => (typeof x === 'string' ? { 질문: x } : obj(x))).filter((x) => !isBlank(x.질문));
const firstOpen = (c) => Number(c.props.처음열기) === 1;
const qBtn = (x, cls) => (isBlank(x.링크) ? '' : `<a class="${cls}" href="${esc(safeUrl(x.링크))}"${ext(x.링크)}>${esc(isBlank(x.버튼글자) ? '자세히 보기' : x.버튼글자)} <span aria-hidden="true">${go(x.링크)}</span></a>`);
/** <details> 한 줄: JS 없이 키보드·화면 읽기로 열고 닫힌다 */
const qRow = (x, i, open, { cls, q = '', a = '' }) => `<details class="${cls}"${open ? ' open' : ''}><summary>${q ? `<span class="q-mark">${q}</span>` : ''}<span class="q-q">${esc(x.질문)}</span><span class="q-pm" aria-hidden="true"></span></summary>${isBlank(x.답) && isBlank(x.링크) ? '' : `<div class="q-a">${a ? `<span class="q-amark">${a}</span>` : ''}<div>${isBlank(x.답) ? '' : `<p>${br(x.답)}</p>`}${qBtn(x, 'q-go')}</div></div>`}</details>`;
/** 학원 연락 통로(전화·카카오·오시는 길). 빈 것은 빠진다 */
const channels = (c) => {
  const a = c.academy ?? {};
  return [
    isBlank(a.전화) ? null : { 이름: '전화 문의', 값: str(a.전화), 링크: telHref(a.전화), ic: '전화' },
    isBlank(a.카카오채널) ? null : { 이름: '카카오톡 문의', 값: '채널로 묻기', 링크: safeUrl(a.카카오채널), ic: '말풍선', ext: true },
    isBlank(a.주소) ? null : { 이름: '오시는 길', 값: str(a.주소), 링크: mapLink(a.주소), ic: '위치', ext: true },
  ].filter(Boolean);
};
const chLink = (ch, cls, inner) => `<a class="${cls}" href="${esc(ch.링크)}"${ch.ext ? ' rel="noopener"' : ''}>${inner}</a>`;

const FAQ = [
  // 군집 6: 위 제목 좌우 배치(왼쪽 제목 / 오른쪽 소개), 연한 바탕 위 흰 둥근 상자 목록
  { id: 101, name: '좌우 머리 · 흰 둥근 상자', 묶음: '상자형', usage: 1, source: 'shots/88a5974c225c/p0_s18.jpg', 조사: [R(KQ, 6, 6330)],
    html: (c) => c.wrap(`<div class="q101-head">${head(c, { intro: false })}${para(c.props.소개, 'q101-intro')}</div><div class="q101-list">${qItems(c).map((x, i) => qRow(x, i, firstOpen(c) && i === 0, { cls: 'q101-i', q: 'Q' })).join('')}</div>`, 'q101-bg') },
  // 군집 9: 대표색 띠 위에 흰 알약 질문
  { id: 102, name: '색 띠 · 흰 알약 질문', 묶음: '색 판', usage: 1, source: 'shots/38e38dcd1788/p0_s09.jpg', 조사: [R(KQ, 9, 856)],
    html: (c) => c.wrap(`${head(c, { cls: 'q102-head' })}<div class="q102-list">${qItems(c).map((x, i) => qRow(x, i, firstOpen(c) && i === 0, { cls: 'q102-i', q: 'Q.' })).join('')}</div>`, 'tone-brand') },
  // 군집 15: 분류 탭(항목.분류, 둘 이상일 때) · Q01 번호 · A 배지 · 아래 문의 띠
  { id: 103, name: '분류 탭 · Q01 번호 · 문의 띠', 묶음: '펼침 목록', usage: 1, source: 'shots/e7300e81f4c6/p0_s10.jpg', 조사: [R(KQ, 15, 5633)],
    html: (c) => {
      const xs = qItems(c);
      const cats = [...new Set(xs.map((x) => str(x.분류).trim()).filter(Boolean))];
      const row = (x, i) => qRow(x, i, firstOpen(c) && i === 0, { cls: 'q103-i', q: `Q${two(i)}`, a: 'A' });
      let body;
      if (cats.length >= 2) {
        const nm = `q103-${hash(xs.map((x) => x.질문).join('|'))}`;
        const tabs = ['전체', ...cats];
        body = `<div class="q103-tabs">${tabs.map((t, k) => `<input type="radio" class="q103-r" name="${nm}" id="${nm}-${k}"${k === 0 ? ' checked' : ''}>`).join('')}<div class="q103-bar" role="tablist">${tabs.map((t, k) => `<label for="${nm}-${k}">${esc(t)}</label>`).join('')}</div><div class="q103-panes">${tabs.map((t, k) => `<div class="q103-p">${(k === 0 ? xs : xs.filter((x) => str(x.분류).trim() === t)).map(row).join('')}</div>`).join('')}</div></div>`;
      } else body = `<div class="q103-list">${xs.map(row).join('')}</div>`;
      const ch = channels(c).filter((x) => x.ic !== '위치');
      const note = isBlank(c.props.안내) ? '' : esc(c.props.안내);
      const band = note || ch.length ? `<div class="q103-band">${note ? `<p>${note}</p>` : ''}${ch.length ? `<div class="q103-chs">${ch.map((x) => chLink(x, 'q103-ch', `${svg(x.ic, 18)}<span>${esc(x.이름 === '전화 문의' ? x.값 : x.이름)}</span>`)).join('')}</div>` : ''}</div>` : '';
      return c.wrap(`${head(c, { cls: 'q103-head' })}${body}${band}`);
    } },
  // 군집 18: 질문 띠 목록 + 아래 바로가기 3칸(전화·카카오·오시는 길)
  { id: 104, name: '질문 띠 · 바로가기 3칸', 묶음: '펼침 목록', usage: 1, source: 'shots/37c191b19491/p0_s07.jpg', 조사: [R(KQ, 18, 6903)],
    html: (c) => {
      const ch = channels(c);
      return c.wrap(`${head(c, { cls: 'q104-head' })}<div class="q104-list">${qItems(c).map((x, i) => qRow(x, i, firstOpen(c) && i === 0, { cls: 'q104-i' })).join('')}</div>${ch.length ? `<div class="q104-go n${ch.length}">${ch.map((x) => chLink(x, 'q104-c', `<span class="q104-ic">${svg(x.ic, 24)}</span><b>${esc(x.이름)}</b><small>${esc(x.값)}</small>`)).join('')}</div>` : ''}`);
    } },
  // 군집 22: 어두운 판 좌우 — 왼쪽 제목·버튼 / 오른쪽 'Q.' 상자 목록
  { id: 105, name: '어두운 좌우 · Q. 상자 목록', 묶음: '어두운 바탕', usage: 1, source: 'shots/6ead4f6e4ff2/p0_s17.jpg', 조사: [R(KQ, 22, 8857)],
    html: (c) => {
      const ch = channels(c).slice(0, 2);
      return c.wrap(`<div class="q105-wrap"><div class="q105-side">${head(c)}${ch.length ? `<div class="q105-btns">${ch.map((x) => chLink(x, 'q105-b', `${svg(x.ic, 18)}<span>${esc(x.이름)}</span>`)).join('')}</div>` : ''}</div><div class="q105-list">${qItems(c).map((x, i) => qRow(x, i, firstOpen(c) && i === 0, { cls: 'q105-i', q: 'Q.' })).join('')}</div></div>`, 'dark');
    } },
];

const QS = (n) => `.sec-faq.v${n}`;
const QBASE = (s) => `${BASE_CSS(s)}
${s} details > summary { display: flex; align-items: center; gap: 12px; cursor: pointer; list-style: none; }
${s} details > summary::-webkit-details-marker { display: none; }
${s} .q-q { flex: 1 1 auto; min-width: 0; font-weight: 700; word-break: keep-all; overflow-wrap: anywhere; }
${s} .q-mark { flex: none; font-weight: 900; color: var(--brand-text); }
${s} .q-pm { position: relative; flex: none; width: 16px; height: 16px; }
${s} .q-pm::before, ${s} .q-pm::after { content: ''; position: absolute; left: 0; top: 7px; width: 16px; height: 2px; background: currentColor; transition: transform .2s; }
${s} .q-pm::after { transform: rotate(90deg); }
${s} details[open] .q-pm::after { transform: rotate(0deg); }
${s} .q-a { display: flex; gap: 12px; }
${s} .q-a p { margin: 0; color: var(--muted); line-height: 1.75; }
${s} .q-go { display: inline-flex; margin-top: 10px; font-weight: 700; color: var(--brand-text); text-decoration: none; }
${s} summary:focus-visible { outline: 2px solid var(--brand-text); outline-offset: 3px; }`;
const tabCss = Array.from({ length: 8 }, (_, i) => `${QS(103)} .q103-r:nth-of-type(${i + 1}):checked ~ .q103-panes > .q103-p:nth-child(${i + 1}) { display: grid; }
${QS(103)} .q103-r:nth-of-type(${i + 1}):checked ~ .q103-bar > label:nth-child(${i + 1}) { background: var(--brand); color: var(--brand-contrast); border-color: var(--brand); }
${QS(103)} .q103-r:nth-of-type(${i + 1}):focus-visible ~ .q103-bar > label:nth-child(${i + 1}) { outline: 2px solid var(--brand-text); outline-offset: 2px; }`).join('\n');
const FAQ_CSS = `/* 자주묻는질문 101~105 (T-140) */
${[101, 102, 103, 104, 105].map((n) => QBASE(QS(n))).join('\n')}
body ${QS(101)}.q101-bg { background-color: var(--bg-alt); }
${QS(101)} .q101-head { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: clamp(20px, 4vw, 64px); align-items: end; margin-bottom: 32px; }
${QS(101)} .q101-head .sec-head { margin: 0; text-align: left; }
${QS(101)} .q101-intro { margin: 0; color: var(--muted); line-height: 1.7; }
${QS(101)} .q101-list { display: grid; gap: 12px; }
${QS(101)} .q101-i { background: var(--surface); border-radius: calc(var(--radius) * 1.5); box-shadow: var(--shadow); }
${QS(101)} .q101-i summary { padding: 22px 26px; }
${QS(101)} .q101-i .q-a { padding: 0 26px 24px 54px; }
${QS(102)} .q102-head { text-align: center; }
${QS(102)} .q102-list { display: grid; gap: 12px; max-width: 860px; margin: 0 auto; }
${QS(102)} .q102-i { background: #fff; color: #1c2330; border-radius: 32px; }
${QS(102)} .q102-i summary { min-height: 64px; padding: 14px 28px; }
${QS(102)} .q102-i .q-mark { color: var(--tone-brand-bg); }
${QS(102)} .q102-i .q-a { padding: 0 28px 22px 64px; }
${QS(102)} .q102-i .q-a p { color: #5d6675; }
${QS(102)} .q102-i .q-go { color: #1c2330; }
${QS(103)} .q103-head { text-align: center; }
${QS(103)} .q103-r { position: absolute; opacity: 0; pointer-events: none; }
${QS(103)} .q103-bar { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-bottom: 26px; }
${QS(103)} .q103-bar label { padding: 10px 22px; border: 1px solid var(--line); border-radius: 999px; font-weight: 700; cursor: pointer; }
${QS(103)} .q103-p { display: none; }
${QS(103)} .q103-list, ${QS(103)} .q103-p { border-top: 2px solid var(--text); }
${QS(103)} .q103-i { border-bottom: 1px solid var(--line); }
${QS(103)} .q103-i summary { padding: 22px 8px; }
${QS(103)} .q103-i .q-mark { min-width: 3em; font-size: 1.05rem; }
${QS(103)} .q103-i .q-a { padding: 20px 20px 24px; background: var(--bg-alt); }
${QS(103)} .q-amark { flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); font-weight: 800; font-size: .9rem; }
${QS(103)} .q103-band { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px 28px; margin-top: 32px; padding: 22px clamp(20px, 3vw, 36px); border-radius: var(--radius); background: var(--brand-soft); }
${QS(103)} .q103-band p { margin: 0; font-weight: 700; }
${QS(103)} .q103-chs { display: flex; flex-wrap: wrap; gap: 10px; }
${QS(103)} .q103-ch { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 18px; border-radius: var(--btn-radius); background: var(--surface); color: var(--text); font-weight: 700; text-decoration: none; }
${tabCss}
${QS(104)} .q104-head { text-align: center; }
${QS(104)} .q104-list { display: grid; gap: 8px; }
${QS(104)} .q104-i { border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
${QS(104)} .q104-i summary { padding: 18px 22px; border-left: 4px solid var(--brand); border-radius: var(--radius); }
${QS(104)} .q104-i[open] summary { background: var(--brand-soft); border-radius: var(--radius) var(--radius) 0 0; }
${QS(104)} .q104-i .q-a { padding: 18px 22px 22px 26px; }
${QS(104)} .q104-go { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 36px; }
${QS(104)} .q104-go.n2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
${QS(104)} .q104-go.n1 { grid-template-columns: 1fr; }
${QS(104)} .q104-c { display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-rows: auto auto; column-gap: 14px; align-items: center; padding: 20px 22px; border-radius: var(--radius); background: var(--bg-alt); color: var(--text); text-decoration: none; min-width: 0; }
${QS(104)} .q104-ic { grid-row: 1 / 3; display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); }
${QS(104)} .q104-c small { color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
${QS(105)} .q105-wrap { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 7fr); gap: clamp(28px, 5vw, 80px); align-items: start; }
${QS(105)} .sec-head { text-align: left; margin-bottom: 24px; }
${QS(105)} .q105-btns { display: flex; flex-wrap: wrap; gap: 10px; }
${QS(105)} .q105-b { display: inline-flex; align-items: center; gap: 8px; min-height: var(--btn-h); padding: 0 20px; border: 1px solid currentColor; border-radius: var(--btn-radius); color: var(--text); font-weight: 700; text-decoration: none; }
${QS(105)} .q105-b:hover { background: var(--text); color: var(--bg); }
${QS(105)} .q105-list { display: grid; gap: 10px; }
${QS(105)} .q105-i { border: 1px solid var(--line); background: var(--surface); border-radius: calc(var(--radius) * .6); }
${QS(105)} .q105-i summary { padding: 20px 22px; }
${QS(105)} .q105-i .q-mark { color: var(--accent-text, var(--brand-text)); font-size: 1.15rem; }
${QS(105)} .q105-i .q-a { padding: 0 22px 22px 52px; }
@media (max-width: 720px) {
  ${QS(101)} .q101-head, ${QS(105)} .q105-wrap { grid-template-columns: 1fr; }
  ${QS(101)} .q101-i summary { padding: 18px; }
  ${QS(101)} .q101-i .q-a, ${QS(102)} .q102-i .q-a, ${QS(105)} .q105-i .q-a { padding: 0 18px 18px; }
  ${QS(102)} .q102-i { border-radius: 22px; }
  ${QS(102)} .q102-i summary { padding: 12px 20px; }
  ${QS(103)} .q103-i .q-mark { min-width: 2.6em; }
  ${QS(103)} .q103-band { flex-direction: column; align-items: stretch; }
  ${QS(103)} .q103-ch { justify-content: center; }
  ${QS(104)} .q104-go, ${QS(104)} .q104-go.n2 { grid-template-columns: 1fr; }
  ${QS(105)} .q105-i summary { padding: 16px; }
}`;

// ═════════════════════════════════════════════════════════
// 지점안내 101~103
// ═════════════════════════════════════════════════════════
const bItems = (c) => list(c.props.항목).map(obj).filter((x) => !isBlank(x.이름));
const badges = (b, cls = 'b-badges') => { const xs = list(b.배지).filter((s) => !isBlank(s)); return xs.length ? `<ul class="${cls}">${xs.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''; };
const bTel = (b, cls) => (isBlank(b.전화) ? '' : `<a class="${cls}" href="${esc(telHref(b.전화))}">${svg('전화', 16)}<span>${esc(b.전화)}</span></a>`);
const bMore = (b) => (!isBlank(b.링크) ? b.링크 : !isBlank(b.홈페이지) ? b.홈페이지 : !isBlank(b.주소) ? mapLink(b.주소) : '');
/** 지점 사진: 지점 사진 → 학원 사진 → 색면 */
const bPic = (c, b, i, cls) => {
  const p = pickPic(c, b.사진, i);
  return p ? `<div class="${cls}">${img(p, 'p19-img')}</div>` : `<div class="${cls} p19-noimg" role="img" aria-label="사진 자리">${svg('건물', 34)}</div>`;
};
// 지도 바탕의 핀 자리(%) — 지점 순서대로 돌려 쓴다
const PINS = [[13, 24], [86, 20], [15, 80], [84, 76], [10, 52], [90, 48], [28, 94], [72, 96]];

const BRANCH = [
  // 군집 3: 지도 그림 바탕(도로·블록을 CSS 로 그림) 위에 지점 핀, 가운데 흰 상자 + '지점 찾기' 버튼
  { id: 101, name: '지도 바탕 · 지점 찾기 버튼', 묶음: '지도형', usage: 1, source: 'shots/19bf8d45a02d/p0_s14.jpg', 조사: [R(KB, 3, 681)],
    html: (c) => {
      const bs = bItems(c);
      const first = bs.find((b) => !isBlank(bMore(b)));
      const go1 = first ? `<a class="b101-btn" href="${esc(safeUrl(bMore(first)))}"${ext(bMore(first))}>${svg('위치', 18)}<span>지점 찾기</span></a>` : '';
      const pins = bs.slice(0, PINS.length).map((b, i) => `<li style="left:${PINS[i][0]}%;top:${PINS[i][1]}%">${aOr(bMore(b), `${svg('위치', 18)}<span>${esc(b.이름)}</span>`, 'b101-pin')}</li>`).join('');
      return c.wrap(`<div class="b101-map"><span class="b101-roads" aria-hidden="true"></span><ul class="b101-pins">${pins}</ul><div class="b101-card">${head(c, { cls: 'b101-head' })}<p class="b101-n">${bs.length}개 지점</p>${go1}</div></div>`);
    } },
  // 군집 7: 사진 카드 — 가운데 정렬 이름·배지·주소, 아래 알약 버튼(전화·자세히)
  { id: 102, name: '사진 카드 · 알약 버튼', 묶음: '카드 격자', usage: 1, source: 'shots/7d86828fe0dc/p0_s02.jpg', 조사: [R(KB, 7, 4562)],
    html: (c) => c.wrap(`${head(c, { cls: 'b102-head' })}<div class="b102-grid">${bItems(c).map((b, i) => {
      const more = bMore(b);
      const btns = [bTel(b, 'b102-pill'), isBlank(more) ? '' : `<a class="b102-pill is-fill" href="${esc(safeUrl(more))}"${ext(more)}>자세히 보기</a>`].join('');
      return `<article class="b102-c">${bPic(c, b, i, 'b102-ph')}<div class="b102-txt"><h3>${esc(b.이름)}</h3>${badges(b)}${para(b.주소, 'b102-addr')}${btns ? `<div class="b102-btns">${btns}</div>` : ''}</div></article>`;
    }).join('')}</div>`) },
  // 군집 10: 어두운 판 — 사진 카드 가로 넘김 + 아래 지점별 전화 띠
  { id: 103, name: '어두운 판 · 사진 넘김과 전화 띠', 묶음: '어두운 바탕', usage: 1, source: 'shots/00bd00c06784/p0_s03.jpg', 조사: [R(KB, 10, 6140)],
    html: (c) => {
      const bs = bItems(c);
      const cards = bs.map((b, i) => `<li>${aOr(bMore(b), `${bPic(c, b, i, 'b103-ph')}<div class="b103-cap"><b>${esc(b.이름)}</b>${para(b.주소)}</div>`, 'b103-c')}</li>`).join('');
      const tels = bs.filter((b) => !isBlank(b.전화));
      return c.wrap(`${head(c)}<ul class="b103-track">${cards}</ul>${tels.length ? `<ul class="b103-band">${tels.map((b) => `<li><span>${esc(b.이름)}</span>${bTel(b, 'b103-tel')}</li>`).join('')}</ul>` : ''}`, 'dark');
    } },
];

const BS = (n) => `.sec-branch.v${n}`;
const BRANCH_CSS = `/* 지점안내 101~103 (T-140) */
${[101, 102, 103].map((n) => BASE_CSS(BS(n))).join('\n')}
${[101, 102, 103].map((n) => `${BS(n)} .b-badges { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 0; padding: 0; list-style: none; }
${BS(n)} .b-badges li { padding: 3px 10px; border-radius: 999px; background: var(--brand-soft); color: var(--brand-text); font-size: .78rem; font-weight: 700; }`).join('\n')}
${BS(101)} .b101-map { position: relative; min-height: 520px; display: grid; place-items: center; padding: 40px 20px; border-radius: calc(var(--radius) * 1.5); overflow: hidden;
  background-color: color-mix(in srgb, var(--brand-soft) 45%, var(--bg-alt));
  background-image: linear-gradient(color-mix(in srgb, var(--line) 80%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--line) 80%, transparent) 1px, transparent 1px);
  background-size: 46px 46px; }
${BS(101)} .b101-roads { position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(28deg, transparent 47%, var(--surface) 47%, var(--surface) 50%, transparent 50%), linear-gradient(-62deg, transparent 58%, var(--surface) 58%, var(--surface) 60.5%, transparent 60.5%), linear-gradient(90deg, transparent 69%, color-mix(in srgb, var(--brand) 18%, var(--surface)) 69%, color-mix(in srgb, var(--brand) 18%, var(--surface)) 71%, transparent 71%); }
${BS(101)} .b101-pins { position: absolute; inset: 0; margin: 0; padding: 0; list-style: none; }
${BS(101)} .b101-pins li { position: absolute; transform: translate(-50%, -100%); }
${BS(101)} .b101-pin { display: inline-flex; align-items: center; gap: 4px; padding: 6px 12px 6px 8px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-size: .82rem; font-weight: 700; white-space: nowrap; text-decoration: none; box-shadow: var(--shadow); }
${BS(101)} .b101-card { position: relative; z-index: 1; display: grid; justify-items: center; gap: 8px; width: min(460px, 100%); padding: 36px 30px; text-align: center; background: var(--surface); border-radius: var(--radius); box-shadow: var(--shadow-hover, var(--shadow)); }
${BS(101)} .b101-head { margin: 0; }
${BS(101)} .b101-n { margin: 0; color: var(--muted); font-weight: 700; }
${BS(101)} .b101-btn { display: inline-flex; align-items: center; gap: 8px; min-height: calc(var(--btn-h) + 4px); margin-top: 8px; padding: 0 30px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-weight: 700; text-decoration: none; }
${BS(102)} .b102-head { text-align: center; }
${BS(102)} .b102-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: var(--card-gap); }
${BS(102)} .b102-c { display: flex; flex-direction: column; background: var(--surface); border: var(--card-line); border-radius: var(--radius); overflow: hidden; min-width: 0; }
${BS(102)} .b102-ph { aspect-ratio: 4 / 3; }
${BS(102)} .b102-txt { display: grid; justify-items: center; gap: 4px; padding: 22px 18px 24px; text-align: center; }
${BS(102)} .b102-txt h3 { font-size: 1.15rem; }
${BS(102)} .b102-addr { margin: 6px 0 0; color: var(--muted); font-size: .9rem; }
${BS(102)} .b102-btns { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 14px; }
${BS(102)} .b102-pill { display: inline-flex; align-items: center; gap: 6px; min-height: 38px; padding: 0 16px; border: 1px solid var(--line); border-radius: 999px; color: var(--text); font-size: .88rem; font-weight: 700; text-decoration: none; }
${BS(102)} .b102-pill.is-fill { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }
${BS(103)} .b103-track { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(260px, calc((100% - 40px) / 3)); gap: 20px; overflow-x: auto; scroll-snap-type: x mandatory; margin: 0; padding: 0 0 12px; list-style: none; }
${BS(103)} .b103-track > li { scroll-snap-align: start; min-width: 0; }
${BS(103)} .b103-c { position: relative; display: block; border-radius: var(--radius); overflow: hidden; color: #fff; text-decoration: none; }
${BS(103)} .b103-ph { aspect-ratio: 3 / 4; }
${BS(103)} .b103-cap { position: absolute; inset: auto 0 0; padding: 60px 20px 20px; background: linear-gradient(transparent, rgba(0, 0, 0, .78)); }
${BS(103)} .b103-cap b { font-size: 1.2rem; }
${BS(103)} .b103-cap p { margin: 4px 0 0; font-size: .86rem; opacity: .85; }
${BS(103)} .b103-band { display: flex; flex-wrap: wrap; gap: 10px 32px; margin: 28px 0 0; padding: 20px clamp(18px, 3vw, 32px); list-style: none; border-radius: var(--radius); background: var(--surface); }
${BS(103)} .b103-band li { display: flex; align-items: center; gap: 10px; }
${BS(103)} .b103-band span { color: var(--muted); font-weight: 700; }
${BS(103)} .b103-tel { display: inline-flex; align-items: center; gap: 6px; color: var(--text); font-size: 1.1rem; font-weight: 800; text-decoration: none; }
@media (max-width: 720px) {
  ${BS(101)} .b101-map { padding: 28px 14px; }
  ${BS(101)} .b101-map { display: flex; flex-direction: column; gap: 16px; min-height: 0; }
  ${BS(101)} .b101-pins { position: relative; z-index: 1; inset: auto; order: 2; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
  ${BS(101)} .b101-pins li { position: static; transform: none; }
  ${BS(101)} .b101-pin { font-size: .78rem; padding: 5px 10px 5px 7px; }
  ${BS(101)} .b101-card { padding: 26px 18px; }
  ${BS(103)} .b103-track { grid-auto-columns: 78%; }
  ${BS(103)} .b103-band { flex-direction: column; }
}`;

// ═════════════════════════════════════════════════════════
// 바로가기카드 101
// ═════════════════════════════════════════════════════════
const lItems = (c) => list(c.props.항목).map(obj).filter((x) => !isBlank(x.제목)).slice(0, 6);
const LINKS = [
  // 군집 7: 밝은 바탕 — 왼쪽 글 / 오른쪽 동그라미 사진 링크(아래 이름)
  { id: 101, name: '왼쪽 글 · 동그라미 사진 링크', 묶음: '좌우 나눔', usage: 1, source: 'shots/9e65e587ed1c/p0_s07.jpg', 조사: [R(KL, 7, 5689)],
    html: (c) => c.wrap(`<div class="l101-wrap"><div class="l101-side">${head(c)}</div><ul class="l101-row">${lItems(c).map((x, i) => `<li>${aOr(x.링크, `${picBox(c, x.사진, i, 'l101-o', { 아이콘: ['달력', '종', '위치', '책', '전화', '사람'][i % 6] })}<b>${esc(x.제목)}</b>${isBlank(x.라벨) ? '' : `<small>${esc(x.라벨)}</small>`}`, 'l101-c')}</li>`).join('')}</ul></div>`, 'l101-bg') },
];
const LS = '.sec-links.v101';
const LINKS_CSS = `/* 바로가기카드 101 (T-140) */
${BASE_CSS(LS)}
body ${LS}.l101-bg { background-color: var(--bg-alt); }
${LS} .l101-wrap { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 7fr); gap: clamp(28px, 5vw, 72px); align-items: center; }
${LS} .sec-head { margin: 0; text-align: left; }
${LS} .l101-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 20px; margin: 0; padding: 0; list-style: none; }
${LS} .l101-c { display: grid; justify-items: center; gap: 6px; text-align: center; color: var(--text); text-decoration: none; min-width: 0; }
${LS} .l101-o { width: min(150px, 100%); aspect-ratio: 1; border-radius: 50%; overflow: hidden; margin-bottom: 8px; border: 4px solid var(--surface); box-shadow: var(--shadow); transition: transform .25s ease; }
${LS} a.l101-c:hover .l101-o { transform: translateY(-4px); }
${LS} .l101-c b { font-size: 1.02rem; word-break: keep-all; }
${LS} .l101-c small { color: var(--muted); font-size: .8rem; letter-spacing: .06em; text-transform: uppercase; }
@media (max-width: 720px) {
  ${LS} .l101-wrap { grid-template-columns: 1fr; }
  ${LS} .l101-row { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
}`;

export default {
  blocks: [],
  shapes: [
    { type: '특장점', variants: FEAT, css: FEAT_CSS },
    { type: '자주묻는질문', variants: FAQ, css: FAQ_CSS },
    { type: '지점안내', variants: BRANCH, css: BRANCH_CSS },
    { type: '바로가기카드', variants: LINKS, css: LINKS_CSS },
  ],
  covered: [
    // 특장점 — 같은 모양
    Same(KF, 0, 4397, '특장점#1', 31), Same(KF, 1, 4243, '특장점#7', 13), Same(KF, 2, 4836, '특장점#6', 12), Same(KF, 3, 6516, '특장점#8', 5),
    Same(KF, 4, 66, '특장점#9', 5), Same(KF, 5, 1033, '특장점#10', 4), Same(KF, 6, 1026, '특장점#11', 4), Same(KF, 7, 5019, '특장점#12', 3),
    Same(KF, 8, 6441, '특장점#13', 3), Same(KF, 10, 7508, '특장점#14', 3), Same(KF, 11, 5161, '특장점#15', 2), Same(KF, 12, 8773, '특장점#16', 2),
    Same(KF, 13, 2465, '특장점#19', 2), Same(KF, 14, 5332, '특장점#20', 2), Same(KF, 15, 6138, '특장점#17', 2), Same(KF, 16, 6528, '특장점#21', 2),
    Same(KF, 23, 545, '특장점#1'),
    // 특장점 — 제외
    X(KF, 20, 1846, '다른 영역(이벤트)'), X(KF, 27, 2571, '다른 영역(배너)'), X(KF, 29, 4658, '다른 영역(푸터)'),
    X(KF, 22, 159, '빈 캡처'), X(KF, 24, 585, '빈 캡처'), X(KF, 38, 6294, '빈 캡처'), X(KF, 43, 8447, '빈 캡처'), X(KF, 45, 8758, '빈 캡처'), X(KF, 46, 8772, '빈 캡처'),
    X(KF, 26, 2243, '팝업에 가림'), X(KF, 34, 5890, '팝업에 가림'), X(KF, 35, 5989, '팝업에 가림'), X(KF, 40, 7108, '팝업에 가림'), X(KF, 41, 7122, '팝업에 가림'),
    X(KF, 30, 4924, '캡처 없음'), X(KF, 42, 7225, '캡처 없음'),
    // 자주묻는질문 — 같은 모양
    Same(KQ, 0, 6185, '자주묻는질문#1', 9), Same(KQ, 1, 842, '자주묻는질문#4', 5), Same(KQ, 2, 5247, '자주묻는질문#5', 5), Same(KQ, 3, 1265, '자주묻는질문#6', 2),
    Same(KQ, 4, 5055, '자주묻는질문#7', 2), Same(KQ, 10, 1210, '자주묻는질문#6'), Same(KQ, 20, 7798, '특장점#21'),
    // 자주묻는질문 — 제외
    X(KQ, 5, 4925, '캡처 없음'), X(KQ, 13, 4909, '캡처 없음'), X(KQ, 8, 639, '다른 영역(배너 글자)'), X(KQ, 11, 2841, '다른 영역(게시판 3단)'),
    X(KQ, 19, 7323, '다른 영역(게시판 표)'), X(KQ, 12, 4657, '빈 캡처'), X(KQ, 21, 8778, '빈 캡처'),
    X(KQ, 14, 5115, '팝업에 가림'), X(KQ, 16, 6103, '팝업에 가림'), X(KQ, 17, 6104, '팝업에 가림'),
    // 지점안내
    Same(KB, 0, 6377, '지점안내#4', 7), Same(KB, 1, 4744, '지점안내#1', 3), Same(KB, 2, 6688, '지점안내#1', 2), Same(KB, 5, 553, '지점안내#5'), Same(KB, 11, 6665, '지점안내#3'),
    X(KB, 4, 4851, '다른 영역(커리큘럼)'), X(KB, 6, 2729, '다른 영역(제도 안내)'), X(KB, 8, 4714, '팝업에 가림'), X(KB, 9, 4868, '다른 영역(수상 목록)'),
    X(KB, 12, 6963, '다른 영역(배너)'), X(KB, 13, 8754, '다른 영역(학원소개)'),
    // 바로가기카드
    Same(KL, 0, 1577, '바로가기카드#2', 4), Same(KL, 1, 8664, '바로가기카드#3', 3), Same(KL, 4, 2791, '바로가기카드#2'), Same(KL, 5, 5202, '바로가기카드#4'),
    X(KL, 2, 2615, '배너에 가림'), X(KL, 3, 2533, '배너에 가림'), X(KL, 6, 5366, '다른 영역(강사 띠)'),
  ],
};
