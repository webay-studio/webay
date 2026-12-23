'use client';

// 편집 영역 바로 위 단추 줄: 되돌리기·다시 하기·화면에 맞추기 / 고른 영역(위로·아래로·복제·지우기) / 사진 바꾸기.
// 고른 것은 figcraft 제어 통로로 알아낸다: ui.inspect 의 status (selection·undo·redo)를 가볍게 되풀이해 읽고,
// 바뀌었을 때만 node.get 으로 영역·사진을 다시 읽는다. 편집 화면에서 마우스를 누르고 있는 동안(끌기)은 읽지 않는다.
import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, ImageUp, Maximize, Redo2, Trash2, Undo2 } from 'lucide-react';
import { mimeOf, shrinkForUpload } from '@/lib/image/shrink';
import { getPageFrameId, setPageFrameId } from './parts-io';
import {
  MAX_PHOTO_BYTES,
  PHOTO_TYPES,
  moveIndex,
  photoIn,
  replacePhotoCommands,
  revealCy,
  sectionOf,
  type NodeId,
  type PageNode,
  type Photo,
  type Section,
} from './editbar-logic';
import './editbar.css';

type Figcraft = { execute(cmd: string, params?: unknown): Promise<any>; request(method: string, params?: unknown): Promise<any> };

export type EditBarProps = {
  getFigcraft: () => Figcraft | null;
  ready: boolean;
  onMessage: (message: string) => void;
  onFit: () => void;
};

const POLL_MS = 350;
const CANVAS = 'iframe[data-testid="editor3-canvas"]';

type State = { canUndo: boolean; canRedo: boolean; section: Section | null; photo: Photo | null };
const EMPTY: State = { canUndo: false, canRedo: false, section: null, photo: null };

/** 페이지 틀과 그 아래 모두. 기억한 틀이 없어졌으면(되돌리기 등) 지금 페이지의 틀을 다시 찾아 기억한다. */
async function readPage(fc: Figcraft): Promise<PageNode | null> {
  const read = async (id: NodeId): Promise<PageNode | null> =>
    ((await fc.execute('node.get', { id, depth: 64, fields: ['name', 'type', 'visible'] }).catch(() => null)) as PageNode | null) ?? null;
  const known = getPageFrameId();
  if (known !== null) {
    const node = await read(known);
    if (node) return node;
  }
  const doc = await fc.request('document.inspect', { depth: 1, fields: ['name', 'type'] });
  const current = (doc?.pages ?? []).find((p: PageNode) => String(p.id) === String(doc?.currentPage));
  const frames: PageNode[] = (current?.children ?? []).filter((n: PageNode) => n.type === 'FRAME');
  const frame = frames.find((n) => n.name === '페이지') ?? frames[0];
  if (!frame) return null;
  setPageFrameId(frame.id);
  return read(frame.id);
}

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export default function EditBar({ getFigcraft, ready, onMessage, onFit }: EditBarProps) {
  const [state, setState] = useState<State>(EMPTY);
  const [working, setWorking] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  // 파일 창을 여는 순간의 사진 (고르는 동안 선택이 바뀌어도 이 사진을 바꾼다)
  const photoTarget = useRef<Photo | null>(null);
  const getRef = useRef(getFigcraft);
  getRef.current = getFigcraft;
  const workingRef = useRef(false);
  const lastKey = useRef('');
  const seq = useRef(0);

  /** 상태를 읽는다. force 면 선택이 그대로여도 영역·사진을 다시 읽는다. */
  const refresh = useRef(async (force = false) => {
    const fc = getRef.current();
    if (!fc) return;
    const mine = ++seq.current;
    const status = (await fc.request('ui.inspect'))?.status ?? {};
    const selection: NodeId[] = status.selection ?? [];
    const key = `${status.page}|${selection.join(',')}|${status.undo}|${status.redo}`;
    if (!force && key === lastKey.current) return;
    let section: Section | null = null;
    let photo: Photo | null = null;
    if (selection.length) {
      const page = await readPage(fc);
      section = sectionOf(page, selection);
      if (selection.length === 1) {
        // 페이지 틀 전체를 골랐을 때는 틀 자신의 사진만 본다
        const depth = page && String(page.id) === String(selection[0]) ? 0 : 64;
        photo = photoIn(await fc.execute('node.get', { id: selection[0], depth, fields: ['fills', 'visible'] }).catch(() => null));
      }
    } else if (status.undo || status.redo) {
      await readPage(fc); // 되돌린 뒤 기억한 페이지 틀 id 를 바로잡는다
    }
    if (mine !== seq.current) return; // 더 새로 읽는 중
    lastKey.current = key;
    setState({ canUndo: status.undo > 0, canRedo: status.redo > 0, section, photo });
  }).current;

  // 가볍게 되풀이해 읽는다. 편집 화면에서 마우스를 누르고 있는 동안은 쉬고, 떼거나 글쇠를 떼면 바로 읽는다.
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    let timer = 0;
    let pressed = false;
    const schedule = (ms: number) => {
      window.clearTimeout(timer);
      if (alive) timer = window.setTimeout(tick, ms);
    };
    const tick = async () => {
      if (!pressed && !document.hidden && !workingRef.current) await refresh().catch(() => {});
      schedule(POLL_MS);
    };
    const down = () => {
      pressed = true;
    };
    const up = () => {
      pressed = false;
      schedule(60);
    };
    const move = (e: PointerEvent) => {
      if (pressed && e.buttons === 0) up();
    };
    const win = document.querySelector<HTMLIFrameElement>(CANVAS)?.contentWindow;
    const listeners: [string, EventListener][] = [
      ['pointerdown', down],
      ['pointerup', up],
      ['pointercancel', up],
      ['pointermove', move as EventListener],
      ['keyup', () => schedule(60)],
      ['blur', up],
    ];
    for (const [type, fn] of listeners) win?.addEventListener(type, fn, true);
    schedule(0);
    return () => {
      alive = false;
      window.clearTimeout(timer);
      for (const [type, fn] of listeners) win?.removeEventListener(type, fn, true);
    };
  }, [ready, refresh]);

  /** 단추 하나의 일: 겹쳐 누르지 못하게 하고, 실패하면 알리고, 끝나면 상태를 다시 읽는다. */
  async function run(job: (fc: Figcraft) => Promise<void>) {
    const fc = getRef.current();
    if (!fc || workingRef.current) return;
    workingRef.current = true;
    setWorking(true);
    try {
      await job(fc);
    } catch (e) {
      console.error('[editor3] 편집 단추 실패', e);
      onMessage('하지 못했어요. 다시 눌러 주세요.');
    } finally {
      await refresh(true).catch(() => {});
      workingRef.current = false;
      setWorking(false);
    }
  }

  const batch = (fc: Figcraft, label: string, commands: unknown[]) => fc.execute('command.batch', { label, commands });

  /** 영역이 화면에 보이게 위아래로 옮긴다 */
  async function reveal(fc: Figcraft, id: NodeId) {
    const [node, view] = await Promise.all([fc.execute('node.get', { id, depth: 0, fields: ['absoluteBounds'] }), fc.execute('view.get')]);
    const box = node?.absoluteBounds;
    if (!box) return;
    const cy = revealCy(view, box);
    if (cy !== null) await fc.execute('view.set', { cy });
  }

  const move = (dir: -1 | 1) =>
    run(async (fc) => {
      const id = state.section!.id;
      const index = moveIndex(await readPage(fc), id, dir);
      if (index === null) return;
      await batch(fc, dir < 0 ? '영역 위로' : '영역 아래로', [{ command: 'node.reorder', params: { id, index } }]);
      await reveal(fc, id);
    });

  const duplicate = () =>
    run(async (fc) => {
      // dx·dy 를 주어야 '지난 복제만큼 또 옮기기'가 일어나지 않는다
      const out = await batch(fc, '영역 복제', [{ command: 'edit.duplicate', params: { ids: [state.section!.id], dx: 0, dy: 0 } }]);
      const copy = out?.[0]?.ids?.[0];
      if (copy !== undefined) await reveal(fc, copy);
      onMessage('아래에 똑같이 하나 더 만들었어요.');
    });

  const remove = () =>
    run(async (fc) => {
      await batch(fc, '영역 지우기', [{ command: 'edit.delete', params: { ids: [state.section!.id] } }]);
      onMessage('지웠어요. 되돌리기를 누르면 돌아와요.');
    });

  async function replacePhoto(file: File) {
    const target = photoTarget.current;
    if (!target) return;
    if (!PHOTO_TYPES.includes(mimeOf(file))) {
      onMessage('jpg, png, webp, gif 사진만 넣을 수 있어요.');
      return;
    }
    await run(async (fc) => {
      onMessage('사진을 넣는 중이에요…');
      const { file: small } = await shrinkForUpload(file);
      if (small.size > MAX_PHOTO_BYTES) {
        onMessage('사진이 너무 커요. 3MB보다 작은 사진을 골라 주세요.');
        return;
      }
      const data = toBase64(new Uint8Array(await small.arrayBuffer()));
      try {
        await batch(fc, '사진 바꾸기', replacePhotoCommands(target, data));
      } catch (e) {
        console.error('[editor3] 사진 바꾸기 실패', e);
        onMessage('이 사진은 넣을 수 없어요. 다른 사진을 골라 주세요.');
        return;
      }
      onMessage('사진을 바꿨어요.');
    });
  }

  const off = !ready || working;
  const { section, photo } = state;

  return (
    <div className="e3-editbar" role="toolbar" aria-label="편집 단추" data-testid="editor3-editbar">
      <div className="e3-editbar-group">
        <button type="button" className="e3-btn e3-btn--icon" data-testid="editor3-undo" aria-label="되돌리기" title="되돌리기" disabled={off || !state.canUndo} onClick={() => run(async (fc) => void (await fc.execute('edit.undo')))}>
          <Undo2 size={18} aria-hidden />
        </button>
        <button type="button" className="e3-btn e3-btn--icon" data-testid="editor3-redo" aria-label="다시 하기" title="다시 하기" disabled={off || !state.canRedo} onClick={() => run(async (fc) => void (await fc.execute('edit.redo')))}>
          <Redo2 size={18} aria-hidden />
        </button>
        <button type="button" className="e3-btn e3-btn--icon" data-testid="editor3-fit" aria-label="화면에 맞추기" title="화면에 맞추기" disabled={!ready} onClick={onFit}>
          <Maximize size={18} aria-hidden />
        </button>
      </div>
      <span className="e3-editbar-sep" aria-hidden="true" />
      {section && (
        <div className="e3-editbar-group e3-editbar-section" role="group" aria-label={`${section.name} 영역`} data-testid="section-bar">
          <span className="e3-editbar-name" title={section.name}>
            {section.name}
          </span>
          <button type="button" className="e3-btn e3-editbar-big" data-testid="section-up" disabled={off || !section.canUp} onClick={() => move(-1)}>
            <ArrowUp size={18} aria-hidden />
            위로
          </button>
          <button type="button" className="e3-btn e3-editbar-big" data-testid="section-down" disabled={off || !section.canDown} onClick={() => move(1)}>
            <ArrowDown size={18} aria-hidden />
            아래로
          </button>
          <button type="button" className="e3-btn e3-editbar-big" data-testid="section-duplicate" disabled={off} onClick={duplicate}>
            <Copy size={18} aria-hidden />
            복제
          </button>
          <button type="button" className="e3-btn e3-editbar-big" data-testid="section-delete" disabled={off} onClick={remove}>
            <Trash2 size={18} aria-hidden />
            지우기
          </button>
        </div>
      )}
      {photo && (
        <>
          {section && <span className="e3-editbar-sep" aria-hidden="true" />}
          <button
            type="button"
            className="e3-btn e3-btn--outline e3-editbar-big"
            data-testid="photo-replace"
            disabled={off}
            onClick={() => {
              photoTarget.current = photo;
              fileRef.current?.click();
            }}
          >
            <ImageUp size={18} aria-hidden />
            사진 바꾸기
          </button>
        </>
      )}
      {!section && !photo && <span className="e3-editbar-hint">누르면 영역, 두 번 누르면 안쪽을 골라요</span>}
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        hidden
        data-testid="photo-replace-input"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ''; // 같은 파일을 다시 골라도 알 수 있게
          if (file) void replacePhoto(file);
        }}
      />
    </div>
  );
}
