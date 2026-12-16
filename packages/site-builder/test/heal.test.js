// 저장본 사진·디자인 고치기 판단 (editor/heal.js): 첫 화면 → 디자인 예시 / 원본 되돌리기 / 그대로. 직접 고친 내용은 지우지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { imageRefs, planHeal, matchDesign } from '../editor/heal.js';

test('imageRefs: 내용 안의 images/ 경로만 중복 없이 모은다', () => {
  const site = { 페이지: [{ 섹션: [{ type: '메인배너', props: { 사진: 'images/main.jpg' } }, { type: '사진', props: { 그림: 'images/main.jpg' } }] }] };
  const academy = { 로고: 'images/logo.svg', 사진: [{ 그림: 'images/room1.jpg', 설명: '자습실' }], 이름: '새봄학원', 링크: 'https://x.kr/images/a.jpg', 깨짐: '../images/x.jpg' };
  assert.deepEqual(imageRefs(site, academy), ['images/main.jpg', 'images/logo.svg', 'images/room1.jpg']);
});

test('matchDesign: 기본 스타일은 디자인이 아니고, 디자인 스타일의 모든 값이 같아야 맞는다', () => {
  const firstStyle = { 대표색: '#191f28', 글꼴: '고딕' };
  const designs = [{ id: 'd1', 스타일: { 대표색: '#3557c9', 글꼴: '고딕' } }, { id: 'd2', 스타일: { 대표색: '#191f28' } }];
  assert.equal(matchDesign({ 대표색: '#3557c9', 글꼴: '고딕', 배경: '흰색' }, designs, firstStyle).id, 'd1');
  assert.equal(matchDesign({ 대표색: '#3557c9', 글꼴: '명조' }, designs, firstStyle), null); // 한 값이라도 다르면 아님
  assert.equal(matchDesign({ 대표색: '#191f28', 글꼴: '고딕' }, designs, firstStyle), null); // 첫 화면 기본 스타일 제외
  assert.equal(matchDesign(undefined, designs, firstStyle), null);
});

test('첫 화면 저장본 + 예시 있는 디자인 → 사진이 있어도 그 디자인 예시로 바꾼다', () => {
  const r = planHeal({ firstScreen: true, design: { id: 'c01', hasExample: true }, refs: ['images/logo.svg'], have: new Set(['logo.svg']), sampleHave: new Set() });
  assert.equal(r.action, 'design-example');
  assert.equal(r.designId, 'c01');
  assert.deepEqual(r.missing, []);
});

test('첫 화면이어도 디자인이 없거나 예시가 없으면 내용을 그대로 두고 사진만 되돌린다', () => {
  const noDesign = planHeal({ firstScreen: true, design: null, refs: ['images/logo.svg'], have: new Set(), sampleHave: new Set(['logo.svg']) });
  assert.equal(noDesign.action, 'restore');
  assert.deepEqual(noDesign.names, ['logo.svg']);
  const noExample = planHeal({ firstScreen: true, design: { id: 'x9', hasExample: false }, refs: ['images/main.jpg'], have: new Set(), sampleHave: new Set(['main.jpg']) });
  assert.equal(noExample.action, 'restore');
});

test('다른 디자인 예시를 손대지 않은 저장본은 예시를 유지하고 빠진 사진만 되돌린다 (새봄으로 바꾸지 않음)', () => {
  const r = planHeal({ firstScreen: false, design: { id: 'c01', hasExample: true }, refs: ['images/logo.svg', 'images/a.jpg'], have: new Set(['a.jpg']), sampleHave: new Set(['logo.svg']) });
  assert.equal(r.action, 'restore');
  assert.deepEqual(r.names, ['logo.svg']);
});

test('사진이 다 있고 바꿀 것이 없으면 아무것도 하지 않는다', () => {
  const r = planHeal({ firstScreen: false, refs: ['images/logo.svg'], have: new Set(['logo.svg']), sampleHave: new Set(['logo.svg']) });
  assert.equal(r.action, 'keep');
  assert.deepEqual(r.missing, []);
});

test('사용자가 올린 사진이 사라졌고 원본이 없으면 그대로 둔다 (지우지 않음)', () => {
  const r = planHeal({ refs: ['images/my-photo.png'], have: new Set(), sampleHave: new Set(['logo.svg']) });
  assert.equal(r.action, 'keep');
  assert.deepEqual(r.names, []);
  assert.deepEqual(r.missing, ['images/my-photo.png']);
});

test('입력 목록을 바꾸지 않는다', () => {
  const refs = ['images/logo.svg'];
  planHeal({ refs });
  assert.deepEqual(refs, ['images/logo.svg']);
});
