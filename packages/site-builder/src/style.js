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
  // '고급' = docs/research/academy-design-quality.md 4장 공통 수치 (카드 radius 12~16)
  모서리: { 각지게: '0px', 둥글게: '10px', 많이둥글게: '22px', 고급: '14px', 조금둥글게: '16px' },
  // '고급' = 넓고 옅은 그림자 (상위 사이트 blur 26·y 9.5 수준)
  그림자: { 없음: 'none', 약하게: '0 2px 10px rgba(0,0,0,.10)', 고급: '0 10px 30px rgba(0,0,0,.08)' },
  // '고급' = 영역 위아래 96~120 (화면 1200 이상에서 96~112), 좁은 화면(모바일)은 64
  간격: { 촘촘: '36px', 보통: '64px', 넉넉: '96px', 고급: 'clamp(64px, 8vw, 112px)' },
  배경: { 흰색: '#ffffff', 연한회색: '#f4f5f7', 연한대표색: 'color-mix(in srgb, var(--brand) 8%, #ffffff)', 미색: '#faf7f0' },
  // '고급' = 콘텐츠 폭 1120~1200
  폭: { 좁게: '760px', 보통: '1040px', 넓게: '1240px', 고급: '1160px' },
  // 영역 바탕 교차: 위에서부터 차례로 돌려 칠한다 (상단메뉴·푸터는 세지 않는다)
  바탕교차: { 끔: '', '흰색·회색': '', '흰색·미색': '', '흰색·연한대표색': '', '흰색·미색·연한대표색': '' },
  // 제목 굵기. 값을 안 주면 공통 수치 700(TOKENS.제목굵기)
  제목굵기: { 500: '500', 600: '600', 700: '700', 800: '800', 900: '900' },
};

/** 바탕교차 값별 바탕 차례. '흰색'은 사이트 바탕(--bg) 그대로. */
export const BG_CYCLES = {
  끔: [],
  '흰색·회색': ['bg', '회색'],
  '흰색·미색': ['bg', '미색'],
  '흰색·연한대표색': ['bg', '연한대표색'],
  '흰색·미색·연한대표색': ['bg', '미색', '연한대표색'],
};
/** 교차에 쓰는 바탕색 (연한대표색은 대표색에 따라 계산) */
export const CYCLE_COLORS = { 회색: '#f4f5f7', 미색: '#f7f3ea' };

/**
 * 공통 수치 (문서 2장 '채택된 조건' + 4장 '공통 수치'). 모든 디자인이 이 위에 올라간다.
 * 숫자는 테스트(test/style.test.js)가 문서 범위 안에 있는지 검사한다.
 */
export const TOKENS = {
  제목크기: { 메인배너: [34, 64], 영역: [28, 44], 카드: [19, 21] }, // [모바일 최소, 넓은 화면 최대] px
  제목굵기: 700,
  제목자간: '-0.03em',
  제목줄간격: 1.3,
  본문줄간격: 1.7,
  카드간격: 20,
  카드선: '1px',
  버튼높이: 52,
  버튼높이모바일: 48,
  버튼모서리: 8,
  라벨크기: 12.5,
  라벨자간: '0.08em',
};

/** 영역 라벨에 쓰는 영문 이름 (블록 종류 → 영문) */
export const LABEL_EN = {
  메인배너: 'MAIN', 상담신청: 'CONTACT', 공지소식: 'NEWS', 강사소개: 'TEACHERS', 합격실적: 'RESULTS', 후기: 'REVIEWS',
  갤러리: 'GALLERY', 지도: 'LOCATION', 커리큘럼: 'CURRICULUM', 시간표: 'SCHEDULE', 수강료: 'TUITION', 학원소개: 'ABOUT',
  카카오상담: 'KAKAO', 영상: 'VIDEO', 자료실: 'ARCHIVE', 상담폼: 'CONSULT', 제목: 'TITLE', 본문: 'STORY', 사진: 'PHOTO',
  자주묻는질문: 'FAQ', 슬로건띠: 'SLOGAN', 숫자띠: 'NUMBERS', 방법공식: 'METHOD', 입학절차: 'ADMISSION', 개강안내: 'OPENING',
  바로가기카드: 'QUICK LINKS', 지점안내: 'BRANCHES',
};

/** 영역 라벨 영문 이름. 목록에 없으면 블록 slug 를 대문자로 (예: faq → FAQ). 'SECTION' 같은 뜻 없는 이름은 쓰지 않는다. */
export function labelEn(type, slug) {
  if (LABEL_EN[type]) return LABEL_EN[type];
  const s = String(slug ?? '').replace(/[^a-z0-9]+/gi, ' ').trim().toUpperCase();
  return s || 'SECTION';
}

export const STYLE_DEFAULTS = {
  대표색: '#2f6fed', 글꼴: '고딕', 글자크기: '보통', 모서리: '고급',
  그림자: '고급', 간격: '고급', 배경: '흰색', 폭: '고급',
};

/** 값이 정해진 목록이 아니라 따로 검사하는 항목 */
const FREE_KEYS = ['대표색', '보조색', '강조색', '섹션배경번갈아', '영역라벨', '제목세리프', '다크영역'];

export const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** 스타일 값을 검사해서 문제 목록을 돌려준다. */
export function checkStyle(style, where) {
  const problems = [];
  const all = ['대표색', '보조색', '강조색', ...Object.keys(STYLE_OPTIONS), '섹션배경번갈아', '영역라벨', '제목세리프', '다크영역'];
  for (const [key, val] of Object.entries(style)) {
    if (FREE_KEYS.includes(key)) {
      if (['대표색', '보조색', '강조색'].includes(key)) {
        if (!HEX.test(String(val))) problems.push(`${where} › ${key}: #2f6fed 같은 색 코드여야 합니다 (지금 값: ${JSON.stringify(val)})`);
      } else if (key === '다크영역') {
        if (!Array.isArray(val) || val.some((t) => typeof t !== 'string')) problems.push(`${where} › 다크영역: ["메인배너", "상담신청"]처럼 어둡게 칠할 블록 종류 목록이어야 합니다 (지금 값: ${JSON.stringify(val)})`);
      } else if (typeof val !== 'boolean') problems.push(`${where} › ${key}: true 또는 false여야 합니다 (지금 값: ${JSON.stringify(val)})`);
      continue;
    }
    if (!(key in STYLE_OPTIONS)) {
      problems.push(`${where} › "${key}"은(는) 없는 스타일 항목입니다. 쓸 수 있는 항목: ${all.join(', ')}`);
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
  const hrefs = style.제목세리프 && key !== '명조' ? [...FONT_LINKS[key], ...FONT_LINKS.명조] : FONT_LINKS[key];
  return hrefs.map((href) => `<link rel="stylesheet" href="${href.replace(/&/g, '&amp;')}">`).join('\n');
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

/** 두 색을 sRGB 로 섞는다 (CSS color-mix(in srgb, a t, b) 와 같은 계산). t = a 의 비율 0~1 */
export function mixHex(a, b, t) {
  const rgb = (h) => { let x = String(h).slice(1); if (x.length === 3) x = [...x].map((c) => c + c).join(''); return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16)); };
  const [ra, rb] = [rgb(a), rgb(b)];
  return '#' + ra.map((v, i) => Math.round(v * t + rb[i] * (1 - t)).toString(16).padStart(2, '0')).join('');
}

/** color 를 toward(검정/흰색) 쪽으로 조금씩 섞어, bgs 모두와 대비 min 이상이 되는 첫 색. 이미 되면 그대로. */
export function inkOn(color, bgs, min = 4.5, toward = '#000000') {
  for (let k = 0; k <= 20; k++) {
    const c = k === 0 ? color : mixHex(toward, color, k * 0.05);
    if (bgs.every((bg) => contrastRatio(c, bg) >= min)) return c;
  }
  return toward;
}

/** 색의 채도 정도: RGB 가장 큰 값 - 가장 작은 값 (0~255). 회색·남색처럼 차분한 색은 작고, 보라·파랑처럼 선명한 색은 크다. */
export function chroma(hex) {
  let h = String(hex).slice(1); if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const v = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return Math.max(...v) - Math.min(...v);
}
/** 이 채도를 넘는 선명한 대표색은 어두운 바탕에 거의 섞지 않는다 (보라 #7c3aed 가 #1d1435 처럼 보랗게 되던 문제) */
export const DARK_VIVID_CHROMA = 64;

/**
 * 어두운 바탕·사진 위 채움 버튼 색. 대표색 → 보조색 순으로, 어두운 바탕과 대비 4.5 이상이고
 * 그 위 글자(brandContrast)도 4.5 이상이면 그 색을 쓴다. 둘 다 안 되면 흰 버튼(글자는 대표색을 흰 바탕에서 읽히게 한 색).
 */
export function darkButton(brand, secondary, bgs) {
  for (const c of [brand, secondary]) {
    if (!c || !HEX.test(String(c))) continue;
    if (bgs.every((bg) => contrastRatio(c, bg) >= 4.5) && contrastRatio(brandContrast(c), c) >= 4.5) return { bg: c, text: brandContrast(c) };
  }
  const b = HEX.test(String(brand)) ? brand : STYLE_DEFAULTS.대표색;
  return { bg: '#ffffff', text: inkOn(b, ['#ffffff'], 4.5, '#000000') };
}

/**
 * 다크 영역 색 (거의 검정). 차분한 대표색(채도 64 이하)은 지금처럼 16% 섞어 살짝 그 색 기운을 주고,
 * 선명한 대표색은 2%만 섞은 거의 검정(#0b0b0f 기준)으로 둔다. 대비 검사를 위해 hex 로 돌려준다.
 */
export function darkPalette(brand, secondary = null) {
  const b = HEX.test(String(brand)) ? brand : STYLE_DEFAULTS.대표색;
  const bg = chroma(b) > DARK_VIVID_CHROMA ? mixHex(b, '#0b0b0f', 0.02) : mixHex(b, '#0b0d12', 0.16);
  const surface = mixHex('#ffffff', bg, 0.06);
  const ink = inkOn(b, [bg, surface], 4.5, '#ffffff');
  const btn = darkButton(b, secondary, [bg, surface]);
  return { bg, surface, text: '#f2f3f5', muted: '#b9bfc9', ink, inkContrast: brandContrast(ink), btn: btn.bg, btnText: btn.text };
}

/**
 * 대표색 영역(섹션 props.바탕 = '대표색') 색. 바탕이 대표색이므로 글·선·카드·버튼 색을 뒤집는다.
 * 글(on)은 대표색과 4.5 이상(brandContrast), 흐린 글·카드 위 글도 4.5 이상이 되게 계산한다.
 * 버튼 채움은 on 색 바탕 + 대표색 글자(같은 두 색이라 대비도 같다).
 */
export function brandPalette(brand, accentRaw = null) {
  const bg = HEX.test(String(brand)) ? brand : STYLE_DEFAULTS.대표색;
  const on = brandContrast(bg);
  let surface = mixHex(on, bg, 0.08);
  if (contrastRatio(on, surface) < 4.5) surface = bg;
  const muted = inkOn(mixHex(on, bg, 0.82), [bg, surface], 4.5, on);
  const line = mixHex(on, bg, 0.28);
  const accent = accentRaw && HEX.test(String(accentRaw)) && contrastRatio(accentRaw, bg) >= 3 && contrastRatio(accentRaw, surface) >= 3 ? accentRaw : on;
  return { bg, on, surface, muted, line, accent, soft: mixHex(on, bg, 0.14) };
}

/** 미색 영역(섹션 props.바탕 = '미색') 바탕. 바탕교차의 미색과 같은 색이다. */
export const CREAM = '#f7f3ea';

/** 스타일 → 실제 색 값(hex). 대비 테스트와 CSS 가 같은 값을 쓴다. */
export function resolveColors(style = {}) {
  const s = { ...STYLE_DEFAULTS, ...style };
  const brand = HEX.test(String(s.대표색)) ? s.대표색 : STYLE_DEFAULTS.대표색;
  const soft = mixHex(brand, '#ffffff', 0.10);
  const tint8 = mixHex(brand, '#ffffff', 0.08);
  const bg = s.배경 === '연한대표색' ? tint8 : (STYLE_OPTIONS.배경[s.배경] ?? '#ffffff');
  const bgAlt = s.배경 === '흰색' ? '#f4f5f7' : '#ffffff';
  const cycle = (BG_CYCLES[s.바탕교차] ?? []).map((k) => (k === 'bg' ? bg : k === '연한대표색' ? mixHex(brand, '#ffffff', 0.07) : CYCLE_COLORS[k]));
  const lightBgs = [...new Set([bg, bgAlt, soft, '#ffffff', ...cycle])];
  const brandText = inkOn(brand, lightBgs, 4.5, '#000000');
  const accentRaw = s.강조색 ?? s.보조색 ?? null;
  // 강조색은 제목(큰 글자) 강조에 쓴다 → 큰 글자 기준 3:1 이상이 되게 밝은 바탕에서만 살짝 진하게
  const accent = accentRaw ? inkOn(accentRaw, lightBgs, 3, '#000000') : brandText;
  // 작은 글자용 보조색 (숫자띠 단위 등): 흰 바탕 대비 4.5 미만이면 대표색 글자색으로 대신한다
  const accentText = accentRaw && contrastRatio(accent, '#ffffff') >= 4.5 ? accent : brandText;
  return {
    brand, soft, bg, bgAlt, cycle, lightBgs, brandText, accentRaw, accent, accentText,
    text: '#1c2330', muted: '#5d6675', contrast: brandContrast(brand), dark: darkPalette(brand, s.보조색 ?? null),
    // 영역 바탕(섹션 props.바탕) 톤별 색
    cream: { bg: CREAM, brandText: inkOn(brandText, [CREAM], 4.5, '#000000'), accent: inkOn(accent, [CREAM], 3, '#000000') },
    onBrand: brandPalette(brand, accentRaw),
  };
}

export function styleCss(style = {}) {
  const s = { ...STYLE_DEFAULTS, ...style };
  const c = resolveColors(style);
  const secondary = s.보조색 ?? 'color-mix(in srgb, var(--brand) 70%, #000000)';
  const T = TOKENS;
  const btnRadius = s.모서리 === '각지게' ? '0px' : `${T.버튼모서리}px`;
  const head = s.제목세리프 ? STYLE_OPTIONS.글꼴.명조 : 'var(--font)';
  const d = c.dark;
  return `:root {
  --brand: ${s.대표색};
  --brand-2: ${secondary};
  --brand-soft: color-mix(in srgb, var(--brand) 10%, #ffffff);
  --brand-contrast: ${brandContrast(s.대표색)};
  --brand-text: ${c.brandText};
  --accent: ${c.accent};
  --accent-text: ${c.accentText};
  --text: ${c.text};
  --muted: ${c.muted};
  --line: #e3e6ec;
  --surface: #ffffff;
  --bg: ${STYLE_OPTIONS.배경[s.배경]};
  --bg-alt: ${s.배경 === '흰색' ? '#f4f5f7' : '#ffffff'};
  --bg-2: ${c.cycle[1] ?? 'var(--bg)'};
  --bg-3: ${c.cycle[2] ?? 'var(--bg)'};
  --font: ${STYLE_OPTIONS.글꼴[s.글꼴]};
  --font-head: ${head};
  --font-size: ${STYLE_OPTIONS.글자크기[s.글자크기]};
  --leading: ${T.본문줄간격};
  --h-hero: clamp(${T.제목크기.메인배너[0]}px, 5.4vw, ${T.제목크기.메인배너[1]}px);
  --h-sec: clamp(${T.제목크기.영역[0]}px, 3.7vw, ${T.제목크기.영역[1]}px);
  --h-card: clamp(${T.제목크기.카드[0]}px, 1.8vw, ${T.제목크기.카드[1]}px);
  --h-weight: ${STYLE_OPTIONS.제목굵기[s.제목굵기] ?? T.제목굵기};
  --h-tracking: ${T.제목자간};
  --h-leading: ${T.제목줄간격};
  --label-size: ${T.라벨크기}px;
  --label-tracking: ${T.라벨자간};
  --radius: ${STYLE_OPTIONS.모서리[s.모서리]};
  --shadow: ${STYLE_OPTIONS.그림자[s.그림자]};
  --shadow-hover: ${STYLE_OPTIONS.그림자.고급};
  --card-line: ${T.카드선} solid var(--line);
  --card-gap: ${T.카드간격}px;
  --btn-h: ${T.버튼높이}px;
  --btn-radius: ${btnRadius};
  --gap: ${STYLE_OPTIONS.간격[s.간격]};
  --width: ${STYLE_OPTIONS.폭[s.폭]};
  --dark-bg: ${d.bg};
  --dark-surface: ${d.surface};
  --dark-text: ${d.text};
  --dark-muted: ${d.muted};
  --dark-ink: ${d.ink};
  --dark-ink-contrast: ${d.inkContrast};
  --dark-btn: ${d.btn};
  --dark-btn-text: ${d.btnText};
  --dark-accent: ${c.accentRaw ? inkOn(c.accentRaw, [d.bg, d.surface], 3, '#ffffff') : d.ink};
  --dark-accent-text: ${c.accentRaw ? inkOn(c.accentRaw, [d.bg, d.surface, mixHex('#ffffff', d.bg, 0.12)], 4.5, '#ffffff') : d.ink};
  --tone-cream: ${c.cream.bg};
  --tone-cream-brand-text: ${c.cream.brandText};
  --tone-cream-accent: ${c.cream.accent};
  --tone-brand-bg: ${c.onBrand.bg};
  --tone-brand-on: ${c.onBrand.on};
  --tone-brand-soft: ${c.onBrand.soft};
  --tone-brand-muted: ${c.onBrand.muted};
  --tone-brand-surface: ${c.onBrand.surface};
  --tone-brand-line: ${c.onBrand.line};
  --tone-brand-accent: ${c.onBrand.accent};
}
`;
}

export const BASE_CSS = `*, *::before, *::after { box-sizing: border-box; }
html { font-size: var(--font-size); }
body { margin: 0; font-family: var(--font); color: var(--text); background: var(--bg); line-height: var(--leading); word-break: keep-all; }
img { max-width: 100%; display: block; }
a { color: inherit; }
.sec { padding: var(--gap) 20px; }
.sec-inner { max-width: var(--width); margin: 0 auto; }
.alt-bg .sec.alt { background: var(--bg-alt); }
/* 바탕 교차 (스타일 "바탕교차") */
.sec.bg2 { background: var(--bg-2); }
.sec.bg3 { background: var(--bg-3); }
.sec-head { margin-bottom: 2.5rem; }
/* 제목 공통: 굵기 700(스타일 '제목굵기'로 바꿈), 자간 -0.03em, 줄간격 1.3. 카드 제목은 블록이 따로 정하지 않았을 때 20~22px */
.sec :where(h1, h2, h3, h4) { font-family: var(--font-head); letter-spacing: var(--h-tracking); line-height: var(--h-leading); }
.sec :where(article, .tc, [class*="card"]) :where(h3, h4) { font-size: var(--h-card); font-weight: var(--h-weight); }
/* 영역 라벨 (스타일 "영역라벨"): 제목 위 작은 영문·번호 */
.sec-head::before { content: var(--sec-label, none); display: block; margin-bottom: 14px; font-family: var(--font); font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); line-height: 1.4; color: var(--brand-text); }
/* 강조 1색: 제목 안 *낱말* → 강조색 글자 */
.hl, .a-title em { font-style: normal; color: var(--accent); }
/* 다크 영역 (스타일 "다크영역"): 그 영역 안에서만 색 변수를 어두운 판으로 바꾼다. --accent 는 큰 글자용(3:1), --accent-text 는 작은 글자용(4.5:1) */
body .sec.dark { background-color: var(--dark-bg); color: var(--dark-text); }
.sec.dark { --text: var(--dark-text); --muted: var(--dark-muted); --line: rgba(255,255,255,.14); --surface: var(--dark-surface); --bg: var(--dark-bg); --bg-alt: var(--dark-surface);
  --brand: var(--dark-ink); --brand-contrast: var(--dark-ink-contrast); --brand-text: var(--dark-ink); --accent: var(--dark-accent); --accent-text: var(--dark-accent-text);
  --brand-soft: color-mix(in srgb, var(--dark-ink) 14%, var(--dark-bg)); }
/* 어두운 바탕 위 채움 버튼: 대표색·보조색이 어두운 바탕과 4.5 이상이면 그 색, 아니면 흰 버튼 (style.js darkButton) */
body .sec.dark .a-btn.fill { background: var(--dark-btn); color: var(--dark-btn-text); border-color: var(--dark-btn); }
/* 영역 바탕 (섹션 props.바탕). 규칙: props.바탕 > 스타일 다크영역 > 바탕교차. '어두움'은 위 .dark 를 그대로 쓴다 */
body .sec.tone-white, body .sec.tone-light { background-color: #ffffff; }
body .sec.tone-cream { background-color: var(--tone-cream); }
.sec.tone-cream { --brand-text: var(--tone-cream-brand-text); --accent: var(--tone-cream-accent); --accent-text: var(--tone-cream-brand-text); }
body .sec.tone-brand { background-color: var(--tone-brand-bg); color: var(--tone-brand-on); }
.sec.tone-brand { --text: var(--tone-brand-on); --muted: var(--tone-brand-muted); --line: var(--tone-brand-line); --surface: var(--tone-brand-surface); --bg: var(--tone-brand-bg); --bg-alt: var(--tone-brand-surface);
  --brand: var(--tone-brand-on); --brand-contrast: var(--tone-brand-bg); --brand-text: var(--tone-brand-on); --accent: var(--tone-brand-accent); --accent-text: var(--tone-brand-accent); --brand-soft: var(--tone-brand-soft); }
body .sec.tone-brand .a-btn.fill { background: var(--brand); color: var(--brand-contrast); border-color: var(--brand); }
/* 머리 배치 '왼쪽제목' (섹션 props.머리배치): 넓은 화면에서 왼쪽 제목 / 오른쪽 설명. 좁은 화면은 위아래 그대로 */
@media (min-width: 768px) {
  .sec.head-side .sec-head { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); column-gap: clamp(32px, 5vw, 80px); align-items: end; text-align: left; }
  .sec.head-side .sec-head::before { grid-column: 1 / -1; }
  .sec.head-side .sec-head > * { margin-top: 0; margin-bottom: 0; }
}
/* 영역 아래 링크 줄 (섹션 props.더보기) */
.sec-more { margin: 2.5rem 0 0; display: flex; justify-content: flex-end; }
.sec-more a { display: inline-flex; align-items: center; min-height: 44px; gap: 2px; font-weight: 600; color: var(--brand-text); text-decoration: none; border-bottom: 1px solid currentColor; }
.sec-more a:hover { opacity: .8; }
.tag { display: inline-block; background: var(--brand-soft); color: var(--brand-text); border-radius: 99px; padding: 1px 10px; font-size: .8rem; font-weight: 600; }
.tags { display: flex; gap: 6px; flex-wrap: wrap; }
/* 깨짐 방지: 버튼 글자·태그·전화번호는 줄바꿈하지 않는다 ("무료 상담 신 / 청", "02-123- / 4567" 같은 끊김) */
body .a-btn { white-space: nowrap; }
.tag { white-space: nowrap; }
a[href^="tel:"] { white-space: nowrap; }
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
  box-shadow: var(--shadow-hover);
}
body .a-btn { transition: filter .15s ease, transform .15s ease, box-shadow .2s ease; }
body .a-btn:hover { transform: translateY(-1px); box-shadow: 0 6px 18px rgba(0,0,0,.12); }
body .a-btn:active { transform: translateY(0); }
.a-photo { overflow: hidden; }
.a-photo img, .a-photo .ph { transition: transform .5s ease; }
.a-photo:hover img, .a-photo:hover .ph { transform: scale(1.03); }
/* 은은한 페이드 1종: 스크롤로 영역 안쪽 내용만 살짝 나타남 (scroll-driven animation 을 지원하는 브라우저만)
   바탕(.sec)은 처음부터 원래 색 — 어두운 바탕이 반투명해져 회색 띠로 보이지 않게 안쪽(.sec-inner)에만 건다.
   화면 아래에 걸친 영역도 흐리지 않게: 시작 투명도를 높이고, 들어오고 64px 안에 다 나타난다. */
@supports (animation-timeline: view()) {
  .sec > .sec-inner { animation: sec-fade linear both; animation-timeline: view(); animation-range: entry 0px entry 64px; }
  @keyframes sec-fade { from { opacity: .5; transform: translateY(8px); } to { opacity: 1; transform: none; } }
}
/* 움직임 줄이기 설정을 켠 사용자에게는 움직임을 끈다 */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition: none !important; animation: none !important; scroll-behavior: auto !important; }
  .sec-notice .nt-card:hover, .sec-teachers .tc:hover, .sec-consult .cs-tile:hover, .sec-hero .hero-tile:hover, body .a-btn:hover, .a-photo:hover img, .a-photo:hover .ph { transform: none !important; }
}
`;
