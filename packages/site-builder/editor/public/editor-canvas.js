// 화면에서 바로 고치기 도구 (미리보기 iframe 안에 띄운다). 디자인 원본: docs/design/claude-design-editor/webay Editor Canvas.dc.html
// 글을 누르면 '굵게 · 기울임 · 링크 · 완료' 막대, 사진을 누르면 '사진 바꾸기 · 빼기' 막대, 영역 위에는 '‹ 다른 모양 ›' 알약,
// 목록 항목 위에는 '위로 · 아래로 · 지우기 · ＋ 항목 추가' 막대가 뜬다. 한 번에 하나만 뜬다.
// 이 파일은 그리기만 한다. 실제 저장·업로드·모양 넘기기는 app.js 가 넘겨 준 함수로 한다.

import { iconSvg } from './editor-icons.js';

const BAR_H = 46;           // 막대 높이(단추 36px + 여백)
const GAP = 8;              // 칸과 막대 사이 간격
const OUT_MS = 140;         // 사라질 때 걸리는 시간

export function createCanvasTools(doc) {
  const win = doc.defaultView;
  const root = doc.createElement('div');
  root.className = 'ec-root';
  doc.body.append(root);
  let bar = null, pill = null, itemPill = null;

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
  // 아이콘: 공용 한 벌(editor-icons.js). 막대 안에서는 16px로 통일한다
  const icon = (name) => {
    const s = make('span', { className: 'ec-ic', 'aria-hidden': 'true' });
    s.innerHTML = iconSvg(name, 16);
    return s;
  };
  // 도구 단추: 글자와 아이콘을 함께 쓴다. 누르기 전에 글 칸의 포커스를 뺏지 않는다(글 고치는 중에도 누를 수 있게)
  const btn = (text, title, fn, { ic, cls = '', disabled = false } = {}) => make('button', {
    type: 'button', title, 'aria-label': title, className: cls, disabled: disabled ? '' : null,
    onmousedown: (e) => e.preventDefault(),
    onclick: (e) => { e.stopPropagation(); fn(); },
  }, ic ? icon(ic) : null, text || null);
  const sep = () => make('span', { className: 'ec-sep' });
  const label = (text) => make('span', { className: 'ec-lbl' }, text);
  // 입력 칸(주소 칸)을 누를 때는 포커스를 뺏지 않는 단추 규칙을 빼 준다
  const keepFocusUnlessInput = (e) => { if (e.target.tagName !== 'INPUT') e.preventDefault(); };

  // 막대를 칸 위에 붙인다(위 자리가 없으면 아래). 가로는 화면 안에 들어오게 맞춘다. 글을 덮지 않도록 칸 바깥에만 둔다.
  function place(node, r, align = 'left') {
    const sy = win.scrollY, vw = doc.documentElement.clientWidth;
    let top = r.top - BAR_H - 2;
    if (top < sy + 4) top = r.bottom + GAP;
    node.style.top = top + 'px';
    const w = node.offsetWidth;
    const x = align === 'right' ? r.right - w : r.left;
    node.style.left = Math.max(4, Math.min(x, vw - w - 4)) + 'px';
  }
  // 사라질 때 살짝 줄어들며 사라진다
  function drop(node) {
    if (!node) return;
    node.classList.add('out');
    setTimeout(() => node.remove(), OUT_MS);
  }
  function showBar(r, parts, kind) {
    hideBar(); hideItem();
    bar = make('div', { className: 'ec-bar', 'data-kind': kind, onmousedown: keepFocusUnlessInput }, ...parts);
    root.append(bar);
    place(bar, r);
  }
  function hideBar() { drop(bar); bar = null; }
  function hidePill() { drop(pill); pill = null; }
  function hideItem() { drop(itemPill); itemPill = null; }

  return {
    // 도구 안쪽을 눌렀는가 (미리보기 클릭 처리에서 무시하려고)
    owns: (t) => root.contains(t),
    // 글 고치는 중: 완료 단추(또는 Enter·Esc·칸 밖 누르기)로 끝낸다
    // link: 있으면 '주소' 단추가 붙는다. 누르면 주소 칸이 막대 안에 열리고, 완료(Enter)하면 done(주소)로 넘어간다.
    // fmt: { bold(), italic(), remember(), link(href) → 참이면 적용 }. 굵게·기울임·선택 글 링크를 이 막대에서 쓴다.
    showText(node, done, link, fmt) {
      let input = null, linkInput = null;
      const parts = [label('글 고치는 중')];
      if (fmt) {
        parts.push(
          btn('굵게', '고른 글을 굵게 (Ctrl+B)', () => fmt.bold(), { cls: 'fmt-b' }),
          btn('기울임', '고른 글을 기울여요 (Ctrl+I)', () => fmt.italic(), { cls: 'fmt-i' }),
          btn('링크', '고른 글에 링크를 달아요', () => {
            if (linkInput) return linkInput.focus();
            fmt.remember();
            linkInput = make('input', { type: 'text', className: 'ec-in', placeholder: 'https://… 또는 전화·메일',
              onkeydown: (e) => {
                if (e.isComposing) return;
                if (e.key === 'Enter') { e.preventDefault(); if (fmt.link(linkInput.value)) { linkInput.remove(); linkInput = null; } }
                else if (e.key === 'Escape') { e.stopPropagation(); linkInput.remove(); linkInput = null; node.focus(); }
              } });
            bar.insertBefore(linkInput, bar.lastChild); linkInput.focus();
          }, { ic: 'link' }),
          sep());
      }
      if (link) {
        parts.push(btn('주소', '이 글이 가는 주소를 고쳐요', () => {
          if (input) return input.focus();
          input = make('input', { type: 'text', className: 'ec-in', value: link.value, placeholder: 'https://… 또는 #상담',
            onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); done(input.value); } else if (e.key === 'Escape') { e.stopPropagation(); input.value = link.value; input.blur(); } } });
          input.addEventListener('blur', () => { if (input.isConnected) done(input.value); });
          bar.insertBefore(input, bar.lastChild); input.focus(); input.select();
        }, { ic: 'link' }));
      }
      parts.push(btn('완료', '글 고치기를 끝내요', () => done(input ? input.value : undefined), { cls: 'done' }));
      showBar(rect(node), parts, 'text');
      return { inputEl: () => input };
    },
    // 글 칸이 없는 링크(그림 단추 따위): 주소만 고친다
    showLinkOnly(node, value, done) {
      let input = make('input', { type: 'text', className: 'ec-in', value, placeholder: 'https://… 또는 #상담',
        onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); done(input.value); } else if (e.key === 'Escape') { e.preventDefault(); done(undefined); } } });
      input.addEventListener('blur', () => { if (input.isConnected) done(input.value); });
      showBar(rect(node), [label('주소'), input, btn('완료', '주소를 저장해요', () => done(input.value), { cls: 'done' })], 'link');
      input.focus(); input.select();
    },
    // 사진·로고: 누르면 '사진 바꾸기'(파일 고르기 창) · '사진 빼기'. 사진 위에 파일을 끌어다 놓아도 된다.
    showMedia(node, { logo = false, hasImage = false, onReplace, onRemove }) {
      const what = logo ? '로고' : '사진';
      showBar(rect(node), [
        btn(hasImage ? `${what} 바꾸기` : `${what} 넣기`, `내 파일을 골라서 ${what}을 바꿔요`, onReplace, { ic: 'photo', cls: 'primary' }),
        hasImage ? btn('빼기', `${what}을 빼요`, onRemove, { ic: 'trash' }) : null,
        label('또는 사진 위에 끌어다 놓기'),
      ], 'media');
    },
    // 영역 오른쪽 위의 '‹ 다른 모양 ›' 알약(디자인: top·right 8px). 가운데 글을 누르면 모양 고르기 창이 열린다.
    // 같은 묶음에 모양이 없는 쪽 화살표는 흐리게 한다. r: 영역의 페이지 좌표 { top, bottom, left, right } (app.js 의 rectOf)
    showPill(r, { canPrev, canNext, prev, next, all }) {
      hidePill();
      pill = make('div', { className: 'ec-pill', onmousedown: (e) => e.preventDefault() },
        btn('', '이전 모양', prev, { ic: 'left', disabled: !canPrev, cls: 'nav' }),
        btn('다른 모양', '모든 모양을 그림으로 보고 골라요', all, { cls: 'lbl' }),
        btn('', '다음 모양', next, { ic: 'right', disabled: !canNext, cls: 'nav' }));
      root.append(pill);
      pill.style.top = r.top + 8 + 'px';
      pill.style.left = Math.max(4, r.right - pill.offsetWidth - 8) + 'px';
    },
    hidePill,
    hideBar,
    // 목록 항목 하나: 칸 위 오른쪽에 '위로 · 아래로 · 지우기 · ＋ 항목 추가' 막대 (칸 글을 가리지 않게 칸 바깥에 둔다)
    showItem(r, { canUp, canDown, up, down, remove, add }) {
      if (bar) return; // 글·사진 막대가 떠 있을 때는 목록 막대를 띄우지 않는다
      hideItem();
      itemPill = make('div', { className: 'ec-bar ec-item', onmousedown: (e) => e.preventDefault() },
        btn('위로', '이 항목을 위로 옮겨요', up, { ic: 'up2', disabled: !canUp }),
        btn('아래로', '이 항목을 아래로 옮겨요', down, { ic: 'down2', disabled: !canDown }),
        sep(),
        btn('지우기', '이 항목을 지워요 (되돌리기 가능)', remove, { ic: 'trash' }),
        btn('＋ 항목 추가', '바로 다음에 새 항목을 넣어요', add, { cls: 'primary' }));
      root.append(itemPill);
      place(itemPill, r, 'right');
    },
    hideItem,
    // 막대와 알약을 모두 치운다 (글 고치는 중인 칸은 칸이 끝날 때 따로 끝낸다)
    clear() { hideBar(); hidePill(); hideItem(); },
  };
}
