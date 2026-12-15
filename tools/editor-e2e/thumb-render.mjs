// 소개 화면 디자인 썸네일(59장)과 확인용 모아 보기 그림을 만든다. 개발 서버 docker 안에서 돈다(맥 금지).
// 사용: node tools/editor-e2e/thumb-render.mjs --sb <packages/site-builder 폴더> --out <결과 폴더> [--mode all|thumbs|cards|sheets]
//  - thumbs : 디자인별 홈 미리보기(예시 학원 한 벌 입힌 것)를 1100×688 로 찍어 960×600 webp 로 만든다 (cwebp 필요). <out>/thumbs/<id>.webp
//  - cards  : 썸네일을 소개 화면 카드 실제 크기(266px 폭, 16:10)로 한 장에 모은다. <out>/sheets/cards-sheet.jpg
//  - sheets : 1440·390 폭 홈 미리보기를 8~12개씩 묶은 그림. <out>/sheets/1440-sheet-N.jpg, 390-sheet-N.jpg
//  - names  : id · 학원 이름 · 메인 제목(화면의 첫 h1) 을 <out>/names.json 에 적는다.
// 브라우저: CHROME(기본 /usr/bin/chromium), playwright-core 는 PW_DIR 에서 찾는다.
import { createRequire } from 'node:module';
import { mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SB = resolve(arg('--sb', 'packages/site-builder'));
const OUT = resolve(arg('--out', 'shots/t236'));
const MODE = arg('--mode', 'all');
const CHROME = process.env.CHROME ?? '/usr/bin/chromium';
const require = createRequire(join(process.env.PW_DIR ?? process.cwd(), 'x.js'));
const { chromium } = require('playwright-core');

const { createEditorServer, emptySite } = await import(pathToFileURL(join(SB, 'editor', 'server.js')).href);
const { designPreviews } = await import(pathToFileURL(join(SB, 'editor', 'core.js')).href);
const { DESIGNS } = await import(pathToFileURL(join(SB, 'editor', 'designs.js')).href);
const { exampleOf } = await import(pathToFileURL(join(SB, 'editor', 'examples.js')).href);

const THUMB_W = 1100, THUMB_H = 688;          // 16:10 — 960×600 으로 줄인다
const SHEET_W = [1440, 390], SHEET_H = { 1440: 900, 390: 844 };
const CARD_W = 266;                            // 소개 화면 카드 실제 폭 (1120 컨테이너, 4열, 간격 18)

const dir = await mkdtemp(join(tmpdir(), 'thumb-'));
const server = createEditorServer(dir);
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const origin = `http://127.0.0.1:${server.address().port}`;
const ids = DESIGNS.map((d) => d.id);
const docs = designPreviews(emptySite(), {}, ids, `${origin}/preview/`, `${origin}/design-sample`).docs;
const docById = new Map(ids.map((id, i) => [id, docs[i]]));
const nameOf = (id) => exampleOf(id)?.academy?.이름 ?? '';
const bad = ids.filter((id) => !docById.get(id));
if (bad.length) console.error('미리보기가 비어 있는 디자인:', bad.join(', '));

const thumbsDir = join(OUT, 'thumbs'), sheetsDir = join(OUT, 'sheets');
await mkdir(thumbsDir, { recursive: true });
await mkdir(sheetsDir, { recursive: true });
const tmpShots = join(dir, 'shots');
await mkdir(tmpShots, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const openDoc = async (id, w, h, dpr = 1) => {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  await page.setContent(docById.get(id), { waitUntil: 'load' });
  await settle(page);
  return page;
};
// 미리보기는 스크롤 때 나타나는 애니메이션(흐림 → 선명)이 있어 찍으면 옅게 나온다 → 애니메이션을 끄고 전부 보이게 한다.
// 사진은 lazy 라 화면 밖이면 안 읽힌다 → 전부 바로 읽게 하고 다 올라올 때까지 기다린다.
const settle = async (page) => {
  await page.addStyleTag({ content: '*,*::before,*::after{opacity:1!important;transform:none!important;transition:none!important;animation:none!important;filter:none!important}' });
  await page.evaluate(async () => {
    document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; i.decoding = 'sync'; });
    await Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((ok) => { i.onload = i.onerror = ok; }))));
  });
  await page.evaluate(() => document.fonts.ready).catch(() => {});
  await page.waitForTimeout(700);
  return page;
};
const names = [];
if (MODE === 'debug') {
  // 사진이 빈 칸으로 나오는 원인 찾기: 각 img 의 주소·읽힌 크기, 실패한 요청, 배경 그림 주소를 적는다
  const report = {};
  for (const id of (arg('--ids', 'c14,c16,c15,c44,c41,c28,c40')).split(',')) {
    const page = await browser.newPage({ viewport: { width: THUMB_W, height: THUMB_H }, deviceScaleFactor: 1 });
    const failed = [];
    page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
    page.on('requestfailed', (r) => failed.push(`FAIL ${r.url()} ${r.failure()?.errorText}`));
    await page.setContent(docById.get(id), { waitUntil: 'load' });
    await settle(page);
    await page.screenshot({ path: join(OUT, `dbg2-${id}.png`), clip: { x: 0, y: 0, width: THUMB_W, height: THUMB_H } });
    report[id] = await page.evaluate(() => ({
      imgs: [...document.images].map((i) => ({ src: i.getAttribute('src')?.slice(0, 90), w: i.naturalWidth, h: i.naturalHeight, boxW: Math.round(i.getBoundingClientRect().width), top: Math.round(i.getBoundingClientRect().top + scrollY) })),
      bg: [...document.querySelectorAll('*')].map((e) => getComputedStyle(e).backgroundImage).filter((b) => b && b !== 'none').map((b) => b.slice(0, 90)).slice(0, 12),
    }));
    report[id].failed = failed.slice(0, 10);
    report[id].pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    await mkdir(join(OUT, 'full'), { recursive: true });
    await page.screenshot({ path: join(OUT, 'full', `${id}.png`), fullPage: true });
    await page.close();
  }
  await writeFile(join(OUT, 'debug.json'), JSON.stringify(report, null, 1));
}
// 장면 설정(디자인별, 카드 한 장에서 학원이 알아보이게). w: 찍는 폭(기본 1100). y·hh: 머리글(0~hh)을 위에 붙이고 y 아래 본문을 이어 붙인다
// (큰 사진·제목이 첫 화면 아래에 있을 때). 근거: 전체 길이 그림에서 확인 (T-256)
const SCENES = { c28: { y: 520, hh: 126 }, c40: { y: 700, hh: 81 } };
const thumbShot = async (page, id, W, H) => {
  const sc = SCENES[id] ?? {};
  const png = join(tmpShots, `${id}.png`);
  if (!sc.y) { await page.screenshot({ path: png, clip: { x: 0, y: 0, width: W, height: H } }); return png; }
  const hh = sc.hh, bh = H - hh;
  // 뷰포트를 y+bh 높이로 잡아 두었으므로(아래 loop) 클립이 화면 안에 들어간다
  await page.screenshot({ path: join(tmpShots, `${id}-head.png`), clip: { x: 0, y: 0, width: W, height: hh } });
  await page.screenshot({ path: join(tmpShots, `${id}-body.png`), clip: { x: 0, y: sc.y, width: W, height: bh } });
  const comp = join(tmpShots, `${id}-comp.html`);
  await writeFile(comp, `<!doctype html><body style="margin:0;width:${W}px;height:${H}px;position:relative;overflow:hidden">` +
    `<img src="${id}-head.png" style="position:absolute;left:0;top:0;width:${W}px;height:${hh}px">` +
    `<img src="${id}-body.png" style="position:absolute;left:0;top:${hh}px;width:${W}px;height:${bh}px"></body>`);
  const cp = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  await cp.goto('file://' + comp, { waitUntil: 'load' });
  await cp.screenshot({ path: png, clip: { x: 0, y: 0, width: W, height: H } });
  await cp.close();
  return png;
};
try {
  if (MODE === 'all' || MODE === 'thumbs' || MODE === 'names') {
    for (const id of ids) {
      const W = SCENES[id]?.w ?? THUMB_W, H = Math.round(W * 10 / 16);
      const VH = SCENES[id]?.y ? SCENES[id].y + H - SCENES[id].hh : H;
      const page = await openDoc(id, W, VH, 2);
      const h1 = await page.evaluate(() => {
        const t = (s) => document.querySelector(s)?.innerText.replace(/\s+/g, ' ').trim() ?? '';
        return t('h1') || t('h2') || t('h3');
      });
      names.push({ id, 학원이름: nameOf(id), 메인제목: h1 });
      if (MODE !== 'names') {
        const png = await thumbShot(page, id, W, H);
        execFileSync('cwebp', ['-quiet', '-q', process.env.WEBP_Q ?? '82', '-resize', '960', '600', png, '-o', join(thumbsDir, `${id}.webp`)]);
      }
      await page.close();
    }
    await writeFile(join(OUT, 'names.json'), JSON.stringify(names, null, 2) + '\n');
  }
  if (MODE === 'all' || MODE === 'cards') {
    const cards = ids.map((id) => `<li><img src="${join(thumbsDir, id + '.webp')}" alt=""><span>${id}</span></li>`).join('');
    const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><style>
      body{margin:0;padding:24px;background:#f4f6fa;font:13px/1.2 "Noto Sans CJK KR",sans-serif;color:#333}
      ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,${CARD_W}px);gap:18px;width:max-content}
      li{background:#fff;border:1px solid #e3e8f2;border-radius:14px;overflow:hidden;position:relative}
      img{display:block;width:${CARD_W}px;height:${Math.round(CARD_W * 10 / 16)}px;object-fit:cover;object-position:top}
      span{position:absolute;left:8px;top:8px;background:#000a;color:#fff;border-radius:6px;padding:2px 6px;font-size:12px}</style>
      <body><ul>${cards}</ul></body></html>`;
    const f = join(dir, 'cards.html');
    await writeFile(f, html);
    const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 });
    await page.goto('file://' + f, { waitUntil: 'load' });
    await page.waitForTimeout(500);
    await mkdir(sheetsDir, { recursive: true });
    await page.screenshot({ path: join(sheetsDir, 'cards-sheet.jpg'), type: 'jpeg', quality: 88, fullPage: true });
    await page.close();
  }
  if (MODE === 'all' || MODE === 'sheets') {
    for (const w of SHEET_W) {
      const per = 12, cols = w === 1440 ? 3 : 6, tileW = w === 1440 ? 560 : w;
      const tiles = [];
      for (const id of ids) {
        const page = await openDoc(id, w, SHEET_H[w]);
        const png = join(tmpShots, `${w}-${id}.png`);
        await page.screenshot({ path: png, clip: { x: 0, y: 0, width: w, height: SHEET_H[w] } });
        await page.close();
        tiles.push({ id, png: `${w}-${id}.png`, 학원: nameOf(id) });
      }
      for (let s = 0; s * per < tiles.length; s++) {
        const part = tiles.slice(s * per, (s + 1) * per);
        const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><style>
          body{margin:0;padding:20px;background:#eef1f6;font:14px/1.3 "Noto Sans CJK KR",sans-serif;color:#222}
          ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(${cols},${tileW}px);gap:16px;width:max-content}
          figure{margin:0;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 2px 8px #0002}
          figure img{display:block;width:${tileW}px;height:auto}
          figcaption{padding:6px 10px;font-weight:700;background:#fff}
          figcaption small{font-weight:400;color:#666;margin-left:6px}</style>
          <body><ul>${part.map((t) => `<li><figure><img src="${t.png}"><figcaption>${t.id}<small>${t.학원}</small></figcaption></figure></li>`).join('')}</ul></body></html>`;
        const f = join(tmpShots, `sheet-${w}-${s + 1}.html`);
        await writeFile(f, html);
        const page = await browser.newPage({ viewport: { width: 1000, height: 800 }, deviceScaleFactor: 1 });
        await page.goto('file://' + f, { waitUntil: 'load' });
        await page.waitForTimeout(300);
        await page.screenshot({ path: join(sheetsDir, `${w}-sheet-${s + 1}.jpg`), type: 'jpeg', quality: 86, fullPage: true });
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
  server.close();
  await rm(join(dir, 'shots'), { recursive: true, force: true });
}
console.log(JSON.stringify({ ok: true, designs: ids.length, missing: bad }));
