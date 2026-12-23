// 템플릿 바꾸기·부품 넣기를 되돌리기 한 번으로 묶는다.
// 넣는 코드(parts-io·insertPart)는 그대로 두고, 명령을 바로 보내는 대신 받아 적었다가 command.batch 하나로 보낸다.
// 앞 명령이 만든 것의 id 는 {$step: 몇 번째} 로 적어 두면 figcraft 가 바꿔 넣는다. 하나가 실패해도 나머지는 넣는다.
import type { Figcraft } from './parts-io';

export type FrameId = number | string;
/** parts-io 가 기억하는 페이지 틀 id 를 읽고 쓰는 곳 */
export type FrameMemory = { get: () => any; set: (id: any) => void };
export type StepFailure = { name: string; cmd: string; reason: string };
type Step = { command: string; params: any };

const isRef = (v: unknown): v is { $step: number } => typeof v === 'object' && v !== null && '$step' in v;
const recorders = new WeakSet<object>();
// 차례 줄과 '넣는 중' 수는 편집기(fc)마다 따로 둔다. 화면을 옮겨 앞 편집기가 사라지면 그쪽 명령은 끝나지 않을 수 있는데,
// 함께 쓰면 새 화면이 그것을 끝없이 기다리게 된다.
const running = new WeakMap<object, number>();
const queues = new WeakMap<object, Promise<unknown>>();

/** 묶어 넣는 중인가. 그동안 기억한 페이지 틀 id 는 아직 없는 틀을 가리킬 수 있으니 밖에서 바꾸지 않는다. */
export const isStepping = (fc: object): boolean => (running.get(fc) ?? 0) > 0;

/** 기억한 틀이 아직 있으면 그것, 없으면(되돌리기 등) 지금 페이지의 틀. 틀이 하나도 없으면 null */
export async function findPageFrame(fc: Figcraft, known: FrameId | null): Promise<FrameId | null> {
  if (known !== null) {
    const node = await fc.execute('node.get', { id: known, depth: 0, fields: ['type'] }).catch(() => null);
    if (node?.type === 'FRAME') return known;
  }
  const doc = await fc.request('document.inspect', { depth: 1, fields: ['name', 'type'] });
  const page = (doc?.pages ?? []).find((p: any) => String(p.id) === String(doc?.currentPage));
  const frames: any[] = (page?.children ?? []).filter((n: any) => n.type === 'FRAME');
  return (frames.find((n) => n.name === '페이지') ?? frames[0])?.id ?? null;
}

async function record(fc: Figcraft, label: string, frame: FrameMemory, build: (step: Figcraft) => Promise<void>): Promise<StepFailure[]> {
  const steps: Step[] = [];
  const step: Figcraft = {
    execute: async (command, params: any) => {
      // 읽기: 이미 있는 것은 바로 물어보고, 이번에 만들 것은 있다고 답한다
      if (command === 'node.get') return isRef(params?.id) ? { id: params.id } : fc.execute(command, params);
      steps.push({ command, params });
      return { id: { $step: steps.length - 1 } };
    },
    request: (method, params) => fc.request(method, params),
  };
  recorders.add(step);

  await build(step);
  if (!steps.length) return [];
  // 끝나면 아무것도 고르지 않은 채로 (마지막에 만든 것이 골라진 채 남지 않게)
  steps.push({ command: 'select.set', params: { ids: [] } });
  const results: any[] = await fc.execute('command.batch', { label, onError: 'continue', commands: steps });

  const made = frame.get();
  if (isRef(made)) frame.set(results[made.$step]?.ok ? results[made.$step].result.id : null);
  return results
    .filter((r) => !r.ok && !/which failed/.test(String(r.error))) // 앞 것이 실패해 따라 실패한 것은 세지 않는다
    .map((r) => ({ name: String(steps[r.step]?.params?.name ?? ''), cmd: r.command, reason: String(r.error).slice(0, 200) }));
}

/**
 * build 안에서 step 으로 보낸 명령을 모두 되돌리기 한 번으로 실행하고, 실패한 명령을 돌려준다.
 * build 가 던지면 아무것도 바뀌지 않는다. 이미 묶는 중인 step 으로 부르면 그 묶음에 함께 적는다.
 */
export async function inPageStep(fc: Figcraft, label: string, frame: FrameMemory, build: (step: Figcraft) => Promise<void>): Promise<StepFailure[]> {
  if (recorders.has(fc)) {
    await build(fc);
    return [];
  }
  // 겹쳐 부르면 차례로 (기억한 페이지 틀 id 를 같이 쓰므로)
  const run = (queues.get(fc) ?? Promise.resolve()).then(async () => {
    running.set(fc, (running.get(fc) ?? 0) + 1);
    let before = frame.get();
    try {
      before = await findPageFrame(fc, before);
      frame.set(before);
      return await record(fc, label, frame, build);
    } catch (e) {
      frame.set(before);
      throw e;
    } finally {
      running.set(fc, running.get(fc)! - 1);
    }
  });
  queues.set(
    fc,
    run.catch(() => undefined),
  );
  return run;
}

/**
 * 지금 문서를 되돌리기 목록 없이 다시 연다 (처음 들어올 때 자동으로 채운 화면은 되돌리기로 비워지지 않게).
 * figcraft 에 목록만 비우는 명령은 없어서: 파일로 받아 → 새로 열고 → 앞 문서를 닫는다. 새 페이지 틀 id 를 돌려준다.
 */
export async function forgetHistory(fc: Figcraft): Promise<FrameId | null> {
  const list = async (): Promise<{ index: number; id: FrameId; active: boolean }[]> => (await fc.execute('doc.list')) ?? [];
  const before = new Set((await list()).filter((d) => d.active).map((d) => String(d.id)));
  const saved = await fc.execute('file.saveAs', { data: true });
  await fc.execute('file.open', { data: saved.data, name: saved.name ?? 'draft.figcraft' });
  const old = (await list()).filter((d) => before.has(String(d.id)) && !d.active).sort((a, b) => b.index - a.index);
  for (const d of old) await fc.execute('file.close', { index: d.index, force: true });
  return findPageFrame(fc, null);
}
