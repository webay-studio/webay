// 템플릿 검색: 디자인 이름·설명에서 대소문자 없이 찾는다. (분류 칩은 없앴다)
import type { Design } from '../_area/designs.data';

/** 검색어로 디자인을 거른다. 빈 검색어면 전부 돌려준다. */
export function filterDesigns(list: Design[], query: string): Design[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter((d) => d.name.toLowerCase().includes(q) || d.desc.toLowerCase().includes(q));
}
