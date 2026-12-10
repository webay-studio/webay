'use client';

import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { createBrowserSupabase } from '@/lib/service/supabase/browser';
import { ServiceHeaderArea } from './ServiceHeader.area';

const ERRORS: Record<string, string> = {
  config: '로그인 설정이 아직 없어요. 관리자에게 알려 주세요.',
  nocode: '로그인을 마치지 못했어요. 다시 시도해 주세요.',
  exchange: '로그인을 마치지 못했어요. 다시 시도해 주세요.',
};

export function LoginArea({ next, error }: { next: string; error: string | null }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(error ? (ERRORS[error] ?? ERRORS.exchange!) : '');

  // 구글 로그인 시작 → 끝나면 /auth/callback 이 세션을 만들고 next 로 보낸다
  const start = async () => {
    if (busy) return;
    setBusy(true);
    setMessage('');
    const sb = createBrowserSupabase();
    if (!sb) {
      setBusy(false);
      return setMessage(ERRORS.config!);
    }
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    const { error: e } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    if (e) {
      setBusy(false);
      setMessage('구글 로그인을 시작하지 못했어요. 잠시 뒤 다시 해 주세요.');
    }
  };

  return (
    <div className="studio-site service-page">
      <ServiceHeaderArea />
      <main className="service-main studio-container">
        <section className="service-card" aria-labelledby="login-title">
          <p className="studio-eyebrow">WELCOME</p>
          <h1 id="login-title">로그인</h1>
          <p className="service-desc">구글 계정으로 시작해요. 처음 들어오면 그때 계정이 만들어지고, 만들어 둔 학원 홈페이지를 이어서 고칠 수 있어요.</p>
          <div className="service-form">
            <button type="button" className="studio-button service-submit" onClick={start} disabled={busy}>
              {busy ? '구글로 이동하는 중…' : '구글로 시작하기'} {busy ? null : <ArrowRight size={15} />}
            </button>
            {message ? <p className="service-error" role="alert">{message}</p> : null}
          </div>
        </section>
      </main>
    </div>
  );
}
