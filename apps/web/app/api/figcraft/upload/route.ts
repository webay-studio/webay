// figcraft 올리기 API. 로그인한 사용자만 쓴다. 본문의 step 으로 검사(begin) → 사진 조각(assets) → 공개(finish)를 나눈다.
import { ApiError } from '@/lib/service/errors';
import { beginUpload, finishUpload, uploadAssets } from '@/lib/service/figcraft-upload';
import { publicUrl } from '@/lib/service/publish';
import { portOf, readJson, requireUser, withApi } from '@/lib/service/http';
import { getRecords } from '@/lib/service/db';
import { newEditorPublishLocked, PUBLISH_LOCKED_MESSAGE } from '@/lib/service/publish-lock';
import { getStore } from '@/lib/service/store';

export const POST = (req: Request) =>
  withApi(async () => {
    const u = await requireUser(req);
    // 잠겨 있으면 검사(begin)·사진(assets)·공개(finish)를 모두 받지 않는다. 아무 파일도 쓰기 전에 거절한다.
    if (newEditorPublishLocked()) throw new ApiError(403, PUBLISH_LOCKED_MESSAGE, 'publish-locked');
    const body = await readJson(req);
    if (body.step === 'begin') {
      return Response.json(await beginUpload(getStore(), getRecords(), u, body));
    }
    if (body.step === 'assets') {
      return Response.json(await uploadAssets(getStore(), u, body.uploadId, body.assets));
    }
    if (body.step === 'finish') {
      const r = await finishUpload(getStore(), getRecords(), u, body);
      return Response.json({ ok: true, url: publicUrl(r.slug, portOf(req)), ...r });
    }
    throw new ApiError(400, '올리기 단계가 올바르지 않아요.');
  });
