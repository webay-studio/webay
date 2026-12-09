import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, compile } from '../src/build.js';
import { REGISTRY, ALL_PACKS as PACKS } from '../src/blocks/index.js';
import { renderSite, renderBlock } from '../src/render.js';
import { validateSite, validateAcademy } from '../src/validate.js';
import { parseJson, SiteError } from '../src/errors.js';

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
const mk = (섹션, 스타일) => ({ 스타일, 페이지: [{ id: 'home', 제목: '홈', 섹션 }] });
const html = (섹션, 스타일, a = academy) => renderSite(mk(섹션, 스타일), a).files['index.html'];

test('원자 7종·뼈대 섹션 5종 + 신뢰·정보·보조 섹션 14종이 등록되어 있다', () => {
  const atoms = [...REGISTRY.values()].filter((b) => b.kind === 'atom').map((b) => b.type);
  const secs = [...REGISTRY.values()].filter((b) => b.kind === 'section').map((b) => b.type);
  assert.deepEqual(atoms.sort(), ['로고', '버튼', '본문', '사진', '전화', '제목', '주소'].sort());
  const expected = ['공지소식', '메인배너', '상단메뉴', '상담신청', '푸터', '강사소개', '합격실적', '후기', '갤러리', '지도', '커리큘럼', '시간표', '수강료', '학원소개', '카카오상담', '영상', '자료실', '팝업', '상담폼'];
  // TOP 10 묶음(src/blocks/top10)이 더한 새 블록은 기본 19종 목록과 따로 센다
  const packed = PACKS.flatMap(([, p]) => (p.blocks ?? []).map((b) => b.type));
  assert.deepEqual(secs.filter((t) => !packed.includes(t)).sort(), expected.sort());
});

const atomProps = {
  제목: { 글: '제목입니다' }, 본문: { 글: '본문<b>' }, 사진: { 그림: 'images/a.png', 설명: '설명' },
  버튼: { 글자: '눌러요', 링크: 'https://x.kr' }, 전화: {}, 주소: {}, 로고: {},
};
for (const def of REGISTRY.values()) {
  for (const v of def.variants) {
    test(`${def.type} 변형 ${v.id}(${v.name}) 그려진다`, () => {
      const out = html([{ type: def.type, variant: v.id, show: true, props: def.kind === 'atom' ? atomProps[def.type] : undefined }]);
      assert.match(out, new RegExp(`v${v.id}|class="a-`));
      assert.doesNotMatch(out, /<section[^>]*><div class="sec-inner"><\/div>/); // 빈 섹션 아님
      assert.ok(out.length > 200);
      assert.doesNotMatch(out, /undefined|\[object/);
    });
  }
}

test('변형을 바꾸면 결과가 달라진다', () => {
  const a = html([{ type: '푸터', variant: 1 }]);
  const b = html([{ type: '푸터', variant: 3 }]);
  assert.notEqual(a, b);
  assert.match(a, /sec-footer v1/);
  assert.match(b, /sec-footer v3/);
});

test('블록 순서가 결과에 반영된다', () => {
  const o = html([{ type: '상단메뉴' }, { type: '푸터' }]);
  assert.ok(o.indexOf('sec-nav') < o.indexOf('sec-footer'));
  const r = html([{ type: '푸터' }, { type: '상단메뉴' }]);
  assert.ok(r.indexOf('sec-footer') < r.indexOf('sec-nav'));
});

test('show:false 이면 그리지 않는다', () => {
  assert.doesNotMatch(html([{ type: '푸터', show: false }, { type: '상단메뉴' }]), /sec-footer/);
});

test('공통 스타일이 CSS 변수로 반영된다', () => {
  const css = renderSite(mk([{ type: '푸터' }], { 대표색: '#ff0000', 글꼴: '명조', 모서리: '각지게', 간격: '넉넉', 배경: '연한회색' }), academy).files['style.css'];
  assert.match(css, /--brand: #ff0000/);
  assert.match(css, /--font: 'Noto Serif KR'/);
  assert.match(css, /--radius: 0px/);
  assert.match(css, /--gap: 96px/);
  assert.match(css, /--bg: #f4f5f7/);
});

test('학원 정보가 {학원.이름} 참조와 기본값으로 들어간다', () => {
  const o = html([{ type: '메인배너', variant: 3, props: { 제목: '환영: {학원.이름}' } }]);
  assert.match(o, /환영: 테스트학원/);
  assert.match(o, /소개글/);
});

test('직접 쓴 props 가 기본값보다 우선한다', () => {
  assert.match(html([{ type: '상담신청', props: { 제목: '내 제목' } }]), /내 제목/);
});

test('HTML 은 이스케이프되고 위험한 링크는 막는다', () => {
  const o = html([{ type: '버튼', props: { 글자: '<script>x</script>', 링크: 'javascript:alert(1)' } }]);
  assert.doesNotMatch(o, /<script>x/);
  assert.doesNotMatch(o, /href="javascript/);
});

test('상단 메뉴는 페이지 목록에서 자동 생성된다', () => {
  const site = { 페이지: [{ id: 'home', 제목: '홈', 섹션: [{ type: '상단메뉴' }] }, { id: 'info', 제목: '소개', 섹션: [{ type: '상단메뉴' }] }] };
  const f = renderSite(site, academy).files;
  assert.match(f['index.html'], /href="info.html"/);
  assert.match(f['info.html'], /href="index.html"[^>]*>홈/);
  assert.match(f['info.html'], /aria-current="page">소개/);
});

test('공지 목록: 고정 공지가 먼저, 비어 있으면 섹션이 빠지고 경고', () => {
  const o = html([{ type: '공지소식', variant: 1 }]);
  assert.ok(o.indexOf('둘째') < o.indexOf('첫 공지'));
  const r = renderSite(mk([{ type: '공지소식' }]), { ...academy, 공지: [] });
  assert.doesNotMatch(r.files['index.html'], /sec-notice/);
  assert.equal(r.warnings.length, 1);
  assert.match(r.warnings[0], /공지/);
});

test('섹션 배경 번갈아 칠하기', () => {
  const o = html([{ type: '메인배너', variant: 3 }, { type: '상담신청', variant: 1 }, { type: '공지소식' }], { 섹션배경번갈아: true });
  assert.match(o, /class="alt-bg"/);
  assert.equal((o.match(/ alt"/g) ?? []).length, 1);
});

// ── 검사 ──
const goodSite = mk([{ type: '푸터', variant: 1 }]);
test('올바른 입력은 문제 없다', () => {
  assert.deepEqual(validateSite(goodSite, academy), []);
  assert.deepEqual(validateAcademy(academy), []);
});

test('틀린 사이트.json 은 위치와 고를 값을 알려 준다', () => {
  const bad = { 스타일: { 대표색: 'red', 모서리: '동글', 없는항목: 1 }, 페이지: [{ id: 'Home', 제목: '홈', 섹션: [{ type: '푸터', variant: 99 }, { type: '없는블록' }, { type: '제목', props: {} }, { type: '버튼', props: { 글자: 5, 이상한: 1 } }] }] };
  const p = validateSite(bad, academy).join('\n');
  assert.match(p, /대표색: #2f6fed 같은 색 코드/);
  assert.match(p, /모서리: "동글".*각지게 \/ 둥글게 \/ 많이둥글게/);
  assert.match(p, /"없는항목"은\(는\) 없는 스타일/);
  assert.match(p, /"id"는 영문 소문자/);
  assert.match(p, /섹션\[1\]\(푸터\): variant 99는 없습니다.*1\(한 줄\)/);
  assert.match(p, /"없는블록"은\(는\) 없는 블록/);
  assert.match(p, /꼭 필요한 입력 "글"/);
  assert.match(p, /props.글자: 글자여야/);
  assert.match(p, /props.이상한는 없는 입력 항목/);
});

test('없는 {학원.xxx} 참조를 잡는다', () => {
  const s = mk([{ type: '메인배너', props: { 제목: '{학원.이륾}' } }]);
  assert.match(validateSite(s, academy).join(), /\{학원\.이륾\}.*없는 참조/);
});

test('학원.json 에 필수 항목이 없으면 알려 준다', () => {
  const p = validateAcademy({ 이름: '', 공지: 3, 이상: 1 }).join('\n');
  assert.match(p, /이름: 꼭 필요/);
  assert.match(p, /전화: 꼭 필요/);
  assert.match(p, /주소: 꼭 필요/);
  assert.match(p, /공지: \[ \] 목록/);
  assert.match(p, /"이상": 없는 항목/);
});

test('JSON 문법 오류는 줄 번호를 알려 준다', () => {
  assert.throws(() => parseJson('{\n  "a": 1,\n  "b": }', '사이트.json'), (e) => e instanceof SiteError && /사이트\.json/.test(e.message) && /3번째 줄/.test(e.message));
});

// ── 내보내기 ──
async function tmpProject(site, a = academy) {
  const dir = await mkdtemp(join(tmpdir(), 'sb-'));
  await writeFile(join(dir, '사이트.json'), typeof site === 'string' ? site : JSON.stringify(site));
  await writeFile(join(dir, '학원.json'), typeof a === 'string' ? a : JSON.stringify(a));
  await mkdir(join(dir, 'images'));
  await writeFile(join(dir, 'images', 'l.png'), 'x');
  return dir;
}

test('폴더 내보내기: html·css·images 가 만들어진다', async () => {
  const dir = await tmpProject(goodSite);
  const out = join(dir, 'out');
  await build(dir, out);
  assert.ok(existsSync(join(out, 'index.html')));
  assert.ok(existsSync(join(out, 'style.css')));
  assert.ok(existsSync(join(out, 'images', 'l.png')));
  assert.match(await readFile(join(out, 'index.html'), 'utf8'), /<html lang="ko">/);
});

test('깨진 json 을 넣으면 SiteError', async () => {
  await assert.rejects(compile(await tmpProject('{ "페이지": [ }')), SiteError);
  await assert.rejects(compile(await tmpProject(goodSite, { 이름: 'x' })), /전화: 꼭 필요/);
  await assert.rejects(compile('/없는/폴더'), /파일이 없습니다/);
});

test('샘플 학원이 그대로 빌드된다', async () => {
  const r = await compile(fileURLToPath(new URL('../samples/예시학원', import.meta.url)));
  assert.ok(r.files['index.html'].includes('별빛수학학원'));
  assert.deepEqual(r.warnings, []);
});

test('renderBlock 직접 호출', () => {
  const o = renderBlock('전화', 3, {}, { academy, pages: [], page: {}, alt: false, inner: true });
  assert.match(o, /tel:021112222/);
});

// ── 3~5단계 블록 ──
const has = (섹션, re) => assert.match(html(섹션), re);
test('강사: 대표 강사 크게 / 카드 모양', () => {
  has([{ type: '강사소개', variant: 3 }], /tr-lead[\s\S]*tc2/);
  has([{ type: '강사소개', variant: 2, props: { 카드: 3 } }], /tc3/);
  has([{ type: '강사소개', variant: 2, props: { 카드: 1 } }], /images\/t\.jpg/);
});
test('실적·후기·갤러리·지도 내용이 들어간다', () => {
  has([{ type: '합격실적', variant: 1 }], /서울대 합격[\s\S]*12명/);
  has([{ type: '후기', variant: 1, props: { 카드: 1 } }], /★★★★★[\s\S]*성적이 올랐어요/);
  has([{ type: '갤러리', variant: 3 }], /gl-big/);
  has([{ type: '지도', variant: 2 }], /map\.naver\.com\/p\/search\/%EC/);
  has([{ type: '지도', variant: 3, props: { 지도링크: 'https://my.map/x', 교통: '2호선 1번 출구' } }], /2호선[\s\S]*my\.map/);
});
test('시간표 요일 표는 요일별 칸에 반을 넣는다', () => {
  const o = html([{ type: '시간표', variant: 1 }]);
  assert.match(o, /<th>월<\/th>/);
  assert.match(o, /<th>목<\/th>/);
  assert.doesNotMatch(o, /<th>일<\/th>/);
  assert.equal((o.match(/중등A/g) ?? []).length, 3); // 월·수·금
});
test('수강료: 모양 3은 데이터 없이도 나온다 / 1은 없으면 빠진다', () => {
  const a = { ...academy, 수강료: [] };
  assert.match(html([{ type: '수강료', variant: 3 }], undefined, a), /상담 후 안내/);
  assert.doesNotMatch(html([{ type: '수강료', variant: 1 }], undefined, a), /sec-fees/);
});
test('학원소개 세 모양과 숫자로 소개', () => {
  has([{ type: '학원소개', variant: 1 }], /소개글/);
  has([{ type: '학원소개', variant: 2 }], /소수 정예/);
  has([{ type: '학원소개', variant: 3 }], /12명/);
});
test('카카오: 채널 없으면 빠진다, 영상은 유튜브 임베드', () => {
  has([{ type: '카카오상담', variant: 1 }], /pf\.kakao\.com/);
  const r = renderSite(mk([{ type: '카카오상담' }]), { ...academy, 카카오채널: undefined });
  assert.doesNotMatch(r.files['index.html'], /sec-kakao/);
  has([{ type: '영상', variant: 2 }], /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ[\s\S]*external|example\.com\/v/);
});
test('자료실·팝업', () => {
  const o = html([{ type: '자료실', variant: 1 }]);
  assert.ok(o.indexOf('공지 자료') < o.indexOf('기출 자료'));
  has([{ type: '팝업', variant: 2, props: { 제목: '특강' } }], /pop-close[\s\S]*특강/);
});
test('상담폼: 기본은 꺼져 있고, 켜면 보낼주소 없음을 경고한다', () => {
  const off = renderSite(mk([{ type: '상담폼' }]), academy);
  assert.doesNotMatch(off.files['index.html'], /<form/);
  assert.deepEqual(off.warnings, []);
  const on = renderSite(mk([{ type: '상담폼', show: true }]), academy);
  assert.match(on.files['index.html'], /<form[^>]*action="#"/);
  assert.match(on.warnings.join(), /보낼주소/);
  const set = renderSite(mk([{ type: '상담폼', show: true, props: { 보낼주소: 'https://forms.example/s' } }]), academy);
  assert.match(set.files['index.html'], /action="https:\/\/forms\.example\/s"/);
  assert.deepEqual(set.warnings, []);
});
test('카드 모양 값이 범위 밖이면 오류', () => {
  assert.match(validateSite(mk([{ type: '강사소개', props: { 카드: 7 } }]), academy).join(), /고를 수 있는 값: 1 \/ 2 \/ 3/);
});

// ── 시작용 예시 6종 ──
import { readdirSync } from 'node:fs';
const samplesDir = fileURLToPath(new URL('../samples/', import.meta.url));
const starters = readdirSync(samplesDir).filter((d) => d.startsWith('시작용-'));
test('시작용 예시 6종이 있고 모두 경고 없이 빌드된다', async () => {
  assert.equal(starters.length, 6);
  for (const d of starters) {
    const r = await compile(join(samplesDir, d));
    assert.equal(r.site.페이지.length, 6, d);
    assert.deepEqual(r.warnings.filter((w) => !/상담폼|보낼주소/.test(w)), [], d);
    assert.deepEqual(Object.keys(r.files).filter((f) => f.endsWith('.html')).length, 6, d);
  }
});
