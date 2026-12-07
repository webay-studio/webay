import { serveSite } from '@/lib/service/serve';
import { getStore } from '@/lib/service/store';

type Ctx = { params: Promise<{ slug: string; path?: string[] }> };

// 공개된 사이트 파일. 서브도메인(<slug>.webay.art)은 middleware 가 /sites/<slug>/ 로 바꿔 여기로 온다.
export async function GET(_req: Request, ctx: Ctx) {
  const { slug, path } = await ctx.params;
  return serveSite(getStore(), slug, (path ?? []).join('/'));
}
