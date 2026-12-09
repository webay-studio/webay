import type { Metadata } from 'next';
import { AuthFormArea } from '../_area/AuthForm.area';

export const metadata: Metadata = {
  title: '로그인 | webay',
  description: 'webay 학원 홈페이지 빌더 로그인.',
  alternates: { canonical: 'https://www.webay.art/login' },
};

export default function LoginPage() {
  return <AuthFormArea mode="login" />;
}
