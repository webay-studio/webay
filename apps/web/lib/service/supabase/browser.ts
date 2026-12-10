// 브라우저용 Supabase 클라이언트 (로그인 화면이 구글 로그인을 시작할 때 쓴다).
// 주의: Next 는 process.env.NEXT_PUBLIC_* 를 글자 그대로 찾아 넣으므로 아래 접근은 점 표기로 고정한다.
import { createBrowserClient } from '@supabase/ssr';
import { pickSupabaseConfig } from './env';

/** 설정이 없으면 null */
export function createBrowserSupabase() {
  const cfg = pickSupabaseConfig(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
  return cfg ? createBrowserClient(cfg.url, cfg.key) : null;
}
