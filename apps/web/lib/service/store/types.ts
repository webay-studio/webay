// 저장소 인터페이스. 구현: FileStore(로컬·테스트), SupabaseStore(Supabase Storage, 운영), BlobStore(Vercel Blob).
// 키는 '/' 로 나눈 경로 문자열이다 (예: sites/<사용자>/site.json). 키에 '..' 나 절대경로는 쓸 수 없다.

export type StoreBody = Uint8Array | string;

export interface Store {
  /** 키의 내용을 읽는다. 없으면 null. */
  get(key: string): Promise<Uint8Array | null>;
  /** 쓴다. 있으면 덮어쓴다. */
  put(key: string, body: StoreBody, contentType?: string): Promise<void>;
  /** 없을 때만 쓴다. 이미 있으면 false. 두 요청이 동시에 같은 키를 잡아도 한쪽만 true 가 되어야 한다(원자적). */
  putIfAbsent(key: string, body: StoreBody, contentType?: string): Promise<boolean>;
  /** 키 하나를 지운다. 없어도 오류가 아니다. */
  del(key: string): Promise<void>;
  /** prefix 로 시작하는 모든 키 (순서 없음). */
  list(prefix: string): Promise<string[]>;
}

const UNSAFE = /(^|\/)\.\.?(\/|$)|\\|\0|^\/|\/\/|\/$/;

/** 키가 안전한지 (빈 조각·'..'·절대경로·역슬래시 금지). 모든 구현이 맨 앞에서 부른다. */
export function assertKey(key: string): void {
  if (!key || UNSAFE.test(key)) throw new Error(`잘못된 저장 위치예요: ${key}`);
}

export const textOf = (b: Uint8Array): string => new TextDecoder().decode(b);

export async function getJson<T>(store: Store, key: string): Promise<T | null> {
  const b = await store.get(key);
  return b ? (JSON.parse(textOf(b)) as T) : null;
}

export function putJson(store: Store, key: string, value: unknown): Promise<void> {
  return store.put(key, JSON.stringify(value, null, 2) + '\n', 'application/json; charset=utf-8');
}
