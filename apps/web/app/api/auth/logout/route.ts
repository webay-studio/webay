// 로그아웃: Supabase 세션을 끊고(쿠키 지움), 시험용 가짜 로그인 쿠키와 옛 webay_session 쿠키도 지운다.
import { NextResponse } from 'next/server';
import { clearFakeCookie } from '@/lib/service/auth-fake';
import { supabaseForRequest, type WrittenCookie } from '@/lib/service/supabase/server';

export async function POST(req: Request) {
  const written: WrittenCookie[] = [];
  try {
    await supabaseForRequest(req, written)?.auth.signOut();
  } catch (e) {
    console.error('[webay] signOut', e);
  }
  const res = NextResponse.json({ ok: true });
  for (const c of written) res.cookies.set(c.name, c.value, c.options);
  res.headers.append('set-cookie', clearFakeCookie());
  res.headers.append('set-cookie', 'webay_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
  return res;
}
