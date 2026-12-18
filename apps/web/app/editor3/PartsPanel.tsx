'use client';

// 부품 패널: 섹션 부품을 종류별(머리글·첫 화면·소개…)로 접어서 보여 준다. 디자인과 무관하게 어떤 템플릿을 쓰는 중이든 넣을 수 있다.
// 넣는 법: '맨 위에'·'맨 아래에' 단추, 또는 미리보기를 편집기 캔버스로 끌어 놓으면 놓은 높이에 맞는 섹션 사이에 들어간다 (놓일 자리에 선이 보인다).
// 목록은 종류를 펼칠 때만 그림을 받는다 (지연 로딩). 부품 JSON 은 넣을 때 그 디자인 파일만 받는다.
import { useEffect, useMemo, useRef, useState } from 'react';
import { BLOCK_INFO } from '@webay/site-builder/editor/block-info.js';
import { groupByKind, loadPartItems, type PartItem } from './parts-data';
import { getPageFrameId, insertSection, type Figcraft } from './parts-io';
import { indexAt, lineY, pageYToFrameY, readDropMap, frameYToPageY, type DropMap } from './dropPlace';

type Drop = { x: number; y: number; inside: boolean; index: number | null; line: { top: number; left: number; width: number } | null };

const DRAG_START_PX = 5;

/** 섹션 종류의 쉬운 이름 (block-info 에 없으면 종류 이름 그대로) */
const sectionName = (type: string): string => (BLOCK_INFO as Record<string, { name?: string }>)[type]?.name ?? type;

export default function PartsPanel({
  getFigcraft,
  getFrame,
  onMessage,
}: {
  getFigcraft: () => Figcraft | null;
  getFrame: () => HTMLIFrameElement | null;
  onMessage: (m: string) => void;
}) {
  const [items, setItems] = useState<PartItem[] | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [drop, setDrop] = useState<Drop | null>(null);
  const [dragLabel, setDragLabel] = useState('');
  const dragging = useRef(false);

  useEffect(() => {
    loadPartItems()
      .then(setItems)
      .catch(() => onMessage('부품 목록을 불러오지 못했어요'));
    // 처음 한 번만 읽는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const groups = useMemo(() => (items ? groupByKind(items) : []), [items]);

  /** 부품 하나를 넣는다. at 이 있으면 그 자리(페이지 틀 안 순서), 없으면 맨 끝 */
  async function put(item: PartItem, at?: number) {
    const fc = getFigcraft();
    if (!fc) {
      onMessage('편집기가 아직 준비되지 않았어요');
      return;
    }
    setBusy(true);
    onMessage('넣는 중이에요');
    try {
      const { failures } = await insertSection(fc, item.design, item.si, at);
      onMessage(failures.length ? `넣었어요. 일부는 빠졌어요 (${failures.length}곳)` : '넣었어요');
    } catch (e) {
      onMessage(`넣지 못했어요: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }

  /**
   * 미리보기를 끌기: 5점 넘게 움직이면 끌기로 본다. 편집기 위에 투명한 덮개를 깔아 마우스 움직임을 이 문서가 받게 한다.
   * 편집기의 확대·이동 값은 끌기를 시작할 때 한 번 읽는다 (끌기 중에는 편집기가 마우스를 받지 않아 값이 바뀌지 않는다).
   */
  function startDrag(e: React.PointerEvent, item: PartItem) {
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
        setDragLabel(sectionName(item.type));
        setDrop({ x: ev.clientX, y: ev.clientY, inside: false, index: null, line: null });
        const fc = getFigcraft();
        if (!fc) {
          onMessage('편집기가 아직 준비되지 않았어요');
          return;
        }
        mapping = readDropMap(fc, getPageFrameId())
          .then((m) => {
            map = m;
          })
          .catch(() => onMessage('편집 화면 자리를 읽지 못했어요'));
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
        onMessage('편집 화면 안에 놓아야 넣어요');
        return;
      }
      await put(item, loc.index);
    };
    const onUp = (ev: PointerEvent) => void finish(ev);
    const onCancel = () => void finish(null);

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  }

  return (
    <aside aria-label="부품 넣기" className="h-full min-h-0 overflow-y-auto" style={{ display: 'grid', alignContent: 'start', gap: 8, padding: 12, fontSize: 13 }}>
      <div style={{ fontWeight: 700 }}>부품</div>
      {items === null && <div style={{ color: '#555' }}>부품을 불러오는 중이에요</div>}
      {groups.map((g) => {
        const isOpen = !!open[g.kind];
        return (
          <section key={g.kind} aria-label={`${g.kind} 부품`} style={{ display: 'grid', gap: 6 }}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen((o) => ({ ...o, [g.kind]: !o[g.kind] }))}
              style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 8px', cursor: 'pointer', background: '#f5f5f5', border: '1px solid #e2e2e2', borderRadius: 6, fontWeight: 600 }}
            >
              <span>{g.kind}</span>
              <span style={{ color: '#666', fontWeight: 400 }}>{isOpen ? '접기 ▲' : '펼치기 ▼'}</span>
            </button>
            {/* 펼친 종류만 그림을 받는다 (지연 로딩) */}
            {isOpen && (
              // 한 줄에 하나씩: 좁은 패널에서 '맨 위에·맨 아래에' 단추가 줄바꿈되지 않게
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 8 }}>
                {g.items.map((it) => (
                  <div
                    key={it.key}
                    onPointerDown={(e) => startDrag(e, it)}
                    title="끌어서 편집 화면에 놓으면 그 자리에 들어가요"
                    style={{ display: 'grid', gap: 4, padding: 4, borderRadius: 8, border: '1px solid #ddd', background: '#fff', cursor: busy ? 'wait' : 'grab', touchAction: 'none', userSelect: 'none' }}
                  >
                    <img
                      src={it.preview}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
                      }}
                      style={{ width: '100%', height: 'auto', borderRadius: 4, display: 'block', background: '#f3f3f3', minHeight: 40 }}
                    />
                    <span style={{ fontSize: 12 }}>{it.name}</span>
                    <span style={{ display: 'flex', gap: 4 }}>
                      <button type="button" disabled={busy} onClick={() => put(it, 0)} style={{ padding: '2px 6px', fontSize: 12, cursor: busy ? 'wait' : 'pointer' }}>
                        맨 위에
                      </button>
                      <button type="button" disabled={busy} onClick={() => put(it)} style={{ padding: '2px 6px', fontSize: 12, cursor: busy ? 'wait' : 'pointer' }}>
                        맨 아래에
                      </button>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      })}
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
