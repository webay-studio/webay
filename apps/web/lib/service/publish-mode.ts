// '새 편집 화면으로 마지막에 공개했다'는 표시 (Store 파일 하나, DB 는 바꾸지 않는다).
// 새 공개(figcraft-upload.ts)와 예전 공개(publish.ts)는 같은 자리 published/<주소>/ 를 쓰고 첫 화면(index.html)을 서로 덮는다.
// 표시가 있으면 예전 공개는 확인값 없이 거절하고, 확인하고 예전 공개에 성공하면 표시를 지운다.
// 표시는 사용자 자리에 둔다 (published/ 아래는 누구나 볼 수 있고 예전 공개가 모르는 파일을 지운다).
import { putJson, type Store } from './store/types';

export const NEW_EDITOR_CODE = 'new-editor';
export const NEW_EDITOR_MESSAGE = '예전 디자인으로 바뀌어요. 지금 홈페이지는 새 편집 화면에서 공개한 것이에요.';

export const publishModeKey = (u: string) => `sites/${u}/publish-mode.json`;

export async function markFigcraftPublish(store: Store, u: string, slug: string): Promise<void> {
  await putJson(store, publishModeKey(u), { mode: 'figcraft', slug, at: new Date().toISOString() });
}

export async function publishedByFigcraft(store: Store, u: string): Promise<boolean> {
  return (await store.get(publishModeKey(u))) !== null;
}

export async function clearPublishMode(store: Store, u: string): Promise<void> {
  await store.del(publishModeKey(u));
}
