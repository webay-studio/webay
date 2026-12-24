// 옆 휴대폰 미리보기 칸을 켜 둘지 (브라우저에 기억). 처음 값은 끔. 저장소를 못 쓰는 브라우저에서도 화면은 그대로 돈다.
import { useSyncExternalStore } from 'react';

export const PHONE_KEY = 'webay:editor:phone';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const browserStore = (): Store | null => (typeof window === 'undefined' ? null : window.localStorage);

export function readPhoneOn(store: () => Store | null = browserStore): boolean {
  try {
    return store()?.getItem(PHONE_KEY) === 'on';
  } catch {
    return false;
  }
}

export function savePhoneOn(on: boolean, store: () => Store | null = browserStore): void {
  try {
    store()?.setItem(PHONE_KEY, on ? 'on' : 'off');
  } catch {
    // 기억하지 못해도 이번 화면에서는 켜고 끌 수 있다
  }
}

let current: boolean | null = null;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
const snapshot = () => (current ??= readPhoneOn());

/** 서버에서 그릴 때와 첫 그림은 늘 끔이고(보였다 사라지지 않게), 켜 둔 기억이 있으면 편집기가 뜨기 전에 켜진다 */
export function usePhoneOn(): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(subscribe, snapshot, () => false);
  const set = (next: boolean) => {
    current = next;
    savePhoneOn(next);
    for (const fn of listeners) fn();
  };
  return [on, set];
}
