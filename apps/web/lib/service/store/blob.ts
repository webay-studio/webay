// Vercel Blob 저장소 (운영, STORE=blob). 코드만 준비했고 실제 호출은 이 작업에서 시험하지 않았다.
// 키 = blob 의 pathname (addRandomSuffix 끔). 읽기는 list 로 주소를 찾은 뒤 fetch 한다.
// 주의: access 는 'public' 이라 주소를 아는 사람은 내용을 받을 수 있다(사이트는 어차피 공개 페이지지만 사진·설정 json 도 해당).
import { del, list, put } from '@vercel/blob';
import { assertKey, type Store, type StoreBody } from './types';

type Found = { url: string; pathname: string };

export class BlobStore implements Store {
  constructor(private readonly token: string) {}

  private async find(key: string): Promise<Found | null> {
    assertKey(key);
    let cursor: string | undefined;
    do {
      const r = await list({ prefix: key, cursor, limit: 100, token: this.token });
      const hit = r.blobs.find((b) => b.pathname === key);
      if (hit) return hit;
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    return null;
  }

  async get(key: string): Promise<Uint8Array | null> {
    const hit = await this.find(key);
    if (!hit) return null;
    const res = await fetch(hit.url, { cache: 'no-store' });
    if (!res.ok) return null;
    return new Uint8Array(await res.arrayBuffer());
  }

  async put(key: string, body: StoreBody, contentType?: string): Promise<void> {
    assertKey(key);
    await put(key, toBody(body), { access: 'public', token: this.token, contentType, allowOverwrite: true, addRandomSuffix: false });
  }

  async putIfAbsent(key: string, body: StoreBody, contentType?: string): Promise<boolean> {
    assertKey(key);
    try {
      await put(key, toBody(body), { access: 'public', token: this.token, contentType, allowOverwrite: false, addRandomSuffix: false });
      return true;
    } catch (e) {
      // 이미 있으면 SDK 가 오류를 던진다. 실제로 있는지 다시 확인해 그 경우만 false 로 돌린다.
      if (await this.find(key)) return false;
      throw e;
    }
  }

  async del(key: string): Promise<void> {
    const hit = await this.find(key);
    if (hit) await del(hit.url, { token: this.token });
  }

  async list(prefix: string): Promise<string[]> {
    const out: string[] = [];
    let cursor: string | undefined;
    do {
      const r = await list({ prefix, cursor, limit: 1000, token: this.token });
      for (const b of r.blobs) out.push(b.pathname);
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    return out;
  }
}

const toBody = (b: StoreBody) => (typeof b === 'string' ? b : Buffer.from(b));
