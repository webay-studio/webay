// 새 편집 화면 공개가 예전에 공개한 하위 페이지를 지키는지, 중간에 실패해도 공개본이 안 깨지는지.
import { describe, expect, it, vi } from 'vitest';
import { StoreRecords } from '../db/store-records';
import { linkSubPages, subPageFiles, titleOfPage } from '../figcraft-pages';
import { beginUpload, finishUpload, stagePrefix, uploadAssets } from '../figcraft-upload';
import { publishSite } from '../publish';
import { serveSite } from '../serve';
import { keys, loadState } from '../sites';
import type { Store, StoreBody } from '../store/types';
import { tempStore } from './helpers';
import { batchAssets, PART_COUNT } from '../../../app/editor3/batch';

const ENV = { ROOT_DOMAIN: 'webay.art' };
const SLUG = 'soo-academy';
const U = 'alice01';

const png = (tag: string) => Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.from(tag)]);
const asset = (n: number) => ({ path: `assets/aaaaaa${n}.png`, data: png(`p${n}`).toString('base64') });
const newHtml = (title: string, assets: Array<{ path: string }>) =>
  `<!doctype html><html><head><title>t</title></head><body><div><a href="#teachers">강사</a><a href="#consult">상담</a><h1>${title}</h1>${assets.map((a) => `<img src="${a.path}">`).join('')}</div></body></html>`;

/** 저장소를 감싸 n 번째 요청부터 실패시키거나, 느리게 하거나, 지우기를 멈춘다. */
class TestStore implements Store {
  calls = 0;
  failAt = 0;
  delay = 0;
  hangDel = false;
  running = 0;
  peak = 0;
  log: string[] = [];
  constructor(private readonly inner: Store) {}
  private async op<T>(name: string, key: string, fn: () => Promise<T>): Promise<T> {
    this.calls++;
    this.log.push(`${name} ${key}`);
    if (this.failAt && this.calls >= this.failAt) throw new Error(`저장소 실패: ${name} ${key}`);
    this.peak = Math.max(this.peak, ++this.running);
    try {
      if (this.delay) await new Promise((r) => setTimeout(r, this.delay));
      return await fn();
    } finally {
      this.running--;
    }
  }
  get(key: string) { return this.op('get', key, () => this.inner.get(key)); }
  put(key: string, body: StoreBody, type?: string) { return this.op('put', key, () => this.inner.put(key, body, type)); }
  putIfAbsent(key: string, body: StoreBody, type?: string) { return this.op('putIfAbsent', key, () => this.inner.putIfAbsent(key, body, type)); }
  del(key: string) { return this.hangDel ? new Promise<void>(() => {}) : this.op('del', key, () => this.inner.del(key)); }
  list(prefix: string) { return this.op('list', prefix, () => this.inner.list(prefix)); }
}

async function env() {
  const store = new TestStore(await tempStore());
  return { store, records: new StoreRecords(store) };
}
type Env = Awaited<ReturnType<typeof env>>;

/** 두 쪽짜리 예전 사이트를 저장한다 (둘째 쪽: teachers '강사 소개'). mark 는 예전 첫 화면을 알아보는 글. */
async function saveTwoPages({ store, records }: Env, mark = '예전학원') {
  const state = await loadState(store, records, U);
  const site = state.site as { 페이지: Array<Record<string, unknown>> };
  site.페이지 = [site.페이지[0], { ...structuredClone(site.페이지[0]), id: 'teachers', 제목: '강사 소개' }];
  await records.putDocs(U, { site, academy: { ...state.academy, 이름: mark } });
}

const legacy = (e: Env) => publishSite(e.store, e.records, U, SLUG, { env: ENV, confirm: true });

/** 화면(app/editor3/publish.ts)과 같은 순서: begin → 없는 사진만 → finish */
async function publishNew(e: Env, id: string, title: string, assets = [asset(1)], opts: { cleanupMs?: number } = {}) {
  const begun = await beginUpload(e.store, e.records, U, { uploadId: id, html: newHtml(title, assets), slug: SLUG });
  for (const b of batchAssets(assets.filter((a) => begun.missing.includes(a.path)))) await uploadAssets(e.store, U, id, b);
  await finishUpload(e.store, e.records, U, { uploadId: id }, { env: ENV, ...opts });
  return begun;
}

const open = async (store: Store, rel: string) => {
  const res = await serveSite(store, SLUG, rel);
  return { status: res.status, text: await res.text() };
};

/** 첫 화면과 그것이 쓰는 모양표·사진·링크가 모두 열리는지. 첫 화면 글을 돌려준다. */
async function intact(store: Store): Promise<string> {
  const page = await open(store, '');
  expect(page.status).toBe(200);
  const refs = [...page.text.matchAll(/(?:src|href)="((?:assets|images)\/[^"]+|[A-Za-z0-9_-]+\.(?:css|html))"/g)].map((m) => m[1]);
  for (const rel of new Set(refs)) expect((await open(store, rel)).status, rel).toBe(200);
  return page.text;
}

const assetNames = async (e: Env) => (await e.store.list(`published/${SLUG}/assets/`)).map((k) => k.split('/').pop()).sort();

async function subPageIntact(store: Store) {
  const sub = await open(store, 'teachers.html');
  expect(sub.status).toBe(200);
  const refs = [...sub.text.matchAll(/(?:src|href)="(images\/[^"]+|[A-Za-z0-9_-]+\.(?:css|html))"/g)].map((m) => m[1]);
  expect(refs.some((r) => r.endsWith('.css'))).toBe(true);
  expect(refs.some((r) => r.startsWith('images/'))).toBe(true);
  for (const rel of new Set(refs)) expect((await open(store, rel)).status, rel).toBe(200);
}

describe('하위 페이지 링크 (순수 함수)', () => {
  const pages = [{ file: 'teachers.html', title: '강사 소개' }, { file: 'consult.html', title: '상담 <안내>' }];
  const html = '<html><body><div id="about"><a class="x" href="#teachers">a</a><a href="#%EA%B0%95%EC%82%AC%EC%86%8C%EA%B0%9C">b</a><a href="#consult">c</a><a href="#about">d</a><a href="#none">e</a><a href="#">f</a></div></body></html>';

  it('안 이어지는 #링크만 같은 이름의 페이지로 잇고, 끝에 링크 묶음을 넣는다', () => {
    const out = linkSubPages(html, pages);
    expect(out).toContain('<a class="x" href="teachers.html">a</a>');
    expect(out).toContain('<a href="teachers.html">b</a>'); // 페이지 이름(띄어쓰기 무시)
    expect(out).toContain('<a href="#consult">c</a>');
    expect(out).toContain('<a href="#about">d</a>');
    expect(out).toContain('<a href="#none">e</a>');
    expect(out).toContain('<a href="#">f</a>');
    expect(out).toContain('상담 &#60;안내&#62;</a></nav>\n</body>');
    expect(out).not.toMatch(/<script/i);
  });

  it('하위 페이지가 없으면 아무것도 넣지 않는다', () => {
    expect(linkSubPages(html, [])).toBe(html);
  });

  it('파일 고르기와 제목', () => {
    expect(subPageFiles(['index.html', 'b.html', 'a.html', 'style.css', 'images/x.html', 'assets/a.png'])).toEqual(['a.html', 'b.html']);
    expect(titleOfPage('<title>강사 · 소개 · 해솔&#38;학원</title>')).toBe('강사 · 소개');
    expect(titleOfPage('<p>')).toBeNull();
  });

  it('사진이 많으면 장수로도 나눈다', () => {
    const many = Array.from({ length: PART_COUNT * 2 + 1 }, (_, i) => ({ path: `assets/aaaaaa${i}.png`, data: 'AAAA' }));
    expect(batchAssets(many).map((b) => b.length)).toEqual([PART_COUNT, PART_COUNT, 1]);
  });
});

describe('새 공개가 예전 하위 페이지를 지킨다', () => {
  it('예전 → 새 → 예전 → 새', async () => {
    const e = await env();
    await saveTwoPages(e);
    await legacy(e);
    expect(await intact(e.store)).toContain('예전학원');
    await subPageIntact(e.store);

    for (const round of [1, 2]) {
      await publishNew(e, `upload-000${round}`, `새화면${round}`);
      const first = await intact(e.store);
      expect(first).toContain(`새화면${round}`);
      expect(first).toContain('<a href="teachers.html">강사</a>');
      expect(first).toContain('강사 소개</a></nav>');
      await subPageIntact(e.store);
      // 예전 첫 화면은 어떤 주소로도 되살아나지 않는다
      for (const rel of ['index', 'index.html', '/']) expect((await open(e.store, rel)).text).toBe(first);

      await legacy(e);
      expect(await intact(e.store)).toContain('예전학원');
      await subPageIntact(e.store);
    }
  });

  it('저장본에 없는 페이지는 그 파일의 제목을 쓴다', async () => {
    const e = await env();
    await saveTwoPages(e);
    await legacy(e);
    await e.store.put(keys.published(SLUG, 'old.html'), '<title>옛 안내 · 예전학원</title>');
    await publishNew(e, 'upload-0001', '새화면');
    expect((await open(e.store, '')).text).toContain('<a href="old.html">옛 안내</a>');
  });

  it('하위 페이지가 없으면 링크 묶음도 없다', async () => {
    const e = await env();
    await publishNew(e, 'upload-0001', '새화면');
    expect((await open(e.store, '')).text).not.toContain('wb-pages');
  });

  it('새 공개는 안 쓰는 자기 사진만 지우고, 이미 있는 사진은 다시 받지 않는다', async () => {
    const e = await env();
    await publishNew(e, 'upload-0001', '하나', [asset(1), asset(2)]);
    await e.store.put(keys.published(SLUG, 'assets/readme.txt'), 'x');
    const second = await publishNew(e, 'upload-0002', '둘', [asset(2), asset(3)]);
    expect(second.missing).toEqual([asset(3).path]);
    await publishNew(e, 'upload-0003', '셋', [asset(3)]);
    expect(await assetNames(e)).toEqual(['aaaaaa2.png', 'aaaaaa3.png', 'readme.txt']);
    expect(await e.store.list(stagePrefix(U))).toEqual([]);
  });

  it('겹친 올리기: 앞 것의 청소가 뒤 것의 사진·임시 자리를 지우지 않고, 오래된 찌꺼기는 치운다', async () => {
    const e = await env();
    await e.store.put(`${stagePrefix(U)}upload-old1.1000.json`, '{"slug":"x","assets":[]}');
    await e.store.put(`${stagePrefix(U)}upload-old2/assets/a.png`, 'x');
    await beginUpload(e.store, e.records, U, { uploadId: 'upload-000b', html: newHtml('B', [asset(2)]), slug: SLUG });
    await uploadAssets(e.store, U, 'upload-000b', [asset(2)]);
    await publishNew(e, 'upload-000a', 'A', [asset(1)]);
    expect((await e.store.list(stagePrefix(U))).every((k) => k.includes('upload-000b'))).toBe(true);
    await finishUpload(e.store, e.records, U, { uploadId: 'upload-000b' }, { env: ENV });
    expect(await intact(e.store)).toContain('<h1>B</h1>');
  });

  it('begin 을 안 거쳤거나, 이 페이지가 안 쓰는 사진은 받지 않는다. 남의 주소는 아무것도 못 쓴다', async () => {
    const e = await env();
    await expect(uploadAssets(e.store, U, 'upload-none', [asset(1)])).rejects.toMatchObject({ status: 400 });
    await expect(finishUpload(e.store, e.records, U, { uploadId: 'upload-none' }, { env: ENV })).rejects.toMatchObject({ status: 400 });
    await publishNew(e, 'upload-0001', '첫째');
    await expect(beginUpload(e.store, e.records, 'bobby01', { uploadId: 'upload-0002', html: newHtml('남', [asset(9)]), slug: SLUG })).rejects.toMatchObject({ status: 409 });
    await expect(uploadAssets(e.store, 'bobby01', 'upload-0001', [asset(9)])).rejects.toMatchObject({ status: 400 });
    await beginUpload(e.store, e.records, U, { uploadId: 'upload-0003', html: newHtml('셋', [asset(3)]), slug: SLUG });
    await expect(uploadAssets(e.store, U, 'upload-0003', [asset(9)])).rejects.toThrow(/쓰지 않는 사진/);
    expect((await open(e.store, asset(9).path)).status).toBe(404);
    expect((await open(e.store, '')).text).toContain('첫째');
  });
});

describe('중간에 실패해도 공개본이 열린다', () => {
  /** 저장소의 n 번째 요청부터 실패시키며 run 을 되풀이한다. 매번 첫 화면이 온전한 이전 것이거나 새 것이어야 한다. */
  async function failEverywhere(prepare: (e: Env) => Promise<void>, run: (e: Env) => Promise<unknown>, newMark: string) {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    let failures = 0;
    for (let n = 1; ; n++) {
      const e = await env();
      await prepare(e);
      const before = await intact(e.store);
      e.store.calls = 0;
      e.store.failAt = n;
      let failed = false;
      await run(e).catch(() => { failed = true; });
      const hit = e.store.calls >= n;
      e.store.failAt = 0;
      const after = await intact(e.store);
      if (after !== before) expect(after, `${n}번째 요청 실패: ${e.store.log.at(-1)}`).toContain(newMark);
      await subPageIntact(e.store);
      // 다시 하면 된다
      await run(e);
      expect(await intact(e.store)).toContain(newMark);
      if (failed) failures++;
      if (!hit) break;
    }
    warn.mockRestore();
    expect(failures).toBeGreaterThan(5);
  }

  it('새 공개 (예전 공개본 위에)', async () => {
    let id = 0;
    await failEverywhere(
      async (e) => { await saveTwoPages(e); await legacy(e); },
      (e) => publishNew(e, `upload-new-${++id}`, '새화면', [asset(1), asset(2)]),
      '새화면',
    );
  }, 60_000);

  it('새 공개 (새 공개본 위에)', async () => {
    let id = 0;
    await failEverywhere(
      async (e) => { await saveTwoPages(e); await legacy(e); await publishNew(e, 'upload-prev', '앞화면', [asset(1)]); },
      (e) => publishNew(e, `upload-new-${++id}`, '새화면', [asset(2)]),
      '새화면',
    );
  }, 60_000);

  it('예전 공개 (새 공개본 위에)', async () => {
    await failEverywhere(
      async (e) => { await saveTwoPages(e); await legacy(e); await publishNew(e, 'upload-prev', '앞화면'); },
      legacy,
      '예전학원',
    );
  }, 60_000);

  it('예전 공개 (모양·내용을 바꾼 뒤): 하위 페이지가 없는 모양표를 가리키지 않는다', async () => {
    await failEverywhere(
      async (e) => {
        await saveTwoPages(e);
        await legacy(e);
        const docs = (await e.records.getDocs(U))!;
        const site = { ...docs.site, 스타일: { ...(docs.site.스타일 as object), 대표색: '#123456' } };
        await e.records.putDocs(U, { site, academy: { ...docs.academy, 이름: '바뀐학원' } });
      },
      legacy,
      '바뀐학원',
    );
  }, 60_000);

  it('예전 공개 (모양이 바뀐 예전 공개본 위에): 앞 모양표가 덮이지 않는다', async () => {
    const e = await env();
    await saveTwoPages(e);
    await legacy(e);
    const css = /href="(style-[0-9a-f]+\.css)"/.exec(await intact(e.store))![1];
    const oldCss = (await open(e.store, css)).text;
    const docs = (await e.records.getDocs(U))!;
    await e.records.putDocs(U, { ...docs, site: { ...docs.site, 스타일: { ...(docs.site.스타일 as object), 대표색: '#123456' } } });
    // index.html 을 쓰기 바로 전에 실패
    const put = e.store.put.bind(e.store);
    e.store.put = (key, body, type) => (key.endsWith('/index.html') ? Promise.reject(new Error('index 실패')) : put(key, body, type));
    await expect(legacy(e)).rejects.toThrow('index 실패');
    expect(await intact(e.store)).toContain(css);
    expect((await open(e.store, css)).text).toBe(oldCss);
  });
});

describe('직전 첫 화면의 사진은 한 번 더 남긴다', () => {
  it('새 → 새 → 새: 첫 번째만 쓰던 사진은 세 번째에 치워진다', async () => {
    const e = await env();
    await publishNew(e, 'upload-0001', '하나', [asset(1)]);
    await publishNew(e, 'upload-0002', '둘', [asset(2)]);
    expect((await open(e.store, asset(1).path)).status).toBe(200);
    await publishNew(e, 'upload-0003', '셋', [asset(3)]);
    expect((await open(e.store, asset(1).path)).status).toBe(404);
    expect(await assetNames(e)).toEqual(['aaaaaa2.png', 'aaaaaa3.png']);
  });

  it('새 → 예전: 직전 사진이 남았다가 다음 예전 공개에 치워진다', async () => {
    const e = await env();
    await saveTwoPages(e);
    await publishNew(e, 'upload-0001', '새화면');
    await legacy(e);
    expect(await assetNames(e)).toEqual(['aaaaaa1.png']);
    await legacy(e);
    expect(await assetNames(e)).toEqual([]);
  });

  it('새 → 예전 → 새: 직전 사진은 다음 새 공개에서 치워진다', async () => {
    const e = await env();
    await saveTwoPages(e);
    await publishNew(e, 'upload-0001', '새화면', [asset(1)]);
    await legacy(e);
    expect(await assetNames(e)).toEqual(['aaaaaa1.png']);
    await publishNew(e, 'upload-0002', '또 새화면', [asset(2)]);
    expect(await assetNames(e)).toEqual(['aaaaaa2.png']);
  });
});

describe('예전 공개의 모양표', () => {
  it('직전 첫 화면의 모양표는 한 번 더 남기고, 그보다 오래된 것은 지운다', async () => {
    const e = await env();
    await saveTwoPages(e);
    await legacy(e);
    const cssNow = async () => /href="(style-[0-9a-f]+\.css)"/.exec((await open(e.store, '')).text)![1];
    const recolor = async (color: string) => {
      const docs = (await e.records.getDocs(U))!;
      await e.records.putDocs(U, { ...docs, site: { ...docs.site, 스타일: { ...(docs.site.스타일 as object), 대표색: color } } });
      await legacy(e);
    };
    const first = await cssNow();
    await recolor('#123456');
    const second = await cssNow();
    expect(second).not.toBe(first);
    expect((await open(e.store, first)).status).toBe(200);
    await recolor('#654321');
    expect((await open(e.store, first)).status).toBe(404);
    expect((await open(e.store, second)).status).toBe(200);
    // 새 공개를 사이에 끼워도 하위 페이지가 쓰던 모양표를 남긴다
    const third = await cssNow();
    await publishNew(e, 'upload-0001', '새화면');
    await recolor('#0f766e');
    expect((await open(e.store, third)).status).toBe(200);
  });

  it('예전 이름(style.css)으로 공개돼 있던 사이트도 직전 모양표가 남는다', async () => {
    const e = await env();
    await saveTwoPages(e);
    await e.store.put(keys.published(SLUG, 'style.css'), 'body{}');
    await e.store.put(keys.published(SLUG, 'index.html'), '<link rel="stylesheet" href="style.css">');
    await legacy(e);
    expect((await open(e.store, 'style.css')).status).toBe(200);
    await legacy(e);
    expect((await open(e.store, 'style.css')).status).toBe(404);
  });
});

describe('느린 저장소', () => {
  const many = Array.from({ length: 40 }, (_, i) => asset(i + 10));

  it('사진 요청은 몇 개씩 나란히 보낸다', async () => {
    const e = await env();
    await beginUpload(e.store, e.records, U, { uploadId: 'upload-0001', html: newHtml('많음', many), slug: SLUG });
    e.store.delay = 20;
    e.store.peak = 0;
    await uploadAssets(e.store, U, 'upload-0001', many);
    expect(e.store.peak).toBe(8);
  });

  it('청소가 끝나지 않아도 공개는 성공한다', async () => {
    const e = await env();
    await publishNew(e, 'upload-0001', '앞', [asset(1)]);
    e.store.hangDel = true;
    const t = Date.now();
    await publishNew(e, 'upload-0002', '뒤', [asset(2)], { cleanupMs: 200 });
    expect(Date.now() - t).toBeLessThan(3000);
    expect(await intact(e.store)).toContain('<h1>뒤</h1>');
  });
});
