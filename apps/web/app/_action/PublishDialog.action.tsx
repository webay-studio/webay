'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { checkSlug, publish } from '../_api/service.api';
import type { SampleIssue } from '@/lib/service/sample-scan';
import type { SampleHelper } from '../editor3/sample-fix';
import { SampleIssuesAction } from './SampleIssues.action';

const DOMAIN = 'webay.art';

type Props = {
  // 이미 공개한 적이 있으면 주소 이름을 묻지 않고 같은 주소로 다시 공개한다
  existingSlug: string | null;
  onClose: () => void;
  onPublished: (slug: string, url: string) => void;
  // 새 편집 화면은 공개 동작을 갈아 끼운다. 없으면 예전 디자인 공개(/api/publish).
  publishWith?: (slug: string, onProgress: (text: string) => void) => Promise<{ ok: true; data: { url: string } } | { ok: false; error: string; code?: string; issues?: SampleIssue[] }>;
  // 새 편집 화면: 예시 학원 정보가 남아 거절됐을 때 고칠 곳을 찾아 주는 것
  sampleHelper?: SampleHelper;
  // 처음 공개할 때 주소 입력칸의 값 (편집 화면이 초안과 함께 기억한다)
  initialSlug?: string;
  onSlugChange?: (slug: string) => void;
};

type Check = { state: 'idle' | 'checking' | 'ok' | 'taken' | 'bad' | 'error'; message: string };

const IDLE: Check = { state: 'idle', message: '영문 소문자·숫자·하이픈(-)으로 적어 주세요.' };

export function PublishDialogAction({ existingSlug, onClose, onPublished, publishWith, sampleHelper, initialSlug, onSlugChange }: Props) {
  const [slug, setSlug] = useState(initialSlug ?? '');
  const [progress, setProgress] = useState('');
  // 예전 디자인 공개가 '새 편집 화면에서 공개한 홈페이지가 있어요'로 거절됐다
  const [overwrite, setOverwrite] = useState(false);
  // 확인 결과는 어떤 이름에 대한 것인지 함께 들고 있다 (이름이 바뀌면 '확인하는 중'으로 보인다)
  const [result, setResult] = useState<(Check & { slug: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [issues, setIssues] = useState<SampleIssue[] | null>(null);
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
      if (r.data.code === 'taken') return put({ state: 'taken', message: '이미 쓰는 주소예요. 다른 이름을 적어 주세요.' });
      put({ state: 'bad', message: '쓸 수 없는 이름이에요. 다른 이름을 적어 주세요.' });
    }, 350);
    return () => { stale = true; window.clearTimeout(timer); };
  }, [slug, existingSlug]);

  const check: Check = !slug
    ? IDLE
    : result?.slug === slug
      ? result
      : { state: 'checking', message: '확인하는 중…' };

  const submit = async (confirm?: boolean) => {
    if (busy) return;
    const target = existingSlug ?? slug;
    if (!target) return;
    setBusy(true); setError(''); setIssues(null); setProgress('');
    const r = publishWith ? await publishWith(target, setProgress) : await publish(target, confirm);
    setBusy(false);
    if (!r.ok) {
      if ('code' in r && r.code === 'new-editor') return setOverwrite(true);
      const left = 'issues' in r ? (r.issues as SampleIssue[] | undefined) : undefined;
      if (sampleHelper && left?.length) return setIssues(left);
      return setError(r.error);
    }
    setOverwrite(false);
    setDone({ url: r.data.url });
    onPublished(target, r.data.url);
  };

  // 공개하는 동안에는 창을 닫지 않는다 (진행 글과 실패 이유를 볼 수 있게)
  const close = () => { if (!busy) onClose(); };
  const title = done ? '홈페이지를 공개했어요' : overwrite ? '예전 디자인으로 바뀌어요' : '홈페이지 공개하기';
  const progressLine = busy && progress ? <p className="service-check" role="status" data-testid="publish-progress">{progress}</p> : null;

  // 예시 학원 정보가 남아 거절된 경우의 목록 (처음 공개·다시 공개 모두)
  const issueList = issues && sampleHelper ? <SampleIssuesAction issues={issues} helper={sampleHelper} onGo={onClose} /> : null;

  const address = existingSlug ? `${existingSlug}.${DOMAIN}` : `${slug || '주소이름'}.${DOMAIN}`;
  const canPublish = existingSlug ? true : check.state === 'ok';

  return (
    <div className="service-shade" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="service-modal" role="dialog" aria-modal="true" aria-labelledby="publish-title">
        <div className="service-modal-head">
          <h2 id="publish-title">{title}</h2>
          <button type="button" className="service-icon-btn" onClick={close} disabled={busy} aria-label="닫기"><X size={18} /></button>
        </div>

        {done ? (
          <div className="service-modal-body">
            <p className="service-desc">아래 주소로 누구나 볼 수 있어요.</p>
            <p className="service-address">{done.url.replace(/^https?:\/\//, '')}</p>
            <a className="studio-button service-submit" href={done.url} target="_blank" rel="noopener noreferrer" data-testid="publish-link">
              새 창으로 열기 <ArrowUpRight size={15} />
            </a>
          </div>
        ) : overwrite ? (
          <div className="service-modal-body" data-testid="publish-overwrite">
            <p className="service-desc">지금 손님에게 보이는 홈페이지는 새 편집 화면에서 공개한 것이에요. 여기에서 공개하면 예전 디자인으로 바뀌어요.</p>
            {error ? <p className="service-error" role="alert">{error}</p> : null}
            <a className="studio-button service-submit" href="/my?publish=1" data-testid="publish-go-new">새 편집 화면에서 공개하기</a>
            <button type="button" className="service-plain" onClick={() => submit(true)} disabled={busy} data-testid="publish-overwrite-confirm">
              {busy ? '바꾸는 중…' : '그래도 바꾸기'}
            </button>
          </div>
        ) : existingSlug ? (
          <div className="service-modal-body">
            <p className="service-desc">지금 내용을 같은 주소에 다시 공개해요.</p>
            <p className="service-address">{address}</p>
            {issueList}
            {progressLine}
            {error ? <p className="service-error" role="alert">{error}</p> : null}
            <button type="button" className="studio-button service-submit" onClick={() => submit()} disabled={busy} data-testid="publish-submit">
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
                  data-testid="editor3-slug"
                  inputMode="text"
                  autoComplete="off"
                  placeholder="예: saebom"
                  onChange={(e) => {
                    const next = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
                    setSlug(next);
                    onSlugChange?.(next);
                  }}
                />
                <span className="service-domain">.{DOMAIN}</span>
              </div>
            </label>
            <p className={`service-check is-${check.state}`} aria-live="polite">{check.message}</p>
            <p className="service-preview">공개되면 주소: <b>https://{address}</b></p>
            {issueList}
            {progressLine}
            {error ? <p className="service-error" role="alert">{error}</p> : null}
            <button type="button" className="studio-button service-submit" onClick={() => submit()} disabled={!canPublish || busy} data-testid="publish-submit">
              {busy ? '공개하는 중…' : '공개하기'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
