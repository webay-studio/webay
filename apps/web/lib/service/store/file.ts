// 로컬 파일 저장소 (개발·테스트). 기본 폴더는 apps/web/.data/ (WEBAY_DATA_DIR 로 바꿀 수 있음).
import { mkdir, open, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { assertKey, type Store, type StoreBody } from './types';

const isCode = (e: unknown, code: string) => (e as NodeJS.ErrnoException)?.code === code;

export class FileStore implements Store {
  private readonly root: string;

  constructor(root: string) {
    this.root = path.resolve(root);
  }

  private at(key: string): string {
    assertKey(key);
    const file = path.join(this.root, ...key.split('/'));
    if (!file.startsWith(this.root + path.sep)) throw new Error(`잘못된 저장 위치예요: ${key}`);
    return file;
  }

  async get(key: string): Promise<Uint8Array | null> {
    try {
      return new Uint8Array(await readFile(this.at(key)));
    } catch (e) {
      if (isCode(e, 'ENOENT')) return null;
      throw e;
    }
  }

  async put(key: string, body: StoreBody): Promise<void> {
    const file = this.at(key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, body);
  }

  async putIfAbsent(key: string, body: StoreBody): Promise<boolean> {
    const file = this.at(key);
    await mkdir(path.dirname(file), { recursive: true });
    let handle;
    try {
      // 'wx' 는 이미 있으면 실패한다 → 운영체제가 원자적으로 막아 준다.
      handle = await open(file, 'wx');
    } catch (e) {
      if (isCode(e, 'EEXIST')) return false;
      throw e;
    }
    try {
      await handle.writeFile(body);
    } finally {
      await handle.close();
    }
    return true;
  }

  async del(key: string): Promise<void> {
    await rm(this.at(key), { force: true });
  }

  async list(prefix: string): Promise<string[]> {
    const dirKey = prefix.includes('/') ? prefix.slice(0, prefix.lastIndexOf('/')) : '';
    const start = dirKey ? path.join(this.root, ...dirKey.split('/')) : this.root;
    const out: string[] = [];
    const walk = async (dir: string): Promise<void> => {
      let entries;
      try {
        entries = await readdir(dir, { withFileTypes: true });
      } catch (e) {
        if (isCode(e, 'ENOENT')) return;
        throw e;
      }
      for (const ent of entries) {
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) await walk(full);
        else {
          const key = path.relative(this.root, full).split(path.sep).join('/');
          if (key.startsWith(prefix)) out.push(key);
        }
      }
    };
    await walk(start);
    return out;
  }
}
