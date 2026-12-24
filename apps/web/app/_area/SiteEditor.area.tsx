'use client';

// /my 의 편집 화면 (figcraft). 편집기는 같은 출처의 /figcraft/index.html 을 iframe 으로 띄워 조작한다.
// '공개하기': 편집기가 내보낸 HTML·사진을 이 사용자의 사이트 주소에 공개한다 (/api/figcraft/upload, 창은 PublishDialog).
// '미리보기': 같은 내보내기 결과를 브라우저 안에서만 묶어 큰 창에 보여 준다 (서버에 올리지 않는다).
// 초안이 없고 예전 내용이 있는 사람은 고른 디자인의 템플릿이 학원 정보까지 채워진 채 열린다. 예전 저장 내용은 읽기만 한다.
// 디자인 토큰·공용 클래스: ../editor3/editor3.css (방향 근거: docs/editor3-ui-design.md)
// 화면 표시 testid: docs/editor3-testids.md
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PUBLISH_LOCKED_MESSAGE } from '@/lib/service/publish-lock';
import { getMe, logout, type Me } from '../_api/service.api';
import { PublishDialogAction } from '../_action/PublishDialog.action';
import { designs } from './designs.data';
import '../editor3/editor3.css';
import EditBar from '../editor3/EditBar';
import PartsPanel from '../editor3/PartsPanel';
import PhonePreview from '../editor3/PhonePreview';
import { usePhoneOn } from '../editor3/phone-pref';
import PreviewDialog, { type PreviewMode } from '../editor3/PreviewDialog';
import TemplatePanel from '../editor3/TemplatePanel';
import { applyTemplate, resetPartsSession, setPageFrameId } from '../editor3/parts-io';
import { forgetHistory } from '../editor3/one-step';
import { publishFigcraft } from '../editor3/publish';
import { sampleHelper } from '../editor3/sample-fix';
import { loadStart, usedKey } from '../editor3/start-info';
import { useDraftSave } from '../editor3/useDraftSave';
import { fitPageWidth, viewTop } from '../editor3/fit';

type Figcraft = { execute(cmd: string, params?: unknown): Promise<any>; request(method: string, params?: unknown): Promise<any> };
type FrameWindow = Window & { figcraft?: Figcraft };

const FRAME_SRC = '/figcraft/index.html?simple&control';
// 편집 화면을 늦어도 보이는 때 (맞춤이 안 끝나거나 실패해도): 편집기가 뜬 뒤 / 편집기가 끝내 안 뜰 때
const SHOW_AFTER_READY_MS = 5000;
const SHOW_AFTER_OPEN_MS = 15000;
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

// publishLocked: 공개 잠금 (lib/service/publish-lock.ts). 잠겨 있으면 공개 창을 열지 않고 안내를 보인다.
export function SiteEditorArea({ publishLocked }: { publishLocked: boolean }) {
  const router = useRouter();
  const frameRef = useRef<HTMLIFrameElement>(null);
  // 앞서 열었던 편집 화면(다른 계정일 수 있다)에서 기억한 것을 비운다
  useState(resetPartsSession);
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);
  // 편집 화면을 보일 때인지 (첫 폭 맞춤이 끝난 뒤)
  const [shown, setShown] = useState(false);
  const [slug, setSlug] = useState('');
  const [dialog, setDialog] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  // 지금 쓰는 디자인 (계정별로 브라우저에 기억)
  const [used, setUsed] = useState<string | null>(null);
  // 옆 패널(템플릿·부품)의 상태 글과 고르고 있는 탭
  const [panelNote, setPanelNote] = useState('');
  const [tab, setTab] = useState<'template' | 'parts'>('template');
  // 옆 휴대폰 화면(PhonePreview)을 켜 둘지. 처음 값은 끔이고 단추 줄에서 켜고 끈다.
  const [phoneOn, setPhoneOn] = usePhoneOn();
  // 미리보기 창 (창 안에서 컴퓨터·휴대폰을 고른다).
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('computer');

  const rememberUsed = (id: string) => {
    setUsed(id);
    loadStart()
      .then((st) => window.localStorage.setItem(usedKey(st.userId), id))
      .catch(() => {});
  };

  // 초안이 없을 때: 예전 내용이 있으면 고른 디자인(못 찾으면 기본)을 학원 정보로 채워 깐다
  const seed = async () => {
    const fc = getFigcraft();
    if (!fc) throw new Error('편집기가 아직 준비되지 않았어요');
    const st = await loadStart();
    if (!st.fill) return;
    const design = designs.find((d) => d.id === st.design) ?? designs[0];
    setPanelNote('내 학원 정보로 시작 화면을 만드는 중이에요…');
    await applyTemplate(fc, design.id);
    // 자동으로 채운 것은 되돌리기 목록에 남기지 않는다 (못 해도 화면은 그대로 쓴다)
    await forgetHistory(fc).then(setPageFrameId).catch((e) => console.error('[editor3] 되돌리기 목록 비우기 실패', e));
    await fitPageWidth(fc, true).catch(() => null); // 처음 화면은 맨 위부터
    setShown(true); // 채운 화면은 여기서 이미 맞췄다
    rememberUsed(design.id);
    setPanelNote(`'${design.name}' 디자인에 내 학원 정보를 넣었어요. 글과 사진은 눌러서 고치세요.`);
    return true;
  };

  // 편집 내용 자동 저장 (계정별 초안). 다시 열면 같은 내용으로 복원한다.
  const draft = useDraftSave({ getFigcraft: () => getFigcraft(), ready, slug, setSlug, seed });

  // 로그인 확인 (로그인 안 했으면 로그인 화면으로)
  useEffect(() => {
    getMe().then((r) => {
      if (!r.ok) return;
      if (!r.data.user) return router.replace('/login');
      setMe(r.data);
      const id = r.data.user.id;
      setUsed((u) => u ?? window.localStorage.getItem(usedKey(id)));
    });
  }, [router]);

  // '예전 편집 화면'·'내 학원 관리'에서 '새 편집 화면에서 공개하기'로 온 경우 공개 창을 바로 연다
  useEffect(() => {
    if (!me || !draft.restored) return;
    if (new URLSearchParams(window.location.search).get('publish') !== '1') return;
    // 주소 끝의 표시는 한 번만 쓴다
    const timer = window.setTimeout(() => {
      window.history.replaceState(null, '', '/my');
      if (!publishLocked) setDialog(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [me, draft.restored, publishLocked]);

  // 더보기 메뉴는 바깥을 누르거나 Esc, 편집 화면(iframe)을 누르면 닫는다
  useEffect(() => {
    if (!moreOpen) return;
    const down = (e: Event) => {
      if (!(e.target as HTMLElement | null)?.closest?.('.e3-more')) setMoreOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setMoreOpen(false);
    const blur = () => setMoreOpen(false);
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    window.addEventListener('blur', blur);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key);
      window.removeEventListener('blur', blur);
    };
  }, [moreOpen]);

  const getFigcraft = (): Figcraft | null => (frameRef.current?.contentWindow as FrameWindow | null)?.figcraft ?? null;
  // 예시 학원 정보가 남아 공개가 거절됐을 때 고칠 곳을 찾아 준다 (공개 창)
  // eslint-disable-next-line react-hooks/refs -- 그릴 때가 아니라 창에서 누를 때만 편집기를 읽는다
  const [fixer] = useState(() => sampleHelper(() => getFigcraft()));

  // 가로 맞춤 확대: 틀이 편집 영역 폭에 맞게 보이도록. 템플릿·부품 바꾼 뒤와 창 크기가 바뀐 때, 편집기가 뜬 뒤, 이전 내용을 연 뒤에만 한다
  // (사용자가 직접 확대·축소한 것은 덮어쓰지 않는다).
  const fitTimer = useRef(0);
  // 휴대폰 칸을 켜고 끌 때 화면 맨 위에 있던 자리 (다음 맞춤 한 번에만 쓴다)
  const keepTop = useRef<number | null>(null);
  const refit = (delay = 0) => {
    window.clearTimeout(fitTimer.current);
    fitTimer.current = window.setTimeout(() => {
      const fc = getFigcraft();
      const top = keepTop.current ?? undefined;
      keepTop.current = null;
      if (fc) fitPageWidth(fc, false, top).catch(() => {});
    }, delay);
  };
  // 편집 영역 폭이 바뀌면 아래 ResizeObserver 가 다시 맞춘다. 편집기는 다시 띄우지 않는다.
  const togglePhone = async (on: boolean) => {
    const view = await getFigcraft()?.execute('view.get').catch(() => null);
    if (view?.vw > 0 && view.zoom > 0) keepTop.current ??= viewTop(view);
    setPhoneOn(on);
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
    }, 50);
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

  // 여는 동안(빈 문서 → 복원 → 폭 맞춤)의 크기 변화가 보이지 않게, 첫 맞춤이 끝날 때까지 편집 화면을 비워 둔다 (위의 shown).
  // 복원(이나 시작 화면 채우기)이 끝나면 기다리지 않고 바로 맞춘 뒤 보인다. 맞추지 못해도 보인다.
  useEffect(() => {
    if (shown || !ready || draft.status === 'restoring') return;
    const fc = getFigcraft();
    void (fc ? fitPageWidth(fc) : Promise.resolve(null)).catch(() => null).then(() => setShown(true));
  }, [shown, ready, draft.status]);
  useEffect(() => {
    if (shown) return;
    const timer = window.setTimeout(() => setShown(true), ready ? SHOW_AFTER_READY_MS : SHOW_AFTER_OPEN_MS);
    return () => window.clearTimeout(timer);
  }, [shown, ready]);

  // 이전 내용 복원이 끝나면 맞춘다 (복원 중에 연 문서의 틀 자리가 바뀐다)
  const prevDraftStatus = useRef(draft.status);
  useEffect(() => {
    if (prevDraftStatus.current === 'restoring' && draft.status !== 'restoring') refit(400);
    prevDraftStatus.current = draft.status;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.status]);

  // 다른 화면으로 가기 전에 편집 내용을 저장한다
  async function leave(go: () => void | Promise<void>) {
    setMoreOpen(false);
    const saved = await draft.flush();
    if (!saved && !window.confirm('지금 내용을 저장하지 못했어요. 그래도 나갈까요? 방금 고친 내용이 사라질 수 있어요.')) return;
    await go();
  }

  function openPublish() {
    if (publishLocked) return;
    void draft.flush();
    setDialog(true);
  }

  function pickTemplate() {
    setTab('template');
    // 목록 첫 카드로 눈을 보낸다 (포커스만 옮기고 아무것도 누르지 않는다)
    window.setTimeout(() => document.querySelector<HTMLButtonElement>('[aria-label="템플릿 고르기"] button')?.focus(), 0);
  }

  // 빈 문서(처음 들어옴)일 때만 안내를 보인다. 템플릿을 고르거나 저장된 내용이 복원되면 사라진다.
  const showEmpty = draft.status === 'idle' && !draft.restoreFailed && !panelNote;
  const st = statusView(draft.status, draft.savedAt, draft.message, draft.restoreFailed);
  const siteUrl = me?.site.url ?? null;

  return (
    <div className="e3-root">
      <header className="e3-topbar">
        <span className="e3-brand">
          <img src="/webay-symbol.png" alt="" width={22} height={22} />
          편집
        </span>
        <span className="e3-topbar-sep" aria-hidden="true" />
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
        <button type="button" onClick={openPublish} disabled={publishLocked || !ready || !me || !draft.restored} className="e3-btn e3-btn--primary" data-testid="editor3-upload" aria-describedby={publishLocked ? 'e3-publish-locked' : undefined}>
          공개하기
        </button>
        <div className="e3-more">
          <button type="button" className="e3-btn e3-btn--outline" aria-haspopup="true" aria-expanded={moreOpen} onClick={() => setMoreOpen((o) => !o)} data-testid="my-more">
            더보기
          </button>
          {moreOpen && (
            <div className="e3-menu">
              <button type="button" className="e3-menu-item" data-testid="my-manage" onClick={() => leave(() => router.push('/my/manage'))}>
                내 학원 관리
              </button>
              {siteUrl ? (
                <a className="e3-menu-item" data-testid="my-url" href={siteUrl} target="_blank" rel="noopener noreferrer" onClick={() => setMoreOpen(false)}>
                  내 주소 보기
                  <small>{siteUrl.replace(/^https?:\/\//, '')}</small>
                </a>
              ) : (
                <span className="e3-menu-item" data-testid="my-url" aria-disabled="true">
                  내 주소 보기
                  <small>아직 공개 전이에요</small>
                </span>
              )}
              <button type="button" className="e3-menu-item" data-testid="my-classic" onClick={() => leave(() => router.push('/my/classic'))}>
                예전 편집 화면
              </button>
              <button
                type="button"
                className="e3-menu-item"
                data-testid="my-logout"
                onClick={() =>
                  leave(async () => {
                    await logout();
                    router.push('/login');
                  })
                }
              >
                로그아웃
              </button>
            </div>
          )}
        </div>
      </header>
      {publishLocked && (
        <p id="e3-publish-locked" className="e3-notice" data-testid="publish-locked-notice">
          {PUBLISH_LOCKED_MESSAGE}
        </p>
      )}
      <div className="e3-body">
        {/* 초안을 불러오고 시작 화면을 채우는 동안에는 템플릿·부품을 누를 수 없다 */}
        <aside className="e3-side" inert={draft.status === 'restoring'}>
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
              <TemplatePanel getFigcraft={getFigcraft} onMessage={onPanelMessage} used={used} onUsed={rememberUsed} />
            ) : (
              <PartsPanel getFigcraft={getFigcraft} getFrame={() => frameRef.current} onMessage={onPanelMessage} />
            )}
          </div>
          <div role="status" aria-live="polite" data-testid="panel-note" className="e3-side-note">
            <span data-testid="editor3-panel-note">{panelNote}</span>
          </div>
        </aside>
        <div className="e3-workspace">
          <div className="e3-stage">
            <div className="e3-editcol">
              {/* 단추 줄의 알림은 화면을 다시 맞추지 않는다 (보던 자리를 지킨다) */}
              <EditBar getFigcraft={getFigcraft} ready={ready && draft.restored} onMessage={setPanelNote} onFit={() => refit(0)} phoneOn={phoneOn} onPhone={togglePhone} />
              <iframe ref={frameRef} src={FRAME_SRC} title="figcraft 편집기" className="e3-canvas" data-testid="editor3-canvas" style={shown ? undefined : { opacity: 0 }} />
              {!shown && <p className="e3-canvas-wait">편집 화면을 준비하는 중이에요…</p>}
            </div>
            {/* 끄면 통째로 내린다: 다시 그리는 되풀이도 멈추고, 켜면 지금 내용으로 바로 그린다 */}
            {phoneOn && <PhonePreview getFigcraft={getFigcraft} ready={ready} />}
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
      {dialog && me && (
        <div className="studio-site" style={{ display: 'contents' }}>
          <PublishDialogAction
            existingSlug={me.site.slug}
            initialSlug={slug}
            onSlugChange={setSlug}
            publishWith={(target, onProgress) => publishFigcraft(getFigcraft(), target, onProgress)}
            sampleHelper={fixer}
            onClose={() => setDialog(false)}
            onPublished={(newSlug, url) => setMe((m) => (m ? { ...m, site: { slug: newSlug, url, publishedAt: new Date().toISOString() } } : m))}
          />
        </div>
      )}
    </div>
  );
}
