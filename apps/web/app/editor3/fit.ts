// 화면에 맞추기: 페이지 틀(보통 1440 폭)이 편집 영역 폭에 딱 맞도록 확대·축소하고 가운데에 둔다.
// 세로는 보고 있던 자리가 페이지 안이면 그대로 두고, 페이지 밖이면 맨 위로 돌아온다.
// 사용자가 직접 확대·축소한 뒤에는 스스로 부르지 않는다 (page.tsx 가 때를 정한다). '화면에 맞추기' 단추만 언제든 부른다.
// figcraft 가 주는 값만 쓴다: view.get (뷰 크기 vw·vh, 가운데 cx·cy), node.get (페이지 틀 자리).
import { getPageFrameId } from './parts-io';

type Exec = { execute(cmd: string, params?: unknown): Promise<any> };

const num = (v: unknown, dflt = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : dflt);
// 틀 둘레 여백 (화면 점). 가장자리 그림자·테두리가 잘리지 않게 조금 띄운다.
const MARGIN = 16;
const MIN_ZOOM = 0.05;
const MAX_ZOOM = 8;

/** 페이지 틀 자리 (페이지 좌표). top·height 는 틀을 읽었을 때만 있다. */
export type PageSpan = { left: number; width: number; top?: number; height?: number };
export type View = { vw: number; vh: number; cy: number };

/** 화면 맨 위에 보이는 페이지 좌표 */
export const viewTop = (v: View & { zoom: number }) => v.cy - v.vh / 2 / v.zoom;

/** 맞춘 뒤의 확대 비율과 가운데 자리. keepTop 을 주면 그 자리를 화면 맨 위에 둔다 (휴대폰 칸을 켜고 끌 때). */
export function fitView(view: View, page: PageSpan, toTop = false, keepTop?: number): { zoom: number; cx: number; cy: number } {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, (view.vw - 2 * MARGIN) / page.width));
  let cy = keepTop !== undefined && view.vh > 0 ? keepTop + view.vh / 2 / zoom : view.cy;
  if (page.top !== undefined && page.height !== undefined && view.vh > 0) {
    const inside = cy > page.top && cy < page.top + page.height;
    // 밖이면: 페이지 맨 위가 화면 위에서 여백만큼 아래에 오게
    if (toTop || !inside) cy = page.top + (view.vh / 2 - MARGIN) / zoom;
  }
  return { zoom, cx: page.left + page.width / 2, cy };
}

/** 페이지 틀 자리. 틀을 못 읽으면 가로 0 ~ 1440 으로 본다. */
async function pageSpan(fc: Exec): Promise<PageSpan> {
  const pf = getPageFrameId();
  if (pf !== null) {
    try {
      const node = await fc.execute('node.get', { id: pf, depth: 0, fields: ['absoluteBounds'] });
      const b = node?.absoluteBounds ?? {};
      if (num(b.width) > 0) return { left: num(b.x), width: num(b.width), top: num(b.y), height: num(b.height) };
    } catch {
      // 아래 기본값
    }
  }
  return { left: 0, width: 1440 };
}

// 맞추기는 차례로 한다. 겹치면 늦게 읽은 쪽이 옛 자리를 다시 써서 '맨 위로'가 풀린다 (읽고 쓰는 사이가 벌어진다).
// 줄은 편집기(fc)마다 따로 둔다 (사라진 앞 화면의 끝나지 않는 맞추기를 새 화면이 기다리지 않게).
const queues = new WeakMap<Exec, Promise<unknown>>();

/** 페이지 틀을 편집 영역에 맞춘다 (toTop 이면 맨 위로). 맞춘 확대 비율을 돌려준다 (못 맞추면 null). */
export function fitPageWidth(fc: Exec, toTop = false, keepTop?: number): Promise<number | null> {
  return moveView(fc, () => fitNow(fc, toTop, keepTop));
}

/** 보는 자리를 읽고 옮기는 일을 맞추기와 같은 줄에 세운다 (앞선 맞추기가 끝난 다음에 하고, 뒤의 맞추기는 옮긴 자리를 지킨다). */
export function moveView<T>(fc: Exec, move: () => Promise<T>): Promise<T> {
  const run = (queues.get(fc) ?? Promise.resolve()).then(move);
  queues.set(
    fc,
    run.catch(() => null),
  );
  return run;
}

async function fitNow(fc: Exec, toTop: boolean, keepTop?: number): Promise<number | null> {
  const view = await fc.execute('view.get');
  const vw = num(view?.vw);
  if (vw <= 0) return null;
  const next = fitView({ vw, vh: num(view?.vh), cy: num(view?.cy) }, await pageSpan(fc), toTop, keepTop);
  await fc.execute('view.set', next);
  return next.zoom;
}
