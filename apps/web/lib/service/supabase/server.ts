// 라우트 핸들러용 Supabase 서버 클라이언트. 요청의 쿠키로 세션을 읽는다.
// 토큰 갱신으로 바뀐 쿠키는 written 에 모아 두고, 호출한 쪽이 응답에 실어 보낸다(콜백·로그아웃).
// 평소 갱신은 middleware.ts 가 맡는다.
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { parseCookieHeader } from '../cookies';
import { serverSupabaseConfig } from './env';

export interface WrittenCookie {
  name: string;
  value: string;
  options?: CookieOptions;
}

/** 설정이 없으면 null */
export function supabaseForRequest(req: Request, written: WrittenCookie[] = []) {
  const cfg = serverSupabaseConfig();
  if (!cfg) return null;
  return createServerClient(cfg.url, cfg.key, {
    cookies: {
      getAll: () => parseCookieHeader(req.headers.get('cookie')),
      setAll(list) {
        written.push(...list);
      },
    },
  });
}

/** 구글 로그인된 사용자의 Supabase user id. 없거나 설정이 없으면 null. */
export async function supabaseUserIdFromRequest(req: Request): Promise<string | null> {
  const sb = supabaseForRequest(req);
  if (!sb) return null;
  const { data, error } = await sb.auth.getUser();
  if (error || !data.user) return null;
  return data.user.id;
}
