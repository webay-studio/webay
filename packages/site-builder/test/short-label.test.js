// 짧은 글 칸 보정: 좁은 칸에 눌린 짧은 한 줄 글만 글 폭으로 넓힌다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shortLabelNeedsHug } from '../parts/insert.js';

test('좁은 칸의 짧은 버튼 글은 넓힌다', () => {
  assert.equal(shortLabelNeedsHug({ text: '무료 상담 신청', w: 69, font: { size: 16 } }), true);
});
test('칸에 여유 있는 글은 그대로 둔다', () => {
  assert.equal(shortLabelNeedsHug({ text: '무료 상담', w: 300, font: { size: 16 } }), false);
});
test('여러 줄 문단과 긴 글은 칸 폭을 지킨다', () => {
  assert.equal(shortLabelNeedsHug({ text: '학년과 수준에 맞춘 과정으로 꾸준히 성장합니다.', w: 200, font: { size: 16 } }), false);
  assert.equal(shortLabelNeedsHug({ text: '첫 줄\n둘째 줄', w: 40, font: { size: 16 } }), false);
});

// T-339: 칸을 채우는(fill) 짧은 글은 칸이 글 폭과 거의 같을 때도 한 줄로 고정한다
test('fill 짧은 글: 칸이 글 폭과 거의 같으면 한 줄로 (03·92%·전화 번호)', () => {
  assert.equal(shortLabelNeedsHug({ text: '03', w: 15, sizingH: 'fill', font: { size: 12 } }), true);
  assert.equal(shortLabelNeedsHug({ text: '고2~고3', w: 47, sizingH: 'fill', font: { size: 12.8 } }), true);
  assert.equal(shortLabelNeedsHug({ text: '전화 02-123-4567', w: 136, sizingH: 'fill', font: { size: 16 } }), true);
  assert.equal(shortLabelNeedsHug({ text: '92%', w: 57, sizingH: 'fill', font: { size: 26, align: 'center' } }), true);
});
test('fill 짧은 글: 칸에 여유가 크면 그대로 (가운데 맞춤 제목)', () => {
  assert.equal(shortLabelNeedsHug({ text: '학원 소개', w: 300, sizingH: 'fill', font: { size: 16, align: 'center' } }), false);
});
test('고정(fixed) 폭 글은 글 폭에 가까워도 그대로 둔다 (머리글 메뉴 칸)', () => {
  assert.equal(shortLabelNeedsHug({ text: '학원 소개', w: 80, sizingH: 'fixed', font: { size: 16 } }), false);
});

// T-345: 바닥글 '전화 상담 02-123-4567' 버튼 글(15자)이 14자 한도에 걸려 칸에 갇혀 꺾였다
test('fill 한 줄 버튼 글 15~16자: 칸이 글 폭과 거의 같으면 한 줄로 (전화 상담 02-123-4567)', () => {
  assert.equal(shortLabelNeedsHug({ text: '전화 상담 02-123-4567', w: 150, h: 17, sizingH: 'fill', font: { size: 14.4 } }), true);
});
test('fill 15자 넘는 글·두 줄 글·넓은 글은 칸 폭을 지킨다', () => {
  assert.equal(shortLabelNeedsHug({ text: '전화 상담 02-123-4567 (평일 오후)', w: 250, h: 17, sizingH: 'fill', font: { size: 14.4 } }), false);
  assert.equal(shortLabelNeedsHug({ text: '전화 상담 02-123-4567', w: 150, h: 40, sizingH: 'fill', font: { size: 14.4 } }), false);
  assert.equal(shortLabelNeedsHug({ text: '전화 상담 02-123-4567', w: 150, h: 17, sizingH: 'fixed', font: { size: 14.4 } }), false);
  assert.equal(shortLabelNeedsHug({ text: '가나다라마바사아자차카타파하하', w: 300, h: 40, sizingH: 'fill', font: { size: 32 } }), false);
});
