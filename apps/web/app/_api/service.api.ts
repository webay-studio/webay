// 서비스 뒷단(계정·공개) 호출 모음. 계약: 성공은 JSON, 실패는 {error:'한국어'} + 4xx.
// 뒷단이 아직 없을 때는 화면이 네트워크 오류 문장을 보여 준다.

export type Me = {
  user: { id: string } | null;
  site: { slug: string | null; publishedAt: string | null; url: string | null };
};

export type ApiResult<T = Record<string, unknown>> = { ok: true; data: T } | { ok: false; error: string; code?: string };

const NETWORK_ERROR = '연결이 잠시 끊겼어요. 잠시 뒤 다시 해 주세요.';

async function call<T>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      credentials: 'same-origin',
      ...init,
      headers: init?.body ? { 'content-type': 'application/json', ...(init.headers ?? {}) } : init?.headers,
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) return { ok: false, error: typeof data.error === 'string' ? data.error : NETWORK_ERROR, code: typeof data.code === 'string' ? data.code : undefined };
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, error: NETWORK_ERROR };
  }
}

const post = (url: string, body?: unknown) =>
  call(url, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });

export const getMe = () => call<Me>('/api/auth/me');
export const logout = () => post('/api/auth/logout');

export const checkSlug = (slug: string) =>
  call<{ ok: boolean; code?: 'taken' | 'bad'; reason?: string }>(`/api/publish/check?slug=${encodeURIComponent(slug)}`);
// confirm: 새 편집 화면에서 공개한 홈페이지를 예전 디자인으로 덮어도 된다는 확인 (없으면 code 'new-editor' 로 거절된다)
export const publish = (slug: string, confirm?: boolean) => post('/api/publish', { slug, confirm }) as Promise<ApiResult<{ ok: boolean; url: string }>>;
