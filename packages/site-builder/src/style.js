// 공통 스타일: 사이트.json의 "스타일"을 CSS 변수로 바꾼다. 블록은 색·글꼴을 직접 갖지 않고 변수만 읽는다.

export const STYLE_OPTIONS = {
  글꼴: {
    고딕: `'Pretendard','Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif`,
    명조: `'Noto Serif KR','Nanum Myeongjo','AppleMyungjo','Batang',serif`,
    둥근고딕: `'나눔스퀘어라운드','NanumSquareRound','Nanum Square Round','Jua','Apple SD Gothic Neo','Malgun Gothic',sans-serif`,
    나눔고딕: `'Nanum Gothic','Apple SD Gothic Neo','Malgun Gothic',sans-serif`,
    S코어드림: `'S-CoreDream-4Regular','S-Core Dream','Apple SD Gothic Neo',sans-serif`,
    지마켓산스: `'GmarketSansMedium','Gmarket Sans','Apple SD Gothic Neo',sans-serif`,
  },
  글자크기: { 작게: '15px', 보통: '16px', 크게: '18px' },
  모서리: { 각지게: '0px', 둥글게: '10px', 많이둥글게: '22px' },
  그림자: { 없음: 'none', 약하게: '0 2px 10px rgba(0,0,0,.10)' },
  간격: { 촘촘: '36px', 보통: '64px', 넉넉: '96px' },
  배경: { 흰색: '#ffffff', 연한회색: '#f4f5f7', 연한대표색: 'color-mix(in srgb, var(--brand) 8%, #ffffff)' },
  폭: { 좁게: '760px', 보통: '1040px', 넓게: '1240px' },
};

export const STYLE_DEFAULTS = {
  대표색: '#2f6fed', 글꼴: '고딕', 글자크기: '보통', 모서리: '둥글게',
  그림자: '약하게', 간격: '보통', 배경: '흰색', 폭: '보통',
};

export const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** 스타일 값을 검사해서 문제 목록을 돌려준다. */
export function checkStyle(style, where) {
  const problems = [];
  for (const [key, val] of Object.entries(style)) {
    if (key === '섹션배경번갈아' || key === '보조색') {
      if (key === '섹션배경번갈아' && typeof val !== 'boolean') problems.push(`${where} › ${key}: true 또는 false여야 합니다 (지금 값: ${JSON.stringify(val)})`);
      if (key === '보조색' && !HEX.test(String(val))) problems.push(`${where} › 보조색: #2f6fed 같은 색 코드여야 합니다 (지금 값: ${JSON.stringify(val)})`);
      continue;
    }
    if (key === '대표색') {
      if (!HEX.test(String(val))) problems.push(`${where} › 대표색: #2f6fed 같은 색 코드여야 합니다 (지금 값: ${JSON.stringify(val)})`);
      continue;
    }
    if (!(key in STYLE_OPTIONS)) {
      problems.push(`${where} › "${key}"은(는) 없는 스타일 항목입니다. 쓸 수 있는 항목: 대표색, 보조색, ${Object.keys(STYLE_OPTIONS).join(', ')}, 섹션배경번갈아`);
    } else if (!(val in STYLE_OPTIONS[key])) {
      problems.push(`${where} › ${key}: ${JSON.stringify(val)}은(는) 고를 수 없는 값입니다. 고를 수 있는 값: ${Object.keys(STYLE_OPTIONS[key]).join(' / ')}`);
    }
  }
  return problems;
}

/**
 * 글꼴 키별로 불러올 웹폰트 스타일시트(무료 CDN). 고른 글꼴 것만 <head>에 넣는다.
 * 주소는 확인해 둔 것만 쓴다. 버전이 고정된 주소를 우선한다.
 */
export const FONT_LINKS = {
  고딕: [
    'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.css',
    'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&display=swap',
  ],
  명조: ['https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;700&display=swap'],
  둥근고딕: [
    'https://cdn.jsdelivr.net/npm/@kfonts/nanum-square-round@0.2.0/index.css',
    'https://fonts.googleapis.com/css2?family=Jua&display=swap',
  ],
  나눔고딕: ['https://fonts.googleapis.com/css2?family=Nanum+Gothic:wght@400;700&display=swap'],
  S코어드림: ['https://cdn.jsdelivr.net/npm/@noonnu/s-coredream-4regular@0.0.1/index.css'],
  지마켓산스: ['https://cdn.jsdelivr.net/npm/@noonnu/gmarket-sans-medium@0.1.0/index.css'],
};

/** 고른 글꼴의 <link> 태그들. 글꼴이 목록에 없으면 기본 글꼴(고딕)을 쓴다. */
export function fontLinksHtml(style = {}) {
  const key = style.글꼴 in FONT_LINKS ? style.글꼴 : STYLE_DEFAULTS.글꼴;
  return FONT_LINKS[key].map((href) => `<link rel="stylesheet" href="${href.replace(/&/g, '&amp;')}">`).join('\n');
}

/** 밝은 대표색에 올릴 진한 글자색. #1a1a1a 로 4.5 를 넘기면 그걸 쓰고, 못 넘기면 #000000 을 쓴다. */
const TEXT_DARK = ['#1a1a1a', '#000000'];
/** 대표색 위에 올릴 글자색. 흰색 대비가 4.5 이상이면 흰색, 아니면 진한 글자색(대비가 더 큰 쪽). */
export function brandContrast(hex) {
  if (!HEX.test(String(hex))) return '#ffffff';
  const white = contrastRatio('#ffffff', hex);
  if (white >= 4.5) return '#ffffff';
  const dark = contrastRatio(TEXT_DARK[0], hex) >= 4.5 ? TEXT_DARK[0] : TEXT_DARK[1];
  return contrastRatio(dark, hex) > white ? dark : '#ffffff';
}

/** WCAG 대비 비율 (1~21) */
export function contrastRatio(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
function luminance(hex) {
  let h = String(hex).slice(1);
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function styleCss(style = {}) {
  const s = { ...STYLE_DEFAULTS, ...style };
  const secondary = s.보조색 ?? 'color-mix(in srgb, var(--brand) 70%, #000000)';
  return `:root {
  --brand: ${s.대표색};
  --brand-2: ${secondary};
  --brand-soft: color-mix(in srgb, var(--brand) 10%, #ffffff);
  --brand-contrast: ${brandContrast(s.대표색)};
  --text: #1c2330;
  --muted: #5d6675;
  --line: #e3e6ec;
  --bg: ${STYLE_OPTIONS.배경[s.배경]};
  --bg-alt: ${s.배경 === '흰색' ? '#f4f5f7' : '#ffffff'};
  --font: ${STYLE_OPTIONS.글꼴[s.글꼴]};
  --font-size: ${STYLE_OPTIONS.글자크기[s.글자크기]};
  --radius: ${STYLE_OPTIONS.모서리[s.모서리]};
  --shadow: ${STYLE_OPTIONS.그림자[s.그림자]};
  --gap: ${STYLE_OPTIONS.간격[s.간격]};
  --width: ${STYLE_OPTIONS.폭[s.폭]};
}
`;
}

export const BASE_CSS = `*, *::before, *::after { box-sizing: border-box; }
html { font-size: var(--font-size); }
body { margin: 0; font-family: var(--font); color: var(--text); background: var(--bg); line-height: 1.6; word-break: keep-all; }
img { max-width: 100%; display: block; }
a { color: inherit; }
.sec { padding: var(--gap) 20px; }
.sec-inner { max-width: var(--width); margin: 0 auto; }
.alt-bg .sec.alt { background: var(--bg-alt); }
.sec-head { margin-bottom: 1.5rem; }
.tag { display: inline-block; background: var(--brand-soft); color: var(--brand); border-radius: 99px; padding: 1px 10px; font-size: .8rem; font-weight: 600; }
.tags { display: flex; gap: 6px; flex-wrap: wrap; }
.empty-note { color: var(--muted); font-style: italic; }
/* 메인 배너 제목: 사진의 \n 줄바꿈을 살린다 (블록 정의는 그대로 두고 여기서만 보여 준다) */
.sec-hero .a-title { white-space: pre-line; }
.sec-hero.v7 .hero-tile span { color: rgba(255,255,255,.88); }
/* 부드러운 움직임: 카드·버튼·사진 hover 전환 */
.sec-notice .nt-card, .sec-teachers .tc, .sec-consult .cs-tile, .sec-hero .hero-tile, .sec-footer .ft-card {
  transition: transform .25s ease, box-shadow .25s ease, border-color .25s ease;
}
.sec-notice .nt-card:hover, .sec-teachers .tc:hover, .sec-consult .cs-tile:hover, .sec-hero .hero-tile:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 22px rgba(0,0,0,.10);
}
body .a-btn { transition: filter .15s ease, transform .15s ease, box-shadow .2s ease; }
body .a-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0,0,0,.14); }
body .a-btn:active { transform: translateY(0); }
.a-photo { overflow: hidden; }
.a-photo img, .a-photo .ph { transition: transform .5s ease; }
.a-photo:hover img, .a-photo:hover .ph { transform: scale(1.03); }
/* 스크롤로 섹션이 살짝 나타남 (scroll-driven animation 을 지원하는 브라우저만) */
@supports (animation-timeline: view()) {
  .sec { animation: sec-rise linear both; animation-timeline: view(); animation-range: entry 0% entry 30%; }
  @keyframes sec-rise { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; } }
}
/* 움직임 줄이기 설정을 켠 사용자에게는 움직임을 끈다 */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition: none !important; animation: none !important; scroll-behavior: auto !important; }
  .sec-notice .nt-card:hover, .sec-teachers .tc:hover, .sec-consult .cs-tile:hover, .sec-hero .hero-tile:hover, body .a-btn:hover, .a-photo:hover img, .a-photo:hover .ph { transform: none !important; }
}
`;
