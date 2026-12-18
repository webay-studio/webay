'use client';

// 템플릿(디자인) 패널: 디자인 그림을 고르면 확인을 한 번 받고, 페이지 전체를 그 디자인의 섹션 조립본으로 바꾼다.
// 카드는 크게 보여 주고, 마우스를 올리면 그림이 아래로 천천히 스크롤되어 긴 미리보기를 볼 수 있다.
// 디자인 안의 섹션 목록·부품 상세는 여기서 펼치지 않는다 (그건 부품 패널 몫).
// 색은 editor3.css 의 --e3-* 토큰을 쓴다 (없으면 아래 기본값).
import { useMemo, useState } from 'react';
import { designs, type Design } from '../_area/designs.data';
import { applyTemplate, DESIGN_IMG, type Figcraft } from './parts-io';

type Tone = 'all' | 'dark' | 'light';
const THUMB_H = 220;

/** 대표색의 밝기(0~1). 칩 분류에만 쓴다. */
export function luminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return 0;
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** 검색어·톤 칩으로 디자인을 거른다 */
export function filterDesigns(list: Design[], tone: Tone, query: string): Design[] {
  const q = query.trim().toLowerCase();
  return list.filter((d) => {
    if (tone === 'dark' && luminance(d.color) >= 0.25) return false;
    if (tone === 'light' && luminance(d.color) < 0.25) return false;
    if (!q) return true;
    return d.name.toLowerCase().includes(q) || d.desc.toLowerCase().includes(q);
  });
}

const TONE_CHIPS: { key: Tone; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'dark', label: '짙은 색' },
  { key: 'light', label: '밝은 색' },
];

const CSS = `
.e3-tpl-card { display: grid; gap: 6px; padding: 6px; text-align: left; border-radius: var(--e3-radius, 10px); background: var(--e3-surface, #fff); border: 1px solid var(--e3-line, #e2e2e2); transition: box-shadow .2s, border-color .2s; }
.e3-tpl-card:hover { border-color: var(--e3-accent, #2563eb); box-shadow: 0 6px 18px rgba(0,0,0,.12); }
.e3-tpl-thumb { height: ${THUMB_H}px; overflow: hidden; border-radius: var(--e3-radius-sm, 6px); background: #f3f3f3; }
.e3-tpl-img { display: block; width: 100%; height: auto; transform: translateY(0); transition: transform 3.5s linear; }
.e3-tpl-card:hover .e3-tpl-img, .e3-tpl-card:focus-visible .e3-tpl-img { transform: translateY(min(0px, ${THUMB_H}px - 100%)); }
.e3-chip { padding: 4px 10px; border-radius: 999px; font-size: 12px; border: 1px solid var(--e3-line, #d4d4d4); background: var(--e3-surface, #fff); cursor: pointer; white-space: nowrap; }
.e3-chip[aria-pressed="true"] { background: var(--e3-ink, #111); color: #fff; border-color: var(--e3-ink, #111); }
`;

export default function TemplatePanel({ getFigcraft, onMessage }: { getFigcraft: () => Figcraft | null; onMessage: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [tone, setTone] = useState<Tone>('all');
  const [query, setQuery] = useState('');
  const shown = useMemo(() => filterDesigns(designs, tone, query), [tone, query]);

  async function pick(id: string, name: string) {
    const fc = getFigcraft();
    if (!fc) {
      onMessage('편집기가 아직 준비되지 않았어요');
      return;
    }
    if (busy) return;
    if (!window.confirm(`'${name}' 디자인으로 바꿉니다. 지금 내용이 바뀝니다. 계속할까요?`)) return;
    setBusy(true);
    onMessage(`'${name}' 디자인으로 바꾸는 중이에요`);
    try {
      const r = await applyTemplate(fc, id);
      onMessage(r.failures ? `'${name}' 디자인으로 바꿨어요. 일부는 빠졌어요 (${r.failures}곳)` : `'${name}' 디자인으로 바꿨어요`);
    } catch (e) {
      onMessage(`바꾸지 못했어요: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: 'grid', gap: 10, paddingBottom: 56 }}>
      <style>{CSS}</style>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="디자인 이름·업종 검색"
        aria-label="디자인 검색"
        style={{ width: '100%', padding: '7px 10px', fontSize: 13, borderRadius: 8, border: '1px solid var(--e3-line, #d4d4d4)', boxSizing: 'border-box' }}
      />
      <div role="group" aria-label="디자인 분류" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {TONE_CHIPS.map((c) => (
          <button key={c.key} type="button" className="e3-chip" aria-pressed={tone === c.key} onClick={() => setTone(c.key)}>
            {c.label}
          </button>
        ))}
      </div>
      <div style={{ fontSize: 12, color: 'var(--e3-muted, #666)' }}>{shown.length}개</div>
      <div aria-label="템플릿 고르기" role="group" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 200px), 1fr))', gap: 10 }}>
        {shown.map((d) => (
          <button key={d.id} type="button" disabled={busy} onClick={() => pick(d.id, d.name)} title={d.desc} className="e3-tpl-card" style={{ cursor: busy ? 'wait' : 'pointer' }}>
            <span className="e3-tpl-thumb" style={{ display: 'block' }}>
              <img
                className="e3-tpl-img"
                src={`${DESIGN_IMG}/${d.id}.webp`}
                alt=""
                width={960}
                height={600}
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            </span>
            <span style={{ fontSize: 13, fontWeight: 600 }}>{d.name}</span>
            <span style={{ fontSize: 11, color: 'var(--e3-muted, #666)', lineHeight: 1.4 }}>{d.desc}</span>
          </button>
        ))}
      </div>
      {shown.length === 0 && <div style={{ fontSize: 13, color: 'var(--e3-muted, #666)' }}>맞는 디자인이 없어요</div>}
    </div>
  );
}
