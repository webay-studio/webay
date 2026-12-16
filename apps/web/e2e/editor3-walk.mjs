// 원장님 순서대로 한 번에: 로그인 → 넣기 → 끌어 놓기 → 글 고치기 → 새로고침 → 이어서 고치기 → 올리기 → 주소 열기(1440·390, 메뉴 펼치기).
// 실행: SHOTS_DIR=<캡처 폴더> node e2e/editor3-walk.mjs
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.resolve(process.env.SHOTS_DIR ?? path.join(WEB, '../../shots/t274/walk'));
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const log = (m) => console.log(`[walk] ${m}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = await new Promise((ok) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
const BASE = `http://127.0.0.1:${port}`;
const dataDir = await mkdtemp(path.join(tmpdir(), 'webay-walk-'));
const env = { ...process.env, STORE: 'file', WEBAY_DATA_DIR: dataDir, WEBAY_FAKE_AUTH: '1', ROOT_DOMAIN: 'localhost', NEXT_TELEMETRY_DISABLED: '1' };
delete env.VERCEL; delete env.VERCEL_TOKEN; delete env.VERCEL_PROJECT_ID;
const next = spawn(path.join(WEB, 'node_modules/.bin/next'), ['dev', '-p', String(port)], { cwd: WEB, env, stdio: 'ignore', detached: true });
let browser;
try {
  for (let i = 0; i < 240; i++) { try { if ((await fetch(`${BASE}/`)).status < 500) break; } catch {} await sleep(1000); }
  mkdirSync(SHOTS, { recursive: true });
  browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
  const open = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    assert.equal((await ctx.request.get(`${BASE}/api/auth/fake-login?user=owner01`)).status(), 200);
    const page = await ctx.newPage();
    await page.goto(`${BASE}/editor3`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!document.querySelector('iframe')?.contentWindow?.figcraft, null, { timeout: 120000 });
    await sleep(4000);
    return { ctx, page };
  };
  const fc = (page, cmd, params) => page.evaluate(([c, p]) => document.querySelector('iframe').contentWindow.figcraft.execute(c, p), [cmd, params]);
  const inserted = async (page) => page.waitForFunction(() => /넣었어요/.test(document.querySelector('aside [role="status"]')?.textContent ?? ''), null, { timeout: 120000 });
  const saved = async (page) => {
    for (let i = 0; i < 80; i++) {
      await sleep(1000);
      const rows = await fc(page, 'doc.list', {});
      if (!rows.find((d) => d.active)?.dirty && (await page.locator('header').innerText()).includes('저장됨')) return;
    }
    assert.fail('저장되지 않았어요');
  };

  let { ctx, page } = await open();
  log('로그인·편집 화면 열림');
  await page.locator('[aria-label="디자인 고르기"] button').first().click();
  const tiles = page.locator('[aria-label="섹션 고르기"] > div');
  await tiles.first().waitFor();
  await tiles.nth(0).getByRole('button', { name: '넣기' }).click(); await inserted(page);
  log('메뉴 넣기');
  await tiles.nth(1).getByRole('button', { name: '넣기' }).click(); await sleep(500); await inserted(page);
  await page.waitForFunction(() => [...document.querySelectorAll('[aria-label="섹션 고르기"] button')].every((b) => !b.disabled));
  log('배너 넣기');
  await fc(page, 'view.set', { zoom: 0.4, cx: 720, cy: 700 });
  await sleep(500);
  // 끌어 놓기 (화면 아래쪽에 놓는다)
  await tiles.nth(2).scrollIntoViewIfNeeded();
  const tb = await tiles.nth(2).boundingBox();
  const fb = await page.locator('iframe').boundingBox();
  await page.mouse.move(tb.x + tb.width / 2, tb.y + 30);
  await page.mouse.down();
  await page.mouse.move(tb.x + tb.width / 2 + 20, tb.y + 40, { steps: 3 });
  await page.mouse.move(fb.x + fb.width / 2, fb.y + fb.height - 120, { steps: 15 });
  await page.screenshot({ path: path.join(SHOTS, '1-drag.png') });
  await page.evaluate(() => { document.querySelector('aside [role="status"]').textContent = ''; });
  await page.mouse.up();
  await sleep(1000);
  await inserted(page).catch(() => {});
  await page.waitForFunction(() => [...document.querySelectorAll('[aria-label="섹션 고르기"] button')].every((b) => !b.disabled));
  const texts = await fc(page, 'node.find', { type: 'text' });
  const nodes = [];
  for (const id of texts.ids) nodes.push(await fc(page, 'node.get', { id }));
  // 가장 긴 글을 고친다
  const target = nodes.reduce((x, y) => ((y.characters ?? y.name ?? '').length > (x.characters ?? x.name ?? '').length ? y : x));
  await fc(page, 'text.set', { id: target.id, text: '원장이 고친 첫 번째 글' });
  log('글 고치기');
  await saved(page);
  await page.screenshot({ path: path.join(SHOTS, '2-edited.png') });
  await ctx.close();

  ({ ctx, page } = await open());
  await page.waitForFunction(() => document.querySelector('header').innerText.includes('저장됨'), null, { timeout: 60000 });
  await sleep(2000);
  let found = false;
  for (const id of (await fc(page, 'node.find', { type: 'text' })).ids) found ||= (await fc(page, 'node.get', { id })).characters === '원장이 고친 첫 번째 글';
  assert.ok(found, '다시 열었을 때 고친 글이 있어야 해요');
  log('새 창·재로그인 뒤 고친 글 그대로');
  await page.screenshot({ path: path.join(SHOTS, '3-restored.png') });
  await page.locator('[aria-label="디자인 고르기"] button').first().click();
  const tiles2 = page.locator('[aria-label="섹션 고르기"] > div');
  await tiles2.first().waitFor();
  await tiles2.nth(3).getByRole('button', { name: '넣기' }).click(); await inserted(page);
  await saved(page);
  assert.equal((await fc(page, 'node.find', { name: '페이지' })).total, 1, '페이지 틀은 하나여야 해요');
  log('이어서 넣기, 페이지 틀 하나');

  await page.fill('input[aria-label="주소 이름"]', 'ownerwalk');
  await page.getByRole('button', { name: '올리기' }).click();
  await page.waitForSelector('header a[href^="http"]', { timeout: 120000 });
  const link = await page.getAttribute('header a[href^="http"]', 'href');
  log(`올림: ${link}`);
  await page.screenshot({ path: path.join(SHOTS, '4-published-editor.png') });
  for (const width of [1440, 390]) {
    const c = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 500 });
    const p = await c.newPage();
    await p.goto(link, { waitUntil: 'load' });
    await sleep(1500);
    const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, text: document.body.innerText, broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).length }));
    assert.ok(m.sw <= width, `${width}: 가로 넘침 ${m.sw}`);
    assert.equal(m.broken, 0, '깨진 사진');
    assert.ok(m.text.includes('원장이 고친 첫 번째 글'), '올린 페이지에 고친 글');
    await p.screenshot({ path: path.join(SHOTS, `5-site-${width}.png`), fullPage: true });
    if (width === 390) {
      await p.locator('summary').first().click();
      await sleep(500);
      assert.ok(await p.locator('details[open] a').first().isVisible(), '메뉴가 펼쳐져야 해요');
      await p.screenshot({ path: path.join(SHOTS, '6-site-390-menu.png') });
    }
    log(`${width}: 넘침 없음, 깨진 사진 없음, 고친 글 보임`);
    await c.close();
  }
  log('모두 통과');
} finally {
  if (browser) await browser.close().catch(() => {});
  try { process.kill(-next.pid, 'SIGTERM'); } catch {}
  await rm(dataDir, { recursive: true, force: true }).catch(() => {});
}
