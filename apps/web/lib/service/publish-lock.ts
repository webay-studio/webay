// 새 편집 화면의 '공개' 잠금. 아래 값 하나로 켜고 끈다 (true = 잠김, false = 공개 가능).
// 화면(/my)과 서버(/api/figcraft/upload)가 같이 본다. 예전 공개(/api/publish)는 여기와 상관없다.
import { isHosted } from './config';

export const NEW_EDITOR_PUBLISH_LOCKED: boolean = true;
export const PUBLISH_LOCKED_MESSAGE = '공개는 준비 중이에요. 편집한 내용은 저장돼요.';

type Env = Record<string, string | undefined>;

/**
 * 지금 잠겨 있는가 (서버에서 부른다).
 * 시험에서만 풀 수 있다: 시험 변수 + 가짜 로그인 + STORE=file 이 다 있고 운영이 아닐 때.
 * Vercel 운영에서는 STORE=file 이면 파일을 쓸 수 없고, 다른 저장소면 운영으로 보므로 통하지 않는다.
 */
export function newEditorPublishLocked(env: Env = process.env): boolean {
  if (!NEW_EDITOR_PUBLISH_LOCKED) return false;
  const testUnlock =
    env.WEBAY_TEST_PUBLISH_UNLOCK === '1' &&
    env.WEBAY_FAKE_AUTH === '1' &&
    env.STORE === 'file' &&
    !env.VERCEL &&
    !env.VERCEL_ENV &&
    !isHosted(env);
  return !testUnlock;
}
