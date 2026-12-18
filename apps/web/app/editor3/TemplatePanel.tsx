'use client';

// 템플릿(디자인) 패널: 디자인 그림을 고르면 확인을 한 번 받고, 페이지 전체를 그 디자인의 섹션 조립본으로 바꾼다.
// 디자인 안의 섹션 목록·부품 상세는 여기서 펼치지 않는다 (그건 부품 패널 몫).
import { useState } from 'react';
import { designs } from '../_area/designs.data';
import { applyTemplate, DESIGN_IMG, type Figcraft } from './parts-io';

export default function TemplatePanel({ getFigcraft, onMessage }: { getFigcraft: () => Figcraft | null; onMessage: (m: string) => void }) {
  const [busy, setBusy] = useState(false);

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
    <div aria-label="템플릿 고르기" role="group" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
      {designs.map((d) => (
        <button
          key={d.id}
          type="button"
          disabled={busy}
          onClick={() => pick(d.id, d.name)}
          title={d.desc}
          style={{ display: 'grid', gap: 4, padding: 4, textAlign: 'left', cursor: busy ? 'wait' : 'pointer', borderRadius: 8, background: '#fff', border: '1px solid #ccc' }}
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
          <span style={{ fontSize: 12, fontWeight: 600 }}>{d.name}</span>
        </button>
      ))}
    </div>
  );
}
