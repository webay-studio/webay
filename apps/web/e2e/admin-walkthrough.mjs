// 내 학원 관리(/my/manage) 시연 (실제 브라우저 + 실제 서버, 저장소는 임시 파일 폴더)
// 흐름: 원장 A 가입 → 관리 화면 → 기본 정보·문구 바꾸기 → 큰 사진 올리기(자동으로 줄어듦) → 로고로 쓰기 → 공지 쓰기
//       → 공개하기(saebom) → saebom.localhost 에서 바뀐 이름·문구·사진·공지 확인
//       → 공개 사이트 상담 폼으로 신청 → 관리 화면 상담 목록·배지 → 읽음 표시
//       → 비밀번호 바꾸기 → 로그아웃 → 새 비밀번호로 로그인 (옛 비밀번호는 거절)
//       원장 B: 관리 화면에 A 의 공지·사진·상담이 안 보임, B 세션으로 A 의 공지·사진·상담 id 를 고치거나 지우면 거부
// 캡처: 컴퓨터(1440)·휴대폰(360) 모두 docs/screens/t120/NN-….png
// 실행: pnpm build:web 을 먼저 한 뒤  →  pnpm --filter @webay/web test:e2e:admin
// 환경변수: CHROME_PATH(기본 맥 Chrome), SHOTS_DIR(기본 저장소 docs/screens/t120)
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { chromium, request as apiRequest } from 'playwright-core';

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = path.resolve(WEB, '../..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(process.env.SHOTS_DIR) : path.join(REPO, 'docs', 'screens', 't120');
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// 모두 가짜 예시 자료
const A_ID = 'boss1234';
const B_ID = 'boss5678';
const PW = 'webay-demo-1234';
const PW_NEW = 'webay-demo-5678';
const SLUG = 'saebom';
const NAME = '새봄수학학원';
const PHONE = '02-555-0199';
const TITLE = '수학이 즐거워지는 곳, 새봄';
const NOTICE = '겨울방학 특강 접수 안내 (시연)';
const NOTICE_BODY = '12월 22일부터 중등 수학 특강을 엽니다. 자리가 한정되어 있어요.';
const PHOTO_NAME = 'e2e-big-photo.jpg';
const BIG = { width: 4000, height: 3000 };
const LIMIT = 1600; // 서버가 줄이는 긴 변 (ADMIN_API.md)
const CONSULT = { name: '김예시', phone: '010-0000-1234', grade: '중2', message: '겨울 특강 시간표가 궁금해요. (시연용 가짜 상담)' };

const log = (...a) => console.log('[e2e:admin]', ...a);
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
// 지난 캡처가 섞이지 않게 비우고 새로 찍는다
mkdirSync(SHOTS, { recursive: true });
for (const f of readdirSync(SHOTS)) if (f.endsWith('.png')) rmSync(path.join(SHOTS, f));

const PORT = await freePort();
const BASE = `http://127.0.0.1:${PORT}`;
const SITE = `http://${SLUG}.localhost:${PORT}`;
const dataDir = await mkdtemp(path.join(tmpdir(), 'webay-e2e-admin-'));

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

// 스크립트가 만드는 가짜 색 사진 (4000×3000, 색 띠)
async function makeBigPhoto() {
  const { width, height } = BIG;
  const raw = Buffer.alloc(width * height * 3);
  const colors = [[255, 183, 77], [129, 199, 132], [100, 181, 246], [240, 98, 146], [149, 117, 205]];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const c = colors[Math.floor(((x + y) / (width + height)) * colors.length)];
      const i = (y * width + x) * 3;
      raw[i] = c[0]; raw[i + 1] = c[1]; raw[i + 2] = c[2];
    }
  }
  return sharp(raw, { raw: { width, height, channels: 3 } }).jpeg({ quality: 92 }).toBuffer();
}

try {
  for (let i = 0; i < 120; i++) {
    try { if ((await fetch(`${BASE}/`)).ok) break; } catch { /* 아직 뜨는 중 */ }
    await new Promise((r) => setTimeout(r, 500));
    if (i === 119) throw new Error(`서버가 뜨지 않았어요:\n${serverLog}`);
  }
  log(`서버: ${BASE} (저장소: ${dataDir})`);

  browser = await chromium.launch({ executablePath: existsSync(CHROME) ? CHROME : undefined, headless: true });
  const PC = { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' };
  const PHONE_VIEW = { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce' };
  const pageErrors = [];
  const watch = (page) => {
    page.setDefaultTimeout(15000);
    page.on('pageerror', (e) => pageErrors.push(e.message));
    page.on('dialog', (d) => d.accept());
  };
  const open = async (opts) => {
    const ctx = await browser.newContext(opts);
    const page = await ctx.newPage();
    watch(page);
    return { ctx, page };
  };

  let shotNo = 0;
  const shot = async (page, name, opts = {}) => {
    shotNo += 1;
    const file = `${String(shotNo).padStart(2, '0')}-${name}.png`;
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(SHOTS, file), ...opts });
    return file;
  };

  const signupOrLogin = async (page, mode, id, pw) => {
    await page.goto(`${BASE}/${mode}`);
    await page.fill('input[name=id]', id);
    await page.fill('input[name=password]', pw);
    if (mode === 'signup') await page.fill('input[name=confirm]', pw);
    await page.click('button[type=submit]');
    await page.waitForURL('**/my');
  };

  const gotoManage = async (page, menu = 'profile') => {
    // 주소 끝(#)만 다르면 새로 불러오지 않으므로 한 번 비운 뒤 연다
    await page.goto('about:blank');
    await page.goto(`${BASE}/my/manage#${menu}`);
    await page.locator('.mg-main .mg-head h1').waitFor();
  };

  // 메뉴 고르기 (컴퓨터는 왼쪽 메뉴 이름, 휴대폰은 아래 탭 줄임말이 보이지만 둘 다 같은 버튼)
  const MENU = { profile: '기본 정보', texts: '문구 관리', photos: '사진 모음', notices: '공지·소식', inquiries: '상담 신청', account: '계정' };
  const pickMenu = async (page, id) => {
    await page.locator('.mg-nav button.mg-nav-item', { hasText: MENU[id] }).click();
    await page.locator('.mg-main .mg-head h1', { hasText: MENU[id] }).waitFor();
    await page.locator('.mg-main .mg-empty', { hasText: '불러오는 중' }).waitFor({ state: 'detached' });
  };
  const toast = (page, text) => page.locator('.mg-toast', { hasText: text }).waitFor();

  const apiOk = (r, what) => r.status() === 200 || assert.fail(`${what} 실패: ${r.status()}`);

  // ───────── 원장 A (컴퓨터 1440) ─────────
  const { ctx: ctxA, page: a } = await open(PC);
  await signupOrLogin(a, 'signup', A_ID, PW);
  await gotoManage(a);
  log('1 원장 A 가입 → /my/manage 열림');

  // 기본 정보: 이름·전화
  const nameInput = a.locator('.mg-field', { hasText: '학원 이름' }).locator('input');
  await nameInput.waitFor();
  await nameInput.fill(NAME);
  await a.locator('.mg-field', { hasText: '전화번호' }).locator('input').fill(PHONE);
  const profSaved = a.waitForResponse((r) => r.url().endsWith('/api/admin/profile') && r.request().method() === 'PUT');
  await a.locator('.mg-save').click();
  apiOk(await profSaved, '기본 정보 저장');
  await toast(a, '저장했어요.');
  await a.locator('.mg-pending').waitFor();
  log('2 기본 정보(이름·전화) 저장, 공개 안 된 변경 알림 OK');

  // 문구: 홈 › 메인 배너 › 큰 제목
  await pickMenu(a, 'texts');
  const titleBox = a.locator('fieldset.mg-group', { hasText: '메인 배너' }).first()
    .locator('label.mg-field', { hasText: '큰 제목' }).locator('input, textarea').first();
  await titleBox.fill(TITLE);
  const textsSaved = a.waitForResponse((r) => r.url().endsWith('/api/admin/texts') && r.request().method() === 'PUT');
  await a.locator('.mg-save', { hasText: '저장하기' }).click();
  apiOk(await textsSaved, '문구 저장');
  await toast(a, '글 1개를 저장했어요.');
  await titleBox.scrollIntoViewIfNeeded();
  await shot(a, 'pc-문구-저장');
  log('3 문구(메인 배너 큰 제목) 저장 OK');

  // 사진: 4000×3000 가짜 색 사진 올리기 → 긴 변 1600 으로 줄었는지
  await pickMenu(a, 'photos');
  const big = await makeBigPhoto();
  const upSaved = a.waitForResponse((r) => r.url().includes('/api/admin/photos?') && r.request().method() === 'POST');
  await a.locator('.mg-toolbar input[type=file][multiple]').setInputFiles({ name: PHOTO_NAME, mimeType: 'image/jpeg', buffer: big });
  const upRes = await upSaved;
  apiOk(upRes, '사진 올리기');
  const up = await upRes.json();
  const photoId = up.photo.id;
  assert.equal(up.resized, true, '큰 사진인데 줄였다는 표시(resized)가 없어요');
  const stored = await (await ctxA.request.get(BASE + up.photo.url)).body();
  const meta = await sharp(stored).metadata();
  assert.ok(Math.max(meta.width, meta.height) <= LIMIT, `사진이 안 줄었어요: ${meta.width}×${meta.height}`);
  assert.ok(stored.length < big.length, '저장된 사진이 올린 것보다 크거나 같아요');
  await toast(a, '사진 1장을 올렸어요.');
  await a.locator('.mg-photo', { hasText: photoId }).waitFor();
  log(`4 사진 올리기: ${BIG.width}×${BIG.height} (${big.length}B) → ${meta.width}×${meta.height} (${stored.length}B) 자동으로 줄어듦 OK`);

  // 올린 사진을 로고로 쓰기 (공개 사이트 맨 위 메뉴에 보이게)
  await pickMenu(a, 'profile');
  await a.locator('select[aria-label="사진 모음에서 로고 고르기"]').selectOption(photoId);
  const logoSaved = a.waitForResponse((r) => r.url().endsWith('/api/admin/profile') && r.request().method() === 'PUT');
  await a.locator('.mg-save').click();
  const logoRes = await logoSaved;
  apiOk(logoRes, '로고 저장');
  assert.equal((await logoRes.json()).profile.로고, photoId);
  await toast(a, '저장했어요.');
  await a.locator('.mg-logo-box img').evaluate((img) => img.complete || new Promise((r) => { img.onload = r; }));
  await shot(a, 'pc-기본정보');
  await pickMenu(a, 'photos');
  await a.locator('.mg-photo', { hasText: photoId }).locator('.mg-usage li').first().waitFor();
  await shot(a, 'pc-사진');
  log('5 올린 사진을 로고로 저장 → 사진 모음에 쓰인 곳 표시 OK');

  // 공지 쓰기
  await pickMenu(a, 'notices');
  await a.getByRole('button', { name: '새 공지 쓰기' }).click();
  await a.locator('.mg-field', { hasText: '제목' }).locator('input').fill(NOTICE);
  await a.locator('.mg-field', { hasText: '내용' }).locator('textarea').fill(NOTICE_BODY);
  const noticeSaved = a.waitForResponse((r) => r.url().endsWith('/api/admin/notices') && r.request().method() === 'POST');
  await a.getByRole('button', { name: '공지 올리기' }).click();
  const noticeRes = await noticeSaved;
  apiOk(noticeRes, '공지 올리기');
  const noticeId = (await noticeRes.json()).notice.id;
  await toast(a, '공지를 올렸어요.');
  await a.locator('.mg-item', { hasText: NOTICE }).waitFor();
  await shot(a, 'pc-공지');
  log('6 공지 쓰기 OK');

  // 공개하기 (saebom)
  await a.locator('.mg-publish').click();
  const dlg = a.locator('.service-modal');
  await dlg.waitFor();
  await dlg.locator('input[name=slug]').fill(SLUG);
  await dlg.getByText('쓸 수 있어요 ✔').waitFor();
  await dlg.locator('.service-submit').click();
  await dlg.getByRole('heading', { name: '홈페이지를 공개했어요' }).waitFor();
  await shot(a, 'pc-공개하기-직후');
  await a.getByRole('button', { name: '닫기' }).click();
  await a.locator('.mg-pending').waitFor({ state: 'detached' });
  await a.locator('.mg-address a', { hasText: `${SLUG}.` }).waitFor();
  log('7 공개하기(saebom) → 주황 알림 사라지고 위쪽에 공개 주소 OK');

  // 공개 사이트 확인 (로그인 안 한 손님)
  const { ctx: guestCtx, page: g } = await open(PC);
  await g.goto(SITE + '/');
  await g.getByText(TITLE).first().waitFor();
  const body = await g.innerText('body');
  assert.ok(body.includes(TITLE), '공개 사이트에 바꾼 문구가 없어요');
  assert.ok(body.includes(NAME), '공개 사이트에 바꾼 학원 이름이 없어요');
  assert.ok(body.includes(PHONE), '공개 사이트에 바꾼 전화가 없어요');
  assert.ok(body.includes(NOTICE), '공개 사이트에 공지가 없어요');
  const logoImg = g.locator(`img[src*="${photoId}"]`).first();
  await logoImg.scrollIntoViewIfNeeded();
  const natural = await logoImg.evaluate((img) => (img.complete ? img.naturalWidth : new Promise((r) => { img.onload = () => r(img.naturalWidth); img.onerror = () => r(0); })));
  assert.ok(natural > 0 && natural <= LIMIT, `공개 사이트에서 올린 사진이 안 보여요 (${natural})`);
  await g.evaluate(() => window.scrollTo(0, 0));
  await shot(g, 'pc-공개사이트-이름-문구-사진');
  await g.getByText(NOTICE).first().scrollIntoViewIfNeeded();
  await shot(g, 'pc-공개사이트-공지');
  log(`8 ${SITE}/ 에서 바뀐 이름·전화·문구·사진(로고)·공지 확인 OK`);

  // 공개 사이트 상담 폼으로 신청 ('상담·오시는길' 페이지의 상담 신청서)
  await Promise.all([g.waitForNavigation(), g.locator('a', { hasText: '상담·오시는길' }).first().click()]);
  const form = g.locator(`form[action*="/api/consult/${SLUG}"]`).first();
  await form.scrollIntoViewIfNeeded();
  const fill = async (names, v) => {
    const el = form.locator(names.map((n) => `[name="${n}"]`).join(', ')).first();
    if (!(await el.count())) return;
    if ((await el.evaluate((x) => x.tagName)) === 'SELECT') {
      const opts = await el.locator('option').allTextContents();
      await el.selectOption({ label: opts.find((o) => o.includes(v)) ?? opts.at(-1) });
    } else await el.fill(v);
  };
  await fill(['name', '이름'], CONSULT.name);
  await fill(['phone', '전화'], CONSULT.phone);
  await fill(['grade', '학년'], CONSULT.grade);
  await fill(['message', '문의'], CONSULT.message);
  await shot(g, 'pc-공개사이트-상담폼');
  await Promise.all([g.waitForNavigation(), form.locator('button[type=submit], input[type=submit], button:not([type])').first().click()]);
  await g.getByText('상담 신청이 접수됐어요').waitFor();
  await shot(g, 'pc-상담-접수됨');
  await guestCtx.close();
  log('9 공개 사이트 상담 폼으로 신청 → 접수 안내 OK');

  // 관리 화면 상담 목록: 배지 1, 새 상담 → 읽음 표시
  await gotoManage(a, 'profile');
  await a.locator('.mg-nav .mg-badge', { hasText: '1' }).waitFor();
  await pickMenu(a, 'inquiries');
  const inq = a.locator('.mg-inq', { hasText: CONSULT.name });
  await inq.locator('.mg-chip.is-new').waitFor();
  assert.ok((await inq.innerText()).includes(CONSULT.phone), '상담 목록에 연락처가 없어요');
  await shot(a, 'pc-상담-새상담');
  const inqId = (await (await ctxA.request.get(BASE + '/api/admin/inquiries')).json()).inquiries[0].id;
  await inq.getByRole('button', { name: '읽음으로 표시' }).click();
  await toast(a, '읽음으로 표시했어요.');
  await inq.locator('.mg-muted', { hasText: '읽음' }).first().waitFor();
  await a.locator('.mg-nav .mg-badge').waitFor({ state: 'detached' });
  const inqAfter = await (await ctxA.request.get(BASE + '/api/admin/inquiries')).json();
  assert.equal(inqAfter.unread, 0, '읽음 표시 후에도 안 읽은 수가 남아요');
  assert.equal(inqAfter.inquiries[0].read, true);
  await shot(a, 'pc-상담-읽음');
  log('10 관리 화면 상담 목록에 보임, 배지 1 → 읽음 표시 후 배지 사라짐 OK');

  // 계정: 비밀번호 바꾸기 → 로그아웃 → 새 비밀번호로 로그인
  await pickMenu(a, 'account');
  await a.locator('.mg-field', { hasText: '지금 비밀번호' }).locator('input').fill(PW);
  await a.locator('.mg-field', { hasText: '새 비밀번호 (8자' }).locator('input').fill(PW_NEW);
  await a.locator('.mg-field', { hasText: '한 번 더' }).locator('input').fill(PW_NEW);
  const pwSaved = a.waitForResponse((r) => r.url().endsWith('/api/admin/password'));
  await a.getByRole('button', { name: '비밀번호 바꾸기' }).click();
  apiOk(await pwSaved, '비밀번호 바꾸기');
  await toast(a, '비밀번호를 바꿨어요.');
  await shot(a, 'pc-계정-비밀번호-바꿈');
  await a.getByRole('button', { name: '로그아웃' }).click();
  await a.waitForURL('**/login');
  const anonLogin = await apiRequest.newContext({ baseURL: BASE });
  const oldTry = await anonLogin.post('/api/auth/login', { data: { id: A_ID, password: PW } });
  assert.ok(oldTry.status() >= 400, `옛 비밀번호로 로그인이 됐어요 (${oldTry.status()})`);
  await anonLogin.dispose();
  await signupOrLogin(a, 'login', A_ID, PW_NEW);
  await gotoManage(a, 'notices');
  await a.locator('.mg-item', { hasText: NOTICE }).waitFor();
  log('11 비밀번호 바꾸기 → 로그아웃 → 옛 비밀번호 거절, 새 비밀번호로 로그인 OK');

  // ───────── 원장 A (휴대폰 360) ─────────
  const { ctx: mA, page: m } = await open(PHONE_VIEW);
  await signupOrLogin(m, 'login', A_ID, PW_NEW);
  await gotoManage(m, 'profile');
  await m.locator('.mg-field', { hasText: '학원 이름' }).locator('input').waitFor();
  assert.equal(await m.locator('.mg-field', { hasText: '학원 이름' }).locator('input').inputValue(), NAME);
  await shot(m, 'm-기본정보');
  for (const [id, label] of [['texts', '문구'], ['photos', '사진'], ['notices', '공지'], ['inquiries', '상담'], ['account', '계정']]) {
    await pickMenu(m, id);
    if (id === 'photos') await m.locator('.mg-photo', { hasText: photoId }).waitFor();
    await shot(m, `m-${label}`);
  }
  // 휴대폰에서 공개하기 창 (두 번째 공개라 주소 입력 없이)
  await m.locator('.mg-publish').click();
  const mdlg = m.locator('.service-modal');
  await mdlg.locator('.service-submit').click();
  await mdlg.getByRole('heading', { name: '홈페이지를 공개했어요' }).waitFor();
  await shot(m, 'm-공개하기-직후');
  await m.getByRole('button', { name: '닫기' }).click();

  const { ctx: mGuest, page: mg } = await open(PHONE_VIEW);
  await mg.goto(SITE + '/');
  await mg.getByText(TITLE).first().waitFor();
  await shot(mg, 'm-공개사이트-이름-문구-사진');
  await mg.getByText(NOTICE).first().scrollIntoViewIfNeeded();
  await shot(mg, 'm-공개사이트-공지');
  await mGuest.close();
  await mA.close();
  log('12 휴대폰(360) 관리 화면 6개 메뉴·공개하기·공개 사이트 캡처 OK');

  // ───────── 원장 B ─────────
  const { ctx: ctxB, page: b } = await open(PC);
  await signupOrLogin(b, 'signup', B_ID, PW);
  await gotoManage(b, 'notices');
  await pickMenu(b, 'notices');
  assert.ok(!(await b.locator('.mg-main').innerText()).includes(NOTICE), 'B 화면에 A 의 공지가 보여요');
  await shot(b, 'pc-원장B-공지');
  await pickMenu(b, 'photos');
  assert.ok(!(await b.locator('.mg-main').innerText()).includes(photoId), 'B 화면에 A 의 사진이 보여요');
  await shot(b, 'pc-원장B-사진');
  await pickMenu(b, 'inquiries');
  await b.getByText('아직 들어온 상담이 없어요').waitFor();
  assert.ok(!(await b.locator('.mg-main').innerText()).includes(CONSULT.name), 'B 화면에 A 의 상담이 보여요');
  assert.equal(await b.locator('.mg-nav .mg-badge').count(), 0, 'B 에게 상담 배지가 떠요');
  await shot(b, 'pc-원장B-상담');
  const bName = await (async () => { await pickMenu(b, 'profile'); return b.locator('.mg-field', { hasText: '학원 이름' }).locator('input').inputValue(); })();
  assert.notEqual(bName, NAME, 'B 의 기본 정보에 A 가 바꾼 이름이 보여요');

  // B 세션으로 A 의 id 를 직접 고치기/지우기 → 거부
  const denied = (res, what) => assert.ok([401, 403, 404].includes(res.status()), `${what}: 거부돼야 하는데 ${res.status()}`);
  const apiB = ctxB.request;
  const enc = encodeURIComponent;
  denied(await apiB.put(`${BASE}/api/admin/notices/${enc(noticeId)}`, { data: { 제목: 'B가 바꾼 공지' } }), 'B 가 A 공지 고치기');
  denied(await apiB.delete(`${BASE}/api/admin/notices/${enc(noticeId)}`), 'B 가 A 공지 지우기');
  denied(await apiB.put(`${BASE}/api/admin/photos/${enc(photoId)}?name=x.jpg`, { data: big, headers: { 'content-type': 'image/jpeg' } }), 'B 가 A 사진 바꾸기');
  denied(await apiB.delete(`${BASE}/api/admin/photos/${enc(photoId)}`), 'B 가 A 사진 지우기');
  denied(await apiB.get(`${BASE}/api/editor/preview/images/${enc(photoId)}`), 'B 가 A 사진 열기');
  denied(await apiB.patch(`${BASE}/api/admin/inquiries/${enc(inqId)}`, { data: { read: false } }), 'B 가 A 상담 바꾸기');
  // 다른 주소에서 보낸 바꾸는 요청은 403
  assert.equal((await apiB.put(`${BASE}/api/admin/profile`, { data: { 이름: '남의 주소' }, headers: { origin: 'https://evil.example' } })).status(), 403, '다른 주소(Origin) 요청이 막히지 않음');
  // 로그인 없이는 401
  const anon = await apiRequest.newContext({ baseURL: BASE });
  for (const p of ['/api/admin/profile', '/api/admin/notices', '/api/admin/photos', '/api/admin/inquiries']) {
    assert.equal((await anon.get(p)).status(), 401, `로그인 없이 ${p} 가 열림`);
  }
  assert.equal((await anon.delete(`/api/admin/notices/${enc(noticeId)}`)).status(), 401, '로그인 없이 공지 지우기가 막히지 않음');
  await anon.dispose();

  // A 의 자료는 그대로
  const aNotices = (await (await ctxA.request.get(BASE + '/api/admin/notices')).json()).notices;
  assert.ok(aNotices.some((n) => n.id === noticeId && n.제목 === NOTICE), 'B 의 시도 뒤 A 공지가 바뀌었어요');
  assert.ok((await (await ctxA.request.get(BASE + '/api/admin/photos')).json()).photos.some((p) => p.id === photoId), 'A 사진이 사라졌어요');
  const aInq = (await (await ctxA.request.get(BASE + '/api/admin/inquiries')).json()).inquiries.find((q) => q.id === inqId);
  assert.equal(aInq?.read, true, 'A 상담의 읽음 표시가 바뀌었어요');
  const pub = await (await fetch(SITE + '/')).text();
  assert.ok(pub.includes(NOTICE) && pub.includes(NAME), 'A 공개 사이트가 바뀌었어요');
  log('13 원장 B: A 의 공지·사진·상담 안 보임, A 의 id 로 고치기/지우기 404·401·403 거부, A 자료 그대로 OK');

  // B 휴대폰 화면
  const { ctx: mB, page: mb } = await open(PHONE_VIEW);
  await signupOrLogin(mb, 'login', B_ID, PW);
  await gotoManage(mb, 'inquiries');
  await pickMenu(mb, 'inquiries');
  await mb.getByText('아직 들어온 상담이 없어요').waitFor();
  await shot(mb, 'm-원장B-상담');
  await pickMenu(mb, 'notices');
  await shot(mb, 'm-원장B-공지');
  await mB.close();

  assert.deepEqual(pageErrors, [], `브라우저 오류: ${pageErrors.join(' | ')}`);
  log(`통과. 캡처 ${shotNo}장 → ${SHOTS}`);
} catch (e) {
  console.error('[e2e:admin] 실패:', e.message);
  process.exitCode = 1;
} finally {
  await cleanup();
}
