import type { Metadata } from 'next';
import { AuthFormArea } from '../_area/AuthForm.area';

export const metadata: Metadata = {
  title: '무료로 시작하기 | webay',
  description: 'webay 학원 홈페이지 빌더 가입. 아이디와 비밀번호만 정하면 바로 시작합니다.',
  alternates: { canonical: 'https://www.webay.art/signup' },
};

export default function SignupPage() {
  return <AuthFormArea mode="signup" />;
}
