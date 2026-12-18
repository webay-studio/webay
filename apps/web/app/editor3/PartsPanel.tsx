'use client';

// 부품 패널: 섹션 부품을 종류별(머리글·첫 화면·소개…)로 접어서 보여 준다. 디자인과 무관하게 어떤 템플릿을 쓰는 중이든 넣을 수 있다.
// 넣는 법: '맨 위에'·'맨 아래에' 단추, 또는 미리보기를 편집기 캔버스로 끌어 놓으면 놓은 높이에 맞는 섹션 사이에 들어간다 (놓일 자리에 선이 보인다).
// 목록은 종류를 펼칠 때만 그림을 받는다 (지연 로딩). 부품 JSON 은 넣을 때 그 디자인 파일만 받는다.
import { useEffect, useMemo, useRef, useState } from 'react';
import { filterItems, groupByKind, itemName, loadLibrary, type LibraryItem, type PartLibrary } from './parts-data';
import { BUILDER, getPageFrameId, insertFromFile, type Figcraft } from './parts-io';
import { indexAt, lineY, pageYToFrameY, readDropMap, frameYToPageY, type DropMap } from './dropPlace';

type Drop = { x: number; y: number; inside: boolean; index: number | null; line: { top: number; left: number; width: number } | null };

const DRAG_START_PX = 5;
const CHUNK = 40;
const PART_CSS = `
.e3-part { transition: box-shadow .2s, border-color .2s; }
.e3-part:hover { border-color: var(--e3-accent, #2563eb); box-shadow: 0 6px 18px rgba(0,0,0,.12); }
.e3-chip { padding: 4px 10px; border-radius: 999px; font-size: 12px; border: 1px solid var(--e3-line, #d4d4d4); background: var(--e3-surface, #fff); cursor: pointer; white-space: nowrap; }
.e3-chip[aria-pressed="true"] { background: var(--e3-ink, #111); color: #fff; border-color: var(--e3-ink, #111); }
`;

export default function PartsPanel({
  getFigcraft,
  getFrame,
  onMessage,
}: {
  getFigcraft: () => Figcraft | null;
  getFrame: () => HTMLIFrameElement | null;
  onMessage: (m: string) => void;
}) {
  const [lib, setLib] = useState<PartLibrary | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [kind, setKind] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [limits, setLimits] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [drop, setDrop] = useState<Drop | null>(null);
  const [dragLabel, setDragLabel] = useState('');
  const dragging = useRef(false);

  useEffect(() => {
    loadLibrary()
      .then(setLib)
      .catch(() => onMessage('부품 목록을 불러오지 못했어요'));
    // 처음 한 번만 읽는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const groups = useMemo(() => (lib ? groupByKind(lib) : []), [lib]);

  // 종류 칩이 고른 종류만, 검색어에 맞는 부품만 남긴다. 검색 결과가 없는 종류는 뺀다.
  const visibleGroups = useMemo(() => {
    const out: { g: (typeof groups)[number]; items: LibraryItem[]; total: number }[] = [];
    for (const g of groups) {
      if (kind !== null && g.kind !== kind) continue;
      const items = filterItems(g.items, g.kind, query);
      if (items.length) out.push({ g, items, total: items.length });
    }
    return out;
  }, [groups, kind, query]);
  const filteredCount = visibleGroups.reduce((n, v) => n + v.total, 0);

  /** 부품 하나를 넣는다. at 이 있으면 그 자리(페이지 틀 안 순서), 없으면 맨 끝 */
  async function put(item: LibraryItem, at?: number) {
    const fc = getFigcraft();
    if (!fc) {
      onMessage('편집기가 아직 준비되지 않았어요');
      return;
    }
    setBusy(true);
    onMessage('넣는 중이에요');
    try {
      const { failures } = await insertFromFile(fc, item.part, item.partIndex, at);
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
  function startDrag(e: React.PointerEvent, item: LibraryItem) {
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
        setDragLabel(itemName(item));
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
    <aside aria-label="부품 넣기" className="h-full min-h-0 overflow-y-auto" style={{ display: 'grid', alignContent: 'start', gap: 10, padding: '12px 12px 56px', fontSize: 13 }}>
      <style>{PART_CSS}</style>
      <div style={{ fontWeight: 700 }}>부품</div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="부품 이름 검색"
        aria-label="부품 검색"
        style={{ width: '100%', padding: '7px 10px', fontSize: 13, borderRadius: 8, border: '1px solid var(--e3-line, #d4d4d4)', boxSizing: 'border-box' }}
      />
      <div role="group" aria-label="종류 고르기" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <button type="button" className="e3-chip" aria-pressed={kind === null} onClick={() => setKind(null)}>
          전체
        </button>
        {groups.map((g) => (
          <button key={g.kind} type="button" className="e3-chip" aria-pressed={kind === g.kind} onClick={() => setKind(g.kind)}>
            {g.label}
          </button>
        ))}
      </div>
      {lib === null && <div style={{ color: 'var(--e3-muted, #555)' }}>부품을 불러오는 중이에요</div>}
      {lib !== null && filteredCount === 0 && <div style={{ color: 'var(--e3-muted, #555)' }}>맞는 부품이 없어요</div>}
      {visibleGroups.map(({ g, items, total }) => {
        const isOpen = kind !== null || query.trim() !== '' || !!open[g.kind];
        const limit = limits[g.kind] ?? CHUNK;
        return (
          <section key={g.kind} aria-label={`${g.label} 부품`} style={{ display: 'grid', gap: 6 }}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen((o) => ({ ...o, [g.kind]: !o[g.kind] }))}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', cursor: 'pointer', background: 'var(--e3-surface-2, #f5f5f5)', border: '1px solid var(--e3-line, #e2e2e2)', borderRadius: 8, fontWeight: 600 }}
            >
              <span style={{ flex: 1, textAlign: 'left' }}>{g.label}</span>
              <span style={{ color: 'var(--e3-muted, #666)', fontWeight: 400 }}>{total}개</span>
              <span style={{ color: 'var(--e3-muted, #666)', fontWeight: 400 }}>{isOpen ? '접기 ▲' : '펼치기 ▼'}</span>
            </button>
            {/* 펼친 종류만 그린다. 한 번에 CHUNK 개씩 보여 주고 '더 보기'로 늘린다 (많아도 느려지지 않게) */}
            {isOpen && (
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 10 }}>
                {items.slice(0, limit).map((it) => (
                  <div
                    key={it.id}
                    onPointerDown={(e) => startDrag(e, it)}
                    title="끌어서 편집 화면에 놓으면 그 자리에 들어가요"
                    className="e3-part"
                    style={{ display: 'grid', gap: 6, padding: 6, borderRadius: 10, border: '1px solid var(--e3-line, #ddd)', background: 'var(--e3-surface, #fff)', cursor: busy ? 'wait' : 'grab', touchAction: 'none', userSelect: 'none' }}
                  >
                    <img
                      src={`${BUILDER}/${it.preview}`}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
                      }}
                      style={{ width: '100%', height: 'auto', borderRadius: 6, display: 'block', background: '#f3f3f3', minHeight: 60 }}
                    />
                    <span style={{ fontSize: 12, fontWeight: 600 }}>{itemName(it)}</span>
                    <span style={{ display: 'flex', gap: 6 }}>
                      <button type="button" disabled={busy} onClick={() => put(it, 0)} style={{ flex: 1, padding: '4px 6px', fontSize: 12, cursor: busy ? 'wait' : 'pointer', borderRadius: 6, border: '1px solid var(--e3-line, #d4d4d4)', background: '#fff' }}>
                        맨 위에
                      </button>
                      <button type="button" disabled={busy} onClick={() => put(it)} style={{ flex: 1, padding: '4px 6px', fontSize: 12, cursor: busy ? 'wait' : 'pointer', borderRadius: 6, border: 'none', background: 'var(--e3-ink, #111)', color: '#fff' }}>
                        맨 아래에
                      </button>
                    </span>
                  </div>
                ))}
                {items.length > limit && (
                  <button type="button" onClick={() => setLimits((l) => ({ ...l, [g.kind]: limit + CHUNK }))} style={{ padding: '6px', fontSize: 12, cursor: 'pointer', borderRadius: 6, border: '1px dashed var(--e3-line, #bbb)', background: 'transparent' }}>
                    더 보기 (남은 {items.length - limit}개)
                  </button>
                )}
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
