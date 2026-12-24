// 미리보기용 순수 함수 (브라우저 밖에서도 시험할 수 있게 page 밖에 둔다).
// 편집기 내보내기 HTML 은 사진을 assets/<이름> 상대 주소로 적는다. 미리보기는 서버에 올리지 않고,
// 그 자리에 브라우저가 만든 blob 주소를 넣어 보여 준다.

import { drawGeneration, isDrawing, whenIdle } from './one-step';

export type PreviewAsset = { path: string; data: string };

const MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
};

/** 사진 이름의 확장자로 종류를 정한다. 모르는 확장자는 null (미리보기에서 건너뛴다). */
export function assetMime(path: string): string | null {
  const ext = path.split('.').pop()?.toLowerCase() ?? '';
  return MIME[ext] ?? null;
}

// 앞에 이름 글자가 붙은 경우(myassets/…)는 사진 주소가 아니다
const REF = /(?<![A-Za-z0-9._/-])assets\/[A-Za-z0-9._/-]+/g;

/**
 * HTML 안의 assets/… 주소를 toUrl(사진) 이 돌려준 주소로 바꾼다.
 * 목록에 없는 주소는 그대로 둔다 (깨진 그림으로 보인다).
 */
export function bindAssetUrls(html: string, assets: PreviewAsset[], toUrl: (a: PreviewAsset) => string): string {
  const byPath = new Map(assets.map((a) => [a.path, a]));
  return html.replace(REF, (ref) => {
    const hit = byPath.get(ref);
    return hit ? toUrl(hit) : ref;
  });
}

type ExportingFigcraft = { execute(cmd: string, params?: unknown): Promise<any> };

/**
 * 편집기 내용을 미리보기용 HTML 로 만든다 (서버에 올리지 않는다).
 * file.exportSiteHtml 결과(올리기와 같은 HTML)의 사진 주소를 blob 주소로 바꾼다.
 * revoke() 를 부르면 만든 blob 주소를 모두 버린다 (미리보기가 사라질 때 부른다).
 */
export async function buildPreviewSrcDoc(fc: ExportingFigcraft): Promise<{ srcDoc: string; revoke: () => void }> {
  // 템플릿을 그려 보이는 중이면 다 된 뒤에 만든다. 만드는 동안 그리기가 시작됐으면 다시 만든다.
  let out: { html: string; assets?: PreviewAsset[] };
  for (;;) {
    await whenIdle(fc);
    const before = drawGeneration(fc);
    out = (await fc.execute('file.exportSiteHtml')) as typeof out;
    if (drawGeneration(fc) === before && !isDrawing(fc)) break;
  }
  const list = out.assets ?? [];
  const made: string[] = [];
  const blobs = new Map<string, string>();
  for (const a of list) {
    const type = assetMime(a.path);
    if (!type) continue;
    const bytes = Uint8Array.from(atob(a.data), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type }));
    made.push(url);
    blobs.set(a.path, url);
  }
  const srcDoc = bindAssetUrls(out.html, list, (a) => blobs.get(a.path) ?? a.path);
  return { srcDoc, revoke: () => { for (const u of made) URL.revokeObjectURL(u); } };
}
