import { clearSessionCookie } from '@/lib/service/session';
import { isHosted } from '@/lib/service/config';
import { withApi } from '@/lib/service/http';

export const POST = () =>
  withApi(async () => Response.json({ ok: true }, { headers: { 'set-cookie': clearSessionCookie(isHosted()) } }));
