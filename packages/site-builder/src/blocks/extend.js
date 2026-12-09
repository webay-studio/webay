// 블록 묶음 등록 도우미. 작업자 여러 명이 서로 다른 파일에서 새 블록·새 모양을 동시에 더할 수 있게 한다.
//
// 묶음 파일(src/blocks/top10/wN-*.js) 하나의 모양:
//   export default {
//     blocks: [ { type, kind, slug, label, inputs, variants, css } ],   // 새 블록 종류
//     shapes: [ { type: '메인배너', variants: [ { id: 11, name, html } ], css: '.sec-hero.v11 { … }' } ], // 기존 블록에 더하는 모양
//   };
// 이름(type)·모양 번호(id)가 겹치면 바로 에러를 내서, 두 사람이 같은 번호를 쓴 것을 테스트에서 알게 한다.

/** 블록 정의 목록 + 묶음 목록 → 등록표(Map). 기존 블록 정의 배열은 그대로 두고 모양만 뒤에 붙인다. */
export function buildRegistry(baseBlocks, packs = []) {
  const reg = new Map();
  const addBlock = (b, from) => {
    for (const k of ['type', 'kind', 'slug', 'variants']) if (!b?.[k]) throw new Error(`${from}: 블록 정의에 ${k} 가 없습니다`);
    if (reg.has(b.type)) throw new Error(`${from}: 블록 "${b.type}" 은(는) 이미 있습니다. 다른 이름을 쓰거나 shapes 로 모양만 더하세요`);
    reg.set(b.type, b);
  };
  baseBlocks.forEach((b) => addBlock(b, 'src/blocks'));
  for (const [name, pack] of packs) for (const b of pack.blocks ?? []) addBlock(b, name);
  for (const [name, pack] of packs) for (const s of pack.shapes ?? []) addShapes(reg, s, name);
  return reg;
}

/** 기존 블록(type)에 모양(variants)과 CSS 를 더한다. 다른 파일에서 불러도 된다. */
export function addShapes(reg, { type, variants = [], css = '' }, from = '?') {
  const def = reg.get(type);
  if (!def) throw new Error(`${from}: 모양을 더할 블록 "${type}" 이(가) 없습니다`);
  const list = [...def.variants];
  for (const v of variants) {
    if (!Number.isInteger(v?.id) || typeof v.html !== 'function') throw new Error(`${from}: ${type} 모양에는 정수 id 와 html 함수가 필요합니다`);
    const at = list.findIndex((x) => x.id === v.id);
    // 기존 모양 고치기(🔧)는 replace: true 를 적어야 한다. 실수로 같은 번호를 덮어쓰지 않게.
    if (at >= 0 && !v.replace) throw new Error(`${from}: ${type} 모양 ${v.id} 번은 이미 있습니다. 설계표의 번호를 확인하거나, 고치는 것이면 replace: true 를 적으세요`);
    if (at < 0 && v.replace) throw new Error(`${from}: ${type} 모양 ${v.id} 번이 없어서 고칠 수 없습니다`);
    const { replace, ...clean } = v; void replace;
    if (at >= 0) list[at] = { ...list[at], ...clean }; else list.push(clean);
  }
  // 원래 정의 객체는 건드리지 않고 새 객체로 바꿔 끼운다.
  reg.set(type, { ...def, variants: list, css: css ? `${def.css ?? ''}\n${css}` : def.css });
}
