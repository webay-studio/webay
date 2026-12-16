import { describe, expect, it } from 'vitest';
import { ApiError } from '../errors';
import { commitDraft, draftMetaKey, readDraftMeta, readDraftPart, savePart, DRAFT_PART_CHARS } from '../figcraft-draft';
import { tempStore } from './helpers';

const REV1 = 'rev-aaaaaaaa';
const REV2 = 'rev-bbbbbbbb';
const part = (s: string) => Buffer.from(s).toString('base64'); // 4의 배수 길이가 아니면 패딩이 붙는다

describe('figcraft 자동 저장(초안)', () => {
  it('조각을 모두 쓰고 commit 하면 기록과 조각을 읽을 수 있다', async () => {
    const store = await tempStore();
    await savePart(store, 'alice', { rev: REV1, index: 0, data: 'QUJD' });
    await savePart(store, 'alice', { rev: REV1, index: 1, data: 'REVG' });
    const meta = await commitDraft(store, 'alice', { rev: REV1, count: 2, name: 'page.figcraft', slug: 'my-site', pageFrameId: 7 });
    expect(meta).toMatchObject({ rev: REV1, count: 2, name: 'page.figcraft', slug: 'my-site', pageFrameId: 7 });
    expect(await readDraftMeta(store, 'alice')).toMatchObject({ rev: REV1, slug: 'my-site', pageFrameId: 7 });
    expect(await readDraftPart(store, 'alice', REV1, 0)).toBe('QUJD');
    expect(await readDraftPart(store, 'alice', REV1, '1')).toBe('REVG');
  });

  it('계정이 다르면 초안도 조각도 보이지 않는다', async () => {
    const store = await tempStore();
    await savePart(store, 'alice', { rev: REV1, index: 0, data: 'QUJD' });
    await commitDraft(store, 'alice', { rev: REV1, count: 1 });
    expect(await readDraftMeta(store, 'bob')).toBeNull();
    // bob 의 키에서는 alice 의 조각이 없다
    await expect(readDraftPart(store, 'bob', REV1, 0)).rejects.toThrow(ApiError);
    expect(await readDraftMeta(store, 'alice')).not.toBeNull();
  });

  it('조각이 빠졌으면 commit 을 거절하고 이전 초안을 그대로 둔다', async () => {
    const store = await tempStore();
    await savePart(store, 'alice', { rev: REV1, index: 0, data: 'QUJD' });
    await commitDraft(store, 'alice', { rev: REV1, count: 1, name: 'old.figcraft' });
    await savePart(store, 'alice', { rev: REV2, index: 0, data: 'REVG' });
    await expect(commitDraft(store, 'alice', { rev: REV2, count: 2 })).rejects.toThrow(/빠졌어요/);
    expect((await readDraftMeta(store, 'alice'))?.rev).toBe(REV1);
    expect(await readDraftPart(store, 'alice', REV1, 0)).toBe('QUJD');
  });

  it('새 초안으로 바꾸면 이전 번호의 조각과 빠져 나간 조각을 지운다', async () => {
    const store = await tempStore();
    await savePart(store, 'alice', { rev: REV1, index: 0, data: 'QUJD' });
    await commitDraft(store, 'alice', { rev: REV1, count: 1 });
    await savePart(store, 'alice', { rev: REV2, index: 0, data: 'REVG' });
    await commitDraft(store, 'alice', { rev: REV2, count: 1 });
    await expect(readDraftPart(store, 'alice', REV1, 0)).rejects.toThrow(ApiError);
    expect(await readDraftPart(store, 'alice', REV2, 0)).toBe('REVG');
    expect((await store.list('sites/alice/figcraft-draft/parts/')).length).toBe(1);
  });

  it('번호·조각 번호·크기·글자 형식을 검사한다', async () => {
    const store = await tempStore();
    await expect(savePart(store, 'alice', { rev: '../x', index: 0, data: 'QUJD' })).rejects.toThrow(ApiError);
    await expect(savePart(store, 'alice', { rev: REV1, index: 13, data: 'QUJD' })).rejects.toThrow(ApiError);
    await expect(savePart(store, 'alice', { rev: REV1, index: 0, data: 'QUJ' })).rejects.toThrow(ApiError); // 4의 배수 아님
    await expect(savePart(store, 'alice', { rev: REV1, index: 0, data: 'Q'.repeat(DRAFT_PART_CHARS + 4) })).rejects.toThrow(/너무 커요/);
    await expect(commitDraft(store, 'alice', { rev: REV1, count: 0 })).rejects.toThrow(ApiError);
  });

  it('기록 키는 사용자 폴더 안에 있다', () => {
    expect(draftMetaKey('alice')).toBe('sites/alice/figcraft-draft/meta.json');
  });
});
