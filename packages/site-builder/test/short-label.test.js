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
