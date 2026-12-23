// 학원 홈페이지 서비스 시연 (실제 브라우저 + 실제 서버, 저장소는 임시 파일 폴더)
// 흐름: 비로그인 /my → /login?next= (구글 단추만) → 시험용 가짜 로그인(원장 A) → 편집 화면 예시 → 디자인 바꾸기 → 글 고치기 → 공개(saebom) → 주소에서 확인
//       → 로그아웃 → 다시 로그인 → 글 또 고치기 → 다시 공개(이름 입력 없이) → 같은 주소에 반영
//       원장 B: saebom 은 '이미 쓰는 주소', www 는 '쓸 수 없는 이름', API 로 A 사이트를 못 고침
// 실행: pnpm build:web 을 먼저 한 뒤  →  pnpm --filter @webay/web test:e2e
// 환경변수: CHROME_PATH(기본 맥 Chrome), SHOTS_DIR(기본 저장소 docs/screens)
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { chromium, request as apiRequest } from 'playwright-core';

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = path.resolve(WEB, '../..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(process.env.SHOTS_DIR) : path.join(REPO, 'docs', 'screens');
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const A_ID = 'boss1234';
const B_ID = 'boss5678';
const SLUG = 'saebom';
const TITLE_1 = '새봄에서 함께 자라요 (1차 고침)';
const TITLE_2 = '새봄에서 함께 자라요 (2차 고침)';
const TITLE_B = 'B가 바꾼 글 (A에는 안 보여야 해요)';

const log = (...a) => console.log('[e2e]', ...a);
const freePort = () => new Promise((ok, no) => {
  const s = createServer();
  s.unref();
  s.on('error', no);
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); });
});

if (!existsSync(path.join(WEB, '.next'))) {
  console.error('먼저 pnpm build:web 으로 빌드해 주세요 (.next 가 없어요).');
  process.exit(1);
}
mkdirSync(SHOTS, { recursive: true });

const PORT = await freePort();
const BASE = `http://127.0.0.1:${PORT}`;
const SITE = `http://${SLUG}.localhost:${PORT}`;
const dataDir = await mkdtemp(path.join(tmpdir(), 'webay-e2e-'));

// 운영 설정이 새어 들어오지 않게 로컬 저장소로 고정한다
const env = { ...process.env, STORE: 'file', WEBAY_DATA_DIR: dataDir, NEXT_TELEMETRY_DISABLED: '1' };
delete env.VERCEL;
delete env.VERCEL_TOKEN;
delete env.VERCEL_PROJECT_ID;
const next = spawn(path.join(WEB, 'node_modules/.bin/next'), ['start', '-p', String(PORT)], { cwd: WEB, env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
let serverLog = '';
next.stdout.on('data', (d) => { serverLog += d; });
next.stderr.on('data', (d) => { serverLog += d; });

let browser;
const cleanup = async () => {
  try { process.kill(-next.pid, 'SIGTERM'); } catch { /* 이미 종료 */ }
  await browser?.close().catch(() => {});
  await rm(dataDir, { recursive: true, force: true }).catch(() => {});
};

try {
  for (let i = 0; i < 120; i++) {
    try { if ((await fetch(`${BASE}/`)).ok) break; } catch { /* 아직 뜨는 중 */ }
    await new Promise((r) => setTimeout(r, 500));
    if (i === 119) throw new Error(`서버가 뜨지 않았어요:\n${serverLog}`);
  }
  log(`서버: ${BASE} (저장소: ${dataDir})`);

  browser = await chromium.launch({ executablePath: existsSync(CHROME) ? CHROME : undefined, headless: true });
  const newCtx = () => browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
  const pageErrors = [];
  const watch = (page) => {
    page.setDefaultTimeout(15000);
    page.on('pageerror', (e) => pageErrors.push(e.message));
  };

  // 사진 번호 순서대로 저장
  const shot = (page, file) => page.screenshot({ path: path.join(SHOTS, file) });

  // 편집 화면 안의 편집기(iframe) 와 그 안의 미리보기(iframe)
  const editor = (page) => page.frameLocator('iframe[title="내 홈페이지 편집 화면"]');
  const preview = (page) => editor(page).frameLocator('iframe[title="내 홈페이지 화면"]');

  // 로그인 화면: '구글로 시작하기' 단추 하나만 있고 아이디·비밀번호 칸은 없어야 한다
  const expectGoogleOnlyLogin = async (page) => {
    await page.goto(`${BASE}/login`);
    await page.getByRole('button', { name: '구글로 시작하기' }).waitFor();
    assert.equal(await page.getByRole('button', { name: '구글로 시작하기' }).count(), 1, '구글 단추가 하나가 아니에요');
    assert.equal(await page.locator('input[name=id], input[name=password], input[name=confirm]').count(), 0, '로그인 화면에 아이디·비밀번호 칸이 남아 있어요');
  };
  // 시험용 가짜 로그인: 로그인 화면을 확인한 뒤 GET /api/auth/fake-login 으로 쿠키를 심고 /my 로 간다
  const loginAs = async (page, id, shotFile) => {
    await expectGoogleOnlyLogin(page);
    if (shotFile) await shot(page, shotFile);
    const r = await page.request.get(`${BASE}/api/auth/fake-login?user=${encodeURIComponent(id)}`);
    assert.equal(r.status(), 200, '가짜 로그인 실패');
    // /my 는 새 편집 화면이 됐다. 이 시연은 예전 편집 화면을 본다.
    await page.goto(`${BASE}/my/classic`);
    await page.waitForURL('**/my/classic');
  };

  // 글 고치기: 미리보기에서 메인 배너 제목을 누르면 바로 고칠 수 있다 (Ctrl+Enter 로 끝냄)
  const editBannerTitle = async (page, fromText, text) => {
    const saved = page.waitForResponse((r) => r.url().includes('/api/editor/save') && r.request().method() === 'POST');
    await preview(page).getByText(fromText).first().click();
    await page.keyboard.type(text);
    await page.keyboard.press('Control+Enter');
    const res = await saved;
    assert.equal(res.status(), 200, '글 저장 실패');
    assert.equal((await res.json()).ok, true, '글 저장이 거절됨');
  };

  // 공개 창을 닫는다 (X 버튼, 화면에서 보이는 그대로)
  const closeDialog = (page) => page.getByRole('button', { name: '닫기' }).click();

  const openPublish = async (page) => {
    await page.frameLocator('iframe[title="내 홈페이지 편집 화면"]').locator('.tb-publish').click();
    const dlg = page.locator('.service-modal');
    await dlg.waitFor();
    return dlg;
  };

  // ── 원장 A ──
  const ctxA = await newCtx();
  const a = await ctxA.newPage();
  watch(a);

  // 비로그인으로 /my 가면 /login?next=/my 로 보낸다
  const guestCtx = await newCtx();
  const guest = await guestCtx.newPage();
  watch(guest);
  await guest.goto(`${BASE}/my`);
  await guest.waitForURL((u) => u.pathname === '/login');
  assert.ok(new URL(guest.url()).searchParams.get('next') === '/my', '/my 에서 /login?next=/my 로 안 보내요');
  await guestCtx.close();
  log('0 비로그인 /my → /login?next=/my OK');

  await loginAs(a, A_ID, 'service-flow-01-로그인-구글단추.png');
  await a.locator('.my-frame').waitFor();
  await preview(a).getByText('스스로 공부하는 힘').first().waitFor();
  await shot(a, 'service-flow-02-편집화면-예시.png');
  log('1 로그인 화면(구글 단추만) → 가짜 로그인 → /my 예시 편집 화면 OK');

  // 디자인 하나 바꾸기
  await editor(a).getByRole('button', { name: '디자인', exact: true }).click();
  // 디자인 목록은 서버가 세는 개수(등록된 디자인 전부)만큼 나와야 한다
  const expectDesigns = (await (await a.request.get(`${BASE}/api/editor/designs`)).json()).count;
  await editor(a).locator('#designs button.design').first().waitFor();
  assert.equal(await editor(a).locator('#designs button.design').count(), expectDesigns, '편집 화면 디자인 개수가 등록 개수와 달라요');
  await shot(a, 'service-flow-02b-디자인-목록.png');
  // 카드를 누르면 미리보기만 하고, '이 디자인 쓰기'를 눌러야 저장된다
  await editor(a).locator('#designs button.design:not(.on)').first().click();
  const applyBtn = editor(a).locator('#designs .dfoot button', { hasText: '이 디자인 쓰기' });
  await applyBtn.waitFor();
  const designSaved = a.waitForResponse((r) => r.url().includes('/api/editor/save') && r.request().method() === 'POST');
  await applyBtn.click();
  assert.equal((await designSaved).status(), 200);
  await shot(a, 'service-flow-03-디자인-바꿈.png');
  log('2 디자인 바꾸기 OK');

  // 글 하나 고치기
  await editBannerTitle(a, '스스로 공부하는 힘,', TITLE_1);
  await shot(a, 'service-flow-04-글-고침.png');
  log('3 메인 배너 글 고치기 OK');

  // 공개하기: saebom 입력
  const dlg1 = await openPublish(a);
  await dlg1.locator('input[name=slug]').fill(SLUG);
  await dlg1.getByText('쓸 수 있어요 ✔').waitFor();
  await shot(a, 'service-flow-05-공개-주소입력.png');
  await dlg1.locator('.service-submit').click();
  await dlg1.getByRole('heading', { name: '홈페이지를 공개했어요' }).waitFor();
  await closeDialog(a);
  log('4 공개(saebom) OK');

  // 처음 공개한 결과: 주소에서 고친 글이 보여야 한다
  const siteA = await newCtx();
  const pubPage = await siteA.newPage();
  watch(pubPage);
  await pubPage.goto(SITE + '/');
  await pubPage.getByText(TITLE_1).first().waitFor();
  await shot(pubPage, 'service-flow-06-서브도메인-처음공개.png');
  assert.ok((await pubPage.innerText('body')).includes(TITLE_1), '처음 공개 주소에 고친 글이 없어요');
  log(`5 ${SITE}/ 에서 고친 글 확인 OK`);
  await siteA.close();

  // 휴대폰(390px) 공개 사이트: ☰ 로 접고 펼친다
  const phoneCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const phone = await phoneCtx.newPage();
  watch(phone);
  await phone.goto(SITE + '/');
  const menuBtn = phone.locator('.sec-nav .fold-btn').first();
  await menuBtn.waitFor();
  assert.equal(await menuBtn.getAttribute('aria-expanded'), 'false', '휴대폰 메뉴가 처음부터 펼쳐져 있어요');
  await phone.screenshot({ path: path.join(SHOTS, 'phone-390-01-접힘.png') });
  await menuBtn.click();
  await phone.waitForFunction(() => document.querySelector('.sec-nav .fold-btn')?.getAttribute('aria-expanded') === 'true');
  await phone.screenshot({ path: path.join(SHOTS, 'phone-390-02-펼침.png') });
  await menuBtn.click();
  assert.equal(await menuBtn.getAttribute('aria-expanded'), 'false', '☰ 를 다시 눌러도 접히지 않아요');
  await phoneCtx.close();
  log('5b 휴대폰 390px ☰ 접기·펼치기 OK');

  // 로그아웃 → 다시 로그인
  const edFrame = a.frameLocator('iframe[title="내 홈페이지 편집 화면"]');
  await edFrame.getByRole('button', { name: '더보기', exact: true }).click();
  await edFrame.getByRole('menuitem', { name: '로그아웃' }).click();
  await a.waitForURL('**/login');
  await loginAs(a, A_ID, 'service-flow-07-로그아웃-로그인.png');
  await a.locator('.my-frame').waitFor();
  await preview(a).getByText(TITLE_1).first().waitFor();
  log('6 로그아웃 후 다시 로그인 → 저장한 글이 그대로 있음 OK');

  // 글 또 고치기 → 다시 공개(이름 입력 없이)
  await editBannerTitle(a, TITLE_1, TITLE_2);
  await shot(a, 'service-flow-08-글-다시고침.png');
  const dlg2 = await openPublish(a);
  await dlg2.getByText('지금 내용을 같은 주소에 다시 공개해요.').waitFor();
  await shot(a, 'service-flow-09-다시공개-창.png');
  await dlg2.locator('.service-submit').click();
  await dlg2.getByRole('heading', { name: '홈페이지를 공개했어요' }).waitFor();
  await closeDialog(a);
  log('7 다시 공개 (주소 입력 없이) OK');

  const siteA2 = await newCtx();
  const pub2 = await siteA2.newPage();
  watch(pub2);
  await pub2.goto(SITE + '/');
  await pub2.getByText(TITLE_2).first().waitFor();
  await shot(pub2, 'service-flow-10-서브도메인-다시공개.png');
  assert.ok((await pub2.innerText('body')).includes(TITLE_2), '다시 공개 주소에 새 글이 없어요');
  log(`8 같은 주소 ${SITE}/ 에 새 글 반영 OK`);
  await siteA2.close();

  // ── 원장 B ──
  const ctxB = await newCtx();
  const b = await ctxB.newPage();
  watch(b);
  await loginAs(b, B_ID);
  await b.locator('.my-frame').waitFor();
  await preview(b).getByText('스스로 공부하는 힘').first().waitFor();

  // saebom 은 이미 쓰는 주소
  const dlgB = await openPublish(b);
  await dlgB.locator('input[name=slug]').fill(SLUG);
  await dlgB.getByText('이미 쓰는 주소예요. 다른 이름을 적어 주세요.').waitFor();
  await shot(b, 'service-flow-11-원장B-이미쓰는주소.png');
  log('9 원장 B: saebom → 이미 쓰는 주소 OK');

  // www 는 쓸 수 없는 이름
  await dlgB.locator('input[name=slug]').fill('www');
  await dlgB.getByText('쓸 수 없는 이름이에요. 다른 이름을 적어 주세요.').waitFor();
  await shot(b, 'service-flow-12-원장B-금지어.png');
  log('10 원장 B: www → 쓸 수 없는 이름 OK');
  await closeDialog(b);

  // API 직접 호출: 로그인 없이는 401, B 로 A 주소 공개 시도는 409, 금지어는 400
  const anon = await apiRequest.newContext({ baseURL: BASE });
  assert.equal((await anon.get('/api/editor/state')).status(), 401, '로그인 없이 편집 내용 읽기가 막히지 않음');
  assert.equal((await anon.post('/api/editor/save', { data: { site: {}, academy: {} } })).status(), 401, '로그인 없이 저장이 막히지 않음');
  assert.equal((await anon.post('/api/publish', { data: { slug: SLUG } })).status(), 401, '로그인 없이 공개가 막히지 않음');
  await anon.dispose();

  const apiB = ctxB.request;
  assert.equal((await apiB.post(BASE + '/api/publish', { data: { slug: SLUG } })).status(), 409, 'B 가 A 주소로 공개할 수 있음');
  assert.equal((await apiB.post(BASE + '/api/publish', { data: { slug: 'admin' } })).status(), 400, '금지어로 공개됨');

  // B 가 저장해도 A 의 공개 주소는 그대로 (B 의 저장은 B 자기 자리에만 간다)
  const bState = await (await apiB.get(BASE + '/api/editor/state')).json();
  const bSite = bState.site;
  const bAcademy = bState.academy;
  const bBanner = bSite.페이지[0].섹션.find((s) => s.type === '메인배너');
  assert.ok(bBanner, 'B 편집 내용에 메인배너가 없어요');
  bBanner.props.제목 = TITLE_B;
  const bRes = await apiB.post(BASE + '/api/editor/save', { data: { site: bSite, academy: bAcademy } });
  assert.equal((await bRes.json()).ok, true, 'B 저장 실패');
  // 브라우저로 A 의 공개 주소를 다시 열어 확인한다 (Node fetch 는 *.localhost 를 못 찾는 환경이 있다)
  const siteCheck = await newCtx();
  const aPage = await siteCheck.newPage();
  watch(aPage);
  await aPage.goto(SITE + '/');
  const aPub = await aPage.innerText('body');
  assert.ok(!aPub.includes('B가 바꾼 글'), 'B 의 저장이 A 의 공개 사이트에 나타남');
  assert.ok(aPub.includes(TITLE_2), 'A 공개 사이트에 A 의 최신 글이 없음');
  await siteCheck.close();
  log('11 원장 B: 로그인 없는 요청 401, A 주소 409, 금지어 400, B 저장은 A 사이트에 안 보임 OK');

  assert.deepEqual(pageErrors, [], `브라우저 오류: ${pageErrors.join(' | ')}`);
  log(`통과. 캡처 ${SHOTS}`);
} catch (e) {
  console.error('[e2e] 실패:', e.message);
  process.exitCode = 1;
} finally {
  await cleanup();
}
