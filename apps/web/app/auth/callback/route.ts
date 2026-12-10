// 구글 로그인 뒤 돌아오는 곳: 코드를 세션으로 바꾸고 next(기본 편집 화면)로 보낸다.
import { NextResponse, type NextRequest } from 'next/server';
import { LOGIN_PATH, safeNextPath } from '@/lib/service/auth-paths';
import { supabaseForRequest, type WrittenCookie } from '@/lib/service/supabase/server';

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const next = safeNextPath(url.searchParams.get('next'));
  const fail = (reason: string) => NextResponse.redirect(new URL(`${LOGIN_PATH}?error=${reason}`, url.origin));

  const code = url.searchParams.get('code');
  if (!code) return fail('nocode');

  const written: WrittenCookie[] = [];
  const sb = supabaseForRequest(req, written);
  if (!sb) return fail('config');
  const { error } = await sb.auth.exchangeCodeForSession(code);
  if (error) return fail('exchange');

  const res = NextResponse.redirect(new URL(next, url.origin));
  for (const c of written) res.cookies.set(c.name, c.value, c.options);
  return res;
}
