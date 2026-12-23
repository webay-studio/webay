// /my(새 편집 화면) 시험: 예전 편집 화면으로 만들고 공개한 사람이 /my 를 열면
//  → 고른 디자인 템플릿이 학원 이름·전화·주소·로고까지 들어간 채 열린다
//  → 열고 자동 저장해도 예전 저장 내용·공개본은 한 글자도 안 바뀐다
//  → 맨 위 줄이 1440·1280 에서 넘치지 않는다, 더보기 메뉴
//  → 공개하기(같은 주소) → /my/manage 에서 공개하면 '예전 디자인으로 바뀌어요' 를 묻는다
// 실행: SHOTS_DIR=<캡처 폴더> node e2e/my-editor.mjs   (CHROME_PATH 선택)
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
const SHOTS = process.env.SHOTS_DIR ? path.resolve(process.env.SHOTS_DIR) : path.join(WEB, '..', '..', 'shots', 't353');
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SLUG = 'haesol-math';
const NAME = '해솔수학전문학원';
const PHONE = '031-555-0101';
const ADDRESS = '경기도 수원시 팔달구 정조로 100, 2층';
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const log = (m) => console.log(`[my] ${m}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise((ok, no) => {
  const s = createServer();
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); });
  s.on('error', no);
});

assert.ok(existsSync(path.join(WEB, 'public/figcraft/index.html')), 'figcraft 빌드가 없어요');
const PORT = await freePort();
const BASE = `http://localhost:${PORT}`;
const dataDir = await mkdtemp(path.join(tmpdir(), 'webay-my-'));
const env = { ...process.env, STORE: 'file', WEBAY_DATA_DIR: dataDir, WEBAY_FAKE_AUTH: '1', ROOT_DOMAIN: 'localhost', NEXT_TELEMETRY_DISABLED: '1' };
delete env.VERCEL; delete env.VERCEL_TOKEN; delete env.VERCEL_PROJECT_ID;
const next = spawn(path.join(WEB, 'node_modules/.bin/next'), ['dev', '-p', String(PORT)], { cwd: WEB, env, stdio: ['ignore', 'ignore', process.env.E2E_DEBUG ? 'inherit' : 'ignore'], detached: true });
let browser;

/** 저장 자리의 모든 파일 (새 편집 화면의 초안은 뺀다) */
async function snapshot() {
  const out = {};
  for (const e of await readdir(dataDir, { recursive: true, withFileTypes: true })) {
    if (!e.isFile()) continue;
    const file = path.join(e.parentPath, e.name);
    if (file.includes('figcraft-draft')) continue;
    out[path.relative(dataDir, file)] = createHash('sha1').update(await readFile(file)).digest('hex');
  }
  return out;
}

try {
  for (let i = 0; i < 240; i++) { try { if ((await fetch(`${BASE}/`)).status < 500) break; } catch { /* 뜨는 중 */ } await sleep(1000); }
  browser = await chromium.launch({ executablePath: existsSync(CHROME) ? CHROME : undefined, headless: true });
  mkdirSync(SHOTS, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const api = ctx.request;
  assert.equal((await api.get(`${BASE}/api/auth/fake-login?user=haesol01`)).status(), 200);

  // 예전 방식으로 만들고 공개해 둔 사람
  const state = await (await api.get(`${BASE}/api/editor/state`)).json();
  const logo = await (await api.post(`${BASE}/api/editor/upload?name=mylogo.png`, { data: Buffer.from(PNG, 'base64'), headers: { 'content-type': 'image/png' } })).json();
  const applied = await (await api.post(`${BASE}/api/editor/design-apply`, { data: { site: state.site, academy: state.academy, id: 'c18', 지워도됨: true } })).json();
  const academy = { ...state.academy, 이름: NAME, 전화: PHONE, 주소: ADDRESS, 로고: logo.path };
  const saved = await (await api.post(`${BASE}/api/editor/save`, { data: { site: applied.site, academy } })).json();
  assert.ok(saved.ok, `예전 저장 실패: ${JSON.stringify(saved)}`);
  assert.equal((await api.post(`${BASE}/api/publish`, { data: { slug: SLUG } })).status(), 200);
  const before = await snapshot();
  log('예전 방식 저장·공개 완료');

  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const T = (id) => page.locator(`[data-testid="${id}"]`);
  await page.goto(`${BASE}/my`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => /저장됨/.test(document.querySelector('[data-testid="editor3-draft-status"]')?.textContent ?? ''), null, { timeout: 180000 });
  const exported = await page.evaluate(() => document.querySelector('[data-testid="editor3-canvas"]').contentWindow.figcraft.execute('file.exportSiteHtml'));
  const textOnly = exported.html.replace(/<[^>]+>/g, '').replace(/\s+/g, '');
  for (const want of [NAME, PHONE, ADDRESS]) assert.ok(textOnly.includes(want.replace(/\s+/g, '')), `템플릿에 없어요: ${want}`);
  assert.ok(exported.html.includes('tel:0315550101'), '전화 링크가 안 바뀌었어요');
  assert.doesNotMatch(exported.html, /새봄|021234567|02-123-4567/, '보기 학원 값이 남았어요');
  assert.match(await T('editor3-panel-note').textContent(), /학원 정보를 넣었어요/);
  assert.equal(await page.locator('[data-testid="editor3-template-card"][data-design="c18"]').getAttribute('aria-current'), 'true', "'사용 중' 표시");
  log('고른 디자인(c18)에 학원 정보가 들어간 채 열림');
  await sleep(1500);
  await page.screenshot({ path: path.join(SHOTS, 'my-1440.png') });

  assert.deepEqual(await snapshot(), before, '/my 를 열고 자동 저장한 것만으로 예전 자료가 바뀌었어요');
  log('열기·자동 저장 뒤 예전 저장 내용·공개본 그대로');

  for (const width of [1440, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await sleep(500);
    const over = await page.evaluate(() => {
      const h = document.querySelector('.e3-topbar');
      const right = document.querySelector('[data-testid="my-more"]').getBoundingClientRect().right;
      return { scroll: h.scrollWidth - h.clientWidth, right: right - window.innerWidth, doc: document.documentElement.scrollWidth - window.innerWidth };
    });
    assert.ok(over.scroll <= 0 && over.right <= 0 && over.doc <= 0, `${width}: 맨 위 줄이 넘쳐요 ${JSON.stringify(over)}`);
  }
  await T('my-more').click();
  for (const id of ['my-manage', 'my-url', 'my-classic', 'my-logout']) assert.ok(await T(id).isVisible(), `메뉴에 없어요: ${id}`);
  assert.match(await T('my-url').getAttribute('href'), new RegExp(SLUG));
  await page.screenshot({ path: path.join(SHOTS, 'my-1280-menu.png') });
  await page.keyboard.press('Escape');
  log('1440·1280 맨 위 줄 넘침 없음, 더보기 메뉴 확인');

  await page.setViewportSize({ width: 1440, height: 900 });
  await T('editor3-upload').click();
  assert.equal(await page.locator('[data-testid="editor3-slug"]').count(), 0, '주소가 있으면 묻지 않아요');
  await T('publish-submit').click();
  await T('publish-link').waitFor({ timeout: 90000 });
  const link = await T('publish-link').getAttribute('href');
  assert.match(link, new RegExp(SLUG));
  await page.screenshot({ path: path.join(SHOTS, 'my-publish.png') });
  const site = await ctx.newPage();
  await site.goto(link, { waitUntil: 'load' });
  assert.ok((await site.locator('body').innerText()).replace(/\s+/g, '').includes(NAME), '공개한 곳에 학원 이름이 없어요');
  const published = await site.content();
  log(`새 방식 공개: ${link}`);

  // 관리 화면에서 공개: 묻고, '새 편집 화면에서 공개하기' 로 돌아온다
  await page.goto(`${BASE}/my/manage`, { waitUntil: 'domcontentloaded' });
  await page.locator('.mg-publish').click();
  await T('publish-submit').click();
  await T('publish-overwrite').waitFor();
  await page.screenshot({ path: path.join(SHOTS, 'manage-overwrite.png') });
  await site.reload({ waitUntil: 'load' });
  assert.equal(await site.content(), published, '확인 전에 공개본이 바뀌었어요');
  await T('publish-go-new').click();
  await page.waitForURL((u) => u.pathname === '/my');
  await T('publish-submit').waitFor({ timeout: 120000 });
  log("관리 화면 공개는 확인을 묻고, '새 편집 화면에서 공개하기' 로 공개 창이 열림");

  // 예전 주소와 예전 편집 화면
  await page.goto(`${BASE}/editor3`, { waitUntil: 'domcontentloaded' });
  await page.waitForURL((u) => u.pathname === '/my');
  await page.goto(`${BASE}/my/classic`, { waitUntil: 'domcontentloaded' });
  await page.locator('.my-frame').waitFor();
  assert.deepEqual(errors, [], '브라우저 오류');
  log('통과');
} finally {
  if (browser) await browser.close().catch(() => {});
  try { process.kill(-next.pid, 'SIGTERM'); } catch { /* 이미 종료 */ }
  await rm(dataDir, { recursive: true, force: true }).catch(() => {});
}
