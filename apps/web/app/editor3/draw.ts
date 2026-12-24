// 템플릿을 누르면 위에서 아래로 요소가 하나씩 생기게 그려 보인다. 되돌리기는 그래도 한 번이어야 한다.
// 방법: 받아 적은 명령(one-step.ts)을 조각으로 나눠 조각마다 command.batch 로 보내 화면에 차례로 나타내고,
// 다 그린 뒤 한 번에(기다리지 않고 이어서) 조각 수만큼 edit.undo + 원래 묶음 전체를 보낸다.
// 편집기는 쌓인 요청을 한 프레임에 모두 처리하므로 화면은 바뀌지 않고, 되돌리기 목록에는 '템플릿 바꾸기' 하나만 남는다.
import type { Step } from './one-step';
import type { Figcraft } from './parts-io';

/** 다 그리는 데 걸리는 시간(ms). 요소가 많아도 적어도 비슷하게 */
export const DRAW_MS = 2800;
/** 화면을 새로 그리는 횟수의 상한 (조각마다 되돌리기 한 칸이 잠깐 생기므로 너무 잘게 나누지 않는다) */
const MAX_SLICES = 40;

/**
 * 그리는 동안의 페이지 높이. 편집기는 화면보다 짧은 페이지를 화면 안에 붙들어 두어(위 여백 32px),
 * 머리글만 있는 처음에 자리가 밀렸다가 다 그린 뒤 튄다. 조각은 모두 되돌리므로 저장에는 남지 않는다.
 */
export const DRAW_PAGE_H = 4000;
const tallPage = (s: Step): Step =>
  s.command === 'frame.create' && s.params?.name === '페이지'
    ? { ...s, params: { ...s.params, height: DRAW_PAGE_H, props: { ...s.params.props, sizingV: 'fixed' } } }
    : s;

const CREATES = new Set(['frame.create', 'shape.rectangle', 'text.create', 'file.import']);
const SELECT_NONE: Step = { command: 'select.set', params: { ids: [] } };

const isRef = (v: unknown): v is { $step: number; field?: string } => typeof v === 'object' && v !== null && '$step' in v;

/**
 * 조각을 끊을 수 있는 자리: 새 요소를 만드는 명령 앞. (사진의 넣기·옮기기·크기처럼 한 요소의 명령은 함께 간다)
 * 첫 만들기(새 페이지 틀)는 앞의 옛 틀 지우기와 함께 가야 해서 끊지 않는다. 마지막 값은 전체 길이.
 */
export function cutPoints(steps: Step[]): number[] {
  const creates = steps.map((s, i) => (CREATES.has(s.command) ? i : -1)).filter((i) => i >= 0);
  return [...creates.slice(1), steps.length];
}

/** 지난 시간만큼 보여야 할 자리까지 (cuts 의 몇 번째 끝까지인지). 늘 한 칸 이상 나아간다. */
export function nextCut(done: number, total: number, elapsed: number, duration: number): number {
  return Math.min(total, Math.max(done + 1, Math.ceil((elapsed / duration) * total)));
}

/** steps[from..to] 를 따로 보낼 수 있게: 앞 조각이 만든 것은 진짜 id 로, 조각 안 것은 조각 안 번호로 바꾼다. */
export function sliceOf(steps: Step[], from: number, to: number, results: any[]): Step[] {
  return steps.slice(from, to).map((s) => {
    let broken = false;
    const walk = (v: any): any => {
      if (isRef(v)) {
        if (v.$step >= from) return { ...v, $step: v.$step - from };
        const made = results[v.$step];
        if (!made?.ok) broken = true;
        return made?.result?.[v.field ?? 'id'];
      }
      if (Array.isArray(v)) return v.map(walk);
      if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
      return v;
    };
    const params = walk(s.params);
    // 앞에서 실패한 것을 가리키면 보내지 않는다 (없는 부모 → 페이지 바닥에 생기지 않게). 자리는 지킨다.
    return broken ? SELECT_NONE : { command: s.command, params };
  });
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * steps 를 조각으로 그려 보인 뒤 되돌리기 한 번짜리 묶음으로 바꾼다. 묶음(command.batch)의 결과를 돌려준다.
 * onFirst 는 첫 조각(빈 새 페이지)이 놓인 뒤 한 번 불린다. 도중에 실패하면 그린 것을 모두 걷고 한 번에 넣는다.
 */
export async function playSteps(
  fc: Figcraft,
  label: string,
  steps: Step[],
  { duration = DRAW_MS, onFirst }: { duration?: number; onFirst?: (results: any[]) => Promise<void> } = {},
): Promise<any[]> {
  const batch = (commands: Step[]) => fc.execute('command.batch', { label, onError: 'continue', commands });
  const cuts = cutPoints(steps);
  const results: any[] = [];
  let pushed = 0; // 지금까지 쌓인 되돌리기 칸 수
  /** 그린 조각을 모두 걷고 (원하면) 전체를 한 번에 넣는다. 사이에 기다리지 않아야 한 프레임에 끝난다. */
  const collapse = (again: boolean): Promise<any[]> => {
    const calls: Promise<any>[] = [];
    for (; pushed > 0; pushed--) calls.push(fc.execute('edit.undo', { scope: 'file' }));
    if (again) calls.push(batch(steps));
    return Promise.all(calls);
  };

  try {
    const started = performance.now();
    const gap = duration / Math.min(MAX_SLICES, cuts.length);
    let done = 0;
    let from = 0;
    // 화면이 가려지면(다른 탭) 그려지지 않으므로 바로 끝낸다
    while (done < cuts.length && !(typeof document !== 'undefined' && document.hidden)) {
      const tick = performance.now();
      done = nextCut(done, cuts.length, tick - started + gap, duration);
      const to = cuts[done - 1];
      const part = sliceOf(steps, from, to, results).map(tallPage);
      const out: any[] = await batch([...part, SELECT_NONE]);
      // 고르기 지우기만 성공한 조각은 되돌리기 칸이 생기지 않는다
      if (part.some((s, i) => s.command !== 'select.set' && out[i]?.ok)) pushed++;
      part.forEach((s, i) => results.push(s === SELECT_NONE && steps[from + i] !== SELECT_NONE && steps[from + i].command !== 'select.set' ? { ok: false } : out[i]));
      if (from === 0) await onFirst?.(results);
      from = to;
      const rest = gap - (performance.now() - tick);
      if (rest > 0 && done < cuts.length) await wait(rest);
    }
    const all = await collapse(true);
    return all[all.length - 1];
  } catch (e) {
    console.error('[editor] 그려 보이기 실패, 한 번에 넣어요', e);
    await collapse(false);
    return batch(steps);
  }
}
