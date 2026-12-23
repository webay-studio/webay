import type { Metadata } from 'next';
import { SiteEditorArea } from '../_area/SiteEditor.area';

export const metadata: Metadata = {
  title: '내 학원 홈페이지 | webay',
  robots: { index: false, follow: false },
};

export default function MyPage() {
  return <SiteEditorArea />;
}
