'use client';

import { useEffect, useState } from 'react';
import { Pencil, Pin, Plus, Trash2 } from 'lucide-react';
import { createNotice, deleteNotice, getNotices, updateNotice, type Notice } from '../../_api/admin.api';
import { useManage } from './context';

type Draft = { id: string | null; 제목: string; 글: string; 날짜: string; 고정: boolean };

const today = () => {
  const d = new Date();
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
};

// 화면의 날짜 칸(YYYY-MM-DD) ↔ API 날짜(YYYY.MM.DD)
const toInput = (d: string) => d.replace(/\./g, '-');
const fromInput = (d: string) => d.replace(/-/g, '.');

export function NoticesArea() {
  const { check, notify, markChanged } = useManage();
  const [notices, setNotices] = useState<Notice[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = () => getNotices().then((r) => { if (check(r)) setNotices(r.data.notices); });
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const startNew = () => { setError(''); setDraft({ id: null, 제목: '', 글: '', 날짜: today(), 고정: false }); };
  const startEdit = (n: Notice) => { setError(''); setDraft({ id: n.id, 제목: n.제목, 글: n.글 ?? '', 날짜: n.날짜, 고정: n.고정 }); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || busy) return;
    if (!draft.제목.trim()) return setError('제목을 적어 주세요.');
    setBusy(true); setError('');
    const body = { 제목: draft.제목.trim(), 글: draft.글, 날짜: draft.날짜 || undefined, 고정: draft.고정 };
    const r = draft.id ? await updateNotice(draft.id, body) : await createNotice(body);
    setBusy(false);
    if (!check(r, { quiet: true })) {
      if (!r.ok && r.status !== 401) { setError(r.error); notify('저장하지 못했어요.', 'error'); if (r.status === 404) load(); }
      return;
    }
    setDraft(null);
    markChanged();
    notify(draft.id ? '공지를 고쳤어요.' : '공지를 올렸어요.');
    load();
  };

  const remove = async (n: Notice) => {
    if (!window.confirm(`'${n.제목}' 공지를 지울까요?`)) return;
    const r = await deleteNotice(n.id);
    if (!check(r)) { if (!r.ok && r.status === 404) load(); return; }
    if (draft?.id === n.id) setDraft(null);
    setNotices((list) => (list ?? []).filter((x) => x.id !== n.id));
    markChanged();
    notify('공지를 지웠어요.');
  };

  if (!notices) return <p className="mg-empty">불러오는 중…</p>;

  return (
    <div>
      {draft ? (
        <form className="mg-card mg-form" onSubmit={save} noValidate>
          <h2 className="mg-card-title">{draft.id ? '공지 고치기' : '새 공지 쓰기'}</h2>
          <label className="mg-field">
            <span>제목</span>
            <input value={draft.제목} maxLength={100} autoFocus onChange={(e) => setDraft({ ...draft, 제목: e.target.value })} placeholder="예: 겨울방학 특강 접수 안내" />
          </label>
          <label className="mg-field">
            <span>내용 <em>(선택)</em></span>
            <textarea value={draft.글} maxLength={5000} rows={6} onChange={(e) => setDraft({ ...draft, 글: e.target.value })} placeholder="학부모님께 알릴 내용을 적어 주세요." />
          </label>
          <div className="mg-row2">
            <label className="mg-field">
              <span>날짜</span>
              <input type="date" value={toInput(draft.날짜)} onChange={(e) => setDraft({ ...draft, 날짜: fromInput(e.target.value) })} />
            </label>
            <label className="mg-check">
              <input type="checkbox" checked={draft.고정} onChange={(e) => setDraft({ ...draft, 고정: e.target.checked })} />
              <span>맨 위에 고정</span>
            </label>
          </div>
          {error ? <p className="service-error" role="alert">{error}</p> : null}
          <div className="mg-form-actions">
            <button type="button" className="mg-ghost" onClick={() => setDraft(null)} disabled={busy}>취소</button>
            <button type="submit" className="studio-button mg-save" disabled={busy}>{busy ? '저장하는 중…' : draft.id ? '고친 내용 저장' : '공지 올리기'}</button>
          </div>
        </form>
      ) : (
        <div className="mg-toolbar">
          <p className="mg-help">공지는 홈페이지의 &lsquo;공지·소식&rsquo; 영역에 새 글부터 보여요.</p>
          <button type="button" className="studio-button mg-primary" onClick={startNew}><Plus size={17} aria-hidden /> 새 공지 쓰기</button>
        </div>
      )}

      {!notices.length ? <p className="mg-empty">아직 공지가 없어요.</p> : null}
      <ul className="mg-list">
        {notices.map((n) => (
          <li key={n.id} className="mg-card mg-item">
            <div className="mg-item-main">
              <p className="mg-item-meta">
                {n.고정 ? <span className="mg-chip"><Pin size={11} aria-hidden /> 고정</span> : null}
                <span>{n.날짜}</span>
              </p>
              <strong>{n.제목}</strong>
              {n.글 ? <p className="mg-item-text">{n.글}</p> : null}
            </div>
            <div className="mg-item-actions">
              <button type="button" className="mg-ghost" onClick={() => startEdit(n)}><Pencil size={15} aria-hidden /> 고치기</button>
              <button type="button" className="mg-ghost is-danger" onClick={() => remove(n)}><Trash2 size={15} aria-hidden /> 지우기</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
