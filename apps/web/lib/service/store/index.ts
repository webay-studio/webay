// 저장소 고르기: file(로컬 기본)·blob·supabase(Vercel 운영 기본). 규칙은 config.ts 의 storeKind. 프로세스당 한 번만 만든다.
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { storeKind, supabaseConfig } from '../config';
import { BlobStore } from './blob';
import { FileStore } from './file';
import { SupabaseStore } from './supabase';
import type { Store } from './types';

export type { Store, StoreBody } from './types';
export { getJson, putJson, assertKey } from './types';

let current: Store | undefined;

export function getStore(): Store {
  if (current) return current;
  const kind = storeKind();
  if (kind === 'supabase') {
    const cfg = supabaseConfig();
    if (!cfg) {
      const message = 'STORE=supabase 면 NEXT_PUBLIC_SUPABASE_URL 과 SUPABASE_SECRET_KEY 환경변수가 필요해요.';
      console.error('[webay]', message);
      throw new Error(message);
    }
    current = new SupabaseStore(createClient(cfg.url, cfg.key, { auth: { persistSession: false, autoRefreshToken: false } }));
  } else if (kind === 'blob') {
    const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    if (!token) throw new Error('STORE=blob 이면 BLOB_READ_WRITE_TOKEN 환경변수가 필요해요.');
    current = new BlobStore(token, { baseUrl: process.env.BLOB_BASE_URL });
  } else {
    if (process.env.VERCEL === '1') {
      console.error(
        '[webay] Vercel 에서는 파일 저장소에 쓸 수 없어요. STORE=supabase 와 NEXT_PUBLIC_SUPABASE_URL·SUPABASE_SECRET_KEY 를 확인해 주세요. ' +
          `(VERCEL_ENV=${process.env.VERCEL_ENV ?? '없음'}, Supabase 설정 ${supabaseConfig() ? '있음' : '없음'})`,
      );
    }
    current = new FileStore(process.env.WEBAY_DATA_DIR?.trim() || path.resolve(process.cwd(), '.data'));
  }
  return current;
}

/** 테스트에서 다른 저장소를 끼워 넣을 때만 쓴다. undefined 로 두면 다시 고른다. */
export function setStoreForTest(store: Store | undefined): void {
  current = store;
}
