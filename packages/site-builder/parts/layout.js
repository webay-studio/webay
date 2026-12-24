// 측정한 배치(브라우저에서 잰 절대 좌표)를 figcraft 부품 트리로 바꾼다. 순수 함수 — 브라우저 없이 테스트한다.
//   입력 노드: { k: 'frame'|'text'|'rect'|'image', rect: {x,y,w,h}, kids?, fill?, stroke?, radius?, text?, font?, links?, src?, href? }
//   출력 노드: { k, name, w, h, sizingH, sizingV, layout?: {mode, gap, pad:[t,r,b,l]}, x?, y?, fill?, ... , kids? }
//   규칙: 자식이 한 줄이면 가로, 줄마다 한 칸이면 세로, 줄이 여럿이고 칸도 여럿이면 세로 안에 가로 줄. 겹치면 절대 배치(layout 없음).
//   안쪽 여백은 자식들이 안에서 떨어진 거리, 간격은 자식 사이 거리의 중앙값.

const r1 = (v) => Math.round(v);
const median = (xs) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** 두 자식이 많이 겹치는가 (둘 다 가로·세로로 겹치면 절대 배치로 본다) */
function overlapsBoth(a, b) {
  const ox = Math.min(a.rect.x + a.rect.w, b.rect.x + b.rect.w) - Math.max(a.rect.x, b.rect.x);
  const oy = Math.min(a.rect.y + a.rect.h, b.rect.y + b.rect.h) - Math.max(a.rect.y, b.rect.y);
  if (ox <= 1 || oy <= 1) return false;
  const small = Math.min(a.rect.w * a.rect.h, b.rect.w * b.rect.h) || 1;
  return (ox * oy) / small > 0.1;
}

/** 줄 묶기: 세로로 겹치는 칸끼리 한 줄. 위에서 아래로 정렬한 줄 목록을 돌려준다. */
export function clusterRows(kids) {
  const sorted = [...kids].sort((a, b) => a.rect.y - b.rect.y || a.rect.x - b.rect.x);
  const rows = [];
  for (const k of sorted) {
    const row = rows[rows.length - 1];
    const top = k.rect.y, bottom = k.rect.y + k.rect.h;
    if (row && top < row.bottom - 1) {
      row.items.push(k);
      row.bottom = Math.max(row.bottom, bottom);
    } else rows.push({ items: [k], bottom });
  }
  return rows.map((r) => r.items.sort((a, b) => a.rect.x - b.rect.x));
}

const ext = (items) => {
  const l = Math.min(...items.map((k) => k.rect.x));
  const t = Math.min(...items.map((k) => k.rect.y));
  const r = Math.max(...items.map((k) => k.rect.x + k.rect.w));
  const b = Math.max(...items.map((k) => k.rect.y + k.rect.h));
  return { x: l, y: t, w: r - l, h: b - t };
};

/** 세로(mode 'vertical') 또는 가로 줄의 간격 */
function gapOf(items, mode) {
  const sorted = [...items].sort((a, b) => (mode === 'vertical' ? a.rect.y - b.rect.y : a.rect.x - b.rect.x));
  const gaps = [];
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1].rect, cur = sorted[i].rect;
    gaps.push(mode === 'vertical' ? cur.y - (prev.y + prev.h) : cur.x - (prev.x + prev.w));
  }
  return Math.max(0, r1(median(gaps.filter((g) => g >= 0))));
}

/**
 * 가로 줄이 글만 있으면 각 글의 칸 폭을 다음 글 자리까지로 잡는다 (글 폭이 조금 달라도 뒤 글이 밀리지 않게).
 * 칸 폭을 준 글은 fixedCell 표시를 달고 줄 간격은 0 이 된다 → 글이 원본 x 에 그대로 놓인다. 적용했으면 true.
 */
function cellWidths(children) {
  if (!children.every((c) => c.k === 'text' && !c.synthetic)) return false;
  const sorted = [...children].sort((a, b) => a.rect.x - b.rect.x);
  if (sorted.length < 2) return false;
  // 같은 x 에서 시작하는 글이 있으면(위아래로 겹쳐 한 줄로 묶인 제목·설명) 다음 글까지의 거리가 0 이라 칸 폭이 0 이 된다 → 칸 폭 방식을 쓰지 않는다 (T-348: c16 상담 카드 글이 세로로 갈림)
  if (sorted.some((c, i) => sorted[i + 1] && sorted[i + 1].rect.x - c.rect.x < 2)) return false;
  sorted.forEach((c, i) => {
    const next = sorted[i + 1];
    if (next) c.rect = { ...c.rect, w: next.rect.x - c.rect.x };
    c.fixedCell = true;
  });
  return true;
}

/**
 * 세로 칸 안의 한 글이 칸 왼쪽에서 떨어져 있으면(들여쓰기, 예: 옆 칸 옆에 놓인 제목) 가로 줄로 한 번 감싸
 * 그 떨어진 만큼을 왼쪽 여백으로 준다. 오른쪽 끝에 붙은 가운데·오른쪽 맞춤 글은 감싼 줄 안에서 남은 폭을 채운다.
 * 머리글(opts.header)의 로고 묶음(a-logo, mint 처럼 세로 머리글 가운데에 놓인 것)도 같은 방식으로 감싼다:
 * 가운데 맞춤에 맡기면 올릴 때 원본보다 48px 밀렸다 (T-282). 다른 묶음 칸은 그대로 둔다.
 */
function indentWrap(c, e, opts = {}) {
  if (c.synthetic) return c;
  if (c.k !== 'text' && !(opts.header && c.k === 'frame' && c.name === 'a-logo')) return c;
  const offset = c.rect.x - e.x;
  const rightGap = e.x + e.w - (c.rect.x + c.rect.w);
  if (offset <= 4) return c;
  const fillRight = c.k === 'text' && c.font?.align === 'right' && rightGap <= 4;
  return { synthetic: true, k: 'frame', name: '줄', rect: { x: e.x, y: c.rect.y, w: e.w, h: c.rect.h }, kids: [{ ...c, fillRight }] };
}

/** 한 노드(프레임·글·사진·사각형)를 부품 노드로 바꾼다. 자식도 재귀로. */
export function toPart(raw, opts = {}) {
  const { rect } = raw;
  const base = {
    k: raw.k,
    name: raw.name ?? raw.k,
    w: r1(rect.w),
    h: r1(rect.h),
    sizingH: 'fixed',
    sizingV: 'fixed',
  };
  if (raw.fill) base.fill = raw.fill;
  if (raw.stroke) base.stroke = raw.stroke;
  if (raw.radius) base.radius = r1(raw.radius);
  if (raw.clip) base.clip = true;
  if (raw.locked) base.locked = true;
  if (raw.k === 'text') return { ...base, text: raw.text, font: raw.font, links: raw.links ?? [], ...(raw.lines ? { lines: true } : {}) };
  if (raw.k === 'image') return { ...base, src: raw.src, href: raw.href };
  if (raw.k === 'rect') return { ...base, href: raw.href };
  return { ...frameNode(raw, opts), ...base, k: 'frame', href: raw.href };
}

function frameNode(raw, opts) {
  // 칸 전체가 링크면(OpenUrl) 안의 같은 글 링크는 뺀다 (한 링크를 두 번 세지 않게)
  // 안쪽 사진·아이콘·칸이 같은 링크를 또 갖고 있으면 그것도 뺀다: 올릴 때 링크 칸(<a>) 안에 링크 칸이 또 들어가면
  // 브라우저가 바깥 <a> 를 일찍 닫아 칸 안 내용이 밖으로 흩어진다 (T-348: c02 머리글 알약 안 아이콘, mono 지도, c16 상담 카드 글자 세로)
  const dropSame = (node) => {
    if (raw.href && node.links) node.links = node.links.filter((l) => l.href !== raw.href);
    if (raw.href && node.href === raw.href) node.href = null;
    (node.kids ?? []).forEach(dropSame);
    return node;
  };
  const kids = (raw.kids ?? []).filter((c) => c.rect.w > 0 && c.rect.h > 0).map((c) => (raw.href ? dropSame(c) : c));
  if (!kids.length) return { kids: [] };
  // 겹치는 칸이 있으면 절대 배치
  for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
    if (overlapsBoth(kids[i], kids[j])) {
      return { layout: null, kids: kids.map((c) => ({ ...toPart(c, opts), x: r1(c.rect.x - raw.rect.x), y: r1(c.rect.y - raw.rect.y) })) };
    }
  }
  const rows = clusterRows(kids);
  // 키 큰 칸 때문에 한 줄로 묶였지만 위아래로 쌓인 칸이 있으면(제목·설명 옆 화살표) 가로로 늘어놓을 수 없다 → 잰 자리에 둔다
  const stacked = (a, b) => Math.min(a.rect.x + a.rect.w, b.rect.x + b.rect.w) - Math.max(a.rect.x, b.rect.x) > Math.min(a.rect.w, b.rect.w) * 0.5;
  if (rows.length === 1 && kids.some((a, i) => kids.slice(i + 1).some((b) => stacked(a, b)))) {
    return { layout: null, kids: kids.map((c) => ({ ...toPart(c, opts), x: r1(c.rect.x - raw.rect.x), y: r1(c.rect.y - raw.rect.y) })) };
  }
  const inner = raw.rect;
  let mode, children, cells = false;
  if (rows.length === 1) {
    mode = 'horizontal';
    children = kids.slice().sort((a, b) => a.rect.x - b.rect.x);
    // 글만 있는 가로 줄: 간격 대신 칸 폭을 준다 (각 글이 원본 x 에 놓이게)
    cells = cellWidths(children);
  } else {
    mode = 'vertical';
    children = rows.map((items) => (items.length === 1 ? indentWrap(items[0], ext(kids), opts) : { synthetic: true, rect: ext(items), kids: items, k: 'frame', name: '줄' }));
  }
  const e = ext(kids);
  const pad = [
    r1(e.y - inner.y), r1(inner.x + inner.w - (e.x + e.w)),
    r1(inner.y + inner.h - (e.y + e.h)), r1(e.x - inner.x),
  ].map((v) => Math.max(0, v));
  const gap = cells ? 0 : gapOf(children, mode);
  const innerW = inner.w - pad[1] - pad[3];
  const align = alignOf(children, mode, inner, pad);
  const kidsOut = children.map((c) => {
    if (c.synthetic) {
      const row = frameNode({ rect: c.rect, kids: c.kids }, opts);
      return { k: 'frame', name: '줄', w: r1(c.rect.w), h: r1(c.rect.h), sizingH: 'fill', sizingV: 'hug', layout: row.layout, kids: row.kids };
    }
    const part = toPart(c, opts);
    part.sizingH = sizeH(c, part, mode, innerW);
    delete part.canHug;
    if (part.k === 'frame' && part.layout) part.sizingV = 'hug';
    if (part.k === 'text') part.sizingV = 'hug';
    return part;
  });
  // 자식 중 줄 폭을 채우는 칸이 있으면 이 칸은 자기 폭을 자식이 정하지 못한다 → 감싸기(hug) 금지
  const canHug = kidsOut.every((k) => k.sizingH !== 'fill');
  return { layout: { mode, gap, pad, align }, kids: kidsOut, canHug };
}

/** 글이 한 줄인가 (줄 바꿈 없이 한 줄 높이) */
export function isSingleLine(node) {
  if (node.k !== 'text' || (node.text ?? '').includes('\n')) return false;
  const lh = node.font?.lh || (node.font?.size ?? 16) * 1.4;
  return node.rect.h <= lh * 1.6;
}

/**
 * 칸의 가로 크기 규칙 (390 에 유리하게: 고정 폭은 최소로)
 *  - 세로 줄에서 줄 폭을 꽉 채우는 칸 → fill
 *  - 한 줄 글 → hug (줄 바꿈 없이 글 폭만큼). 다만 꽉 찬 칸에 있는 글은 fill 로 두어 가운데 정렬이 살게 한다.
 *  - 그 밖의 프레임(자식이 폭을 정하는 것) → hug, 절대 배치 프레임·사진·도형은 고정 (단 고정 폭 줄 칸을 가진 줄은 고정)
 *  - 여러 줄 글 → 줄 폭 고정 (글이 줄을 바꾸게)
 */
export function sizeH(c, part, mode, innerW) {
  // 글은 가로 줄 안에서도 칸 폭을 채울 수 있다: 원본 글 상자가 칸만큼 넓으면(가운데 맞춤 글) 칸을 채워 가운데에 둔다
  const full = (mode === 'vertical' || part.k === 'text') && c.rect.w >= innerW * 0.97;
  if (part.k === 'text') {
    if (c.fixedCell) return 'fixed';
    if (c.fillRight) return 'fill';
    if (isSingleLine(c)) {
      if (full) return 'fill';
      // 가로 줄의 라벨 칸: 원본 칸이 글자보다 넓으면 칸 폭을 준다 (글 뒤 칸이 원본 자리에 놓이게)
      if (mode === 'horizontal' && c.nat && c.rect.w - c.nat > 8) return 'fixed';
      return 'hug';
    }
    return full ? 'fill' : 'fixed';
  }
  if (part.k === 'frame') {
    // 넘겨보는 칸은 보이는 폭을 지킨다 (감싸면 안의 사진 전부만큼 넓어진다)
    if (part.clip) return c.rect.w >= innerW * 0.97 ? 'fill' : 'fixed';
    if (full) return 'fill';
    // 감싸기(hug)인 줄에 고정 폭 줄 칸이 있으면 올릴 때 칸 폭이 %로 바뀌어 줄이 칸 합보다 좁아진다 → 잰 폭을 준다
    const fixedRowKids = (part.kids ?? []).some((k) => k.k === 'frame' && k.layout && k.sizingH === 'fixed');
    if (part.layout && part.canHug && fixedRowKids) return 'fixed';
    return part.layout && part.canHug ? 'hug' : 'fixed';
  }
  return full ? 'fill' : 'fixed';
}

/** 가운데 맞춤 추정: 자식들의 가운데가 칸의 가운데에 모이면 center (원본이 가운데 정렬) */
export function alignOf(children, mode, inner, pad) {
  const out = { main: 'min', cross: 'min' };
  const TOL = 4;
  const cx = inner.x + inner.w / 2, cy = inner.y + inner.h / 2;
  const items = children.map((c) => c.rect);
  const ex = ext(children);
  if (mode === 'vertical') {
    if (items.every((r) => Math.abs(r.x + r.w / 2 - cx) <= TOL) && items.some((r) => r.w < inner.w - pad[1] - pad[3] - 2 * TOL)) out.cross = 'center';
    if (Math.abs(pad[0] - pad[2]) <= TOL && inner.h - ex.h > 2 * TOL) out.main = 'center';
  } else {
    const maxH = Math.max(...items.map((r) => r.h));
    // 칸 높이가 가장 큰 자식과 같아도(바닥글 큰 연락처처럼 키 큰 칸이 줄 높이를 정함) 키가 다른 자식들이 줄 가운데에 모여 있으면 가운데 맞춤 (T-348)
    // 좁은 범위만: 세 칸 이상이고 나머지가 가장 큰 칸의 절반 이하일 때 (칸 두 개짜리 줄은 휴대폰에서 세로로 바뀔 때 가운데로 몰려서 그대로 둔다)
    const mixedH = items.length >= 3 && items.filter((r) => r.h >= maxH - 2 * TOL).length === 1 && items.every((r) => r.h >= maxH - 2 * TOL || r.h <= maxH * 0.5);
    if (items.every((r) => Math.abs(r.y + r.h / 2 - cy) <= TOL) && (inner.h > maxH + 2 * TOL || mixedH)) out.cross = 'center';
    if (Math.abs(pad[3] - pad[1]) <= TOL && inner.w - ex.w > 2 * TOL) out.main = 'center';
  }
  return out;
}

/** 머리글 안의 로고 줄(줄 > a-logo 하나)의 좌우 여백을 0 으로 (가운데 맞춤이 같은 자리를 준다). */
function zeroLogoRowPad(node) {
  for (const k of node.kids ?? []) {
    if (k.name === '줄' && k.layout && k.kids?.length === 1 && k.kids[0].name === 'a-logo') {
      k.layout.pad = [k.layout.pad[0], 0, k.layout.pad[2], 0];
    }
    zeroLogoRowPad(k);
  }
}

/** 섹션 하나를 부품 트리로. 가로 1440 고정, 높이는 내용만큼(hug). */
export function sectionPart(raw, name, opts = {}) {
  const root = toPart({ ...raw, k: 'frame', name, rect: { ...raw.rect, w: opts.width ?? raw.rect.w } }, opts);
  // 섹션은 페이지 틀 폭을 따른다 (틀을 390 으로 줄이면 섹션도 줄어든다)
  delete root.canHug;
  // 머리글 가로 한 줄(가운데 맞춤, 안쪽 줄 하나)은 좌우 여백을 두지 않는다: 안쪽 줄(nav-in)이 여백을 가진다.
  // 바깥 여백을 두면 올린 페이지의 휴대폰 보기에서 여백이 한 번 더 붙어 로고가 원본보다 20px 들어갔다 (T-283).
  if (opts.header && root.layout?.mode === 'horizontal' && root.kids?.length === 1 && root.layout.align?.main === 'center') {
    root.layout.pad = [root.layout.pad[0], 0, root.layout.pad[2], 0];
  }
  // 세로 머리글의 로고 줄(a-logo 하나를 감싼 줄)도 여백 없이 가운데 맞춤으로 둔다: 같은 자리(줄 폭의 가운데)에 놓이고,
  // 휴대폰에서는 줄이 세로로 바뀌어 로고가 왼쪽 가장자리(원본 x)에 붙는다. 여백을 두면 휴대폰에서 20px 더 들어갔다 (T-283).
  if (opts.header) zeroLogoRowPad(root);
  // 겹친 자식을 절대 배치로 둔 섹션(사진 배경 위 글 등)은 자동 배치가 없어 감싸기(hug)가 안 된다 → 높이를 고정한다
  return { ...root, sizingH: 'fill', sizingV: root.layout ? 'hug' : 'fixed', name };
}
