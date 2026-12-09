// Host 헤더에서 주소 이름(slug)을 뽑는다. 미들웨어(edge)에서도 쓰므로 node 모듈을 import 하지 않는다.
// 예: "soo.webay.art" → "soo", "soo.localhost:3000" → "soo", "www.webay.art" → null, "webay.art" → null

export function slugFromHost(hostHeader: string | null | undefined, root: string): string | null {
  if (!hostHeader) return null;
  const host = hostHeader.trim().toLowerCase().split(':')[0];
  for (const suffix of [`.${root.toLowerCase()}`, '.localhost']) {
    if (!host.endsWith(suffix)) continue;
    const label = host.slice(0, -suffix.length);
    if (!label || label.includes('.') || label === 'www') return null;
    return label;
  }
  return null;
}
