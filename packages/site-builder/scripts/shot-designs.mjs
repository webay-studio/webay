// 디자인 결과 화면을 찍는다 (개발 서버에서 돌린다. 맥에서 무겁게 돌리지 않는다).
// 사용: node packages/site-builder/scripts/shot-designs.mjs --only c09,c10 --out <폴더> [--width 1440] [--mode full|first|thumb]
//   --mode full  : 페이지 전체 높이 PNG (전후 비교용)
//   --mode first : 첫 화면(폭 × 900) PNG
//   --mode thumb : 목록 썸네일용 첫 화면 960×600 webp (apps/web/public/builder/designs/<id>.webp)
// 환경변수 CHROME 으로 브라우저 경로, CWEBP 로 cwebp 경로를 준다.
import { mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { registeredDesigns, settle, writeDesignHome } from '../parts/design-home.mjs';
import { loadChromium } from '../parts/make-parts.mjs';

const run = promisify(execFile);
const CWEBP = process.env.CWEBP ?? 'cwebp';

const args = process.argv.slice(2);
const argOf = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const only = argOf('--only', null)?.split(',');
const OUT = resolve(argOf('--out', join(tmpdir(), 'shot-designs')));
const WIDTH = Number(argOf('--width', '1440'));
const MODE = argOf('--mode', 'full');

/** 첫 화면에서 글·그림이 없는 좌우 여백 (양쪽 같은 폭으로, 최대 120) */
function sideMargin() {
  let left = 1440;
  let right = 0;
  const range = document.createRange();
  const see = (r) => {
    if (r.width < 2 || r.height < 2 || r.top >= 900 || r.bottom <= 0 || r.right <= 0 || r.left >= 1440) return;
    left = Math.min(left, r.left);
    right = Math.max(right, r.right);
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim() || getComputedStyle(n.parentElement).visibility === 'hidden') continue;
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) see(r);
  }
  // 화면 폭을 꽉 채우는 배경 사진은 잘려도 내용이 같다
  for (const el of document.querySelectorAll('img, svg, button, a')) {
    const r = el.getBoundingClientRect();
    if (r.width < 1300) see(r);
  }
  return Math.max(0, Math.min(120, Math.floor(Math.min(left, 1440 - right)) - 24));
}

async function main() {
  const chromium = await loadChromium();
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
  const scratch = join(tmpdir(), `shot-designs-${process.pid}`);
  await mkdir(scratch, { recursive: true });
  await mkdir(OUT, { recursive: true });
  // 목록 그림(thumb)은 부품과 같은 예시로 찍는다. 지문을 함께 남겨 시험이 어긋남을 잡는다.
  const hashFile = join(OUT, '_hashes.json');
  const hashes = await readFile(hashFile, 'utf8').then(JSON.parse).catch(() => ({}));
  try {
    for (const design of registeredDesigns(only)) {
      const dir = join(scratch, design.id);
      const { inputHash } = await writeDesignHome(design, dir);

      const page = await browser.newPage({ viewport: { width: WIDTH, height: 900 } });
      try {
        await page.goto(pathToFileURL(join(dir, 'index.html')).href, { waitUntil: 'load', timeout: 30000 }).catch(() => {});
        await settle(page);
        if (MODE === 'full') {
          await page.screenshot({ path: join(OUT, `${design.id}.png`), type: 'png', fullPage: true });
        } else if (MODE === 'first') {
          await page.screenshot({ path: join(OUT, `${design.id}.png`), type: 'png', clip: { x: 0, y: 0, width: WIDTH, height: 900 } });
        } else {
          // 썸네일: 편집 화면과 같은 1440 폭 배치를 그대로 두고, 글·사진이 없는 양옆 여백만 똑같이 잘라 크게 보이게 한다.
          // (폭을 줄여 다시 그리면 줄바꿈·배치가 눌렀을 때와 달라진다) 16:10, 960×600
          const tmp = join(scratch, `${design.id}.png`);
          const margin = await page.evaluate(sideMargin);
          const width = 1440 - margin * 2;
          await page.screenshot({ path: tmp, type: 'png', clip: { x: margin, y: 0, width, height: Math.round((width * 10) / 16) } });
          await run(CWEBP, ['-quiet', '-q', '82', '-resize', '960', '600', tmp, '-o', join(OUT, `${design.id}.webp`)]);
          hashes[design.id] = inputHash;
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
    if (MODE === 'thumb') await writeFile(hashFile, JSON.stringify(hashes, null, 1) + '\n');
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
