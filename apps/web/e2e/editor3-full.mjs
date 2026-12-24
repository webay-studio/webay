// /editor3 끝에서 끝까지 시험: 템플릿 바꾸기 → 부품 넣기 → 올리기 → 사용자 주소에서 열기.
// 화면 크기마다(VIEWS, 기본 1440·1280) /editor3 를 새로 열고 전후 캡처를 SHOTS 에 남긴다.
// 1440 에서는 원본 디자인과도 비교(390·1440)한다.
// 셀렉터: data-testid 를 먼저 찾고 없으면 지금 화면의 aria-label 로 찾는다 (testid 목록: docs/editor3-testids.md).
// 준비: apps/web/scripts/fetch-figcraft.sh 로 figcraft 빌드를 가져오고, pnpm install 을 해 둔다.
// 실행(개발서버에서): SHOTS_DIR=<캡처 폴더> node e2e/editor3-full.mjs
//   옵션: DESIGN=c18 (쉼표로 여럿), VIEWS=1440,1280, CHROME_PATH=<크롬 경로>
// Supabase 환경 변수는 자식 프로세스에서 지운다 (가짜 로그인·파일 저장소로만 돈다).
// 결과: <SHOTS>/result-<디자인>-<화면>.json, 캡처: editor3-{before,after,published,original,inserted}-…png
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, openSync, writeFileSync } from 'node:fs';
import { mkdtemp, rm, readFile, writeFile, mkdir, readdir, copyFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { renderSite } from '../../../packages/site-builder/src/render.js';
import { DESIGN_FILES, applyDesign } from '../../../packages/site-builder/editor/designs.js';
import { showPhone } from './lib/editor-kit.mjs';

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.resolve(WEB, '../../packages/site-builder');
const SHOTS = path.resolve(process.env.SHOTS_DIR ?? path.join(WEB, '../../shots/t294'));
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const NO_INSERT = process.env.NO_INSERT === '1';
const DESIGNS = (process.env.DESIGN ?? 'c18').split(',').map((d) => d.trim()).filter(Boolean);
const VIEWS = (process.env.VIEWS ?? '1440,1280').split(',').map((v) => Number(v.trim())).filter(Boolean);
const LIBRARY_MIN = 1000; // 부품 목록은 1,000개를 넘는다 (넘치는 목록에서도 넣고 올릴 수 있어야 한다)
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
// 운영 연결 값은 모두 비운다 (Supabase·Vercel·Blob)
for (const k of Object.keys(env)) {
  if (/^(NEXT_PUBLIC_)?SUPABASE_/.test(k) || /^VERCEL/.test(k) || k === 'BLOB_READ_WRITE_TOKEN' || k === 'STORE_BLOB_URL') delete env[k];
}
env.STORE = 'file';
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
  // 셀렉터: 새 화면의 testid 를 먼저 쓰고, 없으면 지금 화면의 aria-label 로 찾는다 (.or 로 이어 붙인다)
  const T = (id) => `[data-testid="${id}"]`;
  for (const DESIGN of DESIGNS) {
    for (const WIDTH of VIEWS) {
      log(`== ${DESIGN} @${WIDTH}`);
      const ctx = await browser.newContext({ viewport: { width: WIDTH, height: WIDTH >= 1440 ? 900 : 800 } });
      // 자동 저장이 계정별이므로 디자인·화면마다 새 계정(새 주소)으로 시험한다
      assert.equal((await ctx.request.get(`${BASE}/api/auth/fake-login?user=trial${DESIGN}${WIDTH}`)).status(), 200);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
      await page.goto(`${BASE}/my`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => document.querySelector('iframe')?.contentWindow?.figcraft, null, { timeout: 120000 });
      await sleep(3000);

      const index = JSON.parse(await readFile(path.join(WEB, 'public/builder/parts/index.json'), 'utf8'));
      const library = JSON.parse(await readFile(path.join(WEB, 'public/builder/parts/library.json'), 'utf8'));
      assert.ok(library.items.length > LIBRARY_MIN, `부품 목록이 ${LIBRARY_MIN}개를 넘어야 해요 (지금 ${library.items.length})`);
      const at = index.findIndex((d) => d.id === DESIGN);
      assert.ok(at >= 0, `디자인 ${DESIGN} 이 목록에 없어요`);
      const other = at === 0 ? 1 : 0;
      const draftStatus = () => page.locator(`${T('editor3-draft-status')}, header [role="status"]`).first();
      const panelNote = () => page.locator(`${T('editor3-panel-note')}, ${T('panel-note')}`).first().textContent();
      const shot = (name) => page.screenshot({ path: path.join(SHOTS, `${name}-${DESIGN}-${WIDTH}.png`) });
      // 옆 휴대폰 미리보기 (컴퓨터 편집 화면과 나란히 떠 있고, 편집하면 따라 바뀐다)
      const phoneFrame = page.locator(T('editor3-phone-frame'));
      const phoneText = () => page.frameLocator(T('editor3-phone-frame')).locator('body').innerText().catch(() => '');
      const squash = (t) => t.replace(/\s+/g, '');
      const waitPhone = async (ok, what) => {
        const deadline = Date.now() + 90000;
        let text = '';
        while (Date.now() < deadline) {
          text = await phoneText();
          if (ok(squash(text))) return text;
          await sleep(800);
        }
        assert.fail(`${what}: 휴대폰 화면이 안 바뀌었어요 (지금 글: ${squash(text).slice(0, 80)})`);
      };
      // 가로 맞춤: 페이지 틀(1440)이 편집 영역 폭에 맞게 확대되어 있어야 한다 (잘리지 않는다)
      const checkFit = async (what) => {
        await sleep(900);
        const v = await page.evaluate(() => document.querySelector('iframe[title="figcraft 편집기"]').contentWindow.figcraft.execute('view.get'));
        const want = (v.vw - 32) / 1440;
        assert.ok(Math.abs(v.zoom - want) < 0.02, `${what}: 틀이 편집 영역 폭에 맞아야 해요 (확대 ${v.zoom.toFixed(3)}, 맞출 값 ${want.toFixed(3)}, 편집 폭 ${v.vw})`);
      };
      const checkSideBySide = async (what) => {
        await phoneFrame.waitFor({ timeout: 120000 });
        const canvasBox = await page.locator(T('editor3-canvas')).boundingBox();
        const phoneBox = await phoneFrame.boundingBox();
        assert.ok(canvasBox && phoneBox, `${what}: 컴퓨터·휴대폰 화면이 둘 다 보여야 해요`);
        assert.ok(canvasBox.x + canvasBox.width <= phoneBox.x + 1, `${what}: 휴대폰 화면은 컴퓨터 화면 오른쪽에 있어야 해요`);
        assert.ok(Math.abs(phoneBox.width - 390) < 2, `${what}: 휴대폰 화면은 390 폭이어야 해요 (지금 ${phoneBox.width})`);
        assert.ok(canvasBox.width > 500, `${what}: 컴퓨터 화면이 충분히 넓어야 해요 (지금 ${canvasBox.width})`);
      };

      // 템플릿 카드: testid 우선, 없으면 지금 화면의 목록 순서로
      // 디자인 id 로만 찾는다 (두 후보를 .or 로 합치면 strict mode 에서 깨진다 — T-304 A묶음 시험 중 확인)
      const templateCard = (i, id) => page.locator(`${T('editor3-template-card')}[data-design="${id}"]`).first();
      // 부품 카드: 종류(kind)와 글로 찾는다. 검색 칸이 있으면 먼저 검색한다.
      const partCard = (kind, label) => page.locator(`${T('editor3-part-card')}[data-kind="${kind}"]`, { hasText: label })
        .or(page.locator(`[aria-label="${kind} 부품"] button`, { hasText: label }));
      // 검색 칸은 비워 둬서 목록을 다 보이게 한다 (word 는 카드의 단추 글이라 부품 이름 검색어가 아니다: '맨 위에' 등으로 찾지 않는다)
      const searchParts = async () => {
        const tidBox = page.locator(T('editor3-parts-search')).first();
        if (await tidBox.count()) {
          if (await tidBox.inputValue()) await tidBox.fill('');
          return;
        }
        const legacy = page.locator('input[aria-label="부품 검색"]').first();
        if ((await legacy.count()) && (await legacy.inputValue())) await legacy.fill('');
      };
      const waitNote = async (re) => {
        await sleep(400);
        await page.waitForFunction((src) => {
          const busy = [...document.querySelectorAll('aside button, [data-testid="editor3-parts-panel"] button')].some((b) => b.disabled);
          const t = [...document.querySelectorAll('[data-testid="editor3-panel-note"], [data-testid="panel-note"]')].map((n) => n.textContent).join(' ');
          return !busy && new RegExp(src).test(t);
        }, re.source, { timeout: 120000 });
      };

      await showPhone(page); // 휴대폰 칸은 처음에 꺼져 있다
      await sleep(900);
      await checkSideBySide('처음');
      await shot('editor3-before');
      const phoneBefore = squash(await phoneText());

      // 1) 템플릿: 누르면 확인을 받는다. 취소하면 아무것도 바뀌지 않는다.
      let answer = false;
      const dialogs = [];
      page.on('dialog', (d) => {
        dialogs.push(d.message());
        if (answer) d.accept(); else d.dismiss();
      });
      await templateCard(other, index[other].id).click();
      await sleep(1500);
      assert.equal(dialogs.length, 1, '확인 창이 한 번 떠야 해요');
      assert.equal(await panelNote(), '', '취소하면 바뀌지 않아야 해요');
      assert.equal(await page.locator('[aria-label="섹션 고르기"]').count(), 0, '템플릿을 눌러도 섹션 상세 화면은 없어야 해요');
      // 2) 확인하면 페이지 전체가 그 디자인 섹션 조립본으로 바뀐다
      answer = true;
      await templateCard(at, DESIGN).click();
      await waitNote(/바꿨어요|못했어요/);
      log(`템플릿 ${DESIGN} @${WIDTH}: ${await panelNote()}`);
      assert.match(await panelNote(), /바꿨어요/);
      await sleep(2000);
      await shot('editor3-template');
      // 2-c) 컴퓨터에서 템플릿을 바꾸면 옆 휴대폰 화면도 바뀐다 (빈 화면과 다른 내용이 떠야 한다)
      await waitPhone((t) => t.length > 0 && t !== phoneBefore, '템플릿 바꾼 뒤');
      await checkSideBySide('템플릿 바꾼 뒤');
      await checkFit('템플릿 바꾼 뒤');

      // 2-b) 미리보기 창: 컴퓨터·휴대폰 크기 (서버에 올리지 않는다). 휴대폰은 data-mode=phone 이어야 하고, Esc 로 닫힌다
      await page.getByRole('button', { name: '미리보기' }).click();
      await page.locator('[data-testid="editor3-preview"] iframe').waitFor({ timeout: 120000 });
      await sleep(1500);
      await shot('editor3-preview-computer');
      await page.getByRole('group', { name: '미리보기 크기' }).getByRole('button', { name: '휴대폰' }).click();
      await sleep(800);
      assert.equal(await page.locator('[data-testid="editor3-preview"] iframe').getAttribute('data-mode'), 'phone');
      await shot('editor3-preview-phone');
      await page.keyboard.press('Escape');
      await page.locator('[data-testid="editor3-preview"]').waitFor({ state: 'detached', timeout: 5000 });

      // 공용: NO_INSERT=1 이면 부품 넣기 시험(머리글·바닥글·끌어 놓기·레거시 글)을 건너뛰어, 디자인 검토 캡처에 시험용 부품이 섞이지 않게 한다.
      let needle = '';
      if (!NO_INSERT) {
      // 3) 부품 탭: 위·사이·아래에 넣는다 (종류별로 펼쳐서 고른다)
      const tab = page.getByRole('tab', { name: '부품' });
      if (await tab.count()) await tab.click();
      const expand = async (kind) => {
        const head = page.locator(`[aria-label="${kind} 부품"] button[aria-expanded]`).first();
        // 탭을 막 바꾼 직후에는 목록이 아직 없을 수 있어 기다린다 (없어도 넘어간다: 새 UI는 펼침이 없다)
        await head.waitFor({ state: 'attached', timeout: 15000 }).catch(() => {});
        if ((await head.count()) && (await head.getAttribute('aria-expanded')) !== 'true') await head.click();
      };
      const put = async (kind, label) => {
        await expand(kind);
        await searchParts();
        await partCard(kind, label).first().click();
        await waitNote(/넣었어요|넣지 못했어요/);
        log(`${kind} ${label} @${WIDTH}: ${await panelNote()}`);
        assert.match(await panelNote(), /넣었어요/);
      };
      await put('머리글', '맨 위에');
      await put('바닥글', '맨 아래에');
      // 사이: 첫 화면 부품을 편집 화면 가운데로 끌어 놓는다
      {
        await expand('첫 화면');
        await searchParts('');
        const card = page.locator(`${T('editor3-part-card')}[data-kind="첫 화면"]`).first()
          .or(page.locator('[aria-label="첫 화면 부품"] div[title^="끌어서"]').first());
        // 카드 그림은 보일 때 받는다. 받기 전 카드는 높이가 거의 없어, 사람처럼 그림이 뜬 뒤에 잡는다
        await card.scrollIntoViewIfNeeded();
        let from = await card.boundingBox();
        for (let i = 0; i < 100 && from.height < 60; i++) { await sleep(100); from = await card.boundingBox(); }
        assert.ok(from.height >= 60, '부품 카드 그림이 보여야 해요');
        const frame = await page.locator('iframe[title="figcraft 편집기"]').boundingBox();
        await page.mouse.move(from.x + from.width / 2, from.y + 30);
        await page.mouse.down();
        const [cx, cy] = [frame.x + frame.width / 2, frame.y + frame.height / 2];
        await page.mouse.move(cx, cy, { steps: 12 });
        // 자리 선은 편집 화면 자리를 읽은 뒤의 첫 움직임에 나온다. 사람 손처럼 조금씩 움직이며 기다린다
        const line = page.locator(`${T('editor3-drop-line')}, ${T('drop-line')}`);
        for (let i = 0; i < 30 && !(await line.count()); i++) { await sleep(100); await page.mouse.move(cx, cy + (i % 2) * 2); }
        assert.ok((await line.count()) > 0, '끌 때 놓일 자리 선이 보여야 해요');
        await page.mouse.up();
        await waitNote(/넣었어요|넣지 못했어요|안에 놓아요|안에 놓아야/);
        log(`첫 화면 (끌어 놓기) @${WIDTH}: ${await panelNote()}`);
        assert.match(await panelNote(), /넣었어요/);
      }
      // 4) 레거시 부품(예전 블록 모양): 접힌 종류는 그림을 받지 않고, 펼치면 그림이 나온다 (지연 로딩)
      const legacy = library.items.find((i) => i.source === 'legacy' && i.kind === 'basic');
      const legacyFile = JSON.parse(await readFile(path.join(WEB, 'public/builder', legacy.part), 'utf8'));
      const firstText = (n) => {
        if (!n) return null;
        if (n.k === 'text' && n.text && n.text.trim()) return n.text;
        for (const k of n.kids ?? []) { const t = firstText(k); if (t) return t; }
        return null;
      };
      needle = firstText(legacyFile.sections[legacy.partIndex].root);
      assert.ok(needle, '레거시 부품에 글이 있어야 해요');
      assert.equal(await page.locator('[aria-label="기본 요소 부품"] img').count(), 0, '접힌 종류는 그림을 받지 않아야 해요');
      await expand('기본 요소');
      assert.ok((await page.locator('[aria-label="기본 요소 부품"] img').count()) > 0, '펼치면 그림이 나와야 해요');
      await put('기본 요소', '맨 아래에');
      // 부품 넣기(컴퓨터 쪽 편집)도 휴대폰 화면에 나와야 한다
      await waitPhone((t) => t.includes(squash(needle)), '부품 넣은 뒤');
      await checkFit('부품 넣은 뒤');
      log(`레거시 부품 ${legacy.id} 글: ${needle}`);
      await page.evaluate(() => document.querySelector('iframe').contentWindow.figcraft.execute('view.zoomToFit').catch(() => {}));
      await sleep(2000);
      await shot('editor3-inserted');

      }
      // 5) 공개하기: 창에서 주소 이름을 넣고 누른다. 실패 이유는 창 안에 보인다.
      await page.locator(T('editor3-upload')).click();
      await page.locator(T('editor3-slug')).fill(`${SLUG}${DESIGN}${WIDTH}`);
      await page.locator(`${T('publish-submit')}:not([disabled])`).click();
      await page.locator(`${T('publish-link')}, .service-error`).first().waitFor({ timeout: 120000 });
      if (!(await page.locator(T('publish-link')).count())) {
        log(`공개 실패: ${await page.locator('.service-error').textContent()}`);
        if (errors.length) log(`브라우저 오류: ${errors.join(' | ')}`);
        throw new Error('공개 실패');
      }
      const link = await page.getAttribute(T('publish-link'), 'href');
      log(`주소 @${WIDTH}: ${link}`);
      await page.locator('.service-icon-btn[aria-label="닫기"]').click();
      // 저장 상태는 정상이어야 한다 (저장 실패·새로고침 문구 없음)
      await sleep(4000);
      const status = await draftStatus().textContent();
      log(`저장 상태 @${WIDTH}: ${status}`);
      assert.doesNotMatch(status, /저장 실패|새로고침/, '저장 상태에 실패 문구가 나오면 안 돼요');
      await shot('editor3-after');
      await shot('editor3-uploaded');

      // 올린 페이지가 실제로 열리는지 확인 (HTML 을 받아 레거시 부품 글을 찾는다)
      // 올린 주소는 브라우저로 연다 (*.localhost 주소는 Node 요청으로 풀리지 않을 수 있다)
      const pubPage = await ctx.newPage();
      const pubRes = await pubPage.goto(link, { waitUntil: 'load' });
      assert.ok(pubRes && pubRes.status() === 200, '올린 주소가 열려야 해요');
      const pubHtml = await pubPage.content();
      // 올린 페이지 전체를 그림으로 남긴다 (HTML만 저장하면 사진 파일이 빠져 깨져 보임)
      await pubPage.screenshot({ path: path.join(SHOTS, `published-shot-${DESIGN}-${WIDTH}.png`), fullPage: true });
      await pubPage.close();
      writeFileSync(path.join(SHOTS, `published-${DESIGN}-${WIDTH}.html`), pubHtml);
      if (!NO_INSERT) assert.ok(pubHtml.replace(/\s+/g, '').includes(needle.replace(/\s+/g, '')), '올리기 HTML 에 레거시 부품 글이 없어요');
      log(`올리기 HTML 에 레거시 부품 글 확인 @${WIDTH}`);

      // 원본 비교는 1440 에서만 (시간이 오래 걸린다)
      if (WIDTH === 1440) {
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
            if (name === 'pub' && width === 390) {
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
        await writeFile(path.join(SHOTS, `result-${DESIGN}-${WIDTH}.json`), JSON.stringify(Object.fromEntries(Object.entries(result).map(([k, v]) => { const { text, ...r } = v; return [k, r]; })), null, 1));
      }
      await writeFile(path.join(SHOTS, `result-${DESIGN}-${WIDTH}-summary.json`), JSON.stringify({ design: DESIGN, width: WIDTH, link, draftStatus: status, library: library.items.length, errors }, null, 1));
      if (errors.length) log(`페이지 오류 @${WIDTH}: ${errors.join(' | ')}`);
      await ctx.close();
    }
  }
  log('끝');
} finally {
  if (browser) await browser.close().catch(() => {});
  try { process.kill(-next.pid, 'SIGTERM'); } catch { /* 이미 종료 */ }
  await rm(dataDir, { recursive: true, force: true }).catch(() => {});
}
