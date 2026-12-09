import { adminApi, markInquiry } from '@/lib/service/academy';
import { readJson } from '@/lib/service/http';
import { paramOf } from '@/lib/service/academy/params';

type Ctx = { params: Promise<{ id: string }> };

// 읽음 표시: { read: true | false }
export const PATCH = (req: Request, ctx: Ctx) =>
  adminApi(req, async ({ repo, u }) => markInquiry(repo, u, paramOf((await ctx.params).id), (await readJson(req)).read));
