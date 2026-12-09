// W3 특장점·소개 (src/blocks/top10/w3-features.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGISTRY } from '../src/blocks/index.js';
import { 학원소개 } from '../src/blocks/info.js';
import { renderBlock } from '../src/render.js';
import { validateSite } from '../src/validate.js';

const academy = {
  이름: '테스트학원', 소개: '소개글', 사진: ['images/b.jpg'],
  특징: [{ 제목: '소수 정예', 글: '반당 8명' }, { 제목: '맞춤 관리', 글: '개별 피드백' }],
  실적: [{ 제목: '합격', 숫자: '12명' }, { 제목: '수상', 숫자: '5건' }],
};
const env = { academy, pages: [], page: { id: 'home', 제목: '홈' }, alt: false, inner: false };
const draw = (type, v, props) => renderBlock(type, v, props, env);

test('특장점: 모양 1~5가 등록되고 기본 예시로 그려진다', () => {
  const def = REGISTRY.get('특장점');
  assert.deepEqual(def.variants.map((v) => v.id).slice(0, 5), [1, 2, 3, 4, 5]);
  for (const v of def.variants) {
    const html = draw('특장점', v.id, {});
    assert.match(html, new RegExp(`sec-feat v${v.id}`));
    assert.doesNotMatch(html, /undefined|\[object/);
  }
});

test('특장점: 라벨·둘째 줄 강조·자동 번호', () => {
  const html = draw('특장점', 1, { 라벨: 'WHY US', 제목: '첫 줄\n둘째 줄', 항목: [{ 라벨: 'FOCUS', 제목: 'A', 글: 'a' }, { 제목: 'B', 글: 'b' }] });
  assert.match(html, /class="sec-head has-label"><p class="tt-label">WHY US<\/p>/);
  assert.match(html, /첫 줄<br><span class="ln2">둘째 줄<\/span>/);
  assert.match(html, /FOCUS \/ 01/);
  assert.match(html, /POINT \/ 02/);
});

test('특장점 3은 바탕을 안 고르면 어두움, 고르면 그 바탕', () => {
  assert.match(draw('특장점', 3, {}), /class="sec sec-feat v3 dark"/);
  assert.doesNotMatch(draw('특장점', 3, { 바탕: '흰색' }), /v3 dark/);
});

test('특장점 4: 배지 / 말풍선 · 가운데 정렬은 꺾쇠, 사진이 있으면 사진', () => {
  assert.match(draw('특장점', 4, {}), /ft-badge/);
  const c = draw('특장점', 4, { 라벨모양: '말풍선', 정렬: '가운데', 항목: [{ 라벨: '질문?', 제목: 'A', 사진: 'images/a.jpg' }, { 제목: 'B' }] });
  assert.match(c, /ft-center/);
  assert.match(c, /ft-bubble">질문\?/);
  assert.match(c, /ft-chev/);
  assert.match(c, /images\/a\.jpg/);
  assert.doesNotMatch(c, /ft-dcard/); // 가운데 정렬은 사진·카드가 없으면 시각 칸을 그리지 않는다
  // 좌우 배치에서 사진이 없으면: 학원 사진이 있으면 그 사진(T-98), 없으면 중립 사진 자리(T-95), 빈사진 '강조카드'면 예전 어두운 카드
  assert.match(draw('특장점', 4, { 항목: [{ 제목: 'B' }] }), /class="ft-photo" src="images\/b\.jpg"/);
  assert.match(renderBlock('특장점', 4, { 항목: [{ 제목: 'B' }] }, { ...env, academy: { ...academy, 사진: [] } }), /ft-phold/);
  assert.match(draw('특장점', 4, { 빈사진: '강조카드', 항목: [{ 제목: 'B' }] }), /ft-dcard/);
});

test('특장점: 항목을 비우면 빈 영역으로 빠진다', () => {
  const def = REGISTRY.get('특장점');
  assert.equal(def.emptyWhen({ 항목: [] }), true);
  assert.equal(def.emptyWhen({ 항목: [{ 제목: 'A' }] }), false);
});

test('학원소개 3·8: 새 입력이 없으면 원래 모양과 똑같다', () => {
  const orig = (id, props) => {
    // 등록표의 모양 목록을 잠깐 원래 정의(info.js)의 것으로 바꿔 같은 입력으로 그려 비교한다
    const reg = REGISTRY.get('학원소개');
    const saved = reg.variants;
    reg.variants = 학원소개.variants;
    try { return draw('학원소개', id, props); } finally { reg.variants = saved; }
  };
  for (const id of [3, 8]) for (const props of [{}, { 제목: '소개', 소개: '짧은 글' }]) assert.equal(draw('학원소개', id, props), orig(id, props), `모양 ${id}`);
});

test('학원소개 3 작게 · 8 기호', () => {
  const s = draw('학원소개', 3, { 숫자모양: '작게', 라벨: '01 / ABOUT' });
  assert.match(s, /ab-sm ab-lab-on/);
  assert.match(s, /<dt>12명<\/dt><dd>합격<\/dd>/);
  const m = draw('학원소개', 8, { 기호: '체크', 라벨: '04 / THE SPACE' });
  assert.match(m, /ab-marks/);
  assert.match(m, /04 \/ THE SPACE/);
  assert.match(m, /<b>소수 정예<\/b>/);
});

test('학원소개 새 입력은 검사를 통과하고, 고를 수 없는 값은 알려 준다', () => {
  const site = (props) => ({ 페이지: [{ id: 'home', 제목: '홈', 섹션: [{ type: '학원소개', variant: 3, props }] }] });
  assert.deepEqual(validateSite(site({ 숫자모양: '작게', 기호: '+', 라벨: 'ABOUT' }), academy), []);
  assert.equal(validateSite(site({ 숫자모양: '중간' }), academy).length, 1);
});
