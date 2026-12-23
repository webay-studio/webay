// 편집 단추 줄(EditBar)의 계산만 모은 순수 함수. 화면·편집기 없이 시험한다.

export type NodeId = number | string;
export type PageNode = { id: NodeId; name?: string; type?: string; visible?: boolean; children?: PageNode[] };

const same = (a: NodeId, b: NodeId) => String(a) === String(b);

/** 페이지 틀 바로 아래 영역 하나 */
export type Section = { id: NodeId; name: string; canUp: boolean; canDown: boolean };

function contains(node: PageNode, id: NodeId): boolean {
  return same(node.id, id) || (node.children ?? []).some((c) => contains(c, id));
}

/** 고른 것들이 모두 속한 영역 하나. 아무것도 안 골랐거나, 페이지 틀 자체를 골랐거나, 영역이 둘 이상이면 null */
export function sectionOf(page: PageNode | null, selection: NodeId[]): Section | null {
  const kids = page?.children ?? [];
  let found: PageNode | null = null;
  for (const id of selection) {
    const hit = kids.find((k) => contains(k, id));
    if (!hit || (found && found !== hit)) return null;
    found = hit;
  }
  if (!found) return null;
  return {
    id: found.id,
    name: found.name?.trim() || '영역',
    canUp: moveIndex(page, found.id, -1) !== null,
    canDown: moveIndex(page, found.id, 1) !== null,
  };
}

/** 영역을 위(-1)·아래(1)로 옮길 때 node.reorder 에 줄 자리. 숨긴 영역은 건너뛴다. 옮길 곳이 없으면 null */
export function moveIndex(page: PageNode | null, id: NodeId, dir: -1 | 1): number | null {
  const kids = page?.children ?? [];
  let i = kids.findIndex((k) => same(k.id, id));
  if (i < 0) return null;
  for (i += dir; i >= 0 && i < kids.length; i += dir) {
    if (kids[i].visible !== false) return i;
  }
  return null;
}

export type ImagePaint = { type: string; scale_mode?: string; visible?: boolean; [key: string]: unknown };
export type Photo = { id: NodeId; index: number; paint: ImagePaint };

/** 사진(사진으로 채운 도형 포함)이면 맨 위에 보이는 사진 채우기의 자리. 아니면 null */
export function photoOf(node: { id: NodeId; fills?: ImagePaint[] } | null | undefined): Photo | null {
  const fills = node?.fills ?? [];
  for (let i = fills.length - 1; i >= 0; i--) {
    const paint = fills[i];
    if (paint.type === 'image' && paint.visible !== false) return { id: node!.id, index: i, paint };
  }
  return null;
}

export type PhotoNode = { id: NodeId; type?: string; visible?: boolean; fills?: ImagePaint[]; children?: PhotoNode[] };

/** 고른 것 안에서 바꿀 사진: 고른 것이 사진이면 그것, 아니면 안에 보이는 사진이 딱 한 장일 때 그 사진 (깊이 든 사진까지 여러 번 누르지 않게) */
export function photoIn(node: PhotoNode | null | undefined): Photo | null {
  const own = photoOf(node);
  if (own || !node) return own;
  const found: Photo[] = [];
  const walk = (n: PhotoNode) => {
    for (const c of n.children ?? []) {
      if (c.visible === false) continue;
      const photo = photoOf(c);
      if (photo) found.push(photo);
      walk(c);
    }
  };
  walk(node);
  return found.length === 1 ? found[0] : null;
}

/** 공개 한도: 사진 한 장 3MB (서버 FIG_MAX_ASSET_BYTES 와 같은 값) */
export const MAX_PHOTO_BYTES = 3_000_000;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/**
 * 사진만 바꾸는 명령 묶음 (되돌리기 한 번). 자리·크기·모서리·링크는 손대지 않는다.
 * image.replace 는 예전 채우기 방식(자르기 등)을 그대로 두므로, '채움'이 아니면 칸을 채우게 바꾼다.
 */
export function replacePhotoCommands(photo: Photo, data: string): { command: string; as?: string; params: unknown }[] {
  const { id, index, paint } = photo;
  const commands: { command: string; as?: string; params: unknown }[] = [{ command: 'image.replace', as: 'photo', params: { ids: [id], index, data } }];
  if (paint.scale_mode !== 'fill') {
    commands.push({
      command: 'fill.set',
      params: { ids: [id], index, paint: { ...paint, image: { $ref: 'photo', field: 'image' }, scale_mode: 'fill', crop: null, rotation: 0, scale: 1 } },
    });
  }
  return commands;
}

/** 옮긴 영역이 보이도록 화면 가운데를 어디로 둘지. 이미 다 보이면 null */
export function revealCy(view: { cy: number; vh: number; zoom: number }, box: { y: number; height: number }): number | null {
  if (!(view.zoom > 0) || !(view.vh > 0)) return null;
  const half = view.vh / 2 / view.zoom;
  const margin = 16 / view.zoom;
  if (box.y >= view.cy - half && box.y + box.height <= view.cy + half) return null;
  // 화면에 다 들어가면 가운데에, 더 크면 영역 맨 위를 화면 위에
  if (box.height + 2 * margin <= 2 * half) return box.y + box.height / 2;
  return box.y - margin + half;
}
