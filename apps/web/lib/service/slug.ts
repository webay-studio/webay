// 주소 이름(slug) 규칙과 금지어. <slug>.webay.art 의 앞부분이 된다.

export const SLUG_MIN = 3;
export const SLUG_MAX = 30;

/** 쓸 수 없는 이름: 서비스·시스템 경로와 흔한 예약어 */
export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  'www', 'demo', 'admin', 'api', 'app', 'mail', 'studio', 'login', 'signup', 'my', 'static', 'assets',
  'blog', 'help', 'support', 'dev', 'test', 'vercel', 'webay', 'root', 'ftp', 'smtp', 'cdn', 'img', 'images',
  'files', 'upload', 'uploads', 'sites', 'site', 'published', 'preview', 'editor', 'publish', 'auth', 'account',
  'accounts', 'status', 'docs', 'new', 'null', 'undefined', 'localhost', 'noreply', 'email', 'staging', 'prod',
  'production', 'mypage', 'logout', 'settings', 'home', 'index',
]);

/** 맞으면 null, 틀리면 한국어 이유 */
export function slugProblem(slug: unknown): string | null {
  if (typeof slug !== 'string' || !slug) return '주소 이름을 적어 주세요.';
  if (slug.length < SLUG_MIN || slug.length > SLUG_MAX) return `주소 이름은 ${SLUG_MIN}~${SLUG_MAX}자로 적어 주세요.`;
  if (!/^[a-z0-9-]+$/.test(slug)) return '주소 이름은 소문자 영문·숫자·하이픈(-)만 쓸 수 있어요.';
  if (slug.startsWith('-') || slug.endsWith('-')) return '주소 이름은 하이픈(-)으로 시작하거나 끝낼 수 없어요.';
  if (RESERVED_SLUGS.has(slug)) return '이 주소 이름은 쓸 수 없어요. 다른 이름을 골라 주세요.';
  return null;
}

/** 주소 형식만 본다 (금지어는 안 봄). 읽기 경로에서 값이 안전한 모양인지 확인할 때 쓴다. */
export const isSlugShape = (slug: string): boolean =>
  slug.length >= SLUG_MIN && slug.length <= SLUG_MAX && /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(slug);
