// 환경변수 읽기 한 곳. 운영(hosted) 여부, 저장소 종류, 루트 도메인.
// 이 파일은 미들웨어(edge)에서도 불러오므로 node 전용 모듈을 쓰지 않는다.

export const DEFAULT_ROOT_DOMAIN = 'webay.art';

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

/** 서브도메인의 뿌리 도메인 (예: webay.art → <slug>.webay.art) */
export function rootDomain(env: Env = process.env): string {
  return env.ROOT_DOMAIN?.trim() || DEFAULT_ROOT_DOMAIN;
}
