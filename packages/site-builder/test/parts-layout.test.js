// 부품 변환기(parts/) 테스트: 배치 → auto layout 추정, 명령 조립, 디자인 59개 부품 파일 검사.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sectionPart } from '../parts/layout.js';
import { insertPart, countPart } from '../parts/insert.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const PARTS_DIR = join(HERE, '../../../apps/web/public/builder/parts');

const box = (x, y, w, h, extra = {}) => ({ x, y, w, h, ...extra });
const text = (x, y, w, h, t = '글') => ({ k: 'text', name: t, rect: box(x, y, w, h), text: t, font: { size: 16, weight: 400, color: '#111111', lh: 24, ls: 0, align: 'left' }, links: [] });

test('세로로 쌓인 칸은 세로 auto layout, 간격·여백을 잰다', () => {
  const root = { k: 'frame', name: 's', rect: box(0, 0, 1440, 300), kids: [text(100, 40, 300, 24), text(100, 80, 300, 24)] };
  const part = sectionPart(root, '테스트', { width: 1440 });
  assert.equal(part.layout.mode, 'vertical');
  assert.equal(part.layout.gap, 16);
  assert.deepEqual(part.layout.pad, [40, 1040, 196, 100]);
  assert.equal(part.sizingH, 'fill');
  assert.equal(part.sizingV, 'hug');
  assert.equal(part.kids.length, 2);
  assert.equal(part.kids[0].sizingV, 'hug');
});

test('한 줄에 나란한 칸은 가로 auto layout', () => {
  const root = { k: 'frame', name: 'row', rect: box(0, 0, 600, 100), kids: [
    { k: 'rect', name: 'a', rect: box(0, 0, 200, 100), fill: '#FF0000' },
    { k: 'rect', name: 'b', rect: box(240, 0, 200, 100), fill: '#00FF00' },
  ] };
  const part = sectionPart(root, '줄', { width: 600 });
  assert.equal(part.layout.mode, 'horizontal');
  assert.equal(part.layout.gap, 40);
});

test('줄이 여럿이고 칸도 여럿이면 세로 안에 가로 줄', () => {
  const root = { k: 'frame', name: 'grid', rect: box(0, 0, 600, 300), kids: [
    { k: 'rect', name: 'a', rect: box(0, 0, 200, 100) },
    { k: 'rect', name: 'b', rect: box(240, 0, 200, 100) },
    { k: 'rect', name: 'c', rect: box(0, 140, 440, 100) },
  ] };
  const part = sectionPart(root, '격자', { width: 600 });
  assert.equal(part.layout.mode, 'vertical');
  assert.equal(part.kids[0].layout.mode, 'horizontal');
  assert.equal(part.kids[1].k, 'rect');
});

test('세로 칸 안에서 떨어진 묶음 칸(머리글 로고)은 여백 줄로 감싸 원본 x 에 고정한다', () => {
  // mint 머리글: 세로 칸 가운데에 놓인 로고 묶음 (원본 x 662). 가운데 맞춤에 맡기면 올릴 때 48px 밀렸다.
  const logo = { k: 'frame', name: 'a-logo', rect: box(662, 12, 115, 36), kids: [
    { k: 'image', name: 'logo', rect: box(662, 12, 36, 36), src: 'images/logo.png' },
    text(708, 12, 70, 33, '새봄학원'),
  ] };
  const row = { k: 'frame', name: 'row', rect: box(450, 60, 541, 27), kids: [text(450, 60, 40, 27, '홈'), text(500, 60, 80, 27, '학원')] };
  const root = { k: 'frame', name: 'nav', rect: box(450, 12, 540, 75), kids: [logo, row] };
  const part = sectionPart(root, '머리글', { width: 540, header: true });
  assert.equal(part.layout.mode, 'vertical');
  const wrap = part.kids[0];
  assert.equal(wrap.name, '줄');
  assert.equal(wrap.layout.mode, 'horizontal');
  // 여백 대신 줄 가운데 맞춤: 로고는 줄 폭 가운데(원본 x 662 근처)에 놓인다
  assert.equal(wrap.layout.pad[1], 0);
  assert.equal(wrap.layout.pad[3], 0);
  assert.equal(wrap.layout.align.main, 'center');
  assert.equal(wrap.kids[0].name, 'a-logo');
  assert.equal(wrap.kids[0].sizingH, 'hug');
});

test('가로 한 줄 머리글은 좌우 여백을 두지 않고 안쪽 줄이 여백을 가진다 (휴대폰에서 로고 이중 여백 방지)', () => {
  // 데스크톱 상단메뉴: 바깥 좌우 140 여백, 안쪽 줄(nav-in)은 가운데
  const navIn = { k: 'frame', name: 'nav-in', rect: box(140, 16, 1160, 72), kids: [
    text(160, 30, 100, 30, '새봄학원'),
    text(1000, 30, 100, 30, '소개'),
  ] };
  const root = { k: 'frame', name: '상단메뉴', rect: box(0, 0, 1440, 104), kids: [navIn] };
  const part = sectionPart(root, '상단메뉴', { width: 1440, header: true });
  assert.equal(part.layout.mode, 'horizontal');
  assert.equal(part.layout.pad[1], 0);
  assert.equal(part.layout.pad[3], 0);
  assert.equal(part.layout.align.main, 'center');
});

test('서로 겹치는 칸은 절대 배치(layout 없음, x·y 유지)', () => {
  const root = { k: 'frame', name: 'over', rect: box(0, 0, 400, 400), kids: [
    { k: 'image', name: 'bg', rect: box(0, 0, 400, 400), src: 'images/a.jpg' },
    { k: 'text', name: 't', rect: box(40, 40, 200, 30), text: '위', font: {}, links: [] },
  ] };
  const part = sectionPart(root, '겹침', { width: 400 });
  assert.ok(!part.layout);
  assert.equal(part.kids[1].x, 40);
  assert.equal(part.kids[1].y, 40);
});

test('글 링크와 칸 링크를 부품에 남긴다', () => {
  const t = { ...text(0, 0, 100, 20, '상담'), links: [{ start: 0, end: 2, href: 'https://example.com/a' }] };
  const btn = { k: 'frame', name: 'btn', rect: box(0, 40, 120, 40), fill: '#3557C9', href: 'https://example.com/b', kids: [text(0, 40, 120, 20, '버튼')] };
  const part = sectionPart({ k: 'frame', name: 's', rect: box(0, 0, 200, 100), kids: [t, btn] }, '링크', { width: 200 });
  const c = countPart(part);
  assert.equal(c.texts, 2);
  assert.equal(c.links, 2);
});

test('insertPart: 명령 순서와 실패 기록 (가짜 figcraft)', async () => {
  const calls = [];
  let n = 0;
  const exec = async (cmd, params) => {
    calls.push(cmd);
    if (cmd === 'text.style') throw new Error('nope');
    return { id: ++n, ...params };
  };
  const part = sectionPart({ k: 'frame', name: 's', rect: box(0, 0, 300, 100), fill: '#FFFFFF', kids: [
    { ...text(0, 0, 100, 20, '안녕'), links: [{ start: 0, end: 2, href: 'https://example.com' }] },
    { k: 'rect', name: 'r', rect: box(0, 30, 100, 40), href: 'https://example.com/x' },
  ] }, '섹션', { width: 300 });
  const { stats, failures } = await insertPart(exec, part, { parent: 99 });
  assert.equal(calls[0], 'frame.create');
  assert.ok(calls.includes('text.create') && calls.includes('shape.rectangle') && calls.includes('proto.interaction.add'));
  assert.equal(stats.frames, 1);
  assert.equal(stats.texts, 1);
  assert.equal(stats.rects, 1);
  assert.equal(stats.links, 1);
  assert.equal(failures.length, 1);
  assert.equal(failures[0].cmd, 'text.style');
});

test('디자인 부품 파일: 59개 디자인이 있고 섹션마다 부품 트리가 있다', (t) => {
  if (!existsSync(join(PARTS_DIR, 'index.json'))) return t.skip('부품 파일을 아직 만들지 않음');
  const index = JSON.parse(readFileSync(join(PARTS_DIR, 'index.json'), 'utf8'));
  assert.equal(index.length, 59);
  for (const d of index.slice(0, 59)) {
    const part = JSON.parse(readFileSync(join(PARTS_DIR, `${d.id}.json`), 'utf8'));
    assert.ok(part.sections.length >= 1, d.id);
    for (const s of part.sections) {
      assert.equal(s.root.k, 'frame', `${d.id} ${s.type}`);
      assert.equal(s.root.w, 1440);
    }
  }
});
