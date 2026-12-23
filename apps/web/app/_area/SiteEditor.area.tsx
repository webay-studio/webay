'use client';

// figcraft 편집 화면 (로그인 사용자용). 편집기는 같은 출처의 /figcraft/index.html 을 iframe 으로 띄워 조작한다.
// '올리기': 편집기가 내보낸 HTML·사진을 이 사용자의 사이트 주소에 공개한다 (/api/figcraft/upload).
// '미리보기': 같은 내보내기 결과를 브라우저 안에서만 묶어 큰 창에 보여 준다 (서버에 올리지 않는다).
// 디자인 토큰·공용 클래스: ./editor3.css (방향 근거: docs/editor3-ui-design.md)
// 화면 표시 testid: docs/editor3-testids.md
import { useEffect, useRef, useState } from 'react';
import '../editor3/editor3.css';
import PartsPanel from '../editor3/PartsPanel';
import PhonePreview from '../editor3/PhonePreview';
import PreviewDialog, { type PreviewMode } from '../editor3/PreviewDialog';
import TemplatePanel from '../editor3/TemplatePanel';
import { batchAssets, type Asset } from '../editor3/batch';
import { useDraftSave } from '../editor3/useDraftSave';
import { fitPageWidth } from '../editor3/fit';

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
// 주소 꼬리 힌트 (서버 기본 루트 도메인과 같은 값)
const SITE_SUFFIX = '.webay.art';

function Icon() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/** 저장 상태 글과 점의 색 (화면용). 불러오기 실패는 '저장 실패'가 아니라 따로 보여 준다. */
function statusView(status: string, savedAt: string, message: string, restoreFailed: boolean): { text: string; tone: 'ok' | 'error' | 'busy' | 'muted' } {
  if (restoreFailed) return { text: '이전 내용을 불러오지 못했어요', tone: 'error' };
  switch (status) {
    case 'restoring':
      return { text: '불러오는 중', tone: 'busy' };
    case 'saving':
      return { text: '저장 중…', tone: 'busy' };
    case 'saved':
      return { text: savedAt ? `저장됨 · ${savedAt}` : '저장됨', tone: 'ok' };
    case 'error':
      return { text: `저장 실패${message ? ` ${message}` : ''}`, tone: 'error' };
    default:
      return { text: '', tone: 'muted' };
  }
}

export function SiteEditorArea() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [slug, setSlug] = useState('');
  const [note, setNote] = useState('');
  const [url, setUrl] = useState('');
  // 옆 패널(템플릿·부품)의 상태 글과 고르고 있는 탭
  const [panelNote, setPanelNote] = useState('');
  const [tab, setTab] = useState<'template' | 'parts'>('template');
  // 미리보기 창 (창 안에서 컴퓨터·휴대폰을 고른다). 옆 휴대폰 화면은 늘 떠 있다 (PhonePreview).
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('computer');
  // 편집 내용 자동 저장 (계정별 초안). 다시 열면 같은 내용으로 복원한다.
  const draft = useDraftSave({ getFigcraft: () => getFigcraft(), ready, slug, setSlug });

  const getFigcraft = (): Figcraft | null => (frameRef.current?.contentWindow as FrameWindow | null)?.figcraft ?? null;

  // 가로 맞춤 확대: 틀이 편집 영역 폭에 맞게 보이도록. 템플릿·부품 바꾼 뒤와 창 크기가 바뀐 때, 편집기가 뜬 뒤, 이전 내용을 연 뒤에만 한다
  // (사용자가 직접 확대·축소한 것은 덮어쓰지 않는다).
  const fitTimer = useRef(0);
  const refit = (delay = 0) => {
    window.clearTimeout(fitTimer.current);
    fitTimer.current = window.setTimeout(() => {
      const fc = getFigcraft();
      if (fc) fitPageWidth(fc).catch(() => {});
    }, delay);
  };
  // 패널이 알린 상태가 바뀔 때마다 (바꾸는 중 → 바꿨어요) 맞춘다. 마지막 것이 바뀐 뒤의 맞춤이다.
  const onPanelMessage = (m: string) => {
    setPanelNote(m);
    refit(400);
  };

  // 편집기가 뜰 때까지 기다린다 (window.figcraft 가 생기면 준비 완료)
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (getFigcraft()) {
        setReady(true);
        window.clearInterval(timer);
      }
    }, 500);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(fitTimer.current);
    };
  }, []);

  // 편집기가 뜨면 한 번 맞춘다 (페이지 틀이 그려진 뒤에 읽도록 잠깐 기다린다)
  useEffect(() => {
    if (ready) refit(600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // 창 크기(편집 영역 폭)가 바뀌면 다시 맞춘다
  useEffect(() => {
    const el = frameRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => refit(150));
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 이전 내용 복원이 끝나면 맞춘다 (복원 중에 연 문서의 틀 자리가 바뀐다)
  const prevDraftStatus = useRef(draft.status);
  useEffect(() => {
    if (prevDraftStatus.current === 'restoring' && draft.status !== 'restoring') refit(400);
    prevDraftStatus.current = draft.status;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.status]);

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

  function pickTemplate() {
    setTab('template');
    // 목록 첫 카드로 눈을 보낸다 (포커스만 옮기고 아무것도 누르지 않는다)
    window.setTimeout(() => document.querySelector<HTMLButtonElement>('[aria-label="템플릿 고르기"] button')?.focus(), 0);
  }

  // 빈 문서(처음 들어옴)일 때만 안내를 보인다. 템플릿을 고르거나 저장된 내용이 복원되면 사라진다.
  const showEmpty = draft.status === 'idle' && !draft.restoreFailed && !panelNote;
  const st = statusView(draft.status, draft.savedAt, draft.message, draft.restoreFailed);

  return (
    <div className="e3-root">
      <header className="e3-topbar">
        <span className="e3-brand">
          <img src="/webay-symbol.png" alt="" width={22} height={22} />
          편집
        </span>
        <span className="e3-topbar-sep" aria-hidden="true" />
        <label className="e3-site">
          <span className="e3-site-label">내 홈페이지 주소</span>
          <span className="e3-site-field">
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="주소 이름"
              aria-label="주소 이름"
              data-testid="editor3-slug"
              className="e3-input e3-input--site"
            />
            <span className="e3-site-suffix" aria-hidden="true">
              {SITE_SUFFIX}
            </span>
          </span>
        </label>
        <span role="status" data-testid="editor3-draft-status" className="e3-status" title={draft.message}>
          <span className="e3-dot" data-tone={st.tone} aria-hidden="true" />
          {st.text}
          {draft.restoreFailed && (
            <button type="button" className="e3-btn e3-btn--ghost e3-retry" onClick={draft.retryRestore}>
              다시 시도
            </button>
          )}
        </span>
        <span className="e3-topbar-spacer" />
        <button
          type="button"
          onClick={() => {
            setPreviewMode('computer');
            setPreviewOpen(true);
          }}
          disabled={!ready}
          className="e3-btn e3-btn--outline e3-btn--icon-text"
          aria-label="미리보기"
          title="올리지 않고 미리 보기"
        >
          <Icon />
          <span className="e3-label">미리보기</span>
        </button>
        <button type="button" onClick={upload} disabled={!ready || busy} className="e3-btn e3-btn--primary" data-testid="editor3-upload">
          {busy ? '올리는 중…' : '올리기'}
        </button>
        {(note || url) && (
          <div role="status" className="e3-toast">
            {note && <span>{note}</span>}
            {url && (
              <a href={url} target="_blank" rel="noreferrer" className="e3-link">
                {url}
              </a>
            )}
            <button
              type="button"
              className="e3-toast-close"
              aria-label="알림 닫기"
              onClick={() => {
                setNote('');
                setUrl('');
              }}
            >
              ×
            </button>
          </div>
        )}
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
            {tab === 'template' && showEmpty && (
              <p className="e3-hint" data-testid="start-hint">
                <strong>템플릿을 고르세요.</strong>
                디자인을 누르면 페이지가 그 디자인으로 바뀌어요. 부품 탭에서 섹션을 따로 넣을 수도 있어요.
              </p>
            )}
            {tab === 'template' ? (
              <TemplatePanel getFigcraft={getFigcraft} onMessage={onPanelMessage} />
            ) : (
              <PartsPanel getFigcraft={getFigcraft} getFrame={() => frameRef.current} onMessage={onPanelMessage} />
            )}
          </div>
          <div role="status" aria-live="polite" data-testid="panel-note" className="e3-side-note">
            <span data-testid="editor3-panel-note">{panelNote}</span>
          </div>
        </aside>
        <div className="e3-workspace">
          {/* EditBar 자리(편집 영역 바로 위 한 줄): <EditBar getFigcraft={getFigcraft} ready={ready} onMessage={onPanelMessage} onFit={() => refit(0)} /> */}
          <div className="e3-stage">
            <iframe ref={frameRef} src={FRAME_SRC} title="figcraft 편집기" className="e3-canvas" data-testid="editor3-canvas" />
            <PhonePreview getFigcraft={getFigcraft} ready={ready} />
            {showEmpty && (
              // 안내 자체는 클릭을 막지 않는다 (카드의 글은 통과, 단추만 누를 수 있다)
              <div className="e3-empty" data-testid="editor3-empty">
                <div className="e3-empty-card">
                  <p className="e3-empty-title">템플릿을 골라 시작하세요</p>
                  <p className="e3-empty-body">왼쪽 템플릿 탭에서 디자인을 고르면 이 자리가 그 디자인으로 바뀌어요.</p>
                  <button type="button" className="e3-btn e3-btn--outline" onClick={pickTemplate}>
                    템플릿 고르러 가기
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      {previewOpen && <PreviewDialog getFigcraft={getFigcraft} mode={previewMode} onMode={setPreviewMode} onClose={() => setPreviewOpen(false)} />}
    </div>
  );
}
