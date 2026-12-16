// 편집 화면 깨진 그림 확인 (실제 브라우저 + 떠 있는 개발 서버). 저장소 데이터는 건드리지 않는 시험 계정·복사본 폴더에서만 돌린다.
// 흐름(사용자마다): 가짜 로그인 → /editor/ 처음 열기 → 디자인 3개를 골라 저장 → 다시 열기 → 1440·390 캡처
// 확인: 미리보기 안 <img> 중 안 열린 것 0개, /api/editor/ 응답 4xx·5xx 0개(배경 그림 포함), 미리보기 실제 주소 기준.
// 주소는 /editor/index.html (개발 서버에서 /editor/ 는 308→/editor 404 라서 쓰지 않는다)
// 실행: BASE=http://localhost:3257 USERS=oldDraft01,newUser02 node e2e/photo-heal-check.mjs
// 환경변수: CHROME_PATH(기본 맥 Chrome), SHOTS_DIR(기본 저장소 shots/t257), DESIGNS(기본 black,burgundy,c01)
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = path.resolve(WEB, '../..');
const BASE = process.env.BASE ?? 'http://localhost:3257';
const OUT = process.env.SHOTS_DIR ? path.resolve(process.env.SHOTS_DIR) : path.join(REPO, 'shots', 't257');
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const USERS = (process.env.USERS ?? 'oldDraft01,newUser02').split(',').filter(Boolean);
const DESIGNS = (process.env.DESIGNS ?? 'black,burgundy,c01').split(',').filter(Boolean);
const WIDTHS = [1440, 390];

mkdirSync(OUT, { recursive: true });
const report = [];

// 미리보기 화면을 끝까지 훑어 지연 로딩 그림도 연 뒤, 깨진 그림과 서버 오류 응답을 센다.
async function inspect(page, fails) {
  await page.waitForSelector('iframe', { timeout: 20000 });
  await page.waitForTimeout(1500);
  const frame = await (await page.$('iframe')).contentFrame();
  await frame.waitForLoadState('load').catch(() => {});
  await frame.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1500);
  const broken = await frame.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute('src')));
  const spots = await frame.evaluate(() => [...document.querySelectorAll('.ph')].map((n) => n.textContent.trim()));
  // 깨진 사진 자리를 눌렀을 때 editor 가 같은 사진 칸으로 읽는지 (hitAt 결과의 칸 값 = 원래 주소)
  const spotHits = await page.evaluate(() => {
    const f = document.querySelector('iframe[title="내 홈페이지 화면"]');
    const doc = f?.contentDocument;
    return [...(doc?.querySelectorAll('.ph[data-src]') ?? [])].map((spot) => {
      const i = Number(spot.closest('[data-sec]')?.getAttribute('data-sec'));
      const h = window.__editor?.hitAt(spot, i);
      return { src: spot.dataset.src, kind: h?.kind ?? null, leaf: h?.leaf?.value ?? null, ok: h?.kind === 'image' && h.leaf?.value === spot.dataset.src };
    });
  });
  const serverErrors = [...fails];
  return { broken, spots, spotHits, serverErrors, images: await frame.evaluate(() => document.images.length) };
}

async function shoot(browser, cookieCtx, user, label, width, fails) {
  const page = await cookieCtx.newPage();
  await page.setViewportSize({ width, height: 900 });
  fails.length = 0;
  page.on('response', (r) => { if (r.url().includes('/api/editor/') && r.status() >= 400) fails.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  await page.goto(`${BASE}/editor/index.html`, { waitUntil: 'load' });
  const res = await inspect(page, fails);
  const file = path.join(OUT, `${user}-${label}-${width}.png`);
  await page.screenshot({ path: file });
  await page.close();
  return { user, label, width, shot: path.relative(REPO, file), ...res };
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
try {
  for (const user of USERS) {
    const ctx = await browser.newContext();
    const login = await ctx.request.get(`${BASE}/api/auth/fake-login?user=${encodeURIComponent(user)}`);
    if (!login.ok()) throw new Error(`로그인 실패 ${user} ${login.status()}`);
    const fails = [];
    // 1) 저장된 내용을 처음 열 때 (옛 초안이면 여기서 고쳐진다)
    for (const width of WIDTHS) report.push(await shoot(browser, ctx, user, 'open', width, fails));
    // 2) 디자인을 골라 저장하고 다시 연다 (예시 사진이 이 사용자 자리로 옮겨진다)
    for (const id of DESIGNS) {
      const st = await (await ctx.request.get(`${BASE}/api/editor/state`)).json();
      const applied = await (await ctx.request.post(`${BASE}/api/editor/design-apply`, { data: { id, site: st.site, academy: st.academy, 지워도됨: true } })).json();
      if (applied.error || applied.warning || !applied.site) { report.push({ user, design: id, error: applied.error ?? applied.warning ?? 'no site' }); continue; }
      const saved = await (await ctx.request.post(`${BASE}/api/editor/save`, { data: { site: applied.site, academy: applied.academy ?? st.academy } })).json();
      if (!saved.ok) { report.push({ user, design: id, error: saved.errors }); continue; }
      for (const width of WIDTHS) report.push({ ...(await shoot(browser, ctx, user, id, width, fails)), design: id });
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}

const summary = report.map((r) => (r.error ? { user: r.user, design: r.design, error: r.error } : { user: r.user, label: r.label ?? r.design, width: r.width, broken: r.broken.length, brokenSrc: r.broken, placeholders: r.spots, serverErrors: r.serverErrors, spotHits: r.spotHits, images: r.images, shot: r.shot }));
console.log(JSON.stringify(summary, null, 2));
const bad = report.filter((r) => r.error || r.broken?.length || r.serverErrors?.length || r.spotHits?.some((h) => !h.ok));
console.log(bad.length ? `NG ${bad.length}` : 'OK: 깨진 그림 0, 서버 오류 0');
process.exitCode = bad.length ? 1 : 0;
