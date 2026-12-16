// /editor3 부품 패널 시험 (진짜 figcraft 웹 빌드, 진짜 마우스 끌기):
//  1) 디자인 이름·섹션 미리보기 그림이 보인다
//  2) '넣기'로 맨 끝에 넣는다
//  3) 미리보기를 캔버스로 끌어 놓으면 놓은 높이의 섹션 사이에 들어가고, 끄는 동안 자리 선이 보인다
//     (확대·이동한 상태에서도 맞는지 두 가지 확대·이동 값으로 본다)
//  4) 1440 · 390 캡처를 SHOTS_DIR 에 남긴다
// 먼저: apps/web/scripts/fetch-figcraft.sh 로 빌드를 가져오고, 가짜 로그인 개발 서버를 켜 둔다.
//   (이 파일이 직접 띄운다: STORE=file WEBAY_FAKE_AUTH=1, WEBAY_DATA_DIR 는 임시 폴더)
// 실행: SHOTS_DIR=<캡처 폴더> node e2e/editor3-panel.mjs   (CHROME_PATH 선택)
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.resolve(process.env.SHOTS_DIR ?? path.join(WEB, '..', '..', 'shots', 't274'));
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const log = (m) => console.log(`[panel] ${m}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const freePort = () => new Promise((ok, no) => {
  const s = createServer();
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); });
  s.on('error', no);
});

const PORT = await freePort();
const BASE = `http://127.0.0.1:${PORT}`;
const dataDir = await mkdtemp(path.join(tmpdir(), 'webay-t274-'));
const env = { ...process.env, STORE: 'file', WEBAY_DATA_DIR: dataDir, WEBAY_FAKE_AUTH: '1', ROOT_DOMAIN: 'localhost', NEXT_TELEMETRY_DISABLED: '1' };
delete env.VERCEL;
delete env.VERCEL_TOKEN;
delete env.VERCEL_PROJECT_ID;
const next = spawn(path.join(WEB, 'node_modules/.bin/next'), ['dev', '-p', String(PORT)], { cwd: WEB, env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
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
  const login = await ctx.request.get(`${BASE}/api/auth/fake-login?user=alice01`);
  assert.equal(login.status(), 200, '가짜 로그인 실패');
  await page.goto(`${BASE}/editor3`, { waitUntil: 'domcontentloaded' });

  // 편집기가 뜰 때까지 기다린다
  const frameEl = await page.waitForSelector('iframe[title="figcraft 편집기"]');
  const frame = await frameEl.contentFrame();
  await page.waitForFunction(() => {
    const f = document.querySelector('iframe[title="figcraft 편집기"]');
    return Boolean(f?.contentWindow?.figcraft);
  }, null, { timeout: 120000 });
  log('편집기 준비됨');

  // 1) 디자인 이름과 그림
  const designButtons = page.locator('[aria-label="디자인 고르기"] button');
  await designButtons.first().waitFor();
  const designCount = await designButtons.count();
  assert.equal(designCount, 59, '디자인 그림 59개');
  const firstName = (await designButtons.first().innerText()).trim();
  assert.ok(firstName.length > 0, '디자인 이름이 보여야 해요');
  const panelText = await page.locator('aside[aria-label="부품 넣기"]').innerText();
  assert.ok(!/\b[cC]\d{2}\b/.test(panelText), '패널에 디자인 id 가 보이면 안 돼요');
  log(`디자인 ${designCount}개, 첫 이름: ${firstName}`);

  // 디자인 하나 고르기 (charcoal = 첫 칸)
  await designButtons.first().click();
  const sectionTiles = page.locator('[aria-label="섹션 고르기"] > div');
  await sectionTiles.first().waitFor();
  const n = await sectionTiles.count();
  assert.ok(n >= 3, `섹션이 3개 이상이어야 해요 (${n})`);
  const design = JSON.parse(await readFile(path.join(WEB, 'public/builder/parts/charcoal.json'), 'utf8'));
  const typeOf = (si) => design.sections.find((s) => s.si === si)?.type;
  const sectionName = async (i) => (await sectionTiles.nth(i).innerText()).split('\n')[0];
  log(`섹션 ${n}개, 첫 섹션 이름: ${await sectionName(0)}`);

  // 미리보기 그림이 실제로 떠야 한다 (지연 로딩이라 화면에 들어온 뒤 확인)
  await sectionTiles.nth(0).scrollIntoViewIfNeeded();
  await page.waitForFunction(() => {
    const img = document.querySelector('[aria-label="섹션 고르기"] img');
    return img && img.complete && img.naturalWidth > 0;
  }, null, { timeout: 30000 });
  await page.screenshot({ path: path.join(SHOTS, 'panel-1440-before.png') });

  const fc = () => frame.evaluate(() => window.figcraft);
  const status = page.locator('aside[aria-label="부품 넣기"] [role="status"]');

  // 2) '넣기' → 맨 끝
  await sectionTiles.nth(0).getByRole('button', { name: '넣기' }).click();
  await page.waitForFunction(() => /넣었어요/.test(document.querySelector('aside[aria-label="부품 넣기"] [role="status"]')?.textContent ?? ''), null, { timeout: 60000 });
  const pageInfo = () => frame.evaluate(async () => {
    const findPage = (o) => {
      if (!o || typeof o !== 'object') return null;
      if (o.name === '페이지' && Array.isArray(o.children)) return o;
      for (const v of Object.values(o)) { const r = findPage(v); if (r) return r; }
      return null;
    };
    const page = findPage(await window.figcraft.inspect());
    if (!page) return null;
    const node = await window.figcraft.execute('node.get', { id: page.id, depth: 1, fields: ['name', 'absoluteBounds'] });
    return {
      id: page.id,
      kids: (node.children ?? []).map((k) => {
        const b = k.absoluteBounds ?? {};
        return { id: k.id, name: k.name, top: b.y, bottom: b.y + b.height };
      }),
    };
  });
  const pageKids = async () => (await pageInfo())?.kids ?? [];
  const boxesOf = pageKids;

  let kids = await pageKids();
  assert.equal(kids.length, 1, '첫 섹션이 페이지 틀에 들어가야 해요');
  log(`넣기 후 페이지 안 섹션: ${kids.map((k) => k.name).join(' > ')}`);

  // 드래그 도우미: 화면 좌표(클라이언트) ↔ 페이지 좌표
  const mapping = async () => frame.evaluate(async () => {
    const view = await window.figcraft.execute('view.get');
    const ui = await window.figcraft.request('ui.inspect');
    const r = ui.canvas.rect;
    const z = view.zoom;
    return { z, ox: view.cx - view.vw / 2 / z, oy: view.cy - view.vh / 2 / z, cx: r[0], cy: r[1] };
  });
  const frameBox = async () => frameEl.boundingBox();
  const centerAt = async (py) => {
    const m = await mapping();
    const b = await frameBox();
    return { x: b.x + b.width / 2, y: b.y + m.cy + (py - m.oy) * m.z };
  };
  // 3) 끌어 놓기: 확대·이동한 상태 (zoom 0.6, 한쪽으로 치우친 가운데)
  const setView = (zoom, cx, cy) => frame.evaluate(({ zoom, cx, cy }) => window.figcraft.execute('view.set', { zoom, cx, cy }), { zoom, cx, cy });
  await setView(0.6, 900, 200);
  await sleep(300);
  log(`확대·이동 적용 확인: ${JSON.stringify(await frame.evaluate(() => window.figcraft.execute('view.get')))}`);

  /** 섹션 tile si 를 놓을 페이지 y 로 끌어 놓고, 끄는 동안의 자리 선 위치와 끝 상태를 돌려준다 */
  async function dragTo(tileIndex, pageY, label, linePage = pageY) {
    const tile = sectionTiles.nth(tileIndex);
    await tile.scrollIntoViewIfNeeded();
    const tb = await tile.boundingBox();
    const from = { x: tb.x + tb.width / 2, y: tb.y + 30 };
    const target = await centerAt(pageY); // 화면 가운데(가로)에서 놓는다 — 확대·이동 후에도 편집 화면 안
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 10, from.y + 10, { steps: 2 });
    await page.mouse.move(target.x, target.y, { steps: 12 });
    const line = page.locator('[data-testid="drop-line"]');
    try {
      await line.waitFor({ timeout: 10000 });
    } catch (e) {
      log(`진단: target=${JSON.stringify(target)} frame=${JSON.stringify(await frameBox())} map=${JSON.stringify(await mapping())} status=${await status.textContent()} dragLabel=${await page.locator('aside[aria-label="부품 넣기"]').innerText().then((t) => t.slice(0, 80))}`);
      await page.mouse.up();
      throw e;
    }
    const lb = await line.boundingBox();
    await page.screenshot({ path: path.join(SHOTS, `panel-drag-${label}.png`) });
    await page.mouse.up();
    // 자리 선은 놓는 자리 경계(linePage, 페이지 y)에 그려져야 한다 — 맨 아래 밖에 놓으면 마지막 섹션의 아래 경계
    return { lineY: lb.y + lb.height / 2, targetY: (await centerAt(linePage)).y };
  }

  // 3-a) 첫 섹션 위에 놓기 → 맨 앞
  const beforeA = await pageKids();
  const top0 = (await boxesOf())[0].top;
  const dragA = await dragTo(1, top0 + 2, 'top', top0);
  await page.waitForFunction(() => /넣었어요/.test(document.querySelector('aside[aria-label="부품 넣기"] [role="status"]')?.textContent ?? ''), null, { timeout: 60000 });
  kids = await pageKids();
  assert.equal(kids.length, 2, '끌어 놓은 섹션이 들어가야 해요');
  assert.equal(kids[0].name, typeOf(1), '맨 앞에 들어가야 해요');
  assert.ok(Math.abs(dragA.lineY - dragA.targetY) < 4, `자리 선이 놓은 높이에 있어야 해요 (${dragA.lineY} vs ${dragA.targetY})`);
  log(`위에 놓기 OK: ${beforeA.map((k) => k.name).join('>')} → ${kids.map((k) => k.name).join(' > ')}`);

  // 3-b) 확대·이동을 바꾼 뒤(zoom 1.25) 맨 아래에 놓기
  const bottomBoxes = await boxesOf();
  const bottom = bottomBoxes[bottomBoxes.length - 1].bottom;
  await setView(1.0, 720, bottom - 200); // 맨 아래가 보이게 옮긴 뒤 (확대 1.0)
  await sleep(300);
  const dragB = await dragTo(2, bottom + 40, 'bottom', bottom);
  await page.waitForFunction(() => /넣었어요/.test(document.querySelector('aside[aria-label="부품 넣기"] [role="status"]')?.textContent ?? ''), null, { timeout: 60000 });
  kids = await pageKids();
  assert.equal(kids.length, 3, '세 번째 섹션이 들어가야 해요');
  assert.equal(kids[2].name, typeOf(2), '맨 아래에 들어가야 해요');
  assert.ok(Math.abs(dragB.lineY - dragB.targetY) < 4, `이동한 상태에서도 자리 선이 맞아야 해요 (${dragB.lineY} vs ${dragB.targetY})`);
  log(`아래 놓기 OK (확대 1.0, 이동): ${kids.map((k) => k.name).join(' > ')}`);

  // 3-c) 가운데: 첫 섹션과 둘째 섹션 사이 (zoom 0.6 로 되돌림)
  await setView(0.6, 900, 300);
  await sleep(300);
  const mid = await boxesOf();
  const midY = (mid[0].bottom + mid[1].top) / 2;
  const dragC = await dragTo(3, midY, 'middle');
  await page.waitForFunction(() => /넣었어요/.test(document.querySelector('aside[aria-label="부품 넣기"] [role="status"]')?.textContent ?? ''), null, { timeout: 60000 });
  kids = await pageKids();
  assert.equal(kids.length, 4, '네 번째 섹션이 들어가야 해요');
  assert.ok(Math.abs(dragC.lineY - dragC.targetY) < 4, '가운데 자리 선');
  log(`가운데 놓기 OK: ${kids.map((k) => k.name).join(' > ')}`);

  // 4) 캡처
  await page.screenshot({ path: path.join(SHOTS, 'panel-1440.png') });
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mp = await mobile.newPage();
  await mobile.request.get(`${BASE}/api/auth/fake-login?user=alice01`);
  await mp.goto(`${BASE}/editor3`, { waitUntil: 'domcontentloaded' });
  await mp.waitForSelector('iframe[title="figcraft 편집기"]');
  await mp.waitForFunction(() => Boolean(document.querySelector('iframe[title="figcraft 편집기"]')?.contentWindow?.figcraft), null, { timeout: 120000 });
  await mp.screenshot({ path: path.join(SHOTS, 'panel-390.png') });
  await mobile.close();
  log(`캡처: ${SHOTS}`);
  log('통과');
} finally {
  await browser?.close();
  try { process.kill(-next.pid, 'SIGTERM'); } catch { /* 이미 끝남 */ }
  await rm(dataDir, { recursive: true, force: true });
}
