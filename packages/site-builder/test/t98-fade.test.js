// T-98 첫 화면 아래 회색 빈 띠 없애기: 스크롤 페이드는 안쪽 내용만, 빈 사진 칸은 학원 사진으로, 어두운 바탕 테두리 버튼은 또렷하게
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BASE_CSS, contrastRatio, darkPalette } from '../src/style.js';
import { REGISTRY } from '../src/blocks/index.js';
import { renderBlock } from '../src/render.js';

const fadeBlock = () => BASE_CSS.match(/@supports \(animation-timeline: view\(\)\) \{([\s\S]*?)\n\}/)?.[1] ?? '';

test('스크롤 페이드는 영역 바탕(.sec)이 아니라 안쪽 내용(.sec-inner)에만 걸린다', () => {
  const block = fadeBlock();
  assert.ok(block, '페이드 규칙이 있다');
  assert.match(block, /\.sec > \.sec-inner \{[^}]*animation: sec-fade/);
  // .sec 자체에는 애니메이션·투명도가 없다 → 어두운 바탕이 반투명해져 회색 띠가 되지 않는다
  assert.doesNotMatch(block, /(^|[\s}])\.sec \{[^}]*animation/);
  assert.doesNotMatch(BASE_CSS, /(^|[\s}])\.sec \{[^}]*opacity/);
});

test('페이드는 흐린 정도가 작고 짧게 끝난다 (화면 아래 걸친 영역도 흐리지 않게)', () => {
  const block = fadeBlock();
  const from = Number(block.match(/from \{ opacity: ([\d.]+)/)?.[1]);
  assert.ok(from >= 0.4, `시작 투명도 ${from} ≥ 0.4`);
  const range = block.match(/animation-range: entry 0(?:px|%)? entry (\d+)px/);
  assert.ok(range, '들어오는 구간을 px 로 짧게 잡는다');
  assert.ok(Number(range[1]) <= 80, `${range[1]}px 안에 다 나타난다`);
  assert.match(block, /to \{ opacity: 1;/);
});

test('움직임 줄이기 설정이면 페이드를 끈다', () => {
  const rm = BASE_CSS.match(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/)?.[1] ?? '';
  assert.match(rm, /animation: none !important/);
  // 페이드 규칙보다 뒤에 있어야 이긴다
  assert.ok(BASE_CSS.indexOf('prefers-reduced-motion') > BASE_CSS.indexOf('@keyframes sec-fade'));
});

const env = (사진) => ({
  academy: { 이름: '테스트학원', 사진, 특징: [], 강사: [] },
  pages: [], page: { id: 'home', 제목: '홈' }, alt: false, inner: false,
});

test('특장점 4 좌우 배치: 항목 사진이 비면 학원 사진으로 채워 빈 사진 칸이 안 보인다', () => {
  const html = renderBlock('특장점', 4, { 라벨모양: '배지', 정렬: '왼쪽' }, env([{ 그림: 'images/a.jpg', 설명: '자습실' }, 'images/b.jpg']));
  assert.doesNotMatch(html, /ft-phold/);
  assert.match(html, /src="images\/a\.jpg"/);
  assert.match(html, /src="images\/b\.jpg"/);
  assert.equal((html.match(/class="ft-photo"/g) ?? []).length, 3, '항목 3개 모두 사진 (돌려 씀)');
  // 학원 사진이 없으면 예전처럼 중립 사진 자리
  assert.match(renderBlock('특장점', 4, { 라벨모양: '배지', 정렬: '왼쪽' }, env([])), /ft-phold/);
  // 가운데 정렬(강조 카드)은 그대로
  const center = renderBlock('특장점', 4, { 라벨모양: '말풍선', 정렬: '가운데' }, env(['images/a.jpg']));
  assert.match(center, /ft-dcard/);
  assert.doesNotMatch(center, /ft-photo/);
});

test('개강안내: 어두운 바탕의 테두리 버튼 글자는 바탕 글자색(대비 4.5 이상, 넉넉히)', () => {
  assert.match(REGISTRY.get('개강안내').css, /\.sec-opening\.dark \.op-btns \.a-btn\.line \{[^}]*color: var\(--text\)/);
  const d = darkPalette('#111317');
  assert.ok(contrastRatio(d.text, d.bg) >= 7);
  assert.ok(contrastRatio(d.text, d.surface) >= 7);
});
