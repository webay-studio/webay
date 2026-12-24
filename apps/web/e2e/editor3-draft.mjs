// /editor3 자동 저장 시험: 넣기 → 저장됨 → 새로고침 복원(사진 포함) → 이어서 고치기 → 재로그인 → 다른 계정 분리.
// 실행: node e2e/editor3-draft.mjs   (먼저 scripts/fetch-figcraft.sh 로 빌드를 가져온다. CHROME_PATH 선택)
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const log = (m) => console.log(`[draft] ${m}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

const freePort = () => new Promise((ok, no) => {
  const s = createServer();
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); });
  s.on('error', no);
});

assert.ok(existsSync(path.join(WEB, 'public/figcraft/index.html')), 'figcraft 빌드가 없어요 (fetch-figcraft.sh)');
const PORT = await freePort();
const BASE = `http://127.0.0.1:${PORT}`;
const dataDir = await mkdtemp(path.join(tmpdir(), 'webay-draft-'));
const env = { ...process.env, STORE: 'file', WEBAY_DATA_DIR: dataDir, WEBAY_FAKE_AUTH: '1', WEBAY_TEST_PUBLISH_UNLOCK: '1', ROOT_DOMAIN: 'localhost', NEXT_TELEMETRY_DISABLED: '1' };
delete env.VERCEL; delete env.VERCEL_TOKEN; delete env.VERCEL_PROJECT_ID;
const next = spawn(path.join(WEB, 'node_modules/.bin/next'), [process.env.SERVER === 'start' ? 'start' : 'dev', '-H', '127.0.0.1', '-p', String(PORT)], { cwd: WEB, env, stdio: 'ignore', detached: true });
let browser;

const fcEval = (page, cmd, params) => page.evaluate(([c, p]) => document.querySelector('iframe').contentWindow.figcraft.execute(c, p), [cmd, params]);
const findCount = async (page, name) => (await fcEval(page, 'node.find', { name })).total;
const statusText = (page) => page.locator('[role="status"]').first().innerText();
async function waitSaved(page, label) {
  // 바뀜 표시가 사라지고 '저장됨'이 보일 때까지 기다린다 (바로 전 상태를 믿지 않도록 잠깐 쉰 뒤 본다)
  let ok = false;
  for (let i = 0; i < 60 && !ok; i++) {
    await sleep(700);
    const rows = await fcEval(page, 'doc.list', {});
    const dirty = !!rows.find((d) => d.active)?.dirty;
    const st = await statusText(page);
    ok = !dirty && st.includes('저장됨');
  }
  assert.ok(ok, `${label}: 저장되지 않았어요 (표시: ${await statusText(page)})`);
  log(`${label}: 저장됨`);
}
async function waitDraft(ctx, pred, label) {
  for (let i = 0; i < 60; i++) {
    const { draft } = await (await ctx.request.get(`${BASE}/api/figcraft/draft`)).json();
    if (draft && pred(draft)) return log(`${label}: 서버 초안 확인`);
    await sleep(1000);
  }
  assert.fail(`${label}: 서버 초안에 반영되지 않았어요`);
}
// 공개 창의 주소 입력칸에 복원된 값 (열어 보고 닫는다)
async function slugInDialog(page) {
  await page.locator('[data-testid="editor3-upload"]:not([disabled])').click();
  const value = await page.locator('[data-testid="editor3-slug"]').inputValue();
  await page.locator('.service-icon-btn[aria-label="닫기"]').click();
  return value;
}
async function openEditor(ctx, user) {
  assert.equal((await ctx.request.get(`${BASE}/api/auth/fake-login?user=${user}`)).status(), 200);
  const page = await ctx.newPage();
  await page.goto(`${BASE}/my`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!document.querySelector('iframe')?.contentWindow?.figcraft, null, { timeout: 120000 });
  return page;
}

try {
  // 서버가 뜰 때까지 기다린다
  for (let i = 0; i < 120; i++) { try { if ((await fetch(`${BASE}/my`)).ok) break; } catch {} await sleep(1000); }
  browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });

  // 1) 앨리스: 사각형(이름 표시)과 사진을 넣고 저장
  const a1 = await browser.newContext();
  let page = await openEditor(a1, 'alice01');
  await page.waitForFunction(() => !document.querySelector('header [role="status"]')?.textContent?.includes('불러오는 중'), null, { timeout: 60000 });
  const rect = await fcEval(page, 'shape.rectangle', { width: 120, height: 80, x: 10, y: 10 });
  await fcEval(page, 'node.set', { ids: [rect.id], props: { name: 'draftmark1' } });
  await fcEval(page, 'file.import', { data: PNG, name: 'dot.png', x: 200, y: 10 });
  await waitSaved(page, '첫 저장');
  await page.screenshot({ path: path.join(dataDir, 'after-first-save.png') });

  // 2) 새로고침 → 복원 (사진 포함, 열린 문서 1개, 페이지 틀 중복 없음)
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!document.querySelector('iframe')?.contentWindow?.figcraft, null, { timeout: 120000 });
  await page.waitForFunction(() => document.querySelector('header [role="status"]')?.textContent?.includes('저장됨'), null, { timeout: 60000 });
  assert.equal(await findCount(page, 'draftmark1'), 1, '새로고침 뒤 사각형이 없어요');
  assert.ok((await findCount(page, 'dot')) >= 1, '새로고침 뒤 사진이 없어요');
  assert.equal((await fcEval(page, 'doc.list', {})).length, 1, '복원 뒤 열린 문서가 1개가 아니에요');
  log('새로고침 뒤 복원: 사각형·사진 확인, 열린 문서 1개');

  // 3) 이어서 고치기 → 저장 → 주소 이름 → 재로그인
  const rect2 = await fcEval(page, 'shape.rectangle', { width: 50, height: 50, x: 300, y: 300 });
  await fcEval(page, 'node.set', { ids: [rect2.id], props: { name: 'draftmark2' } });
  await waitSaved(page, '이어서 고친 저장');
  // 주소 이름은 공개 창에 적는다 (초안이 함께 기억한다)
  await page.locator('[data-testid="editor3-upload"]').click();
  await page.locator('[data-testid="editor3-slug"]').fill('alice-site');
  await page.locator('.service-icon-btn[aria-label="닫기"]').click();
  // 주소 이름은 다음 저장 때 올라간다: 서버 초안에 이름이 들어갈 때까지 기다린다
  await waitDraft(a1, (d) => d.slug === 'alice-site', '주소 이름 저장');
  await a1.close();

  const a2 = await browser.newContext();
  page = await openEditor(a2, 'alice01');
  await page.waitForFunction(() => document.querySelector('header [role="status"]')?.textContent?.includes('저장됨'), null, { timeout: 60000 });
  assert.equal(await slugInDialog(page), 'alice-site', '주소 이름이 복원되지 않았어요');
  assert.equal(await findCount(page, 'draftmark2'), 1, '재로그인 뒤 이어서 고친 내용이 없어요');
  log('재로그인 뒤 복원: 주소 이름·이어서 고친 내용 확인');
  await a2.close();

  // 4) 다른 계정: 앨리스의 내용이 보이지 않는다
  const b = await browser.newContext();
  page = await openEditor(b, 'bob01');
  await sleep(3000);
  assert.equal(await slugInDialog(page), '', '다른 계정에 주소 이름이 보여요');
  assert.equal(await findCount(page, 'draftmark'), 0, '다른 계정 화면에 앨리스의 내용이 보여요');
  log('다른 계정(bob01): 앨리스 내용 없음');
  await b.close();
  log('모든 시험 통과');
} finally {
  await browser?.close().catch(() => {});
  try { process.kill(-next.pid, 'SIGTERM'); } catch {}
  if (process.env.KEEP) log(`데이터 폴더: ${dataDir}`);
  else await rm(dataDir, { recursive: true, force: true }).catch(() => {});
}
