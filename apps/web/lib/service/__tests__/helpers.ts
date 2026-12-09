import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { FileStore } from '../store/file';

/** 테스트마다 새 임시 폴더를 쓰는 파일 저장소 */
export async function tempStore(): Promise<FileStore> {
  return new FileStore(await mkdtemp(path.join(os.tmpdir(), 'webay-test-')));
}
