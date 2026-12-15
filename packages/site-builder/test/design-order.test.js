// 디자인 목록 순서 검사 (T-256): 소개 화면(apps/web designs.data.ts)과 편집 화면(DESIGNS)이 같은 순서이고,
// 비슷한 카드가 연달아 붙지 않는지 본다. 어두움 목록은 썸네일 평균 밝기(130 미만)로 정한 값이다.
// 순서를 바꾸면 이 목록도 같이 손본다: 썸네일을 다시 찍은 뒤 밝기를 재서 DARK 를 고친다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DESIGNS, DESIGN_FILES } from '../editor/designs.js';

const DARK = new Set(['black', 'burgundy', 'c01', 'c06', 'c07', 'c08', 'c09', 'c11', 'c17', 'c19', 'c24', 'c26', 'c27', 'c30', 'c31', 'c33', 'c34', 'c36', 'c38', 'c42', 'c43', 'c45', 'orange']);

/** 대표색 → 색 계열 (무채색은 'neutral') */
function family(hex) {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx - mn;
  if (s < 22) return 'neutral';
  let h = mx === r ? ((g - b) / s) % 6 : mx === g ? (b - r) / s + 2 : (r - g) / s + 4;
  h = (h * 60 + 360) % 360;
  if (h < 20 || h >= 330) return 'red';
  if (h < 50) return 'orange';
  if (h < 70) return 'yellow';
  if (h < 170) return 'green';
  if (h < 250) return 'blue';
  return 'purple';
}

const ids = DESIGNS.map((d) => d.id);
const kinds = Object.fromEntries(await Promise.all(ids.map(async (id) => {
  const meta = JSON.parse(await readFile(new URL(`../samples/디자인/${id}/메타.json`, import.meta.url), 'utf8'));
  return [id, meta.종류];
})));

const web = await readFile(new URL('../../../apps/web/app/_area/designs.data.ts', import.meta.url), 'utf8');
const colorOf = Object.fromEntries([...web.matchAll(/\{"id":"([^"]+)".*?"color":"(#[0-9a-fA-F]{6})"/g)].map((m) => [m[1], m[2]]));

test('소개 화면(designs.data.ts)과 편집 화면(DESIGNS)의 순서·개수가 같다', async () => {
  const webIds = [...web.matchAll(/\{"id":"([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(webIds, ids, '두 목록의 순서가 달라요 (designs.data.ts 와 designs.js DESIGN_FILES 를 같이 맞추세요)');
  assert.deepEqual(DESIGN_FILES.filter((d) => d.등록).map((d) => d.id), ids);
});

test('어두운 카드가 3장 연속으로 붙지 않는다', () => {
  for (let i = 2; i < ids.length; i++) {
    const run = [ids[i - 2], ids[i - 1], ids[i]].every((id) => DARK.has(id));
    assert.ok(!run, `${i + 1}번째부터 어두운 카드 3장 연속: ${ids.slice(i - 2, i + 1).join(', ')}`);
  }
});

test('같은 종류(메타.json 종류)는 3칸 안에 두 번 나오지 않는다', () => {
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j <= Math.min(i + 2, ids.length - 1); j++) {
      assert.notEqual(kinds[ids[i]], kinds[ids[j]], `${ids[i]}·${ids[j]} 같은 종류(${kinds[ids[i]]})가 가까이 있어요`);
    }
  }
});

test('같은 색 계열(무채색 제외)이 3장 연속으로 붙지 않는다', () => {
  const fam = Object.fromEntries(ids.map((id) => [id, family(colorOf[id])]));
  for (let i = 2; i < ids.length; i++) {
    const [a, b, c] = [fam[ids[i - 2]], fam[ids[i - 1]], fam[ids[i]]];
    assert.ok(!(a === b && b === c && a !== 'neutral'), `${ids[i]} 앞 세 장이 같은 색 계열(${a})`);
  }
});
