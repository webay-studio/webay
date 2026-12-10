import type { Metadata } from 'next';
import { LoginArea } from '../_area/Login.area';
import { safeNextPath } from '@/lib/service/auth-paths';

export const metadata: Metadata = {
  title: '로그인 | webay',
  description: 'webay 학원 홈페이지 빌더 로그인. 구글 계정으로 시작합니다.',
  alternates: { canonical: 'https://www.webay.art/login' },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  return <LoginArea next={safeNextPath(sp.next)} error={sp.error ?? null} />;
}
