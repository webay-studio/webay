// <slug>.webay.art (또는 <slug>.localhost) 로 들어오면 /sites/<slug>/<경로> 로 바꿔 준다.
// www 와 루트 도메인, /demo 등 나머지는 그대로 둔다. 상담 접수(/api/consult/...)도 그대로 둔다.
import { NextResponse, type NextRequest } from 'next/server';
import { rootDomain } from './lib/service/config';
import { slugFromHost } from './lib/service/host';

export function middleware(req: NextRequest) {
  const slug = slugFromHost(req.headers.get('host'), rootDomain());
  if (!slug) return NextResponse.next();
  // 공개 사이트의 상담 폼은 같은 주소의 /api/consult/<slug> 로 보낸다 → 바꾸지 않고 API 로 보낸다.
  if (req.nextUrl.pathname.startsWith('/api/consult/')) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = `/sites/${slug}${req.nextUrl.pathname === '/' ? '' : req.nextUrl.pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
