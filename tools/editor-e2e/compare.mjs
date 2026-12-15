// 아임웹 그림과 webay 캡처를 나란히 붙인 비교 그림을 만든다 (HTML → Playwright 스크린샷).
// 사용: node compare.mjs --in <그림 폴더> --out <결과 폴더>
// <그림 폴더>에는 PAIRS 의 src 파일들이 있어야 한다. 결과: <out>/<이름>.png
// crop 이 있으면 webay 캡처에서 그 사각형(원본 픽셀)만 잘라 같은 폭으로 보여 준다(막대 주변만 읽히게).
// 브라우저: CHROME=<실행 파일>, playwright-core 는 PW_DIR 에서 찾는다 (run.mjs 와 같다). 맥에서 돌리지 않는다(compare-dev.sh 참고).
import { createRequire } from 'node:module';
import { mkdir, writeFile, copyFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const IN = resolve(arg('--in', '.'));
const OUT = resolve(arg('--out', 'out'));
const CHROME = process.env.CHROME ?? '/usr/bin/chromium';
const require = createRequire(join(process.env.PW_DIR ?? process.cwd(), 'x.js'));
const { chromium } = require('playwright-core');

const GAP = 24, PAD = 32;
// 1440 짝: 그림 폭 680. 390 짝: 그림 폭 380(휴대폰 화면 그대로).
const PAIRS = [
  { name: '1440-글-도구줄', title: '1440 · 글 도구줄', paneW: 680,
    left: { src: 'imweb-04-text-widget-toolbar.webp', label: '아임웹 · 글 위젯 편집 도구모음' },
    right: { src: 'webay-1440-01a-text-bar.png', label: 'webay · 글 고치기 막대', crop: { x: 740, y: 240, w: 700, h: 170 } } },
  { name: '1440-영역-메뉴', title: '1440 · 영역 메뉴', paneW: 680,
    left: { src: 'imweb-01-section-menu.webp', label: '아임웹 · 섹션 메뉴' },
    right: { src: 'webay-1440-section-bar.png', label: 'webay · 영역 막대', crop: { x: 0, y: 110, w: 700, h: 130 } } },
  { name: '390-위치-막대', title: '390 · 사진 막대 고치기 전/후', paneW: 380,
    left: { src: 'webay-390-before-03a-photo-bar.png', label: '고치기 전 (원래 화면)' },
    right: { src: 'webay-390-after-03d-pos-bar.png', label: '고친 뒤 (위치 맞추기 막대)' } },
  { name: '390-글-막대', title: '390 · 글 막대 고치기 전/후', paneW: 380,
    left: { src: 'webay-390-before-01a-text-bar.png', label: '고치기 전 (원래 화면)' },
    right: { src: 'webay-390-after-01a-text-bar.png', label: '고친 뒤' } },
];

const pane = (side, p) => `<div class="pane"><span class="lbl">${side.label}</span>
  <div class="box" style="width:${p.paneW}px" data-crop='${side.crop ? JSON.stringify(side.crop) : ''}'><img src="${side.src}"></div></div>`;

const html = (p) => `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>
body{margin:0;background:#f3f2ee;font-family:Pretendard,-apple-system,'Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif;color:#1d1d1b}
.wrap{box-sizing:border-box;width:${p.paneW * 2 + GAP + PAD * 2}px;padding:${PAD}px}
h1{font-size:18px;margin:0 0 18px;font-weight:700}
.pair{display:flex;gap:${GAP}px;align-items:flex-start}
.pane{flex:none}
.lbl{display:inline-block;margin-bottom:8px;padding:4px 10px;border-radius:999px;background:#1d1d1b;color:#fff;font-size:13px;font-weight:600;white-space:nowrap}
.box{position:relative;overflow:hidden;border:1px solid #d8d6cf;border-radius:8px;background:#fff}
.box img{position:absolute;left:0;top:0;max-width:none;display:block}
</style></head><body><div class="wrap" id="cmp">
<h1>${p.title} · 비교</h1>
<div class="pair">${pane(p.left, p)}${pane(p.right, p)}</div>
</div></body></html>`;

// 그림을 pane 폭에 맞춘다. crop 이 있으면 그 사각형만 보이게 확대/축소한다.
const LAYOUT = () => {
  for (const box of document.querySelectorAll('.box')) {
    const img = box.querySelector('img');
    const pw = box.getBoundingClientRect().width - 2; // 테두리 제외
    const c = box.dataset.crop ? JSON.parse(box.dataset.crop) : null;
    const s = c ? pw / c.w : pw / img.naturalWidth;
    img.style.width = img.naturalWidth * s + 'px';
    img.style.left = c ? -c.x * s + 'px' : '0px';
    img.style.top = c ? -c.y * s + 'px' : '0px';
    box.style.height = (c ? c.h * s : img.naturalHeight * s) + 'px';
  }
};

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--font-render-hinting=none'] });
await mkdir(OUT, { recursive: true });
for (const p of PAIRS) {
  const dir = join(OUT, '.work', p.name);
  await mkdir(dir, { recursive: true });
  for (const f of [p.left.src, p.right.src]) await copyFile(join(IN, f), join(dir, f));
  await writeFile(join(dir, 'index.html'), html(p));
  const page = await browser.newPage({ viewport: { width: p.paneW * 2 + GAP + PAD * 2 + 40, height: 800 }, deviceScaleFactor: 1 });
  await page.goto('file://' + join(dir, 'index.html'));
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 15000 });
  await page.evaluate(LAYOUT);
  await page.locator('#cmp').screenshot({ path: join(OUT, `${p.name}.png`) });
  await page.close();
  console.log(`saved ${p.name}.png`);
}
await browser.close();
