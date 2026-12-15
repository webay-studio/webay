import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, cp, readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createEditorServer, buildSchema, tryRender } from '../editor/server.js';
import { REGISTRY } from '../src/blocks/index.js';
import { leavesOf, findLeaf, norm } from '../editor/public/data.js';
import { validateAcademy, validateSite } from '../src/validate.js';
import { checkStyle } from '../src/style.js';
import { DESIGNS, DESIGN_FILES, applyDesign } from '../editor/designs.js';
import { exampleOf } from '../editor/examples.js';

const post = (base, p, body) => fetch(base + p, { method: 'POST', body: JSON.stringify(body) }).then((r) => r.json());
const FIRST_SITE = JSON.parse(await readFile('samples/첫화면/사이트.json', 'utf8'));
const FIRST_ACADEMY = JSON.parse(await readFile('samples/첫화면/학원.json', 'utf8'));

async function withServer(fn, seed = true) {
  const dir = await mkdtemp(join(tmpdir(), 'sb-edit-'));
  if (seed) await cp('samples/예시학원', dir, { recursive: true });
  const server = createEditorServer(dir);
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  try { await fn(`http://127.0.0.1:${server.address().port}`, dir); } finally { server.close(); }
}

test('스키마: 블록 정의의 모든 블록·변형·입력이 자동으로 나온다', () => {
  const s = buildSchema();
  assert.equal(s.blocks.length, REGISTRY.size);
  for (const b of s.blocks) {
    const def = REGISTRY.get(b.type);
    assert.deepEqual(b.variants.map((v) => v.id), def.variants.map((v) => v.id));
    assert.ok(Object.keys(b.inputs).every((k) => k in def.inputs)); // 일부 어려운 항목은 화면에서 숨긴다
  }
  assert.doesNotThrow(() => JSON.stringify(s)); // 함수가 섞이지 않음
});

test('켜자마자 첫 화면 예시가 만들어진다 → 미리보기·저장·내보내기', async () => {
  await withServer(async (base, dir) => {
    const st = await (await fetch(base + '/api/state')).json(); // 저장본이 없어도 유형 고르기 없이 바로 만들어 준다
    assert.equal(st.has, true);
    assert.equal(st.academy.이름, FIRST_ACADEMY.이름);
    assert.ok(existsSync(join(dir, 'images', 'main.jpg')));
    const { site, academy } = st;
    site.스타일.대표색 = '#e91e63';
    const r = await post(base, '/api/render', { site, academy });
    assert.equal(r.ok, true);
    const html = await (await fetch(base + '/preview/index.html')).text();
    assert.match(html, /data-sec="0"/); // 화면에서 영역을 찾는 표시
    assert.match(await (await fetch(base + '/preview/style.css')).text(), /#e91e63/);
    const bad = await post(base, '/api/render', { site: { 스타일: {}, 페이지: [{ id: 'A!', 제목: 'x', 섹션: [] }] }, academy });
    assert.equal(bad.ok, false);
    assert.equal((await post(base, '/api/save', { site, academy })).ok, true);
    const saved = JSON.parse(await readFile(join(dir, '사이트.json'), 'utf8'));
    assert.deepEqual([...validateAcademy(JSON.parse(await readFile(join(dir, '학원.json'), 'utf8'))), ...validateSite(saved)], []);
    const ex = await post(base, '/api/export', { site, academy });
    assert.equal(ex.ok, true);
    assert.ok(existsSync(join(dir, 'dist', 'index.html')));
    // 내보낸 파일에는 편집용 표시가 없다
    assert.doesNotMatch(await readFile(join(dir, 'dist', 'index.html'), 'utf8'), /data-sec/);
  }, false);
});

test('사진 올리기: 안전한 이름으로 images 에 저장, 사진이 아닌 파일은 거절', async () => {
  await withServer(async (base, dir) => {
    const ok = await (await fetch(base + '/api/upload?name=' + encodeURIComponent('내 사진 1.png'), { method: 'POST', body: Buffer.from('x') })).json();
    assert.match(ok.path, /^images\/.+\.png$/);
    assert.ok(existsSync(join(dir, ok.path)));
    const bad = await fetch(base + '/api/upload?name=evil.js', { method: 'POST', body: 'x' });
    assert.equal(bad.status, 400);
  });
});

test('목록용 작은 그림(/api/thumb)', async () => {
  await withServer(async (base) => {
    const r = await post(base, '/api/thumb', { items: [{ type: '제목', props: { 글: '안녕' } }], style: {}, academy: {} });
    assert.match(r.docs[0], /안녕/);
  });
});

test('블록마다 쉬운 이름·설명·그룹이 붙고 화면용 글에 개발 용어가 없다', () => {
  const s = buildSchema();
  for (const b of s.blocks) {
    assert.ok(b.name && b.desc && b.group, b.type);
    assert.doesNotMatch(b.name + b.desc, /json|variant|props|show/i, b.type);
  }
});

test('data.js: 값 찾기·글 수정 손잡이', () => {
  const academy = { 이름: '가나다' };
  const def = REGISTRY.get('메인배너');
  const sec = { type: '메인배너', variant: 1 };
  const leaves = leavesOf(sec, def, academy);
  const leaf = findLeaf(leaves, ' 가나다 ');
  assert.ok(leaf);
  leaf.set('새 제목'); // 학원 이름이 아니라 이 영역만 바뀐다
  assert.equal(academy.이름, '가나다');
  assert.ok(Object.values(sec.props).includes('새 제목'));
  assert.equal(norm(' a \n b '), 'a b');
});

test('정적 화면 파일과 경로 탈출 방어', async () => {
  await withServer(async (base) => {
    assert.match(await (await fetch(base + '/')).text(), /app\.js/);
    assert.equal((await fetch(base + '/app.js')).status, 200);
    assert.equal((await fetch(base + '/preview/images/..%2f..%2f사이트.json')).status, 404);
    assert.equal((await fetch(base + '/..%2fserver.js')).status, 404);
  });
});

test('tryRender: 정상 샘플은 그려지고 필수 입력이 빠지면 오류', async () => {
  const ok = tryRender({ 스타일: {}, 페이지: [{ id: 'home', 제목: '홈', 섹션: [{ type: '제목', props: { 글: 'a' } }] }] }, { 이름: 'a', 전화: '1', 주소: 'b' });
  assert.equal(ok.ok, true);
  const bad = tryRender({ 스타일: {}, 페이지: [{ id: 'home', 제목: '홈', 섹션: [{ type: '제목' }] }] }, { 이름: 'a', 전화: '1', 주소: 'b' });
  assert.equal(bad.ok, false);
});

test('처음으로(/api/reset): 첫 화면 예시로 되돌아간다', async () => {
  await withServer(async (base) => {
    const st = await (await fetch(base + '/api/state')).json();
    st.academy.이름 = '바뀐 이름';
    const r = await post(base, '/api/reset', {});
    assert.equal(r.has, true);
    assert.equal(r.academy.이름, FIRST_ACADEMY.이름);
    assert.deepEqual(r.site, FIRST_SITE);
  });
});

test('첫 디자인 “차분한 차콜”의 모양 = 첫화면 예시(samples/첫화면)의 모양', async () => {
  const sample = JSON.parse(await readFile(new URL('../samples/첫화면/사이트.json', import.meta.url), 'utf8'));
  const first = DESIGNS[0];
  const shapes = Object.fromEntries(sample.페이지[0].섹션.map((s) => [s.type, s.variant]));
  for (const [type, v] of Object.entries(first.모양)) {
    if (shapes[type] !== undefined) assert.equal(v, shapes[type], `${type}: 디자인 ${v} ≠ 예시 ${shapes[type]}`);
  }
  for (const [type, v] of Object.entries(shapes)) assert.equal(first.모양[type], v, `${type} 빠짐`);
});

/** 디자인 하나 검사: 모양 번호·영역순서 블록이 실제 있는지, 등록된 것은 스타일이 고를 수 있는 값인지 */
function checkDesign(d, where) {
  assert.ok(d.id && d.이름, `${where}: id·이름이 없어요`);
  for (const [type, v] of Object.entries(d.모양 ?? {})) {
    const def = REGISTRY.get(type);
    assert.ok(def, `${where}: 없는 블록 ${type}`);
    for (const one of [v].flat()) assert.ok(def.variants.some((x) => x.id === one), `${where}: ${type} 모양 ${one} 는 없어요`);
  }
  for (const x of d.영역순서 ?? []) {
    const it = typeof x === 'string' ? { type: x } : x;
    const def = REGISTRY.get(it.type);
    assert.ok(def, `${where}: 영역순서에 없는 블록 ${it.type}`);
    if (it.variant !== undefined) assert.ok(def.variants.some((v) => v.id === it.variant), `${where}: 영역순서 ${it.type} 모양 ${it.variant} 는 없어요`);
  }
  if (Object.keys(d.스타일 ?? {}).length) assert.deepEqual(checkStyle(d.스타일, d.id), [], where);
  // 디자인 이름은 색으로 부르지 않고 분위기·어울리는 학원으로 짓는다 (T-164, 사용자 지시: '반듯한 입시'·'코딩 랩' 같은 식)
  assert.doesNotMatch(d.이름, /남색|파랑|블루|민트|노랑|다홍|분홍|초록|그린|빨강|주황|보라|베이지|로즈|청록|겨자|쪽빛|먹색|다크|노을|모노|장밋|붉은|하늘빛|팝업|유형/, where);
}

test('디자인 목록(등록된 것만): 7~11개, id 겹치지 않음, 모양 번호는 모두 실제 블록에 있다', () => {
  assert.ok(DESIGNS.length >= 7 && DESIGNS.length <= DESIGN_FILES.length, `지금 ${DESIGNS.length}개`);
  assert.equal(new Set(DESIGNS.map((d) => d.id)).size, DESIGNS.length);
  for (const d of DESIGNS) {
    assert.ok(Object.keys(d.스타일 ?? {}).length && Object.keys(d.모양 ?? {}).length, `${d.id}: 등록했는데 스타일·모양이 비었어요`);
    assert.ok(!('등록' in d) && !('근거' in d), `${d.id}: 파일 관리용 값이 목록에 섞였어요`);
    checkDesign(d, d.id);
  }
});

test('디자인 파일: editor/designs/ 의 파일마다 id = 파일 이름, 순서 목록에 한 번씩, 모양 번호 검사', async () => {
  const dir = new URL('../editor/designs/', import.meta.url);
  const files = (await readdir(dir)).filter((f) => f.endsWith('.js')).sort();
  assert.deepEqual(files, DESIGN_FILES.map((d) => `${d.id}.js`).sort(), 'designs.js 의 DESIGN_FILES 와 파일이 맞지 않아요');
  assert.equal(DESIGN_FILES.length, 59);
  for (const f of files) {
    const d = (await import(new URL(f, dir))).default;
    assert.equal(d.id, f.replace(/\.js$/, ''), `${f}: id 는 파일 이름과 같아야 해요`);
    assert.equal(typeof d.등록, 'boolean', `${f}: 등록: true/false 가 필요해요`);
    checkDesign(d, f);
  }
});

test('첫 번째 디자인은 첫화면 예시와 같은 스타일·홈 모양', () => {
  assert.deepEqual(DESIGNS[0].스타일, FIRST_SITE.스타일);
  for (const sec of FIRST_SITE.페이지[0].섹션) assert.equal(DESIGNS[0].모양[sec.type], sec.variant, sec.type);
});

test('디자인 입히기: 내용(props)은 그대로, 블록에 그 모양이 있을 때만 모양을 바꾼다', () => {
  const site = { 스타일: { 대표색: '#2f6fed' }, 페이지: [{ id: 'home', 제목: '홈', 섹션: [{ type: '메인배너', variant: 2, props: { 제목: '안녕' } }, { type: '제목', variant: 1, props: { 글: '가' } }] }] };
  const d = DESIGNS.find((x) => x.모양.메인배너 !== undefined); // 메인배너 모양이 있는 디자인 (순서가 바뀌어도 같은 검사)
  const out = applyDesign(site, d);
  assert.equal(out.페이지[0].섹션[0].variant, d.모양.메인배너);
  assert.deepEqual(out.페이지[0].섹션[0].props, { 제목: '안녕' });
  assert.equal(out.페이지[0].섹션[1].variant, 1); // 디자인 목록에 없는 블록은 그대로
  assert.deepEqual(out.페이지[0].섹션[1].props, { 글: '가' });
  assert.equal(out.스타일.대표색, d.스타일.대표색);
  assert.equal(site.스타일.대표색, '#2f6fed'); // 원본은 바뀌지 않는다
});

test('디자인 API: 목록, 홈 미리보기, 입히기', async () => {
  await withServer(async (base) => {
    const list = await (await fetch(base + '/api/designs')).json();
    assert.equal(list.designs.length, DESIGNS.length);
    assert.ok(list.designs.every((d) => !('모양' in d)));
    const st = await (await fetch(base + '/api/state')).json();
    const pv = await post(base, '/api/design-previews', { site: st.site, academy: st.academy });
    assert.equal(pv.docs.length, DESIGNS.length);
    pv.docs.forEach((h, k) => {
      assert.ok(h.length > 2000, `${DESIGNS[k].id} 미리보기가 비었어요`);
      assert.ok(h.toLowerCase().includes(DESIGNS[k].스타일.대표색.toLowerCase()), DESIGNS[k].id);
    });
    // 모든 디자인에 예시가 있다. 직접 고친 내용이 있으면 확인(warning)을 받고, 확인하면 예시가 들어온다.
    const pick = DESIGNS.find((d) => d.id === 'navy');
    const warn = await post(base, '/api/design-apply', { id: pick.id, site: st.site, academy: st.academy });
    assert.ok(warn.warning && !warn.site, '고친 내용이 있으면 확인부터');
    const ap = await post(base, '/api/design-apply', { id: pick.id, site: st.site, academy: st.academy, 지워도됨: true });
    assert.ok(ap.site, JSON.stringify(ap).slice(0, 300));
    assert.equal(ap.site.스타일.대표색, pick.스타일.대표색);
    assert.ok(ap.site.페이지[0].섹션.length > 0 && ap.academy?.이름);
    assert.ok((await post(base, '/api/design-apply', { id: 'nope', site: st.site })).error);
  });
});
