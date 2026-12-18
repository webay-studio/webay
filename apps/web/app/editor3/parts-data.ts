// 부품 목록 데이터: 종류(머리글·첫 화면·소개…)별로 묶고, 미리보기 그림 경로를 정한다.
// 통합 목록(builder/parts/library.json, 항목마다 kind·preview)이 있으면 그쪽을 쓰고, 없으면 디자인 index.json 의 섹션으로 만든다.
import { BASE, PREVIEW } from './parts-io';

export type PartItem = {
  key: string; // 부품 하나의 고유 키 (디자인 id + 섹션 번호)
  design: string; // 부품이 속한 디자인 id (부품 JSON 파일 이름)
  si: number; // 디자인 안의 섹션 번호
  type: string; // 섹션 종류 (원래 이름)
  name: string; // 화면에 보일 이름
  kind: string; // 종류 묶음 이름
  preview: string; // 미리보기 그림 주소
};

export type IndexDesign = {
  id: string;
  swatch: { 대표색: string; 보조색: string };
  sections: { si: number; type: string; label: string }[];
};

// 종류 묶음 순서 (화면 위에서 아래 순서)
export const KIND_ORDER = ['머리글', '첫 화면', '소개', '특장점', '후기·실적', '수업·안내', '사진·영상', '오시는 길', '문의', '바닥글', '기타'] as const;

// 섹션 종류 → 묶음 (모르는 종류는 '기타')
const KIND_OF_TYPE: Record<string, string> = {
  상단메뉴: '머리글',
  메인배너: '첫 화면',
  슬로건띠: '첫 화면',
  띠배너: '첫 화면',
  학원소개: '소개',
  강사소개: '소개',
  특장점: '특장점',
  숫자띠: '특장점',
  방법공식: '특장점',
  후기: '후기·실적',
  합격실적: '후기·실적',
  커리큘럼: '수업·안내',
  시간표: '수업·안내',
  수강료: '수업·안내',
  개강안내: '수업·안내',
  입학절차: '수업·안내',
  공지소식: '수업·안내',
  자주묻는질문: '문의',
  상담신청: '문의',
  카카오상담: '문의',
  갤러리: '사진·영상',
  영상: '사진·영상',
  지도: '오시는 길',
  지점안내: '오시는 길',
  푸터: '바닥글',
  바로가기카드: '기타',
};

export const kindOf = (type: string): string => KIND_OF_TYPE[type] ?? '기타';

/** 통합 목록 한 줄 (library.json). 모르는 칸은 비워 둬도 된다. */
type LibraryRow = { design?: string; si?: number; type?: string; name?: string; kind?: string; preview?: string };

/** 디자인 index.json → 부품 목록 (통합 목록이 없을 때) */
export function itemsFromIndex(index: IndexDesign[]): PartItem[] {
  const out: PartItem[] = [];
  for (const d of index) {
    for (const s of d.sections) {
      out.push({
        key: `${d.id}#${s.si}`,
        design: d.id,
        si: s.si,
        type: s.type,
        name: s.label || s.type,
        kind: kindOf(s.type),
        preview: `${PREVIEW}/${d.id}/${s.si}.webp`,
      });
    }
  }
  return out;
}

/** 통합 목록 → 부품 목록. 종류·미리보기 경로는 목록 값을 쓴다 */
export function itemsFromLibrary(rows: LibraryRow[]): PartItem[] {
  return rows
    .filter((r) => r.design && typeof r.si === 'number')
    .map((r) => {
      const type = r.type ?? '';
      return {
        key: `${r.design}#${r.si}`,
        design: r.design as string,
        si: r.si as number,
        type,
        name: r.name ?? (type || `${r.design} ${r.si}`),
        kind: r.kind && (KIND_ORDER as readonly string[]).includes(r.kind) ? r.kind : kindOf(type),
        preview: r.preview ? `${BASE}/${r.preview.replace(/^\//, '')}` : `${PREVIEW}/${r.design}/${r.si}.webp`,
      };
    });
}

/** 종류별로 묶는다 (KIND_ORDER 순서, 비어 있는 묶음은 뺀다) */
export function groupByKind(items: PartItem[]): { kind: string; items: PartItem[] }[] {
  const map = new Map<string, PartItem[]>();
  for (const it of items) map.set(it.kind, [...(map.get(it.kind) ?? []), it]);
  const order = [...KIND_ORDER, ...[...map.keys()].filter((k) => !(KIND_ORDER as readonly string[]).includes(k))];
  return order.filter((k) => map.has(k)).map((k) => ({ kind: k, items: map.get(k) as PartItem[] }));
}

/** 목록을 받아 온다: library.json 이 있으면 그것, 없으면 index.json */
export async function loadPartItems(): Promise<PartItem[]> {
  const lib = await fetch(`${BASE}/library.json`).catch(() => null);
  if (lib && lib.ok) {
    const rows = (await lib.json()) as LibraryRow[];
    if (Array.isArray(rows) && rows.length) return itemsFromLibrary(rows);
  }
  const res = await fetch(`${BASE}/index.json`);
  if (!res.ok) throw new Error('부품 목록을 불러오지 못했어요');
  return itemsFromIndex((await res.json()) as IndexDesign[]);
}
