// 페이지 HTML 에서 예시 학원의 이름·전화·주소를 찾는 순수 함수 (파일·저장소를 읽지 않는다).
// 손님에게 보이는 글과 링크(tel:·지도)만 본다. <head>(페이지 제목)·<style>·class·alt 는 편집 화면에서 고칠 수 없어 보지 않는다.
// 직접 적은 글을 예시로 잘못 보지 않는 것이 먼저다: 이름은 앞에 글자가 붙어 있으면 다른 이름이고,
// 줄여 쓴 이름('새봄')은 보통 낱말이기도 해서 예시 문장 그대로일 때만 본다.

export type SampleKind = 'name' | 'phone' | 'address';

export interface SampleIssue {
  kind: SampleKind;
  /** 남아 있는 예시 값 */
  value: string;
  /** 글에 보이는지, 링크(전화·지도)에만 있는지 */
  where: 'text' | 'link';
  /** 그 값이 들어 있는 글 (화면에서 찾아갈 때 쓴다). 링크면 링크가 걸린 글 (사진뿐이면 빈 글) */
  text: string;
  /** where 가 link 일 때 그 주소 */
  href?: string;
}

/** 예시 하나의 값 */
export interface SampleSet {
  name: string;
  phones: string[];
  addresses: string[];
}

export interface SampleData {
  sets: SampleSet[];
  /** 학원 이름을 줄여 쓴 예시 문장 (전체 이름은 들어 있지 않다) */
  aliasLines: { name: string; alias: string; text: string }[];
}

/** 내 학원 관리에 저장된 정보 */
export interface OwnInfo {
  name: string;
  phone: string;
  address: string;
}

const MAX_ISSUES = 200;
const MARK = /\(\s*예시\s*주소\s*\)/;
const DASH = '\\-‐-―−';

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
export const digitsOf = (s: string) => s.replace(/\D/g, '');

/** 빈칸을 고르게: 줄바꿈은 '\n' 하나, 그 밖의 빈칸은 ' ' 하나, 보이지 않는 글자는 뺀다 */
const tidy = (s: string) =>
  s.normalize('NFC').replace(/[\u200b-\u200d\u2060\ufeff]/g, '').replace(/[^\S\n]*\n\s*/g, '\n').replace(/[^\S\n]+/g, ' ').trim();
/** 줄바꿈까지 빈칸으로 본 글 (문장 전체를 견줄 때) */
export const flatText = (s: string) => tidy(s).replace(/\n/g, ' ');

/** 글자 사이의 줄바꿈(breaks)을 허용하는 모양. space 는 낱말 사이 빈칸의 자리 */
function loose(value: string, breaks: boolean, space = '\\s*'): string {
  let out = '';
  let prev = ' ';
  for (const c of flatText(value)) {
    if (c === ' ') out += space;
    else {
      if (breaks && prev !== ' ') out += '\\n?';
      out += esc(c);
    }
    prev = c;
  }
  return out;
}

/** 띄어 쓰는 예시 이름('첫걸음 학원')을 붙여 쓴 것('첫걸음학원')은 다른 이름이다 */
const nameRe = (name: string, space = '\\s+') => new RegExp(`(?<![\\p{L}\\p{N}])${loose(name, true, space)}`, 'u');
/** 하이픈·빈칸은 무시하고, 더 긴 번호의 일부는 뺀다 */
const phoneRe = (digits: string) =>
  new RegExp(`(?<!\\d)(?<!\\d[${DASH}])${[...digits].join(`[\\s${DASH}.()]*`)}(?![${DASH}]?\\d)`, 'u');
const addressRe = (address: string) => new RegExp(loose(address.replace(MARK, ''), false), 'u');

type Compiled = {
  names: { value: string; re: RegExp; sets: SampleSet[] }[];
  phones: { value: string; digits: string; re: RegExp; sets: SampleSet[] }[];
  addresses: { value: string; re: RegExp }[];
  aliasLines: Map<string, { value: string; alias: string; sets: SampleSet[] }>;
};

const compiled = new WeakMap<SampleData, Compiled>();

function compile(data: SampleData): Compiled {
  let hit = compiled.get(data);
  if (hit) return hit;
  const names = new Map<string, SampleSet[]>();
  const phones = new Map<string, { value: string; sets: SampleSet[] }>();
  const addresses = new Set<string>();
  for (const set of data.sets) {
    if (set.name) names.set(set.name, [...(names.get(set.name) ?? []), set]);
    for (const p of set.phones) {
      const d = digitsOf(p);
      if (!d) continue;
      const row = phones.get(d) ?? { value: p, sets: [] };
      row.sets.push(set);
      phones.set(d, row);
    }
    for (const a of set.addresses) if (a.replace(MARK, '').trim()) addresses.add(a);
  }
  hit = {
    names: [...names].map(([value, sets]) => ({ value, re: nameRe(value), sets })),
    phones: [...phones].map(([digits, row]) => ({ ...row, digits, re: phoneRe(digits) })),
    addresses: [...addresses].map((value) => ({ value, re: addressRe(value) })),
    aliasLines: new Map(data.aliasLines.map((l) => [flatText(l.text), { value: l.name, alias: l.alias, sets: names.get(l.name) ?? [] }])),
  };
  compiled.set(data, hit);
  return hit;
}

/** 예시와 같은 이름·번호를 진짜로 쓰는 학원인지: 저장해 둔 다른 두 값이 있고 그 예시의 것이 아니어야 한다 */
const otherPhone = (own: OwnInfo, sets: SampleSet[]) =>
  !!digitsOf(own.phone) && !sets.some((s) => s.phones.some((p) => digitsOf(p) === digitsOf(own.phone)));
const otherAddress = (own: OwnInfo, sets: SampleSet[]) =>
  !!own.address.trim() && !MARK.test(own.address) && !sets.some((s) => s.addresses.some((a) => addressRe(a).test(own.address)));
/** 저장해 둔 이름에 그 이름이 들어 있나 (여기서는 띄어쓰기 차이를 따지지 않는다) */
const ownName = (own: OwnInfo, name: string, sets: SampleSet[]) =>
  nameRe(name, '\\s*').test(tidy(own.name)) && otherPhone(own, sets) && otherAddress(own, sets);
const ownPhone = (own: OwnInfo, digits: string, sets: SampleSet[]) =>
  digitsOf(own.phone) === digits && !!own.name.trim() && !sets.some((s) => flatText(s.name) === flatText(own.name)) && otherAddress(own, sets);

type Hit = { kind: SampleKind; value: string };

/** 글 한 덩이에 남은 예시 값 */
function textHits(block: string, c: Compiled, own: OwnInfo): Hit[] {
  const hits: Hit[] = [];
  for (const n of c.names) if (n.re.test(block) && !ownName(own, n.value, n.sets)) hits.push({ kind: 'name', value: n.value });
  const line = c.aliasLines.get(flatText(block));
  // 줄인 이름이 진짜 이름인 학원('머묾')도 있다
  if (line && !ownName(own, line.value, line.sets) && !ownName(own, line.alias, line.sets)) hits.push({ kind: 'name', value: line.value });
  for (const p of c.phones) if (p.re.test(block) && !ownPhone(own, p.digits, p.sets)) hits.push({ kind: 'phone', value: p.value });
  const found = c.addresses.filter((a) => a.re.test(block));
  for (const a of found) hits.push({ kind: 'address', value: a.value });
  if (!found.length && MARK.test(block)) hits.push({ kind: 'address', value: block.split('\n').find((l) => MARK.test(l)) ?? block });
  return hits;
}

/** %XX 를 풀 수 있는 만큼 푼다 */
const decodeUrl = (s: string) =>
  s.replace(/(?:%[0-9a-f]{2})+/gi, (m) => {
    try {
      return decodeURIComponent(m);
    } catch {
      return m;
    }
  });

/** 링크에 남은 예시 값: tel:·sms: 의 번호, 지도 링크 속 주소 */
function hrefHits(href: string, c: Compiled, own: OwnInfo): Hit[] {
  const url = href.trim();
  const tel = /^(?:tel|sms):([^?]*)/i.exec(url);
  if (tel) {
    const digits = digitsOf(decodeUrl(tel[1]).replace(/^\s*\+82[\s-]*/, '0'));
    return c.phones.filter((p) => p.digits === digits && !ownPhone(own, p.digits, p.sets)).map((p) => ({ kind: 'phone', value: p.value }));
  }
  if (!/^https?:/i.test(url)) return [];
  const plain = tidy(decodeUrl(url.replace(/\+/g, ' ')));
  const found = c.addresses.filter((a) => a.re.test(plain));
  if (found.length) return found.map((a) => ({ kind: 'address', value: a.value }));
  return MARK.test(plain) ? [{ kind: 'address', value: '(예시 주소)' }] : [];
}

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export const decodeEntities = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] !== '#') return NAMED[e.toLowerCase()] ?? m;
    const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
    return code <= 0x10ffff ? String.fromCodePoint(code) : m;
  });

/** 글 안에 섞이는 태그: 글을 끊지 않는다 */
const INLINE = new Set(['a', 'span', 'b', 'strong', 'i', 'em', 'u', 's', 'sup', 'sub', 'font', 'mark', 'small']);
const TOKEN = /<(\/?)([a-zA-Z][\w:-]*)((?:[^<>"']|"[^"]*"|'[^']*')*)>|<![^>]*>/g;
const HREF = /(?:^|\s)href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i;

/** HTML 을 글 덩이(문단)와 링크로 나눈다 */
export function readPage(html: string): { blocks: string[]; links: { href: string; text: string }[] } {
  const body = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(head|style|script|title|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ');
  const blocks: string[] = [];
  const links: { href: string; text: string }[] = [];
  const open: { href: string; text: string }[] = [];
  let block = '';
  const add = (s: string) => {
    block += s;
    for (const a of open) a.text += s;
  };
  const flush = () => {
    const t = tidy(block);
    if (t) blocks.push(t);
    block = '';
    for (const a of open) a.text += ' ';
  };
  const close = () => {
    const a = open.pop();
    if (a) links.push({ href: a.href, text: tidy(a.text) });
  };
  let at = 0;
  for (const m of body.matchAll(TOKEN)) {
    add(decodeEntities(body.slice(at, m.index)));
    at = m.index + m[0].length;
    const tag = m[2]?.toLowerCase();
    if (!tag) continue;
    if (tag === 'br') add('\n');
    else if (tag === 'a') {
      if (m[1]) close();
      else {
        const h = HREF.exec(m[3]);
        open.push({ href: decodeEntities(h?.[1] ?? h?.[2] ?? h?.[3] ?? ''), text: '' });
      }
    } else if (!INLINE.has(tag)) flush();
  }
  add(decodeEntities(body.slice(at)));
  flush();
  while (open.length) close();
  return { blocks, links };
}

/** 공개하려는 페이지에 남은 예시 값 (이름 → 전화 → 주소 순). 같은 값·같은 글은 한 번만. */
export function scanSamples(html: string, data: SampleData, own: OwnInfo): SampleIssue[] {
  const c = compile(data);
  const { blocks, links } = readPage(html);
  const out = new Map<string, SampleIssue>();
  const put = (i: SampleIssue) => out.set(JSON.stringify([i.kind, i.value, i.where, i.text, i.href]), i);
  for (const block of new Set(blocks)) for (const h of textHits(block, c, own)) put({ ...h, where: 'text', text: block });
  for (const link of links) for (const h of hrefHits(link.href, c, own)) put({ ...h, where: 'link', text: link.text, href: link.href });
  const order: SampleKind[] = ['name', 'phone', 'address'];
  return [...out.values()].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)).slice(0, MAX_ISSUES);
}
