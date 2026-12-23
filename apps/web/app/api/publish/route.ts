import { publicUrl, publishSite } from '@/lib/service/publish';
import { portOf, readJson, requireUser, withApi } from '@/lib/service/http';
import { getRecords } from '@/lib/service/db';
import { getStore } from '@/lib/service/store';

export const POST = (req: Request) =>
  withApi(async () => {
    const u = await requireUser(req);
    const body = await readJson(req);
    const slug = typeof body.slug === 'string' ? body.slug : '';
    const r = await publishSite(getStore(), getRecords(), u, slug, { confirm: body.confirm === true });
    return Response.json({ ok: true, url: publicUrl(r.slug, portOf(req)), slug: r.slug, publishedAt: r.publishedAt, domain: r.domain, mode: r.mode });
  });
