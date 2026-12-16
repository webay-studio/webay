// 끌어 놓기 계산: 화면(편집기 iframe) 위의 마우스 자리 → 페이지 좌표 → 페이지 틀 안 섹션 사이 자리.
// figcraft 가 주는 값만 쓴다: view.get (가운데 자리 cx·cy, 확대 zoom, 뷰 크기 vw·vh)과
// ui.inspect 의 canvas.rect (캔버스가 iframe 안에서 놓인 자리, 점 단위). 드래그를 시작할 때 한 번 읽고, 그동안 쓴다
// (드래그 중에는 편집기가 마우스를 받지 않으니 확대·이동이 바뀌지 않는다).

type Exec = (cmd: string, params?: unknown) => Promise<any>;
export type FigcraftLike = { execute: Exec; request: (method: string, params?: unknown) => Promise<any> };

/** 페이지 틀 안의 섹션 하나의 자리 (페이지 좌표) */
export type Box = { id: number | string; top: number; bottom: number; left: number; right: number };

export type DropMap = {
  zoom: number;
  originX: number; // 화면 왼쪽 위에 보이는 페이지 x
  originY: number;
  canvasX: number; // 캔버스 왼쪽 위 (iframe 안, 점)
  canvasY: number;
  boxes: Box[]; // 페이지 틀의 자식 순서대로
  pageLeft: number; // 페이지 틀 자리 (페이지 좌표)
  pageRight: number;
};

const num = (v: unknown, dflt = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : dflt);

/** 페이지 틀 자식들의 자리. 틀이 없거나 못 읽으면 빈 목록 (맨 위에 놓는다) */
async function readBoxes(fc: FigcraftLike, pageFrame: number | string | null): Promise<{ boxes: Box[]; left: number; right: number }> {
  if (pageFrame === null) return { boxes: [], left: 0, right: 1440 };
  try {
    const node = await fc.execute('node.get', { id: pageFrame, depth: 1, fields: ['name', 'absoluteBounds'] });
    const b = node?.absoluteBounds ?? {};
    const left = num(b.x);
    const right = left + num(b.width, 1440);
    const boxes: Box[] = (node?.children ?? []).map((k: any) => {
      const kb = k.absoluteBounds ?? {};
      const top = num(kb.y);
      return { id: k.id, top, bottom: top + num(kb.height), left: num(kb.x), right: num(kb.x) + num(kb.width) };
    });
    return { boxes, left, right };
  } catch {
    return { boxes: [], left: 0, right: 1440 };
  }
}

/** 드래그 시작 때 한 번 읽는다 */
export async function readDropMap(fc: FigcraftLike, pageFrame: number | string | null): Promise<DropMap> {
  const [view, ui, page] = await Promise.all([fc.execute('view.get'), fc.request('ui.inspect'), readBoxes(fc, pageFrame)]);
  const zoom = Math.max(num(view?.zoom, 1), 1e-6);
  const rect: number[] = ui?.canvas?.rect ?? [0, 0, num(view?.vw), num(view?.vh)];
  return {
    zoom,
    originX: num(view?.cx) - num(view?.vw) / 2 / zoom,
    originY: num(view?.cy) - num(view?.vh) / 2 / zoom,
    canvasX: num(rect[0]),
    canvasY: num(rect[1]),
    boxes: page.boxes,
    pageLeft: page.left,
    pageRight: page.right,
  };
}

/** 페이지 y → iframe 안의 점 y (iframe 의 위 모서리 기준) */
export function pageYToFrameY(m: DropMap, py: number): number {
  return m.canvasY + (py - m.originY) * m.zoom;
}

/** iframe 안의 점 y → 페이지 y */
export function frameYToPageY(m: DropMap, fy: number): number {
  return m.originY + (fy - m.canvasY) / m.zoom;
}

/** 놓은 높이(페이지 y)가 섹션 몇 개 아래인가: 각 섹션의 가운데보다 위에 있는 섹션 수 = 들어갈 자리 */
export function indexAt(boxes: Box[], py: number): number {
  let i = 0;
  for (const b of boxes) {
    if (py > (b.top + b.bottom) / 2) i += 1;
    else break;
  }
  return i;
}

/** 자리 표시선을 그릴 페이지 y (자리 i 의 위 경계: 위 섹션과 아래 섹션 사이) */
export function lineY(boxes: Box[], index: number): number | null {
  if (!boxes.length) return null;
  if (index <= 0) return boxes[0].top;
  if (index >= boxes.length) return boxes[boxes.length - 1].bottom;
  return (boxes[index - 1].bottom + boxes[index].top) / 2;
}
