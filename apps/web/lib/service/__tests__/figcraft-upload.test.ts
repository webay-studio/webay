import { describe, expect, it } from 'vitest';
import { ApiError } from '../errors';
import { beginUpload, checkAssets, finishUpload, prepareHtml, referencedAssets, stagePrefix, uploadAssets, looksLikeImage } from '../figcraft-upload';
import { serveSite } from '../serve';
import { keys, readMeta } from '../sites';
import { tempEnv } from './helpers';
import { batchAssets, PART_CHARS } from '../../../app/editor3/batch';

// 아주 작은 PNG 머리글 + 임의 바이트 (사진 머리글 검사만 통과하면 된다)
const PNG = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.from('fake-body')]);
const b64 = (b: Buffer) => b.toString('base64');
const HASH = 'a1b2c3d4e5';
const PNG_PATH = `assets/${HASH}.png`;
const HTML = `<!doctype html><html><head><title>t</title><script>alert(1)</script></head><body><img src="${PNG_PATH}"><div style="background:url(${PNG_PATH})"></div></body></html>`;

describe('figcraft 올리기: 검사', () => {
  it('사진 경로·확장자·머리글을 검사한다', () => {
    expect(() => checkAssets([{ path: PNG_PATH, data: b64(PNG) }])).not.toThrow();
    expect(() => checkAssets([{ path: '../x.png', data: b64(PNG) }])).toThrow(ApiError);
    expect(() => checkAssets([{ path: 'assets/x.svg', data: b64(PNG) }])).toThrow(ApiError); // svg 는 받지 않는다
    expect(() => checkAssets([{ path: `assets/${HASH}.jpg`, data: b64(PNG) }])).toThrow(/확장자와 달라요/);
    expect(() => checkAssets([{ path: PNG_PATH, data: 'not base64!' }])).toThrow(ApiError);
  });

  it('사진 한 장이 3MB 를 넘으면 받지 않는다', () => {
    const big = Buffer.alloc(3_000_100, 1);
    big.set([137, 80, 78, 71]);
    expect(() => checkAssets([{ path: PNG_PATH, data: b64(big) }])).toThrow(/3MB/);
  });

  it('머리글 검사', () => {
    expect(looksLikeImage('png', PNG)).toBe(true);
    expect(looksLikeImage('gif', Buffer.from('GIF89a'))).toBe(true);
    expect(looksLikeImage('webp', Buffer.from('RIFF\0\0\0\0WEBPVP8 '))).toBe(true);
    expect(looksLikeImage('jpg', Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe(true);
    expect(looksLikeImage('png', Buffer.from('<html>'))).toBe(false);
  });

  it('HTML 에서 스크립트를 빼고 스크립트 금지 CSP 를 넣는다', () => {
    const out = prepareHtml(HTML);
    expect(out).not.toContain('alert(1)');
    expect(out).not.toMatch(/<script/i);
    expect(out).toContain("script-src 'none'");
    expect(out).toContain('<meta http-equiv="Content-Security-Policy"');
  });

  it('HTML 이 쓰는 사진 경로를 찾는다', () => {
    expect(referencedAssets(HTML)).toEqual([PNG_PATH]);
  });

  it('사진 나누기: 요청 한도를 넘지 않고, 한 장은 쪼개지 않는다', () => {
    const small = 'A'.repeat(1000);
    const big = 'B'.repeat(PART_CHARS - 10);
    const batches = batchAssets([
      { path: 'assets/aaaaaa.png', data: small },
      { path: 'assets/bbbbbb.png', data: small },
      { path: 'assets/cccccc.png', data: big },
      { path: 'assets/dddddd.png', data: 'C'.repeat(5) },
    ]);
    expect(batches.map((b) => b.map((a) => a.path))).toEqual([
      ['assets/aaaaaa.png', 'assets/bbbbbb.png'],
      ['assets/cccccc.png', 'assets/dddddd.png'],
    ]);
    for (const b of batches) expect(b.reduce((n, a) => n + a.data.length, 0)).toBeLessThanOrEqual(PART_CHARS);
  });
});

type Env = Awaited<ReturnType<typeof tempEnv>>;
const publish = async ({ store, records }: Env, u: string, body: { uploadId: string; html: string; slug: string }) => {
  await beginUpload(store, records, u, body);
  return finishUpload(store, records, u, { uploadId: body.uploadId });
};

describe('figcraft 올리기: 주소에서 열림', () => {
  it('사진을 올리고 완료하면 사용자 주소에서 HTML·사진이 열린다', async () => {
    const { store, records } = await tempEnv();
    const id = 'upl-0001-abcd';
    const begun = await beginUpload(store, records, 'alice01', { uploadId: id, html: HTML, slug: 'alice-academy' });
    expect(begun.missing).toEqual([PNG_PATH]);
    await uploadAssets(store, 'alice01', id, [{ path: PNG_PATH, data: b64(PNG) }]);
    const r = await finishUpload(store, records, 'alice01', { uploadId: id });
    expect(r.slug).toBe('alice-academy');
    expect((await readMeta(records, 'alice01')).slug).toBe('alice-academy');

    const page = await serveSite(store, 'alice-academy', '');
    expect(page.status).toBe(200);
    expect(page.headers.get('content-type')).toContain('text/html');
    const text = await page.text();
    expect(text).not.toContain('alert(1)');
    expect(text).toContain("script-src 'none'");

    const img = await serveSite(store, 'alice-academy', PNG_PATH);
    expect(img.status).toBe(200);
    expect(img.headers.get('content-type')).toBe('image/png');
    expect(new Uint8Array(await img.arrayBuffer())).toEqual(new Uint8Array(PNG));
    // 임시 자리는 치워진다
    expect(await store.list(stagePrefix('alice01'))).toEqual([]);
  });

  it('HTML 이 쓰는 사진이 빠지면 올리지 않는다', async () => {
    const { store, records } = await tempEnv();
    await expect(publish({ store, records }, 'alice01', { uploadId: 'upl-0002-abcd', html: HTML, slug: 'alice-two' })).rejects.toThrow(/사진이 빠졌어요/);
    expect((await readMeta(records, 'alice01')).slug).toBeNull();
    expect(await store.get(keys.published('alice-two', 'index.html'))).toBeNull();
  });

  it('주소는 한 번 정하면 같은 주소로만 올린다, 남의 주소는 못 가진다', async () => {
    const env = await tempEnv();
    await publish(env, 'alice01', { uploadId: 'upl-0003-abcd', html: '<html><body>a</body></html>', slug: 'alice-three' });
    await expect(publish(env, 'alice01', { uploadId: 'upl-0004-abcd', html: '<html></html>', slug: 'other-name' })).rejects.toThrow(/이미 정한 주소/);
    await expect(publish(env, 'bobby01', { uploadId: 'upl-0005-abcd', html: '<html></html>', slug: 'alice-three' })).rejects.toThrow(/다른 사람/);
  });

  it('다른 사람의 사진 임시 자리는 쓸 수 없다', async () => {
    const { store, records } = await tempEnv();
    await beginUpload(store, records, 'alice01', { uploadId: 'upl-0006-abcd', html: HTML, slug: 'alice-six' });
    // bob 은 같은 번호로도 앨리스 자리를 볼 수 없다 (자리는 사용자별로 나뉜다)
    await expect(uploadAssets(store, 'bobby01', 'upl-0006-abcd', [{ path: PNG_PATH, data: b64(PNG) }])).rejects.toThrow(/처음부터/);
    await expect(finishUpload(store, records, 'bobby01', { uploadId: 'upl-0006-abcd' })).rejects.toThrow(/처음부터/);
    expect(await store.get(keys.published('alice-six', PNG_PATH))).toBeNull();
  });
});
