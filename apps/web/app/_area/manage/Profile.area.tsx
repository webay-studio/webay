'use client';

import { useEffect, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { getPhotos, getProfile, putProfile, uploadPhoto, type Photo, type Profile } from '../../_api/admin.api';
import { useManage } from './context';

type Form = { 이름: string; 전화: string; 주소: string; 운영시간: string; 로고: string };

const toForm = (p: Profile): Form => ({
  이름: p.이름 ?? '',
  전화: p.전화 ?? '',
  주소: p.주소 ?? '',
  운영시간: p.운영시간 ?? '',
  로고: p.로고 ?? '',
});

export function ProfileArea() {
  const { check, notify, markChanged } = useManage();
  const [saved, setSaved] = useState<Form | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getProfile().then((r) => {
      if (!check(r)) return;
      const f = toForm(r.data.profile);
      setSaved(f);
      setForm(f);
    });
    getPhotos().then((r) => { if (check(r, { quiet: true })) setPhotos(r.data.photos); });
  }, [check]);

  if (!form || !saved) return <p className="mg-empty">불러오는 중…</p>;

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const dirty = (Object.keys(form) as (keyof Form)[]).some((k) => form[k] !== saved[k]);
  const logo = photos.find((p) => p.id === form.로고);

  const onUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    const r = await uploadPhoto(file);
    setBusy(false);
    if (!check(r)) return;
    setPhotos((list) => [...list, r.data.photo]);
    setForm((f) => (f ? { ...f, 로고: r.data.photo.id } : f));
    notify('로고 사진을 올렸어요. 아래 저장을 눌러 주세요.');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (!form.이름.trim()) return setError('학원 이름을 적어 주세요.');
    if (!form.전화.trim()) return setError('전화번호를 적어 주세요.');
    if (!form.주소.trim()) return setError('주소를 적어 주세요.');
    setBusy(true);
    const r = await putProfile({
      이름: form.이름.trim(),
      전화: form.전화.trim(),
      주소: form.주소.trim(),
      운영시간: form.운영시간.trim(),
      로고: form.로고 || null,
    });
    setBusy(false);
    if (!check(r, { quiet: true })) {
      if (!r.ok && r.status !== 401) { setError(r.error); notify('저장하지 못했어요.', 'error'); }
      return;
    }
    const f = toForm(r.data.profile);
    setSaved(f);
    setForm(f);
    markChanged();
    notify('저장했어요.');
  };

  return (
    <form className="mg-card mg-form" onSubmit={submit} noValidate>
      <label className="mg-field">
        <span>학원 이름</span>
        <input value={form.이름} onChange={set('이름')} maxLength={60} autoComplete="organization" placeholder="예: 새봄학원" />
      </label>
      <label className="mg-field">
        <span>전화번호</span>
        <input value={form.전화} onChange={set('전화')} maxLength={30} type="tel" inputMode="tel" autoComplete="tel" placeholder="예: 02-123-4567" />
      </label>
      <label className="mg-field">
        <span>주소</span>
        <input value={form.주소} onChange={set('주소')} maxLength={200} autoComplete="street-address" placeholder="예: 서울시 ○○구 ○○로 12, 3층" />
      </label>
      <label className="mg-field">
        <span>운영시간 <em>(선택)</em></span>
        <textarea value={form.운영시간} onChange={set('운영시간')} maxLength={200} rows={2} placeholder="예: 월~금 14:00~22:00, 토 10:00~18:00" />
      </label>

      <div className="mg-field">
        <span>로고 <em>(선택)</em></span>
        <div className="mg-logo-row">
          <div className="mg-logo-box">
            {logo ? <img src={logo.url} alt="지금 로고" /> : <span className="mg-muted">로고 없음</span>}
          </div>
          <div className="mg-logo-pick">
            <select value={form.로고} onChange={set('로고')} aria-label="사진 모음에서 로고 고르기">
              <option value="">로고 쓰지 않기</option>
              {photos.map((p) => <option key={p.id} value={p.id}>{p.id}</option>)}
            </select>
            <button type="button" className="mg-ghost" onClick={() => fileRef.current?.click()} disabled={busy}>
              <ImagePlus size={16} aria-hidden /> 새 로고 올리기
            </button>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" hidden onChange={onUploadLogo} />
          </div>
        </div>
      </div>

      {error ? <p className="service-error" role="alert">{error}</p> : null}
      <div className="mg-savebar">
        <button type="submit" className="studio-button mg-save" disabled={busy || !dirty}>
          {busy ? '저장하는 중…' : dirty ? '저장하기' : '저장됨'}
        </button>
      </div>
    </form>
  );
}
