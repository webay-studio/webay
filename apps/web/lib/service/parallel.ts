// 저장소 요청을 몇 개씩 나란히 보낸다 (하나씩 보내면 서버 시간 제한에 걸리고, 한꺼번에 다 보내면 저장소가 버거워한다).

/** 저장소에 한꺼번에 보내는 요청 수 */
export const STORE_PARALLEL = 8;

/**
 * items 를 limit 개씩 나란히 처리한다. 하나가 실패하면 새로 시작하지 않고,
 * 이미 보낸 것이 끝나기를 기다린 뒤 첫 오류를 던진다 (뒤에서 계속 쓰는 일이 없게).
 */
export async function mapLimit<T>(items: readonly T[], limit: number, fn: (item: T) => Promise<unknown>): Promise<void> {
  let next = 0;
  let failed: { error: unknown } | null = null;
  const worker = async () => {
    while (!failed && next < items.length) {
      const item = items[next++];
      try {
        await fn(item);
      } catch (error) {
        failed ??= { error };
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  // worker 안에서 바뀐 값이라 타입을 다시 알려 준다
  const first = failed as { error: unknown } | null;
  if (first) throw first.error;
}

/**
 * 공개가 끝난 뒤의 청소처럼 '못 해도 되는 일'을 돌린다. 실패해도 던지지 않고, ms 를 넘기면 기다리지 않는다.
 * 넘긴 뒤에는 alive() 가 false 이므로 work 는 새 일을 시작하지 않아야 한다.
 */
export async function bestEffort(label: string, ms: number, work: (alive: () => boolean) => Promise<void>): Promise<void> {
  const stop = Date.now() + ms;
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    work(() => Date.now() < stop).catch((e) => console.warn(`[webay] ${label} 실패 (다음 공개 때 다시 해요)`, e)),
    new Promise<void>((done) => {
      timer = setTimeout(done, ms);
    }),
  ]);
  clearTimeout(timer);
}
