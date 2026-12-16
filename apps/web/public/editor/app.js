// 학원 홈페이지 만들기 — 누구나 쓰는 편집 화면. 블록 목록·입력 칸은 /api/schema(= src/blocks 정의)에서 자동으로 읽는다.
import { REF, isObj, clone, norm, ptr, propPtr, mutableList, listsOf, itemKeyField, itemKeyText, blankItem, itemFieldType, parseItemKeys, itemNoun, parseOptions, leavesOf, findLeaf, COLOR_SETS, FONT_SETS, sortByUsage, usageLabel, groupOf, shapeTabs, sortShapes, neighborShape } from './data.js';
import { buildToolbar, openMenu, icon } from './editor-toolbar.js';
import { createCanvasTools } from './editor-canvas.js';
import { plainOf, sanitizeRich, safeHref, encText, hasRichTags } from './rich.js';
import { checkPhotoFile, shrinkPhoto } from './editor-photo.js';

const $app = document.getElementById('app');
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v; else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
};
// 웹 서비스는 /editor/ 주소로 열리고 뒷단이 /api/editor 에 있다. 로컬 원본 서버는 / 에서 열리고 /api 를 쓴다. 주소로 가려서 두 폴더 파일이 같게 한다.
const WEB = !!window.EDITOR_API_BASE || /^\/editor(\/|$)/.test(location.pathname);
const API = window.EDITOR_API_BASE || (WEB ? '/api/editor' : '/api');
const PREVIEW = WEB ? `${API}/preview/` : '/preview/';
const api = async (url, body) => (await fetch(url.replace(/^\/api/, API), body === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();

let schema, site, academy;
const S = { page: 0, device: 'pc', drawer: null, selSec: null, focusSec: null, saving: '', designsOpen: false, designTab: 'whole', editing: false, lastRenderError: null };
const blockOf = (type) => schema.blocks.find((b) => b.type === type);
const nameOf = (type) => blockOf(type)?.name ?? type;

// ───────── 되돌리기 · 자동 저장 ─────────
const undoStack = [], redoStack = [];
let lastKey = '', lastAt = 0, saveTimer, renderTimer;
const snap = () => JSON.stringify({ site, academy });
function act(fn, { key = '', panel = true } = {}) {
  const now = Date.now();
  // 같은 key 는 1.5초 안이면 한 번의 되돌리기로 묶는다. 'flip:' (같은 영역 모양 넘기기)는 사이에 다른 일이 없으면 시간과 상관없이 묶는다.
  if (!(key && key === lastKey && (key.startsWith('flip:') || now - lastAt < 1500))) { undoStack.push(snap()); if (undoStack.length > 150) undoStack.shift(); }
  lastKey = key; lastAt = now; redoStack.length = 0;
  fn();
  afterChange(panel);
}
function afterChange(rebuildPanel = true) {
  S.saving = '저장 중…'; updateStatus();
  clearTimeout(saveTimer); saveTimer = setTimeout(save, 700);
  clearTimeout(renderTimer); renderTimer = setTimeout(refreshPreview, 200);
  updateUndo();
  if (rebuildPanel) drawPanel();
  if (S.designsOpen) { if (rebuildPanel) drawStyleTab(); markDesigns(); clearTimeout(designTimer); designTimer = setTimeout(fillDesigns, 900); }
}
function restore(json) { ({ site, academy } = JSON.parse(json)); S.page = Math.min(S.page, site.페이지.length - 1); lastKey = ''; buildTop(); afterChange(true); }
const undo = () => { if (!undoStack.length) return; redoStack.push(snap()); restore(undoStack.pop()); };
const redo = () => { if (!redoStack.length) return; undoStack.push(snap()); restore(redoStack.pop()); };
async function save() {
  const r = await api('/api/save', { site, academy });
  S.saving = r.ok ? '자동 저장됨' : '저장하지 못했어요 (아래 안내 확인)'; updateStatus();
  return r;
}
function updateStatus() { const s = document.getElementById('saved'); if (s) s.textContent = S.saving; }
function updateUndo() { const u = document.getElementById('undo'), r = document.getElementById('redo'); if (u) u.disabled = !undoStack.length; if (r) r.disabled = !redoStack.length; }
function toast(msg) { const t = el('div', { class: 'toast' }, msg); document.body.append(t); setTimeout(() => t.remove(), 2600); }

// 같은 모양의 작은 그림 칸: 블록 그림을 칸 너비에 맞춰 줄여 넣는다
// fill: true 면 그림 높이를 칸 높이에 맞춰 칸 전체를 채운다 (홈페이지 위쪽을 칸 높이만큼 길게 보여 준다)
function fillThumb(th, doc, w = 1100, fill = false) {
  const f = el('iframe', { tabindex: '-1' });
  f.srcdoc = doc || '<p style="font:14px sans-serif;color:#999;padding:30px">미리보기 없음</p>';
  th.replaceChildren(f);
  const fit = () => {
    const s = th.clientWidth / w;
    f.style.transform = `scale(${s})`;
    if (fill && s > 0) f.style.height = `${th.clientHeight / s}px`;
  };
  fit(); new ResizeObserver(fit).observe(th);
}

// ───────── 편집 화면 틀 ─────────
let iframe, canvas, drawerEl;
// 처음 들어왔을 때 한 번만 보이는 안내. 닫거나 처음 눌러 고치면 다시 뜨지 않는다.
const HINT_KEY = 'webay.editHint.v1';
let hintEl = null;
function hintSeen() { try { return localStorage.getItem(HINT_KEY) === '1'; } catch { return false; } }
function dismissHint() {
  if (hintEl) { hintEl.remove(); hintEl = null; }
  try { localStorage.setItem(HINT_KEY, '1'); } catch { /* 저장이 막힌 브라우저에서는 그냥 한 번 더 뜰 수 있다 */ }
}
function showFirstHint() {
  if (hintSeen()) return;
  hintEl = el('div', { class: 'first-hint', role: 'note' },
    el('ol', { class: 'fh-list' },
      el('li', {}, el('b', {}, '글'), '을 누르면 바로 고칠 수 있어요'),
      el('li', {}, el('b', {}, '사진'), '을 누르면 바꾸거나 뺄 수 있어요'),
      el('li', {}, el('b', {}, '영역'), '을 누르면 설정하고, ‹ › 로 모양을 바꿔요')),
    el('button', { type: 'button', title: '안내 닫기', 'aria-label': '안내 닫기', onclick: dismissHint }, icon('close')));
  canvas.append(hintEl);
}
function showEditor() {
  $app.replaceChildren();
  $app.append(el('div', { id: 'top', class: 'tb' }), el('div', { id: 'warn' }));
  canvas = el('div', { class: 'canvas' });
  showFirstHint();
  iframe = el('iframe', { title: '내 홈페이지 화면' });
  iframe.addEventListener('load', onFrameLoad);
  canvas.append(iframe, el('div', { id: 'designs', class: 'dpanel' })); $app.append(canvas);
  canvas.classList.toggle('with-panel', S.designsOpen);
  buildTop(); applyDevice(); refreshPreview(); S.saving = '자동 저장됨'; updateStatus(); updateUndo();
  if (S.designsOpen) openDesigns();
}

// ───────── 디자인 창 (오른쪽 360px): 통째로 바꾸기 · 색·글꼴 ─────────
// 디자인이 많아도 매끄럽게: 썸네일은 화면에 보이는(곧 보일) 것만, 몇 개씩 나눠 그린다.
let designList = null, designInfo = null, designHolders = [], designBtns = [], designGrid = null, designBody = null, designTimer, designObs;
let designVer = 0, designDrawn = [], designBusy = false, designAgain = false;
const designVisible = new Set();
let designFilter = { 색: '전체', 첫화면: '전체' }, designFilterBar = null, designEmpty = null, designFoot = null, designPreview = null;
const DESIGN_TABS = [['whole', '통째로 바꾸기'], ['style', '색·글꼴']];
function setCanvasPanel(on) { canvas?.classList.toggle('with-panel', on); setTimeout(layoutOverlays, 300); }
async function toggleDesigns() {
  if (S.designsOpen) return closeDesigns();
  if (S.drawer) closeDrawer();
  S.designsOpen = true;
  buildTop(); setCanvasPanel(true);
  openDesigns();
}
function closeDesigns() {
  if (designPreview) cancelPreview();
  S.designsOpen = false;
  designObs?.disconnect(); designVisible.clear();
  document.getElementById('designs')?.replaceChildren();
  setCanvasPanel(false); buildTop();
}
async function openDesigns() {
  const box = document.getElementById('designs'); if (!box) return;
  if (!designList) { designInfo = await api('/api/designs'); designList = designInfo.designs; }
  if (!S.designsOpen) return;
  designHolders = designList.map(() => el('div', { class: 'thumb' }, el('div', { class: 'loading' }, '미리보기 준비 중…')));
  designDrawn = designList.map(() => -1);
  // 이름 아래에 첫 화면·색 계열을 짧게 붙인다 (카드만 봐도 학원 종류·분위기가 구분되게)
  designBtns = designList.map((d, k) => el('button', { class: 'design', 'data-id': d.id, title: '눌러서 미리 보기 (내용은 그대로예요)', 'aria-label': `디자인 ${k + 1}`, onclick: () => pickDesign(d) },
    designHolders[k], el('div', { class: 'nm' }, d.이름, el('small', { class: 'kind' }, [d.묶음?.첫화면, d.묶음?.색].filter(Boolean).join(' · ')))));
  designGrid = el('div', { class: 'dgrid' }, ...designBtns);
  designBody = el('div', { class: 'dbody' });
  designFilterBar = el('div', { class: 'dfilter' });
  designEmpty = el('div', { class: 'dempty', hidden: true }, '맞는 디자인이 없어요.');
  designFoot = el('div', { class: 'dfoot', hidden: true });
  box.replaceChildren(
    el('div', { class: 'dhead' }, el('b', { class: 'dtitle' }, '디자인'), el('button', { type: 'button', title: '창 닫기', 'aria-label': '창 닫기', onclick: closeDesigns }, '닫기')),
    el('div', { class: 'dtabs', role: 'tablist' }, DESIGN_TABS.map(([k, t]) => el('button', { type: 'button', role: 'tab', onclick: () => showDesignTab(k) }, t))),
    designBody, designFoot);
  designObs?.disconnect(); designVisible.clear();
  // 보이는(양옆 조금 미리) 디자인만 그린다
  designObs = new IntersectionObserver((ents) => {
    for (const e of ents) { const k = designBtns.indexOf(e.target); if (e.isIntersecting) designVisible.add(k); else designVisible.delete(k); }
    drawVisibleDesigns();
  }, { root: designBody, rootMargin: '200px 0px' });
  designBtns.forEach((b) => designObs.observe(b));
  showDesignTab(S.designTab);
}
function showDesignTab(k) {
  S.designTab = k;
  document.querySelectorAll('#designs .dtabs button').forEach((b, i) => { const on = DESIGN_TABS[i][0] === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
  if (!designBody) return;
  if (designPreview && k !== 'whole') cancelPreview();
  designFoot.hidden = k !== 'whole';
  if (k === 'whole') { buildDesignFilter(); designBody.replaceChildren(designFilterBar, designGrid, designEmpty); applyDesignFilter(); markDesigns(); drawVisibleDesigns(); drawDesignFoot(); }
  else drawStyleTab();
}
// 색·글꼴 탭: 고칠 때마다 다시 그린다 (색 고르는 중에는 그대로 둔다)
function drawStyleTab() {
  if (!designBody || S.designTab !== 'style') return;
  designBody.replaceChildren(); styleForm(designBody);
}
// 지금 스타일과 같은 디자인을 강조한다
function markDesigns() {
  designList?.forEach((d, k) => designBtns[k]?.classList.toggle('on', Object.entries(d.스타일).every(([key, v]) => site.스타일?.[key] === v)));
}
// 내용이 바뀌면 모든 썸네일을 '옛 그림'으로 보고, 보이는 것부터 다시 그린다 (안 보이는 것은 보일 때 그린다)
function fillDesigns() {
  if (!S.designsOpen || !designHolders.length) return;
  designVer++; drawVisibleDesigns();
}
// 지금 내용에 디자인을 입힌 썸네일. 한 번에 몇 개씩만 서버에 부탁한다.
async function drawVisibleDesigns() {
  if (!S.designsOpen) return;
  if (designBusy) { designAgain = true; return; }
  const todo = [...designVisible].filter((k) => designDrawn[k] !== designVer).sort((a, b) => a - b).slice(0, 4);
  if (!todo.length) return;
  designBusy = true; const ver = designVer, holders = designHolders;
  try {
    const r = await api('/api/design-previews', { site, academy, ids: todo.map((k) => designList[k].id) });
    if (holders === designHolders) todo.forEach((k, i) => { fillThumb(designHolders[k], r.docs?.[i], 1100, true); designDrawn[k] = ver; });
  } finally { designBusy = false; }
  // 남은 것·그사이 바뀐 것을 이어서 그린다 (화면이 멈추지 않게 한 숨 쉬고)
  if (designAgain || todo.length === 4 || ver !== designVer) { designAgain = false; setTimeout(drawVisibleDesigns, 30); }
}

// 거르기 칸 (색 계열 · 첫 화면). 고를 값은 서버가 준 묶음 칩(디자인 파일의 색·첫 화면에서 계산)에서 온다.
function buildDesignFilter() {
  const chips = designInfo?.chips ?? [];
  const pick = (축, label, key) => {
    const sel = el('select', { 'aria-label': label, onchange: (e) => { designFilter[key] = e.target.value; applyDesignFilter(); } },
      ['전체', ...chips.filter((c) => c.축 === 축).map((c) => c.이름)].map((v) => el('option', { value: v }, v)));
    sel.value = designFilter[key];
    return el('label', { class: 'fbtn' }, el('span', { class: 'fk' }, label), sel);
  };
  designFilterBar.replaceChildren(pick('색', '색 계열', '색'), pick('첫 화면', '첫 화면', '첫화면'));
}
function applyDesignFilter() {
  let shown = 0;
  designList?.forEach((d, k) => {
    const g = d.묶음 ?? {};
    const ok = (designFilter.색 === '전체' || g.색 === designFilter.색) && (designFilter.첫화면 === '전체' || g.첫화면 === designFilter.첫화면);
    if (designBtns[k]) designBtns[k].hidden = !ok;
    if (ok) shown++;
  });
  if (designEmpty) designEmpty.hidden = shown > 0;
}
// 디자인 카드를 누르면 화면에 미리 보여 준다. 저장·되돌리기 기록은 '이 디자인 쓰기'에서만 남긴다.
async function pickDesign(d) {
  designPreview = d;
  designBtns.forEach((b) => b.classList.toggle('pv', b.dataset.id === d.id));
  drawDesignFoot();
  const r = await api('/api/design-previews', { site, academy, ids: [d.id] });
  if (designPreview !== d) return;  // 그사이 다른 디자인을 고르거나 취소했다
  if (!r.docs?.[0]) { toast('미리보기를 만들지 못했어요'); return cancelPreview(); }
  iframe.srcdoc = r.docs[0];
}
// 미리보기를 걷고 원래 디자인 화면으로 돌아간다 (내용은 한 번도 바뀌지 않았다)
function cancelPreview() {
  designPreview = null;
  designBtns.forEach((b) => b.classList.remove('pv'));
  iframe?.removeAttribute('srcdoc');
  drawDesignFoot();
  refreshPreview();
}
// 확정: 되돌리기 기록은 이때 한 번만 남는다
async function applyPickedDesign() {
  const d = designPreview; if (!d) return;
  let r = await api('/api/design-apply', { id: d.id, site, academy });
  if (r.error) return toast(r.error);
  // 직접 고친 내용이 있으면 지워질 것을 먼저 알린다 (LayoutWarning 과 같은 확인 흐름)
  if (r.warning) {
    if (!(await askYes('디자인 예시로 바꿀까요?', r.warning, '바꾸기', true))) return;
    r = await api('/api/design-apply', { id: d.id, site, academy, 지워도됨: true });
    if (r.error) return toast(r.error);
  }
  if (designPreview !== d) return;  // 확인하는 사이 취소했다면 그대로 둔다
  designPreview = null;
  designBtns.forEach((b) => b.classList.remove('pv'));
  iframe.removeAttribute('srcdoc');
  act(() => { site = r.site; if (r.academy) academy = r.academy; });
  drawDesignFoot();
  toast('새 디자인으로 바꿨어요');
}
function drawDesignFoot() {
  if (!designFoot) return;
  const d = designPreview;
  if (!d) return designFoot.replaceChildren(el('div', { class: 'idle' }, '디자인을 누르면 내 홈페이지에 입혀서 미리 보여 드려요.'));
  designFoot.replaceChildren(
    el('div', { class: 'pvnote' }, el('b', {}, '디자인 미리보기'), ' · 아직 적용되지 않았어요'),
    el('div', { class: 'pvhint' }, '직접 바꾼 영역 모양도 새 디자인으로 바뀌어요. 적용 후 되돌리기로 되돌릴 수 있어요.'),
    el('div', { class: 'pvbtns' },
      el('button', { type: 'button', class: 'ghost', onclick: cancelPreview }, '취소'),
      el('button', { type: 'button', class: 'primary', onclick: applyPickedDesign }, '이 디자인 쓰기')));
}
function setDevice(d) { S.device = d; buildTop(); applyDevice(); }
function applyDevice() { canvas.classList.toggle('phone', S.device === 'phone'); iframe.style.width = S.device === 'phone' ? '410px' : '100%'; if (S.device === 'pc') iframe.style.maxWidth = '1400px'; setTimeout(relayoutFrame, 300); }
// 틀 폭이 바뀌면 칸 위치·막대 자리를 새 폭에 맞춘다. 영역을 고른 상태였다면 그 영역 막대를 다시 띄운다.
function relayoutFrame() {
  if (!fdoc?.body) return;
  layoutOverlays();
  if (canvasTools?.kind() === 'sec' && hoverSec != null) showSecBox(hoverSec);
  else if (canvasTools?.kind()) canvasTools.clear();
}

// ───────── 윗줄 툴바 (모양은 editor-toolbar.js, 내용·동작은 여기) ─────────
// 내 학원 관리·공개·로그아웃은 바깥 화면(부모 창)이 맡는다. 같은 주소 안에서 window.parent.__webayHost 로 부른다.
const host = () => (window.parent !== window ? window.parent.__webayHost ?? null : null);
const narrow = matchMedia('(max-width: 640px)');  // 좁은 화면(휴대폰)에서는 윗줄을 한 줄로 접는다
narrow.addEventListener('change', () => buildTop());
const switchPage = (k) => { S.page = k; S.drawer = null; buildTop(); drawPanel(); refreshPreview(); };
const movePage = (d) => { const i = S.page, k = i + d; act(() => { [site.페이지[k], site.페이지[i]] = [site.페이지[i], site.페이지[k]]; S.page = k; }); buildTop(); };
async function renamePage() { const i = S.page; const t = await askText('페이지 이름', site.페이지[i].제목); if (t?.trim()) { act(() => { site.페이지[i].제목 = t.trim(); }); buildTop(); } }
async function removePage() {
  const i = S.page;
  if (site.페이지.length < 2) return toast('페이지는 하나 이상 있어야 해요');
  if (await askYes('페이지를 지울까요?', `'${site.페이지[i].제목}' 페이지가 지워져요. (되돌리기로 살릴 수 있어요)`, '지우기', true)) { act(() => { site.페이지.splice(i, 1); S.page = Math.max(0, i - 1); }); buildTop(); }
}
function pageItems() {
  const P = site.페이지, i = S.page;
  return [
    ...P.map((p, k) => ({ label: p.제목, on: k === i, fn: () => switchPage(k) })),
    { sep: true },
    { label: '이름 바꾸기', fn: renamePage },
    { label: '앞으로 옮기기', fn: () => movePage(-1), disabled: i === 0 },
    { label: '뒤로 옮기기', fn: () => movePage(1), disabled: i === P.length - 1 },
    { label: '이 페이지 지우기', fn: removePage, danger: true },
    { sep: true },
    { label: '페이지 추가', fn: addPage },
  ];
}
function moreItems(H) {
  return [
    ...(H?.manage ? [{ label: '내 학원 관리', fn: () => H.manage() }] : []),
    { label: '처음부터 다시 만들기', fn: restartAll, danger: true },
    ...(WEB ? [] : [{ label: '홈페이지 파일로 내보내기', fn: exportSite }]),
    ...(H?.logout ? [{ sep: true }, { label: '로그아웃', fn: () => H.logout() }] : []),
  ];
}
function buildTop() {
  const top = document.getElementById('top'); if (!top) return;
  const H = host(), P = site.페이지, i = S.page;
  const pub = H?.url?.() ?? '';
  const more = moreItems(H);
  const next = buildToolbar({
    api: WEB, mobile: narrow.matches, device: S.device,   // 윗줄은 창이 좁을 때만 접는다. 휴대폰 틀 보기는 컴퓨터와 같은 윗줄을 쓴다
    pageTitle: P[i]?.제목 ?? '', designOpen: S.designsOpen, saved: S.saving,
    publishText: H ? (pub ? `내 주소 ${pub}` : '아직 공개 전이에요') : '',
    canPublish: !!H?.publish,
    onPageMenu: (b) => openMenu(b, pageItems()), onDesign: toggleDesigns, onDevice: setDevice,
    onUndo: undo, onRedo: redo, onPublish: () => H?.publish?.(),
    moreItems: more,
    mobileItems: [
      ...pageItems(), { sep: true },
      { label: '컴퓨터로 보기', fn: () => setDevice('pc'), on: S.device === 'pc' },
      { label: '휴대폰으로 보기', fn: () => setDevice('phone'), on: S.device === 'phone' },
      { label: '되돌리기', fn: undo, disabled: () => !undoStack.length },
      { label: '다시', fn: redo, disabled: () => !redoStack.length },
      { label: '디자인', fn: toggleDesigns, on: S.designsOpen },
      ...(H?.publish ? [{ label: '공개하기', fn: () => H.publish() }] : []),
      { sep: true }, ...more,
    ],
  });
  top.replaceWith(next);
  updateUndo();
}

// ───────── 페이지 ─────────
const askText = (title, value, ok = '확인') => new Promise((res) => {
  const inp = el('input', { type: 'text', value, onkeydown: (e) => { if (e.key === 'Enter') done(inp.value); } });
  const done = (v) => { shade.remove(); res(v); };
  const shade = el('div', { class: 'shade' }, el('div', { class: 'modal small' }, el('h2', {}, title), el('div', { class: 'mb' }, inp), el('div', { class: 'acts' }, el('button', { onclick: () => done(null) }, '취소'), el('button', { class: 'primary', onclick: () => done(inp.value) }, ok))));
  document.body.append(shade); inp.focus(); inp.select();
});
const askYes = (title, text, ok = '네', danger = false) => new Promise((res) => {
  const done = (v) => { shade.remove(); res(v); };
  const shade = el('div', { class: 'shade' }, el('div', { class: 'modal small' }, el('h2', {}, title), el('div', { class: 'mb' }, text), el('div', { class: 'acts' }, el('button', { onclick: () => done(false) }, '아니요'), el('button', { class: danger ? 'primary danger' : 'primary', style: danger ? 'background:#c0182b;border-color:#c0182b;color:#fff' : '', onclick: () => done(true) }, ok))));
  document.body.append(shade);
});
async function addPage() {
  const title = await askText('새 페이지 이름', '', '만들기'); if (!title?.trim()) return;
  let n = site.페이지.length + 1; while (site.페이지.some((x) => x.id === `page-${n}`)) n++;
  act(() => { site.페이지.push({ id: `page-${n}`, 제목: title.trim(), 섹션: [{ type: '상단메뉴', variant: 1 }, { type: '제목', variant: 1, props: { 글: title.trim() } }, { type: '본문', variant: 1, props: { 글: '여기를 눌러 내용을 쓰세요.' } }, { type: '푸터', variant: 1 }].filter((s) => blockOf(s.type)) }); S.page = site.페이지.length - 1; });
  buildTop();
}
async function restartAll() {
  if (!(await askYes('처음 예시로 되돌릴까요?', '지금 만든 홈페이지가 사라지고, 첫 화면 예시로 돌아가요. (되돌리기는 안 돼요)', '처음으로', true))) return;
  const r = await api('/api/reset', {});
  if (r.error) return toast(r.error);
  ({ site, academy } = r); S.page = 0; S.drawer = null; undoStack.length = 0; redoStack.length = 0;
  showEditor();
}

// ───────── 미리보기 화면 ─────────
let savedScroll = 0;
async function refreshPreview() {
  if (designPreview) return;  // 디자인 미리보기 중에는 화면을 그대로 둔다
  if (S.editing) { clearTimeout(renderTimer); renderTimer = setTimeout(refreshPreview, 400); return; }
  const r = await api('/api/render', { site, academy });
  const warn = document.getElementById('warn'); if (!warn) return;
  if (!r.ok) {
    warn.replaceChildren(el('div', { class: 'warn' }, '앗, 이 부분은 아직 화면에 반영하지 못했어요. 비어 있거나 잘못된 칸이 있는지 확인해 주세요. ',
      el('details', { style: 'display:inline' }, el('summary', { style: 'display:inline;cursor:pointer' }, '자세히 보기'), r.errors.map((e) => el('div', {}, '· ' + e)))));
    return;
  }
  warn.replaceChildren();
  const file = (r.pages[S.page] ?? r.pages[0]).file;
  try { savedScroll = iframe.contentWindow.scrollY || 0; } catch { savedScroll = 0; }
  iframe.src = `${PREVIEW}${file}?t=${Date.now()}`;
}

// 화면 위에 올리는 도구(영역 버튼, ＋ 바)
const FRAME_CSS = `
.ed-box{position:absolute;pointer-events:none;border:1px solid rgba(29,29,27,.28);border-radius:2px;z-index:2147483000;display:none}
.ed-add{position:absolute;left:0;right:0;height:30px;z-index:2147483050;display:flex;align-items:center;justify-content:center}
.ed-add:before{content:'';position:absolute;left:0;right:0;top:14px;border-top:2px dashed #1d1d1b;opacity:0}
.ed-add button{all:unset;cursor:pointer;position:relative;background:#1d1d1b;color:#fff;border-radius:999px;padding:3px 8px;font:700 13px/1.3 -apple-system,'Apple SD Gothic Neo',sans-serif;opacity:.55;box-shadow:0 2px 8px rgba(0,0,0,.25)}
.ed-add button span{display:none}
.ed-add:hover:before{opacity:.9}.ed-add:hover button{opacity:1;padding:4px 14px}.ed-add:hover button span{display:inline}
.ed-live{background:#fff!important;color:#1c2330!important;cursor:text!important;min-width:20px}
.ed-drop{outline:3px dashed #1d1d1b!important;outline-offset:-3px!important}
`;
let fdoc, box, adds = [], hoverSec = null, canvasTools = null;
function secWrap(i) { return fdoc?.querySelector(`[data-sec="${i}"]`); }
// 막대가 가리면 안 되는 자리: 맨 위 상단 메뉴(로고·메뉴 글자)
function headerRect() {
  if (!fdoc || site?.페이지?.[S.page]?.섹션?.[0]?.type !== '상단메뉴') return null;
  const w = secWrap(0); return w ? rectOf(w) : null;
}
function rectOf(w) {
  const sx = fdoc.defaultView.scrollX, sy = fdoc.defaultView.scrollY;
  if (w.style.display !== 'contents') { const r = w.getBoundingClientRect(); return { top: r.top + sy, bottom: r.bottom + sy, left: r.left + sx, right: r.right + sx }; }
  let top = Infinity, bottom = -Infinity, left = Infinity, right = -Infinity;
  for (const c of w.children) { const r = c.getBoundingClientRect(); if (!r.height && !r.width) continue; top = Math.min(top, r.top + sy); bottom = Math.max(bottom, r.bottom + sy); left = Math.min(left, r.left + sx); right = Math.max(right, r.right + sx); }
  return top === Infinity ? null : { top, bottom, left, right };
}
// 사진 파일이 없거나 못 열면 깨진 그림 대신 자리로 바꾼다: 로고는 학원 이름 첫 글자(칸 크기 그대로), 사진은 '사진 넣기'.
// 원래 주소는 data-src 에 남겨, 눌렀을 때 그 사진 칸을 바꾼다 (첫 사진 칸이 아니어도 된다).
function brokenPhotoSpot(img) {
  const doc = img.ownerDocument;
  const alt = (img.getAttribute('alt') || '').trim();
  const logo = / 로고$/.test(alt);
  const r = img.getBoundingClientRect();
  const spot = doc.createElement('div');
  spot.className = (img.className ? img.className + ' ' : '') + 'ph';
  spot.setAttribute('aria-hidden', 'true');
  const src = img.getAttribute('src'); if (src) spot.dataset.src = src;
  if (logo) {
    // 깨진 그림의 가로는 alt 글자 길이만큼 늘어나 있어, 로고 자리는 정사각형으로 고정한다
    spot.dataset.logo = '';
    spot.textContent = [...(academy?.이름 || alt.replace(/\s*로고$/, ''))][0] ?? '';
  } else {
    if (r.width) spot.style.width = r.width + 'px';
    if (r.height) spot.style.height = r.height + 'px';
    spot.textContent = '사진 넣기';
  }
  img.replaceWith(spot);
}
function fixBrokenPhotos(doc) {
  doc.addEventListener('error', (e) => { if (e.target?.tagName === 'IMG') brokenPhotoSpot(e.target); }, true);
  doc.querySelectorAll('img').forEach((img) => { if (img.complete && img.naturalWidth === 0) brokenPhotoSpot(img); });
}
function onFrameLoad() {
  let doc; try { doc = iframe.contentDocument; } catch { return; }
  if (!doc?.body || !doc.querySelector('[data-sec], body')) return;
  fdoc = doc; if (!doc.location.pathname.includes('/preview/')) return;
  fixBrokenPhotos(doc);
  doc.head.append(el('style', {}, FRAME_CSS));
  doc.head.append(el('link', { rel: 'stylesheet', href: new URL('editor-canvas.css', import.meta.url).href }));
  canvasTools = createCanvasTools(doc, { avoid: headerRect });
  box = el('div', { class: 'ed-box' });
  doc.body.append(box);
  doc.defaultView.scrollTo(0, savedScroll);
  doc.addEventListener('click', onFrameClick, true);
  doc.addEventListener('mouseover', onFrameOver);
  doc.addEventListener('mouseover', onItemOver);
  doc.addEventListener('submit', (e) => e.preventDefault(), true);
  doc.addEventListener('dragover', onFrameDragOver);
  doc.addEventListener('drop', onFrameDrop);
  new ResizeObserver(layoutOverlays).observe(doc.body);
  doc.defaultView.addEventListener('load', layoutOverlays);
  doc.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !S.editing) { e.preventDefault(); e.shiftKey ? redo() : undo(); } });
  layoutOverlays();
  locateItems();
  layoutItemAdds();
  if (itemPending) { const p = itemPending; itemPending = null; openNewItem(p); }
  if (S.focusSec != null) { const w = secWrap(S.focusSec); const r = w && rectOf(w); if (r) doc.defaultView.scrollTo({ top: Math.max(0, r.top - 90), behavior: 'smooth' }); showSecBox(S.focusSec); S.focusSec = null; }
}
function layoutOverlays() {
  if (!fdoc?.body) return;
  layoutItemAdds();
  adds.forEach((a) => a.remove()); adds = [];
  site.페이지[S.page].섹션.forEach((_, i) => {
    const w = secWrap(i); const r = w && rectOf(w); if (!r) return;
    // 맨 위 상단 메뉴 아래의 '＋ 영역 추가'는 메뉴 글자 밖(아래)에 둔다
    const a = el('div', { class: 'ed-add', style: `top:${r.bottom - (i === 0 ? 2 : 15)}px` }, el('button',{ title: '여기에 새 영역 넣기', onclick: (e) => { e.stopPropagation(); openAddPicker(i + 1); } }, '＋', el('span', {}, ' 영역 추가')));
    fdoc.body.append(a); adds.push(a);
  });
}
function showSecBox(i) {
  const w = secWrap(i), r = w && rectOf(w); if (!r || !box) return;
  hoverSec = i;
  const secs = site.페이지[S.page].섹션, sec = secs[i], b = blockOf(sec?.type), v = sec?.variant ?? 1;
  Object.assign(box.style, { display: 'block', top: r.top + 'px', left: r.left + 'px', width: r.right - r.left + 'px', height: r.bottom - r.top + 'px' });
  // 영역 막대 하나: 이름 · 다른 모양 ‹ › · 위로 · 아래로 · 설정 · 삭제 (알약을 따로 띄우지 않는다)
  canvasTools?.showSection(r, {
    name: nameOf(sec?.type),
    canPrev: !!b && neighborShape(b.variants, v, -1) != null, canNext: !!b && neighborShape(b.variants, v, 1) != null,
    prev: () => flipShape(i, -1), next: () => flipShape(i, 1), all: () => openShapePicker(i),
    canUp: i > 0, canDown: i < secs.length - 1, up: () => moveSec(i, -1), down: () => moveSec(i, 1),
    settings: () => openDrawer('sec', i), remove: () => delSec(i),
  });
}
function flipShape(i, dir) {
  const sec = cur().섹션[i], b = blockOf(sec?.type); if (!b) return;
  const id = neighborShape(b.variants, sec.variant ?? 1, dir); if (id == null) return;
  const v = b.variants.find((x) => x.id === id);
  // 같은 영역을 연달아 넘기면 되돌리기 한 번에 처음 모양으로 돌아간다
  act(() => { sec.variant = id; }, { key: `flip:${S.page}:${i}` });
  S.focusSec = i;
  const ring = b.variants.filter((x) => groupOf(x) === groupOf(v));
  toast(`“${v.name}” 모양으로 바꿨어요`);
}
function onFrameOver(e) {
  const t = e.target; if (canvasTools?.owns(t) || t === box) return;
  const kind = canvasTools?.kind();
  fdoc.querySelectorAll('.ed-hit,.ed-img').forEach((x) => x.classList.remove('ed-hit', 'ed-img'));
  const w = t.closest?.('[data-sec]');
  if (!w) { if (!t.closest?.('.ed-add')) { box.style.display = 'none'; canvasTools?.hideSection(); hoverSec = null; } return; }
  const i = Number(w.dataset.sec);
  const hit = hitAt(t, i);
  if (hit) hit.el.classList.add(hit.kind === 'image' ? 'ed-img' : 'ed-hit');
  // 한 번에 막대 하나: 글·사진·항목 막대가 떠 있거나 항목 위에 있으면 영역 막대는 띄우지 않는다
  if (kind && kind !== 'sec') return;
  if (itemHitAt(t)) return;
  if (i !== hoverSec || kind !== 'sec') showSecBox(i);
}

// 화면의 글자·사진이 어느 칸에 저장돼 있는지 찾기
const secDef = (i) => blockOf(site.페이지[S.page].섹션[i]?.type);
// 글 칸의 화면 글자 (줄바꿈 포함). 저장 값과 비교할 때·찾을 때 쓴다
function domText(node) {
  let s = '';
  const walk = (n) => {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) s += c.nodeValue;
      else if (c.nodeName === 'BR') s += '\n';
      else if (c.nodeType === 1 && !['STYLE', 'SCRIPT'].includes(c.nodeName)) {
        if ((c.nodeName === 'DIV' || c.nodeName === 'P') && s && !s.endsWith('\n')) s += '\n';
        walk(c);
      }
    }
  };
  walk(node); return s;
}
// 글 칸을 저장 형식의 HTML 로: 굵게(b)·기울임(i)·링크(a)·줄바꿈(br)만 남기고, 글자는 모두 이스케이프한다.
// 편집 칸의 DOM 을 그대로 넣지 않고 이 함수로 다시 만들기 때문에 임의 태그·속성이 저장되지 않는다.
function domRich(node) {
  let out = '';
  const walk = (n) => {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) { out += encText(c.nodeValue); continue; }
      if (c.nodeType !== 1) continue;
      const t = c.nodeName;
      if (t === 'BR') out += '<br>';
      else if (t === 'DIV' || t === 'P') { if (out && !out.endsWith('<br>')) out += '<br>'; walk(c); }
      else if (t === 'B' || t === 'STRONG') { out += '<b>'; walk(c); out += '</b>'; }
      else if (t === 'I' || t === 'EM') { out += '<i>'; walk(c); out += '</i>'; }
      else if (t === 'A') {
        const h = safeHref(c.getAttribute('href'));
        if (h) { out += `<a href="${encText(h)}">`; walk(c); out += '</a>'; } else walk(c);
      } else if (!['STYLE', 'SCRIPT'].includes(t)) walk(c);
    }
  };
  walk(node);
  return out.replace(/(<br>)+$/, '');
}
// 저장할 값: 꾸밈이 없으면 예전처럼 평문, 있으면 정리한 HTML
function valueOf(node) {
  const rich = domRich(node);
  return hasRichTags(rich) ? sanitizeRich(rich) : domText(node).replace(/\n+$/, '');
}
function bgUrl(node) {
  const cs = node.ownerDocument.defaultView.getComputedStyle(node).backgroundImage;
  const m = /url\(["']?([^"')]+)["']?\)/.exec(cs); if (!m) return '';
  try { const u = new URL(m[1], node.ownerDocument.baseURI); return u.pathname.replace(/^.*\/preview\//, ''); } catch { return ''; }
}
// 목록 항목의 글 칸 (목록 찾기 결과에서 같은 글을 찾는다)
function itemLeafFor(si, t) {
  const h = itemHits.find((x) => x.si === si && x.key === norm(t));
  return h && h.keyField !== undefined ? itemLeaf(h) : null;
}
function hitAt(target, i) {
  const sec = site.페이지[S.page].섹션[i], def = secDef(i); if (!sec || !def) return null;
  const wrap = secWrap(i);
  if (wrap?.hasAttribute('data-hole')) return null;
  const leaves = leavesOf(sec, def, academy);
  if (target.tagName === 'IMG' && target.getAttribute('src')) { const src = target.getAttribute('src'); return { kind: 'image', el: target, src, leaf: acadLeaf(src) ?? leaves.find((l) => l.value === src) }; }
  // 깨진 사진 자리(.ph + data-src)는 원래 사진 칸으로 본다 (글자로 읽지 않는다)
  if (target.classList?.contains('ph') && target.dataset?.src) { const src = target.dataset.src; return { kind: 'image', el: target, src, leaf: acadLeaf(src) ?? leaves.find((l) => l.value === src) }; }
  // 글자
  for (let n = target, d = 0; n && n !== wrap && n.nodeType === 1 && d < 5; n = n.parentElement, d++) {
    const t = domText(n); if (!norm(t)) continue;
    const leaf = acadLeaf(t) ?? findLeaf(leaves, t) ?? itemLeafFor(i, t);
    if (leaf) return { kind: 'text', el: n, leaf };
  }
  // 사진
  for (let n = target, d = 0; n && n !== wrap && d < 6; n = n.parentElement, d++) {
    const src = n.tagName === 'IMG' ? n.getAttribute('src') : bgUrl(n);
    if (src) return { kind: 'image', el: n, src, leaf: acadLeaf(src) ?? leaves.find((l) => l.value === src) };
    if (n.classList?.contains('ph')) return { kind: 'image', el: n, src: '', leaf: imageSlot(i) };
  }
  return null;
}
// 빈 사진 자리가 가리키는 사진 칸 (영역의 첫 사진 입력 칸)
function imageSlot(i) {
  const sec = site.페이지[S.page].섹션[i], def = secDef(i); if (!sec || !def) return null;
  const k = Object.keys(def.inputs).find((key) => def.inputs[key].type === 'image');
  if (!k) return null;
  const p = propPtr(sec, def, academy, k);
  return { value: '', set: (x) => p.set(x) };
}
function onFrameClick(e) {
  const t = e.target;
  if (t.closest?.('.ed-add,.ed-add-item') || canvasTools?.owns(t)) return;
  if (t.classList?.contains('ed-live')) return;
  e.preventDefault();
  canvasTools?.hideBar(); clearSel();
  dismissHint();
  const a = t.closest?.('a[href]');
  const w = t.closest?.('[data-sec]'); if (!w) return;
  const i = Number(w.dataset.sec);
  if (w.hasAttribute('data-hole')) return openDrawer('sec', i);
  const hit = hitAt(t, i);
  if (!hit) {
    const link = a ? linkLeafOf(a) : null;
    if (link) return linkOnly(a, link);
    if (a && /kakao/i.test(a.getAttribute('href') || '')) return openDrawer('academy'); // 연결된 학원 정보 칸이 없을 때만
    showSecBox(i); return;
  }
  e.stopPropagation();
  if (hit.kind === 'text') startTextEdit(hit.el, hit.leaf);
  // 비어 있는 사진 자리는 누르면 바로 고르기 창이 열린다
  else if (hit.leaf && !hit.src) pickImage(hit.leaf.set);
  else if (hit.leaf) showMediaBar(hit);
  else { openDrawer('sec', i); toast('이 영역의 “사진 바꾸기” 버튼으로 바꿀 수 있어요'); }
}
// 고른 칸 표시 한 번에 하나 (2px 실선)
function clearSel() { fdoc?.querySelectorAll('.ed-sel').forEach((x) => x.classList.remove('ed-sel')); }
// 사진·로고 막대: 내 파일로 바꾸거나 뺀다 (기존 업로드 흐름 그대로)
function showMediaBar(hit) {
  const logo = !!academy.로고 && norm(hit.leaf.value) === norm(academy.로고);
  clearSel(); hit.el.classList.add('ed-sel');
  canvasTools.showMedia(hit.el, {
    logo, hasImage: !!hit.src,
    onReplace: () => { canvasTools.hideBar(); pickImage(hit.leaf.set); },
    onRemove: () => { canvasTools.hideBar(); act(() => hit.leaf.set('')); },
    onPos: hit.el.tagName === 'IMG' && !logo ? () => startPhotoPosition(hit) : undefined,
  });
}
// 사진 보이는 위치: 끌어서 맞춘 값을 사이트.json › 사진위치 에 적는다 (완료 때 한 번 = 되돌리기 한 번)
function startPhotoPosition(hit) {
  const src = hit.src;
  canvasTools.startPhotoPos(hit.el, {
    textEls: () => sectionTextEls(hit.el),
    value: site.사진위치?.[src] ?? '50% 50%',
    onDone: (v) => {
      if (v === (site.사진위치?.[src] ?? '50% 50%')) return;
      act(() => {
        if (v === '50% 50%') { if (site.사진위치) { delete site.사진위치[src]; if (!Object.keys(site.사진위치).length) delete site.사진위치; } }
        else { site.사진위치 ??= {}; site.사진위치[src] = v; }
      }, { panel: false });
    },
  });
}
// 같은 영역 안의 글 요소(사진 말고). 사진 위치 막대가 이 글을 가리지 않는 자리를 고르는 데 쓴다.
function sectionTextEls(img) {
  const w = img.closest('[data-sec]'); if (!w) return [];
  return [...w.querySelectorAll('*')].filter((n) => !n.contains(img) && !img.contains(n) && [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()));
}
// 학원 정보에 있는 글·사진이면 학원 정보 칸을 고친다 (화면에서 고쳐도 학원 정보와 같이 바뀌게)
function acadLeaf(value) {
  const v = norm(value); if (!v) return undefined;
  const k = Object.keys(academy).find((key) => typeof academy[key] === 'string' && norm(plainOf(academy[key])) === v);
  if (!k) return undefined;
  return { value, set: (x) => { if (x === '' && !schema.academy.required.includes(k)) delete academy[k]; else academy[k] = x; } };
}
// 글 고치기: contenteditable 로 연다. 굵게·기울임·링크는 같은 칸에서 바로 입히고, 저장은 domRich/valueOf 가 허용 태그만 남긴다.
function startTextEdit(node, leaf) {
  if (S.editing) return;
  dismissHint();
  S.editing = true;
  const multi = /\n/.test(plainOf(leaf.value)) || /<br>/i.test(leaf.value) || node.tagName === 'P' || node.tagName === 'BLOCKQUOTE' || node.tagName === 'DIV';
  const beforeRich = domRich(node);
  const a = node.closest?.('a[href]') ?? null;
  const link = a ? linkLeafOf(a) : null;   // 글이 링크이면 같은 자리에서 주소도 고친다
  const ac = new AbortController();         // 글 고치기가 끝나면 한꺼번에 떼어 낸다
  const opt = { signal: ac.signal };
  let composing = false;                    // 한글 조합 중에는 서식 명령·Enter 로 끝내기를 하지 않는다
  let saved = null;                         // 링크를 달 글 범위 (주소 칸을 여는 동안 기억)
  node.classList.add('ed-live'); node.setAttribute('contenteditable', 'true'); node.focus();
  const sel = fdoc.getSelection(); sel.selectAllChildren(node); // 처음 누르면 전체 선택: 바로 치면 새 글로 바뀐다
  let closed = false;
  const finish = (ok, href) => {
    if (closed) return; closed = true;
    ac.abort();
    canvasTools?.hideBar();
    const afterRich = domRich(node);
    node.removeAttribute('contenteditable'); node.classList.remove('ed-live'); S.editing = false;
    const textChanged = ok && afterRich !== beforeRich;
    const newText = textChanged ? valueOf(node) : null;
    const h = typeof href === 'string' ? href.trim() : '';
    const linkChanged = !!link && ok && !!h && h !== link.value;
    if (textChanged || linkChanged) act(() => { if (textChanged) leaf.set(newText); if (linkChanged) link.set(h); }, { key: 'text:' + beforeRich.slice(0, 20) });
    refreshPreview();
  };
  // 주소 칸으로 포커스가 옮겨 갈 때는 글 고치기를 끝내지 않는다
  const onBlur = (ev) => {
    if (ev?.relatedTarget && canvasTools?.owns(ev.relatedTarget)) return;
    if (canvasTools?.pressing()) { node.focus(); return; }   // 막대 단추를 누르는 중에는 글 고치기를 끝내지 않는다 (390 탭이 가끔 안 먹던 문제)
    finish(true);
  };
  const onKey = (ev) => {
    if (ev.isComposing || composing || ev.keyCode === 229) return;
    if (ev.key === 'Escape') { ev.preventDefault(); finish(false); }
    else if (ev.key === 'Enter' && (!multi || ev.metaKey || ev.ctrlKey)) { ev.preventDefault(); node.blur(); }
  };
  // 붙여넣기: 허용 태그만 남기고 나머지 서식은 걷어 낸다 (글은 그대로)
  const onPaste = (ev) => {
    ev.preventDefault();
    const html = ev.clipboardData?.getData('text/html') ?? '';
    const text = ev.clipboardData?.getData('text/plain') ?? '';
    if (html) {
      let r = domRich(new DOMParser().parseFromString(html, 'text/html').body);
      if (!multi) r = r.replace(/<br>/g, ' ');
      fdoc.execCommand('insertHTML', false, sanitizeRich(r));
    } else fdoc.execCommand('insertText', false, multi ? text : text.replace(/\s*\n+\s*/g, ' '));
  };
  node.addEventListener('blur', onBlur, opt);
  node.addEventListener('keydown', onKey, opt);
  node.addEventListener('paste', onPaste, opt);
  node.addEventListener('compositionstart', () => { composing = true; }, opt);
  node.addEventListener('compositionend', () => { composing = false; }, opt);
  // 도구 막대의 굵게·기울임·링크. 켜짐 상태는 버튼에 그대로 보여 준다.
  let tb = null;
  const fmtState = () => ({ bold: fdoc.queryCommandState('bold'), italic: fdoc.queryCommandState('italic') });
  const inTag = (sel2) => { const n = sel.anchorNode; const e = n?.nodeType === 1 ? n : n?.parentElement; return !!e?.closest?.(sel2) && node.contains(e); };
  const fmt = {
    state: fmtState,
    // 제목처럼 글자 모양 자체가 굵은 글은 '굵게'를 눌러도 굵기를 풀지 않는다 (저장 값이 깨지지 않게). 직접 입힌 굵기는 그대로 끈다.
    bold: () => {
      if (composing) return;
      if (fdoc.queryCommandState('bold') && !inTag('b,strong')) return toast('이미 굵은 글이에요');
      fdoc.execCommand('bold'); tb?.sync(fmtState());
    },
    italic: () => { if (composing) return; fdoc.execCommand('italic'); tb?.sync(fmtState()); },
    remember: () => {
      const r = sel.rangeCount ? sel.getRangeAt(0) : null;
      if (r && !r.collapsed && node.contains(r.commonAncestorContainer)) { saved = r.cloneRange(); return; }
      saved = fdoc.createRange(); saved.selectNodeContents(node);
    },
    link: (v) => {
      const raw = String(v ?? '').trim();
      const h = safeHref(/^[a-z][a-z0-9+.-]*:/i.test(raw) || !/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(raw) ? raw : `https://${raw}`);
      if (!h) { toast('http, https, 전화(tel:), 메일(mailto:) 주소만 달 수 있어요'); return false; }
      if (node.closest('a')) { toast('이미 링크인 글에는 링크를 또 달 수 없어요'); return false; }
      node.focus();
      if (saved) { sel.removeAllRanges(); sel.addRange(saved); }
      fdoc.execCommand('createLink', false, h);
      return true;
    },
  };
  tb = canvasTools?.showText(node, (href) => finish(true, href), link ? { value: link.value } : null, fmt) ?? null;
  tb?.sync(fmtState());
  fdoc.addEventListener('selectionchange', () => tb?.sync(fmtState()), opt);
}
// 링크 주소를 고칠 칸 (화면 글자가 아니라 주소 자체와 같은 값을 가진 저장 위치)
function linkLeafOf(a) {
  const href = a.getAttribute('href') || '';
  if (!href || href === '#') return null;
  const w = a.closest('[data-sec]'); const i = w ? Number(w.dataset.sec) : -1;
  const sec = i >= 0 ? cur().섹션[i] : null, def = sec ? secDef(i) : null;
  const leaves = sec && def ? leavesOf(sec, def, academy) : [];
  return leaves.find((l) => l.value === href) ?? acadLeaf(href) ?? null;
}
// 글 칸이 없는 링크(그림 단추 등): 주소만 그 자리에서 고친다
function linkOnly(a, leaf) {
  const done = once((v) => {
    canvasTools?.hideBar();
    const h = typeof v === 'string' ? v.trim() : '';
    if (h && h !== leaf.value) act(() => leaf.set(h), { key: 'link:' + leaf.value });
  });
  canvasTools?.showLinkOnly(a, leaf.value, done);
}
const once = (fn) => { let d = false; return (...x) => { if (!d) { d = true; fn(...x); } }; };

// ───────── 목록 항목: 화면에서 항목을 찾아 그 자리에서 옮기고·지우고·넣는다 ─────────
let itemHits = [], itemPending = null, curItem = null;
// 항목 글을 담은 가장 안쪽 요소를 찾고, 다른 항목과 섞이기 전까지 올라가 항목 상자를 정한다
function findItemBox(root, key, others) {
  let text = null, len = Infinity;
  for (const n of root.querySelectorAll('*')) {
    const t = norm(n.textContent);
    if (t.includes(key) && t.length < len) { text = n; len = t.length; }
  }
  if (!text) return null;
  let box = text;
  while (box.parentElement && box.parentElement !== root) {
    const pt = norm(box.parentElement.textContent);
    if (others.some((o) => pt.includes(o))) break;
    box = box.parentElement;
  }
  return { box, text };
}
function locateItems() {
  itemHits = [];
  if (!fdoc || !cur()) return;
  cur().섹션.forEach((sec, si) => {
    const def = secDef(si), w = secWrap(si);
    if (!def || !w || w.hasAttribute('data-hole')) return;
    for (const list of listsOf(sec, def, academy)) {
      const keys = list.items.map((it) => norm(plainOf(itemKeyText(it))));
      if (keys.some((k) => !k)) continue;
      const found = keys.map((k, i) => findItemBox(w, k, keys.filter((_, j) => j !== i)));
      if (found.some((f) => !f)) continue;
      const boxes = found.map((f) => f.box);
      if (new Set(boxes).size !== boxes.length || boxes.some((b) => b.parentElement !== boxes[0].parentElement)) continue;
      list.items.forEach((it, i) => itemHits.push({ si, list, i, box: boxes[i], text: found[i].text, key: keys[i], keyField: itemKeyField(it) }));
    }
  });
}
const itemHitAt = (t) => [...itemHits].reverse().find((h) => h.box.contains(t)) ?? null;
// 항목의 글 칸 (목록이 기본값이어도 고칠 때 복사본을 만든다)
function itemLeaf(h) {
  const v = h.list.items[h.i];
  return { value: h.keyField ? v[h.keyField] : v, set: (x) => { const a = mutableList(h.list.p); if (h.keyField) a[h.i][h.keyField] = x; else a[h.i] = x; } };
}
function moveItem(h, d) { const j = h.i + d; act(() => { const a = mutableList(h.list.p); [a[h.i], a[j]] = [a[j], a[h.i]]; }); }
function removeItem(h) {
  act(() => { mutableList(h.list.p).splice(h.i, 1); });
  toastAction('항목을 지웠어요', '되돌리기', undo);
}
// 목록 끝마다 늘 보이는 '＋ 항목 추가' (칸 바로 아래, 화면이 다시 그려질 때마다 자리를 맞춘다)
let itemAdds = [];
function layoutItemAdds() {
  itemAdds.forEach((a) => a.remove()); itemAdds = [];
  if (!fdoc?.body) return;
  const last = new Map();
  for (const h of itemHits) { const k = h.si + '|' + h.list.key; const p = last.get(k); if (!p || h.i > p.i) last.set(k, h); }
  for (const h of last.values()) {
    const r = rectOf(h.box); if (!r) continue;
    const b = el('button', { type: 'button', class: 'ed-add-item', title: '목록 맨 끝에 새 항목을 넣어요', onclick: (e) => { e.stopPropagation(); addItemAfter(h); } }, '＋ 항목 추가');
    b.style.top = r.bottom + 6 + 'px'; b.style.left = r.left + 'px';
    fdoc.body.append(b); itemAdds.push(b);
  }
}
function addItemAfter(h) {
  act(() => { const a = mutableList(h.list.p); a.splice(h.i + 1, 0, blankItem(a[h.i])); });
  // 새 항목은 바로 글 칸을 열어 준다 (화면이 새로 그려진 뒤)
  itemPending = { si: h.si, key: h.list.key, i: h.i + 1 };
}
function openNewItem(p, tries = 0) {
  locateItems();
  const h = itemHits.find((x) => x.si === p.si && x.list.key === p.key && x.i === p.i);
  if (h && h.keyField !== undefined) { startTextEdit(h.text, itemLeaf(h)); return; }
  if (tries < 15) setTimeout(() => openNewItem(p, tries + 1), 120);
}
function onItemOver(e) {
  const t = e.target; if (canvasTools?.owns(t) || S.editing) return;
  const k = canvasTools?.kind();
  if (k === 'text' || k === 'link' || k === 'media') return;   // 고른 글·사진 막대를 가리지 않는다
  const h = itemHitAt(t);
  if (!h) {
    if (curItem) {
      curItem = null; canvasTools?.hideItem(); fdoc?.querySelectorAll('.ed-item-hit').forEach((x) => x.classList.remove('ed-item-hit'));
      const w = t.closest?.('[data-sec]'); if (w) showSecBox(Number(w.dataset.sec));
    }
    return;
  }
  // 같은 항목 위에 있어도 막대가 없으면 다시 띄운다 (글 고치기가 끝나면 막대가 떼어지는데, 그 뒤 같은 항목에 머물러도 안 뜨던 문제)
  if (curItem && curItem.box === h.box && k === 'item') return;
  curItem = h;
  fdoc.querySelectorAll('.ed-item-hit').forEach((x) => x.classList.remove('ed-item-hit'));
  h.box.classList.add('ed-item-hit');
  canvasTools?.showItem(rectOf(h.box), {
    canUp: h.i > 0, canDown: h.i < h.list.items.length - 1,
    up: () => moveItem(h, -1), down: () => moveItem(h, 1), remove: () => removeItem(h), add: () => addItemAfter(h),
  });
}

// ───────── 영역 조작 ─────────
const cur = () => site.페이지[S.page];
function moveSec(i, d) { const s = cur().섹션, k = i + d; if (k < 0 || k >= s.length) return; act(() => { [s[i], s[k]] = [s[k], s[i]]; }); S.focusSec = k; }
async function delSec(i) {
  const s = cur().섹션[i];
  if (!(await askYes('이 영역을 지울까요?', `“${nameOf(s.type)}” 영역이 지워져요. (위쪽 “되돌리기”로 살릴 수 있어요)`, '지우기', true))) return;
  act(() => { cur().섹션.splice(i, 1); }); if (S.drawer?.kind === 'sec') closeDrawer();
}
function newSection(b) {
  const sec = { type: b.type, variant: b.variants[0].id };
  if (b.sample) sec.props = clone(b.sample);
  else { const req = Object.entries(b.inputs).filter(([, d]) => d.required); if (req.length) sec.props = Object.fromEntries(req.map(([k]) => [k, ''])); }
  return sec;
}

// ───────── 고르는 창: 영역 추가 / 모양 바꾸기 ─────────
async function thumbs(items) {
  const r = await api('/api/thumb', { items, style: site.스타일, academy });
  return r.docs;
}
// 영역 추가: 묶음 제목 없이 큰 그림 격자. 설명은 마우스를 올리면 나온다.
function openAddPicker(at) {
  const close = () => shade.remove();
  const holders = new Map();
  const blocks = schema.blocks;
  const grid = el('div', { class: 'bigcards' }, blocks.map((b) => {
    const th = el('div', { class: 'thumb' }); holders.set(b.type, th);
    return el('button', { class: 'pcard big', title: b.desc, onclick: () => { close(); act(() => { cur().섹션.splice(at, 0, newSection(b)); }); S.focusSec = at; } }, th, el('div', { class: 'meta' }, el('b', {}, b.name)));
  }));
  const shade = el('div', { class: 'shade', onclick: (e) => { if (e.target === shade) close(); } }, el('div', { class: 'modal wide' }, el('h2', {}, el('span', {}, '어떤 영역을 넣을까요?'), el('button', { onclick: close }, '닫기')),
    el('p', { class: 'sub' }, '넣고 싶은 영역을 고르세요. 넣은 뒤 영역 위의 ‘다른 모양’으로 바로 바꿀 수 있어요.'), el('div', { class: 'mb' }, grid)));
  document.body.append(shade);
  thumbs(blocks.map((b) => ({ type: b.type, variant: b.variants[0].id, props: b.sample }))).then((docs) => blocks.forEach((b, k) => {
    const th = holders.get(b.type); if (th) fillThumb(th, docs[k]);
  }));
}
// 모양 바꾸기 창: 묶음 칩(개수) · 많이 쓰는 순/번호 순 · 지금 모양 표시 · 한 번에 PAGE 개씩 '더 보기'.
// 모양이 1,000개를 넘어도 느려지지 않게 카드는 보여 줄 때 만들고, 미리보기 그림은 창 안에서 보일 때만 몇 개씩 모아 그린다.
const PAGE = 24;
function openShapePicker(i) {
  const sec = cur().섹션[i], b = blockOf(sec.type); if (!b) return;
  if (S.designsOpen) closeDesigns();
  const now = sec.variant ?? 1;
  const close = () => { io.disconnect(); clearTimeout(flushTimer); shade.remove(); };
  const body = el('div', { class: 'mb' });
  const view = { tab: '전체', sort: 'usage', limit: PAGE };
  const props = { ...(b.sample ?? {}), ...(sec.디자인값 ?? {}), ...(sec.props ?? {}) };
  // 보일 때만 그리기
  const holders = new Map(), asked = new Set(), waiting = new Set();
  let flushTimer;
  const flush = async () => {
    const ids = [...waiting].slice(0, 8); ids.forEach((id) => waiting.delete(id));
    if (waiting.size) flushTimer = setTimeout(flush, 30);
    if (!ids.length || !shade.isConnected) return;
    const docs = await thumbs(ids.map((id) => ({ type: b.type, variant: id, props })));
    if (shade.isConnected) ids.forEach((id, k) => fillThumb(holders.get(id), docs?.[k] || ''));
  };
  const io = new IntersectionObserver((ents) => {
    for (const e of ents) {
      if (!e.isIntersecting) continue;
      const id = Number(e.target.dataset.id); io.unobserve(e.target);
      if (asked.has(id)) continue;
      asked.add(id); waiting.add(id);
    }
    clearTimeout(flushTimer); flushTimer = setTimeout(flush, 40);
  }, { root: body, rootMargin: '200px 0px' });
  const cards = new Map();
  const cardOf = (v) => {
    if (cards.has(v.id)) return cards.get(v.id);
    const th = el('div', { class: 'thumb', 'data-id': v.id }, el('div', { class: 'loading' }, '그림 준비 중…')); holders.set(v.id, th);
    const on = v.id === now;
    const card = el('button', { class: `pcard${on ? ' on' : ''}`, 'data-id': v.id, title: v.source ? `참고: ${v.source}` : '', onclick: () => { close(); if (!on) { act(() => { sec.variant = v.id; }); toast(`“${v.name}” 모양으로 바꿨어요`); } S.focusSec = i; } },
      on ? el('span', { class: 'now' }, '지금 모양') : null, th,
      el('div', { class: 'meta' }, el('b', {}, `${v.id}. ${v.name}`), el('small', {}, [groupOf(v), on ? '지금 쓰는 모양' : '눌러서 바꾸기'].filter(Boolean).join(' · '))));
    cards.set(v.id, card);
    return card;
  };
  const grid = el('div', { class: 'cards' });
  const more = el('button', { class: 'more-shapes', onclick: () => { view.limit += PAGE; draw(false); } });
  const tabsBox = el('div', { class: 'stabs' });
  const draw = (top = true) => {
    const all = sortShapes(b.variants, view.sort).filter((v) => view.tab === '전체' || groupOf(v) === view.tab);
    const list = all.slice(0, view.limit);
    // 지금 모양이 아직 안 보이는 뒤쪽에 있으면 맨 앞에 붙여 둔다
    const curV = all.find((v) => v.id === now);
    if (curV && !list.includes(curV)) list.unshift(curV);
    grid.replaceChildren(...list.map(cardOf));
    for (const v of list) if (!asked.has(v.id)) io.observe(holders.get(v.id));
    const left = all.length - Math.min(view.limit, all.length);
    more.textContent = '더 보기';
    more.style.display = left > 0 ? '' : 'none';
    tabsBox.querySelectorAll('button').forEach((t) => t.classList.toggle('on', t.dataset.tab === view.tab));
    sortSel.value = view.sort;
    if (top) body.scrollTop = 0;
  };
  const tabs = shapeTabs(b.variants);
  if (tabs.length > 1) tabsBox.append(...tabs.map((t) => el('button', { 'data-tab': t.name, onclick: () => { view.tab = t.name; view.limit = PAGE; draw(); } }, el('span', {}, t.name), el('em', {}, String(t.count)))));
  const sortSel = el('select', { class: 'ssort', title: '정렬', onchange: (e) => { view.sort = e.target.value; view.limit = PAGE; draw(); } },
    el('option', { value: 'usage' }, '많이 쓰는 순'), el('option', { value: 'id' }, '번호 순'));
  const cv = b.variants.find((v) => v.id === now);
  const whole = el('button', { class: 'bp-whole', type: 'button', onclick: () => { close(); toggleDesigns(); } }, '디자인 통째로 바꾸기');
  // 디자인 'Block Picker': 화면 오른쪽 창. 왼쪽 미리보기는 그대로 보여서 바로 확인할 수 있다.
  const shade = el('div', { class: 'shade bp-shade', onclick: (e) => { if (e.target === shade) close(); } }, el('div', { class: 'modal shapes bp', role: 'dialog', 'aria-label': `모양 바꾸기 — ${b.name}` },
    el('h2', {}, el('span', {}, '모양 바꾸기'), el('button', { onclick: close }, '닫기')),
    el('p', { class: 'sub' }, `${b.name} · 지금 모양: ${cv ? `${cv.id}. ${cv.name}` : now}`),
    el('div', { class: 'sbar' }, tabsBox, el('div', { class: 'sside' }, sortSel)), body,
    el('div', { class: 'bp-foot' }, el('span', {}, '바꾼 모양은 바로 적용돼요. 툴바의 되돌리기로 되돌릴 수 있어요.'), whole, el('button', { class: 'bp-done', onclick: close }, '완료'))));
  body.append(grid, more);
  document.body.append(shade);
  draw();
}

// ───────── 오른쪽 서랍: 내용 고치기 / 꾸미기 / 학원 정보 ─────────
function openDrawer(kind, idx) { if (S.designsOpen) closeDesigns(); S.drawer = { kind, idx }; drawPanel(); if (kind === 'sec') { S.focusSec = idx; fdoc && showSecBox(idx); } }
function closeDrawer() { S.drawer = null; drawPanel(); }
function drawPanel() {
  drawerEl?.remove(); drawerEl = null;
  if (!S.drawer || !canvas) return;
  const { kind, idx } = S.drawer;
  const title = kind === 'style' ? '꾸미기' : kind === 'academy' ? '학원 정보' : `${nameOf(cur().섹션[idx]?.type)} 설정`;
  const body = el('div', { class: 'body' });
  drawerEl = el('div', { class: 'drawer' }, el('h3', {}, el('span', {}, title), el('button', { onclick: closeDrawer }, '닫기')), body);
  canvas.append(drawerEl);
  if (kind === 'style') styleForm(body); else if (kind === 'academy') academyForm(body); else if (cur().섹션[idx]) secForm(body, idx);
}

// 칸 하나 만들기: 값이 저장되는 곳(p)과 칸 종류만 알면 된다
function field(label, input, help) { return el('div', { class: 'field' }, label ? el('label', {}, label) : null, input, help ? el('div', { class: 'help' }, help) : null); }
function textInput(p, { long = false, ph = '', key = '', required = false } = {}) {
  const v = p.get();
  const onv = (e) => act(() => { const x = e.target.value; if (x === '' && !required && p.own !== false && p.optionalDelete) p.optionalDelete(); else p.set(x); }, { key: 'f:' + key, panel: false });
  const shown = typeof v === 'string' ? plainOf(v) : ''; // 칸에는 화면 글자만 (꾸밈 태그는 보이지 않게)
  return long ? el('textarea', { placeholder: ph, oninput: onv }, shown) : el('input', { type: 'text', placeholder: ph, value: shown, oninput: onv });
}
// 사진 올리기 (파일 고르기·끌어다 놓기 공용)
// 큰 사진은 줄여서(긴 변 2000px, webp) 보내고, 올리는 동안 '사진 올리는 중' 표시를 띄운다
async function uploadImage(f, setter) {
  const bad = checkPhotoFile(f);
  if (bad) return toast(bad);
  const busy = el('div', { class: 'toast busy', role: 'status' }, el('span', { class: 'spin', 'aria-hidden': 'true' }), '사진 올리는 중… 잠시만 기다려 주세요');
  document.body.append(busy);
  try {
    const out = await shrinkPhoto(f);
    const r = await (await fetch(`${API}/upload?name=${encodeURIComponent(out.name)}`, { method: 'POST', body: out })).json();
    if (r.error) return toast(r.error);
    act(() => setter(r.path)); toast('사진을 바꿨어요');
  } catch (e) {
    toast(e.message || '사진을 올리지 못했어요. 다시 해 주세요');
  } finally {
    busy.remove();
  }
}
// 되돌릴 수 있는 안내 줄 ('지웠어요 · 되돌리기')
function toastAction(msg, label, fn) {
  const t = el('div', { class: 'toast toast-act', role: 'status' }, el('span', {}, msg), el('button', { type: 'button', onclick: () => { t.remove(); fn(); } }, label));
  document.body.append(t); setTimeout(() => t.remove(), 6000);
}
let photoPicker = null;
function pickImage(setter) {
  if (!photoPicker) { photoPicker = el('input', { type: 'file', accept: 'image/*', style: 'display:none' }); document.body.append(photoPicker); }
  const inp = photoPicker;
  inp.onchange = () => {
    const f = inp.files?.[0]; inp.onchange = null; inp.value = '';
    if (f) uploadImage(f, setter); else toast('파일을 고르지 않았어요');
  };
  inp.click();
}
// 미리보기 위의 사진에 파일을 끌어다 놓으면 그 자리에서 바뀐다
function photoAt(t) {
  const w = t?.closest?.('[data-sec]'); if (!w || w.hasAttribute('data-hole')) return null;
  const hit = hitAt(t, Number(w.dataset.sec));
  return hit?.kind === 'image' ? hit : null;
}
function hasFiles(e) { return !!e.dataTransfer && [...e.dataTransfer.types].includes('Files'); }
function onFrameDragOver(e) {
  if (!hasFiles(e)) return;
  fdoc.querySelectorAll('.ed-drop').forEach((x) => x.classList.remove('ed-drop'));
  const hit = photoAt(e.target);
  if (!hit) return;
  e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
  hit.el.classList.add('ed-drop');
}
function onFrameDrop(e) {
  if (!hasFiles(e)) return;
  e.preventDefault();
  fdoc.querySelectorAll('.ed-drop').forEach((x) => x.classList.remove('ed-drop'));
  const hit = photoAt(e.target);
  const f = [...e.dataTransfer.files].find((x) => x.type.startsWith('image/'));
  if (!hit) return toast('사진 위에 놓아 주세요');
  if (!f) return toast('사진 파일만 놓을 수 있어요');
  if (!hit.leaf) return toast('이 사진 자리는 영역 칸의 “사진 바꾸기”로 올려 주세요');
  uploadImage(f, hit.leaf.set);
}
function imageInput(getPath, setPath, { clearable = true } = {}) {
  const path = getPath();
  return el('div', { class: 'imgf' }, path ? el('img', { src: `${PREVIEW}${path}`, alt: '' }) : el('div', { class: 'none' }, '사진 없음'),
    el('div', {}, el('button', { onclick: () => pickImage(setPath) }, '사진 바꾸기'), ' ', path && clearable ? el('button', { class: 'ghost', onclick: () => act(() => setPath('')) }, '지우기') : null));
}
// 사진 칸이 목록(첫 장 사용)이거나 글자 하나인 경우를 모두 다룬다
function imagePtr(p) {
  const v = p.get();
  if (Array.isArray(v)) {
    return { get: () => { const f = p.get()?.[0]; return typeof f === 'string' ? f : f?.그림 ?? ''; }, set: (x) => { const a = mutableList(p); if (!a.length) a.push(x); else if (isObj(a[0])) a[0].그림 = x; else a[0] = x; } };
  }
  return { get: () => (typeof p.get() === 'string' ? p.get() : ''), set: (x) => p.set(x) };
}

function secForm(body, i) {
  const sec = cur().섹션[i], b = blockOf(sec.type); if (!b) return;
  body.append(el('div', { class: 'help', style: 'margin:0 0 6px;color:#6b7380' }, b.desc));
  body.append(field('모양', el('select', { onchange: (e) => act(() => { sec.variant = Number(e.target.value); }), }, b.variants.map((v) => el('option', { value: v.id, selected: v.id === (sec.variant ?? 1) }, `${v.id}. ${v.name}`)))));
  for (const [key, d] of Object.entries(b.inputs)) {
    const p = propPtr(sec, b, academy, key);
    const note = p.fromAcademy ? '학원 정보와 같이 쓰는 내용이에요. 여기서 고치면 학원 정보도 같이 바뀌어요.' : '';
    const label = d.label + (d.required ? ' *' : '');
    if (d.type === 'boolean') body.append(field('', el('label', { style: 'display:flex;gap:8px;align-items:center' }, el('input', { type: 'checkbox', checked: p.get() ?? d.default ?? false, onchange: (e) => act(() => p.set(e.target.checked), { panel: false }) }), label)));
    else if (d.type === 'number') {
      if (d.options) { const opts = parseOptions(d.rawLabel, d.options); body.append(field(label.replace(/:.*$/, ''), el('select', { onchange: (e) => act(() => p.set(Number(e.target.value)), { panel: false }) }, opts.map((o) => el('option', { value: o.id, selected: o.id === (p.get() ?? d.default) }, o.name))))); }
      else body.append(field(label, el('input', { type: 'number', value: p.get() ?? '', oninput: (e) => act(() => { if (e.target.value === '') { if (sec.props) delete sec.props[key]; } else p.set(Number(e.target.value)); }, { key: 'n:' + key, panel: false }) })));
    } else if (d.type === 'image') { const ip = imagePtr(p); body.append(field(label, imageInput(ip.get, ip.set), note)); }
    else if (d.type === 'list') body.append(listField(label.replace(/\s*목록$/, ''), p, d, note));
    else {
      const ph = typeof d.default === 'string' && !REF.test(d.default) ? '' : '';
      body.append(field(label, textInput(p, { long: d.type === 'longtext', ph: d.type === 'link' ? 'https://… 또는 #상담' : ph, key: `${i}.${key}`, required: d.required }), note));
    }
  }
  body.append(el('details', { class: 'more' }, el('summary', {}, '더보기'),
    field('', el('label', { style: 'display:flex;gap:8px;align-items:center' }, el('input', { type: 'checkbox', checked: sec.show === false, onchange: (e) => act(() => { if (e.target.checked) sec.show = false; else delete sec.show; }) }), '이 영역을 화면에서 잠시 숨기기'))));
}

function listField(label, p, d, note) {
  const keys = parseItemKeys(d.rawLabel);
  const noun = itemNoun(label);
  const wrap = el('div', { class: 'field' }, el('label', {}, label));
  if (note) wrap.append(el('div', { class: 'help' }, note));
  const arr = p.get(); const items = Array.isArray(arr) ? arr : [];
  const mut = () => mutableList(p);
  items.forEach((it, i) => {
    const card = el('div', { class: 'item' }, el('div', { class: 'ih' }, el('span', {}, `${noun} ${i + 1}`),
      el('button', { disabled: i === 0, title: '위로 올려요', onclick: () => act(() => { const a = mut(); [a[i - 1], a[i]] = [a[i], a[i - 1]]; }) }, '위로'), el('button', { disabled: i === items.length - 1, title: '아래로 내려요', onclick: () => act(() => { const a = mut(); [a[i + 1], a[i]] = [a[i], a[i + 1]]; }) }, '아래로'),
      el('button', { class: 'danger', onclick: () => act(() => { mut().splice(i, 1); }) }, '지우기')));
    if (!isObj(it)) card.append(el('input', { type: 'text', value: it ?? '', oninput: (e) => act(() => { mut()[i] = e.target.value; }, { key: `li:${label}${i}`, panel: false }) }));
    else {
      const cols = keys ?? Object.keys(it).map((k) => ({ key: k, array: Array.isArray(it[k]) }));
      const seen = new Set(cols.map((c) => c.key)); for (const k of Object.keys(it)) if (!seen.has(k)) cols.push({ key: k, array: Array.isArray(it[k]) });
      for (const c of cols) card.append(itemCell(c, i, mut, label));
    }
    wrap.append(card);
  });
  wrap.append(el('button', { onclick: () => act(() => { const a = mut(); a.push(keys ? Object.fromEntries(keys.filter((k) => !k.array).slice(0, 2).map((k) => [k.key, ''])) : ''); }) }, `＋ ${noun} 추가`));
  return wrap;
}
function itemCell(c, i, mut, label) {
  const type = itemFieldType(c.key, c.array);
  const get = () => mut()[i]?.[c.key];
  const set = (v, key) => act(() => { const o = mut()[i]; if (v === '' || v === undefined || (Array.isArray(v) && !v.length) || v === false) delete o[c.key]; else o[c.key] = v; }, { key, panel: false });
  const o = mut()[i] ?? {}; const v = o[c.key];
  if (type === 'bool') return el('label', { style: 'display:flex;gap:6px;align-items:center;margin:4px 0;font-size:13px' }, el('input', { type: 'checkbox', checked: !!v, onchange: (e) => set(e.target.checked, '') }), c.key);
  if (type === 'image') return field(c.key, imageInput(() => (typeof v === 'string' ? v : ''), (x) => { const oo = mut()[i]; if (x) oo[c.key] = x; else delete oo[c.key]; }));
  if (type === 'lines') return field(c.key + ' (한 줄에 하나씩)', el('textarea', { style: 'min-height:56px', value: Array.isArray(v) ? v.join('\n') : '', oninput: (e) => set(e.target.value.split('\n').map((s) => s.trim()).filter(Boolean), `l:${label}${i}${c.key}`) }));
  if (type === 'number') return field(c.key, el('input', { type: 'number', value: v ?? '', oninput: (e) => set(e.target.value === '' ? '' : Number(e.target.value), `l:${label}${i}${c.key}`) }));
  if (type === 'longtext') return field(c.key, el('textarea', { style: 'min-height:56px', value: v ?? '', oninput: (e) => set(e.target.value, `l:${label}${i}${c.key}`) }));
  return field(c.key, el('input', { type: 'text', value: typeof v === 'string' ? v : '', oninput: (e) => set(e.target.value, `l:${label}${i}${c.key}`) }));
}

function academyForm(body) {
  const A = schema.academy;
  const one = (k, label, o = {}) => body.append(field(label + (A.required.includes(k) ? ' *' : ''), textInput({ get: () => academy[k], set: (v) => { if (v === '' && !A.required.includes(k)) delete academy[k]; else academy[k] = v; } }, { key: 'a:' + k, long: o.long, ph: o.ph, required: A.required.includes(k) }), o.help));
  one('이름', '학원 이름'); one('전화', '전화번호'); one('주소', '주소');
  one('운영시간', '운영 시간', { ph: '예: 월~금 14:00~22:00' }); one('카카오채널', '카카오톡 채널 주소', { ph: 'https://pf.kakao.com/…' });
  one('소개', '학원 소개 글', { long: true });
  const lp = { get: () => academy.로고, set: (x) => { if (x) academy.로고 = x; else delete academy.로고; } };
  body.append(field('로고', imageInput(() => academy.로고 ?? '', lp.set)));
  body.append(listField('과목', ptr(academy, '과목'), { rawLabel: '과목' }, ''));
  body.append(el('div', { class: 'help' }, '강사·후기·공지 같은 목록은 화면에서 해당 영역의 “내용 고치기”로 고쳐요.'));
}

function styleForm(body) {
  site.스타일 ??= {}; const s = site.스타일, def = schema.style.defaults, o = schema.style.options;
  const val = (k) => s[k] ?? def[k];
  const set = (k, v) => act(() => { s[k] = v; });
  body.append(el('div', { class: 'group', style: 'margin-top:4px' }, '색 조합'));
  body.append(el('div', { class: 'sw' }, sortByUsage(COLOR_SETS).map((c) => el('button', { class: val('대표색').toLowerCase() === c.대표색 && val('배경') === c.배경 ? 'on' : '', title: c.name, onclick: () => act(() => { s.대표색 = c.대표색; s.배경 = c.배경; }) },
    el('i', { style: `background:linear-gradient(90deg,${c.대표색} 70%,${c.배경 === '흰색' ? '#fff' : c.배경 === '연한회색' ? '#f4f5f7' : '#fff'} 70%)` }), c.name))));
  body.append(el('div', { class: 'group' }, '글꼴'));
  body.append(el('div', { class: 'fonts' }, sortByUsage(FONT_SETS).map((f) => el('button', { class: val('글꼴') === f.key ? 'on' : '', style: `font-family:${f.family}`, onclick: () => set('글꼴', f.key) }, `${f.name} — 가나다 ABC`))));
  const choice = (k, label) => field(label, el('div', { class: 'choice' }, o[k].map((v) => el('button', { class: val(k) === v ? 'on' : '', onclick: () => set(k, v) }, v))));
  body.append(el('details', { class: 'more' }, el('summary', {}, '더보기 (세부 꾸미기)'),
    field('직접 고른 대표 색', el('input', { type: 'color', value: val('대표색'), oninput: (e) => act(() => { s.대표색 = e.target.value; }, { key: 'color', panel: false }) })),
    choice('모서리', '모서리 둥글기'), choice('간격', '영역 사이 간격'), choice('글자크기', '글자 크기'), choice('폭', '화면 폭'), choice('그림자', '그림자'), choice('배경', '배경색'),
    field('', el('label', { style: 'display:flex;gap:8px;align-items:center' }, el('input', { type: 'checkbox', checked: !!s.섹션배경번갈아, onchange: (e) => set('섹션배경번갈아', e.target.checked) }), '영역마다 배경을 번갈아 칠하기'))));
}

// ───────── 내보내기 ─────────
async function exportSite() {
  clearTimeout(saveTimer);
  const r = await api('/api/export', { site, academy });
  if (!r.ok) return toast('아직 내보낼 수 없어요. 비어 있거나 잘못된 칸이 있는지 확인해 주세요.');
  S.saving = '자동 저장됨'; updateStatus();
  const close = () => shade.remove();
  const shade = el('div', { class: 'shade' }, el('div', { class: 'modal small' }, el('h2', {}, '홈페이지 파일이 만들어졌어요'),
    el('div', { class: 'mb' }, el('p', {}, `파일 ${r.count}개가 이 폴더에 들어 있어요:`), el('p', { style: 'word-break:break-all;background:#f4f5f7;padding:8px;border-radius:8px;font-size:13px' }, r.out),
      el('p', { style: 'color:#6b7380;font-size:14px' }, '이 폴더 안의 내용을 그대로 웹 호스팅에 올리면 홈페이지가 열려요. 다시 고치고 또 내보내도 괜찮아요.')),
    el('div', { class: 'acts' }, el('button', { onclick: async () => { await api('/api/reveal', {}); } }, '폴더 열기'), el('button', { class: 'primary', onclick: close }, '닫기'))));
  document.body.append(shade);
}

window.addEventListener('keydown', (e) => {
  if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z') return;
  const t = e.target; if (t.matches?.('input,textarea,[contenteditable]')) return;
  e.preventDefault(); e.shiftKey ? redo() : undo();
});

// ───────── 시작 ─────────
schema = await api('/api/schema');
// 편집 화면의 글꼴 고르기 버튼과 미리보기에서도 실제 글꼴이 보이도록, 글꼴별 스타일시트를 한 번만 넣는다.
for (const href of new Set(Object.values(schema.style.fontLinks ?? {}).flat())) {
  document.head.append(el('link', { rel: 'stylesheet', href }));
}
const st = await api('/api/state');
if (st.error) { $app.append(el('div', { class: 'warn' }, '저장된 홈페이지 파일을 읽지 못했어요. 파일이 손상되었을 수 있어요. ' + st.error)); }
else { ({ site, academy } = st); showEditor(); } // 저장본이 없으면 서버가 첫 화면 예시를 만들어 준다
// 공개하기 전에 지금 내용을 먼저 저장한다 (웹 서비스의 위쪽 막대에서 씀)
window.__editor = { get site() { return site; }, get academy() { return academy; }, get itemHits() { return itemHits.map((h) => ({ si: h.si, key: h.list.key, i: h.i, text: h.key })); }, hitAt, secDef, leavesOf, flush: () => { clearTimeout(saveTimer); return save(); } };
window.__editorToolbar = () => buildTop();  // 바깥 화면이 공개 뒤 윗줄 주소를 새로 그리라고 부른다
