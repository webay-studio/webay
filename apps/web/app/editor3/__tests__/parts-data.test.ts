import { describe, expect, it } from 'vitest';
import { filterItems, groupByKind, itemName, parseLibrary, type LibraryItem } from '../parts-data';

const kinds = [
  { kind: 'header', label: '머리글' },
  { kind: 'hero', label: '첫 화면' },
  { kind: 'basic', label: '기본 요소' },
  { kind: 'footer', label: '바닥글' },
];

const item = (over: Partial<LibraryItem>): LibraryItem => ({
  id: 'x',
  source: 'design',
  design: 'charcoal',
  si: 0,
  type: '상단메뉴',
  kind: 'header',
  kindLabel: '머리글',
  part: 'parts/charcoal.json',
  partIndex: 0,
  preview: 'previews/charcoal/0.webp',
  ...over,
});

describe('부품 목록 (library.json 형식)', () => {
  it('형식 이름이 맞지 않으면 오류', () => {
    expect(() => parseLibrary({ format: 'other', kinds: [], items: [] })).toThrow('형식');
    expect(parseLibrary({ format: 'figcraft-parts-library/1', kinds, items: [] }).kinds).toHaveLength(4);
  });

  it('종류 순서·이름은 kinds 배열을 따르고, 비어 있는 종류는 뺀다', () => {
    const lib = parseLibrary({
      format: 'figcraft-parts-library/1',
      kinds,
      items: [
        item({ id: 'f', kind: 'footer', kindLabel: '바닥글', type: '푸터' }),
        item({ id: 'h', kind: 'header' }),
        item({ id: 'b', source: 'legacy', design: null, kind: 'basic', kindLabel: '기본 요소', type: '제목', variant: 2, part: 'parts/legacy/제목-2.json' }),
      ],
    });
    const groups = groupByKind(lib);
    expect(groups.map((g) => [g.kind, g.label, g.items.length])).toEqual([
      ['header', '머리글', 1],
      ['basic', '기본 요소', 1],
      ['footer', '바닥글', 1],
    ]);
  });

  it('kinds 에 없는 종류는 항목의 kindLabel 로 뒤에 붙는다', () => {
    const lib = parseLibrary({
      format: 'figcraft-parts-library/1',
      kinds,
      items: [item({ id: 'n', kind: 'new', kindLabel: '새 종류' }), item({ id: 'h', kind: 'header' })],
    });
    expect(groupByKind(lib).map((g) => [g.kind, g.label])).toEqual([
      ['header', '머리글'],
      ['new', '새 종류'],
    ]);
  });

  it('이름: 디자인 부품은 디자인 이름 · 종류, 레거시는 종류 변형번호', () => {
    expect(itemName(item({}))).toBe('숫자로 말하기 · 상단메뉴');
    expect(itemName(item({ source: 'legacy', design: null, type: '제목', variant: 3 }))).toBe('제목 3');
  });
});

describe('부품 거르기 (종류 칩·검색)', () => {
  const list = [
    item({ id: 'a', kind: 'header', kindLabel: '머리글', type: '상단메뉴' }),
    item({ id: 'b', kind: 'hero', kindLabel: '첫 화면', type: '큰 제목', source: 'legacy', design: null, variant: 2 }),
    item({ id: 'c', kind: 'hero', kindLabel: '첫 화면', type: '사진 띠', source: 'legacy', design: null }),
  ];

  it('종류를 고르면 그 종류만 남긴다', () => {
    expect(filterItems(list, 'hero', '').map((x) => x.id)).toEqual(['b', 'c']);
    expect(filterItems(list, null, '').map((x) => x.id)).toEqual(['a', 'b', 'c']);
  });

  it('검색어는 이름·종류 이름에 맞는지 대소문자 없이 본다', () => {
    expect(filterItems(list, null, '  제목 ').map((x) => x.id)).toEqual(['b']);
    expect(filterItems(list, null, '머리글').map((x) => x.id)).toEqual(['a']);
    expect(filterItems(list, 'hero', '상단').map((x) => x.id)).toEqual([]);
  });
});
