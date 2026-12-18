'use client';

// figcraft 편집 화면 (로그인 사용자용). 편집기는 같은 출처의 /figcraft/index.html 을 iframe 으로 띄워 조작한다.
// '올리기': 편집기가 내보낸 HTML·사진을 이 사용자의 사이트 주소에 공개한다 (/api/figcraft/upload).
import { useEffect, useRef, useState } from 'react';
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

  return (
    <div className="flex h-screen flex-col bg-neutral-100 text-neutral-900">
      <header className="flex flex-wrap items-center gap-3 border-b border-neutral-300 bg-white px-4 py-2">
        <strong className="text-sm">편집 화면</strong>
        <input
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          placeholder="주소 이름 (처음 올릴 때만)"
          aria-label="주소 이름"
          className="w-56 rounded border border-neutral-300 px-2 py-1 text-sm"
        />
        <button
          type="button"
          onClick={upload}
          disabled={!ready || busy}
          className="rounded bg-neutral-900 px-4 py-1.5 text-sm text-white disabled:opacity-40"
        >
          {busy ? '올리는 중…' : '올리기'}
        </button>
        <span role="status" aria-live="polite" className="text-sm text-neutral-600" title={draft.message}>
          {DRAFT_LABEL[draft.status]}
          {draft.status === 'saved' && draft.savedAt ? ` (${draft.savedAt})` : ''}
          {draft.status === 'error' && draft.message ? ` ${draft.message}` : ''}
        </span>
        {note && <span role="status" className="text-sm text-neutral-600">{note}</span>}
        {url && (
          <a href={url} target="_blank" rel="noreferrer" className="text-sm font-medium text-blue-700 underline">
            {url}
          </a>
        )}
      </header>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div className="flex h-40 shrink-0 flex-col overflow-hidden border-b border-neutral-300 bg-white md:h-auto md:min-h-0 md:w-60 md:border-b-0 md:border-r">
          <div role="tablist" aria-label="옆 패널" className="flex shrink-0 border-b border-neutral-200 text-sm">
            {(
              [
                ['template', '템플릿'],
                ['parts', '부품'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`flex-1 px-3 py-2 ${tab === key ? 'border-b-2 border-neutral-900 font-semibold' : 'text-neutral-500'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {tab === 'template' ? (
              <TemplatePanel getFigcraft={getFigcraft} onMessage={setPanelNote} />
            ) : (
              <PartsPanel getFigcraft={getFigcraft} getFrame={() => frameRef.current} onMessage={setPanelNote} />
            )}
          </div>
          <div role="status" aria-live="polite" data-testid="panel-note" className="min-h-7 shrink-0 border-t border-neutral-200 px-3 py-1.5 text-xs text-neutral-600">
            {panelNote}
          </div>
        </div>
        <iframe ref={frameRef} src={FRAME_SRC} title="figcraft 편집기" className="min-h-0 w-full flex-1 border-0 bg-white" />
      </div>
    </div>
  );
}
