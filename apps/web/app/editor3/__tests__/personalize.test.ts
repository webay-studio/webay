import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { SAMPLE, PROFILE_LOGO_SRC, fillHref, fillText, isCellRow, personalizeNode, type Fill, type Sample } from '../personalize';
import type { PartFile, PartNode } from '../parts-io';

const fill: Fill = {
  name: '새봄수학학원',
  phone: '031-555-0101',
  address: '경기도 수원시 팔달구 정조로 100, 2층',
  hours: '평일 13:00~21:00',
  kakao: '',
  sns: ['https://blog.naver.com/mine'],
  logo: { data: 'AAAA', aspect: 3 },
};

const PARTS = fileURLToPath(new URL('../../../public/builder/parts/', import.meta.url));
const designFiles = readdirSync(PARTS).filter((f) => f.endsWith('.json') && !['index.json', 'library.json', 'legacy-index.json'].includes(f) && !f.startsWith('_'));
const read = (f: string) => JSON.parse(readFileSync(PARTS + f, 'utf8')) as PartFile;

describe('템플릿의 보기 학원 값 바꾸기', () => {
  it('보기 값이 레거시 부품을 만든 예시(첫화면)와 같다', () => {
    const sample = JSON.parse(readFileSync(fileURLToPath(new URL('../../../../../packages/site-builder/samples/첫화면/학원.json', import.meta.url)), 'utf8'));
    expect([SAMPLE.name, SAMPLE.phones[0], SAMPLE.addresses[0], SAMPLE.hours, SAMPLE.logo]).toEqual([sample.이름, sample.전화, sample.주소, sample.운영시간, sample.로고]);
  });

  it("이름에 '새봄'이 들어가도 한 번만 바꾼다", () => {
    expect(fillText('새봄학원 상담 전화', fill).text).toBe('새봄수학학원 상담 전화');
    expect(fillText('새봄에서 시작해요', fill).text).toBe('새봄수학학원에서 시작해요');
  });

  it('글 길이가 바뀌면 링크 범위도 옮기고, 원본은 그대로 둔다', () => {
    const node = { k: 'text', name: 't', w: 200, h: 20, sizingH: 'fixed', font: { size: 14, lh: 20 }, text: '새봄학원 02-123-4567 문의', links: [{ start: 5, end: 16, href: 'tel:021234567' }] } as unknown as PartNode;
    const out = personalizeNode(node, fill) as any;
    expect(out.text).toBe('새봄수학학원 031-555-0101 문의');
    expect(out.text.slice(out.links[0].start, out.links[0].end)).toBe('031-555-0101');
    expect(out.links[0].href).toBe('tel:0315550101');
    expect(out.sizingH).toBe('hug');
    expect((node as any).text).toBe('새봄학원 02-123-4567 문의');
    expect((node as any).links[0].href).toBe('tel:021234567');
  });

  it('지도·SNS 링크: 본인 것이 없으면 보기 링크를 남기지 않는다', () => {
    expect(fillHref(`https://map.naver.com/p/search/${encodeURIComponent(SAMPLE.addresses[0])}`, fill)).toBe(`https://map.naver.com/p/search/${encodeURIComponent(fill.address)}`);
    expect(fillHref(SAMPLE.kakao, fill)).toBe('');
    expect(fillHref(SAMPLE.blog, fill)).toBe('https://blog.naver.com/mine');
    expect(fillHref('#consult', fill)).toBe('#consult');
  });

  it('로고 사진은 본인 로고로 바꾸고 높이는 그대로 둔다', () => {
    const out = personalizeNode({ k: 'image', name: '새봄학원 로고', w: 36, h: 36, src: SAMPLE.logo } as unknown as PartNode, fill) as any;
    expect([out.src, out.w, out.h, out.name]).toEqual([PROFILE_LOGO_SRC, 108, 36, '새봄수학학원 로고']);
  });

  it('글 사이 간격이 칸 폭인 가로 줄은 값이 길어져도 그대로 유지한다 (59개 디자인)', () => {
    const long: Fill = { ...fill, name: '해솔수학과학전문학원', hours: '평일 오후 1시~10시, 토요일 오전 10시~오후 6시', logo: null };
    let rows = 0;
    const flipped: string[] = [];
    const walk = (a: any, b: any, f: string) => {
      if (isCellRow(a)) {
        rows++;
        if (!isCellRow(b)) flipped.push(`${f}: ${a.name}`);
      }
      (a.kids ?? []).forEach((k: any, i: number) => walk(k, b.kids[i], f));
    };
    for (const f of designFiles) {
      const file = read(f);
      for (const s of file.sections) walk(s.root, personalizeNode(s.root, long, file.sample), f);
    }
    expect(rows).toBeGreaterThan(0);
    expect(flipped).toEqual([]);
  });

  it('운영시간이 없으면 그 글 줄을 뺀다', () => {
    const row = { k: 'frame', name: 'f', w: 100, h: 20, kids: [{ k: 'text', name: 't', w: 100, h: 20, text: `운영시간 ${SAMPLE.hours}` }] } as unknown as PartNode;
    expect((personalizeNode(row, { ...fill, hours: '' }) as any).kids).toEqual([]);
  });

  it('예시에 운영시간이 없는 디자인은 글을 빼지 않는다', () => {
    const row = { k: 'frame', name: 'f', w: 100, h: 20, kids: [{ k: 'text', name: 't', w: 100, h: 20, text: '상담 신청' }] } as unknown as PartNode;
    const sample: Sample = { name: '담담 학습관', aliases: [], phones: [], addresses: [], places: [], hours: '' };
    expect((personalizeNode(row, { ...fill, hours: '' }, sample) as any).kids.map((k: any) => k.text)).toEqual(['상담 신청']);
  });

  it('예시에 로고 그림이 없는 머리글에는 본인 로고를 이름 앞에 끼운다', () => {
    const logo = { k: 'frame', name: 'a-logo', w: 90, h: 33, layout: { mode: 'horizontal', gap: 10, pad: [0, 0, 0, 0] }, kids: [{ k: 'text', name: '담담 학습관', w: 90, h: 33, text: '담담 학습관' }] } as unknown as PartNode;
    const sample: Sample = { name: '담담 학습관', aliases: [], phones: [], addresses: [], places: [], hours: '' };
    const out = personalizeNode(logo, fill, sample) as any;
    expect(out.kids.map((k: any) => [k.k, k.src ?? k.text, k.w])).toEqual([['image', PROFILE_LOGO_SRC, 108], ['text', '새봄수학학원', 90]]);
    expect(out.w).toBe(208);
    expect((personalizeNode(logo, { ...fill, logo: null }, sample) as any).kids).toHaveLength(1);
  });

  /** 글·링크·이름표를 모두 모은다 */
  const strings = (n: any, out: string[] = []): string[] => {
    for (const v of [n.text, n.name, n.href, ...(n.links ?? []).map((l: any) => l.href)]) if (typeof v === 'string') out.push(v);
    for (const k of n.kids ?? []) strings(k, out);
    return out;
  };

  it('59개 디자인: 본인 값을 넣으면 예시 학원의 이름·전화·주소·링크가 남지 않는다', () => {
    const full: Fill = { ...fill, name: '해솔학원', phone: '031-777-0101', address: '경기도 수원시 팔달구 정조로 100', hours: '평일 13:00~21:00', kakao: 'https://pf.kakao.com/_mine', sns: [], logo: null };
    const empty: Fill = { name: '해솔학원', phone: '', address: '', hours: '', kakao: '', sns: [], logo: null };
    const samples = designFiles.map((f) => read(f).sample!);
    const names = [...samples.map((s) => s.name), ...samples.flatMap((s) => s.aliases), '새봄'];
    const left: string[] = [];
    for (const f of designFiles) {
      const file = read(f);
      const sample = file.sample!;
      for (const person of [full, empty]) {
        const mine = [person.phone, person.phone.replace(/-/g, '')].filter(Boolean);
        for (const s of file.sections) {
          for (const v of strings(personalizeNode(s.root, person, sample))) {
            const bad =
              names.filter((x) => x === sample.name || sample.aliases.includes(x) || x.length > 4).find((x) => v.includes(x)) ??
              (v.match(/0\d{1,2}-\d{3,4}-\d{4}|tel:\d+/g) ?? []).find((p) => !mine.some((m) => p.includes(m))) ??
              v.match(/예시 주소|예시 위치|○○(구|시|동|로|길|역|대로|정류장|숲길)|_example|\/example|가나구|마바구/)?.[0] ??
              (sample.hours && v.includes(sample.hours) ? sample.hours : undefined) ??
              (v.includes(encodeURIComponent(sample.addresses[0])) ? '지도 링크' : undefined);
            if (bad) left.push(`${file.id}: ${bad} ← ${v.slice(0, 60)}`);
          }
        }
      }
    }
    expect(designFiles).toHaveLength(59);
    expect([...new Set(left)]).toEqual([]);
  });

  it('레거시 부품(sample 없음)은 새봄 값으로 바뀐다', () => {
    const dir = `${PARTS}legacy/`;
    const plain: Fill = { ...fill, name: '해솔학원', sns: [], logo: null };
    const left: string[] = [];
    let files = 0;
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.json') && !x.startsWith('_'))) {
      const file = JSON.parse(readFileSync(dir + f, 'utf8')) as PartFile;
      files++;
      expect(file.sample).toBeUndefined();
      for (const s of file.sections) {
        for (const v of strings(personalizeNode(s.root, plain))) {
          if (/새봄|02-123-456|02-987-6543|021234567|가나구|마바구|pf\.kakao\.com\/_example|naver\.com\/example|instagram\.com\/example/.test(v) && !v.startsWith('file:')) left.push(`${f}: ${v.slice(0, 60)}`);
        }
      }
    }
    expect(files).toBeGreaterThan(1000);
    expect(left).toEqual([]);
  });
});
