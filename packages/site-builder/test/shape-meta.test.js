// T-141: 모양 출처 기록 검사 — 나중에 조사를 더 해서 새 모양을 더할 때 출처·반복 횟수가 빠지지 않게.
// more/(1단계) 모양: name·묶음·usage·source (빠지면 경고만), more2/(2단계) 모양: 위 4개 + 조사 배열(kind·cluster·brands) (빠지면 실패).
// 모든 블록: 같은 블록 안에서 모양 번호(id)·이름(name)이 겹치면 실패.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGISTRY, MORE_PACKS, MORE2_PACKS } from '../src/blocks/index.js';

const BASE = ['name', '묶음', 'usage', 'source'];
const blank = (x) => x == null || (typeof x === 'string' && !x.trim());

/** 묶음 하나의 모든 모양 → [{ where, v }] (기존 블록에 더한 모양 + 새 블록의 모양) */
const shapesOf = ([name, pack]) => [
  ...(pack.shapes ?? []).flatMap((s) => (s.variants ?? []).map((v) => ({ where: `${name} ${s.type}#${v.id}`, v }))),
  ...(pack.blocks ?? []).flatMap((b) => (b.variants ?? []).map((v) => ({ where: `${name} ${b.type}#${v.id}`, v }))),
];

const missing = (v, keys) => keys.filter((k) => blank(v[k]));

test('1단계(more/) 모양: name·묶음·usage·source 가 있다 (빠지면 경고)', (t) => {
  const bad = MORE_PACKS.flatMap(shapesOf).map(({ where, v }) => [where, missing(v, BASE)]).filter(([, m]) => m.length);
  for (const [where, m] of bad) t.diagnostic(`경고: ${where} 에 ${m.join('·')} 없음`);
  if (bad.length) t.diagnostic(`경고: 1단계 모양 ${bad.length}개에 출처 필드가 빠짐 (실패로 치지는 않음)`);
  assert.ok(true);
});

test('2단계(more2/) 모양: name·묶음·usage·source 와 조사 배열(kind·cluster·brands)이 있다', () => {
  const errs = [];
  for (const { where, v } of MORE2_PACKS.flatMap(shapesOf)) {
    const m = missing(v, BASE);
    if (m.length) errs.push(`${where}: ${m.join('·')} 없음`);
    if (v.usage != null && !(Number.isInteger(v.usage) && v.usage >= 1)) errs.push(`${where}: usage 는 1 이상 정수여야 함 (${v.usage})`);
    if (!Array.isArray(v.조사) || !v.조사.length) { errs.push(`${where}: 조사 배열이 없음`); continue; }
    v.조사.forEach((r, i) => {
      if (blank(r?.kind)) errs.push(`${where}: 조사[${i}].kind 없음`);
      if (!Number.isInteger(r?.cluster) || r.cluster < 0) errs.push(`${where}: 조사[${i}].cluster 는 0 이상 정수여야 함`);
      if (!Number.isInteger(r?.brands) || r.brands < 1) errs.push(`${where}: 조사[${i}].brands 는 1 이상 정수여야 함`);
    });
  }
  assert.deepEqual(errs, [], errs.join('\n'));
});

test('2단계(more2/) covered: kind·cluster·by 가 있고, 같은 군집이 두 번 적히지 않는다', () => {
  const errs = [];
  const seen = new Map();
  for (const [name, pack] of MORE2_PACKS) for (const [i, c] of (pack.covered ?? []).entries()) {
    const where = `${name} covered[${i}]`;
    if (blank(c?.kind)) errs.push(`${where}: kind 없음`);
    if (!Number.isInteger(c?.cluster) || c.cluster < 0) errs.push(`${where}: cluster 는 0 이상 정수여야 함`);
    if (blank(c?.by)) errs.push(`${where}: by 없음 ('블록#번호' 나 '제외:이유')`);
    const key = `${c?.kind}#${c?.cluster}`;
    if (seen.has(key)) errs.push(`${where}: ${key} 가 ${seen.get(key)} 에도 있음`);
    else seen.set(key, where);
  }
  assert.deepEqual(errs, [], errs.join('\n'));
});

test('모든 블록: 같은 블록 안에서 모양 번호·이름이 겹치지 않는다', () => {
  const errs = [];
  for (const [type, def] of REGISTRY) {
    const ids = new Map();
    const names = new Map();
    for (const v of def.variants) {
      if (ids.has(v.id)) errs.push(`${type}: 모양 번호 ${v.id} 가 두 번 있음`);
      ids.set(v.id, v);
      if (!blank(v.name)) {
        if (names.has(v.name)) errs.push(`${type}: 이름 "${v.name}" 이 ${names.get(v.name)}번과 ${v.id}번에 같이 있음`);
        else names.set(v.name, v.id);
      }
    }
  }
  assert.deepEqual(errs, [], errs.join('\n'));
});

test('개수표 도구(scripts/shape-coverage.mjs): 조사 필드·source·covered 로 군집을 잇고 빈 군집 번호를 낸다', async () => {
  const { coverage, ranges, toMarkdown } = await import('../scripts/shape-coverage.mjs');
  assert.equal(ranges([0, 1, 2, 5, 7, 8]), '0~2, 5, 7~8');
  const reg = new Map([['공지소식', { variants: [
    { id: 1, name: 'a', source: 'shots/x/a.jpg' },
    { id: 2, name: 'b', 조사: [{ kind: '공지소식', cluster: 1, brands: 1 }] },
  ] }]]);
  const data = { kinds: { 공지소식: { clusters: [
    { brands: 3, rep_shots: ['shots/x/a.jpg'] }, { brands: 1, rep_shots: [] }, { brands: 2, rep_shots: [] },
    { brands: 1, rep_shots: [] }, { brands: 1, rep_shots: [] },
  ] } } };
  const packs = [['more2/t', { covered: [{ kind: '공지소식', cluster: 3, by: '공지소식#1' }, { kind: '공지소식', cluster: 9, by: '제외:x' }] }]];
  const { rows, total, warn } = coverage(data, reg, packs);
  assert.deepEqual(
    { ...rows[0], missing: rows[0].missing, missingRepeat: rows[0].missingRepeat },
    { kind: '공지소식', block: '공지소식', clusters: 5, repeat: 2, single: 3, shapes: 2, linked: 3, byShape: 2, bySame: 1, bySkip: 0, missing: [2, 4], missingRepeat: [2] },
  );
  assert.equal(total.missing, 2);
  assert.ok(warn.some((w) => w.includes('공지소식#9')), '자료에 없는 군집 번호는 경고로 알린다');
  assert.match(toMarkdown({ rows, total, warn }), /\| 공지소식 \| 공지소식 \| 5 \| 2 \| 3 \| 2 \| 3 \| 2·1·0 \| 2개: 2, 4 \|/);
});

test('개수표 도구: 군집을 다시 계산해 번호가 밀려도 sd(군집 중심)로 찾아 잇는다', async () => {
  const { coverage } = await import('../scripts/shape-coverage.mjs');
  const reg = new Map([['자료실', { variants: [{ id: 101, name: 'a', 조사: [{ kind: '자료실', cluster: 0, sd: 77, brands: 1 }] }] }]]);
  const data = { kinds: { 자료실: { clusters: [{ brands: 1, center_sd_id: 5 }, { brands: 1, center_sd_id: 77 }] } } };
  const { rows, warn } = coverage(data, reg, [['more2/t', { covered: [{ kind: '자료실', cluster: 1, sd: 999, by: '자료실#1' }] }]]);
  assert.deepEqual(rows[0].missing, [0], '옛 0번(sd 77)은 새 1번으로 이어지고, 새 0번은 아직 없음');
  assert.ok(warn.some((w) => w.includes('sd 999')), 'sd 로도 못 찾으면 경고');
});
