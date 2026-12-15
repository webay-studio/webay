// T-190 3단계(1,125곳 조사 '새 모양 필요' 군집) 묶음 (p26-menu-footer-result). 이 파일은 이 몫 작업자만 고친다.
// 맡은 영역: 상단메뉴 10·푸터 7·합격실적 9 (docs/research/academy-shape-gaps-1000.md '새 모양 필요 목록', T-196).
// 새 모양 번호는 401~421. 조사 sd = 1000곳 군집 center_sd_id (군집 번호 cluster = analysis2/variants_r0.12.json 의 kinds[영역].clusters 순서).
//
// 상단메뉴 군집 → 처리 (휴대폰 접기 T-163: 첫 줄 = 로고 + ☰, 메뉴는 fold-menu 로 접힘. 컴퓨터 배치 규칙만 여기서 정한다)
//   새 모양: 12→401  11→402  16→403  18→404  29→405  31→406  42→407  47→408  54→409
//   기존 모양 연결(covered): 53→메인배너#12 (T-207)
// 푸터 군집 → 처리
//   새 모양: 11→410  19→411  22→412  26→413  31→414
//   기존 모양 연결(covered): 21→상담폼#101 · 33→지도#108 (T-207)
// 합격실적 군집 → 처리
//   새 모양: 26→415  38→416  39→417  40→418  42→419  43→420  45→421
//   기존 모양 연결(covered): 41→비교표#1 · 44→합격실적#16 (T-207)
//
// 모양(배치·칸 수·띠 자리)만 참고했다. 학원 실제 로고·사진·문구·학생 이름은 쓰지 않는다.
// 내용은 props·학원 정보에서 오고, 빈 값이면 그 조각을 뺀다. 글은 esc() 로 감싼다.
import { esc, safeUrl, telHref } from '../../util.js';

const list = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (v == null ? '' : String(v));
const blank = (v) => str(v).trim() === '';
const txt = (v) => esc(str(v).trim());
const href = (h, d = '#') => esc(safeUrl(blank(h) ? d : h));
const firstLine = (s) => str(s).split(/\r?\n/)[0].trim();

// ───────── 상단메뉴 도우미 ─────────
const menuItems = (p) => list(p.메뉴).filter((m) => m && !blank(m.글자));
const linkList = (p, cls = '') => menuItems(p).map((m) => `<a href="${href(m.링크)}"${m.현재 ? ' aria-current="page"' : ''}${cls ? ` class="${cls}"` : ''}>${esc(m.글자)}</a>`).join('');
/** 메뉴 nav (메뉴가 없으면 빈 값) */
const nav = (c, cls, linkCls = '') => (menuItems(c.props).length ? `<nav class="m26-nav ${cls}" aria-label="주 메뉴">${linkList(c.props, linkCls)}</nav>` : '');
const logo = (c) => c.atom('로고', 3, {});
const tel = (c, cls = 'm26-tel') => (blank(c.academy.전화) ? '' : `<a class="${cls}" href="${esc(telHref(str(c.academy.전화).trim()))}">${txt(c.academy.전화)}</a>`);
const ctaLabel = (c) => c.props.버튼글자 ?? '상담 신청';
const cta = (c, cls = 'm26-cta') => (blank(ctaLabel(c)) ? '' : `<a class="${cls}" href="${href(c.props.버튼링크 || '#consult')}">${txt(ctaLabel(c))}</a>`);
const find = () => '<a class="m26-find" href="#curriculum"><span>어떤 수업을 찾으세요?</span></a>';
const head = (id, inner) => `<header class="sec-nav v${id} m26">${inner}</header>`;
const row = (inner, cls = '') => `<div class="m26-row${cls ? ` ${cls}` : ''}">${inner}</div>`;
/** 햄버거 서랍 (메뉴를 감싼 서랍 → 휴대폰에서는 fold.js 가 새 ☰ 가 연다) */
const burger = (c) => (menuItems(c.props).length ? `<details class="nx-burger m26-burger"><summary aria-label="전체 메뉴 열기"><i></i><i></i><i></i></summary><nav class="nx-drawer" aria-label="전체 메뉴">${linkList(c.props)}</nav></details>` : '');

// ───────── 푸터 도우미 ─────────
const LBL = { 이름: '학원', 주소: '주소', 전화: '전화', 운영시간: '운영 시간' };
/** [이름, 글] 쌍 (빈 값은 뺀다) */
const infoPairs = (c, keys) => keys.map((k) => [LBL[k] ?? k, str(c.academy[k]).trim()]).filter(([, v]) => v).map(([k, v]) => [k, txt(v)]);
const kakaoPair = (c) => (blank(c.academy.카카오채널) ? null : ['카카오', `<a href="${esc(safeUrl(c.academy.카카오채널))}" rel="noopener">카카오 상담</a>`]);
const telPair = (c) => (blank(c.academy.전화) ? null : ['전화', `<a href="${esc(telHref(str(c.academy.전화).trim()))}">전화 상담</a>`]);
const cardRow = (pairs, cls) => (pairs.length ? `<dl class="${cls}">${pairs.map(([k, v]) => `<div class="q6f-card"><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>` : '');
const copy = (c) => (blank(c.props.저작권) ? '' : `<p class="q6f-copy">${txt(c.props.저작권)}</p>`);
const ftWrap = (c, id, extra, inner) => `<footer class="sec-footer v${id} q6f${extra ? ` ${extra}` : ''}"><div class="q6f-in">${inner}${copy(c)}</div></footer>`;
const bigCard = (v, label) => (blank(v) ? '' : `<div class="q6f-big"><b>${txt(v)}</b><span>${esc(label)}</span></div>`);

// ───────── 합격실적 도우미 ─────────
const rowsOf = (c) => list(c.props.항목).map((r) => (typeof r === 'string' ? { 제목: r } : r ?? {})).filter((r) => !blank(r.제목) || !blank(r.숫자));
const picsOf = (c) => list(c.academy?.사진).map((p) => (typeof p === 'string' ? p : p?.그림 ?? '')).filter((p) => !blank(p));
const picOf = (c, r, i) => (!blank(r.사진) ? str(r.사진) : (picsOf(c)[i % Math.max(1, picsOf(c).length)] ?? ''));
/** 사진이 없으면 연한 색면으로 그린다 (학원 사진·학생 사진은 쓰지 않는 자리) */
const pic = (c, r, i, cls = 'q6r-pic') => { const src = picOf(c, r, i); return blank(src) ? `<div class="${cls} q6r-ph" aria-hidden="true"></div>` : `<img class="${cls}" src="${esc(safeUrl(src))}" alt="" loading="lazy">`; };
const label = (r) => txt(blank(r.제목) ? r.숫자 : r.제목);
const tt = (r) => `<h4>${label(r)}</h4>`;
const numEl = (r) => (blank(r.숫자) ? '' : `<strong class="q6r-num">${txt(r.숫자)}</strong>`);
const sub = (r) => (blank(r.글) ? '' : `<p>${txt(r.글)}</p>`);
const yr = (r) => (blank(r.연도) ? '' : `<span class="q6r-badge">${txt(r.연도)}</span>`);
const rHead = (c) => {
  const parts = [blank(c.props.라벨) ? '' : `<p class="q6r-label">${txt(c.props.라벨)}</p>`, blank(c.props.제목) ? '' : c.atom('제목', 2, { 글: c.props.제목 }), blank(c.props.소개) ? '' : c.atom('본문', 1, { 글: c.props.소개 })];
  return `<div class="sec-head q6r-hc">${parts.join('')}</div>`;
};
const CHECK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
const SECTION = (c, inner) => c.wrap(`${rHead(c)}${inner}`, 'q6r');

// ───────── 상단메뉴 모양 (401~409) ─────────
const MENU = [
  // 조사 군집 12 (9곳): 짧은 밝은 띠, 로고·전화 한 줄, 아래 메뉴가 카드처럼 한 줄
  { id: 401, name: '짧은 띠 + 메뉴 카드 줄', 묶음: '카드 메뉴', usage: 9, source: 'shots/28d37b080e04/p0_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 12, sd: 10812, brands: 9 }],
    html: (c) => head(401, row(`${logo(c)}${tel(c)}`) + nav(c, 'm26-cards', 'm26-card')) },
  // 조사 군집 11 (10곳): 로고 · 검색칸 · 상담 단추 한 줄, 아래 메뉴 줄
  { id: 402, name: '로고 + 검색칸 + 상담 단추', 묶음: '검색 줄', usage: 10, source: 'shots/a3aa0d593eb5/p0_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 11, sd: 14969, brands: 10 }],
    html: (c) => head(402, row(`${logo(c)}${find()}${cta(c)}`) + nav(c, 'm26-flat')) },
  // 조사 군집 16 (7곳): 로고·전화 줄 위, 가운데 메뉴 줄 아래(밑줄로 현재 메뉴)
  { id: 403, name: '두 단: 위 로고 · 아래 메뉴', 묶음: '두 단', usage: 7, source: 'shots/d4bcb41ca2fa/p0_s01.jpg',
    조사: [{ kind: '상단메뉴', cluster: 16, sd: 12415, brands: 7 }],
    html: (c) => head(403, row(`${logo(c)}${tel(c)}`, 'm26-two') + nav(c, 'm26-flat m26-under')) },
  // 조사 군집 18 (7곳): 색 바탕에 가운데 로고, 그 아래 가운데 메뉴
  { id: 404, name: '색 바탕 가운데 로고 + 메뉴', 묶음: '색 바탕', usage: 7, source: 'shots/2e67cf71625a/p1_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 18, sd: 18299, brands: 7 }],
    html: (c) => head(404, `<div class="m26-center">${logo(c)}</div>${nav(c, 'm26-flat')}`) },
  // 조사 군집 29 (3곳): 로고 옆에 두 칸 메뉴 카드
  { id: 405, name: '로고 옆 두 칸 메뉴 카드', 묶음: '카드 메뉴', usage: 3, source: 'shots/63e41d55ba2c/p0_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 29, sd: 13639, brands: 3 }],
    html: (c) => head(405, row(`${logo(c)}${nav(c, 'm26-grid2')}`)) },
  // 조사 군집 31 (3곳): 검색칸 · 사각 상담 단추 · 햄버거 서랍
  { id: 406, name: '검색칸 + 사각 단추 + 햄버거', 묶음: '햄버거', usage: 3, source: 'shots2/de5567e0142e/pg407_n00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 31, sd: 11679, brands: 3 }],
    html: (c) => head(406, row(`${logo(c)}<div class="m26-right">${find()}${cta(c, 'm26-cta m26-sq')}${burger(c)}</div>`)) },
  // 조사 군집 42 (2곳): 드롭다운 표시 메뉴 + 알약 상담 단추
  { id: 407, name: '드롭다운 메뉴 + 알약 단추', 묶음: '드롭다운', usage: 2, source: 'shots/b521b0bb379d/p1_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 42, sd: 16445, brands: 2 }],
    html: (c) => head(407, row(`${logo(c)}${nav(c, 'm26-dd')}${cta(c, 'm26-cta m26-pill')}`)) },
  // 조사 군집 47 (2곳): 로고·글자 단추 한 줄, 아래 탭 줄(현재 탭에 밑줄)
  { id: 408, name: '로고 + 글자 단추 + 아래 탭 줄', 묶음: '탭', usage: 2, source: 'shots/a320fed152aa/p1_s01.jpg',
    조사: [{ kind: '상단메뉴', cluster: 47, sd: 11753, brands: 2 }],
    html: (c) => head(408, row(`${logo(c)}${cta(c, 'm26-cta m26-text')}`) + nav(c, 'm26-tabs')) },
  // 조사 군집 54 (2곳): 로고 아래 여섯 칸 메뉴 띠
  { id: 409, name: '여섯 칸 메뉴 띠', 묶음: '띠', usage: 2, source: 'shots/7f9a5826a84f/p1_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 54, sd: 12330, brands: 2 }],
    html: (c) => head(409, row(`${logo(c)}${tel(c)}`) + nav(c, 'm26-six')) },
];

// ───────── 푸터 모양 (410~414) ─────────
const FOOT = [
  // 조사 군집 11 (6곳): 접는 학원 정보 + 전화·카카오 줄
  { id: 410, name: '접는 학원 정보 + 상담 줄', 묶음: '접는 정보', usage: 6, source: 'shots2/5d130941f020/pg774_n03.jpg',
    조사: [{ kind: '푸터', cluster: 11, sd: 13914, brands: 6 }],
    html: (c) => {
      const pairs = infoPairs(c, ['주소', '전화', '운영시간']);
      const acc = pairs.length ? `<details class="q6f-acc" open><summary>학원 정보</summary><ul>${pairs.map(([k, v]) => `<li><b>${esc(k)}</b><span>${v}</span></li>`).join('')}</ul></details>` : '';
      const links = [telPair(c), kakaoPair(c)].filter(Boolean).map(([, v]) => v);
      return ftWrap(c, 410, '', `${logo1(c)}${acc}${links.length ? `<nav class="q6f-icons" aria-label="상담">${links.join('')}</nav>` : ''}`);
    } },
  // 조사 군집 19 (3곳): 왼쪽 로고, 오른쪽 정보 카드 세 칸 (좌우 나눔)
  { id: 411, name: '좌우 나눔 + 정보 카드 세 칸', 묶음: '좌우 나눔', usage: 3, source: 'shots/a517336070ec/p0_s01.jpg',
    조사: [{ kind: '푸터', cluster: 19, sd: 15290, brands: 3 }],
    html: (c) => ftWrap(c, 411, '', `<div class="q6f-split"><div class="q6f-left">${logo1(c)}</div>${cardRow(infoPairs(c, ['주소', '전화', '운영시간']), 'q6f-cards q6f-c3')}</div>`) },
  // 조사 군집 22 (3곳): 어두운 바탕 네 칸 정보 카드
  { id: 412, name: '어두운 바탕 네 칸 정보', 묶음: '어두운 바탕', usage: 3, source: 'shots/ce18eec1bcb8/p0_s12.jpg',
    조사: [{ kind: '푸터', cluster: 22, sd: 12202, brands: 3 }],
    html: (c) => ftWrap(c, 412, 'q6f-dark', `${logo1(c)}${cardRow(infoPairs(c, ['이름', '주소', '전화', '운영시간']), 'q6f-cards q6f-c4')}`) },
  // 조사 군집 26 (2곳): 어두운 바탕 다섯 칸 한 줄
  { id: 413, name: '어두운 바탕 다섯 칸 한 줄', 묶음: '어두운 바탕', usage: 2, source: 'shots/12d2869ab7d7/p0_s05.jpg',
    조사: [{ kind: '푸터', cluster: 26, sd: 11532, brands: 2 }],
    html: (c) => {
      const pairs = [...infoPairs(c, ['이름', '주소', '전화', '운영시간']), kakaoPair(c)].filter(Boolean);
      return ftWrap(c, 413, 'q6f-dark', cardRow(pairs, 'q6f-cards q6f-c5'));
    } },
  // 조사 군집 31 (2곳): 큰 글자 두 칸 + 카카오 알약
  { id: 414, name: '큰 글자 두 칸 + 카카오 알약', 묶음: '카드', usage: 2, source: 'shots/d62dca7e6436/p0_s07.jpg',
    조사: [{ kind: '푸터', cluster: 31, sd: 10731, brands: 2 }],
    html: (c) => {
      const kakao = kakaoPair(c);
      const chip = kakao ? `<p class="q6f-chip">${kakao[1]}</p>` : '';
      return ftWrap(c, 414, '', `${logo1(c)}<div class="q6f-two">${bigCard(c.academy.전화, '상담 전화')}${bigCard(firstLine(c.academy.운영시간), '운영 시간')}</div>${chip}`);
    } },
];
/** 푸터 로고 (빈 로고면 atom 이 알아서 글자로 그린다) */
function logo1(c) { return `<div class="q6f-logo">${c.atom('로고', 1, {})}</div>`; }

// ───────── 합격실적 모양 (415~421) ─────────
const RESULT = [
  // 조사 군집 26 (3곳): 두 칸 좌우 카드 (사진 왼쪽, 설명 오른쪽)
  { id: 415, name: '사진 + 설명 좌우 두 카드', 묶음: '머리 좌우', usage: 3, source: 'shots/4db1babfb439/p1_s08.jpg',
    조사: [{ kind: '합격실적', cluster: 26, sd: 14385, brands: 3 }],
    html: (c) => SECTION(c, `<div class="q6r-grid2">${rowsOf(c).map((r, i) => `<article class="q6r-split">${pic(c, r, i)}<div>${tt(r)}${sub(r)}${yr(r)}</div></article>`).join('')}</div>`) },
  // 조사 군집 38 (2곳): 세 칸 카드 여섯 개, 숫자 크게 + 설명
  { id: 416, name: '세 칸 카드 + 큰 숫자', 묶음: '카드 격자', usage: 2, source: 'shots/3cbec203f885/p1_s02.jpg',
    조사: [{ kind: '합격실적', cluster: 38, sd: 9622, brands: 2 }],
    html: (c) => SECTION(c, `<div class="q6r-cards3">${rowsOf(c).map((r) => `<article class="q6r-card">${numEl(r)}${tt(r)}${sub(r)}</article>`).join('')}</div>`) },
  // 조사 군집 39 (2곳): 어두운 바탕 한 줄 목록
  { id: 417, name: '어두운 바탕 줄 목록', 묶음: '어두운 바탕', usage: 2, source: 'shots/163ff0da34c5/p2_s12.jpg',
    조사: [{ kind: '합격실적', cluster: 39, sd: 10313, brands: 2 }],
    html: (c) => SECTION(c, `<ul class="q6r-dark">${rowsOf(c).map((r) => `<li><span class="q6r-li-t">${label(r)}</span>${blank(r.글) ? '' : `<small>${txt(r.글)}</small>`}${yr(r)}</li>`).join('')}</ul>`) },
  // 조사 군집 40 (2곳): 세 칸 설명 카드 + 체크 아이콘
  { id: 418, name: '세 칸 설명 카드 + 체크 표시', 묶음: '카드 격자', usage: 2, source: 'shots/dddf587aa6d2/p0_s25.jpg',
    조사: [{ kind: '합격실적', cluster: 40, sd: 10494, brands: 2 }],
    html: (c) => SECTION(c, `<div class="q6r-cards3">${rowsOf(c).map((r) => `<article class="q6r-card"><span class="q6r-ic">${CHECK}</span>${tt(r)}${sub(r)}${numEl(r)}</article>`).join('')}</div>`) },
  // 조사 군집 42 (2곳): 두 칸 카드, 제목 옆 연도 배지
  { id: 419, name: '두 칸 카드 + 연도 배지', 묶음: '카드 격자', usage: 2, source: 'shots/178eda60d4f1/p0_s07.jpg',
    조사: [{ kind: '합격실적', cluster: 42, sd: 10953, brands: 2 }],
    html: (c) => SECTION(c, `<div class="q6r-cards2">${rowsOf(c).map((r) => `<article class="q6r-card"><div class="q6r-top">${tt(r)}${yr(r)}</div>${numEl(r)}${sub(r)}</article>`).join('')}</div>`) },
  // 조사 군집 43 (2곳): 한 줄씩 작은 사진 + 글 (좌우 나눔)
  { id: 420, name: '작은 사진 + 글 한 줄씩', 묶음: '좌우 나눔', usage: 2, source: 'shots/31ff6c7d1f49/p0_s03.jpg',
    조사: [{ kind: '합격실적', cluster: 43, sd: 12285, brands: 2 }],
    html: (c) => SECTION(c, `<div class="q6r-rows">${rowsOf(c).map((r, i) => `<article class="q6r-line">${pic(c, r, i, 'q6r-pic-s')}<div>${tt(r)}${numEl(r)}${sub(r)}</div></article>`).join('')}</div>`) },
  // 조사 군집 45 (2곳): 사진 카드 격자 + 숫자
  { id: 421, name: '사진 카드 격자 + 숫자', 묶음: '사진 강조', usage: 2, source: 'shots/b30bd97de358/p0_s07.jpg',
    조사: [{ kind: '합격실적', cluster: 45, sd: 16973, brands: 2 }],
    html: (c) => SECTION(c, `<div class="q6r-pgrid">${rowsOf(c).map((r, i) => `<article class="q6r-pc">${pic(c, r, i)}${numEl(r)}${tt(r)}</article>`).join('')}</div>`) },
];

// ───────── CSS ─────────
const MENU_CSS = `/* 상단메뉴 401~409 (T-196 p26). 휴대폰 접기·☰ 는 fold.js 가 맡고, 여기서는 컴퓨터 폭(721px 이상) 배치만 정한다. */
.sec-nav.m26 { background: var(--bg); color: var(--text); border-bottom: 1px solid var(--line); }
.sec-nav.m26 .m26-row { max-width: var(--width); margin: 0 auto; padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 68px; box-sizing: border-box; }
.sec-nav.m26 .a-logo { font-weight: 700; font-size: 1.3rem; color: var(--text); }
.sec-nav.m26 .a-logo img { max-height: 44px; width: auto; }
.sec-nav.m26 .m26-tel { color: var(--text); font-weight: 700; text-decoration: none; white-space: nowrap; }
.sec-nav.m26 .m26-find { display: flex; align-items: center; min-width: 0; flex: 0 1 280px; padding: 9px 16px; border: 1px solid var(--line); border-radius: 999px; color: var(--text); text-decoration: none; background: var(--surface); }
.sec-nav.m26 .m26-find span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-nav.m26 .m26-cta { display: inline-flex; align-items: center; padding: 10px 18px; background: var(--brand); color: var(--brand-contrast); border-radius: var(--radius); font-weight: 600; text-decoration: none; white-space: nowrap; }
.sec-nav.m26 .m26-nav a { color: var(--text); text-decoration: none; }
.sec-nav.m26 .m26-right { display: flex; align-items: center; gap: 12px; min-width: 0; }
.sec-nav.m26 .m26-burger summary i { display: block; width: 22px; height: 2px; margin: 4px auto; background: var(--text); }
.sec-nav.m26 .m26-burger summary { list-style: none; cursor: pointer; padding: 6px; }
.sec-nav.m26 .m26-burger summary::-webkit-details-marker { display: none; }
@media (max-width: 720px) { .sec-nav.m26 .m26-tel, .sec-nav.m26 .m26-find { display: none; } }
@media (min-width: 721px) {
  .sec-nav.v401 .m26-cards { display: flex; gap: 10px; justify-content: center; max-width: var(--width); margin: 0 auto; padding: 0 20px 18px; }
  .sec-nav.v401 .m26-card { flex: 1 1 0; text-align: center; padding: 14px 8px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); font-weight: 600; }
  .sec-nav.v402 .m26-flat, .sec-nav.v403 .m26-flat { display: flex; justify-content: center; flex-wrap: wrap; gap: 6px 28px; padding: 0 20px 14px; font-weight: 600; }
  .sec-nav.v403 .m26-two { padding-bottom: 6px; }
  .sec-nav.v403 .m26-under a[aria-current] { border-bottom: 2px solid var(--brand); padding-bottom: 4px; }
  .sec-nav.v404 { background: var(--brand-soft); }
  .sec-nav.v404 .m26-center { text-align: center; padding: 22px 20px 6px; }
  .sec-nav.v404 .m26-center .a-logo { font-size: 1.6rem; }
  .sec-nav.v404 .m26-flat { display: flex; justify-content: center; flex-wrap: wrap; gap: 6px 28px; padding: 6px 20px 18px; font-weight: 600; }
  .sec-nav.v405 .m26-grid2 { display: grid; grid-template-columns: repeat(2, minmax(120px, 200px)); gap: 8px; }
  .sec-nav.v405 .m26-grid2 a { padding: 10px 14px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); font-weight: 600; text-align: center; }
  .sec-nav.v406 .m26-sq { border-radius: 2px; }
  .sec-nav.v406 .nx-burger { position: relative; }
  .sec-nav.v406 .nx-drawer { position: absolute; right: 0; top: 100%; z-index: 5; min-width: 200px; display: flex; flex-direction: column; gap: 6px; padding: 12px; background: var(--bg); border: 1px solid var(--line); border-radius: var(--radius); }
  .sec-nav.v406 .nx-drawer a { color: var(--text); text-decoration: none; }
  .sec-nav.v407 .m26-dd { display: flex; gap: 22px; font-weight: 600; }
  .sec-nav.v407 .m26-dd a::after { content: " \\25BE"; font-size: .75em; }
  .sec-nav.v407 .m26-pill { border-radius: 999px; }
  .sec-nav.v408 .m26-text { background: transparent; color: var(--text); border: 1px solid var(--line); }
  .sec-nav.v408 .m26-tabs { display: flex; max-width: var(--width); margin: 0 auto; padding: 0 20px; border-top: 1px solid var(--line); }
  .sec-nav.v408 .m26-tabs a { padding: 14px 18px; border-bottom: 3px solid transparent; font-weight: 600; }
  .sec-nav.v408 .m26-tabs a[aria-current] { border-color: var(--brand); font-weight: 700; }
  .sec-nav.v409 .m26-six { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); background: var(--brand-soft); padding: 0; }
  .sec-nav.v409 .m26-six a { padding: 14px 8px; text-align: center; font-weight: 600; border-right: 1px solid var(--line); }
}
@media (max-width: 720px) {
  .sec-nav.m26 .m26-row { padding: 12px 16px; }
  .sec-nav.v404 .m26-center { padding: 16px 16px 4px; }
}`;

const FOOT_CSS = `/* 푸터 410~414 (T-196 p26) */
.sec-footer.q6f { padding: clamp(36px, 5vw, 56px) 20px clamp(24px, 3vw, 36px); background: var(--bg); color: var(--text); font-size: .9rem; line-height: 1.7; border-top: 1px solid var(--line); }
.sec-footer.q6f .q6f-in { max-width: var(--width); margin: 0 auto; }
.sec-footer.q6f a { color: var(--text); }
.sec-footer.q6f p, .sec-footer.q6f ul, .sec-footer.q6f dl, .sec-footer.q6f dd { margin: 0; }
.sec-footer.q6f .q6f-logo { margin-bottom: 16px; }
.sec-footer.q6f .a-logo { font-weight: 700; color: var(--text); }
.sec-footer.q6f .a-logo img { max-height: 40px; width: auto; }
.sec-footer.q6f .q6f-copy { margin-top: 18px; font-size: .8rem; }
.sec-footer.q6f .q6f-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.sec-footer.q6f .q6f-card { padding: 14px; border: 1px solid var(--line); border-radius: var(--radius); word-break: keep-all; }
.sec-footer.q6f .q6f-card dt { font-weight: 700; margin-bottom: 4px; }
.sec-footer.q6f.q6f-dark { background: var(--text); color: var(--bg); border-top: 0; }
.sec-footer.q6f.q6f-dark a, .sec-footer.q6f.q6f-dark .a-logo { color: var(--bg); }
.sec-footer.q6f.q6f-dark .q6f-card { border-color: var(--line); }
.sec-footer.q6f.q6f-dark .q6f-copy { opacity: 1; }
.sec-footer.q6f .q6f-split { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; align-items: start; }
.sec-footer.q6f .q6f-acc summary { cursor: pointer; font-weight: 700; padding: 8px 0; }
.sec-footer.q6f .q6f-acc ul { list-style: none; padding: 0 0 12px; display: grid; gap: 6px; }
.sec-footer.q6f .q6f-acc li { display: flex; gap: 12px; }
.sec-footer.q6f .q6f-acc li b { min-width: 72px; }
.sec-footer.q6f .q6f-icons { display: flex; gap: 16px; flex-wrap: wrap; margin-top: 12px; font-weight: 600; }
.sec-footer.q6f .q6f-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.sec-footer.q6f .q6f-big { padding: 16px; border: 1px solid var(--line); border-radius: var(--radius); }
.sec-footer.q6f .q6f-big b { display: block; font-size: 1.2rem; word-break: keep-all; }
.sec-footer.q6f .q6f-big span { font-size: .8rem; }
.sec-footer.q6f .q6f-chip { display: inline-block; margin-top: 14px; padding: 8px 14px; border: 1px solid var(--line); border-radius: 999px; }
@media (min-width: 721px) {
  .sec-footer.q6f .q6f-split { grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 32px; }
  .sec-footer.q6f .q6f-c3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .sec-footer.q6f .q6f-c4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .sec-footer.q6f .q6f-c5 { grid-template-columns: repeat(5, minmax(0, 1fr)); }
}`;

const RESULT_CSS = `/* 합격실적 415~421 (T-196 p26). 사진이 없으면 연한 색면으로 그린다. */
.sec-results.v415 .q6r-grid2, .sec-results.v420 .q6r-rows, .sec-results.v416 .q6r-cards3, .sec-results.v418 .q6r-cards3, .sec-results.v419 .q6r-cards2, .sec-results.v421 .q6r-pgrid { display: grid; gap: 14px; }
.sec-results.v415 .q6r-grid2, .sec-results.v416 .q6r-cards3, .sec-results.v418 .q6r-cards3 { grid-template-columns: minmax(0, 1fr); }
.sec-results.v419 .q6r-cards2 { grid-template-columns: minmax(0, 1fr); }
.sec-results.v421 .q6r-pgrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.sec-results.v415 .q6r-split { display: grid; grid-template-columns: minmax(0, 40%) minmax(0, 1fr); gap: 14px; align-items: center; padding: 16px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
.sec-results .q6r-pic { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 6px; background: var(--brand-soft); display: block; }
.sec-results .q6r-ph { background: var(--brand-soft); }
.sec-results .q6r-card { padding: 20px; border-top: 3px solid var(--brand); background: var(--surface); border-radius: var(--radius); }
.sec-results .q6r-card h4, .sec-results .q6r-pc h4, .sec-results .q6r-split h4 { margin: 4px 0; font-size: 1.05rem; color: var(--text); }
.sec-results .q6r-card p, .sec-results .q6r-split p { margin: 0; color: var(--text); }
.sec-results .q6r-num { display: block; font-size: 1.7rem; color: var(--text); line-height: 1.2; }
.sec-results .q6r-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.sec-results .q6r-badge { display: inline-block; padding: 2px 10px; border-radius: 999px; background: var(--brand-soft); color: var(--text); font-size: .8rem; }
.sec-results .q6r-ic { display: inline-flex; color: var(--text); }
.sec-results.v417 { background: var(--text); color: var(--bg); }
.sec-results.v417 .q6r-dark { list-style: none; margin: 0; padding: 0; }
.sec-results.v417 .q6r-dark li { display: flex; align-items: baseline; flex-wrap: wrap; gap: 6px 14px; padding: 14px 0; border-bottom: 1px solid var(--line); }
.sec-results.v417 .q6r-dark small { color: var(--bg); }
.sec-results.v417 .q6r-li-t { font-weight: 700; }
.sec-results.v417 .q6r-badge { background: var(--bg); color: var(--text); }
.sec-results.v419 .q6r-card .q6r-num { margin-top: 8px; }
.sec-results.v420 .q6r-line { display: grid; grid-template-columns: minmax(0, 96px) minmax(0, 1fr); gap: 16px; align-items: center; padding: 14px 0; border-bottom: 1px solid var(--line); }
.sec-results .q6r-pic-s { width: 96px; height: 96px; object-fit: cover; border-radius: 6px; background: var(--brand-soft); display: block; }
.sec-results.v421 .q6r-pc { padding: 0; }
.sec-results.v421 .q6r-pc .q6r-pic { aspect-ratio: 3 / 4; }
.sec-results.v421 .q6r-pc h4 { padding: 0 2px; }
.sec-results.v421 .q6r-pc .q6r-num { padding: 0 2px; }
@media (min-width: 721px) {
  .sec-results.v415 .q6r-grid2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-results.v416 .q6r-cards3, .sec-results.v418 .q6r-cards3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .sec-results.v419 .q6r-cards2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-results.v421 .q6r-pgrid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .sec-results.v420 .q6r-line { grid-template-columns: minmax(0, 120px) minmax(0, 1fr); }
}
@media (max-width: 720px) {
  .sec-results.v415 .q6r-split { grid-template-columns: minmax(0, 1fr); }
  .sec-results.v420 .q6r-line { grid-template-columns: minmax(0, 96px) minmax(0, 1fr); }
}`;

// ───────── 등록 ─────────
const T = '상단메뉴';
const F = '푸터';
const R = '합격실적';
const C = (kind, cluster, sd, brands, by) => ({ kind, cluster, sd, brands, by });

export default {
  blocks: [],
  shapes: [
    { type: T, variants: MENU, css: MENU_CSS },
    { type: F, variants: FOOT, css: FOOT_CSS },
    { type: R, variants: RESULT, css: RESULT_CSS },
  ],
  covered: [
    // 상단메뉴 → 캡처가 강사소개 머리 글(가운데 큰 제목)이라 메인배너 기존 모양에 연결 (T-207)
    C(T, 53, 9251, 2, '메인배너#12'),
    // 푸터 → 전화 카드 + 오른쪽 지도 화면이라 지도 기존 모양에 연결 (T-207)
    C(F, 33, 12728, 2, '지도#108'),
    // 푸터 → 지점·학과 선택 격자 + 입력칸 화면이라 상담폼 기존 모양에 연결 (T-207)
    C(F, 21, 17141, 3, '상담폼#101'),
    // 합격실적 → 합격진단 비교표는 비교표 기존 모양에 연결 (T-207)
    C(R, 41, 10864, 2, '비교표#1'),
    // 합격실적 → 가로로 넘기는 상품 카드 화면이라 합격실적 기존 가로 넘김 모양에 연결 (T-207)
    C(R, 44, 12360, 2, '합격실적#16'),
  ],
};
