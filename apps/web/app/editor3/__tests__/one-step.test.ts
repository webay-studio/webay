import { describe, expect, it } from 'vitest';
import { fitPageWidth } from '../fit';
import { findPageFrame, inPageStep, isStepping } from '../one-step';
import { getPageFrameId, setPageFrameId } from '../parts-io';
import type { Figcraft } from '../parts-io';

/** 보낸 명령을 적어 두는 가짜 편집기. batch 는 단계마다 id = 100 + 번호를 돌려준다. */
function fake(frames: { id: number; name: string }[], fail: number[] = []) {
  const sent: { command: string; params: any }[] = [];
  const fc: Figcraft = {
    execute: async (command, params: any) => {
      sent.push({ command, params });
      if (command === 'node.get') return frames.some((f) => f.id === params.id) ? { id: params.id, type: 'FRAME' } : null;
      if (command === 'command.batch') {
        return params.commands.map((c: any, step: number) =>
          fail.includes(step)
            ? { step, command: c.command, ok: false, error: step === fail[0] ? '안 돼요' : 'step: references step 1, which failed' }
            : { step, command: c.command, ok: true, result: { id: 100 + step } },
        );
      }
      return {};
    },
    request: async () => ({ currentPage: 1, pages: [{ id: 1, children: frames.map((f) => ({ ...f, type: 'FRAME' })) }] }),
  };
  return { fc, sent };
}

const memory = (id: any = null) => {
  const m = { id, get: () => m.id, set: (v: any) => void (m.id = v) };
  return m;
};

describe('한 번에 묶기', () => {
  it('명령을 모아 batch 하나로 보내고, 만든 것의 id 는 $step 으로, 끝에 선택을 비운다', async () => {
    const { fc, sent } = fake([{ id: 5, name: '페이지' }]);
    const m = memory(5);
    await inPageStep(fc, '템플릿 바꾸기', m, async (step) => {
      await step.execute('edit.delete', { ids: [5] });
      const made = await step.execute('frame.create', { name: '페이지' });
      m.set(made.id);
      expect(isStepping(fc)).toBe(true);
      expect(await step.execute('node.get', { id: made.id })).toBeTruthy();
      // 안에서 또 부르면 같은 묶음에 적는다
      await inPageStep(step, '부품', m, async (inner) => void (await inner.execute('frame.create', { parent: made.id })));
    });
    const batches = sent.filter((s) => s.command === 'command.batch');
    expect(batches).toHaveLength(1);
    expect(batches[0].params.onError).toBe('continue');
    expect(batches[0].params.commands.map((c: any) => c.command)).toEqual(['edit.delete', 'frame.create', 'frame.create', 'select.set']);
    expect(batches[0].params.commands[2].params.parent).toEqual({ $step: 1 });
    expect(batches[0].params.commands[3].params).toEqual({ ids: [] });
    expect(sent.some((s) => s.command === 'frame.create')).toBe(false);
    expect(m.id).toBe(101); // 새 페이지 틀의 진짜 id
    expect(isStepping(fc)).toBe(false);
  });
  it('따라 실패한 것은 세지 않는다', async () => {
    const { fc } = fake([], [0, 1]);
    const failed = await inPageStep(fc, 'x', memory(), async (step) => {
      await step.execute('frame.create', { name: '머리' });
      await step.execute('node.set', {});
    });
    expect(failed).toEqual([{ name: '머리', cmd: 'frame.create', reason: '안 돼요' }]);
  });
  it('도중에 던지면 아무것도 보내지 않고 기억한 틀도 그대로', async () => {
    const { fc, sent } = fake([{ id: 5, name: '페이지' }]);
    const m = memory(5);
    await expect(
      inPageStep(fc, 'x', m, async (step) => {
        await step.execute('edit.delete', { ids: [5] });
        m.set(null);
        throw new Error('부품을 불러오지 못했어요');
      }),
    ).rejects.toThrow('불러오지');
    expect(sent.some((s) => s.command === 'command.batch')).toBe(false);
    expect(m.id).toBe(5);
    expect(isStepping(fc)).toBe(false);
  });
  it('되돌려 없어진 틀 대신 지금 페이지의 틀을 찾고, 없으면 null', async () => {
    expect(await findPageFrame(fake([{ id: 7, name: '페이지' }]).fc, 99)).toBe(7);
    expect(await findPageFrame(fake([]).fc, 99)).toBeNull();
    expect(await findPageFrame(fake([{ id: 3, name: '다른 틀' }, { id: 7, name: '페이지' }]).fc, null)).toBe(7);
  });
  it('사라진 앞 편집기의 끝나지 않는 일을 새 편집기가 기다리지 않는다', async () => {
    const stuck: Figcraft = { execute: () => new Promise(() => {}), request: () => new Promise(() => {}) };
    void fitPageWidth(stuck);
    void inPageStep(stuck, 'x', memory(), async () => {});
    const { fc } = fake([{ id: 5, name: '페이지' }]);
    const fresh: Figcraft = { ...fc, execute: async (c, p: any) => (c === 'view.get' ? { vw: 700, vh: 700, cy: 0 } : fc.execute(c, p)) };
    await expect(fitPageWidth(fresh)).resolves.toBeGreaterThan(0);
    await expect(inPageStep(fresh, 'x', memory(5), async (step) => void (await step.execute('frame.create', {})))).resolves.toEqual([]);
    expect(isStepping(fresh)).toBe(false);
  });
  it('묶는 중의 임시 틀 표시는 밖에 알리지 않는다', () => {
    setPageFrameId({ $step: 1 } as never);
    expect(getPageFrameId()).toBeNull();
    setPageFrameId(5);
    expect(getPageFrameId()).toBe(5);
    setPageFrameId(null);
  });
});
