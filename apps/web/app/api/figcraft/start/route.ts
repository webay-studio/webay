// 새 편집 화면의 시작 자료 (로그인 사용자 것만, 읽기 전용).
import { readStart } from '@/lib/service/figcraft-start';
import { requireUser, withApi } from '@/lib/service/http';
import { getRecords } from '@/lib/service/db';
import { getStore } from '@/lib/service/store';

export const GET = (req: Request) =>
  withApi(async () => {
    const u = await requireUser(req);
    return Response.json(await readStart(getStore(), getRecords(), u), { headers: { 'cache-control': 'no-store' } });
  });
