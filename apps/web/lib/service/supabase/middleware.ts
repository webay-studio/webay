// 미들웨어용: 요청 쿠키의 Supabase 세션을 확인하고, 토큰이 갱신되면 응답 쿠키에 담는다.
// Supabase 쿠키(이름이 sb- 로 시작)가 없으면 Supabase 를 부르지 않는다 → 비로그인 방문은 빠르고, 설정이 없어도 죽지 않는다.
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { serverSupabaseConfig } from './env';

export async function refreshSupabaseSession(req: NextRequest): Promise<{ response: NextResponse; userId: string | null }> {
  let response = NextResponse.next({ request: req });
  const cfg = serverSupabaseConfig();
  if (!cfg || !req.cookies.getAll().some((c) => c.name.startsWith('sb-'))) return { response, userId: null };

  const supabase = createServerClient(cfg.url, cfg.key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll(list) {
        for (const { name, value } of list) req.cookies.set(name, value);
        response = NextResponse.next({ request: req });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  const { data, error } = await supabase.auth.getUser();
  return { response, userId: error ? null : (data.user?.id ?? null) };
}
