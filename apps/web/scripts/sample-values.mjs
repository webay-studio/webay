// lib/service/sample-values.json 다시 만들기: 디자인 부품 파일(public/builder/parts/<디자인>.json)의 예시 학원 값과
// 이름을 줄여 쓴 예시 문장. 서버 함수는 public/ 파일을 읽을 수 있다고 보장되지 않아 묶음에 들어가는 파일로 둔다.
// 디자인을 더하거나 예시를 바꾼 뒤: node scripts/sample-values.mjs  (맞지 않으면 단위 시험이 알려 준다)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PARTS = fileURLToPath(new URL('../public/builder/parts/', import.meta.url));
const OUT = fileURLToPath(new URL('../lib/service/sample-values.json', import.meta.url));

export function sampleValues() {
  const sets = [];
  const aliasLines = [];
  for (const file of readdirSync(PARTS).filter((f) => f.endsWith('.json') && !f.startsWith('_')).sort()) {
    const part = JSON.parse(readFileSync(PARTS + file, 'utf8'));
    if (!part.sample) continue;
    const { name, aliases, phones, addresses } = part.sample;
    sets.push({ name, phones, addresses });
    const walk = (n) => {
      const text = typeof n.text === 'string' ? n.text : '';
      // 낱말 하나뿐인 글은 직접 적은 것과 가를 수 없다
      const alias = aliases.find((a) => text.includes(a));
      if (alias && !text.includes(name) && /\s/.test(text.trim())) aliasLines.push({ name, alias, text });
      (n.kids ?? []).forEach(walk);
    };
    part.sections.forEach((s) => walk(s.root));
  }
  return { sets, aliasLines };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const data = sampleValues();
  writeFileSync(OUT, `${JSON.stringify(data, null, 1)}\n`);
  console.log(`예시 ${data.sets.length}벌, 줄여 쓴 문장 ${data.aliasLines.length}개`);
}
