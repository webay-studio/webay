// 저장된 사진 고치기 판단 (editor/heal.js): 깨진 사진 → 새 예시 / 원본 되돌리기 / 그대로. 직접 고친 내용은 지우지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { imageRefs, planHeal } from '../editor/heal.js';

test('imageRefs: 내용 안의 images/ 경로만 중복 없이 모은다', () => {
  const site = { 페이지: [{ 섹션: [{ type: '메인배너', props: { 사진: 'images/main.jpg' } }, { type: '사진', props: { 그림: 'images/main.jpg' } }] }] };
  const academy = { 로고: 'images/logo.svg', 사진: [{ 그림: 'images/room1.jpg', 설명: '자습실' }], 이름: '새봄학원', 링크: 'https://x.kr/images/a.jpg', 깨짐: '../images/x.jpg' };
  assert.deepEqual(imageRefs(site, academy), ['images/main.jpg', 'images/logo.svg', 'images/room1.jpg']);
});

test('사진이 다 있으면 아무것도 하지 않는다', () => {
  const r = planHeal({ pristine: true, refs: ['images/logo.svg'], have: new Set(['logo.svg']), sampleHave: new Set(['logo.svg']) });
  assert.equal(r.action, 'keep');
  assert.deepEqual(r.missing, []);
});

test('손대지 않은 옛 예시(새봄 기본값)에 사진이 없으면 새 예시로 바꾼다', () => {
  const r = planHeal({ pristine: true, refs: ['images/logo.svg', 'images/main.jpg'], have: new Set(), sampleHave: new Set(['logo.svg', 'main.jpg']) });
  assert.equal(r.action, 'example');
  assert.deepEqual(r.missing, ['images/logo.svg', 'images/main.jpg']);
});

test('직접 고친 내용이면 예시에 같은 이름이 있는 사진만 되돌린다 (내용은 안 건드림)', () => {
  const r = planHeal({
    pristine: false,
    refs: ['images/logo.svg', 'images/my-own.jpg', 'images/main.jpg'],
    have: new Set(['my-own.jpg']),
    sampleHave: new Set(['logo.svg', 'main.jpg']),
  });
  assert.equal(r.action, 'restore');
  assert.deepEqual(r.names, ['logo.svg', 'main.jpg']);
  assert.deepEqual(r.missing, ['images/logo.svg', 'images/main.jpg']);
});

test('직접 올린 사진이 사라졌고 예시에도 없으면 그대로 둔다 (지우지 않음)', () => {
  const r = planHeal({ pristine: false, refs: ['images/my-photo.png'], have: new Set(), sampleHave: new Set(['logo.svg']) });
  assert.equal(r.action, 'keep');
  assert.deepEqual(r.names, []);
  assert.deepEqual(r.missing, ['images/my-photo.png']);
});

test('기본 상태 계산은 입력을 바꾸지 않는다', () => {
  const refs = ['images/logo.svg'];
  planHeal({ refs });
  assert.deepEqual(refs, ['images/logo.svg']);
});
