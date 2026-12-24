// 부품 트리를 figcraft 명령으로 조립한다 (SVG 가져오기 안 씀 → auto layout 이 살아 있다).
// exec(cmd, params) 는 figcraft.execute 와 같은 모양이다. 패널과 시험 스크립트가 같은 함수를 쓴다.
//   글 → text.create + node.set(고정 폭) + text.style(hyperlink)
//   칸·프레임 → frame.create / shape.rectangle (+ 링크는 proto.interaction.add 의 openUrl)
//   사진 → file.import(base64) + node.set(크기)
// 명령 하나가 실패해도 나머지는 계속 넣고, 실패 목록을 돌려준다.

import { fixPills, slackWidth } from './pills.js';
import { fixHeader } from './header.js';

const FONT = 'Pretendard';

/** 가져온 사진 바이트를 base64 로 (loadImage 는 src → Uint8Array 또는 base64 문자열) */
const hasHref = (u) => typeof u === 'string' && u.trim() !== '';

/**
 * 짧은 한 줄 글(글자 14자 이하, 줄바꿈 없음)이 칸보다 좁게 눌려 있으면 참 (칸 폭의 2.5배 안쪽).
 * 그런 글은 칸이 좁아 단어 중간에서 쪼개진 것이므로 글 폭만큼 넓힌다 ("신|청", "료|실" 방지).
 * 칸을 채우는(fill) 글은 칸이 글 폭과 거의 같을 때도 참이다: 올린 뒤 브라우저 글꼴이 조금만 넓어도
 * 칸 폭이 모자라 '0/3', '92/%' 처럼 낱글자로 꺾이기 때문이다 (T-339). 가운데·오른쪽 맞춤은 더 엄격하게 본다.
 * 긴 글·여러 줄 문단은 그대로 칸 폭을 지킨다.
 */
export function shortLabelNeedsHug(node) {
  const t = String(node.text ?? '');
  if (!t || t.includes('\n')) return false;
  const chars = [...t.replace(/\s/g, '')].length;
  const size = node.font?.size ?? 16;
  // 칸을 채우는 한 줄 글은 16자('전화 상담 02-123-4567')까지 본다: 15~16자 버튼 글이 14자 한도에 걸려 칸 폭에 갇혀
  // 올린 뒤 '02-123-|4567' 로 꺾였다 (T-345). 길어서 폰에서 줄이 바뀌어야 하는 글은 아래 폭 상한(260px)으로 거른다.
  if (chars > 14) {
    const lh = node.font?.lh || size * 1.4;
    const oneLine = (node.h ?? 0) <= lh * 1.6;
    if (!(chars <= 16 && node.sizingH === 'fill' && oneLine)) return false;
  }
  // 가운뎃점(·)은 한 글자 폭이 아니라 반 글자도 안 된다 ('강사·커리큘럼' 이 칸보다 길다고 잘못 어림해 감싸기가 되지 않게)
  const est = [...t].reduce((s, c) => s + (/\s/.test(c) ? 0.3 : c === '\u00b7' ? 0.4 : /[\x00-\x7f]/.test(c) ? 0.55 : 1), 0) * size;
  const w = node.w ?? 0;
  if (chars <= 14 && est > w && est <= w * 2.5) return true;
  if (node.sizingH === 'fill' && w > 0) {
    // 숫자·기호가 많은 글은 어림값이 낮게 나오므로 영문·숫자 폭을 조금 크게 본다
    const wide = [...t].reduce((s, c) => s + (/\s/.test(c) ? 0.3 : /[\x00-\x7f]/.test(c) ? 0.62 : 1), 0) * size;
    const edge = (node.font?.align ?? 'left') === 'left' ? 0.72 : 0.8;
    if (chars > 14 && wide > 260) return false;
    return wide >= w * edge && wide <= w * 2.5;
  }
  return false;
}

/**
 * part: layout.js 의 sectionPart 결과. parent: 넣을 프레임 id.
 * opts.loadImage(src) → base64 문자열 (없으면 사진은 넣지 않는다).
 * opts.index: 넣을 자리(부모 안 순서). 돌려주는 값: { id, stats: {frames, rects, texts, images, links}, failures: [{ name, cmd, reason }] }
 */
export async function insertPart(exec, part, { parent, x = 0, y = 0, loadImage, index } = {}) {
  const stats = { frames: 0, rects: 0, texts: 0, images: 0, links: 0 };
  const failures = [];
  const run = async (cmd, params, name) => {
    try {
      return await exec(cmd, params);
    } catch (e) {
      failures.push({ name, cmd, reason: String(e?.message ?? e).slice(0, 200) });
      return null;
    }
  };

  const linkCmd = async (id, href, name) => {
    if (!hasHref(href)) return;
    const r = await run('proto.interaction.add', { id, action: { type: 'openUrl', url: href, openInNewTab: true } }, name);
    if (r) stats.links += 1;
  };

  const place = async (node, parentId, px, py, inCellRow = false, centered = false) => {
    if (node.k === 'frame') {
      const props = { sizingH: node.sizingH ?? 'fixed', sizingV: node.sizingV ?? 'fixed' };
      // 배경이 없으면 채우기를 비운다 (frame.create 는 기본 흰 채우기를 준다)
      props.fills = node.fill ? [node.fill] : [];
      if (node.stroke) props.stroke = node.stroke;
      if (node.radius) props.cornerRadius = node.radius;
      if (node.clip) props.clip = true;
      if (node.layout) {
        props.layout = node.layout.mode;
        props.gap = node.layout.gap;
        props.padding = node.layout.pad;
        if (node.layout.align?.main && node.layout.align.main !== 'min') props.mainAlign = node.layout.align.main;
        if (node.layout.align?.cross && node.layout.align.cross !== 'min') props.crossAlign = node.layout.align.cross;
      }
      const made = await run('frame.create', { parent: parentId, x: px, y: py, width: node.w, height: node.h, name: node.name, props }, node.name);
      if (!made?.id) return;
      stats.frames += 1;
      await linkCmd(made.id, node.href, node.name);
      // 글만 있는 가로 줄(간격 0, 글마다 칸 폭 고정 = 다음 글 자리까지)은 칸 폭이 곧 글 사이 간격이다.
      // 여기 글을 '글 폭만큼(hug)'으로 바꾸면 간격이 사라져 글이 붙는다 → 칸 폭을 그대로 둔다 (T-348: c05 머리글 메뉴)
      const kids = node.kids ?? [];
      const cellRow = node.layout?.mode === 'horizontal' && !node.layout.gap && kids.length > 1
        && kids.every((k) => k.k === 'text' && k.sizingH === 'fixed' && !k.noSlack);
      const centers = node.layout?.mode === 'vertical' && node.layout.align?.cross === 'center';
      // 칸마다 6% 여유를 주면 줄 폭을 넘는 줄은 마지막 메뉴 글이 잘린다('학부모 공지·상') → 잰 칸 폭 그대로, 마지막 글만 글 폭만큼
      const room = (node.w ?? 0) - (node.layout?.pad?.[1] ?? 0) - (node.layout?.pad?.[3] ?? 0);
      const tight = cellRow && kids.reduce((sum, k) => sum + slackWidth(k.w), 0) > room + 1;
      for (const [i, k] of kids.entries()) {
        // 여러 줄로 꺾이는 마지막 글(표의 설명 칸)은 한 줄로 펴지면 안 되므로 잰 폭 그대로
        const single = !String(k.text).includes('\n') && (k.h ?? 0) <= (k.font?.lh || (k.font?.size ?? 16) * 1.4) * 1.6;
        const kid = !tight ? k : i === kids.length - 1 && single ? { ...k, sizingH: 'hug' } : { ...k, exact: true };
        await place(kid, made.id, kid.x ?? 0, kid.y ?? 0, cellRow, centers);
      }
      return made.id;
    }
    if (node.k === 'rect') {
      const props = { fills: node.fill ? [node.fill] : [] };
      if (node.stroke) props.stroke = node.stroke;
      if (node.radius) props.cornerRadius = node.radius;
      // 사진 덮개: 잠가 두어 눌러도 아래 사진이 골라지게. 레이어 목록에서 알아보게 이름도 붙인다
      if (node.locked) Object.assign(props, { locked: true, name: node.name });
      const made = await run('shape.rectangle', { parent: parentId, x: px, y: py, width: node.w, height: node.h, props }, node.name);
      if (!made?.id) return;
      stats.rects += 1;
      await linkCmd(made.id, node.href, node.name);
      return;
    }
    if (node.k === 'text') {
      const f = node.font ?? {};
      const props = {
        fontFamily: FONT,
        fontSize: f.size,
        fontWeight: f.weight,
        fill: f.color,
        lineHeight: f.lh,
        letterSpacing: f.ls || 0,
        textAlign: f.align ?? 'left',
      };
      // 굳힌 칸(noSlack)의 한 줄 글은 잰 폭 그대로라, 편집기 글 폭이 1px 만 넓어도 끝 글자가 다음 줄로 넘어가 잘린다
      // ('전화 상/담', '1단/계'). 몇 px 여유를 주되 가운데·오른쪽 맞춤 글은 자리가 안 밀리게 그만큼 왼쪽에서 시작한다
      const oneLine = !String(node.text ?? '').includes('\n') && (node.h ?? 0) <= (f.lh || (f.size ?? 16) * 1.4) * 1.6;
      const spare = node.noSlack && oneLine ? Math.max(2, slackWidth(node.w) - node.w) : 0;
      const back = f.align === 'center' ? spare / 2 : f.align === 'right' ? spare : 0;
      const made = await run('text.create', { parent: parentId, text: node.text, x: px - back, y: py, props }, node.name);
      if (!made?.id) return;
      stats.texts += 1;
      // 고정 폭: 줄이 바뀌는 높이는 글이 정한다 (390 으로 줄이면 자연스럽게 줄바꿈)
      // 한 줄 글은 글 폭만큼(줄 안 바뀜), 칸을 채우는 글은 칸 폭, 여러 줄 글은 줄 폭을 고정하고 높이는 글이 정한다
      // 그림대로 줄을 끊은 왼쪽 맞춤 제목(lines)은 글 폭만큼: 칸 폭에서 한 글자가 더 넘어가지 않게
      const sizing = node.sizingH === 'hug' || (node.lines && ((f.align ?? 'left') === 'left' || (f.align === 'center' && centered))) || (!node.noSlack && !inCellRow && shortLabelNeedsHug(node))
        ? { sizingH: 'hug', textAutoResize: 'widthAndHeight' }
        : node.sizingH === 'fill'
          ? { sizingH: 'fill', textAutoResize: 'height' }
          // 칸 폭에 살짝 여유(6%)를 둬서 브라우저 글꼴 폭 차이로 긴 글 단어가 줄 끝에서 쪼개지지 않게 한다
          : { sizingH: 'fixed', width: node.exact ? node.w : node.noSlack ? node.w + spare : slackWidth(node.w), textAutoResize: 'height' };
      await run('node.set', { id: made.id, props: sizing }, node.name);
      for (const l of node.links ?? []) {
        if (!hasHref(l.href)) continue;
        const r = await run('text.style', { id: made.id, start: l.start, end: l.end, hyperlink: l.href }, node.name);
        if (r) stats.links += 1;
      }
      return;
    }
    if (node.k === 'image') {
      if (!loadImage) return;
      let data;
      try { data = await loadImage(node.src); } catch (e) { failures.push({ name: node.name, cmd: 'loadImage', reason: String(e?.message ?? e) }); return; }
      if (!data) return;
      const made = await run('file.import', { data, name: node.src.split('/').pop() || 'photo.jpg', x: px, y: py }, node.name);
      if (!made?.id) return;
      await run('node.reparent', { ids: [made.id], parent: parentId }, node.name);
      // 옮기면 페이지 좌표가 그대로 남아 부모 밖(음수·원점)으로 나간다 → 부모 기준 x/y 를 다시 준다
      stats.images += 1;
      await run('node.set', { id: made.id, props: { x: px, y: py, sizingH: 'fixed', sizingV: 'fixed', width: node.w, height: node.h, ...(node.radius ? { cornerRadius: node.radius } : {}) } }, node.name);
      await linkCmd(made.id, node.href, node.name);
    }
  };

  const rootId = await place(fixPills(fixHeader({ ...part, k: 'frame' })), parent, x, y);
  // index 가 있으면 페이지 틀 안에서 그 자리로 옮긴다 (끌어 놓기: 놓은 높이에 맞는 섹션 사이). 없으면 맨 끝.
  if (index != null && rootId) await run('node.reparent', { ids: [rootId], parent, index }, part.name);
  return { stats, failures, id: rootId ?? null };
}

/** 부품 트리 안의 글·사진·링크 수 (원본 셈과 비교할 때 쓴다) */
export function countPart(node, acc = { texts: 0, images: 0, links: 0, frames: 0, rects: 0 }) {
  if (!node) return acc;
  if (node.k === 'text') {
    acc.texts += 1;
    acc.links += (node.links ?? []).filter((l) => hasHref(l.href)).length;
  }
  if (node.k === 'image') acc.images += 1;
  if (node.k === 'frame') acc.frames += 1;
  if (node.k === 'rect') acc.rects += 1;
  if (hasHref(node.href) && (node.k === 'frame' || node.k === 'rect' || node.k === 'image')) acc.links += 1;
  for (const k of node.kids ?? []) countPart(k, acc);
  return acc;
}
