// 파일럿 디자인 예시가 편집 화면 미리보기·적용에 들어오는지 실제 브라우저로 확인하고 캡처한다.
// 사용: node tools/editor-e2e/pilot-shots.mjs --sb <packages/site-builder 폴더> --out <결과 폴더> [--designs charcoal,sky,c36] [--widths 1440,390]
// 순서: 편집 화면 열기 → 툴바 '디자인' → 디자인 카드 누르기(미리보기) → 캡처 → '이 디자인 쓰기' → 캡처.
// 검사: 미리보기 화면에 예시 학원 이름이 보이는지, 적용 뒤 편집 상태(window.__editor)의 학원 이름이 예시와 같은지.
// 브라우저: CHROME=<실행 파일>(기본 /usr/bin/chromium), playwright-core 는 PW_DIR 에서 찾는다. 개발 서버에서 돌린다(맥 금지).
import { createRequire } from 'node:module';
import { mkdir, mkdtemp, cp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SB = resolve(arg('--sb', 'packages/site-builder'));
const OUT = resolve(arg('--out', 'shots/pilot'));
const DESIGNS = arg('--designs', 'charcoal,sky,c36').split(',');
const WIDTHS = arg('--widths', '1440,390').split(',').map(Number);
const CHROME = process.env.CHROME ?? '/usr/bin/chromium';
const require = createRequire(join(process.env.PW_DIR ?? process.cwd(), 'x.js'));
const { chromium } = require('playwright-core');

const { createEditorServer } = await import(pathToFileURL(join(SB, 'editor', 'server.js')).href);
const { DESIGNS: LIST } = await import(pathToFileURL(join(SB, 'editor', 'designs.js')).href);
const { exampleOf } = await import(pathToFileURL(join(SB, 'editor', 'examples.js')).href);

const dir = await mkdtemp(join(tmpdir(), 'pilot-'));
await cp(join(SB, 'samples', '첫화면'), dir, { recursive: true }); // 처음 여는 화면 = 첫 화면 예시
const server = createEditorServer(dir);
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/`;
const api = `${base}api/`;
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const result = { checks: [] };
try {
  for (const w of WIDTHS) {
    for (const id of DESIGNS) {
      const ex = exampleOf(id);
      if (!ex) { result.checks.push({ id, w, ok: false, why: '예시 폴더가 없어요' }); continue; }
      const name = ex.academy.이름;
      const page = await browser.newPage({ viewport: { width: w, height: 900 } });
      try {
        await fetch(api + 'reset', { method: 'POST' }); // 매번 첫 화면 예시에서 시작한다
        await page.goto(base, { waitUntil: 'networkidle' });
        await page.waitForFunction(() => window.__editor !== undefined, null, { timeout: 15000 });
        // 디자인 줄 열기: 넓은 화면은 툴바의 '디자인', 좁은 화면은 '더보기 메뉴' 안의 '디자인'
        const toggle = page.locator('button', { hasText: /^\s*디자인\s*$/ }).first();
        if (await toggle.isVisible()) await toggle.click({ timeout: 10000 });
        else {
          await page.locator('button[aria-label="더보기 메뉴"]').click({ timeout: 10000 });
          await page.locator('button, [role="menuitem"]', { hasText: /^\s*디자인\s*$/ }).first().click({ timeout: 10000 });
        }
        const card = page.locator(`button.design[data-id="${id}"]`);
        await card.waitFor({ timeout: 15000 });
        await card.click();
        await page.waitForFunction(() => { const f = document.querySelector('iframe'); return !!f?.srcdoc && f.srcdoc.length > 2000; }, null, { timeout: 15000 });
        await page.waitForTimeout(800);
        const previewHasName = await page.evaluate((n) => (document.querySelector('iframe')?.srcdoc ?? '').includes(n), name);
        await page.screenshot({ path: join(OUT, `${w}-${id}-preview.png`) });
        await page.locator('button', { hasText: '이 디자인 쓰기' }).click();
        await page.waitForFunction((n) => window.__editor?.academy?.이름 === n, name, { timeout: 15000 });
        await page.waitForTimeout(800);
        const appliedName = await page.evaluate(() => window.__editor.academy.이름);
        await page.screenshot({ path: join(OUT, `${w}-${id}-applied.png`) });
        const pages = await page.evaluate(() => window.__editor.site.페이지.map((p) => p.제목));
        const ok = previewHasName && appliedName === name;
        result.checks.push({ id, w, ok, previewHasName, appliedName, pages });
      } catch (e) {
        await page.screenshot({ path: join(OUT, `${w}-${id}-fail.png`) }).catch(() => {});
        result.checks.push({ id, w, ok: false, why: String(e.message).split('\n')[0] });
      } finally {
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
  server.close();
}
await writeFile(join(OUT, 'result.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
process.exit(result.checks.every((c) => c.ok) ? 0 : 1);
