// 브라우저 안에서 도는 측정 함수. page.evaluate 로 보내므로 바깥 변수를 쓰지 않는다(자기완결).
// 입력: 섹션 루트 선택자. 출력: 절대 좌표가 붙은 원본 트리 + 원본 셈(글·사진·링크) — layout.js 가 부품으로 바꾼다.
export function extractSection(arg) {
  // arg: 섹션 선택자 문자열, 또는 { root, prefix } (prefix 는 아이콘 파일 이름 앞부분)
  const rootSelector = typeof arg === 'string' ? arg : arg.root;
  const prefix = typeof arg === 'string' ? 'sec' : arg.prefix;
  const icons = [];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'LINK', 'META', 'INPUT', 'TEXTAREA', 'SELECT', 'IFRAME', 'PICTURE', 'SOURCE', 'VIDEO', 'CANVAS']);
  const INLINE = new Set(['A', 'SPAN', 'STRONG', 'B', 'I', 'SMALL', 'BR', 'SUP', 'SUB', 'MARK', 'CODE', 'U', 'S', 'EM']);
  const counts = { texts: 0, images: 0, links: 0, skipped: 0, gradients: 0, icons: 0 };
  // CSS 색 한 개 → [r,g,b,a] (rgb()/rgba() 와 Chrome 이 쓰는 color(srgb …) 둘 다)
  const rgbaParts = (c) => {
    const m = c && c.match(/^(rgba?|color)\(([^)]+)\)/);
    if (!m) return null;
    const t = m[2].replace(/^srgb\s+/, '').split(/[ ,/]+/).filter(Boolean).map(Number);
    if (t.length < 3 || t.some((v) => Number.isNaN(v))) return null;
    const k = m[1] === 'color' ? 255 : 1;
    return [t[0] * k, t[1] * k, t[2] * k, t.length > 3 ? t[3] : 1];
  };
  const hex = (c) => {
    const p = rgbaParts(c);
    if (!p || p[3] < 0.02) return null;
    const hx = p.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
    return p[3] < 0.99 ? `#${hx}${Math.round(p[3] * 255).toString(16).padStart(2, '0').toUpperCase()}` : `#${hx}`;
  };
  const rootEl = document.querySelector(rootSelector);
  if (!rootEl) return { error: 'no root', counts };
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  };
  const rectOfRange = (node) => {
    const rg = document.createRange();
    rg.selectNodeContents(node);
    const r = rg.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  };
  const linkOf = (el) => (el.closest && el.closest('a[href]') && el.closest('a[href]').getAttribute('href')) || null;

  // 제목이 브라우저에서 여러 줄로 그려졌으면 그 자리의 띄어쓰기를 줄바꿈으로 바꾼다 (T-358).
  // 편집기는 낱말 중간에서도 줄을 바꾸고, 짧은 제목은 한 줄로 펴 버려서 목록 그림과 달라졌다. 글자 수는 그대로라 링크 자리는 안 밀린다.
  // 본문 문단에는 하지 않는다 (휴대폰에서 어색하게 끊긴다).
  const titleLike = (el, cs, text) => (parseFloat(cs.fontSize) || 16) >= 28 || [...text.replace(/\s/g, '')].length <= 16 || !!el.closest('h1,h2,h3,.a-title');
  const keepLines = (el, cs, text) => {
    const size = parseFloat(cs.fontSize) || 16;
    if (!titleLike(el, cs, text)) return text;
    const lh = parseFloat(cs.lineHeight) || size * 1.4;
    const starts = []; // 글자(빈칸 빼고) 순서대로: 새 줄의 첫 글자인가
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let top = null;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (let i = 0; i < node.textContent.length; i++) {
        if (/\s/.test(node.textContent[i])) continue;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const rect = range.getClientRects()[0];
        const next = rect && top !== null && rect.top > top + lh * 0.5;
        if (rect && (top === null || next)) top = rect.top;
        starts.push(!!next);
      }
    }
    const out = text.split('');
    let seen = 0;
    for (let i = 0; i < out.length; i++) {
      if (/\s/.test(out[i])) continue;
      if (starts[seen] && out[i - 1] === ' ') out[i - 1] = '\n';
      seen += 1;
    }
    return out.join('');
  };

  // 글 덩이 만들기: 글자와 링크 구간을 함께 모은다
  const textOf = (el, cs) => {
    let text = '';
    const links = [];
    const walk = (node) => {
      for (const c of node.childNodes) {
        if (c.nodeType === 3) {
          const s = c.textContent.replace(/\s+/g, ' ');
          if (!s) continue;
          const href = linkOf(c.parentElement);
          const start = text.length;
          // 줄 앞 공백은 한 칸만, 앞 글이 공백이면 생략
          const piece = text.endsWith(' ') || text === '' ? s.replace(/^ /, '') : s;
          text += piece;
          if (href && piece) {
            const last = links[links.length - 1];
            if (last && last.href === href && last.end === start) last.end = text.length;
            else links.push({ start, end: text.length, href });
          }
        } else if (c.nodeType === 1) {
          if (c.tagName === 'BR') { text = text.replace(/ $/, '') + '\n'; continue; }
          walk(c);
        }
      }
    };
    walk(el);
    text = text.replace(/ +\n/g, '\n').replace(/\n +/g, '\n').trim();
    if (cs.textTransform === 'uppercase') text = text.toUpperCase();
    if (cs.textTransform === 'lowercase') text = text.toLowerCase();
    const kept = keepLines(el, cs, text);
    // 그림대로 끊은 제목: 편집기에서 칸 폭 때문에 한 번 더 꺾이지 않게 표시해 둔다
    return { text: kept, links, lines: kept.includes('\n') && titleLike(el, cs, kept) };
  };

  const fontOf = (cs) => {
    const size = parseFloat(cs.fontSize) || 16;
    const lh = cs.lineHeight === 'normal' ? size * 1.4 : parseFloat(cs.lineHeight) || size * 1.4;
    return {
      size: Math.round(size * 100) / 100,
      weight: parseInt(cs.fontWeight, 10) || 400,
      // 그라데이션을 글자 모양으로 오려 칠한 제목은 글자색이 투명하다 → 첫 색
      color: hex(cs.color) || (cs.webkitBackgroundClip === 'text' && hex((cs.backgroundImage.match(/(?:rgba?|color)\([^)]*\)/) || [])[0])) || '#000000',
      lh: Math.round(lh * 100) / 100,
      ls: parseFloat(cs.letterSpacing) || 0,
      align: cs.textAlign === 'center' ? 'center' : cs.textAlign === 'right' || cs.textAlign === 'end' ? 'right' : 'left',
    };
  };

  // 그라데이션 색 칸: "#RRGGBBAA" (투명도 0 도 살린다)
  const rgbaHex = (c) => {
    const p = rgbaParts(c);
    if (!p) return null;
    return `#${p.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}${Math.round(p[3] * 255).toString(16).padStart(2, '0')}`.toUpperCase();
  };
  const r4 = (v) => Math.round(v * 10000) / 10000;
  // 최상위 쉼표로만 나눈다 (rgb(…) 안 쉼표는 그대로)
  const splitTop = (s) => {
    const out = [];
    let depth = 0, cur = '';
    for (const ch of s) {
      if (ch === '(') depth += 1;
      if (ch === ')') depth -= 1;
      if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  };
  const DIRS = { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270, 'to top right': 45, 'to right top': 45, 'to bottom right': 135, 'to right bottom': 135, 'to bottom left': 225, 'to left bottom': 225, 'to top left': 315, 'to left top': 315 };
  // 첫 번째 선형 그라데이션을 figcraft 채우기 모양으로 (각도·색 칸·위치를 그대로 옮긴다)
  const gradientOf = (bgImg, w, h) => {
    const layer = splitTop(bgImg).find((l) => /^linear-gradient\(/.test(l));
    if (!layer) return null;
    const args = splitTop(layer.slice(layer.indexOf('(') + 1, -1));
    let angle = 180;
    if (/^-?[\d.]+deg$/.test(args[0] || '')) angle = parseFloat(args.shift());
    else if (args[0] && DIRS[args[0]] !== undefined) angle = DIRS[args.shift()];
    const stops = [];
    for (const a of args) {
      const c = a.match(/^(?:rgba?\([^)]*\)|color\([^)]*\))/);
      if (!c) return null;
      const pct = a.match(/(-?[\d.]+)%\s*$/);
      stops.push({ color: rgbaHex(c[0]), pos: pct ? parseFloat(pct[1]) / 100 : null });
    }
    if (stops.length < 2 || stops.some((s) => !s.color)) return null;
    // 위치가 없는 색 칸은 이웃 사이에 고르게 (CSS 규칙)
    if (stops[0].pos == null) stops[0].pos = 0;
    if (stops[stops.length - 1].pos == null) stops[stops.length - 1].pos = 1;
    for (let i = 1; i < stops.length; i++) {
      if (stops[i].pos != null) continue;
      let j = i;
      while (stops[j].pos == null) j += 1;
      const from = stops[i - 1].pos, to = stops[j].pos;
      for (let k = i; k < j; k++) stops[k].pos = from + ((to - from) * (k - i + 1)) / (j - i + 1);
      i = j;
    }
    // 각도 → 상자 안의 시작·끝 점 (0~1 비율, CSS 선형 그라데이션 길이 규칙과 같다)
    const rad = (angle * Math.PI) / 180;
    const dx = Math.sin(rad), dy = -Math.cos(rad);
    const length = Math.abs(dx) * w + Math.abs(dy) * h;
    const ex = (dx * length) / (2 * Math.max(w, 0.001)), ey = (dy * length) / (2 * Math.max(h, 0.001));
    return {
      type: 'linearGradient',
      stops: stops.map((s) => ({ position: Math.min(1, Math.max(0, s.pos)), color: s.color })),
      from: [r4(0.5 - ex), r4(0.5 - ey)],
      to: [r4(0.5 + ex), r4(0.5 + ey)],
    };
  };

  const visualBox = (cs, rect) => {
    let fill = hex(cs.backgroundColor);
    const bgImg = cs.backgroundImage && cs.backgroundImage !== 'none' ? cs.backgroundImage : null;
    // 그라데이션 배경은 figcraft 그라데이션 채우기로 옮긴다 (각도·색·위치 그대로). 해석이 안 되면 처음 색을 단색으로.
    if (bgImg && /gradient\(/.test(bgImg)) {
      const grad = gradientOf(bgImg, rect.w, rect.h);
      if (grad) fill = grad;
      else if (!fill) {
        const first = bgImg.match(/(?:rgba?|color)\([^)]*\)/);
        if (first) fill = hex(first[0]);
      }
    }
    const bw = parseFloat(cs.borderTopWidth) || 0;
    const stroke = bw > 0 && cs.borderTopStyle !== 'none' ? hex(cs.borderTopColor) : null;
    return { fill, stroke, bw, bgImg };
  };

  // 사진 위에 얹는 덮개 (T-358): 같은 요소 배경에서 사진보다 위에 적힌 그라데이션, 그리고 ::before·::after 로 덮는 칠.
  // 빠지면 흰 글이 밝은 사진 위에 놓여 안 읽힌다. 아래에서 위 순서.
  const overlaysOf = (el, cs, rect) => {
    const out = [];
    if (cs.backgroundImage && /url\(/.test(cs.backgroundImage)) {
      const layers = splitTop(cs.backgroundImage);
      for (const layer of layers.slice(0, layers.findIndex((l) => /^url\(/.test(l))).reverse()) {
        const fill = gradientOf(layer, rect.w, rect.h);
        if (fill) out.push(fill);
      }
    }
    for (const pseudo of ['::before', '::after']) {
      const s = getComputedStyle(el, pseudo);
      if (s.content === 'none' || s.display === 'none' || s.position !== 'absolute') continue;
      if (!(parseFloat(s.width) >= rect.w * 0.9 && parseFloat(s.height) >= rect.h * 0.9)) continue;
      const fill = /gradient\(/.test(s.backgroundImage) ? gradientOf(s.backgroundImage, rect.w, rect.h) : hex(s.backgroundColor);
      if (fill) out.push(fill);
    }
    return out;
  };
  // 덮개는 칸을 다 덮는 사진 바로 위(글 아래)에 둔다. 덮을 사진이 없으면 두지 않는다. 잠가 두어 눌러도 아래 사진이 골라진다.
  const layOver = (kids, overlays, rect) => {
    const covers = (n) => n.rect.w >= rect.w * 0.9 && n.rect.h >= rect.h * 0.9;
    const isPhoto = (n) => n.k === 'image' && !n.icon && covers(n);
    const hasPhoto = (n) => isPhoto(n) || (covers(n) && (n.kids ?? []).some(hasPhoto));
    const onlyPhotos = (n) => isPhoto(n) || (!!n.kids?.length && n.kids.every(onlyPhotos));
    const place = (list) => {
      for (let i = list.length - 1; i >= 0; i--) {
        const n = list[i];
        if (!hasPhoto(n)) continue;
        if (!onlyPhotos(n)) return place(n.kids);
        list.splice(i + 1, 0, ...overlays.map((fill) => ({ k: 'rect', name: '덮개', rect, fill, radius: n.radius, locked: true })));
        return true;
      }
      return false;
    };
    place(kids);
  };

  const buildRaw = (el) => {
    // SVG 아이콘: 스크립트 없는 그림이라 파일로 찍어(make-parts 가 굽는다) 사진처럼 넣는다.
    // 웹 올리기는 svg 파일을 받지 않으므로 png 로 바꿔 쓴다.
    if (el.namespaceURI === 'http://www.w3.org/2000/svg' && el.tagName.toLowerCase() === 'svg') {
      const cs0 = getComputedStyle(el);
      const r0 = box(el);
      if (cs0.display === 'none' || cs0.visibility === 'hidden' || r0.w < 1 || r0.h < 1) return null;
      const n = `${prefix}-${icons.length + 1}`;
      el.setAttribute('data-icon', n);
      icons.push(n);
      counts.icons += 1;
      return { k: 'image', name: 'icon', rect: r0, src: `images/icon-${n}.png`, href: linkOf(el), icon: n };
    }
    if (SKIP.has(el.tagName)) {
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') counts.skipped += 1;
      return null;
    }
    // 닫힌 서랍(details) 안의 내용(전체 메뉴 패널 등)은 화면에 안 보이는데, 크롬은 레이아웃 박스를 남겨 둔다.
    // 그대로 부품에 넣으면 데스크톱 머리글 안에 세로 기둥으로 찌그러져 나온다 (T-338). 세 줄 단추(summary)만 남긴다.
    if (el.parentElement?.closest('details:not([open])') && !el.closest('summary')) return null;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return null;
    const rect = box(el);
    if (rect.w < 1 || rect.h < 1) return null;
    // 윤곽선만 있는 속 빈 장식 글: 편집 화면은 윤곽선 글을 못 그려 검게 채워진다 → 옮기지 않는다
    if (!el.children.length && el.tagName !== 'IMG' && rgbaParts(cs.color)?.[3] < 0.02 && parseFloat(cs.webkitTextStrokeWidth) > 0) return null;
    const href = el.tagName === 'A' ? el.getAttribute('href') : null;
    if (href) counts.links += 1;
    const name = el.getAttribute('aria-label') || el.id || el.className && String(el.className).split(' ')[0] || el.tagName.toLowerCase();
    if (el.tagName === 'IMG') {
      counts.images += 1;
      return { k: 'image', name: el.getAttribute('alt') || 'photo', rect, src: el.getAttribute('src') || '', href };
    }
    const vb = visualBox(cs, rect);
    // 배경 사진(background-image: url) 칸: 안에 글·그림이 없으면 사진 한 장으로,
    // 있으면(사진 위에 글이 얹힌 첫 화면 등) 사진을 맨 뒤에 깔고 안 내용을 그대로 담는다 (안 내용이 통째로 빠지지 않게).
    let bgPhoto = null;
    const overlays = overlaysOf(el, cs, rect);
    if (vb.bgImg && /url\(/.test(vb.bgImg)) {
      // 사진 위 그라데이션은 덮개로 따로 얹으니, 칸 바탕은 배경색만
      vb.fill = hex(cs.backgroundColor);
      counts.images += 1;
      const rawSrc = (vb.bgImg.match(/url\(["']?([^"')]+)/) || [])[1] || '';
      const src = rawSrc.includes('/images/') ? 'images/' + rawSrc.split('/images/').pop() : rawSrc;
      bgPhoto = { k: 'image', name: 'background photo', rect, src, href, radius: parseFloat(cs.borderTopLeftRadius) || 0 };
      if (!el.textContent.trim() && !el.querySelector('img, svg')) {
        if (!overlays.length) return bgPhoto;
        const stack = [{ ...bgPhoto, href: null }];
        layOver(stack, overlays, rect);
        return { k: 'frame', name, rect, fill: vb.fill, radius: bgPhoto.radius, kids: stack, href };
      }
    }
    if (vb.bgImg && /gradient/.test(vb.bgImg)) counts.gradients += 1;
    const radius = parseFloat(cs.borderTopLeftRadius) || 0;
    const pad = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map((v) => parseFloat(v) || 0);
    const kids = bgPhoto ? [{ ...bgPhoto, href: null }] : [];
    // 줄 안 글(인라인만 있는 덩이) → 글 노드
    const flexy = /flex|grid/.test(cs.display);
    const inlineOnly = !flexy && [...el.children].every((c) => INLINE.has(c.tagName) && !SKIP.has(c.tagName) && getComputedStyle(c).display.startsWith('inline'));
    const hasText = el.textContent.trim().length > 0;
    if (hasText && inlineOnly && !bgPhoto) {
      const { text, links, lines } = textOf(el, cs);
      if (text) {
        counts.texts += 1;
        const inner = { x: rect.x + pad[3], y: rect.y + pad[0], w: rect.w - pad[1] - pad[3], h: rect.h - pad[0] - pad[2] };
        const tnode = { k: 'text', name: text.slice(0, 16).replace(/\n/g, ' '), rect: vb.fill || vb.stroke ? inner : rect, text, font: fontOf(cs), links, nat: rectOfRange(el).w, ...(lines ? { lines: true } : {}) };
        if (!vb.fill && !vb.stroke) return { ...tnode, href: href && !links.length ? href : null };
        // 칸 색이 있는 글: 칸 + 글 한 개
        // 링크 칸이면 링크는 칸(OpenUrl)에만 둔다 (글 안 링크 중복 방지)
        if (href) tnode.links = [];
        kids.push(tnode);
        return { k: 'frame', name, rect, fill: vb.fill, stroke: vb.stroke, radius, kids, href: href };
      }
    }
    // 글이 섞인 덩이 (글 + 블록 자식)
    for (const n of el.childNodes) {
      if (n.nodeType === 3) {
        const s = n.textContent.replace(/\s+/g, ' ').trim();
        if (!s) continue;
        counts.texts += 1;
        kids.push({ k: 'text', name: s.slice(0, 16), rect: rectOfRange(n), text: s, font: fontOf(cs), links: [] });
      } else if (n.nodeType === 1) {
        const child = build(n);
        if (child) kids.push(child);
      }
    }
    if (overlays.length) layOver(kids, overlays, rect);
    if (!kids.length && !vb.fill && !vb.stroke) return null;
    if (!kids.length) return { k: 'rect', name, rect, fill: vb.fill, stroke: vb.stroke, radius, href: href || null };
    return { k: 'frame', name, rect, fill: vb.fill, stroke: vb.stroke, radius, kids, href: href || null };
  };

  // 위쪽 줄(border-top)만 있는 칸: 올릴 때 줄이 네 변 테두리로 바뀌어 © 줄·바닥글이 네모 틀에 갇히고 글이 아래로 쏠렸다 (T-348).
  // 칸의 stroke 를 빼고, 그 줄 굵기만큼의 얇은 사각형을 칸 위에 따로 얹는다(세로로 쌓이는 한 칸 위·아래라 겹치지 않는다).
  // 옆으로 넘겨보는 칸(사진 줄 등): 칸 밖 내용은 잘라 둔다. 안 그러면 올린 페이지가 옆으로 길게 넘친다
  const scroller = (el) => el.scrollWidth > el.clientWidth + 4 && getComputedStyle(el).overflowX !== 'visible';
  // 손으로 넘기는 사진 줄(overflow auto·scroll)은 올린 페이지에서 '밖 자르기'가 안 된다 → 보이는 만큼만 담는다
  const cut = (nodes, right) => nodes.flatMap((n) => {
    if (n.rect.x >= right - 8) return [];
    const over = n.rect.x + n.rect.w > right + 1;
    if (over && n.k === 'text') return [];
    const out = over ? { ...n, rect: { ...n.rect, w: right - n.rect.x } } : n;
    return [out.kids ? { ...out, kids: cut(out.kids, right) } : out];
  });
  const meet = (a, b) => Math.min(a.rect.x + a.rect.w, b.rect.x + b.rect.w) - Math.max(a.rect.x, b.rect.x) > 1 && Math.min(a.rect.y + a.rect.h, b.rect.y + b.rect.h) - Math.max(a.rect.y, b.rect.y) > 1;
  const rigid = (n) => !!n.kids?.some((a, i) => n.kids.slice(i + 1).some((b) => meet(a, b)));
  const build = (el) => {
    const node = buildRaw(el);
    if (node?.k === 'frame' && scroller(el)) {
      node.clip = true;
      // 겹친 것(사진 위 번호표 등)이 있는 사진 칸은 올릴 때 폭이 그대로 남아 넘친다. 나머지 줄은 좁아지며 담기므로 모두 둔다
      if (/auto|scroll/.test(getComputedStyle(el).overflowX) && node.kids.some(rigid)) node.kids = cut(node.kids, node.rect.x + node.rect.w);
    }
    if (!node || !node.stroke) return node;
    const cs1 = getComputedStyle(el);
    const side = (k) => parseFloat(cs1['border' + k + 'Width']) || 0;
    const bw1 = side('Top');
    if (!(bw1 > 0) || cs1.borderTopStyle === 'none' || side('Right') > 0 || side('Bottom') > 0 || side('Left') > 0) return node;
    const r = node.rect;
    const line = { k: 'rect', name: 'line', rect: { x: r.x, y: r.y, w: r.w, h: bw1 }, fill: node.stroke };
    if (node.k === 'rect' && !node.fill) return { ...line, href: node.href ?? null };
    const body = { ...node, stroke: null, rect: { x: r.x, y: r.y + bw1, w: r.w, h: Math.max(1, r.h - bw1) } };
    return { k: 'frame', name: node.name, rect: r, kids: [line, body], href: null };
  };

  const rootRect = box(rootEl);
  const cs = getComputedStyle(rootEl);
  const bg = hex(cs.backgroundColor);
  const tree = build(rootEl) || { k: 'frame', name: 'section', rect: rootRect, kids: [] };
  // 루트는 항상 프레임 (섹션 바탕색은 여기 fill 로)
  if (tree.k !== 'frame') tree.k = 'frame';
  if (!tree.fill && bg) tree.fill = bg;
  // 투명한 섹션은 페이지 바탕색 위에 있다. 편집 화면의 페이지 틀은 흰색이라 섹션에 옮겨 둔다
  const page = hex(getComputedStyle(document.body).backgroundColor);
  if (!tree.fill && page && page !== '#FFFFFF') tree.fill = page;
  // 원본 셈은 따로 센다: 글 있는 요소·사진·링크를 DOM 에서 바로 센다 (변환 결과와 비교용)
  const domCount = {
    // 글 덩이 = 글이 있는 가장 안쪽 블록 (인라인 조각 B·SPAN 은 한 덩이로 센다)
    texts: [...rootEl.querySelectorAll('*')].filter((el) => !SKIP.has(el.tagName) && el.textContent.trim() && getComputedStyle(el).display !== 'none' && getComputedStyle(el).display !== 'inline' && ![...el.querySelectorAll('*')].some((d) => getComputedStyle(d).display !== 'inline' && !SKIP.has(d.tagName) && d.textContent.trim())).length,
    images: [...rootEl.querySelectorAll('img')].filter((el) => getComputedStyle(el).display !== 'none').length,
    links: [...rootEl.querySelectorAll('a[href]')].filter((el) => getComputedStyle(el).display !== 'none').length,
  };
  return { tree, counts, domCount, icons };
}
