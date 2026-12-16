// 디자인별 예시 읽기 (samples/디자인/<id>/). 파일을 읽는 곳은 이 모듈 하나다 (서버 쪽에서만 쓴다).
// 한 예시 폴더 = 학원.json(학원 데이터) + 사이트.json(페이지·섹션, 스타일 없음) + 메타.json(분류·규모·상태) + images/*.webp
//   스타일은 editor/designs/<id>.js 것을 그대로 쓴다. 자세한 형식: samples/디자인/README.md
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT_CANDIDATES = [
  join(HERE, '..', 'samples', '디자인'), // 패키지 안 (기본)
  join(process.cwd(), 'packages/site-builder/samples/디자인'), // 저장소 루트에서 실행
  join(process.cwd(), '../../packages/site-builder/samples/디자인'), // apps/web 에서 실행
];
const FIRST_SCREEN_CANDIDATES = [join(HERE, '..', 'samples', '첫화면'), join(process.cwd(), 'packages/site-builder/samples/첫화면'), join(process.cwd(), '../../packages/site-builder/samples/첫화면')];

/** 예시 묶음 폴더 (samples/디자인). 없으면 null */
export function examplesDir() {
  return ROOT_CANDIDATES.find((d) => existsSync(d)) ?? null;
}

/** 두 파일(사이트.json·학원.json)이 있는 예시 id 목록 (정렬) */
export function exampleIds() {
  const root = examplesDir();
  if (!root) return [];
  return readdirSync(root).filter((id) => existsSync(join(root, id, '사이트.json')) && existsSync(join(root, id, '학원.json'))).sort();
}

const cache = new Map();
/** 디자인 id → { id, dir, site, academy, meta, images[] } 또는 null. id 는 영문 소문자·숫자만 받는다 (경로 탈출 방지). */
export function exampleOf(id) {
  if (typeof id !== 'string' || !/^[a-z0-9]+$/.test(id)) return null;
  if (cache.has(id)) return cache.get(id);
  const root = examplesDir();
  const dir = root && join(root, id);
  let ex = null;
  if (dir && existsSync(join(dir, '사이트.json')) && existsSync(join(dir, '학원.json'))) {
    const read = (name) => JSON.parse(readFileSync(join(dir, name), 'utf8'));
    const imgDir = join(dir, 'images');
    const images = existsSync(imgDir) ? readdirSync(imgDir).filter((f) => statSync(join(imgDir, f)).isFile()).sort() : [];
    ex = {
      id, dir, site: read('사이트.json'), academy: read('학원.json'),
      meta: existsSync(join(dir, '메타.json')) ? read('메타.json') : {}, images,
    };
  }
  cache.set(id, ex);
  return ex;
}

/** 예시 폴더 안의 파일 절대 경로 (images/… 만 허용, 밖으로 나가면 null). 없으면 null */
export function exampleFilePath(id, rel) {
  const ex = exampleOf(id);
  if (!ex || typeof rel !== 'string') return null;
  const safe = normalize(rel);
  if (!safe.startsWith('images/') || safe.includes('..')) return null;
  const file = join(ex.dir, safe);
  return existsSync(file) ? file : null;
}

/** 키 순서와 상관없이 같은 값이면 같은 글자 (내용 비교용) */
export function stable(v) {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stable(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
}

/** 페이지·섹션 내용 (모양 번호 variant·디자인값은 뺀다 — 디자인을 바꾸면 달라지는 값이라서) */
export function pagesKey(site) {
  const pages = (site?.페이지 ?? []).map((p) => ({
    id: p.id, 제목: p.제목,
    섹션: (p.섹션 ?? []).map(({ variant, 디자인값, ...rest }) => rest),
  }));
  return stable(pages);
}

/** 학원 정보 내용 */
export const academyKey = (academy) => stable(academy ?? {});

/** 예시 기본값 목록 (예시 폴더들 + 첫 화면 예시). 사용자가 아직 안 고친 내용을 알아보는 데 쓴다. */
function pristineKeys() {
  const pages = new Set();
  const academies = new Set();
  const add = (site, academy) => { pages.add(pagesKey(site)); academies.add(academyKey(academy)); };
  for (const id of exampleIds()) { const ex = exampleOf(id); if (ex) add(ex.site, ex.academy); }
  const first = FIRST_SCREEN_CANDIDATES.find((d) => existsSync(join(d, '사이트.json')));
  if (first) add(JSON.parse(readFileSync(join(first, '사이트.json'), 'utf8')), JSON.parse(readFileSync(join(first, '학원.json'), 'utf8')));
  return { pages, academies };
}
/** 첫 화면 예시 id (디자인 id 와 겹치지 않게 하이픈을 넣는다) */
export const FIRST_SCREEN = 'first-screen';

/** 예시마다 (id, 페이지 글, 학원 글) 한 줄씩. 첫 화면은 FIRST_SCREEN 이라는 id 로 넣는다. */
function sourceKeys() {
  const out = [];
  const first = FIRST_SCREEN_CANDIDATES.find((d) => existsSync(join(d, '사이트.json')));
  if (first) out.push({ id: FIRST_SCREEN, pages: pagesKey(JSON.parse(readFileSync(join(first, '사이트.json'), 'utf8'))), academy: academyKey(JSON.parse(readFileSync(join(first, '학원.json'), 'utf8'))) });
  for (const id of exampleIds()) { const ex = exampleOf(id); if (ex) out.push({ id, pages: pagesKey(ex.site), academy: academyKey(ex.academy) }); }
  return out;
}
let sourceCache;
/**
 * 저장본이 손대지 않은 한 벌(첫 화면 또는 디자인 예시)과 같으면 그 id, 아니면 null.
 * 페이지 구성(순서 포함)과 학원 정보가 같은 예시의 것이어야 한다. 모양 번호·디자인값은 무시한다.
 */
export function pristineSource(site, academy) {
  sourceCache ??= sourceKeys();
  const pages = pagesKey(site), acad = academyKey(academy);
  return sourceCache.find((s) => s.pages === pages && s.academy === acad)?.id ?? null;
}

let pristineCache;
/** 페이지·섹션 구성이 어떤 예시(또는 첫 화면)의 기본값 그대로인가 */
export function pagesPristine(site) {
  pristineCache ??= pristineKeys();
  return pristineCache.pages.has(pagesKey(site));
}
/** 학원 정보가 어떤 예시(또는 첫 화면)의 기본값 그대로인가 */
export function academyPristine(academy) {
  pristineCache ??= pristineKeys();
  return pristineCache.academies.has(academyKey(academy));
}
