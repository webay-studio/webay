// Supabase Storage 저장소 (실서비스, STORE=supabase). 서버 전용 secret key 로만 접근하고 버킷은 비공개다.
// 공개 홈페이지·사진은 지금처럼 서버(serve.ts 등)가 읽어서 내보낸다. 버킷은 scripts/create-storage-bucket.mjs 로 만든다.
//   · Storage 는 한글 등 일부 글자가 든 키를 거절하므로 바꿔서 저장한다 (encodeKey). list 는 원래 키로 돌려준다.
//   · '없음'만 null / '이미 있음'만 false 로 하고, 그 밖의 오류(버킷 없음·권한·연결)는 던진다.
//     오류를 '없음'으로 보면 저장해 둔 내용을 예시로 덮을 수 있다.
import type { SupabaseClient } from '@supabase/supabase-js';
import { mimeOf } from '../files';
import { assertKey, type Store, type StoreBody } from './types';

/** 버킷 이름. scripts/create-storage-bucket.mjs 와 같아야 한다. */
export const STORAGE_BUCKET = 'webay-files';

const PAGE = 100;
/** 폴더 안의 빈 자리 표시 파일 (대시보드가 만든다) */
const PLACEHOLDER = '.emptyFolderPlaceholder';

/** 조각마다 영문·숫자·'.'·'-' 말고는 UTF-8 바이트를 !XX 로 바꾼다. '!' 도 바꾸므로 되돌릴 수 있다. */
export function encodeKey(key: string): string {
  return key
    .split('/')
    .map((seg) =>
      seg.replace(/[^A-Za-z0-9.-]/gu, (ch) =>
        Array.from(new TextEncoder().encode(ch), (b) => `!${b.toString(16).toUpperCase().padStart(2, '0')}`).join(''),
      ),
    )
    .join('/');
}

export function decodeKey(encoded: string): string {
  return encoded
    .split('/')
    .map((seg) => decodeURIComponent(seg.replace(/!/g, '%')))
    .join('/');
}

type StorageFailure = { message?: string; status?: number; statusCode?: string; code?: string };

// '버킷 없음'도 404 로 오므로 상태 번호만 보고 판단하지 않는다.
const isMissingObject = (e: StorageFailure) => e.code === 'NoSuchKey' || /^object not found$/i.test(e.message ?? '');

const isDuplicate = (e: StorageFailure) =>
  e.code === 'ResourceAlreadyExists' || e.code === 'KeyAlreadyExists' || /resource already exists/i.test(e.message ?? '');

export class SupabaseStore implements Store {
  private reads = 0;

  constructor(
    private readonly client: SupabaseClient,
    private readonly bucket: string = STORAGE_BUCKET,
  ) {}

  private files() {
    return this.client.storage.from(this.bucket);
  }

  private fail(action: string, key: string, e: StorageFailure): Error {
    const hint = /bucket not found/i.test(e.message ?? '') ? ' (버킷이 없어요: scripts/create-storage-bucket.mjs 를 실행해 주세요)' : '';
    return new Error(
      `Supabase Storage ${action} 실패: 버킷 ${this.bucket}, 키 ${key}, status ${e.status ?? '-'}/${e.statusCode ?? '-'}: ${e.message ?? '알 수 없는 오류'}${hint}`,
      { cause: e },
    );
  }

  async get(key: string): Promise<Uint8Array | null> {
    assertKey(key);
    // 덮어쓴 뒤 CDN 의 옛 내용을 받지 않도록 읽을 때마다 다른 주소를 쓰고, fetch 캐시도 끈다.
    const cacheNonce = `${Date.now()}-${++this.reads}-${Math.random().toString(36).slice(2, 8)}`;
    const { data, error } = await this.files().download(encodeKey(key), { cacheNonce }, { cache: 'no-store' });
    if (error) {
      if (isMissingObject(error as StorageFailure)) return null;
      throw this.fail('읽기', key, error as StorageFailure);
    }
    return new Uint8Array(await data.arrayBuffer());
  }

  private upload(key: string, body: StoreBody, contentType: string | undefined, upsert: boolean) {
    assertKey(key);
    // 문자열도 바이트로 보낸다 (빈 문자열 본문이 빠지지 않게).
    return this.files().upload(encodeKey(key), Buffer.from(body), {
      upsert,
      cacheControl: '0',
      contentType: contentType ?? mimeOf(key),
    });
  }

  async put(key: string, body: StoreBody, contentType?: string): Promise<void> {
    const { error } = await this.upload(key, body, contentType, true);
    if (error) throw this.fail('쓰기', key, error as StorageFailure);
  }

  async putIfAbsent(key: string, body: StoreBody, contentType?: string): Promise<boolean> {
    const { error } = await this.upload(key, body, contentType, false);
    if (!error) return true;
    if (isDuplicate(error as StorageFailure)) return false;
    throw this.fail('새로 쓰기', key, error as StorageFailure);
  }

  async del(key: string): Promise<void> {
    assertKey(key);
    // 없는 키를 지워도 오류가 아니다.
    const { error } = await this.files().remove([encodeKey(key)]);
    if (error) throw this.fail('지우기', key, error as StorageFailure);
  }

  /** Storage 의 list 는 한 폴더씩, 한 쪽씩 준다 → 하위 폴더와 다음 쪽까지 모두 모은다. */
  async list(prefix: string): Promise<string[]> {
    const out: string[] = [];
    const walk = async (dir: string): Promise<void> => {
      // 쪽 크기가 서버에서 줄어도 빠뜨리지 않게, 빈 쪽이 올 때까지 받은 만큼 넘긴다.
      for (let offset = 0; ; ) {
        const { data, error } = await this.files().list(dir, { limit: PAGE, offset, sortBy: { column: 'name', order: 'asc' } });
        if (error) throw this.fail('목록', prefix, error as StorageFailure);
        if (!data.length) return;
        offset += data.length;
        for (const item of data) {
          const full = dir ? `${dir}/${item.name}` : item.name;
          if (item.id === null) await walk(full); // 폴더
          else if (item.name !== PLACEHOLDER) {
            const key = decodeKey(full);
            if (key.startsWith(prefix)) out.push(key);
          }
        }
      }
    };
    await walk(encodeKey(prefix.slice(0, Math.max(0, prefix.lastIndexOf('/')))));
    return out;
  }
}
