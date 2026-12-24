// 여러 쪽짜리 예전 홈페이지를 가진 사람이 /my 에서 공개해도 하위 페이지·사진이 남고 눌러서 갈 수 있는지.
//  예전 공개(두 쪽) → /my 에서 공개 → 1440·390 에서 눌러 이동 → 예전 공개 → /my 공개 → 다시 공개(사진 안 보냄)
// 실행: SHOTS_DIR=<캡처 폴더> node e2e/publish-pages.mjs   (CHROME_PATH 선택)
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(process.env.SHOTS_DIR) : path.join(WEB, '..', '..', 'shots', 't364');
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SLUG = 'haesol-pages';
const log = (m) => console.log(`[pages] ${m}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise((ok, no) => {
  const s = createServer();
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); });
  s.on('error', no);
});

assert.ok(existsSync(path.join(WEB, 'public/figcraft/index.html')), 'figcraft 빌드가 없어요');
const PORT = await freePort();
const BASE = `http://localhost:${PORT}`;
const SITE = `http://${SLUG}.localhost:${PORT}`;
const dataDir = await mkdtemp(path.join(tmpdir(), 'webay-pages-'));
const env = { ...process.env, STORE: 'file', WEBAY_DATA_DIR: dataDir, WEBAY_FAKE_AUTH: '1', WEBAY_TEST_PUBLISH_UNLOCK: '1', ROOT_DOMAIN: 'localhost', NEXT_TELEMETRY_DISABLED: '1' };
delete env.VERCEL; delete env.VERCEL_TOKEN; delete env.VERCEL_PROJECT_ID;
const next = spawn(path.join(WEB, 'node_modules/.bin/next'), [process.env.SERVER === 'start' ? 'start' : 'dev', '-p', String(PORT)], { cwd: WEB, env, stdio: ['ignore', 'ignore', process.env.E2E_DEBUG ? 'inherit' : 'ignore'], detached: true });
let browser;

try {
  for (let i = 0; i < 240; i++) { try { if ((await fetch(`${BASE}/`)).status < 500) break; } catch { /* 뜨는 중 */ } await sleep(1000); }
  browser = await chromium.launch({ executablePath: existsSync(CHROME) ? CHROME : undefined, headless: true });
  mkdirSync(SHOTS, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const api = ctx.request;
  assert.equal((await api.get(`${BASE}/api/auth/fake-login?user=haesol02`)).status(), 200);

  // 예전 편집 화면으로 두 쪽짜리 홈페이지를 만들어 공개해 둔 사람
  const state = await (await api.get(`${BASE}/api/editor/state`)).json();
  const applied = await (await api.post(`${BASE}/api/editor/design-apply`, { data: { site: state.site, academy: state.academy, id: 'c18', 지워도됨: true } })).json();
  const site0 = applied.site;
  site0.페이지 = [site0.페이지[0], { ...structuredClone(site0.페이지[0]), id: 'teachers', 제목: '강사 소개' }];
  const academy = { ...state.academy, 이름: '해솔수학전문학원', 전화: '031-555-0101', 주소: '경기도 수원시 팔달구 정조로 100, 2층' };
  const saved = await (await api.post(`${BASE}/api/editor/save`, { data: { site: site0, academy } })).json();
  assert.ok(saved.ok, `예전 저장 실패: ${JSON.stringify(saved)}`);
  const legacyPublish = async () => {
    const r = await api.post(`${BASE}/api/publish`, { data: { slug: SLUG, confirm: true } });
    assert.equal(r.status(), 200, await r.text());
  };
  await legacyPublish();

  const viewer = await ctx.newPage();
  const bad = [];
  viewer.on('response', (r) => { if (r.url().startsWith(SITE) && r.status() >= 400 && !r.url().endsWith('favicon.ico')) bad.push(`${r.status()} ${r.url()}`); });
  /** 지금 열린 쪽의 그림·모양표가 다 받아졌는지 */
  const allLoaded = async (label) => {
    await viewer.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } scrollTo(0, 0); });
    // 늦게 받는(lazy) 그림까지 끝나기를 기다린다. 열리지 않는 그림도 '끝남'이 되므로 아래에서 걸린다
    await viewer.waitForFunction(() => [...document.images].every((i) => !i.getAttribute('src') || i.complete), null, { timeout: 20000 }).catch(() => {});
    const broken = await viewer.evaluate(() => [...document.images].filter((i) => i.getAttribute('src') && !(i.complete && i.naturalWidth)).map((i) => i.getAttribute('src')));
    assert.deepEqual(broken, [], `${label}: 깨진 그림`);
    assert.deepEqual(bad, [], `${label}: 열리지 않는 파일`);
  };
  const checkSub = async (label) => {
    assert.equal(new URL(viewer.url()).pathname, '/teachers.html', `${label}: 하위 페이지로 안 갔어요`);
    assert.match(await viewer.title(), /강사 소개/);
    assert.ok(await viewer.evaluate(() => document.images.length > 0), `${label}: 하위 페이지에 사진이 없어요`);
    assert.ok(await viewer.evaluate(() => [...document.styleSheets].some((s) => /style-[0-9a-f]+\.css$/.test(s.href ?? '') && s.cssRules.length > 0)), `${label}: 모양표가 안 걸렸어요`);
    await allLoaded(label);
  };
  const checkLegacy = async (label) => {
    await viewer.goto(`${SITE}/`, { waitUntil: 'load' });
    assert.equal(await viewer.locator('.wb-pages').count(), 0, `${label}: 예전 첫 화면이 아니에요`);
    await allLoaded(label);
    await viewer.goto(`${SITE}/teachers.html`, { waitUntil: 'load' });
    await checkSub(label);
  };
  await checkLegacy('처음 예전 공개');
  log('예전 방식 두 쪽 공개 확인');

  // 새 편집 화면
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  let assetPosts = 0;
  page.on('request', (r) => { if (r.url().endsWith('/api/figcraft/upload') && r.postDataJSON()?.step === 'assets') assetPosts++; });
  const T = (id) => page.locator(`[data-testid="${id}"]`);
  const fc = (cmd, params) => page.evaluate(([c, p]) => document.querySelector('[data-testid="editor3-canvas"]').contentWindow.figcraft.execute(c, p), [cmd, params]);
  const openEditor = async () => {
    await page.goto(`${BASE}/my`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-testid="editor3-upload"]:not([disabled])').waitFor({ timeout: 180000 });
  };
  const publishNew = async () => {
    await T('editor3-upload').click();
    await T('publish-submit').click();
    await T('publish-link').waitFor({ timeout: 90000 });
    await page.locator('.service-icon-btn[aria-label="닫기"]').click();
  };

  await openEditor();
  await page.waitForFunction(() => /저장됨/.test(document.querySelector('[data-testid="editor3-draft-status"]')?.textContent ?? ''), null, { timeout: 180000 });
  // 첫 화면의 글 하나에 '같은 쪽에 없는' 링크를 건다
  const texts = await fc('node.find', { type: 'TEXT' });
  await fc('text.link', { url: '#teachers', ids: [texts.ids[0]] });
  const exported = await fc('file.exportSiteHtml');
  assert.match(exported.html, /href="#teachers"/, '내보낸 화면에 링크가 없어요');
  assert.ok(exported.assets.length > 0, '보낼 사진이 없어요');
  await publishNew();
  assert.ok(assetPosts > 0, '사진을 보내지 않았어요');

  const checkNew = async (label) => {
    for (const width of [1440, 390]) {
      await viewer.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await viewer.goto(`${SITE}/`, { waitUntil: 'load' });
      await allLoaded(`${label} ${width}`);
      const nav = viewer.locator('.wb-pages a');
      assert.deepEqual(await nav.allInnerTexts(), ['강사 소개']);
      await viewer.locator('.wb-pages').scrollIntoViewIfNeeded();
      const box = await nav.first().boundingBox();
      assert.ok(box && box.x >= 0 && box.x + box.width <= width, `${label} ${width}: 링크가 화면을 넘어요 ${JSON.stringify(box)}`);
      const over = await viewer.locator('.wb-pages').evaluate((el) => el.scrollWidth - el.clientWidth);
      assert.ok(over <= 0, `${label} ${width}: 링크 묶음이 넘쳐요 ${over}`);
      await viewer.screenshot({ path: path.join(SHOTS, `new-bottom-${width}.png`) });
      await nav.first().click();
      await viewer.waitForURL((u) => u.pathname === '/teachers.html');
      await checkSub(`${label} ${width} 끝 링크`);
      await viewer.screenshot({ path: path.join(SHOTS, `sub-${width}.png`) });
      await viewer.goto(`${SITE}/`, { waitUntil: 'load' });
      // 본문의 #teachers 링크는 하위 페이지로 이어졌다. 디자인에 따라 좁은 화면에서는 숨을 수 있다.
      const inline = viewer.locator('a[href="teachers.html"]:not(.wb-pages a)');
      assert.ok(await inline.count() > 0, `${label}: #teachers 링크가 안 이어졌어요`);
      if (await inline.first().isVisible()) {
        await inline.first().click();
        await viewer.waitForURL((u) => u.pathname === '/teachers.html');
      } else {
        assert.ok(width === 390, `${label}: 넓은 화면에서 링크가 안 보여요`);
      }
    }
    await viewer.setViewportSize({ width: 1440, height: 900 });
  };
  await checkNew('새 공개');
  log('/my 공개 뒤 하위 페이지·사진 열림, 1440·390 에서 눌러 이동');
  const assetPath = `assets/${exported.assets[0].path.split('/').pop()}`;
  assert.equal((await api.get(`${BASE}/sites/${SLUG}/${assetPath}`)).status(), 200);

  await legacyPublish();
  await checkLegacy('새 공개 뒤 예전 공개');
  // 방문자가 잠시 직전 첫 화면을 볼 수 있어 그 사진은 한 번 더 남고, 다음 공개 때 치운다
  assert.equal((await api.get(`${BASE}/sites/${SLUG}/${assetPath}`)).status(), 200, '직전 화면의 사진이 바로 지워졌어요');
  await legacyPublish();
  await checkLegacy('예전 공개 한 번 더');
  assert.equal((await api.get(`${BASE}/sites/${SLUG}/${assetPath}`)).status(), 404, '새 공개의 사진이 안 치워졌어요');
  log('예전 공개로 되돌려도 하위 페이지 그대로, 직전 사진은 한 번 더 남았다가 치워짐');

  await openEditor();
  await publishNew();
  await checkNew('두 번째 새 공개');
  assetPosts = 0;
  await publishNew();
  assert.equal(assetPosts, 0, '이미 올라간 사진을 또 보냈어요');
  await checkNew('다시 공개');
  log('예전 → 새 → 예전 → 새 → 새 확인 (마지막은 사진을 다시 안 보냄)');
  assert.deepEqual(errors, [], '브라우저 오류');
  log('통과');
} finally {
  if (browser) await browser.close().catch(() => {});
  try { process.kill(-next.pid, 'SIGTERM'); } catch { /* 이미 종료 */ }
  await rm(dataDir, { recursive: true, force: true }).catch(() => {});
}
