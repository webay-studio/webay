// 편집 화면 윗줄 툴바 · 더보기(⋯) · 짧은 메뉴. 디자인 파일(webay 편집 툴바)대로: 한 줄, 선 아이콘만, 강조색은 '공개하기' 하나.
// app.js 가 내용(쪽·저장 상태·기능)을 넘기고, 이 파일은 모양만 그린다.

const ICONS = {
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  desktop: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  design: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  pointer: '<path d="m9 9 5 12 1.8-5.2L21 14Z"/><path d="M7.2 2.2 8 5.1M5.1 8l-2.9-.8M14 4.1 12 6M6 12l-1.9 2"/>',
};

export function make(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v;
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
}

// 선 아이콘 하나 (한 세트: 16px, 둥근 선, 현재 글자색)
export function icon(name) {
  const box = make('span', { class: 'tb-ico', 'aria-hidden': 'true' });
  box.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] ?? ''}</svg>`;
  return box;
}

// ───────── 짧은 메뉴 (페이지 고르기 · ⋯ · 휴대폰 ☰ 공용) ─────────
// items: { label, fn, disabled?, danger?, on? } | { sep: true } | { h: '제목' }
let openedMenu = null;
export function closeMenu() {
  if (!openedMenu) return;
  openedMenu.m.remove(); document.removeEventListener('mousedown', openedMenu.outside, true); openedMenu.anchor.setAttribute('aria-expanded', 'false');
  openedMenu = null;
}
export function openMenu(anchor, items) {
  const same = openedMenu?.anchor === anchor;
  closeMenu();
  if (same) return;
  const r = anchor.getBoundingClientRect();
  const m = make('div', { class: 'menu tb-menu', role: 'menu' }, items.map((it) => {
    if (it.sep) return make('hr', { class: 'tb-sep' });
    if (it.h) return make('div', { class: 'tb-mh' }, it.h);
    return make('button', { type: 'button', role: 'menuitem', class: [it.danger ? 'danger' : '', it.on ? 'on' : ''].join(' ').trim(), disabled: !!it.disabled, onclick: () => { closeMenu(); it.fn?.(); } }, it.label);
  }));
  m.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - 260))}px`;
  m.style.top = `${r.bottom + 6}px`;
  document.body.append(m);
  anchor.setAttribute('aria-expanded', 'true');
  const outside = (e) => { if (!m.contains(e.target) && !anchor.contains(e.target)) closeMenu(); };
  openedMenu = { m, anchor, outside };
  setTimeout(() => document.addEventListener('mousedown', outside, true));
}

// ───────── 윗줄 ─────────
// c: { api, device, pageTitle, designOpen, saved, publishText, canPublish, mobile,
//      onPageMenu(btn), onDesign(), onDevice(d), onUndo(), onRedo(), onPublish(), moreItems, mobileItems }
export function buildToolbar(c) {
  const brand = c.api
    ? make('a', { class: 'tb-brand', href: '/', 'aria-label': 'webay 홈', onclick: (e) => { if (window.parent !== window) { e.preventDefault(); window.parent.location.href = '/'; } } }, make('img', { src: '/webay-logo.png', alt: 'webay', height: '22' }))
    : make('span', { class: 'tb-brand tb-brand-text' }, '홈페이지 만들기');
  const saved = make('span', { id: 'saved', class: 'tb-saved', 'aria-live': 'polite' }, c.saved);

  if (c.mobile) {
    // 휴대폰: 한 줄로 접는다. 편집 도구는 ☰ 안에 든다.
    const menuBtn = make('button', { class: 'tb-icon-btn', 'aria-label': '더보기 메뉴', 'aria-expanded': 'false', title: '메뉴', onclick: (e) => openMenu(e.currentTarget, c.mobileItems) }, icon('menu'));
    return make('div', { id: 'top', class: 'tb tb-mobile' }, brand, make('span', { class: 'tb-sp' }), saved, menuBtn);
  }

  const pageBtn = make('button', { class: 'tb-page', title: '페이지 고르기', 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: (e) => c.onPageMenu(e.currentTarget) }, make('span', { class: 'tb-page-name' }, c.pageTitle), icon('down'));
  const designBtn = make('button', { class: `tb-btn${c.designOpen ? ' on' : ''}`, title: '색·글꼴과 디자인을 바꿔요', 'aria-pressed': c.designOpen ? 'true' : 'false', onclick: c.onDesign }, icon('design'), make('span', {}, '디자인'));
  const seg = make('div', { class: 'tb-seg', role: 'group', 'aria-label': '미리보기 크기' },
    make('button', { class: c.device === 'pc' ? 'on' : '', 'aria-pressed': c.device === 'pc' ? 'true' : 'false', onclick: () => c.onDevice('pc') }, icon('desktop'), make('span', {}, '컴퓨터')),
    make('button', { class: c.device === 'phone' ? 'on' : '', 'aria-pressed': c.device === 'phone' ? 'true' : 'false', onclick: () => c.onDevice('phone') }, icon('phone'), make('span', {}, '휴대폰')));
  const undoBtn = make('button', { id: 'undo', class: 'tb-icon-btn', title: '방금 한 일을 취소해요 (Ctrl+Z)', 'aria-label': '되돌리기', onclick: c.onUndo }, icon('undo'));
  const redoBtn = make('button', { id: 'redo', class: 'tb-icon-btn', title: '다시 하기', 'aria-label': '다시', onclick: c.onRedo }, icon('redo'));
  const publish = c.canPublish ? make('button', { class: 'tb-publish', onclick: c.onPublish }, '공개하기') : null;
  const publishState = make('span', { class: 'tb-state' }, c.publishText);
  const moreBtn = make('button', { class: 'tb-icon-btn', title: '더보기', 'aria-label': '더보기', 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: (e) => openMenu(e.currentTarget, c.moreItems) }, icon('more'));

  return make('div', { id: 'top', class: 'tb' },
    brand, pageBtn, designBtn,
    make('span', { class: 'tb-sp' }), seg, make('span', { class: 'tb-sp' }),
    saved, publishState, undoBtn, redoBtn, publish, moreBtn);
}
