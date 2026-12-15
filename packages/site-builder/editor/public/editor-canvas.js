// 화면에서 바로 고치기 도구 (미리보기 iframe 안에 띄운다). 디자인 원본: docs/design/claude-design-editor/webay Editor Canvas.dc.html
// 떠 있는 막대는 이 컨트롤러 하나만 띄운다. 어느 순간에도 막대는 하나만 보인다.
//  - 글·사진·항목을 고르면 그 막대만 뜨고, 영역 막대·'＋영역 추가'는 숨는다(body.ec-busy).
//  - 아무것도 안 고르면 영역 막대 하나(영역 이름 · 다른 모양 ‹ › · 위로 · 아래로 · 설정 · 삭제)가 뜬다.
//  - 좁은 화면(640px 이하)에서는 막대를 화면 아래에 고정한다(하단 도구줄). 고른 대상이 가려지면 스크롤해 보인다.
// 이 파일은 그리기만 한다. 실제 저장·업로드·모양 넘기기는 app.js 가 넘겨 준 함수로 한다.

import { iconSvg } from './editor-icons.js';

const BAR_H = 46;           // 막대 높이(단추 36px + 여백)
const GAP = 8;              // 칸과 막대 사이 간격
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
  let cancelPos = null;   // 사진 위치 맞추기 중이면 그 취소 (막대를 떼면 처음 위치로)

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
  // 터치는 손을 떼는 순간(pointerup) 바로 실행한다. 끌기 뒤 첫 탭은 click 이 안 나는 일이 있어서(시험 확인), click 만 믿으면 안 먹는다.
  // 그 뒤에 오는 click 은 한 번 무시하고, touchend 에서 막아 아래 있던 미리보기 칸이 눌리지 않게 한다. 마우스·키보드는 click 그대로.
  const btn = (text, title, fn, { ic, cls = '', disabled = false } = {}) => {
    let touching = false, skipClick = false;
    return make('button', {
      type: 'button', title, 'aria-label': title, className: cls, disabled: disabled ? '' : null,
      onmousedown: (e) => e.preventDefault(),
      onpointerdown: (e) => { if (e.pointerType === 'touch') touching = true; },
      onpointerup: (e) => {
        if (e.pointerType !== 'touch' || !touching || disabled) { touching = false; return; }
        touching = false; skipClick = true; setTimeout(() => { skipClick = false; }, 700);
        e.stopPropagation(); fn();
      },
      ontouchend: (e) => { if (e.cancelable) e.preventDefault(); },
      onclick: (e) => { e.stopPropagation(); if (skipClick) { skipClick = false; return; } fn(); },
    }, ic ? icon(ic) : null, text || null);
  };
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
  // opt.inside: 사진 위치 막대. 위·아래·사진 안쪽 아래·위 가운데 중 글(opt.textEls)과 메뉴(avoid)를 안 가리는 첫 자리.
  function place(node, r, align = 'left', section = false, opt = {}) {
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
    let cands, ok, fallback;
    if (opt.inside) {
      // 사진 위치 막대: 한 줄 높이라 사진 안쪽 아래에도 띄운다. 글 칸·상단 메뉴 글자를 가리지 않는 첫 자리를 고른다.
      const texts = (opt.textEls?.() ?? []).map(rect);
      const hit = (b) => (av && overlaps(b, av)) || texts.some((t) => overlaps(b, t));
      cands = [r.top - h - 2, r.bottom + GAP, r.bottom - h - GAP, r.top + GAP];
      ok = (y) => y >= minY && y <= maxY && !hit(box(y));
      fallback = cands[2];
    } else {
      // 고른 대상과 상단 메뉴(av) 글자 위에는 두지 않는다. 둘 다 피하는 자리가 없으면 메뉴 아래로 내린다.
      ok = (y) => y >= minY && y <= maxY && !overlaps(box(y), r) && !(av && overlaps(box(y), av));
      cands = [r.top - h - 2, r.bottom + GAP];
      if (av) cands.push(av.bottom + GAP);
      fallback = cands[cands.length - 1];
    }
    let top = cands.find(ok);
    if (top == null) top = fallback;
    node.style.left = x + 'px';
    node.style.top = Math.max(minY, Math.min(top, maxY)) + 'px';
  }
  function showBar(r, parts, k, align = 'left', section = false, opt = {}) {
    hideBar();
    bar = make('div', { className: 'ec-bar', 'data-kind': k, onmousedown: keepFocusUnlessInput }, ...parts);
    kind = k;
    doc.body.classList.toggle('ec-busy', !section);   // 글·사진·항목을 고르면 영역 막대·'＋영역 추가'를 숨긴다
    root.append(bar);
    place(bar, r, align, section, opt);
    return bar;
  }
  // 막대는 바로 뗀다: 떠나는 막대가 남아 있으면 한 번에 둘이 보이게 된다
  function hideBar() {
    if (cancelPos) { const f = cancelPos; cancelPos = null; f(); }
    bar?.remove(); bar = null; kind = null;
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
    // 보이는 위치 단추('위치 맞추기')는 data-slot="photo-pos" 자리에 넣는다.
    showMedia(node, { logo = false, hasImage = false, onReplace, onRemove, onPos }) {
      const what = logo ? '로고' : '사진';
      showBar(rect(node), [
        btn(hasImage ? `${what} 바꾸기` : `${what} 넣기`, `내 파일을 골라서 ${what}을 바꿔요`, onReplace, { ic: 'photo', cls: 'primary' }),
        hasImage ? btn('빼기', `${what}을 빼요`, onRemove, { ic: 'trash' }) : null,
        make('span', { className: 'ec-slot', 'data-slot': 'photo-pos' },
          hasImage && onPos ? btn('위치 맞추기', '사진에서 보이는 부분을 끌어서 맞춰요', onPos, { ic: 'grid' }) : null),
        label('또는 사진 위에 끌어다 놓기'),
      ], 'media');
    },
    // 사진 보이는 위치 맞추기: 사진을 끌어서 보이는 부분을 옮긴다(실시간). 완료 때 onDone("x% y%") 한 번, 취소는 처음 위치로.
    // 잘린 곳이 없는 사진은 끌어도 안 움직이니 '이 사진은 잘린 곳이 없어요'라고 알려준다.
    startPhotoPos(img, { value = '50% 50%', onDone, textEls = () => [] }) {
      hideBar();
      const origPos = img.style.objectPosition;
      const m = /^(\d+(?:\.\d+)?)% (\d+(?:\.\d+)?)%$/.exec(value || '');
      let x = m ? Number(m[1]) : 50, y = m ? Number(m[2]) : 50;
      // 칸보다 사진이 넘치는 만큼(px, 음수): 그만큼만 위치를 옮길 수 있다
      const overflow = () => {
        const r = img.getBoundingClientRect(), nw = img.naturalWidth || r.width, nh = img.naturalHeight || r.height;
        const fit = win.getComputedStyle(img).objectFit;
        if (fit !== 'cover' && fit !== 'contain' && fit !== 'none') return { fx: 0, fy: 0 };
        const s = fit === 'cover' ? Math.max(r.width / nw, r.height / nh) : fit === 'contain' ? Math.min(r.width / nw, r.height / nh) : 1;
        return { fx: r.width - nw * s, fy: r.height - nh * s };
      };
      const cropped = (() => { const { fx, fy } = overflow(); return Math.abs(fx) >= 1 || Math.abs(fy) >= 1; })();
      let ov = null, drag = null;
      const apply = () => { img.style.objectPosition = `${x}% ${y}%`; placeOv(); };
      const placeOv = () => {
        if (!ov) return;
        const r = img.getBoundingClientRect();
        Object.assign(ov.style, { left: `${r.left + win.scrollX}px`, top: `${r.top + win.scrollY}px`, width: `${r.width}px`, height: `${r.height}px` });
        ov.setAttribute('aria-valuetext', `${x}% ${y}%`);
      };
      const end = (commit) => {
        cancelPos = null;
        win.removeEventListener('resize', placeOv); win.removeEventListener('scroll', placeOv);
        ov?.remove(); ov = null; hideBar();
        // 저장은 소수 한 자리(렌더가 받는 글자 모양)로 맞춘다. 끌기 값을 그대로 넣으면 렌더가 버린다.
        const r1 = (n) => Math.round(n * 10) / 10;
        if (commit) onDone?.(`${r1(x)}% ${r1(y)}%`); else img.style.objectPosition = origPos;
      };
      const cell = (t, px, py) => btn('', `${t}에 맞춰요`, () => { x = px; y = py; apply(); }, { cls: 'pos-cell' });
      // 아홉 자리는 '자리 ▾'를 눌러 펼친다(기본은 한 줄 막대라 사진 위 글을 가리지 않는다)
      const grid = make('span', { className: 'ec-grid', hidden: '' },
        cell('왼쪽 위', 0, 0), cell('위', 50, 0), cell('오른쪽 위', 100, 0),
        cell('왼쪽', 0, 50), cell('가운데', 50, 50), cell('오른쪽', 100, 50),
        cell('왼쪽 아래', 0, 100), cell('아래', 50, 100), cell('오른쪽 아래', 100, 100));
      const tog = btn('자리 ▾', '아홉 자리 가운데 하나로 바로 맞춰요', () => {
        grid.hidden = !grid.hidden; tog.classList.toggle('on', !grid.hidden);
        tog.setAttribute('aria-expanded', String(!grid.hidden)); reposition();
      }, { cls: 'pos-tog' });
      tog.setAttribute('aria-expanded', 'false');
      // 막대 자리는 사진 기준으로 다시 정한다 (펼치기·접기 뒤 크기가 바뀌므로)
      const posOpt = { inside: true, textEls };
      const reposition = () => { if (bar) place(bar, rect(img), 'left', false, posOpt); };
      showBar(rect(img), [
        label(cropped ? '끌어서 옮기세요' : '이 사진은 잘린 곳이 없어요'),
        cropped ? tog : null,
        cropped ? btn('가운데로', '사진을 가운데에 맞춰요', () => { x = 50; y = 50; apply(); }) : null,
        btn('취소', '처음 위치로 되돌리고 끝내요', () => end(false)),
        btn('완료', '이 위치로 저장해요', () => end(true), { cls: 'done' }),
        cropped ? grid : null,
      ], 'pos', 'left', false, posOpt);
      // 막대를 띄운 뒤에 뗌 동작을 건다. (앞에 걸면 showBar 안의 hideBar 가 바로 원래 위치로 되돌려 버린다)
      cancelPos = () => { win.removeEventListener('resize', placeOv); win.removeEventListener('scroll', placeOv); ov?.remove(); ov = null; img.style.objectPosition = origPos; };
      if (!cropped) return;
      // 사진 위에 올라타는 투명 판: 끌기만 받는다. touch-action:none 이라 손가락 끌기에 화면이 스크롤되지 않는다.
      ov = make('div', { className: 'ec-drag', role: 'slider', 'aria-label': '사진 보이는 곳 끌기' });
      ov.style.cssText = 'position:absolute;z-index:2147483050;touch-action:none;cursor:move;background:transparent';
      let capId = null;
      ov.addEventListener('pointerdown', (e) => { e.stopPropagation(); capId = e.pointerId; ov.setPointerCapture?.(e.pointerId); drag = { sx: e.clientX, sy: e.clientY, x0: x, y0: y }; });
      ov.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const { fx, fy } = overflow();
        // 손가락을 따라 사진이 움직이게: 오른쪽으로 끌면 왼쪽 잘린 곳이 보인다 (위치 % 는 줄어든다)
        if (Math.abs(fx) >= 1) x = Math.min(100, Math.max(0, drag.x0 + ((e.clientX - drag.sx) / fx) * 100));
        if (Math.abs(fy) >= 1) y = Math.min(100, Math.max(0, drag.y0 + ((e.clientY - drag.sy) / fy) * 100));
        apply();
      });
      // 끌기가 끝나면 포인터 점유를 푼다(안 풀면 다음 탭이 단추에 닿지 않는다: 390 확인)
      const up = () => { drag = null; if (capId != null) { ov.releasePointerCapture?.(capId); capId = null; } };
      ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up);
      ov.addEventListener('click', (e) => e.stopPropagation());
      root.append(ov);
      win.addEventListener('resize', placeOv); win.addEventListener('scroll', placeOv);
      placeOv();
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
