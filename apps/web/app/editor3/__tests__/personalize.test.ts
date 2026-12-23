import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { SAMPLE, PROFILE_LOGO_SRC, fillHref, fillText, personalizeNode, type Fill } from '../personalize';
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
const designFiles = readdirSync(PARTS).filter((f) => f.endsWith('.json') && f !== 'index.json' && !f.startsWith('_') && f !== 'library.json');

describe('템플릿의 보기 학원 값 바꾸기', () => {
  it('보기 값이 템플릿을 만든 예시(첫화면)와 같다', () => {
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

  it('모든 디자인 템플릿에 보기 이름·번호·주소가 남지 않는다', () => {
    const plain: Fill = { ...fill, name: '해솔학원', sns: [], logo: null };
    const left: string[] = [];
    const walk = (n: any) => {
      for (const v of [n.text, n.href, ...(n.links ?? []).map((l: any) => l.href)]) {
        if (typeof v === 'string' && /새봄|02-123-456|02-987-6543|021234567|가나구|마바구|pf\.kakao\.com\/_example|naver\.com\/example|instagram\.com\/example/.test(v)) left.push(v);
      }
      for (const k of n.kids ?? []) walk(k);
    };
    expect(designFiles.length).toBeGreaterThan(50);
    for (const f of designFiles) {
      const file = JSON.parse(readFileSync(PARTS + f, 'utf8')) as PartFile;
      for (const s of file.sections ?? []) walk(personalizeNode(s.root, plain));
    }
    expect(left).toEqual([]);
  });
});
