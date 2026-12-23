// /my 편집 화면을 진짜 마우스·키보드로 시험한다 (T-350). 시나리오 a~f, b 는 b1(끌기)·b2(크기·방향키)·b3(붙여넣기·복제·오른쪽 칸).
// 실행(개발서버, apps/web 에서):  SHOTS_DIR=<폴더> node e2e/my-editor.mjs
//   EDITOR_PATH=/my        시험할 화면 (지금 화면은 /editor3)
//   VIEWS=1440,1280        화면 폭
//   CASES=a,b,c,d,e,f      시나리오 (b = b1,b2,b3)
//   PARALLEL=4             동시에 띄우는 브라우저 수 (최대 4)
//   SERVER=start           미리 next build 한 것을 next start 로 (기본 next dev)
//   BASE_URL, WEBAY_DATA_DIR  이미 떠 있는 서버에 붙을 때 (자료 폴더는 서버와 같은 것)
//   SEED_DESIGN=c18        화면이 비어 있으면 넣는 템플릿 (SEED=always 면 내용이 있어도 넣는다)
//   STRICT=1               실패가 있으면 종료 코드 1
// 결과: <SHOTS>/result-<시나리오>-<폭>.json (항목마다 바로 저장), summary-<시각>.json·.md, 캡처 PNG
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { Editor, T, WEB, copyDraft, launch, pageFrame, sections, startServer, until } from './lib/editor-kit.mjs';
import { CASES, within } from './lib/my-cases.mjs';

const EDITOR_PATH = process.env.EDITOR_PATH ?? '/my';
const VIEWS = (process.env.VIEWS ?? '1440,1280').split(',').map(Number).filter(Boolean);
const PARALLEL = Math.min(4, Math.max(1, Number(process.env.PARALLEL ?? 4)));
const DESIGN = process.env.SEED_DESIGN ?? 'c18';
const SHOTS = path.resolve(process.env.SHOTS_DIR ?? path.join(WEB, '../../shots/my-editor'));
const NAMES = [...new Set((process.env.CASES ?? 'a,b,c,d,e,f').split(',').map((s) => s.trim()).filter(Boolean)
  .flatMap((s) => (s === 'b' ? ['b1', 'b2', 'b3'] : [s])))];
const unknown = NAMES.filter((n) => !CASES[n]);
if (unknown.length) throw new Error(`없는 시나리오: ${unknown.join(', ')}`);
const RUN = Date.now().toString(36).slice(-5);
const SEED_USER = `seed${RUN}`;
const WORD = { pass: '통과', fail: '실패', noop: '조작 안 됨', error: '시험 오류' };
const log = (m) => console.log(`[my] ${m}`);

/** 화면의 템플릿 카드를 눌러 내용을 넣는다 (빈 화면인 지금 /editor3 용) */
async function applyTemplate(ed) {
  ed.acceptDialog = true;
  await ed.page.locator(`${T('editor3-template-card')}[data-design="${DESIGN}"]`).click();
  await until(async () => /바꿨어요|못했어요/.test(await ed.page.locator(T('editor3-panel-note')).textContent()), { timeout: 120000, every: 200, what: '템플릿 넣기' });
  await ed.waitSaved();
  await ed.stableView();
}

mkdirSync(SHOTS, { recursive: true });
const t0 = Date.now();
const server = await startServer(SHOTS);
// 중간에 끊겨도 띄운 서버는 끈다
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { server.stop().finally(() => process.exit(1)); });
const open = (browser, view, user) => Editor.open(browser, { base: server.base, editorPath: EDITOR_PATH, user, width: view, shots: SHOTS });
const results = [];
const times = [];

try {
  // 준비: 쓸 화면과 API 를 한 번씩 불러 컴파일을 끝내고, 내용이 든 초안 한 벌을 만든다
  let seeded = false;
  {
    const browser = await launch();
    try {
      const ed = await open(browser, VIEWS[0], SEED_USER);
      const empty = !pageFrame(await ed.doc()) || sections(await ed.doc()).length === 0;
      if (empty || process.env.SEED === 'always') {
        await applyTemplate(ed);
        seeded = !!server.dataDir && existsSync(path.join(server.dataDir, 'sites', SEED_USER, 'figcraft-draft'));
      }
      await ed.context.request.get(`${server.base}/api/editor/state`).catch(() => {});
      await ed.context.request.get(`${server.base}/login`).catch(() => {});
      await ed.close();
      log(`준비 ${((Date.now() - t0) / 1000).toFixed(0)}초 (${EDITOR_PATH}, ${seeded ? `빈 화면이라 ${DESIGN} 초안을 만들어 씀` : '화면에 내용이 있음'})`);
    } finally {
      await browser.close();
    }
  }

  const tasks = VIEWS.flatMap((view) => NAMES.map((name) => ({ name, view })));

  async function runTask({ name, view }) {
    const started = Date.now();
    const mine = [];
    const file = path.join(SHOTS, `result-${name}-${view}.json`);
    const browser = await launch(); // 클립보드가 섞이지 않게 시나리오마다 브라우저를 따로
    const user = `${name}${view}${RUN}`;
    let setup = 0;
    const out = (r) => {
      const row = { case: name, view, ...r };
      mine.push(row);
      results.push(row);
      writeFileSync(file, JSON.stringify({ case: name, view, editorPath: EDITOR_PATH, results: mine }, null, 1));
      log(`${name}@${view} ${WORD[row.verdict]} — ${row.name}: ${row.detail}`);
    };
    const seedFor = async (u) => {
      if (!seeded) return;
      await rm(path.join(server.dataDir, 'sites', u, 'figcraft-draft'), { recursive: true, force: true });
      await copyDraft(server.dataDir, SEED_USER, u);
    };
    const ensureContent = async (ed) => {
      if (!pageFrame(await ed.doc())) await applyTemplate(ed);
    };
    const ctx = {
      case: name, view, browser, server, shots: SHOTS, run: RUN, editorPath: EDITOR_PATH,
      shotLeaks: process.env.SHOT_LEAKS !== '0',
      out, applyTemplate,
      async check(id, label, fn) {
        const s = Date.now();
        try {
          const detail = await within(Promise.resolve(fn()), 120000, '120초 안에 안 끝남');
          out({ id, name: label, verdict: 'pass', ms: Date.now() - s, detail: detail ?? '' });
        } catch (e) {
          out({ id, name: label, verdict: 'fail', ms: Date.now() - s, detail: String(e.message ?? e).split('\n')[0].slice(0, 300) });
        }
      },
      /** 편집 화면 열기. seed: false 면 계정에 있는 그대로 */
      async open({ user: u = user, seed = true } = {}) {
        const s = Date.now();
        if (seed) await seedFor(u);
        const ed = await open(browser, view, u);
        if (seed) await ensureContent(ed);
        setup += Date.now() - s;
        return ed;
      },
      /** 망가진 화면을 버리고 처음 초안으로 다시 연다 */
      async fresh(old) {
        await old.close().catch(() => {});
        await seedFor(old.user);
        const ed = await open(browser, view, old.user);
        await ensureContent(ed);
        return ed;
      },
    };
    try {
      await within(CASES[name](ctx), 420000, '시나리오가 7분을 넘김');
    } catch (e) {
      out({ id: 'crash', name: '시나리오가 끝까지 못 감', verdict: 'error', ms: Date.now() - started, detail: String(e.message ?? e).split('\n')[0].slice(0, 300) });
    } finally {
      await browser.close().catch(() => {});
      const total = Date.now() - started;
      times.push({ case: name, view, seconds: Math.round(total / 1000), setupSeconds: Math.round(setup / 1000) });
      log(`== ${name}@${view} 끝: ${Math.round(total / 1000)}초 (열기 ${Math.round(setup / 1000)}초)`);
    }
  }

  const queue = [...tasks];
  await Promise.all(Array.from({ length: Math.min(PARALLEL, queue.length) }, async () => {
    while (queue.length) await runTask(queue.shift());
  }));
} finally {
  await server.stop();
}

const count = (v) => results.filter((r) => r.verdict === v).length;
const summary = {
  editorPath: EDITOR_PATH, views: VIEWS, cases: NAMES, parallel: PARALLEL,
  seconds: Math.round((Date.now() - t0) / 1000),
  counts: Object.fromEntries(Object.keys(WORD).map((k) => [k, count(k)])),
  times: times.sort((x, y) => x.case.localeCompare(y.case) || y.view - x.view),
  results,
};
// 경로마다 한 줄, 화면 폭은 칸으로
const rows = new Map();
for (const r of results) {
  const key = `${r.case}|${r.id}`;
  if (!rows.has(key)) rows.set(key, { case: r.case, name: r.name, by: {} });
  rows.get(key).by[r.view] = r;
}
const esc = (s) => String(s).replace(/\|/g, '/');
const md = [
  `# ${EDITOR_PATH} 실제 누르기 시험 결과`,
  '',
  `통과 ${count('pass')} · 실패 ${count('fail')} · 조작 안 됨 ${count('noop')} · 시험 오류 ${count('error')} (전체 ${summary.seconds}초)`,
  '',
  `| 묶음 | 확인한 것 | ${VIEWS.join(' | ')} | 자세히 (${VIEWS[0]}) |`,
  `|---|---|${VIEWS.map(() => '---').join('|')}|---|`,
  ...[...rows.values()].sort((x, y) => x.case.localeCompare(y.case)).map((row) =>
    `| ${row.case} | ${esc(row.name)} | ${VIEWS.map((v) => (row.by[v] ? WORD[row.by[v].verdict] : '-')).join(' | ')} | ${esc(row.by[VIEWS[0]]?.detail ?? Object.values(row.by)[0].detail)} |`),
  '',
  '| 묶음 | 폭 | 걸린 초 | 그중 화면 열기 |',
  '|---|---|---|---|',
  ...summary.times.map((t) => `| ${t.case} | ${t.view} | ${t.seconds} | ${t.setupSeconds} |`),
  '',
].join('\n');
const tag = `${NAMES.join('')}-${VIEWS.join('_')}`;
writeFileSync(path.join(SHOTS, `summary-${tag}.json`), JSON.stringify(summary, null, 1));
writeFileSync(path.join(SHOTS, `summary-${tag}.md`), md);
log(`통과 ${count('pass')} · 실패 ${count('fail')} · 조작 안 됨 ${count('noop')} · 시험 오류 ${count('error')} · ${summary.seconds}초 → ${path.join(SHOTS, `summary-${tag}.md`)}`);
if (process.env.STRICT === '1' && results.some((r) => r.verdict !== 'pass')) process.exitCode = 1;
