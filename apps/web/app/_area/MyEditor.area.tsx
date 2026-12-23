'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getMe, logout, type Me } from '../_api/service.api';
import { PublishDialogAction } from '../_action/PublishDialog.action';

// 편집 화면(public/editor)은 같은 주소의 iframe 안에서 돈다. 윗줄 툴바가 아래 '바깥 기능'을 window.parent.__webayHost 로 부른다.
type EditorWindow = Window & {
  __editor?: { flush: () => Promise<{ ok: boolean }> };
  __editorToolbar?: () => void;
};
type HostBridge = {
  publish: () => void;
  manage: () => Promise<void>;
  logout: () => Promise<void>;
  url: () => string;
};
type HostWindow = Window & { __webayHost?: HostBridge };

export function MyEditorArea() {
  const router = useRouter();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [checked, setChecked] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    getMe().then((r) => {
      if (!r.ok || !r.data.user) return router.replace('/login');
      setMe(r.data);
      setChecked(true);
    });
  }, [router]);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((m) => (m === msg ? '' : m)), 3200);
  };

  // 지금 편집 중인 내용을 먼저 저장하고 나서 true 를 돌려준다
  const saveFirst = async (): Promise<boolean> => {
    const editor = (frameRef.current?.contentWindow as EditorWindow | null | undefined)?.__editor;
    if (!editor) { flash('편집 화면을 아직 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요.'); return false; }
    const r = await editor.flush();
    if (!r.ok) { flash('아직 공개할 수 없어요. 비어 있거나 잘못된 칸이 있는지 확인해 주세요.'); return false; }
    return true;
  };

  const openPublish = async () => {
    if (!(await saveFirst())) return;
    setDialog(true);
  };

  const onManage = async () => {
    const editor = (frameRef.current?.contentWindow as EditorWindow | null | undefined)?.__editor;
    if (editor) await editor.flush().catch(() => null);
    router.push('/my/manage');
  };

  const onLogout = async () => {
    await saveFirst();
    await logout();
    router.push('/login');
  };

  const slug = me?.site.slug ?? null;
  const shownUrl = me?.site.url ?? (slug ? `https://${slug}.webay.art` : null);

  // 툴바는 iframe 안에서 그리므로, 최신 값을 읽도록 ref 로 연결해 둔다
  const latest = useRef({ openPublish, onManage, onLogout, shownUrl });
  useEffect(() => {
    latest.current = { openPublish, onManage, onLogout, shownUrl };
  });
  useEffect(() => {
    const host: HostBridge = {
      publish: () => { void latest.current.openPublish(); },
      manage: () => latest.current.onManage(),
      logout: () => latest.current.onLogout(),
      url: () => latest.current.shownUrl?.replace(/^https?:\/\//, '') ?? '',
    };
    (window as HostWindow).__webayHost = host;
    return () => { delete (window as HostWindow).__webayHost; };
  }, []);

  return (
    <div className="studio-site my-page">
      {notice ? <div className="my-notice" role="status">{notice}</div> : null}
      {checked ? (
        <iframe ref={frameRef} className="my-frame" src="/editor/index.html" title="내 홈페이지 편집 화면" />
      ) : (
        <div className="my-loading">불러오는 중…</div>
      )}
      {dialog && me ? (
        <PublishDialogAction
          existingSlug={slug}
          onClose={() => setDialog(false)}
          onPublished={(newSlug, url) => {
            setMe((m) => (m ? { ...m, site: { ...m.site, slug: newSlug, url, publishedAt: new Date().toISOString() } } : m));
            (frameRef.current?.contentWindow as EditorWindow | null | undefined)?.__editorToolbar?.();
          }}
        />
      ) : null}
    </div>
  );
}
