// 상단메뉴 휴대폰 접기 (T-161, T-162, T-163). 모든 상단메뉴 모양(variants)에 입힌다.
// 휴대폰 폭(720px 이하)에서만 적용되고, 컴퓨터 폭은 예전 그대로다.
// 휴대폰에서는 모든 모양이 같은 틀을 따른다:
//   첫 줄 = 로고 + (상담 단추) + 오른쪽 끝 ☰ 하나. ☰를 누르면 그 줄 아래로 전체 폭 세로 메뉴가 펼쳐진다.
// - 메뉴(nav)가 있으면 그 nav 를 접고, 모양이 가진 햄버거 서랍(details.*burger)은 휴대폰에서 숨긴다(☰ 가 두 개 되지 않게).
// - 메뉴가 서랍 안에만 있으면(햄버거형) 서랍의 자체 단추를 숨기고, 새 ☰ 가 서랍을 연다.
// - 지점 고르기·전체 과정 같은 다른 펼침(details)은 메뉴가 아니므로 그대로 둔다.
// 접기·펼치기는 aria-expanded 로 알리고, 단추는 <button> 이라 Tab·Enter·Space·Esc 로 쓸 수 있다.

const TOKEN = /<(\/?)(nav|details)\b([^>]*)>/g;
// 원래 디자인이 휴대폰에서 이미 숨기는 메뉴(바로가기·보조 줄). 여기에 단추를 달면 숨긴 것을 다시 펼치게 되므로 뺀다.
const HIDDEN_ON_PHONE = /\bclass="[^"]*\b(?:nx-quick|q4-util)\b/;
// 모양이 가진 햄버거 서랍
const DRAWER = /\sclass="(?:[^"]*\s)?(?:nx-|n5-)?burger(?:\s|")/;
// 얇은 세 줄 ☰ (굵은 막대 대신 1.6 선 세 개)
const ICON = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';

/** 여는 태그의 class 에 이름을 더한다. */
function addClass(tag, cls) {
  const m = tag.match(/\sclass="([^"]*)"/);
  if (m) return tag.replace(m[0], ` class="${m[1]} ${cls}"`);
  return tag.replace(/^<(\w+)/, `<$1 class="${cls}"`);
}

/**
 * 로고(a-logo)를 감싸는 머리띠 줄: 헤더 바로 아래에 있는 가장 바깥 div.
 * 없으면 null (헤더 자체가 줄이 된다).
 */
function logoRow(html) {
  const logo = html.search(/class="[^"]*\ba-logo\b/);
  if (logo < 0) return null;
  const stack = [];
  let best = null;
  for (const m of html.matchAll(/<(\/?)div\b[^>]*>/g)) {
    if (!m[1]) { stack.push(m); continue; }
    const open = stack.pop();
    if (open && open.index < logo && m.index > logo && (!best || open.index < best.open.index)) best = { open, close: m };
  }
  return best;
}

/**
 * 상단메뉴 헤더 HTML 에 휴대폰 접기 단추를 더한다.
 * @param {string} html  변형이 만든 <header class="sec-nav …">…</header>
 * @param {string} key   페이지·변형으로 만든 짧은 이름 (id 가 겹치지 않게)
 */
export function foldMenu(html, key) {
  if (!/^<(?:header|section) class="[^"]*\bsec-nav\b/.test(html)) return html;

  const navs = [];
  const drawers = [];
  let depth = 0;
  for (const m of html.matchAll(TOKEN)) {
    const [, slash, name, attrs] = m;
    if (name === 'details') {
      // 메뉴(nav)를 감싼 햄버거 서랍만 자체 ☰ 로 본다. 메뉴 없는 서랍·장소 고르기 같은 펼침은 건드리지 않는다 (T-165)
      if (!slash && DRAWER.test(attrs) && /<nav\b/.test(html.slice(m.index, html.indexOf('</details>', m.index)))) drawers.push(m);
      depth += slash ? -1 : 1;
    } else if (!slash && depth === 0 && !HIDDEN_ON_PHONE.test(attrs)) navs.push(m);
  }
  // 메뉴가 여럿이면(과목 탭·소식 탭 등) 링크가 가장 많은 것 하나만 주 메뉴로 접는다. 나머지는 원래 휴대폰 모양 그대로.
  if (navs.length > 1) {
    const count = (m) => (html.slice(m.index, html.indexOf('</nav>', m.index)).match(/<a\b/g) ?? []).length;
    const main = navs.reduce((a, b) => (count(b) > count(a) ? b : a));
    navs.splice(0, navs.length, main);
  }
  if (!navs.length && !drawers.length) return html;

  // 1) 접을 대상을 표시한다: 메뉴 nav 가 있으면 nav, 없으면 첫 서랍. 나머지 서랍은 휴대폰에서 숨긴다.
  const id = `fold-${String(key).replace(/[^\w-]/g, '')}`;
  const edits = new Map();
  if (navs.length) edits.set(navs[0].index, [navs[0][0], addClass(navs[0][0], 'fold-menu').replace('<nav', `<nav id="${id}"`)]);
  drawers.forEach((m, i) => {
    const target = !navs.length && i === 0;
    const tag = addClass(m[0], target ? 'fold-drawer' : 'fold-off');
    edits.set(m.index, [m[0], target ? tag.replace('<details', `<details id="${id}"`) : tag]);
  });
  let out = '';
  let last = 0;
  for (const [at, [from, to]] of [...edits].sort((a, b) => a[0] - b[0])) {
    out += html.slice(last, at) + to;
    last = at + from.length;
  }
  out += html.slice(last);

  // 2) 로고 줄 오른쪽 끝에 단추를 단다. 줄이 따로 없으면 헤더 자체가 줄이다.
  const btn = `<button type="button" class="fold-btn" aria-expanded="false" aria-controls="${id}" aria-label="메뉴">${ICON}</button>`;
  const row = logoRow(out);
  let res;
  if (row) {
    const openTag = out.slice(row.open.index, out.indexOf('>', row.open.index) + 1);
    res = out.slice(0, row.open.index) + addClass(openTag, 'fold-row') + out.slice(row.open.index + openTag.length, row.close.index) + btn + out.slice(row.close.index);
  } else {
    const headOpen = out.slice(0, out.indexOf('>') + 1);
    const tail = out.lastIndexOf('</');
    res = addClass(headOpen, 'fold-row') + out.slice(headOpen.length, tail) + btn + out.slice(tail);
  }
  // 헤더(header)든 섹션(section)이든 여는 태그의 class 맨 앞에 fold 를 붙인다
  return res.replace(/^(<(?:header|section) class=")/, '$1fold ');
}

/** 휴대폰에서만 접는 규칙. 컴퓨터 폭에는 적용되지 않는다. */
export const FOLD_CSS = `/* 상단메뉴 휴대폰 접기 (T-161, T-162, T-163) */
.fold-btn { display: none; }
@media (max-width: 720px) {
  .sec-nav .fold-row { position: relative; }
  .sec-nav.fold .fold-row { padding-right: 58px; column-gap: 10px; }
  /* 상담 단추는 로고와 한 줄에 들어가게 조금 작게 (T-163) */
  .sec-nav.fold .fold-row .a-btn { min-height: 38px; padding: 0 12px; font-size: .84rem; white-space: nowrap; }
  /* 로고 가운데·격자 모양(v2, v9, v10, v11)은 전화 단추가 로고 아래 둘째 줄로 내려가던 모양이라, 이 넷만 더 줄여 한 줄에 맞춘다 */
  .sec-nav.fold.v2 .fold-row, .sec-nav.fold.v9 .fold-row, .sec-nav.fold.v10 .fold-row, .sec-nav.fold.v11 .fold-row { padding-right: 52px; column-gap: 8px; flex-wrap: nowrap !important; }
  .sec-nav.fold.v2 .fold-row .a-btn, .sec-nav.fold.v9 .fold-row .a-btn, .sec-nav.fold.v10 .fold-row .a-btn, .sec-nav.fold.v11 .fold-row .a-btn { min-height: 34px; padding: 0 9px; font-size: .74rem; flex: 0 0 auto; }
  .sec-nav.fold.v2 .fold-row .a-logo, .sec-nav.fold.v9 .fold-row .a-logo, .sec-nav.fold.v10 .fold-row .a-logo, .sec-nav.fold.v11 .fold-row .a-logo { min-width: 0; }
  /* 로고 가운데 모양(v2)은 로고·전화를 세로로 쌓는 규칙이 있어, 휴대폰 접기 줄에서만 가로 한 줄로 되돌린다 */
  :is(header, section).sec-nav.v2.fold .fold-row { flex-direction: row !important; flex-wrap: nowrap !important; justify-content: center; }
  /* ☰: 로고 줄 오른쪽 끝. 세로 위치·글자색은 스크립트가 로고에 맞춘다(스크립트가 없을 때는 줄 가운데) */
  .sec-nav.fold .fold-btn { display: inline-flex; position: absolute; top: 50%; right: 12px; z-index: 31; transform: translateY(-50%); align-items: center; justify-content: center; width: 40px; height: 40px; padding: 0; margin: 0; border: 0; border-radius: 8px; background: transparent; color: inherit; cursor: pointer; }
  .sec-nav.fold .fold-btn[data-y] { transform: none; }
  .sec-nav.fold .fold-btn:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }
  /* 모양이 가진 햄버거는 휴대폰에서 숨긴다: 메뉴가 따로 있으면 서랍째, 서랍이 메뉴면 그 단추만 */
  :is(header, section).sec-nav.fold details.fold-off { display: none !important; }
  :is(header, section).sec-nav.fold details.fold-drawer > summary { display: none !important; }
  :is(header, section).sec-nav.fold details.fold-drawer { position: static !important; margin: 0 !important; }
  /* 모양마다 메뉴 규칙이 있어 선택자를 한 단계 높인다 */
  :is(header, section).sec-nav.fold nav.fold-menu { display: none; }
  /* 메뉴를 접고 나면 메뉴만 담았던 감싸개 줄이 빈 띠로 남는다: 닫힌 동안은 그 줄을 숨기고,
     펼친 동안은 높이 0 으로 눌러 둔다(펼친 판은 스크립트가 로고 줄 아래에 따로 놓는다) */
  :is(header, section).sec-nav.fold div:has(nav.fold-menu):not(:has(:not(nav.fold-menu, nav.fold-menu *, details.fold-off, details.fold-off *, .q4-telcell, .q4-telcell *, .v26 .nx-row2 > .nx-end, .v26 .nx-row2 > .nx-end *, :empty))) { height: 0 !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; border: 0 !important; overflow: visible !important; }
  :is(header, section).sec-nav.fold:not(.nx-open) div:has(nav.fold-menu):not(:has(:not(nav.fold-menu, nav.fold-menu *, details.fold-off, details.fold-off *, .q4-telcell, .q4-telcell *, .v26 .nx-row2 > .nx-end, .v26 .nx-row2 > .nx-end *, :empty))) { display: none !important; }
  /* 로고 줄의 보조 링크(전화 상담 등)는 ☰ 와 겹치므로 휴대폰에서 숨긴다 */
  :is(header, section).sec-nav.fold .fold-row nav.q4-util { display: none !important; }
  /* 로고 줄 왼쪽의 바로가기 탭(홈·학원 소개)은 펼친 메뉴와 겹치므로 숨기고, 로고 줄을 한 줄로 편다 */
  :is(header, section).sec-nav.fold .fold-row:has(> .n5-left > nav.n5-tabs) { display: flex !important; align-items: center; justify-content: space-between; }
  :is(header, section).sec-nav.fold .fold-row > .n5-left:has(> nav.n5-tabs) { display: none !important; }
  /* 메뉴 줄 끝의 전화 칸은 접힌 메뉴 줄과 함께 숨긴다 (전화는 위 보조 줄에 이미 있다) */
  :is(header, section).sec-nav.fold .q4-menurow:has(nav.fold-menu) > .q4-telcell { display: none !important; }
  :is(header, section).sec-nav.fold.nx-open, :is(header, section).sec-nav.fold:has(details.fold-drawer[open]) { overflow: visible; }
  /* 펼친 메뉴 판: 로고 줄 아래 전체 폭, 밝은 바탕에 어두운 글자로 고정한다 (어두운 머리띠의 글자색을 물려받지 않게) */
  :is(header, section).sec-nav.fold.nx-open nav.fold-menu,
  :is(header, section).sec-nav.fold details.fold-drawer[open] > nav { display: flex !important; position: absolute !important; top: 100%; left: 0; right: 0; z-index: 30 !important; flex: none !important; flex-direction: column !important; flex-wrap: nowrap !important; align-items: stretch !important; justify-content: flex-start !important; gap: 0 !important; width: auto; min-width: 0 !important; max-width: none !important; margin: 0 !important; order: 0; overflow: visible; padding: 4px 20px 12px !important; border: 0 !important; border-bottom: 1px solid #e3e7ee !important; border-radius: 0 !important; background: #fff !important; color: #1c2330 !important; box-shadow: 0 10px 18px rgba(0,0,0,.08) !important; transform: none !important; grid-template-columns: none !important; }
  :is(header, section).sec-nav.fold.nx-open nav.fold-menu a:not(.a-btn),
  :is(header, section).sec-nav.fold details.fold-drawer[open] > nav a:not(.a-btn) { display: flex !important; align-items: center; justify-content: flex-start !important; gap: 6px; width: auto !important; min-height: 0 !important; margin: 0 !important; padding: 13px 4px !important; border: 0 !important; border-bottom: 1px solid #e3e7ee !important; border-radius: 0 !important; background: none !important; box-shadow: none !important; color: #1c2330 !important; font-size: 1rem !important; letter-spacing: normal !important; text-align: left !important; white-space: normal !important; opacity: 1 !important; }
  :is(header, section).sec-nav.fold.nx-open nav.fold-menu a[aria-current],
  :is(header, section).sec-nav.fold details.fold-drawer[open] > nav a[aria-current] { color: var(--brand) !important; font-weight: 700; }
  :is(header, section).sec-nav.fold.nx-open nav.fold-menu .a-btn,
  :is(header, section).sec-nav.fold details.fold-drawer[open] > nav .a-btn { margin: 12px 0 0 !important; }
}`;

/**
 * 단추 누르면 펼침·접힘을 바꾸고, Esc 로 닫는다. 페이지마다 한 번만 넣는다.
 * 휴대폰 폭에서 ☰ 의 세로 위치를 로고 가운데에, 글자색을 로고 글자색에 맞추고,
 * 펼친 판을 로고 줄 바로 아래·화면 전체 폭에 놓는다 (모양마다 감싸는 틀이 달라 CSS 만으로는 어긋난다).
 */
export const FOLD_JS = `(function () {
  function px(el, k, v) { if (v == null) el.style.removeProperty(k); else el.style.setProperty(k, v + 'px', 'important'); }
  function logoOf(h) { var ls = h.querySelectorAll('.a-logo'); for (var i = 0; i < ls.length; i++) if (ls[i].offsetWidth) return ls[i]; return null; }
  function panelOf(b) { var t = document.getElementById(b.getAttribute('aria-controls')); return t && t.tagName === 'DETAILS' ? t.querySelector(':scope > nav') : t; }
  function lineOf(h, logo) {
    var w = h.getBoundingClientRect().width, e = logo;
    while (e && e !== h) { if (e.getBoundingClientRect().width >= w * 0.9) return e; e = e.parentElement; }
    return h;
  }
  function place(b) {
    var h = b.closest('.sec-nav'), logo = h && logoOf(h);
    // 컴퓨터 폭(단추 숨김)에서는 아무것도 바꾸지 않는다 — 괜한 DOM 변경이 다시 그리기 흔적을 남긴다
    if (!b.offsetWidth || !logo) { if (b.hasAttribute('data-y')) { b.removeAttribute('data-y'); b.style.removeProperty('top'); } return; }
    var c = b.offsetParent || h, cr = c.getBoundingClientRect(), lr = logo.getBoundingClientRect();
    b.setAttribute('data-y', '');
    px(b, 'top', Math.round(lr.top + lr.height / 2 - cr.top - b.offsetHeight / 2));
    b.style.color = getComputedStyle(logo).color;
    var p = panelOf(b);
    if (!p || b.getAttribute('aria-expanded') !== 'true') return;
    var hr = h.getBoundingClientRect(), line = lineOf(h, logo).getBoundingClientRect();
    var o = p.offsetParent || h, or = o.getBoundingClientRect();
    px(p, 'top', Math.round(Math.max(line.bottom, b.getBoundingClientRect().bottom) - or.top));
    px(p, 'left', Math.round(hr.left - or.left));
    px(p, 'width', Math.round(hr.width));
    p.style.setProperty('right', 'auto', 'important');
  }
  function setOpen(b, open) {
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
    var h = b.closest('.sec-nav');
    if (h) h.classList.toggle('nx-open', open);
    var t = document.getElementById(b.getAttribute('aria-controls'));
    if (t && t.tagName === 'DETAILS') t.open = open;
    var p = panelOf(b);
    if (p && !open) { ['top', 'left', 'width', 'right'].forEach(function (k) { p.style.removeProperty(k); }); }
    place(b);
  }
  function all(f) { document.querySelectorAll('.sec-nav .fold-btn').forEach(f); }
  var phone = window.matchMedia ? matchMedia('(max-width: 720px)') : { matches: true };
  // 컴퓨터 폭에서는 레이아웃을 읽지도 않는다(읽기만 해도 글꼴 로드 전 배치가 강제되어 다시 그리기 흔적이 남는다).
  // 단, 열린 채로 컴퓨터 폭이 되면 닫아 준다.
  function placeAll() { if (!phone.matches) { all(function (b) { if (b.getAttribute('aria-expanded') === 'true') setOpen(b, false); }); return; } all(function (b) { if (!b.offsetWidth && b.getAttribute('aria-expanded') === 'true') setOpen(b, false); else place(b); }); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.sec-nav .fold-btn');
    if (b) setOpen(b, b.getAttribute('aria-expanded') !== 'true');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    all(function (b) { if (b.getAttribute('aria-expanded') === 'true') setOpen(b, false); });
  });
  addEventListener('resize', placeAll);
  addEventListener('load', placeAll);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeAll);
  placeAll();
})();`;
