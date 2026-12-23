// 편집 화면의 시작 자료 (/api/figcraft/start): 이 계정의 학원 정보와 예전에 고른 디자인.
// 템플릿을 처음 깔 때, 나중에 템플릿·부품을 넣을 때 같이 쓴다. 편집 화면을 열 때마다 비운다 (계정이 섞이지 않게).
import type { StartInfo, StartProfile } from '@/lib/service/figcraft-start';
import type { Fill } from './personalize';

export type Start = { userId: string; design: string | null; fill: Fill | null };

let cache: Promise<Start> | null = null;

export function resetStart(): void {
  cache = null;
}

/** 로고를 PNG 로 바꾸고 가로/세로 비를 잰다 (svg 도 그림으로만 읽는다). 못 읽으면 null. */
async function rasterLogo(logo: NonNullable<StartProfile['logo']>): Promise<Fill['logo']> {
  try {
    const img = new Image();
    img.src = `data:${logo.type};base64,${logo.data}`;
    await img.decode();
    const w = img.naturalWidth || 256;
    const h = img.naturalHeight || 256;
    const scale = Math.min(1, 512 / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return { data: canvas.toDataURL('image/png').split(',')[1], aspect: w / h };
  } catch {
    return null;
  }
}

async function fetchStart(): Promise<Start> {
  const res = await fetch('/api/figcraft/start', { cache: 'no-store' });
  if (!res.ok) throw new Error('학원 정보를 불러오지 못했어요.');
  const info = (await res.json()) as StartInfo;
  const p = info.profile;
  const fill = p ? { ...p, logo: p.logo ? await rasterLogo(p.logo) : null } : null;
  return { userId: info.userId, design: info.design, fill };
}

export function loadStart(): Promise<Start> {
  if (!cache) {
    const hit = fetchStart();
    cache = hit;
    hit.catch(() => {
      if (cache === hit) cache = null;
    });
  }
  return cache;
}

/** '사용 중' 표시를 기억하는 자리 (계정별) */
export const usedKey = (userId: string) => `editor3-template-used:${userId}`;
