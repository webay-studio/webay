// T-147: 디자인 줄 묶음 칩 · 개수 문구 · 보이는 것만 미리보기
import test from 'node:test';
import assert from 'node:assert/strict';
import { DESIGNS } from '../editor/designs.js';
import { designGroups, groupChips, HERO_KINDS, COLORS } from '../editor/design-groups.js';
import { designHeadline, designMatches } from '../editor/public/data.js';
import { createEditorServer } from '../editor/server.js';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('모든 등록 디자인은 첫 화면 종류·색 계열 묶음이 하나씩 있다', () => {
  for (const d of DESIGNS) {
    const g = designGroups(d);
    assert.ok(HERO_KINDS.includes(g.첫화면), `${d.id} 첫화면 ${g.첫화면}`);
    assert.ok(COLORS.includes(g.색), `${d.id} 색 ${g.색}`);
  }
  assert.equal(designGroups(DESIGNS.find((d) => d.id === 'burgundy')).첫화면, '배너 없이');
  assert.equal(designGroups(DESIGNS.find((d) => d.id === 'black')).색, '보라·분홍');
  assert.equal(designGroups(DESIGNS.find((d) => d.id === 'charcoal')).색, '검정·회색');
  assert.equal(designGroups(DESIGNS.find((d) => d.id === 'navy')).색, '파랑·남색');
  assert.equal(designGroups({ id: 'x', 스타일: {}, 모양: {} }).첫화면, '배너 없이');
});

test('칩 숫자 합 = 등록 디자인 수 (축마다), 0개 칩은 없다', () => {
  const chips = groupChips(DESIGNS);
  for (const axis of ['첫 화면', '색']) assert.equal(chips.filter((c) => c.축 === axis).reduce((a, c) => a + c.수, 0), DESIGNS.length);
  assert.ok(chips.every((c) => c.수 > 0));
});

test('머리 문구와 칩 거르기', () => {
  assert.equal(designHeadline({ count: 59, researchSites: 419 }), '학원 400여 곳 조사로 만든 디자인 59가지 · 모두 무료');
  const d = { 묶음: { 첫화면: '사진 크게', 색: '초록·청록' } };
  assert.ok(designMatches(d, null));
  assert.ok(designMatches(d, { 축: '첫 화면', 이름: '사진 크게' }));
  assert.ok(designMatches(d, { 축: '색', 이름: '초록·청록' }));
  assert.ok(!designMatches(d, { 축: '색', 이름: '파랑·남색' }));
});

test('디자인 API: 개수·칩·묶음을 주고, ids 로 고른 미리보기만 그린다', async () => {
  const server = createEditorServer(await mkdtemp(join(tmpdir(), 'sb-dg-')));
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const list = await (await fetch(base + '/api/designs')).json();
    assert.equal(list.count, DESIGNS.length);
    assert.equal(list.researchSites, 419);
    assert.ok(list.designs.every((d) => d.묶음?.첫화면 && d.묶음?.색));
    assert.ok(list.chips.length >= 2);
    const st = await (await fetch(base + '/api/state')).json();
    const pv = await (await fetch(base + '/api/design-previews', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ site: st.site, academy: st.academy, ids: ['sky', 'nope', 'navy'] }) })).json();
    assert.deepEqual(pv.ids, ['sky', 'navy']);
    assert.equal(pv.docs.length, 2);
    assert.ok(pv.docs[0].toLowerCase().includes(DESIGNS.find((d) => d.id === 'sky').스타일.대표색.toLowerCase()));
  } finally { server.close(); }
});
