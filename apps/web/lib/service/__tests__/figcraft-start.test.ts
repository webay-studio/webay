import { describe, expect, it } from 'vitest';
import { DESIGNS, applyDesign } from '@webay/site-builder';
import { commitDraft, savePart } from '../figcraft-draft';
import { findDesign, readStart } from '../figcraft-start';
import { publishSite } from '../publish';
import { keys, loadState, readSampleDocs } from '../sites';
import { textOf, type Store } from '../store/types';
import { tempEnv } from './helpers';

const ENV = { ROOT_DOMAIN: 'webay.art' };

/** 초안을 뺀 저장 자리 전부 (기록·사진·공개본) */
async function snapshot(store: Store): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const prefix of ['sites/', 'published/', 'slugs/']) {
    for (const key of await store.list(prefix)) {
      if (key.includes('/figcraft-draft/')) continue;
      out[key] = Buffer.from((await store.get(key))!).toString('base64');
    }
  }
  return out;
}

/** 새 편집 화면을 열고 자동 저장할 때 서버가 하는 일 */
async function openAndAutosave(env: Awaited<ReturnType<typeof tempEnv>>, u: string) {
  const info = await readStart(env.store, env.records, u);
  const rev = 'rev-00000001';
  await savePart(env.store, u, { rev, index: 0, data: 'AAAA' });
  await commitDraft(env.store, u, { rev, count: 1, name: 'draft.figcraft', slug: 'new-slug', pageFrameId: 1 });
  return info;
}

describe('새 편집 화면 시작 자료', () => {
  it('처음 온 사람: 아무것도 만들지 않고 학원 정보도 없다', async () => {
    const env = await tempEnv();
    const info = await openAndAutosave(env, 'newbie01');
    expect(info).toEqual({ userId: 'newbie01', profile: null, design: null });
    expect(await env.records.getDocs('newbie01')).toBeNull();
    expect(await snapshot(env.store)).toEqual({});
  });

  it('예전 화면을 열어 보기만 한 사람(예시 그대로, 공개 전)은 처음 온 사람으로 본다', async () => {
    const env = await tempEnv();
    await loadState(env.store, env.records, 'visitor1');
    expect((await readStart(env.store, env.records, 'visitor1')).profile).toBeNull();
  });

  it('공개한 적이 있는 사람: 학원 정보를 읽고, 예전 저장 내용과 공개본은 그대로다', async () => {
    const env = await tempEnv();
    const s = await loadState(env.store, env.records, 'alice01');
    const academy = { ...s.academy, 이름: '해솔수학학원', 전화: '031-555-0101', 주소: '경기도 수원시 팔달로 1', 카카오채널: 'https://pf.kakao.com/_abc', SNS: ['https://blog.naver.com/haesol', 'https://blog.naver.com/example'] };
    await env.records.putDocs('alice01', { site: s.site, academy });
    await publishSite(env.store, env.records, 'alice01', 'haesol', { env: ENV });
    const before = await snapshot(env.store);

    const info = await openAndAutosave(env, 'alice01');
    expect(info.profile).toMatchObject({ name: '해솔수학학원', phone: '031-555-0101', address: '경기도 수원시 팔달로 1', kakao: 'https://pf.kakao.com/_abc', sns: ['https://blog.naver.com/haesol'], logo: null });
    expect(await snapshot(env.store)).toEqual(before);
  });

  it('열기만 해도 고쳐 쓰는 조건(예시 + 디자인 스타일, 사진 없음)이어도 바꾸지 않는다', async () => {
    const env = await tempEnv();
    const { site, academy } = await readSampleDocs();
    const c18 = (DESIGNS as { id: string }[]).find((d) => d.id === 'c18')!;
    await env.records.putDocs('bobby01', { site: applyDesign(site, c18), academy });
    const before = await snapshot(env.store);
    const info = await openAndAutosave(env, 'bobby01');
    expect(info.design).toBe('c18');
    expect(await snapshot(env.store)).toEqual(before);
  });

  it('올려 둔 로고는 넘기고, 예시 로고는 넘기지 않는다', async () => {
    const env = await tempEnv();
    const s = await loadState(env.store, env.records, 'carol01');
    const academy = { ...s.academy, 이름: '캐럴학원' };
    await env.records.putDocs('carol01', { site: s.site, academy });
    expect((await readStart(env.store, env.records, 'carol01')).profile?.logo).toBeNull();
    await env.store.put(keys.image('carol01', 'mine.png'), 'my-logo-bytes');
    await env.records.putDocs('carol01', { site: s.site, academy: { ...academy, 로고: 'images/mine.png' } });
    const logo = (await readStart(env.store, env.records, 'carol01')).profile!.logo!;
    expect(logo.type).toBe('image/png');
    expect(textOf(Buffer.from(logo.data, 'base64'))).toBe('my-logo-bytes');
  });

  it('고른 디자인을 못 찾으면 null (화면이 기본 디자인을 쓴다)', () => {
    expect(findDesign({ 대표색: '#010203', 보조색: '#040506' }, null, {})).toBeNull();
  });
});
