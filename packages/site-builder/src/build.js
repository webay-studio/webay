import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseJson, SiteError } from './errors.js';
import { validateAcademy, validateSite } from './validate.js';
import { renderSite } from './render.js';

export const SITE_FILE = '사이트.json';
export const ACADEMY_FILE = '학원.json';

/** 폴더에서 두 json을 읽고 검사한 뒤 파일 목록을 만든다. (디스크에는 쓰지 않는다) */
export async function compile(dir) {
  const root = resolve(dir);
  const read = async (name) => {
    const path = join(root, name);
    if (!existsSync(path)) throw new SiteError(`${path} 파일이 없습니다. 폴더 안에 ${SITE_FILE}과 ${ACADEMY_FILE}이 있어야 합니다.`, '입력 파일을 찾을 수 없습니다');
    return parseJson(await readFile(path, 'utf8'), name);
  };
  const [site, academy] = await Promise.all([read(SITE_FILE), read(ACADEMY_FILE)]);
  const problems = [...validateAcademy(academy), ...validateSite(site, academy)];
  if (problems.length) throw new SiteError(problems);
  return { ...renderSite(site, academy), root, site, academy };
}

/** 정적 HTML 폴더로 내보내기 (images/ 폴더가 있으면 함께 복사) */
export async function build(dir, outDir) {
  const result = await compile(dir);
  const out = resolve(outDir);
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  for (const [name, content] of Object.entries(result.files)) {
    await mkdir(dirname(join(out, name)), { recursive: true });
    await writeFile(join(out, name), content);
  }
  const images = join(result.root, 'images');
  if (existsSync(images)) await cp(images, join(out, 'images'), { recursive: true });
  return { ...result, out };
}
