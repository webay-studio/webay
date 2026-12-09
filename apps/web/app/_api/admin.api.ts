// 내 학원 관리 뒷단(/api/admin/*) 호출 모음. 계약: apps/web/ADMIN_API.md
// 실패는 { error: '한국어 문장' } + 상태 코드. 401 이면 화면이 /login 으로 보낸다.

import { shrinkForUpload } from '../../lib/image/shrink';

export type AdminResult<T> = { ok: true; data: T } | { ok: false; error: string; status: number };

export type Profile = { 이름: string; 전화: string; 주소: string; 운영시간?: string | null; 로고: string | null };

export type TextField = {
  id: string;
  pageId: string;
  pageTitle: string;
  section: number | null;
  block: string | null;
  blockLabel: string | null;
  key: string;
  label: string;
  type: 'text' | 'longtext';
  value: string | null;
  default: string | null;
  shown: string | null;
  hidden: boolean;
};

export type PhotoUsage = { pageId: string | null; pageTitle: string | null; section: number | null; block: string | null; label: string; via?: string };
export type Photo = { id: string; path: string; url: string; bytes: number; usage: PhotoUsage[] };

export type Notice = { id: string; 날짜: string; 제목: string; 글: string; 고정: boolean; createdAt: string; updatedAt: string };
export type NoticeInput = { 제목: string; 글: string; 날짜?: string; 고정: boolean };

export type Inquiry = {
  id: string;
  slug: string;
  이름: string;
  전화: string;
  학년?: string;
  문의?: string;
  createdAt: string;
  read: boolean;
  readAt: string | null;
};

const NETWORK_ERROR = '연결이 잠시 끊겼어요. 잠시 뒤 다시 해 주세요.';
const SERVER_ERROR = '잠시 문제가 생겼어요. 잠시 뒤 다시 해 주세요.';

async function call<T>(url: string, init?: RequestInit & { json?: unknown }): Promise<AdminResult<T>> {
  const { json, ...rest } = init ?? {};
  try {
    const res = await fetch(url, {
      credentials: 'same-origin',
      ...rest,
      ...(json === undefined ? {} : { body: JSON.stringify(json), headers: { 'content-type': 'application/json' } }),
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      const error = typeof data.error === 'string' ? data.error : res.status >= 500 ? SERVER_ERROR : NETWORK_ERROR;
      return { ok: false, error, status: res.status };
    }
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, error: NETWORK_ERROR, status: 0 };
  }
}

const enc = encodeURIComponent;

// 1. 기본 정보
export const getProfile = () => call<{ profile: Profile }>('/api/admin/profile');
export const putProfile = (p: Partial<Profile>) => call<{ profile: Profile }>('/api/admin/profile', { method: 'PUT', json: p });

// 2. 문구
export const getTexts = () => call<{ fields: TextField[] }>('/api/admin/texts');
export const putTexts = (changes: { id: string; value: string | null }[]) =>
  call<{ fields: TextField[] }>('/api/admin/texts', { method: 'PUT', json: { changes } });

// 3. 사진 (본문에 파일 그대로). 보내기 전에 브라우저에서 줄인다 (긴 변 1920px, WebP/JPEG 0.8 — lib/image/shrink)
type PhotoSaved = { photo: Photo; resized?: boolean };
export const getPhotos = () => call<{ photos: Photo[] }>('/api/admin/photos');
export const uploadPhoto = async (picked: File) => {
  const { file } = await shrinkForUpload(picked);
  return call<PhotoSaved>(`/api/admin/photos?name=${enc(file.name)}`, { method: 'POST', body: file });
};
export const replacePhoto = async (id: string, picked: File) => {
  const { file } = await shrinkForUpload(picked);
  return call<PhotoSaved>(`/api/admin/photos/${enc(id)}?name=${enc(file.name)}`, { method: 'PUT', body: file });
};
export const deletePhoto = (id: string) => call<{ ok: true }>(`/api/admin/photos/${enc(id)}`, { method: 'DELETE' });

// 4. 공지·소식
export const getNotices = () => call<{ notices: Notice[] }>('/api/admin/notices');
export const createNotice = (n: NoticeInput) => call<{ notice: Notice }>('/api/admin/notices', { method: 'POST', json: n });
export const updateNotice = (id: string, n: Partial<NoticeInput>) =>
  call<{ notice: Notice }>(`/api/admin/notices/${enc(id)}`, { method: 'PUT', json: n });
export const deleteNotice = (id: string) => call<{ ok: true }>(`/api/admin/notices/${enc(id)}`, { method: 'DELETE' });

// 5. 상담 신청
export const getInquiries = () => call<{ inquiries: Inquiry[]; unread: number }>('/api/admin/inquiries');
export const markInquiry = (id: string, read: boolean) =>
  call<{ inquiry: Inquiry }>(`/api/admin/inquiries/${enc(id)}`, { method: 'PATCH', json: { read } });

// 6. 계정
export const changePassword = (current: string, next: string) =>
  call<{ ok: true }>('/api/admin/password', { method: 'POST', json: { current, next } });
