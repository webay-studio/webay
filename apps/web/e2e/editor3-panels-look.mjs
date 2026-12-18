// /editor3 옆 패널 모양·속도 확인 (진짜 figcraft 웹 빌드, 개발 서버에서 실행):
//  1) 템플릿 탭: 한 디자인을 고르고(확인 창 수락) '사용 중' 표시를 본다, 카드에 마우스를 올린 상태를 찍는다
//  2) 부품 탭: 종류 칩으로 '머리글'을 고르고 카드에 마우스를 올린 상태를 찍는다
//  3) 속도: 검색어를 넣었을 때 결과가 바뀌는 시간, 부품 목록을 아래로 훑을 때 프레임 간격(긴 프레임 수)을 잰다
// 실행: SHOTS_DIR=<캡처 폴더> VIEWS=1440,1280 node e2e/editor3-panels-look.mjs
// 서버는 이 파일이 직접 띄운다 (STORE=file, WEBAY_FAKE_AUTH=1, 임시 데이터 폴더). 빌드는 먼저 scripts/fetch-figcraft.sh 로 가져온다.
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
const SHOTS = path.resolve(process.env.SHOTS_DIR ?? path.join(WEB, '..', '..', 'shots', 't292'));
const VIEWS = (process.env.VIEWS ?? '1440,1280').split(',').map(Number);
const SEARCH = process.env.SEARCH ?? '메인배너';
const CHROME = process.env.CHROME_PATH;
const log = (m) => console.log(`[look] ${m}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 화면 안에 있는 그림이 다 받아질 때까지 기다린다 (늦게 받는 그림이 빈 칸으로 찍히지 않게) */
const settle = (page) => page.waitForFunction(() => {
  const vis = [...document.querySelectorAll('aside img, [data-testid="editor3-template-card"] img')].filter((i) => {
    const r = i.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight && r.height > 0 && r.width > 0;
  });
  return vis.every((i) => i.complete);
}, null, { timeout: 20000 }).catch(() => {});

const freePort = () => new Promise((ok, no) => {
  const s = createServer();
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); });
  s.on('error', no);
});

const PORT = await freePort();
const BASE = `http://127.0.0.1:${PORT}`;
const dataDir = await mkdtemp(path.join(tmpdir(), 'webay-t292-'));
const env = { ...process.env, STORE: 'file', WEBAY_DATA_DIR: dataDir, WEBAY_FAKE_AUTH: '1', ROOT_DOMAIN: 'localhost', NEXT_TELEMETRY_DISABLED: '1' };
delete env.VERCEL;
delete env.VERCEL_TOKEN;
delete env.VERCEL_PROJECT_ID;
const next = spawn(path.join(WEB, 'node_modules/.bin/next'), ['dev', '-p', String(PORT)], { cwd: WEB, env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });

let browser;
try {
  for (let i = 0; i < 240; i++) {
    try { if ((await fetch(`${BASE}/`)).status < 500) break; } catch { /* 아직 뜨는 중 */ }
    await sleep(1000);
  }
  browser = await chromium.launch({ executablePath: CHROME && existsSync(CHROME) ? CHROME : undefined, headless: true, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
  mkdirSync(SHOTS, { recursive: true });
  const results = {};

  for (const WIDTH of VIEWS) {
    const ctx = await browser.newContext({ viewport: { width: WIDTH, height: 900 } });
    const page = await ctx.newPage();
    page.on('dialog', (d) => d.accept());
    const login = await ctx.request.get(`${BASE}/api/auth/fake-login?user=alice01`);
    assert.equal(login.status(), 200, '가짜 로그인 실패');
    await page.goto(`${BASE}/editor3`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(document.querySelector('iframe[title="figcraft 편집기"]')?.contentWindow?.figcraft), null, { timeout: 120000 });
    log(`@${WIDTH} 편집기 준비됨`);

    // 1) 템플릿 탭
    const cards = page.locator('[data-testid="editor3-template-card"]');
    await cards.first().waitFor();
    await page.locator('[role="tab"]', { hasText: '템플릿' }).click();
    const c18 = page.locator('[data-testid="editor3-template-card"][data-design="c18"]');
    await c18.click();
    await page.waitForFunction(() => /바꿨어요/.test(document.querySelector('[data-testid="panel-note"]')?.textContent ?? ''), null, { timeout: 120000 });
    await page.mouse.move(0, 0);
    await settle(page);
    await page.screenshot({ path: path.join(SHOTS, `template-${WIDTH}.png`) });
    // 마우스를 올린 상태 (긴 그림은 천천히 내려간다)
    await page.locator('[data-testid="editor3-template-card"]').nth(1).hover();
    await sleep(1500);
    await settle(page);
    await page.screenshot({ path: path.join(SHOTS, `template-hover-${WIDTH}.png`) });

    // 2) 부품 탭
    await page.locator('[role="tab"]', { hasText: '부품' }).click();
    await page.locator('[data-testid="editor3-parts-panel"] [aria-label="종류 고르기"] button', { hasText: '머리글' }).click();
    const firstPart = page.locator('[data-testid="editor3-part-card"][data-kind="머리글"]').first();
    await firstPart.waitFor();
    await page.mouse.move(0, 0);
    await settle(page);
    await page.screenshot({ path: path.join(SHOTS, `parts-${WIDTH}.png`) });
    await firstPart.hover();
    await sleep(400);
    await settle(page);
    await page.screenshot({ path: path.join(SHOTS, `parts-hover-${WIDTH}.png`) });

    // 3) 속도: 종류는 전체, 검색어를 넣고 결과가 바뀌는 시간을 잰다
    await page.locator('[data-testid="editor3-parts-panel"] [aria-label="종류 고르기"] button', { hasText: '전체' }).click();
    const search = page.locator('[data-testid="editor3-parts-search"]');
    const cardCount = () => page.locator('[data-testid="editor3-part-card"]').count();
    await search.fill('');
    await sleep(400);
    const allCount = await cardCount();
    const t0 = Date.now();
    await search.fill(SEARCH);
    // 디바운스(180ms) 뒤 결과가 바뀌는 시점까지
    await page.waitForFunction((before) => document.querySelectorAll('[data-testid="editor3-part-card"]').length !== before, allCount, { timeout: 30000 });
    const searchMs = Date.now() - t0;
    await sleep(300);
    // 결과를 끝까지 펼친다 ('더 보기' 를 누를 수 있는 만큼): 결과가 많을 때의 스크롤을 재려고
    for (let i = 0; i < 60; i++) {
      const more = page.locator('[data-testid="editor3-parts-panel"] .e3p-more');
      if (!(await more.count())) break;
      await more.first().click();
      await sleep(120);
    }
    await sleep(300);
    const hits = await cardCount();
    // 검색 결과 목록을 아래로 훑으며 프레임 간격을 잰다
    const scroll = await page.evaluate(async () => {
      const el = document.querySelector('[data-testid="editor3-parts-panel"]');
      const gaps = [];
      let last = performance.now();
      const total = Math.max(0, el.scrollHeight - el.clientHeight);
      const steps = 180;
      for (let i = 0; i <= steps; i++) {
        el.scrollTop = (total * i) / steps;
        await new Promise((r) => requestAnimationFrame(() => r()));
        const now = performance.now();
        gaps.push(now - last);
        last = now;
      }
      const sorted = [...gaps].sort((a, b) => a - b);
      return {
        frames: gaps.length,
        medianMs: Math.round(sorted[Math.floor(sorted.length / 2)] * 10) / 10,
        p95Ms: Math.round(sorted[Math.floor(sorted.length * 0.95)] * 10) / 10,
        maxMs: Math.round(sorted[sorted.length - 1] * 10) / 10,
        over50ms: gaps.filter((g) => g > 50).length,
        scrollPx: total,
      };
    });
    results[WIDTH] = { allCards: allCount, search: SEARCH, hits, searchMs, scroll };
    log(`@${WIDTH} 검색 "${SEARCH}" 결과 ${hits}개, 바뀌기까지 ${searchMs}ms, 훑기 ${JSON.stringify(scroll)}`);
    await page.screenshot({ path: path.join(SHOTS, `parts-search-${WIDTH}.png`) });
    await ctx.close();
  }
  const out = path.join(SHOTS, 'look-perf.json');
  const { writeFile } = await import('node:fs/promises');
  await writeFile(out, JSON.stringify(results, null, 2));
  log(`완료: ${out}`);
} finally {
  try { process.kill(-next.pid, 'SIGTERM'); } catch { /* 이미 꺼짐 */ }
  if (browser) await browser.close();
  await rm(dataDir, { recursive: true, force: true }).catch(() => {});
}
