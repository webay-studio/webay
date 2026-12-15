// 화면에서 바로 고치기 도구 (미리보기 iframe 안에 띄운다). 디자인 원본: docs/design/claude-design-editor/webay Editor Canvas.dc.html
// 떠 있는 막대는 이 컨트롤러 하나만 띄운다. 어느 순간에도 막대는 하나만 보인다.
//  - 글·사진·항목을 고르면 그 막대만 뜨고, 영역 막대·'＋영역 추가'는 숨는다(body.ec-busy).
//  - 아무것도 안 고르면 영역 막대 하나(영역 이름 · 다른 모양 ‹ › · 위로 · 아래로 · 설정 · 삭제)가 뜬다.
//  - 좁은 화면(640px 이하)에서는 막대를 화면 아래에 고정한다(하단 도구줄). 고른 대상이 가려지면 스크롤해 보인다.
// 이 파일은 그리기만 한다. 실제 저장·업로드·모양 넘기기는 app.js 가 넘겨 준 함수로 한다.

import { iconSvg } from './editor-icons.js';

const BAR_H = 46;           // 막대 높이(단추 36px + 여백)
const GAP = 8;              // 칸과 막대 사이 간격
const OUT_MS = 140;         // 사라질 때 걸리는 시간
const DOCK_H = 60;          // 좁은 화면 하단 도구줄 높이(여백 포함)
const NARROW = 640;         // 이 폭 이하는 좁은 화면
const PRESS_MS = 700;       // 막대를 누른 뒤 이 시간 안의 포커스 빠짐은 글 고치기를 끝내지 않는다

// avoid: 막대가 가리면 안 되는 자리(상단 메뉴 등)를 페이지 좌표 사각형으로 돌려주는 함수
export function createCanvasTools(doc, { avoid = () => null } = {}) {
  const win = doc.defaultView;
  const root = doc.createElement('div');
  root.className = 'ec-root';
  doc.body.append(root);
  let bar = null, kind = null, pressAt = 0;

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
  // 막대를 누른 시각: 글 고치는 중 칸의 포커스가 막대를 누르는 사이 빠져도 글 고치기를 끝내지 않게 쓴다
  const mark = () => { pressAt = Date.now(); };
  root.addEventListener('pointerdown', mark, true);
  root.addEventListener('touchstart', mark, true);

  const narrow = () => doc.documentElement.clientWidth <= NARROW;
  const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

  // 막대 자리 정하기
  //  - 좁은 화면: 화면 아래에 고정. 고른 대상이 도구줄 밑으로 가려지면 그 대상이 보이게 스크롤한다.
  //  - 넓은 화면: 대상 위(자리 없으면 아래). 대상·상단 메뉴(avoid) 글자를 가리지 않는 첫 자리를 고른다. 화면 밖으로 잘리지 않는다.
  function place(node, r, align = 'left', section = false) {
    if (narrow()) {
      node.classList.add('dock');
      node.style.top = ''; node.style.left = '';
      if (r) {
        const sy = win.scrollY, vh = win.innerHeight, low = sy + vh - DOCK_H;
        const h = r.bottom - r.top;
        if (r.top < sy + 8) win.scrollTo({ top: r.top - 8 });
        else if (r.bottom > low) win.scrollTo({ top: h > vh - DOCK_H - 16 ? r.top - 8 : r.bottom - (vh - DOCK_H) + 8 });
      }
      return;
    }
    node.classList.remove('dock');
    const sy = win.scrollY, sx = win.scrollX, vw = doc.documentElement.clientWidth, vh = win.innerHeight;
    const w = node.offsetWidth, h = node.offsetHeight || BAR_H;
    let x = align === 'right' ? r.right - w : r.left;
    x = Math.max(sx + 4, Math.min(x, sx + vw - w - 4));
    const box = (y) => ({ top: y, bottom: y + h, left: x, right: x + w });
    const minY = sy + 4, maxY = sy + vh - h - 4;
    const av = avoid();
    // 고른 대상과 상단 메뉴(av) 글자 위에는 두지 않는다. 둘 다 피하는 자리가 없으면 메뉴 아래로 내린다.
    const ok = (y) => y >= minY && y <= maxY && !overlaps(box(y), r) && !(av && overlaps(box(y), av));
    const cands = [r.top - h - 2, r.bottom + GAP];
    if (av) cands.push(av.bottom + GAP);
    let top = cands.find(ok);
    if (top == null) top = cands[cands.length - 1];
    node.style.left = x + 'px';
    node.style.top = Math.max(minY, Math.min(top, maxY)) + 'px';
  }
  // 사라질 때 살짝 줄어들며 사라진다
  function drop(node) {
    if (!node) return;
    node.classList.add('out');
    setTimeout(() => node.remove(), OUT_MS);
  }
  function showBar(r, parts, k, align = 'left', section = false) {
    hideBar();
    bar = make('div', { className: 'ec-bar', 'data-kind': k, onmousedown: keepFocusUnlessInput }, ...parts);
    kind = k;
    doc.body.classList.toggle('ec-busy', !section);   // 글·사진·항목을 고르면 영역 막대·'＋영역 추가'를 숨긴다
    root.append(bar);
    place(bar, r, align, section);
    return bar;
  }
  function hideBar() {
    drop(bar); bar = null; kind = null;
    doc.body.classList.remove('ec-busy');
  }
  const pressing = () => Date.now() - pressAt < PRESS_MS;

  return {
    // 도구 안쪽을 눌렀는가 (미리보기 클릭 처리에서 무시하려고)
    owns: (t) => root.contains(t),
    // 지금 떠 있는 막대의 종류: 'text' | 'link' | 'media' | 'item' | 'sec' | null
    kind: () => kind,
    pressing,
    // 글 고치기: 완료 단추(또는 Enter·Esc·칸 밖 누르기)로 끝낸다
    // link: 있으면 '주소' 단추가 붙는다. fmt: { bold(), italic(), remember(), link(href) → 참이면 적용 }
    // 돌려주는 sync({bold, italic}) 로 굵게·기울임 켜짐 표시를 맞춘다
    showText(node, done, link, fmt) {
      let input = null, linkInput = null, boldBtn = null, italicBtn = null;
      const parts = [label('글 고치는 중')];
      if (fmt) {
        boldBtn = btn('굵게', '고른 글을 굵게 (Ctrl+B)', () => fmt.bold(), { cls: 'fmt-b' });
        italicBtn = btn('기울임', '고른 글을 기울여요 (Ctrl+I)', () => fmt.italic(), { cls: 'fmt-i' });
        parts.push(boldBtn, italicBtn,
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
      return {
        inputEl: () => input,
        // 굵게·기울임이 켜져 있으면 버튼도 켜진 모양으로 보여 준다
        sync(st = {}) {
          boldBtn?.classList.toggle('on', !!st.bold); boldBtn?.setAttribute('aria-pressed', st.bold ? 'true' : 'false');
          italicBtn?.classList.toggle('on', !!st.italic); italicBtn?.setAttribute('aria-pressed', st.italic ? 'true' : 'false');
        },
      };
    },
    // 글 칸이 없는 링크(그림 단추 따위): 주소만 고친다
    showLinkOnly(node, value, done) {
      const input = make('input', { type: 'text', className: 'ec-in', value, placeholder: 'https://… 또는 #상담',
        onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); done(input.value); } else if (e.key === 'Escape') { e.preventDefault(); done(undefined); } } });
      input.addEventListener('blur', () => { if (input.isConnected) done(input.value); });
      showBar(rect(node), [label('주소'), input, btn('완료', '주소를 저장해요', () => done(input.value), { cls: 'done' })], 'link');
      input.focus(); input.select();
    },
    // 사진·로고: 누르면 '사진 바꾸기'(파일 고르기 창) · '사진 빼기'. 사진 위에 파일을 끌어다 놓아도 된다.
    // 보이는 위치 단추는 다음 작업에서 data-slot="photo-pos" 자리에 넣는다.
    showMedia(node, { logo = false, hasImage = false, onReplace, onRemove }) {
      const what = logo ? '로고' : '사진';
      showBar(rect(node), [
        btn(hasImage ? `${what} 바꾸기` : `${what} 넣기`, `내 파일을 골라서 ${what}을 바꿔요`, onReplace, { ic: 'photo', cls: 'primary' }),
        hasImage ? btn('빼기', `${what}을 빼요`, onRemove, { ic: 'trash' }) : null,
        make('span', { className: 'ec-slot', 'data-slot': 'photo-pos' }),
        label('또는 사진 위에 끌어다 놓기'),
      ], 'media');
    },
    // 목록 항목 하나: 칸 위 오른쪽에 '위로 · 아래로 · 지우기 · ＋ 항목 추가' 막대 (칸 글을 가리지 않게 칸 바깥에 둔다)
    // 글·사진 막대가 떠 있으면 띄우지 않는다
    showItem(r, { canUp, canDown, up, down, remove, add }) {
      if (kind === 'text' || kind === 'link' || kind === 'media') return;
      showBar(r, [
        btn('위로', '이 항목을 위로 옮겨요', up, { ic: 'up2', disabled: !canUp }),
        btn('아래로', '이 항목을 아래로 옮겨요', down, { ic: 'down2', disabled: !canDown }),
        sep(),
        btn('지우기', '이 항목을 지워요 (되돌리기 가능)', remove, { ic: 'trash' }),
        btn('＋ 항목 추가', '바로 다음에 새 항목을 넣어요', add, { cls: 'primary' }),
      ], 'item', 'right').classList.add('ec-item');
    },
    hideItem() { if (kind === 'item') hideBar(); },
    // 영역 막대 하나: 영역 이름 · 다른 모양 ‹ › · 위로 · 아래로 · 설정 · 삭제 (한 덩어리)
    // sp: { name, canPrev, canNext, prev, next, all, canUp, canDown, up, down, settings, remove }
    // 글·사진·항목을 고르는 중에는 띄우지 않는다
    showSection(r, sp) {
      if (kind && kind !== 'sec') return;
      showBar(r, [
        label(sp.name),
        sep(),
        btn('', '이전 모양', sp.prev, { ic: 'left', disabled: !sp.canPrev, cls: 'nav' }),
        btn('다른 모양', '모든 모양을 그림으로 보고 골라요', sp.all, { cls: 'lbl' }),
        btn('', '다음 모양', sp.next, { ic: 'right', disabled: !sp.canNext, cls: 'nav' }),
        sep(),
        btn('위로', '이 영역을 위로 옮겨요', sp.up, { ic: 'up2', disabled: !sp.canUp }),
        btn('아래로', '이 영역을 아래로 옮겨요', sp.down, { ic: 'down2', disabled: !sp.canDown }),
        btn('설정', '이 영역의 글·사진·목록을 옆 창에서 고쳐요', sp.settings),
        btn('삭제', '이 영역을 지워요', sp.remove, { ic: 'trash' }),
      ], 'sec', 'left', true);
    },
    hideBar,
    // 영역 막대만 치운다 (글·사진·항목 막대는 그대로)
    hideSection() { if (kind === 'sec') hideBar(); },
    clear() { hideBar(); },
  };
}
