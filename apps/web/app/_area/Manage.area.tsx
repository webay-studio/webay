'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, Building2, ExternalLink, Images, MessageSquareText, Palette, Type, UserRound } from 'lucide-react';
import { getMe, type Me } from '../_api/service.api';
import { getInquiries, type AdminResult } from '../_api/admin.api';
import { PublishDialogAction } from '../_action/PublishDialog.action';
import { ManageContext, hasUnpublished, readChangedAt, writeChangedAt, type ManageCtx, type Toast } from './manage/context';
import { ProfileArea } from './manage/Profile.area';
import { TextsArea } from './manage/Texts.area';
import { PhotosArea } from './manage/Photos.area';
import { NoticesArea } from './manage/Notices.area';
import { InquiriesArea } from './manage/Inquiries.area';
import { AccountArea } from './manage/Account.area';

const MENUS = [
  { id: 'profile', label: '기본 정보', short: '정보', icon: Building2, desc: '학원 이름·전화·주소·운영시간·로고' },
  { id: 'texts', label: '문구 관리', short: '문구', icon: Type, desc: '홈페이지에 보이는 글' },
  { id: 'photos', label: '사진 모음', short: '사진', icon: Images, desc: '사진 올리기·바꾸기·지우기' },
  { id: 'notices', label: '공지·소식', short: '소식', icon: Bell, desc: '공지 글쓰기·고치기' },
  { id: 'inquiries', label: '상담 신청', short: '상담', icon: MessageSquareText, desc: '홈페이지로 들어온 상담' },
  { id: 'account', label: '계정', short: '계정', icon: UserRound, desc: '비밀번호·로그아웃' },
] as const;

type MenuId = (typeof MENUS)[number]['id'];

const isMenu = (v: string): v is MenuId => MENUS.some((m) => m.id === v);

export function ManageArea() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [menu, setMenu] = useState<MenuId>('profile');
  const [toast, setToast] = useState<Toast | null>(null);
  const [changedAt, setChangedAt] = useState<string | null>(null);
  const [unread, setUnread] = useState(0);
  const [dialog, setDialog] = useState(false);
  const toastTimer = useRef<number | undefined>(undefined);
  const mainRef = useRef<HTMLElement>(null);

  // 로그인 확인 + 처음 메뉴(주소 끝 #texts 같은 것) 읽기
  useEffect(() => {
    getMe().then((r) => {
      if (!r.ok || !r.data.user) return router.replace('/login');
      const fromHash = window.location.hash.slice(1);
      if (isMenu(fromHash)) setMenu(fromHash);
      setMe(r.data);
      setChangedAt(readChangedAt(r.data.user.id));
    });
  }, [router]);

  // 상담 배지 (안 읽은 수)
  useEffect(() => {
    if (!me) return;
    getInquiries().then((r) => { if (r.ok) setUnread(r.data.unread); });
  }, [me]);

  const notify = useCallback((text: string, kind: Toast['kind'] = 'ok') => {
    window.clearTimeout(toastTimer.current);
    setToast({ kind, text });
    toastTimer.current = window.setTimeout(() => setToast(null), kind === 'error' ? 5000 : 2600);
  }, []);

  const userId = me?.user?.id ?? null;
  const markChanged = useCallback(() => {
    if (!userId) return;
    const at = new Date().toISOString();
    writeChangedAt(userId, at);
    setChangedAt(at);
  }, [userId]);

  const ctx = useMemo<ManageCtx>(() => ({
    notify,
    markChanged,
    setUnread,
    check: <T,>(r: AdminResult<T>, opts?: { quiet?: boolean }): r is { ok: true; data: T } => {
      if (r.ok) return true;
      if (r.status === 401) {
        router.replace('/login');
        return false;
      }
      if (!opts?.quiet) notify(r.error, 'error');
      return false;
    },
  }), [notify, markChanged, router]);

  const pick = (id: MenuId) => {
    setMenu(id);
    window.history.replaceState(null, '', `#${id}`);
    mainRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  };

  if (!me) {
    return (
      <div className="studio-site mg-page">
        <div className="mg-loading">불러오는 중…</div>
      </div>
    );
  }

  const slug = me.site.slug;
  const url = me.site.url;
  const pending = hasUnpublished(changedAt, me.site.publishedAt);
  const current = MENUS.find((m) => m.id === menu) ?? MENUS[0];

  return (
    <ManageContext.Provider value={ctx}>
      <div className="studio-site mg-page">
        <header className="mg-bar">
          <Link href="/" className="mg-brand" aria-label="webay 홈">
            <Image src="/webay-logo.png" alt="webay" width={655} height={144} className="mg-brand-logo" priority />
          </Link>
          <span className="mg-bar-title">내 학원 관리</span>
          <div className="mg-address">
            {url ? (
              <a href={url} target="_blank" rel="noopener noreferrer" title="공개된 홈페이지 새 창으로 보기">
                <span>{url.replace(/^https?:\/\//, '')}</span> <ExternalLink size={13} aria-hidden />
              </a>
            ) : (
              <span className="mg-muted">아직 공개 전이에요</span>
            )}
          </div>
          <div className="mg-bar-actions">
            <Link href="/my" className="mg-ghost mg-design-link"><Palette size={15} aria-hidden /> 디자인 편집</Link>
            <button
              type="button"
              className={`studio-button mg-publish${pending || !slug ? ' is-pending' : ''}`}
              onClick={() => setDialog(true)}
            >
              공개하기{pending ? <span className="mg-dot" aria-hidden /> : null}
            </button>
          </div>
        </header>
        {pending ? (
          <div className="mg-pending" role="status">
            바뀐 내용이 아직 홈페이지에 안 나갔어요. <b>공개하기</b>를 눌러야 손님에게 보여요.
          </div>
        ) : null}

        <div className="mg-body">
          <nav className="mg-nav" aria-label="관리 메뉴">
            {MENUS.map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`mg-nav-item${m.id === menu ? ' is-active' : ''}`}
                  aria-current={m.id === menu ? 'page' : undefined}
                  onClick={() => pick(m.id)}
                >
                  <Icon size={20} aria-hidden />
                  <span className="mg-nav-label">{m.label}</span>
                  <span className="mg-nav-short">{m.short}</span>
                  {m.id === 'inquiries' && unread > 0 ? (
                    <span className="mg-badge" aria-label={`안 읽은 상담 ${unread}건`}>{unread > 99 ? '99+' : unread}</span>
                  ) : null}
                </button>
              );
            })}
            <Link href="/my" className="mg-nav-item mg-nav-design">
              <Palette size={20} aria-hidden />
              <span className="mg-nav-label">디자인 편집</span>
            </Link>
          </nav>

          <main className="mg-main" ref={mainRef}>
            <div className="mg-head">
              <h1>{current.label}</h1>
              <p>{current.desc}</p>
            </div>
            {menu === 'profile' ? <ProfileArea /> : null}
            {menu === 'texts' ? <TextsArea /> : null}
            {menu === 'photos' ? <PhotosArea /> : null}
            {menu === 'notices' ? <NoticesArea /> : null}
            {menu === 'inquiries' ? <InquiriesArea /> : null}
            {menu === 'account' ? <AccountArea userId={me.user?.id ?? ''} /> : null}
          </main>
        </div>

        {toast ? (
          <div className={`mg-toast is-${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'}>{toast.text}</div>
        ) : null}

        {dialog ? (
          <PublishDialogAction
            existingSlug={slug}
            onClose={() => setDialog(false)}
            onPublished={(newSlug, newUrl) => {
              setMe((m) => (m ? { ...m, site: { slug: newSlug, url: newUrl, publishedAt: new Date().toISOString() } } : m));
            }}
          />
        ) : null}
      </div>
    </ManageContext.Provider>
  );
}
