'use client';

import { useEffect, useState } from 'react';
import { Phone } from 'lucide-react';
import { getInquiries, markInquiry, type Inquiry } from '../../_api/admin.api';
import { formatWhen, useManage } from './context';

export function InquiriesArea() {
  const { check, notify, setUnread } = useManage();
  const [list, setList] = useState<Inquiry[] | null>(null);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    getInquiries().then((r) => {
      if (!check(r)) return;
      setList(r.data.inquiries);
      setUnread(r.data.unread);
    });
  }, [check, setUnread]);

  if (!list) return <p className="mg-empty">불러오는 중…</p>;

  const unread = list.filter((q) => !q.read).length;
  const shown = filter === 'unread' ? list.filter((q) => !q.read) : list;

  const toggle = async (q: Inquiry) => {
    setBusy(q.id);
    const r = await markInquiry(q.id, !q.read);
    setBusy(null);
    if (!check(r)) return;
    const next = list.map((x) => (x.id === q.id ? r.data.inquiry : x));
    setList(next);
    setUnread(next.filter((x) => !x.read).length);
    notify(r.data.inquiry.read ? '읽음으로 표시했어요.' : '안 읽음으로 되돌렸어요.');
  };

  return (
    <div>
      <div className="mg-tabs" role="tablist" aria-label="상담 보기">
        <button type="button" role="tab" aria-selected={filter === 'all'} className={filter === 'all' ? 'is-active' : ''} onClick={() => setFilter('all')}>
          전체 {list.length}
        </button>
        <button type="button" role="tab" aria-selected={filter === 'unread'} className={filter === 'unread' ? 'is-active' : ''} onClick={() => setFilter('unread')}>
          안 읽음 {unread}
        </button>
      </div>

      {!shown.length ? (
        <p className="mg-empty">
          {filter === 'unread' ? '안 읽은 상담이 없어요.' : '아직 들어온 상담이 없어요. 홈페이지를 공개하면 상담 신청 폼으로 받을 수 있어요.'}
        </p>
      ) : null}

      <ul className="mg-list">
        {shown.map((q) => (
          <li key={q.id} className={`mg-card mg-item mg-inq${q.read ? '' : ' is-unread'}`}>
            <div className="mg-item-main">
              <p className="mg-item-meta">
                {q.read ? <span className="mg-muted">읽음</span> : <span className="mg-chip is-new">새 상담</span>}
                <span>{formatWhen(q.createdAt)}</span>
              </p>
              <strong>{q.이름}{q.학년 ? <span className="mg-muted"> · {q.학년}</span> : null}</strong>
              <a className="mg-tel" href={`tel:${q.전화.replace(/[^0-9+]/g, '')}`}><Phone size={14} aria-hidden /> {q.전화}</a>
              {q.문의 ? <p className="mg-item-text">{q.문의}</p> : null}
            </div>
            <div className="mg-item-actions">
              <button type="button" className={q.read ? 'mg-ghost' : 'studio-button mg-primary'} onClick={() => toggle(q)} disabled={busy === q.id}>
                {q.read ? '안 읽음으로' : '읽음으로 표시'}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
