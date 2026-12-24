// 빌드 때 1회: 디자인 59개의 예시 홈(design-home.mjs)을 1440 폭 브라우저에서 그려 배치를 재고, figcraft 부품 JSON 으로 바꾼다.
// 사용: node packages/site-builder/parts/make-parts.mjs [--only c01,c02] [--out apps/web/public/builder/parts]
// 결과: <out>/<디자인id>.json (섹션별 부품 트리 + 원본 셈), <out>/index.json (패널용 목록), <out>/images/ (사진 원본).
// 실패한 디자인·섹션은 <out>/_failures.json 에 적는다. 브라우저는 apps/web 의 playwright-core 를 쓴다.
import { mkdir, writeFile, readFile, copyFile, readdir, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { registeredDesigns, settle, writeDesignHome } from './design-home.mjs';
import { extractSection } from './extract.js';
import { sectionPart } from './layout.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE_ROOT = resolve(HERE, '..');
const REPO_ROOT = resolve(SITE_ROOT, '../..');
const SAMPLE = join(SITE_ROOT, 'samples/첫화면');
const WIDTH = 1440;

const args = process.argv.slice(2);
const argOf = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const only = argOf('--only', null)?.split(',');
const OUT = resolve(argOf('--out', join(REPO_ROOT, 'apps/web/public/builder/parts')));

/** 부품 JSON 에 넣는 섹션 이름 = 블록 종류 이름 */
const KIND_LABEL = (type) => type;

export async function loadChromium() {
  // 기본: apps/web 의 playwright-core. 작업 폴더에 node_modules 가 없으면 PLAYWRIGHT_CORE 에 그 경로를 준다.
  const req = createRequire(join(REPO_ROOT, 'apps/web/package.json'));
  const mod = process.env.PLAYWRIGHT_CORE ? req(process.env.PLAYWRIGHT_CORE) : req('playwright-core');
  return mod.chromium;
}

/** 사진 주소를 디자인별 자리로 (디자인마다 사진 이름이 겹칠 수 있다). 아이콘 그림은 그대로 */
export function designPhotoSrc(node, id) {
  if (node.k === 'image' && node.src.startsWith('images/') && !node.src.startsWith('images/icon-') && !node.src.startsWith(`images/${id}/`)) node.src = `images/${id}/${node.src.slice('images/'.length)}`;
  for (const k of node.kids ?? []) designPhotoSrc(k, id);
  return node;
}

/** 디자인 하나를 그려 섹션마다 부품을 만든다. 실패하면 던진다(호출하는 쪽이 목록에 적는다). */
export async function buildDesign(browser, design, scratch, iconDir = join(scratch, 'icons')) {
  const dir = join(scratch, design.id);
  const home = await writeDesignHome(design, dir, { mark: true });
  const { warnings } = home;

  const page = await browser.newPage({ viewport: { width: WIDTH, height: 900 } });
  try {
    await page.goto(pathToFileURL(join(dir, 'index.html')).href, { waitUntil: 'load', timeout: 20000 }).catch(() => {});
    // 목록 그림을 찍을 때와 같은 상태(움직임·흐림을 끝낸 모습)에서 잰다
    await settle(page);
    const secs = home.site.페이지[0].섹션;
    const sections = [];
    const failures = [];
    const marks = await page.evaluate(() => [...document.querySelectorAll('div[data-sec]')].map((d) => ({
      si: Number(d.getAttribute('data-sec')), hole: d.getAttribute('data-hole') === '1',
    })));
    for (const { si, hole } of marks) {
      const type = secs[si]?.type ?? '?';
      if (hole) { failures.push({ si, type, reason: '빈 섹션(내용 없음)' }); continue; }
      try {
        const res = await page.evaluate(extractSection, { root: `div[data-sec="${si}"] > :first-child`, prefix: `${design.id}-${si}` });
        if (res.error) throw new Error(res.error);
        // SVG 아이콘은 요소 그림으로 찍어 png 로 둔다 (투명 바탕). 실패한 아이콘은 섹션 실패로 적는다.
        await mkdir(iconDir, { recursive: true });
        for (const n of res.icons) {
          await page.locator(`[data-icon="${n}"]`).first().screenshot({ path: join(iconDir, `icon-${n}.png`), omitBackground: true });
        }
        const part = sectionPart(res.tree, KIND_LABEL(type), { width: WIDTH, header: type === '상단메뉴' });
        sections.push({ si, type, label: KIND_LABEL(type), counts: res.counts, domCount: res.domCount, root: designPhotoSrc(part, design.id) });
      } catch (e) {
        failures.push({ si, type, reason: e.message });
      }
    }
    return { id: design.id, inputHash: home.inputHash, sample: home.sample, photos: home.photos.map((p) => ({ from: join(home.example.dir, p), name: p.slice('images/'.length) })), sections, failures, warnings };
  } finally {
    await page.close();
  }
}

async function main() {
  const chromium = await loadChromium();
  const browser = await chromium.launch({ headless: true });
  const scratch = join(tmpdir(), 'prism-t270-parts');
  await rm(scratch, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  const iconDir = join(OUT, 'images');
  const index = [];
  const allFailures = [];
  try {
    for (const design of registeredDesigns(only)) {
      try {
        const out = await buildDesign(browser, design, scratch, iconDir);
        await writeFile(join(OUT, `${design.id}.json`), JSON.stringify({ id: out.id, inputHash: out.inputHash, sample: out.sample, sections: out.sections }));
        await mkdir(join(OUT, 'images', design.id), { recursive: true });
        for (const p of out.photos) await copyFile(p.from, join(OUT, 'images', design.id, p.name));
        index.push({
          id: design.id,
          swatch: { 대표색: design.스타일.대표색, 보조색: design.스타일.보조색 },
          sections: out.sections.map((s) => ({ si: s.si, type: s.type, label: s.label })),
        });
        for (const f of out.failures) allFailures.push({ design: design.id, ...f });
        console.log(`ok ${design.id} sections=${out.sections.length} failures=${out.failures.length}`);
      } catch (e) {
        allFailures.push({ design: design.id, reason: e.message });
        console.log(`FAIL ${design.id}: ${e.message}`);
      }
    }
  } finally {
    await browser.close();
  }
  await writeFile(join(OUT, 'index.json'), JSON.stringify(index));
  await writeFile(join(OUT, '_failures.json'), JSON.stringify(allFailures, null, 2));
  // 레거시 부품(parts/legacy)은 첫화면 예시 사진을 계속 쓴다
  await mkdir(join(OUT, 'images'), { recursive: true });
  for (const f of await readdir(join(SAMPLE, 'images'))) await copyFile(join(SAMPLE, 'images', f), join(OUT, 'images', f));
  console.log(`designs=${index.length} failures=${allFailures.length}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
