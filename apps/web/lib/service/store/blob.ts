// Vercel Blob 저장소 (운영, STORE=blob).
// 키 = blob 의 pathname (addRandomSuffix 끔). 그래서 주소가 "저장소 기본 주소 + 키" 로 정해져 있다.
// 읽기(get)는 list 없이 그 주소를 바로 fetch 한다 (list 는 Advanced 작업이라 무료 한도를 빨리 먹는다).
// 기본 주소는 ① BLOB_BASE_URL 환경변수 ② put·list 결과 주소 ③ 처음 1회만 list(limit 1) ④ 토큰의 저장소 ID 순으로 알아내 기억한다.
// list 는 진짜 목록이 필요한 Store.list 와 ③(프로세스당 최대 1회)에만 쓴다.
// 주의: access 는 'public' 이라 주소를 아는 사람은 내용을 받을 수 있다(사이트는 어차피 공개 페이지지만 사진·설정 json 도 해당).
import { del, list, put } from '@vercel/blob';
import { assertKey, type Store, type StoreBody } from './types';

export type BlobStoreOptions = {
  /** 저장소 기본 주소 (예: https://abc123.public.blob.vercel-storage.com). 없으면 스스로 알아낸다. */
  baseUrl?: string;
};

export class BlobStore implements Store {
  private base: string | undefined;
  private learning: Promise<string> | undefined;

  constructor(private readonly token: string, opts: BlobStoreOptions = {}) {
    const b = opts.baseUrl?.trim();
    this.base = b ? b.replace(/\/+$/, '') : undefined;
  }

  /** 저장소 기본 주소. 한 번 알아내면 기억한다 (동시에 불려도 list 는 한 번). */
  private baseUrl(): Promise<string> {
    if (this.base) return Promise.resolve(this.base);
    this.learning ??= this.learnBase().then(
      (b) => (this.base ??= b),
      (e) => {
        this.learning = undefined;
        throw e;
      },
    );
    return this.learning;
  }

  private async learnBase(): Promise<string> {
    const r = await list({ limit: 1, token: this.token });
    const b = r.blobs[0];
    const fromList = b ? baseFromUrl(b.url, b.pathname) : null;
    const found = fromList ?? baseFromToken(this.token);
    if (!found) throw new Error('Blob 저장소 주소를 알 수 없어요. BLOB_BASE_URL 환경변수를 설정해 주세요.');
    return found;
  }

  private remember(url: string, key: string): void {
    if (!this.base) this.base = baseFromUrl(url, key) ?? undefined;
  }

  private async urlOf(key: string): Promise<string> {
    assertKey(key);
    return `${await this.baseUrl()}/${key.split('/').map(encodeURIComponent).join('/')}`;
  }

  async get(key: string): Promise<Uint8Array | null> {
    const res = await fetch(await this.urlOf(key), { cache: 'no-store' });
    if (!res.ok) return null; // 404(없음) 포함
    return new Uint8Array(await res.arrayBuffer());
  }

  async put(key: string, body: StoreBody, contentType?: string): Promise<void> {
    assertKey(key);
    const r = await put(key, toBody(body), { access: 'public', token: this.token, contentType, allowOverwrite: true, addRandomSuffix: false });
    this.remember(r.url, key);
  }

  async putIfAbsent(key: string, body: StoreBody, contentType?: string): Promise<boolean> {
    assertKey(key);
    try {
      const r = await put(key, toBody(body), { access: 'public', token: this.token, contentType, allowOverwrite: false, addRandomSuffix: false });
      this.remember(r.url, key);
      return true;
    } catch (e) {
      // 이미 있으면 SDK 가 오류를 던진다. 실제로 있는지 다시 확인해 그 경우만 false 로 돌린다.
      const res = await fetch(await this.urlOf(key), { method: 'HEAD', cache: 'no-store' });
      if (res.ok) return false;
      throw e;
    }
  }

  async del(key: string): Promise<void> {
    // 없는 주소를 지워도 Vercel Blob 은 오류를 내지 않는다.
    await del(await this.urlOf(key), { token: this.token });
  }

  async list(prefix: string): Promise<string[]> {
    const out: string[] = [];
    let cursor: string | undefined;
    do {
      const r = await list({ prefix, cursor, limit: 1000, token: this.token });
      for (const b of r.blobs) {
        out.push(b.pathname);
        this.remember(b.url, b.pathname);
      }
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    return out;
  }
}

const toBody = (b: StoreBody) => (typeof b === 'string' ? b : Buffer.from(b));

/** blob 주소에서 pathname 을 떼어 기본 주소를 얻는다. 모양이 다르면 null. */
export function baseFromUrl(url: string, pathname: string): string | null {
  try {
    const u = new URL(url);
    return decodeURIComponent(u.pathname) === `/${pathname}` ? u.origin : null;
  } catch {
    return null;
  }
}

/** 읽기·쓰기 토큰(vercel_blob_rw_<저장소ID>_<비밀>)에서 공개 주소를 만든다. 모양이 다르면 null. */
export function baseFromToken(token: string): string | null {
  const m = /^vercel_blob_rw_([A-Za-z0-9]+)_/.exec(token.trim());
  return m ? `https://${m[1].toLowerCase()}.public.blob.vercel-storage.com` : null;
}
