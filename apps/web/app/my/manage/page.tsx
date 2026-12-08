import type { Metadata } from 'next';
import { ManageArea } from '../../_area/Manage.area';

export const metadata: Metadata = {
  title: '내 학원 관리 | webay',
  robots: { index: false, follow: false },
};

export default function ManagePage() {
  return <ManageArea />;
}
