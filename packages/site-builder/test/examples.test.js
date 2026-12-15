// 디자인별 예시(samples/디자인/<id>/) 검사. 형식·내용·사진·출처 표를 한 번에 본다.
//   기본: 아직 완성되지 않은 디자인(메타.json 상태가 '완료'가 아닌 것)은 실패시키지 않고 '미완료 목록'으로만 보여 준다.
//   엄격 모드: EXAMPLES_STRICT=1 node --test test/examples.test.js  → 59개 디자인이 모두 완료돼 있어야 통과한다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DESIGNS, exampleOf, exampleIds, exampleApplied, tryRender, designPreviews, SAMPLE_BASE } from '../editor/core.js';
import { examplesDir } from '../editor/examples.js';
import { validateAcademy, validateSite } from '../src/validate.js';
import { parseSourceTable, SOURCE_FILE } from '../scripts/photo-source.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const STRICT = process.env.EXAMPLES_STRICT === '1';
const ROOT = examplesDir();
const FIRST_NAME = '새봄학원'; // 첫 화면 예시 학원 이름 (디자인 예시와 겹치면 안 된다)
const ALLOWED_SOURCE_HOSTS = ['unsplash.com', 'www.unsplash.com', 'pexels.com', 'www.pexels.com'];
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/** webp 가로·세로 (헤더만 읽는다). webp 가 아니면 null */
function webpSize(buf) {
  if (buf.length < 30 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
  if (chunk === 'VP8 ') return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  if (chunk === 'VP8L') { const b = buf.readUInt32LE(21); return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 }; }
  return null;
}

const DESIGN_IDS = DESIGNS.map((d) => d.id);
const idsWithFolder = () => (ROOT ? readdirSync(ROOT).filter((n) => statSync(join(ROOT, n)).isDirectory()) : []);
const meta = (id) => exampleOf(id)?.meta ?? {};
const complete = () => DESIGN_IDS.filter((id) => meta(id).상태 === '완료' && exampleOf(id));
const unfinished = () => DESIGN_IDS.filter((id) => !complete().includes(id));

/** 예시 한 벌을 디자인에 입히고 그린 결과 (검사용) */
function rendered(id) {
  const d = DESIGNS.find((x) => x.id === id);
  const a = exampleApplied(d, exampleOf(id));
  return { ...a, r: tryRender(a.site, a.academy) };
}

/** 이 예시 폴더가 쓰는 images/ 파일 이름 (학원·사이트 안의 'images/…' 글자 전부) */
function referencedImages(ex) {
  const text = JSON.stringify({ site: ex.site, academy: ex.academy });
  return new Set([...text.matchAll(/images\/([^"\\]+?\.(?:webp|jpg|jpeg|png|svg|gif))/g)].map((m) => m[1]));
}

test('디자인 예시 폴더: 디자인 id 에만 있고, 두 json 이 있는 폴더는 모두 디자인 목록에 있다', () => {
  assert.ok(ROOT, 'samples/디자인 폴더가 없어요');
  for (const id of idsWithFolder()) {
    assert.ok(DESIGN_IDS.includes(id), `${id}: 디자인 목록(designs.js 등록)에 없는 폴더예요`);
  }
  for (const id of exampleIds()) assert.ok(DESIGN_IDS.includes(id), `${id}: 디자인 목록에 없어요`);
});

test(`미완료 디자인 목록 (지금 ${unfinished().length}개, 엄격 모드는 EXAMPLES_STRICT=1)`, (t) => {
  const left = unfinished();
  t.diagnostic(`미완료 ${left.length}개 / 전체 ${DESIGN_IDS.length}개: ${left.join(' ')}`);
  if (STRICT) assert.deepEqual(left, [], '엄격 모드: 아래 디자인이 아직 완료되지 않았어요');
});

test('메타.json: 종류·규모·상태가 있고, 규모에 맞게 메뉴 수가 나온다 (작은 4~5, 큰 6~7)', () => {
  for (const id of complete()) {
    const m = meta(id);
    assert.ok(typeof m.종류 === 'string' && m.종류.trim(), `${id}: 메타.json 종류가 없어요`);
    assert.ok(['작은', '큰'].includes(m.규모), `${id}: 규모는 '작은' 또는 '큰'`);
    assert.ok(['완료', '작업중'].includes(m.상태), `${id}: 상태는 '완료' 또는 '작업중'`);
    const n = exampleOf(id).site.페이지.length;
    const [lo, hi] = m.규모 === '작은' ? [4, 5] : [6, 7];
    assert.ok(n >= lo && n <= hi, `${id}: ${m.규모} 학원인데 메뉴(페이지)가 ${n}개예요 (${lo}~${hi}개)`);
  }
});

test('완성된 예시: 학원.json·사이트.json 검사를 통과하고 그려진다 (영역 블록이 비거나 빠지면 안 된다)', () => {
  for (const id of complete()) {
    const ex = exampleOf(id);
    assert.deepEqual([...validateAcademy(ex.academy), ...validateSite(ex.site, ex.academy)], [], `${id}: 입력 검사 실패`);
    const { r } = rendered(id);
    assert.ok(r.ok, `${id}: 그리기 실패 ${r.errors?.join(' / ')}`);
    assert.deepEqual(r.warnings, [], `${id}: 내용이 비어 빠지는 영역이 있어요 → ${r.warnings.join(' / ')}`);
    for (const page of ex.site.페이지) {
      const content = page.섹션.filter((s) => !['상단메뉴', '푸터'].includes(s.type) && s.show !== false);
      assert.ok(content.length >= 1, `${id}: '${page.제목}' 페이지에 내용 영역이 없어요`);
    }
  }
});

test('완성된 예시: 학원 정보 — 가짜 형식 전화·예시 주소, 이름 겹침 없음, 새봄학원 아님', () => {
  const names = new Map();
  for (const id of complete()) {
    const a = exampleOf(id).academy;
    assert.match(a.전화, /^0\d{1,2}-555-\d{4}$/, `${id}: 전화는 555 가운데 번호의 가짜 형식만 (예: 02-555-0142). 지금 ${a.전화}`);
    assert.ok(a.주소.includes('(예시'), `${id}: 주소 끝에 (예시 주소) 를 붙여 주세요`);
    assert.notEqual(a.이름, FIRST_NAME, `${id}: 첫 화면 예시 이름(${FIRST_NAME})을 쓰면 안 돼요`);
    assert.ok(!names.has(a.이름), `${id}: 학원 이름 "${a.이름}"이 ${names.get(a.이름)} 과 겹쳐요`);
    names.set(a.이름, id);
  }
});

test('완성된 예시: 메인배너 제목이 서로 겹치지 않는다', () => {
  const titles = new Map();
  for (const id of complete()) {
    const banner = exampleOf(id).site.페이지[0].섹션.find((s) => s.type === '메인배너');
    const title = banner?.props?.제목;
    assert.ok(title, `${id}: 홈에 메인배너 제목이 필요해요`);
    assert.ok(!titles.has(title), `${id}: 메인배너 제목이 ${titles.get(title)} 과 같아요`);
    titles.set(title, id);
  }
});

test('완성된 예시: 메뉴(페이지) 링크는 실제 페이지나 같은 쪽 앵커로 이어진다', () => {
  for (const id of complete()) {
    const { r } = rendered(id);
    const files = r.files;
    for (const [file, html] of Object.entries(files)) {
      if (!file.endsWith('.html')) continue;
      for (const [, href] of html.matchAll(/href="([^"]*)"/g)) {
        if (/^(https?:|mailto:|tel:|data:)/.test(href)) continue;
        if (href.startsWith('#')) {
          assert.ok(href.length > 1 && html.includes(`id="${href.slice(1)}"`), `${id} ${file}: 앵커 ${href} 가 이 쪽에 없어요`);
          continue;
        }
        assert.ok(href in files, `${id} ${file}: 링크 ${href} 는 실제 페이지가 아니에요`);
      }
    }
  }
});

test('완성된 예시: 사진 — images/ 파일이 4장 이상이고, 쓰인 것과 있는 것이 같다 (빠진 그림·안 쓰는 그림 없음)', () => {
  for (const id of complete()) {
    const ex = exampleOf(id);
    assert.ok(ex.images.length >= 4, `${id}: 사진이 ${ex.images.length}장뿐이에요 (4장 이상)`);
    const used = referencedImages(ex);
    for (const name of used) assert.ok(ex.images.includes(name), `${id}: images/${name} 파일이 없어요`);
    for (const name of ex.images) assert.ok(used.has(name), `${id}: images/${name} 은 어디에도 안 쓰여요 (지우거나 넣으세요)`);
    const { r } = rendered(id);
    for (const [file, html] of Object.entries(r.files)) {
      if (!file.endsWith('.html')) continue;
      assert.ok(!/src=""/.test(html), `${id} ${file}: 사진 자리가 비어 있어요 (src="")`);
    }
  }
});

test('사진 파일: webp 이고 긴 변 1600px 이하, 디자인 폴더 안에 있다', () => {
  for (const id of idsWithFolder()) {
    const dir = join(ROOT, id, 'images');
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir)) {
      const buf = readFileSync(join(dir, name));
      const size = webpSize(buf);
      assert.ok(name.endsWith('.webp'), `${id}/${name}: 사진은 webp 로 저장해 주세요`);
      assert.ok(size, `${id}/${name}: webp 헤더를 읽지 못했어요`);
      assert.ok(Math.max(size.w, size.h) <= 1600, `${id}/${name}: 긴 변이 ${Math.max(size.w, size.h)}px (1600px 이하)`);
    }
  }
});

test('사진 겹침 금지: 디자인 전체에서 같은 사진(sha256)이 두 번 쓰이지 않는다 (첫 화면 예시 사진 포함)', () => {
  const seen = new Map();
  const add = (where, file) => {
    const h = sha256(readFileSync(file));
    assert.ok(!seen.has(h), `${where} 가 ${seen.get(h)} 와 같은 사진이에요 (겹침 금지)`);
    seen.set(h, where);
  };
  for (const id of idsWithFolder()) {
    const dir = join(ROOT, id, 'images');
    if (existsSync(dir)) for (const name of readdirSync(dir)) add(`${id}/${name}`, join(dir, name));
  }
  const first = join(HERE, '..', 'samples', '첫화면', 'images');
  if (existsSync(first)) for (const name of readdirSync(first)) if (name.endsWith('.jpg')) add(`첫화면/${name}`, join(first, name));
});

test(`출처 기록(${SOURCE_FILE}): 사진 한 장당 한 줄, 파일·해시·출처 주소·작성자·라이선스 형식이 맞다`, () => {
  const table = join(ROOT, SOURCE_FILE);
  assert.ok(existsSync(table), `${SOURCE_FILE} 가 없어요`);
  const rows = parseSourceTable(readFileSync(table, 'utf8'));
  const keyOf = (r) => `${r.디자인}/${r.파일}`;
  const keys = new Set(rows.map(keyOf));
  assert.equal(keys.size, rows.length, '같은 디자인·파일이 두 줄 있어요');
  for (const r of rows) {
    const file = join(ROOT, r.디자인, 'images', r.파일);
    assert.ok(existsSync(file), `${keyOf(r)}: 사진 파일이 없어요`);
    assert.equal(sha256(readFileSync(file)), r.sha256, `${keyOf(r)}: sha256 이 파일과 달라요 (사진을 바꿨다면 다시 받으세요)`);
    const url = new URL(r.원본);
    assert.ok(ALLOWED_SOURCE_HOSTS.includes(url.hostname), `${keyOf(r)}: 원본 주소는 unsplash.com·pexels.com 페이지여야 해요`);
    assert.ok(/^[^|]+$/.test(r.작성자) && r.작성자.trim(), `${keyOf(r)}: 작성자가 비어 있어요`);
    assert.ok(['Unsplash License', 'Pexels License'].includes(r.라이선스), `${keyOf(r)}: 라이선스 값은 Unsplash License 또는 Pexels License`);
    assert.match(r.크기, /^\d+×\d+$/, `${keyOf(r)}: 크기는 가로×세로 (예: 1600×1067)`);
  }
  for (const id of idsWithFolder()) {
    const dir = join(ROOT, id, 'images');
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir)) assert.ok(keys.has(`${id}/${name}`), `${id}/${name}: 출처 표에 줄이 없어요`);
  }
});

test('미리보기: 예시가 있는 디자인은 예시의 사진을 예시 주소(design-sample)로 부른다', () => {
  const id = complete()[0];
  if (!id) return;
  const out = designPreviews({ 스타일: {}, 페이지: [] }, {}, [id], '/preview/', SAMPLE_BASE);
  assert.ok(out.docs[0].includes(`${SAMPLE_BASE}?id=${id}&amp;name=images%2F`) || out.docs[0].includes(`${SAMPLE_BASE}?id=${id}&name=images%2F`), `${id}: 미리보기 사진 주소가 예시 주소가 아니에요`);
  assert.ok(out.docs[0].length > 2000, `${id}: 미리보기가 비었어요`);
});

test('적용: 기본값 그대로면 바로 입히고, 직접 고친 내용이 있으면 확인(warning)을 받은 뒤에만 바꾼다', async () => {
  const { designApply } = await import('../editor/core.js');
  const id = complete()[0];
  const ex = exampleOf(id);
  // 첫 화면 예시(기본값)에서 바로 예시로 바꾸기
  const firstSite = JSON.parse(readFileSync(join(HERE, '..', 'samples', '첫화면', '사이트.json'), 'utf8'));
  const firstAcad = JSON.parse(readFileSync(join(HERE, '..', 'samples', '첫화면', '학원.json'), 'utf8'));
  const quiet = designApply(firstSite, id, { academy: firstAcad });
  assert.ok(quiet.site && quiet.academy && !quiet.warning, `${id}: 첫 화면 기본값에서는 확인 없이 바뀌어야 해요`);
  assert.equal(quiet.academy.이름, ex.academy.이름);
  // 학원 이름을 고친 내용은 확인을 받는다
  const edited = structuredClone(ex.academy);
  edited.이름 = '내가 고친 이름';
  const warn = designApply(ex.site, id, { academy: edited });
  assert.ok(warn.warning && warn.warning.includes('학원 정보'), '학원 정보를 고쳤으면 warning 이 나와야 해요');
  assert.equal(warn.site, undefined, '확인 전에는 아무것도 바꾸지 않아요');
  // 확인 뒤(지워도됨)에는 예시로 바뀐다
  const done = designApply(ex.site, id, { academy: edited, 지워도됨: true });
  assert.equal(done.academy.이름, ex.academy.이름);
  // 예시 적용 결과는 디자인의 스타일과 모양 번호를 쓴다
  const d = DESIGNS.find((x) => x.id === id);
  assert.deepEqual(quiet.site.스타일, d.스타일);
  const shapeOf = (type) => quiet.site.페이지[0].섹션.find((s) => s.type === type)?.variant;
  for (const [type, v] of Object.entries(d.모양)) if (shapeOf(type) !== undefined && !Array.isArray(v)) assert.equal(shapeOf(type), v, `${type} 모양`);
});

test('서버: 예시 사진은 design-sample 로 나오고, 입히면 작업 폴더 images/ 에 복사된다', async () => {
  const { createEditorServer } = await import('../editor/server.js');
  const { mkdtemp, cp, readdir } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const dir = await mkdtemp(join(tmpdir(), 'sb-ex-'));
  await cp(join(HERE, '..', 'samples', '예시학원'), dir, { recursive: true });
  const server = createEditorServer(dir);
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const id = complete()[0];
    const ex = exampleOf(id);
    const pv = await (await fetch(base + '/api/design-previews', { method: 'POST', body: JSON.stringify({ site: {}, academy: {}, ids: [id] }) })).json();
    assert.ok(pv.docs[0].includes(`/design-sample?id=${id}`), '미리보기가 예시 사진 주소를 써야 해요');
    const img = await fetch(`${base}/design-sample?id=${id}&name=${encodeURIComponent('images/' + ex.images[0])}`);
    assert.equal(img.status, 200);
    assert.equal(img.headers.get('content-type'), 'image/webp');
    const bad = await fetch(`${base}/design-sample?id=${id}&name=${encodeURIComponent('../사이트.json')}`);
    assert.equal(bad.status, 404, '예시 폴더 밖 파일은 막아야 해요');
    const ap = await (await fetch(base + '/api/design-apply', { method: 'POST', body: JSON.stringify({ id, site: ex.site, academy: ex.academy, 지워도됨: true }) })).json();
    assert.equal(ap.academy.이름, ex.academy.이름);
    const copied = await readdir(join(dir, 'images'));
    for (const name of ex.images) assert.ok(copied.includes(name), `${name} 이 복사되지 않았어요`);
  } finally { server.close(); }
});


test('분류표(docs/plans/t236-menus.md): 59행, 디자인 id 순서와 같고, 규모와 메뉴 수가 맞으며, 완성된 예시의 종류·메뉴가 표와 같다', () => {
  const table = join(HERE, '..', '..', '..', 'docs', 'plans', 't236-menus.md');
  assert.ok(existsSync(table), '분류표가 없어요');
  const rows = readFileSync(table, 'utf8').split('\n').filter((l) => /^\| \d+ \| `[a-z0-9]+` \|/.test(l)).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
  assert.equal(rows.length, 59, '분류표는 59행이어야 해요');
  assert.deepEqual(rows.map((r) => r[1].replace(/`/g, '')), DESIGN_IDS, '분류표 id 순서가 디자인 목록과 같아야 해요');
  for (const r of rows) {
    const [, id, , , kind, sizeCol, menus] = r;
    const size = sizeCol.split(' ')[0];
    const n = menus.split(' · ').length;
    const [lo, hi] = size === '작은' ? [4, 5] : [6, 7];
    assert.ok(n >= lo && n <= hi, `${id.replace(/`/g, '')}: ${size} 인데 메뉴 ${n}개`);
    const id2 = id.replace(/`/g, '');
    if (complete().includes(id2)) {
      assert.equal(meta(id2).종류, kind, `${id2}: 메타 종류가 분류표와 달라요`);
      assert.equal(meta(id2).규모, size, `${id2}: 메타 규모가 분류표와 달라요`);
      assert.equal(exampleOf(id2).site.페이지.length, n, `${id2}: 예시 페이지 수가 분류표 메뉴 수와 달라요`);
    }
  }
});
