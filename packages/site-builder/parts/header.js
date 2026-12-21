// 머리글 휴대폰(390) 보정 (T-346). 부품 트리를 올리기 전에 한 번 손본다. 순수 함수 — 시험은 test/header.test.js.
//
// 왜 필요한가: 올리기(figcraft file.exportSiteHtml, crates/engine/src/dev/codegen/html.rs)는 폰(600px 이하)에서
//  ① 폭 360 넘는 가로 줄은 세로로 쌓고(flex-direction: column), 360 이하 줄만 한 줄로 두며(flex-wrap: wrap),
//  ② 줄 안에서 자동 배치 칸·고정 폭 글은 `width:100%` 라 줄을 하나씩 차지하고(전화 라벨·번호·'상담 신청'이 세로로 쌓임),
//  ③ 머리글의 `주 메뉴`(fold-…) 칸은 숨기고 그 부모 줄에 ☰ 서랍을 더하며(부모 줄의 자식은 width:auto !important 가 된다),
//  ④ 머리글 안에 `전체 메뉴…` 이름의 칸이 있으면 서랍을 만들지 않아 메뉴가 펼쳐진 채 나온다.
// 그래서 컴퓨터(1440) 자리는 그대로 두고 아래만 바꾼다 (좌표·색·글은 그대로).
//  - 장식 ☰ 단추('전체 메뉴…')를 뺀다 → 올리기가 ☰ 서랍을 만든다.
//  - ☰ 가 로고와 따로 빈 띠에 홀로 놓이면(로고 줄 + 메뉴만 있는 줄) 두 줄을 한 줄 묶음으로 만들어 ☰ 가 로고 옆에 온다.
//  - 작은 글 묶음(상단 띠·알약·아이콘·상담 버튼)은 '레이아웃 없는 고정 칸'으로 굳혀 폰에서 세로로 쌓이지 않게 한다.
//    ☰ 부모 줄의 직계 자식은 width:auto 가 되어 굳힌 칸이 0 폭으로 접히므로 한 겹 감싼다.
//  - 폭 360 넘는 띠는 폰에서 어차피 세로로 쌓이므로, 줄마다 한 묶음씩만 남게 이웃끼리 묶어 줄 수를 줄인다.

const MAX_W = 330; // 굳힐 묶음의 최대 폭 (폰 폭 390 − 여백)
const MAX_H = 120;
const MAX_GAP = 60; // 이보다 벌어진 가로 줄은 양끝 맞춤(space-between 흉내)이라 묶지 않는다

export const isFold = (n) => n?.k === 'frame' && (n.name === '주 메뉴' || /^fold-/.test(n.name ?? ''));
export const isBurger = (n) => /^전체 메뉴/.test(n?.name ?? '');
const isLogo = (n) => n?.k === 'frame' && n.name === 'a-logo';

/** 루트에서 pred 를 만족하는 첫 노드까지의 길(루트 … 노드). 없으면 null */
export function pathTo(node, pred) {
  if (pred(node)) return [node];
  for (const k of node.kids ?? []) {
    const p = pathTo(k, pred);
    if (p) return [node, ...p];
  }
  return null;
}
const has = (node, pred) => pathTo(node, pred) != null;

// ───────── 0) 겹친 링크 빼기 ─────────
const hasHref = (u) => typeof u === 'string' && u.trim() !== '';
/**
 * 링크 칸 안의 칸·사진·글 링크를 뺀다. 올리기는 링크를 <a> 로 쓰는데, <a> 안에 <a> 가 겹치면 브라우저가 바깥 <a> 를 일찍 닫아
 * 안쪽 칸들이 밖으로 쏟아진다 (c02 아이콘 칸 셋이 한 자리에 겹침). 바깥 링크가 안쪽을 이미 덮으므로 눌러서 가는 곳은 같다.
 */
export function dedupeLinks(n, inLink = false) {
  const linked = inLink || hasHref(n.href);
  const kids = (n.kids ?? []).map((k) => dedupeLinks(k, linked));
  let out = n;
  if (inLink && hasHref(n.href)) out = { ...out, href: null };
  if (inLink && n.k === 'text' && (n.links ?? []).length) out = { ...out, links: [] };
  if (kids.some((k, i) => k !== (n.kids ?? [])[i])) out = { ...out, kids };
  return out;
}

// ───────── 1) 장식 ☰ 단추 빼기 ─────────
const onlyBurger = (n) => isBurger(n) || (n.k === 'frame' && (n.kids ?? []).length === 1 && onlyBurger(n.kids[0]));
function dropBurgers(n) {
  if (n.k !== 'frame') return n;
  const before = n.kids ?? [];
  const gone = before.map(onlyBurger);
  let kids = before.filter((_, i) => !gone[i]).map(dropBurgers).filter((k) => !(k.k === 'frame' && !k.fill && !k.stroke && (k.kids ?? []).length === 0 && k.layout));
  if (kids.length === before.length && kids.every((k, i) => k === before[i])) return n;
  let layout = n.layout;
  // 가로 줄 끝(또는 처음)에서 빠진 칸의 폭+간격은 그쪽 안쪽 여백에 더한다: 가운데 맞춤 줄에서 남은 칸이 컴퓨터 폭 자리에서 밀리지 않게 (폰은 여백이 20 으로 잘려 영향 없음)
  if (layout?.mode === 'horizontal' && gone.some(Boolean) && !gone.every(Boolean)) {
    const first = gone.indexOf(false);
    const last = gone.lastIndexOf(false);
    const size = (from, to) => before.slice(from, to).reduce((s, k) => s + (k.w ?? 0) + (layout.gap ?? 0), 0);
    const pad = [...(layout.pad ?? [0, 0, 0, 0])];
    if (first > 0 && gone.slice(0, first).every(Boolean)) pad[3] += size(0, first);
    if (last < before.length - 1 && gone.slice(last + 1).every(Boolean)) pad[1] += size(last + 1, before.length);
    layout = { ...layout, pad };
  }
  return { ...n, ...(layout ? { layout } : {}), kids };
}

// ───────── 2) 로고 줄 + 메뉴만 있는 줄 → ☰ 가 로고 옆에 ─────────
const padOf = (n) => n.layout?.pad ?? [0, 0, 0, 0];

/**
 * 머리글 루트(세로)의 두 자식이 '로고만 든 줄'과 '메뉴(주 메뉴)만 든 줄(사슬)'이면 한 묶음(세로)으로 감싼다.
 * 사슬(바깥 띠 > 안쪽 줄 > 주 메뉴)은 주 메뉴 칸 하나로 합친다(여백·테두리 합산) — 컴퓨터 자리는 그대로, 폰에서는
 * 묶음이 한 줄(로고 + ☰)이 된다. 메뉴 줄에 배경색이 있으면(☰ 글자색이 로고 줄 바탕에서 안 보일 수 있어) 건드리지 않는다.
 */
export function mergeMenuRow(root) {
  const fp = pathTo(root, isFold);
  const lp = pathTo(root, isLogo);
  if (!fp || !lp) return root;
  let i = 0;
  while (i < fp.length - 1 && i < lp.length - 1 && fp[i + 1] === lp[i + 1]) i++;
  const C = fp[i];
  const cF = fp[i + 1];
  const cL = lp[i + 1];
  const F = fp[fp.length - 1];
  if (!cF || !cL || cF === cL || cF === F) return root;
  if (C.layout?.mode !== 'vertical') return root;
  const chain = fp.slice(i + 1, fp.length - 1); // 바깥 띠 … 주 메뉴의 부모
  const lchain = lp.slice(i + 1, lp.length - 1); // 로고 줄 … 로고의 부모
  const single = (c) => (c.kids ?? []).length === 1;
  if (!chain.every((c) => c.k === 'frame' && c.layout?.mode === 'horizontal' && single(c) && !c.fill)) return root;
  if (!lchain.every((c) => c.k === 'frame' && single(c))) return root;
  if (F.layout?.mode !== 'horizontal' || F.fill) return root;
  const iF = C.kids.indexOf(cF);
  const iL = C.kids.indexOf(cL);
  if (Math.abs(iF - iL) !== 1) return root;

  // 사슬 합치기: 위·아래 여백은 합산, 왼쪽은 안쪽 줄 위치까지. 모두 가운데 맞춤이면 가운데 그대로
  const levels = [...chain, F];
  const allCenter = levels.every((c) => c.layout?.align?.main === 'center');
  let offsetX = 0;
  for (let k = 0; k < levels.length - 1; k++) {
    const c = levels[k];
    const child = levels[k + 1];
    const [, pr, , pl] = padOf(c);
    offsetX += pl + (c.layout.align?.main === 'center' ? Math.max(0, (c.w - pl - pr - child.w) / 2) : 0);
  }
  const top = levels.reduce((s, c) => s + padOf(c)[0], 0);
  const bottom = levels.reduce((s, c) => s + padOf(c)[2], 0);
  const stroke = chain.map((c) => c.stroke).find(Boolean) ?? F.stroke;
  const [, fpr, , fpl] = padOf(F);
  const menu = {
    ...F,
    w: cF.w,
    h: cF.h,
    sizingH: 'fill',
    sizingV: 'hug',
    ...(stroke ? { stroke } : {}),
    layout: allCenter
      ? { ...F.layout, pad: [top, fpr, bottom, fpl], align: { main: 'center', cross: F.layout.align?.cross ?? 'min' } }
      : { ...F.layout, pad: [top, 0, bottom, offsetX + fpl], align: { main: 'min', cross: F.layout.align?.cross ?? 'min' } },
  };
  delete menu.x;
  delete menu.y;
  const ordered = iL < iF ? [cL, menu] : [menu, cL];
  const group = {
    k: 'frame', name: '머리글 줄', w: C.w, h: Math.round(cL.h + cF.h + (C.layout.gap ?? 0)), sizingH: 'fill', sizingV: 'hug',
    layout: { mode: 'vertical', gap: C.layout.gap ?? 0, pad: [0, 0, 0, 0], align: { main: 'min', cross: C.layout.align?.cross ?? 'min' } },
    kids: ordered,
  };
  const at = Math.min(iF, iL);
  const kids = C.kids.filter((_, k) => k !== iF && k !== iL);
  kids.splice(at, 0, group);
  const replaceC = (n) => (n === C ? { ...C, kids } : { ...n, kids: (n.kids ?? []).map(replaceC) });
  return replaceC(root);
}

// ───────── 3) 작은 묶음 굳히기 ─────────
const oneLine = (n) => {
  const t = String(n.text ?? '');
  if (t.includes('\n')) return false;
  const lh = n.font?.lh || (n.font?.size ?? 16) * 1.4;
  return (n.h ?? 0) <= lh * 1.6;
};

/** 폰에서 쌓이지 않게 굳혀도 되는 작은 묶음인가: 한 줄 글·사진·도형·작은 칸으로만 이뤄졌고 로고·메뉴를 품지 않는다 */
export function isStaticable(n) {
  if (n.k !== 'frame' || !n.layout) return false;
  if ((n.w ?? 0) > MAX_W || (n.h ?? 0) > MAX_H) return false;
  const ok = (c) => {
    if (c.k === 'text') return oneLine(c);
    if (c.k === 'image' || c.k === 'rect') return true;
    if (c.k !== 'frame' || isFold(c) || isLogo(c)) return false;
    return (c.kids ?? []).every(ok);
  };
  return (n.kids ?? []).length > 0 && n.kids.every(ok);
}

/** 레이아웃 칸을 '레이아웃 없는 고정 칸'으로: 자식을 잰 크기·정렬대로 x/y 에 놓는다 (안쪽 칸도 같은 방식으로 굳힌다) */
export function freeze(n) {
  const L = n.layout;
  if (!L) return n;
  const [pt, pr, pb, pl] = L.pad ?? [0, 0, 0, 0];
  const horizontal = L.mode === 'horizontal';
  const kids = n.kids ?? [];
  const gap = L.gap ?? 0;
  const mainOf = (k) => (horizontal ? k.w : k.h) ?? 0;
  const total = kids.reduce((s, k) => s + mainOf(k), 0) + gap * Math.max(0, kids.length - 1);
  const innerMain = horizontal ? n.w - pl - pr : n.h - pt - pb;
  const innerCross = horizontal ? n.h - pt - pb : n.w - pl - pr;
  const free = Math.max(0, innerMain - total);
  const mainAlign = L.align?.main ?? 'min';
  let at = (horizontal ? pl : pt) + (mainAlign === 'center' ? free / 2 : mainAlign === 'max' ? free : 0);
  const crossAlign = L.align?.cross ?? 'min';
  const out = [];
  for (const k of kids) {
    const cs = (horizontal ? k.h : k.w) ?? 0;
    const cfree = Math.max(0, innerCross - cs);
    const cross = (horizontal ? pt : pl) + (crossAlign === 'center' ? cfree / 2 : crossAlign === 'max' ? cfree : 0);
    const x = horizontal ? at : cross;
    const y = horizontal ? cross : at;
    at += mainOf(k) + gap;
    const body = k.k === 'frame' ? freeze(k) : k;
    // 모양(배경·테두리·모서리)이 없는 묶음 칸은 풀어서 자식을 바로 놓는다: 올린 페이지는 글 상자를 부모 칸 폭까지로 묶어(max-width:100%)
    // 부모가 글 폭만큼 좁으면 글이 '02-123-/4567' 처럼 꺾인다. 칸의 링크는 풀린 자식에게 옮긴다.
    if (k.k === 'frame' && !k.fill && !k.stroke && !k.radius && body.kids?.length) {
      for (const c of body.kids) {
        const moved = { ...c, x: c.x + Math.round(x), y: c.y + Math.round(y) };
        if (hasHref(k.href)) {
          if (c.k === 'text') moved.links = [{ start: 0, end: String(c.text ?? '').length, href: k.href }];
          else if (!hasHref(c.href)) moved.href = k.href;
        }
        out.push(moved);
      }
      continue;
    }
    const next = { ...body, x: Math.round(x), y: Math.round(y), sizingH: 'fixed', sizingV: k.k === 'text' ? (k.sizingV ?? 'hug') : 'fixed' };
    if (k.k === 'text') {
      // 가운데·오른쪽 맞춤 글은 칸 폭 그대로. 왼쪽 글은 15% 여유를 준다(올린 페이지 글꼴이 조금 넓어도 '02-123-/4567' 처럼 안 꺾이게).
      // 옆 칸 자리는 굳힌 x 로 정해지므로 글 상자가 넓어져도 자리는 그대로다.
      if ((k.font?.align ?? 'left') !== 'left') next.noSlack = true;
      else { next.w = Math.ceil((k.w ?? 0) * 1.15); next.noSlack = true; }
    }
    out.push(next);
  }
  const { canHug, ...rest } = n;
  return { ...rest, layout: null, sizingH: 'fixed', sizingV: 'fixed', kids: out };
}

/** 굳힌 칸을 ☰ 부모 줄의 직계 자식으로 둘 때: width:auto 로 접히지 않게 폭을 가진 감싸개 하나를 씌운다 */
function wrapStatic(n) {
  return {
    k: 'frame', name: '고정 줄', w: n.w, h: n.h, sizingH: 'hug', sizingV: 'hug',
    layout: { mode: 'horizontal', gap: 0, pad: [0, 0, 0, 0], align: { main: 'min', cross: 'min' } },
    kids: [{ ...n, x: 0, y: 0 }],
  };
}

/** 가로 줄의 이웃 칸을 폭 합이 MAX_W 이하가 되게 묶는다 (한 줄에 한 묶음). 묶음이 둘 이상인 줄만 값을 돌려준다 */
function groupRow(n) {
  const L = n.layout;
  if (!L || L.mode !== 'horizontal' || (n.w ?? 0) <= 360 || (L.gap ?? 0) > MAX_GAP) return n;
  const kids = n.kids ?? [];
  const fits = (c) => (c.k === 'text' ? oneLine(c) : c.k === 'image' || c.k === 'rect' || isStaticable(c));
  const groups = [];
  let cur = [];
  let w = 0;
  for (const k of kids) {
    const next = w + (cur.length ? L.gap : 0) + (k.w ?? 0);
    if (fits(k) && cur.length && next <= MAX_W) { cur.push(k); w = next; continue; }
    if (cur.length) groups.push(cur);
    cur = [k];
    w = k.w ?? 0;
  }
  if (cur.length) groups.push(cur);
  if (groups.every((g) => g.length === 1) || groups.some((g) => g.length > 1 && !g.every(fits))) return n;
  const made = groups.map((g) => {
    if (g.length === 1) return g[0];
    const sum = g.reduce((s, c) => s + (c.w ?? 0), 0) + L.gap * (g.length - 1);
    return {
      k: 'frame', name: '묶음', w: Math.round(sum), h: Math.max(...g.map((c) => c.h ?? 0)), sizingH: 'fixed', sizingV: 'hug',
      layout: { mode: 'horizontal', gap: L.gap, pad: [0, 0, 0, 0], align: { main: 'min', cross: L.align?.cross ?? 'min' } },
      kids: g,
    };
  });
  return { ...n, kids: made };
}

function stabilize(root) {
  const F = pathTo(root, isFold)?.at(-1);
  const holder = F ? pathTo(root, (n) => (n.kids ?? []).includes(F))?.at(-1) : null; // 주 메뉴의 부모 줄
  const walk = (n) => {
    if (n.k !== 'frame' || isFold(n) || isLogo(n)) return n;
    if (n !== root && isStaticable(n)) return freeze(n);
    const noLogo = !has(n, isLogo) && !has(n, isFold);
    const base = noLogo ? groupRow(n) : n;
    let kids = (base.kids ?? []).map(walk);
    if (n === holder) kids = kids.map((k) => (k.k === 'frame' && !k.layout ? wrapStatic(k) : k));
    return kids.every((k, i) => k === (base.kids ?? [])[i]) && base === n ? n : { ...base, kids };
  };
  return walk(root);
}

/**
 * 상단메뉴 부품 트리를 복사해 휴대폰용으로 보정한다. 다른 부품은 그대로 돌려준다.
 * 컴퓨터 폭 자리(칸 크기·정렬·간격)는 바꾸지 않는다 — 장식 ☰ 단추만 빠진다.
 */
export function fixHeader(root) {
  if (!root || root.k !== 'frame' || root.name !== '상단메뉴') return root;
  let out = dedupeLinks(root);
  if (has(out, isFold)) {
    out = dropBurgers(out);
    out = mergeMenuRow(out);
  }
  return stabilize(out);
}
