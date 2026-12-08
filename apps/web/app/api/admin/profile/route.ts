import { adminApi, getProfile, updateProfile } from '@/lib/service/academy';
import { readJson } from '@/lib/service/http';

// 기본 정보: 학원 이름·전화·주소·운영시간·로고(사진 id)
export const GET = (req: Request) => adminApi(req, ({ repo, u }) => getProfile(repo, u).then((profile) => ({ profile })));
export const PUT = (req: Request) =>
  adminApi(req, async ({ repo, u }) => ({ profile: await updateProfile(repo, u, await readJson(req)) }));
