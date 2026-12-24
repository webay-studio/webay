'use client';

// 공개 창 안: 예시 학원 정보가 남아 공개가 거절됐을 때 무엇이 어디에 남았는지와 고치는 길.
// '고치러 가기'는 창을 닫고 편집 화면에서 그 글(링크에만 남았으면 그 단추)을 골라 보여 준다.
// 단추에 걸린 전화·지도 링크는 편집 화면에서 바꿀 수 없어 여기서 바꾼다.
import { useEffect, useState } from 'react';
import type { SampleIssue, SampleKind } from '@/lib/service/sample-scan';
import { linkFor, type Group, type LinkSpot, type Place, type SampleHelper } from '../editor3/sample-fix';

type Props = {
  issues: SampleIssue[];
  helper: SampleHelper;
  /** 편집 화면으로 돌아간다 (창 닫기) */
  onGo: () => void;
};

const TITLE: Record<SampleKind, [string, string]> = { name: ['예시 학원 이름', '이'], phone: ['예시 학원 전화번호', '가'], address: ['예시 학원 주소', '가'] };
const LINK: Record<SampleKind, string> = { name: '링크', phone: '전화 링크', address: '지도 링크' };
const FAILED = '하지 못했어요. 창을 닫고 다시 공개해 주세요.';

const short = (s: string) => {
  const line = s.replace(/\s+/g, ' ').trim();
  return line.length > 44 ? `${line.slice(0, 44)}…` : line;
};

/** 자리 하나를 말로: 글인지, 단추·글에 걸린 링크인지 */
function what(kind: SampleKind, place: Place): string {
  if (place.inText) return place.link ? `글 · 누르면 걸리는 ${LINK[kind]}도 예시예요` : '글';
  return place.link?.range ? `글에 걸린 ${LINK[kind]}` : place.link ? `단추에 걸린 ${LINK[kind]}` : '글';
}

function LinkChanger({ kind, spots, helper, onDone }: { kind: SampleKind; spots: LinkSpot[]; helper: SampleHelper; onDone: () => void }) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let stale = false;
    void helper.suggest(kind).then((v) => { if (!stale && v) setValue((now) => now || v); });
    return () => { stale = true; };
  }, [helper, kind]);

  const apply = async (href: string | null) => {
    setBusy(true); setError('');
    try {
      await helper.changeLinks(spots, href);
      onDone();
    } catch (e) {
      console.error('[editor] 링크 바꾸기 실패', e);
      setError(FAILED);
      setBusy(false);
    }
  };
  const submit = () => {
    const href = linkFor(kind, value);
    if (!href) return setError(kind === 'phone' ? '전화번호를 숫자 8자리 이상으로 적어 주세요.' : '주소를 적어 주세요.');
    void apply(href);
  };

  return (
    <div className="service-link-change" data-testid="sample-link-change">
      <p>단추·글에 걸린 {LINK[kind]}는 글을 고쳐도 그대로예요. 여기에서 바꿔 주세요 ({spots.length}곳).</p>
      <div>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) submit(); }}
          placeholder={kind === 'phone' ? '우리 학원 전화번호' : '우리 학원 주소'}
          aria-label={kind === 'phone' ? '링크에 넣을 전화번호' : '링크에 넣을 주소'}
          data-testid="sample-link-input"
        />
        <button type="button" onClick={submit} disabled={busy} data-testid="sample-link-apply">링크 바꾸기</button>
        <button type="button" onClick={() => apply(null)} disabled={busy} data-testid="sample-link-remove">링크 빼기</button>
      </div>
      {error ? <p className="service-error" role="alert">{error}</p> : null}
    </div>
  );
}

export function SampleIssuesAction({ issues, helper, onGo }: Props) {
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [error, setError] = useState('');
  // 링크를 바꾼 묶음
  const [changed, setChanged] = useState<string[]>([]);

  useEffect(() => {
    let stale = false;
    helper.locate(issues).then(
      (g) => { if (!stale) setGroups(g); },
      (e) => {
        console.error('[editor] 고칠 곳 찾기 실패', e);
        // 자리를 못 찾아도 무엇이 남았는지는 보여 준다
        if (!stale) setGroups(issues.map((i) => ({ kind: i.kind, value: i.value, places: [{ id: null, label: i.text, inText: i.where === 'text', link: null }] })));
      },
    );
    return () => { stale = true; };
  }, [issues, helper]);

  const go = async (place: Place) => {
    setError('');
    try {
      await helper.go(place.id!);
      onGo();
    } catch (e) {
      console.error('[editor] 고치러 가기 실패', e);
      setError(FAILED);
    }
  };

  return (
    <div className="service-issues" data-testid="sample-issues">
      <p className="service-error" role="alert">예시 학원 정보가 남아 있어 공개하지 않았어요. 아래를 고친 뒤 다시 공개해 주세요.</p>
      <p className="service-issues-help">‘고치러 가기’를 누르면 그 자리가 골라져요. 글은 두 번 눌러 고쳐요.</p>
      {!groups ? <p className="service-check" role="status">고칠 곳을 찾는 중이에요…</p> : null}
      {error ? <p className="service-error" role="alert">{error}</p> : null}
      {groups?.map((g) => {
        const key = `${g.kind} ${g.value}`;
        const spots = g.places.flatMap((p) => (p.link ? [p.link] : []));
        const done = changed.includes(key);
        return (
          <section key={key} data-testid="sample-group" data-kind={g.kind}>
            <h3>
              {TITLE[g.kind][0]} <b>“{g.value}”</b> {TITLE[g.kind][1]} 남아 있어요
            </h3>
            <ul>
              {g.places.map((place, i) => (
                <li key={`${place.id ?? '?'}-${i}`} data-testid="sample-place" data-link={place.link ? '1' : '0'} data-text={place.inText ? '1' : '0'}>
                  <span>
                    <small>{what(g.kind, place)}</small>
                    {short(place.label) || '(글이 없는 단추·사진)'}
                  </span>
                  {place.id === null ? null : (
                    <button type="button" onClick={() => go(place)} data-testid="sample-go">고치러 가기</button>
                  )}
                </li>
              ))}
            </ul>
            {done ? (
              <p className="service-check is-ok" role="status" data-testid="sample-link-done">링크를 바꿨어요.</p>
            ) : spots.length ? (
              <LinkChanger kind={g.kind} spots={spots} helper={helper} onDone={() => setChanged((c) => [...c, key])} />
            ) : null}
          </section>
        );
      })}
      {issues.some((i) => i.kind !== 'address') ? (
        <p className="service-issues-help">진짜 우리 학원 이름이면 ‘더보기 → 내 학원 관리’의 기본 정보에 이름·전화·주소를 적어 주세요.</p>
      ) : null}
    </div>
  );
}
