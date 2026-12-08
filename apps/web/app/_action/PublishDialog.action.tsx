'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { checkSlug, publish } from '../_api/service.api';

const DOMAIN = 'webay.art';

type Props = {
  // 이미 공개한 적이 있으면 주소 이름을 묻지 않고 같은 주소로 다시 공개한다
  existingSlug: string | null;
  onClose: () => void;
  onPublished: (slug: string, url: string) => void;
};

type Check = { state: 'idle' | 'checking' | 'ok' | 'taken' | 'bad' | 'error'; message: string };

const IDLE: Check = { state: 'idle', message: '영문 소문자·숫자·하이픈(-)으로 적어 주세요.' };

export function PublishDialogAction({ existingSlug, onClose, onPublished }: Props) {
  const [slug, setSlug] = useState('');
  // 확인 결과는 어떤 이름에 대한 것인지 함께 들고 있다 (이름이 바뀌면 '확인하는 중'으로 보인다)
  const [result, setResult] = useState<(Check & { slug: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ url: string } | null>(null);

  // 주소 이름을 쓰는 동안 잠깐 멈췄다가 확인한다 (입력마다 요청하지 않도록)
  useEffect(() => {
    if (existingSlug || !slug) return;
    let stale = false;
    const timer = window.setTimeout(async () => {
      const r = await checkSlug(slug);
      if (stale) return; // 그사이 더 적었으면 무시
      const put = (c: Check) => setResult({ ...c, slug });
      if (!r.ok) return put({ state: 'error', message: r.error });
      if (r.data.ok) return put({ state: 'ok', message: '쓸 수 있어요 ✔' });
      if (r.data.reason === 'taken') return put({ state: 'taken', message: '이미 쓰는 주소예요. 다른 이름을 적어 주세요.' });
      put({ state: 'bad', message: '쓸 수 없는 이름이에요. 다른 이름을 적어 주세요.' });
    }, 350);
    return () => { stale = true; window.clearTimeout(timer); };
  }, [slug, existingSlug]);

  const check: Check = !slug
    ? IDLE
    : result?.slug === slug
      ? result
      : { state: 'checking', message: '확인하는 중…' };

  const submit = async () => {
    if (busy) return;
    const target = existingSlug ?? slug;
    if (!target) return;
    setBusy(true); setError('');
    const r = await publish(target);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setDone({ url: r.data.url });
    onPublished(target, r.data.url);
  };

  const address = existingSlug ? `${existingSlug}.${DOMAIN}` : `${slug || '주소이름'}.${DOMAIN}`;
  const canPublish = existingSlug ? true : check.state === 'ok';

  return (
    <div className="service-shade" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="service-modal" role="dialog" aria-modal="true" aria-labelledby="publish-title">
        <div className="service-modal-head">
          <h2 id="publish-title">{done ? '홈페이지를 공개했어요' : '홈페이지 공개하기'}</h2>
          <button type="button" className="service-icon-btn" onClick={onClose} aria-label="닫기"><X size={18} /></button>
        </div>

        {done ? (
          <div className="service-modal-body">
            <p className="service-desc">아래 주소로 누구나 볼 수 있어요.</p>
            <p className="service-address">{done.url.replace(/^https?:\/\//, '')}</p>
            <a className="studio-button service-submit" href={done.url} target="_blank" rel="noopener noreferrer">
              새 창으로 열기 <ArrowUpRight size={15} />
            </a>
          </div>
        ) : existingSlug ? (
          <div className="service-modal-body">
            <p className="service-desc">지금 내용을 같은 주소에 다시 공개해요.</p>
            <p className="service-address">{address}</p>
            {error ? <p className="service-error" role="alert">{error}</p> : null}
            <button type="button" className="studio-button service-submit" onClick={submit} disabled={busy}>
              {busy ? '공개하는 중…' : '다시 공개하기'}
            </button>
          </div>
        ) : (
          <div className="service-modal-body">
            <label className="service-field">
              <span>주소 이름</span>
              <div className="service-slug-row">
                <input
                  name="slug"
                  value={slug}
                  autoFocus
                  inputMode="text"
                  autoComplete="off"
                  placeholder="예: saebom"
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                />
                <span className="service-domain">.{DOMAIN}</span>
              </div>
            </label>
            <p className={`service-check is-${check.state}`} aria-live="polite">{check.message}</p>
            <p className="service-preview">공개되면 주소: <b>https://{address}</b></p>
            {error ? <p className="service-error" role="alert">{error}</p> : null}
            <button type="button" className="studio-button service-submit" onClick={submit} disabled={!canPublish || busy}>
              {busy ? '공개하는 중…' : '공개하기'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
