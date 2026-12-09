import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { compile } from './build.js';
import { SiteError } from './errors.js';

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' };

const frame = (pages, widths) => `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>미리보기</title>
<style>
body{margin:0;font-family:sans-serif;background:#2b2f38;color:#fff;height:100vh;display:flex;flex-direction:column}
.bar{display:flex;gap:8px;align-items:center;padding:8px 14px;background:#1c2330;flex-wrap:wrap}
.bar button,.bar select{font:inherit;padding:6px 14px;border-radius:6px;border:1px solid #556;background:#2b3342;color:#fff;cursor:pointer}
.bar button.on{background:#2f6fed;border-color:#2f6fed}
.stage{flex:1;display:flex;justify-content:center;overflow:auto;padding:12px}
iframe{border:0;background:#fff;height:100%;transition:width .2s;max-width:100%;border-radius:6px}
small{opacity:.6;margin-left:auto}
</style></head><body>
<div class="bar">
${Object.entries(widths).map(([n, w]) => `<button data-w="${w}">${n} ${w}px</button>`).join('')}
<select id="pg">${pages.map((p) => `<option value="${p.file}">${p.제목}</option>`).join('')}</select>
<small>파일을 고치고 새로고침(↻)하면 바로 반영됩니다</small><button id="rl">↻ 새로고침</button>
</div>
<div class="stage"><iframe id="f" src="/${pages[0].file}"></iframe></div>
<script>
const f=document.getElementById('f'),pg=document.getElementById('pg');
function setW(w){f.style.width=w+'px';document.querySelectorAll('[data-w]').forEach(b=>b.classList.toggle('on',b.dataset.w==w));}
document.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>setW(b.dataset.w));
pg.onchange=()=>{f.src='/'+pg.value};
document.getElementById('rl').onclick=()=>{location.reload()};
setW(${widths.PC});
</script></body></html>`;

export function createPreviewServer(dir) {
  return createServer(async (req, res) => {
    try {
      const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      let result;
      try { result = await compile(dir); } catch (e) {
        if (!(e instanceof SiteError)) throw e;
        res.writeHead(500, { 'content-type': 'text/html; charset=utf-8' });
        return res.end(`<pre style="font:15px/1.6 sans-serif;padding:24px;white-space:pre-wrap;color:#b00020">${e.message.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`);
      }
      if (url === '/' || url === '/__preview') {
        const pages = result.site.페이지.map((p, i) => ({ 제목: p.제목, file: i === 0 ? 'index.html' : `${p.id}.html` }));
        res.writeHead(200, { 'content-type': MIME['.html'] });
        return res.end(frame(pages, { 휴대폰: 390, 태블릿: 768, PC: 1280 }));
      }
      const name = url.replace(/^\//, '');
      if (name in result.files) {
        res.writeHead(200, { 'content-type': MIME[extname(name)] ?? 'text/plain' });
        return res.end(result.files[name]);
      }
      const safe = normalize(name);
      const file = join(result.root, safe);
      if (!safe.startsWith('images') || safe.includes('..') || !existsSync(file)) { res.writeHead(404); return res.end('없는 파일'); }
      res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
      res.end(await readFile(file));
    } catch (e) {
      res.writeHead(500); res.end(String(e.message));
    }
  });
}
