import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import {
  changePassword, createNotice, deleteNotice, deletePhoto, getProfile, listInquiries, listNotices, listPhotos, listTexts,
  markInquiry, prepareForPublish, replacePhoto, repoFor, submitInquiry, updateNotice, updateProfile, updateTexts, uploadPhoto,
  type InquirySink, type Inquiry,
} from '../academy';
import { login, signup } from '../accounts';
import { publishSite } from '../publish';
import { keys } from '../sites';
import { tempStore } from './helpers';

const ENV = {};
const text = (b: Uint8Array | null) => new TextDecoder().decode(b ?? new Uint8Array());
const jpeg = (w: number, h: number) => sharp({ create: { width: w, height: h, channels: 3, background: '#88aacc' } }).jpeg().toBuffer().then((b) => new Uint8Array(b));

async function setup() {
  const store = await tempStore();
  const repo = repoFor(store);
  return { store, repo };
}

describe('기본 정보', () => {
  it('읽고 고치면 편집 내용(학원 자료)에 저장된다', async () => {
    const { repo } = await setup();
    const p = await getProfile(repo, 'alice01');
    expect(p.이름).toBe('새봄학원');
    expect(p.로고).toBe('logo.svg');
    const next = await updateProfile(repo, 'alice01', { 이름: '가나다학원', 전화: '02-000-0000', 운영시간: '평일 13:00~21:00' });
    expect(next).toMatchObject({ 이름: '가나다학원', 전화: '02-000-0000', 주소: p.주소, 운영시간: '평일 13:00~21:00', 로고: 'logo.svg' });
    expect((await repo.loadDocs('alice01')).academy.이름).toBe('가나다학원');
  });

  it('필수 칸을 비우거나 없는 사진을 로고로 고르면 400', async () => {
    const { repo } = await setup();
    await expect(updateProfile(repo, 'alice01', { 이름: '  ' })).rejects.toMatchObject({ status: 400 });
    await expect(updateProfile(repo, 'alice01', { 로고: 'nope.png' })).rejects.toMatchObject({ status: 400 });
    await expect(updateProfile(repo, 'alice01', { 로고: '../bobby01/images/logo.svg' })).rejects.toMatchObject({ status: 400 });
    expect((await updateProfile(repo, 'alice01', { 로고: null })).로고).toBeNull();
  });
});

describe('문구 관리', () => {
  it('페이지·영역별 글 칸을 뽑고, 고치면 화면 정의에 반영된다', async () => {
    const { repo } = await setup();
    const { fields } = await listTexts(repo, 'alice01');
    const banner = fields.find((f) => f.id === 'home/1/제목')!;
    expect(banner).toMatchObject({ pageId: 'home', block: '메인배너', type: 'text' });
    expect(banner.value).toContain('새봄');
    const intro = fields.find((f) => f.id === 'home/1/본문')!;
    expect(intro.value).toBeNull();
    expect(intro.default).toBe('{학원.소개}');
    expect(intro.shown).toContain('스스로 공부하는 힘');
    expect(fields.find((f) => f.id === 'about/제목')?.value).toBe('학원 소개');

    const r = await updateTexts(repo, 'alice01', [
      { id: 'home/1/제목', value: '예시 배너 제목' },
      { id: 'home/1/본문', value: '예시 소개 글' },
      { id: 'about/제목', value: '우리 학원' },
    ]);
    expect(r.fields.find((f) => f.id === 'home/1/제목')?.value).toBe('예시 배너 제목');
    const { site } = await repo.loadDocs('alice01');
    const home = (site.페이지 as { 섹션: { props?: Record<string, unknown> }[] }[])[0]!;
    expect(home.섹션[1]!.props).toMatchObject({ 제목: '예시 배너 제목', 본문: '예시 소개 글', 사진: 'images/main.jpg' });

    // 비우면 기본값으로 돌아간다
    await updateTexts(repo, 'alice01', [{ id: 'home/1/본문', value: null }]);
    const again = (await listTexts(repo, 'alice01')).fields.find((f) => f.id === 'home/1/본문')!;
    expect(again.value).toBeNull();
  });

  it('없는 칸·글이 아닌 칸은 404, 잘못된 값은 400', async () => {
    const { repo } = await setup();
    await expect(updateTexts(repo, 'alice01', [{ id: 'nope/0/제목', value: 'x' }])).rejects.toMatchObject({ status: 404 });
    await expect(updateTexts(repo, 'alice01', [{ id: 'home/1/사진', value: 'x' }])).rejects.toMatchObject({ status: 404 });
    await expect(updateTexts(repo, 'alice01', [{ id: 'home/1/제목', value: 3 }])).rejects.toMatchObject({ status: 400 });
    await expect(updateTexts(repo, 'alice01', [{ id: 'home/제목', value: '' }])).rejects.toMatchObject({ status: 400 });
    await expect(updateTexts(repo, 'alice01', [])).rejects.toMatchObject({ status: 400 });
  });
});

describe('사진 모음', () => {
  it('쓰인 곳을 계산한다 (직접 넣은 사진, 학원 자료, 학원 자료를 가져다 쓰는 블록)', async () => {
    const { repo } = await setup();
    const { photos } = await listPhotos(repo, 'alice01');
    const main = photos.find((p) => p.id === 'main.jpg')!;
    expect(main.url).toBe('/api/editor/preview/images/main.jpg');
    expect(main.usage.some((x) => x.pageId === 'home' && x.block === '메인배너')).toBe(true);
    const logo = photos.find((p) => p.id === 'logo.svg')!;
    expect(logo.usage.some((x) => x.label.includes('로고'))).toBe(true);
    const room = photos.find((p) => p.id === 'room1.jpg')!;
    expect(room.usage.some((x) => x.via === '학원.사진' && x.block === '갤러리')).toBe(true);
    const campus = photos.find((p) => p.id === 'campus.jpg')!;
    expect(campus.usage).toEqual([]);
  });

  it('큰 사진은 긴 변 1600px 로 줄여 올린다, 깨진 사진·다른 확장자는 400', async () => {
    const { repo } = await setup();
    const big = await jpeg(3200, 1800);
    const r = await uploadPhoto(repo, 'alice01', '교실 사진.jpg', big);
    expect(r.resized).toBe(true);
    expect(r.photo.id).toBe('교실-사진.jpg');
    const meta = await sharp(await repo.getImage('alice01', r.photo.id) as Uint8Array).metadata();
    expect(Math.max(meta.width!, meta.height!)).toBe(1600);
    expect(meta.width).toBe(1600);

    const small = await uploadPhoto(repo, 'alice01', '교실 사진.jpg', await jpeg(400, 300));
    expect(small.resized).toBe(false);
    expect(small.photo.id).toBe('교실-사진-2.jpg');

    await expect(uploadPhoto(repo, 'alice01', 'x.jpg', new Uint8Array([1, 2, 3]))).rejects.toMatchObject({ status: 400 });
    await expect(uploadPhoto(repo, 'alice01', 'x.html', big)).rejects.toMatchObject({ status: 400 });
  });

  it('바꾸기는 같은 id 를 유지하고, 다른 형식이면 그 형식으로 바꿔 저장한다', async () => {
    const { repo } = await setup();
    const png = new Uint8Array(await sharp({ create: { width: 2000, height: 2000, channels: 3, background: '#ff0000' } }).png().toBuffer());
    const r = await replacePhoto(repo, 'alice01', 'main.jpg', 'new.png', png);
    expect(r.photo.id).toBe('main.jpg');
    expect(r.photo.usage.length).toBeGreaterThan(0);
    const meta = await sharp(await repo.getImage('alice01', 'main.jpg') as Uint8Array).metadata();
    expect(meta.format).toBe('jpeg');
    expect(meta.width).toBe(1600);
    await expect(replacePhoto(repo, 'alice01', 'nope.jpg', 'a.jpg', png)).rejects.toMatchObject({ status: 404 });
    await expect(replacePhoto(repo, 'alice01', 'logo.svg', 'a.png', png)).rejects.toMatchObject({ status: 400 });
  });

  it('쓰이는 사진은 지울 수 없고(409), 안 쓰는 사진은 지워진다', async () => {
    const { repo } = await setup();
    await expect(deletePhoto(repo, 'alice01', 'main.jpg')).rejects.toMatchObject({ status: 409 });
    expect(await deletePhoto(repo, 'alice01', 'campus.jpg')).toEqual({ ok: true });
    expect(await repo.getImage('alice01', 'campus.jpg')).toBeNull();
    await expect(deletePhoto(repo, 'alice01', 'campus.jpg')).rejects.toMatchObject({ status: 404 });
  });
});

describe('공지·소식', () => {
  it('처음엔 편집 내용의 공지를 가져오고, 쓰기·고치기·지우기가 학원.공지에 반영된다', async () => {
    const { repo } = await setup();
    const first = await listNotices(repo, 'alice01');
    expect(first.notices.length).toBe(3);
    expect(first.notices[0]!.고정).toBe(true);

    const { notice } = await createNotice(repo, 'alice01', { 제목: '예시 공지 하나', 글: '예시 내용', 날짜: '2026.12.08' });
    expect(notice.id).toBeTruthy();
    let academy = (await repo.loadDocs('alice01')).academy;
    expect(JSON.stringify(academy.공지)).toContain('예시 공지 하나');

    await updateNotice(repo, 'alice01', notice.id, { 제목: '예시 공지 고침', 고정: true });
    const list = (await listNotices(repo, 'alice01')).notices;
    expect(list.find((n) => n.id === notice.id)).toMatchObject({ 제목: '예시 공지 고침', 글: '예시 내용', 고정: true });

    await deleteNotice(repo, 'alice01', notice.id);
    academy = (await repo.loadDocs('alice01')).academy;
    expect(JSON.stringify(academy.공지)).not.toContain('예시 공지');
    await expect(deleteNotice(repo, 'alice01', notice.id)).rejects.toMatchObject({ status: 404 });
    await expect(createNotice(repo, 'alice01', { 제목: '' })).rejects.toMatchObject({ status: 400 });
    await expect(createNotice(repo, 'alice01', { 제목: 'a', 날짜: '12/08' })).rejects.toMatchObject({ status: 400 });
  });
});

describe('상담 신청', () => {
  it('공개된 학원 주소로만 받고, 관리자 목록·읽음 표시가 된다', async () => {
    const { store, repo } = await setup();
    await expect(submitInquiry(repo, 'saebom', { name: '홍길동', phone: '010-0000-0000' })).rejects.toMatchObject({ status: 404 });
    await publishSite(store, 'alice01', 'saebom', { env: ENV });

    const r = await submitInquiry(repo, 'saebom', { name: '예시 학부모', phone: '010-0000-0000', grade: '중2', message: '상담 원해요' });
    expect(r.ok).toBe(true);
    await expect(submitInquiry(repo, 'saebom', { name: '', phone: '010-0000-0000' })).rejects.toMatchObject({ status: 400 });
    await expect(submitInquiry(repo, 'saebom', { name: '가', phone: 'abc' })).rejects.toMatchObject({ status: 400 });
    expect((await submitInquiry(repo, 'saebom', { name: '봇', phone: '010', website: 'spam' })).id).toBe('ignored');
    await expect(submitInquiry(repo, '../x', { name: 'a', phone: '010-0000-0000' })).rejects.toMatchObject({ status: 404 });

    const list = await listInquiries(repo, 'alice01');
    expect(list.inquiries).toHaveLength(1);
    expect(list.unread).toBe(1);
    expect(list.inquiries[0]).toMatchObject({ 이름: '예시 학부모', 학년: '중2', 문의: '상담 원해요', read: false });
    const marked = await markInquiry(repo, 'alice01', r.id, true);
    expect(marked.inquiry.read).toBe(true);
    expect((await listInquiries(repo, 'alice01')).unread).toBe(0);
  });

  it('전달자(sink)를 바꿔 끼울 수 있다', async () => {
    const { store, repo } = await setup();
    await publishSite(store, 'alice01', 'saebom', { env: ENV });
    const got: [string, Inquiry][] = [];
    const sink: InquirySink = { deliver: async (owner, inq) => void got.push([owner, inq]) };
    await submitInquiry(repo, 'saebom', { name: '예시', phone: '010-1111-2222' }, sink);
    expect(got).toHaveLength(1);
    expect(got[0]![0]).toBe('alice01');
    expect((await listInquiries(repo, 'alice01')).inquiries).toHaveLength(0);
  });
});

describe('계정', () => {
  it('지금 비밀번호가 맞아야 바꾸고, 바꾼 뒤엔 새 비밀번호로 로그인된다', async () => {
    const { store, repo } = await setup();
    await signup(store, 'alice01', 'old-password-1');
    await expect(changePassword(repo, 'alice01', 'wrong-pass', 'new-password-1')).rejects.toMatchObject({ status: 400 });
    await expect(changePassword(repo, 'alice01', 'old-password-1', 'short')).rejects.toMatchObject({ status: 400 });
    expect(await changePassword(repo, 'alice01', 'old-password-1', 'new-password-1')).toEqual({ ok: true });
    await expect(login(store, 'alice01', 'old-password-1')).rejects.toMatchObject({ status: 401 });
    expect(await login(store, 'alice01', 'new-password-1')).toEqual({ id: 'alice01' });
  });
});

describe('공개하기 반영', () => {
  it('기본정보·문구·사진·공지 변경이 공개 사이트 파일에 들어가고, 상담폼은 접수 API 로 보낸다', async () => {
    const { store, repo } = await setup();
    await updateProfile(repo, 'alice01', { 이름: '예시하늘학원', 전화: '02-999-8888' });
    await updateTexts(repo, 'alice01', [{ id: 'home/1/제목', value: '예시 공개 배너 문구' }]);
    const up = await uploadPhoto(repo, 'alice01', 'new-banner.jpg', await jpeg(2400, 1200));
    await updateProfile(repo, 'alice01', { 로고: up.photo.id });
    await createNotice(repo, 'alice01', { 제목: '예시 새 소식 공지', 날짜: '2026.12.30' });

    await publishSite(store, 'alice01', 'saebom', { env: ENV });
    const index = text(await store.get(keys.published('saebom', 'index.html')));
    expect(index).toContain('예시하늘학원');
    expect(index).toContain('02-999-8888');
    expect(index).toContain('예시 공개 배너 문구');
    expect(index).toContain('images/new-banner.jpg');
    // 공지·소식 블록은 팀 최신 첫 화면 예시에서 공지(board) 쪽에 있다
    const board = text(await store.get(keys.published('saebom', 'board.html')));
    expect(board).toContain('예시 새 소식 공지');
    const contact = text(await store.get(keys.published('saebom', 'contact.html')));
    expect(contact).toContain('action="/api/consult/saebom"');
    const img = await store.get(keys.published('saebom', 'images/new-banner.jpg'));
    expect((await sharp(img!).metadata()).width).toBe(1600);
  });

  it('공지 블록이 없는 사이트도 공지가 있으면 첫 페이지에 소식 목록이 붙는다 (저장본은 그대로)', () => {
    const site = { 페이지: [{ id: 'home', 제목: '홈', 섹션: [{ type: '상단메뉴' }, { type: '푸터' }] }] };
    const out = prepareForPublish(site, { 공지: [{ 날짜: '2026.12.01', 제목: 'a' }] }, 'saebom') as typeof site;
    expect(out.페이지[0]!.섹션.map((s) => s.type)).toEqual(['상단메뉴', '공지소식', '푸터']);
    expect(site.페이지[0]!.섹션).toHaveLength(2);
    const none = prepareForPublish(site, { 공지: [] }, 'saebom') as typeof site;
    expect(none.페이지[0]!.섹션).toHaveLength(2);
  });
});
