// 빌드 때 1회(개발 서버): 예전 블록 조립기의 모양 전부(REGISTRY, 42종 · 1,115개)를 모양마다 하나씩 1440 폭으로 그려
// figcraft 부품(auto layout)과 미리보기 그림(webp)으로 바꾼다. 디자인 59개 변환(make-parts.mjs)과 같은 방법을 쓴다.
// 사용: node packages/site-builder/parts/make-legacy.mjs [--out apps/web/public/builder/parts] [--previews apps/web/public/builder/previews]
//        [--only 상단메뉴,푸터 또는 종류 이름 header,footer] [--limit 20]
//        [--thumbs-only --thumb-width 720 --thumb-max-h 1080]  미리보기 그림만 크게 다시 찍는다 (부품 JSON·library.json·색인은 안 건드림)
//   개발 서버에서: LEGACY_ONLY=header THUMB_W=720 THUMB_MAX_H=1080 THUMBS_ONLY=1 run-legacy-dev.sh <폴더>  (run-legacy-dev.sh 참고)
// 결과:
//   <out>/legacy/<종류>-<모양번호>.json   부품 한 개 (make-parts 와 같은 형식: { id, type, variant, kind, kindLabel, sections:[{ si:0, … root }] })
//   <out>/legacy-index.json              레거시 모양 색인 (종류·모양·부품 경로·미리보기 경로)
//   <out>/images/icon-lg*.png            SVG 아이콘 그림 (부품이 가리킨다)
//   <out>/legacy/_failures.json          변환 실패 목록 (모양, 종류, 이유)
//   <previews>/legacy/<종류>-<모양번호>.webp  미리보기 (폭 360)
// 실패한 모양은 목록에 적고 건너뛴다. 맥에서 무겁게 돌리지 않는다: packages/site-builder/parts/run-legacy-dev.sh (개발 서버 docker).
import { mkdir, writeFile, readFile, copyFile, readdir, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { REGISTRY } from '../src/blocks/index.js';
import { renderSite } from '../src/render.js';
import { extractSection } from './extract.js';
import { sectionPart } from './layout.js';
import { loadChromium } from './make-parts.mjs';
import { settle, sectionClip } from './make-previews.mjs';
import { kindOf } from './kinds.js';

const run = promisify(execFile);
const HERE = dirname(fileURLToPath(import.meta.url));
const SITE_ROOT = resolve(HERE, '..');
const REPO_ROOT = resolve(SITE_ROOT, '../..');
const SAMPLE = join(SITE_ROOT, 'samples/첫화면');
const WIDTH = 1440;
// 미리보기(썸네일) 폭·세로 자르기: 기본은 예전 그대로(폭 360, 자르지 않음). --thumb-width 720 --thumb-max-h 1080 처럼 크게 찍을 수 있다.
const args = process.argv.slice(2);
const argOf = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const only = argOf('--only', null)?.split(',');
const limit = Number(argOf('--limit', '0')) || Infinity;
const OUT = resolve(argOf('--out', join(REPO_ROOT, 'apps/web/public/builder/parts')));
const PREVIEWS = resolve(argOf('--previews', join(REPO_ROOT, 'apps/web/public/builder/previews')));
const PREVIEW_W = Number(argOf('--thumb-width', '360')) || 360;
const THUMB_MAX_H = Number(argOf('--thumb-max-h', '0')) || 0;   // 0 = 세로로 자르지 않음 (1440 폭 기준 픽셀)
const THUMBS_ONLY = args.includes('--thumbs-only');             // 미리보기 그림만 다시 찍는다: 부품 JSON·색인·실패 목록은 쓰지 않는다
const QUALITY = String(process.env.WEBP_Q ?? '60');
const CWEBP = process.env.CWEBP ?? 'cwebp';

/** 모양 목록: 종류(type) 순서 · 모양 순서 그대로. key = "<종류>-<모양번호>" (모양 번호는 종류마다 겹칠 수 있어 종류를 붙인다)
 *  onlyList: 블록 종류 이름(사진) 또는 종류 이름(basic) 을 쉼표로 받은 목록 */
export function variantList(onlyList = only, lim = limit) {
  const list = [];
  let typeIdx = 0;
  for (const def of REGISTRY.values()) {
    typeIdx += 1;
    if (onlyList && !onlyList.includes(def.type) && !onlyList.includes(kindOf(def.type).kind)) continue;
    for (const v of def.variants) list.push({ type: def.type, variant: v.id, typeIdx, key: `${def.type}-${v.id}` });
  }
  return list.slice(0, lim);
}

/** 원자 블록(제목·본문·버튼·사진)은 글·그림을 안 주면 빈 자리가 되므로 필수 입력에 보기 글·그림을 넣는다. 섹션 블록은 학원 정보로 채운다. */
export function sampleProps(type, academy) {
  // 강사소개: 학원.json 강사 목록에 사진이 없어 이름 첫 글자 칸(빈 사진 자리처럼 보임)이 된다 → 견본 사진을 넣는다 (T-326)
  if (type === '강사소개' && Array.isArray(academy?.강사)) {
    return { 항목: academy.강사.map((t) => ({ ...t, 사진: t.사진 || 'images/main.jpg' })) };
  }
  const def = REGISTRY.get(type);
  // 하위 메뉴 탭은 페이지 목록에서 탭을 만드는데, 한 페이지짜리 견본에는 탭이 없어 빈 줄이 된다 → 보기 탭을 넣는다
  // (415 는 탭 대신 props.항목 을 읽는다 → 415 가 빈 칸이 되던 원인. 둘 다 넣는다)
  if (type === '사진') return { 그림: 'images/main.jpg', 설명: '보기 설명' };
  if (type === '하위메뉴탭') return {
    탭: [{ 글자: '기초반', 링크: '#' }, { 글자: '심화반', 링크: '#' }, { 글자: '시험반', 링크: '#', 현재: true }],
    항목: [{ 제목: '기초반 안내' }, { 제목: '심화반 안내' }, { 제목: '시험반 안내' }],
  };
  if (def?.kind !== 'atom') return undefined;
  const props = {};
  for (const [key, spec] of Object.entries(def.inputs)) {
    if (spec.default !== undefined || !spec.required) continue;
    if (spec.type === 'image') props[key] = 'images/main.jpg';
    else if (spec.type === 'link') props[key] = '#';
    else props[key] = key === '글자' ? '버튼 글자' : '보기 글 한 줄';
  }
  return Object.keys(props).length ? props : undefined;
}

// T-334: 사진 자리(.ph 빈 칸)를 학원 사진으로 채우는 종류. 이 일곱 종류만 바꾼다 (다른 종류 부품은 그대로).
const PHOTO_FILL_TYPES = new Set(['상담신청', '상담폼', '채용폼', '지도', '지점안내', '공지소식', '자료실']);
/** 빈 .ph 칸에 학원 사진을 차례로 넣는다. 사진이 없으면 그대로 둔다. */
export function fillEmptyPhotos(html, academy) {
  const pics = (academy?.사진 ?? []).map((p) => (typeof p === 'string' ? p : p?.그림)).filter(Boolean);
  if (!pics.length) return html;
  let i = 0;
  return html.replace(/<(\w+) class="([^"]*)"([^>]*)>(?:<span class="[^"]*noimg[^"]*">[\s\S]*?<\/span>|<svg[\s\S]*?<\/svg>)?<\/\1>/g, (m, tag, cls, attrs) => (cls.split(/\s+/).some((c) => /(^|-)ph(-|$)/.test(c))
    ? `<${tag} class="${cls}"${attrs}><img src="${pics[i++ % pics.length]}" alt="" style="width:100%;height:100%;object-fit:cover;display:block"></${tag}>`
    : m));
}

/** 빈 사진 자리를 채울 보기 그림을 쓰는 담당 블록 (T-327: 과정·안내 / 소개 / 특장점 / 자주 묻는 질문 등) */
const EMPTY_PHOTO_TYPES = new Set(['커리큘럼', '시간표', '수강료', '학원소개', '특장점', '자주묻는질문', '비교표', '교재']);

/** 그림이 없는 빈 사진 칸(클래스 …-ph 인데 안이 비어 있는 div)에 보기 그림을 넣는다. 글이 든 자리표시는 건드리지 않는다. */
export function fillEmptyPhotosSample(html) {
  return html.replace(/<(div|span) class="([^"]*)"([^>]*)><\/\1>/g, (m, tag, cls, rest) => {
    if (!cls.split(/\s+/).some((c) => /(^|-)ph(-|$)/.test(c))) return m;
    return `<${tag} class="${cls}"${rest}><img src="images/main.jpg" alt="" style="display:block;width:100%;height:100%;object-fit:cover"></${tag}>`;
  });
}

/** 모양 하나를 한 섹션짜리 사이트로 만든다 (색·글꼴은 첫화면 샘플과 같음). */
export function singleSiteFiles(base, academy, type, variant) {
  // 기본으로 숨는 블록(상담 폼·채용 폼 등)도 보이게 한다
  const sec = { type, variant, show: true };
  const props = sampleProps(type, academy);
  if (props) sec.props = props;
  const site = { ...base, 페이지: [{ id: 'home', 제목: '홈', 섹션: [sec] }] };
  const files = renderSite(site, academy, { mark: true }).files;
  if (PHOTO_FILL_TYPES.has(type)) files["index.html"] = fillEmptyPhotos(files["index.html"], academy);
  if (EMPTY_PHOTO_TYPES.has(type)) {
    for (const name of Object.keys(files)) if (name.endsWith('.html')) files[name] = fillEmptyPhotosSample(files[name]);
  }
  return files;
}

/** 그림 자리: 섹션 칸들의 자리. 원자 블록(제목·본문·버튼 등)은 칸이 감싸지 않아 안의 모든 요소를 합친 자리로 찍는다 */
export async function clipFor(page, maxH = 0) {
  let clip = await sectionClip(page, 0);
  if (!clip) {
    clip = await page.evaluate(() => {
      const rs = [...document.querySelectorAll('div[data-sec="0"] *')].map((k) => k.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0);
      if (!rs.length) return null;
      const x0 = Math.min(...rs.map((r) => r.left));
      const y0 = Math.min(...rs.map((r) => r.top));
      const x1 = Math.max(...rs.map((r) => r.right));
      const y1 = Math.max(...rs.map((r) => r.bottom));
      return { x: x0 + window.scrollX, y: y0 + window.scrollY, width: x1 - x0, height: y1 - y0 };
    });
  }
  // 긴 부품은 위쪽 maxH 까지만 (핵심이 위에 있다는 가정). 0 이면 전부
  if (clip && maxH && clip.height > maxH) clip = { ...clip, height: maxH };
  return clip;
}

export async function toWebp(png, outFile, scratch, width = PREVIEW_W) {
  const tmp = join(scratch, `${Math.random().toString(36).slice(2)}.png`);
  await writeFile(tmp, png);
  await mkdir(dirname(outFile), { recursive: true });
  await run(CWEBP, ['-quiet', '-q', QUALITY, '-resize', String(width), '0', tmp, '-o', outFile]);
  await rm(tmp, { force: true });
}

async function main() {
  const base = JSON.parse(await readFile(join(SAMPLE, '사이트.json'), 'utf8'));
  const academy = JSON.parse(await readFile(join(SAMPLE, '학원.json'), 'utf8'));
  const list = variantList();
  console.log(`모양 ${list.length}개 변환 시작`);

  const chromium = await loadChromium();
  // CHROME 을 주면 그 브라우저를 쓴다 (개발 서버 docker 는 /usr/bin/chromium). root 로 돌 때는 --no-sandbox.
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
  const scratch = join(tmpdir(), 'prism-t286-legacy');
  const siteDir = join(scratch, 'site');
  await rm(scratch, { recursive: true, force: true });
  await mkdir(join(siteDir, 'images'), { recursive: true });
  for (const f of await readdir(join(SAMPLE, 'images'))) await copyFile(join(SAMPLE, 'images', f), join(siteDir, 'images', f));
  await mkdir(join(OUT, 'legacy'), { recursive: true });
  await mkdir(join(OUT, 'images'), { recursive: true });
  await mkdir(join(PREVIEWS, 'legacy'), { recursive: true });

  const page = await browser.newPage({ viewport: { width: WIDTH, height: 900 } });
  const index = [];
  const failures = [];
  let n = 0;
  let done = 0;
  try {
    for (const item of list) {
      n += 1;
      const { type, variant, typeIdx, key } = item;
      const { kind, kindLabel } = kindOf(type);
      const fail = (reason) => { failures.push({ key, type, variant, kind, reason }); console.log(`FAIL ${key}: ${reason}`); };
      try {
        const files = singleSiteFiles(base, academy, type, variant);
        // T-325: 모든 파일(style.css 포함)을 쓴다. index.html 만 쓰면 CSS 없이 그려져 깨짐 점검·부품 변환이 전부 틀렸다.
        for (const [name, body] of Object.entries(files)) await writeFile(join(siteDir, name), body);
        await page.goto(pathToFileURL(join(siteDir, 'index.html')).href, { waitUntil: 'load', timeout: 20000 }).catch(() => {});
        await settle(page);
        const mark = await page.evaluate(() => {
          const d = document.querySelector('div[data-sec]');
          return d ? { hole: d.getAttribute('data-hole') === '1' } : null;
        });
        if (!mark) { fail('섹션 자리가 없음'); continue; }
        if (mark.hole) { fail('빈 섹션(내용 없음)'); continue; }

        const prefix = `lg${typeIdx}-${variant}`;
        const res = await page.evaluate(extractSection, { root: 'div[data-sec="0"] > :first-child', prefix });
        if (res.error) { fail(res.error); continue; }
        for (const name of res.icons) {
          await page.locator(`[data-icon="${name}"]`).first().screenshot({ path: join(OUT, 'images', `icon-${name}.png`), omitBackground: true });
        }
        const root = sectionPart(res.tree, type, { width: WIDTH, header: type === '상단메뉴' });
        const partFile = `legacy/${key}.json`;
        const previewFile = `legacy/${key}.webp`;

        const clip = await clipFor(page, THUMB_MAX_H);
        if (!clip) { fail('보이는 칸이 없음 (그림 못 찍음)'); continue; }
        const png = await page.screenshot({ type: 'png', fullPage: true, clip });
        await toWebp(png, join(PREVIEWS, previewFile), scratch);
        if (THUMBS_ONLY) { done += 1; continue; }
        // 부품과 그림이 둘 다 되어야 저장한다 (그림 실패 시 부품 파일도 남기지 않음)
        await writeFile(join(OUT, partFile), JSON.stringify({
          id: key, type, variant, kind, kindLabel,
          sections: [{ si: 0, type, label: type, counts: res.counts, domCount: res.domCount, root }],
        }));

        index.push({ id: key, source: 'legacy', type, variant, kind, kindLabel, part: `parts/${partFile}`, partIndex: 0, preview: `previews/${previewFile}` });
      } catch (e) {
        fail(String(e?.message ?? e).slice(0, 300));
      }
      if (n % 100 === 0) console.log(`진행 ${n}/${list.length} (성공 ${THUMBS_ONLY ? done : index.length}, 실패 ${failures.length})`);
    }
  } finally {
    await browser.close();
  }
  if (THUMBS_ONLY) {
    // 그림만 다시 찍었다: 부품 JSON·library.json 과 맞추는 색인·실패 목록은 건드리지 않는다
    await rm(scratch, { recursive: true, force: true });
    console.log(`thumbs 성공=${done} 실패=${failures.length} (전체 ${list.length}, 폭 ${PREVIEW_W}${THUMB_MAX_H ? `, 세로 ${THUMB_MAX_H} 까지` : ''}) — 부품 JSON 은 쓰지 않음`);
    return;
  }
  await writeFile(join(OUT, 'legacy-index.json'), JSON.stringify(index));
  await writeFile(join(OUT, 'legacy', '_failures.json'), JSON.stringify(failures, null, 2));
  await rm(scratch, { recursive: true, force: true });
  console.log(`legacy 성공=${index.length} 실패=${failures.length} (전체 ${list.length})`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
