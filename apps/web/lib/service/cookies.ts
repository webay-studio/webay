// Cookie 헤더 읽기 (edge·node 공용). 이름=값 쌍 목록을 돌려준다.

export interface CookiePair {
  name: string;
  value: string;
}

export function parseCookieHeader(header: string | null | undefined): CookiePair[] {
  if (!header) return [];
  const out: CookiePair[] = [];
  for (const part of header.split(';')) {
    const at = part.indexOf('=');
    if (at <= 0) continue;
    const name = part.slice(0, at).trim();
    let value = part.slice(at + 1).trim();
    try {
      value = decodeURIComponent(value);
    } catch {
      // 깨진 인코딩은 그대로 둔다
    }
    out.push({ name, value });
  }
  return out;
}

export function cookieValue(header: string | null | undefined, name: string): string | null {
  return parseCookieHeader(header).find((c) => c.name === name)?.value ?? null;
}
