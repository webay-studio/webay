'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getMe, logout, type Me } from '../_api/service.api';
import { PublishDialogAction } from '../_action/PublishDialog.action';

// 편집 화면(public/editor)이 같은 주소에서 열려 있으면 공개 전에 저장을 먼저 부를 수 있다
type EditorWindow = Window & { __editor?: { flush: () => Promise<{ ok: boolean }> } };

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

  const onLogout = async () => {
    await saveFirst();
    await logout();
    router.push('/login');
  };

  const slug = me?.site.slug ?? null;
  const shownUrl = me?.site.url ?? (slug ? `https://${slug}.webay.art` : null);

  return (
    <div className="studio-site my-page">
      <header className="my-bar">
        <Link href="/" className="my-brand" aria-label="webay 홈">
          <Image src="/webay-logo.png" alt="webay" width={655} height={144} className="my-brand-logo" priority />
        </Link>
        <div className="my-address" aria-live="polite">
          {shownUrl ? (
            <>내 주소 <a href={shownUrl} target="_blank" rel="noopener noreferrer">{shownUrl.replace(/^https?:\/\//, '')}</a></>
          ) : (
            <span>아직 공개 전이에요</span>
          )}
        </div>
        <div className="my-actions">
          <a
            href="/my/manage"
            className="my-logout my-manage-link"
            onClick={async (e) => {
              // 편집 중인 내용을 먼저 저장하고 관리 화면으로 간다
              e.preventDefault();
              const editor = (frameRef.current?.contentWindow as EditorWindow | null | undefined)?.__editor;
              if (editor) await editor.flush().catch(() => null);
              router.push('/my/manage');
            }}
          >
            내 학원 관리
          </a>
          <button type="button" className="studio-button my-publish" onClick={openPublish} disabled={!checked}>공개하기</button>
          <button type="button" className="my-logout" onClick={onLogout} disabled={!checked}>로그아웃</button>
        </div>
      </header>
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
          onPublished={(newSlug, url) => setMe((m) => (m ? { ...m, site: { ...m.site, slug: newSlug, url, publishedAt: new Date().toISOString() } } : m))}
        />
      ) : null}
    </div>
  );
}
