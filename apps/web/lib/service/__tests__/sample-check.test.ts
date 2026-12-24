import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { personalizeNode, type Fill } from '../../../app/editor3/personalize';
import type { PartFile } from '../../../app/editor3/parts-io';
// @ts-ignore 만드는 스크립트 (타입 없음)
import { sampleValues } from '../../../scripts/sample-values.mjs';
import { ApiError } from '../errors';
import { beginUpload, finishUpload } from '../figcraft-upload';
import { findSampleIssues, SAMPLE_DATA, SAMPLE_LEFT_CODE } from '../sample-check';
import { scanSamples, type OwnInfo } from '../sample-scan';
import values from '../sample-values.json';
import { keys, readMeta } from '../sites';
import { publishedByFigcraft } from '../publish-mode';
import { tempEnv } from './helpers';

const PARTS = fileURLToPath(new URL('../../../public/builder/parts/', import.meta.url));
const read = (f: string) => JSON.parse(readFileSync(PARTS + f, 'utf8')) as PartFile;
const jsons = (dir: string) => readdirSync(PARTS + dir).filter((f) => f.endsWith('.json') && !f.startsWith('_')).map((f) => dir + f);
const designs = jsons('').filter((f) => read(f).sample);
const legacy = jsons('legacy/');

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** 부품 트리를 편집기 내보내기와 같은 모양의 HTML 로 (글은 <p>, 링크는 <a href>, 이름표는 class) */
function toHtml(n: any): string {
  if (n.k === 'text') {
    let body = '';
    let at = 0;
    for (const l of (n.links ?? []).filter((l: any) => l.href)) {
      body += `${esc(n.text.slice(at, l.start))}<a href="${esc(l.href)}">${esc(n.text.slice(l.start, l.end))}</a>`;
      at = l.end;
    }
    return `<p class="${esc(n.name ?? '')}">${body + esc(n.text.slice(at))}</p>`;
  }
  const tag = n.href ? 'a' : 'div';
  const inner = n.k === 'image' ? '<img src="x" alt="">' : (n.kids ?? []).map(toHtml).join('\n');
  return `<${tag} class="${esc(n.name ?? '')}"${n.href ? ` href="${esc(n.href)}"` : ''}>${inner}</${tag}>`;
}
const page = (file: PartFile, fill?: Fill) =>
  `<!doctype html><html><head><title>페이지</title></head><body>${file.sections.map((s) => toHtml(fill ? personalizeNode(s.root, fill, file.sample) : s.root)).join('')}</body></html>`;

const NOBODY: OwnInfo = { name: '', phone: '', address: '' };
const scan = (html: string, own: OwnInfo = NOBODY) => scanSamples(html, SAMPLE_DATA, own);
const kinds = (html: string, own?: OwnInfo) => [...new Set(scan(html, own).map((i) => i.kind))];
const p = (t: string) => `<body><p>${t}</p></body>`;

const filled: Fill = { name: '해솔수학과학학원', phone: '031-777-0101', address: '경기도 수원시 팔달구 정조로 100, 2층', hours: '평일 13:00~21:00', kakao: '', sns: [], logo: null };
const empty: Fill = { name: '', phone: '', address: '', hours: '', kakao: '', sns: [], logo: null };

describe('예시 학원 값', () => {
  it('묶어 둔 값이 디자인 부품 파일과 같다 (다르면 node scripts/sample-values.mjs)', () => {
    expect(values).toEqual(sampleValues());
    expect(values.sets).toHaveLength(59);
  });

  it('59개 디자인: 예시 그대로는 모두 막히고 이름·전화·주소를 찾는다', () => {
    expect(designs).toHaveLength(59);
    const missed: string[] = [];
    for (const f of designs) {
      const file = read(f);
      const found = scan(page(file));
      const sample = file.sample!;
      const all = JSON.stringify(file.sections);
      for (const [kind, value] of [['name', sample.name], ['phone', sample.phones[0]], ['address', sample.addresses[0]]]) {
        const shown = all.includes(value);
        if (shown && !found.some((i) => i.kind === kind && i.value === value)) missed.push(`${f} ${kind} ${value}`);
      }
      if (!found.length) missed.push(`${f} 아무것도 못 찾음`);
    }
    expect(missed).toEqual([]);
  });

  it('59개 디자인과 레거시 부품: 본인 값으로 채운 것, 비워 둔 것은 모두 통과한다', () => {
    const left: string[] = [];
    for (const f of [...designs, ...legacy]) {
      const file = read(f);
      for (const [label, fill] of [['채움', filled], ['비움', empty]] as const) {
        const found = scan(page(file, fill));
        if (found.length) left.push(`${f} ${label} ${JSON.stringify(found[0])}`);
      }
    }
    expect(left.slice(0, 5)).toEqual([]);
  });

  it('레거시 부품의 첫 화면 예시도 찾는다', () => {
    const blocked = legacy.filter((f) => scan(page(read(f))).length);
    expect(blocked.length).toBeGreaterThan(50);
    expect(kinds(p('대표전화 02-987-6544'))).toEqual(['phone']);
  });
});

describe('판단 규칙: 직접 적은 것을 예시로 보지 않는다', () => {
  it('이름은 전체가 있을 때만, 앞에 글자가 붙으면 다른 이름이다', () => {
    for (const t of ['새봄학원', '새봄학원은 다릅니다', '© 새봄학원.', '새<br>봄학원', '<span>새봄</span>학원', '새봄\n학원', '또박\n학원', '(새봄학원)']) expect(kinds(p(t)), t).toEqual(['name']);
    for (const t of ['늘새봄학원', '또박또박 학원', 'A새봄학원', '1새봄학원', '새봄', '새 봄이 왔어요', '머묾', '셈결을 다듬어요', '우리 학원', '새봄수학학원']) expect(kinds(p(t)), t).toEqual([]);
    expect(kinds('<body><p>새봄</p><p>학원</p></body>')).toEqual([]);
  });

  it('띄어 쓰는 예시 이름을 붙여 쓴 것은 다른 이름이다', () => {
    for (const t of ['첫걸음학원', '길목학원', '또박학원', '오솔길학원']) expect(kinds(p(t)), t).toEqual([]);
    for (const t of ['첫걸음 학원', '첫걸음\n학원', '첫걸음<br>학원']) expect(kinds(p(t)), t).toEqual(['name']);
  });

  it('줄인 이름이 진짜 이름인 학원은 내 정보를 적어 두면 통과한다', () => {
    const mine: OwnInfo = { name: '머묾', phone: '02-2600-1234', address: '서울 양천구 목동로 1' };
    const file = read('c08.json');
    expect(scan(page(file, { ...filled, ...mine }), mine)).toEqual([]);
    expect(kinds(p('머묾의 수업 방식'), { ...mine, phone: '' })).toEqual(['name']);
    expect(kinds(p('머묾의 수업 방식'), { ...mine, address: '' })).toEqual(['name']);
  });

  it('줄여 쓴 이름은 예시 문장 그대로일 때만', () => {
    expect(kinds(p('머묾의 수업 방식'))).toEqual(['name']);
    expect(kinds(p('머묾의<br>수업 방식'))).toEqual(['name']);
    expect(kinds(p('머묾의 수업 방식을 소개해요'))).toEqual([]);
  });

  it('전화는 숫자가 같을 때만, 더 긴 번호의 일부는 아니다', () => {
    for (const t of ['02-555-0175', '02 555 0175', '025550175', '(02) 555-0175', '전화 02–555–0175 (평일)', '02-555-<br>0175', '02-555-0175 2층']) expect(kinds(p(t)), t).toEqual(['phone']);
    for (const t of ['102-555-0175', '02-555-01750', '02-555-0175-2', '010-02-555-0175', '02-555-0170', '전화번호를 적어 주세요']) expect(kinds(p(t)), t).toEqual([]);
  });

  it('주소는 예시 주소 그대로이거나 (예시 주소) 가 붙은 것', () => {
    for (const t of ['서울 ○○구 ○○로 62, 6층 (예시 주소)', '📍 서울 ○○구 ○○로 62, 6층', '우리 동네 1번지 (예시 주소)', '서울시 가나구 다라로 12, 3층']) expect(kinds(p(t)), t).toEqual(['address']);
    for (const t of ['서울 마포구 월드컵로 62, 6층', '지하철 ○○역 3번 출구 (예시 위치)', '주소를 적어 주세요']) expect(kinds(p(t)), t).toEqual([]);
  });

  it('링크 속 값도 본다 (글은 고쳤는데 단추 링크가 남은 경우)', () => {
    const tel = '<body><a class="pill" href="tel:025550175"><p>031-777-0101</p></a></body>';
    expect(scan(tel)).toEqual([{ kind: 'phone', value: '02-555-0175', where: 'link', text: '031-777-0101', href: 'tel:025550175' }]);
    const map = `<body><p><a href="https://map.naver.com/p/search/${encodeURIComponent('서울 ○○구 ○○로 62, 6층 (예시 주소)')}">지도 보기</a></p></body>`;
    expect(scan(map)).toMatchObject([{ kind: 'address', where: 'link', text: '지도 보기' }]);
    expect(kinds('<body><a href="tel:+82-2-555-0175">전화</a></body>')).toEqual(['phone']);
    expect(kinds('<body><a href="tel:02555017512">전화</a><a href="#consult">상담</a><a href="https://map.naver.com/p/search/%E3">지도</a></body>')).toEqual([]);
  });

  it('편집 화면에서 고칠 수 없는 자리(페이지 제목·이름표·사진 설명)는 보지 않는다', () => {
    expect(scan('<html><head><title>새봄학원</title><style>.새봄학원{}</style></head><body><div class="새봄학원 로고"><img alt="새봄학원 02-123-4567"></div></body></html>')).toEqual([]);
  });

  it('예시와 같은 이름·번호를 진짜로 쓰는 학원은 내 학원 관리에 적어 두면 통과한다', () => {
    const mine: OwnInfo = { name: '새봄학원 목동점', phone: '02-2600-1234', address: '서울 양천구 목동로 1' };
    expect(scan(p('새봄학원 목동점'), mine)).toEqual([]);
    // 전화·주소가 비었거나 그 예시의 것이면 본인 것으로 보지 않는다
    for (const own of [{ ...mine, phone: '' }, { ...mine, address: '' }, { ...mine, phone: '02-123-4567' }, { ...mine, address: '서울시 가나구 다라로 12, 3층' }]) {
      expect(kinds(p('새봄학원'), own)).toEqual(['name']);
    }
    // 남의 예시 이름까지 통과시키지는 않는다
    expect(kinds(p('셈결수학학원'), mine)).toEqual(['name']);
    const phone: OwnInfo = { name: '해솔학원', phone: '02-555-0175', address: '서울 양천구 목동로 1' };
    expect(scan('<body><a href="tel:025550175"><p>02-555-0175</p></a></body>', phone)).toEqual([]);
    expect(kinds(p('02-555-0175'), { ...phone, name: '비트랩 코딩로봇학원' })).toEqual(['phone']);
  });
});

describe('공개 막기 (beginUpload)', () => {
  const body = (t: string, id: string) => ({ uploadId: id, html: `<html><body><p>${t}</p></body></html>`, slug: 'mine-academy' });

  it('예시가 남으면 주소·공개 파일·기록을 건드리지 않고 고칠 곳을 알려 주며, 고치면 공개된다', async () => {
    const { store, records } = await tempEnv();
    const error = await beginUpload(store, records, 'alice01', body('새봄학원', 'upl-s001-abcd')).catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, code: SAMPLE_LEFT_CODE, issues: [{ kind: 'name', value: '새봄학원', where: 'text', text: '새봄학원' }] });
    expect((await readMeta(records, 'alice01')).slug).toBeNull();
    expect(await store.list(keys.publishedPrefix('mine-academy'))).toEqual([]);
    expect(await publishedByFigcraft(store, 'alice01')).toBe(false);

    // 막힌 번호로는 공개 단계로 넘어갈 수 없다
    await expect(finishUpload(store, records, 'alice01', body('새봄학원', 'upl-s001-abcd'))).rejects.toThrow(/처음부터/);

    await beginUpload(store, records, 'alice01', body('해솔학원', 'upl-s002-abcd'));
    await finishUpload(store, records, 'alice01', { uploadId: 'upl-s002-abcd' });
    const before = await readMeta(records, 'alice01');
    const html = new TextDecoder().decode((await store.get(keys.published('mine-academy', 'index.html')))!);
    await expect(beginUpload(store, records, 'alice01', body('02-555-0175', 'upl-s003-abcd'))).rejects.toThrow(/예시 학원 정보/);
    expect(await readMeta(records, 'alice01')).toEqual(before);
    expect(new TextDecoder().decode((await store.get(keys.published('mine-academy', 'index.html')))!)).toBe(html);
  });

  it('내 학원 관리에 저장된 정보를 읽는다', async () => {
    const { records } = await tempEnv();
    await records.putDocs('alice01', { site: {}, academy: { 이름: '새봄학원', 전화: '02-2600-1234', 주소: '서울 양천구 목동로 1' } } as never);
    expect(await findSampleIssues(records, 'alice01', p('새봄학원'))).toEqual([]);
    expect(await findSampleIssues(records, 'bobby01', p('새봄학원'))).toHaveLength(1);
  });
});
