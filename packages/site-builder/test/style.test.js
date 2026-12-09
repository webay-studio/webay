// 글꼴 실제 불러오기(웹폰트 링크)와 대표색 위 글자색 자동 전환(대비 4.5 기준).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STYLE_OPTIONS, FONT_LINKS, fontLinksHtml, brandContrast, contrastRatio, styleCss } from '../src/style.js';
import { renderSite } from '../src/render.js';
import { COLOR_SETS, FONT_SETS } from '../editor/public/data.js';

const academy = {
  이름: '테스트학원', 전화: '02-111-2222', 주소: '서울시 어딘가 1', 운영시간: '월~금', 로고: 'images/l.png',
  카카오채널: 'https://pf.kakao.com/x', SNS: [], 소개: '소개글', 사진: [], 공지: [], 자료: [], 영상: [],
  과목: [], 특징: [], 강사: [], 커리큘럼: [], 실적: [], 후기: [], 시간표: [], 수강료: [],
};
const siteWith = (style) => ({ 스타일: style, 페이지: [{ id: 'home', 제목: '홈', 섹션: [{ type: '푸터', variant: 1 }] }] });

test('글꼴 키마다 불러올 웹폰트가 있고, 글꼴 목록과 1:1로 맞다', () => {
  assert.deepEqual(Object.keys(FONT_LINKS).sort(), Object.keys(STYLE_OPTIONS.글꼴).sort());
  for (const [key, hrefs] of Object.entries(FONT_LINKS)) {
    assert.ok(hrefs.length >= 1, key);
    for (const href of hrefs) assert.match(href, /^https:\/\//, `${key}: ${href}`);
  }
});

test('편집 화면 글꼴 모음의 글꼴 이름이 style.js 와 같다', () => {
  for (const f of FONT_SETS) assert.equal(f.family, STYLE_OPTIONS.글꼴[f.key], f.key);
});

test('고른 글꼴 것만 <link>로 넣고, & 는 HTML에 맞게 이스케이프한다', () => {
  const nanum = fontLinksHtml({ 글꼴: '나눔고딕' });
  assert.match(nanum, /family=Nanum\+Gothic/);
  assert.doesNotMatch(nanum, /pretendard|gmarket|s-coredream/i);
  const gothic = fontLinksHtml({ 글꼴: '고딕' });
  assert.match(gothic, /pretendard/);
  assert.match(gothic, /Noto\+Sans\+KR:wght@400;700&amp;display=swap/);
  assert.doesNotMatch(gothic, /&display/);
  assert.match(fontLinksHtml({ 글꼴: '지마켓산스' }), /gmarket-sans-medium@0\.1\.0/);
  assert.match(fontLinksHtml({ 글꼴: 'S코어드림' }), /s-coredream-4regular@0\.0\.1/);
  assert.match(fontLinksHtml({}), /pretendard/, '글꼴이 없으면 기본(고딕)');
  assert.match(fontLinksHtml({ 글꼴: '없는글꼴' }), /pretendard/, '목록에 없으면 기본(고딕)');
});

test('사이트 <head>에 고른 글꼴의 웹폰트 링크가 들어가고 style.css 보다 앞에 온다', () => {
  const files = renderSite(siteWith({ 대표색: '#0f9d8a', 글꼴: '지마켓산스' }), academy).files;
  const html = files['index.html'];
  assert.match(html, /<link rel="stylesheet" href="https:\/\/cdn\.jsdelivr\.net\/npm\/@noonnu\/gmarket-sans-medium@0\.1\.0\/index\.css">/);
  assert.doesNotMatch(html, /pretendard/);
  assert.ok(html.indexOf('gmarket-sans') < html.indexOf('href="style.css"'));
  assert.match(files['style.css'], /--font: 'GmarketSansMedium'/);
});

test('대비 계산: 흰색 대비와 진한 글자 대비를 바르게 구한다', () => {
  assert.ok(Math.abs(contrastRatio('#000000', '#ffffff') - 21) < 1e-9);
  assert.ok(Math.abs(contrastRatio('#ffffff', '#ffffff') - 1) < 1e-9);
});

test('밝은 대표색(대비 4.5 미만)은 글자색을 진한 색으로 바꾼다', () => {
  assert.equal(brandContrast('#ffc800'), '#1a1a1a', '밝은 노랑');
  assert.equal(brandContrast('#fff'), '#1a1a1a', '흰색 대표색');
  assert.equal(brandContrast('#2f6fed'), '#ffffff', '하늘 파랑은 흰 글자 그대로');
  assert.equal(brandContrast('#1f3a8a'), '#ffffff', '짙은 남색');
  assert.equal(brandContrast('잘못된값'), '#ffffff', '색 코드가 아니면 기본 흰색');
});

test('스타일 CSS 의 --brand-contrast 가 대표색에 따라 정해진다', () => {
  assert.match(styleCss({ 대표색: '#ffc800' }), /--brand-contrast: #1a1a1a;/);
  assert.match(styleCss({ 대표색: '#2f6fed' }), /--brand-contrast: #ffffff;/);
  assert.match(styleCss({}), /--brand-contrast: #ffffff;/);
});

test('색 조합 모음의 모든 대표색은 위 글자와 대비 4.5 이상이 된다', () => {
  for (const c of COLOR_SETS) {
    const text = brandContrast(c.대표색);
    assert.ok(contrastRatio(text, c.대표색) >= 4.5, `${c.name} ${c.대표색} → ${text}`);
  }
});

test('숫자띠 강조:단위 — 단위만 보조색(흰 바탕 4.5 미만이면 대표색), 강조 없으면 그대로', async () => {
  const { resolveColors } = await import('../src/style.js');
  const { REGISTRY } = await import('../src/blocks/index.js');
  const { renderBlock } = await import('../src/render.js');
  const env = { academy: { 이름: '테스트학원' }, pages: [], page: { id: 'home', 제목: '홈' }, alt: false, inner: false };
  const 항목 = [{ 숫자: '96', 단위: '%', 라벨: '재등록률' }];
  // 단위 강조면 st-unit-em, 아니면 붙지 않는다 (기존 모양 그대로)
  assert.match(renderBlock('숫자띠', 1, { 항목, 강조: '단위' }, env), /st-num st-unit-em"><b>96<\/b><span>%<\/span>/);
  assert.match(renderBlock('숫자띠', 1, { 항목 }, env), /class="st-num"><b>96<\/b><span>%<\/span>/);
  // 단위 글자는 --accent-text, 기본 단위·숫자 색 규칙은 그대로
  const css = REGISTRY.get('숫자띠').css;
  assert.match(css, /\.st-num\.st-unit-em span \{ color: var\(--accent-text, var\(--brand-text\)\); \}/);
  assert.match(css, /\.st-num span \{[^}]*color: var\(--text\);/);
  // 대비 충분한 보조색(보라)은 그대로, 흐린 보조색(노랑)은 대표색 글자색으로
  const ok = resolveColors({ 대표색: '#191f28', 보조색: '#6a3df0' });
  assert.ok(contrastRatio('#6a3df0', '#ffffff') >= 4.5);
  assert.equal(ok.accentText, '#6a3df0');
  assert.match(styleCss({ 대표색: '#191f28', 보조색: '#6a3df0' }), /--accent-text: #6a3df0;/);
  const weak = resolveColors({ 대표색: '#191f28', 보조색: '#ffd400' });
  assert.ok(contrastRatio(weak.accent, '#ffffff') < 4.5);
  assert.equal(weak.accentText, weak.brandText);
  // 보조색이 없으면 대표색 글자색
  assert.equal(resolveColors({ 대표색: '#191f28' }).accentText, resolveColors({ 대표색: '#191f28' }).brandText);
});
