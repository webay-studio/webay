import { adminApi, changePassword } from '@/lib/service/academy';
import { readJson } from '@/lib/service/http';

// 비밀번호 바꾸기: { current, next } (로그인은 그대로 유지된다)
export const POST = (req: Request) =>
  adminApi(req, async ({ repo, u }) => {
    const b = await readJson(req);
    return changePassword(repo, u, b.current, b.next);
  });
