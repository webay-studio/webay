import { repoFor, submitInquiry } from '@/lib/service/academy';
import { ApiError } from '@/lib/service/errors';
import { getRecords } from '@/lib/service/db';
import { readJson, withApi } from '@/lib/service/http';
import { getStore } from '@/lib/service/store';

type Ctx = { params: Promise<{ slug: string }> };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const page = (title: string, msg: string, status: number) =>
  new Response(
    `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head><body style="font-family:sans-serif;padding:48px;color:#333;line-height:1.6"><h1>${esc(title)}</h1><p>${esc(msg)}</p><p><a href="/">홈으로 돌아가기</a></p></body></html>`,
    { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } },
  );

// 공개 사이트의 상담 폼이 보내는 곳 (로그인 필요 없음). 폼(application/x-www-form-urlencoded)이면 안내 페이지, JSON 이면 JSON 으로 답한다.
export async function POST(req: Request, ctx: Ctx) {
  const { slug } = await ctx.params;
  const type = req.headers.get('content-type') ?? '';
  const isForm = type.includes('application/x-www-form-urlencoded') || type.includes('multipart/form-data');
  if (!isForm) return withApi(async () => Response.json(await submitInquiry(repoFor(getStore(), getRecords()), slug, await readJson(req))));
  try {
    const fd = await req.formData();
    const body: Record<string, unknown> = {};
    fd.forEach((v, k) => {
      if (typeof v === 'string') body[k] = v;
    });
    await submitInquiry(repoFor(getStore(), getRecords()), slug, body);
    return page('상담 신청이 접수됐어요', '학원에서 확인 후 연락드릴게요. 감사합니다.', 200);
  } catch (e) {
    if (e instanceof ApiError) return page('상담 신청을 보내지 못했어요', e.message, e.status);
    console.error('[webay]', e);
    return page('상담 신청을 보내지 못했어요', '잠시 뒤 다시 해 주세요. 급하면 전화로 문의해 주세요.', 500);
  }
}
