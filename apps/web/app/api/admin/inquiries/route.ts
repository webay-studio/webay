import { adminApi, listInquiries } from '@/lib/service/academy';

// 상담 신청 목록 (새것부터, 안 읽은 수 포함)
export const GET = (req: Request) => adminApi(req, ({ repo, u }) => listInquiries(repo, u));
