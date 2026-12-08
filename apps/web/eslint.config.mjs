import { defineConfig } from "eslint/config";
import next from "eslint-config-next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig([
  // 편집 화면(public/editor)은 tools/site-builder 의 원본 그대로 두는 일반 JS라 린트하지 않는다
  { ignores: ["public/editor/**"] },
  {
    extends: [...next],
  },
]);
