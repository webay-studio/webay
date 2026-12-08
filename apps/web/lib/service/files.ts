// 파일 이름·확장자 도우미 (사진 업로드, 미리보기, 공개 파일 경로에서 함께 쓴다).
import { extname } from 'node:path';

export const IMAGE_EXT = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'] as const;
export const MAX_UPLOAD_BYTES = 25_000_000;

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

export const mimeOf = (name: string): string => MIME[extname(name).toLowerCase()] ?? 'application/octet-stream';

/** 한 조각짜리 파일 이름인가 (슬래시·역슬래시·NUL·빈 이름·'.'·'..' 금지) */
export const isSafeFileName = (name: string): boolean =>
  name.length > 0 && name !== '.' && name !== '..' && !/[/\\\0]/.test(name);

/** 여러 조각 상대 경로인가 (예: images/a.png). 각 조각이 안전해야 한다. */
export const isSafeRelPath = (p: string): boolean => p.length > 0 && p.split('/').every(isSafeFileName);

export const encodeText = (s: string): Uint8Array => new TextEncoder().encode(s);
