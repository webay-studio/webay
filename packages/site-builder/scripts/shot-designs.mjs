// 디자인 결과 화면을 찍는다 (개발 서버에서 돌린다. 맥에서 무겁게 돌리지 않는다).
// 사용: node packages/site-builder/scripts/shot-designs.mjs --only c09,c10 --out <폴더> [--width 1440] [--mode full|first|thumb]
//   --mode full  : 페이지 전체 높이 PNG (전후 비교용)
//   --mode first : 첫 화면(폭 × 900) PNG
//   --mode thumb : 목록 썸네일용 첫 화면 960×600 webp (apps/web/public/builder/designs/<id>.webp)
// 환경변수 CHROME 으로 브라우저 경로, CWEBP 로 cwebp 경로를 준다.
import { mkdir, writeFile, readFile, copyFile, readdir, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { DESIGN_FILES, applyDesign } from '../editor/designs.js';
import { renderSite } from '../src/render.js';
import { loadChromium } from '../parts/make-parts.mjs';
import { settle } from '../parts/make-previews.mjs';

const run = promisify(execFile);
const HERE = dirname(fileURLToPath(import.meta.url));
const SITE_ROOT = resolve(HERE, '..');
const SAMPLE = join(SITE_ROOT, 'samples/첫화면');
const CWEBP = process.env.CWEBP ?? 'cwebp';

const args = process.argv.slice(2);
const argOf = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const only = argOf('--only', null)?.split(',');
const OUT = resolve(argOf('--out', join(tmpdir(), 'shot-designs')));
const WIDTH = Number(argOf('--width', '1440'));
const MODE = argOf('--mode', 'full');

async function main() {
  const chromium = await loadChromium();
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
  const scratch = join(tmpdir(), `shot-designs-${process.pid}`);
  await mkdir(scratch, { recursive: true });
  await mkdir(OUT, { recursive: true });
  const site = JSON.parse(await readFile(join(SAMPLE, '사이트.json'), 'utf8'));
  const academy = JSON.parse(await readFile(join(SAMPLE, '학원.json'), 'utf8'));
  try {
    for (const design of DESIGN_FILES.filter((d) => d.등록 && (!only || only.includes(d.id)))) {
      const next = applyDesign(site, design, { 영역순서: true, 지워도됨: true });
      const { files } = renderSite(next, academy, {});
      const dir = join(scratch, design.id);
      await mkdir(join(dir, 'images'), { recursive: true });
      for (const [name, content] of Object.entries(files)) await writeFile(join(dir, name), content);
      for (const f of await readdir(join(SAMPLE, 'images'))) await copyFile(join(SAMPLE, 'images', f), join(dir, 'images', f));

      const page = await browser.newPage({ viewport: { width: WIDTH, height: 900 } });
      try {
        await page.goto(pathToFileURL(join(dir, 'index.html')).href, { waitUntil: 'load', timeout: 30000 }).catch(() => {});
        await settle(page);
        if (MODE === 'full') {
          await page.screenshot({ path: join(OUT, `${design.id}.png`), type: 'png', fullPage: true });
        } else if (MODE === 'first') {
          await page.screenshot({ path: join(OUT, `${design.id}.png`), type: 'png', clip: { x: 0, y: 0, width: WIDTH, height: 900 } });
        } else {
          // 썸네일: 1440×900 첫 화면을 960×600 으로 줄인다 (16:10, 기존 규격)
          const tmp = join(scratch, `${design.id}.png`);
          await page.screenshot({ path: tmp, type: 'png', clip: { x: 0, y: 0, width: 1440, height: 900 } });
          await run(CWEBP, ['-quiet', '-q', '82', '-resize', '960', '600', tmp, '-o', join(OUT, `${design.id}.webp`)]);
        }
        console.log(`ok ${design.id}`);
      } catch (e) {
        console.log(`FAIL ${design.id}: ${String(e?.message ?? e).slice(0, 200)}`);
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
    await rm(scratch, { recursive: true, force: true });
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
