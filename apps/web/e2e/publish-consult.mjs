// /my 에서 공개한 홈페이지에서 손님이 상담을 신청하면 /my/manage 상담 목록에 보인다 (T-363 B).
//  가) 상담 단추가 있는 디자인(c10: 갈 곳 없던 '체험 신청' 포함)  나) 그려 놓은 상담 폼(부품 '상담폼-5')  다) 상담 길이 없던 디자인(mono)
//  손님은 로그인 없이 1440·390 에서 눌러 신청한다. 이름이 비었거나 전화가 틀리면 알려 준다.
// 실행(개발서버, apps/web 에서): SHOTS_DIR=<폴더> [SERVER=start] node e2e/publish-consult.mjs
import assert from 'node:assert/strict';
import path from 'node:path';
import { Editor, T, WEB, launch, startServer, until } from './lib/editor-kit.mjs';

const SHOTS = path.resolve(process.env.SHOTS_DIR ?? path.join(WEB, '../../shots/publish-consult'));
const log = (m) => console.log(`[consult] ${m}`);
const CASES = [
  { key: 'design', design: 'c10', slug: 'consult-design' },
  { key: 'drawn', design: 'c18', slug: 'consult-drawn', part: '상담폼-5' },
  { key: 'nopath', design: 'mono', slug: 'consult-nopath' },
];

const server = await startServer(SHOTS);
const browser = await launch();

/** 예전 저장 내용에 학원 정보를 넣고, /my 를 열어 (필요하면 부품을 넣고) 공개한다. 공개 주소를 돌려준다. */
async function publish(c) {
  const context = await browser.newContext();
  const api = context.request;
  const user = `cons${c.key}${Date.now().toString(36).slice(-4)}`;
  assert.equal((await api.get(`${server.base}/api/auth/fake-login?user=${user}`)).status(), 200);
  const state = await (await api.get(`${server.base}/api/editor/state`)).json();
  const applied = await (await api.post(`${server.base}/api/editor/design-apply`, { data: { site: state.site, academy: state.academy, id: c.design, 지워도됨: true } })).json();
  const academy = { ...state.academy, 이름: '해솔수학전문학원', 전화: '031-555-0101', 주소: '경기도 수원시 팔달구 정조로 100, 2층' };
  assert.ok((await (await api.post(`${server.base}/api/editor/save`, { data: { site: applied.site, academy } })).json()).ok, '학원 정보 저장');
  await context.close();

  const ed = await Editor.open(browser, { base: server.base, editorPath: '/my', user, width: 1440, shots: SHOTS });
  const page = ed.page;
  const note = () => page.locator(T('editor3-panel-note')).textContent();
  await until(async () => /넣었어요/.test(await note()), { timeout: 180000, every: 300, what: '템플릿 채우기' });
  if (c.part) {
    await page.getByRole('tab', { name: '부품' }).click();
    await page.locator(T('editor3-parts-search')).fill('상담폼');
    const card = page.locator(`${T('editor3-part-card')}:has(img[src$="/${c.part}.webp"])`);
    await page.locator(T('editor3-part-card')).first().waitFor({ timeout: 60000 });
    while (!(await card.count())) await page.locator('.e3p-more').first().click();
    await page.locator(T('editor3-panel-note')).evaluate((el) => { el.textContent = ''; });
    await card.hover();
    await card.getByRole('button', { name: '맨 아래에' }).click();
    await until(async () => /넣었어요|못했어요/.test(await note()), { timeout: 90000, every: 300, what: '부품 넣기' });
    assert.match(await note(), /넣었어요/);
  }
  await page.locator(T('editor3-upload')).click();
  await page.locator(T('editor3-slug')).fill(c.slug);
  await until(() => page.locator(T('publish-submit')).isEnabled(), { timeout: 30000, what: '주소 확인' });
  await page.locator(T('publish-submit')).click();
  await page.locator(T('publish-link')).waitFor({ timeout: 120000 });
  const url = await page.locator(T('publish-link')).getAttribute('href');
  log(`${c.key}: ${c.design} 공개 ${url}`);
  return { ed, url };
}

/** 경우마다 손님이 상담 창을 여는 자리 */
async function openPanel(page, c, width) {
  if (c.key === 'design') {
    // 원래 갈 곳이 없던 '체험 신청' 단추
    await page.locator('a[href="#consult"]:visible', { hasText: '체험 신청' }).first().click();
  } else if (c.key === 'drawn') {
    const section = page.locator('.sangdampom').first();
    // 큰 화면은 그려 놓은 '이름' 칸, 휴대폰은 보내기 단추를 누른다
    const target = width === 1440 ? section.getByText('이름', { exact: true }) : section.getByText('상담 신청하기', { exact: true });
    // 글 위에 덮은 링크가 누름을 받는다 (요소를 직접 누르면 '가려짐'으로 기다리므로 좌표로 누른다)
    await target.scrollIntoViewIfNeeded();
    const at = await target.boundingBox();
    assert.ok(at, '그려 놓은 폼이 보이지 않아요');
    await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
  } else {
    await page.locator('.wbc-fab').click();
  }
  await page.locator('#consult').waitFor({ state: 'visible', timeout: 5000 });
}

async function apply(url, c, width) {
  const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 }, ...(width === 390 ? { isMobile: true, hasTouch: true } : {}) });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  if (c.key === 'nopath') await page.screenshot({ path: path.join(SHOTS, `fab-${width}.png`) });
  assert.equal(await page.locator('#consult').isVisible(), false, '열기 전에는 창이 안 보여요');
  await openPanel(page, c, width);
  await page.screenshot({ path: path.join(SHOTS, `${c.key}-open-${width}.png`) });

  // 크기: 글자 16px 이상, 칸·단추 44px 이상, 화면 안에 들어옴
  const size = await page.locator('#consult').evaluate((el) => ({
    font: Math.min(...[...el.querySelectorAll('input:not(.wbc-trap):not([type=checkbox]),select,textarea')].map((i) => parseFloat(getComputedStyle(i).fontSize))),
    height: Math.min(...[...el.querySelectorAll('input:not(.wbc-trap):not([type=checkbox]),select,textarea,button')].map((i) => i.getBoundingClientRect().height)),
    box: el.querySelector('.wbc-box').getBoundingClientRect().toJSON(),
    wide: el.querySelector('.wbc-box').scrollWidth - el.querySelector('.wbc-box').clientWidth,
  }));
  assert.ok(size.font >= 16 && size.height >= 44 && size.wide <= 0, `${width} 크기 ${JSON.stringify(size)}`);
  assert.ok(size.box.left >= 0 && size.box.right <= width && size.box.top >= 0 && size.box.bottom <= (width === 390 ? 844 : 900), `${width} 창이 화면 밖: ${JSON.stringify(size.box)}`);

  // 키보드: Tab 이 창 안으로 들어가고, 닫기를 Enter 로 누르면 닫힌다
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), '닫기', `${width} 첫 Tab 은 닫기 단추`);
  await page.keyboard.press('Enter');
  await page.locator('#consult').waitFor({ state: 'hidden' });
  await openPanel(page, c, width);

  const form = page.locator('#consult form');
  const submit = form.getByRole('button', { name: '상담 신청하기' });
  const invalid = () => form.evaluate((f) => [...f.elements].filter((e) => e.willValidate && !e.validity.valid).map((e) => e.name));
  const here = page.url();
  // 이름을 비우고, 전화를 틀리게
  await form.locator('[name=phone]').fill('abc');
  await form.locator('[name=agree]').check();
  await submit.click();
  assert.equal(page.url(), here, '틀린 내용은 보내지지 않아요');
  assert.deepEqual(await invalid(), ['name', 'phone'], `${width} 틀린 칸`);
  assert.ok(await form.getByText('이름을 적어 주세요.').isVisible(), '이름 안내');
  assert.ok(await form.getByText('연락처를 숫자로 적어 주세요', { exact: false }).isVisible(), '전화 안내');
  if (c.key === 'design') await page.screenshot({ path: path.join(SHOTS, `invalid-${width}.png`) });

  const name = `손님${c.key}${width}`;
  const phone = `010-${String(width).padStart(4, '0')}-5678`;
  const message = `${c.key} ${width} 문의합니다`;
  await form.locator('[name=name]').fill(name);
  await form.locator('[name=phone]').fill(phone);
  await form.locator('[name=grade]').selectOption('중2');
  await form.locator('[name=message]').fill(message);
  await Promise.all([page.waitForURL(/\/api\/consult\//), submit.click()]);
  await page.getByText('상담 신청이 접수됐어요').waitFor();
  log(`${c.key} ${width}: 신청 → 안내 페이지`);

  // 화면 검사를 건너뛰고 바로 보내도 서버가 알려 준다
  const bad = await context.request.post(new URL(`/api/consult/${c.slug}`, url).href, { form: { name: '', phone: '010-1234-5678' } });
  assert.equal(bad.status(), 400);
  assert.match(await bad.text(), /이름을 적어 주세요/);
  await context.close();
  return { name, phone, message };
}

try {
  for (const c of CASES) {
    const { ed, url } = await publish(c);
    const sent = [await apply(url, c, 1440), await apply(url, c, 390)];
    await ed.page.goto(`${server.base}/my/manage`, { waitUntil: 'domcontentloaded' });
    await ed.page.getByRole('button', { name: /상담/ }).first().click();
    await ed.page.locator('.mg-inq').first().waitFor({ timeout: 60000 });
    const list = await ed.page.locator('.mg-inq').allInnerTexts();
    assert.equal(list.length, 2, `${c.key}: 상담 목록 ${list.length}건`);
    for (const s of sent) assert.ok(list.some((t) => t.includes(s.name) && t.includes(s.phone) && t.includes(s.message)), `${c.key}: 목록에 없어요 ${s.name}`);
    if (c.key === 'design') await ed.page.screenshot({ path: path.join(SHOTS, 'manage.png') });
    log(`${c.key}: /my/manage 상담 목록에 이름·전화·문의 2건 확인`);
    await ed.context.close();
  }
  log('통과');
} finally {
  await browser.close();
  await server.stop();
}
