#!/usr/bin/env node
import { build } from './build.js';
import { createPreviewServer } from './preview.js';
import { startEditor } from '../editor/run.js';
import { SiteError } from './errors.js';

const HELP = `사용법:
  node src/cli.js build <폴더> [--out dist]      정적 HTML 폴더로 내보내기
  node src/cli.js edit [폴더] [--port 4174] [--no-open]   클릭 편집 화면 (폴더를 안 쓰면 '내홈페이지')
  node src/cli.js preview <폴더> [--port 4173]   미리보기 서버 (휴대폰·PC 폭 전환)
<폴더> 안에는 사이트.json, 학원.json (그리고 images/)이 있어야 합니다.`;

const [cmd, dir, ...rest] = process.argv.slice(2);
const all = process.argv.slice(2);
const opt = (name, def) => { const i = all.indexOf(name); return i >= 0 ? all[i + 1] : def; };

try {
  if (cmd === 'build' && dir) {
    const r = await build(dir, opt('--out', 'dist'));
    for (const w of r.warnings) console.warn(`⚠ ${w}`);
    console.log(`✔ ${Object.keys(r.files).length}개 파일을 ${r.out} 에 만들었습니다.`);
  } else if (cmd === 'preview' && dir) {
    const port = Number(opt('--port', 4173));
    createPreviewServer(dir).listen(port, '127.0.0.1', () => console.log(`미리보기: http://127.0.0.1:${port}/  (끄려면 Ctrl+C)`));
  } else if (cmd === 'edit') {
    startEditor(dir && !dir.startsWith('--') ? dir : '내홈페이지', { port: Number(opt('--port', 4174)), open: !all.includes('--no-open') });
  } else {
    console.log(HELP);
    process.exitCode = cmd ? 1 : 0;
  }
} catch (e) {
  if (e instanceof SiteError) { console.error(`✘ ${e.message}`); process.exitCode = 1; } else throw e;
}
