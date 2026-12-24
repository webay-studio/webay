// 새 편집 화면의 '공개' 잠금. 아래 값 하나로 켜고 끈다 (true = 잠김, false = 공개 가능).
// 화면(/my)과 서버(/api/figcraft/upload)가 같이 본다. 예전 공개(/api/publish)는 여기와 상관없다.
import { isHosted } from './config';

export const NEW_EDITOR_PUBLISH_LOCKED: boolean = false;
export const PUBLISH_LOCKED_MESSAGE = '공개는 준비 중이에요. 편집한 내용은 저장돼요.';

type Env = Record<string, string | undefined>;

/**
 * 지금 잠겨 있는가 (서버에서 부른다). 운영은 위 값 하나로만 정해진다.
 * 시험에서만 값을 바꿔 넣을 수 있다: WEBAY_TEST_PUBLISH_LOCK=1(잠금) 또는 WEBAY_TEST_PUBLISH_UNLOCK=1(풀기)
 * + 가짜 로그인 + STORE=file 이 다 있고 운영이 아닐 때. 둘 다 있으면 잠근다.
 * Vercel 운영에서는 STORE=file 이면 파일을 쓸 수 없고, 다른 저장소면 운영으로 보므로 통하지 않는다.
 * locked 는 단위 시험이 값을 넣어 보는 자리다.
 */
export function newEditorPublishLocked(env: Env = process.env, locked: boolean = NEW_EDITOR_PUBLISH_LOCKED): boolean {
  const localTest = env.WEBAY_FAKE_AUTH === '1' && env.STORE === 'file' && !env.VERCEL && !env.VERCEL_ENV && !isHosted(env);
  if (localTest && env.WEBAY_TEST_PUBLISH_LOCK === '1') return true;
  if (localTest && env.WEBAY_TEST_PUBLISH_UNLOCK === '1') return false;
  return locked;
}
