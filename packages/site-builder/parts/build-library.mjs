// 빌드 뒤 1회(가벼움, 맥에서 돌려도 됨): 디자인 59개 섹션(377) + 레거시 모양(1,115)을 한 목록 parts/library.json 으로 묶는다.
// 사용: node packages/site-builder/parts/build-library.mjs [--builder apps/web/public/builder]
// 입력: <builder>/parts/index.json, <builder>/parts/<디자인>.json, <builder>/parts/legacy-index.json, <builder>/previews/ 의 그림 유무
// 출력: <builder>/parts/library.json  (형식은 packages/site-builder/parts/RESULT.md 의 '통합 목록' 절)
import { readFile, writeFile, access } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { kindOf, KINDS } from './kinds.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '../../..');
const args = process.argv.slice(2);
const argOf = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const BUILDER = resolve(argOf('--builder', join(REPO_ROOT, 'apps/web/public/builder')));

const exists = (p) => access(p).then(() => true, () => false);
const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'));

async function designItems() {
  const index = await readJson(join(BUILDER, 'parts/index.json'));
  const items = [];
  for (const d of index) {
    const file = await readJson(join(BUILDER, 'parts', `${d.id}.json`));
    // 부품 파일의 sections 배열 위치(partIndex)와 페이지 안 번호(si)를 함께 적는다
    for (const [partIndex, sec] of file.sections.entries()) {
      const { kind, kindLabel } = kindOf(sec.type);
      const preview = `previews/${d.id}/${sec.si}.webp`;
      items.push({
        id: `${d.id}-${sec.si}`,
        source: 'design',
        design: d.id,
        si: sec.si,
        type: sec.type,
        kind,
        kindLabel,
        part: `parts/${d.id}.json`,
        partIndex,
        preview: (await exists(join(BUILDER, preview))) ? preview : null,
      });
    }
  }
  return items;
}

async function legacyItems() {
  const list = await readJson(join(BUILDER, 'parts/legacy-index.json'));
  // T-305: 고칠 수 없어 뺀 부품(legacy-exclude.json)은 목록에 넣지 않는다
  const excluded = new Set((await readJson(join(HERE, 'legacy-exclude.json')).catch(() => [])).map((x) => x.id));
  const out = [];
  for (const e of list) {
    if (excluded.has(e.id)) continue;
    const preview = e.preview;
    out.push({
      id: e.id,
      source: 'legacy',
      design: null,
      type: e.type,
      variant: e.variant,
      kind: e.kind,
      kindLabel: e.kindLabel,
      part: e.part,
      partIndex: e.partIndex,
      preview: (await exists(join(BUILDER, preview))) ? preview : null,
    });
  }
  return out;
}

async function main() {
  const items = [...await designItems(), ...await legacyItems()];
  const library = {
    format: 'figcraft-parts-library/1',
    base: 'apps/web/public/builder/ 기준 상대 경로 (part, preview)',
    kinds: KINDS,
    counts: {
      total: items.length,
      design: items.filter((i) => i.source === 'design').length,
      legacy: items.filter((i) => i.source === 'legacy').length,
      withPreview: items.filter((i) => i.preview).length,
    },
    items,
  };
  await writeFile(join(BUILDER, 'parts/library.json'), JSON.stringify(library));
  console.log(JSON.stringify(library.counts));
}

main().catch((e) => { console.error(e); process.exit(1); });
