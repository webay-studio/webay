// 공개된 사이트 파일 보내기: /sites/<slug>/<경로> (서브도메인은 middleware 가 여기로 바꿔 준다).
import path from 'node:path';
import { isSlugShape } from './slug';
import { mimeOf, isSafeRelPath } from './files';
import { keys } from './sites';
import type { Store } from './store/types';

// CDN은 60초 동안 저장본을 들고 있고(s-maxage), 그 뒤에도 옛 내용을 잠깐 보여 주며 새 내용을 다시 받는다(stale-while-revalidate).
// 그래서 다시 공개하면 1분 안에 새 내용이 보인다. 사진도 같은 값을 쓴다: 같은 주소에 다른 사진이 덮어써지거나
// 지웠다가 같은 이름으로 다시 올라올 수 있어(sites.ts·academy/repository.ts), 사진만 길게 캐시하면 옛 사진이 오래 남는다.
const CACHE ='public, max-age=0, s-maxage=60, stale-while-revalidate=86400';

/** 찾는 순서: 정확한 파일 → 확장자 없으면 <경로>.html → <경로>/index.html. 폴더 끝은 index.html. */
export function candidatesOf(rel: string): string[] {
  const base = rel.replace(/\/+$/, '');
  if (!base) return ['index.html'];
  if (path.posix.extname(base)) return [base];
  return [base, `${base}.html`, `${base}/index.html`];
}

export async function serveSite(store: Store, slug: string, rel: string): Promise<Response> {
  if (isSlugShape(slug)) {
    for (const c of candidatesOf(rel)) {
      if (!isSafeRelPath(c)) continue;
      const body = await store.get(keys.published(slug, c));
      if (body) return new Response(body as unknown as BodyInit, { headers: { 'content-type': mimeOf(c), 'cache-control': CACHE } });
    }
  }
  return notFoundPage();
}

export function notFoundPage(): Response {
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>페이지를 찾을 수 없어요</title></head><body style="font-family:sans-serif;padding:48px;color:#333"><h1>이 주소의 페이지를 찾을 수 없어요</h1><p>주소를 다시 확인하거나, 사이트를 아직 공개하지 않았다면 공개한 뒤 다시 들어와 주세요.</p></body></html>`;
  return new Response(html, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
