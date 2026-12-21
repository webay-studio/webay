// 레거시 모양 깨짐 점검 (T-312, 1차 점검 도구). 모양 하나를 빈 페이지에 한 섹션으로 그려 1440·390 폭에서
// 자동 검사(글 겹침·글 잘림·가로 넘침·틀 밖·빈 사진·깨진 글자·높이 0/보이는 칸 없음)하고 캡처한다.
// 사용: node packages/site-builder/parts/audit-legacy.mjs [--only 사진,header] [--widths 1440,390] [--out <폴더>] [--limit 20] [--per-sheet 24] [--no-contact]
//   --only: 블록 종류 이름(사진) 또는 종류 이름(header) 을 쉼표로. 생략하면 1,114개 전부.
// 결과(<out>/, 기본 shots/audit):
//   result.json            부품×폭 한 줄씩 { id, kind, type, variant, width, problems:[…], memo:{…}, shot }
//   summary.json           종류별 집계 (전체 부품 수, 폭별 깨짐 부품 수, 문제 종류별 부품 수)
//   summary.md             종류별 깨짐 건수표 (깨짐 있는 부품 수/전체)
//   shots/<폭>/<id>.png    부품 캡처 (섹션 자리, 폭별)
//   contact/<종류>-<폭>-<순번>.png  종류별 모아 보기 (칸마다 id·문제 표시)
// 그리는 기준: 편집기가 쓰는 렌더(src/render.js)로 한 섹션짜리 사이트를 그린 화면. 레거시 부품은 이 DOM 에서 만들어지므로
// 여기서 깨진 것은 부품에서도 깨진다. figcraft 에 넣은 뒤의 화면은 figcraft 웹 빌드가 있어야 해서 여기서는 찍지 않는다.
// 맥에서 돌리지 않는다: packages/site-builder/parts/run-audit-dev.sh (개발 서버 docker, 메모리 3g · cpu 2).
import { mkdir, writeFile, readFile, copyFile, readdir, rm } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { variantList, singleSiteFiles, clipFor } from './make-legacy.mjs';
import { loadChromium } from './make-parts.mjs';
import { settle } from './make-previews.mjs';
import { kindOf, KINDS } from './kinds.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE_ROOT = resolve(HERE, '..');
const REPO_ROOT = resolve(SITE_ROOT, '../..');
const SAMPLE = join(SITE_ROOT, 'samples/첫화면');

const args = process.argv.slice(2);
const argOf = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const only = argOf('--only', null)?.split(',') ?? null;
const limit = Number(argOf('--limit', '0')) || Infinity;
const WIDTHS = argOf('--widths', '1440,390').split(',').map(Number).filter(Boolean);
const OUT = resolve(argOf('--out', join(REPO_ROOT, 'shots/audit')));
const PER_SHEET = Number(argOf('--per-sheet', '24')) || 24;
const CONTACT = !args.includes('--no-contact');

export const PROBLEM_LABEL = {
  'no-visible': '보이는 칸이 없음',
  'empty-section': '빈 섹션',
  'zero-height': '높이 0',
  overlap: '글 겹침',
  clip: '글 잘림',
  'overflow-x': '가로 넘침',
  'out-of-frame': '틀 밖으로 나감',
  'empty-photo': '깨진·빈 사진',
  'no-photo': '사진 자리 빈 칸',
  'broken-glyph': '깨진 글자',
  error: '점검 오류',
};

/* 브라우저 안에서 도는 검사. page.evaluate 로 보내므로 바깥 변수를 쓰지 않는다. */
function auditInPage() {
  const problems = new Set();
  const memo = {};
  const sec = document.querySelector('div[data-sec="0"]');
  if (!sec) return { problems: ['no-visible'], memo: { reason: '섹션 자리 없음' } };
  const vw = document.documentElement.clientWidth;
  const cs = (el) => getComputedStyle(el);
  const isVisible = (el) => {
    const s = cs(el);
    if (s.display === 'none' || s.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const frame = sec.querySelector('section') || sec.firstElementChild || sec;
  const scrolls = (s) => /(hidden|auto|scroll|clip)/.test(`${s.overflowX} ${s.overflowY}`);
  // 가로 스크롤 줄·슬라이더처럼 틀 안에서 잘리는 칸은 "보이는 부분"만 본다 (틀 자체의 잘림은 아래 틀 검사가 본다)
  // 닫힌 <details>(아코디언)의 답 글은 화면에 안 보이지만 상자 크기는 남아 있어 겹침 오탐이 난다 (T-327): 펼친 것만 본다
  const clipped = (el) => {
    const sum = el.closest?.('summary');
    for (let p = el.parentElement; p && p !== frame && p !== document.body; p = p.parentElement) {
      if (p.tagName === 'DETAILS' && !p.open && !(sum && p.contains(sum))) return true;
      if (scrolls(cs(p))) return true;
    }
    return false;
  };
  const tag = (el) => {
    const c = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    return `${el.tagName.toLowerCase()}${c ? `.${c}` : ''} "${(el.textContent || '').trim().slice(0, 18)}"`;
  };
  const fr = frame.getBoundingClientRect();
  memo.frame = [Math.round(fr.width), Math.round(fr.height)];
  const all = [...sec.querySelectorAll('*')];
  const vis = all.filter(isVisible);
  memo.elements = vis.length;
  if (!vis.length) return { problems: ['no-visible'], memo };
  if (fr.height < 2) problems.add('zero-height');

  // 가로 넘침: 문서가 화면보다 넓거나, 보이는 칸이 화면 밖으로 나감
  const sw = document.documentElement.scrollWidth;
  memo.scrollWidth = sw;
  if (sw > vw + 1) problems.add('overflow-x');
  const past = vis.filter((el) => el.getBoundingClientRect().right > vw + 2 && !clipped(el));
  if (past.length) { problems.add('overflow-x'); memo.pastViewport = past.slice(0, 3).map(tag); }

  // 틀 밖으로 나감: 틀(섹션) 좌우를 벗어나 잘리지 않는 칸
  const outside = vis.filter((el) => { const r = el.getBoundingClientRect(); return (r.right > fr.right + 2 || r.left < fr.left - 2) && !clipped(el); });
  if (outside.length) { problems.add('out-of-frame'); memo.outFrame = outside.slice(0, 3).map(tag); }

  // 글 조각: 칸마다 바로 아래 텍스트 노드
  const textNodes = [];
  for (const el of vis) {
    for (const node of el.childNodes) if (node.nodeType === 3 && node.textContent.trim()) textNodes.push({ el, node });
  }
  memo.texts = textNodes.length;
  const rectOf = (node) => { const rg = document.createRange(); rg.selectNodeContents(node); return rg.getBoundingClientRect(); };

  // 깨진 글자: 대치 문자(�), 빈 네모(□·▯), 사용자 영역 문자
  const bad = /[�□▯-]/;
  const glyph = textNodes.filter((t) => bad.test(t.node.textContent));
  if (glyph.length) { problems.add('broken-glyph'); memo.glyph = glyph.slice(0, 3).map((t) => `${tag(t.el)} ${t.node.textContent.trim().slice(0, 12)}`); }

  // 글 잘림·높이 0: 글 조각이 자기 칸 밖으로 넘치거나, 잘리는 칸(overflow hidden)에서 넘친 글
  const doneEl = new Set();
  for (const { el, node } of textNodes) {
    if (doneEl.has(el)) continue;
    doneEl.add(el);
    const s = cs(el);
    const r = rectOf(node);
    if (r.height < 2) { problems.add('zero-height'); (memo.zeroHeight ||= []).push(tag(el)); }
    if (s.display === 'inline' || clipped(el)) continue;
    const box = el.getBoundingClientRect();
    if (r.width > 0 && r.right > box.right + 3) { problems.add('clip'); (memo.clipText ||= []).push(tag(el)); }
    if (/(hidden|clip)/.test(`${s.overflowX} ${s.overflowY}`) && (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2)) {
      problems.add('clip'); (memo.clipBox ||= []).push(tag(el));
    }
  }

  // 글 겹침: 보이는 글 조각끼리 면적이 작은 쪽의 1/4 넘게 겹침 (서로 다른 칸)
  // T-334: 여러 줄 글은 줄마다 따로 잰다 (글 전체 상자로 재면 옆에 놓인 고정 표시·첨부와 안 겹쳐도 겹친 것으로 잡힌다)
  const boxes = textNodes.filter((t) => !clipped(t.el)).slice(0, 700).flatMap((t) => {
    const rng = document.createRange(); rng.selectNodeContents(t.node);
    return [...rng.getClientRects()].map((q) => ({ t, r: { left: q.left, right: q.right, top: q.top, bottom: q.bottom, width: q.width, height: q.height } }));
  }).filter((b) => b.r.width > 0 && b.r.height > 0);
  const hits = [];
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i];
      const b = boxes[j];
      if (a.t.el === b.t.el) continue;
      // 안에 든 글끼리(굵은 글자 b 가 p 안에 있는 것 등)는 한 문단이라 겹침이 아니다 (T-327 오탐)
      if (a.t.el.contains(b.t.el) || b.t.el.contains(a.t.el)) continue;
      const iw = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const ih = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (iw <= 3 || ih <= 3) continue;
      const minArea = Math.min(a.r.width * a.r.height, b.r.width * b.r.height);
      if (iw * ih > 0.25 * minArea) hits.push(`${tag(a.t.el)} / ${tag(b.t.el)}`);
    }
  }
  if (hits.length) { problems.add('overlap'); memo.overlap = hits.slice(0, 3); memo.overlapCount = hits.length; }

  // 사진: 깨진 그림(주소 없음·읽기 실패), 그림 대신 쓰는 빈 칸(ph = 렌더러의 빈 사진 칸 클래스만. p9-ph 같은 카드 이름은 오탐이라 뺌 (T-326))
  const brokenImgs = [...sec.querySelectorAll('img')].filter((im) => isVisible(im) && (!im.getAttribute('src') || (im.complete && im.naturalWidth === 0)));
  if (brokenImgs.length) { problems.add('empty-photo'); memo.brokenImg = brokenImgs.slice(0, 3).map((im) => im.getAttribute('src') || '(주소 없음)'); }
  // 빈 사진 자리: 사진 칸(-ph)인데 안에 그림도 글도 없는 것만 (그림이나 이름표(글)가 든 자리표시는 설계된 칸이라 정상, T-327)
  const ph = all.filter((el) => typeof el.className === 'string' && el.className.split(/\s+/).some((c) => /(^|-)ph(-|$)/.test(c)) && isVisible(el) && !el.querySelector('img') && !el.textContent.trim());
  if (ph.length) { problems.add('no-photo'); memo.placeholders = ph.length; }
  memo.imgs = [...sec.querySelectorAll('img')].filter(isVisible).length;

  return { problems: [...problems], memo };
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** 부품별 한 줄씩 결과를 종류·폭별 집계로 바꾼다 */
export function summarize(results) {
  return KINDS.map(({ kind, label }) => {
    const rows = results.filter((r) => r.kind === kind);
    const total = new Set(rows.map((r) => r.id)).size;
    const broken = {};
    for (const w of WIDTHS) broken[w] = rows.filter((r) => r.width === w && r.problems.length).length;
    const anyBroken = new Set(rows.filter((r) => r.problems.length).map((r) => r.id)).size;
    const problems = {};
    for (const p of Object.keys(PROBLEM_LABEL)) {
      const per = {};
      for (const w of WIDTHS) per[w] = rows.filter((r) => r.width === w && r.problems.includes(p)).length;
      if (Object.values(per).some(Boolean)) problems[p] = per;
    }
    return { kind, label, total, broken, anyBroken, problems };
  }).filter((s) => s.total > 0);
}

function summaryMarkdown(sum) {
  const head = `| 종류 | 전체 | ${WIDTHS.map((w) => `깨짐 ${w}`).join(' | ')} | 둘 중 하나 | 문제 종류별 부품 수 |`;
  const sep = `|${'---|'.repeat(WIDTHS.length + 4)}`;
  const lines = sum.map((s) => {
    const probs = Object.entries(s.problems).map(([p, per]) => `${PROBLEM_LABEL[p]} ${WIDTHS.map((w) => per[w]).join('/')}`).join(', ');
    return `| ${s.label} (${s.kind}) | ${s.total} | ${WIDTHS.map((w) => `${s.broken[w]}/${s.total}`).join(' | ')} | ${s.anyBroken}/${s.total} | ${probs || '-'} |`;
  });
  const total = sum.reduce((a, s) => a + s.total, 0);
  const any = sum.reduce((a, s) => a + s.anyBroken, 0);
  lines.push(`| **합계** | **${total}** | ${WIDTHS.map((w) => `**${sum.reduce((a, s) => a + s.broken[w], 0)}/${total}**`).join(' | ')} | **${any}/${total}** | 폭 ${WIDTHS.join('·')} (부품 수 기준) |`);
  return `# 레거시 모양 1차 깨짐 점검\n\n칸 값은 "깨짐 있는 부품 수/전체 부품 수". 문제 종류 칸은 폭별 부품 수(${WIDTHS.join('/')}).\n\n${head}\n${sep}\n${lines.join('\n')}\n`;
}

function sheetHtml({ title, cols, cells }) {
  const body = cells.map((c) => `<figure class="cell"><div class="img">${c.shot ? `<img src="../${c.shot}">` : '<div class="none">그림 없음</div>'}</div>`
    + `<figcaption><b>${esc(c.id)}</b>${c.problems.length ? `<span class="bad">${esc(c.problems.map((p) => PROBLEM_LABEL[p] ?? p).join(' · '))}</span>` : '<span class="ok">깨짐 없음</span>'}</figcaption></figure>`).join('');
  return `<!doctype html><meta charset="utf-8"><title>${esc(title)}</title><style>
body{margin:0;background:#f3f3f5;font-family:"Noto Sans CJK KR",sans-serif;color:#111}
h1{font-size:18px;margin:14px 16px 4px}
.grid{display:grid;grid-template-columns:repeat(${cols},1fr);gap:12px;padding:8px 16px 16px}
.cell{margin:0;background:#fff;border:1px solid #ddd;border-radius:6px;padding:6px;min-width:0}
.img{background:#fff;border:1px solid #eee;min-height:40px;overflow:hidden}
.img img{width:100%;height:auto;display:block}
.none{padding:30px 0;color:#999;font-size:13px;text-align:center}
figcaption{font-size:12px;margin-top:6px;word-break:keep-all}
.bad{display:block;color:#b00020}.ok{display:block;color:#1b7a3a}
</style><h1>${esc(title)}</h1><div class="grid">${body}</div>`;
}

/** 종류·폭별 모아 보기 그림. 한 장에 PER_SHEET 개 */
async function contactSheets(browser, results) {
  const dir = join(OUT, 'contact');
  await mkdir(dir, { recursive: true });
  const page = await browser.newPage();
  const files = [];
  for (const w of WIDTHS) {
    const cols = w >= 1000 ? 4 : 6;
    const vw = w >= 1000 ? 1600 : 1440;
    await page.setViewportSize({ width: vw, height: 900 });
    for (const { kind, label } of KINDS) {
      const cells = results.filter((r) => r.width === w && r.kind === kind);
      for (let s = 0, sheet = 1; s < cells.length; s += PER_SHEET, sheet += 1) {
        const name = `${kind}-${w}-${String(sheet).padStart(2, '0')}`;
        const htmlPath = join(dir, `${name}.html`);
        await writeFile(htmlPath, sheetHtml({ title: `${label} · ${w}px · ${sheet}번째 (${s + 1}–${Math.min(s + PER_SHEET, cells.length)} / ${cells.length})`, cols, cells: cells.slice(s, s + PER_SHEET) }));
        await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load', timeout: 20000 });
        await page.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((ok) => { i.onload = ok; i.onerror = ok; })))));
        await page.screenshot({ path: join(dir, `${name}.png`), fullPage: true });
        await rm(htmlPath, { force: true });
        files.push(`contact/${name}.png`);
      }
    }
  }
  await page.close();
  return files;
}

async function main() {
  const base = JSON.parse(await readFile(join(SAMPLE, '사이트.json'), 'utf8'));
  const academy = JSON.parse(await readFile(join(SAMPLE, '학원.json'), 'utf8'));
  const list = variantList(only, limit);
  console.log(`점검 ${list.length}개 · 폭 ${WIDTHS.join(',')} · 결과 ${OUT}`);

  const chromium = await loadChromium();
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
  const scratch = join(tmpdir(), 'prism-t312-audit');
  const siteDir = join(scratch, 'site');
  await rm(scratch, { recursive: true, force: true });
  await mkdir(join(siteDir, 'images'), { recursive: true });
  for (const f of await readdir(join(SAMPLE, 'images'))) await copyFile(join(SAMPLE, 'images', f), join(siteDir, 'images', f));
  await mkdir(OUT, { recursive: true });

  const results = [];
  const page = await browser.newPage({ viewport: { width: WIDTHS[0], height: 900 } });
  let n = 0;
  try {
    for (const { type, variant, key } of list) {
      n += 1;
      const { kind } = kindOf(type);
      const push = (width, problems, memo, shot) => results.push({ id: key, kind, type, variant, width, problems, memo, ...(shot ? { shot } : {}) });
      try {
        const files = singleSiteFiles(base, academy, type, variant);
        // T-325: 모든 파일(style.css 포함)을 쓴다. index.html 만 쓰면 CSS 없이 그려져 깨짐 점검·부품 변환이 전부 틀렸다.
        for (const [name, body] of Object.entries(files)) await writeFile(join(siteDir, name), body);
        await page.setViewportSize({ width: WIDTHS[0], height: 900 });
        await page.goto(pathToFileURL(join(siteDir, 'index.html')).href, { waitUntil: 'load', timeout: 20000 }).catch(() => {});
        await settle(page);
        const hole = await page.evaluate(() => {
          const d = document.querySelector('div[data-sec="0"]');
          return d ? d.getAttribute('data-hole') === '1' : null;
        });
        for (const w of WIDTHS) {
          try {
            if (hole === null) { push(w, ['no-visible'], { reason: '섹션 자리 없음' }); continue; }
            if (hole) { push(w, ['empty-section'], { reason: '내용 없음(빈 섹션)' }); continue; }
            await page.setViewportSize({ width: w, height: 900 });
            await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
            const res = await page.evaluate(auditInPage);
            const problems = [...res.problems];
            let shot;
            const clip = await clipFor(page);
            if (clip) {
              // 가로로 넘친 부품은 넘친 만큼 넓게 찍어 넘침이 보이게 한다
              if (res.memo.scrollWidth > w) clip.width = Math.max(clip.width, res.memo.scrollWidth - clip.x);
              const png = await page.screenshot({ type: 'png', fullPage: true, clip });
              await mkdir(join(OUT, 'shots', String(w)), { recursive: true });
              await writeFile(join(OUT, 'shots', String(w), `${key}.png`), png);
              shot = `shots/${w}/${key}.png`;
            } else if (!problems.includes('no-visible')) problems.push('no-visible');
            push(w, problems, res.memo, shot);
          } catch (e) {
            push(w, ['error'], { error: String(e?.message ?? e).slice(0, 200) });
          }
        }
      } catch (e) {
        for (const w of WIDTHS) push(w, ['error'], { error: String(e?.message ?? e).slice(0, 200) });
      }
      if (n % 100 === 0) {
        console.log(`진행 ${n}/${list.length}`);
        await writeFile(join(OUT, 'result.json'), JSON.stringify(results, null, 1));
      }
    }
    const contact = CONTACT ? await contactSheets(browser, results) : [];
    const sum = summarize(results);
    await writeFile(join(OUT, 'result.json'), JSON.stringify(results, null, 1));
    await writeFile(join(OUT, 'summary.json'), JSON.stringify({ widths: WIDTHS, parts: list.length, kinds: sum, contact }, null, 1));
    await writeFile(join(OUT, 'summary.md'), summaryMarkdown(sum));
    console.log(summaryMarkdown(sum));
    console.log(`완료: 부품 ${list.length}개 · 결과 ${results.length}줄 · 종류별 모아 보기 ${contact.length}장`);
  } finally {
    await browser.close();
    await rm(scratch, { recursive: true, force: true });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
