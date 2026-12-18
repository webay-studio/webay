// /editor3 끝에서 끝까지 시험: 진짜 figcraft 웹 빌드로 부품 넣기 → 올리기 → 사용자 주소에서 열기 → 원본 디자인과 비교.
// 먼저: apps/web/scripts/fetch-figcraft.sh 로 빌드를 가져온다.
// 실행: SHOTS_DIR=<캡처 폴더> node e2e/editor3-full.mjs   (DESIGN=c18 또는 c01,black,… 쉼표로 여럿, CHROME_PATH 선택)
// 디자인마다 /editor3 를 새로 열고, 부품 넣기 → 올리기 → 주소 열기 → 원본과 비교(390·1440)를 한다.
// 결과: <SHOTS>/<디자인>-result.json (글·사진·링크 수, 넘침), 캡처는 <디자인>-… 이름으로 쌓인다.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, openSync } from 'node:fs';
import { mkdtemp, rm, readFile, writeFile, mkdir, readdir, copyFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { renderSite } from '../../../packages/site-builder/src/render.js';
import { DESIGN_FILES, applyDesign } from '../../../packages/site-builder/editor/designs.js';

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.resolve(WEB, '../../packages/site-builder');
const SHOTS = path.resolve(process.env.SHOTS_DIR ?? path.join(WEB, '../../shots/t287'));
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const DESIGNS = (process.env.DESIGN ?? 'c18').split(',').map((d) => d.trim()).filter(Boolean);
const SLUG = 'fakeacademy';
const log = (m) => console.log(`[full] ${m}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const freePort = () => new Promise((ok, no) => {
  const s = createServer();
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); });
  s.on('error', no);
});

/** 화면에 보이는 글 덩이·사진·링크 수와 가로 넘침 */
const measure = (page) => page.evaluate(() => {
  const seen = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const text = document.body.innerText.replace(/\s+/g, '');
  return {
    chars: text.length,
    text,
    images: [...document.images].filter(seen).length,
    broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).length,
    links: document.querySelectorAll('a[href]').length,
    svgs: [...document.querySelectorAll('svg')].filter(seen).length,
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    // 머리글 로고 글('새봄학원')의 가로 자리 (문서 순서로 처음 나오는 잎 글 = 머리글)
    logoX: (() => {
      const el = [...document.querySelectorAll('body *')].find((e) => e.children.length === 0 && e.textContent.trim() === '새봄학원' && e.getBoundingClientRect().width > 0);
      return el ? Math.round(el.getBoundingClientRect().left * 10) / 10 : null;
    })(),
  };
});

/** 원본: 부품을 만든 것과 같은 방식으로 디자인을 샘플 학원에 입혀 그린다. */
async function renderOriginal(dir, DESIGN) {
  const sample = path.join(SITE, 'samples/첫화면');
  const site = JSON.parse(await readFile(path.join(sample, '사이트.json'), 'utf8'));
  const academy = JSON.parse(await readFile(path.join(sample, '학원.json'), 'utf8'));
  const design = DESIGN_FILES.find((d) => d.id === DESIGN);
  const { files } = renderSite(applyDesign(site, design, { 영역순서: true, 지워도됨: true }), academy, {});
  await mkdir(path.join(dir, 'images'), { recursive: true });
  for (const [name, content] of Object.entries(files)) await writeFile(path.join(dir, name), content);
  for (const f of await readdir(path.join(sample, 'images'))) await copyFile(path.join(sample, 'images', f), path.join(dir, 'images', f));
  return pathToFileURL(path.join(dir, 'index.html')).href;
}

assert.ok(existsSync(path.join(WEB, 'public/figcraft/index.html')), 'figcraft 빌드가 없어요 (fetch-figcraft.sh)');
// 빌드가 오래되어 file.exportSiteHtml 명령이 없으면 올리기가 항상 실패한다 → 미리 알린다
{
  const wasm = (await readdir(path.join(WEB, 'public/figcraft'))).find((f) => f.endsWith('.wasm'));
  assert.ok(wasm && (await readFile(path.join(WEB, 'public/figcraft', wasm))).includes('exportSiteHtml'),
    "figcraft 빌드에 file.exportSiteHtml 명령이 없어요. ./scripts/fetch-figcraft.sh '~/t266/export/dist/web' 로 다시 가져오세요.");
}
const PORT = await freePort();
const BASE = `http://127.0.0.1:${PORT}`;
const dataDir = await mkdtemp(path.join(tmpdir(), 'webay-full-'));
const env = { ...process.env, STORE: 'file', WEBAY_DATA_DIR: dataDir, WEBAY_FAKE_AUTH: '1', ROOT_DOMAIN: 'localhost', NEXT_TELEMETRY_DISABLED: '1' };
delete env.VERCEL;
delete env.VERCEL_TOKEN;
delete env.VERCEL_PROJECT_ID;
// 서버 출력(오류 기록 포함)은 <SHOTS>/next.log 에 남긴다
mkdirSync(SHOTS, { recursive: true });
const nextLog = openSync(path.join(SHOTS, 'next.log'), 'w');
const next = spawn(path.join(WEB, 'node_modules/.bin/next'), ['dev', '-p', String(PORT)], { cwd: WEB, env, stdio: ['ignore', nextLog, nextLog], detached: true });
let browser;

try {
  for (let i = 0; i < 240; i++) {
    try { if ((await fetch(`${BASE}/`)).status < 500) break; } catch { /* 뜨는 중 */ }
    await sleep(1000);
  }
  mkdirSync(SHOTS, { recursive: true });
  browser = await chromium.launch({
    executablePath: existsSync(CHROME) ? CHROME : undefined,
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  for (const DESIGN of DESIGNS) {
    log(`== ${DESIGN}`);
    // 자동 저장이 계정별이므로 디자인마다 새 계정(새 주소)으로 시험한다
    assert.equal((await ctx.request.get(`${BASE}/api/auth/fake-login?user=trial${DESIGN}`)).status(), 200);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
    await page.goto(`${BASE}/editor3`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('iframe')?.contentWindow?.figcraft, null, { timeout: 120000 });
    await sleep(3000);

    const index = JSON.parse(await readFile(path.join(WEB, 'public/builder/parts/index.json'), 'utf8'));
    const library = JSON.parse(await readFile(path.join(WEB, 'public/builder/parts/library.json'), 'utf8'));
    const at = index.findIndex((d) => d.id === DESIGN);
    const other = at === 0 ? 1 : 0;
    const panelNote = () => page.getByTestId('panel-note').textContent();
    // 넣기·바꾸기가 끝날 때까지 기다린다 (단추가 모두 풀리고, 결과 글이 나온 뒤)
    const waitNote = async (re) => {
      await sleep(400);
      await page.waitForFunction((src) => {
        const busy = [...document.querySelectorAll('aside button')].some((b) => b.disabled);
        const t = document.querySelector('[data-testid="panel-note"]')?.textContent ?? '';
        return !busy && new RegExp(src).test(t);
      }, re.source, { timeout: 120000 });
    };

    // 1) 템플릿: 누르면 확인을 받는다. 취소하면 아무것도 바뀌지 않는다.
    let answer = false;
    const dialogs = [];
    page.on('dialog', (d) => {
      dialogs.push(d.message());
      if (answer) d.accept(); else d.dismiss();
    });
    await page.locator('[aria-label="템플릿 고르기"] button').nth(other).click();
    await sleep(1500);
    assert.equal(dialogs.length, 1, '확인 창이 한 번 떠야 해요');
    assert.equal(await panelNote(), '', '취소하면 바뀌지 않아야 해요');
    assert.equal(await page.locator('[aria-label="섹션 고르기"]').count(), 0, '템플릿을 눌러도 섹션 상세 화면은 없어야 해요');
    // 2) 확인하면 페이지 전체가 그 디자인 섹션 조립본으로 바뀐다
    answer = true;
    await page.locator('[aria-label="템플릿 고르기"] button').nth(at).click();
    await waitNote(/바꿨어요|못했어요/);
    log(`템플릿 ${DESIGN}: ${await panelNote()}`);
    assert.match(await panelNote(), /바꿨어요/);
    await sleep(2000);
    await page.screenshot({ path: path.join(SHOTS, `editor3-template-${DESIGN}-1440.png`) });

    // 3) 부품 탭: 위·사이·아래에 넣는다 (종류별로 펼쳐서 고른다)
    await page.getByRole('tab', { name: '부품' }).click();
    const expand = async (kind) => {
      const head = page.locator(`[aria-label="${kind} 부품"] button[aria-expanded]`).first();
      if ((await head.getAttribute('aria-expanded')) !== 'true') await head.click();
      return page.locator(`[aria-label="${kind} 부품"]`);
    };
    const put = async (kind, label) => {
      const sec = await expand(kind);
      await sec.locator('button', { hasText: label }).first().click();
      await waitNote(/넣었어요|넣지 못했어요/);
      log(`${kind} ${label}: ${await panelNote()}`);
      assert.match(await panelNote(), /넣었어요/);
    };
    await put('머리글', '맨 위에');
    await put('바닥글', '맨 아래에');
    // 사이: 첫 화면 부품을 편집 화면 가운데로 끌어 놓는다
    {
      const sec = await expand('첫 화면');
      const card = sec.locator('div[title^="끌어서"]').first();
      const from = await card.boundingBox();
      const frame = await page.locator('iframe[title="figcraft 편집기"]').boundingBox();
      await page.mouse.move(from.x + from.width / 2, from.y + 30);
      await page.mouse.down();
      await page.mouse.move(frame.x + frame.width / 2, frame.y + frame.height / 2, { steps: 12 });
      assert.ok((await page.getByTestId('drop-line').count()) > 0, '끌 때 놓일 자리 선이 보여야 해요');
      await page.mouse.up();
      await waitNote(/넣었어요|넣지 못했어요|안에 놓아야/);
      log(`첫 화면 (끌어 놓기): ${await panelNote()}`);
      assert.match(await panelNote(), /넣었어요/);
    }
    // 4) 레거시 부품(예전 블록 모양): 접힌 종류는 그림을 받지 않고, 펼치면 그림이 나온다 (지연 로딩)
    assert.equal(await page.locator('[aria-label="기본 요소 부품"] img').count(), 0, '접힌 종류는 그림을 받지 않아야 해요');
    const legacy = library.items.find((i) => i.source === 'legacy' && i.kind === 'basic');
    const legacyFile = JSON.parse(await readFile(path.join(WEB, 'public/builder', legacy.part), 'utf8'));
    const firstText = (n) => {
      if (!n) return null;
      if (n.k === 'text' && n.text && n.text.trim()) return n.text;
      for (const k of n.kids ?? []) { const t = firstText(k); if (t) return t; }
      return null;
    };
    const needle = firstText(legacyFile.sections[legacy.partIndex].root);
    assert.ok(needle, '레거시 부품에 글이 있어야 해요');
    await expand('기본 요소');
    assert.ok((await page.locator('[aria-label="기본 요소 부품"] img').count()) > 0, '펼치면 그림이 나와야 해요');
    await put('기본 요소', '맨 아래에');
    log(`레거시 부품 ${legacy.id} 글: ${needle}`);
    await page.evaluate(() => document.querySelector('iframe').contentWindow.figcraft.execute('view.zoomToFit').catch(() => {}));
    await sleep(2000);
    await page.screenshot({ path: path.join(SHOTS, `editor3-inserted-${DESIGN}-1440.png`) });

    await page.fill('input[aria-label="주소 이름"]', `${SLUG}${DESIGN}`);
    await page.getByRole('button', { name: '올리기' }).click();
    // 상태 글은 두 개(저장 상태·올리기 상태)가 같은 자리에 있을 수 있어 마지막 것(올리기 상태)을 본다
    const noteText = () => page.locator('header [role="status"]').last().textContent();
    // 주소가 나오거나 실패 문장이 나올 때까지 기다린다 (실패하면 바로 멈춘다)
    await page.waitForFunction(() => {
      if (document.querySelector('header a[href^="http"]')) return true;
      const last = [...document.querySelectorAll('header [role="status"]')].pop();
      return /못했|문제/.test(last?.textContent ?? '');
    }, null, { timeout: 120000 });
    if (!(await page.locator('header a[href^="http"]').count())) {
      log(`올리기 실패: ${await noteText()}`);
      if (errors.length) log(`브라우저 오류: ${errors.join(' | ')}`);
      throw new Error('올리기 실패');
    }
    const link = await page.getAttribute('header a[href^="http"]', 'href');
    log(`주소: ${link}`);
    await page.screenshot({ path: path.join(SHOTS, `editor3-published-${DESIGN}-1440.png`) });

    await writeFile(path.join(SHOTS, `published-${DESIGN}.html`), await page.evaluate(async (u) => (await fetch(u)).text(), link).catch(async () => {
      const t = await ctx.newPage();
      await t.goto(link);
      const h = await t.content();
      await t.close();
      return h;
    }));
    const original = await renderOriginal(path.join(dataDir, `orig-${DESIGN}`), DESIGN);
    const result = {};
    for (const [name, url] of [['orig', original], ['pub', link]]) {
      for (const width of [1440, 390]) {
        const c = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 500, deviceScaleFactor: 1 });
        const p = await c.newPage();
        await p.goto(url, { waitUntil: 'load' });
        // 늦게 읽는 사진까지 받는다
        for (let y = 0; y < 12000; y += 700) { await p.evaluate((v) => window.scrollTo(0, v), y); await sleep(60); }
        await p.evaluate(() => window.scrollTo(0, 0));
        await sleep(800);
        result[`${name}${width}`] = await measure(p);
        if (name === 'pub' && (width === 390 || measure.overflowLog !== false)) {
          const wide = await p.evaluate(() => [...document.querySelectorAll('body *')]
            .filter((e) => e.getBoundingClientRect().right > 391)
            .slice(0, 12)
            .map((e) => `${e.tagName} ${Math.round(e.getBoundingClientRect().width)} ${e.getAttribute('class')} ${e.getAttribute('style') ?? ''} ${e.textContent.slice(0, 20)}`));
          if (wide.length) log(`넘치는 요소:\n${wide.join('\n')}`);
        }
        await p.screenshot({ path: path.join(SHOTS, `${name === 'orig' ? 'original' : 'published'}-${DESIGN}-${width}.png`), fullPage: true });
        await c.close();
      }
    }
    for (const [k, v] of Object.entries(result)) {
      const { text, ...rest } = v;
      log(`${k} ${JSON.stringify(rest)}`);
    }
    // 레거시 부품의 글이 올린 페이지에 나와야 한다 (글 사이 공백은 무시)
    assert.ok(result['pub1440'].text.includes(needle.replace(/\s+/g, '')), '올리기 HTML 에 레거시 부품 글이 없어요');
    log('올리기 HTML 에 레거시 부품 글 확인');
    await writeFile(path.join(SHOTS, `result-${DESIGN}.json`), JSON.stringify(Object.fromEntries(Object.entries(result).map(([k, v]) => { const { text, ...r } = v; return [k, r]; })), null, 1));
    await writeFile(path.join(SHOTS, `texts-${DESIGN}.json`), JSON.stringify(Object.fromEntries(Object.entries(result).map(([k, v]) => [k, v.text])), null, 1));
    if (errors.length) log(`페이지 오류: ${errors.join(' | ')}`);
    await page.close();
  }
  log('끝');
} finally {
  if (browser) await browser.close().catch(() => {});
  try { process.kill(-next.pid, 'SIGTERM'); } catch { /* 이미 종료 */ }
  await rm(dataDir, { recursive: true, force: true }).catch(() => {});
}
