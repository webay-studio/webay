// 기록 저장소 고르기.
//   · SUPABASE_SECRET_KEY 를 먼저 보고, 없으면 SUPABASE_SERVICE_ROLE_KEY 를 본다 (옛 이름).
//   · 서버 키와 NEXT_PUBLIC_SUPABASE_URL 이 둘 다 있으면 Supabase, 아니면 파일(또는 STORE) 위 json.
//   · 키 값은 코드에 두지 않고 환경변수에서만 읽는다.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getStore } from '../store';
import { StoreRecords } from './store-records';
import { SupabaseRecords } from './supabase-records';
import type { Records } from './types';

export * from './types';
export { StoreRecords, recordKeys } from './store-records';
export { SupabaseRecords } from './supabase-records';

type Env = Record<string, string | undefined>;

/** 서버 키와 URL 이 다 있을 때만 값을 준다. 없으면 null (그러면 파일 기록을 쓴다). */
export function supabaseConfig(env: Env = process.env): { url: string; key: string } | null {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = env.SUPABASE_SECRET_KEY?.trim() || env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return url && key ? { url, key } : null;
}

let client: SupabaseClient | undefined;
let override: Records | undefined;

export function getRecords(env: Env = process.env): Records {
  if (override) return override;
  const cfg = supabaseConfig(env);
  if (!cfg) return new StoreRecords(getStore());
  // 세션을 저장하지 않는다 (서버 전용 클라이언트)
  client ??= createClient(cfg.url, cfg.key, { auth: { persistSession: false, autoRefreshToken: false } });
  return new SupabaseRecords(client);
}

/** 테스트에서 다른 기록 저장소를 끼워 넣을 때만 쓴다. undefined 로 두면 다시 고른다. */
export function setRecordsForTest(records: Records | undefined): void {
  override = records;
}
