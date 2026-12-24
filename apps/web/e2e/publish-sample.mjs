// /my: 예시 학원 정보가 남으면 공개를 막는 시험 (T-366).
//  정보를 안 적은 계정이 템플릿을 고르고 공개 → 막히고 목록이 보임 (공개 자리·주소 기록은 그대로, API 로 바로 보내도 막힘)
//  → '고치러 가기' 로 글을 두 번 눌러 고침 → 단추 링크 때문에 다시 막힘 → 창에서 링크를 바꿈 → 공개됨
//  → 다시 예시 이름을 넣고 '다시 공개' → 막히고 공개된 홈페이지는 그대로
// 실행(개발서버, apps/web 에서): SHOTS_DIR=<캡처 폴더> node e2e/publish-sample.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { Editor, T, WEB, launch, pageFrame, startServer, until } from './lib/editor-kit.mjs';

const SHOTS = path.resolve(process.env.SHOTS_DIR ?? path.join(WEB, '../../shots/t366'));
const DESIGN = 'c03';
const SLUG = 'haesol-sample';
const sample = JSON.parse(await readFile(path.join(WEB, 'public/builder/parts', `${DESIGN}.json`), 'utf8')).sample;
const MINE = { name: '해솔수학학원', phone: '031-777-0101', address: '경기도 수원시 팔달구 정조로 100, 2층' };
const REPLACE = [[sample.name, MINE.name], [sample.phones[0], MINE.phone], [sample.addresses[0], MINE.address], [sample.addresses[0].replace(' (예시 주소)', ''), MINE.address]];
const log = (m) => console.log(`[sample] ${m}`);

mkdirSync(SHOTS, { recursive: true });
const server = await startServer(SHOTS);
let browser;

/** 공개 자리와 주소 기록 (초안·임시 올리기는 뺀다) */
async function published() {
  const out = {};
  for (const e of await readdir(server.dataDir, { recursive: true, withFileTypes: true })) {
    if (!e.isFile()) continue;
    const file = path.relative(server.dataDir, path.join(e.parentPath, e.name));
    if (file.includes('figcraft-draft') || file.includes('figcraft-upload')) continue;
    out[file] = createHash('sha1').update(await readFile(path.join(server.dataDir, file))).digest('hex');
  }
  return out;
}

try {
  browser = await launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const api = context.request;
  assert.equal((await api.get(`${server.base}/api/auth/fake-login?user=sample01`)).status(), 200);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('dialog', (d) => d.accept());
  const ed = new Editor(page, { base: server.base, editorPath: '/my' });
  await ed.load();

  await page.locator(`${T('editor3-template-card')}[data-design="${DESIGN}"]`).click();
  await until(async () => /바꿨어요|못했어요/.test(await page.locator(T('editor3-panel-note')).textContent()), { timeout: 120000, every: 300, what: '템플릿 넣기' });
  await ed.waitSaved();
  log(`템플릿 ${DESIGN} 넣음`);

  const before = await published();
  const list = page.locator(T('sample-issues'));
  const link = page.locator(T('publish-link'));
  /** 공개를 눌러 본다. 막히면 'blocked', 공개되면 'done' */
  async function publish() {
    await page.locator(T('editor3-upload')).click();
    const slug = page.locator(T('editor3-slug'));
    if (await slug.count()) await slug.fill(SLUG);
    await page.locator(`${T('publish-submit')}:not([disabled])`).click();
    await page.locator(`${T('sample-issues')}, ${T('publish-link')}, [role="dialog"] .service-error`).first().waitFor({ timeout: 120000 });
    if (await link.count()) return 'done';
    assert.equal(await list.count(), 1, `목록 없이 실패: ${await page.locator('[role="dialog"] .service-error').allTextContents()}`);
    await until(async () => (await page.locator(T('sample-place')).count()) > 0, { timeout: 60000, what: '고칠 곳 찾기' });
    return 'blocked';
  }
  const places = (attr) => page.locator(`${T('sample-place')}[${attr}]`);

  // 1) 예시 그대로 공개 → 막힘
  assert.equal(await publish(), 'blocked');
  const kinds = await page.locator(T('sample-group')).evaluateAll((els) => els.map((e) => e.dataset.kind));
  for (const kind of ['name', 'phone', 'address']) assert.ok(kinds.includes(kind), `목록에 ${kind} 가 없어요: ${kinds}`);
  assert.equal(await page.locator(`${T('sample-place')}:not(:has(${T('sample-go')}))`).count(), 0, '찾아갈 수 없는 자리가 있어요');
  assert.ok((await places('data-link="1"').count()) >= 2, '단추 링크 자리가 없어요');
  assert.match(await list.textContent(), new RegExp(`예시 학원 이름 “${sample.name}” 이 남아 있어요`));
  assert.deepEqual(await published(), before, '막혔는데 공개 자리·기록이 바뀌었어요');
  log(`막힘: 자리 ${await page.locator(T('sample-place')).count()}곳 (글 ${await places('data-text="1"').count()}, 링크 ${await places('data-link="1"').count()}), 공개 자리·주소 기록 그대로`);
  log(`목록:\n${(await page.locator(T('sample-place')).allTextContents()).join('\n')}`);

  for (const width of [1440, 1280]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 800 });
    await page.waitForTimeout(600);
    const box = await page.locator('.service-modal').evaluate((m) => {
      const r = m.getBoundingClientRect();
      return { over: m.scrollWidth - m.clientWidth, left: r.left, right: innerWidth - r.right, top: r.top, bottom: innerHeight - r.bottom, scroll: m.scrollHeight - m.clientHeight };
    });
    assert.ok(box.over <= 0 && box.left >= 0 && box.right >= 0 && box.top >= 0 && box.bottom >= 0, `${width}: 창이 넘쳐요 ${JSON.stringify(box)}`);
    await page.screenshot({ path: path.join(SHOTS, `blocked-${width}.png`) });
    if (box.scroll > 0) {
      await page.locator('.service-modal').evaluate((m) => { m.scrollTop = m.scrollHeight; });
      await page.screenshot({ path: path.join(SHOTS, `blocked-${width}-bottom.png`) });
      assert.ok(await page.locator(T('publish-submit')).isVisible(), '끝까지 내려도 공개 단추가 안 보여요');
    }
    log(`${width}: 창 안에 들어옴 (안에서 스크롤 ${box.scroll}px)`);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(600); // 창 크기를 바꾼 뒤의 화면 맞춤(0.15초 뒤)이 끝나야 배율이 맞다

  // 2) 화면을 거치지 않고 API 로 바로 보내도 막힘
  const direct = await api.post(`${server.base}/api/figcraft/upload`, { data: { step: 'begin', uploadId: 'direct-0001-abcd', slug: SLUG, html: `<html><body><p>${sample.name}</p><a href="tel:${sample.phones[0]}">전화</a></body></html>` } });
  assert.equal(direct.status(), 400);
  const refused = await direct.json();
  assert.equal(refused.code, 'sample-left');
  assert.deepEqual(refused.issues.map((i) => `${i.kind} ${i.where}`).sort(), ['name text', 'phone link']);
  assert.deepEqual(await published(), before, 'API 로 보냈을 때 공개 자리·기록이 바뀌었어요');
  log('API 로 바로 보내도 400 sample-left, 공개 자리·기록 그대로');

  // 3) '고치러 가기' → 골라진 글을 두 번 눌러 고친다 (사용자가 하는 그대로)
  let fixed = 0;
  for (;;) {
    const row = places('data-text="1"').first();
    if (!(await row.count())) break;
    await row.locator(T('sample-go')).click();
    await page.locator('[role="dialog"]').waitFor({ state: 'detached', timeout: 15000 });
    await ed.frames(3);
    const [id] = (await ed.ui()).status.selection;
    assert.ok(id !== undefined, '고치러 가기 뒤 고른 것이 없어요');
    const node = (await ed.doc()).nodes.get(id);
    assert.ok(node?.chars, `고른 것이 글이 아니에요: ${node?.name}`);
    const mapped = await ed.mapper();
    const at = mapped.screen({ x: node.b.x + Math.min(node.b.width / 2, 40), y: node.b.y + node.b.height / 2 });
    const c = mapped.canvas;
    if (!fixed) await page.screenshot({ path: path.join(SHOTS, 'go-to-text.png') });
    assert.ok(at.y > c.y && at.y < c.y + c.height && at.x > c.x && at.x < c.x + c.width, `고른 글이 화면에 안 보여요: ${node.chars} ${JSON.stringify({ at, c, b: node.b, v: mapped.view })}`);
    const next = REPLACE.reduce((t, [a, b]) => t.replaceAll(a, b), node.chars);
    assert.notEqual(next, node.chars, `바꿀 예시 값이 없는 글: ${node.chars}`);
    await ed.breakDoubleClick();
    await ed.click(at, { count: 2 });
    await until(async () => !!(await ed.doc()).textEdit, { timeout: 10000, what: `글 고치기 시작: ${node.chars}` });
    await ed.press('Control+a');
    await page.keyboard.type(next);
    await ed.press('Escape');
    await until(async () => (await ed.doc()).nodes.get(id)?.chars === next, { timeout: 10000, what: `글 바뀜: ${next}` });
    await ed.press('Escape');
    assert.ok(++fixed < 30, '고쳐도 목록이 줄지 않아요');
    if ((await publish()) === 'done') assert.fail('링크가 예시인데 공개됐어요');
  }
  log(`글 ${fixed}곳을 고침 → 단추 링크 때문에 다시 막힘`);
  assert.ok((await places('data-link="1"').count()) > 0);
  assert.deepEqual(await published(), before);
  await page.screenshot({ path: path.join(SHOTS, 'links-left-1440.png') });

  // 링크만 남은 자리: 고치러 가기는 그 단추를 고른다
  await places('data-link="1"').first().locator(T('sample-go')).click();
  await page.locator('[role="dialog"]').waitFor({ state: 'detached', timeout: 15000 });
  await ed.frames(3);
  const [button] = (await ed.ui()).status.selection;
  assert.ok((await ed.doc()).nodes.get(button)?.b, '링크 자리의 단추가 골라지지 않았어요');
  await page.screenshot({ path: path.join(SHOTS, 'go-to-button.png') });

  // 4) 창에서 링크 바꾸기
  assert.equal(await publish(), 'blocked');
  for (const [kind, value] of [['phone', MINE.phone], ['address', MINE.address]]) {
    const group = page.locator(`${T('sample-group')}[data-kind="${kind}"]`);
    if (!(await group.count())) continue;
    // 전화 링크는 바꾸고, 지도 링크는 뺀다 (두 단추 모두 실제 편집기에서 눌러 본다)
    if (kind === 'phone') {
      await group.locator(T('sample-link-input')).fill(value);
      await group.locator(T('sample-link-apply')).click();
    } else await group.locator(T('sample-link-remove')).click();
    await group.locator(T('sample-link-done')).waitFor({ timeout: 30000 });
  }
  await page.locator(T('publish-submit')).click();
  await link.waitFor({ timeout: 120000 });
  const url = await link.getAttribute('href');
  log(`공개됨: ${url}`);
  const site = await context.newPage();
  await site.goto(url, { waitUntil: 'load' });
  const html = await site.content();
  const words = (await site.locator('body').innerText()).replace(/\s+/g, '');
  assert.ok(words.includes(MINE.name) && words.includes(MINE.phone), '공개한 곳에 본인 값이 없어요');
  for (const left of [sample.name, sample.phones[0], sample.phones[0].replaceAll('-', ''), '(예시 주소)']) assert.ok(!words.includes(left.replace(/\s+/g, '')), `공개한 곳에 예시가 남았어요: ${left}`);
  const hrefs = await site.locator('a[href]').evaluateAll((els) => els.map((e) => decodeURIComponent(e.getAttribute('href'))));
  assert.ok(hrefs.includes(`tel:${MINE.phone.replace(/\D/g, '')}`), `전화 링크: ${hrefs}`);
  assert.ok(!hrefs.some((h) => h.includes('map.naver.com')), `뺀 지도 링크가 남았어요: ${hrefs}`);
  assert.ok(!hrefs.some((h) => h.includes(sample.phones[0].replace(/\D/g, '')) || h.includes('예시')), `예시 링크: ${hrefs}`);
  // 고칠 수 없는 자리(이름표·사진 설명·제목)에 예시 이름이 남았는지 (보고용)
  log(`공개 HTML 원문에 예시 이름: ${html.includes(sample.name) ? '남음(화면에는 안 보임)' : '없음'}`);
  await page.locator('.service-icon-btn[aria-label="닫기"]').click();

  // 5) 다시 공개: 예시가 다시 들어가면 막히고 공개된 홈페이지·기록은 그대로
  const after = await published();
  await page.evaluate(([parent, text]) => document.querySelector('[data-testid="editor3-canvas"]').contentWindow.figcraft.execute('text.create', { parent, text, x: 0, y: 0 }), [pageFrame(await ed.doc()).id, sample.name]);
  assert.equal(await publish(), 'blocked');
  assert.deepEqual(await published(), after, '다시 공개가 막혔는데 공개 자리·기록이 바뀌었어요');
  log('다시 공개: 예시가 있으면 막히고 공개된 홈페이지·기록 그대로');

  assert.deepEqual(errors, [], '브라우저 오류');
  log('통과');
} finally {
  if (browser) await browser.close().catch(() => {});
  await server.stop();
}
