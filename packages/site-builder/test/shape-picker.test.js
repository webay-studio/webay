// T-116: 모양 바꾸기 창 — 묶음 · 정렬 · 빠른 넘기기 · '수많은 모양 무료' 문구의 실제 숫자
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildSchema, createEditorServer } from '../editor/server.js';
import { SHAPE_GROUPS, shapeGroup } from '../editor/shape-groups.js';
import { REGISTRY } from '../src/blocks/index.js';
import { shapeTabs, sortShapes, neighborShape, groupOf, NO_GROUP, freeShapesLine } from '../editor/public/data.js';

test('스키마: 영역 블록의 모든 모양에 묶음이 붙는다 (정의의 묶음이 표보다 우선)', () => {
  const s = buildSchema();
  for (const b of s.blocks.filter((x) => x.kind === 'section')) {
    const def = REGISTRY.get(b.type);
    for (const v of b.variants) {
      assert.ok(v.묶음, `${b.type} ${v.id}. ${v.name} 에 묶음이 없어요 (editor/shape-groups.js 에 붙여 주세요)`);
      const own = def.variants.find((x) => x.id === v.id).묶음;
      if (own) assert.equal(v.묶음, own);
    }
  }
});

test('묶음 표: 없는 블록·모양 번호를 가리키지 않는다', () => {
  for (const [type, map] of Object.entries(SHAPE_GROUPS)) {
    const def = REGISTRY.get(type); assert.ok(def, `${type} 블록이 없어요`);
    for (const id of Object.keys(map)) assert.ok(def.variants.some((v) => v.id === Number(id)), `${type} 모양 ${id} 가 없어요`);
  }
  assert.equal(shapeGroup('푸터', { id: 1 }), '어두운 바탕');
  assert.equal(shapeGroup('푸터', { id: 1, 묶음: '직접' }), '직접');
  assert.equal(shapeGroup('제목', { id: 1 }), undefined);
});

test('모양 수: 서버가 영역 블록의 모양을 실제로 세어 넘긴다', async () => {
  const s = buildSchema();
  const real = [...REGISTRY.values()].filter((b) => b.kind === 'section').reduce((n, b) => n + b.variants.length, 0);
  assert.equal(s.shapeCount, real);
  assert.ok(s.shapeCount > 300);
  assert.equal(s.researchSites, 419);
  assert.equal(freeShapesLine(s), `학원 419곳을 분석한 ${real.toLocaleString('ko-KR')}가지 모양`);
  // 화면 코드에 숫자를 박아 넣지 않는다
  const app = await readFile('editor/public/app.js', 'utf8');
  assert.doesNotMatch(app, new RegExp(`${real}가지|419곳`));
  // /api/schema 로도 나간다
  const server = createEditorServer('/tmp/sb-shape-picker-none');
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  try {
    const r = await (await fetch(`http://127.0.0.1:${server.address().port}/api/schema`)).json();
    assert.equal(r.shapeCount, real);
    assert.ok(r.blocks.find((b) => b.type === '푸터').variants.every((v) => v.묶음));
  } finally { server.close(); }
});

const V = [
  { id: 1, name: 'a', 묶음: '카드' }, { id: 2, name: 'b', 묶음: '목록', usage: 3 }, { id: 3, name: 'c', 묶음: '카드', usage: 9 },
  { id: 4, name: 'd', 묶음: '카드', usage: 1 }, { id: 5, name: 'e' },
];

test('묶음 탭: 전체 + 묶음별 개수(많은 순), 묶음 없는 건 맨 뒤 기본 모양', () => {
  assert.deepEqual(shapeTabs(V), [{ name: '전체', count: 5 }, { name: '카드', count: 3 }, { name: '목록', count: 1 }, { name: NO_GROUP, count: 1 }]);
  assert.deepEqual(shapeTabs([{ id: 1 }, { id: 2 }]), [{ name: '전체', count: 2 }], '묶음이 하나뿐이면 탭은 전체만');
  assert.equal(groupOf(V[4]), NO_GROUP);
});

test('정렬: 많이 쓰는 순(usage 없는 건 뒤) / 번호 순', () => {
  assert.deepEqual(sortShapes(V).map((v) => v.id), [3, 2, 4, 1, 5]);
  assert.deepEqual(sortShapes([...V].reverse(), 'id').map((v) => v.id), [1, 2, 3, 4, 5]);
});

test('빠른 넘기기: 같은 묶음 안에서 많이 쓰는 순으로 돌고 끝에서 처음으로', () => {
  // 카드 묶음 순서: 3(9곳) → 4(1곳) → 1
  assert.equal(neighborShape(V, 3, 1), 4);
  assert.equal(neighborShape(V, 4, 1), 1);
  assert.equal(neighborShape(V, 1, 1), 3);
  assert.equal(neighborShape(V, 3, -1), 1);
  assert.equal(neighborShape(V, 2, 1), null, '묶음에 하나뿐이면 넘길 곳이 없다');
  // 실제 블록: 넘긴 모양은 언제나 같은 묶음
  const b = buildSchema().blocks.find((x) => x.type === '메인배너');
  for (const v of b.variants) {
    const n = neighborShape(b.variants, v.id, 1);
    if (n != null) assert.equal(groupOf(b.variants.find((x) => x.id === n)), groupOf(v));
  }
});

test('조사 N곳 표시 · 모양 1,200개에서도 묶음·정렬·넘기기가 빠르다', async () => {
  const { surveyLabel } = await import('../editor/public/data.js');
  assert.equal(surveyLabel({ usage: 1234 }), '조사 1,234곳');
  assert.equal(surveyLabel({}), '');
  const many = Array.from({ length: 1200 }, (_, k) => ({ id: k + 1, name: `m${k}`, ...(k % 9 ? { 묶음: `묶음${k % 7}` } : {}), ...(k % 3 ? { usage: (k * 37) % 150 } : {}) }));
  const t = performance.now();
  const tabs = shapeTabs(many);
  for (let k = 0; k < 20; k++) { sortShapes(many); sortShapes(many, 'id'); neighborShape(many, 500 + k, 1); }
  const ms = performance.now() - t;
  assert.equal(tabs[0].count, 1200);
  assert.equal(tabs.at(-1).name, NO_GROUP);
  assert.equal(tabs.slice(1).reduce((n, x) => n + x.count, 0), 1200);
  assert.ok(ms < 300, `${ms}ms`);
});
