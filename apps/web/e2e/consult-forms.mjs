// 상담 신청 잇기의 어려운 모양 (T-363 B).
//  1) /my 에서 그려진 상담 폼·채용 폼 부품을 전부 넣고 내보낸다 → 상담 폼마다 창을 여는 단추가 있고, 채용 폼은 안 건드리고, 다른 링크는 눌린다
//  2) 상담 폼 부품을 넣은 페이지의 글을 끌어 '자유 배치'(1199px 이하에서 쌓임)로 만들고 1440·1024·390 에서: 원래 자리 그대로, 단추·칸을 누르면 창이 열림
// 실행(개발서버, apps/web 에서): SHOTS_DIR=<폴더> [SERVER=start] node --experimental-strip-types e2e/consult-forms.mjs
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Editor, T, WEB, launch, startServer, until } from './lib/editor-kit.mjs';
import { planConsult, scan } from '../lib/service/figcraft-consult.ts';

const SHOTS = path.resolve(process.env.SHOTS_DIR ?? path.join(WEB, '../../shots/consult-forms'));
const log = (m) => console.log(`[forms] ${m}`);
const lib = JSON.parse(readFileSync(path.join(WEB, 'public/builder/parts/library.json'), 'utf8')).items;
const problems = [];

const server = await startServer(SHOTS);
const browser = await launch();

async function open(key) {
  const user = `forms${key}${Date.now().toString(36).slice(-4)}`;
  const context = await browser.newContext();
  const api = context.request;
  assert.equal((await api.get(`${server.base}/api/auth/fake-login?user=${user}`)).status(), 200);
  const state = await (await api.get(`${server.base}/api/editor/state`)).json();
  const applied = await (await api.post(`${server.base}/api/editor/design-apply`, { data: { site: state.site, academy: state.academy, id: 'c18', 지워도됨: true } })).json();
  const academy = { ...state.academy, 이름: '해솔수학전문학원', 전화: '031-555-0101', 주소: '경기도 수원시 팔달구 정조로 100, 2층' };
  assert.ok((await (await api.post(`${server.base}/api/editor/save`, { data: { site: applied.site, academy } })).json()).ok);
  await context.close();
  const ed = await Editor.open(browser, { base: server.base, editorPath: '/my', user, width: 1440, shots: SHOTS });
  await until(async () => /넣었어요/.test(await ed.page.locator(T('editor3-panel-note')).textContent()), { timeout: 180000, every: 300, what: '템플릿 채우기' });
  await ed.page.getByRole('tab', { name: '부품' }).click();
  return ed;
}

/** 부품 목록에서 이 부품을 찾아 '맨 아래에' 넣는다 */
async function put(ed, item) {
  const { page } = ed;
  const search = page.locator(T('editor3-parts-search'));
  if ((await search.inputValue()) !== item.type) {
    await search.fill(item.type);
    await sleep(600);
  }
  const card = page.locator(`${T('editor3-part-card')}:has(img[src$="${item.preview.slice(item.preview.lastIndexOf('/'))}"])`).first();
  for (let i = 0; i < 10 && !(await card.count()); i++) {
    const more = page.locator('.e3p-more').first();
    if (await more.count()) await more.click();
    else await sleep(500);
  }
  await page.locator(T('editor3-panel-note')).evaluate((el) => { el.textContent = ''; });
  await card.hover();
  await card.getByRole('button', { name: '맨 아래에' }).click();
  await until(async () => /넣었어요|못했어요/.test(await page.locator(T('editor3-panel-note')).textContent()), { timeout: 90000, every: 150, what: `${item.id} 넣기` });
  assert.match(await page.locator(T('editor3-panel-note')).textContent(), /넣었어요/, item.id);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 내보내기 → 상담 창을 넣기 전·후 파일 */
async function exported(ed, name) {
  const out = await ed.read('engine.execute', { command: 'file.exportSiteHtml' });
  const dir = path.join(SHOTS, name);
  mkdirSync(path.join(dir, 'assets'), { recursive: true });
  for (const a of out.assets ?? []) writeFileSync(path.join(dir, a.path), Buffer.from(a.data, 'base64'));
  copyFileSync(path.join(WEB, 'public/figcraft/fonts/PretendardVariable.ttf'), path.join(dir, 'font.ttf'));
  const html = out.html.replace(/<head\b[^>]*>/i, (m) => `${m}<style>@font-face{font-family:'Pretendard';src:url('font.ttf');font-weight:100 900}</style>`);
  const plan = planConsult(html, 'forms');
  writeFileSync(path.join(dir, 'before.html'), html);
  writeFileSync(path.join(dir, 'after.html'), plan.html);
  return { html, plan, before: pathToFileURL(path.join(dir, 'before.html')).href, after: pathToFileURL(path.join(dir, 'after.html')).href };
}

/** 모든 링크가 가운데를 누르면 자기 자신에게 눌리는지 (덮은 링크가 다른 링크를 가리지 않는지) */
const covered = (page) => page.evaluate(async () => {
  const bad = [];
  for (const a of document.querySelectorAll('a[href]')) {
    if (a.closest('.wbc, details') || !a.checkVisibility()) continue;
    a.scrollIntoView({ block: 'center', inline: 'center' });
    const r = a.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (hit && !a.contains(hit)) bad.push(`${a.getAttribute('href')} ${a.textContent.trim().slice(0, 15)} ← ${hit.className}`);
  }
  return bad;
});

try {
  // ── 1) 부품 전부 ──
  const parts = [...lib.filter((i) => i.type === '상담폼'), ...lib.filter((i) => i.type === '채용폼')];
  const ed = await open('all');
  for (const [i, p] of parts.entries()) {
    await put(ed, p);
    if ((i + 1) % 10 === 0) log(`부품 ${i + 1}/${parts.length} 넣음`);
  }
  const all = await exported(ed, 'all');
  await ed.context.close();
  const els = scan(all.plan.html);
  const root = els.find((e) => e.parent?.tag === 'body');
  const sections = root.kids.filter((e) => /^(sangdampom|caeyongpom)/.test(e.classes[0] ?? ''));
  assert.equal(sections.length, parts.length, `폼 구역 수 (${root.kids.map((k) => k.classes[0]).join(' ')})`);
  const within = (e) => [e, ...e.kids.flatMap(within)];
  parts.forEach((p, i) => {
    const inner = within(sections[i]);
    const buttons = inner.filter((e) => e.tag === 'a' && e.attrs.href === '#consult' && e.attrs.tabindex !== '-1').length;
    const fields = inner.filter((e) => e.tag === 'a' && e.attrs.tabindex === '-1').length;
    log(`${p.id}: 단추 ${buttons} 칸 ${fields}`);
    if (p.type === '상담폼' && !buttons) problems.push(`${p.id}: 창을 여는 단추가 없음`);
    if (p.type === '채용폼' && (buttons || fields)) problems.push(`${p.id}: 채용 폼을 건드림`);
  });
  const view = await browser.newPage();
  for (const width of [1440, 390]) {
    await view.setViewportSize({ width, height: 900 });
    await view.goto(all.after, { waitUntil: 'load' });
    await view.evaluate(() => document.fonts.ready);
    for (const b of await covered(view)) problems.push(`${width} 가려진 링크: ${b}`);
  }

  // ── 2) 자유 배치 ──
  const free = await open('free');
  await put(free, lib.find((i) => i.id === '상담폼-5'));
  const find = async () => {
    const d = await free.doc();
    const form = [...d.nodes.values()].find((n) => n.name === '상담폼');
    const inside = (n) => [n, ...n.children.map((id) => d.nodes.get(id)).flatMap(inside)];
    return inside(form).find((n) => n.name === '상담 신청' && n.chars);
  };
  const title = await find();
  const from = { x: title.b.x + 40, y: title.b.y + title.b.height / 2 };
  const m = await free.scrollTo(from);
  const s = m.screen(from);
  await free.page.mouse.move(s.x, s.y);
  await free.page.mouse.down();
  await free.page.mouse.move(s.x + 100, s.y + 4, { steps: 8 });
  await free.page.mouse.up();
  await free.frames(3);
  const movedBy = (await find()).b.x - title.b.x;
  assert.ok(Math.abs(movedBy) > 20, `글이 안 옮겨졌어요: ${movedBy}`);
  const ex = await exported(free, 'free');
  assert.match(ex.html, /@media \(max-width: 1199px\)/, '자유 배치 페이지가 아니에요');
  log(`자유 배치: 글을 ${Math.round(movedBy)}px 옮김, 1199px 쌓임 규칙 확인, 이음 ${ex.plan.linked.map((l) => l.text).join(' | ')}`);

  const rects = () => view.evaluate(() => [...document.body.querySelectorAll('*')]
    .filter((e) => !e.closest('.wbc, style') && !e.matches('.wbc-hit, .wbc-fab'))
    .map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(','); }));
  for (const width of [1440, 1024, 390]) {
    await view.setViewportSize({ width, height: 900 });
    await view.goto(ex.before, { waitUntil: 'load' });
    await view.evaluate(() => document.fonts.ready);
    const a = await rects();
    await view.goto(ex.after, { waitUntil: 'load' });
    await view.evaluate(() => document.fonts.ready);
    const b = await rects();
    const diff = a.filter((r, i) => r !== b[i]).length;
    if (a.length !== b.length || diff) problems.push(`자유 배치 ${width}: 자리 바뀜 ${diff}`);
    for (const c of await covered(view)) problems.push(`자유 배치 ${width} 가려진 링크: ${c}`);
    const section = view.locator('.sangdampom').first();
    for (const text of ['이름', '상담 신청하기']) {
      await view.goto(`${ex.after}#consult-closed`);
      const target = section.getByText(text, { exact: true });
      await target.scrollIntoViewIfNeeded();
      const box = await target.boundingBox();
      await view.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      if (!(await view.locator('#consult').isVisible())) problems.push(`자유 배치 ${width}: '${text}' 눌러도 안 열림`);
    }
    await view.goto(`${ex.after}#consult-closed`);
    await section.scrollIntoViewIfNeeded();
    await view.screenshot({ path: path.join(SHOTS, `free-${width}.png`) });
    log(`자유 배치 ${width}: 확인`);
  }
  await free.context.close();
  for (const p of problems) log(`!! ${p}`);
  log(`상담 폼 ${parts.filter((p) => p.type === '상담폼').length} · 채용 폼 ${parts.filter((p) => p.type === '채용폼').length} · 문제 ${problems.length}`);
  if (problems.length) process.exitCode = 1;
} finally {
  await browser.close();
  await server.stop();
}
