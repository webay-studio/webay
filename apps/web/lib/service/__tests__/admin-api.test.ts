// /api/admin/* 라우트를 실제 요청 모양으로 불러 본다: 로그인 없음 401, 다른 사이트에서 보낸 변경 403,
// 다른 학원 계정으로 남의 자료 읽기·고치기·지우기 → 자기 것만 보이고 남의 id 는 404.
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as consult from '@/app/api/consult/[slug]/route';
import * as inquiryOne from '@/app/api/admin/inquiries/[id]/route';
import * as inquiries from '@/app/api/admin/inquiries/route';
import * as noticeOne from '@/app/api/admin/notices/[id]/route';
import * as notices from '@/app/api/admin/notices/route';
import * as password from '@/app/api/admin/password/route';
import * as photoOne from '@/app/api/admin/photos/[id]/route';
import * as photos from '@/app/api/admin/photos/route';
import * as profile from '@/app/api/admin/profile/route';
import * as texts from '@/app/api/admin/texts/route';
import { signup } from '../accounts';
import { sessionSecret, SESSION_COOKIE } from '../config';
import { publishSite } from '../publish';
import { signSession } from '../session';
import { setStoreForTest } from '../store';
import type { FileStore } from '../store/file';
import { tempStore } from './helpers';

const BASE = 'http://localhost:3000';
let store: FileStore;

beforeEach(async () => {
  store = await tempStore();
  setStoreForTest(store);
});
afterEach(() => setStoreForTest(undefined));

type Opt = { user?: string; method?: string; body?: unknown; raw?: Uint8Array; origin?: string; type?: string };
function req(path: string, o: Opt = {}): Request {
  const headers: Record<string, string> = { host: 'localhost:3000' };
  if (o.user) headers.cookie = `${SESSION_COOKIE}=${signSession(o.user, sessionSecret())}`;
  if (o.origin) headers.origin = o.origin;
  let body: BodyInit | undefined;
  if (o.raw) body = o.raw as unknown as BodyInit;
  else if (o.body !== undefined) {
    body = typeof o.body === 'string' ? o.body : JSON.stringify(o.body);
    headers['content-type'] = o.type ?? 'application/json';
  }
  return new Request(BASE + path, { method: o.method ?? 'GET', headers, body });
}
const ctx = <T extends Record<string, string>>(params: T) => ({ params: Promise.resolve(params) });
const json = async (r: Response) => ({ status: r.status, body: (await r.json()) as Record<string, any> });

describe('로그인 확인 (401)', () => {
  it('세션 없이 부르면 모든 관리 API 가 401', async () => {
    const calls: Promise<Response>[] = [
      profile.GET(req('/api/admin/profile')),
      profile.PUT(req('/api/admin/profile', { method: 'PUT', body: { 이름: 'x' } })),
      texts.GET(req('/api/admin/texts')),
      texts.PUT(req('/api/admin/texts', { method: 'PUT', body: { changes: [] } })),
      photos.GET(req('/api/admin/photos')),
      photos.POST(req('/api/admin/photos?name=a.jpg', { method: 'POST', raw: new Uint8Array([1]) })),
      photoOne.PUT(req('/api/admin/photos/main.jpg', { method: 'PUT', raw: new Uint8Array([1]) }), ctx({ id: 'main.jpg' })),
      photoOne.DELETE(req('/api/admin/photos/main.jpg', { method: 'DELETE' }), ctx({ id: 'main.jpg' })),
      notices.GET(req('/api/admin/notices')),
      notices.POST(req('/api/admin/notices', { method: 'POST', body: { 제목: 'x' } })),
      noticeOne.PUT(req('/api/admin/notices/x', { method: 'PUT', body: {} }), ctx({ id: 'x' })),
      noticeOne.DELETE(req('/api/admin/notices/x', { method: 'DELETE' }), ctx({ id: 'x' })),
      inquiries.GET(req('/api/admin/inquiries')),
      inquiryOne.PATCH(req('/api/admin/inquiries/x', { method: 'PATCH', body: { read: true } }), ctx({ id: 'x' })),
      password.POST(req('/api/admin/password', { method: 'POST', body: { current: 'a', next: 'bbbbbbbb' } })),
    ];
    for (const r of await Promise.all(calls)) {
      expect(r.status).toBe(401);
      expect((await r.json()).error).toBe('로그인이 필요해요.');
    }
  });

  it('위조한 세션도 401', async () => {
    const r = await profile.GET(new Request(BASE + '/api/admin/profile', { headers: { cookie: `${SESSION_COOKIE}=eyJ1IjoiYWxpY2UwMSJ9.fake` } }));
    expect(r.status).toBe(401);
  });
});

describe('다른 사이트에서 보낸 변경 (403)', () => {
  it('Origin 이 다른 주소(공개 학원 사이트 등)면 바꾸는 요청을 막고, 읽기는 된다', async () => {
    const evil = 'http://evil.localhost:3000';
    expect((await profile.PUT(req('/api/admin/profile', { user: 'alice01', method: 'PUT', body: { 이름: '바뀜' }, origin: evil }))).status).toBe(403);
    expect((await notices.POST(req('/api/admin/notices', { user: 'alice01', method: 'POST', body: { 제목: 'x' }, origin: evil }))).status).toBe(403);
    expect((await password.POST(req('/api/admin/password', { user: 'alice01', method: 'POST', body: {}, origin: 'null' }))).status).toBe(403);
    expect((await profile.GET(req('/api/admin/profile', { user: 'alice01', origin: evil }))).status).toBe(200);
    // 같은 주소에서 보낸 것은 된다
    const ok = await profile.PUT(req('/api/admin/profile', { user: 'alice01', method: 'PUT', body: { 이름: '예시학원' }, origin: BASE }));
    expect(ok.status).toBe(200);
    expect((await json(await profile.GET(req('/api/admin/profile', { user: 'alice01' })))).body.profile.이름).toBe('예시학원');
  });
});

describe('다른 학원 계정은 남의 자료에 닿지 못한다', () => {
  it('기본정보·문구: B 가 고쳐도 A 의 자료는 그대로', async () => {
    await profile.PUT(req('/api/admin/profile', { user: 'alice01', method: 'PUT', body: { 이름: '에이예시학원' } }));
    await texts.PUT(req('/api/admin/texts', { user: 'alice01', method: 'PUT', body: { changes: [{ id: 'home/1/제목', value: 'A 의 배너' }] } }));
    await profile.PUT(req('/api/admin/profile', { user: 'bobby01', method: 'PUT', body: { 이름: '비예시학원' } }));
    await texts.PUT(req('/api/admin/texts', { user: 'bobby01', method: 'PUT', body: { changes: [{ id: 'home/1/제목', value: 'B 의 배너' }] } }));

    const a = await json(await profile.GET(req('/api/admin/profile', { user: 'alice01' })));
    expect(a.body.profile.이름).toBe('에이예시학원');
    const at = await json(await texts.GET(req('/api/admin/texts', { user: 'alice01' })));
    expect(at.body.fields.find((f: { id: string }) => f.id === 'home/1/제목').value).toBe('A 의 배너');
  });

  it('공지: B 는 A 의 공지를 못 보고, A 의 id 로 고치기·지우기는 404', async () => {
    const made = await json(await notices.POST(req('/api/admin/notices', { user: 'alice01', method: 'POST', body: { 제목: 'A 전용 예시 공지' } })));
    expect(made.status).toBe(200);
    const id = made.body.notice.id as string;

    const bList = await json(await notices.GET(req('/api/admin/notices', { user: 'bobby01' })));
    expect(JSON.stringify(bList.body)).not.toContain('A 전용 예시 공지');
    expect((await noticeOne.PUT(req(`/api/admin/notices/${id}`, { user: 'bobby01', method: 'PUT', body: { 제목: '탈취' } }), ctx({ id }))).status).toBe(404);
    expect((await noticeOne.DELETE(req(`/api/admin/notices/${id}`, { user: 'bobby01', method: 'DELETE' }), ctx({ id }))).status).toBe(404);

    const aList = await json(await notices.GET(req('/api/admin/notices', { user: 'alice01' })));
    expect(aList.body.notices.find((n: { id: string }) => n.id === id).제목).toBe('A 전용 예시 공지');
    expect((await noticeOne.DELETE(req(`/api/admin/notices/${id}`, { user: 'alice01', method: 'DELETE' }), ctx({ id }))).status).toBe(200);
  });

  it('사진: B 는 A 가 올린 사진을 못 보고, 바꾸기·지우기·로고 지정은 404/400', async () => {
    const jpg = new Uint8Array(await sharp({ create: { width: 50, height: 50, channels: 3, background: '#000' } }).jpeg().toBuffer());
    const up = await json(await photos.POST(req('/api/admin/photos?name=alice-only.jpg', { user: 'alice01', method: 'POST', raw: jpg })));
    expect(up.status).toBe(200);
    const id = up.body.photo.id as string;

    const bList = await json(await photos.GET(req('/api/admin/photos', { user: 'bobby01' })));
    expect(bList.body.photos.some((p: { id: string }) => p.id === id)).toBe(false);
    expect((await photoOne.PUT(req(`/api/admin/photos/${id}?name=x.jpg`, { user: 'bobby01', method: 'PUT', raw: jpg }), ctx({ id }))).status).toBe(404);
    expect((await photoOne.DELETE(req(`/api/admin/photos/${id}`, { user: 'bobby01', method: 'DELETE' }), ctx({ id }))).status).toBe(404);
    expect((await photoOne.DELETE(req('/api/admin/photos/x', { user: 'bobby01', method: 'DELETE' }), ctx({ id: '../alice01/images/alice-only.jpg' }))).status).toBe(404);
    expect((await profile.PUT(req('/api/admin/profile', { user: 'bobby01', method: 'PUT', body: { 로고: id } }))).status).toBe(400);
    expect(await store.get(`sites/alice01/images/${id}`)).not.toBeNull();

    expect((await photoOne.DELETE(req(`/api/admin/photos/${id}`, { user: 'alice01', method: 'DELETE' }), ctx({ id }))).status).toBe(200);
  });

  it('상담: A 의 학원으로 온 상담은 A 만 보고, B 가 읽음 표시하면 404', async () => {
    await publishSite(store, 'alice01', 'saebom', { env: {} });
    const form = new URLSearchParams({ name: '예시 학부모', phone: '010-0000-0000', grade: '중1', message: '예시 문의' });
    const sent = await consult.POST(
      new Request(BASE + '/api/consult/saebom', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: form.toString() }),
      ctx({ slug: 'saebom' }),
    );
    expect(sent.status).toBe(200);
    expect(await sent.text()).toContain('접수됐어요');

    const bList = await json(await inquiries.GET(req('/api/admin/inquiries', { user: 'bobby01' })));
    expect(bList.body.inquiries).toEqual([]);
    const aList = await json(await inquiries.GET(req('/api/admin/inquiries', { user: 'alice01' })));
    expect(aList.body.unread).toBe(1);
    const id = aList.body.inquiries[0].id as string;
    expect((await inquiryOne.PATCH(req(`/api/admin/inquiries/${id}`, { user: 'bobby01', method: 'PATCH', body: { read: true } }), ctx({ id }))).status).toBe(404);
    const marked = await json(await inquiryOne.PATCH(req(`/api/admin/inquiries/${id}`, { user: 'alice01', method: 'PATCH', body: { read: true } }), ctx({ id })));
    expect(marked.body.inquiry.read).toBe(true);
  });

  it('비밀번호: 세션의 본인 것만 바뀐다', async () => {
    await signup(store, 'alice01', 'alice-pass-1');
    await signup(store, 'bobby01', 'bobby-pass-1');
    // B 가 A 의 비밀번호를 알아도, 바뀌는 건 B 자신의 기록 (A 의 비밀번호로는 B 확인을 통과 못함)
    const r = await json(await password.POST(req('/api/admin/password', { user: 'bobby01', method: 'POST', body: { current: 'alice-pass-1', next: 'hacked-pass-1' } })));
    expect(r.status).toBe(400);
    const ok = await json(await password.POST(req('/api/admin/password', { user: 'bobby01', method: 'POST', body: { current: 'bobby-pass-1', next: 'bobby-pass-2' } })));
    expect(ok.body).toEqual({ ok: true });
    const { login } = await import('../accounts');
    expect(await login(store, 'alice01', 'alice-pass-1')).toEqual({ id: 'alice01' });
  });
});

describe('상담 접수 API (로그인 없음)', () => {
  it('JSON 도 받고, 공개 안 된 주소·잘못된 값은 404/400', async () => {
    const post = (slug: string, body: unknown) =>
      consult.POST(new Request(`${BASE}/api/consult/${slug}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), ctx({ slug }));
    expect((await post('saebom', { name: 'a', phone: '010-0000-0000' })).status).toBe(404);
    await publishSite(store, 'alice01', 'saebom', { env: {} });
    expect((await json(await post('saebom', { name: '예시', phone: '010-0000-0000' }))).body.ok).toBe(true);
    expect((await post('saebom', { name: '', phone: '010-0000-0000' })).status).toBe(400);
    expect((await post('nobody-here', { name: 'a', phone: '010-0000-0000' })).status).toBe(404);
    // 사진 한 장 크기 확인 (공개 파일과 무관) — 업로드 API 가 줄여 저장하는지
    const big = new Uint8Array(await sharp({ create: { width: 2000, height: 3000, channels: 3, background: '#fff' } }).jpeg().toBuffer());
    const up = await json(await photos.POST(req('/api/admin/photos?name=tall.jpg', { user: 'alice01', method: 'POST', raw: big })));
    expect(up.body.resized).toBe(true);
    const meta = await sharp((await store.get('sites/alice01/images/tall.jpg'))!).metadata();
    expect(meta.height).toBe(1600);
  });
});
