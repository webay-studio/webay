import { describe, expect, it } from 'vitest';
import { groupByKind, itemsFromIndex, itemsFromLibrary, kindOf, KIND_ORDER } from '../parts-data';

describe('부품 목록', () => {
  const index = [
    { id: 'black', swatch: { 대표색: '#000', 보조색: '#fff' }, sections: [
      { si: 0, type: '상단메뉴', label: '상단메뉴' },
      { si: 1, type: '메인배너', label: '메인배너' },
      { si: 2, type: '알수없음', label: '새 종류' },
    ] },
    { id: 'mint', swatch: { 대표색: '#0f0', 보조색: '#fff' }, sections: [{ si: 0, type: '푸터', label: '푸터' }] },
  ];

  it('디자인 index 에서 종류를 정하고 미리보기 경로를 만든다', () => {
    const items = itemsFromIndex(index);
    expect(items).toHaveLength(4);
    expect(items[0]).toMatchObject({ key: 'black#0', design: 'black', si: 0, kind: '머리글', preview: '/builder/previews/black/0.webp' });
    expect(items[2].kind).toBe('기타');
  });

  it('종류별로 묶고 정해진 순서대로 보여 준다, 빈 묶음은 뺀다', () => {
    const groups = groupByKind(itemsFromIndex(index));
    expect(groups.map((g) => g.kind)).toEqual(['머리글', '첫 화면', '바닥글', '기타'].filter((k) => groups.some((g) => g.kind === k)));
    expect(groups.map((g) => g.kind)).toEqual(['머리글', '첫 화면', '바닥글', '기타']);
    expect(KIND_ORDER[0]).toBe('머리글');
  });

  it('통합 목록(library)은 종류·미리보기 값을 그대로 쓴다', () => {
    const items = itemsFromLibrary([
      { design: 'c05', si: 3, type: '특장점', kind: '특장점', preview: 'library/c05-3.webp' },
      { design: 'c05', si: 4 },
      { si: 9 },
    ]);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ kind: '특장점', preview: '/builder/parts/library/c05-3.webp' });
    expect(items[1]).toMatchObject({ kind: '기타', preview: '/builder/previews/c05/4.webp' });
    expect(kindOf('푸터')).toBe('바닥글');
  });
});
