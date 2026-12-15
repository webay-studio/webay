// 클릭 편집 화면 서버. 블록 목록·입력 항목은 src/blocks 의 정의(REGISTRY)를 읽어 자동으로 만든다.
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, cp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { extname, join, normalize, resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REGISTRY } from '../src/blocks/index.js';
import { STYLE_OPTIONS, STYLE_DEFAULTS, FONT_LINKS } from '../src/style.js';
import { ACADEMY_KEYS, validateAcademy, validateSite } from '../src/validate.js';
import { renderSite } from '../src/render.js';
import { build, SITE_FILE, ACADEMY_FILE } from '../src/build.js';
import { SiteError, parseJson } from '../src/errors.js';
import { easyInfo, cleanLabel, GROUP_ORDER, HIDDEN_INPUTS } from './block-info.js';
import { cleanUsage } from './public/data.js';
import { DESIGNS, applyDesign, designList, LayoutWarning } from './designs.js';
import { shapeGroup } from './shape-groups.js';
import { designGroups, groupChips } from './design-groups.js';
import { designApply, designPreviews, exampleOf, exampleFilePath } from './core.js';

// 조사 숫자: 학원 419곳(대학·학원 아님 제외) 분석 — docs/research/academy-design-deep.md
export const RESEARCH_SITES = 419;

const HERE = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(HERE, 'public');
const SAMPLES = join(HERE, '..', 'samples');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.gif': 'image/gif' };
const IMAGE_EXT = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'];
const ACADEMY_LISTS = ['과목', 'SNS', '특징', '강사', '커리큘럼', '시간표', '수강료', '실적', '후기', '사진', '영상', '공지', '자료'];

// 처음 켜면 바로 만들어지는 첫 화면 예시 (유형 고르기 없이 곧바로 편집)
const FIRST_SCREEN = join(SAMPLES, '첫화면');

/** 블록 정의 → 화면용 설명 (함수는 빼고 이름·입력·모양만) */
export function buildSchema() {
  const blocks = [...REGISTRY.values()].map((b) => {
    const info = easyInfo(b);
    const hidden = HIDDEN_INPUTS[b.type] ?? [];
    return {
      type: b.type, kind: b.kind, label: b.label ?? b.type, name: info.name, desc: info.desc, group: info.group, sample: info.sample,
      inputs: Object.fromEntries(Object.entries(b.inputs ?? {}).filter(([k]) => !hidden.includes(k)).map(([k, d]) => [k, { label: cleanLabel(d.label ?? k), rawLabel: d.label, type: d.type, required: !!d.required, default: d.default, item: d.item, options: d.options }])),
      // usage(몇 곳에서 쓰는 모양인지)·source(출처 설명)는 있을 때만 내보낸다. 모양 바꾸기 화면에서 'N곳 사용'으로 보인다.
      variants: b.variants.map((v) => ({
        id: v.id, name: v.name,
        ...(shapeGroup(b.type, v) ? { 묶음: shapeGroup(b.type, v) } : {}),
        ...(cleanUsage(v.usage) !== undefined ? { usage: cleanUsage(v.usage) } : {}),
        ...(typeof v.source === 'string' && v.source ? { source: v.source } : {}),
      })),
    };
  });
  blocks.sort((a, c) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(c.group));
  // 편집 화면 문구('N가지 모양')에 쓰는 실제 모양 수: 영역(섹션) 블록의 모양만 센다. 작은 조각(atom)은 뺀다.
  const shapeCount = [...REGISTRY.values()].filter((b) => b.kind === 'section').reduce((n, b) => n + b.variants.length, 0);
  return {
    blocks, groups: GROUP_ORDER, shapeCount, researchSites: RESEARCH_SITES,
    style: { options: Object.fromEntries(Object.entries(STYLE_OPTIONS).map(([k, v]) => [k, Object.keys(v)])), defaults: STYLE_DEFAULTS, fontLinks: FONT_LINKS },
    academy: { keys: ACADEMY_KEYS, lists: ACADEMY_LISTS, required: ['이름', '전화', '주소'] },
  };
}

export const emptySite = () => ({ 스타일: {}, 페이지: [{ id: 'home', 제목: '홈', 섹션: [{ type: '상단메뉴', variant: 1 }, { type: '푸터', variant: 1 }] }] });

const readJson = async (dir, name) => parseJson(await readFile(join(dir, name), 'utf8'), name);

/** 두 json을 검사하고 그려 본다. 문제가 있으면 errors 에 한국어로 담는다. */
export function tryRender(site, academy, opts = {}) {
  const errors = [...validateAcademy(academy), ...validateSite(site, academy)];
  if (errors.length) return { ok: false, errors };
  try {
    const r = renderSite(site, academy, opts);
    return { ok: true, errors: [], warnings: r.warnings, files: r.files };
  } catch (e) {
    return { ok: false, errors: [`그리는 중 오류: ${e.message}`] };
  }
}

const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };
const readRaw = (req, limit = 25e6) => new Promise((ok, no) => {
  const chunks = []; let n = 0;
  req.on('data', (c) => { n += c.length; if (n > limit) { no(new Error('파일이 너무 큽니다')); req.destroy(); } else chunks.push(c); });
  req.on('end', () => ok(Buffer.concat(chunks))); req.on('error', no);
});
const readBody = async (req) => JSON.parse((await readRaw(req)).toString('utf8') || '{}');
const pageList = (site) => site.페이지.map((p, i) => ({ id: p.id, 제목: p.제목, file: i === 0 ? 'index.html' : `${p.id}.html` }));
const send = (res, name, body) => { res.writeHead(200, { 'content-type': MIME[extname(name)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); res.end(body); };

/** 디자인 예시의 사진을 작업 폴더 images/ 에 복사한다 (예시를 입히면 그 사진이 쓰인다). 같은 이름은 덮어쓴다. */
async function copyExampleImages(dir, id) {
  const ex = exampleOf(id);
  if (!ex?.images.length) return;
  await mkdir(join(dir, 'images'), { recursive: true });
  for (const name of ex.images) await cp(join(ex.dir, 'images', name), join(dir, 'images', name));
}

/** 기본 폴더 안 파일 하나를 안전하게 읽는다 (폴더 밖·images 밖 접근 막기) */
async function sendImage(res, root, name) {
  const safe = normalize(name);
  const file = join(root, safe);
  if (!safe.startsWith('images') || safe.includes('..') || !existsSync(file)) { res.writeHead(404); return res.end('없는 파일'); }
  send(res, file, await readFile(file));
}

export function createEditorServer(dir) {
  const root = resolve(dir);
  let lastFiles = {};
  const schema = buildSchema();
  const hasProject = () => existsSync(join(root, SITE_FILE)) && existsSync(join(root, ACADEMY_FILE));
  // 첫 화면 예시를 작업 폴더에 그대로 만든다 (저장본이 없을 때, 그리고 '처음부터'일 때)
  const useFirstScreen = async () => {
    const site = await readJson(FIRST_SCREEN, SITE_FILE);
    const academy = await readJson(FIRST_SCREEN, ACADEMY_FILE);
    await mkdir(root, { recursive: true });
    await rm(join(root, 'images'), { recursive: true, force: true });
    if (existsSync(join(FIRST_SCREEN, 'images'))) await cp(join(FIRST_SCREEN, 'images'), join(root, 'images'), { recursive: true });
    await writeFile(join(root, SITE_FILE), JSON.stringify(site, null, 2) + '\n');
    await writeFile(join(root, ACADEMY_FILE), JSON.stringify(academy, null, 2) + '\n');
    return { has: true, site, academy };
  };
  const state = async () => (hasProject() ? { has: true, site: await readJson(root, SITE_FILE), academy: await readJson(root, ACADEMY_FILE) } : useFirstScreen());
  // 목록용 작은 그림의 학원 정보 바탕(빈 칸을 채우는 예시 자료)
  const demoAcademy = () => readJson(FIRST_SCREEN, ACADEMY_FILE);
  // 블록 묶음 하나를 한 장짜리 미리보기 HTML 로 (실패하면 빈 문자열)
  const oneDoc = (site, academy) => {
    try {
      const files = renderSite(site, academy, {}).files;
      const css = files['style.css'] + '\n.sec-nav{position:static!important}';
      return files['index.html'].replace('<head>', '<head><base href="/preview/">').replace('<link rel="stylesheet" href="style.css">', `<style>${css}</style>`);
    } catch { return ''; }
  };

  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      const path = decodeURIComponent(url.pathname);

      if (path === '/api/schema') return json(res, 200, { ...schema, dir: root });
      if (path === '/api/state') {
        try { return json(res, 200, await state()); } catch (e) {
          if (e instanceof SiteError) return json(res, 400, { error: e.message });
          throw e;
        }
      }
      if (path === '/api/reset' && req.method === 'POST') return json(res, 200, await useFirstScreen());
      if (path === '/api/designs') {
        // 목록 + 묶음(첫 화면 종류·색 계열, design-groups.js 에서 계산) + 묶음 칩 + 실제 등록 개수
        const byId = new Map(DESIGNS.map((d) => [d.id, d]));
        const designs = designList().map((d) => ({ ...d, 묶음: designGroups(byId.get(d.id)) }));
        return json(res, 200, { designs, count: designs.length, chips: groupChips(DESIGNS), researchSites: RESEARCH_SITES });
      }
      if (path === '/api/design-previews' && req.method === 'POST') {
        // 지금 내용에 디자인 하나씩을 입힌 홈 미리보기. ids 를 주면 그 디자인만(화면에 보이는 것만 그리기), 없으면 목록 전체 순서대로
        // 예시가 있는 디자인은 그 예시(학원 정보·페이지·사진)를, 없으면 지금 내용에 입힌 것을 보여 준다 (core.js designPreviews)
        const { site, academy, ids } = await readBody(req);
        return json(res, 200, designPreviews(site, academy, ids, '/preview/', '/design-sample'));
      }
      if (path === '/api/design-apply' && req.method === 'POST') {
        // 예시가 있으면 학원 정보·페이지·사진까지 바꾼다(사진은 images/ 에 복사). 직접 고친 내용이 있으면
        // 지워도됨: true 없이는 바꾸지 않고 경고(warning·lost)만 돌려준다 → 화면에서 확인을 받은 뒤 다시 부른다.
        const { id, site, academy, 영역순서, 지워도됨 } = await readBody(req);
        const r = designApply(site, id, { 영역순서, 지워도됨, academy });
        if (!r) return json(res, 400, { error: '없는 디자인입니다.' });
        if (r.warning) return json(res, 200, { warning: r.warning, lost: r.lost });
        if (exampleOf(id)) await copyExampleImages(root, id);
        return json(res, 200, r.academy ? { site: r.site, academy: r.academy } : { site: r.site });
      }
      if (path === '/design-sample' && req.method === 'GET') {
        // 미리보기 안의 예시 사진 (samples/디자인/<id>/images/… 만, 폴더 밖은 막는다)
        const file = exampleFilePath(url.searchParams.get('id') ?? '', url.searchParams.get('name') ?? '');
        if (!file) { res.writeHead(404); return res.end('없는 파일'); }
        return send(res, file, await readFile(file));
      }
      if (path === '/api/render' && req.method === 'POST') {
        const { site, academy } = await readBody(req);
        const r = tryRender(site, academy, { mark: true });
        if (!r.ok) return json(res, 200, { ok: false, errors: r.errors });
        lastFiles = r.files;
        return json(res, 200, { ok: true, pages: pageList(site) });
      }
      if (path === '/api/thumb' && req.method === 'POST') {
        // 목록용 작은 그림: 블록을 현재 스타일·학원 정보(없는 건 예시 자료)로 그려 한 장짜리 HTML 로 돌려준다.
        const { items, style, academy } = await readBody(req);
        const demo = await demoAcademy();
        const acad = { ...demo, ...Object.fromEntries(Object.entries(academy ?? {}).filter(([, v]) => !(Array.isArray(v) && !v.length) && v !== '')) };
        const docs = items.map((it) => oneDoc({ 스타일: style ?? {}, 페이지: [{ id: 'thumb', 제목: '미리보기', 섹션: [{ type: it.type, variant: it.variant ?? 1, props: it.props ?? {} }] }] }, acad));
        return json(res, 200, { docs });
      }
      if (path === '/api/upload' && req.method === 'POST') {
        const raw = url.searchParams.get('name') ?? 'image.png';
        const ext = extname(raw).toLowerCase();
        if (!IMAGE_EXT.includes(ext)) return json(res, 400, { error: '사진 파일(png, jpg, webp, gif, svg)만 올릴 수 있어요.' });
        const base = basename(raw, extname(raw)).replace(/[^0-9A-Za-z가-힣_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'image';
        await mkdir(join(root, 'images'), { recursive: true });
        let name = `${base}${ext}`; let n = 2;
        while (existsSync(join(root, 'images', name))) name = `${base}-${n++}${ext}`;
        await writeFile(join(root, 'images', name), await readRaw(req));
        return json(res, 200, { ok: true, path: `images/${name}` });
      }
      if ((path === '/api/save' || path === '/api/export') && req.method === 'POST') {
        const { site, academy } = await readBody(req);
        const errors = [...validateAcademy(academy), ...validateSite(site, academy)];
        if (errors.length) return json(res, 200, { ok: false, errors });
        await mkdir(root, { recursive: true });
        await writeFile(join(root, SITE_FILE), JSON.stringify(site, null, 2) + '\n');
        await writeFile(join(root, ACADEMY_FILE), JSON.stringify(academy, null, 2) + '\n');
        if (path === '/api/save') return json(res, 200, { ok: true });
        const r = await build(root, join(root, 'dist'));
        return json(res, 200, { ok: true, out: r.out, count: Object.keys(r.files).length });
      }
      if (path === '/api/reveal' && req.method === 'POST') {
        const target = join(root, 'dist');
        if (existsSync(target)) execFile(process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open', [target], () => {});
        return json(res, 200, { ok: true });
      }

      if (path.startsWith('/preview/')) {
        const name = path.slice('/preview/'.length);
        if (name in lastFiles) return send(res, name, lastFiles[name]);
        return sendImage(res, root, name);
      }
      if (path === '/favicon.ico') { res.writeHead(204); return res.end(); }
      if (path.startsWith('/images/')) return sendImage(res, root, path.slice(1)); // 미리보기 그림이 기준 주소 없이 불러질 때를 위한 안전장치

      const rel = path === '/' ? 'index.html' : normalize(path).replace(/^\/+/, '');
      const file = join(PUBLIC, rel);
      if (rel.includes('..') || !file.startsWith(PUBLIC) || !existsSync(file)) { res.writeHead(404); return res.end('없는 파일'); }
      send(res, file, await readFile(file));
    } catch (e) {
      json(res, 500, { error: String(e.message) });
    }
  });
}

