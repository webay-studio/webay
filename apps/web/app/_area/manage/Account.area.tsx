'use client';

import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { logout } from '../../_api/service.api';

// 계정 탭: 로그인은 구글 계정으로 한다. 여기서는 로그아웃만 한다.
export function AccountArea() {
  const router = useRouter();

  const onLogout = async () => {
    await logout();
    router.push('/login');
  };

  return (
    <div className="mg-stack">
      <div className="mg-card mg-account">
        <div>
          <h2 className="mg-card-title">로그인 계정</h2>
          <p className="mg-account-id">구글 계정으로 로그인했어요.</p>
        </div>
        <button type="button" className="mg-ghost" onClick={onLogout}><LogOut size={16} aria-hidden /> 로그아웃</button>
      </div>
    </div>
  );
}
