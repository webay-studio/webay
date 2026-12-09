import { adminApi, listPhotos, uploadPhoto } from '@/lib/service/academy';
import { readBytes } from '@/lib/service/http';

// 사진 모음: 목록(쓰인 곳 포함), 올리기(본문 = 사진 파일 그대로, ?name=파일이름)
export const GET = (req: Request) => adminApi(req, ({ repo, u }) => listPhotos(repo, u));
export const POST = (req: Request) =>
  adminApi(req, async ({ repo, u }) => uploadPhoto(repo, u, new URL(req.url).searchParams.get('name') ?? 'image.jpg', await readBytes(req)));
