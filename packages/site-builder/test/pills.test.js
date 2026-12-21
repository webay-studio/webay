// 알약·뱃지·버튼 보정 (T-339)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixPills, isChip, staticChip, dropRightSpace } from '../parts/pills.js';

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

test('사진 위 절대 배치 뱃지(왼쪽에 여유 있음)는 글 폭에 맞춰 늘고 준다', () => {
  const fig = { k: 'frame', name: 'figure', w: 670, h: 407, sizingH: 'fixed', layout: null, kids: [{ ...chip('1 / 5', { w: 46, h: 25, x: 40, y: 10 }) }] };
  const out = fixPills({ k: 'frame', name: 'root', w: 700, h: 500, layout: { mode: 'vertical', gap: 0, pad: [0, 0, 0, 0] }, kids: [fig] });
  const c = out.kids[0].kids[0];
  assert.equal(c.sizingH, 'hug');
  assert.equal(c.kids[0].sizingH, 'hug');
  assert.equal(c.x, 40);
});

test('오른쪽 끝에 붙은 뱃지는 오른쪽 맞춤 줄 + 레이아웃 없는 고정 알약으로 (폰에서 글 안 갈림)', () => {
  const fig = { k: 'frame', name: 'figure', w: 670, h: 407, sizingH: 'fixed', layout: null, kids: [{ ...chip('1 / 5', { w: 46, h: 25, x: 612, y: 12, layout: { mode: 'horizontal', gap: 0, pad: [2, 10, 2, 10], align: { main: 'center', cross: 'center' } } }) }] };
  const out = fixPills({ k: 'frame', name: 'root', w: 700, h: 500, layout: { mode: 'vertical', gap: 0, pad: [0, 0, 0, 0] }, kids: [fig] });
  const row = out.kids[0].kids[0];
  assert.equal(row.name, '뱃지 줄');
  assert.equal(row.y, 12);
  assert.equal(row.layout.pad[1], 12);
  assert.equal(row.layout.align.main, 'max');
  const c = row.kids[0];
  assert.equal(c.layout, null);
  assert.equal(c.w, 46);
  assert.equal(c.kids[0].w, 46);
  assert.equal(c.kids[0].font.align, 'center');
});

test('머리글 메뉴(fold-…) 안은 건드리지 않는다', () => {
  const dots = { k: 'frame', name: 'fold-x', w: 102, h: 42, sizingH: 'fixed', layout: { mode: 'horizontal', gap: 0, pad: [0, 0, 0, 0] }, kids: [chip('블'), chip('인'), chip('카')] };
  const out = fixPills({ k: 'frame', name: 'root', w: 500, h: 50, layout: { mode: 'vertical', gap: 0, pad: [0, 0, 0, 0] }, kids: [dots] });
  assert.equal(out.kids[0], dots);
});

test('staticChip: 세로로 쌓인 두 줄 글은 위에서부터 차례로 놓는다', () => {
  const memo = { k: 'frame', name: 'memo', w: 132, h: 77, layout: { mode: 'vertical', gap: 2, pad: [15, 19, 15, 19] }, kids: [text('수업 방식', { w: 94, h: 26 }), text('소수 정원', { w: 80, h: 22 })] };
  const out = staticChip(memo);
  assert.equal(out.layout, null);
  assert.deepEqual(out.kids.map((k) => [k.x, k.y]), [[19, 15], [19, 43]]);
});

test('가로 줄 안의 색 있는 작은 알약은 고정 칸으로 (폰에서 줄 폭 100% 로 늘지 않게)', () => {
  const play = chip('영상 보기', { w: 84, h: 36, fill: '#fff', layout: { mode: 'horizontal', gap: 0, pad: [6, 12, 6, 12], align: { main: 'center', cross: 'center' } } });
  const rect = { k: 'rect', name: 'i', w: 56, h: 56, sizingH: 'fixed' };
  const row = { k: 'frame', name: 'bx-play', w: 152, h: 56, sizingH: 'fixed', layout: { mode: 'horizontal', gap: 12, pad: [0, 0, 0, 0] }, kids: [rect, play] };
  const out = fixPills({ k: 'frame', name: 'root', w: 700, h: 500, layout: { mode: 'vertical', gap: 0, pad: [0, 0, 0, 0] }, kids: [row] });
  const c = out.kids[0].kids[1];
  assert.equal(c.layout, null);
  assert.equal(c.w, 84);
  assert.equal(c.kids[0].font.align, 'center');
});

test('줄 오른쪽에 큰 빈 여백이 있는 가로 칸은 그 여백을 없앤다 (instagram.com 낱글자 꺾임)', () => {
  const sns = { k: 'frame', name: 'cb-sns', w: 802, h: 23, sizingH: 'fill', layout: { mode: 'horizontal', gap: 0, pad: [0, 645, 0, 0] }, kids: [text('블로그', { sizingH: 'fixed', w: 55 }), text('instagram.com', { sizingH: 'fixed', w: 102 })] };
  assert.equal(dropRightSpace(sns).layout.pad[1], 0);
  assert.equal(sns.layout.pad[1], 645, '원본은 그대로');
});
test('여백이 작거나 가운데 맞춤 글을 채우는 칸은 그대로', () => {
  const small = { k: 'frame', name: 'r', w: 300, h: 20, sizingH: 'fill', layout: { mode: 'horizontal', gap: 0, pad: [0, 20, 0, 0] }, kids: [text('a')] };
  assert.equal(dropRightSpace(small), small);
  const centered = { k: 'frame', name: 'r', w: 300, h: 20, sizingH: 'fill', layout: { mode: 'horizontal', gap: 0, pad: [0, 200, 0, 0] }, kids: [text('가운데', { font: { size: 14, align: 'center' } })] };
  assert.equal(dropRightSpace(centered), centered);
});

// T-345: 바닥글 정보줄 (상호·주소·전화·운영시간) — 글마다 6% 여유를 두면 줄 폭을 넘겨 운영시간이 꺾인다
import { absorbTextSlack, slackWidth } from '../parts/pills.js';
const cell = (t, w) => ({ k: 'text', name: t, text: t, w, h: 24, sizingH: 'fixed', font: { size: 14.4 } });
const infoRow = (padR, kids) => ({ k: 'frame', name: 'cb-info', w: 860, h: 24, sizingH: 'fill', layout: { mode: 'horizontal', gap: 0, pad: [0, padR, 0, 0], align: { main: 'min', cross: 'min' } }, kids });

test('정보줄: 오른쪽 여백을 비워 6% 여유가 줄 폭 안에 들게 한다', () => {
  const kids = [cell('상호 새봄학원', 100), cell('주소 서울시 가나구 다라로 12, 3층', 222), cell('전화 02-123-4567', 130), cell('운영시간 월~금 14:00~22:00 / 토 10:00~18:00', 287)];
  const row = infoRow(121, kids);
  const out = fixPills({ k: 'frame', name: 'root', w: 1240, h: 60, layout: { mode: 'vertical', gap: 0, pad: [0, 0, 0, 0] }, kids: [row] }).kids[0];
  assert.equal(out.layout.pad[1], 0);
  assert.deepEqual(out.kids.map((k) => k.sizingH), ['fixed', 'fixed', 'fixed', 'fixed']);
  assert.equal(row.layout.pad[1], 121, '원본 트리는 바꾸지 않는다');
});

test('정보줄: 그래도 줄 폭이 모자라면 마지막 글을 줄바꿈 없는 한 줄(hug)로 둔다', () => {
  const kids = [cell('상호 새봄학원', 100), cell('주소 서울시 가나구 다라로 12, 3층', 222), cell('전화 02-123-4567', 130), cell('운영시간 월~금 14:00~22:00 / 토 10:00~18:00', 287)];
  const row = { ...infoRow(8, kids), w: 760 };
  const out = absorbTextSlack(row);
  assert.deepEqual(out.kids.map((k) => k.sizingH), ['fixed', 'fixed', 'fixed', 'hug']);
  assert.equal(out.layout.pad[1], 0);
});

test('정보줄: 가운데 맞춤 줄은 양쪽 여백을 비운다 (c48)', () => {
  const kids = [cell('가', 100), cell('나', 100)];
  const mid = infoRow(50, kids); mid.layout.align.main = 'center'; mid.layout.pad = [0, 50, 0, 50];
  assert.deepEqual(absorbTextSlack(mid).layout.pad, [0, 0, 0, 0]);
});

test('정보줄: 오른쪽 여백이 없는 줄·글 아닌 칸이 섞인 줄은 그대로', () => {
  const kids = [cell('가', 100), cell('나', 100)];
  assert.equal(absorbTextSlack(infoRow(0, kids)).kids, kids);
  const mixed = infoRow(50, [...kids, { k: 'rect', w: 10, h: 10 }]);
  assert.equal(absorbTextSlack(mixed).layout.pad[1], 50);
});
