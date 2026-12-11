import { checkSlug } from '@/lib/service/publish';
import { requireUser, withApi } from '@/lib/service/http';
import { getRecords } from '@/lib/service/db';
import { getStore } from '@/lib/service/store';

export const GET = (req: Request) =>
  withApi(async () => {
    const u = await requireUser(req);
    const slug = new URL(req.url).searchParams.get('slug') ?? '';
    return Response.json(await checkSlug(getRecords(), u, slug));
  });
