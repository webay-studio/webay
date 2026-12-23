// 템플릿·부품의 보기 학원 값(packages/site-builder/samples/첫화면, 새봄학원)을 이 학원 값으로 바꾼다.
// 부품 파일(public/builder/parts/*.json)은 모두 이 예시로 만들어져 있다. 원본 객체는 캐시에 있으니 고치지 않고 사본을 돌려준다.
import type { PartNode } from './parts-io';

export const SAMPLE = {
  name: '새봄학원',
  shortName: '새봄',
  // 첫 번째가 대표 번호·주소, 나머지는 지점이 여러 곳인 디자인의 보기 값
  phones: ['02-123-4567', '02-123-4568', '02-123-4569', '02-987-6543'],
  addresses: ['서울시 가나구 다라로 12, 3층', '서울시 가나구 다라로 18, 5층', '서울시 가나구 다라로 20, 2층', '서울시 마바구 사아로 7, 4층'],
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
}

const digits = (s: string) => s.replace(/[^\d+]/g, '');
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 보기 값 → 본인 값. 비어 있는 값은 보기 번호가 남지 않게 안내 글로 바꾼다. */
function table(f: Fill): Map<string, string> {
  const name = f.name || '우리 학원';
  return new Map([
    [SAMPLE.name, name],
    // '새봄에서 시작해요' 처럼 줄여 쓴 자리에도 학원 이름 전체를 넣는다 (뒤의 '학원'을 떼면 어색한 이름이 있다)
    [SAMPLE.shortName, name],
    [SAMPLE.hours, f.hours],
    ...SAMPLE.phones.map((p): [string, string] => [p, f.phone || '전화번호를 적어 주세요']),
    ...SAMPLE.addresses.map((a): [string, string] => [a, f.address || '주소를 적어 주세요']),
  ]);
}

/**
 * 글 안의 보기 값을 한 번에 바꾼다 (차례로 바꾸면 '새봄수학학원' 같은 이름이 두 번 바뀐다).
 * at(offset) 은 바꾸기 전 글자 자리를 바꾼 뒤 자리로 옮긴다 (글 안의 링크 범위용).
 */
export function fillText(text: string, fill: Fill): { text: string; at: (offset: number, end?: boolean) => number } {
  const map = table(fill);
  const re = new RegExp([...map.keys()].sort((a, b) => b.length - a.length).map(escape).join('|'), 'g');
  const edits: { from: number; to: number; len: number }[] = [];
  const out = text.replace(re, (m: string, from: number) => {
    const next = map.get(m)!;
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
export function fillHref(href: string, fill: Fill): string {
  if (href.startsWith('tel:')) {
    if (!SAMPLE.phones.some((p) => digits(p) === digits(href))) return href;
    return digits(fill.phone) ? `tel:${digits(fill.phone)}` : '';
  }
  for (const a of SAMPLE.addresses) {
    const enc = encodeURIComponent(a);
    if (href.includes(enc)) return fill.address ? href.replace(enc, encodeURIComponent(fill.address)) : '';
  }
  if (href === SAMPLE.kakao) return fill.kakao;
  if (href === SAMPLE.blog) return fill.sns.find((s) => s.includes('blog.')) ?? '';
  if (href === SAMPLE.instagram) return fill.sns.find((s) => s.includes('instagram.com')) ?? '';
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

export function personalizeNode(node: PartNode, fill: Fill, inCellRow = false): PartNode {
  const out: any = { ...(node as any) };
  const n = node as any;
  if (typeof out.name === 'string') out.name = fillText(out.name, fill).text;
  if (typeof n.href === 'string') out.href = fillHref(n.href, fill);
  if (n.k === 'text' && typeof n.text === 'string') {
    const r = fillText(n.text, fill);
    out.text = r.text;
    if (n.links) out.links = n.links.map((l: any) => ({ ...l, start: r.at(l.start), end: r.at(l.end, true), href: fillHref(l.href ?? '', fill) }));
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
    // 높이는 그대로, 폭은 로고 비율대로 (너무 긴 로고는 높이의 5배까지)
    out.w = Math.round(n.h * Math.min(5, Math.max(0.5, fill.logo.aspect)));
  }
  if (n.kids) {
    const cells = isCellRow(n);
    // 운영시간을 적지 않은 학원: 안내 글을 손님에게 내보내지 않고 그 줄을 뺀다
    out.kids = n.kids
      .filter((k: any) => !(!fill.hours && k.k === 'text' && k.text.includes(SAMPLE.hours)))
      .map((k: PartNode) => personalizeNode(k, fill, cells));
  }
  return out as PartNode;
}
