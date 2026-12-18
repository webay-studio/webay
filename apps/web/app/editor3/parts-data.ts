// 부품 목록 데이터: 실제 통합 목록(builder/parts/library.json, 형식 figcraft-parts-library/1)을 읽어 종류별로 묶는다.
// 목록 항목은 디자인 섹션(source 'design', si)과 예전 블록 부품(source 'legacy', variant)을 함께 담는다.
// 종류 순서·이름은 목록의 kinds 배열을 그대로 쓴다. 미리보기 그림·부품 파일 경로도 목록 값을 쓴다.
import { BUILDER } from './parts-io';
import { designs } from '../_area/designs.data';

export const LIBRARY_FORMAT = 'figcraft-parts-library/1';

export type LibraryKind = { kind: string; label: string };

/** library.json 의 항목 한 줄 (형식 그대로) */
export type LibraryItem = {
  id: string;
  source: 'design' | 'legacy';
  design: string | null; // 레거시는 null
  si?: number; // 디자인만
  type: string;
  variant?: number; // 레거시만
  kind: string; // 영문 슬러그 (kinds 의 kind)
  kindLabel: string; // 한글 이름
  part: string; // builder 기준 상대 경로 (예: 'parts/charcoal.json', 'parts/legacy/제목-1.json')
  partIndex: number; // 부품 파일 안의 sections 순서
  preview: string; // builder 기준 상대 경로 (예: 'previews/charcoal/0.webp')
};

export type PartLibrary = { kinds: LibraryKind[]; items: LibraryItem[] };

/** 화면에 보일 부품 이름: 디자인 부품은 '디자인 이름 · 종류 이름', 레거시는 '종류 이름 변형번호' */
export function itemName(it: LibraryItem): string {
  if (it.source === 'design') {
    const design = designs.find((d) => d.id === it.design)?.name ?? it.design ?? '';
    return design ? `${design} · ${it.type}` : it.type;
  }
  return it.variant ? `${it.type} ${it.variant}` : it.type;
}

/** library.json 을 받아 확인한다 (형식이 다르면 오류) */
export function parseLibrary(json: unknown): PartLibrary {
  const lib = json as Partial<PartLibrary> & { format?: string };
  if (!lib || lib.format !== LIBRARY_FORMAT || !Array.isArray(lib.kinds) || !Array.isArray(lib.items)) {
    throw new Error('부품 목록 형식이 달라요');
  }
  return { kinds: lib.kinds as LibraryKind[], items: lib.items as LibraryItem[] };
}

/**
 * 종류별로 묶는다. 순서는 kinds 배열 순서, 비어 있는 종류는 뺀다.
 * kinds 에 없는 종류가 항목에 있으면 항목의 kindLabel 로 뒤에 붙인다.
 */
export function groupByKind(lib: PartLibrary): { kind: string; label: string; items: LibraryItem[] }[] {
  const map = new Map<string, LibraryItem[]>();
  for (const it of lib.items) map.set(it.kind, [...(map.get(it.kind) ?? []), it]);
  const labels = new Map(lib.kinds.map((k) => [k.kind, k.label] as const));
  for (const it of lib.items) if (!labels.has(it.kind)) labels.set(it.kind, it.kindLabel);
  const order = [...lib.kinds.map((k) => k.kind), ...[...map.keys()].filter((k) => !lib.kinds.some((x) => x.kind === k))];
  return order
    .filter((k) => map.has(k))
    .map((k) => ({ kind: k, label: labels.get(k) ?? k, items: map.get(k) as LibraryItem[] }));
}

/**
 * 종류 칩(kind, null 이면 전체)과 검색어로 거른다. 검색은 부품 이름·종류 이름에 맞는지 본다 (대소문자 무시).
 * 결과 개수는 화면에 보여 줘도 된다 (디자인 개수 같은 고정 숫자는 쓰지 않는다).
 */
export function filterItems(items: LibraryItem[], kind: string | null, query: string): LibraryItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((it) => {
    if (kind && it.kind !== kind) return false;
    if (!q) return true;
    return itemName(it).toLowerCase().includes(q) || it.kindLabel.toLowerCase().includes(q) || it.type.toLowerCase().includes(q);
  });
}

/** 통합 목록을 받아 온다 (builder/parts/library.json) */
export async function loadLibrary(): Promise<PartLibrary> {
  const res = await fetch(`${BUILDER}/parts/library.json`);
  if (!res.ok) throw new Error('부품 목록을 불러오지 못했어요');
  return parseLibrary(await res.json());
}
