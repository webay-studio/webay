// 공개된 사이트 파일 보내기: /sites/<slug>/<경로> (서브도메인은 middleware 가 여기로 바꿔 준다).
import path from 'node:path';
import { isSlugShape } from './slug';
import { mimeOf, isSafeRelPath } from './files';
import { keys } from './sites';
import type { Store } from './store/types';

const CACHE = 'public, max-age=0, must-revalidate';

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
