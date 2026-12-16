// 저장된 홈페이지의 사진·디자인 고치기 판단 (파일을 읽거나 쓰지 않는다. 순수 계산만 한다).
// 배경: 내용(사이트·학원 정보)은 DB에 있고 사진 파일은 서버 폴더(사용자별 images/)에만 있다.
//   그 폴더가 비어 있으면 images/… 주소가 전부 404가 되어 깨진 그림이 된다.
// 규칙:
//   ① 저장본이 손대지 않은 '첫 화면(새봄) 예시'이고, 스타일이 기본 스타일이 아닌 어떤 디자인과 같으며 그 디자인에 예시가 있으면
//      (사진이 있든 없든) 그 디자인의 예시로 바꾼다 (디자인 유지, 예시 사진을 사용자 자리에 복사).
//   ② 그 밖에는 내용을 그대로 두고, 사진 파일이 없을 때만 같은 이름의 원본(예시 사진)을 되돌린다.
//   직접 고친 내용은 어떤 경우에도 바꾸지 않는다. 사용자가 올린 사진 이름은 원본이 없으니 건드리지 않는다.

const PREFIX = 'images/';

/** 내용 안의 images/… 사진 경로를 모두 모은다 (중복 없음, 나온 순서대로). */
export function imageRefs(...docs) {
  const out = new Set();
  const walk = (v) => {
    if (typeof v === 'string') { if (v.startsWith(PREFIX) && !v.includes('..')) out.add(v); return; }
    if (Array.isArray(v)) { v.forEach(walk); return; }
    if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  docs.forEach(walk);
  return [...out];
}

const sameStyle = (a, b) => Object.keys(b).every((k) => a?.[k] === b[k]);

/**
 * 저장된 스타일이 어떤 디자인과 같은지 (디자인 스타일의 모든 값이 같아야 한다).
 * 첫 화면 기본 스타일 자체는 디자인으로 보지 않는다. 같은 것이 없으면 null.
 */
export function matchDesign(style, designs, firstStyle) {
  if (!style || typeof style !== 'object') return null;
  if (firstStyle && sameStyle(firstStyle, style) && sameStyle(style, firstStyle)) return null;
  return designs.find((d) => d.스타일 && Object.keys(d.스타일).length && sameStyle(style, d.스타일)) ?? null;
}

/**
 * 사진·디자인 고치기 계획.
 * - firstScreen: 저장본이 손대지 않은 첫 화면(새봄) 예시인가 (examples.pristineSource 가 'first-screen')
 * - design: { id, hasExample } — 저장된 스타일과 같은 디자인 (없으면 null)
 * - refs: 내용이 쓰는 images/… 경로 목록 (imageRefs 결과)
 * - have: 이 사용자 자리에 실제로 있는 사진 이름 모음 (images/ 를 뗀 이름)
 * - sampleHave: 되돌릴 원본(예시 사진)이 있는 사진 이름 모음
 * 반환: { action, designId, missing, names }
 *   design-example : 첫 화면 → 그 디자인의 예시로 바꾼다 (designId)
 *   restore        : names 의 사진을 원본에서 되돌린다 (내용은 그대로)
 *   keep           : 바꾸지 않는다 (고칠 사진이 없거나 원본이 없다 → 화면에서 '사진 넣기' 자리로 보인다)
 */
export function planHeal({ firstScreen = false, design = null, refs = [], have = new Set(), sampleHave = new Set() } = {}) {
  const missing = refs.filter((r) => !have.has(r.slice(PREFIX.length)));
  if (firstScreen && design?.hasExample) return { action: 'design-example', designId: design.id, missing, names: [] };
  if (!missing.length) return { action: 'keep', missing, names: [] };
  const names = [...new Set(missing.map((r) => r.slice(PREFIX.length)).filter((n) => sampleHave.has(n)))];
  if (names.length) return { action: 'restore', missing, names };
  return { action: 'keep', missing, names: [] };
}
