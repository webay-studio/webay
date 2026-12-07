// 메인배너 장식(배경 사진 덮개)이 글 위를 덮지 않는지 CSS로 확인한다.
// 실제 클릭 검사(elementFromPoint)는 editor/e2e/hero-click.mjs 에 있다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGISTRY } from '../src/blocks/index.js';

const hero = REGISTRY.get('메인배너');
const css = hero.css;

test('메인배너 배경 장식(hero-bgph)은 pointer-events:none 으로 클릭을 통과시킨다', () => {
  assert.match(css, /\.sec-hero \.hero-bgph \{[^}]*pointer-events:\s*none/);
});

test('메인배너 글 묶음(hero-copy)과 바로가기 칸(hero-tiles)은 장식 위에 온다', () => {
  assert.match(css, /\.sec-hero \.hero-copy, \.sec-hero \.hero-tiles \{[^}]*position:\s*relative[^}]*z-index:\s*1/);
});
