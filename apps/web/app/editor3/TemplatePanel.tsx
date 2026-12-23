'use client';

// 템플릿(디자인) 패널: 디자인 그림을 고르면 확인을 한 번 받고, 페이지 전체를 그 디자인의 섹션 조립본으로 바꾼다.
// 카드는 그림이 칸을 꽉 채우고, 마우스를 올리면 긴 그림은 천천히 아래로 내려간다. 지금 쓰는 디자인은 '사용 중'으로 표시한다.
// 디자인 안의 섹션 목록·부품 상세는 여기서 펼치지 않는다 (그건 부품 패널 몫).
import { useEffect, useMemo, useState } from 'react';
import { designs } from '../_area/designs.data';
import { applyTemplate, DESIGN_IMG, type Figcraft } from './parts-io';
import { fitPageWidth } from './fit';
import { filterDesigns } from './template-meta';
import { useDebounced } from './use-debounced';
import './editor3-panels.css';

const USED_KEY = 'editor3-template-used';

export default function TemplatePanel({ getFigcraft, onMessage }: { getFigcraft: () => Figcraft | null; onMessage: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [used, setUsed] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const q = useDebounced(query, 150);
  const shown = useMemo(() => filterDesigns(designs, q), [q]);

  // 지금 쓰는 디자인은 저장해 둔 값에서 읽는다 (화면을 새로 열어도 표시가 남는다)
  useEffect(() => {
    setUsed(window.localStorage.getItem(USED_KEY));
  }, []);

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
      await fitPageWidth(fc, true).catch(() => null); // 새 디자인은 맨 위부터 보이게
      window.localStorage.setItem(USED_KEY, id);
      setUsed(id);
      onMessage(r.failures ? `'${name}' 디자인으로 바꿨어요. 일부는 빠졌어요 (${r.failures}곳)` : `'${name}' 디자인으로 바꿨어요`);
    } catch (e) {
      onMessage(`바꾸지 못했어요: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: 'grid', gap: 10, paddingBottom: 56 }}>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="디자인 이름·업종 검색"
        aria-label="디자인 검색"
        data-testid="editor3-template-search"
        className="e3p-input"
      />
      <div aria-label="템플릿 고르기" role="group" className="e3p-tpl-grid">
        {shown.map((d) => {
          const isUsed = used === d.id;
          return (
            <button
              key={d.id}
              type="button"
              disabled={busy}
              onClick={() => pick(d.id, d.name)}
              title={d.desc}
              aria-label={d.name}
              aria-current={isUsed ? 'true' : undefined}
              data-testid="editor3-template-card"
              data-design={d.id}
              className="e3p-tpl-card"
            >
              <span className="e3p-tpl-thumb" style={{ display: 'block' }}>
                <img className="e3p-tpl-img" src={`${DESIGN_IMG}/${d.id}.webp`} alt="" width={960} height={600} loading="lazy" decoding="async" draggable={false} />
              </span>
              {isUsed && <span className="e3p-badge">사용 중</span>}
            </button>
          );
        })}
      </div>
      {shown.length === 0 && <div className="e3p-empty">찾는 디자인이 없어요</div>}
    </div>
  );
}
