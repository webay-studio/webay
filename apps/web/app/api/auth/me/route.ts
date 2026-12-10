import { withApi, currentUser, portOf } from '@/lib/service/http';
import { getStore } from '@/lib/service/store';
import { siteSummary } from '@/lib/service/publish';

export const GET = (req: Request) =>
  withApi(async () => {
    const u = await currentUser(req);
    if (!u) return Response.json({ user: null, site: { slug: null, publishedAt: null, url: null } });
    return Response.json({ user: { id: u }, site: await siteSummary(getStore(), u, portOf(req)) });
  });
