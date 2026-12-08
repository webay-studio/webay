import { signup } from '@/lib/service/accounts';
import { withApi, readJson, sessionJson } from '@/lib/service/http';
import { getStore } from '@/lib/service/store';

export const POST = (req: Request) =>
  withApi(async () => {
    const body = await readJson(req);
    const user = await signup(getStore(), body.id, body.password);
    return sessionJson(user.id, { ok: true, user });
  });
