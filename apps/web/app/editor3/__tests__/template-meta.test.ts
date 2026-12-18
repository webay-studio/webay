import { describe, expect, it } from 'vitest';
import { filterDesigns, hueOf } from '../template-meta';
import type { Design } from '../../_area/designs.data';

const d = (id: string, name: string, desc: string, color: string): Design => ({ id, name, desc, color });

describe('템플릿 분류 (메타에서 나온 값만)', () => {
  it('대표색으로 색 계열을 나눈다', () => {
    expect(hueOf('#3550d6')).toBe('blue');
    expect(hueOf('#c0392b')).toBe('red');
    expect(hueOf('#ffe14d')).toBe('warm');
    expect(hueOf('#14807a')).toBe('green');
    expect(hueOf('#7c3aed')).toBe('purple');
    expect(hueOf('#2a2a2e')).toBe('mono');
  });

  it('업종 칩은 설명 글의 낱말로 거른다', () => {
    const list = [d('a', '합격 소식', '합격 소식을 크게 알리는 재수·입시 학원', '#b8241c'), d('b', '말하는 영어', '밝고 가벼운 영어·어학원', '#2563eb')];
    expect(filterDesigns(list, { trade: 'exam', hue: null, query: '' }).map((x) => x.id)).toEqual(['a']);
    expect(filterDesigns(list, { trade: 'english', hue: 'blue', query: '' }).map((x) => x.id)).toEqual(['b']);
    expect(filterDesigns(list, { trade: 'english', hue: 'red', query: '' })).toEqual([]);
  });

  it('검색어는 이름·설명에서 대소문자 없이 본다', () => {
    const list = [d('a', '코딩 랩', '코딩·로봇·컴퓨터 학원', '#7c3aed')];
    expect(filterDesigns(list, { trade: null, hue: null, query: ' 로봇 ' })).toHaveLength(1);
    expect(filterDesigns(list, { trade: null, hue: null, query: '없는말' })).toHaveLength(0);
  });
});
