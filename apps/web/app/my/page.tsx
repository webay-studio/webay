import type { Metadata } from 'next';
import { newEditorPublishLocked } from '@/lib/service/publish-lock';
import { SiteEditorArea } from '../_area/SiteEditor.area';

export const metadata: Metadata = {
  title: '내 학원 홈페이지 | webay',
  robots: { index: false, follow: false },
};

// 공개 잠금 값을 빌드 때가 아니라 요청 때 읽는다 (서버 API 와 늘 같은 값)
export const dynamic = 'force-dynamic';

export default function MyPage() {
  return <SiteEditorArea publishLocked={newEditorPublishLocked()} />;
}
