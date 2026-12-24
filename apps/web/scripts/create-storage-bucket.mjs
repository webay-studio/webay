#!/usr/bin/env node
// Supabase Storage 비공개 버킷 만들기 (한 번만). 이미 있으면 바꾸지 않고, 비공개·크기 한도만 확인한다.
// 사용 (apps/web 에서): NEXT_PUBLIC_SUPABASE_URL 과 SUPABASE_SECRET_KEY 를 환경변수로 주고
//   node scripts/create-storage-bucket.mjs
// .env 파일은 읽지 않는다. 키 값은 출력하지 않는다.
import { createClient } from '@supabase/supabase-js';

const BUCKET = 'webay-files'; // lib/service/store/supabase.ts 의 STORAGE_BUCKET 과 같아야 한다.
const SIZE_LIMIT = 25_000_000; // lib/service/files.ts 의 MAX_UPLOAD_BYTES 이상

function stop(message) {
  console.error(message);
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.SUPABASE_SECRET_KEY?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
if (!url || !key) stop('NEXT_PUBLIC_SUPABASE_URL 과 SUPABASE_SECRET_KEY 환경변수가 필요해요.');

const { storage } = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
console.log(`대상: ${new URL(url).host}, 버킷 ${BUCKET}`);

let { data: bucket, error } = await storage.getBucket(BUCKET);
if (error) {
  const missing = error.code === 'NoSuchBucket' || /bucket not found/i.test(error.message);
  if (!missing) stop(`버킷 확인 실패: ${error.message}`);
  const made = await storage.createBucket(BUCKET, { public: false, fileSizeLimit: SIZE_LIMIT });
  if (made.error) stop(`버킷 만들기 실패: ${made.error.message}`);
  console.log('버킷을 만들었어요.');
  ({ data: bucket, error } = await storage.getBucket(BUCKET));
  if (error) stop(`만든 뒤 확인 실패: ${error.message}`);
} else {
  console.log('버킷이 이미 있어요. 그대로 둡니다.');
}

if (bucket.public !== false) stop('이 버킷은 공개 상태예요. 대시보드에서 비공개(Public bucket 끔)로 바꿔 주세요.');
if (bucket.file_size_limit && bucket.file_size_limit < SIZE_LIMIT) {
  stop(`파일 크기 한도(${bucket.file_size_limit})가 ${SIZE_LIMIT} 보다 작아요. 대시보드에서 늘려 주세요.`);
}
console.log(`확인: 비공개, 파일 크기 한도 ${bucket.file_size_limit ?? '프로젝트 기본'}`);
