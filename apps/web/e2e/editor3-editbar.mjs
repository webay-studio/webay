// 편집 영역 위 단추 줄 시험 (진짜 figcraft 웹 빌드, 진짜 누르기):
//  되돌리기·다시 하기, 화면에 맞추기, 영역 위로/아래로/복제/지우기, 사진 바꾸기. 각각 되돌리기 한 번으로 돌아오는지 본다.
//  1440·1280 에서 한 줄인지, 휴대폰 칸과 겹치지 않는지 보고 캡처를 SHOTS_DIR 에 남긴다.
// 실행: SHOTS_DIR=<캡처 폴더> node e2e/editor3-editbar.mjs   (CHROME_PATH 선택)
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { showPhone } from './lib/editor-kit.mjs';

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.resolve(process.env.SHOTS_DIR ?? path.join(WEB, '..', '..', 'shots', 't354'));
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const DESIGN = process.env.DESIGN ?? 'charcoal';
const DESIGN2 = process.env.DESIGN2 ?? 'c05';
const log = (m) => console.log(`[editbar] ${m}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const freePort = () => new Promise((ok, no) => {
  const s = createServer();
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); });
  s.on('error', no);
});

const PORT = await freePort();
const BASE = `http://127.0.0.1:${PORT}`;
const dataDir = await mkdtemp(path.join(tmpdir(), 'webay-t354-'));
const env = { ...process.env, STORE: 'file', WEBAY_DATA_DIR: dataDir, WEBAY_FAKE_AUTH: '1', WEBAY_TEST_PUBLISH_UNLOCK: '1', ROOT_DOMAIN: 'localhost', NEXT_TELEMETRY_DISABLED: '1' };
delete env.VERCEL;
delete env.VERCEL_TOKEN;
delete env.VERCEL_PROJECT_ID;
const next = spawn(path.join(WEB, 'node_modules/.bin/next'), [process.env.SERVER === 'start' ? 'start' : 'dev', '-p', String(PORT)], { cwd: WEB, env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
next.stdout.on('data', () => {});
next.stderr.on('data', (d) => { if (process.env.E2E_DEBUG) process.stderr.write(d); });

let browser;
try {
  for (let i = 0; i < 240; i++) {
    try { if ((await fetch(`${BASE}/`)).status < 500) break; } catch { /* 아직 뜨는 중 */ }
    await sleep(1000);
  }
  browser = await chromium.launch({ executablePath: existsSync(CHROME) ? CHROME : undefined, headless: true });
  mkdirSync(SHOTS, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('dialog', (d) => d.accept());
  assert.equal((await ctx.request.get(`${BASE}/api/auth/fake-login?user=alice01`)).status(), 200, '가짜 로그인 실패');
  await page.goto(`${BASE}/my`, { waitUntil: 'domcontentloaded' });
  // 초안 확인이 끝나 '공개하기'가 켜지면 편집할 수 있다
  await page.waitForFunction(() => document.querySelector('[data-testid="editor3-upload"]')?.disabled === false, null, { timeout: 180000 });
  log('편집기 준비됨');
  // 휴대폰 칸: 처음에는 꺼져 있고(서버가 그린 화면에도 없다), 켜면 다시 열어도 켜져 있다
  assert.ok(!(await (await ctx.request.get(`${BASE}/my`)).text()).includes('data-testid="editor3-phone-preview"'), '서버 화면에 휴대폰 칸이 있으면 잠깐 보였다 사라져요');
  assert.equal(await page.getByTestId('editor3-phone-toggle').getAttribute('aria-checked'), 'false', '처음 값은 끔');
  assert.equal(await page.getByTestId('editor3-phone-preview').count(), 0);
  await sleep(1500); // 처음 폭 맞춤이 끝난 뒤에 켠다
  await showPhone(page);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelector('[data-testid="editor3-upload"]')?.disabled === false, null, { timeout: 180000 });
  assert.equal(await page.getByTestId('editor3-phone-toggle').getAttribute('aria-checked'), 'true', '켠 것은 기억');
  await page.getByTestId('editor3-phone-preview').waitFor();
  await sleep(1500);

  const fc = (cmd, params) => page.evaluate(([c, p]) => document.querySelector('[data-testid="editor3-canvas"]').contentWindow.figcraft.execute(c, p), [cmd, params]);
  const req = (m, p) => page.evaluate(([c, a]) => document.querySelector('[data-testid="editor3-canvas"]').contentWindow.figcraft.request(c, a), [m, p]);
  const status = async () => (await req('ui.inspect')).status;
  const tid = (id) => page.getByTestId(id);
  const btn = (id) => tid(id);
  const shot = (name) => page.screenshot({ path: path.join(SHOTS, `${name}.png`) });

  // 빈 화면: 단추 줄이 있고 되돌릴 것이 없다
  await btn('editor3-undo').waitFor();
  assert.ok(await btn('editor3-undo').isDisabled(), '처음에는 되돌리기가 흐려야 해요');
  assert.ok(await btn('editor3-redo').isDisabled(), '처음에는 다시 하기가 흐려야 해요');
  assert.equal(await tid('section-bar').count(), 0);

  const click = async (id) => {
    const b = btn(id);
    await b.waitFor();
    await page.waitForFunction((t) => !document.querySelector(`[data-testid="${t}"]`)?.disabled, id, { timeout: 15000 });
    await b.click();
    await sleep(900);
  };
  // ── 템플릿 바꾸기·부품 넣기는 되돌리기 한 번 ──
  const topFrames = async () => {
    const doc = await req('document.inspect', { depth: 1, fields: ['name', 'type'] });
    return doc.pages.find((p) => p.id === doc.currentPage).children?.filter((n) => n.type === 'FRAME') ?? [];
  };
  /** 페이지 모양을 id 없이 (자리·크기·글·채우기) 견줄 수 있게 */
  const shape = async () => {
    const frames = await topFrames();
    if (!frames.length) return null;
    const node = await fc('node.get', { id: frames[0].id, depth: 64, fields: ['name', 'type', 'fills', 'absoluteBounds', 'cornerRadius', 'characters'] });
    const strip = (n) => ({ ...n, id: undefined, children: n.children?.map(strip) });
    return JSON.parse(JSON.stringify(strip(node)));
  };
  const panelNote = () => tid('editor3-panel-note').textContent();
  const atTop = async (label) => {
    const [frame] = await topFrames();
    const b = (await fc('node.get', { id: frame.id, depth: 0, fields: ['absoluteBounds'] })).absoluteBounds;
    const v = await fc('view.get');
    assert.ok(Math.abs(v.cy - v.vh / 2 / v.zoom - (b.y - 16 / v.zoom)) < 2, `${label}: 화면이 페이지 맨 위여야 해요 (cy ${v.cy})`);
  };
  const applyDesign = async (design) => {
    await page.getByRole('tab', { name: '템플릿' }).click();
    await tid('editor3-panel-note').evaluate((el) => { el.textContent = ''; }).catch(() => {});
    const t = Date.now();
    await page.locator(`[data-testid="editor3-template-card"][data-design="${design}"]`).click();
    await page.waitForFunction(() => /디자인으로 바꿨어요|바꾸지 못했어요/.test(document.querySelector('[data-testid="editor3-panel-note"]')?.textContent ?? ''), null, { timeout: 180000 });
    const ms = Date.now() - t;
    assert.match(await panelNote(), /디자인으로 바꿨어요$/, '빠진 것 없이 바꿔야 해요');
    await sleep(1500);
    return ms;
  };

  // 빈 화면 → 템플릿
  const undoStart = (await status()).undo;
  const ms1 = await applyDesign(DESIGN);
  log(`템플릿 ${DESIGN} 넣기 ${ms1}ms`);
  assert.equal((await status()).undo, undoStart + 1, '템플릿 바꾸기는 되돌리기 한 칸');
  assert.deepEqual((await status()).selection, [], '바꾼 뒤에는 아무것도 골라지지 않아요');
  assert.equal(await tid('section-bar').count(), 0);
  await atTop('템플릿');
  const first1 = await shape();
  await click('editor3-undo');
  assert.equal(await shape(), null, '되돌리기 한 번이면 빈 화면');
  await click('editor3-redo');
  assert.deepEqual(await shape(), first1, '다시 하기 한 번이면 템플릿');

  // 묶어 넣은 결과가 예전처럼 하나씩 넣은 것과 같은 모양인지
  {
    const { insertPart } = await import('@webay/site-builder/parts/insert.js');
    const parts = path.join(WEB, 'public/builder/parts');
    const file = JSON.parse(await readFile(path.join(parts, `${DESIGN}.json`), 'utf8'));
    await fc('edit.delete', { ids: [(await topFrames())[0].id] });
    const made = await fc('frame.create', { x: 0, y: 0, width: 1440, height: 800, name: '페이지', props: { layout: 'vertical', gap: 0, padding: [0, 0, 0, 0], sizingH: 'fixed', sizingV: 'hug', fill: '#FFFFFF' } });
    for (const sec of file.sections) {
      const r = await insertPart(fc, sec.root, { parent: made.id, x: 0, y: 0, loadImage: async (src) => (await readFile(path.join(parts, src))).toString('base64') });
      assert.deepEqual(r.failures, []);
    }
    await sleep(800);
    assert.deepEqual(await shape(), first1, '하나씩 넣은 것과 같은 모양');
    await fc('select.set', { ids: [] });
    log('묶어 넣기 = 하나씩 넣기 (모양 같음)');
  }

  // 다른 템플릿으로 바꾸기 → 되돌리기 → 부품 넣기(기억한 페이지 틀 확인) → 다시 하기
  await applyDesign(DESIGN);
  const before2 = await shape();
  const undo2 = (await status()).undo;
  log(`템플릿 ${DESIGN2} 넣기 ${await applyDesign(DESIGN2)}ms`);
  assert.equal((await status()).undo, undo2 + 1, '다른 템플릿도 한 칸');
  assert.equal((await topFrames()).length, 1);
  const after2 = await shape();
  assert.notDeepEqual(after2, before2);
  await atTop('다른 템플릿');
  await shot('06-template-changed');
  await click('editor3-undo');
  assert.deepEqual(await shape(), before2, '되돌리기 한 번이면 바꾸기 전 페이지');
  await shot('07-template-undone');
  await click('editor3-redo');
  assert.deepEqual(await shape(), after2, '다시 하기 한 번이면 새 템플릿');
  await click('editor3-undo');
  log('템플릿 바꾸기: 되돌리기·다시 하기 한 번 통과');

  await page.getByRole('tab', { name: '부품' }).click();
  // 종류가 접혀 있으면 첫 종류를 펼친다
  const head = page.locator('[data-testid="editor3-parts-panel"] section button[aria-expanded]').first();
  await head.waitFor({ state: 'attached', timeout: 60000 });
  if ((await head.getAttribute('aria-expanded')) !== 'true') await head.click();
  await tid('editor3-part-card').first().waitFor({ timeout: 60000 });
  const putPart = async () => {
    await tid('editor3-panel-note').evaluate((el) => { el.textContent = ''; }).catch(() => {});
    await tid('editor3-part-card').first().getByRole('button', { name: '맨 아래에' }).click();
    await page.waitForFunction(() => /넣었어요|넣지 못했어요/.test(document.querySelector('[data-testid="editor3-panel-note"]')?.textContent ?? ''), null, { timeout: 60000 });
    assert.equal(await panelNote(), '넣었어요');
    await sleep(900);
  };
  const count = async () => (await shape()).children.length;
  // 되돌린 바로 뒤에 넣는다: 되돌아온 페이지 틀에 들어가야 한다
  const n0 = await count();
  const undo3 = (await status()).undo;
  await putPart();
  assert.equal((await topFrames()).length, 1, '페이지 틀은 하나');
  assert.equal(await count(), n0 + 1, '되돌아온 페이지에 하나 늘어요');
  assert.equal((await status()).undo, undo3 + 1, '부품 넣기는 되돌리기 한 칸');
  assert.deepEqual((await status()).selection, [], '넣은 뒤에도 아무것도 골라지지 않아요');
  await click('editor3-undo');
  assert.deepEqual(await shape(), before2, '부품 넣기: 되돌리기 한 번');
  await click('editor3-redo');
  assert.equal(await count(), n0 + 1, '부품 넣기: 다시 하기 한 번');
  await click('editor3-undo');
  // '맨 위에' (자리를 정해 넣기: 끌어 놓기와 같은 길)
  const undo4 = (await status()).undo;
  await tid('editor3-panel-note').evaluate((el) => { el.textContent = ''; }).catch(() => {});
  await tid('editor3-part-card').first().getByRole('button', { name: '맨 위에' }).click();
  await page.waitForFunction(() => /넣었어요|넣지 못했어요/.test(document.querySelector('[data-testid="editor3-panel-note"]')?.textContent ?? ''), null, { timeout: 60000 });
  assert.equal(await panelNote(), '넣었어요');
  await sleep(900);
  const top = await shape();
  assert.equal(top.children.length, n0 + 1, '맨 위에: 하나 늘어요');
  assert.equal(top.children[0].absoluteBounds.y, top.absoluteBounds.y);
  assert.deepEqual(top.children.slice(1).map((c) => c.name), before2.children.map((c) => c.name), '맨 위에: 새 영역이 첫 번째');
  assert.equal((await status()).undo, undo4 + 1, '맨 위에: 되돌리기 한 칸');
  await click('editor3-undo');
  assert.deepEqual(await shape(), before2, '맨 위에: 되돌리기 한 번');
  log('부품 넣기: 되돌리기·다시 하기 한 번 통과 (맨 아래·맨 위)');
  await page.getByRole('tab', { name: '템플릿' }).click();
  await click('editor3-fit');

  const pageNode = async () => {
    const doc = await req('document.inspect', { depth: 1, fields: ['name', 'type'] });
    const cur = doc.pages.find((p) => p.id === doc.currentPage);
    return cur.children.find((n) => n.name === '페이지');
  };
  const pf = (await pageNode()).id;
  const tree = () => fc('node.get', { id: pf, depth: 64, fields: ['name', 'type', 'fills', 'absoluteBounds', 'cornerRadius', 'visible'] });
  const order = async () => (await tree()).children.map((c) => c.id);

  /** 편집 화면 안에서 페이지 좌표를 누른다 (진짜 마우스) */
  async function canvasClick(px, py, opts = {}) {
    const [view, ui, frameBox] = [await fc('view.get'), await req('ui.inspect'), await tid('editor3-canvas').boundingBox()];
    const [cx0, cy0] = ui.canvas.rect;
    const x = frameBox.x + cx0 + (px - (view.cx - view.vw / 2 / view.zoom)) * view.zoom;
    const y = frameBox.y + cy0 + (py - (view.cy - view.vh / 2 / view.zoom)) * view.zoom;
    // 사람처럼: 먼저 옮기고, 누르고, 잠깐 뒤에 뗀다 (편집기는 화면 한 장마다 마우스를 읽는다)
    await page.mouse.move(x, y, { steps: 3 });
    await sleep(200);
    for (let n = 1; n <= (opts.clickCount ?? 1); n++) {
      await page.mouse.down({ clickCount: n });
      await sleep(60);
      await page.mouse.up({ clickCount: n });
      await sleep(80);
    }
    await sleep(700);
  }
  const assertOneUndo = async (before, label) => {
    assert.equal((await status()).undo, before + 1, `${label}: 되돌리기 한 칸이어야 해요`);
  };
  const selectSection = async (id) => {
    await fc('select.set', { ids: [id] });
    await sleep(900);
  };

  // 1) 진짜 누르기로 영역 단추가 나오는지
  const t0 = await tree();
  log(t0.children.map((c) => `${c.id}:${c.name}:${c.type}:y${c.absoluteBounds.y}:h${c.absoluteBounds.height}`).join(' | '));
  const first = t0.children[0];
  const second = t0.children[1];
  await click('editor3-fit');
  log(`템플릿 넣은 직후 선택 ${JSON.stringify((await status()).selection)}`);
  await canvasClick(first.absoluteBounds.x + 300, first.absoluteBounds.y + first.absoluteBounds.height / 2);
  const sel0 = (await status()).selection;
  log(`첫 영역 바탕을 누름 → 선택 ${JSON.stringify(sel0)} (첫 영역 ${first.id}, 페이지 ${pf})`);
  await tid('section-bar').waitFor({ timeout: 5000 });
  assert.ok(await btn('section-up').isDisabled(), '맨 위 영역은 위로가 흐려야 해요');
  assert.ok(!(await btn('section-down').isDisabled()));
  const last = t0.children[t0.children.length - 1];
  await selectSection(last.id);
  assert.ok(await btn('section-down').isDisabled(), '맨 아래 영역은 아래로가 흐려야 해요');
  assert.ok(!(await btn('section-up').isDisabled()));
  await shot('01-section-last-1440');

  // 2) 아래로 / 위로 / 복제 / 지우기: 한 칸씩, 되돌리기 한 번으로 복구
  const ids0 = await order();
  for (const [button, label, expected] of [
    ['section-down', '아래로', (ids) => [ids[0], ids[2], ids[1], ...ids.slice(3)]],
    ['section-up', '위로', (ids) => [ids[1], ids[0], ...ids.slice(2)]],
    ['section-duplicate', '복제', null],
    ['section-delete', '지우기', (ids) => [ids[0], ...ids.slice(2)]],
  ]) {
    await selectSection(second.id);
    const before = (await status()).undo;
    await click(button);
    await assertOneUndo(before, label);
    const after = await order();
    if (expected) assert.deepEqual(after, expected(ids0), label);
    else {
      assert.equal(after.length, ids0.length + 1, '복제하면 하나 늘어요');
      assert.deepEqual([after[0], after[1], ...after.slice(3)], ids0, '복제본은 바로 아래에');
    }
    if (button !== 'section-delete') {
      // 옮긴·만든 영역이 화면에 보인다
      const sel = (await status()).selection[0];
      const b = (await fc('node.get', { id: sel, depth: 0, fields: ['absoluteBounds'] })).absoluteBounds;
      const v = await fc('view.get');
      const half = v.vh / 2 / v.zoom;
      assert.ok(b.y < v.cy + half && b.y + b.height > v.cy - half, `${label}: 옮긴 영역이 화면에 보여야 해요`);
    }
    await shot(`02-after-${button}`);
    await click('editor3-undo');
    assert.deepEqual(await order(), ids0, `${label}: 되돌리기 한 번으로 돌아와야 해요`);
    if (button === 'section-duplicate') {
      await click('editor3-redo');
      assert.equal((await order()).length, ids0.length + 1, '다시 하기');
      await click('editor3-undo');
    }
    log(`${label} 통과`);
  }

  // 3) 화면에 맞추기: 멀리 벗어난 뒤
  await fc('view.set', { zoom: 2, cx: 5000, cy: -4000 });
  await click('editor3-fit');
  let v = await fc('view.get');
  const pageBox = (await tree()).absoluteBounds;
  assert.ok(Math.abs(v.cx - (pageBox.x + pageBox.width / 2)) < 1, '가로 가운데');
  assert.ok(v.zoom * pageBox.width <= v.vw, '폭이 들어온다');
  // 새 편집기는 시야를 페이지 밖으로 못 보낸다. 맨 위가 보이고 위 여백이 화면 16px(맞춤)~32px(편집기의 끝)이면 된다
  const topGap = (pageBox.y - (v.cy - v.vh / 2 / v.zoom)) * v.zoom;
  assert.ok(topGap > 14 && topGap < 34, `맨 위가 보여야 해요 (위 여백 ${topGap.toFixed(1)}px)`);
  await fc('view.set', { zoom: 1.5, cy: 1500 });
  await click('editor3-fit');
  v = await fc('view.get');
  assert.ok(Math.abs(v.cy - 1500) < 1, '페이지 안이면 세로는 그대로');
  log('화면에 맞추기 통과');

  // 4) 사진 바꾸기: 사진을 진짜로 눌러 고른다
  const findPhoto = (n) => {
    if ((n.fills ?? []).some((f) => f.type === 'image')) return n;
    for (const c of n.children ?? []) { const hit = findPhoto(c); if (hit) return hit; }
    return null;
  };
  const photo = findPhoto(await tree());
  assert.ok(photo, '사진이 있는 디자인이어야 해요');
  const pathTo = (n, id, trail = []) => {
    const here = [...trail, `${n.id}:${n.type}:${n.name}:${(n.fills ?? []).map((f) => f.type).join('+')}:${n.absoluteBounds?.width}x${n.absoluteBounds?.height}`];
    if (n.id === id) return here;
    for (const c of n.children ?? []) { const hit = pathTo(c, id, here); if (hit) return hit; }
    return null;
  };
  log(`사진 자리: ${pathTo(await tree(), photo.id).join(' > ')}`);
  const pb = photo.absoluteBounds;
  await fc('view.set', { cy: pb.y + pb.height / 2 });
  await fc('select.set', { ids: [] });
  await sleep(600);
  const px = pb.x + pb.width / 2;
  const py = pb.y + pb.height / 2;
  await canvasClick(px, py);
  const c1 = (await status()).selection;
  let how = 1;
  // 안 골라지면 두 번 누르기로 한 겹씩 안으로 (편집기의 고르기 방식)
  for (; how <= 4 && !(await tid('photo-replace').count()); how++) {
    await sleep(800);
    await canvasClick(px, py, { clickCount: 2 });
    log(`두 번 누름 ${how} → ${JSON.stringify((await status()).selection)}`);
  }
  const clicked = await tid('photo-replace').count();
  await selectSection(t0.children[1].id);
  assert.equal(await tid('photo-replace').count(), 1, '사진이 한 장뿐인 영역은 영역만 골라도 사진 바꾸기가 나와요');
  await selectSection(photo.id);
  log(`사진(${photo.id}) 누르기: 첫 선택 ${JSON.stringify(c1)}, 지금 ${JSON.stringify((await status()).selection)}, 사진 단추 ${clicked ? `두 번 누름 ${how - 1}번 뒤` : '안 나옴'}`);
  if (!clicked) await selectSection(photo.id);
  await tid('photo-replace').waitFor({ timeout: 5000 });
  await shot('03-photo-selected-1440');

  // 2400x1600 png 를 만들어 고른다 (줄이기 확인)
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 2400; c.height = 1600;
    const g = c.getContext('2d');
    g.fillStyle = '#e8590c'; g.fillRect(0, 0, 2400, 1600);
    g.fillStyle = '#1864ab'; for (let i = 0; i < 2400; i += 200) g.fillRect(i, 0, 100, 1600);
    return c.toDataURL('image/png').split(',')[1];
  });
  const paintOf = async () => (await fc('node.get', { id: photo.id, depth: 0, fields: ['fills', 'absoluteBounds', 'cornerRadius'] }));
  const img = (n) => n.fills.filter((f) => f.type === 'image').at(-1);
  // 자르기 방식 사진 + 링크가 있는 사진으로 만들어 두고 바꾼다
  log(`사진 채우기 방식(처음) ${img(await paintOf()).scale_mode}`);
  const link = 'https://example.com/t354-link';
  await fc('proto.interaction.add', { id: photo.id, action: { type: 'openUrl', url: link, openInNewTab: true } });
  await fc('fill.set', { ids: [photo.id], index: 0, paint: { ...img(await paintOf()), scale_mode: 'crop' } });
  assert.equal(img(await paintOf()).scale_mode, 'crop');
  assert.ok((await fc('file.exportSiteHtml')).html.includes(link), '링크가 걸려 있어야 해요');
  const before = await paintOf();
  const undo0 = (await status()).undo;
  const note = () => tid('editor3-panel-note').textContent();
  const badChooser = page.waitForEvent('filechooser');
  await tid('photo-replace').click();
  await (await badChooser).setFiles({ name: 'bad.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') });
  await sleep(500);
  assert.match(await note(), /사진만 넣을 수 있어요/);
  assert.equal((await status()).undo, undo0);
  const chooser = page.waitForEvent('filechooser');
  await tid('photo-replace').click();
  await (await chooser).setFiles({ name: 'new.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await page.waitForFunction(() => /사진을 바꿨어요|못|수 없어요/.test(document.querySelector('[data-testid="editor3-panel-note"]')?.textContent ?? ''), null, { timeout: 30000 });
  assert.equal(await note(), '사진을 바꿨어요.');
  await sleep(900);
  await assertOneUndo(undo0, '사진 바꾸기');
  const after = await paintOf();
  assert.notEqual(img(after).image, img(before).image, '사진이 바뀌어야 해요');
  assert.equal(img(after).scale_mode, 'fill');
  assert.deepEqual(after.absoluteBounds, before.absoluteBounds, '자리·크기 그대로');
  assert.deepEqual(after.cornerRadius, before.cornerRadius, '모서리 그대로');
  // 휴대폰 화면이 다시 만들어지고 사진까지 뜬 뒤에 찍는다
  await sleep(5000);
  await page.waitForFunction(() => {
    const d = document.querySelector('[data-testid="editor3-phone-frame"]')?.contentDocument;
    const imgs = [...(d?.images ?? [])];
    return (d?.body?.innerText.trim().length ?? 0) > 0 && imgs.some((i) => i.complete && i.naturalWidth > 0);
  }, null, { timeout: 30000 });
  await sleep(500);
  await shot('04-photo-replaced-1440');
  const out = await fc('file.exportSiteHtml');
  assert.ok(out.html.includes(link), '링크는 그대로');
  const sizes = out.assets.map((a) => Math.floor((a.data.length * 3) / 4));
  assert.ok(Math.max(...sizes) <= 3_000_000, '공개 한도 안');
  await click('editor3-undo');
  assert.equal(img(await paintOf()).image, img(before).image, '사진: 되돌리기 한 번');
  assert.equal(img(await paintOf()).scale_mode, 'crop', '되돌리면 채우기 방식도 그대로');
  log(`사진 바꾸기 통과 (사진 ${sizes.length}장, 가장 큰 것 ${Math.max(...sizes)} 바이트)`);

  // 4-2) 글을 직접 고친 뒤 되돌리기 단추
  const findText = (n) => {
    if (n.type === 'TEXT') return n;
    for (const c of n.children ?? []) { const hit = findText(c); if (hit) return hit; }
    return null;
  };
  const text = findText((await tree()).children[1]);
  const chars = async () => (await fc('node.get', { id: text.id, depth: 0, fields: ['characters'] })).characters;
  const orig = await chars();
  await fc('select.set', { ids: [] });
  const tb = text.absoluteBounds;
  await fc('view.set', { zoom: 0.5, cx: 720, cy: tb.y + tb.height / 2 });
  await sleep(600);
  await canvasClick(tb.x + 40, tb.y + tb.height / 2);
  for (let i = 0; i < 5 && (await chars()) === orig; i++) {
    await sleep(800);
    await canvasClick(tb.x + 40, tb.y + tb.height / 2, { clickCount: 2 });
    if (String((await status()).selection[0]) === String(text.id)) await page.keyboard.type('qq', { delay: 80 });
    await sleep(500);
  }
  const typed = await chars();
  assert.notEqual(typed, orig, '글이 입력돼야 해요');
  log(`글 고침: ${JSON.stringify(orig)} → ${JSON.stringify(typed)}, 고치는 중 되돌리기 칸 ${(await status()).undo}, 단추 ${(await btn('editor3-undo').isDisabled()) ? '흐림' : '켜짐'}`);
  let presses = 0;
  while ((await chars()) !== orig && presses < 6) {
    await click('editor3-undo');
    presses++;
    log(`되돌리기 ${presses} → ${JSON.stringify(await chars())}`);
  }
  assert.equal(await chars(), orig, '되돌리기로 글이 돌아와야 해요');
  log(`글 되돌리기 통과 (누른 수 ${presses}), 알림: ${await note()}`);

  // 5) 1440·1280 한 줄, 휴대폰 칸과 안 겹침 (단추가 가장 많은 때: 사진을 고른 채)
  for (const width of [1440, 1280]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 800 });
    await selectSection(photo.id);
    await sleep(1200);
    await tid('photo-replace').waitFor();
    const m = await page.evaluate(() => {
      const bar = document.querySelector('[data-testid="editor3-editbar"]');
      const items = [...bar.querySelectorAll('button')].map((b) => b.getBoundingClientRect());
      const r = bar.getBoundingClientRect();
      const phone = document.querySelector('[data-testid="editor3-phone-preview"]').getBoundingClientRect();
      return {
        h: r.height, w: r.width, over: bar.scrollWidth - bar.clientWidth,
        right: Math.max(...items.map((i) => i.right)), end: r.right, phone: phone.left,
        mids: items.map((i) => Math.round((i.top + i.bottom) / 2)),
        wrapped: [...bar.querySelectorAll('button')].filter((b) => b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1).length,
      };
    });
    log(`${width}: 줄 ${m.w}x${m.h}, 단추 오른쪽 끝 ${m.right} / 줄 끝 ${m.end} / 휴대폰 ${m.phone}`);
    assert.equal(m.h, 48, `${width}: 높이`);
    assert.ok(m.over <= 0 && m.right <= m.end + 0.5 && m.end <= m.phone + 0.5, `${width}: 넘치거나 겹침 ${JSON.stringify(m)}`);
    assert.ok(Math.max(...m.mids) - Math.min(...m.mids) <= 2, `${width}: 한 줄`);
    assert.equal(m.wrapped, 0, `${width}: 단추 글이 접힘`);
    await shot(`05-all-buttons-${width}`);
  }
  // 6) 예전 내용이 있는 사람: 처음 열 때 자동으로 채운 화면은 되돌리기 목록에 남지 않는다 (되돌려 빈 화면이 되지 않게)
  {
    const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const api = ctx2.request;
    assert.equal((await api.get(`${BASE}/api/auth/fake-login?user=haesol01`)).status(), 200);
    const state = await (await api.get(`${BASE}/api/editor/state`)).json();
    const applied = await (await api.post(`${BASE}/api/editor/design-apply`, { data: { site: state.site, academy: state.academy, id: 'c18', 지워도됨: true } })).json();
    const saved = await (await api.post(`${BASE}/api/editor/save`, { data: { site: applied.site, academy: { ...state.academy, 이름: '해솔수학학원' } } })).json();
    assert.ok(saved.ok, `예전 저장 실패: ${JSON.stringify(saved)}`);
    const p2 = await ctx2.newPage();
    const run2 = (kind, a, b) => p2.evaluate(([k, x, y]) => document.querySelector('[data-testid="editor3-canvas"]').contentWindow.figcraft[k](x, y), [kind, a, b]);
    const check = async (label) => {
      await p2.waitForFunction(() => document.querySelector('[data-testid="editor3-upload"]')?.disabled === false, null, { timeout: 180000 });
      await p2.waitForFunction(() => /저장됨/.test(document.querySelector('[data-testid="editor3-draft-status"]')?.textContent ?? ''), null, { timeout: 60000 });
      await sleep(1500);
      const st = (await run2('request', 'ui.inspect')).status;
      assert.deepEqual([st.undo, st.redo], [0, 0], `${label}: 되돌릴 것이 없어야 해요`);
      assert.ok(await p2.getByTestId('editor3-undo').isDisabled(), `${label}: 되돌리기가 흐려야 해요`);
      assert.equal((await run2('execute', 'doc.list')).length, 1, `${label}: 문서는 하나`);
      const html = (await run2('execute', 'file.exportSiteHtml')).html;
      assert.ok(html.replace(/<[^>]+>|\s+/g, '').includes('해솔수학학원'), `${label}: 학원 이름이 들어가 있어요`);
    };
    await p2.goto(`${BASE}/my`, { waitUntil: 'domcontentloaded' });
    await check('처음 열기');
    const v = await run2('execute', 'view.get');
    assert.ok(v.cy - v.vh / 2 / v.zoom < 0, `처음 화면은 맨 위부터 (cy ${v.cy})`);
    await p2.screenshot({ path: path.join(SHOTS, '08-first-open.png') });
    await p2.reload({ waitUntil: 'domcontentloaded' });
    await check('다시 열기');
    await ctx2.close();
    log('처음 자동 채우기는 되돌리기 목록에 안 남음, 저장·다시 열기 통과');
  }

  const mine = errors.filter((e) => /editor3|EditBar|Warning:/.test(e));
  if (mine.length) log(`콘솔 오류: ${mine.slice(0, 5).join(' | ')}`);
  log('모두 통과');
} finally {
  await browser?.close();
  try { process.kill(-next.pid); } catch { /* 이미 끝남 */ }
  await rm(dataDir, { recursive: true, force: true });
}
