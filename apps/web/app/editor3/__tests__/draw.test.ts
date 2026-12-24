import { describe, expect, it } from 'vitest';
import { cutPoints, nextCut, playSteps, sliceOf } from '../draw';
import type { Step } from '../one-step';

const steps: Step[] = [
  { command: 'edit.delete', params: { ids: [1] } },
  { command: 'frame.create', params: { name: '페이지' } },
  { command: 'frame.create', params: { parent: { $step: 1 } } },
  { command: 'text.create', params: { parent: { $step: 2 } } },
  { command: 'node.set', params: { id: { $step: 3 } } },
  { command: 'file.import', params: {} },
  { command: 'node.reparent', params: { ids: [{ $step: 5 }], parent: { $step: 2 } } },
];

/** 되돌리기 칸과 보낸 묶음을 적는 가짜 편집기 */
function fake({ failAt = -1 } = {}) {
  const log: { cmd: string; n: number }[] = [];
  let next = 100;
  let batches = 0;
  const fc: any = {
    execute: async (cmd: string, params: any) => {
      if (cmd !== 'command.batch') return log.push({ cmd, n: 0 }), { undone: true };
      if (batches++ === failAt) throw new Error('편집기가 답하지 않아요');
      log.push({ cmd, n: params.commands.length });
      return params.commands.map((c: any, i: number) => ({ step: i, command: c.command, ok: true, result: { id: next++ } }));
    },
  };
  return { fc, log };
}

describe('템플릿 하나씩 그리기', () => {
  it('요소를 만드는 명령 앞에서만 끊고, 옛 틀 지우기와 새 페이지 틀은 첫 조각에 함께 간다', () => {
    expect(cutPoints(steps)).toEqual([2, 3, 5, 7]);
  });

  it('조각마다 적어도 한 칸 나아가고, 시간이 지나면 그만큼 건너뛴다', () => {
    expect(nextCut(0, 100, 0, 1000)).toBe(1);
    expect(nextCut(1, 100, 500, 1000)).toBe(50);
    expect(nextCut(99, 100, 5000, 1000)).toBe(100);
  });

  it('앞 조각이 만든 것은 진짜 id 로, 조각 안 것은 조각 안 번호로 바꾼다', () => {
    const results = [{ ok: true }, { ok: true, result: { id: 7 } }, { ok: true, result: { id: 8 } }];
    expect(sliceOf(steps, 3, 7, results).map((s) => s.params)).toEqual([
      { parent: 8 },
      { id: { $step: 0 } },
      {},
      { ids: [{ $step: 2 }], parent: 8 },
    ]);
    // 앞에서 실패한 것을 가리키는 명령은 보내지 않는다 (자리는 지킨다)
    expect(sliceOf(steps, 3, 4, [{ ok: true }, { ok: true }, { ok: false }])).toEqual([{ command: 'select.set', params: { ids: [] } }]);
  });

  it('다 그린 뒤 조각 수만큼 되돌리고 전체를 한 번에 넣는다', async () => {
    const { fc, log } = fake();
    const out = await playSteps(fc, '템플릿 바꾸기', steps, { duration: 20 });
    const undos = log.filter((l) => l.cmd === 'edit.undo').length;
    const batches = log.filter((l) => l.cmd === 'command.batch');
    expect(undos).toBe(batches.length - 1);
    expect(undos).toBeGreaterThan(1);
    expect(batches.at(-1)!.n).toBe(steps.length);
    expect(out).toHaveLength(steps.length);
    expect(log.at(-1)!.cmd).toBe('command.batch');
  });

  it('그리는 조각에서만 페이지를 긴 종이로 두고, 남는 묶음은 원래대로', async () => {
    const sent: Step[][] = [];
    const { fc } = fake();
    const run = fc.execute;
    fc.execute = async (cmd: string, params: any) => {
      if (cmd === 'command.batch') sent.push(params.commands);
      return run(cmd, params);
    };
    await playSteps(fc, '템플릿 바꾸기', steps, { duration: 20 });
    const page = (list: Step[]) => list.find((s) => s.command === 'frame.create' && s.params.name === '페이지')!.params;
    expect(page(sent[0])).toMatchObject({ height: 4000, props: { sizingV: 'fixed' } });
    expect(page(sent.at(-1)!)).toEqual({ name: '페이지' });
  });

  it('도중에 실패하면 그린 것을 걷고 한 번에 넣는다', async () => {
    const { fc, log } = fake({ failAt: 2 });
    const out = await playSteps(fc, '템플릿 바꾸기', steps, { duration: 200 });
    expect(log.filter((l) => l.cmd === 'edit.undo')).toHaveLength(2);
    expect(out).toHaveLength(steps.length);
    expect(log.at(-1)).toEqual({ cmd: 'command.batch', n: steps.length });
  });
});
