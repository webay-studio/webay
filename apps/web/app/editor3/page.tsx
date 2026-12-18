'use client';

// figcraft 편집 화면 (로그인 사용자용). 편집기는 같은 출처의 /figcraft/index.html 을 iframe 으로 띄워 조작한다.
// '올리기': 편집기가 내보낸 HTML·사진을 이 사용자의 사이트 주소에 공개한다 (/api/figcraft/upload).
// 디자인 토큰·공용 클래스: ./editor3.css (방향 근거: docs/editor3-ui-design.md)
import { useEffect, useRef, useState } from 'react';
import './editor3.css';
import PartsPanel from './PartsPanel';
import TemplatePanel from './TemplatePanel';
import { batchAssets, type Asset } from './batch';
import { useDraftSave, type DraftStatus } from './useDraftSave';

type Figcraft = { execute(cmd: string, params?: unknown): Promise<any>; request(method: string, params?: unknown): Promise<any> };
type FrameWindow = Window & { figcraft?: Figcraft };

async function post(body: Record<string, unknown>): Promise<any> {
  const res = await fetch('/api/figcraft/upload', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? '올리지 못했어요. 잠시 뒤 다시 해 주세요.');
  return json;
}

const FRAME_SRC = '/figcraft/index.html?simple&control';
const DRAFT_LABEL: Record<DraftStatus, string> = {
  restoring: '불러오는 중',
  idle: '',
  saving: '저장 중',
  saved: '저장됨',
  error: '저장 실패',
};
const DRAFT_TONE: Record<DraftStatus, 'ok' | 'error' | 'muted'> = {
  restoring: 'muted',
  idle: 'muted',
  saving: 'muted',
  saved: 'ok',
  error: 'error',
};

export default function Editor3Page() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [slug, setSlug] = useState('');
  const [note, setNote] = useState('');
  const [url, setUrl] = useState('');
  // 옆 패널(템플릿·부품)의 상태 글과 고르고 있는 탭
  const [panelNote, setPanelNote] = useState('');
  const [tab, setTab] = useState<'template' | 'parts'>('template');
  // 편집 내용 자동 저장 (계정별 초안). 다시 열면 같은 내용으로 복원한다.
  const draft = useDraftSave({ getFigcraft: () => getFigcraft(), ready, slug, setSlug });

  const getFigcraft = (): Figcraft | null => (frameRef.current?.contentWindow as FrameWindow | null)?.figcraft ?? null;

  // 편집기가 뜰 때까지 기다린다 (window.figcraft 가 생기면 준비 완료)
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (getFigcraft()) {
        setReady(true);
        window.clearInterval(timer);
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, []);

  async function upload() {
    const fc = getFigcraft();
    if (!fc) {
      setNote('편집 화면이 아직 준비되지 않았어요. 잠시 뒤 다시 눌러 주세요.');
      return;
    }
    setBusy(true);
    setNote('페이지를 만드는 중이에요…');
    setUrl('');
    try {
      const out = (await fc.execute('file.exportSiteHtml')) as { html: string; assets: Asset[] };
      const uploadId = crypto.randomUUID();
      const batches = batchAssets(out.assets ?? []);
      for (let i = 0; i < batches.length; i++) {
        setNote(`사진을 올리는 중이에요 (${i + 1}/${batches.length})`);
        await post({ step: 'assets', uploadId, assets: batches[i] });
      }
      setNote('주소에 올리는 중이에요…');
      const r = await post({ step: 'finish', uploadId, html: out.html, slug: slug.trim() || undefined });
      setUrl(r.url);
      setNote('올렸어요. 아래 주소에서 볼 수 있어요.');
    } catch (e) {
      // 원인을 콘솔에 남긴다 (화면 문장은 일반 문장일 수 있다)
      console.error('[editor3] 올리기 실패', e);
      setNote(e instanceof Error ? e.message : '올리지 못했어요. 잠시 뒤 다시 해 주세요.');
    } finally {
      setBusy(false);
    }
  }

  const statusText = `${DRAFT_LABEL[draft.status]}${draft.status === 'saved' && draft.savedAt ? ` (${draft.savedAt})` : ''}${
    draft.status === 'error' && draft.message ? ` ${draft.message}` : ''
  }`;

  return (
    <div className="e3-root">
      <header className="e3-topbar">
        <span className="e3-brand">
          <img src="/webay-symbol.png" alt="" width={22} height={22} />
          편집
        </span>
        <span className="e3-topbar-sep" aria-hidden="true" />
        <input
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          placeholder="주소 이름 (처음 올릴 때만)"
          aria-label="주소 이름"
          className="e3-input e3-input--site"
        />
        <span role="status" aria-live="polite" className="e3-status" data-tone={DRAFT_TONE[draft.status]} title={draft.message}>
          {statusText}
        </span>
        <span className="e3-topbar-spacer" />
        {note && (
          <span role="status" className="e3-status">
            {note}
          </span>
        )}
        {url && (
          <a href={url} target="_blank" rel="noreferrer" className="e3-link">
            {url}
          </a>
        )}
        <button type="button" onClick={upload} disabled={!ready || busy} className="e3-btn e3-btn--primary">
          {busy ? '올리는 중…' : '올리기'}
        </button>
      </header>
      <div className="e3-body">
        <aside className="e3-side">
          <div role="tablist" aria-label="옆 패널" className="e3-tabs">
            {(
              [
                ['template', '템플릿'],
                ['parts', '부품'],
              ] as const
            ).map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className="e3-tab">
                {label}
              </button>
            ))}
          </div>
          <div className="e3-side-body">
            {tab === 'template' && !panelNote && (
              <p className="e3-hint" data-testid="start-hint">
                <strong>템플릿을 고르세요.</strong>
                디자인을 누르면 페이지가 그 디자인으로 바뀌어요. 부품 탭에서 섹션을 따로 넣을 수도 있어요.
              </p>
            )}
            {tab === 'template' ? (
              <TemplatePanel getFigcraft={getFigcraft} onMessage={setPanelNote} />
            ) : (
              <PartsPanel getFigcraft={getFigcraft} getFrame={() => frameRef.current} onMessage={setPanelNote} />
            )}
          </div>
          <div role="status" aria-live="polite" data-testid="panel-note" className="e3-side-note">
            {panelNote}
          </div>
        </aside>
        <iframe ref={frameRef} src={FRAME_SRC} title="figcraft 편집기" className="e3-canvas" />
      </div>
    </div>
  );
}
