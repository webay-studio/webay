// /my 실제 누르기 시험 시나리오 a~f. 조작은 진짜 마우스·키보드, 제어 통로는 읽기에만 (editor-kit.mjs).
// 각 시나리오는 run(ctx) 하나. ctx: { browser, server, view, out(결과 적기), open(), fresh(), shots, run }
import { createHash, randomBytes } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import {
  T, until, pageFrame, sections, subtree, isText, hasImage, leaks, signature, moved, center, right, bottom,
} from './editor-kit.mjs';

const VISIBLE_MIN = 100; // c: 페이지가 화면에 '남아 있다' = 캔버스와 겹치는 가로·세로가 이 px 이상
const FAR = 900; // b: '멀리 끌기' 화면 px

const area = (n) => n.b.width * n.b.height;
const biggest = (list) => list.sort((a, b) => area(b) - area(a));

/** 시험할 요소 고르기: 글과 큰 사진이 같이 있는 영역(첫 화면)에서 */
export function pick(d) {
  const secs = sections(d);
  const banner = secs.find((s) => { const t = subtree(d, s.id); return t.some((n) => hasImage(n) && n.b && area(n) > 50000) && t.some(isText); }) ?? secs[0];
  if (!banner) return {};
  const inBanner = subtree(d, banner.id).filter((n) => n.b);
  const photo = biggest(inBanner.filter(hasImage))[0] ?? biggest([...d.nodes.values()].filter((n) => n.b && hasImage(n) && n.depth > 0))[0];
  const texts = biggest(inBanner.filter(isText));
  const headline = texts[0];
  const para = texts.find((n) => n !== headline && n.b.width > 120) ?? texts[1] ?? headline;
  return { banner, photo, headline, para };
}

/** 영역 빈 곳에 도형을 진짜로 그린다 (R 누르고 끌기). 그린 노드를 돌려준다. */
async function drawShape(ed) {
  const d = await ed.doc();
  const { banner } = pick(d);
  if (!banner) return null;
  await ed.deselect();
  // 글이 든 세로 칸의 빈 자리에서 그린다 (가로로 늘어선 상자에 그리면 그리기만으로 옆 요소가 밀린다)
  const column = d.nodes.get(pick(d).headline.parent);
  const p1 = { x: right(column.b) - 220, y: bottom(column.b) - 16 };
  await ed.scrollTo({ x: p1.x, y: p1.y });
  const m = await ed.mapper();
  await ed.press('r');
  await ed.drag(m.screen(p1), m.screen({ x: p1.x + 200, y: p1.y + 80 }), { steps: 4 });
  await ed.press('Escape');
  const after = await ed.doc();
  return [...after.nodes.values()].find((n) => !d.nodes.has(n.id)) ?? null;
}

export function within(promise, ms, what) {
  let timer;
  promise.catch(() => {});
  return Promise.race([promise, new Promise((_, no) => { timer = setTimeout(() => no(new Error(what)), ms); })]).finally(() => clearTimeout(timer));
}

/** 벗어남 판정 한 건: act() 앞뒤 문서를 견주고, 되돌려 놓는다 */
async function leakPath(ctx, state, { id, name, expectChange = true, act, keep }) {
  let { ed } = state;
  const started = Date.now();
  const run = async () => {
    // 앞 경로가 남긴 것이 있으면 처음 모습으로 다시 열고 시작한다 (경로끼리 영향이 없게)
    if (signature(await ed.doc()) !== state.base) {
      await state.reset();
      ed = state.ed;
    }
    const before = await ed.doc();
    const note = (await act()) ?? '';
    const after = await ed.doc();
    const L = leaks(before, after);
    const changed = signature(before) !== signature(after);
    const lost = keep !== undefined && !after.nodes.has(keep);
    const worst = Math.max(0, ...L.list.map((o) => o.px));
    const parts = [];
    if (L.list.length) parts.push(`밖으로: ${L.list.slice(0, 4).map((o) => `${o.name}(${o.type}) ${o.px}px${o.topLevel ? ' 페이지 틀 밖 맨 위 층' : ''}`).join(', ')}${L.list.length > 4 ? ` 외 ${L.list.length - 4}` : ''}`);
    if (L.frame.length) parts.push(L.frame.join(', '));
    if (L.pageGrew) parts.push(`페이지 높이 ${L.pageGrew > 0 ? '+' : ''}${L.pageGrew}`);
    if (lost) parts.push('요소가 없어짐');
    if (changed && keep !== undefined && after.nodes.has(keep)) {
      const a = before.nodes.get(keep);
      const b = after.nodes.get(keep);
      if (a && a.parent !== b.parent) parts.push('다른 상자로 옮겨 감');
      else if (a?.parent != null && String(before.nodes.get(a.parent).children) !== String(after.nodes.get(a.parent)?.children)) parts.push('순서만/순서도 바뀜');
    }
    if (note) parts.push(note);
    const verdict = L.list.length || L.frame.length || lost ? 'fail' : !changed && expectChange ? 'noop' : 'pass';
    ctx.out({ id, name, verdict, leak: L.list.length + L.frame.length > 0, px: worst, ms: Date.now() - started, detail: parts.join(' · ') || (changed ? '안에 있음' : '안 바뀜') });
    if (verdict === 'fail' && ctx.shotLeaks) await ed.shot(`${ctx.case}-leak-${id}`);
    if (changed && !(await ed.undoTo(before, 30))) await state.reset();
  };
  try {
    await within(run(), 120000, '120초 안에 안 끝남 (화면이 멈춘 듯)');
  } catch (e) {
    ctx.out({ id, name, verdict: 'error', ms: Date.now() - started, detail: String(e.message ?? e).split('\n')[0].slice(0, 200) });
    await state.reset().catch(() => {});
  }
}

/** 요소를 고르고, 못 고르면 시험 오류로 */
async function need(ed, node, at) {
  if (!node) throw new Error('시험할 요소가 없어요');
  if (!(await ed.select(node.id, at))) throw new Error(`고르지 못했어요: ${node.name} (고른 것 ${JSON.stringify((await ed.doc()).selection)})`);
  return (await ed.doc()).nodes.get(node.id);
}

/** b 공통 준비: 편집 화면 + 그린 도형. reset() 은 새 초안으로 다시 연다. */
async function leakState(ctx) {
  const state = {};
  const setup = async () => {
    state.shape = await drawShape(state.ed);
    const d = await state.ed.doc();
    Object.assign(state, pick(d));
    state.shape = state.shape && d.nodes.get(state.shape.id);
    state.base = signature(d);
  };
  state.ed = await ctx.open();
  await setup();
  state.reset = async () => {
    state.ed = await ctx.fresh(state.ed);
    await setup();
  };
  return state;
}

const ELEMENTS = [['text', '글', (s) => s.headline], ['photo', '사진', (s) => s.photo], ['shape', '도형', (s) => s.shape]];
const DIRS = [['left', '왼쪽', -1, 0, '왼쪽으로'], ['right', '오른쪽', 1, 0, '오른쪽으로'], ['up', '위', 0, -1, '위로'], ['down', '아래', 0, 1, '아래로']];

/** 페이지 전체가 둘레 빈 자리와 함께 보이게 축소 */
async function zoomOutWholePage(ed) {
  const d = await ed.doc();
  const f = pageFrame(d).b;
  const c = await ed.canvas();
  await ed.zoomTo(Math.min((c.width * 0.5) / f.width, (c.height * 0.6) / f.height));
  await ed.scrollTo(center(pageFrame(await ed.doc()).b), { x: 0.5, y: 0.5 });
}

// ── b1: 끌기 ──
async function b1(ctx) {
  const s = await leakState(ctx);
  // 화면 맞춤 그대로 (사용자가 흔히 하는 끌기): 옆 칸·휴대폰 칸까지
  for (const [key, label, of, dx] of [['text', '글', (x) => x.headline, -700], ['photo', '사진', (x) => x.photo, 700]]) {
    await leakPath(ctx, s, {
      id: `fit-drag-${key}-${dx < 0 ? 'left' : 'right'}`,
      name: `${label} 끌기 ${dx < 0 ? '왼쪽 옆 칸' : '오른쪽 휴대폰 칸'}까지 (화면 맞춤)`,
      keep: of(s)?.id,
      act: async () => {
        const n = await need(s.ed, of(s));
        const m = await s.ed.mapper();
        const from = m.screen(center(n.b));
        await s.ed.drag(from, { x: from.x + dx, y: from.y + 30 });
      },
    });
  }
  // 축소해서 페이지 밖 빈 자리로 네 방향
  for (const [key, label, of] of ELEMENTS) {
    for (const [dir, , x, y, to_] of DIRS) {
      await leakPath(ctx, s, {
        id: `drag-${key}-${dir}`,
        name: `${label} 끌기 ${to_} 멀리`,
        keep: of(s)?.id,
        act: async () => {
          await zoomOutWholePage(s.ed);
          const n = await need(s.ed, of(s));
          const m = await s.ed.mapper();
          const f = pageFrame(await s.ed.doc()).b;
          const from = m.screen(center(n.b));
          const a = m.screen({ x: f.x, y: f.y });
          const z = m.screen({ x: right(f), y: bottom(f) });
          const to = { x: from.x, y: from.y };
          if (x) to.x = x < 0 ? a.x - 110 : z.x + 110;
          if (y) to.y = y < 0 ? a.y - 90 : z.y + 90;
          await s.ed.drag(from, to);
        },
      });
    }
  }
}

// ── b2: 크기 손잡이, 방향키, 페이지 틀 ──
const HANDLES = { right: [1, 0.5], left: [0, 0.5], bottom: [0.5, 1], br: [1, 1], tl: [0, 0] };

async function b2(ctx) {
  const s = await leakState(ctx);
  const resizes = [
    ['text', '글', (x) => x.headline, 'right', FAR, 0, '오른쪽 손잡이를 밖까지'],
    ['text', '글', (x) => x.headline, 'left', -FAR, 0, '왼쪽 손잡이를 밖까지'],
    ['photo', '사진', (x) => x.photo, 'br', FAR, 300, '오른쪽 아래 손잡이를 밖까지'],
    ['photo', '사진', (x) => x.photo, 'tl', -FAR, -500, '왼쪽 위 손잡이를 밖까지'],
    ['shape', '도형', (x) => x.shape, 'br', FAR, 300, '오른쪽 아래 손잡이를 밖까지'],
    ['shape', '도형', (x) => x.shape, 'tl', -FAR, -500, '왼쪽 위 손잡이를 밖까지'],
  ];
  for (const [key, label, of, h, dx, dy, ko] of resizes) {
    await leakPath(ctx, s, {
      id: `resize-${key}-${h}`,
      name: `${label} ${ko}`,
      keep: of(s)?.id,
      act: async () => {
        const n = await need(s.ed, of(s));
        const m = await s.ed.mapper();
        const [fx, fy] = HANDLES[h];
        const from = m.screen({ x: n.b.x + n.b.width * fx, y: n.b.y + n.b.height * fy });
        await s.ed.drag(from, { x: from.x + dx, y: from.y + dy });
      },
    });
  }
  for (const [key, label, of] of ELEMENTS) {
    for (const [dir, ko] of DIRS) {
      const arrow = `Arrow${dir[0].toUpperCase()}${dir.slice(1)}`;
      await leakPath(ctx, s, {
        id: `arrow-${key}-${dir}`,
        name: `${label} 방향키 ${ko} 여러 번 (Shift 포함)`,
        keep: of(s)?.id,
        act: async () => {
          await need(s.ed, of(s));
          await s.ed.press(arrow, 5);
          await s.ed.press(`Shift+${arrow}`, dir === 'down' ? 220 : 160);
        },
      });
    }
  }
  // 페이지 틀 자체: 이름표를 눌러 고른 뒤 옮기기·크기 바꾸기 (바뀌지 않아야 한다)
  for (const [id, name, part] of [['page-resize', '페이지 틀 손잡이로 크기 바꾸기', 'corner'], ['page-move', '페이지 틀 이름표 끌어 옮기기', 'label']]) {
    await leakPath(ctx, s, {
      id,
      name,
      expectChange: false,
      act: async () => {
        await s.ed.deselect();
        const f = pageFrame(await s.ed.doc()).b;
        await s.ed.scrollTo({ x: f.x + f.width / 2, y: f.y }, { x: 0.5, y: 0.3 });
        const m = await s.ed.mapper();
        const a = m.screen({ x: f.x, y: f.y });
        // 옮길 때는 모서리 손잡이에서 떨어진 글자 쪽을 잡는다
        const label = { x: a.x + (part === 'label' ? 20 : 10), y: a.y - 11 };
        await s.ed.click(label);
        const picked = (await s.ed.doc()).selection.includes(pageFrame(await s.ed.doc()).id);
        const corner = m.screen({ x: right(f), y: f.y });
        const from = part === 'corner' ? corner : label;
        await s.ed.drag(from, { x: from.x - 250, y: from.y - 120 });
        return picked ? '' : '이름표로 페이지 틀이 골라지지 않음';
      },
    });
  }
  await s.ed.close();
}

// ── b3: 붙여넣기·복제·오른쪽 칸·밖에 새로 만들기 ──

/** 오른쪽 칸(figcraft 가 그려서 DOM 이 없다)이 닫혀 있으면 연다. 칸의 왼쪽 끝과 폭을 돌려준다. */
async function openPanel(ed) {
  let c = await ed.canvas();
  if (c.frame.width - c.width < 150) {
    await ed.click({ x: c.x + 24, y: c.y + 77 });
    await ed.frames(3);
    c = await ed.canvas();
  }
  const left = c.x + c.width;
  const width = c.frame.x + c.frame.width - left;
  if (width < 150) throw new Error('오른쪽 칸을 열지 못했어요');
  return { left, width, top: c.frame.y };
}
async function closePanel(ed) {
  const c = await ed.canvas();
  if (c.width < 200) { await ed.click({ x: c.x + 24, y: c.y + 77 }); await ed.frames(3); }
}

const FIELDS = {
  x: { col: 0.25, rows: [199, 207, 191] },
  y: { col: 0.72, rows: [199, 207, 191] },
  size: { col: 0.72, rows: [449, 457, 441] },
};

/** 오른쪽 칸의 숫자 칸을 두 번 눌러 값을 넣는다. 문서가 바뀐 첫 줄에서 멈춘다. */
async function typeField(ed, node, field, value) {
  const { col, rows } = FIELDS[field];
  for (const row of rows) {
    await closePanel(ed);
    await need(ed, node);
    const before = signature(await ed.doc());
    const p = await openPanel(ed);
    await ed.click({ x: p.left + p.width * col, y: p.top + row }, { count: 2 });
    await ed.press('Control+a');
    await ed.page.keyboard.type(String(value));
    await ed.press('Enter');
    await ed.frames(2);
    if (signature(await ed.doc()) !== before) { await closePanel(ed); return ''; }
  }
  await closePanel(ed);
  return `오른쪽 칸 ${field === 'size' ? '글자 크기' : field.toUpperCase()} 칸에 넣어도 안 바뀜`;
}

async function setClipboard(ed, { text, png }) {
  await ed.page.evaluate(async ([text, png]) => {
    const w = document.querySelector('[data-testid="editor3-canvas"], iframe[title="figcraft 편집기"]').contentWindow;
    if (png) {
      const blob = new w.Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], { type: 'image/png' });
      await w.navigator.clipboard.write([new w.ClipboardItem({ 'image/png': blob })]);
    } else await w.navigator.clipboard.writeText(text);
  }, [text ?? null, png ?? null]);
}

export const pngBase64 = async (color, w = 640, h = 420) =>
  (await sharp({ create: { width: w, height: h, channels: 3, background: color } }).png().toBuffer()).toString('base64');

/** 마우스를 페이지 밖(왼쪽 빈 자리)에 두고 붙여넣기 */
async function pasteOutside(ed) {
  const m = await ed.mapper();
  const f = pageFrame(await ed.doc()).b;
  const a = m.screen({ x: f.x, y: f.y });
  await ed.page.mouse.move(Math.max(m.canvas.x + 6, a.x - 60), m.canvas.y + m.canvas.height / 2);
  await ed.frames(1);
  await ed.press('Control+v');
  await ed.frames(4);
}

async function b3(ctx) {
  const s = await leakState(ctx);
  for (const [key, label, of] of ELEMENTS) {
    await leakPath(ctx, s, {
      id: `paste-${key}`,
      name: `${label} 복사 → 페이지 밖에 마우스 두고 붙여넣기`,
      act: async () => {
        await zoomOutWholePage(s.ed);
        await need(s.ed, of(s));
        await s.ed.press('Control+c');
        await s.ed.deselect();
        await pasteOutside(s.ed);
      },
    });
  }
  await leakPath(ctx, s, {
    id: 'paste-far-view',
    name: '사진 복사 → 화면을 아래로 멀리 밀고 붙여넣기',
    act: async () => {
      await need(s.ed, s.photo);
      await s.ed.press('Control+c');
      await s.ed.deselect();
      const c = await s.ed.canvas();
      await s.ed.page.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
      for (let i = 0; i < 6; i++) await s.ed.page.mouse.wheel(0, 700);
      await s.ed.frames(4);
      await s.ed.press('Control+v');
      await s.ed.frames(4);
    },
  });
  await leakPath(ctx, s, {
    id: 'paste-external-text',
    name: '밖의 글(긴 한 줄)을 붙여넣기',
    act: async () => {
      await zoomOutWholePage(s.ed);
      await s.ed.deselect();
      await setClipboard(s.ed, { text: '밖에서 가져온 긴 한 줄 안내 글입니다 '.repeat(8) });
      await pasteOutside(s.ed);
    },
  });
  await leakPath(ctx, s, {
    id: 'paste-external-image',
    name: '밖의 사진(2000×900)을 붙여넣기',
    act: async () => {
      await zoomOutWholePage(s.ed);
      await s.ed.deselect();
      await setClipboard(s.ed, { png: await pngBase64('#c0392b', 2000, 900) });
      await pasteOutside(s.ed);
    },
  });
  for (const [key, label, of] of ELEMENTS) {
    await leakPath(ctx, s, {
      id: `dup-${key}`,
      name: `${label} 복제 (Ctrl+D 세 번)`,
      act: async () => {
        await need(s.ed, of(s));
        await s.ed.press('Control+d', 3);
      },
    });
  }
  await leakPath(ctx, s, {
    id: 'altdrag-photo',
    name: '사진 Alt 끌기로 페이지 밖에 복제',
    act: async () => {
      await zoomOutWholePage(s.ed);
      const n = await need(s.ed, s.photo);
      const m = await s.ed.mapper();
      const f = pageFrame(await s.ed.doc()).b;
      const from = m.screen(center(n.b));
      await s.ed.page.keyboard.down('Alt');
      await s.ed.drag(from, { x: m.screen({ x: right(f), y: 0 }).x + 100, y: from.y });
      await s.ed.page.keyboard.up('Alt');
      await s.ed.frames(2);
    },
  });
  const panel = [
    ['text', '글', (x) => x.headline, 'x', 99999], ['text', '글', (x) => x.headline, 'x', -99999],
    ['text', '글', (x) => x.headline, 'y', 99999], ['text', '글', (x) => x.headline, 'y', -99999],
    ['text', '글', (x) => x.headline, 'size', 900],
    ['shape', '도형', (x) => x.shape, 'x', 99999], ['shape', '도형', (x) => x.shape, 'y', -99999],
  ];
  for (const [key, label, of, field, value] of panel) {
    await leakPath(ctx, s, {
      id: `panel-${key}-${field}${value < 0 ? 'neg' : ''}`,
      name: `${label} 오른쪽 칸 ${field === 'size' ? '글자 크기' : field.toUpperCase()} = ${value}`,
      keep: of(s)?.id,
      act: () => typeField(s.ed, of(s), field, value),
    });
  }
  await leakPath(ctx, s, {
    id: 'draw-outside',
    name: '페이지 밖 빈 자리에 도형 그리기',
    expectChange: false,
    act: async () => {
      await zoomOutWholePage(s.ed);
      await s.ed.deselect();
      const m = await s.ed.mapper();
      const f = pageFrame(await s.ed.doc()).b;
      const a = m.screen({ x: f.x, y: f.y });
      await s.ed.press('r');
      await s.ed.drag({ x: a.x - 110, y: a.y + 60 }, { x: a.x - 30, y: a.y + 130 });
      await s.ed.press('Escape');
    },
  });
  await leakPath(ctx, s, {
    id: 'text-outside',
    name: '페이지 밖 빈 자리에 글 쓰기',
    expectChange: false,
    act: async () => {
      await zoomOutWholePage(s.ed);
      await s.ed.deselect();
      const m = await s.ed.mapper();
      const f = pageFrame(await s.ed.doc()).b;
      const a = m.screen({ x: f.x, y: f.y });
      await s.ed.press('t');
      await s.ed.click({ x: a.x - 90, y: a.y + 90 });
      await s.ed.page.keyboard.type('밖에 쓴 글');
      await s.ed.press('Escape', 2);
      await s.ed.press('v');
    },
  });
  await s.ed.close();
}

// ── a: 열기 ──
async function a(ctx) {
  await ctx.check('login-required', '로그인 안 했으면 /login', async () => {
    const context = await ctx.browser.newContext({ viewport: { width: ctx.view, height: 900 } });
    const page = await context.newPage();
    await page.goto(`${ctx.server.base}${ctx.editorPath}`, { waitUntil: 'domcontentloaded' });
    await until(() => /\/login/.test(page.url()), { timeout: 20000, what: '/login 이동' });
    const url = page.url();
    await context.close();
    return url.replace(ctx.server.base, '');
  });
  const ed = await ctx.open({ seed: false });
  await ed.shot(`a-open`);
  await ctx.check('page-shown', '편집 화면에 페이지(내용)가 떠 있음', async () => {
    const d = await ed.doc();
    const f = pageFrame(d);
    if (!f) throw new Error('페이지 틀이 없는 빈 화면');
    return `페이지 ${f.b.width}×${f.b.height}, 영역 ${sections(d).length}개`;
  });
  await ctx.check('fit-width', '페이지 폭이 편집 영역에 맞음', async () => {
    const f = pageFrame(await ed.doc())?.b;
    if (!f) throw new Error('페이지 틀이 없어 잴 수 없음');
    const m = await ed.mapper();
    const x0 = m.screen({ x: f.x, y: f.y }).x - m.canvas.x;
    const x1 = m.screen({ x: right(f), y: f.y }).x - m.canvas.x;
    const gap = m.canvas.width - (x1 - x0);
    if (x0 < -1 || x1 > m.canvas.width + 1 || gap > 80) throw new Error(`왼쪽 ${x0.toFixed(0)}px, 오른쪽 끝 ${x1.toFixed(0)}px, 편집 폭 ${m.canvas.width.toFixed(0)}px`);
    return `편집 폭 ${m.canvas.width.toFixed(0)}px 중 페이지 ${(x1 - x0).toFixed(0)}px`;
  });
  await ctx.check('phone-side', '휴대폰 미리보기가 오른쪽에 같이 보임 (내용 있음)', async () => {
    const canvas = await ed.page.locator(T('editor3-canvas')).boundingBox();
    const phoneLoc = ed.page.locator(T('editor3-phone-frame'));
    await phoneLoc.waitFor({ timeout: 5000 });
    const phone = await phoneLoc.boundingBox();
    if (!(canvas.x + canvas.width <= phone.x + 1)) throw new Error('휴대폰 화면이 오른쪽에 있지 않음');
    if (Math.abs(phone.width - 390) > 2 || phone.x + phone.width > ctx.view + 1) throw new Error(`휴대폰 폭 ${phone.width}, 오른쪽 끝 ${phone.x + phone.width}`);
    const text = await until(async () => (await ed.page.frameLocator(T('editor3-phone-frame')).locator('body').innerText()).replace(/\s+/g, ''), { timeout: 20000, what: '휴대폰 화면 내용' });
    return `편집 ${canvas.width}px, 휴대폰 ${phone.width}px, 글 ${text.length}자`;
  });
  await ctx.check('no-errors', '열 때 페이지 오류 없음', async () => {
    if (ed.errors.length) throw new Error(ed.errors.join(' | '));
    return '없음';
  });
  await ed.close();
}

// ── c: 시야 ──
async function visible(ed) {
  const f = pageFrame(await ed.doc()).b;
  const m = await ed.mapper();
  const p = m.screen({ x: f.x, y: f.y });
  const q = m.screen({ x: right(f), y: bottom(f) });
  const w = Math.max(0, Math.min(q.x, m.canvas.x + m.canvas.width) - Math.max(p.x, m.canvas.x));
  const h = Math.max(0, Math.min(q.y, m.canvas.y + m.canvas.height) - Math.max(p.y, m.canvas.y));
  return { w: Math.round(w), h: Math.round(h), zoom: m.view.zoom, top: p.y - m.canvas.y, canvas: m.canvas };
}

async function c(ctx) {
  const ed = await ctx.open();
  // 키보드(스페이스, Ctrl+-)가 편집기로 가도록 편집 영역 빈 자리를 한 번 누른다
  const focusCanvas = async () => {
    const k = await ed.canvas();
    await ed.click({ x: k.x + 6, y: k.y + k.height / 2 });
    await ed.deselect();
  };
  await focusCanvas();
  const home = await ed.view();
  const mid = async () => {
    const k = await ed.canvas();
    await ed.page.mouse.move(k.x + k.width / 2, k.y + k.height / 2);
    return k;
  };
  const wheel = async (dx, dy, n, key) => {
    await mid();
    if (key) await ed.page.keyboard.down(key);
    for (let i = 0; i < n; i++) { await ed.page.mouse.wheel(dx, dy); await ed.frames(1); }
    if (key) await ed.page.keyboard.up(key);
    await ed.frames(2);
    await ed.settle();
  };
  const panDrag = async (dx, dy, { key, button = 'left' } = {}) => {
    for (let i = 0; i < 4; i++) {
      const k = await mid();
      const from = { x: k.x + k.width / 2 - Math.sign(dx) * (k.width / 2 - 30), y: k.y + k.height / 2 - Math.sign(dy) * (k.height / 2 - 30) };
      if (key) await ed.page.keyboard.down(key);
      await ed.page.mouse.move(from.x, from.y);
      await ed.frames(1);
      await ed.page.mouse.down({ button });
      await ed.frames(1);
      for (let j = 1; j <= 4; j++) { await ed.page.mouse.move(from.x + (dx * j) / 4, from.y + (dy * j) / 4); await ed.frames(1); }
      await ed.page.mouse.up({ button });
      if (key) await ed.page.keyboard.up(key);
      await ed.frames(2);
    }
  };
  const paths = [
    ['wheel-left', '휠로 왼쪽으로 멀리', () => wheel(-900, 0, 8)],
    ['wheel-right', '휠로 오른쪽으로 멀리', () => wheel(900, 0, 8)],
    ['wheel-up', '휠로 위로 멀리', () => wheel(0, -900, 8)],
    ['wheel-down', '휠로 아래로 멀리', () => wheel(0, 900, 8)],
    ['shift-wheel', 'Shift+휠로 옆으로 멀리', () => wheel(0, 900, 8, 'Shift')],
    ['space-drag', '스페이스 누르고 끌어 밀기', async () => { await panDrag(600, 700, { key: 'Space' }); }],
    ['middle-drag', '가운데 단추로 끌어 밀기', async () => { await panDrag(-600, -700, { button: 'middle' }); }],
    ['zoom-out', 'Ctrl+휠 축소 끝까지', () => wheel(0, 400, 25, 'Control')],
    ['zoom-in', 'Ctrl+휠 확대 끝까지', () => wheel(0, -400, 25, 'Control')],
    ['key-zoom-out', 'Ctrl+- 여러 번', async () => { await mid(); await ed.press('Control+-', 20); }],
    ['key-zoom-in', 'Ctrl+= 여러 번', async () => { await mid(); await ed.press('Control+=', 20); }],
  ];
  const restore = async () => {
    await ed.zoomTo(home.zoom);
    await ed.scrollTo({ x: home.cx, y: home.cy }, { x: 0.5, y: 0.5 });
    const v = await visible(ed);
    if (v.w < VISIBLE_MIN || v.h < VISIBLE_MIN || Math.abs(v.zoom - home.zoom) / home.zoom > 0.2) await ed.load();
    await focusCanvas();
  };
  for (const [id, name, act] of paths) {
    await ctx.check(id, `${name} → 페이지가 화면에 남음`, async () => {
      const was = await ed.view();
      await act();
      const v = await visible(ed);
      const is = await ed.view();
      const still = Math.abs(was.cx - is.cx) < 0.5 && Math.abs(was.cy - is.cy) < 0.5 && Math.abs(was.zoom - is.zoom) < 0.001;
      const said = `겹침 ${v.w}×${v.h}px, 확대 ${(v.zoom * 100).toFixed(1)}%${still ? ' (화면이 안 움직임)' : ''}`;
      if (v.w < VISIBLE_MIN || v.h < VISIBLE_MIN) { await ed.shot(`c-${id}`); throw new Error(said); }
      return said;
    });
    await restore();
  }
  await ctx.check('fit-button', "'화면에 맞추기'로 돌아옴", async () => {
    await wheel(0, 900, 6);
    await wheel(0, -300, 4, 'Control');
    const btn = ed.page.locator(T('editor3-fit'));
    await btn.waitFor({ timeout: 2500 }).catch(() => { throw new Error('기능 없음: editor3-fit 단추'); });
    await btn.click();
    await ed.stableView();
    const v = await visible(ed);
    const f = pageFrame(await ed.doc()).b;
    const want = (v.canvas.width - 32) / f.width;
    await ed.shot('c-fit');
    if (Math.abs(v.zoom - want) > 0.02 || v.w < VISIBLE_MIN || v.h < VISIBLE_MIN) throw new Error(`확대 ${v.zoom.toFixed(3)} (맞춤 값 ${want.toFixed(3)}), 겹침 ${v.w}×${v.h}`);
    return `확대 ${v.zoom.toFixed(3)}, 페이지 위쪽 ${v.top.toFixed(0)}px`;
  });
  await ed.close();
}

// ── d: 자유 이동 ──
async function d(ctx) {
  const ed = await ctx.open();
  await ed.deselect();
  const base = await ed.doc();
  const { para } = pick(base);
  const move = { x: 120, y: 60 };
  let after;
  await ctx.check('drop-where-released', '영역 안 글을 끌면 놓은 자리에 있음', async () => {
    const n = await need(ed, para);
    const m = await ed.mapper();
    const from = m.screen(center(n.b));
    await ed.drag(from, { x: from.x + move.x * m.view.zoom, y: from.y + move.y * m.view.zoom }, { during: () => ed.shot('d-snapline') });
    after = await ed.doc();
    const got = after.nodes.get(para.id)?.b;
    if (!got) throw new Error('글이 없어짐');
    const dx = got.x - n.b.x;
    const dy = got.y - n.b.y;
    const tol = 8 / m.view.zoom + 2; // 맞춤선 당김만큼
    const said = `옮긴 거리 (${dx.toFixed(0)}, ${dy.toFixed(0)}) / 끈 거리 (${move.x}, ${move.y}), 허용 ±${tol.toFixed(0)}`;
    await ed.shot('d-dropped');
    if (Math.abs(dx - move.x) > tol || Math.abs(dy - move.y) > tol) throw new Error(said);
    return said;
  });
  await ctx.check('others-stay', '다른 요소는 안 움직임', async () => {
    if (!after || signature(after) === signature(base)) throw new Error('끌기로 바뀐 것이 없음');
    const list = moved(base, after, new Set(subtree(base, para.id).map((n) => n.id)));
    if (list.length) throw new Error(`${list.length}개 움직임: ${list.slice(0, 5).map((x) => `${x.name}#${x.id}`).join(', ')}`);
    return '움직인 것 없음';
  });
  await ctx.check('undo-once', '되돌리기 한 번에 원래대로', async () => {
    if (!after || signature(after) === signature(base)) throw new Error('끌기로 바뀐 것이 없음');
    await ed.press('Escape');
    const btn = ed.page.locator(T('editor3-undo'));
    const used = (await btn.count()) ? '단추' : 'Ctrl+Z';
    if (used === '단추') await btn.click(); else await ed.press('Control+z');
    await ed.frames(3);
    const now = await ed.doc();
    if (signature(now) !== signature(base)) throw new Error(`${used} 한 번으로 안 돌아옴 (다른 노드 ${moved(base, now).length}개)`);
    return used;
  });
  if (!(await ed.undoTo(base))) await ed.load();
  await ctx.check('edge-stop', '페이지 가장자리에서 멈춤', async () => {
    const n = await need(ed, para);
    const before = await ed.doc();
    const m = await ed.mapper();
    const from = m.screen(center(n.b));
    await ed.drag(from, { x: from.x - 600, y: from.y }, { during: () => ed.shot('d-edge-stop') });
    const now = await ed.doc();
    const L = leaks(before, now);
    await ed.shot('d-edge-dropped');
    if (L.list.length || L.frame.length) throw new Error(`밖으로 나감: ${L.list.map((o) => `${o.name} ${o.px}px`).join(', ')} ${L.frame.join(', ')}`);
    if (signature(before) === signature(now)) throw new Error('아무것도 안 움직임');
    return `글 왼쪽 끝 x=${now.nodes.get(para.id).b.x}`;
  });
  await ed.close();
}

// ── e: 고치기 ──
const textDeep = async (ed, node) => {
  // 사용자처럼: 누르고, 글 고치기가 열릴 때까지 두 번 누르기를 되풀이한다
  await ed.deselect();
  let m = await ed.mapper();
  const at = () => m.screen(center(node.b));
  if (at().y < m.canvas.y + 40 || at().y > m.canvas.y + m.canvas.height - 40) m = await ed.scrollTo(center(node.b));
  for (let i = 1; i <= 5; i++) {
    await ed.click(at(), { count: 2 });
    const d = await ed.doc();
    if (d.textEdit?.id === node.id) return i;
    await ed.frames(8); // 다음 누름이 세 번 누르기로 묶이지 않게
  }
  throw new Error('두 번 눌러도 글 고치기가 열리지 않음');
};

async function e(ctx) {
  const ed = await ctx.open();
  await ed.deselect();
  const base = await ed.doc();
  const { headline, photo } = pick(base);
  await ctx.check('edit-korean', '글 두 번 눌러 한글로 고치기', async () => {
    if (!headline) throw new Error('고칠 글이 없음');
    const n = await textDeep(ed, headline);
    await ed.press('Control+a');
    await ed.page.keyboard.type('새봄 한글 고치기 시험');
    await ed.frames(3);
    await ed.press('Escape');
    const got = (await ed.doc()).nodes.get(headline.id)?.chars;
    await ed.shot('e-korean');
    if (got !== '새봄 한글 고치기 시험') throw new Error(`글이 ${JSON.stringify(got)}`);
    return `두 번 누르기 ${n}회`;
  });
  await ctx.check('photo-replace', '사진 바꾸기', async () => {
    await need(ed, photo);
    const btn = ed.page.locator(T('photo-replace'));
    await btn.waitFor({ timeout: 2500 }).catch(() => { throw new Error('기능 없음: photo-replace 단추'); });
    const before = (await ed.doc()).nodes.get(photo.id);
    await ed.page.locator(T('photo-replace-input')).setInputFiles({ name: 'new.png', mimeType: 'image/png', buffer: Buffer.from(await pngBase64('#1e8449'), 'base64') });
    await until(async () => (await ed.doc()).nodes.get(photo.id)?.fills !== before.fills, { timeout: 20000, what: '사진이 바뀜' });
    const now = (await ed.doc()).nodes.get(photo.id);
    await ed.shot('e-photo');
    if (['x', 'y', 'width', 'height'].some((k) => Math.abs(now.b[k] - before.b[k]) > 1)) throw new Error('사진 자리·크기가 바뀜');
    return '같은 자리에서 사진만 바뀜';
  });

  // 영역 단추 줄: 둘째 영역을 골라서
  const order = async () => sections(await ed.doc()).map((s) => s.id);
  const pickSection = async (i) => {
    await ed.deselect();
    const s = sections(await ed.doc())[i];
    const pt = { x: s.b.x + 24, y: s.b.y + Math.min(s.b.height / 2, 120) };
    await ed.scrollTo(pt, { x: 0.5, y: 0.45 });
    const m = await ed.mapper();
    await ed.click({ x: m.screen(pt).x, y: m.screen(pt).y });
    const sel = (await ed.doc()).selection;
    if (sel[0] !== s.id) throw new Error(`영역이 안 골라짐 (고른 것 ${JSON.stringify(sel)}, 영역 ${s.id})`);
    return s.id;
  };
  const bar = async (testid) => {
    const btn = ed.page.locator(T(testid));
    await btn.waitFor({ timeout: 2500 }).catch(() => { throw new Error(`기능 없음: ${testid} 단추`); });
    await btn.click();
    await ed.frames(4);
  };
  let history = null;
  for (const [id, name, testid, judge] of [
    ['section-up', '영역 위로', 'section-up', (a0, a1, s) => a1.indexOf(s) === a0.indexOf(s) - 1 && a1.length === a0.length],
    ['section-down', '영역 아래로', 'section-down', (a0, a1, s) => a1.indexOf(s) === a0.indexOf(s) + 1 && a1.length === a0.length],
    ['section-duplicate', '영역 복제', 'section-duplicate', (a0, a1) => a1.length === a0.length + 1],
    ['section-delete', '영역 지우기', 'section-delete', (a0, a1, s) => a1.length === a0.length - 1 && !a1.includes(s)],
  ]) {
    await ctx.check(id, name, async () => {
      const s = await pickSection(1);
      const before = await ed.doc();
      const a0 = await order();
      await bar(testid);
      const a1 = await order();
      if (!judge(a0, a1, s)) throw new Error(`순서 ${a0} → ${a1}`);
      const L = leaks(before, await ed.doc());
      if (L.list.length || L.frame.filter((f) => !f.includes('높이')).length) throw new Error('페이지 밖으로 나감');
      history = { before, after: await ed.doc() };
      await ed.shot(`e-${id}`);
      return `${a0.length}개 → ${a1.length}개`;
    });
  }
  await ctx.check('undo-redo', '되돌리기·다시 (단추)', async () => {
    const undo = ed.page.locator(T('editor3-undo'));
    const redo = ed.page.locator(T('editor3-redo'));
    await undo.waitFor({ timeout: 2500 }).catch(() => { throw new Error('기능 없음: editor3-undo·editor3-redo 단추'); });
    if (!history) {
      const before = await ed.doc();
      await need(ed, pick(before).headline ?? headline);
      await ed.press('Control+d');
      history = { before, after: await ed.doc() };
      if (signature(history.after) === signature(before)) throw new Error('되돌릴 것을 만들지 못함');
    }
    await undo.click();
    await ed.frames(4);
    if (signature(await ed.doc()) !== signature(history.before)) throw new Error('되돌리기 뒤 모습이 다름');
    await redo.click();
    await ed.frames(4);
    if (signature(await ed.doc()) !== signature(history.after)) throw new Error('다시 뒤 모습이 다름');
    return '됨';
  });
  await ed.close();
}

// ── f: 공개·자료 지키기 ──
const sha = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 16);

/** 자료 폴더의 예전 저장 내용과 공개 파일 해시 */
async function hashes(dataDir, u, slug) {
  const out = {};
  const walk = async (rel) => {
    let entries;
    try { entries = await readdir(path.join(dataDir, rel), { withFileTypes: true }); } catch { return; }
    for (const ent of entries) {
      const r = `${rel}/${ent.name}`;
      if (ent.isDirectory()) await walk(r); else out[r] = sha(await readFile(path.join(dataDir, r)));
    }
  };
  for (const f of ['site.json', 'academy.json', 'meta.json']) {
    try { out[`sites/${u}/${f}`] = sha(await readFile(path.join(dataDir, 'sites', u, f))); } catch { /* 없음 */ }
  }
  await walk(`sites/${u}/images`);
  if (slug) await walk(`published/${slug}`);
  return out;
}
const changedKeys = (a0, a1) => Object.keys(a0).filter((k) => a0[k] !== a1[k]);

/** 공개하기: 단추를 누르고, 주소를 묻는 칸이 나오면 채운다. 공개 주소를 돌려준다. */
async function publish(ed, slug) {
  const linkSel = 'a[href^="http"][href*=".localhost"]';
  const field = ed.page.locator(T('editor3-slug'));
  if ((await field.count()) && (await field.first().isEditable()) && !(await field.first().inputValue())) await field.first().fill(slug);
  const btn = ed.page.locator(T('editor3-upload'));
  await btn.waitFor({ timeout: 5000 });
  await btn.click();
  let answered = false;
  await until(async () => {
    if (await ed.page.locator(linkSel).count()) return true;
    const dlg = ed.page.locator('[role="dialog"]');
    if (!answered && (await dlg.count())) {
      const input = dlg.locator('input').first();
      if (await input.count()) await input.fill(slug);
      await dlg.getByRole('button', { name: /공개|올리기|확인/ }).last().click();
      answered = true;
    }
    const said = (await ed.page.locator('[role="status"], [role="alert"]').allTextContents()).join(' ');
    const bad = said.match(/[^.]*(못했어요|문제|빠졌어요|올바르지|먼저)[^.]*\.?/);
    if (bad) throw new Error(`공개 실패: ${bad[0].trim()}`);
    return false;
  }, { timeout: 60000, every: 300, what: '공개 주소 나오기' });
  return ed.page.locator(linkSel).first().getAttribute('href');
}

/** 공개 주소를 1440·390 으로 열어 내용·가로 넘침 확인 */
async function openPublished(ctx, link, must, tag) {
  const said = [];
  for (const width of [1440, 390]) {
    const context = await ctx.browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 500 });
    const page = await context.newPage();
    const res = await page.goto(link, { waitUntil: 'load' });
    const got = await page.evaluate(() => ({ text: document.body.innerText.replace(/\s+/g, ''), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    await page.screenshot({ path: path.join(ctx.shots, `f-${tag}-${width}-from${ctx.view}.png`), fullPage: true });
    await context.close();
    if (res.status() !== 200) throw new Error(`${width}: ${res.status()}`);
    if (got.sw > got.cw + 1) throw new Error(`${width}: 가로 넘침 ${got.sw} > ${got.cw}`);
    if (must && !got.text.includes(must.replace(/\s+/g, ''))) throw new Error(`${width}: 새 내용 '${must}' 이 없음 (지금 ${got.text.slice(0, 60)})`);
    said.push(`${width} 열림`);
  }
  return said.join(', ');
}

async function editSomething(ed, words) {
  const { headline } = pick(await ed.doc());
  if (!headline) throw new Error('고칠 글이 없음');
  await textDeep(ed, headline);
  await ed.press('Control+a');
  await ed.page.keyboard.type(words);
  await ed.press('Escape');
  await ed.waitSaved();
}

async function f(ctx) {
  const { base, dataDir } = ctx.server;
  const stamp = `${ctx.view}${ctx.run}`;
  const user = `old${stamp}`;
  const slug = `old${stamp}`.toLowerCase();
  const academy = { 이름: '가나다수학학원', 전화: '031-777-8888' };
  // 예전 내용이 있고 이미 공개한 계정 만들기 (예전 편집 화면의 API)
  const context = await ctx.browser.newContext();
  const api = context.request;
  const must = async (res, what) => {
    const json = await res.json().catch(() => ({}));
    if (!res.ok() || json.ok === false) throw new Error(`${what}: ${res.status()} ${JSON.stringify(json).slice(0, 200)}`);
    return json;
  };
  let before = null;
  await ctx.check('seed-old', '준비: 예전 내용 저장 + 예전 방식으로 공개', async () => {
    if (!dataDir) throw new Error('WEBAY_DATA_DIR 이 없어 자료를 확인할 수 없음');
    await must(await api.get(`${base}/api/auth/fake-login?user=${user}`), '로그인');
    const state = await must(await api.get(`${base}/api/editor/state`), '예전 내용');
    await must(await api.post(`${base}/api/editor/save`, { data: { site: state.site, academy: { ...state.academy, ...academy } } }), '저장');
    await must(await api.post(`${base}/api/publish`, { data: { slug } }), '공개');
    await must(await api.get(`${base}/api/editor/state`), '다시 읽기');
    before = await hashes(dataDir, user, slug);
    return `파일 ${Object.keys(before).length}개`;
  });
  await context.close();

  if (before) {
    const ed = await ctx.open({ user, seed: false });
    await ed.shot('f-old-open');
    await ctx.check('start-has-academy', '시작 화면에 학원 이름·전화', async () => {
      const all = [...(await ed.doc()).nodes.values()].map((n) => n.chars ?? '').join(' ');
      const miss = Object.values(academy).filter((v) => !all.includes(v));
      if (miss.length) throw new Error(`없음: ${miss.join(', ')}${all ? '' : ' (빈 화면)'}`);
      return '둘 다 있음';
    });
    // 지금 화면처럼 빈 화면이면 템플릿을 눌러 시험을 이어 간다
    if (!pageFrame(await ed.doc())) await ctx.applyTemplate(ed);
    const words = `새 화면에서 고친 글 ${ctx.view}`;
    await ctx.check('autosave-keeps-old', '편집·자동 저장 뒤 예전 저장 내용·공개 파일이 그대로', async () => {
      await editSomething(ed, words);
      const changed = changedKeys(before, await hashes(dataDir, user, slug));
      if (changed.length) throw new Error(`바뀜: ${changed.join(', ')}`);
      return `${Object.keys(before).length}개 그대로`;
    });
    await ctx.check('publish-same-url', '공개하기 → 같은 주소에서 새 내용 (1440·390, 가로 넘침 없음)', async () => {
      const link = await publish(ed, slug);
      if (!link.includes(`//${slug}.`)) throw new Error(`주소가 다름: ${link}`);
      await ed.shot('f-published-editor');
      return `${link.replace(/:\d+/, '')} ${await openPublished(ctx, link, words, 'republish')}`;
    });
    await ctx.check('publish-keeps-old-docs', '공개 뒤에도 예전 저장 내용은 그대로', async () => {
      const keys = Object.keys(before).filter((k) => k.startsWith('sites/') && !k.endsWith('meta.json'));
      const now = await hashes(dataDir, user, slug);
      const changed = keys.filter((k) => now[k] !== before[k]);
      if (changed.length) throw new Error(`바뀜: ${changed.join(', ')}`);
      return `${keys.length}개 그대로`;
    });
    // 예전 편집 화면·관리·로그아웃으로 갈 수 있음
    for (const [id, name, testid, ok] of [
      ['link-manage', '내 학원 관리로 가기', 'my-manage', (u) => /\/my\/manage/.test(u)],
      ['link-classic', '예전 편집 화면으로 가기', 'my-classic', (u) => /\/my\/classic/.test(u)],
      ['link-logout', '로그아웃', 'my-logout', (u) => /\/login/.test(u)],
    ]) {
      await ctx.check(id, name, async () => {
        await ed.load();
        const more = ed.page.locator(T('my-more'));
        await more.waitFor({ timeout: 2500 }).catch(() => { throw new Error('기능 없음: my-more 단추'); });
        await more.click();
        const item = ed.page.locator(T(testid));
        await item.waitFor({ timeout: 2500 }).catch(() => { throw new Error(`기능 없음: ${testid}`); });
        const popup = ed.context.waitForEvent('page', { timeout: 3000 }).catch(() => null);
        await item.click();
        const target = await Promise.race([until(() => ok(ed.page.url()) && ed.page, { timeout: 30000, what: `${testid} 이동` }), popup.then((p) => p ?? new Promise(() => {}))]);
        await target.waitForLoadState('load');
        if (!ok(target.url())) throw new Error(`간 곳 ${target.url()}`);
        if (id === 'link-classic') await target.locator('iframe').first().waitFor({ timeout: 30000 });
        if (id === 'link-logout') {
          await target.goto(`${base}${ctx.editorPath}`);
          if (!/\/login/.test(target.url())) throw new Error('로그아웃 뒤에도 편집 화면이 열림');
        }
        await target.screenshot({ path: path.join(ctx.shots, `f-${id}-${ctx.view}.png`) });
        const went = new URL(target.url()).pathname;
        if (target !== ed.page) await target.close();
        return went;
      });
    }
    await ed.close();
  }

  // 처음 공개하는 계정: 주소를 정해 공개
  const nu = `new${stamp}`;
  const newSlug = `new${stamp}${randomBytes(2).toString('hex')}`.toLowerCase();
  const ed = await ctx.open({ user: nu, seed: false });
  if (!pageFrame(await ed.doc())) await ctx.applyTemplate(ed);
  await ctx.check('publish-first', '처음 계정: 주소를 정해 공개 → 열림', async () => {
    const words = `처음 공개하는 글 ${ctx.view}`;
    await editSomething(ed, words);
    const link = await publish(ed, newSlug);
    if (!link.includes(`//${newSlug}.`)) throw new Error(`주소가 다름: ${link}`);
    return openPublished(ctx, link, words, 'first');
  });
  await ed.close();
}

/** 시나리오 목록. b 는 b1·b2·b3 셋으로 나뉜다. seed: 템플릿 내용이 든 화면이 필요함 */
export const CASES = { a, b1, b2, b3, c, d, e, f };
