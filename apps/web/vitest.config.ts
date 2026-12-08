import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// '@/...' 경로(라우트 파일이 쓰는 별칭)를 테스트에서도 풀 수 있게 한다.
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },
});
