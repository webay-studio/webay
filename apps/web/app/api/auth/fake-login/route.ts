// 시험용 가짜 로그인 (WEBAY_FAKE_AUTH=1 이고 운영이 아닐 때만 열린다. 그 밖에서는 404).
// 사용: GET /api/auth/fake-login?user=<id>  → 쿠키 webay_fake_user=<id> 를 심고 {ok, user:{id}} 를 돌려준다.
import { fakeAuthEnabled, fakeLoginCookie, isValidFakeId } from '@/lib/service/auth-fake';
import { jsonError } from '@/lib/service/http';

export function GET(req: Request) {
  if (!fakeAuthEnabled()) return jsonError(404, '없는 주소예요.');
  const id = new URL(req.url).searchParams.get('user') ?? '';
  if (!isValidFakeId(id)) return jsonError(400, 'user 에 영문·숫자·-·_ 로 된 id 를 적어 주세요.');
  return Response.json({ ok: true, user: { id } }, { headers: { 'set-cookie': fakeLoginCookie(id) } });
}
