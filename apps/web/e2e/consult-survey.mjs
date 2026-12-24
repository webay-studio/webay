// 59개 디자인에 상담 신청 길이 있는지 본다 (T-363 B). template-match.mjs 가 남긴 내보내기 HTML 에 addConsult 를 입혀
// 1440·390 에서: 원래 요소 자리가 그대로인지, 보이는 상담 길(또는 떠 있는 단추)을 눌러 창이 열리는지 본다.
// 실행(개발서버, apps/web 에서): HTML_DIR=<match>/html OUT=<폴더> node --experimental-strip-types e2e/consult-survey.mjs
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from './lib/editor-kit.mjs';
import { planConsult } from '../lib/service/figcraft-consult.ts';

const DIR = path.resolve(process.env.HTML_DIR);
const OUT = path.resolve(process.env.OUT ?? 'consult-survey');
mkdirSync(OUT, { recursive: true });
const only = process.env.ONLY?.split(',');
const ids = readdirSync(DIR).filter((id) => !only || only.includes(id)).sort();

/** 상담 창·덮은 링크를 뺀 원래 요소들의 자리 */
const rects = (page) => page.evaluate(() =>
  [...document.body.querySelectorAll('*')]
    .filter((e) => !e.closest('.wbc, style') && !e.matches('.wbc-hit, .wbc-fab'))
    .map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(','); }));

const browser = await launch();
const report = {};
let bad = 0;
try {
  const page = await browser.newPage();
  for (const id of ids) {
    const src = path.join(DIR, id, 'index.html');
    const plan = planConsult(readFileSync(src, 'utf8'), 'survey');
    const out = path.join(DIR, id, 'consult.html');
    writeFileSync(out, plan.html);
    const row = { linked: plan.linked, floating: plan.floating };
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.goto(pathToFileURL(src).href);
      await page.evaluate(() => document.fonts.ready);
      const before = await rects(page);
      await page.goto(pathToFileURL(out).href);
      await page.evaluate(() => document.fonts.ready);
      const after = await rects(page);
      const movedCount = before.filter((r, i) => r !== after[i]).length;
      const problems = [];
      if (before.length !== after.length || movedCount) problems.push(`자리 바뀜 ${movedCount}`);
      if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2)) problems.push('가로 넘침');
      // 보이는 상담 길을 하나씩 눌러 본다 (본문 것 모두, 가려져 안 눌리면 문제)
      const ways = page.locator('a[href="#consult"]:visible');
      const n = await ways.count();
      let opened = 0;
      for (let i = 0; i < n; i++) {
        await page.goto(`${pathToFileURL(out).href}#consult-closed`);
        try {
          await ways.nth(i).click({ timeout: 3000 });
          await page.locator('.wbc').waitFor({ state: 'visible', timeout: 2000 });
          opened++;
        } catch (e) {
          problems.push(`눌러도 안 열림: ${await ways.nth(i).evaluate((a) => a.textContent.trim().slice(0, 20) || a.getAttribute('aria-label') || a.parentElement.className)}`);
        }
      }
      if (!opened) problems.push('상담 길 없음');
      row[width] = { ways: n, opened, problems };
      if (problems.length) bad++;
    }
    rmSync(out);
    report[id] = row;
    const flag = [1440, 390].flatMap((w) => row[w].problems.map((p) => `${w} ${p}`));
    console.log(`${id} 길 ${row[1440].opened}/${row[390].opened}${plan.floating.phone || plan.floating.desktop ? ` 떠있는단추(${plan.floating.phone ? '폰' : ''}${plan.floating.desktop ? '·큰화면' : ''})` : ''}${plan.linked.length ? ` 이음: ${plan.linked.map((l) => l.text).join(' | ')}` : ''}${flag.length ? ` !! ${flag.join(' / ')}` : ''}`);
  }
  writeFileSync(path.join(OUT, 'consult-survey.json'), JSON.stringify(report, null, 1));
  console.log(`디자인 ${ids.length}개, 문제 있는 화면 ${bad}`);
} finally {
  await browser.close();
}
if (bad) process.exitCode = 1;
