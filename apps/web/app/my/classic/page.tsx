import type { Metadata } from 'next';
import { MyEditorArea } from '../../_area/MyEditor.area';

export const metadata: Metadata = {
  title: '예전 편집 화면 | webay',
  robots: { index: false, follow: false },
};

export default function MyPage() {
  return <MyEditorArea />;
}
