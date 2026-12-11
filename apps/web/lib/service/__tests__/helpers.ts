import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { StoreRecords } from '../db/store-records';
import { FileStore } from '../store/file';

/** 테스트마다 새 임시 폴더를 쓰는 파일 저장소 */
export async function tempStore(): Promise<FileStore> {
  return new FileStore(await mkdtemp(path.join(os.tmpdir(), 'webay-test-')));
}

/** 파일 저장소 + 그 위의 기록 저장소 (StoreRecords). 시험에서 가장 자주 쓰는 짝. */
export async function tempEnv(): Promise<{ store: FileStore; records: StoreRecords }> {
  const store = await tempStore();
  return { store, records: new StoreRecords(store) };
}
