// 새 편집 화면의 시작 자료: 예전 저장 내용에서 학원 정보(이름·전화·주소·운영시간·로고 등)와 고른 디자인을 '읽기만' 한다.
// loadState 는 쓰지 않는다: 저장본·사진을 고쳐 쓰거나(healSaved) 새로 만들기(resetSite) 때문에,
// 새 편집 화면을 여는 것만으로 예전 내용이 바뀌면 안 된다.
import { readFile } from 'node:fs/promises';
import { DESIGNS, FIRST_SCREEN, matchDesign, pristineSource, exampleFilePath, exampleOf, academyPristine } from '@webay/site-builder';
import type { Records } from './db';
import type { Store } from './store/types';
import { isSafeFileName, mimeOf } from './files';
import { keys, readMeta, readSampleDocs } from './sites';

/** 로고 원본 크기 상한 (응답 본문이 너무 커지지 않게) */
const LOGO_MAX_BYTES = 2_000_000;

export interface StartProfile {
  name: string;
  phone: string;
  address: string;
  hours: string;
  kakao: string;
  sns: string[];
  /** 올려 둔 로고 (예시 로고는 넘기지 않는다). data 는 base64. */
  logo: { type: string; data: string } | null;
  /** 손대지 않은 예시 학원 정보 그대로인 계정: 화면은 템플릿 그림의 예시 내용 그대로 넣는다 */
  example?: boolean;
}

export interface StartInfo {
  userId: string;
  /** 예전 내용이 없으면(처음 온 사람) null → 템플릿 고르기 안내 */
  profile: StartProfile | null;
  /** 예전에 고른 디자인 id (못 찾으면 null → 기본 디자인) */
  design: string | null;
}

type Doc = Record<string, unknown>;
type DesignRow = { id: string; 스타일?: Record<string, unknown> };

const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
/** 예시 주소(example)는 본인 값이 아니다 */
const realLink = (v: unknown): string => {
  const s = text(v);
  return /^https?:\/\//i.test(s) && !/example/i.test(s) ? s : '';
};

/** 저장된 스타일·내용에서 고른 디자인을 찾는다: 스타일이 똑같은 디자인 → 손대지 않은 디자인 예시 → 두 색이 같은 디자인. */
export function findDesign(style: unknown, source: string | null, firstStyle: Record<string, unknown>): string | null {
  const designs = DESIGNS as DesignRow[];
  const exact = matchDesign(style, designs, firstStyle) as DesignRow | null;
  if (exact) return exact.id;
  if (source && source !== FIRST_SCREEN && designs.some((d) => d.id === source)) return source;
  const s = (style ?? {}) as Record<string, unknown>;
  const same = (a: Record<string, unknown>) => a.대표색 === s.대표색 && a.보조색 === s.보조색;
  if (!s.대표색 || same(firstStyle)) return null;
  return designs.find((d) => d.스타일 && same(d.스타일))?.id ?? null;
}

async function readLogo(store: Store, u: string, ref: unknown): Promise<StartProfile['logo']> {
  const name = text(ref).startsWith('images/') ? text(ref).slice('images/'.length) : '';
  if (!name || !isSafeFileName(name)) return null;
  const bytes = await store.get(keys.image(u, name));
  if (!bytes || !bytes.byteLength || bytes.byteLength > LOGO_MAX_BYTES) return null;
  if (await isSampleImage(name, bytes)) return null;
  return { type: mimeOf(name), data: Buffer.from(bytes).toString('base64') };
}

/** 예시 로고를 그대로 두고 쓰는 경우 (파일 내용까지 같다) */
async function isSampleImage(name: string, bytes: Uint8Array): Promise<boolean> {
  const { dir } = await readSampleDocs();
  const candidates = [`${dir}/images/${name}`, ...(DESIGNS as DesignRow[]).map((d) => exampleFilePath(d.id, `images/${name}`) as string | null)];
  for (const file of candidates) {
    if (!file) continue;
    const sample = await readFile(file).catch(() => null);
    if (sample && sample.equals(Buffer.from(bytes))) return true;
  }
  return false;
}

/**
 * 예시를 고치다 만 계정에 남아 있는 예시 값은 본인 값이 아니다: 그대로 넣으면 다른 디자인에 그 학원 이름·번호가 찍힌다.
 * 비워 두면 편집 화면이 안내 글로 바꾼다.
 */
async function ownValues(academy: Doc): Promise<{ name: string; phone: string; address: string; hours: string }> {
  const examples = [
    (await readSampleDocs()).academy as Doc,
    ...(DESIGNS as DesignRow[]).map((d) => (exampleOf(d.id) as { academy: Doc } | null)?.academy).filter((a): a is Doc => !!a),
  ];
  const sampled = examples.find((a) => text(a.이름) === text(academy.이름));
  const name = sampled ? '' : text(academy.이름);
  const phone = text(academy.전화);
  const address = text(academy.주소);
  const hours = text(academy.운영시간);
  return {
    name,
    phone: /-555-0\d{3}$/.test(phone) || phone === '02-123-4567' ? '' : phone,
    address: address.includes('(예시 주소)') || address.startsWith('서울시 가나구 다라로') ? '' : address,
    hours: sampled && text(sampled.운영시간) === hours ? '' : hours,
  };
}

export async function readStart(store: Store, records: Records, u: string): Promise<StartInfo> {
  const none: StartInfo = { userId: u, profile: null, design: null };
  const saved = await records.getDocs(u);
  if (!saved) return none;
  const site = (saved.site ?? {}) as Doc;
  const academy = (saved.academy ?? {}) as Doc;
  const source = pristineSource(site, academy) as string | null;
  const firstStyle = ((await readSampleDocs()).site.스타일 ?? {}) as Record<string, unknown>;
  const design = findDesign(site.스타일, source, firstStyle);
  // 예전 화면을 한 번 열어 본 것만으로 예시가 저장된다. 손대지 않았고 공개한 적도 없으면 처음 온 사람이다.
  if (source === FIRST_SCREEN && !design && !(await readMeta(records, u)).publishedAt) return none;

  const sns = (Array.isArray(academy.SNS) ? academy.SNS : [])
    .map((s) => realLink(typeof s === 'string' ? s : (s as Doc | null)?.링크))
    .filter(Boolean);
  return {
    userId: u,
    design,
    profile: {
      ...(academyPristine(academy)
        ? { example: true, name: text(academy.이름), phone: text(academy.전화), address: text(academy.주소), hours: text(academy.운영시간) }
        : await ownValues(academy)),
      kakao: realLink(academy.카카오채널),
      sns,
      logo: await readLogo(store, u, academy.로고),
    },
  };
}
