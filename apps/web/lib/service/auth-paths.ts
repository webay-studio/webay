// 로그인 뒤 돌아갈 주소와 로그인이 필요한 화면 목록. edge·브라우저 공용이라 node 모듈을 쓰지 않는다.

export const DEFAULT_AFTER_LOGIN = '/my';
export const LOGIN_PATH = '/login';

/** 로그인 필요한 화면 (미들웨어가 막는다). API 는 각자 401 을 낸다. */
export function isProtectedPath(pathname: string): boolean {
  return pathname === '/my' || pathname.startsWith('/my/') || pathname === '/editor3' || pathname.startsWith('/editor3/');
}

/**
 * next 값이 이 사이트 안의 경로(/로 시작)일 때만 쓴다. 다른 사이트로 보내는 값(//, http:, \)은 버린다.
 */
export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return DEFAULT_AFTER_LOGIN;
  return value;
}
