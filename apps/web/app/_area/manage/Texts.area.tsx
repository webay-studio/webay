'use client';

import { useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { getTexts, putTexts, type TextField } from '../../_api/admin.api';
import { useManage } from './context';

type Group = { key: string; title: string; hidden: boolean; fields: TextField[] };
type Page = { id: string; title: string; groups: Group[] };

// 페이지 → 영역(블록) 순서대로 묶는다. 받은 순서를 그대로 쓴다.
function groupFields(fields: TextField[]): Page[] {
  const pages: Page[] = [];
  for (const f of fields) {
    let page = pages.find((p) => p.id === f.pageId);
    if (!page) { page = { id: f.pageId, title: f.pageTitle, groups: [] }; pages.push(page); }
    const key = f.section === null ? 'page' : String(f.section);
    let group = page.groups.find((g) => g.key === key);
    if (!group) {
      group = { key, title: f.section === null ? '페이지 이름' : (f.blockLabel ?? f.block ?? '영역'), hidden: f.hidden, fields: [] };
      page.groups.push(group);
    }
    group.fields.push(f);
  }
  return pages;
}

export function TextsArea() {
  const { check, notify, markChanged } = useManage();
  const [fields, setFields] = useState<TextField[] | null>(null);
  // 고친 칸만 들고 있다. 값이 null 이면 '기본 글로 되돌리기'
  const [edits, setEdits] = useState<Record<string, string | null>>({});
  const [openPage, setOpenPage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getTexts().then((r) => {
      if (!check(r)) return;
      setFields(r.data.fields);
      setOpenPage(r.data.fields[0]?.pageId ?? null);
    });
  }, [check]);

  const pages = useMemo(() => groupFields(fields ?? []), [fields]);

  if (!fields) return <p className="mg-empty">불러오는 중…</p>;
  if (!fields.length) return <p className="mg-empty">고칠 수 있는 글이 아직 없어요. 디자인 편집에서 영역을 먼저 넣어 주세요.</p>;

  const valueOf = (f: TextField) => (f.id in edits ? (edits[f.id] ?? '') : (f.value ?? ''));
  const changes = Object.entries(edits).filter(([id, v]) => {
    const f = fields.find((x) => x.id === id);
    return f && (v || null) !== (f.value || null);
  });

  const edit = (f: TextField, v: string) => setEdits((e) => ({ ...e, [f.id]: v }));
  const reset = (f: TextField) => setEdits((e) => ({ ...e, [f.id]: null }));

  const save = async () => {
    if (busy || !changes.length) return;
    setBusy(true); setError('');
    const r = await putTexts(changes.map(([id, v]) => ({ id, value: v ? v : null })));
    setBusy(false);
    if (!check(r, { quiet: true })) {
      if (!r.ok && r.status !== 401) {
        setError(r.status === 404 ? '화면 구성이 바뀌었어요. 새로 불러온 뒤 다시 고쳐 주세요.' : r.error);
        notify('저장하지 못했어요.', 'error');
        if (r.status === 404) getTexts().then((g) => { if (g.ok) { setFields(g.data.fields); setEdits({}); } });
      }
      return;
    }
    setFields(r.data.fields);
    setEdits({});
    markChanged();
    notify(`글 ${changes.length}개를 저장했어요.`);
  };

  return (
    <div className="mg-texts">
      <p className="mg-help">칸을 비워 두면 흐린 글씨(기본 글)가 그대로 보여요. 페이지를 눌러 펼친 뒤 고치고 아래 <b>저장하기</b>를 눌러 주세요.</p>
      {pages.map((page) => {
        const open = openPage === page.id;
        const count = changes.filter(([id]) => fields.find((f) => f.id === id)?.pageId === page.id).length;
        return (
          <section key={page.id} className={`mg-card mg-acc${open ? ' is-open' : ''}`}>
            <button type="button" className="mg-acc-head" aria-expanded={open} onClick={() => setOpenPage(open ? null : page.id)}>
              <span>{page.title} 페이지</span>
              {count ? <span className="mg-chip">고친 칸 {count}</span> : null}
              <span className="mg-acc-arrow" aria-hidden>{open ? '−' : '+'}</span>
            </button>
            {open ? (
              <div className="mg-acc-body">
                {page.groups.map((g) => (
                  <fieldset key={g.key} className={`mg-group${g.hidden ? ' is-hidden' : ''}`}>
                    <legend>{g.title}{g.hidden ? <em> · 꺼 둔 영역(홈페이지에 안 보임)</em> : null}</legend>
                    {g.fields.map((f) => {
                      const v = valueOf(f);
                      const usingDefault = !v && f.section !== null;
                      const common = {
                        value: v,
                        placeholder: f.shown ?? '',
                        maxLength: f.section === null ? 40 : 5000,
                        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => edit(f, e.target.value),
                      };
                      return (
                        <label key={f.id} className="mg-field">
                          <span>
                            {f.label}
                            {usingDefault ? <em> (기본 글 쓰는 중)</em> : null}
                          </span>
                          <div className="mg-field-row">
                            {f.type === 'longtext' ? <textarea rows={4} {...common} /> : <input {...common} />}
                            {f.section !== null && v ? (
                              <button type="button" className="mg-icon-btn" onClick={() => reset(f)} title="기본 글로 되돌리기" aria-label={`${f.label} 기본 글로 되돌리기`}>
                                <RotateCcw size={16} />
                              </button>
                            ) : null}
                          </div>
                        </label>
                      );
                    })}
                  </fieldset>
                ))}
              </div>
            ) : null}
          </section>
        );
      })}
      {error ? <p className="service-error" role="alert">{error}</p> : null}
      <div className="mg-savebar">
        <button type="button" className="studio-button mg-save" onClick={save} disabled={busy || !changes.length}>
          {busy ? '저장하는 중…' : changes.length ? `바뀐 ${changes.length}개 저장하기` : '저장됨'}
        </button>
      </div>
    </div>
  );
}
