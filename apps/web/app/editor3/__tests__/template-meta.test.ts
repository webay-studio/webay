import { describe, expect, it } from 'vitest';
import { filterDesigns } from '../template-meta';
import type { Design } from '../../_area/designs.data';

const d = (id: string, name: string, desc: string, color: string): Design => ({ id, name, desc, color });

describe('템플릿 검색', () => {
  const list = [d('a', '합격 소식', '합격 소식을 크게 알리는 재수·입시 학원', '#b8241c'), d('b', '코딩 랩', '코딩·로봇·컴퓨터 학원', '#7c3aed')];

  it('검색어는 이름·설명에서 대소문자 없이 본다', () => {
    expect(filterDesigns(list, ' 로봇 ').map((x) => x.id)).toEqual(['b']);
    expect(filterDesigns(list, '코딩 랩').map((x) => x.id)).toEqual(['b']);
    expect(filterDesigns(list, '입시').map((x) => x.id)).toEqual(['a']);
  });

  it('검색어가 없으면 전부 보인다', () => {
    expect(filterDesigns(list, '')).toEqual(list);
    expect(filterDesigns(list, '   ')).toEqual(list);
  });

  it('맞는 게 없으면 빈 목록이다', () => {
    expect(filterDesigns(list, '없는말')).toHaveLength(0);
  });
});
