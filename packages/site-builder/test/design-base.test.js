// T-70: 고급 조건 공통 수치(docs/research/academy-design-quality.md 2·4장)와 TOP 10용 스타일 항목, 디자인 영역순서.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  STYLE_OPTIONS, STYLE_DEFAULTS, TOKENS, styleCss, checkStyle, contrastRatio, resolveColors, fontLinksHtml, BASE_CSS,
} from '../src/style.js';
import { renderSite } from '../src/render.js';
import { validateSite, validateAcademy } from '../src/validate.js';
import { REGISTRY } from '../src/blocks/index.js';
import { DESIGNS, DESIGN_FILES, applyDesign, planLayout, LayoutWarning, DESIGN_ONLY_KEYS } from '../editor/designs.js';

const academy = {
  이름: '테스트학원', 전화: '02-111-2222', 주소: '서울시 어딘가 1', 운영시간: '월~금', 로고: '',
  카카오채널: 'https://pf.kakao.com/x', SNS: [], 소개: '소개글', 사진: [], 공지: [], 자료: [], 영상: [],
  과목: [], 특징: [], 강사: [], 커리큘럼: [], 실적: [], 후기: [], 시간표: [], 수강료: [],
};
const px = (s) => Number(String(s).match(/([\d.]+)px/)[1]);
const clampMinMax = (s) => { const m = /clamp\((\d+)px,[^,]+,\s*(\d+)px\)/.exec(s); return [Number(m[1]), Number(m[2])]; };
const inRange = (v, lo, hi, what) => assert.ok(v >= lo && v <= hi, `${what}: ${v} 가 ${lo}~${hi} 밖`);

test('공통 수치: 기본값이 문서 범위 안에 있다', () => {
  assert.equal(STYLE_DEFAULTS.간격, '고급');
  assert.equal(STYLE_DEFAULTS.폭, '고급');
  assert.equal(STYLE_DEFAULTS.모서리, '고급');
  const [gapMin, gapMax] = clampMinMax(STYLE_OPTIONS.간격.고급);
  assert.equal(gapMin, 64, '모바일 여백 64');
  inRange(gapMax, 96, 120, '영역 위아래 여백');
  assert.ok(gapMax / 0.08 <= 1440, '1440 화면에서는 최대 여백에 닿는다');
  assert.ok(1200 * 0.08 >= 96, '1200 화면에서 96 이상');
  inRange(px(STYLE_OPTIONS.폭.고급), 1120, 1200, '콘텐츠 폭');
  inRange(px(STYLE_OPTIONS.모서리.고급), 12, 16, '카드 radius');
  assert.equal(STYLE_OPTIONS.그림자.고급, '0 10px 30px rgba(0,0,0,.08)');
  inRange(TOKENS.제목크기.메인배너[1], 56, 72, '메인배너 제목');
  inRange(TOKENS.제목크기.영역[1], 40, 48, '영역 제목');
  inRange(TOKENS.제목크기.카드[1], 20, 22, '카드 제목');
  inRange(TOKENS.제목크기.영역[1] / 16, 2.4, 3.0, '제목÷본문 비');
  assert.equal(TOKENS.제목굵기, 700);
  assert.equal(TOKENS.제목자간, '-0.03em');
  inRange(TOKENS.제목줄간격, 1.25, 1.35, '제목 줄간격');
  assert.equal(TOKENS.본문줄간격, 1.7);
  assert.equal(STYLE_OPTIONS.글자크기[STYLE_DEFAULTS.글자크기], '16px');
  inRange(TOKENS.카드간격, 16, 24, '카드 간격');
  inRange(TOKENS.버튼높이, 48, 56, '버튼 높이');
  inRange(TOKENS.버튼높이모바일, 48, 56, '모바일 버튼 높이');
  assert.equal(TOKENS.버튼모서리, 8);
  inRange(TOKENS.라벨크기, 12, 13, '라벨 크기');
  assert.equal(TOKENS.라벨자간, '0.08em');
});

test('공통 수치가 CSS 변수로 들어간다', () => {
  const css = styleCss({});
  for (const v of ['--h-hero: clamp(34px, 5.4vw, 64px)', '--h-sec: clamp(28px, 3.7vw, 44px)', '--h-weight: 700', '--h-tracking: -0.03em',
    '--h-leading: 1.3', '--leading: 1.7', '--btn-h: 52px', '--btn-radius: 8px', '--card-gap: 20px', '--card-line: 1px solid', '--width: 1160px',
    '--gap: clamp(64px, 8vw, 112px)', '--radius: 14px', '--shadow: 0 10px 30px rgba(0,0,0,.08)', '--label-tracking: 0.08em']) {
    assert.ok(css.includes(v), v);
  }
  assert.match(styleCss({ 모서리: '각지게' }), /--btn-radius: 0px/, '각진 디자인은 버튼도 각지게');
  assert.match(BASE_CSS, /line-height: var\(--leading\)/);
  assert.match(BASE_CSS, /@keyframes sec-fade/);
  assert.equal((BASE_CSS.match(/@keyframes/g) ?? []).length, 1, '움직임은 은은한 페이드 1종');
});

test('기존 옵션 이름은 그대로 쓸 수 있고 값도 그대로다', () => {
  assert.deepEqual(checkStyle({ 간격: '촘촘', 폭: '좁게', 모서리: '많이둥글게', 그림자: '약하게', 배경: '연한대표색', 섹션배경번갈아: true, 보조색: '#123456' }, 's'), []);
  assert.equal(STYLE_OPTIONS.간격.보통, '64px');
  assert.equal(STYLE_OPTIONS.폭.넓게, '1240px');
  assert.equal(STYLE_OPTIONS.모서리.둥글게, '10px');
  assert.equal(STYLE_OPTIONS.그림자.약하게, '0 2px 10px rgba(0,0,0,.10)');
});

test('새 스타일 항목 검사: 잘못된 값은 알려 준다', () => {
  assert.deepEqual(checkStyle({ 영역라벨: true, 강조색: '#c9a227', 제목세리프: false, 다크영역: ['메인배너'], 바탕교차: '흰색·미색·연한대표색' }, 's'), []);
  assert.equal(checkStyle({ 영역라벨: '네' }, 's').length, 1);
  assert.equal(checkStyle({ 강조색: '금색' }, 's').length, 1);
  assert.equal(checkStyle({ 다크영역: '메인배너' }, 's').length, 1);
  assert.equal(checkStyle({ 바탕교차: '무지개' }, 's').length, 1);
});

const home = (secs, style) => ({ 스타일: style, 페이지: [{ id: 'home', 제목: '홈', 섹션: secs }] });
const SECS = [
  { type: '상단메뉴' }, { type: '메인배너', variant: 1, props: { 제목: '큰 *제목*', 배경사진: 'images/x.jpg' } },
  { type: '학원소개', variant: 1 }, { type: '상담신청', variant: 1 }, { type: '수강료', variant: 3 }, { type: '푸터' },
];
const sections = (html) => [...html.matchAll(/<section[^>]*>/g)].map((m) => m[0]);

test('영역 라벨: 켜면 제목 위 번호/영문 라벨, 메인배너·메뉴·푸터에는 달지 않는다', () => {
  const on = renderSite(home(SECS, { 영역라벨: true }), academy).files;
  const tags = sections(on['index.html']);
  assert.ok(tags.some((t) => t.includes(`--sec-label:'01 / ABOUT'`)), tags.join('\n'));
  assert.ok(tags.some((t) => t.includes(`--sec-label:'02 / CONTACT'`)));
  assert.ok(tags.every((t) => (t.match(/ style="/g) ?? []).length <= 1), 'style 속성은 한 번만');
  assert.ok(!tags.find((t) => t.includes('sec-hero')).includes('--sec-label'));
  assert.match(on['style.css'], /\.sec-head::before \{ content: var\(--sec-label, none\)/);
  const off = renderSite(home(SECS, {}), academy).files['index.html'];
  assert.doesNotMatch(off, /--sec-label/);
});

test('강조 1색: 강조색(없으면 보조색)이 --accent 가 되고, 제목의 *낱말* 이 강조된다', () => {
  assert.match(styleCss({ 강조색: '#7a3cff' }), /--accent: #7a3cff/);
  assert.match(styleCss({ 보조색: '#d81b60' }), /--accent: #d81b60/);
  const html = renderSite(home(SECS, { 강조색: '#7a3cff' }), academy).files['index.html'];
  assert.match(html, /큰 <em>제목<\/em>/);
});

test('제목만 세리프: --font-head 가 명조가 되고 명조 웹폰트도 불러온다', () => {
  assert.match(styleCss({ 제목세리프: true }), /--font-head: 'Noto Serif KR'/);
  assert.match(styleCss({}), /--font-head: var\(--font\)/);
  const links = fontLinksHtml({ 글꼴: '고딕', 제목세리프: true });
  assert.match(links, /pretendard/);
  assert.match(links, /Noto\+Serif\+KR/);
});

test('다크 영역: 고른 블록만 dark 클래스를 받는다', () => {
  const html = renderSite(home(SECS, { 다크영역: ['상담신청'] }), academy).files['index.html'];
  const tags = sections(html);
  assert.match(tags.find((t) => t.includes('sec-consult')), /class="[^"]*\bdark\b/);
  assert.doesNotMatch(tags.find((t) => t.includes('sec-about')), /\bdark\b/);
});

test('바탕 교차: 메뉴·푸터를 빼고 위에서부터 흰색 → 둘째 → 셋째 순서로 칠한다', () => {
  const html = renderSite(home(SECS, { 바탕교차: '흰색·미색·연한대표색' }), academy).files['index.html'];
  const cls = (slug) => sections(html).find((t) => t.includes(`sec-${slug}`));
  assert.doesNotMatch(cls('hero'), /\bbg[23]\b/);
  assert.match(cls('about'), /\bbg2\b/);
  assert.match(cls('consult'), /\bbg3\b/);
  assert.doesNotMatch(cls('fees'), /\bbg[23]\b/);
  for (const t of html.match(/<(header|footer|nav)[^>]*>/g) ?? []) assert.doesNotMatch(t, /\bbg[23]\b/, '메뉴·푸터는 칠하지 않는다');
  assert.match(styleCss({ 바탕교차: '흰색·미색' }), /--bg-2: #f7f3ea/);
});

// ───────── 대비 검사 ─────────
const CASES = [
  ['기본', {}],
  ...DESIGNS.map((d) => [d.id, d.스타일]),
  ...DESIGNS.map((d) => [`${d.id}+TOP10 항목`, { ...d.스타일, 바탕교차: '흰색·미색·연한대표색', 강조색: '#c9a227', 다크영역: ['상담신청'] }]),
  ['밝은 노랑 대표색', { 대표색: '#ffe14d', 바탕교차: '흰색·연한대표색' }],
  ['검정+보라', { 대표색: '#0b0b0f', 강조색: '#7c4dff' }],
];

test('대비: 본문·흐린 글자·주색 글자는 모든 밝은 바탕에서 4.5:1 이상', () => {
  for (const [name, style] of CASES) {
    const c = resolveColors(style);
    for (const bg of c.lightBgs) {
      assert.ok(contrastRatio(c.text, bg) >= 4.5, `${name}: 본문 ${c.text} / ${bg}`);
      assert.ok(contrastRatio(c.muted, bg) >= 4.5, `${name}: 흐린 글자 ${c.muted} / ${bg}`);
      assert.ok(contrastRatio(c.brandText, bg) >= 4.5, `${name}: 주색 글자(라벨) ${c.brandText} / ${bg}`);
      assert.ok(contrastRatio(c.accent, bg) >= 3, `${name}: 강조색(큰 글자) ${c.accent} / ${bg}`);
    }
    assert.ok(contrastRatio(c.contrast, c.brand) >= 4.5, `${name}: 주색 버튼 글자`);
  }
});

test('대비: 다크 영역의 본문·흐린 글자·주색 글자도 4.5:1 이상', () => {
  for (const [name, style] of CASES) {
    const d = resolveColors(style).dark;
    for (const bg of [d.bg, d.surface]) {
      assert.ok(contrastRatio(d.text, bg) >= 4.5, `${name}: 다크 본문 / ${bg}`);
      assert.ok(contrastRatio(d.muted, bg) >= 4.5, `${name}: 다크 흐린 글자 / ${bg}`);
      assert.ok(contrastRatio(d.ink, bg) >= 4.5, `${name}: 다크 주색 글자 ${d.ink} / ${bg}`);
    }
    assert.ok(contrastRatio(d.inkContrast, d.ink) >= 4.5, `${name}: 다크 채운 버튼 글자`);
  }
});

// ───────── 디자인 7종 + 영역순서 ─────────
test('디자인: 처음 11종은 등록, 등록된 것 모두 검사 통과·빌드 성공', async () => {
  const dir = new URL('../samples/예시학원/', import.meta.url);
  const site = JSON.parse(await readFile(new URL('사이트.json', dir), 'utf8'));
  const ac = JSON.parse(await readFile(new URL('학원.json', dir), 'utf8'));
  assert.deepEqual(validateAcademy(ac), []);
  // 설계표 11종이 모두 등록돼 목록에 나온다 (옛 7종 legacy/ 는 지웠다)
  assert.ok(DESIGN_FILES.slice(0, 11).every((d) => d.등록), DESIGN_FILES.slice(0, 11).filter((d) => !d.등록).map((d) => d.id).join(','));
  assert.ok(DESIGNS.length >= 11); // T-104: 조합 48개(c01~c48)는 채우면서 하나씩 등록
  for (const d of DESIGNS) {
    const out = applyDesign(site, d);
    assert.deepEqual(validateSite(out, ac), [], d.id);
    const { files } = renderSite(out, ac);
    assert.ok(files['index.html'].length > 2000, d.id);
    assert.match(files['style.css'], /--h-sec:/, d.id);
    assert.match(files['style.css'], /--gap: clamp\(64px/, `${d.id}: 고급 간격`);
  }
});

const DEMO = { id: 'demo', 이름: '시험용', 스타일: { 대표색: '#17253a', 영역라벨: true, 다크영역: ['푸터'] }, 모양: { 메인배너: 2 }, 영역순서: ['상단메뉴', { type: '메인배너', variant: 3 }, '학원소개', '커리큘럼', '상담신청', '푸터'] };

test('영역순서 없이 부르면 기존 applyDesign 그대로 (섹션 구성 유지)', () => {
  const site = home([{ type: '공지소식', props: { 제목: '내 공지' } }, { type: '메인배너', variant: 1 }], {});
  const out = applyDesign(site, DEMO);
  assert.deepEqual(out.페이지[0].섹션.map((s) => s.type), ['공지소식', '메인배너']);
  assert.equal(out.페이지[0].섹션[1].variant, 2);
});

test('영역순서: 같은 종류 섹션은 내용 그대로 다시 쓰고, 없는 건 예시 섹션을 깐다', () => {
  const site = home([{ type: '메인배너', variant: 1, props: { 제목: '우리 학원' } }, { type: '학원소개' }], {});
  const out = applyDesign(site, DEMO, { 영역순서: true });
  const secs = out.페이지[0].섹션;
  assert.deepEqual(secs.map((s) => s.type), ['상단메뉴', '메인배너', '학원소개', '커리큘럼', '상담신청', '푸터']);
  assert.deepEqual(secs[1].props, { 제목: '우리 학원' }, '고친 내용 유지');
  assert.equal(secs[1].variant, 2, '모양은 디자인 모양을 따른다');
  assert.deepEqual(validateSite(out, academy), []);
  assert.equal(site.페이지[0].섹션.length, 2, '원본은 그대로');
});

test('영역순서: 고친 섹션이 지워지면 경고(LayoutWarning)하고, 지워도됨 일 때만 바꾼다', () => {
  const site = home([{ type: '공지소식', props: { 제목: '내 공지' } }, { type: '갤러리' }, { type: '메인배너' }], {});
  const plan = planLayout(site, DEMO);
  assert.deepEqual(plan.lost, [{ 순서: 1, type: '공지소식' }], '내용 없는 갤러리는 경고 대상이 아니다');
  assert.throws(() => applyDesign(site, DEMO, { 영역순서: true }), (e) => e instanceof LayoutWarning && /1번 공지소식/.test(e.message));
  const out = applyDesign(site, DEMO, { 영역순서: true, 지워도됨: true });
  assert.ok(!out.페이지[0].섹션.some((s) => s.type === '공지소식'));
});

test('디자인을 바꾸면 전 디자인의 TOP 10 항목(다크영역 등)은 남지 않는다', () => {
  const site = home([{ type: '메인배너' }], { 대표색: '#000000', 다크영역: ['메인배너'], 영역라벨: true, 글자크기: '크게' });
  const out = applyDesign(site, DESIGNS[0]);
  for (const k of DESIGN_ONLY_KEYS) assert.ok(!(k in out.스타일), k);
  assert.equal(out.스타일.글자크기, '크게', '디자인 밖 항목은 그대로');
});

test('디자인의 영역순서(있으면)는 실제 블록만 쓴다', () => {
  for (const d of DESIGNS) for (const x of d.영역순서 ?? []) assert.ok(REGISTRY.has(typeof x === 'string' ? x : x.type), `${d.id}: ${JSON.stringify(x)}`);
});

// ── 디자인값: 영역순서 칸의 props 가 기존 섹션에도 입혀진다 ──
const DV = { id: 'dv', 이름: '디자인값 시험', 스타일: {}, 모양: { 상단메뉴: 12 }, 영역순서: [{ type: '상단메뉴', props: { 윗띠: '무료 상담 진행 중' } }, { type: '메인배너', variant: 2 }, { type: '상담신청', props: { 바탕: '어두움' } }, '푸터'] };
const DV2 = { id: 'dv2', 이름: '다른 디자인', 스타일: {}, 모양: { 상단메뉴: 12 }, 영역순서: ['상단메뉴', '메인배너', '상담신청', '푸터'] };

test('디자인값: 홈에 이미 있는 섹션에도 영역순서 칸의 props 가 디자인값으로 들어가 화면에 나온다', () => {
  const site = home([{ type: '상단메뉴', variant: 1 }, { type: '메인배너', variant: 1 }, { type: '상담신청' }, { type: '푸터' }], {});
  for (const opts of [{ 영역순서: true }, {}]) {
    const out = applyDesign(site, DV, opts);
    const secs = out.페이지[0].섹션;
    assert.deepEqual(secs[0].디자인값, { 윗띠: '무료 상담 진행 중' }, JSON.stringify(opts));
    assert.equal(secs[0].props, undefined, '사용자 props 는 그대로(없음)');
    assert.deepEqual(secs[2].디자인값, { 바탕: '어두움' });
    assert.ok(!('디자인값' in secs[1]), 'props 없는 칸은 디자인값 없음');
    assert.deepEqual(validateSite(out, academy), []);
    const html = renderSite(out, academy).files['index.html'];
    assert.match(html, /무료 상담 진행 중/);
    assert.match(html, /class="sec sec-consult [^"]*\bdark\b/, '바탕: 어두움');
  }
  // 새로 까는 섹션도 props 가 아니라 디자인값으로
  const fresh = applyDesign(home([], {}), DV, { 영역순서: true }).페이지[0].섹션;
  assert.deepEqual(fresh[0].디자인값, { 윗띠: '무료 상담 진행 중' });
  assert.equal(fresh[0].props, undefined);
  assert.equal(fresh[1].variant, 2, '영역순서 칸의 variant 반영');
});

test('디자인값: 사용자가 고친 props 가 디자인값을 이기고, 디자인값만 있는 섹션은 고친 것이 아니다', () => {
  const site = home([{ type: '상단메뉴', props: { 윗띠: '내가 쓴 안내' } }, { type: '공지소식', 디자인값: { 제목: '디자인 공지' } }], {});
  const out = applyDesign(site, DV, { 영역순서: true }); // 공지소식은 빠지지만 디자인값만 있으니 경고 없음
  const html = renderSite(out, academy).files['index.html'];
  assert.match(html, /내가 쓴 안내/);
  assert.doesNotMatch(html, /무료 상담 진행 중/);
  assert.deepEqual(planLayout(site, DV).lost, []);
});

test('디자인값: 디자인을 바꾸면 이전 디자인값은 통째로 사라진다', () => {
  const site = home([{ type: '상단메뉴' }, { type: '메인배너' }, { type: '상담신청' }, { type: '푸터' }], {});
  for (const opts of [{ 영역순서: true }, {}]) {
    const a = applyDesign(site, DV, opts);
    const b = applyDesign(a, DV2, opts);
    assert.ok(b.페이지[0].섹션.every((s) => !('디자인값' in s)), JSON.stringify(opts));
    assert.doesNotMatch(renderSite(b, academy).files['index.html'], /무료 상담 진행 중/);
  }
});

test('디자인값: 없으면 HTML 이 예전과 똑같고, 잘못된 디자인값은 props 와 같은 규칙으로 걸린다', () => {
  const secs = [{ type: '상단메뉴', variant: 12, props: { 윗띠: '안내' } }, { type: '상담신청', props: { 바탕: '어두움' } }];
  const a = renderSite(home(secs, {}), academy).files;
  const b = renderSite(home(secs.map((s) => ({ ...s, 디자인값: {} })), {}), academy).files;
  assert.deepEqual(a, b);
  // 같은 값을 디자인값으로 주면 props 로 줄 때와 같은 HTML
  const c = renderSite(home(secs.map(({ props, ...s }) => ({ ...s, 디자인값: props })), {}), academy).files;
  assert.deepEqual(a, c);
  const bad = validateSite(home([{ type: '상담신청', 디자인값: { 바탕: '보라', 없는칸: 1 } }, { type: '상단메뉴', 디자인값: 3 }], {}), academy);
  assert.ok(bad.some((m) => /디자인값\.바탕/.test(m)), bad.join('\n'));
  assert.ok(bad.some((m) => /디자인값\.없는칸/.test(m)), bad.join('\n'));
  assert.ok(bad.some((m) => /디자인값는 \{ \} 객체/.test(m)), bad.join('\n'));
});
