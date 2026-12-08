import { adminApi, listTexts, updateTexts } from '@/lib/service/academy';
import { readJson } from '@/lib/service/http';

// 문구 관리: 페이지·영역별 글 필드 목록과 고치기
export const GET = (req: Request) => adminApi(req, ({ repo, u }) => listTexts(repo, u));
export const PUT = (req: Request) => adminApi(req, async ({ repo, u }) => updateTexts(repo, u, (await readJson(req)).changes));
