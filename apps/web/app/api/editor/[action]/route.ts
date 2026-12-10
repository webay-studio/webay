import { editorRoute } from '@/lib/service/editor';
import { requireUser, withApi } from '@/lib/service/http';
import { getRecords } from '@/lib/service/db';
import { getStore } from '@/lib/service/store';

type Ctx = { params: Promise<{ action: string }> };

const handle = (req: Request, ctx: Ctx) =>
  withApi(async () => {
    const u = await requireUser(req);
    const { action } = await ctx.params;
    return editorRoute(req, action, getStore(), getRecords(), u);
  });

export const GET = handle;
export const POST = handle;
