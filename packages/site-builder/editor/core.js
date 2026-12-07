// 편집기의 순수 계산 모음 (파일시스템·http 없음).
// 원본 tools/site-builder/editor/server.js 의 buildSchema · tryRender · oneDoc 등을 옮긴 것.
// 저장·사진·공개 같은 상태 입출력은 이 모듈을 쓰는 쪽(apps/web 의 저장소)이 맡는다.
import { REGISTRY } from '../src/blocks/index.js';
import { STYLE_OPTIONS, STYLE_DEFAULTS, FONT_LINKS } from '../src/style.js';
import { ACADEMY_KEYS, validateAcademy, validateSite } from '../src/validate.js';
import { renderSite } from '../src/render.js';
import { easyInfo, cleanLabel, GROUP_ORDER, HIDDEN_INPUTS } from './block-info.js';
import { cleanUsage } from './public/data.js';
import { DESIGNS, applyDesign, designList } from './designs.js';

export { DESIGNS, applyDesign, designList };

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
        ...(cleanUsage(v.usage) !== undefined ? { usage: cleanUsage(v.usage) } : {}),
        ...(typeof v.source === 'string' && v.source ? { source: v.source } : {}),
      })),
    };
  });
  blocks.sort((a, c) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(c.group));
  return {
    blocks, groups: GROUP_ORDER,
    style: { options: Object.fromEntries(Object.entries(STYLE_OPTIONS).map(([k, v]) => [k, Object.keys(v)])), defaults: STYLE_DEFAULTS, fontLinks: FONT_LINKS },
    academy: { keys: ACADEMY_KEYS, lists: ACADEMY_LISTS, required: ['이름', '전화', '주소'] },
  };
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
