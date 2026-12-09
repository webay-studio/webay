// T-72: 공통 바탕 W0 남은 부분 — 머리배치·영역 바탕 4톤·더보기 링크 줄·조금둥글게 16·모양 배열·묶음 등록.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STYLE_OPTIONS, styleCss, BASE_CSS, contrastRatio, resolveColors, brandPalette, checkStyle } from '../src/style.js';
import { renderSite } from '../src/render.js';
import { validateSite } from '../src/validate.js';
import { REGISTRY, PACKS } from '../src/blocks/index.js';
import { buildRegistry, addShapes } from '../src/blocks/extend.js';
import { applyDesign, shapeAt } from '../editor/designs.js';

const academy = {
  이름: '테스트학원', 전화: '02-111-2222', 주소: '서울시 어딘가 1', 운영시간: '월~금', 로고: '',
  카카오채널: 'https://pf.kakao.com/x', SNS: [], 소개: '소개글', 사진: [], 공지: [], 자료: [], 영상: [],
  과목: [], 특징: [], 강사: [], 커리큘럼: [{ 단계: '기초', 내용: '가' }], 실적: [], 후기: [], 시간표: [], 수강료: [],
};
const site = (secs, 스타일 = {}) => ({ 스타일, 페이지: [{ id: 'home', 제목: '홈', 섹션: secs }] });
const html = (s) => renderSite(s, academy).files['index.html'];
const secTags = (h) => [...h.matchAll(/<section[^>]*class="([^"]+)"/g)].map((m) => m[1].split(' '));

test('새 prop 이 없으면 머리배치·바탕·더보기 흔적이 없다', () => {
  const h = html(site([{ type: '학원소개' }, { type: '커리큘럼' }]));
  assert.doesNotMatch(h, /head-side|tone-|sec-more/);
});

test('① 머리배치 왼쪽제목 → head-side 클래스, CSS 는 넓은 화면에서만 2단', () => {
  const s = site([{ type: '학원소개', props: { 머리배치: '왼쪽제목', 제목: '가', 소개: '나' } }, { type: '커리큘럼', props: { 머리배치: '위아래' } }]);
  assert.deepEqual(validateSite(s, academy), []);
  const [a, b] = secTags(html(s));
  assert.ok(a.includes('head-side'));
  assert.ok(!b.includes('head-side'), '위아래 = 기본 그대로');
  assert.match(BASE_CSS, /@media \(min-width: 768px\) \{\s*\.sec\.head-side \.sec-head \{ display: grid;/);
  assert.match(validateSite(site([{ type: '학원소개', props: { 머리배치: '오른쪽' } }]), academy).join(), /고를 수 있는 값: 위아래 \/ 왼쪽제목/);
});

test('② 바탕 4톤 → 클래스. 어두움은 다크영역과 같은 .dark', () => {
  const s = site(['흰색', '미색', '대표색', '어두움'].map((t) => ({ type: '커리큘럼', props: { 바탕: t } })));
  assert.deepEqual(validateSite(s, academy), []);
  const tags = secTags(html(s));
  assert.deepEqual(tags.map((c) => c.find((x) => /^tone-|^dark$/.test(x))), ['tone-white', 'tone-cream', 'tone-brand', 'dark']);
  assert.match(validateSite(site([{ type: '커리큘럼', props: { 바탕: '빨강' } }]), academy).join(), /흰색 \/ 미색 \/ 대표색 \/ 어두움/);
  assert.ok(validateSite(site([{ type: '제목', props: { 글: '가', 바탕: '미색' } }]), academy).length, '원자 블록은 공통 props 를 받지 않는다');
});

test('② 바탕 규칙 하나: props.바탕 > 다크영역 > 바탕교차, 교차 순번은 그대로 센다', () => {
  const style = { 다크영역: ['커리큘럼'], 바탕교차: '흰색·미색', 섹션배경번갈아: true };
  const s = site([{ type: '학원소개' }, { type: '커리큘럼', props: { 바탕: '흰색' } }, { type: '학원소개', props: { 바탕: '대표색' } }, { type: '학원소개' }], style);
  const [a, b, c, d] = secTags(html(s));
  assert.ok(!a.includes('bg2'));
  assert.ok(b.includes('tone-white') && !b.includes('dark') && !b.includes('bg2') && !b.includes('alt'), `바탕이 이긴다: ${b}`);
  assert.ok(c.includes('tone-brand') && !c.includes('bg2'), c.join(' '));
  assert.ok(d.includes('bg2'), '바탕을 고른 영역도 교차 순번을 세므로 4번째는 bg2');
  const base = secTags(html(site([{ type: '학원소개' }, { type: '커리큘럼' }], style)));
  assert.ok(base[1].includes('dark'), '바탕이 없으면 다크영역 그대로');
});

test('② 대표색 영역: 글·흐린 글·카드 위 글·버튼 대비 4.5 이상 (여러 대표색)', () => {
  for (const brand of ['#2f6fed', '#17253a', '#ffe14d', '#777a5a', '#14807a', '#e35424', '#111111', '#f8d79e', '#7f7f7f', '#2563eb', '#713f44']) {
    const p = brandPalette(brand);
    for (const [what, fg, bg] of [['글', p.on, p.bg], ['흐린 글', p.muted, p.bg], ['카드 위 글', p.on, p.surface], ['카드 위 흐린 글', p.muted, p.surface], ['버튼', p.bg, p.on]]) {
      assert.ok(contrastRatio(fg, bg) >= 4.5, `${brand} ${what}: ${fg} / ${bg} = ${contrastRatio(fg, bg).toFixed(2)}`);
    }
    assert.ok(contrastRatio(p.accent, p.bg) >= 3, `${brand} 강조색`);
    const c = resolveColors({ 대표색: brand });
    assert.ok(contrastRatio(c.cream.brandText, c.cream.bg) >= 4.5, `${brand} 미색 위 대표색 글`);
    assert.ok(contrastRatio(c.text, c.cream.bg) >= 4.5 && contrastRatio(c.muted, c.cream.bg) >= 4.5, `${brand} 미색 위 글`);
    const d = c.dark;
    assert.ok(contrastRatio(d.text, d.bg) >= 4.5 && contrastRatio(d.ink, d.bg) >= 4.5, `${brand} 어두움`);
  }
  // 강조색이 대표색 바탕에서 안 보이면 글자색으로 바꾼다
  assert.equal(brandPalette('#17253a', '#1a2540').accent, '#ffffff');
  assert.equal(brandPalette('#17253a', '#d4a94f').accent, '#d4a94f');
  const css = styleCss({ 대표색: '#17253a' });
  assert.match(css, /--tone-brand-on: #ffffff/);
  assert.match(BASE_CSS, /\.sec\.tone-brand \{[^}]*--brand: var\(--tone-brand-on\)/);
  assert.doesNotMatch(BASE_CSS.match(/\.sec\.tone-brand \{[^}]*\}/)[0], /var\(--brand\)/, '대표색 영역 안에서 --brand 를 자기 자신으로 참조하지 않는다');
});

test('③ 더보기 {글자, 링크} → 영역 아래 링크 줄', () => {
  const s = site([{ type: '커리큘럼', props: { 더보기: { 글자: '과정 전체 보기', 링크: 'course.html' } } }, { type: '학원소개', props: { 더보기: { 링크: '#about' } } }, { type: '시간표', props: { 더보기: { 글자: '링크 없음' } } }]);
  assert.deepEqual(validateSite(s, academy), []);
  const h = html(s);
  assert.match(h, /<p class="sec-more"><a href="course.html">과정 전체 보기<span aria-hidden="true"> ↗<\/span><\/a><\/p><\/div><\/section>/);
  assert.match(h, /<a href="#about">자세히 보기<span/, '글자가 없으면 자세히 보기');
  assert.equal(h.match(/sec-more/g).length, 2, '링크가 없으면 그리지 않는다');
  assert.match(html(site([{ type: '커리큘럼', props: { 더보기: { 링크: 'javascript:alert(1)' } } }])), /<a href="#">/, '위험한 주소는 막는다');
  const bad = validateSite(site([{ type: '커리큘럼', props: { 더보기: '자세히' } }, { type: '커리큘럼', props: { 더보기: { 주소: 'x' } } }]), academy).join('\n');
  assert.match(bad, /\{ \} 객체여야/);
  assert.match(bad, /props\.더보기\.주소: 없는 항목/);
});

test('④ 모서리 조금둥글게 = 16px', () => {
  assert.equal(STYLE_OPTIONS.모서리.조금둥글게, '16px');
  assert.deepEqual(checkStyle({ 모서리: '조금둥글게' }, 'x'), []);
  assert.match(styleCss({ 모서리: '조금둥글게' }), /--radius: 16px/);
  assert.equal(STYLE_OPTIONS.모서리.많이둥글게, '22px', '많이둥글게는 남긴다');
});

test('⑤ 디자인 모양 배열: 한 페이지에서 나온 순서대로, 넘치면 마지막 번호', () => {
  assert.equal(shapeAt(3, 5), 3);
  assert.equal(shapeAt([1, 2], 0), 1);
  assert.equal(shapeAt([1, 2], 1), 2);
  assert.equal(shapeAt([1, 2], 4), 2);
  const s = { 스타일: {}, 페이지: [
    { id: 'home', 제목: '홈', 섹션: [{ type: '커리큘럼', variant: 1 }, { type: '학원소개' }, { type: '커리큘럼', variant: 1 }, { type: '커리큘럼' }] },
    { id: 'b', 제목: '둘', 섹션: [{ type: '커리큘럼' }] },
  ] };
  const out = applyDesign(s, { 스타일: {}, 모양: { 커리큘럼: [2, 3], 학원소개: 2 } });
  assert.deepEqual(out.페이지[0].섹션.map((x) => x.variant), [2, 2, 3, 3]);
  assert.equal(out.페이지[1].섹션[0].variant, 2, '페이지마다 처음부터 센다');
  const one = applyDesign(s, { 스타일: {}, 모양: { 커리큘럼: 4 } });
  assert.deepEqual(one.페이지[0].섹션.filter((x) => x.type === '커리큘럼').map((x) => x.variant), [4, 4, 4], '번호 하나면 지금처럼 전부');
});

test('⑥ 묶음 등록: 새 블록·기존 블록에 모양 더하기·고치기, 겹치면 에러', () => {
  assert.equal(PACKS.length, 9, 'top10 묶음 파일 W1~W9');
  const base = [...REGISTRY.values()].filter((b) => b.type === '커리큘럼' || b.type === '제목');
  const cur = base.find((b) => b.type === '커리큘럼');
  const n = cur.variants.length;
  const newBlock = { type: '시험블록', kind: 'section', slug: 'tst', label: '시험', inputs: {}, css: '.sec-tst{}', variants: [{ id: 1, name: '하나', html: (c) => c.wrap('시험') }] };
  const reg = buildRegistry(base, [
    ['a', { blocks: [newBlock] }],
    ['b', { shapes: [{ type: '커리큘럼', variants: [{ id: 901, name: '새', html: (c) => c.wrap('새 모양') }], css: '.sec-curriculum.v901{}' }] }],
    ['c', { shapes: [{ type: '시험블록', variants: [{ id: 2, name: '둘', html: (c) => c.wrap('둘') }] }] }],
  ]);
  assert.ok(reg.has('시험블록'));
  assert.equal(reg.get('시험블록').variants.length, 2, '다른 파일의 새 블록에도 모양을 붙일 수 있다');
  assert.equal(reg.get('커리큘럼').variants.length, n + 1);
  assert.match(reg.get('커리큘럼').css, /v901/);
  assert.equal(cur.variants.length, n, '원래 정의는 그대로');
  assert.throws(() => buildRegistry(base, [['x', { blocks: [{ ...newBlock, type: '커리큘럼' }] }]]), /이미 있습니다/);
  assert.throws(() => addShapes(reg, { type: '커리큘럼', variants: [{ id: 1, name: '겹침', html: () => '' }] }, 'w9'), /w9: 커리큘럼 모양 1 번은 이미 있습니다/);
  assert.throws(() => addShapes(reg, { type: '없는블록', variants: [] }, 'w9'), /없습니다/);
  addShapes(reg, { type: '커리큘럼', variants: [{ id: 1, replace: true, name: '고친 1', html: (c) => c.wrap('고침') }] }, 'w7');
  const v1 = reg.get('커리큘럼').variants.find((v) => v.id === 1);
  assert.equal(v1.name, '고친 1');
  assert.ok(!('replace' in v1));
  assert.throws(() => addShapes(reg, { type: '커리큘럼', variants: [{ id: 999, replace: true, html: () => '' }] }, 'w7'), /없어서 고칠 수 없습니다/);
});
