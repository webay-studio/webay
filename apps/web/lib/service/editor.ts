// 편집기 API 의 분기: 기존 editor/server.js 와 같은 이름·같은 요청/응답 모양.
// export·reveal 은 웹에서 필요 없어 뺐다(저장 후 공개를 쓴다).
import { ApiError } from './errors';
import { readBytes, readJson } from './http';
import type { Records } from './db';
import type { Store } from './store/types';
import * as sites from './sites';

const ROUTES: Record<string, 'GET' | 'POST'> = {
  schema: 'GET',
  state: 'GET',
  designs: 'GET',
  reset: 'POST',
  'design-previews': 'POST',
  'design-apply': 'POST',
  'design-sample': 'GET',
  render: 'POST',
  thumb: 'POST',
  upload: 'POST',
  save: 'POST',
};

export async function editorRoute(req: Request, action: string, store: Store, records: Records, u: string): Promise<Response> {
  const method = ROUTES[action];
  if (!method) throw new ApiError(404, '없는 기능이에요.');
  if (req.method !== method) throw new ApiError(405, '지원하지 않는 요청 방식이에요.');
  switch (action) {
    case 'schema':
      return Response.json(sites.schema());
    case 'state':
      return Response.json(await sites.loadState(store, records, u));
    case 'reset':
      return Response.json(await sites.resetSite(store, records, u));
    case 'designs':
      return Response.json(sites.designs());
    case 'design-previews': {
      const b = await readJson(req);
      return Response.json(sites.designPreviews(b.site, b.academy, b.ids));
    }
    case 'design-apply': {
      const b = await readJson(req);
      return Response.json(await sites.designApply(store, u, b.site, b.academy, b.id, { 영역순서: b.영역순서, 지워도됨: b.지워도됨 }));
    }
    case 'design-sample': {
      const q = new URL(req.url).searchParams;
      const hit = await sites.designSample(q.get('id') ?? '', q.get('name') ?? '');
      if (!hit) return new Response('없는 파일', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      return new Response(hit.body as unknown as BodyInit, { headers: { 'content-type': hit.type, 'cache-control': 'no-store' } });
    }
    case 'render': {
      const b = await readJson(req);
      return Response.json(await sites.renderPreview(store, u, b.site, b.academy));
    }
    case 'thumb':
      return Response.json(await sites.thumbs(await readJson(req)));
    case 'upload': {
      const name = new URL(req.url).searchParams.get('name') ?? 'image.png';
      return Response.json(await sites.uploadImage(store, u, name, await readBytes(req)));
    }
    case 'save': {
      const b = await readJson(req);
      return Response.json(await sites.saveSite(records, u, b.site, b.academy));
    }
  }
  throw new ApiError(404, '없는 기능이에요.');
}
