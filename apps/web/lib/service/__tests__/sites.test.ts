import { describe, expect, it } from 'vitest';
import { checkSlug, publishSite, publicUrl } from '../publish';
import { readPreview, loadState, renderPreview, saveSite, uploadImage, keys, readMeta } from '../sites';
import { serveSite } from '../serve';
import { applyDesign, DESIGNS, exampleOf } from '@webay/site-builder';
import { tempEnv } from './helpers';

const ENV = {};

describe('사용자별 사이트 (남의 것 막기)', () => {
  it('처음에는 첫 화면 예시(새봄학원)가 나온다', async () => {
    const { store, records } = await tempEnv();
    const s = await loadState(store, records, 'alice01');
    expect(s.has).toBe(true);
    expect(JSON.stringify(s.academy)).toContain('새봄');
  });

  it('한 사람이 고친 내용은 다른 사람 화면에 나오지 않는다', async () => {
    const { store, records } = await tempEnv();
    const a = await loadState(store, records, 'alice01');
    const edited = { ...a.site, 페이지: [{ id: 'home', 제목: '앨리스 전용 홈', 섹션: [] }] };
    expect((await saveSite(records, 'alice01', edited, a.academy)).ok).toBe(true);

    const bob = await loadState(store, records, 'bobby01');
    expect(JSON.stringify(bob.site)).not.toContain('앨리스 전용 홈');
    const alice = await loadState(store, records, 'alice01');
    expect(JSON.stringify(alice.site)).toContain('앨리스 전용 홈');
  });

  it('사진은 올린 사람만 본다 (남의 사진 경로로는 못 받는다)', async () => {
    const { store, records } = await tempEnv();
    await loadState(store, records, 'alice01');
    const up = await uploadImage(store, 'alice01', 'my photo.png', new Uint8Array([137, 80, 78, 71]));
    expect(up.path).toBe('images/my-photo.png');

    expect(await readPreview(store, 'alice01', up.path)).not.toBeNull();
    expect(await readPreview(store, 'bobby01', up.path)).toBeNull();
    expect(await readPreview(store, 'bobby01', '../alice01/images/my-photo.png')).toBeNull();
  });

  it('사진 이름이 겹치면 번호를 붙이고, 확장자가 아니면 거부한다', async () => {
    const { store, records } = await tempEnv();
    const bytes = new Uint8Array([1, 2, 3]);
    expect((await uploadImage(store, 'alice01', 'a.jpg', bytes)).path).toBe('images/a.jpg');
    expect((await uploadImage(store, 'alice01', 'a.jpg', bytes)).path).toBe('images/a-2.jpg');
    await expect(uploadImage(store, 'alice01', 'evil.html', bytes)).rejects.toMatchObject({ status: 400 });
    await expect(uploadImage(store, 'alice01', 'a.png', new Uint8Array())).rejects.toMatchObject({ status: 400 });
  });

  it('미리보기는 사용자의 미리보기 자리에 저장돼 다시 읽힌다', async () => {
    const { store, records } = await tempEnv();
    const s = await loadState(store, records, 'alice01');
    const r = await renderPreview(store, 'alice01', s.site, s.academy);
    expect(r.ok).toBe(true);
    const index = await readPreview(store, 'alice01', 'index.html');
    expect(index).not.toBeNull();
    expect(new TextDecoder().decode(index!.body)).toContain('<html');
    expect(await readPreview(store, 'bobby01', 'index.html')).toBeNull();
  });

  it('검사에 걸리는 내용은 저장하지 않는다', async () => {
    const { store, records } = await tempEnv();
    const s = await loadState(store, records, 'alice01');
    const broken = { 스타일: {}, 페이지: 'not-a-list' };
    const r = await saveSite(records, 'alice01', broken, s.academy);
    expect(r.ok).toBe(false);
    expect(r.errors?.length).toBeGreaterThan(0);
    const again = await loadState(store, records, 'alice01');
    expect(JSON.stringify(again.site)).not.toContain('not-a-list');
  });
});

describe('공개와 다시 공개', () => {
  it('공개하면 정적 파일이 생기고, 밖에서 읽을 수 있다', async () => {
    const { store, records } = await tempEnv();
    await loadState(store, records, 'alice01');
    const r = await publishSite(store, records, 'alice01', 'soo-academy', { env: ENV });
    expect(r.slug).toBe('soo-academy');
    expect(r.mode).toBe('local');
    expect(await store.get(keys.published('soo-academy', 'index.html'))).not.toBeNull();
    const styles = (await store.list(keys.publishedPrefix('soo-academy'))).filter((k) => k.endsWith('.css'));
    expect(styles).toHaveLength(1);
    const style = styles[0].slice(keys.publishedPrefix('soo-academy').length); // style-<내용 해시>.css
    expect(style).toMatch(/^style-[0-9a-f]{10}\.css$/);

    const res = await serveSite(store, 'soo-academy', '');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
    expect(res.headers.get('cache-control')).toBe('public, max-age=0, s-maxage=60, stale-while-revalidate=86400');
    expect(await res.text()).toContain(`href="${style}"`);
    const css = await serveSite(store, 'soo-academy', style);
    expect(css.headers.get('cache-control')).toContain('s-maxage=60');
    expect(await serveSite(store, 'soo-academy', 'no-such-page')).toBeInstanceOf(Response);
    expect((await serveSite(store, 'soo-academy', 'no-such-page')).status).toBe(404);
    expect((await serveSite(store, 'nobody-here', '')).status).toBe(404);
    expect((await serveSite(store, 'soo-academy', '../../users/alice01')).status).toBe(404);
  });

  it('다시 공개하면 같은 주소에 새 내용이 반영된다', async () => {
    const { store, records } = await tempEnv();
    const s = await loadState(store, records, 'alice01');
    await publishSite(store, records, 'alice01', 'soo-academy', { env: ENV });
    const before = new TextDecoder().decode(await store.get(keys.published('soo-academy', 'index.html')) ?? new Uint8Array());

    const changed = { ...s.site, 페이지: [{ id: 'home', 제목: '바뀐 홈', 섹션: [{ type: '상단메뉴', variant: 1 }, { type: '푸터', variant: 1 }] }] };
    await saveSite(records, 'alice01', changed, s.academy);
    const again = await publishSite(store, records, 'alice01', 'soo-academy', { env: ENV });
    expect(again.slug).toBe('soo-academy');
    const after = new TextDecoder().decode(await store.get(keys.published('soo-academy', 'index.html')) ?? new Uint8Array());
    expect(after).not.toBe(before);
    expect(after).toContain('바뀐 홈');
    expect((await readMeta(records, 'alice01')).slug).toBe('soo-academy');
  });

  it('한 번 정한 주소는 바꿔서 공개할 수 없다', async () => {
    const { store, records } = await tempEnv();
    await publishSite(store, records, 'alice01', 'first-name', { env: ENV });
    await expect(publishSite(store, records, 'alice01', 'second-name', { env: ENV })).rejects.toMatchObject({ status: 400 });
    expect((await checkSlug(records, 'alice01', 'second-name')).ok).toBe(false);
  });

  it('다른 사람이 쓰는 주소로 공개하면 막히고, 그 주소의 파일은 바뀌지 않는다', async () => {
    const { store, records } = await tempEnv();
    await publishSite(store, records, 'alice01', 'taken-name', { env: ENV });
    const before = await store.get(keys.published('taken-name', 'index.html'));
    await loadState(store, records, 'bobby01');
    await expect(publishSite(store, records, 'bobby01', 'taken-name', { env: ENV })).rejects.toMatchObject({ status: 409 });
    expect(await store.get(keys.published('taken-name', 'index.html'))).toEqual(before);
    expect((await readMeta(records, 'bobby01')).slug).toBeNull();
  });

  it('운영이면 주소는 https, 로컬이면 http://<slug>.localhost:<포트>', () => {
    expect(publicUrl('soo', '3000', {})).toBe('http://soo.localhost:3000');
    expect(publicUrl('soo', '3000', { VERCEL: '1', ROOT_DOMAIN: 'webay.art' })).toBe('https://soo.webay.art');
  });
});

describe('저장된 홈페이지의 사진 고치기 (깨진 그림 방지)', () => {
  const photoKeys = (store: Awaited<ReturnType<typeof tempEnv>>['store'], u: string) => store.list(keys.imagesPrefix(u));

  it('옛 새봄 초안인데 사진 파일이 없으면 새 예시로 바꾸고 사진을 채운다', async () => {
    const { store, records } = await tempEnv();
    const first = await loadState(store, records, 'alice01');
    await records.putDocs('alice01', { site: first.site, academy: first.academy });
    for (const k of await photoKeys(store, 'alice01')) await store.del(k);
    expect(await photoKeys(store, 'alice01')).toEqual([]);

    const again = await loadState(store, records, 'alice01');
    expect(JSON.stringify(again.academy)).toContain('새봄');
    expect(await readPreview(store, 'alice01', 'images/logo.svg')).not.toBeNull();
    expect(await readPreview(store, 'alice01', 'images/main.jpg')).not.toBeNull();
  });

  it('직접 고친 초안은 글을 그대로 두고, 예시에 있는 사진 이름만 되돌린다', async () => {
    const { store, records } = await tempEnv();
    const first = await loadState(store, records, 'alice01');
    const edited = { ...first.site, 페이지: [{ id: 'home', 제목: '내가 고친 홈', 섹션: [{ type: '상단메뉴', variant: 1 }, { type: '푸터', variant: 1 }] }] };
    await records.putDocs('alice01', { site: edited, academy: { ...first.academy, 이름: '내 학원', 로고: 'images/my-logo-own.png' } });
    for (const k of await photoKeys(store, 'alice01')) await store.del(k);

    const again = await loadState(store, records, 'alice01');
    expect(JSON.stringify(again.site)).toContain('내가 고친 홈');
    expect(again.academy.이름).toBe('내 학원');
    expect(await readPreview(store, 'alice01', 'images/my-logo-own.png')).toBeNull(); // 올린 사진은 되돌릴 원본이 없다
  });

  it('직접 올린 사진은 옛 초안을 고칠 때도 지우지 않는다', async () => {
    const { store, records } = await tempEnv();
    const first = await loadState(store, records, 'alice01');
    const up = await uploadImage(store, 'alice01', 'mine.png', new Uint8Array([137, 80, 78, 71]));
    await records.putDocs('alice01', { site: first.site, academy: { ...first.academy, 사진: [{ 그림: up.path, 설명: '내 사진' }] } });
    await store.del(keys.image('alice01', 'logo.svg'));

    await loadState(store, records, 'alice01');
    expect(await readPreview(store, 'alice01', up.path)).not.toBeNull();
    expect(await readPreview(store, 'alice01', 'images/logo.svg')).not.toBeNull();
  });
});

describe('옛 저장본의 디자인 유지 (T-260)', () => {
  const c01 = DESIGNS.find((d: { id: string }) => d.id === 'c01')!;
  // 사용자 실제 상태 재현: 첫 화면(새봄) 내용 + c01 디자인 모양·스타일 (사진 폴더는 비어 있을 수 있다)
  async function c01Draft(store: Awaited<ReturnType<typeof tempEnv>>['store'], records: Awaited<ReturnType<typeof tempEnv>>['records'], u: string) {
    const first = await loadState(store, records, u);
    const draft = applyDesign(first.site, c01) as Record<string, unknown>;
    await records.putDocs(u, { site: draft as never, academy: first.academy as never });
    return { draft, academy: first.academy };
  }
  const c01Photo = Object.values(exampleOf('c01')!.images)[0] as string;

  it('첫 화면 + 예시 있는 디자인(c01) → 사진이 없어도 있어도 c01 예시로 바뀌고 디자인이 유지된다', async () => {
    const { store, records } = await tempEnv();
    await c01Draft(store, records, 'alice01');
    for (const k of await store.list(keys.imagesPrefix('alice01'))) await store.del(k);
    const s = await loadState(store, records, 'alice01');
    expect((s.academy as { 이름: string }).이름).toBe('온새김 영어·수학학원');
    expect((s.site as { 스타일: { 대표색: string } }).스타일.대표색).toBe('#3557c9');
    expect(await readPreview(store, 'alice01', `images/${c01Photo}`)).not.toBeNull();
    // 사진이 있는 경우도 같은 결과
    const { store: s2, records: r2 } = await tempEnv();
    await c01Draft(s2, r2, 'bobby01');
    const s3 = await loadState(s2, r2, 'bobby01');
    expect((s3.academy as { 이름: string }).이름).toBe('온새김 영어·수학학원');
    // 저장도 바뀌었다 (다음에 열어도 같은 예시)
    expect(((await records.getDocs('alice01'))!.academy as { 이름: string }).이름).toBe('온새김 영어·수학학원');
  });

  it('직접 고친 내용이 있으면 디자인 예시로 바꾸지 않고 내용·디자인 모두 그대로 둔다', async () => {
    const { store, records } = await tempEnv();
    const { draft, academy } = await c01Draft(store, records, 'alice01');
    await records.putDocs('alice01', { site: { ...draft, 페이지: [{ id: 'home', 제목: '내 홈', 섹션: [{ type: '푸터', variant: 1, props: { 저작권: '내가 쓴 문구' } }] }] } as never, academy: academy as never });
    const s = await loadState(store, records, 'alice01');
    expect((s.academy as { 이름: string }).이름).toBe('새봄학원');
    expect((s.site as { 스타일: { 대표색: string } }).스타일.대표색).toBe('#3557c9');
    expect(JSON.stringify(s.site)).toContain('내가 쓴 문구');
  });

  it('다른 디자인 예시(c01 내용) 그대로인 저장본은 그 예시를 유지하고 빠진 사진만 되돌린다', async () => {
    const { store, records } = await tempEnv();
    const ex = exampleOf('c01')!;
    await records.putDocs('alice01', { site: ex.site as never, academy: ex.academy as never });
    const s = await loadState(store, records, 'alice01');
    expect((s.academy as { 이름: string }).이름).toBe('온새김 영어·수학학원');
    expect(await readPreview(store, 'alice01', `images/${c01Photo}`)).not.toBeNull();
  });

  it('기본 스타일의 첫 화면(디자인 없음)은 내용을 그대로 두고 사진만 되돌린다', async () => {
    const { store, records } = await tempEnv();
    const first = await loadState(store, records, 'alice01');
    for (const k of await store.list(keys.imagesPrefix('alice01'))) await store.del(k);
    const s = await loadState(store, records, 'alice01');
    expect((s.academy as { 이름: string }).이름).toBe((first.academy as { 이름: string }).이름);
    expect(await readPreview(store, 'alice01', 'images/logo.svg')).not.toBeNull();
  });
});
