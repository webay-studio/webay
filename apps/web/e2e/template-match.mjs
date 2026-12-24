// /my 에서 59개 템플릿을 실제로 눌러, 그려진 첫 화면을 목록 그림과 나란히 놓는다 (T-358).
// 함께 보는 것: 올릴 HTML 의 1440·390 가로 넘침·글 겹침·깨진 사진, 편집 화면의 페이지 밖 요소.
// 실행(개발서버, apps/web 에서): SHOTS_DIR=<폴더> [SERVER=start] [ONLY=c02,c18] node e2e/template-match.mjs
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Editor, T, WEB, launch, outsiders, startServer, until } from './lib/editor-kit.mjs';

const SHOTS = path.resolve(process.env.SHOTS_DIR ?? path.join(WEB, '../../shots/template-match'));
for (const d of ['pairs', 'phone', 'html']) mkdirSync(path.join(SHOTS, d), { recursive: true });
const index = JSON.parse(readFileSync(path.join(WEB, 'public/builder/parts/index.json'), 'utf8'));
const only = process.env.ONLY ? process.env.ONLY.split(',') : undefined;
const ids = index.map((d) => d.id).filter((id) => !only || only.includes(id));
if (!ids.length) throw new Error(`볼 디자인이 없어요: ${process.env.ONLY}`);
const log = (m) => console.log(`[match] ${m}`);

/** 내보낸 페이지에서 가로 넘침·겹친 글·깨진 사진을 잰다 */
const inspect = (page) => page.evaluate(() => {
  const boxes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!n.textContent.trim() || el.closest('input,label,dialog') || getComputedStyle(el).visibility === 'hidden' || !el.getClientRects().length) continue;
    // 접힌 서랍(details) 안의 글은 보이지 않는다
    if (el.closest('details:not([open])') && !el.closest('summary')) continue;
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) if (r.width > 2 && r.height > 2) boxes.push({ t: n.textContent.trim().slice(0, 20), l: r.left, r: r.right, top: r.top, b: r.bottom });
  }
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i];
      const c = boxes[j];
      const w = Math.min(a.r, c.r) - Math.max(a.l, c.l);
      const h = Math.min(a.b, c.b) - Math.max(a.top, c.top);
      if (w > 4 && h > Math.min(a.b - a.top, c.b - c.top) * 0.35) overlaps.push(`${a.t} ↔ ${c.t}`);
    }
  }
  const wide = boxes.filter((x) => x.r > document.documentElement.clientWidth + 2).map((x) => x.t);
  return {
    overflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
    overlaps: overlaps.slice(0, 8),
    outside: wide.slice(0, 8),
    broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).length,
  };
});

const server = await startServer(SHOTS);
const browser = await launch();
const report = {};
try {
  const ed = await Editor.open(browser, { base: server.base, editorPath: '/my', user: `match${Date.now().toString(36).slice(-5)}`, width: 1920, shots: SHOTS });
  // 그리는 모습은 template-draw.mjs 가 본다. 여기서는 빨리 (결과는 같다)
  await ed.page.emulateMedia({ reducedMotion: 'reduce' });
  await ed.page.setViewportSize({ width: 1920, height: 1200 });
  const viewer = await browser.newPage();
  for (const id of ids) {
    const card = ed.page.locator(`${T('editor3-template-card')}[data-design="${id}"]`);
    const name = await card.getAttribute('aria-label');
    ed.acceptDialog = true;
    const before = ed.dialogs.length;
    await card.click();
    await until(() => ed.dialogs.length > before, { what: '확인 창' });
    await until(async () => {
      const note = await ed.page.locator(T('editor3-panel-note')).textContent();
      return note.includes(`'${name}'`) && /바꿨어요|못했어요/.test(note);
    }, { timeout: 120000, every: 150, what: `${id} 넣기` });
    const note = await ed.page.locator(T('editor3-panel-note')).textContent();

    // 첫 화면 1440×900 이 편집 영역에 꼭 맞게 시야를 잡고 그 자리만 찍는다
    const set = async () => {
      const v = await ed.view();
      const zoom = Math.min(v.vw / 1440, v.vh / 900);
      await ed.read('engine.execute', { command: 'view.set', params: { zoom, cx: 720, cy: v.vh / 2 / zoom } });
      await ed.frames(3);
    };
    await set();
    await ed.stableView();
    const m = await ed.mapper();
    const p0 = m.screen({ x: 0, y: 0 });
    const p1 = m.screen({ x: 1440, y: 900 });
    const clip = { x: p0.x, y: p0.y, width: p1.x - p0.x, height: Math.min(p1.y, m.canvas.y + m.canvas.height) - p0.y };
    await ed.page.screenshot({ path: path.join(SHOTS, 'pairs', `${id}.png`), clip });

    const outside = [...outsiders(await ed.doc()).values()].map((o) => `${o.name} ${o.px}px`).slice(0, 8);
    const out = await ed.read('engine.execute', { command: 'file.exportSiteHtml' });
    const dir = path.join(SHOTS, 'html', id);
    mkdirSync(path.join(dir, 'assets'), { recursive: true });
    for (const a of out.assets ?? []) writeFileSync(path.join(dir, a.path), Buffer.from(a.data, 'base64'));
    // 공개할 때 거는 Pretendard 웹폰트(figcraft-upload.ts) 대신 같은 글꼴 파일을 건다. 없으면 대체 글꼴로 재서 없는 겹침이 생긴다
    copyFileSync(path.join(WEB, 'public/figcraft/fonts/PretendardVariable.ttf'), path.join(dir, 'font.ttf'));
    const font = "<style>@font-face{font-family:'Pretendard';src:url('font.ttf');font-weight:100 900}</style>";
    writeFileSync(path.join(dir, 'index.html'), out.html.replace(/<head\b[^>]*>/i, (m) => `${m}${font}`));
    const row = { note, editorOutside: outside };
    for (const width of [1440, 390]) {
      await viewer.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await viewer.goto(pathToFileURL(path.join(dir, 'index.html')).href, { waitUntil: 'load' });
      await viewer.evaluate(() => document.fonts.ready);
      row[width] = await inspect(viewer);
      if (width === 390) await viewer.screenshot({ path: path.join(SHOTS, 'phone', `${id}.jpg`), type: 'jpeg', quality: 70, fullPage: true, clip: { x: 0, y: 0, width: 390, height: Math.min(1500, await viewer.evaluate(() => document.documentElement.scrollHeight)) } });
    }
    report[id] = row;
    writeFileSync(path.join(SHOTS, 'match-report.json'), JSON.stringify(report, null, 1));
    const bad = [1440, 390].filter((w) => row[w].overflow > 2 || row[w].overlaps.length || row[w].broken).map((w) => `${w}: 넘침 ${row[w].overflow} 겹침 ${row[w].overlaps.length} 깨진사진 ${row[w].broken}`);
    log(`${id} ${/못했|빠졌/.test(note) ? note : 'ok'} ${bad.join(' / ')} ${outside.length ? `밖 ${outside.length}` : ''}`);
  }
  log(`화면 오류 ${ed.errors.length}${ed.errors.length ? `: ${ed.errors[0]}` : ''}`);

  // 목록 그림(왼쪽) ↔ 눌러 그려진 화면(오른쪽)을 8개씩 묶는다
  const url = (p) => pathToFileURL(p).href;
  for (let s = 0; s * 8 < ids.length; s++) {
    const rows = ids.slice(s * 8, s * 8 + 8).map((id) => `<div class="c"><b>${id}</b><img src="${url(path.join(WEB, 'public/builder/designs', `${id}.webp`))}"><img src="${url(path.join(SHOTS, 'pairs', `${id}.png`))}"></div>`).join('');
    const file = path.join(SHOTS, `sheet-${s + 1}.html`);
    writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:8px;background:#c9ced8;font:bold 14px sans-serif;width:1600px;display:grid;grid-template-columns:1fr 1fr;gap:8px}.c{background:#fff;padding:4px;display:grid;grid-template-columns:1fr 1fr;gap:4px;align-content:start}.c b{grid-column:1/3}img{width:100%;display:block}</style>${rows}`);
    await viewer.setViewportSize({ width: 1616, height: 900 });
    await viewer.goto(url(file), { waitUntil: 'load' });
    await viewer.screenshot({ path: path.join(SHOTS, `compare-${s + 1}.jpg`), type: 'jpeg', quality: 85, fullPage: true });
  }
  log('끝');
} finally {
  await browser.close();
  await server.stop();
}
