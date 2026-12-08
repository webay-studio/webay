// 주소 조각 값 (Next 가 풀어 주지만, 한 번 더 풀려 있을 수 있어 안전하게 처리)
export function paramOf(v: string): string {
  try {
    return v.includes('%') ? decodeURIComponent(v) : v;
  } catch {
    return v;
  }
}
