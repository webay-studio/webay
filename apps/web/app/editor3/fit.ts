// 컴퓨터 편집기 가로 맞춤: 페이지 틀(보통 1440 폭)이 편집 영역 폭에 딱 맞도록 확대·축소하고 가운데에 둔다.
// 세로는 건드리지 않는다 (위아래 스크롤은 그대로). 사용자가 직접 확대·축소한 뒤에는 부르지 않는다 (page.tsx 가 때를 정한다).
// figcraft 가 주는 값만 쓴다: view.get (뷰 크기 vw·현재 세로 가운데 cy), node.get (페이지 틀 자리).
import { getPageFrameId } from './parts-io';

type Exec = { execute(cmd: string, params?: unknown): Promise<any> };

const num = (v: unknown, dflt = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : dflt);
// 틀 양쪽 여백 (점). 가장자리 그림자·테두리가 잘리지 않게 조금 띄운다.
const MARGIN = 16;
const MIN_ZOOM = 0.05;
const MAX_ZOOM = 8;

/** 페이지 틀 자리 (페이지 좌표). 틀을 못 읽으면 0 ~ 1440 으로 본다. */
async function pageSpan(fc: Exec): Promise<{ left: number; width: number }> {
  const pf = getPageFrameId();
  if (pf !== null) {
    try {
      const node = await fc.execute('node.get', { id: pf, depth: 0, fields: ['absoluteBounds'] });
      const b = node?.absoluteBounds ?? {};
      if (num(b.width) > 0) return { left: num(b.x), width: num(b.width) };
    } catch {
      // 아래 기본값
    }
  }
  return { left: 0, width: 1440 };
}

/** 페이지 틀 폭을 편집 영역 폭에 맞춘다. 맞춘 확대 비율을 돌려준다 (못 맞추면 null). */
export async function fitPageWidth(fc: Exec): Promise<number | null> {
  const view = await fc.execute('view.get');
  const vw = num(view?.vw);
  if (vw <= 0) return null;
  const { left, width } = await pageSpan(fc);
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, (vw - 2 * MARGIN) / width));
  await fc.execute('view.set', { zoom, cx: left + width / 2, cy: num(view?.cy) });
  return zoom;
}
