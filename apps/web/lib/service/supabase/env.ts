// Supabase 연결 값을 고르는 한 곳. 공개키는 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY 를 먼저 보고, 없으면 옛 이름 NEXT_PUBLIC_SUPABASE_ANON_KEY 를 쓴다.
// 값이 없으면 null: 호출하는 쪽은 로그인 안 된 것으로 보고 앱은 계속 돈다.

export interface SupabaseConfig {
  url: string;
  key: string;
}

export function pickSupabaseConfig(url: string | undefined, key: string | undefined): SupabaseConfig | null {
  const u = url?.trim();
  const k = key?.trim();
  if (!u || !k) return null;
  return { url: u, key: k };
}

/** 서버 쪽(라우트·미들웨어): 실행 때 환경변수에서 읽는다. */
export function serverSupabaseConfig(): SupabaseConfig | null {
  return pickSupabaseConfig(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}
