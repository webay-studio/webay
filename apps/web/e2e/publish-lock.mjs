// 새 편집 화면 '공개' 잠금 시험 (lib/service/publish-lock.ts).
// 1) 잠금 값을 넣은 서버(WEBAY_TEST_PUBLISH_LOCK=1)
//  → '공개하기' 를 못 누르고 안내가 보인다 (1440·1280·390)  → ?publish=1 로 와도 공개 창이 안 열린다
//  → /api/figcraft/upload 는 begin·assets·finish 를 모두 거절하고 아무 파일도 안 쓴다  → 편집 자동 저장과 예전 공개는 그대로
// 2) 시험 값이 없는 서버 (코드의 지금 값 = 열림)
//  → '공개하기' 를 누를 수 있고 안내가 없다  → ?publish=1 이면 공개 창이 열린다
//  → 로그인 안 한 올리기는 401  → 로그인하면 begin·assets·finish 가 된다
// 잠금 값을 true 로 되돌리면 2) 는 실패하는 것이 맞다.
// 실행: SHOTS_DIR=<캡처 폴더> node e2e/publish-lock.mjs   (SERVER=start 면 미리 build 한 것, CHROME_PATH 선택)
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(process.env.SHOTS_DIR) : path.join(WEB, '..', '..', 'shots', 't368');
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const MESSAGE = '공개는 준비 중이에요. 편집한 내용은 저장돼요.';
const SLUG = 'lock-academy';
const log = (m) => console.log(`[lock] ${m}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise((ok, no) => {
  const s = createServer();
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); });
  s.on('error', no);
});

const dataDir = await mkdtemp(path.join(tmpdir(), 'webay-lock-'));
const env = { ...process.env, STORE: 'file', WEBAY_DATA_DIR: dataDir, WEBAY_FAKE_AUTH: '1', ROOT_DOMAIN: 'localhost', NEXT_TELEMETRY_DISABLED: '1' };
delete env.WEBAY_TEST_PUBLISH_UNLOCK;
delete env.WEBAY_TEST_PUBLISH_LOCK;
for (const k of Object.keys(env)) if (/^(NEXT_PUBLIC_)?SUPABASE_/.test(k) || /^VERCEL/.test(k)) delete env[k];
const mode = process.env.SERVER === 'start' ? 'start' : 'dev';
let BASE;
let next;
let browser;

function stopServer() {
  if (!next) return;
  try { process.kill(-next.pid, 'SIGTERM'); } catch { /* 이미 종료 */ }
  next = undefined;
}

async function startServer(extra = {}) {
  const port = await freePort();
  BASE = `http://127.0.0.1:${port}`;
  next = spawn(path.join(WEB, 'node_modules/.bin/next'), [mode, '-p', String(port)], { cwd: WEB, env: { ...env, ...extra }, stdio: ['ignore', 'ignore', process.env.E2E_DEBUG ? 'inherit' : 'ignore'], detached: true });
  for (let i = 0; i < 240; i++) { try { if ((await fetch(`${BASE}/`)).status < 500) return; } catch { /* 뜨는 중 */ } await sleep(1000); }
  throw new Error('서버가 안 떠요');
}

/** 저장 자리의 모든 파일 */
async function snapshot() {
  const out = {};
  for (const e of await readdir(dataDir, { recursive: true, withFileTypes: true })) {
    if (!e.isFile()) continue;
    const file = path.join(e.parentPath, e.name);
    out[path.relative(dataDir, file)] = createHash('sha1').update(await readFile(file)).digest('hex');
  }
  return out;
}

async function checkLocked(page, width) {
  const button = page.locator('[data-testid="editor3-upload"]');
  const notice = page.locator('[data-testid="publish-locked-notice"]');
  assert.ok(await button.isDisabled(), `${width}: '공개하기' 가 눌려요`);
  assert.ok(await notice.isVisible(), `${width}: 안내가 안 보여요`);
  assert.equal((await notice.textContent()).trim(), MESSAGE);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(over <= 0, `${width}: 가로로 넘쳐요 ${over}`);
}

const waitSaved = (page) => page.waitForFunction(() => /저장됨/.test(document.querySelector('[data-testid="editor3-draft-status"]')?.textContent ?? ''), null, { timeout: 180000 });

try {
  await startServer({ WEBAY_TEST_PUBLISH_LOCK: '1' });
  browser = await chromium.launch({ executablePath: existsSync(CHROME) ? CHROME : undefined, headless: true });
  mkdirSync(SHOTS, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const api = ctx.request;
  assert.equal((await api.get(`${BASE}/api/auth/fake-login?user=lock01`)).status(), 200);

  // 예전 공개는 그대로 된다
  const state = await (await api.get(`${BASE}/api/editor/state`)).json();
  const saved = await (await api.post(`${BASE}/api/editor/save`, { data: { site: state.site, academy: state.academy } })).json();
  assert.ok(saved.ok, `예전 저장 실패: ${JSON.stringify(saved)}`);
  assert.equal((await api.post(`${BASE}/api/publish`, { data: { slug: SLUG } })).status(), 200, '예전 공개가 안 돼요');
  log('예전 공개(/api/publish) 그대로 됨');

  const page = await ctx.newPage();
  await page.goto(`${BASE}/my`, { waitUntil: 'domcontentloaded' });
  await waitSaved(page);
  log('편집 화면 자동 저장 됨');
  for (const width of [1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await sleep(500);
    await checkLocked(page, width);
  }
  await sleep(1500);
  await page.screenshot({ path: path.join(SHOTS, 'lock-1440.png') });

  // '새 편집 화면에서 공개하기' 로 온 경우
  await page.goto(`${BASE}/my?publish=1`, { waitUntil: 'domcontentloaded' });
  await page.waitForURL((u) => u.pathname === '/my' && !u.search, { timeout: 180000 });
  await sleep(1000);
  assert.equal(await page.locator('[role="dialog"]').count(), 0, '공개 창이 열렸어요');
  await checkLocked(page, 'publish=1');
  log('?publish=1 로 와도 공개 창이 안 열리고 안내가 보임');

  // 서버: 둘 다 거절하고 아무것도 안 쓴다
  await page.close();
  const before = await snapshot();
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).toString('base64');
  for (const data of [
    { step: 'begin', uploadId: 'upload-0001', slug: SLUG, html: '<p>x</p>' },
    { step: 'assets', uploadId: 'upload-0001', assets: [{ path: 'assets/a1b2c3d4.png', data: png }] },
    { step: 'finish', uploadId: 'upload-0001' },
  ]) {
    const res = await api.post(`${BASE}/api/figcraft/upload`, { data });
    assert.equal(res.status(), 403, `${data.step}: ${res.status()}`);
    assert.equal((await res.json()).error, MESSAGE);
  }
  assert.deepEqual(await snapshot(), before, '거절했는데 파일이 바뀌었어요');
  log('/api/figcraft/upload begin·assets·finish 거절, 파일 변화 없음');

  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  await mctx.request.get(`${BASE}/api/auth/fake-login?user=lock01`);
  const mp = await mctx.newPage();
  await mp.goto(`${BASE}/my`, { waitUntil: 'domcontentloaded' });
  await waitSaved(mp);
  await sleep(1500);
  await checkLocked(mp, 390);
  await mp.screenshot({ path: path.join(SHOTS, 'lock-390.png') });
  await mctx.close();
  await ctx.close();
  stopServer();

  // 2) 시험 값 없이: 코드의 지금 값대로 공개가 열려 있다
  await startServer();
  const octx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const uploads = [
    { step: 'begin', uploadId: 'upload-0002', slug: 'open-academy', html: '<p>hi</p><img src="assets/a1b2c3d4.png">' },
    { step: 'assets', uploadId: 'upload-0002', assets: [{ path: 'assets/a1b2c3d4.png', data: png }] },
    { step: 'finish', uploadId: 'upload-0002' },
  ];
  for (const data of uploads) {
    const res = await octx.request.post(`${BASE}/api/figcraft/upload`, { data });
    assert.equal(res.status(), 401, `로그인 안 함 ${data.step}: ${res.status()}`);
  }
  assert.equal((await octx.request.get(`${BASE}/api/auth/fake-login?user=open01`)).status(), 200);
  const op = await octx.newPage();
  await op.goto(`${BASE}/my`, { waitUntil: 'domcontentloaded' });
  // 새 사용자는 고친 것이 없어 '저장됨' 이 안 뜬다. 편집 화면이 준비되면 단추가 눌린다
  await op.waitForFunction(() => document.querySelector('[data-testid="editor3-upload"]')?.disabled === false, null, { timeout: 180000 });
  assert.equal(await op.locator('[data-testid="publish-locked-notice"]').count(), 0, '잠금 안내가 보여요');
  await op.goto(`${BASE}/my?publish=1`, { waitUntil: 'domcontentloaded' });
  await op.locator('[role="dialog"]').first().waitFor({ timeout: 180000 });
  await sleep(1500);
  await op.screenshot({ path: path.join(SHOTS, 'open-1440.png') });
  await op.close();
  for (const data of uploads) {
    const res = await octx.request.post(`${BASE}/api/figcraft/upload`, { data });
    assert.equal(res.status(), 200, `${data.step}: ${res.status()} ${await res.text()}`);
  }
  log('잠금 풀림: 단추·공개 창이 열리고, 로그인 안 하면 401, 로그인하면 올리기 됨');
  log(`캡처: ${SHOTS}`);
  log('통과');
} finally {
  if (browser) await browser.close().catch(() => {});
  stopServer();
  await rm(dataDir, { recursive: true, force: true }).catch(() => {});
}
