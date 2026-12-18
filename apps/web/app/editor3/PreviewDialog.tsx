'use client';

// 미리보기 창: 편집 내용을 서버에 올리지 않고 브라우저 안에서만 묶어 큰 창에 보여 준다.
// 내보내기(file.exportSiteHtml) → 사진을 blob 주소로 바꿈 → iframe(srcDoc, 스크립트 없음). 닫으면 blob 주소를 버린다.
import { useEffect, useState } from 'react';
import { assetMime, bindAssetUrls, type PreviewAsset } from './preview';

export type PreviewMode = 'computer' | 'phone';
export const PHONE_WIDTH = 390;

type Fc = { execute(cmd: string, params?: unknown): Promise<any> };

export default function PreviewDialog({
  getFigcraft,
  mode,
  onMode,
  onClose,
}: {
  getFigcraft: () => Fc | null;
  mode: PreviewMode;
  onMode: (m: PreviewMode) => void;
  onClose: () => void;
}) {
  const [srcDoc, setSrcDoc] = useState<string | null>(null);
  const [error, setError] = useState('');

  // 열 때 한 번 만든다. 닫히면(언마운트) blob 주소를 모두 버린다.
  useEffect(() => {
    let alive = true;
    const made: string[] = [];
    (async () => {
      const fc = getFigcraft();
      if (!fc) {
        setError('편집 화면이 아직 준비되지 않았어요');
        return;
      }
      try {
        const out = (await fc.execute('file.exportSiteHtml')) as { html: string; assets?: PreviewAsset[] };
        const list = out.assets ?? [];
        const blobs = new Map<string, string>();
        for (const a of list) {
          const type = assetMime(a.path);
          if (!type) continue;
          const bytes = Uint8Array.from(atob(a.data), (c) => c.charCodeAt(0));
          const url = URL.createObjectURL(new Blob([bytes], { type }));
          made.push(url);
          blobs.set(a.path, url);
        }
        const html = bindAssetUrls(out.html, list, (a) => blobs.get(a.path) ?? a.path);
        if (alive) setSrcDoc(html);
      } catch (e) {
        if (alive) setError(e instanceof Error ? `미리보기를 만들지 못했어요: ${e.message}` : '미리보기를 만들지 못했어요');
      }
    })();
    return () => {
      alive = false;
      for (const u of made) URL.revokeObjectURL(u);
    };
    // 창을 열 때 한 번만 만든다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Esc 로 닫는다
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="e3-modal-backdrop" data-testid="editor3-preview">
      <div role="dialog" aria-modal="true" aria-label="미리보기" className="e3-modal">
        <div className="e3-modal-bar">
          <span className="e3-modal-title">
            미리보기 <small>올리지 않은 임시 화면이에요</small>
          </span>
          <div className="e3-segment" role="group" aria-label="미리보기 크기">
            <button type="button" className="e3-btn" aria-pressed={mode === 'computer'} onClick={() => onMode('computer')}>
              컴퓨터
            </button>
            <button type="button" className="e3-btn" aria-pressed={mode === 'phone'} onClick={() => onMode('phone')}>
              휴대폰
            </button>
          </div>
          <button type="button" className="e3-btn e3-btn--outline" onClick={onClose} autoFocus>
            닫기 <kbd className="e3-kbd">Esc</kbd>
          </button>
        </div>
        <div className="e3-modal-stage">
          {srcDoc === null ? (
            <p className="e3-modal-wait" role="status">
              {error || '미리보기를 만드는 중이에요…'}
            </p>
          ) : (
            <iframe
              title="미리보기 화면"
              srcDoc={srcDoc}
              /* 스크립트는 막고(allow-scripts 없음), 같은 출처만 허용한다. 빈 sandbox 면 blob 사진을 못 읽는다. */
              sandbox="allow-same-origin"
              className="e3-preview-frame"
              data-mode={mode}
              style={mode === 'phone' ? { width: PHONE_WIDTH } : undefined}
            />
          )}
        </div>
      </div>
    </div>
  );
}
