import { REGISTRY } from './blocks/index.js';
import { checkStyle } from './style.js';
import { SECTION_COMMON_INPUTS, checkCommonProp } from './blocks/common.js';
import { findRefs, isPlainObject } from './util.js';

// 학원.json에서 쓸 수 있는 항목 이름 (문서 3-3)
export const ACADEMY_KEYS = ['이름', '과목', '로고', '전화', '주소', '운영시간', '카카오채널', 'SNS', '소개', '특징', '강사', '커리큘럼', '시간표', '수강료', '실적', '후기', '사진', '영상', '공지', '자료'];
const ACADEMY_LISTS = ['과목', 'SNS', '특징', '강사', '커리큘럼', '시간표', '수강료', '실적', '후기', '사진', '영상', '공지', '자료'];
const SECTION_KEYS = ['type', 'variant', 'props', '디자인값', 'show', 'id'];

export function validateAcademy(a) {
  const p = [];
  if (!isPlainObject(a)) return ['학원.json: 맨 바깥은 { } 객체여야 합니다.'];
  for (const k of ['이름', '전화', '주소']) {
    if (typeof a[k] !== 'string' || !a[k].trim()) p.push(`학원.json › ${k}: 꼭 필요한 항목인데 비어 있거나 없습니다. 글자로 적어 주세요.`);
  }
  for (const k of Object.keys(a)) {
    if (!ACADEMY_KEYS.includes(k)) p.push(`학원.json › "${k}": 없는 항목입니다. 오타가 아닌지 확인하세요. 쓸 수 있는 항목: ${ACADEMY_KEYS.join(', ')}`);
  }
  for (const k of ACADEMY_LISTS) {
    if (k in a && !Array.isArray(a[k])) p.push(`학원.json › ${k}: [ ] 목록이어야 합니다 (지금 값: ${JSON.stringify(a[k]).slice(0, 40)}).`);
  }
  for (const k of ['로고', '운영시간', '카카오채널', '소개']) {
    if (k in a && typeof a[k] !== 'string') p.push(`학원.json › ${k}: 글자여야 합니다.`);
  }
  return p;
}

function checkRefs(value, where, out) {
  if (typeof value === 'string') {
    for (const ref of findRefs(value)) {
      const [root, key] = ref.split('.');
      if (root !== '학원' || !ACADEMY_KEYS.includes(key)) out.push(`${where}: "{${ref}}"는 없는 참조입니다. {학원.이름}처럼 학원.json의 항목 이름을 쓰세요.`);
    }
  } else if (Array.isArray(value)) value.forEach((v, i) => checkRefs(v, `${where}[${i}]`, out));
  else if (isPlainObject(value)) for (const [k, v] of Object.entries(value)) checkRefs(v, `${where}.${k}`, out);
}

function checkPropType(def, key, val, where, out, field = 'props') {
  if (typeof val === 'string' && findRefs(val).length) return;
  if (def.options && !def.options.includes(val)) return out.push(`${where} › ${field}.${key}: ${JSON.stringify(val)}은(는) 고를 수 없는 값입니다. 고를 수 있는 값: ${def.options.join(' / ')}`); // 참조는 값이 정해진 뒤에 쓰인다
  const ok = {
    text: typeof val === 'string', longtext: typeof val === 'string', image: typeof val === 'string', link: typeof val === 'string',
    number: typeof val === 'number', boolean: typeof val === 'boolean', list: Array.isArray(val),
  }[def.type];
  const typeName = { text: '글자', longtext: '글자', image: '그림 파일 경로(글자)', link: '주소(글자)', number: '숫자', boolean: 'true/false', list: '[ ] 목록' }[def.type];
  if (!ok) out.push(`${where} › ${field}.${key}: ${typeName}여야 합니다 (지금 값: ${JSON.stringify(val)}).`);
}

export function validateSite(site, academy) {
  const p = [];
  if (!isPlainObject(site)) return ['사이트.json: 맨 바깥은 { } 객체여야 합니다.'];
  for (const k of Object.keys(site)) if (!['스타일', '페이지', '사진위치'].includes(k)) p.push(`사이트.json › "${k}": 없는 항목입니다. 맨 위에는 "스타일", "페이지", "사진위치"만 쓸 수 있습니다.`);
  if (site.스타일 !== undefined) {
    if (!isPlainObject(site.스타일)) p.push('사이트.json › 스타일: { } 객체여야 합니다.');
    else p.push(...checkStyle(site.스타일, '사이트.json › 스타일'));
  }
  if (site.사진위치 !== undefined && !isPlainObject(site.사진위치)) p.push('사이트.json › 사진위치: { "사진 경로": "x% y%" } 모양의 객체여야 합니다.');
  if (!Array.isArray(site.페이지) || site.페이지.length === 0) {
    p.push('사이트.json › 페이지: 페이지가 1개 이상 있는 [ ] 목록이어야 합니다.');
    return p;
  }
  const ids = new Set();
  site.페이지.forEach((page, pi) => {
    const pw = `사이트.json › 페이지[${pi + 1}]`;
    if (!isPlainObject(page)) return p.push(`${pw}: { } 객체여야 합니다.`);
    if (typeof page.id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(page.id)) p.push(`${pw}: "id"는 영문 소문자·숫자·-만 쓴 글자여야 합니다 (예: "home"). 지금 값: ${JSON.stringify(page.id)}`);
    else if (ids.has(page.id)) p.push(`${pw}: id "${page.id}"가 다른 페이지와 겹칩니다.`);
    else ids.add(page.id);
    if (typeof page.제목 !== 'string' || !page.제목.trim()) p.push(`${pw}(${page.id ?? '?'}): "제목"이 필요합니다.`);
    if (!Array.isArray(page.섹션)) return p.push(`${pw}(${page.id ?? '?'}): "섹션"은 [ ] 목록이어야 합니다.`);
    page.섹션.forEach((sec, si) => {
      const sw = `${pw}(${page.id}) › 섹션[${si + 1}]`;
      if (!isPlainObject(sec)) return p.push(`${sw}: { } 객체여야 합니다.`);
      const def = REGISTRY.get(sec.type);
      const name = `${sw}(${sec.type ?? '?'})`;
      if (!def) return p.push(`${sw}: "${sec.type}"은(는) 없는 블록입니다. 쓸 수 있는 블록: ${[...REGISTRY.keys()].join(', ')}`);
      for (const k of Object.keys(sec)) if (!SECTION_KEYS.includes(k)) p.push(`${name}: "${k}"은(는) 없는 항목입니다. 쓸 수 있는 항목: ${SECTION_KEYS.join(', ')}`);
      const vid = sec.variant ?? 1;
      if (!def.variants.some((v) => v.id === vid)) p.push(`${name}: variant ${JSON.stringify(sec.variant)}는 없습니다. 고를 수 있는 값: ${def.variants.map((v) => `${v.id}(${v.name})`).join(', ')}`);
      if (sec.show !== undefined && typeof sec.show !== 'boolean') p.push(`${name}: show는 true 또는 false여야 합니다.`);
      // props(사용자 값)와 디자인값(디자인이 정한 값)은 같은 규칙으로 검사한다
      for (const field of ['props', '디자인값']) {
        const obj = sec[field];
        if (obj === undefined) continue;
        if (!isPlainObject(obj)) { p.push(`${name}: ${field}는 { } 객체여야 합니다.`); continue; }
        for (const [k, v] of Object.entries(obj)) {
          if (def.kind === 'section' && !(k in def.inputs) && k in SECTION_COMMON_INPUTS) { if (!(typeof v === 'string' && findRefs(v).length)) p.push(...checkCommonProp(k, v, name).map((m) => m.replace('› props.', `› ${field}.`))); }
          else if (!(k in def.inputs)) p.push(`${name}: ${field}.${k}는 없는 입력 항목입니다. 쓸 수 있는 항목: ${[...Object.keys(def.inputs), ...(def.kind === 'section' ? Object.keys(SECTION_COMMON_INPUTS) : [])].join(', ')}`);
          else checkPropType(def.inputs[k], k, v, name, p, field);
        }
        checkRefs(obj, `${name} › ${field}`, p);
      }
      if (def.kind === 'atom' && sec.show !== false) {
        const has = (k) => (sec.props && k in sec.props) || (isPlainObject(sec.디자인값) && k in sec.디자인값);
        for (const [k, d] of Object.entries(def.inputs)) if (d.required && !has(k)) p.push(`${name}: 꼭 필요한 입력 "${k}"(${d.label})가 props에 없습니다.`);
      }
    });
  });
  void academy;
  return p;
}
