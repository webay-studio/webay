import { describe, expect, it } from 'vitest';
import { groupIssues, linkCommands, linkFor, type EditorNode } from '../sample-fix';
import type { SampleIssue } from '@/lib/service/sample-scan';

const open = (url: string) => [{ actions: [{ type: 'openUrl', url }] }];
const TEL = 'tel:025550175';
const page: EditorNode = {
  id: 1,
  children: [
    { id: 2, interactions: open(TEL), children: [{ id: 3, characters: '02-555-0175' }] },
    { id: 4, children: [{ id: 5, characters: '전화 02-555-0175' }] },
    { id: 6, visible: false, children: [{ id: 7, characters: '02-555-0175' }] },
  ],
};
const issues: SampleIssue[] = [
  { kind: 'phone', value: '02-555-0175', where: 'text', text: '02-555-0175' },
  { kind: 'phone', value: '02-555-0175', where: 'text', text: '전화 02-555-0175' },
  { kind: 'phone', value: '02-555-0175', where: 'link', text: '02-555-0175', href: TEL },
  { kind: 'phone', value: '02-555-0175', where: 'link', text: '02-555-0175', href: TEL },
];

describe('남은 예시 값을 편집 화면의 자리에 맞추기', () => {
  it('글과 단추를 마디마다 한 자리로 묶고, 숨긴 것은 뺀다', async () => {
    const [group, ...rest] = await groupIssues(page, issues, async (frame) => frame === 4);
    expect(rest).toEqual([]);
    expect(group.places.map((p) => [p.id, p.inText, p.link?.range ?? (p.link ? 'button' : null)])).toEqual([
      [3, true, null],
      [5, true, [3, 14]],
      [2, false, 'button'],
    ]);
  });

  it('글을 고친 뒤 링크만 남으면 그 단추를 가리킨다', async () => {
    const fixed: EditorNode = { id: 1, children: [{ id: 2, interactions: open(TEL), children: [{ id: 3, characters: '031-777-0101' }] }] };
    const [group] = await groupIssues(fixed, [{ kind: 'phone', value: '02-555-0175', where: 'link', text: '031-777-0101', href: TEL }], async () => false);
    expect(group.places).toEqual([{ id: 2, label: '031-777-0101', inText: false, link: { id: 2, href: TEL } }]);
  });

  it('링크를 바꾸거나 빼는 명령', () => {
    const nodes = new Map([['2', page.children![0]]]);
    const spots = [{ id: 2, href: TEL }, { id: 5, href: TEL, range: [3, 14] as [number, number] }];
    expect(linkCommands(spots, nodes, 'tel:0317770101').map((c) => c.command)).toEqual(['proto.interaction.set', 'text.style']);
    expect(linkCommands(spots, nodes, null)).toEqual([
      { command: 'proto.interaction.remove', params: { id: 2, index: 0 } },
      { command: 'text.style', params: { id: 5, start: 3, end: 14, hyperlink: null } },
    ]);
    expect(linkFor('phone', '031-777-0101')).toBe('tel:0317770101');
    expect(linkFor('phone', '123')).toBeNull();
    expect(linkFor('address', ' 수원시 1 ')).toBe(`https://map.naver.com/p/search/${encodeURIComponent('수원시 1')}`);
  });
});
