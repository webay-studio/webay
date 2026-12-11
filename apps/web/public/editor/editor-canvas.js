// 화면에서 바로 고치기 도구 (미리보기 iframe 안에 띄운다). 디자인 원본: docs/design/claude-design-editor/webay Editor Canvas.dc.html
// 글을 누르면 '글 고치는 중 · 완료' 막대, 사진·로고를 누르면 '바꾸기 · 빼기' 막대, 영역 위에는 '‹ 다른 모양 ›' 알약이 뜬다.
// 이 파일은 그리기만 한다. 실제 저장·업로드·모양 넘기기는 app.js 가 넘겨 준 함수로 한다.

const PATHS = {
  up: 'M12 15V4M7 9l5-5 5 5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  left: 'm15 18-6-6 6-6',
  right: 'm9 18 6-6-6-6',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  link: 'M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1',
};

export function createCanvasTools(doc) {
  const win = doc.defaultView;
  const root = doc.createElement('div');
  root.className = 'ec-root';
  doc.body.append(root);
  let bar = null, pill = null;

  // 화면 좌표(스크롤 포함)로 바꾼 칸 자리
  const rect = (node) => {
    const r = node.getBoundingClientRect();
    return { top: r.top + win.scrollY, bottom: r.bottom + win.scrollY, left: r.left + win.scrollX, right: r.right + win.scrollX };
  };
  const make = (tag, props = {}, ...kids) => {
    const e = doc.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'className') e.className = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v != null) e.setAttribute(k, v);
    }
    e.append(...kids.filter((x) => x != null && x !== false));
    return e;
  };
  const icon = (name, size = 15) => {
    const s = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    for (const [k, v] of Object.entries({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v);
    const p = doc.createElementNS(s.namespaceURI, 'path');
    p.setAttribute('d', PATHS[name]);
    s.append(p);
    return s;
  };
  // 도구 단추: 누르기 전에 글 칸의 포커스를 뺏지 않는다(글 고치는 중에도 누를 수 있게)
  const btn = (text, title, fn, { ic, cls = '', disabled = false } = {}) => make('button', {
    type: 'button', title, className: [cls, ic && !text ? 'ic' : ''].join(' ').trim(), disabled: disabled ? '' : null,
    onmousedown: (e) => e.preventDefault(),
    onclick: (e) => { e.stopPropagation(); fn(); },
  }, ic ? icon(ic) : null, text || null);
  const sep = () => make('span', { className: 'ec-sep' });

  // 막대는 칸 위(자리가 없으면 아래)에 붙이고, 화면 밖으로 나가지 않게 맞춘다
  function place(node, r) {
    const sy = win.scrollY, vw = doc.documentElement.clientWidth;
    let top = r.top - 46;
    if (top < sy + 4) top = r.bottom + 10;
    node.style.top = top + 'px';
    node.style.left = Math.max(4, Math.min(r.left, vw - node.offsetWidth - 4)) + 'px';
  }
  function showBar(r, parts, kind) {
    hideBar();
    bar = make('div', { className: 'ec-bar', 'data-kind': kind, onmousedown: (e) => e.preventDefault() }, ...parts);
    root.append(bar);
    place(bar, r);
  }
  function hideBar() { bar?.remove(); bar = null; }
  function hidePill() { pill?.remove(); pill = null; }

  return {
    // 도구 안쪽을 눌렀는가 (미리보기 클릭 처리에서 무시하려고)
    owns: (t) => root.contains(t),
    // 글 고치는 중: 완료 단추(또는 Enter·Esc·칸 밖 누르기)로 끝낸다
    showText(node, done) {
      showBar(rect(node), [make('span', { className: 'ec-lbl' }, '글 고치는 중'), btn('완료', '글 고치기를 끝내요', done, { cls: 'done' })], 'text');
    },
    // 사진·로고: 내 파일로 바꾸거나 뺀다
    showMedia(node, { logo = false, hasImage = false, onReplace, onRemove }) {
      const what = logo ? '로고' : '사진';
      showBar(rect(node), [
        btn(hasImage ? `${what} 바꾸기` : `${what} 올리기`, '내 파일로 바꿔요', onReplace, { ic: 'up' }),
        hasImage ? sep() : null,
        hasImage ? btn('', `${what} 빼기`, onRemove, { ic: 'trash' }) : null,
      ], 'media');
    },
    // 카카오톡 채널처럼 주소를 고치는 단추
    showLink(node, onEdit) {
      showBar(rect(node), [btn('채널 주소 바꾸기', '카카오톡 채널 주소를 고쳐요', onEdit, { ic: 'link' })], 'link');
    },
    // 영역 위 '‹ 다른 모양 ›' 알약. 같은 묶음에 모양이 하나뿐이면 양쪽 단추를 흐리게 한다.
    // r: 영역의 페이지 좌표 { top, bottom, left, right } (app.js 의 rectOf 가 준다)
    showPill(r, { name, canPrev, canNext, prev, next, all }) {
      hidePill();
      pill = make('div', { className: 'ec-pill', onmousedown: (e) => e.preventDefault() },
        make('span', { className: 'ec-name' }, name),
        btn('', '이전 모양', prev, { ic: 'left', disabled: !canPrev }),
        make('span', { className: 'ec-t' }, '다른 모양'),
        btn('', '다음 모양', next, { ic: 'right', disabled: !canNext }),
        sep(),
        btn('', '모든 모양 보기', all, { ic: 'grid' }));
      root.append(pill);
      pill.style.top = r.top + 12 + 'px';
      pill.style.left = Math.max(4, r.right - pill.offsetWidth - 12) + 'px';
    },
    hidePill,
    hideBar,
    // 막대와 알약을 모두 치운다 (글 고치는 중인 칸은 칸이 끝날 때 따로 끝낸다)
    clear() { hideBar(); hidePill(); },
  };
}
