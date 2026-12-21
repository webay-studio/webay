// 머리글 휴대폰 보정 (T-346)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixHeader, mergeMenuRow, freeze, isStaticable, isFold, dedupeLinks } from '../parts/header.js';

const text = (t, w, extra = {}) => ({ k: 'text', name: t, text: t, w, h: 21, sizingH: 'fixed', sizingV: 'hug', font: { size: 12.5, lh: 21.25, align: 'left' }, ...extra });
const frame = (name, w, h, layout, kids, extra = {}) => ({ k: 'frame', name, w, h, sizingH: 'hug', sizingV: 'hug', layout, kids, ...extra });
const row = (gap = 0, pad = [0, 0, 0, 0], align = { main: 'min', cross: 'min' }) => ({ mode: 'horizontal', gap, pad, align });
const col = (gap = 0, pad = [0, 0, 0, 0], align = { main: 'min', cross: 'min' }) => ({ mode: 'vertical', gap, pad, align });
const logo = () => frame('a-logo', 145, 44, row(13), [{ k: 'image', name: 'logo', w: 36, h: 36, sizingH: 'fixed', sizingV: 'fixed' }, text('새봄학원', 96, { sizingH: 'hug', h: 44 })]);
const menu = () => frame('주 메뉴', 1120, 41, row(0, [0, 44, 0, 44], { main: 'center', cross: 'min' }), ['홈', '학원 소개'].map((t) => text(t, 130, { h: 41 })));
const header = (kids) => frame('상단메뉴', 1440, 198, col(0, [0, 0, 1, 0], { main: 'min', cross: 'center' }), kids, { sizingH: 'fill' });

test('상단메뉴가 아닌 부품은 그대로 돌려준다', () => {
  const part = frame('히어로', 1440, 500, col(), [text('제목', 300)]);
  assert.equal(fixHeader(part), part);
});

test('장식 ☰ 단추(전체 메뉴…)를 빼면 올리기가 ☰ 서랍을 만든다 (메뉴가 펼쳐진 채 나오는 것 방지)', () => {
  const burger = frame('nx-burger', 40, 40, row(), [frame('전체 메뉴 열기', 40, 40, col(5), [{ k: 'rect', name: 'i', w: 24, h: 2 }])]);
  const main = frame('nx-row', 1240, 84, row(24, [22, 20, 22, 20], { main: 'center', cross: 'center' }), [logo(), menu(), burger], { sizingH: 'fixed' });
  const out = fixHeader(header([main]));
  const names = JSON.stringify(out);
  assert.ok(!names.includes('전체 메뉴'));
  assert.ok(names.includes('"주 메뉴"'));
  assert.equal(out.kids[0].kids.length, 2);
});

test('메뉴가 없으면(주 메뉴 없음) 장식 ☰ 는 건드리지 않는다', () => {
  const burger = frame('전체 메뉴 열기', 40, 40, col(5), [{ k: 'rect', name: 'i', w: 24, h: 2 }]);
  const out = fixHeader(header([frame('nx-row', 1240, 84, row(), [logo(), burger])]));
  assert.ok(JSON.stringify(out).includes('전체 메뉴 열기'));
});

test('로고 줄 + 메뉴만 있는 줄은 한 묶음(세로)이 되고, 메뉴 칸은 사슬의 여백·테두리를 합친다', () => {
  const logoRow = frame('nx-row', 1160, 100, row(0, [28, 508, 28, 508], { main: 'center', cross: 'center' }), [logo()]);
  const inner = frame('nx-row', 1160, 60, row(0, [10, 20, 10, 20], { main: 'center', cross: 'center' }), [menu()]);
  const line = frame('nx-line', 1440, 61, row(0, [1, 140, 0, 140], { main: 'center', cross: 'min' }), [inner], { sizingH: 'fill', stroke: '#E3E6EC' });
  const root = header([logoRow, line]);
  const out = mergeMenuRow(root);
  const group = out.kids[0];
  assert.equal(group.name, '머리글 줄');
  assert.equal(group.layout.mode, 'vertical');
  assert.deepEqual(group.kids.map((k) => k.name), ['nx-row', '주 메뉴']);
  const m = group.kids[1];
  assert.equal(m.sizingH, 'fill');
  assert.equal(m.stroke, '#E3E6EC');
  assert.deepEqual([m.layout.pad[0], m.layout.pad[2]], [11, 10]);
  assert.equal(m.layout.align.main, 'center', '가운데 맞춤은 그대로');
  assert.equal(root.kids.length, 2, '원본은 그대로');
  // 컴퓨터 높이는 같다: 100 + 61(= 1 + 10 + 41 + 10 − 1 줄 여백 합)
  assert.equal(group.h, 100 + 61);
});

test('메뉴 줄에 배경색이 있으면 합치지 않는다 (☰ 글자색이 로고 줄 바탕에서 안 보일 수 있다)', () => {
  const logoRow = frame('nx-row', 1160, 100, row(0, [28, 508, 28, 508]), [logo()]);
  const line = frame('q4-bar', 1440, 52, row(0, [0, 140, 0, 140], { main: 'center', cross: 'min' }), [menu()], { fill: '#1d2b53' });
  const root = header([logoRow, line]);
  assert.equal(mergeMenuRow(root), root);
});

test('로고 줄에 다른 칸(알약·링크)이 같이 있으면 합치지 않는다', () => {
  const logoRow = frame('nx-row', 1160, 92, row(325), [frame('q4-chip', 135, 35, row(), [text('전문', 107)]), logo()]);
  const line = frame('nx-line', 1440, 61, row(0, [1, 140, 0, 140], { main: 'center', cross: 'min' }), [menu()]);
  const root = header([logoRow, line]);
  assert.equal(mergeMenuRow(root), root);
});

test('freeze: 가로 칸의 자식을 잰 크기·정렬대로 x/y 에 놓고 레이아웃을 없앤다 (모양 없는 묶음 칸은 풀어 바로 놓는다)', () => {
  const tel = frame('nx-tel', 130, 21, row(0), [text('상담전화', 46, { h: 18 }), text('02-123-4567', 84)], { href: 'tel:02' });
  const small = frame('nx-small', 221, 21, row(16), [tel, text('카카오톡 상담', 75)]);
  const f = freeze(small);
  assert.equal(f.layout, null);
  assert.equal(f.sizingH, 'fixed');
  assert.deepEqual(f.kids.map((k) => [k.name, k.x, k.y]), [['상담전화', 0, 0], ['02-123-4567', 46, 0], ['카카오톡 상담', 146, 0]]);
  assert.deepEqual(f.kids[1].links, [{ start: 0, end: 11, href: 'tel:02' }], '칸의 링크는 풀린 글로');
  assert.equal(small.layout.mode, 'horizontal', '원본은 그대로');
});

test('freeze: 배경·테두리가 있는 안쪽 칸은 칸으로 남긴다', () => {
  const chip = frame('chip', 60, 30, row(0, [4, 8, 4, 8]), [text('블', 20)], { fill: '#eee' });
  const f = freeze(frame('s', 100, 30, row(10), [chip, text('인', 20)]));
  assert.equal(f.kids[0].name, 'chip');
  assert.equal(f.kids[0].layout, null);
  assert.deepEqual([f.kids[0].kids[0].x, f.kids[0].kids[0].y], [8, 4]);
});

test('freeze: 가운데 맞춤 칸은 가운데에 놓는다', () => {
  const chip = frame('q4-chip', 135, 35, row(0, [6, 14, 6, 14], { main: 'center', cross: 'center' }), [text('수학·국어', 107, { h: 23 })], { fill: '#E8EAEE' });
  const f = freeze(chip);
  assert.deepEqual([f.kids[0].x, f.kids[0].y], [14, 6]);
  assert.equal(f.fill, '#E8EAEE');
});

test('작은 묶음만 굳힌다: 큰 칸·로고·메뉴·여러 줄 글은 제외', () => {
  assert.equal(isStaticable(frame('a', 200, 30, row(), [text('가', 50)])), true);
  assert.equal(isStaticable(frame('a', 500, 30, row(), [text('가', 50)])), false);
  assert.equal(isStaticable(frame('a', 200, 30, row(), [logo()])), false);
  assert.equal(isStaticable(frame('a', 200, 60, col(), [text('가', 50, { h: 60 })])), false);
  assert.equal(isFold(menu()), true);
});

test('상단 띠(폭 360 초과 가로 줄)의 작은 묶음은 굳고, 컴퓨터 자리(칸 크기)는 그대로다', () => {
  const strip = frame('nx-row', 1160, 36, row(678, [7, 20, 8, 20], { main: 'center', cross: 'center' }), [
    frame('nx-small', 221, 21, row(), [text('월~금 14:00', 221)]),
    frame('nx-small', 221, 21, row(16), [frame('nx-tel', 130, 21, row(), [text('상담전화', 46), text('02-123-4567', 84)]), text('카카오톡 상담', 75)]),
  ], { sizingH: 'fixed' });
  const root = header([strip, frame('nx-row', 1160, 80, row(0, [21, 20, 21, 20], { main: 'center', cross: 'center' }), [logo(), menu()], { sizingH: 'fixed' })]);
  const out = fixHeader(root);
  const s = out.kids[0];
  assert.equal(s.layout.gap, 678, '띠 간격 그대로');
  assert.deepEqual(s.kids.map((k) => [k.w, k.h, k.layout]), [[221, 21, null], [221, 21, null]]);
  assert.equal(out.w, 1440);
  assert.equal(out.h, 198);
});

test('☰ 부모 줄(주 메뉴가 든 줄)의 직계 자식으로 굳은 칸이 오면 감싼다 (width:auto 로 0 폭이 되지 않게)', () => {
  const cta = frame('nx-cta', 98, 42, row(0, [13, 19, 14, 19], { main: 'center', cross: 'center' }), [text('상담 신청', 60)], { fill: '#fff' });
  const end = frame('nx-end', 150, 42, row(10), [cta, frame('전화', 42, 42, row(0, [12, 12, 12, 12]), [{ k: 'image', name: 'icon', w: 18, h: 18, sizingH: 'fixed', sizingV: 'fixed' }])]);
  const main = frame('nx-row', 1160, 76, row(24, [17, 20, 17, 20], { main: 'center', cross: 'center' }), [logo(), menu(), end], { sizingH: 'fixed' });
  const out = fixHeader(header([main]));
  const holder = out.kids[0];
  const wrap = holder.kids[2];
  assert.equal(wrap.name, '고정 줄');
  assert.equal(wrap.sizingH, 'hug');
  assert.equal(wrap.kids[0].layout, null);
  assert.equal(wrap.kids[0].w, 150);
  assert.ok(wrap.layout, '감싸개는 레이아웃 칸');
  // 로고·메뉴는 그대로
  assert.equal(holder.kids[0].name, 'a-logo');
  assert.equal(holder.kids[1].name, '주 메뉴');
});

test('이웃 칸 묶기: 폭 360 넘는 줄의 좁은 이웃끼리 한 묶음으로 (줄 수 줄이기)', () => {
  const band = frame('nx-small', 399, 22, row(16), [text('월~금 14:00~22:00', 209, { sizingH: 'hug', h: 22 }), frame('nx-tel', 89, 22, row(), [text('02-123-4567', 89, { h: 22 })]), text('카카오톡 상담', 69, { sizingH: 'hug', h: 22 })]);
  const root = header([band, frame('nx-row', 1160, 80, row(0, [21, 20, 21, 20]), [logo(), menu()], { sizingH: 'fixed' })]);
  const out = fixHeader(root);
  const b = out.kids[0];
  assert.equal(b.kids.length, 2);
  assert.equal(b.kids[0].layout, null);
  assert.equal(b.kids[0].w, 209 + 16 + 89);
  assert.equal(b.layout.gap, 16);
});

test('링크 칸 안의 겹친 링크(칸·사진·글)는 뺀다 (<a> 안의 <a> 로 칸이 쏟아지는 것 방지)', () => {
  const icon = { k: 'image', name: 'icon', w: 20, h: 20, sizingH: 'fixed', sizingV: 'fixed', href: 'tel:02' };
  const tile = frame('n5-qi', 78, 65, col(6), [frame('n5-qic', 44, 44, row(), [icon], { href: 'tel:02' }), text('전화 상담', 51, { links: [{ start: 0, end: 5, href: 'tel:02' }] })], { href: 'tel:02' });
  const out = dedupeLinks(tile);
  assert.equal(out.href, 'tel:02', '바깥 링크는 그대로');
  assert.equal(out.kids[0].href, null);
  assert.equal(out.kids[0].kids[0].href, null);
  assert.deepEqual(out.kids[1].links, []);
  assert.equal(tile.kids[0].href, 'tel:02', '원본은 그대로');
});

test('freeze: 왼쪽 글은 15% 여유를 두되 옆 칸 자리(x)는 그대로', () => {
  const small = frame('nx-end', 241, 33, row(22), [text('카카오톡 상담', 95, { sizingH: 'hug' }), frame('nx-tel', 124, 33, row(), [text('02-123-4567', 124, { h: 33, font: { size: 19.2, lh: 32.64, align: 'left' } })])]);
  const f = freeze(small);
  assert.equal(f.kids[1].x, 117);
  assert.equal(f.kids[1].w, Math.ceil(124 * 1.15));
  assert.equal(f.kids[1].noSlack, true);
});

test('장식 ☰ 를 뺀 가로 줄은 빠진 칸의 폭+간격을 그쪽 여백에 더해 남은 칸이 컴퓨터 자리에서 밀리지 않는다', () => {
  const burger = frame('n5-burger', 40, 40, row(), [frame('전체 메뉴 열기', 40, 40, col(5), [{ k: 'rect', name: 'i', w: 24, h: 2 }])]);
  const main = frame('n5-row', 1160, 92, row(953, [26, 20, 26, 20], { main: 'center', cross: 'center' }), [logo(), burger, menu()], { sizingH: 'fixed' });
  const out = fixHeader(header([main]));
  const r = out.kids[0];
  assert.deepEqual(r.kids.map((k) => k.name), ['a-logo', '주 메뉴']);
  const lead = frame('x', 1160, 92, row(10, [0, 20, 0, 20], { main: 'center', cross: 'center' }), [burger, logo(), menu()], { sizingH: 'fixed' });
  const out2 = fixHeader(header([lead]));
  assert.equal(out2.kids[0].layout.pad[3], 20 + 40 + 10, '앞에서 빠지면 왼쪽 여백');
  assert.equal(out.kids[0].layout.pad[1], 20 + 0, '가운데(중간)에서 빠지면 여백을 건드리지 않는다');
});
