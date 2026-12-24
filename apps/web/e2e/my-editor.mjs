// /my 편집 화면을 진짜 마우스·키보드로 시험한다 (T-350). 시나리오 a~f, b 는 b1(끌기)·b2(크기·방향키)·b3(붙여넣기·복제·오른쪽 칸).
// 실행(개발서버, apps/web 에서):  SHOTS_DIR=<폴더> bash e2e/my-editor-run.sh   (묶음마다 팀 공용 잠금을 따로 잡고 하나씩)
// 한 번에 바로:                    SHOTS_DIR=<폴더> CASES=a VIEWS=1440 node e2e/my-editor.mjs
//   EDITOR_PATH=/my        시험할 화면 (지금 화면은 /editor3)
//   VIEWS=1440,1280        화면 폭
//   CASES=a,b,c,d,e,f,switch  시나리오 (b = b1,b2,b3, switch = e2e/my-switch.mjs)
//   PARALLEL=1             동시에 띄우는 브라우저 수. 개발 서버는 팀이 함께 써서 기본 1 (최대 4)
//   MERGE=1                돌리지 않고 <SHOTS>/result-*.json 을 모아 표만 다시 만든다
//   SERVER=start           미리 next build 한 것을 next start 로 (기본 next dev)
//   BASE_URL, WEBAY_DATA_DIR  이미 떠 있는 서버에 붙을 때 (자료 폴더는 서버와 같은 것)
//   SEED_DESIGN=c18        시험에 쓰는 템플릿 (학원 정보를 채운 계정에 넣는다)
//   ONLY=<정규식>          b 묶음에서 경로 id 가 맞는 것만 (다시 확인할 때)
//   STRICT=1               실패가 있으면 종료 코드 1
// f 는 my-switch.mjs 가 이미 보는 것(시작 화면의 학원 정보·더보기 메뉴·관리 덮어쓰기 확인·로그아웃)을 다시 만들지 않고, 그 시험(switch)을 그대로 돌린다.
// 최종 캡처: <SHOTS>/final/ 의 my-1440, my-1280, drag-guide, edge-stop, published-1440·768·390 (.png)
// 판정: 통과 / 실패 / 조작 안 됨(눌렀는데 아무것도 안 바뀜) / 칸이 없음(간편 모드가 숨긴 숫자 칸) / 시간 초과(서버가 바쁠 때 기다리다 멈춤. 다시 돌려도 같으면 실패로 본다) / 시험 오류
// 결과: <SHOTS>/result-<시나리오>-<폭>.json (항목마다 바로 저장), summary-<시각>.json·.md, 캡처 PNG
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, openSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { loadavg } from 'node:os';
import path from 'node:path';
import { Editor, T, WEB, copyDraft, fillAcademy, launch, pageFrame, startServer, until, verdictOf } from './lib/editor-kit.mjs';
import { CASES, within } from './lib/my-cases.mjs';

const EDITOR_PATH = process.env.EDITOR_PATH ?? '/my';
const VIEWS = (process.env.VIEWS ?? '1440,1280').split(',').map(Number).filter(Boolean);
const PARALLEL = Math.min(4, Math.max(1, Number(process.env.PARALLEL ?? 1)));
const DESIGN = process.env.SEED_DESIGN ?? 'c18';
const SHOTS = path.resolve(process.env.SHOTS_DIR ?? path.join(WEB, '../../shots/my-editor'));
const ASKED = [...new Set((process.env.CASES ?? 'a,b,c,d,e,f,switch').split(',').map((s) => s.trim()).filter(Boolean)
  .flatMap((s) => (s === 'b' ? ['b1', 'b2', 'b3'] : [s])))];
const NAMES = ASKED.filter((n) => n !== 'switch');
const unknown = NAMES.filter((n) => !CASES[n]);
if (unknown.length) throw new Error(`없는 시나리오: ${unknown.join(', ')}`);
const RUN = Date.now().toString(36).slice(-5);
const SEED_USER = `seed${RUN}`;
const WORD = { pass: '통과', fail: '실패', noop: '조작 안 됨', nofield: '칸이 없음(나갈 길 없음)', timeout: '시간 초과', error: '시험 오류' };
// 어느 편집기 빌드를 시험했는지 (wasm 파일 이름이 바뀌어야 새 빌드)
const BUILD = readdirSync(path.join(WEB, 'public/figcraft')).find((f) => f.endsWith('_bg.wasm')) ?? '?';
const log = (m) => console.log(`[my] ${m}`);

/** 화면의 템플릿 카드를 눌러 내용을 넣는다 (빈 화면인 지금 /editor3 용) */
async function applyTemplate(ed) {
  ed.acceptDialog = true;
  await ed.page.locator(`${T('editor3-template-card')}[data-design="${DESIGN}"]`).click();
  await until(() => ed.dialogs.length > 0, { timeout: 10000, what: '템플릿 확인 창' });
  ed.acceptDialog = false;
  await until(async () => /바꿨어요|못했어요/.test(await ed.page.locator(T('editor3-panel-note')).textContent()), { timeout: 120000, every: 200, what: '템플릿 넣기' });
  await ed.waitSaved();
  await ed.stableView();
}

mkdirSync(path.join(SHOTS, 'final'), { recursive: true });
const t0 = Date.now();
const results = [];
const times = [];
const MERGE = process.env.MERGE === '1';
let server = null;
if (!MERGE && NAMES.length) {
  server = await startServer(SHOTS);
  // 중간에 끊겨도 띄운 서버는 끈다
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { server.stop().finally(() => process.exit(1)); });
}
const open = (browser, view, user) => Editor.open(browser, { base: server.base, editorPath: EDITOR_PATH, user, width: view, shots: SHOTS });

if (server) try {
  // 준비: 쓸 화면과 API 를 한 번씩 불러 컴파일을 끝내고, 내용이 든 초안 한 벌을 만든다
  let seeded = false;
  {
    const browser = await launch();
    try {
      // 예시 학원 정보가 남으면 공개가 막힌다: 학원 정보를 채운 계정으로 초안을 만든다 (복사해 쓰는 계정에는 본인 값이 든 글이 간다)
      {
        const context = await browser.newContext();
        await context.request.get(`${server.base}/api/auth/fake-login?user=${SEED_USER}`);
        await fillAcademy(context.request, server.base);
        await context.close();
      }
      const ed = await open(browser, VIEWS[0], SEED_USER);
      await applyTemplate(ed); // 학원 정보가 있으면 기본 디자인으로 채워 열리므로 DESIGN 으로 바꾼다
      seeded = !!server.dataDir && existsSync(path.join(server.dataDir, 'sites', SEED_USER, 'figcraft-draft'));
      await ed.context.request.get(`${server.base}/api/editor/state`).catch(() => {});
      await ed.context.request.get(`${server.base}/login`).catch(() => {});
      await ed.close();
      log(`준비 ${((Date.now() - t0) / 1000).toFixed(0)}초 (${EDITOR_PATH}, ${seeded ? `${DESIGN} 초안을 만들어 씀` : '초안 복사 없음'})`);
    } finally {
      await browser.close();
    }
  }

  const tasks = VIEWS.flatMap((view) => NAMES.map((name) => ({ name, view })));
  const resultFile = (name, view) => path.join(SHOTS, `result-${name}-${view}.json`);

  async function runTask({ name, view }) {
    const started = Date.now();
    const mine = [];
    const browser = await launch(); // 클립보드가 섞이지 않게 시나리오마다 브라우저를 따로
    const user = `${name}${view}${RUN}`;
    let setup = 0;
    const out = (r) => {
      // load: 그때 서버가 얼마나 바빴는지 (시간 초과를 볼 때)
      const row = { case: name, view, load: Math.round(loadavg()[0]), ...r };
      mine.push(row);
      results.push(row);
      writeFileSync(resultFile(name, view), JSON.stringify({ case: name, view, editorPath: EDITOR_PATH, results: mine }, null, 1));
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
          const detail = String(e.message ?? e).split('\n')[0].slice(0, 300);
          out({ id, name: label, verdict: verdictOf(detail), ms: Date.now() - s, detail });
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
      const detail = String(e.message ?? e).split('\n')[0].slice(0, 300);
      out({ id: 'crash', name: '시나리오가 끝까지 못 감', verdict: verdictOf(detail) === 'timeout' ? 'timeout' : 'error', ms: Date.now() - started, detail });
    } finally {
      await browser.close().catch(() => {});
      const total = Date.now() - started;
      const time = { case: name, view, seconds: Math.round(total / 1000), setupSeconds: Math.round(setup / 1000) };
      times.push(time);
      writeFileSync(resultFile(name, view), JSON.stringify({ case: name, view, editorPath: EDITOR_PATH, ...time, results: mine }, null, 1));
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

// 전환 시험은 자기 서버를 띄운다. 서버를 둘 띄우면 .next 가 겹치므로 위 서버를 끈 뒤에 돌린다
if (!MERGE && ASKED.includes('switch') && !process.env.BASE_URL) {
  const started = Date.now();
  const logFile = path.join(SHOTS, 'my-switch.log');
  const fd = openSync(logFile, 'w');
  const env = { ...process.env, SHOTS_DIR: path.join(SHOTS, 'my-switch'), CHROME_PATH: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' };
  for (const k of Object.keys(env)) if (/^(NEXT_PUBLIC_)?SUPABASE_/.test(k) || k === 'BLOB_READ_WRITE_TOKEN' || k === 'STORE_BLOB_URL') delete env[k];
  const code = await new Promise((ok) => {
    const child = spawn(process.execPath, [path.join(WEB, 'e2e/my-switch.mjs')], { cwd: WEB, env, stdio: ['ignore', fd, fd] });
    const timer = setTimeout(() => child.kill('SIGTERM'), 420000);
    child.on('exit', (c) => { clearTimeout(timer); ok(c); });
  });
  const lines = readFileSync(logFile, 'utf8').trim().split('\n');
  const failed = lines.find((l) => /AssertionError|Error:/.test(l));
  const row = {
    case: 'switch', view: VIEWS[0], load: Math.round(loadavg()[0]), id: 'my-switch', name: 'e2e/my-switch.mjs (학원 정보 시작 화면·열기만으로 예전 자료 그대로·맨 위 줄·더보기·같은 주소 공개·관리 덮어쓰기 확인·로그아웃)',
    verdict: code === 0 ? 'pass' : verdictOf(failed ?? '시나리오가 7분을 넘김'), ms: Date.now() - started,
    detail: code === 0 ? `통과 (${Math.round((Date.now() - started) / 1000)}초)` : (failed ?? lines.at(-1) ?? `종료 ${code}`).slice(0, 300),
  };
  results.push(row);
  writeFileSync(path.join(SHOTS, `result-switch-${row.view}.json`), JSON.stringify({ case: 'switch', view: row.view, seconds: Math.round(row.ms / 1000), setupSeconds: 0, results: [row] }, null, 1));
  log(`switch ${WORD[row.verdict]} — ${row.name}: ${row.detail}`);
}

// 따로따로 돌린 결과를 모은다
if (MERGE) {
  for (const f of readdirSync(SHOTS).filter((f) => /^result-.*\.json$/.test(f)).sort()) {
    const got = JSON.parse(readFileSync(path.join(SHOTS, f), 'utf8'));
    results.push(...got.results);
    if (got.seconds !== undefined) times.push({ case: got.case, view: got.view, seconds: got.seconds, setupSeconds: got.setupSeconds });
  }
}

const count = (v) => results.filter((r) => r.verdict === v).length;
const views = [...new Set([...VIEWS, ...results.map((r) => r.view)])];
const summary = {
  editorPath: EDITOR_PATH, build: BUILD, views, cases: MERGE ? [...new Set(results.map((r) => r.case))] : ASKED, parallel: PARALLEL,
  // 모아 만들 때는 묶음에 걸린 시간의 합 (잠금을 기다린 시간은 빼고)
  seconds: MERGE ? times.reduce((a, t) => a + t.seconds, 0) : Math.round((Date.now() - t0) / 1000),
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
  `편집기 빌드: \`${BUILD}\``,
  '',
  `${Object.entries(WORD).map(([k, w]) => `${w} ${count(k)}`).join(' · ')} (${MERGE ? '묶음 시간 합' : '전체'} ${summary.seconds}초)`,
  '',
  `| 묶음 | 확인한 것 | ${views.join(' | ')} | 자세히 (${views[0]}) |`,
  `|---|---|${views.map(() => '---').join('|')}|---|`,
  ...[...rows.values()].sort((x, y) => x.case.localeCompare(y.case)).map((row) =>
    `| ${row.case} | ${esc(row.name)} | ${views.map((v) => (row.by[v] ? WORD[row.by[v].verdict] + (row.by[v].verdict === 'timeout' ? ` (부하 ${row.by[v].load})` : '') : '-')).join(' | ')} | ${esc(row.by[views[0]]?.detail ?? Object.values(row.by)[0].detail)} |`),
  '',
  '| 묶음 | 폭 | 걸린 초 | 그중 화면 열기 |',
  '|---|---|---|---|',
  ...summary.times.map((t) => `| ${t.case} | ${t.view} | ${t.seconds} | ${t.setupSeconds} |`),
  '',
].join('\n');
const tag = MERGE ? 'all' : `${ASKED.join('')}-${VIEWS.join('_')}`;
writeFileSync(path.join(SHOTS, `summary-${tag}.json`), JSON.stringify(summary, null, 1));
writeFileSync(path.join(SHOTS, `summary-${tag}.md`), md);
log(`${Object.entries(WORD).map(([k, w]) => `${w} ${count(k)}`).join(' · ')} · ${summary.seconds}초 → ${path.join(SHOTS, `summary-${tag}.md`)}`);
if (process.env.STRICT === '1' && results.some((r) => r.verdict !== 'pass' && r.verdict !== 'nofield')) process.exitCode = 1;
