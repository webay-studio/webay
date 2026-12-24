// 빌드 때 1회: 디자인 59개의 예시 홈(design-home.mjs)을 1440 폭으로 그려, 섹션마다 작은 webp 미리보기를 만든다 (부품 패널의 그림).
// 사용: node packages/site-builder/parts/make-previews.mjs [--only c01,c02] [--out apps/web/public/builder/previews] [--width 360]
// 결과: <out>/<디자인id>/<순번>.webp (순번 = 페이지 안 섹션 번호 si). 실패는 <out>/_failures.json 에 적는다.
// 그리는 방법은 make-parts.mjs 와 같다(같은 디자인 예시 홈). 변환은 cwebp 로 한다 (CWEBP 환경변수로 경로를 바꿀 수 있다).
// 개발 서버에서 돌린다 (packages/site-builder/parts/run-previews-dev.sh). 맥에서 무겁게 돌리지 않는다.
import { mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { registeredDesigns, settle, writeDesignHome } from './design-home.mjs';
import { loadChromium } from './make-parts.mjs';

const run = promisify(execFile);
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '../../..');
const RENDER_W = 1440;

const args = process.argv.slice(2);
const argOf = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const only = argOf('--only', null)?.split(',');
const OUT = resolve(argOf('--out', join(REPO_ROOT, 'apps/web/public/builder/previews')));
const WIDTH = Number(argOf('--width', '360'));
const QUALITY = String(argOf('--quality', process.env.WEBP_Q ?? '60'));
const CWEBP = process.env.CWEBP ?? 'cwebp';

/** 섹션 si 의 칸들을 감싸는 자리(페이지 좌표). 보이는 칸이 없으면 null */
export async function sectionClip(page, si) {
  return page.evaluate((sec) => {
    const el = document.querySelector(`div[data-sec="${sec}"]`);
    const parts = [...el.children].map((k) => k.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0);
    if (!parts.length) return null;
    const x0 = Math.min(...parts.map((r) => r.left));
    const y0 = Math.min(...parts.map((r) => r.top));
    const x1 = Math.max(...parts.map((r) => r.right));
    const y1 = Math.max(...parts.map((r) => r.bottom));
    return { x: x0 + window.scrollX, y: y0 + window.scrollY, width: x1 - x0, height: y1 - y0 };
  }, si);
}

/** 디자인 하나를 그려 섹션마다 PNG 를 찍는다. [{ si, png }] 와 빈 섹션 목록을 돌려준다. */
export async function shootDesign(browser, design, scratch) {
  const dir = join(scratch, design.id);
  const { inputHash } = await writeDesignHome(design, dir, { mark: true });

  const page = await browser.newPage({ viewport: { width: RENDER_W, height: 900 } });
  try {
    await page.goto(pathToFileURL(join(dir, 'index.html')).href, { waitUntil: 'load', timeout: 20000 }).catch(() => {});
    await settle(page);
    const marks = await page.evaluate(() => [...document.querySelectorAll('div[data-sec]')].map((d) => ({
      si: Number(d.getAttribute('data-sec')), hole: d.getAttribute('data-hole') === '1',
    })));
    const shots = [];
    const failures = [];
    for (const { si, hole } of marks) {
      if (hole) { failures.push({ si, reason: '빈 섹션(내용 없음)' }); continue; }
      try {
        // 섹션 div 자체는 자리를 안 차지할 수 있어(display: contents) 안의 칸들을 감싸는 자리로 찍는다
        const clip = await sectionClip(page, si);
        const png = await page.screenshot({ type: 'png', fullPage: true, clip });
        shots.push({ si, png });
      } catch (e) {
        failures.push({ si, reason: String(e?.message ?? e).slice(0, 200) });
      }
    }
    return { shots, failures, inputHash };
  } finally {
    await page.close();
  }
}

/** PNG 한 장을 WIDTH 폭 webp 로 바꾼다 (높이는 비율대로) */
async function toWebp(png, outFile, scratch) {
  const tmp = join(scratch, `${Math.random().toString(36).slice(2)}.png`);
  await writeFile(tmp, png);
  await mkdir(dirname(outFile), { recursive: true });
  await run(CWEBP, ['-quiet', '-q', QUALITY, '-resize', String(WIDTH), '0', tmp, '-o', outFile]);
}

async function main() {
  const chromium = await loadChromium();
  // CHROME 을 주면 그 브라우저를 쓴다 (개발 서버 docker 는 /usr/bin/chromium). root 로 돌 때는 --no-sandbox.
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
  const scratch = join(tmpdir(), 'prism-t274-previews');
  await rm(scratch, { recursive: true, force: true });
  await mkdir(scratch, { recursive: true });
  await mkdir(OUT, { recursive: true });
  const failures = [];
  // 목록 그림·부품과 같은 예시로 찍었는지 확인하는 지문 (test/design-parts.test.js)
  const hashFile = join(OUT, '_hashes.json');
  const hashes = await readFile(hashFile, 'utf8').then(JSON.parse).catch(() => ({}));
  let count = 0;
  try {
    for (const design of registeredDesigns(only)) {
      try {
        const { shots, failures: sectionFails, inputHash } = await shootDesign(browser, design, scratch);
        hashes[design.id] = inputHash;
        await rm(join(OUT, design.id), { recursive: true, force: true }); // 섹션 순번이 바뀌어도 옛 그림이 남지 않게
        for (const f of sectionFails) failures.push({ design: design.id, ...f });
        for (const { si, png } of shots) {
          await toWebp(png, join(OUT, design.id, `${si}.webp`), scratch);
          count += 1;
        }
        console.log(`ok ${design.id} previews=${shots.length} failures=${sectionFails.length}`);
      } catch (e) {
        failures.push({ design: design.id, reason: String(e?.message ?? e).slice(0, 300) });
        console.log(`FAIL ${design.id}: ${e?.message ?? e}`);
      }
    }
  } finally {
    await browser.close();
  }
  await writeFile(join(OUT, '_failures.json'), JSON.stringify(failures, null, 2));
  await writeFile(hashFile, JSON.stringify(hashes, null, 1) + '\n');
  await rm(scratch, { recursive: true, force: true });
  console.log(`previews=${count} failures=${failures.length}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
