// /my 템플릿 누르기: 하나씩 그려지는지, 되돌리기 한 번·다시하기 한 번, 그리는 중 잠금·새로고침, '동작 줄이기', 걸린 시간 (T-358).
// 실행(개발서버, apps/web 에서): SHOTS_DIR=<폴더> [SERVER=start] node e2e/template-draw.mjs
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Editor, T, WEB, launch, pageFrame, startServer, subtree, until } from './lib/editor-kit.mjs';

const SHOTS = path.resolve(process.env.SHOTS_DIR ?? path.join(WEB, '../../shots/template-draw'));
mkdirSync(SHOTS, { recursive: true });
const PARTS = path.join(WEB, 'public/builder/parts');
const RUN = Date.now().toString(36).slice(-5);
const log = (m) => console.log(`[draw] ${m}`);
const report = {};

/** 부품의 요소 수 (만드는 명령 수와 같은 셈) */
const elements = (id) => {
  let n = 0;
  const walk = (x) => { n++; x.kids?.forEach(walk); };
  JSON.parse(readFileSync(path.join(PARTS, `${id}.json`), 'utf8')).sections.forEach((s) => walk(s.root));
  return n;
};
const sizes = JSON.parse(readFileSync(path.join(PARTS, 'index.json'), 'utf8')).map((d) => [d.id, elements(d.id)]).sort((a, b) => a[1] - b[1]);
const [SMALL, BIG] = [sizes[0], sizes.at(-1)];

/** 덮개 창이 열리고 닫힌 때를 적는다 */
const watchShield = (page) => page.evaluate(() => {
  window.__draw = [];
  const el = document.querySelector('[data-testid="editor3-template-shield"]');
  window.__watch?.disconnect();
  window.__watch = new MutationObserver(() => window.__draw.push([el.open, performance.now()]));
  window.__watch.observe(el, { attributes: true, attributeFilter: ['open'] });
});
const finished = (page) => page.evaluate(() => window.__draw.filter(([open]) => !open).length);

const content = async (ed) => {
  const d = await ed.doc();
  const frame = pageFrame(d);
  if (!frame) return { count: 0, sig: '' };
  const nodes = subtree(d, frame.id);
  return { count: nodes.length, sig: JSON.stringify(nodes.map((n) => [n.name, n.type, n.chars, n.b && [n.b.x, n.b.y, n.b.width, n.b.height].map(Math.round)])) };
};

const card = (ed, id) => ed.page.locator(`${T('editor3-template-card')}[data-design="${id}"]`);

/** 카드를 누르고 다 될 때까지. during 은 그리는 동안 되풀이해 부른다. */
async function pick(ed, id, { during } = {}) {
  await watchShield(ed.page);
  const counts = [];
  ed.acceptDialog = true;
  await card(ed, id).click();
  await until(async () => (await ed.page.evaluate(() => window.__draw.length)) > 0, { what: '그리기 시작' });
  ed.acceptDialog = false;
  let i = 0;
  while (!(await finished(ed.page))) {
    counts.push((await content(ed)).count);
    await during?.(i++);
    await ed.page.waitForTimeout(60);
  }
  const ms = await ed.page.evaluate(() => Math.round(window.__draw.at(-1)[1] - window.__draw[0][1]));
  const note = await ed.page.locator(T('editor3-panel-note')).textContent();
  assert.match(note, /바꿨어요/, note);
  assert.doesNotMatch(note, /빠졌어요/, note);
  return { ms, counts, after: await content(ed) };
}
const steps = (counts) => new Set(counts.filter((n) => n > 0)).size;

const server = await startServer(SHOTS);
const browser = await launch();
try {
  const ed = await Editor.open(browser, { base: server.base, editorPath: '/my', user: `draw${RUN}`, width: 1440, shots: SHOTS });

  await pick(ed, 'c02');
  await ed.waitSaved();
  const a = await content(ed);

  // 1) 하나씩 늘어난다 + 그리는 동안에는 아무것도 누를 수 없다
  const shots = [];
  let blocked = true;
  const b = await pick(ed, 'c18', {
    during: async (i) => {
      if (i === 2) {
        // 템플릿 카드·되돌리기를 눌러 본다 (덮개가 받아야 한다). 방금 누른 카드는 보이는 자리에 있다.
        for (const target of [card(ed, 'c18'), ed.page.locator(T('editor3-undo'))]) {
          const box = await target.boundingBox();
          assert.ok(box, '눌러 볼 단추가 안 보여요');
          const hit = await ed.page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.getAttribute('data-testid') ?? null, [box.x + box.width / 2, box.y + box.height / 2]);
          if (hit !== 'editor3-template-shield') blocked = hit;
          await ed.page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        }
        await ed.page.keyboard.press('Control+z');
        await ed.page.keyboard.press('Escape');
      }
      if (i % 3 === 1 && shots.length < 6) {
        const file = path.join(SHOTS, `drawing-c18-${shots.length + 1}.png`);
        await ed.page.screenshot({ path: file });
        shots.push(file);
      }
    },
  });
  await ed.page.screenshot({ path: path.join(SHOTS, 'drawing-c18-done.png') });
  assert.equal(blocked, true, '그리는 동안 다른 카드·되돌리기를 누를 수 있었어요');
  // 첫 장면은 옛 화면일 수 있다 (옛 틀을 지우기 전)
  const grown = b.counts.filter((n) => n !== a.count);
  assert.ok(steps(grown) >= 5, `요소가 차례로 늘지 않았어요: ${b.counts}`);
  assert.ok(grown.every((n, i) => !i || n >= grown[i - 1]), `그리는 중에 줄었어요: ${b.counts}`);
  report.drawing = { design: 'c18', counts: b.counts, final: b.after.count, ms: b.ms };
  log(`c18 ${b.ms}ms 장면 ${b.counts.join(' → ')} → ${b.after.count}`);

  // 2) 되돌리기 한 번 = 바꾸기 전, 다시하기 한 번 = 새 화면
  await ed.page.locator(T('editor3-undo')).click();
  await until(async () => (await content(ed)).sig === a.sig, { timeout: 15000, what: '되돌리기 한 번에 이전 화면' });
  await ed.page.locator(T('editor3-redo')).click();
  await until(async () => (await content(ed)).sig === b.after.sig, { timeout: 15000, what: '다시하기 한 번에 새 화면' });
  report.undoRedo = 'ok';
  log('되돌리기 1번·다시하기 1번 맞음');

  // 3) 그리는 중에 새로고침 → 이전 저장 내용이 그대로 (새로 하나 넣고 저장된 것을 확인한 뒤)
  const kept = (await pick(ed, 'c03')).after;
  await ed.waitSaved();
  ed.acceptDialog = true;
  await card(ed, BIG[0]).click();
  await until(async () => { const c = (await content(ed)).count; return c > 3 && c !== kept.count; }, { timeout: 30000, every: 50, what: '그리는 중' });
  const mid = (await content(ed)).count;
  await ed.page.reload({ waitUntil: 'domcontentloaded' });
  ed.acceptDialog = false;
  await ed.waitReady();
  await until(async () => (await content(ed)).sig === kept.sig, { timeout: 30000, what: '새로고침 뒤 이전 저장 내용' }).catch(async (e) => {
    const now = JSON.parse((await content(ed)).sig || '[]');
    const was = JSON.parse(kept.sig);
    const at = was.findIndex((n, i) => JSON.stringify(n) !== JSON.stringify(now[i]));
    log(`다름: 저장 전 ${was.length}개, 지금 ${now.length}개, 처음 다른 곳 ${at}: ${JSON.stringify(was[at])} → ${JSON.stringify(now[at])}`);
    await ed.page.screenshot({ path: path.join(SHOTS, 'reload-fail.png') });
    throw e;
  });
  report.reload = { drawnAtReload: mid, ok: true };
  log(`그리는 중(요소 ${mid}) 새로고침 → 이전 내용 그대로`);

  // 4) 요소가 가장 적은/많은 디자인의 시간
  report.times = [];
  for (const [id, n] of [SMALL, BIG]) {
    const r = await pick(ed, id);
    report.times.push({ design: id, elements: n, ms: r.ms, frames: steps(r.counts) });
    log(`${id} 요소 ${n}개: ${r.ms}ms`);
  }
  assert.deepEqual(ed.errors, []);
  await ed.context.close();

  // 5) '동작 줄이기': 한 번에
  const calm = await Editor.open(browser, { base: server.base, editorPath: '/my', user: `calm${RUN}`, width: 1440, shots: SHOTS });
  await calm.page.emulateMedia({ reducedMotion: 'reduce' });
  const r = await pick(calm, BIG[0]);
  assert.ok(steps(r.counts.filter((n) => n !== r.after.count)) === 0, `'동작 줄이기'인데 중간 장면이 있어요: ${r.counts}`);
  report.reducedMotion = { design: BIG[0], ms: r.ms };
  log(`동작 줄이기: ${r.ms}ms, 한 번에`);
  log('통과');
} finally {
  writeFileSync(path.join(SHOTS, 'draw-report.json'), JSON.stringify(report, null, 1));
  await browser.close();
  await server.stop();
}
