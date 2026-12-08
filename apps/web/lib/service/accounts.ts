// 계정: 아이디·비밀번호 가입과 로그인. 사용자 기록은 users/<아이디>.json 에 둔다.
import { ApiError } from './errors';
import { hashPassword, loginIdProblem, passwordProblem, verifyPassword } from './password';
import { getJson, putJson, type Store } from './store/types';

export interface UserRecord {
  id: string;
  hash: string;
  createdAt: string;
}

export const userKey = (id: string) => `users/${id}.json`;

// 없는 아이디로 로그인해도 같은 시간이 걸리도록 미리 만들어 둔 해시.
let dummyHash: Promise<string> | undefined;
const dummy = () => (dummyHash ??= hashPassword('webay-timing-dummy-password'));

export async function signup(store: Store, id: unknown, password: unknown): Promise<{ id: string }> {
  const idProblem = loginIdProblem(id);
  if (idProblem) throw new ApiError(400, idProblem);
  const pwProblem = passwordProblem(password);
  if (pwProblem) throw new ApiError(400, pwProblem);
  const id2 = id as string;
  const record: UserRecord = { id: id2, hash: await hashPassword(password as string), createdAt: new Date().toISOString() };
  // '없을 때만' 쓴다 → 같은 아이디로 동시에 가입해도 한 명만 성공한다.
  const created = await store.putIfAbsent(userKey(id2), JSON.stringify(record, null, 2) + '\n', 'application/json; charset=utf-8');
  if (!created) throw new ApiError(409, '이미 있는 아이디예요. 다른 아이디를 골라 주세요.');
  return { id: id2 };
}

export async function login(store: Store, id: unknown, password: unknown): Promise<{ id: string }> {
  if (typeof id !== 'string' || typeof password !== 'string' || !id || !password) {
    throw new ApiError(400, '아이디와 비밀번호를 적어 주세요.');
  }
  const record = loginIdProblem(id) === null ? await getJson<UserRecord>(store, userKey(id)) : null;
  const ok = record ? await verifyPassword(password, record.hash) : await verifyPassword(password, await dummy()).then(() => false);
  if (!record || !ok) throw new ApiError(401, '아이디 또는 비밀번호가 맞지 않아요.');
  return { id: record.id };
}

/** 테스트·초기 데이터용: 사용자 기록을 직접 쓴다 (가입 규칙을 거치지 않는다). 보통은 signup 을 쓴다. */
export async function writeUserForTest(store: Store, record: UserRecord): Promise<void> {
  await putJson(store, userKey(record.id), record);
}
