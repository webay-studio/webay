import { esc, safeUrl, isBlank } from '../util.js';
import { paramVariant, paramClasses } from './variants.js';

/** 출처 글: 수집한 학원 사이트 중 이 영역이 있는 곳 수(total)와 이 변형을 쓴 곳 수(n) */
const srcOf = (total, n) => `수집 ${total}곳 중 ${n}곳 배치 참고`;

const asList = (v) => (Array.isArray(v) ? v : []);
const hostLabel = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return String(u); } };

/** 학원.사진 항목(문자열 또는 {그림,설명})에서 첫 그림 경로 */
function firstPhoto(v) {
  const list = Array.isArray(v) ? v : isBlank(v) ? [] : [v];
  const f = list[0];
  if (!f) return '';
  return typeof f === 'string' ? f : f.그림 ?? '';
}

// ───────── 상단 메뉴 ─────────
/** 칸 수만 다른 링크 격자 (paramVariant 의 body 로 쓴다) */
const navGrid = (c) => `<div class="nav-in">${c.atom('로고', 3, {})}${navPhone(c)}</div><nav class="grid">${navLinks(c.props)}</nav>`;
function navLinks(props) {
  return asList(props.메뉴).map((m) => `<a href="${esc(safeUrl(m.링크))}"${m.현재 ? ' aria-current="page"' : ''}>${esc(m.글자)}</a>`).join('');
}
const navPhone = (ctx) => (ctx.props.전화버튼 === false || isBlank(ctx.academy.전화) ? '' : ctx.atom('전화', 2, {}));
export const 상단메뉴 = {
  type: '상단메뉴', kind: 'section', slug: 'nav', label: '상단 메뉴', bare: true,
  inputs: {
    메뉴: { label: '메뉴 목록 [{글자, 링크}] (비우면 페이지 목록에서 자동 생성)', type: 'list' },
    전화버튼: { label: '전화 버튼 보이기', type: 'boolean', default: true },
  },
  variants: [
    { id: 1, name: '가로 막대', html: (ctx) => `<header class="sec-nav v1"><div class="nav-in">${ctx.atom('로고', 3, {})}<nav>${navLinks(ctx.props)}</nav>${navPhone(ctx)}</div></header>` },
    { id: 2, name: '로고 가운데', html: (ctx) => `<header class="sec-nav v2"><div class="nav-in">${ctx.atom('로고', 3, {})}<nav>${navLinks(ctx.props)}</nav>${navPhone(ctx)}</div></header>` },
    {
      id: 3, name: '햄버거(모바일형)',
      html: (ctx) => `<header class="sec-nav v3"><div class="nav-in">${ctx.atom('로고', 3, {})}<details class="burger"><summary aria-label="메뉴 열기"><span></span><span></span><span></span></summary><nav>${navLinks(ctx.props)}${navPhone(ctx)}</nav></details></div></header>`,
    },
    {
      id: 4, name: '5칸 카드 격자',
      html: (ctx) => `<header class="sec-nav v4"><div class="nav-in">${ctx.atom('로고', 3, {})}${navPhone(ctx)}</div><nav class="nav-five">${navLinks(ctx.props)}</nav></header>`,
      usage: 95, source: srcOf(374, 95),
    },
    {
      id: 5, name: '연한 바탕 한 줄',
      html: (ctx) => `<header class="sec-nav v5"><div class="nav-in">${ctx.atom('로고', 3, {})}<nav>${navLinks(ctx.props)}</nav>${navPhone(ctx)}</div></header>`,
      usage: 12, source: srcOf(374, 12),
    },
    {
      id: 6, name: '배경 사진 띠',
      html: (ctx) => `<header class="sec-nav v6"><div class="nav-bg ph" aria-hidden="true"></div><div class="nav-in">${ctx.atom('로고', 3, {})}<nav>${navLinks(ctx.props)}</nav>${navPhone(ctx)}</div></header>`,
      usage: 60, source: srcOf(374, 60),
    },
    {
      id: 7, name: '어두운 5칸 격자',
      html: (ctx) => `<header class="sec-nav v7"><div class="nav-in">${ctx.atom('로고', 3, {})}${navPhone(ctx)}</div><nav class="nav-five">${navLinks(ctx.props)}</nav></header>`,
      usage: 23, source: srcOf(374, 23),
    },
    {
      id: 8, name: '사진 옆 가운데',
      html: (ctx) => `<header class="sec-nav v8"><div class="nav-in">${ctx.atom('로고', 3, {})}<span class="nav-thumb ph" aria-hidden="true"></span>${navPhone(ctx)}</div><nav>${navLinks(ctx.props)}</nav></header>`,
      usage: 14, source: srcOf(374, 14),
    },
    paramVariant({ id: 9, name: '2칸 격자', body: navGrid, params: { cols: 2, card: 'plain', align: 'left', bg: 'plain' }, usage: 24, source: srcOf(374, 24) }),
    paramVariant({ id: 10, name: '3칸 격자', body: navGrid, params: { cols: 3, card: 'plain', align: 'left' }, usage: 16, source: srcOf(374, 16) }),
    paramVariant({ id: 11, name: '4칸 격자', body: navGrid, params: { cols: 4, card: 'plain', align: 'left' }, usage: 23, source: srcOf(374, 23) }),
  ],
  css: `.sec-nav { position: sticky; top: 0; z-index: 20; background: var(--bg); border-bottom: 1px solid var(--line); }
.sec-nav .nav-in { max-width: var(--width); margin: 0 auto; padding: 12px 20px; display: flex; align-items: center; gap: 24px; flex-wrap: wrap; }
.sec-nav nav { display: flex; gap: 20px; flex-wrap: wrap; flex: 1; }
.sec-nav nav a { text-decoration: none; font-weight: 600; color: var(--text); }
.sec-nav nav a:hover, .sec-nav nav a[aria-current] { color: var(--brand); }
.sec-nav.v2 .nav-in { flex-direction: column; gap: 8px; }
.sec-nav.v2 nav { justify-content: center; flex: none; }
.sec-nav.v3 .nav-in { justify-content: space-between; position: relative; }
.sec-nav.v3 details { margin-left: auto; }
.sec-nav.v3 summary { list-style: none; cursor: pointer; width: 32px; display: grid; gap: 5px; padding: 6px 0; }
.sec-nav.v3 summary::-webkit-details-marker { display: none; }
.sec-nav.v3 summary span { height: 3px; background: var(--text); border-radius: 2px; }
.sec-nav.v3 details nav { position: absolute; right: 20px; top: 100%; background: var(--bg); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 16px; flex-direction: column; min-width: 200px; }
@media (max-width: 640px) { .sec-nav.v1 nav, .sec-nav.v2 nav { order: 3; width: 100%; gap: 14px; } .sec-nav .a-phone.p2 { margin-left: auto; } }
.sec-nav nav.grid { display: grid; gap: 8px; flex: none; width: 100%; }
.sec-nav nav.grid a, .sec-nav nav.nav-five a { border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: 10px 12px; text-align: center; }
.sec-nav nav.nav-five { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; flex: none; width: 100%; }
.sec-nav.v4 .nav-in, .sec-nav.v7 .nav-in { width: 100%; justify-content: space-between; }
.sec-nav.v5 { background: var(--brand-soft); }
.sec-nav.v6 { border-bottom: 0; overflow: hidden; color: #fff; background: #1c2330; } /* 사진이 없거나 밝아도 흰 글자가 보이게 어두운 바탕 위에 사진을 흐리게 */
.sec-nav.v6 .nav-bg { position: absolute; inset: 0; opacity: .55; }
.sec-nav.v6 .nav-in { position: relative; }
.sec-nav.v6 .nav-in, .sec-nav.v6 nav a, .sec-nav.v6 .a-logo { color: #fff; }
.sec-nav.v7 { background: #1c2330; border-bottom-color: #1c2330; }
.sec-nav.v7 .nav-in, .sec-nav.v7 nav a, .sec-nav.v7 .a-logo { color: #e6eaf0; }
.sec-nav.v7 nav.nav-five a { background: transparent; border-color: rgba(255,255,255,.18); color: #fff; }
.sec-nav.v8 .nav-in { justify-content: center; }
.sec-nav.v8 .nav-thumb { width: 40px; height: 40px; border-radius: 50%; flex: none; }
.sec-nav.v8 nav { justify-content: center; flex: none; width: 100%; }
@media (max-width: 640px) { .sec-nav nav.nav-five { grid-template-columns: repeat(2, minmax(0, 1fr)); } }`,
};

// ───────── 푸터 ─────────
function snsLinks(list) {
  return asList(list).map((s) => {
    const url = typeof s === 'string' ? s : s.링크 ?? s.주소 ?? '';
    const name = typeof s === 'string' ? hostLabel(s) : s.이름 ?? hostLabel(url);
    return `<a href="${esc(safeUrl(url))}" rel="noopener">${esc(name)}</a>`;
  }).join(' · ');
}
const contactLines = (ctx) => [
  isBlank(ctx.academy.전화) ? '' : `<div>${ctx.atom('전화', 1, {})}</div>`,
  isBlank(ctx.academy.주소) ? '' : `<div>${ctx.atom('주소', 1, {})}</div>`,
  isBlank(ctx.academy.운영시간) ? '' : `<div class="hours">${esc(ctx.academy.운영시간)}</div>`,
].join('');
const ftOneLine = (ctx) => [ctx.academy.전화, ctx.academy.주소].filter((x) => !isBlank(x)).map(esc).join(' · ');
export const 푸터 = {
  type: '푸터', kind: 'section', slug: 'footer', label: '푸터', bare: true,
  inputs: {
    저작권: { label: '저작권 글', type: 'text', default: '© {학원.이름}. All rights reserved.' },
    SNS: { label: 'SNS 주소 목록', type: 'list', default: '{학원.SNS}' },
  },
  variants: [
    {
      id: 1, name: '한 줄',
      html: (ctx) => `<footer class="sec-footer v1"><div class="ft-in"><span>${ctx.atom('로고', 1, {})}</span><span class="ft-contact">${[ctx.academy.전화, ctx.academy.주소].filter((x) => !isBlank(x)).map(esc).join(' · ')}</span><small>${esc(ctx.props.저작권)}</small></div></footer>`,
    },
    {
      id: 2, name: '3칸',
      html: (ctx) => `<footer class="sec-footer v2"><div class="ft-in"><div class="col">${ctx.atom('로고', 3, {})}<p class="sns">${snsLinks(ctx.props.SNS)}</p></div><div class="col">${contactLines(ctx)}</div><div class="col"><small>${esc(ctx.props.저작권)}</small></div></div></footer>`,
    },
    {
      id: 3, name: '큰 연락처',
      html: (ctx) => `<footer class="sec-footer v3"><div class="ft-in">${ctx.atom('로고', 3, {})}<div class="big">${isBlank(ctx.academy.전화) ? '' : ctx.atom('전화', 3, {})}</div>${isBlank(ctx.academy.주소) ? '' : `<div>${ctx.atom('주소', 2, {})}</div>`}<p class="sns">${snsLinks(ctx.props.SNS)}</p><small>${esc(ctx.props.저작권)}</small></div></footer>`,
    },
    {
      id: 4, name: '흰 바탕 가운데',
      html: (ctx) => `<footer class="sec-footer v4"><div class="ft-in">${ctx.atom('로고', 1, {})}<p class="ft-line">${ftOneLine(ctx)}</p><p class="sns">${snsLinks(ctx.props.SNS)}</p><small>${esc(ctx.props.저작권)}</small></div></footer>`,
      usage: 121, source: srcOf(389, 121),
    },
    paramVariant({
      id: 5, name: '4칸 흰 바탕',
      body: (c) => `<div class="ft-grid grid"><div>${c.atom('로고', 1, {})}</div><div>${contactLines(c)}</div><div><p class="sns">${snsLinks(c.props.SNS)}</p></div><div><small>${esc(c.props.저작권)}</small></div></div>`,
      params: { cols: 4, card: 'plain', align: 'left', bg: 'plain' }, usage: 6, source: srcOf(389, 6),
    }),
    paramVariant({
      id: 6, name: '2칸 어두운 바탕',
      body: (c) => `<div class="ft-grid grid"><div>${c.atom('로고', 1, {})}${contactLines(c)}</div><div><p class="sns">${snsLinks(c.props.SNS)}</p><small>${esc(c.props.저작권)}</small></div></div>`,
      params: { cols: 2, card: 'plain', align: 'left' }, usage: 8, source: srcOf(389, 8),
    }),
    {
      id: 7, name: '중간 바탕 세로',
      html: (ctx) => `<footer class="sec-footer v7"><div class="ft-in">${ctx.atom('로고', 1, {})}${contactLines(ctx)}<p class="sns">${snsLinks(ctx.props.SNS)}</p><small>${esc(ctx.props.저작권)}</small></div></footer>`,
      usage: 19, source: srcOf(389, 19),
    },
    {
      id: 8, name: '연한 바탕 두 줄',
      html: (ctx) => `<footer class="sec-footer v8"><div class="ft-in"><div class="ft-top">${ctx.atom('로고', 1, {})}<div class="ft-right">${contactLines(ctx)}</div></div><div class="ft-bottom"><p class="sns">${snsLinks(ctx.props.SNS)}</p><small>${esc(ctx.props.저작권)}</small></div></div></footer>`,
      usage: 11, source: srcOf(389, 11),
    },
    {
      id: 9, name: '배경 사진 한 줄',
      html: (ctx) => `<footer class="sec-footer v9"><div class="ft-photo ph" aria-hidden="true"></div><div class="ft-in">${ctx.atom('로고', 1, {})}<span class="ft-contact">${ftOneLine(ctx)}</span><small>${esc(ctx.props.저작권)}</small></div></footer>`,
      usage: 8, source: srcOf(389, 8),
    },
    {
      id: 10, name: '카드형',
      html: (ctx) => `<footer class="sec-footer v10"><div class="ft-in"><div class="ft-card">${ctx.atom('로고', 1, {})}${contactLines(ctx)}<p class="sns">${snsLinks(ctx.props.SNS)}</p><small>${esc(ctx.props.저작권)}</small></div></div></footer>`,
      usage: 3, source: srcOf(389, 3),
    },
  ],
  css: `.sec-footer { background: #1c2330; color: #cfd5df; padding: 32px 20px; font-size: .92rem; }
.sec-footer .ft-in { max-width: var(--width); margin: 0 auto; }
.sec-footer a { color: #fff; }
.sec-footer .a-logo { color: #fff; }
.sec-footer.v1 .ft-in { display: flex; flex-wrap: wrap; gap: 8px 24px; align-items: center; justify-content: space-between; }
.sec-footer.v2 .ft-in { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
.sec-footer.v3 .ft-in { text-align: center; display: grid; gap: 14px; justify-items: center; }
.sec-footer.v3 .a-phone.p3 { color: #fff; }
.sec-footer .sns { margin: .5em 0 0; }
@media (max-width: 700px) { .sec-footer.v2 .ft-in { grid-template-columns: 1fr; } }
.sec-footer.v4 { background: var(--surface); color: var(--muted); border-top: 1px solid var(--line); text-align: center; }
.sec-footer.v4 a, .sec-footer.v4 .a-logo { color: var(--text); }
.sec-footer.v4 .ft-in { display: grid; justify-items: center; gap: 10px; }
.sec-footer.v4 .ft-line { margin: 0; }
.sec-footer.v5 { background: var(--surface); color: var(--muted); border-top: 1px solid var(--line); }
.sec-footer.v5 a, .sec-footer.v5 .a-logo { color: var(--text); }
.sec-footer .ft-grid { display: grid; gap: 24px; }
.sec-footer.v7 { background: #3a4558; }
/* 6번 어두운 바탕: 남회색 고정값 대신 공통 어두움 톤(--dark-bg, 다크 영역과 같은 색) */
.sec-footer.v6 { background: var(--dark-bg); }
.sec-footer.v7 .ft-in { display: grid; gap: 8px; justify-items: start; }
.sec-footer.v8 { background: var(--brand-soft); color: var(--text); }
.sec-footer.v8 a, .sec-footer.v8 .a-logo { color: var(--text); }
.sec-footer.v8 .ft-top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px; }
.sec-footer.v8 .ft-bottom { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--line); }
.sec-footer.v9 { position: relative; overflow: hidden; }
.sec-footer.v9 .ft-photo { position: absolute; inset: 0; opacity: .3; }
.sec-footer.v9 .ft-in { position: relative; display: flex; flex-wrap: wrap; gap: 8px 24px; align-items: center; justify-content: space-between; }
.sec-footer.v10 .ft-card { display: grid; gap: 10px; background: var(--surface); color: var(--text); border-radius: var(--radius); box-shadow: var(--shadow); padding: 22px 26px; }
.sec-footer.v10 .ft-card a, .sec-footer.v10 .ft-card .a-logo { color: var(--text); }
.sec-footer.v10 .ft-card a { color: var(--brand); }`,
};

// ───────── 메인 배너 ─────────
const bannerTexts = (ctx, big) => `${ctx.atom('제목', 1, { 글: ctx.props.제목 })}${isBlank(ctx.props.본문) ? '' : ctx.atom('본문', 1, { 글: ctx.props.본문 })}${isBlank(ctx.props.버튼글자) ? '' : ctx.atom('버튼', big ? 1 : 1, { 글자: ctx.props.버튼글자, 링크: ctx.props.버튼링크 })}`;
const heroBgStyle = (img) => (img ? ` style="background-image:linear-gradient(rgba(0,0,0,.62),rgba(0,0,0,.62)),url('${esc(safeUrl(img))}')"` : '');
const heroTiles = (ctx, n) => asList(ctx.academy.특징).slice(0, n).map((f) => {
  const t = typeof f === 'string' ? { 제목: f } : f;
  return `<div class="hero-tile"><strong>${esc(t.제목 ?? '')}</strong>${isBlank(t.글) ? '' : `<span>${esc(t.글)}</span>`}</div>`;
}).join('');
export const 메인배너 = {
  type: '메인배너', kind: 'section', slug: 'hero', label: '메인 배너',
  inputs: {
    제목: { label: '큰 제목', type: 'text', default: '{학원.이름}' },
    본문: { label: '소개 글', type: 'longtext', default: '{학원.소개}' },
    버튼글자: { label: '버튼 글자(비우면 버튼 없음)', type: 'text', default: '상담 신청' },
    버튼링크: { label: '버튼 이동할 곳', type: 'link', default: '#consult' },
    사진: { label: '배너 사진', type: 'image', default: '{학원.사진}' },
  },
  variants: [
    {
      id: 1, name: '큰 사진 배경',
      html: (ctx) => {
        const img = firstPhoto(ctx.props.사진);
        const bg = img ? ` style="background-image:linear-gradient(rgba(0,0,0,.62),rgba(0,0,0,.62)),url('${esc(safeUrl(img))}')"` : '';
        return ctx.wrap(`<div class="hero-copy">${bannerTexts(ctx, true)}</div>`, `${img ? 'has-img' : ''}`, bg);
      },
    },
    {
      id: 2, name: '글+사진 두 칸',
      html: (ctx) => ctx.wrap(`<div class="hero-copy">${bannerTexts(ctx)}</div><div class="hero-pic">${ctx.atom('사진', 2, { 그림: firstPhoto(ctx.props.사진), 설명: ctx.props.제목 })}</div>`),
    },
    { id: 3, name: '글만(색 배경)', html: (ctx) => ctx.wrap(`<div class="hero-copy">${bannerTexts(ctx)}</div>`) },
    {
      id: 4, name: '사진 위 · 글 아래',
      html: (ctx) => ctx.wrap(`<div class="hero-pic-top">${ctx.atom('사진', 2, { 그림: firstPhoto(ctx.props.사진), 설명: ctx.props.제목 })}</div><div class="hero-copy">${bannerTexts(ctx)}</div>`),
      usage: 8, source: srcOf(300, 8),
    },
    paramVariant({
      id: 5, name: '사진 옆 가운데 두 칸',
      body: (c) => `<div class="hero-grid grid"><div class="hero-copy">${bannerTexts(c)}</div><div class="hero-pic">${c.atom('사진', 2, { 그림: firstPhoto(c.props.사진), 설명: c.props.제목 })}</div></div>`,
      params: { cols: 2, photo: 'side', align: 'center', bg: 'plain' }, usage: 9, source: srcOf(300, 9),
    }),
    {
      id: 6, name: '흰 글 세로 막대',
      html: (ctx) => ctx.wrap(`<div class="hero-copy hero-bar">${bannerTexts(ctx)}</div>`),
      usage: 13, source: srcOf(300, 13),
    },
    {
      id: 7, name: '배경 사진 + 바로가기 5칸',
      html: (ctx) => {
        const tiles = heroTiles(ctx, 5);
        return ctx.wrap(`<div class="hero-copy">${bannerTexts(ctx, true)}</div>${tiles ? `<div class="hero-grid hero-tiles">${tiles}</div>` : ''}`, '', heroBgStyle(firstPhoto(ctx.props.사진)));
      },
      usage: 131, source: srcOf(300, 131),
    },
    {
      id: 8, name: '배경 사진 + 흰 상자',
      html: (ctx) => ctx.wrap(`<div class="hero-box">${bannerTexts(ctx)}</div>`, '', heroBgStyle(firstPhoto(ctx.props.사진))),
      usage: 21, source: srcOf(300, 21),
    },
    paramVariant({
      id: 9, name: '배경 사진 + 4칸 항목',
      body: (c) => `<span class="hero-bgph ph" aria-hidden="true"></span><div class="hero-copy">${bannerTexts(c)}</div><div class="hero-grid hero-tiles grid">${heroTiles(c, 4)}</div>`,
      params: { cols: 4, card: 'plain', align: 'left' }, usage: 25, source: srcOf(300, 25),
    }),
    paramVariant({
      id: 10, name: '배경 사진 + 3칸 항목',
      body: (c) => `<span class="hero-bgph ph" aria-hidden="true"></span><div class="hero-copy">${bannerTexts(c)}</div><div class="hero-grid hero-tiles grid">${heroTiles(c, 3)}</div>`,
      params: { cols: 3, card: 'plain', align: 'left' }, usage: 19, source: srcOf(300, 19),
    }),
  ],
  css: `.sec-hero .hero-copy .a-text { font-size: 1.15rem; max-width: 40em; }
.sec-hero.v1 { min-height: 420px; display: flex; align-items: center; background: var(--brand) center/cover; color: #fff; }
.sec-hero.v1 .a-title, .sec-hero.v1 .a-text { color: #fff; }
.sec-hero.v1 .a-btn.fill { background: #fff; color: var(--brand); border-color: #fff; }
.sec-hero.v1 .sec-inner { width: 100%; }
.sec-hero.v2 .sec-inner { display: grid; grid-template-columns: 1.1fr 1fr; gap: 40px; align-items: center; }
.sec-hero.v3 { background: var(--brand); color: #fff; text-align: center; }
.sec-hero.v3 .a-title, .sec-hero.v3 .a-text { color: #fff; margin-left: auto; margin-right: auto; }
.sec-hero.v3 .a-btn.fill { background: #fff; color: var(--brand); border-color: #fff; }
@media (max-width: 760px) { .sec-hero.v2 .sec-inner { grid-template-columns: 1fr; } .sec-hero.v1 { min-height: 320px; } }
.sec-hero .hero-grid { display: grid; gap: 32px; align-items: center; }
.sec-hero .hero-tiles { margin-top: 28px; gap: 16px; }
.sec-hero .hero-tile { padding: 12px 14px; border-top: 2px solid var(--brand); }
.sec-hero .hero-tile strong { display: block; }
.sec-hero .hero-tile span { color: var(--muted); font-size: .92rem; }
.sec-hero .hero-bgph { position: absolute; inset: 0; opacity: .3; pointer-events: none; }
/* 글·버튼 묶음과 바로가기 칸은 배경 장식 위에 올린다 */
.sec-hero .hero-copy, .sec-hero .hero-tiles { position: relative; z-index: 1; }
.sec-hero.v4 .hero-pic-top { margin-bottom: 28px; }
.sec-hero.v4 .hero-pic-top .ph { height: 260px; border-radius: var(--radius); }
.sec-hero.v4 .hero-pic-top img { display: block; width: 100%; max-height: 360px; object-fit: cover; border-radius: var(--radius); }
.sec-hero.v4 .hero-copy { text-align: center; margin: 0 auto; }
.sec-hero.v6 { background: var(--surface); color: var(--text); border-bottom: 1px solid var(--line); padding-top: 56px; padding-bottom: 56px; }
.sec-hero.v6 .a-title, .sec-hero.v6 .a-text { color: var(--text); }
.sec-hero.v6 .hero-bar { border-left: 6px solid var(--brand); padding-left: 22px; }
.sec-hero.v7 { background: var(--brand) center/cover; color: #fff; min-height: 380px; display: flex; align-items: center; }
.sec-hero.v7 .sec-inner { width: 100%; }
.sec-hero.v7 .a-title, .sec-hero.v7 .a-text, .sec-hero.v7 .hero-tile { color: #fff; }
.sec-hero.v7 .a-btn.fill { background: #fff; color: var(--brand); border-color: #fff; }
.sec-hero.v7 .hero-tiles { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); }
.sec-hero.v7 .hero-tile { border-top-color: #fff; }
@media (max-width: 760px) { .sec-hero.v7 .hero-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.sec-hero.v8 { background: var(--brand) center/cover; background-size: cover; min-height: 380px; display: flex; align-items: center; }
.sec-hero.v8 .hero-box { background: var(--surface); color: var(--text); max-width: 560px; margin: 0 auto; padding: 36px 40px; border-radius: var(--radius); box-shadow: var(--shadow); text-align: center; }
.sec-hero.v8 .hero-box .a-title, .sec-hero.v8 .hero-box .a-text { color: var(--text); margin-left: auto; margin-right: auto; }
@media (max-width: 560px) { .sec-hero.v8 .hero-box { padding: 28px 18px; } .sec-hero.v8 .hero-box .a-title { font-size: clamp(25px, 7.2vw, 34px); word-break: keep-all; overflow-wrap: normal; } }
.sec-hero.v9, .sec-hero.v10 { position: relative; overflow: hidden; }
.sec-hero.v9 .sec-inner, .sec-hero.v10 .sec-inner { position: relative; }`,
};

// ───────── 상담 신청(버튼형) ─────────
const consultButtons = (ctx) => {
  const kakao = ctx.academy.카카오채널;
  return `${isBlank(ctx.academy.전화) ? '' : ctx.atom('전화', 2, {})}${isBlank(kakao) ? '' : ` <a class="a-btn line kakao" href="${esc(safeUrl(kakao))}" rel="noopener">카카오톡 상담</a>`}`;
};
const consultTiles = (ctx, n) => {
  const kakao = ctx.academy.카카오채널;
  return [['전화', ctx.academy.전화], ['카카오톡', isBlank(kakao) ? '' : '채널로 문의'], ['오시는 길', ctx.academy.주소], ['운영 시간', ctx.academy.운영시간]]
    .filter(([, v]) => !isBlank(v)).slice(0, n)
    .map(([k, v]) => `<div class="cs-tile"><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('');
};
export const 상담신청 = {
  type: '상담신청', kind: 'section', slug: 'consult', label: '상담 신청(버튼형)',
  inputs: {
    제목: { label: '제목', type: 'text', default: '상담 신청' },
    글: { label: '안내 글', type: 'longtext', default: '궁금한 점은 전화나 카카오톡으로 편하게 문의하세요.' },
  },
  variants: [
    { id: 1, name: '띠 배너', html: (ctx) => ctx.wrap(`<div class="cs-copy"><strong>${esc(ctx.props.제목)}</strong><span>${esc(ctx.props.글)}</span></div><div class="cs-btns">${consultButtons(ctx)}</div>`, '', '', 'consult') },
    { id: 2, name: '떠 있는 버튼', html: (ctx) => `<aside class="sec-consult v2" id="consult"><div class="cs-btns">${consultButtons(ctx)}</div></aside>` },
    { id: 3, name: '카드', html: (ctx) => ctx.wrap(`<div class="cs-card">${ctx.atom('제목', 2, { 글: ctx.props.제목 })}${ctx.atom('본문', 1, { 글: ctx.props.글 })}<div class="cs-btns">${consultButtons(ctx)}</div></div>`, '', '', 'consult') },
    {
      id: 4, name: '사진 옆 한 줄',
      html: (ctx) => ctx.wrap(`<div class="tc"><div class="ph cs-photo" aria-hidden="true"></div><div class="cs-copy"><strong>${esc(ctx.props.제목)}</strong><span>${esc(ctx.props.글)}</span><div class="cs-btns">${consultButtons(ctx)}</div></div></div>`, paramClasses({ photo: 'side', card: 'plain', align: 'left' }), '', 'consult'),
      usage: 47, source: srcOf(186, 47),
    },
    {
      id: 5, name: '흰 바탕 한 줄',
      html: (ctx) => ctx.wrap(`<div class="cs-copy"><strong>${esc(ctx.props.제목)}</strong><span>${esc(ctx.props.글)}</span></div><div class="cs-btns">${consultButtons(ctx)}</div>`, '', '', 'consult'),
      usage: 42, source: srcOf(186, 42),
    },
    {
      id: 6, name: '사진 위 연한 바탕',
      html: (ctx) => ctx.wrap(`<div class="ph cs-top" aria-hidden="true"></div><div class="cs-copy"><strong>${esc(ctx.props.제목)}</strong><span>${esc(ctx.props.글)}</span></div><div class="cs-btns">${consultButtons(ctx)}</div>`, '', '', 'consult'),
      usage: 11, source: srcOf(186, 11),
    },
    {
      id: 7, name: '가운데 정렬',
      html: (ctx) => ctx.wrap(`<div class="cs-copy"><strong>${esc(ctx.props.제목)}</strong><span>${esc(ctx.props.글)}</span></div><div class="cs-btns">${consultButtons(ctx)}</div>`, paramClasses({ align: 'center', card: 'plain' }), '', 'consult'),
      usage: 13, source: srcOf(186, 13),
    },
    {
      id: 8, name: '어두운 바탕 한 줄',
      html: (ctx) => ctx.wrap(`<div class="cs-copy"><strong>${esc(ctx.props.제목)}</strong><span>${esc(ctx.props.글)}</span></div><div class="cs-btns">${consultButtons(ctx)}</div>`, '', '', 'consult'),
      usage: 9, source: srcOf(186, 9),
    },
    {
      id: 9, name: '4칸 정보 격자',
      html: (ctx) => ctx.wrap(`<div class="cs-copy"><strong>${esc(ctx.props.제목)}</strong></div><div class="cs-grid grid">${consultTiles(ctx, 4)}</div><div class="cs-btns">${consultButtons(ctx)}</div>`, paramClasses({ cols: 4, card: 'plain', align: 'left' }), '', 'consult'),
      usage: 7, source: srcOf(186, 7),
    },
    {
      id: 10, name: '3칸 카드',
      html: (ctx) => ctx.wrap(`<div class="cs-copy"><strong>${esc(ctx.props.제목)}</strong></div><div class="cs-grid grid">${consultTiles(ctx, 3)}</div><div class="cs-btns">${consultButtons(ctx)}</div>`, paramClasses({ cols: 3, card: 'card', align: 'left' }), '', 'consult'),
      usage: 4, source: srcOf(186, 4),
    },
  ],
  css: `@media (max-width: 760px) { .sec-consult.v9 .cs-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; } }
.sec-consult.v1 { background: var(--brand-soft); padding-top: 28px; padding-bottom: 28px; }
.sec-consult.v1 .sec-inner { display: flex; flex-wrap: wrap; gap: 16px 32px; align-items: center; justify-content: space-between; }
.sec-consult.v1 .cs-copy strong { display: block; font-size: 1.3rem; }
.sec-consult .cs-btns { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.sec-consult.v2 { position: fixed; right: 16px; bottom: 16px; z-index: 30; padding: 0; }
.sec-consult.v2 .cs-btns { flex-direction: column; align-items: stretch; text-align: center; }
.sec-consult.v2 .a-btn { box-shadow: 0 4px 14px rgba(0,0,0,.25); background-clip: padding-box; }
.sec-consult.v2 .a-btn.line { background: #fff; }
.sec-consult.v3 .cs-card { max-width: 640px; margin: 0 auto; text-align: center; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 36px 28px; }
.sec-consult.v3 .cs-btns { justify-content: center; }
.sec-consult:is(.v4, .v5, .v6, .v7, .v8, .v9, .v10) .cs-copy { display: grid; gap: 4px; }
.sec-consult:is(.v4, .v5, .v6, .v7, .v8, .v9, .v10) .cs-copy strong { font-size: 1.2rem; }
.sec-consult:is(.v4, .v5, .v6, .v7, .v8, .v9, .v10) .cs-btns { margin-top: 10px; }
.sec-consult.v4 .tc { align-items: center; gap: 20px; }
.sec-consult.v4 .cs-copy { flex: 1; }
.sec-consult.v5 { border-block: 1px solid var(--line); padding-block: 22px; }
.sec-consult.v5 .sec-inner, .sec-consult.v8 .sec-inner { display: flex; flex-wrap: wrap; gap: 14px 32px; align-items: center; justify-content: space-between; }
.sec-consult.v5 .cs-btns { margin-top: 0; }
.sec-consult.v6 { background: var(--brand-soft); }
.sec-consult.v6 .cs-top { height: 140px; border-radius: var(--radius); margin-bottom: 16px; }
.sec-consult.v7 .cs-copy { justify-items: center; }
.sec-consult.v7 .cs-btns { justify-content: center; }
.sec-consult.v8 { background: #1c2330; color: #cfd5df; padding-block: 28px; }
.sec-consult.v8 .cs-copy strong { color: #fff; }
.sec-consult.v8:not(.tone-white, .tone-cream, .tone-brand, .dark) .a-btn.line { color: #fff; border-color: rgba(255,255,255,.7); } /* 어두운 띠 위 테두리 버튼 글자 */
.sec-consult.v8 .cs-btns { margin-top: 0; }
.sec-consult.v9 .cs-grid, .sec-consult.v10 .cs-grid { display: grid; gap: 14px; margin-top: 14px; }
.sec-consult .cs-tile { padding: 14px 16px; background: var(--surface); border-top: 2px solid var(--brand); }
.sec-consult .cs-tile b { display: block; margin-bottom: 4px; }
.sec-consult .cs-tile span { color: var(--muted); }
.sec-consult.v9 .cs-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.sec-consult.v10 .cs-tile { border: 1px solid var(--line); border-top: 2px solid var(--brand); border-radius: var(--radius); box-shadow: var(--shadow); }`,
};

// ───────── 공지·소식 ─────────
const noticeItems = (props) => {
  const list = asList(props.항목).map((n) => (typeof n === 'string' ? { 제목: n } : n));
  list.sort((a, b) => Number(!!b.고정) - Number(!!a.고정)); // 고정 공지 먼저 (나머지 순서 유지)
  return list.slice(0, Number(props.개수) || 5);
};
const noticeLink = (n, inner) => (isBlank(n.링크) ? inner : `<a href="${esc(safeUrl(n.링크))}">${inner}</a>`);
const rollKeyframes = (n) => {
  const step = 100 / n;
  const frames = Array.from({ length: n }, (_, i) => `${(i * step).toFixed(2)}%,${((i + 1) * step - step * 0.12).toFixed(2)}%{transform:translateY(${-i * 100}%)}`).join('');
  return `@keyframes roll${n}{${frames}}`;
};
// 공지 변형 4~10 에서 함께 쓰는 조각 (기존 변형 1~3은 그대로 둔다)
const noticeTag = (n) => (n.고정 ? '<span class="pin-tag">고정</span>' : '');
const noticeTitle = (n) => `<span class="nt-title">${esc(n.제목)}</span>`;
const noticeRow = (n) => `<li${n.고정 ? ' class="pin"' : ''}>${noticeLink(n, `${noticeTag(n)}${noticeTitle(n)}`)}<time>${esc(n.날짜 ?? '')}</time></li>`;
const noticeCard = (n, photo = false) => `<article class="nt-card">${noticeLink(n, `${photo ? '<div class="ph"></div>' : ''}<time>${esc(n.날짜 ?? '')}</time><h4>${esc(n.제목)}</h4>${isBlank(n.글) ? '' : `<p>${esc(n.글)}</p>`}`)}</article>`;
const noticeHead = (ctx) => `<div class="sec-head">${ctx.atom('제목', 2, { 글: ctx.props.제목 })}</div>`;
export const 공지소식 = {
  type: '공지소식', kind: 'section', slug: 'notice', label: '공지·소식',
  inputs: {
    제목: { label: '제목', type: 'text', default: '공지·소식' },
    항목: { label: '공지 목록 [{날짜, 제목, 글, 링크, 고정}]', type: 'list', default: '{학원.공지}' },
    개수: { label: '보여줄 개수', type: 'number', default: 5 },
  },
  emptyWhen: (props) => asList(props.항목).length === 0,
  emptyReason: '공지가 하나도 없습니다 (학원.json의 "공지"가 비어 있음)',
  variants: [
    {
      id: 1, name: '목록',
      html: (ctx) => ctx.wrap(`<div class="sec-head">${ctx.atom('제목', 2, { 글: ctx.props.제목 })}</div><ul class="nt-list">${noticeItems(ctx.props).map((n) => `<li${n.고정 ? ' class="pin"' : ''}>${noticeLink(n, `${n.고정 ? '<span class="pin-tag">고정</span>' : ''}<span class="nt-title">${esc(n.제목)}</span>`)}<time>${esc(n.날짜 ?? '')}</time></li>`).join('')}</ul>`),
    },
    {
      id: 2, name: '카드 3개',
      html: (ctx) => ctx.wrap(`<div class="sec-head">${ctx.atom('제목', 2, { 글: ctx.props.제목 })}</div><div class="nt-cards">${noticeItems(ctx.props).slice(0, 3).map((n) => `<article class="nt-card">${noticeLink(n, `<time>${esc(n.날짜 ?? '')}</time><h4>${esc(n.제목)}</h4>${isBlank(n.글) ? '' : `<p>${esc(n.글)}</p>`}`)}</article>`).join('')}</div>`),
    },
    {
      id: 3, name: '한 줄 롤링',
      html: (ctx) => {
        const items = noticeItems(ctx.props);
        const n = items.length;
        return ctx.wrap(`<div class="nt-roll"><strong>${esc(ctx.props.제목)}</strong><div class="roll-win"><style>${rollKeyframes(n)}</style><ul style="animation:roll${n} ${n * 3}s infinite">${items.map((it) => `<li>${noticeLink(it, esc(it.제목))}<time>${esc(it.날짜 ?? '')}</time></li>`).join('')}</ul></div></div>`);
      },
    },
    paramVariant({ id: 4, name: '3칸 글 카드', body: (c) => `${noticeHead(c)}<div class="nt-cards">${noticeItems(c.props).slice(0, 3).map((n) => noticeCard(n)).join('')}</div>`, params: { cols: 3, card: 'plain' }, usage: 31, source: srcOf(197, 31) }),
    paramVariant({ id: 5, name: '가운데 목록', body: (c) => `${noticeHead(c)}<ul class="nt-list">${noticeItems(c.props).map(noticeRow).join('')}</ul>`, params: { align: 'center' }, usage: 17, source: srcOf(197, 17) }),
    {
      id: 6, name: '사진 3칸 카드', usage: 10, source: srcOf(197, 10),
      html: (ctx) => ctx.wrap(`${noticeHead(ctx)}<div class="nt-cards">${noticeItems(ctx.props).slice(0, 3).map((n) => noticeCard(n, true)).join('')}</div>`),
    },
    paramVariant({ id: 7, name: '2칸 목록', body: (c) => `${noticeHead(c)}<ul class="nt-list nt-grid">${noticeItems(c.props).map(noticeRow).join('')}</ul>`, params: { cols: 2 }, usage: 14, source: srcOf(197, 14) }),
    {
      id: 8, name: '사진 옆 한 줄', usage: 13, source: srcOf(197, 13),
      html: (ctx) => ctx.wrap(`${noticeHead(ctx)}<ul class="nt-list nt-thumbs">${noticeItems(ctx.props).map((n) => `<li${n.고정 ? ' class="pin"' : ''}>${noticeLink(n, `<div class="ph"></div>${noticeTag(n)}${noticeTitle(n)}`)}<time>${esc(n.날짜 ?? '')}</time></li>`).join('')}</ul>`),
    },
    {
      id: 9, name: '사진 위 한 줄', usage: 7, source: srcOf(197, 7),
      html: (ctx) => ctx.wrap(`${noticeHead(ctx)}<div class="nt-row">${noticeItems(ctx.props).slice(0, 4).map((n) => `<div class="nt-pt">${noticeLink(n, `<div class="ph"></div>${noticeTitle(n)}<time>${esc(n.날짜 ?? '')}</time>`)}</div>`).join('')}</div>`),
    },
    {
      id: 10, name: '5칸 제목 격자', usage: 6, source: srcOf(197, 6),
      html: (ctx) => ctx.wrap(`${noticeHead(ctx)}<div class="nt-five">${noticeItems(ctx.props).slice(0, 5).map((n) => `<div class="nt-tile">${noticeLink(n, `<time>${esc(n.날짜 ?? '')}</time>${noticeTag(n)}${noticeTitle(n)}`)}</div>`).join('')}</div>`),
    },
  ],
  css: `.sec-notice .pin-tag { display: inline-block; vertical-align: middle; }
@media (max-width: 760px) { .sec-notice .gn-t { white-space: normal !important; overflow: visible !important; } }
.sec-notice .nt-list { list-style: none; margin: 0; padding: 0; border-top: 2px solid var(--text); }
.sec-notice .nt-list li { display: flex; justify-content: space-between; gap: 16px; padding: 14px 4px; border-bottom: 1px solid var(--line); }
.sec-notice .nt-list a, .sec-notice .nt-card a { text-decoration: none; display: contents; }
.sec-notice time { color: var(--muted); font-size: .88rem; white-space: nowrap; }
.sec-notice .pin-tag { background: var(--brand); color: var(--brand-contrast); font-size: .75rem; padding: 2px 8px; border-radius: 99px; margin-right: 8px; }
.sec-notice .nt-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
.sec-notice .nt-card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 22px; }
.sec-notice .nt-card a { display: block; }
.sec-notice .nt-card h4 { margin: .4em 0; font-size: 1.1rem; }
.sec-notice .nt-card p { margin: 0; color: var(--muted); }
.sec-notice .nt-roll { display: flex; align-items: center; gap: 16px; background: var(--brand-soft); border-radius: var(--radius); padding: 10px 18px; }
.sec-notice .roll-win { height: 1.7em; overflow: hidden; flex: 1; }
.sec-notice .roll-win ul { list-style: none; margin: 0; padding: 0; }
.sec-notice .roll-win li { height: 1.7em; line-height: 1.7em; display: flex; justify-content: space-between; gap: 12px; white-space: nowrap; overflow: hidden; }
@media (max-width: 760px) { .sec-notice .nt-cards { grid-template-columns: 1fr; } }
.sec-notice.pv-align-center .nt-list li { justify-content: center; gap: 14px; }
.sec-notice .nt-grid { display: grid; column-gap: 32px; }
.sec-notice .ph { aspect-ratio: 4 / 3; background: var(--brand-soft); border-radius: var(--radius); margin-bottom: 12px; }
.sec-notice .nt-thumbs li { justify-content: flex-start; align-items: center; gap: 16px; }
.sec-notice .nt-thumbs .ph { width: 96px; flex: none; margin: 0; }
.sec-notice .nt-thumbs .nt-title { flex: 1; }
.sec-notice .nt-row { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 20px; }
.sec-notice .nt-pt time { display: block; margin-top: 8px; }
.sec-notice .nt-pt a, .sec-notice .nt-tile a { display: contents; text-decoration: none; }
.sec-notice .nt-five { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 14px; }
.sec-notice .nt-tile { border-top: 2px solid var(--brand); padding-top: 12px; }
.sec-notice .nt-tile time { display: block; margin-bottom: 4px; }
@media (max-width: 760px) { .sec-notice .nt-five { grid-template-columns: repeat(2, minmax(0, 1fr)); } .sec-notice .nt-row { grid-auto-flow: row; grid-auto-columns: auto; } }`,
};

export const SECTIONS = [상단메뉴, 푸터, 메인배너, 상담신청, 공지소식];
