'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { getMe, login, signup } from '../_api/service.api';
import { ServiceHeaderArea } from './ServiceHeader.area';

type Mode = 'signup' | 'login';

const COPY = {
  signup: {
    eyebrow: 'FREE TO START',
    title: '무료로 시작하세요.',
    desc: '아이디와 비밀번호만 정하면 바로 예시 학원 홈페이지로 들어갑니다.',
    submit: '가입하고 시작하기',
    switchText: '이미 계정이 있으신가요?',
    switchLink: '/login',
    switchLabel: '로그인',
  },
  login: {
    eyebrow: 'WELCOME BACK',
    title: '로그인',
    desc: '만들어 둔 학원 홈페이지를 이어서 고칠 수 있어요.',
    submit: '로그인',
    switchText: '아직 계정이 없으신가요?',
    switchLink: '/signup',
    switchLabel: '무료로 시작하기',
  },
} as const;

export function AuthFormArea({ mode }: { mode: Mode }) {
  const router = useRouter();
  const copy = COPY[mode];
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // 이미 로그인돼 있으면 내 홈페이지로 보낸다
  useEffect(() => {
    getMe().then((r) => { if (r.ok && r.data.user) router.replace('/my'); });
  }, [router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (!id.trim()) return setError('아이디를 적어 주세요.');
    if (!password) return setError('비밀번호를 적어 주세요.');
    if (mode === 'signup' && password !== confirm) return setError('비밀번호가 서로 달라요. 다시 확인해 주세요.');
    setBusy(true);
    const r = mode === 'signup' ? await signup(id.trim(), password) : await login(id.trim(), password);
    if (!r.ok) { setBusy(false); return setError(r.error); }
    router.push('/my');
  };

  return (
    <div className="studio-site service-page">
      <ServiceHeaderArea />
      <main className="service-main studio-container">
        <section className="service-card" aria-labelledby="auth-title">
          <p className="studio-eyebrow">{copy.eyebrow}</p>
          <h1 id="auth-title">{copy.title}</h1>
          <p className="service-desc">{copy.desc}</p>
          <form className="service-form" onSubmit={submit} noValidate>
            <label className="service-field">
              <span>아이디</span>
              <input name="id" autoComplete="username" value={id} onChange={(e) => setId(e.target.value)} placeholder="예: saebom" />
            </label>
            <label className="service-field">
              <span>비밀번호</span>
              <input name="password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            {mode === 'signup' ? (
              <label className="service-field">
                <span>비밀번호 확인</span>
                <input name="confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              </label>
            ) : null}
            {error ? <p className="service-error" role="alert">{error}</p> : null}
            <button type="submit" className="studio-button service-submit" disabled={busy}>
              {busy ? '잠시만 기다려 주세요…' : copy.submit} {busy ? null : <ArrowRight size={15} />}
            </button>
          </form>
          <p className="service-switch">
            {copy.switchText} <a href={copy.switchLink}>{copy.switchLabel}</a>
          </p>
        </section>
      </main>
    </div>
  );
}
