// 저장된 홈페이지의 사진 고치기 판단 (그림 파일을 읽거나 쓰지 않는다. 순수 계산만 한다).
// 배경: 내용(사이트·학원 정보)은 DB에 있는데 사진 파일은 서버 폴더(사용자별 images/)에만 있다.
//   그 폴더가 비어 있으면 미리보기의 images/… 주소가 전부 404가 되어 깨진 그림이 된다.
// 규칙: 사진 파일이 없을 때 ① 손대지 않은 예시 그대로면 새 예시로 바꾸고, ② 아니면 예시에 같은 이름의 사진이 있을 때만 그 파일을 되돌린다.
//   사용자가 올린 사진 이름은 예시에 없으니 건드리지 않는다. 내용(글·순서·학원 정보)은 어떤 경우에도 지우지 않는다.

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

/**
 * 사진 고치기 계획.
 * - pristine: 페이지·학원 정보가 예시(또는 첫 화면)의 기본값 그대로인가
 * - refs: 내용이 쓰는 images/… 경로 목록 (imageRefs 결과)
 * - have: 이 사용자 자리에 실제로 있는 사진 이름 (images/ 를 뗀 이름) 모음
 * - sampleHave: 예시 폴더에 있는 사진 이름 모음 (되돌릴 수 있는 원본)
 * 반환: { action: 'keep' | 'example' | 'restore', missing, names }
 *   keep    : 고칠 것 없음, 또는 되돌릴 원본이 없어 그대로 둔다 (화면에서 '사진 넣기' 자리로 보인다)
 *   example : 손대지 않은 옛 예시 → 새 예시로 교체 (사용자 사진은 그대로 둔다)
 *   restore : names 의 사진을 예시에서 되돌려 쓴다 (내용은 그대로)
 */
export function planHeal({ pristine = false, refs = [], have = new Set(), sampleHave = new Set() } = {}) {
  const missing = refs.filter((r) => !have.has(r.slice(PREFIX.length)));
  if (!missing.length) return { action: 'keep', missing, names: [] };
  if (pristine) return { action: 'example', missing, names: [] };
  const names = missing.map((r) => r.slice(PREFIX.length)).filter((n) => sampleHave.has(n));
  if (names.length) return { action: 'restore', missing, names: [...new Set(names)] };
  return { action: 'keep', missing, names: [] };
}
