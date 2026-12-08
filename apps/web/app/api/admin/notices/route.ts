import { adminApi, createNotice, listNotices } from '@/lib/service/academy';
import { readJson } from '@/lib/service/http';

// 공지·소식: 목록과 새 글
export const GET = (req: Request) => adminApi(req, ({ repo, u }) => listNotices(repo, u));
export const POST = (req: Request) => adminApi(req, async ({ repo, u }) => createNotice(repo, u, await readJson(req)));
