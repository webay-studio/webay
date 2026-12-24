// 환경변수 읽기 한 곳. 운영(hosted) 여부, 저장소 종류, Supabase 서버 설정, 루트 도메인.
// 이 파일은 미들웨어(edge)에서도 불러오므로 node 전용 모듈을 쓰지 않는다.

export const DEFAULT_ROOT_DOMAIN = 'webay.art';

type Env = Record<string, string | undefined>;

/** 운영 환경인가: Vercel 에서 도는 중이거나 STORE=blob·supabase 면 운영으로 본다. 로컬 개발·테스트는 아니다. */
export function isHosted(env: Env = process.env): boolean {
  return env.VERCEL === '1' || env.STORE === 'blob' || env.STORE === 'supabase';
}

/** 서버 키와 URL 이 다 있을 때만 값을 준다. 키는 SUPABASE_SECRET_KEY 를 먼저, 없으면 옛 이름 SUPABASE_SERVICE_ROLE_KEY. */
export function supabaseConfig(env: Env = process.env): { url: string; key: string } | null {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = env.SUPABASE_SECRET_KEY?.trim() || env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return url && key ? { url, key } : null;
}

export type StoreKind = 'file' | 'blob' | 'supabase';

/**
 * 저장소 종류. STORE 를 적으면 그 값을 따른다.
 * STORE 가 없으면: Vercel 운영(VERCEL=1, VERCEL_ENV=production)이고 Supabase 설정이 있으면 supabase, 아니면 로컬 파일(file).
 */
export function storeKind(env: Env = process.env): StoreKind {
  const v = env.STORE?.trim();
  if (v) {
    if (v === 'file' || v === 'blob' || v === 'supabase') return v;
    throw new Error(`STORE 값은 file, blob, supabase 중 하나여야 해요. 지금: ${v}`);
  }
  return env.VERCEL === '1' && env.VERCEL_ENV === 'production' && supabaseConfig(env) ? 'supabase' : 'file';
}

/** 서브도메인의 뿌리 도메인 (예: webay.art → <slug>.webay.art) */
export function rootDomain(env: Env = process.env): string {
  return env.ROOT_DOMAIN?.trim() || DEFAULT_ROOT_DOMAIN;
}
