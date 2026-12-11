import { requireUser, withApi } from '@/lib/service/http';
import { getStore } from '@/lib/service/store';
import { readPreview } from '@/lib/service/sites';

type Ctx = { params: Promise<{ file: string[] }> };

// 미리보기 파일 (사진 포함). 로그인한 사용자 자신의 것만 나온다.
export const GET = (req: Request, ctx: Ctx) =>
  withApi(async () => {
    const u = await requireUser(req);
    const { file } = await ctx.params;
    const hit = await readPreview(getStore(), u, file.join('/'));
    if (!hit) return new Response('없는 파일', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    return new Response(hit.body as unknown as BodyInit, { headers: { 'content-type': hit.type, 'cache-control': 'no-store' } });
  });
