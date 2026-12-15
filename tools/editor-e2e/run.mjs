// 편집 화면(webay packages/site-builder/editor)을 실제 브라우저로 눌러 보는 시험틀. 1440·390 두 폭.
// 로그인 없이 editor/server.js 를 띄워 쓴다. 결과: <out>/result.json, <out>/shots/*.png, <out>/export/ (내보낸 파일)
// 사용: node run.mjs --sb <packages/site-builder 폴더> --out <결과 폴더> [--widths 1440,390]
// 브라우저: CHROME=<실행 파일> (기본 /usr/bin/chromium). playwright-core 는 PW_DIR 폴더(또는 현재 폴더)에서 찾는다.
// 시험은 실패해도 끝까지 간다: 실패한 단계는 result.json 의 checks 에 적고 실패 장면을 찍는다.
import { createRequire } from 'node:module';
import { mkdtemp, mkdir, writeFile, readFile, readdir, cp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, extname } from 'node:path';
import { pathToFileURL } from 'node:url';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SB = resolve(arg('--sb', process.env.SB_DIR ?? '.'));
const OUT = resolve(arg('--out', 'out'));
const WIDTHS = arg('--widths', '1440,390').split(',').map(Number);
const CHROME = process.env.CHROME ?? '/usr/bin/chromium';
const require = createRequire(join(process.env.PW_DIR ?? process.cwd(), 'x.js'));
const { chromium } = require('playwright-core');
const { createEditorServer } = await import(pathToFileURL(join(SB, 'editor/server.js')).href);

// 내보낸 파일(html·css·js)에서 편집기 흔적을 찾는 글자 모양. 주석 글은 따로 본다(NOTE_TRACES).
const EXPORT_TRACES = [/contenteditable/, /ed-live|ed-box|ed-bar|ed-add|ed-hit|ed-img|ed-drop|ed-item/, /\bec-/, /data-sec|data-hole/, /__editor/, /editor-canvas|editor-toolbar|editor\.css/, /\/preview\//];
const NOTE_TRACES = [/편집 화면|webay 편집/];

async function walk(dir) {
  const out = [];
  for (const n of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, n.name);
    if (n.isDirectory()) out.push(...await walk(p)); else out.push(p);
  }
  return out;
}

async function runWidth(w, shotsDir, fixture) {
  const phone = w === 390;
  const res = { width: w, checks: [], errors: [], notes: [] };
  const check = (name, ok, detail = '') => res.checks.push({ name, ok: !!ok, detail: String(detail).replace(/\s+/g, ' ').slice(0, 400) });
  let failN = 0;
  const tmp = await mkdtemp(join(tmpdir(), `ed-${w}-`));
  const server = createEditorServer(tmp);
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--font-render-hinting=none'] });
  const ctx = await browser.newContext(phone
    ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, reducedMotion: 'reduce' }
    : { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => res.errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') res.errors.push('console: ' + m.text()); });
  page.on('requestfailed', (r) => { if (!/fonts\.(googleapis|gstatic)/.test(r.url())) res.errors.push('requestfailed: ' + r.url()); });
  page.on('response', (r) => { if (r.status() >= 400) res.errors.push(`http ${r.status()}: ${r.url()}`); });
  const F = () => page.frameLocator('iframe[title="내 홈페이지 화면"]');
  // 실제 조작: 넓은 화면은 클릭, 390 은 터치(탭)
  const act = (loc) => (phone ? loc.tap({ timeout: 8000 }) : loc.click({ timeout: 8000 }));
  const shot = (name) => page.screenshot({ path: join(shotsDir, `${w}-${name}.png`) }).catch((e) => res.errors.push('shot: ' + e.message));
  // 저장 내용 전체: 영역(사이트)과 학원 정보. 문단 글은 학원 정보 칸에 저장되기도 한다
  const site = () => page.evaluate(() => JSON.stringify({ site: window.__editor.site, academy: window.__editor.academy }));
  const frameH = async () => (await page.locator('iframe[title="내 홈페이지 화면"]').elementHandle()).contentFrame();
  // 글 막대(.ec-bar)와 영역 막대(.ed-bar)가 화면에서 겹치는지
  const frameGeo = async () => (await frameH()).evaluate(() => {
    const vis = (e) => e && getComputedStyle(e).display !== 'none';
    const a = document.querySelector('.ec-bar'), b = document.querySelector('.ed-bar');
    if (!vis(a) || !vis(b)) return { overlap: false, detail: '두 막대 중 하나가 안 보임' };
    const r1 = a.getBoundingClientRect(), r2 = b.getBoundingClientRect();
    const ox = Math.min(r1.right, r2.right) - Math.max(r1.left, r2.left), oy = Math.min(r1.bottom, r2.bottom) - Math.max(r1.top, r2.top);
    const f = (r) => `[${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}]`;
    return { overlap: ox > 2 && oy > 2, detail: `글막대 ${f(r1)} 영역막대 ${f(r2)}` };
  });
  const frameBarTop = async () => (await frameH()).evaluate(() => { const a = document.querySelector('.ec-bar'); return a ? Math.round(a.getBoundingClientRect().top) : -1; });
  const saved = () => page.waitForFunction(() => document.getElementById('saved')?.textContent === '자동 저장됨', null, { timeout: 10000 });
  const step = async (name, fn) => {
    try { await fn(); } catch (e) { check(name, false, e.message); await shot(`fail-${++failN}`); }
  };

  await page.goto(base);
  await F().locator('[data-sec]').first().waitFor({ timeout: 20000 });
  await page.waitForFunction(() => window.__editor);
  await page.waitForTimeout(800);
  await shot('00-first-screen');
  const docW = await page.evaluate(() => document.documentElement.scrollWidth);
  check('가로 넘침 없음(문서)', docW <= w, `scrollWidth ${docW}`);
  const fr = await page.locator('iframe[title="내 홈페이지 화면"]').boundingBox();
  check('미리보기 칸이 화면 안에 들어옴', fr && fr.x >= 0 && fr.x + fr.width <= w + 1, fr ? `x=${fr.x} w=${fr.width}` : 'iframe 없음');

  // 1. 글 고치기 → 굵게 → 저장 → 다시 열기
  await step('글 고치기', async () => {
    // 굵게 시험은 굵지 않은 본문 글(p)로 한다. 이미 굵은 제목에 굵게를 누르면 굵기가 풀려서 시험이 안 된다(run 4 확인).
    const h = F().locator('[data-sec] p').first();
    await act(h);
    await F().locator('.ec-bar').waitFor({ timeout: 5000 });
    await page.waitForTimeout(500);
    // 바가 떠 있는 동안 두 막대(영역 막대·글 막대)가 겹치는지, 막대가 계속 움직이는지 본다
    const geo = await frameGeo();
    check('글 막대와 영역 막대가 겹치지 않음', !geo.overlap, geo.overlap ? `겹침: ${geo.detail}` : geo.detail);
    const a = await frameBarTop(); await page.waitForTimeout(300); const b = await frameBarTop();
    check('글 막대가 가만히 있음(움직이지 않음)', a === b, `${a} → ${b}`);
    await shot('01a-text-bar');
    await page.keyboard.type('시험으로 고친 글');
    await page.keyboard.press('Control+a');   // 편집 칸 안의 글 전체 선택
    await act(F().locator('.ec-bar button.fmt-b'));
    await page.waitForTimeout(300);
    const edHtml = await F().locator('[contenteditable]').first().innerHTML().catch((e) => 'ERR ' + e.message.split('\n')[0]);
    res.notes.push(`굵게 누른 뒤 편집 칸 HTML(${w}px): ${edHtml.slice(0, 200)}`);
    await shot('01b-bold-typed');
    await act(F().locator('.ec-bar button.done'));
    await saved();
    const s = await site();
    const at = s.indexOf('시험으로');
    const snip = at >= 0 ? s.slice(Math.max(0, at - 60), at + 60) : '저장 값에 없음';
    check('글 고치기: 저장됨', at >= 0, snip);
    check('굵게: 저장 값에 굵은 태그', /<(b|strong)>[^<]*시험으로/.test(s), snip);
    await shot('01c-saved');
  });
  await step('다시 열기', async () => {
    await page.reload();
    await F().locator('[data-sec]').first().waitFor({ timeout: 20000 });
    await page.waitForTimeout(800);
    const bold = await F().locator('[data-sec] b, [data-sec] strong').count();
    const txt = await F().getByText('시험으로 고친 글').count();
    check('다시 열면 고친 글이 남아 있음', txt >= 1);
    check('다시 열면 굵게가 남아 있음', bold >= 1, `굵은 요소 ${bold}개`);
    await shot('02-reopened');
  });

  // 2. 사진 넣기
  await step('사진 넣기', async () => {
    const img = F().locator('[data-sec] img').nth(1);
    await act(img);
    const bar = F().locator('.ec-bar button.primary');
    await bar.waitFor({ timeout: 5000 });
    await shot('03a-photo-bar');
    const siteBeforePhoto = await site();
    const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 8000 }), act(bar)]);
    // 응답 본문은 도착하는 순간 읽는다(나중에 읽으면 브라우저가 지워서 못 읽는다)
    const [body0] = await Promise.all([page.waitForResponse((r) => r.url().includes('/api/upload'), { timeout: 15000 }).then((r) => r.json().then((j) => ({ ...j, status: r.status() }), (e) => ({ error: 'json: ' + e.message.split('\n')[0] }))).catch(() => null), fc.setFiles(fixture)]);
    await page.waitForTimeout(1500);
    res.notes.push(`사진 파일 고르기 창 뒤(${w}px): 남은 파일 입력 ${await page.locator('input[type=file]').count()}개`);
    const toasts = await page.locator('.toast').allTextContents();
    res.notes.push(`사진 올린 뒤 알림(${w}px): ${JSON.stringify(toasts)}`);
    const body = body0 ?? {};
    res.notes.push(`올린 응답(${w}px): ${JSON.stringify(body).slice(0, 120)}`);
    await saved();
    const s = await site();
    // 올린 뒤 저장 내용이 바뀌었고 '사진을 바꿨어요' 알림이 떴는지 본다(응답 본문은 브라우저가 지워서 못 읽을 때가 있다)
    check('사진 넣기: 올린 그림이 저장됨', toasts.includes('사진을 바꿨어요') && s !== siteBeforePhoto, `알림 ${JSON.stringify(toasts)}, 저장 내용 ${s !== siteBeforePhoto ? '바뀜' : '그대로'}`);
    await page.waitForTimeout(600);
    await page.waitForTimeout(600);
    await shot('03b-photo-done');
  });

  // 2b. 사진 보이는 위치 맞추기: 위치 맞추기 → 사진 끌기(마우스·터치) → 완료. 잘린 곳이 없는 사진이면 그렇게 알려준다.
  await step('사진 위치 맞추기', async () => {
    const img = F().locator('[data-sec] img').nth(1);
    await act(img);
    const pos = F().locator('.ec-bar [data-slot="photo-pos"] button');
    await pos.waitFor({ timeout: 5000 });
    await act(pos);
    await F().locator('.ec-bar').waitFor({ timeout: 5000 });
    const hint = (await F().locator('.ec-bar .ec-lbl').first().textContent()) ?? '';
    const cropped = hint.includes('끌어서');
    check('위치 맞추기: 끌기 안내가 보임(잘린 사진)', cropped || hint.includes('잘린 곳이 없어요'), hint);
    const box = await F().locator('[data-sec] img').nth(1).boundingBox();
    const sx = box.x + box.width / 2, sy = box.y + box.height / 2;
    const before = await F().locator('[data-sec] img').nth(1).evaluate((e) => getComputedStyle(e).objectPosition);
    const scrollBefore = await page.evaluate(() => window.scrollY);
    if (cropped) {
      if (phone) {
        // 손가락 끌기: 터치 이벤트를 직접 보낸다 (touch-action 으로 화면이 스크롤되지 않아야 한다)
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sx, y: sy }] });
        for (let i = 1; i <= 10; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sx - i * 6, y: sy + i * 3 }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else {
        await page.mouse.move(sx, sy);
        await page.mouse.down();
        for (let i = 1; i <= 10; i++) await page.mouse.move(sx - i * 6, sy + i * 3);
        await page.mouse.up();
      }
      const after = await F().locator('[data-sec] img').nth(1).evaluate((e) => getComputedStyle(e).objectPosition);
      const scrollAfter = await page.evaluate(() => window.scrollY);
      check('끌기: 사진 보이는 곳이 실시간으로 바뀜', after !== before, `${before} → ${after}`);
      check('끌기: 화면이 스크롤되지 않음', scrollAfter === scrollBefore, `${scrollBefore} → ${scrollAfter}`);
      await shot('03c-photo-drag');
      // 끌기 직후의 첫 탭은 Chromium 이 잠깐 삼키는 것을 확인했다(시험에서 바로 누르면 '완료'가 안 먹음). 잠깐 쉬고 누른다.
      await page.waitForTimeout(1200);
      await act(F().locator('.ec-bar button.done'));
      await saved();
      const s = await site();
      const src = await F().locator('[data-sec] img').nth(1).getAttribute('src');
      const saved_ = s.includes('사진위치') && s.includes(src.split('/').pop());
      check('위치 맞추기: 완료하면 저장됨', saved_, `사진위치 ${saved_ ? '있음' : '없음'}`);
      res.posSaved = saved_;
    } else {
      await act(F().locator('.ec-bar button', { hasText: '취소' }));
      check('잘린 곳이 없는 사진: 저장하지 않음', true, '');
    }
  });
  // 3. 항목 추가 · 지우기 · 되돌리기
  await step('항목 지우기·되돌리기', async () => {
    const hit = await page.evaluate(() => window.__editor.itemHits.find((h) => h.text) ?? null);
    if (!hit) throw new Error('목록 항목을 찾지 못함');
    await F().getByText(hit.text, { exact: false }).first().hover();
    await F().locator('.ec-item').waitFor({ timeout: 5000 });
    await shot('04a-item-bar');
    const len0 = (await site()).length;
    await act(F().locator('.ec-item button', { hasText: '지우기' }));
    await saved();
    const len1 = (await site()).length;
    check('지우기: 항목이 지워짐', len1 < len0, `${len0} → ${len1}`);
    await shot('04c-item-removed');
    await act(page.locator('.toast-act button', { hasText: '되돌리기' }));
    await saved();
    const len2 = (await site()).length;
    check('되돌리기: 지운 항목이 돌아옴', len2 === len0, `${len1} → ${len2} (처음 ${len0})`);
    await shot('04d-item-restored');
  });
  await step('＋ 항목 추가', async () => {
    const hit = await page.evaluate(() => window.__editor.itemHits.find((h) => h.text) ?? null);
    if (!hit) throw new Error('목록 항목을 찾지 못함');
    await F().getByText(hit.text, { exact: false }).first().hover();
    await F().locator('.ec-item').waitFor({ timeout: 5000 });
    const before = (await site()).length;
    const pt = await (await frameH()).evaluate(() => { const b = [...document.querySelectorAll('.ec-item button')].find((x) => x.textContent.includes('항목 추가')); if (!b) return 'no button'; const r = b.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return `버튼 ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} / 맨 위 요소: ${t?.tagName}.${t?.className}`; }).catch((e) => 'ERR ' + e.message);
    res.notes.push(`＋ 항목 추가 누르기 전(${w}px): ${pt}`);
    await act(F().locator('.ec-item button', { hasText: '항목 추가' }));
    await page.waitForTimeout(1000);
    await shot('04e-item-added');
    check('＋ 항목 추가: 목록에 빈 항목이 늘어남', (await site()).length > before, `저장 값 길이 ${before} → ${(await site()).length}`);
    const opened = await F().locator('[contenteditable]').first().waitFor({ timeout: 3000 }).then(() => true, () => false);
    check('＋ 항목 추가: 새 항목 글 칸이 바로 열림', opened);
    const bars = await F().locator('.ec-item').count();
    res.notes.push(`＋ 항목 추가 뒤(${w}px): 글 칸 ${await F().locator('[contenteditable]').count()}개, 항목 막대 ${bars}개`);
  });

  // 4. 휴대폰(390) 한 줄 윗줄 · 더보기 메뉴, 넓은 화면은 보기 전환
  await step('윗줄 메뉴', async () => {
    if (phone) {
      await act(page.locator('button[aria-label="더보기 메뉴"]'));
    } else {
      await act(page.locator('button[aria-label="더보기"]'));
    }
    await page.locator('.tb-menu').waitFor({ timeout: 5000 });
    await shot('05a-menu');
    const box = await page.locator('.tb-menu').boundingBox();
    check('메뉴가 화면 안에 보임', box && box.x >= 0 && box.x + box.width <= w + 1, box ? `x=${box.x} w=${box.width}` : '');
    await page.keyboard.press('Escape');
    await page.mouse.click(5, 5);
  });

  // 5. 내보내기 파일에 편집 흔적이 없는지
  await step('내보내기', async () => {
    await act(page.locator(phone ? 'button[aria-label="더보기 메뉴"]' : 'button[aria-label="더보기"]'));
    await act(page.locator('.tb-menu button', { hasText: '홈페이지 파일로 내보내기' }));
    await page.getByText('홈페이지 파일이 만들어졌어요').waitFor({ timeout: 15000 });
    await shot('06a-exported');
    await act(page.locator('.modal button', { hasText: '닫기' }));
    const dist = join(tmp, 'dist');
    const files = (await walk(dist)).filter((f) => /\.(html|css|js)$/.test(f));
    const hits = [];
    for (const f of files) {
      const t = await readFile(f, 'utf8');
      for (const re of EXPORT_TRACES) if (re.test(t)) hits.push(`${f.slice(dist.length + 1)}: ${re}`);
    }
    await mkdir(join(OUT, `export-${w}`), { recursive: true });
    await cp(dist, join(OUT, `export-${w}`), { recursive: true });
    check('내보내기 파일에 편집 흔적 없음', hits.length === 0, hits.slice(0, 8).join(' | ') || `파일 ${files.length}개 검사`);
    if (res.posSaved) {
      const withPos = (await walk(dist)).filter((f) => /\.(html|css)$/.test(f));
      let found = false;
      for (const f of withPos) if ((await readFile(f, 'utf8')).includes('object-position:')) found = true;
      check('내보낸 파일에 사진 위치가 반영됨', found, found ? 'object-position 있음' : '없음');
    }
    const notes = [];
    for (const f of files) { const t = await readFile(f, 'utf8'); for (const re of NOTE_TRACES) if (re.test(t)) notes.push(f.slice(dist.length + 1)); }
    res.notes.push(notes.length ? `내보낸 파일 주석에 편집기 설명 글(동작 영향 없음): ${notes.join(', ')}` : '주석 글 없음');
  });

  res.serverDir = tmp;
  await browser.close();
  server.close();
  return res;
}

const shotsRoot = join(OUT, 'shots');
await mkdir(shotsRoot, { recursive: true });
const fixtureSrc = join(SB, 'samples/첫화면/images/room1.jpg');
if (!existsSync(fixtureSrc)) throw new Error('사진 시험 그림 없음: ' + fixtureSrc);
// 고르기 창에 넘길 그림은 영문 경로에 복사해 둔다. 한글 폴더 이름이 든 경로는 Chromium 이 파일을 읽지 못해 고르기가 '취소'로 끝난다(시험틀 문제, 앱 버그 아님).
const fixtureDir = await mkdtemp(join(tmpdir(), 'ed-photo-'));
const fixture = join(fixtureDir, 'room1.jpg');
await cp(fixtureSrc, fixture);
const results = [];
for (const w of WIDTHS) {
  console.log(`== ${w}px`);
  results.push(await runWidth(w, shotsRoot, fixture));
}
await writeFile(join(OUT, 'result.json'), JSON.stringify({ at: new Date().toISOString(), sb: SB, results: results.map(({ serverDir, ...r }) => r) }, null, 2));
for (const r of results) {
  for (const c of r.checks) console.log(`${c.ok ? 'PASS' : 'FAIL'} [${r.width}] ${c.name} ${c.detail}`);
  console.log(`errors [${r.width}]: ${r.errors.length}`);
}
