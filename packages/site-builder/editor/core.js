// 편집기의 계산 모음 (http 없음. 디자인 예시 파일 읽기만 examples.js 가 맡는다).
// 원본 editor/server.js 의 buildSchema · tryRender · oneDoc · 디자인 API 계산을 옮긴 것.
// 저장·사진·공개 같은 상태 입출력은 이 모듈을 쓰는 쪽(apps/web 의 저장소)이 맡는다.
// 원본이 바뀌면 여기도 같이 고친다 (server.js 의 같은 이름 함수와 모양이 같아야 한다).
import { REGISTRY } from '../src/blocks/index.js';
import { STYLE_OPTIONS, STYLE_DEFAULTS, FONT_LINKS } from '../src/style.js';
import { ACADEMY_KEYS, validateAcademy, validateSite } from '../src/validate.js';
import { renderSite } from '../src/render.js';
import { easyInfo, cleanLabel, GROUP_ORDER, HIDDEN_INPUTS } from './block-info.js';
import { cleanUsage } from './public/data.js';
import { DESIGNS, applyDesign, designList, LayoutWarning, isEdited } from './designs.js';
import { shapeGroup } from './shape-groups.js';
import { designGroups, groupChips } from './design-groups.js';
import { exampleOf, exampleIds, pagesPristine, academyPristine, exampleFilePath } from './examples.js';
import { imageRefs, planHeal } from './heal.js';

export { DESIGNS, applyDesign, designList, LayoutWarning, exampleOf, exampleIds, exampleFilePath, imageRefs, planHeal };
/** 저장된 내용이 예시 기본값 그대로인가 (사진 고치기에서 '손대지 않은 옛 예시' 판단에 쓴다) */
export const isPristine = (site, academy) => pagesPristine(site) && academyPristine(academy);
/** 미리보기에서 예시 사진을 부르는 주소 기본값 (서버가 ?id=&name= 으로 예시 폴더의 파일을 준다) */
export const SAMPLE_BASE = '/design-sample';

// 조사 숫자: 학원 419곳(대학·학원 아님 제외) 분석 — docs/research/academy-design-deep.md
export const RESEARCH_SITES = 419;
export const ACADEMY_LISTS = ['과목', 'SNS', '특징', '강사', '커리큘럼', '시간표', '수강료', '실적', '후기', '사진', '영상', '공지', '자료'];
export const SITE_FILE = '사이트.json';
export const ACADEMY_FILE = '학원.json';
/** 미리보기 기본 주소 (웹 앱에서는 /api/editor/preview/ 를 넘겨 쓴다) */
export const DEFAULT_PREVIEW_BASE = '/preview/';

export const emptySite = () => ({ 스타일: {}, 페이지: [{ id: 'home', 제목: '홈', 섹션: [{ type: '상단메뉴', variant: 1 }, { type: '푸터', variant: 1 }] }] });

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

/** 디자인 목록 화면용: 목록 + 묶음(첫 화면 종류·색 계열) + 묶음 칩 + 실제 등록 개수 */
export function designsPayload() {
  const byId = new Map(DESIGNS.map((d) => [d.id, d]));
  const designs = designList().map((d) => ({ ...d, 묶음: designGroups(byId.get(d.id)) }));
  return { designs, count: designs.length, chips: groupChips(DESIGNS), researchSites: RESEARCH_SITES };
}

/** 예시 사진 주소: 미리보기 안에서 images/… 를 이 주소로 바꿔 부른다 */
export const sampleUrl = (base, id, name) => `${base}?id=${encodeURIComponent(id)}&name=${encodeURIComponent(name)}`;

/** 예시 내용의 images/… 경로를 미리보기용 주소로 바꾼 복사본 (저장되는 내용은 그대로 images/… 다) */
function withSampleUrls(v, id, base) {
  if (typeof v === 'string') return v.startsWith('images/') ? sampleUrl(base, id, v) : v;
  if (Array.isArray(v)) return v.map((x) => withSampleUrls(x, id, base));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, withSampleUrls(x, id, base)]));
  return v;
}

/**
 * 디자인 예시 한 벌을 입힌 결과: 스타일은 디자인 것, 페이지·섹션(홈 포함)은 예시 것, 모양 번호만 디자인 것.
 * 디자인의 영역순서(샘플 글이 든 props)는 예시에 쓰지 않는다 — 예시가 내용을 전부 가진다.
 * 사진 경로는 images/… 그대로다 (편집기 쪽 사진 자리에 복사해 쓴다).
 */
export function exampleApplied(d, ex) {
  const { 영역순서, ...noLayout } = d;
  return { site: applyDesign({ 페이지: structuredClone(ex.site.페이지) }, noLayout), academy: structuredClone(ex.academy) };
}

/** 예시로 바꾸면 지워질 직접 고친 내용 목록 (바꾸기 전 확인에 쓴다). 내용이 예시 기본값 그대로면 빈 목록. */
function exampleLost(site, academy) {
  const pagesOk = pagesPristine(site);
  const academyOk = academy === undefined || academyPristine(academy);
  if (pagesOk && academyOk) return []; // 어떤 예시의 기본값 그대로 → 덮어써도 잃는 내용이 없다
  const lost = [];
  if (!pagesOk) {
    (site?.페이지 ?? []).forEach((page) => (page.섹션 ?? []).forEach((sec) => {
      if (isEdited(sec)) lost.push({ 순서: lost.length + 1, type: sec.type, label: `${page.제목} · ${sec.type}` });
    }));
    if (!lost.length) lost.push({ 순서: '전체', type: '페이지 구성', label: '페이지 구성(순서·추가·삭제)' });
  }
  if (!academyOk) lost.push({ 순서: '학원', type: '학원 정보', label: '학원 정보' });
  return lost;
}

/**
 * 지금 내용에 디자인 하나씩을 입힌 홈 미리보기. ids 를 주면 그 디자인만, 없으면 목록 전체 순서대로.
 * 예시가 있는 디자인은 그 예시(학원 정보·페이지·사진)를 보여 준다 (지금 내용은 쓰지 않는다).
 * 예시가 없는 디자인은 지금 내용에 입힌다(이전과 같음).
 * 반환: { docs, ids } (docs[k] 는 ids[k] 디자인의 한 장짜리 HTML)
 */
export function designPreviews(site, academy, ids, base = DEFAULT_PREVIEW_BASE, sampleBase = SAMPLE_BASE) {
  const list = Array.isArray(ids) ? ids.map((id) => DESIGNS.find((d) => d.id === id)).filter(Boolean) : DESIGNS;
  const docs = list.map((d) => {
    const ex = exampleOf(d.id);
    if (!ex) return oneDoc(applyDesign(site, d), academy, base);
    const a = exampleApplied(d, ex);
    return oneDoc(withSampleUrls(a.site, d.id, sampleBase), withSampleUrls(a.academy, d.id, sampleBase), base);
  });
  return { docs, ids: list.map((d) => d.id) };
}

/**
 * 디자인 하나를 입힌 결과. 예시가 있는 디자인이면 { site, academy } (예시 한 벌 전체).
 * 예시가 없으면 { site } (영역순서·지워도됨 규칙은 그대로).
 * 직접 고친 내용이 있으면 지워도됨: true 없이는 바꾸지 않고 { warning, lost } 를 돌려준다.
 * 없는 디자인이면 null.
 */
export function designApply(site, id, { 영역순서 = false, 지워도됨 = false, academy } = {}) {
  const d = DESIGNS.find((x) => x.id === id);
  if (!d) return null;
  const ex = exampleOf(d.id);
  if (ex) {
    if (!지워도됨) {
      const lost = exampleLost(site, academy);
      if (lost.length) return { warning: `디자인 예시로 바꾸면 직접 고친 내용이 지워집니다: ${lost.map((l) => l.label).join(', ')}. 그래도 바꾸려면 확인해 주세요.`, lost };
    }
    return exampleApplied(d, ex);
  }
  try {
    return { site: applyDesign(site, d, { 영역순서: !!영역순서, 지워도됨: !!지워도됨 }) };
  } catch (e) {
    if (e instanceof LayoutWarning) return { warning: e.message, lost: e.lost };
    throw e;
  }
}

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

/** 검사만 한다 (저장 전 확인용). 문제 목록을 돌려준다. */
export function checkProject(site, academy) {
  return [...validateAcademy(academy), ...validateSite(site, academy)];
}

/** 화면의 쪽 목록: 첫 쪽은 index.html, 나머지는 쪽 이름.html */
export function pageList(site) {
  return site.페이지.map((p, i) => ({ id: p.id, 제목: p.제목, file: i === 0 ? 'index.html' : `${p.id}.html` }));
}

/** 블록 묶음 하나를 한 장짜리 미리보기 HTML 로 (실패하면 빈 문자열). base 는 그림·링크의 기준 주소. */
export function oneDoc(site, academy, base = DEFAULT_PREVIEW_BASE) {
  try {
    const files = renderSite(site, academy, {}).files;
    const css = files['style.css'] + '\n.sec-nav{position:static!important}';
    return files['index.html'].replace('<head>', `<head><base href="${base}">`).replace('<link rel="stylesheet" href="style.css">', `<style>${css}</style>`);
  } catch { return ''; }
}

/**
 * 목록용 작은 그림들. 빈 칸은 예시 학원 정보(demo)로 채운다.
 * items: [{type, variant, props}], style: 스타일 묶음, academy: 화면에서 쓴 학원 정보
 */
export function thumbDocs({ items, style, academy }, demo, base = DEFAULT_PREVIEW_BASE) {
  const acad = { ...demo, ...Object.fromEntries(Object.entries(academy ?? {}).filter(([, v]) => !(Array.isArray(v) && !v.length) && v !== '')) };
  return (items ?? []).map((it) => oneDoc({ 스타일: style ?? {}, 페이지: [{ id: 'thumb', 제목: '미리보기', 섹션: [{ type: it.type, variant: it.variant ?? 1, props: it.props ?? {} }] }] }, acad, base));
}
