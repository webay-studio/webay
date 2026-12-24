'use client';

// /editor3 자동 저장 훅: 편집기 문서를 몇 초마다 이 계정의 초안으로 저장하고, 다시 열면 그대로 복원한다.
// 저장: 바뀌었으면 file.saveAs {data:true} 로 .figcraft 파일(사진 포함)을 받아 조각으로 올린다 → commit → file.markSaved.
// 복원: 초안 기록과 조각을 받아 file.open 으로 연 뒤, 처음 떠 있던 빈 문서는 닫는다. 페이지 틀 id·주소 이름도 되돌린다.
// 복원이 실패하면 자동 저장을 멈춘다 (빈 편집 화면이 초안을 덮어쓰지 않게).
import { useEffect, useRef, useState } from 'react';
import { isDrawing, onBeforeDrawing, whenIdle } from './one-step';
import { getPageFrameId, setPageFrameId } from './parts-io';

type Figcraft = { execute(cmd: string, params?: unknown): Promise<any> };
export type DraftStatus = 'restoring' | 'idle' | 'saving' | 'saved' | 'error';

type DocRow = { index: number; id: number | string; dirty: boolean; active: boolean };
type DraftMeta = { rev: string; count: number; name: string; slug: string | null; pageFrameId: number | string | null; savedAt: string };

// 조각 크기는 서버 DRAFT_PART_CHARS 와 같아야 한다 (4의 배수)
const PART_CHARS = 3_000_000;
// 저장과 저장 사이 최소 간격 (편집이 계속되어도 너무 자주 올리지 않게)
const MIN_GAP_MS = 3000;
const RETRY_GAP_MS = 6000;
const POLL_MS = 1000;
// 복원은 일시적으로 실패할 수 있어 몇 번 다시 해 본다 (편집기 명령이 잠깐 준비 안 된 경우 등)
const RESTORE_TRIES = 3;
const RESTORE_WAIT_MS = 1500;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * 편집기 명령은 Error 가 아니라 {msg} 객체로 거절되기도 한다 (그때 e instanceof Error 는 거짓).
 * 어떤 값이 와도 사람이 읽을 글로 바꾼다.
 */
export function errorText(e: unknown, fallback: string): string {
  if (e instanceof Error && e.message.trim()) return e.message;
  if (typeof e === 'string' && e.trim()) return e.replace(/^Error:\s*/, '');
  if (e && typeof e === 'object') {
    const m = (e as { message?: unknown }).message ?? (e as { msg?: unknown }).msg;
    if (typeof m === 'string' && m.trim()) return m.replace(/^Error:\s*/, '');
  }
  return fallback;
}

async function api(path: string, init?: RequestInit): Promise<Response> {
  return fetch(path, { cache: 'no-store', ...init });
}

async function post(body: Record<string, unknown>): Promise<any> {
  const res = await api('/api/figcraft/draft', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? '저장하지 못했어요.');
  return json;
}

async function listDocs(fc: Figcraft): Promise<DocRow[]> {
  return ((await fc.execute('doc.list')) ?? []) as DocRow[];
}

/** 저장된 초안을 열고, 처음 떠 있던 빈 문서를 닫는다. 초안이 없으면 아무것도 하지 않는다. */
async function restoreDraft(fc: Figcraft, setSlug: (s: string) => void): Promise<DraftMeta | null> {
  // 열기 전까지만 다시 시도할 수 있다 (열고 나서 다시 열면 문서가 두 번 생긴다)
  let opened: DraftMeta | null = null;
  let parts: string[] = [];
  let before = new Set<string>();
  let lastErr: unknown = null;
  for (let i = 0; i < RESTORE_TRIES; i++) {
    try {
      const got = await fetchDraft();
      if (!got) return null;
      opened = got.draft;
      parts = got.parts;
      before = new Set((await listDocs(fc)).map((d) => String(d.id)));
      await fc.execute('file.open', { data: parts.join(''), name: opened.name });
      lastErr = null;
      break;
    } catch (e) {
      lastErr = e;
      opened = null;
      if (i < RESTORE_TRIES - 1) await wait(RESTORE_WAIT_MS * (i + 1));
    }
  }
  if (lastErr !== null || !opened) throw lastErr instanceof Error ? lastErr : new Error(errorText(lastErr, '이전 편집 내용을 열지 못했어요.'));
  const draft = opened;

  // 처음 떠 있던 빈 문서는 닫는다 (복원한 문서만 남긴다). 바뀐 것이 있으면 닫지 않는다.
  try {
    const stale = (await listDocs(fc)).filter((d) => before.has(String(d.id)) && !d.dirty).sort((a, b) => b.index - a.index);
    for (const d of stale) {
      await fc.execute('file.close', { index: d.index }).catch(() => undefined);
    }
  } catch {
    // 빈 문서가 남아도 내용은 맞다. 닫기만 건너뛴다.
  }

  if (draft.slug) setSlug(draft.slug);
  // 복원한 문서에 같은 페이지 틀이 있으면 그 id 를 기억한다 (없으면 PartsPanel 이 새로 만든다)
  const pf = draft.pageFrameId;
  let keep: number | string | null = null;
  if (pf !== null) {
    try {
      await fc.execute('node.get', { id: pf });
      keep = pf;
    } catch {
      keep = null;
    }
  }
  setPageFrameId(keep);
  return draft;
}

/** 서버의 초안 기록과 조각들을 받는다. 초안이 없으면 null. */
async function fetchDraft(): Promise<{ draft: DraftMeta; parts: string[] } | null> {
  const res = await api('/api/figcraft/draft');
  if (!res.ok) throw new Error('이전 편집 내용을 확인하지 못했어요.');
  const { draft } = (await res.json()) as { draft: DraftMeta | null };
  if (!draft) return null;

  const parts: string[] = [];
  for (let i = 0; i < draft.count; i++) {
    const r = await api(`/api/figcraft/draft?part=${i}&rev=${encodeURIComponent(draft.rev)}`);
    if (!r.ok) throw new Error('이전 편집 내용의 일부를 받지 못했어요.');
    parts.push(await r.text());
  }
  return { draft, parts };
}

export function useDraftSave({
  getFigcraft,
  ready,
  slug,
  setSlug,
  seed,
}: {
  getFigcraft: () => Figcraft | null;
  ready: boolean;
  slug: string;
  setSlug: (s: string) => void;
  /** 저장해 둔 초안이 없을 때 시작 화면을 채운다. 끝날 때까지 자동 저장하지 않는다 (반쯤 만든 화면이 초안이 되지 않게). 채웠으면 true. */
  seed?: () => Promise<boolean | void>;
}): {
  status: DraftStatus;
  message: string;
  savedAt: string;
  restoreFailed: boolean;
  /** 초안 복원(과 시작 화면 채우기)이 끝나 저장·공개해도 되는지 */
  restored: boolean;
  retryRestore: () => void;
  /** 지금 고친 것을 바로 저장한다. 저장하지 못했으면 false. */
  flush: () => Promise<boolean>;
} {
  const [status, setStatus] = useState<DraftStatus>('restoring');
  const [message, setMessage] = useState('');
  const [savedAt, setSavedAt] = useState('');
  // 이전 내용을 불러오지 못했는지 (화면에서는 '저장 실패'가 아니라 '불러오지 못했어요' + 다시 시도로 보인다)
  const [restoreFailed, setRestoreFailed] = useState(false);
  const [restored, setRestored] = useState(false);
  const seedRef = useRef(seed);
  useEffect(() => {
    seedRef.current = seed;
  });

  const getRef = useRef(getFigcraft);
  const slugRef = useRef(slug);
  const setSlugRef = useRef(setSlug);
  // 최신 값을 들고 있는다 (아래 효과들보다 먼저 돌아야 한다)
  useEffect(() => {
    getRef.current = getFigcraft;
    slugRef.current = slug;
    setSlugRef.current = setSlug;
  });

  const restoredOk = useRef(false); // 복원이 끝났고 자동 저장해도 되는지
  const busy = useRef(false); // 지금 저장·복원 중
  const pending = useRef(false); // 저장 안 된 바뀐 것이 남아 있다
  const statusRef = useRef<DraftStatus>('restoring');
  const started = useRef(false);
  const lastEnd = useRef(0);
  const slugSaved = useRef<string | null>(null); // 마지막으로 저장한 주소 이름

  const setState = (s: DraftStatus) => {
    statusRef.current = s;
    setStatus(s);
  };

  // 주소 이름을 고치면 다음 저장 때 같이 저장한다
  useEffect(() => {
    if (restoredOk.current && slugSaved.current !== null && slug !== slugSaved.current) pending.current = true;
  }, [slug]);

  async function save(fc: Figcraft, force: boolean) {
    if (busy.current) return;
    if (!force && Date.now() - lastEnd.current < (statusRef.current === 'error' ? RETRY_GAP_MS : MIN_GAP_MS)) return;
    busy.current = true;
    setState('saving');
    const slugAtStart = slugRef.current;
    try {
      // 템플릿을 그려 보이는 중인 화면은 저장하지 않는다 (덜 된 화면이 초안이 되지 않게)
      if (isDrawing(fc)) {
        setState('idle');
        return;
      }
      const out = (await fc.execute('file.saveAs', { data: true })) as { name?: string; data: string };
      const b64 = out.data;
      const rev = crypto.randomUUID();
      const count = Math.max(1, Math.ceil(b64.length / PART_CHARS));
      for (let i = 0; i < count; i++) {
        await post({ step: 'part', rev, index: i, data: b64.slice(i * PART_CHARS, (i + 1) * PART_CHARS) });
      }
      const done = await post({
        step: 'commit',
        rev,
        count,
        name: out.name ?? 'draft.figcraft',
        slug: slugAtStart.trim() || null,
        pageFrameId: getPageFrameId() ?? null,
      });
      slugSaved.current = slugAtStart;
      await fc.execute('file.markSaved', {});
      // 저장하는 동안 주소 이름이 또 바뀌었으면 다음 저장 때 다시 올린다
      pending.current = slugRef.current !== slugAtStart;
      setSavedAt(new Date(done.savedAt ?? Date.now()).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }));
      setMessage('');
      setState('saved');
    } catch (e) {
      setState('error');
      setMessage(errorText(e, '저장하지 못했어요.'));
    } finally {
      busy.current = false;
      lastEnd.current = Date.now();
    }
  }

  // 이전 내용 복원 (처음 한 번, 또는 '다시 시도'). 실패하면 자동 저장을 멈춘다 (빈 화면이 이전 초안을 덮어쓰지 않도록).
  const runRestore = async () => {
    const fc = getRef.current();
    if (!fc || busy.current) return;
    busy.current = true;
    setState('restoring');
    try {
      const draft = await restoreDraft(fc, (s) => setSlugRef.current(s));
      slugSaved.current = draft?.slug ?? slugRef.current;
      // 채운 화면은 '바뀜' 표시가 없어도 한 번 저장한다 (되돌리기 목록을 비우느라 문서를 다시 열기 때문)
      if (!draft && (await seedRef.current?.())) pending.current = true;
      restoredOk.current = true;
      setRestored(true);
      setRestoreFailed(false);
      if (draft) setSavedAt(new Date(draft.savedAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }));
      setMessage(draft ? '이전 편집 내용을 불러왔어요' : '');
      setState(draft ? 'saved' : 'idle');
    } catch (e) {
      setRestoreFailed(true);
      setMessage(`이전 편집 내용을 불러오지 못했어요 (${errorText(e, '알 수 없는 이유')})`);
      setState('error');
    } finally {
      busy.current = false;
      lastEnd.current = Date.now();
    }
  };

  // 편집기가 준비되면 복원하고, 그다음부터 바뀐 것을 저장한다
  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    void runRestore();
  }, [ready]);

  // 바뀐 것이 있으면 저장한다 (편집기의 문서 '바뀜' 표시를 본다)
  useEffect(() => {
    if (!ready) return;
    const tick = async (force = false) => {
      if (!restoredOk.current || busy.current) return;
      const fc = getRef.current();
      if (!fc || isDrawing(fc)) return;
      let rows: DocRow[];
      try {
        rows = await listDocs(fc);
      } catch {
        return;
      }
      const active = rows.find((d) => d.active);
      pending.current = !!active?.dirty || pending.current;
      if (!pending.current) return;
      await save(fc, force);
    };
    const timer = window.setInterval(() => void tick(), POLL_MS);
    // 탭을 떠날 때는 기다리지 않고 바로 저장을 시도한다
    const onHide = () => {
      if (document.visibilityState === 'hidden') void tick(true);
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [ready]);

  // 다른 화면으로 가거나 로그아웃하기 전에: 저장 중이면 기다리고, 남은 것이 있으면 바로 저장한다.
  // 복원이 안 끝났거나 실패했으면 아무것도 쓰지 않는다 (이전 초안을 덮지 않게).
  const flush = async (): Promise<boolean> => {
    if (!restoredOk.current) return true;
    for (let i = 0; i < 3; i++) {
      for (let waited = 0; busy.current && waited < 30_000; waited += 100) await wait(100);
      if (busy.current) return false;
      const fc = getRef.current();
      if (!fc) return false;
      await whenIdle(fc);
      let dirty = pending.current;
      try {
        dirty = !!(await listDocs(fc)).find((d) => d.active)?.dirty || dirty;
      } catch {
        return false;
      }
      if (!dirty) return true;
      pending.current = true;
      await save(fc, true);
      if ((statusRef.current as DraftStatus) === 'error') return false;
    }
    return true;
  };

  // 템플릿을 그려 보이기 전에 남은 편집을 먼저 저장한다 (그리는 동안 창을 닫아도 직전 내용이 남게)
  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  });
  useEffect(() => onBeforeDrawing(() => flushRef.current()), []);

  // 저장되지 않은 내용이 있으면 탭을 닫기 전에 확인한다
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (!(busy.current || pending.current || statusRef.current === 'error')) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  return { status, message, savedAt, restoreFailed, restored, retryRestore: () => void runRestore(), flush };
}
