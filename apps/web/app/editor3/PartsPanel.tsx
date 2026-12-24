'use client';

// 부품 패널: 섹션 부품을 종류 칩(머리글·첫 화면·소개…)으로 고르고, 카드를 눌러 넣거나 편집 화면으로 끌어 놓는다.
// 넣는 법: 카드에 마우스를 올리면 '맨 위에'·'맨 아래에' 단추가 그림 위에 나타난다. 미리보기를 편집기 캔버스로 끌어 놓으면 놓은 높이에 맞는 섹션 사이에 들어간다 (놓일 자리에 선이 보인다).
// 목록은 종류를 펼칠 때만 그림을 받는다 (지연 로딩). 부품 JSON 은 넣을 때 그 디자인 파일만 받는다.
import { useEffect, useMemo, useRef, useState } from 'react';
import { filterItems, groupByKind, itemName, loadLibrary, type LibraryItem, type PartLibrary } from './parts-data';
import { BUILDER, getPageFrameId, insertFromFile, type Figcraft } from './parts-io';
import { indexAt, lineY, pageYToFrameY, readDropMap, frameYToPageY, type DropMap } from './dropPlace';
import { useDebounced } from './use-debounced';
import './editor3-panels.css';

type Drop = { x: number; y: number; inside: boolean; index: number | null; line: { top: number; left: number; width: number } | null };

const DRAG_START_PX = 5;
const CHUNK = 40;

/** 이름을 글자 견본(SVG 그림)으로 만든다. 미리보기 그림이 깨졌을 때 대신 보인다. */
function specimenUrl(name: string): string {
  const esc = name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="72" viewBox="0 0 360 72">` +
    `<rect width="360" height="72" fill="#faf9f6"/>` +
    `<text x="16" y="45" font-family="Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif" font-size="22" font-weight="700" fill="#1d1b18">${esc}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * 부품 그림. 일부 미리보기는 9px 높이로 깨져 있어 늘이면 세로 줄무늬로 보인다.
 * 그런 그림(또는 못 읽는 그림)은 같은 자리에 이름 글자 견본으로 바꾼다 (img 요소는 그대로 둔다).
 */
function PartPreview({ src, name }: { src: string; name: string }) {
  const [useSpecimen, setUseSpecimen] = useState(false);
  return (
    <img
      src={useSpecimen ? specimenUrl(name) : src}
      alt=""
      loading="lazy"
      decoding="async"
      draggable={false}
      className="e3p-part-img"
      onLoad={(e) => {
        const el = e.currentTarget;
        if (!useSpecimen && (el.naturalHeight < 24 || el.naturalWidth / Math.max(1, el.naturalHeight) > 12)) setUseSpecimen(true);
      }}
      onError={() => {
        if (!useSpecimen) setUseSpecimen(true);
      }}
    />
  );
}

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
  // 검색은 타자가 멈춘 뒤에 거른다 (수백 개 결과여도 입력이 버벅이지 않게)
  const debounced = useDebounced(query, 180);
  const [limits, setLimits] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [drop, setDrop] = useState<Drop | null>(null);
  const [dragLabel, setDragLabel] = useState('');
  const dragging = useRef(false);
  // 이번 누름에서 실제로 끌었는지: 끌었으면 뒤따르는 클릭은 '눌러서 넣기'로 보지 않는다
  const movedRef = useRef(false);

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
    const out: { g: (typeof groups)[number]; items: LibraryItem[] }[] = [];
    for (const g of groups) {
      if (kind !== null && g.kind !== kind) continue;
      const items = filterItems(g.items, g.kind, debounced);
      if (items.length) out.push({ g, items });
    }
    return out;
  }, [groups, kind, debounced]);
  const searching = debounced.trim() !== '';
  const nothingFound = lib !== null && visibleGroups.length === 0;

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
    movedRef.current = false;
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

    // 마지막 마우스 자리와 끝남(놓음·취소): 편집 화면 자리를 늦게 읽었을 때 자리 선을 바로 내는 데 쓴다
    let last = { x: x0, y: y0 };
    let over = false;
    const aim = (x: number, y: number) => {
      const loc = locate(x, y);
      setDrop((d) => (d ? { ...d, x, y, inside: loc.inside, index: loc.inside ? loc.index : null, line: loc.inside ? loc.line : null } : d));
    };

    const move = (ev: PointerEvent) => {
      last = { x: ev.clientX, y: ev.clientY };
      if (!started) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < DRAG_START_PX) return;
        started = true;
        movedRef.current = true;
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
            if (!over) aim(last.x, last.y);
          })
          .catch(() => onMessage('편집 화면 자리를 읽지 못했어요'));
        return;
      }
      aim(ev.clientX, ev.clientY);
    };

    const finish = async (ev: PointerEvent | null) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      over = true;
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
    <aside
      aria-label="부품 넣기"
      data-testid="editor3-parts-panel"
      className="e3p-parts"
      style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', alignContent: 'start', gap: 10, fontSize: 13 }}
    >
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="부품 이름 검색"
        aria-label="부품 검색"
        data-testid="editor3-parts-search"
        className="e3p-input"
      />
      <div role="group" aria-label="종류 고르기" className="e3p-chips">
        <button type="button" className="e3p-chip" aria-pressed={kind === null} onClick={() => setKind(null)}>
          전체
        </button>
        {groups.map((g) => (
          <button key={g.kind} type="button" className="e3p-chip" aria-pressed={kind === g.kind} onClick={() => setKind(g.kind)}>
            {g.label}
          </button>
        ))}
      </div>
      <div className="e3p-hint">끌어서 놓거나 눌러서 넣기</div>
      {lib === null && <div className="e3p-empty">부품을 불러오는 중이에요</div>}
      {nothingFound && <div className="e3p-empty">찾는 부품이 없어요</div>}
      {visibleGroups.map(({ g, items }) => {
        // 검색 중이거나 종류 칩으로 고른 종류는 펼쳐서 보여 준다
        const isOpen = kind !== null || searching || !!open[g.kind];
        const limit = limits[g.kind] ?? CHUNK;
        return (
          <section key={g.kind} aria-label={`${g.label} 부품`} style={{ display: 'grid', gap: 8 }}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen((o) => ({ ...o, [g.kind]: !o[g.kind] }))}
              className="e3p-btn"
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', flex: 'none', fontWeight: 600, fontSize: 13, background: 'var(--e3-surface-2)', borderColor: 'var(--e3-line)', borderRadius: 'var(--e3-r-md)', boxShadow: 'none' }}
            >
              <span style={{ flex: 1, textAlign: 'left' }}>{g.label}</span>
              <span style={{ color: 'var(--e3-ink-3)', fontWeight: 400 }}>{isOpen ? '접기 ▲' : '펼치기 ▼'}</span>
            </button>
            {/* 펼친 종류만 그린다. 한 번에 CHUNK 개씩 보여 주고 '더 보기'로 늘린다 (많아도 느려지지 않게) */}
            {isOpen && (
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 10 }}>
                {items.slice(0, limit).map((it) => (
                  <div
                    key={it.id}
                    onPointerDown={(e) => startDrag(e, it)}
                    onClick={() => {
                      // 끌기가 아닌 누름: 맨 아래에 넣는다 (눌러서 넣기)
                      if (movedRef.current) {
                        movedRef.current = false;
                        return;
                      }
                      if (!busy) void put(it);
                    }}
                    title="끌어서 편집 화면에 놓으면 그 자리에 들어가요. 누르면 맨 아래에 넣어요"
                    data-testid="editor3-part-card"
                    data-kind={g.label}
                    className="e3p-part"
                    style={{ cursor: busy ? 'wait' : undefined }}
                  >
                    <span className="e3p-part-thumb" style={{ display: 'block' }}>
                      <PartPreview src={`${BUILDER}/${it.preview}`} name={it.type} />
                      <span className="e3p-part-actions">
                        <button type="button" disabled={busy} onClick={(e) => { e.stopPropagation(); void put(it, 0); }} className="e3p-btn">
                          맨 위에
                        </button>
                        <button type="button" disabled={busy} onClick={(e) => { e.stopPropagation(); void put(it); }} className="e3p-btn e3p-btn-primary">
                          맨 아래에
                        </button>
                      </span>
                    </span>
                  </div>
                ))}
                {items.length > limit && (
                  <button type="button" className="e3p-more" onClick={() => setLimits((l) => ({ ...l, [g.kind]: limit + CHUNK }))}>
                    더 보기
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
              data-testid="editor3-drop-line"
              style={{ position: 'fixed', left: drop.line.left, top: drop.line.top - 2, width: drop.line.width, height: 4, zIndex: 1001, pointerEvents: 'none', background: 'var(--e3-accent, #2563eb)', borderRadius: 2 }}
            />
          )}
        </>
      )}
    </aside>
  );
}
