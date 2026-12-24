import { describe, expect, it } from 'vitest';
import { beginUpload, finishUpload } from '../figcraft-upload';
import { NEW_EDITOR_CODE, publishedByFigcraft } from '../publish-mode';
import { publishSite } from '../publish';
import { keys, loadState } from '../sites';
import { textOf } from '../store/types';
import { tempEnv } from './helpers';

const ENV = { ROOT_DOMAIN: 'webay.art' };
const html = (t: string) => `<!doctype html><html><head><title>t</title></head><body><h1>${t}</h1></body></html>`;

describe('새 편집 화면 공개본 지키기', () => {
  it('새 방식으로 공개한 뒤 예전 공개는 확인 없이는 거절하고 파일을 건드리지 않는다', async () => {
    const { store, records } = await tempEnv();
    await loadState(store, records, 'alice01');
    await publishSite(store, records, 'alice01', 'soo', { env: ENV });
    await beginUpload(store, records, 'alice01', { uploadId: 'upload-0001', html: html('새 홈페이지') });
    await finishUpload(store, records, 'alice01', { uploadId: 'upload-0001' }, { env: ENV });
    const published = async () => textOf((await store.get(keys.published('soo', 'index.html')))!);
    const before = await published();

    await expect(publishSite(store, records, 'alice01', 'soo', { env: ENV })).rejects.toMatchObject({ status: 409, code: NEW_EDITOR_CODE });
    expect(await published()).toBe(before);

    await publishSite(store, records, 'alice01', 'soo', { env: ENV, confirm: true });
    expect(await published()).not.toContain('새 홈페이지');
    expect(await publishedByFigcraft(store, 'alice01')).toBe(false);
    // 다시 예전 방식이 마지막이 됐으니 묻지 않는다
    await publishSite(store, records, 'alice01', 'soo', { env: ENV });
  });

  it('새 공개가 거절되면(빠진 사진) 표시를 남기지 않는다', async () => {
    const { store, records } = await tempEnv();
    await beginUpload(store, records, 'bobby01', { uploadId: 'upload-0002', slug: 'bob', html: '<img src="assets/abcdef.png">' });
    await expect(finishUpload(store, records, 'bobby01', { uploadId: 'upload-0002' }, { env: ENV })).rejects.toMatchObject({ status: 400 });
    expect(await publishedByFigcraft(store, 'bobby01')).toBe(false);
  });
});
