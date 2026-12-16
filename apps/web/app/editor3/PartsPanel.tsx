'use client';

// 부품 패널: 디자인과 섹션 종류를 고르고 '넣기'를 누르면 현재 페이지 틀의 끝에 섹션이 들어간다 (끌어 놓기는 아직 없음).
// 디자인 이름·개수는 화면에 쓰지 않는다. 부품 JSON 은 디자인을 골랐을 때 그 파일만 받아 온다.
import { useEffect, useState } from 'react';
import { insertPart } from '@webay/site-builder/parts/insert.js';

type Exec = (cmd: string, params?: unknown) => Promise<any>;
type Figcraft = { execute: Exec };

type IndexItem = {
  id: string;
  swatch: { 대표색: string; 보조색: string };
  sections: { si: number; type: string; label: string }[];
};

type PartNode = { k: string; name?: string; w: number; h: number; kids?: PartNode[] };
type DesignParts = { id: string; sections: { si: number; type: string; label: string; root: PartNode }[] };

const BASE = '/builder/parts';
const PAGE_W = 1440;

// 패널이 만든 페이지 틀의 id (같은 화면을 여는 동안 기억한다)
let pageFrameId: number | string | null = null;
/** 자동 저장 복원이 쓴다: 지금 기억하는 페이지 틀 id 를 읽고, 복원한 문서의 틀 id 로 맞춘다. */
export const getPageFrameId = (): number | string | null => pageFrameId;
export const setPageFrameId = (id: number | string | null): void => {
  pageFrameId = id;
};
const designCache = new Map<string, DesignParts>();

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

export default function PartsPanel({ getFigcraft }: { getFigcraft: () => Figcraft | null }) {
  const [index, setIndex] = useState<IndexItem[] | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string>('');

  useEffect(() => {
    fetch(`${BASE}/index.json`)
      .then((r) => r.json())
      .then((j: IndexItem[]) => setIndex(j))
      .catch(() => setMsg('부품 목록을 불러오지 못했어요'));
  }, []);

  const current = index?.find((d) => d.id === picked) ?? null;

  async function put(si: number) {
    const fc = getFigcraft();
    if (!fc || !picked) {
      setMsg('편집기가 아직 준비되지 않았어요');
      return;
    }
    setBusy(true);
    setMsg('넣는 중이에요');
    try {
      const design = await loadDesign(picked);
      const sec = design.sections.find((s) => s.si === si);
      if (!sec) throw new Error('이 섹션을 찾지 못했어요');
      const parent = await ensurePageFrame(fc);
      const { failures } = await insertPart(
        (cmd: string, params?: unknown) => fc.execute(cmd, params),
        sec.root,
        { parent, x: 0, y: 0, loadImage },
      );
      setMsg(failures.length ? `넣었어요. 일부는 빠졌어요 (${failures.length}곳)` : '넣었어요');
    } catch (e) {
      setMsg(`넣지 못했어요: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside aria-label="부품 넣기" className="h-full min-h-0 overflow-y-auto" style={{ display: 'grid', alignContent: 'start', gap: 12, padding: 12, fontSize: 13 }}>
      <div style={{ fontWeight: 700 }}>부품</div>
      <div role="group" aria-label="디자인 고르기" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {(index ?? []).map((d) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={picked === d.id}
            onClick={() => setPicked(d.id)}
            title="디자인"
            style={{
              width: 44, height: 44, borderRadius: 8, padding: 0, cursor: 'pointer',
              border: picked === d.id ? '2px solid #111' : '1px solid #ccc',
              background: `linear-gradient(135deg, ${d.swatch.대표색} 50%, ${d.swatch.보조색} 50%)`,
            }}
          />
        ))}
      </div>
      {current && (
        <div role="group" aria-label="섹션 고르기" style={{ display: 'grid', gap: 6 }}>
          {current.sections.map((s) => (
            <button
              key={s.si}
              type="button"
              disabled={busy}
              onClick={() => put(s.si)}
              style={{ textAlign: 'left', padding: '6px 10px', cursor: busy ? 'wait' : 'pointer' }}
            >
              {s.label} 넣기
            </button>
          ))}
        </div>
      )}
      {msg && <div role="status" aria-live="polite" style={{ color: '#555' }}>{msg}</div>}
    </aside>
  );
}
