'use client';

// 부품·디자인 공통 입출력: 부품 파일 읽기(파일 단위 지연 로딩), 사진 읽기, 페이지 틀 만들기·기억.
// 템플릿 패널과 부품 패널이 같이 쓴다.
import { insertPart } from '@webay/site-builder/parts/insert.js';
import type { FigcraftLike } from './dropPlace';
import { playSteps } from './draw';
import { fitPageWidth } from './fit';
import { inPageStep, prepareDrawing, startDrawing, type Play } from './one-step';
import { PROFILE_LOGO_SRC, personalizeNode, type Sample } from './personalize';
import { loadStart, resetStart } from './start-info';

export type Exec = (cmd: string, params?: unknown) => Promise<any>;
export type Figcraft = FigcraftLike & { execute: Exec };

export type PartNode = { k: string; name?: string; w: number; h: number; kids?: PartNode[] };
/** 부품 파일 하나: 섹션 목록. 디자인 파일(parts/<디자인>.json)과 레거시 파일(parts/legacy/<이름>.json) 모두 이 모양이다. */
export type PartFile = { id: string; sample?: Sample; sections: { si: number; type: string; label: string; root: PartNode }[] };

// 부품 파일·사진 주소의 기준 (library.json 의 part 는 builder 기준 상대 경로: 'parts/…')
export const BUILDER = '/builder';
export const BASE = `${BUILDER}/parts`;
export const DESIGN_IMG = `${BUILDER}/designs`;
export const PAGE_W = 1440;

// 패널이 만든 페이지 틀의 id (같은 화면을 여는 동안 기억한다)
let pageFrameId: number | string | null = null;
/** 자동 저장 복원이 쓴다: 지금 기억하는 페이지 틀 id 를 읽고, 복원한 문서의 틀 id 로 맞춘다. */
// 묶어 넣는 동안에는 아직 없는 틀의 표시({$step})가 들어 있다. 밖(자동 저장·맞추기)에는 없는 것으로 알린다.
export const getPageFrameId = (): number | string | null => (typeof pageFrameId === 'object' ? null : pageFrameId);
export const setPageFrameId = (id: number | string | null): void => {
  pageFrameId = id;
};
const frameMemory = { get: () => pageFrameId, set: setPageFrameId };

/** 편집 화면을 새로 열 때: 앞 화면(다른 계정일 수 있다)에서 기억한 것을 비운다. */
export function resetPartsSession(): void {
  pageFrameId = null;
  resetStart();
}

const fileCache = new Map<string, Promise<PartFile>>();

/** 부품 파일 하나를 받는다 (builder 기준 상대 경로, 예: 'parts/charcoal.json'). 처음 쓸 때만 받고, 실패하면 캐시를 지운다. */
export function loadPartFile(part: string): Promise<PartFile> {
  let hit = fileCache.get(part);
  if (!hit) {
    hit = fetch(`${BUILDER}/${part}`).then(async (res) => {
      if (!res.ok) throw new Error('부품을 불러오지 못했어요');
      return (await res.json()) as PartFile;
    });
    fileCache.set(part, hit);
    hit.catch(() => fileCache.delete(part));
  }
  return hit;
}

/** 디자인 파일 (템플릿 바꾸기가 쓴다) */
export const loadDesign = (id: string): Promise<PartFile> => loadPartFile(`parts/${id}.json`);

const imageCache = new Map<string, Promise<string>>();

/** 부품 사진 (builder/parts 기준 상대 경로) 을 base64 로. 한 번 받은 것은 기억한다. */
export function loadImage(src: string): Promise<string> {
  let hit = imageCache.get(src);
  if (!hit) {
    hit = fetch(`${BASE}/${src}`).then(async (res) => {
      if (!res.ok) throw new Error(`사진을 불러오지 못했어요: ${src}`);
      const bytes = new Uint8Array(await res.arrayBuffer());
      let bin = '';
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(bin);
    });
    imageCache.set(src, hit);
    hit.catch(() => imageCache.delete(src));
  }
  return hit;
}

/** 그리기 전에 사진을 미리 받아 둔다 (중간에 멈칫하지 않게). 못 받은 것은 넣을 때 실패로 적힌다. */
async function preloadImages(file: PartFile): Promise<void> {
  const srcs = new Set<string>();
  const walk = (n: any) => {
    if (n.k === 'image' && n.src) srcs.add(n.src);
    n.kids?.forEach(walk);
  };
  file.sections.forEach((s) => walk(s.root));
  await Promise.all([...srcs].map((src) => loadImage(src).catch(() => undefined)));
}

/** 현재 페이지 틀(1440 폭 세로 auto layout)을 찾고, 없으면 만든다. */
export async function ensurePageFrame(fc: Figcraft): Promise<number | string> {
  if (pageFrameId !== null) {
    // 없는 id 를 물으면 figcraft 는 던지지 않고 null 을 준다
    if (await fc.execute('node.get', { id: pageFrameId }).catch(() => null)) return pageFrameId;
    pageFrameId = null;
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

/**
 * 부품 하나를 넣는다: 파일(part)을 읽고 그 안의 sections[section] 을 페이지 틀에 넣는다.
 * at 이 있으면 페이지 틀 안에서 그 자리로, 없으면 맨 끝에.
 */
export async function insertFromFile(fc: Figcraft, part: string, section: number, at?: number): Promise<{ failures: { name: string; cmd: string; reason: string }[] }> {
  const file = await loadPartFile(part);
  const sec = file.sections[section] ?? file.sections.find((s) => s.si === section);
  if (!sec) throw new Error('이 부품을 찾지 못했어요');
  // 보기 학원 값은 이 학원 값으로 바꿔 넣는다 (처음 온 사람은 보기 그대로)
  const { fill } = await loadStart();
  let failures: { name: string; cmd: string; reason: string }[] = [];
  const root = fill && !fill.example ? personalizeNode(sec.root, fill, file.sample) : sec.root;
  const failed = await inPageStep(fc, '부품 넣기', frameMemory, async (step) => {
    const parent = await ensurePageFrame(step);
    ({ failures } = await insertPart((cmd: string, params?: unknown) => step.execute(cmd, params), root, {
      parent,
      x: 0,
      y: 0,
      loadImage: (src: string) => (src === PROFILE_LOGO_SRC && fill?.logo ? Promise.resolve(fill.logo.data) : loadImage(src)),
      index: at,
    }));
  });
  return { failures: [...failures, ...failed] };
}

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * 템플릿 바꾸기: 페이지 전체를 지우고 그 디자인의 섹션을 위에서 아래로 차례로 넣는다. 되돌리기는 한 번.
 * animate 면 요소가 하나씩 생기는 모습을 보여 준다 ('동작 줄이기'를 켰거나 화면이 가려져 있으면 한 번에).
 */
export async function applyTemplate(fc: Figcraft, design: string, { animate = false } = {}): Promise<{ failures: number }> {
  const file = await loadDesign(design);
  // 지우기 전에 학원 정보와 사진을 받아 둔다 (못 받으면 지금 내용은 그대로)
  await Promise.all([loadStart(), preloadImages(file)]);
  const draw = animate && !reducedMotion() && !document.hidden;
  if (draw) await prepareDrawing();
  const finish = draw ? startDrawing(fc) : null;
  try {
    let failures = 0;
    const play: Play | undefined = draw
      ? (editor, label, steps) =>
          playSteps(editor, label, steps, {
            // 빈 새 페이지가 놓이면 맨 위에 맞춘다. 그 뒤로는 시야를 건드리지 않는다.
            onFirst: async (results) => {
              const made = results.find((r) => r?.ok && r.command === 'frame.create');
              // 이 조각의 틀은 곧 되돌린다. 맞추는 동안만 알려 주고 받아 적은 표시로 돌려놓는다.
              const kept = pageFrameId;
              if (made) setPageFrameId(made.result.id);
              await fitPageWidth(editor, true).catch(() => null);
              pageFrameId = kept;
            },
          })
      : undefined;
    const failed = await inPageStep(
      fc,
      '템플릿 바꾸기',
      frameMemory,
      async (step) => {
        await clearPageFrame(step);
        for (let i = 0; i < file.sections.length; i++) {
          const r = await insertFromFile(step, `parts/${design}.json`, i);
          failures += r.failures.length;
        }
      },
      play,
    );
    return { failures: failures + failed.length };
  } finally {
    finish?.();
  }
}
