'use client';

import { useEffect, useState } from 'react';

/** 입력값을 ms 만큼 늦춰 돌려준다. 검색처럼 타자 칠 때마다 무거운 거르기를 하지 않게 한다. */
export function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
