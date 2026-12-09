import { adminApi, deletePhoto, replacePhoto } from '@/lib/service/academy';
import { readBytes } from '@/lib/service/http';
import { paramOf } from '@/lib/service/academy/params';

type Ctx = { params: Promise<{ id: string }> };

// 사진 바꾸기(본문 = 새 사진 파일, ?name=새 파일 이름)와 지우기
export const PUT = (req: Request, ctx: Ctx) =>
  adminApi(req, async ({ repo, u }) => {
    const id = paramOf((await ctx.params).id);
    return replacePhoto(repo, u, id, new URL(req.url).searchParams.get('name') ?? id, await readBytes(req));
  });
export const DELETE = (req: Request, ctx: Ctx) => adminApi(req, async ({ repo, u }) => deletePhoto(repo, u, paramOf((await ctx.params).id)));
