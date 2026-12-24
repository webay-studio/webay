// 디자인 하나의 '예시 홈' 한 곳. 부품(make-parts) · 부품 미리보기(make-previews) · 목록 그림(shot-designs)이 모두 여기서 나온다.
// 셋 중 하나라도 다른 예시를 쓰면 "목록 그림과 눌러서 들어가는 내용이 다른" 일이 생긴다 (T-358). 새 도구도 이 모듈을 거친다.
// 예시 = samples/디자인/<id>/ (사이트.json·학원.json·images) 에 디자인의 색·글꼴·모양을 입힌 첫 페이지.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DESIGN_FILES } from '../editor/designs.js';
import { exampleOf } from '../editor/examples.js';
import { exampleApplied } from '../editor/core.js';
import { renderSite } from '../src/render.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '../../..');
/** 편집기가 글을 그리는 글꼴. 재는 글꼴·찍는 글꼴을 편집기와 맞춘다 (줄바꿈이 같게) */
const EDITOR_FONT = process.env.PART_FONT ?? join(REPO_ROOT, 'apps/web/public/figcraft/fonts/PretendardVariable.ttf');

/** 학원 이름을 줄여 쓴 문구가 있는 디자인 (본인 정보를 넣을 때 이름 전체로 바꾼다). 흔한 낱말인 이름은 넣지 않는다. */
export const ALIASES = { charcoal: ['셈결'], c08: ['머묾'] };

export const registeredDesigns = (only) => DESIGN_FILES.filter((d) => d.등록 && (!only || only.includes(d.id)));

/** 다른 쪽으로 가는 주소(consult.html 등)는 한 쪽짜리 편집 화면에서 깨진 링크가 되므로 같은 쪽 표시(#consult)로 바꾼다 */
export const samePageLinks = (html) => html.replace(/href="([a-z0-9-]+)\.html(#[^"]*)?"/g, (_, page, hash) => `href="${hash ?? (page === 'index' ? '#' : `#${page}`)}"`);

const unique = (list) => [...new Set(list.map((s) => String(s ?? '').trim()).filter(Boolean))];

/** 디자인의 예시 홈: 그린 결과(HTML·CSS), 쓰는 사진, 바꿔야 할 예시 학원 값, 입력 지문 */
export function designHome(design, { mark = false } = {}) {
  const example = exampleOf(design.id);
  if (!example) throw new Error(`디자인 예시가 없어요: ${design.id}`);
  const { site, academy } = exampleApplied(design, example);
  const draw = (opts) => {
    const { files, warnings } = renderSite(site, academy, opts);
    return { html: samePageLinks(files['index.html']), css: files['style.css'], files, warnings };
  };
  const out = draw({ mark });
  const plain = mark ? draw({}) : out;
  const photos = unique([...`${plain.html}\n${plain.css}`.matchAll(/images\/[A-Za-z0-9._-]+/g)].map((m) => m[0])).sort();
  const missing = photos.filter((p) => !example.images.includes(p.slice('images/'.length)));
  if (missing.length) throw new Error(`예시 사진이 없어요 (${design.id}): ${missing.join(', ')}`);

  const hash = createHash('sha256').update(plain.html).update(plain.css);
  for (const p of photos) hash.update(p).update(readFileSync(join(example.dir, p)));

  return {
    design, example, site, academy, photos,
    html: out.html, css: out.css, files: out.files, warnings: out.warnings,
    inputHash: hash.digest('hex').slice(0, 16),
    sample: sampleInfo(design.id, academy, plain.html),
  };
}

/** 예시 학원의 값들 (이름·줄임말·전화·주소·위치·운영시간). 편집 화면이 본인 값으로 바꿀 때 쓴다. 지점 값까지 홈에서 모은다. */
export function sampleInfo(id, academy, html) {
  const body = html.slice(html.indexOf('<body')).replace(/<script\b[\s\S]*?<\/script>/g, ' ');
  return {
    name: academy.이름,
    aliases: ALIASES[id] ?? [],
    phones: unique([academy.전화, ...(body.match(/0\d{1,2}-\d{3,4}-\d{4}/g) ?? [])]),
    addresses: unique([academy.주소, ...(body.match(/(?:서울|경기|부산|대구|인천|광주|대전|울산|세종|강원|충청|전라|경상|제주)[^<>"|]*?\(예시 주소\)/g) ?? [])]),
    places: unique(body.match(/[^<>"|·]*?\(예시 위치\)/g) ?? []),
    hours: academy.운영시간 ?? '',
  };
}

/** 예시 홈을 dir 에 파일로 쓴다 (브라우저가 file:// 로 연다). 사진은 홈이 쓰는 것만, 글꼴은 편집기와 같은 것. */
export async function writeDesignHome(design, dir, opts = {}) {
  const home = designHome(design, opts);
  await mkdir(join(dir, 'images'), { recursive: true });
  for (const [name, content] of Object.entries(home.files)) {
    if (name !== 'index.html' && name !== 'style.css') await writeFile(join(dir, name), content);
  }
  await copyFile(EDITOR_FONT, join(dir, 'editor-font.ttf'));
  const font = `\n@font-face{font-family:'EditorFont';src:url('editor-font.ttf') format('truetype');font-weight:100 900}\n:root{--font:'EditorFont';--font-head:'EditorFont'}\n*,*::before,*::after{font-family:'EditorFont',sans-serif!important}\n`;
  await writeFile(join(dir, 'style.css'), home.css + font);
  await writeFile(join(dir, 'index.html'), home.html);
  for (const p of home.photos) await copyFile(join(home.example.dir, p), join(dir, p));
  return home;
}

/** 사진을 전부 바로 읽고 글꼴까지 기다린다 (lazy 사진이 빈 칸·0 크기로 재지지 않게) */
export async function loadAll(page) {
  await page.evaluate(async () => {
    document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; i.decoding = 'sync'; });
    await Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((ok) => { i.onload = i.onerror = ok; }))));
    await document.fonts?.ready;
  });
  await page.waitForTimeout(300);
}

/** 찍기 전용: 애니메이션(흐림 → 선명)도 끈다 */
export async function settle(page) {
  await page.addStyleTag({ content: '*,*::before,*::after{opacity:1!important;transform:none!important;transition:none!important;animation:none!important}' });
  await loadAll(page);
}
