import { adminApi, deleteNotice, updateNotice } from '@/lib/service/academy';
import { readJson } from '@/lib/service/http';
import { paramOf } from '@/lib/service/academy/params';

type Ctx = { params: Promise<{ id: string }> };

export const PUT = (req: Request, ctx: Ctx) =>
  adminApi(req, async ({ repo, u }) => updateNotice(repo, u, paramOf((await ctx.params).id), await readJson(req)));
export const DELETE = (req: Request, ctx: Ctx) => adminApi(req, async ({ repo, u }) => deleteNotice(repo, u, paramOf((await ctx.params).id)));
