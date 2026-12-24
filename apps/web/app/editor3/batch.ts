// 올리기 때 사진을 요청 한도 안에서 나누는 순수 함수 (테스트 가능하게 page 밖에 둔다).
export type Asset = { path: string; data: string };

// 한 요청에 담을 사진 base64 글자 수 (서버 FIG_MAX_PART_CHARS 와 같은 값)
export const PART_CHARS = 4_000_000;
// 한 요청에 담을 사진 장수 (작은 사진이 많아도 요청 하나가 서버 시간 제한에 걸리지 않게)
export const PART_COUNT = 40;

/** 사진을 요청 한도 안에서 조각으로 나눈다 (서버 상한이 한 장보다 크니 한 장은 항상 한 조각에 들어간다). */
export function batchAssets(assets: Asset[]): Asset[][] {
  const batches: Asset[][] = [];
  let cur: Asset[] = [];
  let chars = 0;
  for (const a of assets) {
    if (cur.length && (chars + a.data.length > PART_CHARS || cur.length >= PART_COUNT)) {
      batches.push(cur);
      cur = [];
      chars = 0;
    }
    cur.push(a);
    chars += a.data.length;
  }
  if (cur.length) batches.push(cur);
  return batches;
}
