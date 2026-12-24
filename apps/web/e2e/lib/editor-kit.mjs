// /my(figcraft 편집 화면) e2e 공통 도구: 서버 띄우기, 브라우저, 진짜 마우스·키보드 조작, 문서 읽기, 벗어남 검사.
// 규칙: 편집기 제어 통로(window.figcraft)는 **읽기에만** 쓴다 (document.inspect, ui.inspect, view.get).
// 요소를 만들고 옮기고 고치는 일은 모두 page.mouse / page.keyboard 로 한다.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, openSync } from 'node:fs';
import { cp, mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { cpus, loadavg, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

export const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const T = (id) => `[data-testid="${id}"]`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 오류 글 → 판정. 서버가 바쁠 때(부하가 CPU 수 이상) 기다리다 시간이 다 된 것만 '시간 초과'로 따로 센다. 한가할 때는 실패 */
export const verdictOf = (message) =>
  /기다리다 멈춤|초 안에 안 끝남|넘김|Timeout \d+ms exceeded/.test(message) && loadavg()[0] >= cpus().length ? 'timeout' : 'fail';

/** 조건이 참이 될 때까지 기다린다 (고정 sleep 대신). 참이 된 값을 돌려준다. */
export async function until(fn, { timeout = 15000, every = 60, what = '조건' } = {}) {
  const end = Date.now() + timeout;
  let last;
  for (;;) {
    try {
      const v = await fn();
      if (v) return v;
    } catch (e) {
      last = e;
    }
    if (Date.now() > end) throw new Error(`기다리다 멈춤: ${what}${last ? ` (${String(last.message ?? last).slice(0, 160)})` : ''}`);
    await sleep(every);
  }
}

const freePort = () => new Promise((ok, no) => {
  const s = createServer();
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); });
  s.on('error', no);
});

/**
 * 시험 서버. BASE_URL 이 있으면 이미 떠 있는 서버를 쓴다 (그때는 WEBAY_DATA_DIR 도 같은 값이어야 자료 검사가 된다).
 * 공개까지 시험하려면 그 서버에도 STORE=file WEBAY_FAKE_AUTH=1 이 있어야 한다. WEBAY_TEST_PUBLISH_UNLOCK=1 은 공개를 다시 잠갔을 때도 시험이 돌게 한다.
 * 없으면 next dev(SERVER=start 면 미리 빌드한 next start)를 임시 자료 폴더로 띄운다. 운영 연결 값은 지운다.
 */
export async function startServer(shots) {
  if (process.env.BASE_URL) {
    return { base: process.env.BASE_URL.replace(/\/$/, ''), dataDir: process.env.WEBAY_DATA_DIR ?? null, stop: async () => {} };
  }
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const dataDir = await mkdtemp(path.join(tmpdir(), 'webay-my-'));
  const env = { ...process.env, WEBAY_DATA_DIR: dataDir, WEBAY_FAKE_AUTH: '1', WEBAY_TEST_PUBLISH_UNLOCK: '1', ROOT_DOMAIN: 'localhost', NEXT_TELEMETRY_DISABLED: '1' };
  for (const k of Object.keys(env)) {
    if (/^(NEXT_PUBLIC_)?SUPABASE_/.test(k) || /^VERCEL/.test(k) || k === 'BLOB_READ_WRITE_TOKEN' || k === 'STORE_BLOB_URL') delete env[k];
  }
  env.STORE = 'file';
  mkdirSync(shots, { recursive: true });
  const logFd = openSync(path.join(shots, `next-${port}.log`), 'w');
  const mode = process.env.SERVER === 'start' ? 'start' : 'dev';
  const next = spawn(path.join(WEB, 'node_modules/.bin/next'), [mode, '-p', String(port)], { cwd: WEB, env, stdio: ['ignore', logFd, logFd], detached: true });
  const stop = async () => {
    try { process.kill(-next.pid, 'SIGTERM'); } catch { /* 이미 종료 */ }
    await rm(dataDir, { recursive: true, force: true }).catch(() => {});
  };
  try {
    await until(async () => (await fetch(`${base}/`)).status < 500, { timeout: 240000, every: 500, what: '서버 뜨기' });
  } catch (e) {
    await stop();
    throw e;
  }
  return { base, dataDir, stop };
}

/** hideScrollbars=false 면 스크롤바가 자리를 차지한다 (스크롤바를 늘 보이게 쓰는 사용자 화면처럼) */
export async function launch({ hideScrollbars = true } = {}) {
  const chrome = process.env.CHROME_PATH ?? '/usr/bin/google-chrome';
  return chromium.launch({
    executablePath: existsSync(chrome) ? chrome : undefined,
    headless: true,
    ignoreDefaultArgs: hideScrollbars ? [] : ['--hide-scrollbars'],
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
}

/** 초안(figcraft-draft)을 다른 계정으로 복사한다. 템플릿을 시나리오마다 다시 넣지 않기 위한 준비용. */
export async function copyDraft(dataDir, from, to) {
  await cp(path.join(dataDir, 'sites', from, 'figcraft-draft'), path.join(dataDir, 'sites', to, 'figcraft-draft'), { recursive: true });
}

// ── 문서 읽기 ──

/** 문서 트리를 납작하게: {id, name, type, depth, parent, b:{x,y,width,height}, chars, fills, children:[id]} */
export function flatten(doc) {
  const page = (doc.pages ?? []).find((p) => p.id === doc.currentPage) ?? doc.pages?.[0];
  const nodes = new Map();
  const walk = (n, depth, parent) => {
    nodes.set(n.id, {
      id: n.id, name: n.name, type: n.type, depth, parent,
      b: n.absoluteBounds ?? null, chars: n.characters ?? null,
      fills: n.fills ? JSON.stringify(n.fills) : '', layout: n.layout ?? null,
      children: (n.children ?? []).map((c) => c.id),
    });
    for (const c of n.children ?? []) walk(c, depth + 1, n.id);
  };
  const top = (page?.children ?? []).map((c) => c.id);
  for (const c of page?.children ?? []) walk(c, 0, null);
  return { nodes, top, selection: doc.selection ?? [], textEdit: doc.textEdit ?? null, dirty: !!doc.dirty };
}

export const isText = (n) => /text/i.test(n.type);
export const hasImage = (n) => /"(type|kind)":"image"|imageHash|"image"/i.test(n.fills);
export const isShape = (n) => /rectangle|ellipse|polygon|star|line|vector/i.test(n.type);
export const bottom = (b) => b.y + b.height;
export const right = (b) => b.x + b.width;
export const center = (b) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
export const inside = (b, pt, m = 0) => pt.x >= b.x + m && pt.x <= right(b) - m && pt.y >= b.y + m && pt.y <= bottom(b) - m;

/** 페이지 틀: 맨 위 층의 첫 1440 폭 틀 */
export function pageFrame(d) {
  const tops = d.top.map((id) => d.nodes.get(id));
  return tops.find((n) => n.b && Math.abs(n.b.width - 1440) < 2) ?? tops[0] ?? null;
}
/** 페이지 틀 바로 아래 영역(섹션) */
export const sections = (d) => (pageFrame(d)?.children ?? []).map((id) => d.nodes.get(id)).filter((n) => n.b);
export const subtree = (d, id) => {
  const out = [];
  const go = (i) => { const n = d.nodes.get(i); if (!n) return; out.push(n); n.children.forEach(go); };
  go(id);
  return out;
};

const overflow = (b, p) => Math.max(p.x - b.x, p.y - b.y, right(b) - right(p), bottom(b) - bottom(p), 0);

/** 지금 페이지 밖으로 나간 것들: id → 벗어난 px. 페이지 틀 밖 맨 위 층 노드는 통째로 벗어난 것으로 본다. */
export function outsiders(d, frame = pageFrame(d)?.b) {
  const out = new Map();
  const pf = pageFrame(d);
  if (!frame || !pf) return out;
  for (const id of d.top) {
    if (id === pf.id) continue;
    const n = d.nodes.get(id);
    out.set(id, { id, name: n.name, type: n.type, px: n.b ? Math.round(overflow(n.b, frame)) : 0, topLevel: true });
  }
  const go = (id) => {
    const n = d.nodes.get(id);
    if (n.b) {
      const px = overflow(n.b, frame);
      if (px > 1) {
        out.set(id, { id, name: n.name, type: n.type, px: Math.round(px), topLevel: false });
        return; // 안쪽은 따로 세지 않는다
      }
    }
    n.children.forEach(go);
  };
  pf.children.forEach(go);
  return out;
}

/** 동작 전(before)과 견줘 새로 생긴 벗어남과 페이지 틀 변화 */
export function leaks(before, after) {
  const was = outsiders(before);
  const now = outsiders(after);
  const list = [...now.values()].filter((o) => !was.has(o.id) || o.px > was.get(o.id).px + 1);
  const a = pageFrame(before)?.b;
  const b = pageFrame(after)?.b;
  const frame = [];
  if (!b) frame.push('페이지 틀이 없어짐');
  else if (a) {
    if (Math.abs(a.x - b.x) > 1 || Math.abs(a.y - b.y) > 1) frame.push(`페이지 틀이 옮겨짐 (${a.x},${a.y} → ${b.x},${b.y})`);
    if (Math.abs(a.width - b.width) > 1) frame.push(`페이지 틀 폭이 바뀜 (${a.width} → ${b.width})`);
  }
  return { list, frame, pageGrew: a && b ? Math.round(b.height - a.height) : 0 };
}

export const signature = (d) => JSON.stringify([...d.nodes.values()].map((n) => [n.id, n.parent, n.b, n.chars, n.fills]));

/** 두 문서에서 자리가 바뀐(1px 넘게) 노드 id */
export function moved(before, after, skip = new Set()) {
  const out = [];
  for (const [id, n] of before.nodes) {
    if (skip.has(id) || !n.b) continue;
    const m = after.nodes.get(id)?.b;
    if (!m || ['x', 'y', 'width', 'height'].some((k) => Math.abs(m[k] - n.b[k]) > 1)) out.push({ id, name: n.name, from: n.b, to: m ?? null });
  }
  return out;
}

// ── 편집 화면 ──

/** 공개까지 하는 시험 계정의 학원 정보. 예시 학원 정보가 남으면 공개가 막히므로(T-366) 본인 값을 채워 둔다 */
export const MY_ACADEMY = { 이름: '해솔수학전문학원', 전화: '031-555-0101', 주소: '경기도 수원시 팔달구 정조로 100, 2층' };

/** 로그인한 계정의 학원 정보를 채운다. /my 를 열기 전에 부른다 (그래야 템플릿·부품이 본인 값으로 들어간다). */
export async function fillAcademy(api, base) {
  const state = await (await api.get(`${base}/api/editor/state`)).json();
  const res = await api.post(`${base}/api/editor/save`, { data: { site: state.site, academy: { ...state.academy, ...MY_ACADEMY } } });
  if (!res.ok()) throw new Error(`학원 정보 저장 실패 ${res.status()}`);
}

/** 휴대폰 칸은 처음에 꺼져 있다. 쓰는 시험은 편집기가 뜬 뒤 사람처럼 눌러 켠다 (브라우저에 기억돼 다시 열어도 켜져 있다) */
export async function showPhone(page) {
  const toggle = page.locator(T('editor3-phone-toggle'));
  if ((await toggle.getAttribute('aria-checked')) !== 'true') await toggle.click();
  await page.locator(T('editor3-phone-frame')).waitFor({ timeout: 10000 });
}

export class Editor {
  constructor(page, { base, editorPath }) {
    this.page = page;
    this.base = base;
    this.path = editorPath;
    this.errors = [];
    this.dialogs = [];
    // 확인 창은 시험이 일부러 누를 때만 '예' (잘못 누른 템플릿 카드가 내용을 바꾸지 않게)
    this.acceptDialog = false;
    page.on('pageerror', (e) => this.errors.push(String(e)));
    page.on('dialog', (d) => {
      this.dialogs.push(`${d.type()}: ${d.message()}`);
      (d.type() === 'beforeunload' || this.acceptDialog ? d.accept() : d.dismiss()).catch(() => {});
    });
  }

  static async open(browser, { base, editorPath, user, width, shots }) {
    const context = await browser.newContext({ viewport: { width, height: width >= 1440 ? 900 : 800 } });
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    const res = await context.request.get(`${base}/api/auth/fake-login?user=${user}`);
    if (res.status() !== 200) throw new Error(`가짜 로그인 실패 ${res.status()}`);
    const page = await context.newPage();
    const ed = new Editor(page, { base, editorPath });
    ed.context = context;
    ed.user = user;
    ed.width = width;
    ed.shots = shots;
    await ed.load();
    // 처음 열었을 때의 값을 남기고, 휴대폰 칸을 켠 화면에서 시험한다
    ed.phoneAtOpen = await page.locator(T('editor3-phone-toggle')).getAttribute('aria-checked');
    await showPhone(page);
    await ed.stableView();
    return ed;
  }

  async load() {
    await this.page.goto(`${this.base}${this.path}`, { waitUntil: 'domcontentloaded' });
    await this.waitReady();
  }

  async waitReady() {
    await until(() => this.page.evaluate(() => !!document.querySelector('[data-testid="editor3-canvas"], iframe[title="figcraft 편집기"]')?.contentWindow?.figcraft), { timeout: 120000, every: 200, what: '편집기 뜨기' });
    // 초안 복원이 끝나고
    await until(async () => {
      const s = this.page.locator(T('editor3-draft-status'));
      if (!(await s.count())) return true;
      return !/불러오는 중/.test((await s.first().textContent()) ?? '');
    }, { timeout: 60000, every: 200, what: '초안 불러오기' });
    await this.stableView();
  }

  /** 자동 맞춤이 끝나 시야가 가만해질 때까지 */
  async stableView() {
    let prev = '';
    let same = 0;
    await until(async () => {
      const v = await this.view();
      const s = JSON.stringify([v.zoom, v.cx, v.cy, v.vw, v.vh]);
      same = s === prev ? same + 1 : 0;
      prev = s;
      return v.vw > 0 && same >= 4;
    }, { timeout: 30000, every: 200, what: '시야 고정' });
  }

  /** 휠은 여러 프레임에 걸쳐 부드럽게 움직인다. 시야가 멈출 때까지 */
  async settle() {
    let prev = '';
    let same = 0;
    let v;
    for (let i = 0; i < 80 && same < 2; i++) {
      v = await this.view();
      const s = JSON.stringify([v.zoom, v.cx, v.cy]);
      same = s === prev ? same + 1 : 0;
      prev = s;
    }
    return v;
  }

  /** 읽기 전용 제어 통로 */
  read(method, params = {}) {
    return this.page.evaluate(([m, p]) => document.querySelector('[data-testid="editor3-canvas"], iframe[title="figcraft 편집기"]').contentWindow.figcraft.request(m, p), [method, params]);
  }
  view() { return this.read('engine.execute', { command: 'view.get' }); }
  ui() { return this.read('ui.inspect'); }
  async doc() {
    return flatten(await this.read('document.inspect', { depth: 40, fields: ['id', 'name', 'type', 'absoluteBounds', 'characters', 'fills', 'layout'] }));
  }
  /** 입력이 편집기에 반영되도록 n 프레임 (요청 하나가 프레임 하나를 돌린다) */
  async frames(n = 2) { for (let i = 0; i < n; i++) await this.ui(); }

  /** 캔버스의 화면 좌표 상자 (바깥 페이지 기준) */
  async canvas() {
    const frame = await this.page.locator(`${T('editor3-canvas')}, iframe[title="figcraft 편집기"]`).first().boundingBox();
    const [x0, y0, x1, y1] = (await this.ui()).canvas.rect;
    return { x: frame.x + x0, y: frame.y + y0, width: x1 - x0, height: y1 - y0, frame };
  }

  /** 페이지 좌표 ↔ 화면 좌표 (읽은 때의 시야 기준) */
  async mapper() {
    const [c, v] = [await this.canvas(), await this.view()];
    const ox = v.cx - v.vw / 2 / v.zoom;
    const oy = v.cy - v.vh / 2 / v.zoom;
    return {
      canvas: c, view: v,
      screen: (p) => ({ x: c.x + (p.x - ox) * v.zoom, y: c.y + (p.y - oy) * v.zoom }),
      page: (p) => ({ x: ox + (p.x - c.x) / v.zoom, y: oy + (p.y - c.y) / v.zoom }),
    };
  }

  /** 페이지 좌표의 점이 화면 가운데 근처에 오도록 휠로 민다 (진짜 휠) */
  async scrollTo(pt, at = { x: 0.5, y: 0.45 }, { centerX = false } = {}) {
    for (let i = 0; i < 12; i++) {
      const m = await this.mapper();
      const c = m.canvas;
      const s = m.screen(pt);
      const dx = s.x - (c.x + c.width * at.x);
      const dy = s.y - (c.y + c.height * at.y);
      // 가로는 페이지가 화면에서 벗어나지 않게 막혀 있어, 보이기만 하면 된다
      const okX = Math.abs(dx) < 40 || (!centerX && s.x > c.x + 40 && s.x < c.x + c.width - 40);
      if (okX && Math.abs(dy) < 40) return m;
      const was = JSON.stringify([m.view.cx, m.view.cy]);
      await this.page.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
      await this.page.mouse.wheel(okX ? 0 : dx, Math.abs(dy) < 40 ? 0 : dy);
      await this.frames(2);
      const now = await this.settle();
      if (JSON.stringify([now.cx, now.cy]) === was) break; // 새 편집기는 페이지 끝에서 더 안 밀린다
    }
    return this.mapper();
  }

  /** Ctrl+휠로 축소 (페이지 둘레에 빈 자리가 생기게) */
  async zoomTo(target) {
    for (let i = 0; i < 30; i++) {
      const v = await this.view();
      if (Math.abs(v.zoom - target) / target < 0.15) return v;
      const c = await this.canvas();
      await this.page.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
      await this.page.keyboard.down('Control');
      await this.page.mouse.wheel(0, v.zoom > target ? 60 : -60);
      await this.page.keyboard.up('Control');
      await this.frames(2);
      if ((await this.settle()).zoom === v.zoom) break; // 확대 제한에 닿음
    }
    return this.view();
  }

  async click(screen, { mods = [], count = 1 } = {}) {
    const { mouse, keyboard } = this.page;
    for (const k of mods) await keyboard.down(k);
    await mouse.move(screen.x, screen.y);
    await this.frames(1);
    for (let i = 1; i <= count; i++) {
      await mouse.down({ clickCount: i });
      await mouse.up({ clickCount: i });
      await this.frames(1);
    }
    for (const k of mods) await keyboard.up(k);
    await this.frames(2);
  }

  /** 진짜 마우스 끌기. during 은 놓기 직전에 부른다 (캡처·자리 선 확인). */
  async drag(from, to, { steps = 8, during } = {}) {
    const { mouse } = this.page;
    await mouse.move(from.x, from.y);
    await this.frames(1);
    await mouse.down();
    await this.frames(2);
    const nudge = { x: from.x + Math.sign(to.x - from.x || 1) * 8, y: from.y + Math.sign(to.y - from.y || 1) * 8 };
    await mouse.move(nudge.x, nudge.y);
    await this.frames(1);
    for (let i = 1; i <= steps; i++) {
      await mouse.move(nudge.x + ((to.x - nudge.x) * i) / steps, nudge.y + ((to.y - nudge.y) * i) / steps);
      await this.frames(1);
    }
    await this.frames(1);
    let extra;
    if (during) extra = await during();
    await mouse.up();
    await this.frames(3);
    return extra;
  }

  /** 키보드가 편집기로 가게 (방금 바깥 단추를 눌렀으면 초점이 바깥에 있다). 편집기 안에 이미 있으면 그대로 둔다 */
  async focus() {
    await this.page.evaluate(() => {
      const f = document.querySelector('[data-testid="editor3-canvas"], iframe[title="figcraft 편집기"]');
      if (f && document.activeElement !== f) f.contentDocument.querySelector('canvas')?.focus();
    });
  }

  async press(key, times = 1) {
    await this.focus();
    for (let i = 0; i < times; i++) await this.page.keyboard.press(key);
    await this.frames(2);
  }

  /** 다음 누름이 두 번 누르기로 묶이지 않게 쉰다 (조건이 아니라 편집기의 두 번 누르기 시간) */
  async breakDoubleClick() {
    await this.page.waitForTimeout(400);
  }

  /** 노드의 자리(상자 안의 비율)를 화면에 보이게 하고 그 화면 좌표를 돌려준다. 없는 노드면 null */
  async reveal(id, at = { x: 0.5, y: 0.5 }) {
    const n = (await this.doc()).nodes.get(id);
    if (!n?.b) return null;
    const pt = { x: n.b.x + n.b.width * at.x, y: n.b.y + n.b.height * at.y };
    let m = await this.mapper();
    const s = m.screen(pt);
    const c = m.canvas;
    // 아래쪽 110px 은 떠 있는 도구 줄이 가린다
    if (s.x < c.x + 24 || s.x > c.x + c.width - 24 || s.y < c.y + 60 || s.y > c.y + c.height - 140) m = await this.scrollTo(pt);
    return m.screen(pt);
  }

  /**
   * 노드를 골라 낸다: 사용자처럼 한 번 누르고, 안 되면 Ctrl+누르기(안쪽까지 고르기). 그래도 그 노드가 아니면 false.
   * '한 번 눌러 골라짐' 자체는 e 의 one-click 이 따로 본다.
   */
  async select(id, at = { x: 0.5, y: 0.5 }) {
    await this.deselect();
    const to = await this.reveal(id, at);
    if (!to) return false;
    const picked = async () => {
      const sel = (await this.doc()).selection;
      return sel.length === 1 && sel[0] === id;
    };
    for (const mods of [[], ['Control']]) {
      await this.click(to, { mods });
      await this.breakDoubleClick();
      if (await picked()) return true;
      await this.deselect();
    }
    return false;
  }

  /** 고른 것이 없게 */
  async deselect() {
    for (let i = 0; i < 8; i++) {
      if (!(await this.doc()).selection.length) return;
      await this.press('Escape');
    }
  }

  /** 되돌리기를 눌러 before 모습까지. 못 돌아가거나, 그 전에 있던 것까지 지워지기 시작하면 false. */
  async undoTo(before, max = 40) {
    const want = signature(before);
    const missing = (d) => [...before.nodes.keys()].filter((id) => !d.nodes.has(id)).length;
    await this.press('Escape');
    let d = await this.doc();
    let was = missing(d);
    for (let i = 0; i < max; i++) {
      if (signature(d) === want) return true;
      await this.press('Control+z');
      d = await this.doc();
      if (missing(d) > was) return false;
      was = missing(d);
    }
    return signature(d) === want;
  }

  shot(name) {
    return this.page.screenshot({ path: path.join(this.shots, `${name}-${this.width}.png`) });
  }

  /** 정해 둔 이름의 최종 캡처: <SHOTS>/final/<이름>.png */
  final(name) {
    // next dev 의 왼쪽 아래 표시(N)는 가린다
    return this.page.screenshot({ path: path.join(this.shots, 'final', `${name}.png`), style: 'nextjs-portal{display:none}' });
  }

  /** 자동 저장이 끝날 때까지 (화면 글 '저장됨', 편집기 '바뀜' 꺼짐) */
  async waitSaved() {
    await until(async () => {
      const d = await this.read('document.inspect', { depth: 0 });
      const s = this.page.locator(T('editor3-draft-status'));
      const text = (await s.count()) ? await s.first().textContent() : '저장됨';
      if (/저장 실패/.test(text)) throw new Error(`저장 실패: ${text}`);
      return !d.dirty && /저장됨/.test(text);
    }, { timeout: 60000, every: 300, what: '자동 저장' });
  }

  close() { return this.context.close(); }
}
