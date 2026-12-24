// /editor3 올리기 시험 (실제 브라우저 + 개발 서버, 저장소는 임시 폴더).
// 흐름: 가짜 로그인 → /editor3 → 편집기 iframe 에 '같은 모양의 가짜 figcraft' 를 꽂는다(편집기 명령은 다른 작업자가 만드는 중)
//       → 올리기 → 주소 링크 → 그 주소에서 HTML·사진(상대 경로)이 열리는지 확인, 스크립트는 막혀 있는지 확인
//       → /editor/ (옛 편집 화면)이 그대로 열리는지 확인 → 캡처 (1440·390)
// 실행: node e2e/editor3-upload.mjs   (환경변수 CHROME_PATH 로 브라우저 지정, SHOTS_DIR 로 캡처 폴더 지정)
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
const SHOTS = process.env.SHOTS_DIR ? path.resolve(process.env.SHOTS_DIR) : path.join(WEB, '..', '..', 'shots', 't269');
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SLUG = 'fakeacademy';
// 1x1 PNG (시험용 사진)
const PNG_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const HASH = 'e2e5c0ffee';
const PHOTO = `assets/${HASH}.png`;

const log = (m) => console.log(`[editor3] ${m}`);
const freePort = () => new Promise((ok, no) => {
  const s = createServer();
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); });
  s.on('error', no);
});

const PORT = await freePort();
const BASE = `http://127.0.0.1:${PORT}`;
const dataDir = await mkdtemp(path.join(tmpdir(), 'webay-e2e-editor3-'));
const env = { ...process.env, STORE: 'file', WEBAY_DATA_DIR: dataDir, WEBAY_FAKE_AUTH: '1', WEBAY_TEST_PUBLISH_UNLOCK: '1', ROOT_DOMAIN: 'localhost', NEXT_TELEMETRY_DISABLED: '1' };
delete env.VERCEL;
delete env.VERCEL_TOKEN;
delete env.VERCEL_PROJECT_ID;
const next = spawn(path.join(WEB, 'node_modules/.bin/next'), [process.env.SERVER === 'start' ? 'start' : 'dev', '-p', String(PORT)], { cwd: WEB, env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
next.stderr.on('data', (d) => { if (process.env.E2E_DEBUG) process.stderr.write(d); });
let browser;

try {
  for (let i = 0; i < 240; i++) {
    try { if ((await fetch(`${BASE}/`)).status < 500) break; } catch { /* 아직 뜨는 중 */ }
    await new Promise((r) => setTimeout(r, 1000));
  }
  log(`개발 서버: ${BASE}`);
  browser = await chromium.launch({ executablePath: existsSync(CHROME) ? CHROME : undefined, headless: true });
  mkdirSync(SHOTS, { recursive: true });

  // 1440 화면
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const login = await ctx.request.get(`${BASE}/api/auth/fake-login?user=alice01`);
  assert.equal(login.status(), 200, '가짜 로그인 실패');

  await page.goto(`${BASE}/my`, { waitUntil: 'domcontentloaded' });
  const frameEl = await page.waitForSelector('iframe[title="figcraft 편집기"]');
  const frame = await frameEl.contentFrame();
  await frame.waitForLoadState('domcontentloaded');
  // 가짜 편집기: 같은 모양의 명령 실행기
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>가짜 학원</title><script>document.title='x';alert('bad')</script></head><body><h1>시험 학원</h1><img alt="사진" src="${PHOTO}" width="40" height="40"></body></html>`;
  await frame.evaluate(({ html, assets }) => {
    window.figcraft = { execute: async (cmd) => (cmd === 'file.exportSiteHtml' ? { html, assets } : cmd === 'doc.list' ? [] : {}) };
  }, { html, assets: [{ path: PHOTO, data: PNG_B64 }] });

  await page.waitForSelector('[data-testid="editor3-upload"]:not([disabled])', { timeout: 30000 });
  await page.click('[data-testid="editor3-upload"]');
  await page.fill('[data-testid="editor3-slug"]', SLUG);
  await page.screenshot({ path: path.join(SHOTS, 'editor3-1440-before.png') });
  await page.click('[data-testid="publish-submit"]');
  await page.waitForSelector('[data-testid="publish-link"]', { timeout: 20000 });
  const link = await page.getAttribute('[data-testid="publish-link"]', 'href');
  log(`주소: ${link}`);
  assert.equal(new URL(link).hostname, `${SLUG}.localhost`);
  await page.screenshot({ path: path.join(SHOTS, 'editor3-1440.png') });

  // 올린 주소를 연다: 스크립트는 막히고, 사진은 상대 경로로 열린다
  const site = await ctx.newPage();
  await site.goto(link, { waitUntil: 'domcontentloaded' });
  const h1 = await site.textContent('h1');
  assert.equal(h1, '시험 학원');
  await site.waitForFunction(() => document.images[0] && document.images[0].complete, null, { timeout: 15000 });
  const img = await site.$eval('img', (i) => ({ w: i.naturalWidth, src: i.getAttribute('src') }));
  assert.equal(img.src, PHOTO);
  assert.ok(img.w > 0, '사진이 안 열렸어요');
  assert.equal(await site.evaluate(() => document.querySelectorAll('script').length), 0, '스크립트가 남았어요');
  await site.screenshot({ path: path.join(SHOTS, 'site-1440.png') });
  log('주소에서 HTML·사진 열림 확인');

  // 옛 편집 화면은 그대로
  const old = await ctx.request.get(`${BASE}/editor/index.html`);
  assert.equal(old.status(), 200, '/editor/ 가 안 열려요');
  log('/editor/ 그대로 열림 확인');

  // 390 화면
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  await mctx.request.get(`${BASE}/api/auth/fake-login?user=alice01`);
  const mp = await mctx.newPage();
  await mp.goto(`${BASE}/my`, { waitUntil: 'domcontentloaded' });
  await mp.waitForSelector('header button');
  await mp.screenshot({ path: path.join(SHOTS, 'editor3-390.png') });
  await mctx.close();
  log(`캡처: ${SHOTS}`);
  log('통과');
} finally {
  if (browser) await browser.close().catch(() => {});
  try { process.kill(-next.pid, 'SIGTERM'); } catch { /* 이미 종료 */ }
  await rm(dataDir, { recursive: true, force: true }).catch(() => {});
}
