// 편집기 순수 계산(editor/core.js) 테스트. 원본 editor.test.js 중 http 없이 확인되는 것만 옮겼다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { buildSchema, tryRender, thumbDocs, oneDoc, pageList, DESIGNS, applyDesign, designsPayload, designPreviews, designApply, RESEARCH_SITES } from '../editor/core.js';
import { REGISTRY } from '../src/blocks/index.js';
import { leavesOf, findLeaf, norm } from '../editor/public/data.js';
import { validateAcademy, validateSite } from '../src/validate.js';

const sampleJson = async (name) => JSON.parse(await readFile(fileURLToPath(new URL(`../samples/첫화면/${name}`, import.meta.url)), 'utf8'));
const FIRST_SITE = await sampleJson('사이트.json');
const FIRST_ACADEMY = await sampleJson('학원.json');

test('스키마: 블록 정의의 모든 블록·변형·입력이 자동으로 나온다', () => {
  const s = buildSchema();
  assert.equal(s.blocks.length, REGISTRY.size);
  for (const b of s.blocks) {
    const def = REGISTRY.get(b.type);
    assert.deepEqual(b.variants.map((v) => v.id), def.variants.map((v) => v.id));
    assert.ok(Object.keys(b.inputs).every((k) => k in def.inputs));
  }
  assert.doesNotThrow(() => JSON.stringify(s)); // 함수가 섞이지 않음
});

test('블록마다 쉬운 이름·설명·그룹이 붙고 화면용 글에 개발 용어가 없다', () => {
  for (const b of buildSchema().blocks) {
    assert.ok(b.name && b.desc && b.group, b.type);
    assert.doesNotMatch(b.name + b.desc, /json|variant|props|show/i, b.type);
  }
});

test('첫 화면 예시는 검사를 통과하고 그려진다', () => {
  assert.deepEqual([...validateAcademy(FIRST_ACADEMY), ...validateSite(FIRST_SITE, FIRST_ACADEMY)], []);
  const r = tryRender(FIRST_SITE, FIRST_ACADEMY, { mark: true });
  assert.equal(r.ok, true);
  assert.match(r.files['index.html'], /data-sec="0"/);
  assert.ok(r.files['style.css'].length > 0);
});

test('tryRender: 정상 입력은 그려지고 필수 입력이 빠지거나 쪽 이름이 잘못되면 오류', () => {
  const ok = tryRender({ 스타일: {}, 페이지: [{ id: 'home', 제목: '홈', 섹션: [{ type: '제목', props: { 글: 'a' } }] }] }, { 이름: 'a', 전화: '1', 주소: 'b' });
  assert.equal(ok.ok, true);
  const bad = tryRender({ 스타일: {}, 페이지: [{ id: 'home', 제목: '홈', 섹션: [{ type: '제목' }] }] }, { 이름: 'a', 전화: '1', 주소: 'b' });
  assert.equal(bad.ok, false);
  const badId = tryRender({ 스타일: {}, 페이지: [{ id: 'A!', 제목: 'x', 섹션: [] }] }, FIRST_ACADEMY);
  assert.equal(badId.ok, false);
});

test('pageList: 첫 쪽은 index.html', () => {
  const list = pageList({ 페이지: [{ id: 'home', 제목: '홈' }, { id: 'about', 제목: '소개' }] });
  assert.deepEqual(list.map((p) => p.file), ['index.html', 'about.html']);
});

test('oneDoc: 기준 주소를 넘기면 base 태그가 그 주소를 쓴다', () => {
  const html = oneDoc(FIRST_SITE, FIRST_ACADEMY, '/api/editor/preview/');
  assert.match(html, /<base href="\/api\/editor\/preview\/">/);
  assert.doesNotMatch(html, /href="style\.css"/);
});

test('thumbDocs: 빈 학원 정보는 예시 자료로 채우고 글이 그려진다', () => {
  const [doc] = thumbDocs({ items: [{ type: '제목', props: { 글: '안녕하세요' } }], style: {}, academy: { 이름: '', 전화: '' } }, FIRST_ACADEMY);
  assert.match(doc, /안녕하세요/);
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

test('디자인 적용은 원본을 바꾸지 않고, 적용한 대표색이 그대로 들어간다', () => {
  const before = JSON.stringify(FIRST_SITE);
  const next = applyDesign(FIRST_SITE, DESIGNS[1]);
  assert.equal(JSON.stringify(FIRST_SITE), before);
  assert.equal(next.스타일.대표색, DESIGNS[1].스타일.대표색);
});

test('디자인 목록: 등록된 디자인이 모두 나오고 묶음·칩·조사 곳 수가 붙는다', () => {
  const p = designsPayload();
  assert.equal(p.count, DESIGNS.length);
  assert.equal(p.researchSites, RESEARCH_SITES);
  assert.ok(p.designs.every((d) => d.묶음 && d.이름 && d.스타일));
  assert.ok(p.chips.length > 0);
});

test('디자인 미리보기: ids 를 주면 그 디자인만, 빼면 전체를 같은 순서로 그린다', () => {
  const all = designPreviews(FIRST_SITE, FIRST_ACADEMY, undefined, '/api/editor/preview/');
  assert.equal(all.docs.length, DESIGNS.length);
  const some = designPreviews(FIRST_SITE, FIRST_ACADEMY, [DESIGNS[1].id, DESIGNS[0].id], '/api/editor/preview/');
  assert.deepEqual(some.ids, [DESIGNS[1].id, DESIGNS[0].id]);
  assert.equal(some.docs.length, 2);
  assert.match(some.docs[0], /<base href="\/api\/editor\/preview\/">/);
});

test('디자인 적용: 없는 디자인은 null, 기본 적용은 사이트를 돌려준다', () => {
  assert.equal(designApply(FIRST_SITE, 'no-such-design'), null);
  const r = designApply(FIRST_SITE, DESIGNS[0].id);
  assert.ok(r.site && !r.warning);
});
