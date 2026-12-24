// 템플릿·부품의 보기 학원 값을 이 학원 값으로 바꾼다. 사진·제목·본문·버튼·메뉴는 그대로 두고 학원 정보만 바꾼다.
// 디자인 부품 파일(public/builder/parts/<디자인>.json)은 디자인별 예시(packages/site-builder/samples/디자인)로 만들어져 있고
// 그 예시 값이 파일의 sample 에 들어 있다. sample 이 없는 부품(레거시)은 첫 화면 예시(새봄학원)다. 원본 객체는 캐시에 있으니 고치지 않고 사본을 돌려준다.
import type { PartNode } from './parts-io';

export interface Sample {
  name: string;
  /** 문장 속에 줄여 쓴 학원 이름 */
  aliases: string[];
  /** 첫 번째가 대표 번호·주소, 나머지는 지점이 여러 곳인 디자인의 보기 값 */
  phones: string[];
  addresses: string[];
  /** '○○역 2번 출구 (예시 위치)' 같은 오시는 길 */
  places: string[];
  hours: string;
}

export const SAMPLE = {
  name: '새봄학원',
  aliases: ['새봄'],
  phones: ['02-123-4567', '02-123-4568', '02-123-4569', '02-987-6543', '02-987-6544'],
  addresses: ['서울시 가나구 다라로 12, 3층', '서울시 가나구 다라로 18, 5층', '서울시 가나구 다라로 20, 2층', '서울시 마바구 사아로 7, 4층', '서울시 마바구 사아로 9, 3층'],
  places: [] as string[],
  hours: '월~금 14:00~22:00 / 토 10:00~18:00',
  logo: 'images/logo.svg',
  kakao: 'https://pf.kakao.com/_example',
  blog: 'https://blog.naver.com/example',
  instagram: 'https://www.instagram.com/example',
};

/** 사용자 로고를 넣은 사진 마디의 주소 (부품 폴더에 없는 이름) */
export const PROFILE_LOGO_SRC = 'profile/logo.png';

export interface Fill {
  name: string;
  phone: string;
  address: string;
  hours: string;
  kakao: string;
  sns: string[];
  /** PNG base64 와 가로/세로 비 */
  logo: { data: string; aspect: number } | null;
  /** 손대지 않은 예시 학원 정보 그대로인 계정: 아무것도 바꾸지 않고 템플릿 그림 그대로 넣는다 */
  example?: boolean;
}

const digits = (s: string) => s.replace(/[^\d+]/g, '');
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 보기 값 → 본인 값. 비어 있는 값은 보기 번호가 남지 않게 안내 글로 바꾼다. */
function table(f: Fill, sample: Sample): Map<string, string> {
  const name = f.name || '우리 학원';
  const rows: [string, string][] = [
    [sample.name, name],
    // '새봄에서 시작해요' 처럼 줄여 쓴 자리에도 학원 이름 전체를 넣는다 (뒤의 '학원'을 떼면 어색한 이름이 있다)
    ...sample.aliases.map((a): [string, string] => [a, name]),
    [sample.hours, f.hours],
    ...sample.phones.map((p): [string, string] => [p, f.phone || '전화번호를 적어 주세요']),
    ...sample.addresses.map((a): [string, string] => [a, f.address || '주소를 적어 주세요']),
    ...sample.places.map((p): [string, string] => [p, '오시는 길을 적어 주세요']),
  ];
  // 빈 보기 값(운영시간이 없는 예시)은 빼야 한다: 빈 글은 모든 자리에 맞는다
  return new Map(rows.filter(([from]) => from));
}

/**
 * 글 안의 보기 값을 한 번에 바꾼다 (차례로 바꾸면 '새봄수학학원' 같은 이름이 두 번 바뀐다).
 * at(offset) 은 바꾸기 전 글자 자리를 바꾼 뒤 자리로 옮긴다 (글 안의 링크 범위용).
 */
export function fillText(text: string, fill: Fill, sample: Sample = SAMPLE): { text: string; at: (offset: number, end?: boolean) => number } {
  const map = table(fill, sample);
  // 제목은 그림대로 줄바꿈이 들어 있어, 값 속 띄어쓰기는 줄바꿈과도 맞춘다
  const re = new RegExp([...map.keys()].sort((a, b) => b.length - a.length).map((k) => escape(k).replace(/ /g, '[ \\n]')).join('|'), 'g');
  const edits: { from: number; to: number; len: number }[] = [];
  const out = text.replace(re, (m: string, from: number) => {
    const next = map.get(m.replace(/\n/g, ' '))!;
    edits.push({ from, to: from + m.length, len: next.length });
    return next;
  });
  const at = (offset: number, end = false) => {
    let shift = 0;
    for (const e of edits) {
      if (offset >= e.to) shift += e.len - (e.to - e.from);
      else if (offset > e.from) return e.from + shift + (end ? e.len : 0);
      else break;
    }
    return offset + shift;
  };
  return { text: out, at };
}

/** 보기 링크를 본인 것으로. 본인 값이 없으면 빈 글(링크 없음). */
export function fillHref(href: string, fill: Fill, sample: Sample = SAMPLE): string {
  if (href.startsWith('tel:')) {
    if (!sample.phones.some((p) => digits(p) === digits(href))) return href;
    return digits(fill.phone) ? `tel:${digits(fill.phone)}` : '';
  }
  for (const a of sample.addresses) {
    const enc = encodeURIComponent(a);
    if (href.includes(enc)) return fill.address ? href.replace(enc, encodeURIComponent(fill.address)) : '';
  }
  if (/^https:\/\/pf\.kakao\.com\/_example/.test(href)) return fill.kakao;
  if (/^https:\/\/blog\.naver\.com\/example/.test(href)) return fill.sns.find((s) => s.includes('blog.')) ?? '';
  if (/^https:\/\/(www\.)?instagram\.com\/example/.test(href)) return fill.sns.find((s) => s.includes('instagram.com')) ?? '';
  return href;
}

/** 대략의 한 줄 글 폭 (한글 1, 영문·숫자 0.55, 빈칸 0.3 글자) */
const widthOf = (text: string, size: number) => [...text].reduce((s, c) => s + (/\s/.test(c) ? 0.3 : /[\x00-\x7f]/.test(c) ? 0.55 : 1), 0) * size;
/** 이보다 긴 한 줄 글은 폭을 늘리지 않고 줄을 바꾼다 */
const HUG_MAX = 560;

/** insert.js 의 cellRow 와 같은 조건: 칸 폭이 곧 글 사이 간격인 줄. 한 칸이라도 hug 가 되면 글이 서로 붙는다. */
export function isCellRow(n: any): boolean {
  const kids = n.kids ?? [];
  return n.layout?.mode === 'horizontal' && !n.layout.gap && kids.length > 1 && kids.every((k: any) => k.k === 'text' && k.sizingH === 'fixed' && !k.noSlack);
}

/** 로고 그림의 폭: 높이는 그대로, 로고 비율대로 (너무 긴 로고는 높이의 5배까지) */
const logoWidth = (h: number, aspect: number) => Math.round(h * Math.min(5, Math.max(0.5, aspect)));
const LOGO_H = 36;
const LOGO_GAP = 10;

/** 예시에 로고 그림이 없는 머리글·바닥글(a-logo 에 이름 글만): 이름 앞에 본인 로고를 끼운다 */
function addLogo(node: any, fill: Fill): any {
  const logo = fill.logo!;
  const image = { k: 'image', name: `${fill.name || '우리 학원'} 로고`, w: logoWidth(LOGO_H, logo.aspect), h: LOGO_H, sizingH: 'fixed', sizingV: 'fixed', src: PROFILE_LOGO_SRC };
  const layout = node.layout?.mode === 'horizontal' ? node.layout : { mode: 'horizontal', gap: 0, pad: [0, 0, 0, 0] };
  const gap = layout.gap || LOGO_GAP;
  return {
    ...node,
    w: node.w + image.w + gap,
    h: Math.max(node.h, LOGO_H),
    sizingH: 'hug',
    layout: { ...layout, gap, align: { main: 'min', ...layout.align, cross: 'center' } },
    kids: [image, ...(node.kids ?? [])],
  };
}

const hasImage = (n: any): boolean => n.k === 'image' || (n.kids ?? []).some(hasImage);

export function personalizeNode(node: PartNode, fill: Fill, sample: Sample = SAMPLE, inCellRow = false): PartNode {
  const out: any = { ...(node as any) };
  const n = node as any;
  if (typeof out.name === 'string') out.name = fillText(out.name, fill, sample).text;
  if (typeof n.href === 'string') out.href = fillHref(n.href, fill, sample);
  if (n.k === 'text' && typeof n.text === 'string') {
    const r = fillText(n.text, fill, sample);
    out.text = r.text;
    // 글의 이름표는 앞 16자를 잘라 붙인 것이라 잘린 주소·번호가 남는다 → 바뀐 글로 다시 붙인다
    const label = (t: string) => t.slice(0, 16).replace(/\n/g, ' ');
    if (typeof n.name === 'string' && n.name === label(n.text)) out.name = label(r.text);
    if (n.links) out.links = n.links.map((l: any) => ({ ...l, start: r.at(l.start), end: r.at(l.end, true), href: fillHref(l.href ?? '', fill, sample) }));
    const size = n.font?.size ?? 16;
    const oneLine = !n.text.includes('\n') && (n.h ?? 0) <= (n.font?.lh || size * 1.4) * 1.6;
    const before = widthOf(n.text, size);
    const after = widthOf(r.text, size);
    // 칸 폭이 고정된 한 줄 글은 이름·주소가 길어지면 글 폭만큼 넓힌다 (낱말 중간에서 꺾이지 않게)
    if (n.sizingH === 'fixed' && oneLine && after > before && after <= HUG_MAX) {
      if (inCellRow) out.w = n.w + Math.ceil(after - before);
      else {
        out.sizingH = 'hug';
        out.w = Math.ceil((n.w * after) / before);
      }
    }
  }
  if (n.k === 'image' && n.src === SAMPLE.logo && fill.logo) {
    out.src = PROFILE_LOGO_SRC;
    out.w = logoWidth(n.h, fill.logo.aspect);
  }
  if (n.kids) {
    const cells = isCellRow(n);
    // 운영시간을 적지 않은 학원: 안내 글을 손님에게 내보내지 않고 그 줄을 뺀다
    out.kids = n.kids
      .filter((k: any) => !(!fill.hours && sample.hours && k.k === 'text' && k.text.includes(sample.hours)))
      .map((k: PartNode) => personalizeNode(k, fill, sample, cells));
    if (fill.logo && n.name === 'a-logo' && !hasImage(n)) return addLogo(out, fill) as PartNode;
  }
  return out as PartNode;
}
