// 알약·뱃지·버튼 보정 (T-339)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixPills, isChip } from '../parts/pills.js';

const text = (t, extra = {}) => ({ k: 'text', name: t, text: t, w: 12, h: 24, sizingH: 'fill', font: { size: 14.4 }, ...extra });
const chip = (t, extra = {}) => ({ k: 'frame', name: t, w: 34, h: 34, sizingH: 'fixed', layout: { mode: 'horizontal', gap: 0, pad: [5, 11, 5, 11] }, kids: [text(t)], ...extra });

test('짧은 글만 있는 칸은 알약이다. 긴 글·사진이 있으면 아니다', () => {
  assert.equal(isChip(chip('블')), true);
  assert.equal(isChip({ ...chip('블'), kids: [text('이 글은 아주 길어서 문단에 가까운 설명 문장입니다')] }), false);
  assert.equal(isChip({ ...chip('블'), kids: [{ k: 'image', w: 10, h: 10 }] }), false);
});

test('같은 폭 알약이 줄을 꽉 채우면 줄을 나눠 갖는다 (폰에서 한 줄씩 쌓임 방지)', () => {
  const dots = { k: 'frame', name: 'dots', w: 122, h: 42, sizingH: 'fixed', layout: { mode: 'horizontal', gap: 0, pad: [4, 10, 4, 10] }, kids: [chip('블'), chip('인'), chip('카')] };
  const out = fixPills({ k: 'frame', name: 'root', w: 500, h: 50, layout: { mode: 'vertical', gap: 0, pad: [0, 0, 0, 0] }, kids: [dots] });
  assert.deepEqual(out.kids[0].kids.map((k) => k.sizingH), ['fill', 'fill', 'fill']);
  assert.equal(dots.kids[0].sizingH, 'fixed', '원본 트리는 바꾸지 않는다');
});

test('줄에 여유가 크면 알약 폭은 그대로', () => {
  const row = { k: 'frame', name: 'tags', w: 233, h: 24, sizingH: 'fill', layout: { mode: 'horizontal', gap: 8, pad: [0, 0, 0, 0] }, kids: [chip('고1~고2', { w: 64 }), chip('고2~고3', { w: 67 })] };
  const out = fixPills({ k: 'frame', name: 'root', w: 500, h: 50, layout: { mode: 'vertical', gap: 0, pad: [0, 0, 0, 0] }, kids: [row] });
  assert.deepEqual(out.kids[0].kids.map((k) => k.sizingH), ['fixed', 'fixed']);
});

test('사진 위 절대 배치 뱃지는 글 폭에 맞춰 늘고 준다', () => {
  const fig = { k: 'frame', name: 'figure', w: 670, h: 407, sizingH: 'fixed', layout: null, kids: [{ ...chip('1 / 5', { w: 46, h: 25, x: 600, y: 10 }) }] };
  const out = fixPills({ k: 'frame', name: 'root', w: 700, h: 500, layout: { mode: 'vertical', gap: 0, pad: [0, 0, 0, 0] }, kids: [fig] });
  const c = out.kids[0].kids[0];
  assert.equal(c.sizingH, 'hug');
  assert.equal(c.kids[0].sizingH, 'hug');
  assert.equal(c.x, 600);
});

test('머리글 메뉴(fold-…) 안은 건드리지 않는다', () => {
  const dots = { k: 'frame', name: 'fold-x', w: 102, h: 42, sizingH: 'fixed', layout: { mode: 'horizontal', gap: 0, pad: [0, 0, 0, 0] }, kids: [chip('블'), chip('인'), chip('카')] };
  const out = fixPills({ k: 'frame', name: 'root', w: 500, h: 50, layout: { mode: 'vertical', gap: 0, pad: [0, 0, 0, 0] }, kids: [dots] });
  assert.equal(out.kids[0], dots);
});
