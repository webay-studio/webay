// T-104 2단계(한 학원 모양까지 전부) 묶음 (p05-menu). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-126): 조사 영역 '상단메뉴'(variants_r0.12.json) 군집 50~99 → 상단메뉴 모양 201~221.
// 모양(줄 수·배치·버튼 자리)만 참고했다. 학원 실제 로고·사진·문구는 쓰지 않는다. 내용은 props·학원 정보에서 오고, 빈 값이면 그 조각을 뺀다.
// 군집 → 처리
//   새 모양: 50→201 51→202 52→203 53→204 54→205 55→206 57→207 61→208 63→209 64→210 65→211 67→212 68→213
//            71·74·77·78→214  76·81→215  80·83→216  89→217 94→218 96→219 97→220 98→221
//   같은 모양(covered): 56→#31 58→#15 59→#21 66→#15 72→#32 82→#11 84→#24 87→#21 88→#16
//   제외(covered): 메인배너 70·75·90·91 / 띠배너 60·73 / 학원소개 62·85 / 상담신청 69 / 지도 86 / 강사소개 95 / 합격실적 99
//                  팝업에 가림 79·92·93
import { esc, safeUrl, telHref, isBlank } from '../../util.js';

const K = '상단메뉴';
const R = (cluster, sd, brands = 1) => ({ kind: K, cluster, sd, brands });
const C = (cluster, sd, brands, by) => ({ kind: K, cluster, sd, brands, by });

// ───────── 작은 도우미 ─────────
const asList = (v) => (Array.isArray(v) ? v : []);
const text = (v) => (v == null ? '' : String(v));
const join = (...xs) => xs.filter(Boolean).join('');
const items = (c) => asList(c.props.메뉴).filter((m) => m && !isBlank(m.글자));
const aTag = (m, inner, cls = '') => `<a href="${esc(safeUrl(m.링크))}"${cls ? ` class="${cls}"` : ''}${m.현재 ? ' aria-current="page"' : ''}>${inner ?? esc(m.글자)}</a>`;
/** 주 메뉴. opt.chev: 꺾쇠, opt.badge(m,i): 글자 뒤 작은 표시 */
const menu = (c, cls = '', opt = {}) => {
  const list = items(c);
  if (!list.length) return '';
  const inner = list.map((m, i) => aTag(m, `${esc(m.글자)}${opt.chev ? '<i class="n5-chev" aria-hidden="true"></i>' : ''}${opt.badge ? opt.badge(m, i) : ''}`)).join('');
  return `<nav class="n5-menu${cls ? ` ${cls}` : ''}" aria-label="주 메뉴">${inner}</nav>`;
};
const logo = (c) => c.atom('로고', 3, {});
const box = (cls, inner) => (inner ? `<div class="${cls}">${inner}</div>` : '');
const row = (inner, cls = '') => (inner ? `<div class="n5-row${cls ? ` ${cls}` : ''}">${inner}</div>` : '');
const head = (id, inner, extra = '') => `<header class="sec-nav v${id} n5${extra ? ` ${extra}` : ''}">${inner}</header>`;

const SVG = (d, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  search: SVG('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'),
  user: SVG('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  tel: SVG('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>', 16),
  chat: SVG('<path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z"/>', 16),
  pin: SVG('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', 16),
  pen: SVG('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
  bell: SVG('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>'),
};
const ARROW = '<span class="n5-arr" aria-hidden="true">→</span>';
const EXT = '<span class="n5-ext" aria-hidden="true">↗</span>';

const phone = (c) => text(c.academy.전화).trim();
const tel = (c, label = '', cls = 'n5-tel') => { const n = phone(c); return n ? `<a class="${cls}" href="${esc(telHref(n))}">${label}<b>${esc(n)}</b></a>` : ''; };
const kakao = (c, label = '카카오톡 상담', cls = 'n5-link') => (isBlank(c.academy.카카오채널) ? '' : `<a class="${cls}" href="${esc(safeUrl(c.academy.카카오채널))}" rel="noopener">${label}</a>`);
const hours = (c, cls = 'n5-txt') => (isBlank(c.academy.운영시간) ? '' : `<span class="${cls}">${esc(c.academy.운영시간)}</span>`);
const addr = (c, cls = 'n5-txt') => (isBlank(c.academy.주소) ? '' : `<span class="${cls}">${esc(c.academy.주소)}</span>`);
const band = (c, cls = 'n5-txt') => (isBlank(c.props.윗띠) ? '' : `<span class="${cls}">${esc(c.props.윗띠)}</span>`);
const ctaLabel = (c) => c.props.버튼글자 ?? '상담 신청';
const ctaLink = (c) => c.props.버튼링크 || '#consult';
const cta = (c, cls = '', inner) => (isBlank(ctaLabel(c)) ? '' : `<a class="n5-cta${cls ? ` ${cls}` : ''}" href="${esc(safeUrl(ctaLink(c)))}">${inner ?? esc(ctaLabel(c))}</a>`);
const subjects = (c, n = 3) => { const s = c.academy.과목; return (Array.isArray(s) ? s : isBlank(s) ? [] : [s]).map(text).filter((x) => !isBlank(x)).slice(0, n); };
const courses = (c, n) => asList(c.academy.커리큘럼).map((x) => (typeof x === 'string' ? { 제목: x } : x ?? {})).filter((x) => !isBlank(x.제목)).slice(0, n);
const notices = (c, n) => asList(c.academy.공지).filter((x) => !isBlank(x?.제목)).slice(0, n);
const photoOf = (c) => { const v = c.academy.사진; const f = (Array.isArray(v) ? v : isBlank(v) ? [] : [v])[0]; return !f ? '' : typeof f === 'string' ? f : text(f.그림); };
const bgPhoto = (c) => { const p = photoOf(c); return p ? `<img class="n5-bg" src="${esc(safeUrl(p))}" alt="" aria-hidden="true">` : ''; };
/** SNS: [{이름, 링크}] 또는 주소 글. 이름이 없으면 주소로 짐작 */
const snsName = (url) => {
  const u = url.toLowerCase();
  return u.includes('instagram') ? '인스타그램' : u.includes('youtube') || u.includes('youtu.be') ? '유튜브' : u.includes('blog') ? '블로그' : u.includes('facebook') ? '페이스북' : u.includes('kakao') ? '카카오' : '바로가기';
};
const snsList = (c) => asList(c.academy.SNS).map((s) => (typeof s === 'string' ? { 링크: s } : s ?? {}))
  .filter((s) => !isBlank(s.링크)).map((s) => ({ 링크: s.링크, 이름: isBlank(s.이름) ? snsName(text(s.링크)) : text(s.이름) }));
const snsLinks = (c, cls = 'n5-sns', inner = (s) => esc(s.이름)) => {
  const l = snsList(c);
  return l.length ? `<span class="${cls}">${l.map((s) => `<a href="${esc(safeUrl(s.링크))}" rel="noopener" aria-label="${esc(s.이름)}">${inner(s)}</a>`).join('')}</span>` : '';
};
const searchBox = (c, ph = '강좌·선생님 검색', cls = 'n5-search') => `<form class="${cls}" role="search" action="#" onsubmit="return false"><input type="search" placeholder="${esc(ph)}" aria-label="검색어"><button type="submit" aria-label="검색">${IC.search}</button></form>`;
const searchIc = (cls = 'n5-ic') => `<a class="${cls}" href="#search" aria-label="검색">${IC.search}</a>`;
/** 전체 메뉴 펼침(세 줄 단추) */
const burger = (c, cls = '') => (items(c).length === 0 ? ''
  : `<details class="n5-burger${cls ? ` ${cls}` : ''}"><summary aria-label="전체 메뉴 열기"><i></i><i></i><i></i></summary><nav class="n5-drawer" aria-label="전체 메뉴">${items(c).map((m) => aTag(m)).join('')}${tel(c, '상담전화 ')}</nav></details>`);

// ───────── 상단메뉴 201~221 ─────────
const NAV = [
  // 군집 50: 윗줄에 주소·전화·카톡 + 오른쪽 SNS, 아래 로고 / 가운데 메뉴(지금 메뉴 밑줄) / 검색 아이콘
  { id: 201, name: '윗줄 주소·연락 + 검색', 묶음: '윗줄 띠', usage: 1, source: 'shots/7da95d50d853/p0_s00.jpg', 조사: [R(50, 6856)],
    html: (c) => {
      const top = join(box('n5-small', join(addr(c, 'n5-txt n5-ico'), tel(c, '', 'n5-tel n5-ico'), kakao(c, '카카오톡'))), snsLinks(c, 'n5-sns n5-r'));
      return head(201, (top ? `<div class="n5-top">${row(top)}</div>` : '') + row(logo(c) + menu(c, 'n5-mid') + searchIc(), 'n5-main'));
    } },
  // 군집 51: 로고 줄 오른쪽에 아이콘 바로가기 셋, 아래 줄 전체에 고르게 퍼진 메뉴
  { id: 202, name: '아이콘 바로가기 + 아래 메뉴', 묶음: '두 줄 메뉴', usage: 1, source: 'shots/a6377a9381ab/p0_s01.jpg', 조사: [R(51, 6809)],
    html: (c) => {
      const q = (ic, label, href, rel = '') => `<a class="n5-qi" href="${esc(safeUrl(href))}"${rel}><span class="n5-qic">${ic}</span>${esc(label)}</a>`;
      const quick = join(phone(c) ? q(IC.tel, '전화 상담', telHref(phone(c))) : '', isBlank(c.academy.카카오채널) ? '' : q(IC.chat, '카톡 상담', c.academy.카카오채널, ' rel="noopener"'), isBlank(ctaLabel(c)) ? '' : q(IC.pen, ctaLabel(c), ctaLink(c)));
      const m = menu(c, 'n5-even');
      return head(202, row(logo(c) + box('n5-quick', quick), 'n5-main') + (m ? `<div class="n5-line">${row(m)}</div>` : ''));
    } },
  // 군집 52: 큰 로고, 꺾쇠 메뉴, 끝에 SNS 아이콘 + 글자 상담 링크
  { id: 203, name: '꺾쇠 메뉴 + SNS 아이콘', 묶음: '한 줄 메뉴', usage: 1, source: 'shots/482051e4fcb0/p0_s00.jpg', 조사: [R(52, 6879)],
    html: (c) => head(203, row(logo(c) + menu(c, '', { chev: true }) + box('n5-end', join(snsLinks(c, 'n5-sns n5-dots', (s) => esc(s.이름.slice(0, 1))), cta(c, 'text'))), 'n5-main')) },
  // 군집 53: 얇은 회색 띠, 작은 로고 + 줄 끝까지 고르게 펼친 작은 메뉴
  { id: 204, name: '얇은 회색 띠 고른 메뉴', 묶음: '한 줄 메뉴', usage: 1, source: 'shots/5d9f21e8d03d/p0_s02.jpg', 조사: [R(53, 6913)],
    html: (c) => head(204, row(logo(c) + menu(c, 'n5-spread') + cta(c, 'text'), 'n5-main')) },
  // 군집 54: 윗줄 왼쪽 안내 글(예: 수능 D-데이) + 오른쪽 둥근 검색창, 아래 로고 / 오른쪽 메뉴 / 세 줄 단추
  { id: 205, name: '윗줄 검색창 + 햄버거', 묶음: '윗줄 띠', usage: 1, source: 'shots/42ee02f5e668/p0_s02.jpg', 조사: [R(54, 6958)],
    html: (c) => head(205, row(join(box('n5-small', band(c, 'n5-txt n5-dday') || hours(c)), box('n5-small n5-r', tel(c, '', 'n5-tel n5-hide-m') + searchBox(c))), 'n5-top') + row(logo(c) + menu(c, 'n5-right') + burger(c, 'right'), 'n5-main')) },
  // 군집 55: 어두운 홍보 윗띠(과정 셋) + 회색 메뉴 줄 + 오른쪽 작은 버튼 둘(채움·테두리)
  { id: 206, name: '어두운 홍보 띠 + 작은 버튼 둘', 묶음: '윗줄 띠', usage: 1, source: 'shots/adbdd4ba0e08/p0_s00.jpg', 조사: [R(55, 7213, 1)],
    html: (c) => {
      const cs = courses(c, 3);
      const promo = cs.length ? `<div class="n5-promo">${row(cs.map((x) => `<a href="#curriculum">${esc(text(c.academy.이름))} <b>${esc(x.제목)}</b></a>`).join(''))}</div>` : '';
      const btns = join(isBlank(c.props.윗띠) ? '' : `<span class="n5-pill">${esc(c.props.윗띠)}</span>`, cta(c, 'line sm'));
      return head(206, promo + row(logo(c) + menu(c, 'n5-mid') + box('n5-end', btns), 'n5-main'));
    } },
  // 군집 57: 맨 위 어두운 줄에 메뉴(첫 칸 강조), 아래 넓은 흰 줄에 로고 + 세 줄 단추만
  { id: 207, name: '위 어두운 메뉴 띠 + 햄버거', 묶음: '전체메뉴 펼침', usage: 1, source: 'shots/586ff67350a5/p1_s00.jpg', 조사: [R(57, 75)],
    html: (c) => { const m = menu(c, 'n5-strip'); return head(207, (m ? `<div class="n5-darkline">${row(m)}</div>` : '') + row(logo(c) + burger(c, 'right n5-push'), 'n5-main n5-tall')); } },
  // 군집 61: 한 줄 메뉴, 끝 칸에 새 소식 수 배지
  { id: 208, name: '메뉴 끝 새 소식 배지', 묶음: '한 줄 메뉴', usage: 1, source: 'shots/3d2b5ec0681d/p1_s01.jpg', 조사: [R(61, 2813)],
    html: (c) => {
      const n = notices(c, 99).length; const last = items(c).length - 1;
      const badge = (m, i) => (i === last && n > 0 ? `<span class="n5-count" aria-label="새 소식 ${n}개">${n > 99 ? '99+' : n}</span>` : '');
      return head(208, row(logo(c) + menu(c, 'n5-spread', { badge }), 'n5-main'));
    } },
  // 군집 63: 로고 + 세 줄 단추, 가운데 둥근 검색창, 오른쪽 작은 링크 / 아래 가운데 메뉴 줄(첫 칸 굵게)
  { id: 209, name: '가운데 검색창 + 아래 메뉴 줄', 묶음: '두 줄 메뉴', usage: 1, source: 'shots/ca9183edc47c/p1_s00.jpg', 조사: [R(63, 4453)],
    html: (c) => { const m = menu(c, 'n5-center n5-first'); return head(209, row(box('n5-left', logo(c) + burger(c)) + searchBox(c, '궁금한 수업을 찾아보세요', 'n5-search n5-wide') + box('n5-small n5-r n5-hide-m', join(kakao(c, '카톡 상담'), cta(c, 'text sm'))), 'n5-main') + (m ? `<div class="n5-line">${row(m)}</div>` : '')); } },
  // 군집 64: 로고 바로 옆 굵은 메뉴, 오른쪽 바깥 링크(↗) + 알림·검색 아이콘
  { id: 210, name: '왼쪽 메뉴 + 바깥 링크', 묶음: '한 줄 메뉴', usage: 1, source: 'shots/0cde1d3a465f/p0_s00.jpg', 조사: [R(64, 5181)],
    html: (c) => head(210, row(logo(c) + menu(c, 'n5-bold') + box('n5-end', join(snsLinks(c, 'n5-outs n5-hide-m', (s) => `${esc(s.이름)}${EXT}`), `<a class="n5-ic" href="#news" aria-label="새 소식">${IC.bell}</a>`, searchIc())), 'n5-main')) },
  // 군집 65: 윗줄 로고 + 검색창 / 작은 링크, 아랫줄 메뉴 위 작은 색 배지 + 오른쪽 테두리 버튼
  { id: 211, name: '메뉴 위 작은 배지 + 검색', 묶음: '두 줄 메뉴', usage: 1, source: 'shots/1656fa32fd89/p0_s00.jpg', 조사: [R(65, 5723)],
    html: (c) => {
      const tags = ['추천', '인기', '새 반', '상담'];
      const badge = (m, i) => { const t = text(m.배지) || (i > 0 && i <= tags.length ? tags[i - 1] : ''); return t ? `<span class="n5-tag n5-t${i % 4}">${esc(t)}</span>` : ''; };
      return head(211, row(logo(c) + searchBox(c) + box('n5-small n5-r n5-hide-m', join(hours(c), tel(c))), 'n5-main') + row(menu(c, 'n5-tagged', { badge }) + box('n5-end', cta(c, 'line')), 'n5-sub'));
    } },
  // 군집 67: 어두운 윗띠(점 + 한 줄 글 / 주소) + 흰 줄 로고 · 꺾쇠 메뉴 · 어두운 네모 버튼 ↗
  { id: 212, name: '어두운 주소 윗띠 + 네모 버튼', 묶음: '윗줄 띠', usage: 1, source: 'shots/43c5d9d55dda/p0_s00.jpg', 조사: [R(67, 543)],
    html: (c) => {
      const left = band(c, 'n5-txt n5-dot') || (isBlank(c.academy.이름) ? '' : `<span class="n5-txt n5-dot">${esc(c.academy.이름)}</span>`);
      const top = join(box('n5-small', left), box('n5-small n5-r n5-hide-m', addr(c)));
      return head(212, (top ? `<div class="n5-darkline">${row(top)}</div>` : '') + row(logo(c) + menu(c, 'n5-mid', { chev: true }) + cta(c, 'ink', `${esc(ctaLabel(c))}${EXT}`), 'n5-main'));
    } },
  // 군집 68: 검은 바탕, 흐린 메뉴(바깥 링크는 ↗), 흰 알약 버튼 →
  { id: 213, name: '검은 바탕 + 흰 알약 화살 버튼', 묶음: '어두운·색 바탕', usage: 1, source: 'shots/0b7ceee41d89/p0_s01.jpg', 조사: [R(68, 591)],
    html: (c) => {
      const outs = snsList(c).slice(0, 2).map((s) => `<a class="n5-out" href="${esc(safeUrl(s.링크))}" rel="noopener">${esc(s.이름)}${EXT}</a>`).join('');
      const m = items(c).length || outs ? `<nav class="n5-menu n5-mid n5-dim" aria-label="주 메뉴">${items(c).map((x) => aTag(x)).join('')}${outs}</nav>` : '';
      return head(213, row(logo(c) + m + cta(c, 'white', `${esc(ctaLabel(c))}${ARROW}`), 'n5-main'), 'n5-ink n5-black');
    } },
  // 군집 71·74·77·78: 큰 학원 포털형. 실시간 소식 띠 / 작은 링크 / 왼쪽 탭 둘 · 가운데 로고 · 오른쪽 상담 상자 / 굵은 메뉴 + 강조 칸
  { id: 214, name: '포털형 소식 띠 + 가운데 로고', 묶음: '두 줄 메뉴', usage: 4, source: 'shots/60fbbd4e5bf5/p0_s00.jpg', 조사: [R(71, 1268), R(74, 1588), R(77, 2049), R(78, 2367)],
    html: (c) => {
      const n = notices(c, 1)[0];
      const ticker = n ? `<div class="n5-darkline">${row(`<span class="n5-txt n5-ticker"><b>[새 소식]</b> ${esc(n.제목)}</span><a class="n5-mini n5-hide-m" href="#news">전체 보기 ⌄</a>`)}</div>` : '';
      const util = row(box('n5-small n5-r', join(hours(c), kakao(c, '카톡 상담'))), 'n5-util');
      const tabs = items(c).slice(0, 2).map((m, i) => aTag(m, null, i === 0 ? 'on' : '')).join('');
      const info = phone(c) ? `<a class="n5-infobox" href="${esc(telHref(phone(c)))}"><small>상담 전화</small><b>${esc(phone(c))}</b></a>` : '';
      const mid = row(`<div class="n5-left">${tabs ? `<nav class="n5-tabs" aria-label="바로가기">${tabs}</nav>` : ''}</div>${logo(c)}<div class="n5-end">${info}</div>`, 'n5-grid3');
      const m = menu(c, 'n5-big');
      const low = m || ctaLabel(c) ? `<div class="n5-line n5-lowline">${row(m + cta(c, 'soft'))}</div>` : '';
      return head(214, ticker + util + mid + low);
    } },
  // 군집 76·81: 사진 위 얇은 줄 — 세 줄 단추 / 가운데 로고 / 회원 아이콘 (사진 없으면 어두운 바탕)
  { id: 215, name: '사진 위 햄버거·가운데 로고', 묶음: '전체메뉴 펼침', usage: 2, source: 'shots/49dc5646bc21/p0_s02.jpg', 조사: [R(76, 1866), R(81, 2650)],
    html: (c) => head(215, bgPhoto(c) + row(`<div class="n5-left">${burger(c)}</div>${logo(c)}<div class="n5-end"><a class="n5-ic" href="${esc(safeUrl(ctaLink(c)))}" aria-label="${esc(ctaLabel(c) || '상담 신청')}">${IC.user}</a></div>`, 'n5-grid3'), 'n5-ink n5-photo') },
  // 군집 80·83: 큰 어두운 소식 띠(왼쪽 색 제목 · 최근 소식 · 테두리 버튼) + 아래 흰 줄 세 줄 단추 / 가운데 로고 / 회원 아이콘
  { id: 216, name: '큰 소식 띠 + 가운데 로고', 묶음: '윗줄 띠', usage: 2, source: 'shots/1eeba6184d8e/p0_s00.jpg', 조사: [R(80, 2613), R(83, 2779)],
    html: (c) => {
      const n = notices(c, 1)[0];
      const big = n ? `<div class="n5-bigband">${row(`<b class="n5-bandh">새 소식</b><span class="n5-bandt">${esc(n.제목)}</span><a class="n5-bandb" href="#news">소식 모두 보기 <i aria-hidden="true">⌄</i></a>`)}</div>` : '';
      return head(216, big + row(`<div class="n5-left">${burger(c)}</div>${logo(c)}<div class="n5-end"><a class="n5-ic" href="${esc(safeUrl(ctaLink(c)))}" aria-label="${esc(ctaLabel(c) || '상담 신청')}">${IC.user}</a></div>`, 'n5-grid3'));
    } },
  // 군집 89: 로고 왼쪽, 오른쪽 위 작은 검색창 + 네모 링크 둘, 아래 세로 칸막이 메뉴
  { id: 217, name: '오른쪽 위 검색 + 칸막이 메뉴', 묶음: '두 줄 메뉴', usage: 1, source: 'shots/14ec23b4134f/p0_s00.jpg', 조사: [R(89, 4757)],
    html: (c) => {
      const small = join(searchBox(c, '검색', 'n5-search n5-sq'), kakao(c, '카톡 상담', 'n5-boxlink'), cta(c, 'box'));
      return head(217, row(logo(c) + `<div class="n5-stack">${box('n5-small', small)}${menu(c, 'n5-bars')}</div>`, 'n5-main'));
    } },
  // 군집 94: 어두운 사진 위, 메뉴 + 'NEW' 표가 붙은 색 알약 + 말풍선 테두리 알약
  { id: 218, name: 'NEW 알약 + 테두리 상담 버튼', 묶음: '버튼 강조', usage: 1, source: 'shots/e7300e81f4c6/p0_s01.jpg', 조사: [R(94, 5624)],
    html: (c) => {
      const cs = courses(c, 1)[0];
      const hot = !isBlank(c.props.윗띠) ? c.props.윗띠 : cs ? cs.제목 : '';
      const pills = join(hot ? `<a class="n5-hot" href="#curriculum"><small>NEW</small>${esc(hot)}</a>` : '', cta(c, 'line pill', `${IC.chat}${esc(ctaLabel(c))}`));
      return head(218, bgPhoto(c) + row(logo(c) + menu(c) + box('n5-end', pills), 'n5-main'), 'n5-ink n5-photo');
    } },
  // 군집 96: 짙은 남색, 맨 위 아주 작은 링크(｜ 나눔), 로고 옆 두 줄 이름, 메뉴, 테두리 알약 버튼
  { id: 219, name: '두 줄 이름 + 위 작은 링크', 묶음: '어두운·색 바탕', usage: 1, source: 'shots/88a5974c225c/p2_s01.jpg', 조사: [R(96, 6357)],
    html: (c) => {
      const tiny = join(snsLinks(c, 'n5-tiny'), isBlank(c.academy.주소) ? '' : '<span class="n5-tiny"><a href="#map">오시는 길</a></span>');
      const sub = subjects(c);
      const brand = `<span class="n5-brand">${logo(c)}${sub.length ? `<small>${esc(sub.join(' · '))} 전문</small>` : ''}</span>`;
      return head(219, row(box('n5-small n5-r', tiny), 'n5-util') + row(brand + menu(c, 'n5-mid') + cta(c, 'line pill'), 'n5-main'), 'n5-ink');
    } },
  // 군집 97: 왼쪽 흰 칸에 로고, 오른쪽 사진 칸 위에 자간 넓은 메뉴 + 세로 점 단추
  { id: 220, name: '흰 칸 로고 + 사진 칸 메뉴', 묶음: '어두운·색 바탕', usage: 1, source: 'shots/b50ea1965dd9/p0_s02.jpg', 조사: [R(97, 7043)],
    html: (c) => {
      const m = menu(c, 'n5-wide');
      const kebab = items(c).length ? `<details class="n5-burger right n5-kebab"><summary aria-label="전체 메뉴 열기"><i></i><i></i><i></i></summary><nav class="n5-drawer" aria-label="전체 메뉴">${items(c).map((x) => aTag(x)).join('')}${tel(c, '상담전화 ')}</nav></details>` : '';
      return head(220, `<div class="n5-split"><div class="n5-pane">${logo(c)}</div><div class="n5-pane n5-dark">${bgPhoto(c)}${m}${kebab}</div></div>`);
    } },
  // 군집 98: 로고 | 지점(동네) 고르기 ⌄, 가운데 꺾쇠 메뉴, 오른쪽 검색 아이콘
  { id: 221, name: '로고 옆 지점 고르기 + 검색', 묶음: '한 줄 메뉴', usage: 1, source: 'shots/a1ca9d361ceb/p0_s01.jpg', 조사: [R(98, 7202)],
    html: (c) => {
      const area = text(c.academy.주소).split(/\s+/).filter(Boolean).slice(0, 2).join(' ');
      const info = join(addr(c), tel(c, '상담전화 '), hours(c));
      const pick = area && info ? `<details class="n5-pick"><summary>${esc(area)}<i class="n5-chev" aria-hidden="true"></i></summary><div class="n5-pickbox">${info}</div></details>` : '';
      return head(221, row(box('n5-left', logo(c) + pick) + menu(c, 'n5-mid', { chev: true }) + searchIc(), 'n5-main'));
    } },
];

const NAV_CSS = `/* 상단메뉴 201~221 공통 (T-126) */
.sec-nav.n5 { position: sticky; }
.sec-nav.n5 .n5-row { position: relative; max-width: var(--width); margin: 0 auto; padding: 0 20px; display: flex; align-items: center; gap: 24px; min-height: 72px; }
.sec-nav.n5 nav.n5-menu { display: flex; align-items: center; flex: 0 1 auto; flex-wrap: nowrap; gap: 4px 28px; min-width: 0; }
.sec-nav.n5 .n5-menu a { position: relative; display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; padding: 6px 0; font-size: .97rem; font-weight: 600; color: var(--text); text-decoration: none; }
.sec-nav.n5 .n5-menu a:hover, .sec-nav.n5 .n5-menu a[aria-current] { color: var(--brand-text); }
.sec-nav.n5 .n5-mid { flex: 1 1 auto; justify-content: center; }
.sec-nav.n5 .n5-right { margin-left: auto; }
.sec-nav.n5 .n5-chev { width: 6px; height: 6px; border-right: 1.6px solid currentColor; border-bottom: 1.6px solid currentColor; transform: translateY(-2px) rotate(45deg); opacity: .6; flex: none; }
.sec-nav.n5 .n5-end { margin-left: auto; display: flex; align-items: center; gap: 12px; flex: none; }
.sec-nav.n5 .n5-left { display: flex; align-items: center; gap: 14px; min-width: 0; }
.sec-nav.n5 .n5-small { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 18px; font-size: 12.5px; color: var(--muted); min-width: 0; }
.sec-nav.n5 .n5-small a { color: inherit; text-decoration: none; }
.sec-nav.n5 .n5-r { margin-left: auto; justify-content: flex-end; }
.sec-nav.n5 .n5-txt { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-nav.n5 .n5-tel { display: inline-flex; align-items: baseline; gap: 4px; color: var(--text); text-decoration: none; white-space: nowrap; }
.sec-nav.n5 .n5-tel b { font-weight: 700; }
.sec-nav.n5 .n5-link { color: var(--text); text-decoration: none; font-weight: 600; white-space: nowrap; }
.sec-nav.n5 .n5-ic { display: inline-grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; color: var(--text); flex: none; }
.sec-nav.n5 .n5-ic:hover { background: var(--bg-alt); }
.sec-nav.n5 > .n5-row > .n5-ic:last-child { margin-left: auto; }
.sec-nav.n5 .n5-mid + .n5-ic:last-child, .sec-nav.n5 .n5-mid + .n5-cta:last-child { margin-left: 0; }
.sec-nav.n5 .n5-cta { display: inline-flex; align-items: center; gap: 8px; height: 42px; padding: 0 18px; border-radius: var(--btn-radius); border: 1.5px solid var(--brand); background: var(--brand); color: var(--brand-contrast); font-weight: 700; font-size: .93rem; text-decoration: none; white-space: nowrap; flex: none; }
.sec-nav.n5 .n5-cta:hover { filter: brightness(.93); }
.sec-nav.n5 .n5-cta.line { background: transparent; color: var(--brand-text); border-color: var(--brand-text); }
.sec-nav.n5 .n5-cta.sm { height: 32px; padding: 0 14px; font-size: .85rem; }
.sec-nav.n5 .n5-cta.text { height: auto; padding: 0; border: 0; background: none; color: var(--brand-text); }
.sec-nav.n5 .n5-cta.pill { border-radius: 999px; }
.sec-nav.n5 .n5-ext { font-size: .85em; opacity: .7; }
.sec-nav.n5 .n5-arr { font-weight: 700; }
.sec-nav.n5 .n5-line { border-top: 1px solid var(--line); }
.sec-nav.n5 .n5-grid3 { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); }
.sec-nav.n5 .n5-grid3 > .n5-end { justify-self: end; }
.sec-nav.n5 .n5-search { display: flex; align-items: center; height: 38px; padding: 0 6px 0 16px; border: 1.5px solid var(--line); border-radius: 999px; background: var(--surface); min-width: 0; }
.sec-nav.n5 .n5-search input { border: 0; outline: 0; background: none; font: inherit; font-size: .87rem; color: var(--text); width: 160px; min-width: 0; }
.sec-nav.n5 .n5-search button { border: 0; background: none; color: var(--muted); display: grid; place-items: center; width: 30px; height: 30px; cursor: pointer; padding: 0; }
.sec-nav.n5 .n5-search svg { width: 18px; height: 18px; }
.sec-nav.n5 .n5-search:focus-within { border-color: var(--brand-text); }
/* 세 줄 단추 + 펼친 메뉴 */
.sec-nav.n5 .n5-burger { position: relative; flex: none; }
.sec-nav.n5 .n5-burger summary { list-style: none; cursor: pointer; width: 40px; height: 40px; display: grid; align-content: center; gap: 5px; padding: 0 8px; }
.sec-nav.n5 .n5-burger summary::-webkit-details-marker { display: none; }
.sec-nav.n5 .n5-burger summary i { display: block; height: 2px; border-radius: 2px; background: var(--text); }
.sec-nav.n5 nav.n5-drawer { position: absolute; left: 0; top: calc(100% + 8px); z-index: 30; display: flex; flex-direction: column; gap: 2px; width: max-content; min-width: 220px; padding: 12px 18px; background: var(--bg); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow-hover); }
.sec-nav.n5 .n5-burger.right nav.n5-drawer { left: auto; right: 0; }
.sec-nav.n5 nav.n5-drawer a { padding: 8px 0; color: var(--text); text-decoration: none; font-weight: 600; }
.sec-nav.n5 nav.n5-drawer .n5-tel { margin-top: 6px; padding-top: 12px; border-top: 1px solid var(--line); font-size: .9rem; color: var(--muted); }
.sec-nav.n5 .n5-push { margin-left: auto; }
/* 어두운 바탕 */
.sec-nav.n5-ink { --text: var(--dark-text); --muted: var(--dark-muted); --line: color-mix(in srgb, var(--dark-text) 16%, transparent); --bg-alt: color-mix(in srgb, var(--dark-text) 10%, transparent); --surface: transparent; background: var(--dark-bg); border-bottom-color: var(--line); }
.sec-nav.n5-ink .n5-menu a:hover, .sec-nav.n5-ink .n5-menu a[aria-current] { color: var(--text); text-decoration: underline; text-underline-offset: 7px; text-decoration-thickness: 2px; }
.sec-nav.n5-ink .n5-cta.line { color: var(--text); border-color: color-mix(in srgb, var(--dark-text) 55%, transparent); }
.sec-nav.n5-ink nav.n5-drawer { --text: var(--dark-text); background: var(--dark-bg); }
.sec-nav.n5-photo { overflow: visible; isolation: isolate; }
.sec-nav.n5 .n5-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -1; opacity: .28; pointer-events: none; }
/* 어두운 띠 (윗줄) */
.sec-nav.n5 .n5-darkline { background: var(--dark-bg); color: var(--dark-text); --text: var(--dark-text); --muted: var(--dark-muted); }
.sec-nav.n5 .n5-darkline .n5-row { min-height: 40px; gap: 4px 20px; }
.sec-nav.n5 .n5-top { background: var(--bg-alt); border-bottom: 1px solid var(--line); }
.sec-nav.n5 .n5-top .n5-row, .sec-nav.n5 .n5-row.n5-top, .sec-nav.n5 .n5-row.n5-util { min-height: 40px; gap: 4px 18px; }
.sec-nav.n5 .n5-row.n5-util { min-height: 30px; padding-top: 6px; }
.sec-nav.n5 .n5-sns { display: inline-flex; gap: 6px; flex-wrap: wrap; }
.sec-nav.n5 .n5-sns a { display: inline-flex; align-items: center; height: 24px; padding: 0 10px; border-radius: 999px; background: var(--bg); border: 1px solid var(--line); font-size: 11.5px; font-weight: 600; color: var(--muted); text-decoration: none; }

/* 201 */
.sec-nav.v201 .n5-ico::before { content: ''; display: inline-block; width: 6px; height: 6px; margin-right: 6px; border-radius: 50%; background: var(--brand-text); vertical-align: middle; }
.sec-nav.v201 .n5-main { min-height: 84px; }
.sec-nav.v201 .n5-mid { gap: 0 clamp(22px, 3vw, 46px); }
.sec-nav.v201 .n5-menu a[aria-current]::after { content: ''; position: absolute; left: 0; right: 0; bottom: -4px; height: 3px; border-radius: 2px; background: var(--brand); }
/* 202 */
.sec-nav.v202 .n5-main { min-height: 104px; }
.sec-nav.v202 .n5-quick { margin-left: auto; display: flex; gap: 10px; }
.sec-nav.v202 .n5-qi { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 78px; font-size: 12px; font-weight: 600; color: var(--muted); text-decoration: none; text-align: center; line-height: 1.25; }
.sec-nav.v202 .n5-qic { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--brand-soft); color: var(--brand-text); }
.sec-nav.v202 .n5-qic svg { width: 20px; height: 20px; }
.sec-nav.v202 .n5-qi:hover .n5-qic { background: var(--brand); color: var(--brand-contrast); }
.sec-nav.v202 .n5-even { flex: 1; justify-content: space-between; }
.sec-nav.v202 .n5-even a { font-size: 1.02rem; }
.sec-nav.v202 .n5-line .n5-row { min-height: 58px; }
/* 203 */
.sec-nav.v203 .n5-main { min-height: 92px; }
.sec-nav.v203 .a-logo { font-size: 1.45rem; }
.sec-nav.v203 .a-logo b { font-weight: 300; letter-spacing: -.01em; }
.sec-nav.v203 nav.n5-menu { margin-left: auto; gap: 0 26px; }
.sec-nav.v203 .n5-menu a { font-weight: 500; }
.sec-nav.v203 .n5-end { margin-left: 8px; }
.sec-nav.v203 .n5-dots a { width: 26px; height: 26px; padding: 0; justify-content: center; border-radius: 6px; background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); font-size: 12px; }
/* 204 */
.sec-nav.v204 { background: var(--bg-alt); }
.sec-nav.v204 .n5-main { min-height: 50px; gap: 28px; }
.sec-nav.v204 .a-logo { font-size: 1.02rem; }
.sec-nav.v204 .a-logo img { height: 26px; }
.sec-nav.v204 .n5-spread { flex: 1; justify-content: space-between; gap: 0 18px; }
.sec-nav.v204 .n5-spread a { font-size: .86rem; font-weight: 500; }
.sec-nav.v204 .n5-cta.text { font-size: .86rem; }
/* 205 */
.sec-nav.v205 .n5-row.n5-top { background: none; border: 0; padding-top: 8px; }
.sec-nav.v205 .n5-dday { font-weight: 800; color: var(--brand-text); }
.sec-nav.v205 .n5-search { height: 34px; }
.sec-nav.v205 .n5-main { min-height: 70px; }
.sec-nav.v205 .n5-right { gap: 0 clamp(22px, 2.8vw, 44px); }
.sec-nav.v205 .n5-right a { font-weight: 700; }
/* 206 */
.sec-nav.v206 .n5-promo { background: var(--dark-bg); color: var(--dark-muted); }
.sec-nav.v206 .n5-promo .n5-row { min-height: 42px; justify-content: space-around; gap: 6px 28px; }
.sec-nav.v206 .n5-promo a { color: inherit; text-decoration: none; font-size: .88rem; font-weight: 600; white-space: nowrap; }
.sec-nav.v206 .n5-promo b { color: var(--dark-ink); }
.sec-nav.v206 .n5-main { min-height: 62px; }
.sec-nav.v206 { background: var(--bg-alt); }
.sec-nav.v206 .n5-mid { gap: 0 26px; }
.sec-nav.v206 .n5-mid a { font-size: .92rem; font-weight: 500; }
.sec-nav.v206 .n5-pill { display: inline-flex; align-items: center; height: 30px; padding: 0 14px; border-radius: 999px; background: var(--text); color: var(--bg); font-size: .8rem; font-weight: 700; white-space: nowrap; }
.sec-nav.v206 .n5-cta.line { border-radius: 8px; background: var(--bg); }
/* 207 */
.sec-nav.v207 .n5-strip { gap: 0 30px; }
.sec-nav.v207 .n5-strip a { color: var(--dark-text); font-size: .88rem; font-weight: 500; }
.sec-nav.v207 .n5-strip a:first-child { color: var(--dark-ink); font-weight: 700; }
.sec-nav.v207 .n5-strip a:hover, .sec-nav.v207 .n5-strip a[aria-current] { color: var(--dark-ink); }
.sec-nav.v207 .n5-tall { min-height: 92px; }
.sec-nav.v207 .a-logo { font-size: 1.35rem; }
/* 208 */
.sec-nav.v208 .n5-main { min-height: 52px; }
.sec-nav.v208 .a-logo { font-size: 1.05rem; }
.sec-nav.v208 .a-logo img { height: 28px; }
.sec-nav.v208 .n5-spread { flex: 1; justify-content: space-around; gap: 0 20px; }
.sec-nav.v208 .n5-spread a { font-size: .9rem; }
.sec-nav.v208 .n5-count { display: inline-grid; place-items: center; min-width: 22px; height: 18px; padding: 0 6px; border-radius: 999px; background: var(--accent, var(--brand)); color: var(--brand-contrast); font-size: 10.5px; font-weight: 800; line-height: 1; }
/* 209 */
.sec-nav.v209 .n5-main { min-height: 78px; }
.sec-nav.v209 .n5-wide { flex: 1; max-width: 440px; margin: 0 auto; height: 44px; border-color: var(--brand-text); }
.sec-nav.v209 .n5-wide input { width: 100%; flex: 1; }
.sec-nav.v209 .n5-r { margin-left: 0; }
.sec-nav.v209 .n5-center { flex: 1; justify-content: center; gap: 0 clamp(22px, 3.4vw, 54px); }
.sec-nav.v209 .n5-center a { font-weight: 500; font-size: .93rem; }
.sec-nav.v209 .n5-first a:first-child { font-weight: 800; color: var(--brand-text); }
.sec-nav.v209 .n5-line .n5-row { min-height: 50px; }
/* 210 */
.sec-nav.v210 .n5-main { min-height: 76px; gap: 36px; }
.sec-nav.v210 .n5-bold { gap: 0 28px; }
.sec-nav.v210 .n5-bold a { font-size: 1.08rem; font-weight: 800; }
.sec-nav.v210 .n5-outs { display: inline-flex; gap: 18px; margin-right: 6px; }
.sec-nav.v210 .n5-outs a { font-size: .88rem; color: var(--muted); text-decoration: none; white-space: nowrap; }
.sec-nav.v210 .n5-end { gap: 4px; }
/* 211 */
.sec-nav.v211 .n5-main { min-height: 64px; padding-top: 6px; }
.sec-nav.v211 .n5-search { background: var(--bg-alt); border-color: transparent; border-radius: 8px; height: 38px; }
.sec-nav.v211 .n5-search input { width: 200px; }
.sec-nav.v211 .n5-row.n5-sub { min-height: 62px; align-items: flex-end; padding-bottom: 10px; }
.sec-nav.v211 .n5-tagged { gap: 0 30px; }
.sec-nav.v211 .n5-tagged a { padding-top: 18px; font-weight: 700; }
.sec-nav.v211 .n5-tag { position: absolute; left: 50%; top: -1px; transform: translateX(-50%); padding: 1px 8px; border-radius: 999px; font-size: 10px; font-weight: 700; line-height: 1.5; white-space: nowrap; background: var(--brand-soft); color: var(--brand-text); }
.sec-nav.v211 .n5-t2, .sec-nav.v211 .n5-t0 { background: var(--brand); color: var(--brand-contrast); }
.sec-nav.v211 .n5-cta.line { border-radius: 8px; height: 44px; padding: 0 26px; }
/* 212 */
.sec-nav.v212 .n5-darkline .n5-row { min-height: 36px; }
.sec-nav.v212 .n5-dot { font-weight: 700; color: var(--dark-text); letter-spacing: .02em; }
.sec-nav.v212 .n5-dot::before { content: ''; display: inline-block; width: 7px; height: 7px; margin-right: 8px; border-radius: 50%; background: var(--dark-ink); vertical-align: middle; }
.sec-nav.v212 .n5-main { min-height: 80px; }
.sec-nav.v212 .n5-mid { gap: 0 clamp(20px, 2.6vw, 40px); }
.sec-nav.v212 .n5-mid a { font-weight: 700; }
.sec-nav.v212 .n5-cta.ink { background: var(--dark-bg); border-color: var(--dark-bg); color: var(--dark-text); border-radius: 6px; height: 44px; }
/* 213 */
.sec-nav.n5-black { background: var(--dark-bg); }
.sec-nav.v213 .n5-main { min-height: 84px; }
.sec-nav.v213 .n5-dim a { font-weight: 400; color: var(--muted); }
.sec-nav.v213 .n5-dim .n5-out { color: var(--muted); }
.sec-nav.v213 .n5-cta.white { background: var(--dark-text); border-color: var(--dark-text); color: var(--dark-bg); border-radius: 999px; height: 44px; padding: 0 22px; }
/* 214 */
.sec-nav.v214 .n5-ticker { font-size: 13px; color: var(--dark-muted); }
.sec-nav.v214 .n5-ticker b { color: var(--dark-ink); margin-right: 6px; }
.sec-nav.v214 .n5-mini { margin-left: auto; flex: none; height: 24px; padding: 0 10px; display: inline-flex; align-items: center; border-radius: 4px; background: color-mix(in srgb, var(--dark-text) 16%, transparent); color: var(--dark-text); font-size: 11.5px; font-weight: 600; text-decoration: none; }
.sec-nav.v214 .n5-grid3 { min-height: 84px; }
.sec-nav.v214 .n5-grid3 .a-logo { font-size: 1.45rem; }
.sec-nav.v214 .n5-tabs { flex: none; width: auto; display: inline-flex;border: 1px solid var(--line); border-radius: 4px; overflow: hidden; }
.sec-nav.v214 .n5-tabs a { padding: 8px 16px; font-size: .84rem; font-weight: 600; color: var(--muted); text-decoration: none; white-space: nowrap; }
.sec-nav.v214 .n5-tabs a.on { background: var(--brand); color: var(--brand-contrast); }
.sec-nav.v214 .n5-infobox { display: grid; text-align: right; color: var(--text); text-decoration: none; line-height: 1.25; }
.sec-nav.v214 .n5-infobox small { font-size: 11.5px; color: var(--muted); }
.sec-nav.v214 .n5-infobox b { font-size: 1.3rem; font-weight: 800; color: var(--brand-text); }
.sec-nav.v214 .n5-lowline .n5-row { min-height: 60px; }
.sec-nav.v214 .n5-big { flex: 1; justify-content: space-between; gap: 0 20px; }
.sec-nav.v214 .n5-big a { font-size: 1.05rem; font-weight: 700; padding: 18px 0; }
.sec-nav.v214 .n5-big a[aria-current]::after { content: ''; position: absolute; left: -10px; right: -10px; bottom: 0; height: 3px; background: var(--brand); }
.sec-nav.v214 .n5-cta.soft { height: 60px; border-radius: 0; background: var(--brand-soft); border-color: transparent; color: var(--brand-text); padding: 0 24px; }
/* 215 */
.sec-nav.v215 .n5-grid3 { min-height: 64px; }
.sec-nav.v215 .a-logo { font-size: 1.05rem; }
.sec-nav.v215 .a-logo img { height: 28px; }
/* 216 */
.sec-nav.v216 .n5-bigband { background: var(--dark-bg); color: var(--dark-text); }
.sec-nav.v216 .n5-bigband .n5-row { min-height: 96px; gap: 14px 36px; }
.sec-nav.v216 .n5-bandh { flex: none; width: 4.2em; font-size: 1.6rem; font-weight: 800; line-height: 1.15; color: var(--dark-ink); }
.sec-nav.v216 .n5-bandt { flex: 1; min-width: 0; font-size: .92rem; color: var(--dark-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-nav.v216 .n5-bandb { flex: none; display: inline-flex; align-items: center; gap: 10px; height: 52px; padding: 0 20px; border: 1.5px solid color-mix(in srgb, var(--dark-text) 55%, transparent); border-radius: 8px; color: var(--dark-text); font-size: 1.05rem; font-weight: 700; text-decoration: none; }
.sec-nav.v216 .n5-grid3 { min-height: 56px; }
.sec-nav.v216 .a-logo { font-size: 1.05rem; }
.sec-nav.v216 .a-logo img { height: 28px; }
/* 217 */
.sec-nav.v217 { border-bottom: 2px solid var(--text); }
.sec-nav.v217 .n5-main { min-height: 96px; align-items: stretch; }
.sec-nav.v217 .n5-main > .a-logo { align-self: center; }
.sec-nav.v217 .n5-stack { margin-left: auto; display: flex; flex-direction: column; justify-content: space-between; align-items: flex-end; gap: 8px; padding: 10px 0 8px; min-width: 0; }
.sec-nav.v217 .n5-sq { height: 28px; border-radius: 0; border-width: 1px; padding-left: 10px; }
.sec-nav.v217 .n5-sq input { width: 130px; font-size: .8rem; }
.sec-nav.v217 .n5-boxlink, .sec-nav.v217 .n5-cta.box { display: inline-flex; align-items: center; height: 28px; padding: 0 10px; border: 1px solid var(--line); border-radius: 0; background: var(--bg); color: var(--muted); font-size: 12px; font-weight: 500; }
.sec-nav.v217 .n5-small { gap: 4px; }
.sec-nav.v217 .n5-bars { gap: 0; }
.sec-nav.v217 .n5-bars a { padding: 6px clamp(14px, 2vw, 26px); font-size: 1rem; }
.sec-nav.v217 .n5-bars a:last-child { padding-right: 0; }
.sec-nav.v217 .n5-bars a + a::before { content: ''; position: absolute; left: 0; top: 50%; height: 12px; margin-top: -6px; border-left: 1px solid var(--line); }
/* 218 */
.sec-nav.v218 .n5-main { min-height: 84px; }
.sec-nav.v218 nav.n5-menu { gap: 0 clamp(18px, 2.4vw, 34px); }
.sec-nav.v218 .n5-hot { display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 16px; border-radius: 999px; background: var(--dark-ink); color: var(--dark-ink-contrast); font-size: .85rem; font-weight: 700; text-decoration: none; white-space: nowrap; max-width: 220px; overflow: hidden; text-overflow: ellipsis; }
.sec-nav.v218 .n5-hot small { font-size: 9.5px; font-weight: 800; letter-spacing: .04em; }
.sec-nav.v218 .n5-cta.line { height: 38px; font-size: .85rem; padding: 0 14px; gap: 6px; }
/* 219 */
.sec-nav.v219 .n5-tiny { display: inline-flex; align-items: center; }
.sec-nav.v219 .n5-tiny a { font-size: 10.5px; font-weight: 700; letter-spacing: .06em; color: var(--muted); text-decoration: none; padding: 0 9px; }
.sec-nav.v219 .n5-tiny a + a, .sec-nav.v219 .n5-tiny + .n5-tiny a { border-left: 1px solid var(--line); }
.sec-nav.v219 .n5-main { min-height: 80px; border-bottom: 1px solid var(--line); }
.sec-nav.v219 .n5-brand { display: inline-flex; flex-direction: column; gap: 2px; flex: none; }
.sec-nav.v219 .n5-brand small { font-size: 10.5px; letter-spacing: .08em; color: var(--muted); }
.sec-nav.v219 .n5-mid { gap: 0 clamp(18px, 2.2vw, 30px); }
.sec-nav.v219 .n5-mid a { font-size: .9rem; font-weight: 500; }
/* 220 */
.sec-nav.v220 .n5-split { display: grid; grid-template-columns: minmax(220px, 32%) 1fr; min-height: 96px; }
.sec-nav.v220 .n5-pane { position: relative; display: flex; align-items: center; gap: 24px; padding: 0 clamp(20px, 3vw, 44px); min-width: 0; }
.sec-nav.v220 .n5-dark { isolation: isolate; overflow: visible; background: var(--dark-bg); --text: var(--dark-text); --muted: var(--dark-muted); --line: color-mix(in srgb, var(--dark-text) 16%, transparent); }
.sec-nav.v220 .n5-dark .n5-bg { opacity: .4; }
.sec-nav.v220 .n5-wide { flex: 1; justify-content: space-between; gap: 0 20px; }
.sec-nav.v220 .n5-wide a { font-size: .8rem; font-weight: 500; letter-spacing: .22em; color: var(--dark-text); }
.sec-nav.v220 .n5-wide a[aria-current] { color: var(--dark-ink); }
.sec-nav.v220 .n5-kebab summary { width: 32px; padding: 0 14px; gap: 4px; }
.sec-nav.v220 .n5-kebab summary i { width: 4px; height: 4px; border-radius: 50%; }
.sec-nav.v220 nav.n5-drawer { background: var(--dark-bg); }
/* 221 */
.sec-nav.v221 .n5-main { min-height: 72px; }
.sec-nav.v221 .n5-pick { position: relative; flex: none; padding-left: 14px; border-left: 1px solid var(--line); }
.sec-nav.v221 .n5-pick summary { list-style: none; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; font-size: .85rem; font-weight: 600; color: var(--muted); white-space: nowrap; }
.sec-nav.v221 .n5-pick summary::-webkit-details-marker { display: none; }
.sec-nav.v221 .n5-pickbox { position: absolute; left: 0; top: calc(100% + 14px); z-index: 30; display: grid; gap: 8px; width: max-content; max-width: 300px; padding: 14px 18px; background: var(--bg); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow-hover); font-size: .85rem; color: var(--muted); }
.sec-nav.v221 .n5-pickbox .n5-txt { white-space: normal; }
.sec-nav.v221 .n5-mid { gap: 0 clamp(20px, 2.6vw, 40px); }

@media (max-width: 860px) {
  .sec-nav.n5 .n5-row { flex-wrap: wrap; gap: 8px 14px; min-height: 0; padding-top: 10px; padding-bottom: 10px; }
  .sec-nav.n5 .n5-row nav.n5-menu { order: 5; flex: 1 0 100%; justify-content: flex-start; gap: 0 22px; overflow-x: auto; scrollbar-width: none; padding: 2px 0; }
  .sec-nav.n5 .n5-row nav.n5-menu::-webkit-scrollbar { display: none; }
  .sec-nav.n5 .n5-row > .n5-ic:last-child, .sec-nav.n5 .n5-mid + .n5-ic:last-child, .sec-nav.n5 .n5-mid + .n5-cta:last-child { margin-left: auto; }
  .sec-nav.n5 .n5-cta { height: 36px; padding: 0 14px; font-size: .88rem; }
  .sec-nav.n5 .n5-grid3 { flex-wrap: nowrap; }
  .sec-nav.v202 .n5-qi { width: 60px; font-size: 11px; }
  .sec-nav.v202 .n5-qic { width: 38px; height: 38px; }
  .sec-nav.v209 .n5-wide { order: 4; flex: 1 0 100%; max-width: none; }
  .sec-nav.v211 .n5-row.n5-sub { align-items: center; padding-bottom: 8px; }
  .sec-nav.v211 .n5-tagged { padding-top: 4px !important; }
  .sec-nav.v214 .n5-lowline .n5-row { flex-wrap: nowrap; }
  .sec-nav.v214 .n5-lowline nav.n5-menu { flex: 1 1 auto; order: 0; }
  .sec-nav.v214 .n5-big a { padding: 12px 0; font-size: .98rem; }
  .sec-nav.v214 .n5-cta.soft { height: 44px; padding: 0 14px; }
  .sec-nav.v216 .n5-bandh { font-size: 1.2rem; }
  .sec-nav.v217 .n5-stack { margin-left: 0; flex: 1 0 100%; align-items: flex-start; padding: 0; }
  .sec-nav.v217 .n5-stack { justify-content: flex-start; }
  .sec-nav.v217 .n5-stack nav.n5-menu { width: 100%; flex: none; }
  .sec-nav.v217 .n5-bars a:first-child { padding-left: 0; }
  .sec-nav.v220 .n5-split { grid-template-columns: 1fr; min-height: 0; }
  .sec-nav.v220 .n5-pane { min-height: 60px; padding: 0 20px; }
  .sec-nav.v220 .n5-dark nav.n5-menu { order: 0; flex: 1 1 auto; justify-content: flex-start; gap: 0 22px; overflow-x: auto; scrollbar-width: none; }
}
@media (max-width: 720px) {
  .sec-nav.n5 .n5-hide-m { display: none !important; }
  .sec-nav.n5 .n5-row .a-logo { font-size: 1.12rem; }
  .sec-nav.n5 .n5-small { font-size: 12px; gap: 4px 12px; }
  .sec-nav.v201 .n5-top .n5-small { flex: 1 1 100%; }
  .sec-nav.v201 .n5-top .n5-txt:first-child { flex: 1 1 100%; }
  .sec-nav.v201 .n5-sns { display: none; }
  .sec-nav.v202 .n5-quick { gap: 4px; }
  .sec-nav.v202 .n5-qi { width: 52px; }
  .sec-nav.v203 .n5-dots { display: none; }
  .sec-nav.v205 .n5-search { flex: 1 1 auto; }
  .sec-nav.v205 .n5-search input { width: 100%; }
  .sec-nav.v205 .n5-r { flex: 1 1 auto; }
  .sec-nav.v206 .n5-promo .n5-row { flex-wrap: nowrap; justify-content: flex-start; overflow-x: auto; scrollbar-width: none; }
  .sec-nav.v206 .n5-pill { display: none; }
  .sec-nav.v207 .n5-strip { gap: 0 18px; }
  .sec-nav.v207 .n5-tall { min-height: 0; }
  .sec-nav.v211 .n5-main .n5-search { flex: 1 1 100%; order: 4; }
  .sec-nav.v211 .n5-search input { width: 100%; flex: 1; }
  .sec-nav.v211 .n5-tagged a { padding-top: 6px; }
  .sec-nav.v211 .n5-tag { position: static; transform: none; margin-left: 2px; }
  .sec-nav.v211 .n5-cta.line { height: 36px; padding: 0 14px; }
  .sec-nav.v211 .n5-sub > .n5-end { order: 1; margin-left: 0; }
  .sec-nav.v214 .n5-grid3 { grid-template-columns: 1fr; justify-items: center; gap: 8px; min-height: 0; }
  .sec-nav.v214 .n5-grid3 > .n5-left, .sec-nav.v214 .n5-grid3 > .n5-end { justify-self: center; }
  .sec-nav.v214 .n5-grid3 > .n5-end { margin-left: 0; }
  .sec-nav.v214 .n5-infobox { text-align: center; }
  .sec-nav.v214 .n5-infobox b { font-size: 1.1rem; }
  .sec-nav.v214 .n5-util { display: none; }
  .sec-nav.v214 .n5-lowline .n5-row { flex-wrap: wrap; }
  .sec-nav.v214 .n5-lowline nav.n5-menu { flex: 1 0 100%; }
  .sec-nav.v214 .n5-cta.soft { flex: 1 0 100%; justify-content: center; height: 40px; order: 6; }
  .sec-nav.v214 .n5-big { justify-content: flex-start; }
  .sec-nav.v216 .n5-bigband .n5-row { flex-wrap: wrap; min-height: 0; padding-top: 12px; padding-bottom: 12px; gap: 6px 14px; }
  .sec-nav.v216 .n5-bandh { width: auto; font-size: 1.05rem; }
  .sec-nav.v216 .n5-bandt { flex: 1 1 0; }
  .sec-nav.v216 .n5-bandb { flex: 1 0 100%; justify-content: center; height: 40px; font-size: .92rem; }
  .sec-nav.v217 .n5-small { flex-wrap: wrap; }
  .sec-nav.v217 .n5-sq { flex: 1 1 100%; }
  .sec-nav.v217 .n5-sq input { width: 100%; flex: 1; }
  .sec-nav.v218 .n5-end { flex: 1 0 100%; order: 6; margin-left: 0; }
  .sec-nav.v218 .n5-hot { max-width: 60%; }
  .sec-nav.v219 .n5-util { display: none; }
  .sec-nav.v219 .n5-cta { margin-left: auto; }
  .sec-nav.v221 .n5-left { flex: 1 1 auto; }
  .sec-nav.v221 .n5-pick summary { font-size: .8rem; }
  .sec-nav.v221 .n5-pickbox { max-width: calc(100vw - 40px); }
}`;

export default {
  blocks: [],
  shapes: [{ type: '상단메뉴', variants: NAV, css: NAV_CSS }],
  covered: [
    // 같은 모양 (기존 상단메뉴 모양과 사실상 같음)
    C(56, 7772, 1, '상단메뉴#31'), C(72, 1332, 1, '상단메뉴#32'),
    C(58, 144, 1, '상단메뉴#15'), C(66, 275, 1, '상단메뉴#15'),
    C(59, 533, 1, '상단메뉴#21'), C(87, 4560, 1, '상단메뉴#21'),
    C(82, 2694, 1, '상단메뉴#11'), C(84, 2789, 1, '상단메뉴#24'), C(88, 4700, 1, '상단메뉴#16'),
    // 제외 (다른 영역이거나 팝업에 가려 메뉴 모양을 알 수 없음)
    C(70, 667, 1, '제외:다른 영역(메인배너)'), C(75, 1755, 1, '제외:다른 영역(메인배너)'),
    C(90, 4891, 1, '제외:다른 영역(메인배너)'), C(91, 4833, 1, '제외:다른 영역(메인배너)'),
    C(60, 2744, 1, '제외:다른 영역(띠배너)'), C(73, 1473, 1, '제외:다른 영역(띠배너)'),
    C(62, 4361, 1, '제외:다른 영역(학원소개)'), C(85, 4444, 1, '제외:다른 영역(학원소개)'),
    C(69, 1173, 1, '제외:다른 영역(상담신청)'), C(86, 4449, 1, '제외:다른 영역(지도)'),
    C(95, 5897, 1, '제외:다른 영역(강사소개)'), C(99, 8545, 1, '제외:다른 영역(합격실적)'),
    C(79, 2558, 1, '제외:팝업에 가림'), C(92, 5259, 1, '제외:팝업에 가림'), C(93, 5327, 1, '제외:팝업에 가림'),
  ],
};
