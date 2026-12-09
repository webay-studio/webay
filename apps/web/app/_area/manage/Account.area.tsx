'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { changePassword } from '../../_api/admin.api';
import { logout } from '../../_api/service.api';
import { useManage } from './context';

export function AccountArea({ userId }: { userId: string }) {
  const router = useRouter();
  const { check, notify } = useManage();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (!current) return setError('지금 비밀번호를 적어 주세요.');
    if (next.length < 8) return setError('새 비밀번호는 8자 이상으로 적어 주세요.');
    if (next !== confirm) return setError('새 비밀번호가 서로 달라요. 다시 확인해 주세요.');
    setBusy(true);
    const r = await changePassword(current, next);
    setBusy(false);
    if (!check(r, { quiet: true })) {
      if (!r.ok && r.status !== 401) { setError(r.error); notify('비밀번호를 바꾸지 못했어요.', 'error'); }
      return;
    }
    setCurrent(''); setNext(''); setConfirm('');
    notify('비밀번호를 바꿨어요.');
  };

  const onLogout = async () => {
    await logout();
    router.push('/login');
  };

  return (
    <div className="mg-stack">
      <form className="mg-card mg-form" onSubmit={submit} noValidate>
        <h2 className="mg-card-title">비밀번호 바꾸기</h2>
        <input type="text" name="username" autoComplete="username" value={userId} readOnly hidden />
        <label className="mg-field">
          <span>지금 비밀번호</span>
          <input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        </label>
        <label className="mg-field">
          <span>새 비밀번호 <em>(8자 이상)</em></span>
          <input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        </label>
        <label className="mg-field">
          <span>새 비밀번호 한 번 더</span>
          <input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </label>
        {error ? <p className="service-error" role="alert">{error}</p> : null}
        <div className="mg-savebar">
          <button type="submit" className="studio-button mg-save" disabled={busy}>{busy ? '바꾸는 중…' : '비밀번호 바꾸기'}</button>
        </div>
      </form>

      <div className="mg-card mg-account">
        <div>
          <h2 className="mg-card-title">로그인한 아이디</h2>
          <p className="mg-account-id">{userId}</p>
        </div>
        <button type="button" className="mg-ghost" onClick={onLogout}><LogOut size={16} aria-hidden /> 로그아웃</button>
      </div>
    </div>
  );
}
