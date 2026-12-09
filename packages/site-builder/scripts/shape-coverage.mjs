#!/usr/bin/env node
// 모양 개수표: 학원 조사 군집(variants_r0.12.json)과 우리 블록 모양을 맞춰 보고, 아직 모양이 없는 군집 번호를 알려 준다.
// JSON 파일을 읽기만 한다(무거운 계산 없음). 군집을 다시 계산하는 방법은 docs/plans/add-shapes.md.
//
//   node scripts/shape-coverage.mjs            # 터미널 표
//   node scripts/shape-coverage.mjs --md       # 마크다운 표
//   node scripts/shape-coverage.mjs --json     # JSON
//   node scripts/shape-coverage.mjs --data <다른 군집 파일.json>
//   node scripts/shape-coverage.mjs --kind 공지소식   # 한 영역만
//
// 군집 찾는 법: 모양의 `조사` 필드(2단계 형식)가 있으면 그것으로, 없으면(1단계·기존 모양) source 경로가 군집 rep_shots 에 있는지로.
// more2 묶음의 `covered`(같은 모양·제외)도 연결된 군집으로 센다.
// 군집을 다시 계산하면 번호가 바뀔 수 있어서, 조사·covered 에 적힌 sd(군집 중심 영역 번호)가 있으면 sd 로 맞춘다.
import { readFileSync } from 'node:fs';
import { REGISTRY, ALL_PACKS } from '../src/blocks/index.js';

const DEFAULT_DATA = '/Users/byoungyoonlee/Prism/myTeam/.prism/crawler-data/design-assets/analysis2/variants_r0.12.json';

/** 조사 영역 이름 → 우리 블록 이름 (docs/plans/t104-shapes.md 2단계 표). 조사 영역이 새로 생기면 여기에 한 줄 더한다. */
export const KIND_TO_BLOCK = {
  메인배너: '메인배너',
  '통이미지(글이 그림 안)': '메인배너',
  '중간 띠 배너(이벤트·홍보)': '띠배너',
  상단메뉴: '상단메뉴',
  '하위메뉴(LNB·탭)': '하위메뉴탭',
  푸터: '푸터',
  '로고·제휴 띠': '제휴로고띠',
  합격실적: '합격실적',
  강사소개: '강사소개',
  커리큘럼: '커리큘럼',
  공지소식: '공지소식',
  자료실: '자료실',
  학원소개: '학원소개',
  '슬로건·제목 띠': '슬로건띠',
  '숫자 카운터 띠': '숫자띠',
  상담폼: '상담폼',
  '채용·강사지원 폼': '채용폼',
  카카오상담: '카카오상담',
  상담신청: '상담신청',
  팝업: '팝업',
  '안내문·규정': '안내문',
  후기: '후기',
  시간표: '시간표',
  수강료: '수강료',
  '비교표·표 안내': '비교표',
  '교재·도서': '교재',
  '특장점·학습시스템': '특장점',
  '자주 묻는 질문(FAQ)': '자주묻는질문',
  '지점·캠퍼스 안내': '지점안내',
  '퀵메뉴(바로가기 아이콘)': '바로가기카드',
  영상: '영상',
  갤러리: '갤러리',
  지도: '지도',
};

/** [0,1,2,5,7,8] → "0~2, 5, 7~8" */
export function ranges(nums) {
  const out = [];
  for (let i = 0; i < nums.length; i++) {
    let j = i;
    while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++;
    out.push(i === j ? `${nums[i]}` : `${nums[i]}~${nums[j]}`);
    i = j;
  }
  return out.join(', ');
}

/** 군집 자료 + 등록표 + 묶음 목록 → 영역별 결과 */
/** opts.only: 조사 영역 이름이나 블록 이름 하나만 표에 남긴다(합계도 그 줄들만). */
export function coverage(data, registry = REGISTRY, packs = ALL_PACKS, opts = {}) {
  const kinds = data.kinds ?? {};
  const warn = [];
  const note = { sourceMatched: 0, sourceUnmatched: 0, noSource: 0 };
  // 영역별 군집 번호 → 연결 방법 { shape: Set('블록#id'), same: [...], skip: [...] }
  const link = {};
  const at = (kind, cluster) => {
    link[kind] ??= new Map();
    if (!link[kind].has(cluster)) link[kind].set(cluster, { shape: new Set(), same: [], skip: [] });
    return link[kind].get(cluster);
  };
  // 군집 찾기: 적힌 번호의 군집 중심(center_sd_id)이 sd 와 같으면 그대로, 다르면(군집을 다시 계산해 번호가 밀림) sd 로 다시 찾는다.
  // sd 가 없으면 번호를 믿는다. 못 찾으면 null.
  const sdIndex = {};
  const find = (kind, cluster, sd) => {
    const cl = kinds[kind]?.clusters;
    if (!cl) return null;
    if (sd == null) return cl[cluster] ? cluster : null;
    if (cl[cluster]?.center_sd_id === sd) return cluster;
    sdIndex[kind] ??= new Map(cl.map((c, i) => [c.center_sd_id, i]));
    return sdIndex[kind].get(sd) ?? null;
  };
  // rep_shots 경로 → [영역, 군집 번호]
  const byShot = new Map();
  for (const [kind, k] of Object.entries(kinds)) (k.clusters ?? []).forEach((c, i) => {
    for (const s of c.rep_shots ?? []) { if (!byShot.has(s)) byShot.set(s, []); byShot.get(s).push([kind, i]); }
  });

  for (const [type, def] of registry) for (const v of def.variants ?? []) {
    const tag = `${type}#${v.id}`;
    if (Array.isArray(v.조사) && v.조사.length) {
      for (const r of v.조사) {
        const i = find(r.kind, r.cluster, r.sd);
        if (i == null) { warn.push(`${tag}: 조사 ${r.kind}#${r.cluster}${r.sd != null ? ` (sd ${r.sd})` : ''} 군집을 이 자료에서 못 찾음`); continue; }
        at(r.kind, i).shape.add(tag);
      }
    } else if (v.source) {
      // 1단계·기존 모양: 같은 블록에 대응하는 영역의 군집 rep_shots 에서 찾는다.
      let hit = false;
      for (const [kind, i] of byShot.get(v.source) ?? []) if (KIND_TO_BLOCK[kind] === type) { at(kind, i).shape.add(tag); hit = true; }
      note[hit ? 'sourceMatched' : 'sourceUnmatched']++;
    } else note.noSource++;
  }
  for (const [name, pack] of packs) for (const c of pack.covered ?? []) {
    const i = find(c.kind, c.cluster, c.sd);
    if (i == null) { warn.push(`${name}: covered ${c.kind}#${c.cluster}${c.sd != null ? ` (sd ${c.sd})` : ''} 군집을 이 자료에서 못 찾음`); continue; }
    const slot = at(c.kind, i);
    if (String(c.by ?? '').startsWith('제외')) slot.skip.push(c.by); else slot.same.push(c.by);
  }

  const rows = [];
  for (const [kind, k] of Object.entries(kinds)) {
    const clusters = k.clusters ?? [];
    const block = KIND_TO_BLOCK[kind] ?? null;
    if (!block) warn.push(`조사 영역 "${kind}" 의 블록 대응이 없음 (scripts/shape-coverage.mjs KIND_TO_BLOCK 에 더하기)`);
    else if (!registry.has(block)) warn.push(`조사 영역 "${kind}" → 블록 "${block}" 이(가) 등록표에 없음`);
    const m = link[kind] ?? new Map();
    const linked = [...m.keys()].filter((i) => i < clusters.length);
    const missing = clusters.map((_, i) => i).filter((i) => !m.has(i));
    rows.push({
      kind,
      block,
      clusters: clusters.length,
      repeat: clusters.filter((c) => c.brands >= 2).length,
      single: clusters.filter((c) => !(c.brands >= 2)).length,
      shapes: block && registry.has(block) ? registry.get(block).variants.length : 0,
      linked: linked.length,
      byShape: linked.filter((i) => m.get(i).shape.size).length,
      bySame: linked.filter((i) => !m.get(i).shape.size && m.get(i).same.length).length,
      bySkip: linked.filter((i) => !m.get(i).shape.size && !m.get(i).same.length && m.get(i).skip.length).length,
      missing,
      missingRepeat: missing.filter((i) => clusters[i].brands >= 2),
    });
  }
  rows.sort((a, b) => b.clusters - a.clusters);
  if (opts.only) rows.splice(0, rows.length, ...rows.filter((r) => r.kind === opts.only || r.block === opts.only));
  const sum = (f) => rows.reduce((s, r) => s + r[f], 0);
  // 같은 블록이 여러 영역에 걸치면 모양 수는 한 번만 센다.
  const blocks = [...new Set(rows.map((r) => r.block).filter((b) => b && registry.has(b)))];
  const total = {
    kinds: rows.length,
    clusters: sum('clusters'), repeat: sum('repeat'), single: sum('single'),
    shapes: blocks.reduce((s, b) => s + registry.get(b).variants.length, 0),
    linked: sum('linked'), byShape: sum('byShape'), bySame: sum('bySame'), bySkip: sum('bySkip'),
    missing: rows.reduce((s, r) => s + r.missing.length, 0),
    missingRepeat: rows.reduce((s, r) => s + r.missingRepeat.length, 0),
  };
  return { rows, total, warn, note };
}

const HEAD = ['조사 영역', '블록', '조사 군집 수', '반복(brands≥2)', '한 곳', '우리 모양 수', '연결된 군집', '(새 모양·같은 모양·제외)', '아직 없는 군집 번호'];
const cells = (r) => [r.kind, r.block ?? '?', r.clusters, r.repeat, r.single, r.shapes, r.linked, `${r.byShape}·${r.bySame}·${r.bySkip}`,
  r.missing.length ? `${r.missing.length}개: ${ranges(r.missing)}` : '없음'];
const totalCells = (t) => [`**합계 (${t.kinds}영역)**`, '', t.clusters, t.repeat, t.single, t.shapes, t.linked, `${t.byShape}·${t.bySame}·${t.bySkip}`,
  `${t.missing}개 (그중 반복 ${t.missingRepeat})`];

const noteLine = (n) => n && `참고: 조사 필드 없는 모양(1단계·기존) 중 source 가 군집 대표 캡처와 맞은 것 ${n.sourceMatched}개, 안 맞은 것 ${n.sourceUnmatched}개(대표 캡처 3장 밖이라 못 찾음 — 연결 수에 안 들어감), source 없음 ${n.noSource}개(기본 모양).`;

export function toMarkdown({ rows, total, warn, note }) {
  const line = (a) => `| ${a.join(' | ')} |`;
  const out = [line(HEAD), line(HEAD.map(() => '---')), ...rows.map((r) => line(cells(r))), line(totalCells(total))];
  if (note) out.push('', noteLine(note));
  if (warn.length) out.push('', '확인할 것:', ...warn.map((w) => `- ${w}`));
  return out.join('\n');
}

function toText({ rows, total, warn, note }) {
  const all = [HEAD, ...rows.map(cells), totalCells(total).map((c) => String(c).replace(/\*\*/g, ''))].map((a) => a.map(String));
  const w = HEAD.map((_, i) => Math.min(40, Math.max(...all.map((a) => [...a[i]].length))));
  const pad = (s, n) => s + ' '.repeat(Math.max(0, n - [...s].length));
  const out = all.map((a) => a.map((c, i) => (i === a.length - 1 ? c : pad(c, w[i]))).join('  '));
  if (note) out.push('', noteLine(note));
  if (warn.length) out.push('', '확인할 것:', ...warn.map((x) => `- ${x}`));
  return out.join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
  const file = opt('--data') ?? DEFAULT_DATA;
  let data;
  try { data = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { console.error(`군집 파일을 읽지 못했습니다: ${file}\n${e.message}`); process.exit(1); }
  const res = coverage(data, REGISTRY, ALL_PACKS, { only: opt('--kind') });
  if (args.includes('--json')) console.log(JSON.stringify({ data: file, ...res }, null, 2));
  else if (args.includes('--md')) console.log(toMarkdown(res));
  else console.log(toText(res));
}
