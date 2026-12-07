// 환경변수 읽기 한 곳. 운영(hosted) 여부, 저장소 종류, 세션 비밀값, 루트 도메인.
// 이 파일은 미들웨어(edge)에서도 불러오므로 node 전용 모듈을 쓰지 않는다.

export const SESSION_COOKIE = 'webay_session';
export const DEFAULT_ROOT_DOMAIN = 'webay.art';
const DEV_SESSION_SECRET = 'webay-local-dev-only-secret-do-not-use-in-production';

type Env = Record<string, string | undefined>;

/** 운영 환경인가: Vercel 에서 도는 중이거나 STORE=blob 이면 운영으로 본다. 로컬 개발·테스트는 아니다. */
export function isHosted(env: Env = process.env): boolean {
  return env.VERCEL === '1' || env.STORE === 'blob';
}

/** 저장소 종류. 기본은 로컬 파일(file). */
export function storeKind(env: Env = process.env): 'file' | 'blob' {
  const v = (env.STORE ?? 'file').trim();
  if (v === 'file' || v === 'blob') return v;
  throw new Error(`STORE 값은 file 또는 blob 이어야 해요. 지금: ${v}`);
}

/** 세션 서명 비밀값. 운영에서 없으면 오류, 로컬에서는 개발용 값을 쓴다. */
export function sessionSecret(env: Env = process.env): string {
  const s = env.SESSION_SECRET?.trim();
  if (s) return s;
  if (isHosted(env)) throw new Error('SESSION_SECRET 환경변수가 없어요. 운영에서는 반드시 설정해야 해요.');
  return DEV_SESSION_SECRET;
}

/** 서브도메인의 뿌리 도메인 (예: webay.art → <slug>.webay.art) */
export function rootDomain(env: Env = process.env): string {
  return env.ROOT_DOMAIN?.trim() || DEFAULT_ROOT_DOMAIN;
}
