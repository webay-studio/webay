'use client';

import { useEffect, useRef, useState } from 'react';
import { ImagePlus, RefreshCw, Trash2 } from 'lucide-react';
import { deletePhoto, getPhotos, replacePhoto, uploadPhoto, type Photo } from '../../_api/admin.api';
import { formatBytes, useManage } from './context';

const ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml';

export function PhotosArea() {
  const { check, notify, markChanged } = useManage();
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  // 사진을 바꾸면 같은 주소라 브라우저가 옛 사진을 보여 줄 수 있어 번호를 붙인다
  const [version, setVersion] = useState<Record<string, number>>({});
  const addRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const replaceTarget = useRef<string | null>(null);

  const load = () => getPhotos().then((r) => { if (check(r)) setPhotos(r.data.photos); });
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onAdd = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!files.length) return;
    setBusy('add');
    let ok = 0;
    for (const file of files) {
      const r = await uploadPhoto(file);
      if (!check(r)) break;
      ok += 1;
      setPhotos((list) => [...(list ?? []), r.data.photo]);
    }
    setBusy(null);
    if (ok) { markChanged(); notify(`사진 ${ok}장을 올렸어요.`); }
  };

  const startReplace = (id: string) => {
    replaceTarget.current = id;
    replaceRef.current?.click();
  };

  const onReplace = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const id = replaceTarget.current;
    if (!file || !id) return;
    setBusy(id);
    const r = await replacePhoto(id, file);
    setBusy(null);
    if (!check(r)) return;
    setPhotos((list) => (list ?? []).map((p) => (p.id === id ? r.data.photo : p)));
    setVersion((v) => ({ ...v, [id]: (v[id] ?? 0) + 1 }));
    markChanged();
    notify('사진을 바꿨어요. 이 사진을 쓰던 곳이 모두 새 사진으로 바뀌어요.');
  };

  const onDelete = async (p: Photo) => {
    if (p.usage.length) return notify('쓰이고 있는 사진은 지울 수 없어요. 그 자리에 다른 사진을 먼저 넣어 주세요.', 'error');
    if (!window.confirm(`'${p.id}' 사진을 지울까요?`)) return;
    setBusy(p.id);
    const r = await deletePhoto(p.id);
    setBusy(null);
    if (!check(r)) { if (!r.ok && r.status === 404) load(); return; }
    setPhotos((list) => (list ?? []).filter((x) => x.id !== p.id));
    markChanged();
    notify('사진을 지웠어요.');
  };

  if (!photos) return <p className="mg-empty">불러오는 중…</p>;

  return (
    <div>
      <div className="mg-toolbar">
        <p className="mg-help">사진은 25MB까지 올릴 수 있어요. 큰 사진은 알맞게 줄여서 저장해요.</p>
        <button type="button" className="studio-button mg-primary" onClick={() => addRef.current?.click()} disabled={busy === 'add'}>
          <ImagePlus size={17} aria-hidden /> {busy === 'add' ? '올리는 중…' : '사진 올리기'}
        </button>
        <input ref={addRef} type="file" accept={ACCEPT} multiple hidden onChange={onAdd} />
        <input ref={replaceRef} type="file" accept={ACCEPT} hidden onChange={onReplace} />
      </div>

      {!photos.length ? <p className="mg-empty">아직 사진이 없어요. 위의 <b>사진 올리기</b>를 눌러 보세요.</p> : null}

      <ul className="mg-photos">
        {photos.map((p) => (
          <li key={p.id} className="mg-card mg-photo">
            <div className="mg-photo-img">
              <img src={version[p.id] ? `${p.url}?v=${version[p.id]}` : p.url} alt={p.id} loading="lazy" />
            </div>
            <div className="mg-photo-info">
              <strong title={p.id}>{p.id}</strong>
              <span className="mg-muted">{formatBytes(p.bytes)}</span>
              {p.usage.length ? (
                <ul className="mg-usage" aria-label="쓰인 곳">
                  {p.usage.map((u, i) => <li key={i}>{u.label}</li>)}
                </ul>
              ) : (
                <p className="mg-usage-none">어디에도 안 쓰이는 사진</p>
              )}
            </div>
            <div className="mg-photo-actions">
              <button type="button" className="mg-ghost" onClick={() => startReplace(p.id)} disabled={busy === p.id}>
                <RefreshCw size={15} aria-hidden /> 바꾸기
              </button>
              <button
                type="button"
                className="mg-ghost is-danger"
                onClick={() => onDelete(p)}
                disabled={busy === p.id}
                title={p.usage.length ? '쓰이고 있어서 지울 수 없어요' : '지우기'}
              >
                <Trash2 size={15} aria-hidden /> 지우기
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
