'use client';

// 부품·디자인 공통 입출력: 부품 JSON 읽기(디자인 단위 지연 로딩), 사진 읽기, 페이지 틀 만들기·기억.
// 템플릿 패널과 부품 패널이 같이 쓴다.
import { insertPart } from '@webay/site-builder/parts/insert.js';
import type { FigcraftLike } from './dropPlace';

export type Exec = (cmd: string, params?: unknown) => Promise<any>;
export type Figcraft = FigcraftLike & { execute: Exec };

export type PartNode = { k: string; name?: string; w: number; h: number; kids?: PartNode[] };
export type DesignParts = { id: string; sections: { si: number; type: string; label: string; root: PartNode }[] };

export const BASE = '/builder/parts';
export const PREVIEW = '/builder/previews';
export const DESIGN_IMG = '/builder/designs';
export const PAGE_W = 1440;

// 패널이 만든 페이지 틀의 id (같은 화면을 여는 동안 기억한다)
let pageFrameId: number | string | null = null;
/** 자동 저장 복원이 쓴다: 지금 기억하는 페이지 틀 id 를 읽고, 복원한 문서의 틀 id 로 맞춘다. */
export const getPageFrameId = (): number | string | null => pageFrameId;
export const setPageFrameId = (id: number | string | null): void => {
  pageFrameId = id;
};

const designCache = new Map<string, Promise<DesignParts>>();

/** 디자인 하나의 부품 JSON 을 받는다 (처음 쓸 때만 받고, 실패하면 캐시를 지운다) */
export function loadDesign(id: string): Promise<DesignParts> {
  let hit = designCache.get(id);
  if (!hit) {
    hit = fetch(`${BASE}/${id}.json`).then(async (res) => {
      if (!res.ok) throw new Error('부품을 불러오지 못했어요');
      return (await res.json()) as DesignParts;
    });
    designCache.set(id, hit);
    hit.catch(() => designCache.delete(id));
  }
  return hit;
}

export async function loadImage(src: string): Promise<string> {
  const res = await fetch(`${BASE}/${src}`);
  if (!res.ok) throw new Error(`사진을 불러오지 못했어요: ${src}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** 현재 페이지 틀(1440 폭 세로 auto layout)을 찾고, 없으면 만든다. */
export async function ensurePageFrame(fc: Figcraft): Promise<number | string> {
  if (pageFrameId !== null) {
    try {
      await fc.execute('node.get', { id: pageFrameId });
      return pageFrameId;
    } catch {
      pageFrameId = null;
    }
  }
  const made = await fc.execute('frame.create', {
    x: 0,
    y: 0,
    width: PAGE_W,
    height: 800,
    name: '페이지',
    props: { layout: 'vertical', gap: 0, padding: [0, 0, 0, 0], sizingH: 'fixed', sizingV: 'hug', fill: '#FFFFFF' },
  });
  pageFrameId = made.id;
  return made.id;
}

/** 페이지 틀을 지운다 (템플릿 바꾸기: 안의 내용을 모두 치운다). 다음 ensurePageFrame 이 새로 만든다. */
export async function clearPageFrame(fc: Figcraft): Promise<void> {
  if (pageFrameId !== null) {
    await fc.execute('edit.delete', { ids: [pageFrameId] }).catch(() => undefined);
  }
  pageFrameId = null;
}

/** 섹션 하나를 넣는다. at 이 있으면 페이지 틀 안에서 그 자리로, 없으면 맨 끝에. */
export async function insertSection(fc: Figcraft, design: string, si: number, at?: number): Promise<{ failures: { name: string; cmd: string; reason: string }[] }> {
  const d = await loadDesign(design);
  const sec = d.sections.find((s) => s.si === si);
  if (!sec) throw new Error('이 섹션을 찾지 못했어요');
  const parent = await ensurePageFrame(fc);
  const { failures } = await insertPart((cmd: string, params?: unknown) => fc.execute(cmd, params), sec.root, {
    parent,
    x: 0,
    y: 0,
    loadImage,
    index: at,
  });
  return { failures };
}

/** 템플릿 바꾸기: 페이지 전체를 지우고 그 디자인의 섹션을 위에서 아래로 차례로 넣는다. */
export async function applyTemplate(fc: Figcraft, design: string): Promise<{ failures: number }> {
  const d = await loadDesign(design);
  await clearPageFrame(fc);
  let failures = 0;
  for (const sec of d.sections) {
    const r = await insertSection(fc, design, sec.si);
    failures += r.failures.length;
  }
  return { failures };
}
