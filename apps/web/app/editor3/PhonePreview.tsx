'use client';

// 휴대폰 미리보기 (390 폭): 단추 줄에서 켜면 컴퓨터 편집 화면 옆에 보인다 (처음 값은 끔, 끄면 내려진다). 편집기 내용이 바뀌면 같은 방식으로 다시 그린다.
// 내보내기 결과는 미리보기 창과 같다 (preview.ts). 서버에 올리지 않는다.
// 바뀐 것 감지: 편집기 문서 목록의 '바뀜' 표시를 0.7초마다 본다.
//   - 바뀌는 동안은 1.5초마다 다시 그린다 (편집이 계속돼도 따라간다)
//   - 저장되어 '바뀜'이 꺼지면 한 번 더 그린다 (마지막 모습 보장)
//   - 문서가 바뀌면(처음 열기·복원) 바로 그린다
import { useEffect, useRef, useState } from 'react';
import { buildPreviewSrcDoc } from './preview';
import { PHONE_WIDTH } from './PreviewDialog';

type Fc = { execute(cmd: string, params?: unknown): Promise<any> };

const POLL_MS = 700;
const EMPTY_DOC = '<!doctype html><meta charset="utf-8"><body></body>';
const BUSY_REFRESH_MS = 1500;

export default function PhonePreview({ getFigcraft, ready }: { getFigcraft: () => Fc | null; ready: boolean }) {
  const [srcDoc, setSrcDoc] = useState<string | null>(null);
  const [error, setError] = useState('');
  // 편집기 조회 함수는 매 그림마다 새로 만들어진다. 최신 것을 ref 로 들고, 효과는 준비 상태가 바뀔 때만 다시 건다.
  const getRef = useRef(getFigcraft);
  useEffect(() => {
    getRef.current = getFigcraft;
  });

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    let busy = false;
    let want = false;
    let lastRun = 0;
    let wasDirty = false;
    let lastDoc = '';
    let revokePrev: (() => void) | null = null;

    const refresh = async () => {
      const fc = getRef.current();
      if (!fc) return;
      busy = true;
      lastRun = Date.now();
      try {
        const made = await buildPreviewSrcDoc(fc);
        if (!alive) {
          made.revoke();
          return;
        }
        const prev = revokePrev;
        revokePrev = made.revoke;
        setSrcDoc(made.srcDoc);
        setError('');
        // 새 화면이 그려진 뒤에 옛 사진 주소를 버린다
        if (prev) window.setTimeout(prev, 1000);
      } catch {
        if (alive) setError('휴대폰 화면을 만들지 못했어요');
      } finally {
        busy = false;
      }
    };

    const tick = async () => {
      if (busy) return;
      const fc = getRef.current();
      if (!fc) return;
      let rows: { id: number | string; dirty: boolean; active: boolean }[];
      try {
        rows = ((await fc.execute('doc.list')) ?? []) as typeof rows;
      } catch {
        return;
      }
      const active = rows.find((d) => d.active);
      const dirty = !!active?.dirty;
      const doc = String(active?.id ?? '');
      if (doc !== lastDoc) want = true;
      if (wasDirty && !dirty) want = true;
      if (dirty && Date.now() - lastRun >= BUSY_REFRESH_MS) want = true;
      lastDoc = doc;
      wasDirty = dirty;
      if (want) {
        want = false;
        void refresh();
      }
    };

    void tick();
    const timer = window.setInterval(() => void tick(), POLL_MS);
    return () => {
      alive = false;
      window.clearInterval(timer);
      revokePrev?.();
    };
  }, [ready]);

  return (
    <aside className="e3-phone" data-testid="editor3-phone-preview" aria-label="휴대폰 미리보기">
      <div className="e3-phone-head">
        <span className="e3-phone-title">휴대폰</span>
        <small>390 폭 · 미리보기</small>
      </div>
      <div className="e3-phone-stage">
        {srcDoc === null && (
          <p className="e3-phone-wait" role="status">
            {error || '휴대폰 화면을 만드는 중이에요…'}
          </p>
        )}
        {/* 틀은 처음부터 그려 둔다 (빈 편집 화면에서도 나란히 보인다). 내용은 만들어지면 채운다. */}
        <iframe
          title="휴대폰 미리보기 화면"
          data-testid="editor3-phone-frame"
          srcDoc={srcDoc ?? EMPTY_DOC}
          /* 스크립트는 막고(allow-scripts 없음), 같은 출처만 허용한다. 빈 sandbox 면 blob 사진을 못 읽는다. */
          sandbox="allow-same-origin"
          className="e3-phone-frame"
          style={{ width: PHONE_WIDTH }}
        />
      </div>
    </aside>
  );
}
