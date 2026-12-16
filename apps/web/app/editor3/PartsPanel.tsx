'use client';

// 부품 패널: 디자인 이름·그림과 섹션 이름·미리보기 그림을 보여 준다. 섹션은 '넣기'로 페이지 맨 끝에 넣거나,
// 미리보기를 편집기 캔버스로 끌어 놓으면 놓은 높이에 맞는 섹션 사이에 들어간다 (놓일 자리에 선이 보인다).
// 디자인 내부 id·개수는 화면에 쓰지 않는다. 부품 JSON 은 디자인을 골랐을 때 그 파일만 받아 온다.
import { useEffect, useRef, useState } from 'react';
import { insertPart } from '@webay/site-builder/parts/insert.js';
import { BLOCK_INFO } from '@webay/site-builder/editor/block-info.js';
import { designs } from '../_area/designs.data';
import { indexAt, lineY, pageYToFrameY, readDropMap, frameYToPageY, type DropMap, type FigcraftLike } from './dropPlace';

type Exec = (cmd: string, params?: unknown) => Promise<any>;
type Figcraft = FigcraftLike & { execute: Exec };

type IndexItem = {
  id: string;
  swatch: { 대표색: string; 보조색: string };
  sections: { si: number; type: string; label: string }[];
};

type PartNode = { k: string; name?: string; w: number; h: number; kids?: PartNode[] };
type DesignParts = { id: string; sections: { si: number; type: string; label: string; root: PartNode }[] };

const BASE = '/builder/parts';
const PREVIEW = '/builder/previews';
const DESIGN_IMG = '/builder/designs';
const PAGE_W = 1440;
const DRAG_START_PX = 5;

// 패널이 만든 페이지 틀의 id (같은 화면을 여는 동안 기억한다)
let pageFrameId: number | string | null = null;
/** 자동 저장 복원이 쓴다: 지금 기억하는 페이지 틀 id 를 읽고, 복원한 문서의 틀 id 로 맞춘다. */
export const getPageFrameId = (): number | string | null => pageFrameId;
export const setPageFrameId = (id: number | string | null): void => {
  pageFrameId = id;
};
const designCache = new Map<string, DesignParts>();
const designName = new Map(designs.map((d) => [d.id, d.name]));

/** 섹션 종류의 쉬운 이름 (block-info 에 없으면 종류 이름 그대로) */
const sectionName = (type: string): string => (BLOCK_INFO as Record<string, { name?: string }>)[type]?.name ?? type;

async function loadDesign(id: string): Promise<DesignParts> {
  const hit = designCache.get(id);
  if (hit) return hit;
  const res = await fetch(`${BASE}/${id}.json`);
  if (!res.ok) throw new Error('부품을 불러오지 못했어요');
  const json = (await res.json()) as DesignParts;
  designCache.set(id, json);
  return json;
}

async function loadImage(src: string): Promise<string> {
  const res = await fetch(`${BASE}/${src}`);
  if (!res.ok) throw new Error(`사진을 불러오지 못했어요: ${src}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** 현재 페이지 틀(1440 폭 세로 auto layout)을 찾고, 없으면 만든다. */
async function ensurePageFrame(fc: Figcraft): Promise<number | string> {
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

type Drop = { x: number; y: number; inside: boolean; index: number | null; line: { top: number; left: number; width: number } | null };

export default function PartsPanel({ getFigcraft, getFrame }: { getFigcraft: () => Figcraft | null; getFrame: () => HTMLIFrameElement | null }) {
  const [index, setIndex] = useState<IndexItem[] | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [design, setDesign] = useState<DesignParts | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string>('');
  const [drop, setDrop] = useState<Drop | null>(null);
  const [dragLabel, setDragLabel] = useState('');
  const dragging = useRef(false);

  useEffect(() => {
    fetch(`${BASE}/index.json`)
      .then((r) => r.json())
      .then((j: IndexItem[]) => setIndex(j))
      .catch(() => setMsg('부품 목록을 불러오지 못했어요'));
  }, []);

  const current = index?.find((d) => d.id === picked) ?? null;

  useEffect(() => {
    if (!picked) {
      setDesign(null);
      return;
    }
    let alive = true;
    loadDesign(picked)
      .then((d) => alive && setDesign(d))
      .catch(() => alive && setMsg('부품을 불러오지 못했어요'));
    return () => {
      alive = false;
    };
  }, [picked]);

  /** 섹션 하나를 넣는다. at 이 있으면 페이지 틀 안에서 그 자리로, 없으면 맨 끝에 */
  async function put(si: number, at?: number) {
    const fc = getFigcraft();
    if (!fc || !picked) {
      setMsg('편집기가 아직 준비되지 않았어요');
      return;
    }
    setBusy(true);
    setMsg('넣는 중이에요');
    try {
      const d = await loadDesign(picked);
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
      setMsg(failures.length ? `넣었어요. 일부는 빠졌어요 (${failures.length}곳)` : '넣었어요');
    } catch (e) {
      setMsg(`넣지 못했어요: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }

  /**
   * 미리보기를 끌기: 5점 넘게 움직이면 끌기로 본다. 편집기 위에 투명한 덮개를 깔아 마우스 움직임을 이 문서가 받게 한다.
   * 편집기의 확대·이동 값은 끌기를 시작할 때 한 번 읽는다 (끌기 중에는 편집기가 마우스를 받지 않아 값이 바뀌지 않는다).
   */
  function startDrag(e: React.PointerEvent, si: number, type: string) {
    if (e.button !== 0 || busy || dragging.current) return;
    const x0 = e.clientX;
    const y0 = e.clientY;
    let started = false;
    let map: DropMap | null = null;
    let mapping: Promise<void> = Promise.resolve();

    const locate = (x: number, y: number) => {
      const r = getFrame()?.getBoundingClientRect();
      if (!r || !map) return { inside: false, index: null, line: null };
      const inside = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      const fy = y - r.top;
      const at = indexAt(map.boxes, frameYToPageY(map, fy));
      // 섹션이 하나도 없으면 자리 선은 페이지 맨 위(페이지 y 0)에 그린다
      const top = r.top + pageYToFrameY(map, lineY(map.boxes, at) ?? 0);
      const left = r.left + map.canvasX + (map.pageLeft - map.originX) * map.zoom;
      const width = (map.pageRight - map.pageLeft) * map.zoom;
      return { inside, index: at, line: { top, left, width } };
    };

    const move = (ev: PointerEvent) => {
      if (!started) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < DRAG_START_PX) return;
        started = true;
        dragging.current = true;
        setDragLabel(sectionName(type));
        setDrop({ x: ev.clientX, y: ev.clientY, inside: false, index: null, line: null });
        const fc = getFigcraft();
        if (!fc) {
          setMsg('편집기가 아직 준비되지 않았어요');
          return;
        }
        mapping = readDropMap(fc, pageFrameId)
          .then((m) => {
            map = m;
          })
          .catch(() => setMsg('편집 화면 자리를 읽지 못했어요'));
        return;
      }
      const loc = locate(ev.clientX, ev.clientY);
      setDrop((d) => (d ? { ...d, x: ev.clientX, y: ev.clientY, inside: loc.inside, index: loc.inside ? loc.index : null, line: loc.inside ? loc.line : null } : d));
    };

    const finish = async (ev: PointerEvent | null) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      if (!started) return;
      dragging.current = false;
      setDrop(null);
      if (!ev) return;
      await mapping;
      const loc = map ? locate(ev.clientX, ev.clientY) : null;
      if (!loc || !loc.inside || loc.index === null) {
        setMsg('편집 화면 안에 놓아야 넣어요');
        return;
      }
      await put(si, loc.index);
    };
    const onUp = (ev: PointerEvent) => void finish(ev);
    const onCancel = () => void finish(null);

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  }

  return (
    <aside aria-label="부품 넣기" className="h-full min-h-0 overflow-y-auto" style={{ display: 'grid', alignContent: 'start', gap: 12, padding: 12, fontSize: 13 }}>
      <div style={{ fontWeight: 700 }}>부품</div>
      {/* 디자인을 고르면 그림 목록은 접고 그 디자인의 섹션을 바로 위에 보여 준다 */}
      {current && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => setPicked(null)} style={{ padding: '4px 10px', cursor: 'pointer' }}>
            ← 디자인 다시 고르기
          </button>
          <strong>{designName.get(current.id) ?? ''}</strong>
        </div>
      )}
      <div role="group" aria-label="디자인 고르기" style={{ display: current ? 'none' : 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
        {(index ?? []).map((d) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={picked === d.id}
            onClick={() => setPicked(d.id)}
            style={{
              display: 'grid', gap: 4, padding: 4, textAlign: 'left', cursor: 'pointer', borderRadius: 8, background: '#fff',
              border: picked === d.id ? '2px solid #111' : '1px solid #ccc',
            }}
          >
            <img
              src={`${DESIGN_IMG}/${d.id}.webp`}
              alt=""
              width={960}
              height={600}
              loading="lazy"
              decoding="async"
              draggable={false}
              style={{ width: '100%', height: 'auto', borderRadius: 4, display: 'block' }}
            />
            <span style={{ fontSize: 12, fontWeight: 600 }}>{designName.get(d.id) ?? ''}</span>
          </button>
        ))}
      </div>
      {current && (
        <div role="group" aria-label="섹션 고르기" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
          {(design?.sections ?? current.sections).map((s) => (
            <div
              key={s.si}
              onPointerDown={(e) => startDrag(e, s.si, s.type)}
              title="끌어서 편집 화면에 놓으면 그 자리에 들어가요"
              style={{ display: 'grid', gap: 4, padding: 4, borderRadius: 8, border: '1px solid #ddd', background: '#fff', cursor: busy ? 'wait' : 'grab', touchAction: 'none', userSelect: 'none' }}
            >
              <img
                src={`${PREVIEW}/${current.id}/${s.si}.webp`}
                alt=""
                loading="lazy"
                decoding="async"
                draggable={false}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
                }}
                style={{ width: '100%', height: 'auto', borderRadius: 4, display: 'block', background: '#f3f3f3', minHeight: 40 }}
              />
              <span style={{ fontSize: 12 }}>{sectionName(s.type)}</span>
              <button
                type="button"
                disabled={busy}
                onClick={() => put(s.si)}
                style={{ justifySelf: 'start', padding: '2px 8px', fontSize: 12, cursor: busy ? 'wait' : 'pointer' }}
              >
                넣기
              </button>
            </div>
          ))}
        </div>
      )}
      {msg && (
        <div role="status" aria-live="polite" style={{ color: '#555' }}>
          {msg}
        </div>
      )}
      {drop && (
        <>
          {/* 덮개: 편집기 위에서도 마우스 움직임을 이 문서가 받는다 */}
          <div aria-hidden style={{ position: 'fixed', inset: 0, zIndex: 1000, cursor: 'grabbing' }} />
          <div
            aria-hidden
            style={{ position: 'fixed', left: drop.x + 12, top: drop.y + 12, zIndex: 1001, pointerEvents: 'none', padding: '4px 8px', borderRadius: 6, background: '#111', color: '#fff', fontSize: 12 }}
          >
            {dragLabel}
          </div>
          {drop.line && (
            <div
              aria-hidden
              data-testid="drop-line"
              style={{ position: 'fixed', left: drop.line.left, top: drop.line.top - 2, width: drop.line.width, height: 4, zIndex: 1001, pointerEvents: 'none', background: '#2563eb', borderRadius: 2 }}
            />
          )}
        </>
      )}
    </aside>
  );
}
