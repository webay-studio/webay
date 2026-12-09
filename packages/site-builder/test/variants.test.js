// 변형 늘리기 준비: 모든 변형 렌더·모양 바꾸기 목록, usage(N곳 사용) 표시, 빈도순 정렬, 파라미터 변형 도우미.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGISTRY, ALL_PACKS as PACKS } from '../src/blocks/index.js';
import { renderBlock } from '../src/render.js';
import { paramVariant, PARAM_CSS } from '../src/blocks/variants.js';
import { buildSchema } from '../editor/server.js';
import { usageLabel, sortByUsage, cleanUsage, COLOR_SETS, FONT_SETS } from '../editor/public/data.js';

// 모든 섹션이 빈 목록 없이 그려지도록 내용이 채워진 학원 정보(site-builder.test.js 와 같은 모양)
const academy = {
  이름: '테스트학원', 전화: '02-111-2222', 주소: '서울시 어딘가 1', 운영시간: '월~금', 로고: 'images/l.png',
  카카오채널: 'https://pf.kakao.com/x', SNS: ['https://blog.naver.com/a'], 소개: '소개글', 사진: ['images/b.jpg'],
  공지: [{ 날짜: '2026.01.01', 제목: '첫 공지' }, { 날짜: '2026.01.02', 제목: '둘째', 고정: true }],
  특징: [{ 제목: '소수 정예', 글: '반당 8명', 아이콘: '👥' }, { 제목: '맞춤 관리', 글: '개별 피드백' }],
  강사: [{ 이름: '김선생', 사진: 'images/t.jpg', 약력: ['서울대 졸업'], 과목: ['수학'], 대표: true }, { 이름: '이선생', 약력: ['10년 경력'], 과목: ['영어'] }],
  실적: [{ 제목: '서울대 합격', 글: '2026학년도', 연도: '2026', 숫자: '12명' }, { 제목: '의대 합격', 글: '수시', 연도: '2025', 숫자: '5명' }],
  후기: [{ 글: '성적이 올랐어요', 별점: 5, 이름: '김OO 학부모', 태그: '중2' }, { 글: '친절해요', 별점: 4 }],
  커리큘럼: [{ 단계: 1, 제목: '개념', 대상: '중1', 글: '기초 다지기' }, { 단계: 2, 제목: '심화', 글: '문제 풀이' }],
  시간표: [{ 반: '중등A', 요일: '월·수·금', 시간: '16:00~18:00', 대상: '중등' }, { 반: '고등B', 요일: ['화', '목'], 시간: '19:00~22:00', 대상: '고등' }],
  수강료: [{ 과정: '중등 정규', 횟수: '주 3회', 금액: '30만원', 글: '교재비 별도' }],
  영상: ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', { 주소: 'https://example.com/v', 제목: '외부 영상' }],
  자료: [{ 제목: '기출 자료', 날짜: '2026.01.03', 첨부: 'a.pdf', 링크: 'files/a.pdf' }, { 제목: '공지 자료', 고정: true }],
};
const env = { academy, pages: [], page: { id: 'home', 제목: '홈' }, alt: false, inner: false };
const sections = [...REGISTRY.values()].filter((b) => b.kind === 'section');

test('섹션 19종의 모든 변형이 렌더되고 모양 바꾸기 목록에 그대로 나온다', () => {
  // 기본 19종 + TOP 10 묶음(src/blocks/top10)이 더한 새 블록
  assert.equal(sections.length, 19 + PACKS.flatMap(([, p]) => p.blocks ?? []).filter((b) => b.kind === 'section').length);
  const schema = buildSchema();
  for (const def of sections) {
    const shown = schema.blocks.find((b) => b.type === def.type);
    assert.deepEqual(shown.variants.map((v) => v.id), def.variants.map((v) => v.id), def.type);
    assert.deepEqual(shown.variants.map((v) => v.name), def.variants.map((v) => v.name), def.type);
    for (const v of def.variants) {
      const html = renderBlock(def.type, v.id, def.sample ?? {}, env);
      assert.match(html, new RegExp(`class="[^"]*\\bv${v.id}\\b`), `${def.type} 변형 ${v.id}`);
    }
  }
});

test('usage 필드가 있으면 모양 바꾸기에 N곳 사용으로 표시되고, 없으면 표시하지 않는다', () => {
  const def = REGISTRY.get('푸터');
  const saved = def.variants[0];
  def.variants[0] = { ...saved, usage: 4, source: '시안 A' };
  try {
    const v = buildSchema().blocks.find((b) => b.type === '푸터').variants[0];
    assert.equal(v.usage, 4);
    assert.equal(v.source, '시안 A');
    assert.equal(usageLabel(v), '4곳 사용');
  } finally {
    def.variants[0] = saved;
  }
  const plain = buildSchema().blocks.find((b) => b.type === '푸터').variants[0];
  assert.equal('usage' in plain, false);
  assert.equal(usageLabel(plain), '');
});

test('usage 가 정수가 아니거나 음수면 무시한다', () => {
  assert.equal(cleanUsage(2.5), undefined);
  assert.equal(cleanUsage(-1), undefined);
  assert.equal(cleanUsage('3'), undefined);
  assert.equal(cleanUsage(0), 0);
  assert.equal(usageLabel({ usage: -1 }), '');
  assert.equal(usageLabel({ usage: 0 }), '0곳 사용');
});

test('색 조합·글꼴 모음은 usage 많은 순으로 정렬되고, 없으면 원래 순서를 지킨다', () => {
  const list = [{ n: 'a' }, { n: 'b', usage: 2 }, { n: 'c', usage: 5 }, { n: 'd', usage: 2 }, { n: 'e', usage: -1 }];
  assert.deepEqual(sortByUsage(list).map((x) => x.n), ['c', 'b', 'd', 'a', 'e']);
  assert.deepEqual(list.map((x) => x.n), ['a', 'b', 'c', 'd', 'e'], '원본은 바뀌지 않는다');
  assert.deepEqual(sortByUsage(COLOR_SETS).map((x) => x.name), COLOR_SETS.map((x) => x.name));
  assert.deepEqual(sortByUsage(FONT_SETS).map((x) => x.key), FONT_SETS.map((x) => x.key));
});

test('파라미터 변형 도우미: pv-* 클래스가 붙고, 잘못된 값은 바로 거절한다', () => {
  const v = paramVariant({
    id: 9, name: '테스트', body: () => '<p>안쪽</p>',
    params: { cols: 3, photo: 'side', card: 'plain', align: 'center', bg: 'tint' }, usage: 2, source: '시안',
  });
  const out = v.html({ wrap: (inner, extra) => `<section class="sec ${extra}">${inner}</section>` });
  assert.match(out, /class="sec pv-cols-3 pv-photo-side pv-card-plain pv-align-center pv-bg-tint"/);
  assert.equal(v.usage, 2);
  assert.equal(v.source, '시안');
  assert.throws(() => paramVariant({ id: 9, name: 'x', body: () => '', params: { cols: 5 } }), /cols 값은/);
  assert.throws(() => paramVariant({ id: 9, name: 'x', body: () => '', params: { 색: 'red' } }), /알 수 없는/);
  assert.throws(() => paramVariant({ id: 9, name: 'x', body: () => '', usage: -1 }), /usage/);
  assert.match(PARAM_CSS, /\.sec\.pv-cols-3/);
});
