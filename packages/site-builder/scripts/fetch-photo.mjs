#!/usr/bin/env node
// 디자인 예시 사진 한 장 받기: 주소를 받아 webp(긴 변 1600px 이하)로 줄여 images/ 에 두고, 출처 표(사진-출처.md)에 한 줄 적는다.
// 사용법은 samples/디자인/README.md 의 '사진 받기' 절. 실행은 개발서버에서 한다 (맥에서 무거운 일 금지).
//
//   node scripts/fetch-photo.mjs --design charcoal --name hero.webp \
//     --url "https://images.unsplash.com/photo-XXXX?w=3000" \
//     --source "https://unsplash.com/photos/....." --author "작성자 이름" [--license "Unsplash License"]
//   옵션: --root <샘플 폴더 = samples/디자인>  --max 1600  --quality 80  --dry (파일을 쓰지 않고 검사만)
//
// 받을 수 있는 곳: 이미지 주소는 images.unsplash.com · images.pexels.com 만, 원본 주소(--source)는 unsplash.com · pexels.com 만.
// 사진 파일은 webp 로만 저장한다. 같은 디자인에 같은 이름이 있으면 지우지 않고 멈춘다(--force 로 덮어쓴다).
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSourceTable, SOURCE_FILE, SOURCE_HEAD, sourceRow } from './photo-source.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const IMAGE_HOSTS = ['images.unsplash.com', 'images.pexels.com'];
const SOURCE_HOSTS = ['unsplash.com', 'www.unsplash.com', 'pexels.com', 'www.pexels.com'];
const LICENSE = { 'images.unsplash.com': 'Unsplash License', 'images.pexels.com': 'Pexels License' };
const MAX_BYTES = 30 * 1024 * 1024;

function args(argv) {
  const out = { max: 1600, quality: 80 };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--dry' || k === '--force') { out[k.slice(2)] = true; continue; }
    if (!k.startsWith('--')) throw new Error(`알 수 없는 값: ${k}`);
    out[k.slice(2)] = argv[++i];
  }
  return out;
}

function fail(msg) {
  console.error(`사진 받기 멈춤: ${msg}`);
  process.exit(1);
}

const a = args(process.argv.slice(2));
const need = ['design', 'name', 'url', 'source', 'author'];
for (const k of need) if (!a[k]) fail(`--${k} 가 필요해요 (필수: ${need.join(', ')})`);
if (!/^[a-z0-9]+$/.test(a.design)) fail('--design 은 영문 소문자·숫자만 (예: charcoal, c36)');
if (!/^[a-z0-9][a-z0-9-]*\.webp$/.test(a.name)) fail('--name 은 영문 소문자·숫자·- 로 끝 .webp (예: hero-desk.webp)');
if (!/^[^|\n]+$/.test(a.author) || a.author.trim() !== a.author) fail('--author 에 | 나 줄바꿈을 넣지 말고, 앞뒤 공백을 빼 주세요');

const url = new URL(a.url);
if (url.protocol !== 'https:' || !IMAGE_HOSTS.includes(url.hostname)) fail(`사진 주소는 ${IMAGE_HOSTS.join(' 또는 ')} 만 가능해요 (지금: ${url.hostname})`);
const src = new URL(a.source);
if (src.protocol !== 'https:' || !SOURCE_HOSTS.includes(src.hostname)) fail(`원본 주소는 ${SOURCE_HOSTS.join(' 또는 ')} 의 사진 페이지여야 해요`);
const license = a.license ?? LICENSE[url.hostname];

const root = resolve(a.root ?? join(HERE, '..', 'samples', '디자인'));
const dir = join(root, a.design);
if (!existsSync(dir)) fail(`${dir} 폴더가 없어요. 디자인 id 를 확인하거나 폴더를 먼저 만드세요.`);
const outFile = join(dir, 'images', a.name);
const table = join(root, SOURCE_FILE);
const rows = existsSync(table) ? parseSourceTable(readFileSync(table, 'utf8')) : [];
if (rows.some((r) => r.디자인 === a.design && r.파일 === a.name) && !a.force) fail(`${a.design}/${a.name} 이 이미 있어요. 덮어쓰려면 --force`);

// 1) 받기 (무거운 일이라 개발서버에서 돈다)
const res = await fetch(url, { headers: { 'user-agent': 'site-builder-photo-helper/1.0' }, redirect: 'follow' });
if (!res.ok) fail(`사진을 받지 못했어요 (HTTP ${res.status}). 주소가 맞는지 확인하세요.`);
const raw = Buffer.from(await res.arrayBuffer());
if (raw.length > MAX_BYTES) fail('사진이 너무 커요 (30MB 넘음)');
const type = res.headers.get('content-type') ?? '';
if (!type.startsWith('image/')) fail(`사진이 아니에요 (${type})`);

// 2) 줄이기: webp, 긴 변 max 이하 (Pillow, photo_to_webp.py)
const conv = spawnSync('python3', ['-I', join(HERE, 'photo_to_webp.py'), String(a.max), String(a.quality)], { input: raw, maxBuffer: 80 * 1024 * 1024 });
if (conv.status !== 0) fail(`줄이기 실패: ${String(conv.stderr).trim().split('\n').pop()}`);
const webp = conv.stdout;
const size = String(conv.stderr).trim().split('\n').pop().replace('x', '×'); // 예: 1600×1066
const sha = createHash('sha256').update(webp).digest('hex');

// 3) 같은 해시가 다른 디자인에 이미 있으면 멈춘다 (사진 겹침 금지)
const clash = rows.find((r) => r.sha256 === sha && !(r.디자인 === a.design && r.파일 === a.name));
if (clash) fail(`이 사진은 이미 ${clash.디자인}/${clash.파일} 에 쓰였어요 (겹침 금지). 다른 사진을 고르세요.`);

if (a.dry) {
  console.log(`[dry] ${a.design}/${a.name}: ${size}, ${(webp.length / 1024).toFixed(0)}KB, sha256 ${sha.slice(0, 12)}…, 라이선스 ${license}`);
  process.exit(0);
}

// 4) 저장 + 출처 표
mkdirSync(join(dir, 'images'), { recursive: true });
writeFileSync(outFile, webp);
const next = rows.filter((r) => !(r.디자인 === a.design && r.파일 === a.name));
next.push({ 디자인: a.design, 파일: a.name, 원본: a.source, 작성자: a.author, 라이선스: license, 크기: size, sha256: sha });
next.sort((x, y) => (x.디자인 === y.디자인 ? (x.파일 < y.파일 ? -1 : 1) : x.디자인 < y.디자인 ? -1 : 1));
const head = `# 디자인 예시 사진 출처\n\n` +
  `디자인마다 \`samples/디자인/<id>/images/\` 에 있는 사진 한 장당 한 줄입니다. 모든 사진은 무료 라이선스(Unsplash License·Pexels License)이며, 긴 변 1600px 이하 webp 입니다.\n` +
  `같은 사진을 두 디자인에 쓰지 않습니다(sha256 으로 검사). 받는 법: \`samples/디자인/README.md\`의 '사진 받기'. 검사: \`node --test test/examples.test.js\`.\n\n`;
writeFileSync(table, head + SOURCE_HEAD + '\n' + next.map(sourceRow).join('\n') + '\n');
console.log(`저장: ${join(a.design, 'images', a.name)} (${size}, ${(webp.length / 1024).toFixed(0)}KB), 출처 ${SOURCE_FILE} 에 한 줄 추가`);
