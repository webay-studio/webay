'use client';

import { createContext, useContext } from 'react';
import type { AdminResult } from '../../_api/admin.api';

export type Toast = { kind: 'ok' | 'error'; text: string };

export type ManageCtx = {
  // 아래쪽에 잠깐 뜨는 알림 (저장됨 / 실패)
  notify: (text: string, kind?: Toast['kind']) => void;
  // 공개 사이트에 아직 안 나간 변경이 생겼다고 표시
  markChanged: () => void;
  // 401 이면 로그인 화면으로 보내고 false. 다른 실패는 알림을 띄우고 false.
  check: <T>(r: AdminResult<T>, opts?: { quiet?: boolean }) => r is { ok: true; data: T };
  // 상담 배지 숫자를 바꿀 때
  setUnread: (n: number) => void;
};

export const ManageContext = createContext<ManageCtx | null>(null);

export function useManage(): ManageCtx {
  const ctx = useContext(ManageContext);
  if (!ctx) throw new Error('ManageContext 밖에서 쓰였어요');
  return ctx;
}

// 공개 안 된 변경 기억하기 (브라우저에 마지막 변경 시각을 적어 두고 공개 시각과 비교)
const changedKey = (user: string) => `webay-admin-changed:${user}`;

export function readChangedAt(user: string): string | null {
  try {
    return window.localStorage.getItem(changedKey(user));
  } catch {
    return null;
  }
}

export function writeChangedAt(user: string, at: string): void {
  try {
    window.localStorage.setItem(changedKey(user), at);
  } catch {
    /* 저장 못 해도 화면은 그대로 쓴다 */
  }
}

export function hasUnpublished(changedAt: string | null, publishedAt: string | null): boolean {
  if (!changedAt) return false;
  if (!publishedAt) return true;
  return changedAt > publishedAt;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n}B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)}KB`;
  return `${(n / 1024 / 1024).toFixed(1)}MB`;
}

export function formatWhen(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
