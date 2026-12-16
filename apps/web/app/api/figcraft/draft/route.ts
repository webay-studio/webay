// figcraft 편집 화면 자동 저장(초안) API. 로그인한 사용자 본인 것만 읽고 쓴다.
// GET: 초안 기록(없으면 {draft:null}). GET ?part=<번호>&rev=<번호>: 조각 하나(글자).
// POST: step=part 로 조각 쓰기, step=commit 로 새 초안으로 바꾸기.
import { ApiError } from '@/lib/service/errors';
import { commitDraft, readDraftMeta, readDraftPart, savePart } from '@/lib/service/figcraft-draft';
import { readJson, requireUser, withApi } from '@/lib/service/http';
import { getStore } from '@/lib/service/store';

const NO_STORE = { 'cache-control': 'no-store' };

export const GET = (req: Request) =>
  withApi(async () => {
    const u = await requireUser(req);
    const url = new URL(req.url);
    const store = getStore();
    const part = url.searchParams.get('part');
    if (part === null) {
      return Response.json({ draft: await readDraftMeta(store, u) }, { headers: NO_STORE });
    }
    const text = await readDraftPart(store, u, url.searchParams.get('rev'), part);
    return new Response(text, { headers: { ...NO_STORE, 'content-type': 'text/plain; charset=utf-8' } });
  });

export const POST = (req: Request) =>
  withApi(async () => {
    const u = await requireUser(req);
    const body = await readJson(req);
    if (body.step === 'part') return Response.json(await savePart(getStore(), u, body), { headers: NO_STORE });
    if (body.step === 'commit') {
      const draft = await commitDraft(getStore(), u, body);
      return Response.json({ ok: true, savedAt: draft.savedAt }, { headers: NO_STORE });
    }
    throw new ApiError(400, '저장 단계가 올바르지 않아요.');
  });
