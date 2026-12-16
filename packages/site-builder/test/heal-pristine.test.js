// 저장본이 손대지 않은 예시인지 (examples.pristineSource) — 실제 샘플 파일로 확인.
// 규칙: 페이지 구성(순서 포함)과 학원 정보가 같은 예시의 것이면 그 id. 모양 번호·디자인값·스타일은 무시.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pristineSource, FIRST_SCREEN, applyDesign, DESIGNS, exampleOf, matchDesign } from '../index.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const first = JSON.parse(readFileSync(join(HERE, '..', 'samples', '첫화면', '사이트.json'), 'utf8'));
const firstAcad = JSON.parse(readFileSync(join(HERE, '..', 'samples', '첫화면', '학원.json'), 'utf8'));
const clone = (v) => structuredClone(v);
const c01 = DESIGNS.find((d) => d.id === 'c01');

test('첫 화면 예시 그대로면 first-screen', () => {
  assert.equal(pristineSource(first, firstAcad), FIRST_SCREEN);
});

test('첫 화면에 디자인을 입혀도(모양 번호·스타일만 바뀜) 여전히 손대지 않은 첫 화면이다', () => {
  const withC01 = applyDesign(first, c01);
  assert.notDeepEqual(withC01.스타일, first.스타일); // 스타일은 바뀌었다
  assert.equal(pristineSource(withC01, firstAcad), FIRST_SCREEN);
  assert.equal(matchDesign(withC01.스타일, DESIGNS, first.스타일).id, 'c01');
  assert.equal(exampleOf('c01') !== null, true);
});

test('영역 순서만 바뀌면 손대지 않은 것이 아니다 (내용으로 보고 그대로 둔다)', () => {
  const moved = clone(first);
  const [a, b] = moved.페이지[0].섹션;
  moved.페이지[0].섹션[0] = b; moved.페이지[0].섹션[1] = a;
  assert.equal(pristineSource(moved, firstAcad), null);
});

test('글 한 줄이라도 고치면 손대지 않은 것이 아니다', () => {
  const edited = clone(first);
  const sec = edited.페이지[0].섹션.find((s) => s.props);
  const acad = clone(firstAcad);
  acad.이름 = '내 학원';
  assert.equal(pristineSource(edited, acad), null);
  assert.equal(pristineSource(first, acad), null);
});

test('디자인 예시(c01) 내용 그대로면 그 예시 id', () => {
  const ex = exampleOf('c01');
  assert.equal(pristineSource(ex.site, ex.academy), 'c01');
});
