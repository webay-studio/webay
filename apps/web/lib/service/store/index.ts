// 저장소 고르기: STORE=file(기본) 또는 STORE=blob. 프로세스당 한 번만 만든다.
import path from 'node:path';
import { storeKind } from '../config';
import { BlobStore } from './blob';
import { FileStore } from './file';
import type { Store } from './types';

export type { Store, StoreBody } from './types';
export { getJson, putJson, assertKey } from './types';

let current: Store | undefined;

export function getStore(): Store {
  if (current) return current;
  if (storeKind() === 'blob') {
    const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    if (!token) throw new Error('STORE=blob 이면 BLOB_READ_WRITE_TOKEN 환경변수가 필요해요.');
    current = new BlobStore(token, { baseUrl: process.env.BLOB_BASE_URL });
  } else {
    current = new FileStore(process.env.WEBAY_DATA_DIR?.trim() || path.resolve(process.cwd(), '.data'));
  }
  return current;
}

/** 테스트에서 다른 저장소를 끼워 넣을 때만 쓴다. undefined 로 두면 다시 고른다. */
export function setStoreForTest(store: Store | undefined): void {
  current = store;
}
