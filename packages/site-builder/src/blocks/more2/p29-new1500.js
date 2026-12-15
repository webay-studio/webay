// T-190 추가 몫 (p29-new1500, T-210): 1,134곳 다시 계산(T-199, docs/research/academy-shape-gaps-1500.md)의 '이번에 새로 생긴 군집' 9개.
// 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/add-shapes.md, 형식은 p26·p23·p27·p25 를 본다.
// 새 모양 번호는 430~438. 조사 cluster = design-assets-1500/analysis2/variants_r0.12.json 의 kinds[영역].clusters 0부터 센 번호,
// sd = 군집 center_sd_id. 같은 모양은 없어서 covered 는 비운다.
//
// 상단메뉴 군집 → 처리 (휴대폰 접기 T-163: 첫 줄 = 로고 + 단추, 메뉴는 fold-menu 가 접는다. 컴퓨터 배치 규칙만 여기서 정한다)
//   새 모양: 19→430  14→431  34→432  36→433  55→434
// 공지소식 군집 → 처리
//   새 모양: 58→435
// 커리큘럼 군집 → 처리
//   새 모양: 30→436  51→437
// 상담폼 군집 → 처리
//   새 모양: 3→438
//
// 모양(배치·칸 수·바탕)만 참고했다. 학원 실제 사진·로고·문구는 쓰지 않는다(연한 색 칸·도형·기본 글만).
// 빈 값은 그 조각을 빼고 그린다. 모든 글은 esc() 로 감싼다. 색은 CSS 변수만 쓴다. 이름·문구에 숫자를 쓰지 않는다.
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { list, str, head } from '../parts.js';

const blank = (v) => isBlank(v) || str(v).trim() === '';
const txt = (v) => esc(str(v).trim());
const href = (h, d = '#') => esc(safeUrl(blank(h) ? d : h));
const ext = (h) => (/^https?:/i.test(str(h)) ? ' rel="noopener"' : '');
const pad = (n) => String(n).padStart(2, '0');
const toItem = (x) => (typeof x === 'string' ? { 제목: x } : x ?? {});
const items = (v, max = 12) => list(v).map(toItem).filter((x) => !blank(x.제목)).slice(0, max);

// ───────── 상단메뉴 도우미 ─────────
const menuItems = (p) => list(p.메뉴).filter((m) => m && !blank(m.글자));
const linkList = (p) => menuItems(p).map((m) => `<a href="${href(m.링크)}"${m.현재 ? ' aria-current="page"' : ''}>${txt(m.글자)}</a>`).join('');
const nav = (c, cls) => (menuItems(c.props).length ? `<nav class="m29-nav ${cls}" aria-label="주 메뉴">${linkList(c.props)}</nav>` : '');
const logo = (c) => c.atom('로고', 3, {});
const tel = (c) => (blank(c.academy?.전화) ? '' : `<a class="m29-tel" href="${esc(telHref(str(c.academy.전화).trim()))}">${txt(c.academy.전화)}</a>`);
const ctaLabel = (c) => (blank(c.props.버튼글자) ? '상담 신청' : c.props.버튼글자);
const cta = (c, cls = 'm29-cta') => `<a class="${cls}" href="${href(c.props.버튼링크 || '#consult')}">${txt(ctaLabel(c))}</a>`;
const row = (inner, cls = '') => `<div class="m29-row${cls ? ` ${cls}` : ''}">${inner}</div>`;
const headNav = (id, inner) => `<header class="sec-nav v${id} m29">${inner}</header>`;

// ───────── 공지소식 · 커리큘럼 · 상담폼 도우미 ─────────
const linkOf = (x, cls, inner) => (blank(x.링크) ? `<div class="${cls}">${inner}</div>` : `<a class="${cls}" href="${href(x.링크)}"${ext(x.링크)}>${inner}</a>`);
const moreLink = (c) => (blank(c.props.전체링크) ? '' : `<a class="m29-more" href="${href(c.props.전체링크)}"${ext(c.props.전체링크)}>전체 보기 ›</a>`);
const stepNo = (s, i) => (blank(s.단계) ? pad(i + 1) : txt(s.단계));
const stepItems = (c, max = 6) => items(c.props.항목, max);

// ═════════════════ 상단메뉴 430~434 ═════════════════
// 430 (군집 19·6곳): 로고 + 네모 글자 단추, 아래 네 칸 메뉴 카드 (휴대폰 두 칸)
const h430 = (c) => headNav(430, row(`${logo(c)}${cta(c, 'm29-cta m29-sq')}`) + nav(c, 'm29-cards4'));
// 431 (군집 14·8곳): 로고 · 메뉴 한 줄 · 알약 단추 (위아래 가는 줄)
const h431 = (c) => headNav(431, row(`${logo(c)}${cta(c, 'm29-cta m29-pill')}`, 'm29-line') + nav(c, 'm29-flat'));
// 432 (군집 34·3곳): 어두운 바탕 · 로고 · 두 칸 메뉴 목록
const h432 = (c) => headNav(432, row(`${logo(c)}${tel(c)}`) + nav(c, 'm29-dark2'));
// 433 (군집 36·3곳): 로고 · 채움 둥근 단추 · 위 색 줄이 있는 두 칸 메뉴 카드
const h433 = (c) => headNav(433, row(`${logo(c)}${cta(c, 'm29-cta m29-fill')}`) + nav(c, 'm29-cards2'));
// 434 (군집 55·2곳): 가운데 로고 · 가운데 메뉴 줄 · 알약 단추
const h434 = (c) => headNav(434, row(`${logo(c)}${cta(c, 'm29-cta m29-pill')}`, 'm29-center') + nav(c, 'm29-center-nav'));

// ═════════════════ 공지소식 435 ═════════════════
// 435 (군집 58·2곳): 왼쪽 제목 · 오른쪽 가로 넘김 카드 (대표색 칸 사진 자리)
const h435 = (c) => {
  const all = items(c.props.항목, Math.min(Number(c.props.개수) || 7, 8));
  return c.wrap(`<div class="m29-n-split"><div class="m29-n-head">${head(c)}${moreLink(c)}</div><div class="m29-n-track" tabindex="0" aria-label="공지 넘겨 보기">${all.map((x) => linkOf(x, 'm29-n-card', `<span class="m29-n-ph" aria-hidden="true"></span><b>${txt(x.제목)}</b>${blank(x.날짜) ? '' : `<time>${txt(x.날짜)}</time>`}`)).join('')}</div></div>`);
};

// ═════════════════ 커리큘럼 436~437 ═════════════════
// 436 (군집 30·3곳): 단계 번호 카드 한 줄씩 · 알약 단추
const h436 = (c) => c.wrap(`${head(c)}<ol class="m29-c-list">${stepItems(c).map((s, i) => `<li><span class="m29-c-no">${stepNo(s, i)}</span><div><h3>${txt(s.제목)}</h3>${blank(s.대상) ? '' : `<p>${txt(s.대상)}</p>`}${blank(s.글) ? '' : `<p>${txt(s.글)}</p>`}</div></li>`).join('')}</ol><a class="m29-pill" href="#consult">수강 상담 신청</a>`);
// 437 (군집 51·2곳): 왼쪽 제목 · 오른쪽 카드 (카드 첫 줄은 설명)
const h437 = (c) => c.wrap(`<div class="m29-c-split"><div class="m29-c-l">${head(c)}</div><div class="m29-c-r">${stepItems(c, 4).map((s) => `<article class="m29-c-card"><p class="m29-c-first">${txt(blank(s.글) ? s.대상 : s.글)}</p><h3>${txt(s.제목)}</h3></article>`).join('')}</div></div>`);

// ═════════════════ 상담폼 438 ═════════════════
// 438 (군집 3·5곳): 제목 · 입력칸 세로 줄 · 글자 둥근 보내기 단추
const h438 = (c) => {
  const fields = items(c.props.항목, 6).map((x, i) => `<label class="m29-field"><span>${txt(x.제목)}</span><input type="text" name="f${i + 1}" autocomplete="off"></label>`).join('');
  return c.wrap(`${head(c)}<form class="m29-form" action="${href(c.props.보낼주소)}" method="post">${fields}<button class="m29-submit" type="submit">${txt(blank(c.props.버튼글자) ? '상담 신청하기' : c.props.버튼글자)}</button></form>`);
};

// ───────── CSS ─────────
const NAV_CSS = `/* 상단메뉴 430~434 (T-210). 휴대폰은 ☰ 접기(fold)가 메뉴를 감춘다. 색은 변수만 쓴다. */
.sec-nav .m29-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 0; min-width: 0; }
.sec-nav .m29-nav { display: flex; flex-wrap: wrap; gap: 8px 18px; margin: 0; padding: 0; }
.sec-nav .m29-nav a { display: inline-flex; align-items: center; min-height: 44px; color: var(--text); font-weight: 600; text-decoration: none; overflow-wrap: anywhere; }
.sec-nav .m29-tel { color: var(--text); font-weight: 700; text-decoration: none; }
.sec-nav .m29-cta { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 16px; border: 1px solid var(--text); border-radius: var(--btn-radius, var(--radius)); color: var(--text); font-weight: 700; text-decoration: none; }
.sec-nav .m29-cta.m29-fill, .sec-nav .m29-cta.m29-pill { background: var(--text); color: var(--bg); border-radius: 999px; }
.sec-nav .m29-cta.m29-sq { border-radius: 0; }
.sec-nav .m29-cta.m29-pill { border-radius: 999px; }
.sec-nav.v430 .m29-cards4 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; width: 100%; }
.sec-nav.v430 .m29-cards4 a { justify-content: center; padding: 14px 10px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); text-align: center; }
.sec-nav.v431 .m29-line { border-bottom: 1px solid var(--line); }
.sec-nav.v431 .m29-flat { padding: 10px 0 0; }
.sec-nav.v432 { background: var(--text); color: var(--bg); }
.sec-nav.v432 .a-logo, .sec-nav.v432 .m29-nav a, .sec-nav.v432 .m29-tel, .sec-nav.v432 .m29-cta { color: var(--bg); border-color: var(--bg); }
.sec-nav.v432 .m29-dark2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 16px; width: 100%; }
.sec-nav.v432 .m29-dark2 a { border-bottom: 1px solid var(--line); }
.sec-nav.v433 .m29-cards2 { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; width: 100%; }
.sec-nav.v433 .m29-cards2 a { padding: 14px 16px; border-top: 3px solid var(--text); border-radius: var(--radius); background: var(--surface); }
.sec-nav.v434 .m29-center { flex-direction: column; text-align: center; }
.sec-nav.v434 .m29-center-nav { justify-content: center; }
@media (min-width: 721px) {
  .sec-nav.v430 .m29-cards4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .sec-nav.v432 .m29-dark2, .sec-nav.v433 .m29-cards2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-nav.v431 .m29-flat { justify-content: flex-start; }
}`;

const NOTICE_CSS = `/* 공지소식 435 (T-210): 가로 넘김 카드 + 제목 옆 칸 (사진 없으면 연한 색 칸) */
.sec-notice.v435 .m29-n-split { display: grid; gap: 20px; min-width: 0; }
.sec-notice.v435 .m29-n-head { min-width: 0; }
.sec-notice.v435 .m29-n-track { display: flex; gap: 14px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 8px; min-width: 0; }
.sec-notice.v435 .m29-n-card { flex: 0 0 min(72%, 240px); min-width: 0; scroll-snap-align: start; color: var(--text); text-decoration: none; }
.sec-notice.v435 .m29-n-ph { display: block; aspect-ratio: 4 / 3; margin-bottom: 10px; border-radius: var(--radius); background: var(--brand-soft); }
.sec-notice.v435 .m29-n-card b { display: block; overflow-wrap: anywhere; }
.sec-notice.v435 .m29-n-card time { display: block; margin-top: 4px; color: var(--text); font-size: .85rem; }
.sec-notice.v435 .m29-more { display: inline-flex; align-items: center; min-height: 44px; margin-top: 12px; color: var(--text); font-weight: 700; text-decoration: none; }
@media (min-width: 721px) {
  .sec-notice.v435 .m29-n-split { grid-template-columns: minmax(0, 1fr) minmax(0, 3fr); align-items: start; }
  .sec-notice.v435 .m29-n-card { flex-basis: 220px; }
}`;

const CURRI_CSS = `/* 커리큘럼 436~437 (T-210) */
.sec-curri.v436 .m29-c-list { display: grid; gap: 12px; margin: 0; padding: 0; list-style: none; }
.sec-curri.v436 .m29-c-list li { display: grid; grid-template-columns: minmax(0, auto) minmax(0, 1fr); gap: 16px; align-items: start; padding: 16px 18px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
.sec-curri.v436 .m29-c-no { min-width: 3em; color: var(--text); font-weight: 800; }
.sec-curri.v436 h3 { margin: 0 0 4px; color: var(--text); font-size: 1.05rem; overflow-wrap: anywhere; }
.sec-curri.v436 p { margin: 0; color: var(--text); overflow-wrap: anywhere; }
.sec-curri.v436 .m29-pill { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; margin-top: 18px; padding: 0 22px; border-radius: 999px; background: var(--text); color: var(--bg); font-weight: 700; text-decoration: none; }
.sec-curri.v437 .m29-c-split { display: grid; gap: 20px; min-width: 0; }
.sec-curri.v437 .m29-c-r { display: grid; gap: 12px; min-width: 0; }
.sec-curri.v437 .m29-c-card { min-width: 0; padding: 18px 20px; border-left: 4px solid var(--text); border-radius: var(--radius); background: var(--surface); }
.sec-curri.v437 .m29-c-first { margin: 0 0 6px; color: var(--text); font-size: .9rem; overflow-wrap: anywhere; }
.sec-curri.v437 .m29-c-card h3 { margin: 0; color: var(--text); overflow-wrap: anywhere; }
@media (min-width: 721px) {
  .sec-curri.v437 .m29-c-split { grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); align-items: start; }
  .sec-curri.v437 .m29-c-r { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}`;

const FORM_CSS = `/* 상담폼 438 (T-210): 입력칸 세로 줄 + 글자 보내기 단추 */
.sec-form.v438 .m29-form { display: grid; gap: 12px; max-width: 560px; min-width: 0; }
.sec-form.v438 .m29-field { display: grid; gap: 6px; min-width: 0; }
.sec-form.v438 .m29-field span { color: var(--text); font-weight: 700; overflow-wrap: anywhere; }
.sec-form.v438 .m29-field input { box-sizing: border-box; width: 100%; min-height: 48px; padding: 0 14px; border: 1px solid var(--text); border-radius: var(--radius); background: var(--bg); color: var(--text); font: inherit; }
.sec-form.v438 .m29-submit { justify-self: start; min-height: 48px; padding: 0 24px; border: 1px solid var(--text); border-radius: 999px; background: var(--text); color: var(--bg); font: inherit; font-weight: 700; cursor: pointer; }`;

// ───────── 등록 ─────────
const NAV_SHAPES = [
  // 조사 군집 19 (6곳): 로고 + 네모 글자 단추, 아래 네 칸 메뉴 카드
  { id: 430, name: '네 칸 메뉴 카드 + 네모 단추', 묶음: '카드 메뉴', usage: 6, source: 'shots/400e4fe91c61/p0_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 19, sd: 15987, brands: 6 }], html: h430 },
  // 조사 군집 14 (8곳): 로고 · 메뉴 한 줄 · 알약 단추, 아래 가는 줄
  { id: 431, name: '한 줄 메뉴 + 알약 단추', 묶음: '한 줄', usage: 8, source: 'shots/19a097a22ea0/p0_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 14, sd: 12816, brands: 8 }], html: h431 },
  // 조사 군집 34 (3곳): 어두운 바탕 · 로고 · 두 칸 메뉴 목록
  { id: 432, name: '어두운 바탕 두 칸 메뉴', 묶음: '어두운 바탕', usage: 3, source: 'shots/c91184d07c48/p0_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 34, sd: 15011, brands: 3 }], html: h432 },
  // 조사 군집 36 (3곳): 로고 · 채움 둥근 단추 · 위 줄 있는 두 칸 메뉴 카드
  { id: 433, name: '두 칸 메뉴 카드 + 채움 단추', 묶음: '카드 메뉴', usage: 3, source: 'shots/25986b4fc14a/p1_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 36, sd: 16171, brands: 3 }], html: h433 },
  // 조사 군집 55 (2곳): 가운데 로고 · 가운데 메뉴 줄 · 알약 단추
  { id: 434, name: '가운데 로고 + 가운데 메뉴 줄', 묶음: '가운데', usage: 2, source: 'shots/3bccae1df5a3/p0_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 55, sd: 9415, brands: 2 }], html: h434 },
];

const NOTICE_SHAPES = [
  // 조사 군집 58 (2곳): 왼쪽 제목 · 오른쪽 가로 넘김 카드 6칸
  { id: 435, name: '왼쪽 제목 + 가로 넘김 카드', 묶음: '가로 넘김', usage: 2, source: 'shots/7bf73e73dd1a/p0_s11.jpg',
    조사: [{ kind: '공지소식', cluster: 58, sd: 15381, brands: 2 }], html: h435 },
];

const CURRI_SHAPES = [
  // 조사 군집 30 (3곳): 단계 번호 카드 한 줄씩 · 알약 단추
  { id: 436, name: '단계 번호 카드 + 알약 단추', 묶음: '카드 목록', usage: 3, source: 'shots/66f7d88a5779/p0_s03.jpg',
    조사: [{ kind: '커리큘럼', cluster: 30, sd: 9759, brands: 3 }], html: h436 },
  // 조사 군집 51 (2곳): 왼쪽 제목 · 오른쪽 카드 (카드 첫 줄은 설명)
  { id: 437, name: '왼쪽 제목 + 설명 먼저 카드', 묶음: '좌우 분할', usage: 2, source: 'shots/be9962bebcf1/p1_s01.jpg',
    조사: [{ kind: '커리큘럼', cluster: 51, sd: 10556, brands: 2 }], html: h437 },
];

const FORM_SHAPES = [
  // 조사 군집 3 (5곳): 제목 · 입력칸 세로 줄 · 글자 둥근 보내기 단추
  { id: 438, name: '입력칸 세로 줄 + 글자 단추', 묶음: '입력칸', usage: 5, source: 'shots/895837ad90d9/p2_s01.jpg',
    조사: [{ kind: '상담폼', cluster: 3, sd: 18880, brands: 5 }], html: h438 },
];

export default {
  blocks: [],
  shapes: [
    { type: '상단메뉴', variants: NAV_SHAPES, css: NAV_CSS },
    { type: '공지소식', variants: NOTICE_SHAPES, css: NOTICE_CSS },
    { type: '커리큘럼', variants: CURRI_SHAPES, css: CURRI_CSS },
    { type: '상담폼', variants: FORM_SHAPES, css: FORM_CSS },
  ],
  covered: [],
};
