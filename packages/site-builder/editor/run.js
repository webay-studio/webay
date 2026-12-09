import { execFile } from 'node:child_process';
import { createEditorServer } from './server.js';

export function startEditor(dir, { port = 4174, open = true } = {}) {
  const server = createEditorServer(dir);
  server.listen(port, '127.0.0.1', () => {
    const addr = `http://127.0.0.1:${server.address().port}/`;
    console.log(`편집 화면: ${addr}  (끄려면 Ctrl+C)\n폴더: ${dir}`);
    if (open) {
      const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
      execFile(cmd, [addr], () => {});
    }
  });
  return server;
}
