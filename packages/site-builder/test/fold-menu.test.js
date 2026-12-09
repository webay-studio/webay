// 상단메뉴 휴대폰 접기 (T-161, T-163): 모든 모양이 ☰ 단추(aria-expanded)로 접히고, 컴퓨터 폭 규칙은 그대로다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGISTRY } from '../src/blocks/index.js';
import { renderBlock, renderSite } from '../src/render.js';
import { foldMenu, FOLD_JS } from '../src/fold.js';

const academy = {
  이름: '테스트학원', 전화: '02-111-2222', 주소: '서울시 어딘가 1', 운영시간: '월~금', 로고: 'images/l.png',
  카카오채널: 'https://pf.kakao.com/x', 소개: '소개글', 사진: ['images/b.jpg'],
};
const pages = [{ id: 'home', 제목: '홈', file: 'index.html' }, { id: 'about', 제목: '학원 소개', file: 'about.html' }];
const env = { academy, pages, page: { id: 'home', 제목: '홈' }, alt: false, inner: false };
const def = REGISTRY.get('상단메뉴');
const props = { 메뉴: [{ 글자: '홈', 링크: 'index.html', 현재: true }, { 글자: '학원 소개', 링크: 'about.html' }] };

// 휴대폰에서는 모든 모양이 ☰ 하나: 단추는 늘 하나 붙고, 모양이 가진 햄버거 서랍은 숨기거나(fold-off)
// 메뉴가 서랍 안에만 있으면 그 서랍을 새 ☰ 가 연다(fold-drawer).
test('상단메뉴 모양마다 ☰ 단추가 정확히 하나, 로고 줄에 있고 메뉴를 가리킨다', () => {
  for (const v of def.variants) {
    const html = renderBlock('상단메뉴', v.id, props, env);
    const btns = html.match(/<button [^>]*class="fold-btn"[^>]*>/g) ?? [];
    assert.equal(btns.length, 1, `변형 ${v.id} 단추 수`);
    assert.match(btns[0], /aria-expanded="false"/, `변형 ${v.id} aria-expanded`);
    assert.match(html, /^<(header|section) class="fold /, `변형 ${v.id} fold 표시`);
    assert.match(html, /class="[^"]*\bfold-row\b/, `변형 ${v.id} 로고 줄 표시`);
    const target = btns[0].match(/aria-controls="([^"]+)"/)[1];
    assert.match(html, new RegExp(`<(nav id="${target}"[^>]*class="[^"]*fold-menu|details id="${target}"[^>]*class="[^"]*fold-drawer)`), `변형 ${v.id} 가리키는 메뉴`);
    // 자체 햄버거 서랍은 모두 숨김(fold-off) 또는 새 ☰ 가 여는 서랍(fold-drawer) 둘 중 하나
    for (const d of html.match(/<details [^>]*class="[^"]*\bburger\b[^"]*"[^>]*>|<details [^>]*class="[^"]*(?:nx|n5)-burger[^"]*"[^>]*>/g) ?? []) {
      assert.match(d, /fold-(off|drawer)/, `변형 ${v.id} 자체 ☰ 처리: ${d}`);
    }
  }
});

test('☰ 단추는 로고 줄 안, 로고 뒤(오른쪽)에 있다', () => {
  const html = renderBlock('상단메뉴', 1, props, env);
  const row = html.match(/<div class="nav-in fold-row">/);
  assert.ok(row, '로고 줄에 fold-row 표시');
  const logo = html.indexOf('class="a-logo');
  const btn = html.indexOf('class="fold-btn');
  const rowEnd = html.indexOf('</div>', btn);
  assert.ok(logo < btn && btn < rowEnd, '단추가 로고 뒤, 줄 끝에 있다');
});

test('메뉴 여섯 개 이상도 모두 펼친 메뉴 안에 든다', () => {
  const names = ['홈', '학원 소개', '강사', '커리큘럼', '시간표', '상담', '공지'];
  const menu = { 메뉴: names.map((g, i) => ({ 글자: g, 링크: `p${i}.html` })) };
  const html = renderBlock('상단메뉴', 1, menu, env);
  const navHtml = html.match(/<nav [^>]*fold-menu[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.equal((navHtml.match(/<a /g) ?? []).length, names.length);
});

test('메뉴가 서랍 안에만 있으면 서랍 단추를 숨기고 새 ☰ 가 그 서랍을 연다', () => {
  const html = foldMenu('<header class="sec-nav v3"><div class="row"><span class="a-logo">로고</span><details class="burger"><summary>≡</summary><nav>a</nav></details></div></header>', 'x');
  assert.match(html, /<details id="fold-x" class="burger fold-drawer">/);
  assert.equal((html.match(/class="fold-btn"/g) ?? []).length, 1);
  assert.match(html, /aria-controls="fold-x"/);
});

test('메뉴 nav 가 따로 있으면 자체 햄버거 서랍은 휴대폰에서 숨긴다', () => {
  const html = foldMenu('<header class="sec-nav v3"><div class="row"><span class="a-logo">로고</span><details class="burger"><summary>≡</summary><nav>a</nav></details></div><nav><a>홈</a></nav></header>', 'x');
  assert.match(html, /<details class="burger fold-off">/);
  assert.match(html, /<nav id="fold-x" class="fold-menu">/);
});

test('단추 id 는 페이지 이름을 정리해서 쓴다', () => {
  const html = foldMenu('<header class="sec-nav v1"><nav>a</nav></header>', 'home/../x 1-1');
  assert.match(html, /aria-controls="fold-homex1-1"/);
});

test('페이지 파일에 접기 CSS·스크립트가 들어가고, 펼침은 Esc 로도 닫힌다', () => {
  const site = { 페이지: [{ id: 'home', 제목: '홈', 섹션: [{ type: '상단메뉴', variant: 1, props }] }], 스타일: {} };
  const { files } = renderSite(site, academy);
  assert.match(files['index.html'], /<script>/);
  assert.match(files['index.html'], /class="fold-btn"/);
  assert.match(files['style.css'], /sec-nav\.fold\.nx-open nav\.fold-menu/);
  assert.match(FOLD_JS, /Escape/);
});

// T-165: 자체 ☰ 는 메뉴(nav)를 감싼 햄버거 서랍만 본다. 메뉴 없는 햄버거 서랍과 장소 고르기 같은 펼침은 그대로 둔다.
test('메뉴를 감싸지 않은 햄버거 서랍과 장소 고르기 펼침은 건드리지 않는다', () => {
  const noNav = foldMenu('<header class="sec-nav v3"><div class="row"><span class="a-logo">로고</span><details class="burger"><summary>≡</summary><p>x</p></details></div><nav><a>홈</a></nav></header>', 'y');
  assert.match(noNav, /<details class="burger">/);
  assert.equal((noNav.match(/class="fold-btn"/g) ?? []).length, 1);
  const pick = foldMenu('<header class="sec-nav v3"><div class="row"><span class="a-logo">로고</span><details class="n5-pick"><summary>장소</summary><div>x</div></details></div></header>', 'z');
  assert.match(pick, /<details class="n5-pick">/);
});
