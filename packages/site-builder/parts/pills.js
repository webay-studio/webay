// 알약·뱃지·버튼 보정 (T-339). 부품 트리를 올리기 전에 한 번 손본다. 순수 함수 — 시험은 test/pills.test.js.
//
// 왜 필요한가: 올리기(figcraft 의 file.exportSiteHtml)는 칸 폭을 `width:100%; max-width:Npx` 로 바꾸고,
// 폰(600px 이하)에서는 `div, a, p { max-width:100% !important }` 로 px 상한을 없앤다. 그래서
//  ① 가로 줄(알약) 안의 같은 폭 알약 칸들이 줄 폭 100% 가 되어 한 줄에 하나씩 쌓이고(블/인/카),
//  ② 글 자리를 0 에 가깝게 남긴 큰 한쪽 여백(padding-right 315px 등) 때문에 짧은 글이 낱글자로 꺾이고,
//  ③ 사진 위에 놓인(절대 배치) 번호 뱃지·칩은 폭이 부모 폭의 %로 줄어 글이 세로로 갈린다.
// 여기서는 짧은 한 줄 글만 가진 칸을 대상으로 칸·글 크기 규칙만 바꾼다 (좌표·색·글은 그대로).

/** 글자 14자(공백 제외) 이하의 한 줄 글인가 (알약·뱃지·버튼 글) */
export function isLabelText(n) {
  if (!n || n.k !== 'text') return false;
  const t = String(n.text ?? '');
  if (!t || t.includes('\n')) return false;
  return [...t.replace(/\s/g, '')].length <= 16;
}

/** 칸 안(자손 포함)이 짧은 한 줄 글뿐인가 (사진·사각형·긴 글이 없다) */
export function isChip(n, depth = 0) {
  if (!n || n.k !== 'frame' || !n.layout || depth > 3) return false;
  const kids = n.kids ?? [];
  if (!kids.length) return false;
  let texts = 0;
  for (const k of kids) {
    if (k.k === 'text') { if (!isLabelText(k)) return false; texts += 1; }
    else if (k.k === 'frame') { if (!isChip(k, depth + 1)) return false; texts += 1; }
    else return false;
  }
  return texts > 0 && (n.w ?? 0) <= 300;
}

/** 칸을 줄 폭만큼 나눠 갖게 하는 이름 (머리글 메뉴 접기 규칙을 건드리지 않는다) */
const SKIP = (n) => /^fold-/.test(n.name ?? '') || n.name === '주 메뉴';

const lineW = (n) => (n.layout?.pad?.[1] ?? 0) + (n.layout?.pad?.[3] ?? 0);

/** 가로 줄 안에 같은 폭 알약 칸이 줄을 거의 꽉 채우면, 칸들이 줄을 나눠 갖도록(fill) 한다 */
function shareRow(node) {
  const L = node.layout;
  if (!L || L.mode !== 'horizontal') return;
  const kids = node.kids ?? [];
  const chips = kids.filter((k) => k.k === 'frame' && k.layout && isChip(k) && k.sizingH === 'fixed' && k.w <= 140 && k.h <= 60);
  if (chips.length < 2 || chips.length !== kids.length) return;
  // 폭이 거의 같은 칸들만 (메뉴 글 칸처럼 폭이 제각각인 줄은 그대로)
  const ws = kids.map((k) => k.w ?? 0);
  if (Math.max(...ws) - Math.min(...ws) > 2) return;
  const gap = L.gap ?? 0;
  const total = kids.reduce((s, k) => s + (k.w ?? 0), 0) + gap * (kids.length - 1);
  const inner = (node.w ?? 0) - lineW(node);
  if (Math.abs(total - inner) > 6) return;
  node.kids = kids.map((k) => ({ ...k, sizingH: 'fill' }));
}

/** 칸 안의 짧은 글을 모두 줄바꿈 없는 한 줄(hug)로 */
const hugTexts = (n) => (n.k === 'text' ? { ...n, sizingH: 'hug' } : { ...n, kids: (n.kids ?? []).map(hugTexts) });

/**
 * 글만 있는 칸(알약)을 '레이아웃 없는 고정 칸'으로 바꾼다. 올리기는 레이아웃 없는 칸의 px 폭을 그대로 두므로
 * (자동 배치 칸은 폰에서 폭이 100%·% 로 바뀐다) 폰에서도 알약 폭이 줄지 않는다.
 * 글은 칸 안에 놓고(가운데 맞춤이면 칸 폭 전체, 아니면 왼쪽 여백부터), 높이는 칸 높이에서 가운데로 잡는다.
 * 글 한 줄 또는 세로로 쌓인 여러 줄 글만 바꾼다. 그 밖의 칸은 그대로 돌려준다.
 */
export function staticChip(chip) {
  const L = chip.layout;
  const kids = chip.kids ?? [];
  if (!L || !kids.length || !kids.every((k) => k.k === 'text')) return chip;
  if (L.mode === 'horizontal' && kids.length > 1) return chip;
  const [pt, pr, pb, pl] = L.pad ?? [0, 0, 0, 0];
  const gap = L.gap ?? 0;
  const stackH = kids.reduce((s, k) => s + (k.h ?? 0), 0) + gap * (kids.length - 1);
  let y = L.mode === 'vertical' && L.align?.main !== 'center' ? pt : Math.max(0, (chip.h - stackH) / 2);
  if (L.mode === 'horizontal') y = L.align?.cross === 'min' || !L.align?.cross ? pt : Math.max(0, (chip.h - (kids[0].h ?? 0)) / 2);
  const out = [];
  for (const k of kids) {
    const center = (k.font?.align ?? 'left') === 'center' || L.align?.main === 'center' || L.align?.cross === 'center' && L.mode === 'vertical';
    const left = center ? 0 : pl;
    const width = center ? chip.w : Math.max(k.w ?? 0, chip.w - pl);
    out.push({ ...k, x: left, y: Math.round(y), w: width, sizingH: 'fixed', sizingV: 'fixed', font: { ...k.font, align: center ? 'center' : (k.font?.align ?? 'left') }, noSlack: true });
    y += (k.h ?? 0) + gap;
  }
  return { ...chip, layout: null, sizingH: 'fixed', sizingV: 'fixed', kids: out };
}

/**
 * 가로 줄 오른쪽에 큰 빈 여백(칸 폭의 45% 이상)을 남겨 둔 칸은 그 여백을 0 으로 한다.
 * 올리기 뒤 칸이 줄어들 때 줄어드는 건 글 자리뿐이라 'instagram.com'·'★★★★★' 이 낱글자로 꺾인다.
 * 안의 칸이 줄을 채우는(fill) 가운데·오른쪽 맞춤 글이나 색 칸이면 위치가 바뀌므로 건드리지 않는다.
 */
export function dropRightSpace(node) {
  const L = node.layout;
  if (!L || L.mode !== 'horizontal' || node.sizingH === 'hug') return node;
  if (L.align?.main && L.align.main !== 'min') return node;
  const pr = L.pad?.[1] ?? 0;
  if (pr < 60 || pr < (node.w ?? 0) * 0.45) return node;
  const stays = (node.kids ?? []).every((k) => k.sizingH !== 'fill' || (k.k === 'text' && (k.font?.align ?? 'left') === 'left'));
  if (!stays) return node;
  return { ...node, layout: { ...L, pad: [L.pad[0], 0, L.pad[2], L.pad[3]] } };
}

/** 한 줄 글 칸 폭에 두는 6% 여유 (insert.js 가 글을 넣을 때 쓴다. 브라우저 글꼴이 조금 넓어도 줄이 안 바뀌게) */
export const slackWidth = (w) => Math.ceil(w * 1.06);

/**
 * 가로 줄에 고정 폭 한 줄 글만 나란히 있는 정보줄(상호·주소·전화·운영시간)은, 글마다 두는 6% 여유 때문에 칸 폭 합이
 * 줄 폭을 넘기 쉽다. 줄이 넘치면 올린 뒤 칸들이 줄어들어 마지막 글('운영시간 … / 토 / 10:00~18:00')이 꺾인다 (T-345).
 * 이 줄의 좌우 여백은 글을 왼쪽·가운데에 모아 두려고 남은 빈칸일 뿐이라(맞춤은 그대로 둔다) 0 으로 비워 여유를 담는다.
 * 그래도 모자라면 마지막 글을 줄바꿈 없는 한 줄(hug)로 둔다 (줄 오른쪽 끝이라 넘쳐도 다른 칸이 안 밀린다).
 * 좌우 여백이 없는 줄(원래 꽉 찬 줄)·글 아닌 칸이 섞인 줄·왼쪽 여백만 있는 줄은 건드리지 않는다.
 */
export function absorbTextSlack(node) {
  const L = node.layout;
  const kids = node.kids ?? [];
  // 색·테두리가 있는 칸(버튼)은 정보줄이 아니다: 여백을 지우면 글이 테두리에 붙는다
  if (!L || L.mode !== 'horizontal' || kids.length < 2 || node.fill || node.stroke) return node;
  const [pt, pr, pb, pl] = L.pad ?? [0, 0, 0, 0];
  const main = L.align?.main ?? 'min';
  let pad;
  if (main === 'min' && pr > 0) pad = [pt, 0, pb, pl];
  else if (main === 'center' && pr > 0 && Math.abs(pl - pr) <= 4) pad = [pt, 0, pb, 0];
  else return node;
  const slackable = (k) => k.k === 'text' && k.sizingH === 'fixed' && !k.noSlack;
  if (!kids.every(slackable) || kids.some((k) => String(k.text ?? '').includes('\n'))) return node;
  const room = (node.w ?? 0) - pad[1] - pad[3];
  let need = kids.reduce((s, k) => s + slackWidth(k.w ?? 0), 0) + (L.gap ?? 0) * (kids.length - 1);
  let out = kids;
  if (need > room) {
    const last = kids.length - 1;
    out = kids.map((k, i) => (i === last ? { ...k, sizingH: 'hug' } : k));
  }
  return { ...node, kids: out, layout: { ...L, pad } };
}

/**
 * 부품 트리를 복사해 보정한다.
 *  - 사진 위처럼 레이아웃 없는 칸에 놓인(절대 배치) 알약·뱃지:
 *      · 오른쪽 끝에 붙어 있으면(폰에서 남는 폭이 모자라 글이 갈린다) 오른쪽 맞춤 줄 하나로 감싸고 알약은 고정 칸으로
 *      · 아니면 글 폭에 맞춰 늘고 준다(hug)
 *  - 같은 폭 알약 칸이 줄을 꽉 채운 가로 줄은 칸들이 줄을 나눠 갖는다(fill)
 */
export function fixPills(root) {
  const walk = (n, parent) => {
    if (n.k !== 'frame' || SKIP(n)) return n;
    let out = { ...n };
    if (n.layout && parent && !parent.layout && isChip(n)) {
      const room = (parent.w ?? 0) - (n.x ?? 0);
      const st = room < (n.w ?? 0) * 2.2 && (parent.w ?? 0) > 0 ? staticChip(n) : n;
      if (st !== n) {
        const rightPad = Math.max(0, (parent.w ?? 0) - (n.x ?? 0) - (n.w ?? 0));
        return {
          k: 'frame', name: '뱃지 줄', x: 0, y: n.y ?? 0, w: parent.w, h: n.h, sizingH: 'fixed', sizingV: 'hug',
          layout: { mode: 'horizontal', gap: 0, pad: [0, rightPad, 0, 0], align: { main: 'max', cross: 'max' } },
          kids: [{ ...st, x: 0, y: 0 }],
        };
      }
      return { ...hugTexts(n), sizingH: 'hug', sizingV: 'hug' };
    }
    out.kids = (n.kids ?? []).map((k) => walk(k, out));
    shareRow(out);
    out = dropRightSpace(out);
    out = absorbTextSlack(out);
    // 가로 줄 안의 색·테두리 있는 작은 알약(영상 보기·고2~고3 칩): 폰에서 줄 폭 100% 로 늘어나지 않게 고정 칸으로
    if (out.layout?.mode === 'horizontal') {
      out.kids = out.kids.map((k) => (k.k === 'frame' && k.sizingH === 'fixed' && (k.fill || k.stroke) && (k.w ?? 0) <= 140 && (k.h ?? 0) <= 60 && isChip(k) ? staticChip(k) : k));
    }
    return out;
  };
  return walk(root, null);
}
