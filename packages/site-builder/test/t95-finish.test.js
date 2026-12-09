// T-95 TOP10 마무리: 블록·공통 스타일 남은 점 7가지
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  darkPalette, darkButton, contrastRatio, mixHex, chroma, styleCss, BASE_CSS, checkStyle, resolveColors, labelEn, LABEL_EN, CREAM,
} from '../src/style.js';
import { REGISTRY } from '../src/blocks/index.js';
import { renderSite, renderBlock } from '../src/render.js';
import { validateSite } from '../src/validate.js';
import { findEvidence } from '../scripts/evidence-path.mjs';

const academy = {
  이름: '테스트학원', 전화: '02-111-2222', 주소: '서울시 어딘가 1', 운영시간: '월~금', 로고: '',
  카카오채널: '', SNS: [], 소개: '소개글', 사진: [], 공지: [], 자료: [], 영상: [],
  과목: [], 특징: [], 강사: [], 커리큘럼: [], 실적: [], 후기: [], 시간표: [], 수강료: [],
};
const home = (secs, style = {}) => ({ 스타일: style, 페이지: [{ id: 'home', 제목: '홈', 섹션: secs }] });
const site = (secs, style) => renderSite(home(secs, style), academy).files;
const cssVar = (css, name) => new RegExp(`--${name}: ([^;]+);`).exec(css)?.[1];

// ── 1) 어두운 바탕·사진 위 버튼 ──
test('1) 어두운 바탕 버튼: 대표색·보조색이 대비 4.5 이상이면 그 색, 아니면 흰 버튼', () => {
  // orange: 차콜 대표색·주황 보조색 모두 어두운 바탕과 4.5 미만 → 흰 버튼 + 차콜 글자 (예전엔 회색 섞인 색)
  const o = darkPalette('#24313d', '#e35424');
  assert.equal(o.btn, '#ffffff');
  assert.equal(o.btnText, '#24313d');
  // yellow: 검정 대표색은 안 되고 노랑 보조색은 됨 → 노랑 버튼 + 어두운 글자
  const y = darkPalette('#111317', '#ffe14d');
  assert.equal(y.btn, '#ffe14d');
  // 밝은 대표색은 대표색 그대로 (기존과 같음)
  assert.equal(darkPalette('#ffd400').btn, '#ffd400');
  // 어떤 경우든 버튼 글자 4.5 이상, 버튼과 바탕은 구분됨
  for (const [b, s] of [['#24313d', '#e35424'], ['#111317', '#ffe14d'], ['#7c3aed', '#d8b4fe'], ['#222222', '#f8d79e'], ['#191f28', '#6a3df0'], ['#2f6fed', null], ['#1e4738', null]]) {
    const d = darkPalette(b, s);
    assert.ok(contrastRatio(d.btn, d.btnText) >= 4.5, `${b}: 버튼 글자 대비`);
    if (d.btn !== '#ffffff') assert.ok(contrastRatio(d.btn, d.bg) >= 4.5, `${b}: 버튼과 어두운 바탕 대비`);
  }
  assert.deepEqual(darkButton('#24313d', null, ['#0f1319']), { bg: '#ffffff', text: '#24313d' });
});

test('1) 다크 영역·메인배너 16 사진 위 채움 버튼은 --dark-btn 을 쓴다', () => {
  const css = styleCss({ 대표색: '#24313d', 보조색: '#e35424' });
  assert.equal(cssVar(css, 'dark-btn'), '#ffffff');
  assert.match(BASE_CSS, /body \.sec\.dark \.a-btn\.fill \{ background: var\(--dark-btn\); color: var\(--dark-btn-text\)/);
  const files = site([{ type: '메인배너', variant: 16, props: { 제목: '제목', 버튼글자: '상담', 사진: ['images/a.jpg'] } }], { 대표색: '#24313d', 보조색: '#e35424' });
  assert.match(files['style.css'], /\.sec-hero\.v16 \.h16-copy \.a-btn\.fill \{ background: var\(--dark-btn\)/);
});

// ── 2) 영역 라벨 영문 이름 ──
test('2) 자주묻는질문 영역 라벨은 FAQ, 등록된 영역 블록은 모두 SECTION 이 아닌 영문 이름', () => {
  const html = site([{ type: '상단메뉴' }, { type: '자주묻는질문', variant: 1 }, { type: '푸터' }], { 영역라벨: true })['index.html'];
  assert.match(html, /--sec-label:'01 \/ FAQ'/);
  assert.doesNotMatch(html, /SECTION/);
  for (const d of REGISTRY.values()) {
    if (d.kind !== 'section' || d.bare) continue;
    assert.notEqual(labelEn(d.type, d.slug), 'SECTION', d.type);
  }
  assert.equal(LABEL_EN.자주묻는질문, 'FAQ');
  assert.equal(labelEn('없는블록', 'new-block'), 'NEW BLOCK');
});

// ── 3) 제목 굵기 ──
test('3) 스타일 제목굵기: 값을 주면 그 굵기, 기본은 700', () => {
  assert.equal(cssVar(styleCss({}), 'h-weight'), '700');
  assert.equal(cssVar(styleCss({ 제목굵기: 800 }), 'h-weight'), '800');
  assert.equal(cssVar(styleCss({ 제목굵기: '900' }), 'h-weight'), '900');
  assert.deepEqual(checkStyle({ 제목굵기: 800 }, 'x'), []);
  assert.equal(checkStyle({ 제목굵기: 650 }, 'x').length, 1);
});

// ── 4) 어두운 바탕 톤 ──
test('4) 선명한 대표색(보라)의 어두운 바탕은 거의 검정 — 예전 #1d1435 처럼 보랗지 않다', () => {
  const bg = darkPalette('#7c3aed', '#d8b4fe').bg;
  assert.notEqual(bg, '#1d1435');
  assert.ok(chroma(bg) <= 12, `채도 ${chroma(bg)} (${bg})`);
  assert.ok(contrastRatio(bg, '#0b0b0f') < 1.1, `#0b0b0f 와 거의 같아야 함: ${bg}`);
  // 차분한 대표색(차콜·검정·남색·짙은 녹색)은 예전과 같은 색 (다른 디자인 모양 그대로)
  for (const b of ['#24313d', '#191f28', '#222222', '#111317', '#17253a', '#1e4738', '#713f44']) {
    assert.equal(darkPalette(b).bg, mixHex(b, '#0b0d12', 0.16), b);
  }
  // 다크 영역 글자 대비는 그대로 4.5 이상
  const d = darkPalette('#7c3aed');
  assert.ok(contrastRatio(d.text, d.bg) >= 4.5 && contrastRatio(d.ink, d.bg) >= 4.5);
});

test('4) 푸터 6 바탕은 공통 어두움 톤 변수(--dark-bg)', () => {
  const css = site([{ type: '푸터', variant: 6 }])['style.css'];
  assert.match(css, /\.sec-footer\.v6 \{ background: var\(--dark-bg\); \}/);
});

// ── 5) 근거 경로 찾기 ──
test('5) 근거 경로: design-assets 아래에 없으면 analysis2/quality 아래에서 찾는다', () => {
  const root = mkdtempSync(join(tmpdir(), 't95-'));
  try {
    mkdirSync(join(root, 'shots/aa'), { recursive: true });
    mkdirSync(join(root, 'analysis2/quality/sheets'), { recursive: true });
    writeFileSync(join(root, 'shots/aa/p.jpg'), 'x');
    writeFileSync(join(root, 'analysis2/quality/sheets/q.jpg'), 'x');
    assert.equal(findEvidence('shots/aa/p.jpg', [root]).path, join(root, 'shots/aa/p.jpg'));
    assert.equal(findEvidence('sheets/q.jpg', ['/없는/폴더', root]).path, join(root, 'analysis2/quality/sheets/q.jpg'));
    const miss = findEvidence('sheets/none.jpg', [root]);
    assert.equal(miss.path, null);
    assert.ok(miss.tried.some((p) => p.includes(join('analysis2', 'quality'))));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// ── 6) 메인배너 3 바탕 '밝게' ──
test("6) 메인배너 3 바탕 '밝게': 미색 바탕 + 대표색 글자, 안 주면 기존 그대로", () => {
  const secs = (props) => [{ type: '메인배너', variant: 3, props: { 제목: '제목', 버튼글자: '상담', ...props } }];
  assert.deepEqual(validateSite(home(secs({ 바탕: '밝게' })), academy), []);
  const on = site(secs({ 바탕: '밝게' }), { 대표색: '#222222' });
  assert.match(on['index.html'], /class="sec sec-hero v3[^"]*tone-light/);
  assert.match(on['style.css'], /body \.sec-hero\.v3\.tone-light \{ background: var\(--tone-cream\)/);
  assert.match(on['style.css'], /\.sec-hero\.v3\.tone-light \.a-title \{ color: var\(--brand-text\); \}/);
  const off = site(secs({}), { 대표색: '#222222' })['index.html'];
  assert.doesNotMatch(off, /tone-light/);
  // 미색 위 대표색 글자 대비
  const c = resolveColors({ 대표색: '#222222', 보조색: '#f8d79e', 강조색: '#f8d79e' });
  assert.ok(contrastRatio(c.cream.brandText, CREAM) >= 4.5);
  assert.ok(contrastRatio(c.cream.accent, CREAM) >= 3);
});

// ── 7) 특장점 지그재그 빈 사진 자리 ──
test('7) 특장점 4 좌우 배치에서 사진이 없으면 중립 사진 자리(연한 바탕+아이콘), 가운데 정렬은 그대로', () => {
  const env = { academy, pages: [], page: { id: 'home', 제목: '홈' }, alt: false, inner: false };
  const left = renderBlock('특장점', 4, { 라벨모양: '배지', 정렬: '왼쪽' }, env); // deepgreen 설정
  assert.match(left, /ft-phold/);
  assert.match(left, /<svg/);
  assert.doesNotMatch(left, /ft-dcard/);
  const center = renderBlock('특장점', 4, { 라벨모양: '말풍선', 정렬: '가운데' }, env); // yellow 설정
  assert.match(center, /ft-dcard/);
  assert.doesNotMatch(center, /ft-phold/);
  assert.match(REGISTRY.get('특장점').css, /\.sec-feat \.ft-phold \{[^}]*background: color-mix\(in srgb, var\(--brand\) 5%, #ffffff\)/);
});
