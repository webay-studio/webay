// 새 편집 화면의 공개: 편집기가 내보낸 HTML·사진을 이 사용자의 주소에 올린다 (/api/figcraft/upload).
import { batchAssets, type Asset } from './batch';
import { whenIdle } from './one-step';
import { errorText } from './useDraftSave';
import type { SampleIssue } from '@/lib/service/sample-scan';

type Figcraft = { execute(cmd: string, params?: unknown): Promise<any> };

const FAILED = '공개하지 못했어요. 잠시 뒤 다시 해 주세요.';

async function post(body: Record<string, unknown>): Promise<any> {
  const res = await fetch('/api/figcraft/upload', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => {
    throw new Error('연결이 잠시 끊겼어요. 잠시 뒤 다시 해 주세요.');
  });
  const json = await res.json().catch(() => ({}));
  // code·issues: 고칠 곳이 있어 거절한 경우 ('sample-left') 화면이 목록으로 보여 준다
  if (!res.ok) throw Object.assign(new Error(json.error ?? FAILED), { code: json.code as string | undefined, issues: json.issues as SampleIssue[] | undefined });
  return json;
}

export async function publishFigcraft(
  fc: Figcraft | null,
  slug: string,
  onProgress: (text: string) => void,
): Promise<{ ok: true; data: { url: string } } | { ok: false; error: string; code?: string; issues?: SampleIssue[] }> {
  if (!fc) return { ok: false, error: '편집 화면이 아직 준비되지 않았어요. 잠시 뒤 다시 눌러 주세요.' };
  try {
    onProgress('페이지를 만드는 중이에요…');
    await whenIdle(fc);
    const out = (await fc.execute('file.exportSiteHtml')) as { html: string; assets: Asset[] };
    const uploadId = crypto.randomUUID();
    onProgress('주소와 내용을 확인하는 중이에요…');
    // 서버가 먼저 검사하고, 아직 올라가지 않은 사진만 알려 준다
    const { missing } = (await post({ step: 'begin', uploadId, html: out.html, slug })) as { missing: string[] };
    const want = new Set(missing);
    const batches = batchAssets((out.assets ?? []).filter((a) => want.has(a.path)));
    for (let i = 0; i < batches.length; i++) {
      onProgress(`사진을 올리는 중이에요 (${i + 1}/${batches.length})`);
      await post({ step: 'assets', uploadId, assets: batches[i] });
    }
    onProgress('주소에 올리는 중이에요…');
    const r = await post({ step: 'finish', uploadId });
    return { ok: true, data: { url: r.url } };
  } catch (e) {
    // 원인을 콘솔에 남긴다 (화면 문장은 일반 문장일 수 있다)
    const { code, issues } = e as { code?: string; issues?: SampleIssue[] };
    // 고칠 곳이 있어 거절한 것은 고장이 아니다
    if (!issues) console.error('[editor] 공개 실패', e);
    return { ok: false, error: errorText(e, FAILED), code, issues };
  }
}
