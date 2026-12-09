// T-104 모양 늘리기 묶음 (a-menu). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md.
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// T-105 맡은 일: 상단메뉴 14~35 (조사 kinds['상단메뉴'] 반복 군집 30가지 기준), 새 블록 '하위메뉴탭' 1~3.
// 근거: crawler-data/design-assets/analysis2/variants_r0.12.json. 모양(배치·줄 수·버튼 자리)만 참고했고
// 학원 실제 로고·사진·문구는 쓰지 않았다. 내용은 모두 props·학원 정보에서 오고, 빈 값이면 그 조각을 뺀다.
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { 상단메뉴 } from '../sections.js';

// 새 모양이 읽는 입력. 버튼글자·버튼링크·윗띠는 top10/w1 이 먼저 더했으면 그것을 그대로 쓴다(덮어쓰지 않음).
const addInputs = (def, more) => { for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(상단메뉴, {
  버튼글자: { label: '오른쪽 버튼 글자 (비우면 "상담 신청")', type: 'text' },
  버튼링크: { label: '오른쪽 버튼 이동할 곳', type: 'link' },
  윗띠: { label: '맨 위 얇은 안내 띠 글 (비우면 띠 없음)', type: 'text' },
});

// ───────── 작은 도우미 ─────────
const asList = (v) => (Array.isArray(v) ? v : []);
const text = (v) => (v == null ? '' : String(v));
const join = (...xs) => xs.filter(Boolean).join('');
const items = (p) => asList(p.메뉴).filter((m) => m && !isBlank(m.글자));
const linkHtml = (m, inner) => `<a href="${esc(safeUrl(m.링크))}"${m.현재 ? ' aria-current="page"' : ''}>${inner ?? esc(m.글자)}</a>`;
const links = (p) => items(p).map((m) => linkHtml(m)).join('');
const menu = (c, cls = '') => `<nav class="nx-menu${cls ? ` ${cls}` : ''}" aria-label="주 메뉴">${links(c.props)}</nav>`;
const logo = (c) => c.atom('로고', 3, {});
const box = (cls, inner) => (inner ? `<div class="${cls}">${inner}</div>` : '');
const row = (inner, cls = '') => `<div class="nx-row${cls ? ` ${cls}` : ''}">${inner}</div>`;
const head = (id, inner, extra = '') => `<header class="sec-nav v${id} nx${extra ? ` ${extra}` : ''}">${inner}</header>`;

const phoneOf = (c) => text(c.academy.전화).trim();
const tel = (c, label = '', cls = 'nx-tel') => {
  const n = phoneOf(c);
  return n ? `<a class="${cls}" href="${esc(telHref(n))}">${label ? `<small>${esc(label)}</small>` : ''}<b>${esc(n)}</b></a>` : '';
};
const kakao = (c, label = '카카오톡 상담', cls = 'nx-kakao') => (isBlank(c.academy.카카오채널) ? '' : `<a class="${cls}" href="${esc(safeUrl(c.academy.카카오채널))}" rel="noopener">${esc(label)}</a>`);
const hours = (c) => (isBlank(c.academy.운영시간) ? '' : `<span class="nx-hours">${esc(c.academy.운영시간)}</span>`);
const band = (c) => (isBlank(c.props.윗띠) ? '' : `<span class="nx-note">${esc(c.props.윗띠)}</span>`);
const ctaLabel = (c) => c.props.버튼글자 ?? '상담 신청';
const ctaLink = (c) => c.props.버튼링크 || '#consult';
const cta = (c, cls = '', inner) => (isBlank(ctaLabel(c)) ? '' : `<a class="nx-cta${cls ? ` ${cls}` : ''}" href="${esc(safeUrl(ctaLink(c)))}">${inner ?? esc(ctaLabel(c))}</a>`);
const subject = (c) => { const s = c.academy.과목; const t = Array.isArray(s) ? s.filter((x) => !isBlank(x)).slice(0, 3).join('·') : text(s); return isBlank(t) ? '' : `<span class="nx-chip">${esc(t)}</span>`; };
const photoOf = (v) => { const f = (Array.isArray(v) ? v : isBlank(v) ? [] : [v])[0]; return !f ? '' : typeof f === 'string' ? f : text(f.그림); };
/** 전체 메뉴 펼침(세 줄 단추). label 을 주면 글자 단추 */
const burger = (c, cls = '', label = '') => (items(c.props).length === 0 ? ''
  : `<details class="nx-burger${cls ? ` ${cls}` : ''}"><summary aria-label="전체 메뉴 열기">${label ? `<span class="nx-bars" aria-hidden="true"><i></i><i></i><i></i></span>${esc(label)}` : '<i></i><i></i><i></i>'}</summary><nav class="nx-drawer" aria-label="전체 메뉴">${links(c.props)}${tel(c, '상담전화')}</nav></details>`);
const SVG = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  tel: SVG('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
  chat: SVG('<path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z"/>'),
  pen: SVG('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
};

// ───────── 상단메뉴 14~35 ─────────
const NAV = [
  // 군집 0 (61곳): 로고 왼쪽, 오른쪽에 위 연락 줄 + 아래 메뉴가 세로로 쌓인 묶음
  { id: 14, name: '오른쪽 연락+메뉴 묶음', 묶음: '연락처 강조', usage: 61, source: 'shots/b6fc31825e4e/p1_s00.jpg',
    html: (c) => head(14, row(logo(c) + `<div class="nx-stack">${box('nx-small', join(hours(c), tel(c, '상담전화')))}${menu(c)}</div>`)) },
  // 군집 2 (23곳): 어두운 바탕, 로고 왼쪽, 메뉴는 오른쪽에 넓은 간격
  { id: 15, name: '어두운 바탕 넓은 메뉴', 묶음: '어두운·색 바탕', usage: 23, source: 'shots/d6a2f44224b3/p0_s00.jpg',
    html: (c) => head(15, row(logo(c) + menu(c)), 'nx-ink') },
  // 군집 4 (6곳): 가운데 넓은 메뉴 + 오른쪽 둥근(알약) 버튼
  { id: 16, name: '오른쪽 둥근 버튼', 묶음: '버튼 강조', usage: 6, source: 'shots/63777222a374/p2_s00.jpg',
    html: (c) => head(16, row(logo(c) + menu(c) + box('nx-end', cta(c)))) },
  // 군집 5 (5곳): 연한 바탕, 메뉴가 로고 바로 옆에 붙음
  { id: 17, name: '로고 옆에 붙은 메뉴', 묶음: '한 줄 메뉴', usage: 5, source: 'shots/ba57207af294/p0_s00.jpg',
    html: (c) => head(17, row(logo(c) + menu(c))) },
  // 군집 6 (4곳): 맨 위 색 선 + 회색 전화 띠, 아래 로고 / 오른쪽 메뉴
  { id: 18, name: '윗줄 전화 띠', 묶음: '윗줄 띠', usage: 4, source: 'shots/1b7ed0e77ce0/p0_s00.jpg',
    html: (c) => { const top = join(band(c), tel(c, '상담전화'), hours(c)); return head(18, (top ? `<div class="nx-band">${row(top)}</div>` : '') + row(logo(c) + menu(c), 'nx-main')); } },
  // 군집 7 (4곳): 위에 작은 탭(버튼) + 연락, 아래 로고 + 과목 칩 / 오른쪽 메뉴
  { id: 19, name: '윗줄 작은 탭 + 과목 칩', 묶음: '윗줄 띠', usage: 4, source: 'shots/c14b8e08649d/p0_s01.jpg',
    html: (c) => { const top = join(box('nx-small', join(cta(c, 'sm'), kakao(c))), box('nx-small nx-r', tel(c, '상담전화'))); return head(19, (top ? row(top, 'nx-top') : '') + row(logo(c) + subject(c) + menu(c), 'nx-main')); } },
  // 군집 8 (4곳)·15 (2곳): 메뉴를 펼쳐 놓은 큰 카드판 + 오른쪽 안내 카드
  { id: 20, name: '펼친 메뉴 카드판', 묶음: '전체메뉴 펼침', usage: 4, source: 'shots/2c06c61912ec/p0_s01.jpg',
    html: (c) => {
      const cards = items(c.props).map((m) => linkHtml(m, `<span>${esc(m.글자)}</span><i aria-hidden="true">→</i>`)).join('');
      const info = join(tel(c, '상담전화'), hours(c));
      const aside = info || ctaLabel(c) ? `<aside class="nx-info"><b class="nx-info-h">상담 안내</b>${info}${cta(c)}</aside>` : '';
      return head(20, row(logo(c) + box('nx-end', tel(c))) + (cards || aside ? `<div class="nx-panel">${row((cards ? `<nav class="nx-cards" aria-label="주 메뉴">${cards}</nav>` : '') + aside)}</div>` : ''));
    } },
  // 군집 9 (3곳): 학원 사진 위에 투명하게 겹친 메뉴 (사진이 없으면 진한 색)
  { id: 21, name: '학원 사진 위 메뉴', 묶음: '어두운·색 바탕', usage: 3, source: 'shots/105aae7f4fe6/p0_s01.jpg',
    html: (c) => { const img = photoOf(c.academy.사진); return head(21, (img ? `<img class="nx-bgimg" src="${esc(safeUrl(img))}" alt="" aria-hidden="true">` : '') + row(logo(c) + menu(c) + box('nx-end', cta(c, 'line'))), 'nx-ink'); } },
  // 군집 10 (3곳): 왼쪽 세 줄 단추 + 바로가기 둘, 가운데 로고, 오른쪽 전화·버튼
  { id: 22, name: '햄버거 + 가운데 로고', 묶음: '전체메뉴 펼침', usage: 3, source: 'shots/0ff95c6591c0/p0_s00.jpg',
    html: (c) => {
      const quick = items(c.props).slice(0, 2).map((m) => linkHtml(m)).join('');
      return head(22, row(`<div class="nx-left">${burger(c)}${quick ? `<nav class="nx-quick" aria-label="바로가기">${quick}</nav>` : ''}</div>${logo(c)}<div class="nx-end">${join(tel(c, '', 'nx-tel nx-hide-m'), cta(c, 'line sm'))}</div>`));
    } },
  // 군집 14 (2곳, 36장): 위 안내 줄, 가운데 큰 로고, 아래 메뉴가 줄 전체에 고르게
  { id: 23, name: '가운데 로고 + 아래 고른 메뉴', 묶음: '두 줄 메뉴', usage: 2, source: 'shots/21180ac7cd53/p2_s00.jpg',
    html: (c) => { const top = join(box('nx-small', band(c) || hours(c)), box('nx-small nx-r', join(tel(c, '상담전화'), kakao(c)))); return head(23, (top ? row(top, 'nx-top') : '') + row(logo(c), 'nx-logo') + `<div class="nx-line">${row(menu(c))}</div>`); } },
  // 군집 16 (2곳): 세 줄 단추·가운데 로고·전화 한 줄 + 가운데 모인 메뉴 줄
  { id: 24, name: '로고 가운데 + 메뉴 줄', 묶음: '두 줄 메뉴', usage: 2, source: 'shots/fcd51a15a2f5/p0_s00.jpg',
    html: (c) => head(24, row(`<div class="nx-left">${burger(c)}</div>${logo(c)}<div class="nx-end">${tel(c, '', 'nx-tel nx-hide-m') || cta(c, 'line sm')}</div>`, 'nx-grid3') + `<div class="nx-line">${row(menu(c))}</div>`) },
  // 군집 18 (2곳): 오른쪽에 카톡 상담 + 전화 버튼 두 개
  { id: 25, name: '카톡·전화 버튼 두 개', 묶음: '연락처 강조', usage: 2, source: 'shots/81781560e6d7/p0_s00.jpg',
    html: (c) => { const n = phoneOf(c); const t = n ? `<a class="nx-cta" href="${esc(telHref(n))}">${ICON.tel}<span>${esc(n)}</span></a>` : ''; const k = kakao(c, '카톡 상담', 'nx-cta soft'); return head(25, row(logo(c) + menu(c) + box('nx-end', join(k, t) || cta(c)))); } },
  // 군집 19 (2곳): 위 로고 + 카톡·큰 전화, 아래 '전체메뉴' 단추 + 메뉴 + 글자 링크
  { id: 26, name: '위 연락, 아래 전체메뉴', 묶음: '두 줄 메뉴', usage: 2, source: 'shots/9d58f4f253d3/p0_s01.jpg',
    html: (c) => head(26, row(logo(c) + box('nx-end', join(kakao(c), tel(c, '', 'nx-tel big')))) + `<div class="nx-line">${row(burger(c, 'nx-all', '전체메뉴') + menu(c) + box('nx-end', cta(c, 'text')), 'nx-row2')}</div>`) },
  // 군집 20 (2곳): 진한 색 윗띠(연락) + 로고·넓게 펼친 메뉴·세 줄 단추
  { id: 27, name: '색 윗띠 + 햄버거', 묶음: '윗줄 띠', usage: 2, source: 'shots/480bfcbf494c/p0_s00.jpg',
    html: (c) => { const top = join(band(c), box('nx-small nx-r', join(hours(c), tel(c), kakao(c)))); return head(27, (top ? `<div class="nx-band">${row(top)}</div>` : '') + row(logo(c) + menu(c) + burger(c, 'right'), 'nx-main')); } },
  // 군집 22 (2곳): 가운데 로고 양옆에 안내 상자(운영시간·상담전화), 아래 메뉴 줄
  { id: 28, name: '가운데 로고 + 양옆 안내', 묶음: '연락처 강조', usage: 2, source: 'shots/beb47dcc7165/p0_s00.jpg',
    html: (c) => {
      const l = isBlank(c.academy.운영시간) ? '<span></span>' : `<div class="nx-card"><small>운영시간</small>${hours(c)}</div>`;
      const r = phoneOf(c) ? `<div class="nx-card nx-r">${tel(c, '상담전화')}</div>` : '<span></span>';
      return head(28, row(l + logo(c) + r, 'nx-grid3') + `<div class="nx-line">${row(menu(c))}</div>`);
    } },
  // 군집 29 (2곳): 주색 바탕, 흐린 메뉴, 흰 알약 버튼 + 세 줄 단추
  { id: 29, name: '주색 바탕 + 흰 둥근 버튼', 묶음: '어두운·색 바탕', usage: 2, source: 'shots/bafd54d70f9a/p0_s01.jpg',
    html: (c) => head(29, row(logo(c) + menu(c) + box('nx-end', join(cta(c, 'sm'), burger(c, 'right')))), 'nx-ink') },
  // 1곳 모양: 메뉴 오른쪽에 테두리 버튼(전화) + 채운 버튼, 지금 메뉴는 밑줄
  { id: 30, name: '테두리·채움 버튼 두 개', 묶음: '버튼 강조', usage: 1, source: 'shots/5e64c6a07d48/p2_s04.jpg',
    html: (c) => head(30, row(logo(c) + menu(c) + box('nx-end', join(phoneOf(c) ? `<a class="nx-cta line" href="${esc(telHref(phoneOf(c)))}">${esc(phoneOf(c))}</a>` : '', cta(c))))) },
  // 1곳 모양: 메뉴마다 아래 꺾쇠, 오른쪽 둥근 네모 버튼 + 네모 전화 단추
  { id: 31, name: '꺾쇠 메뉴 + 네모 버튼', 묶음: '한 줄 메뉴', usage: 1, source: 'shots/eca59f796ac9/p0_s00.jpg',
    html: (c) => head(31, row(logo(c) + menu(c) + box('nx-end', join(cta(c, 'box'), phoneOf(c) ? `<a class="nx-sq" href="${esc(telHref(phoneOf(c)))}" aria-label="전화 ${esc(phoneOf(c))}">${ICON.tel}</a>` : '')))) },
  // 1곳 모양: 아래 줄 메뉴가 서류철 탭 모양, 지금 메뉴는 주색 탭
  { id: 32, name: '서류철 탭 메뉴', 묶음: '두 줄 메뉴', usage: 1, source: 'shots/9bec0f072e66/p0_s00.jpg',
    html: (c) => head(32, row(logo(c) + box('nx-end', join(tel(c, '상담전화', 'nx-tel nx-hide-m'), cta(c, 'sm'))), 'nx-main') + `<div class="nx-tabline">${row(menu(c, 'nx-tabs'))}</div>`) },
  // 1곳 모양: 가운데 로고 줄 + 아래 줄에 동그란 메뉴 단추·메뉴·알약 안내 링크
  { id: 33, name: '동그란 메뉴 단추 + 알약 안내', 묶음: '전체메뉴 펼침', usage: 1, source: 'shots/311fca87eb6a/p0_s00.jpg',
    html: (c) => head(33, row(`<span>${tel(c, '', 'nx-tel nx-hide-m')}</span>${logo(c)}<div class="nx-end">${kakao(c, '카톡 상담')}</div>`, 'nx-grid3') + `<div class="nx-line">${row(burger(c, 'nx-round') + menu(c) + box('nx-end', cta(c, 'promo', `${esc(ctaLabel(c))}<i aria-hidden="true">›</i>`)), 'nx-row2')}</div>`) },
  // 1곳 모양: 오른쪽에 아이콘 + 작은 글 바로가기 (전화·카톡·상담)
  { id: 34, name: '오른쪽 아이콘 바로가기', 묶음: '연락처 강조', usage: 1, source: 'shots/708e5da014ed/p0_s00.jpg',
    html: (c) => {
      const n = phoneOf(c);
      const icons = join(
        n ? `<a class="nx-ico" href="${esc(telHref(n))}">${ICON.tel}<span>전화</span></a>` : '',
        isBlank(c.academy.카카오채널) ? '' : `<a class="nx-ico" href="${esc(safeUrl(c.academy.카카오채널))}" rel="noopener">${ICON.chat}<span>카톡</span></a>`,
        isBlank(ctaLabel(c)) ? '' : `<a class="nx-ico" href="${esc(safeUrl(ctaLink(c)))}">${ICON.pen}<span>${esc(ctaLabel(c))}</span></a>`,
      );
      return head(34, row(logo(c) + menu(c) + box('nx-end', icons)));
    } },
  // 군집 19 (2곳)의 오른쪽 큰 전화번호만 살린 한 줄
  { id: 35, name: '오른쪽 큰 전화번호', 묶음: '연락처 강조', usage: 2, source: 'shots/9d58f4f253d3/p0_s01.jpg',
    html: (c) => { const n = phoneOf(c); return head(35, row(logo(c) + menu(c) + box('nx-end', n ? `<a class="nx-bigtel" href="${esc(telHref(n))}">${ICON.tel}<span><small>상담문의</small><b>${esc(n)}</b></span></a>` : cta(c)))); } },
];

const NAV_CSS = `/* 상단메뉴 14~35 공통 (T-105) */
.sec-nav.nx .nx-row { max-width: var(--width); margin: 0 auto; padding: 0 20px; display: flex; align-items: center; gap: 24px; min-height: 76px; }
.sec-nav.nx nav.nx-menu { display: flex; align-items: center; flex: 0 1 auto; flex-wrap: nowrap; gap: 4px 28px; min-width: 0; }
.sec-nav.nx .nx-menu a { white-space: nowrap; padding: 6px 0; font-size: .97rem; }
.sec-nav.nx .nx-end { margin-left: auto; display: flex; align-items: center; gap: 10px; flex: none; }
.sec-nav.nx .nx-small { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 16px; font-size: 12.5px; color: var(--muted); min-width: 0; }
.sec-nav.nx .nx-small a { color: inherit; text-decoration: none; }
.sec-nav.nx .nx-small a.nx-cta { color: var(--brand-contrast); } /* 작은 줄 안 버튼도 바탕색 대비 글자 */
.sec-nav.nx .nx-small a.nx-cta:is(.line, .text) { color: var(--brand-text); }
.sec-nav.nx .nx-r { margin-left: auto; justify-content: flex-end; }
.sec-nav.nx .nx-note { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-nav.nx .nx-tel { display: inline-flex; align-items: baseline; gap: 6px; color: var(--text); text-decoration: none; white-space: nowrap; }
.sec-nav.nx .nx-tel small { font-size: .85em; font-weight: 500; color: var(--muted); }
.sec-nav.nx .nx-tel b { font-weight: 700; }
.sec-nav.nx .nx-kakao { color: var(--text); text-decoration: none; font-weight: 600; white-space: nowrap; }
.sec-nav.nx .nx-cta { display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 18px; border-radius: var(--btn-radius); border: 1.5px solid var(--brand); background: var(--brand); color: var(--brand-contrast); font-weight: 700; font-size: .93rem; text-decoration: none; white-space: nowrap; transition: filter .15s; }
.sec-nav.nx .nx-cta:hover { filter: brightness(.93); }
.sec-nav.nx .nx-cta.line { background: transparent; color: var(--brand-text); border-color: var(--brand-text); }
.sec-nav.nx .nx-cta.sm { height: 32px; padding: 0 14px; font-size: .85rem; }
.sec-nav.nx .nx-cta.text { height: auto; padding: 0; border: 0; background: none; color: var(--brand-text); }
.sec-nav.nx .nx-chip { flex: none; padding: 6px 12px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); box-shadow: var(--shadow); font-size: .85rem; font-weight: 700; color: var(--text); white-space: nowrap; }
.sec-nav.nx .nx-line { border-top: 1px solid var(--line); }
.sec-nav.nx .nx-grid3 { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); }
.sec-nav.nx .nx-grid3 > .nx-end { justify-self: end; }
.sec-nav.nx .nx-left { display: flex; align-items: center; gap: 18px; min-width: 0; }
/* 세 줄 단추 + 펼친 메뉴 */
.sec-nav.nx .nx-burger { position: relative; flex: none; }
.sec-nav.nx .nx-burger summary { list-style: none; cursor: pointer; width: 40px; height: 40px; display: grid; align-content: center; gap: 5px; padding: 0 8px; }
.sec-nav.nx .nx-burger summary::-webkit-details-marker { display: none; }
.sec-nav.nx .nx-burger summary i { display: block; height: 2px; border-radius: 2px; background: var(--text); }
.sec-nav.nx nav.nx-drawer { position: absolute; left: 0; top: calc(100% + 8px); z-index: 30; display: flex; flex-direction: column; flex-wrap: nowrap; gap: 2px; width: max-content; min-width: 220px; padding: 12px 18px; background: var(--bg); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow-hover); }
.sec-nav.nx .nx-burger.right nav.nx-drawer { left: auto; right: 0; }
.sec-nav.nx nav.nx-drawer a { padding: 8px 0; }
.sec-nav.nx nav.nx-drawer .nx-tel { margin-top: 6px; padding-top: 12px; border-top: 1px solid var(--line); }
/* 어두운·색 바탕: 지금·올린 메뉴는 밑줄 (주색 글이 바탕에 묻히지 않게) */
.sec-nav.nx-ink .nx-row nav a:hover, .sec-nav.nx-ink .nx-row nav a[aria-current] { color: var(--text); text-decoration: underline; text-underline-offset: 7px; text-decoration-thickness: 2px; }

/* 14: 오른쪽에 연락 줄 + 메뉴를 세로로 */
.sec-nav.v14 .nx-row { min-height: 88px; }
.sec-nav.v14 .nx-stack { margin-left: auto; display: flex; flex-direction: column; align-items: flex-end; gap: 6px; min-width: 0; padding: 10px 0; }
.sec-nav.v14 .nx-small .nx-tel b { color: var(--brand-text); font-size: 1.05rem; }
/* 15: 어두운 바탕, 메뉴 오른쪽 넓게 */
.sec-nav.v15 { --text: var(--dark-text); --muted: var(--dark-muted); --line: color-mix(in srgb, var(--dark-text) 14%, transparent); background: var(--dark-bg); border-bottom-color: var(--line); }
.sec-nav.v15 .nx-row { min-height: 96px; }
.sec-nav.v15 nav.nx-menu { margin-left: auto; gap: 0 clamp(28px, 5vw, 88px); }
/* 16: 가운데 넓은 메뉴 + 알약 버튼 */
.sec-nav.v16 .nx-row { min-height: 92px; }
.sec-nav.v16 nav.nx-menu { flex: 1; justify-content: center; gap: 0 clamp(24px, 3.6vw, 60px); }
.sec-nav.v16 .nx-menu a { font-size: 1.05rem; }
.sec-nav.v16 .nx-cta { height: 48px; padding: 0 30px; border-radius: 999px; }
/* 17: 연한 바탕, 로고 바로 옆 메뉴 */
.sec-nav.v17 { background: var(--bg-alt); }
.sec-nav.v17 .nx-row { gap: clamp(28px, 5vw, 72px); }
.sec-nav.v17 nav.nx-menu { gap: 0 clamp(22px, 3.4vw, 56px); }
.sec-nav.v17 .nx-menu a { font-weight: 500; }
/* 18: 맨 위 색 선 + 회색 전화 띠 */
.sec-nav.v18 { border-top: 3px solid var(--brand); }
.sec-nav.v18 .nx-band { background: var(--bg-alt); font-size: 13px; font-weight: 600; }
.sec-nav.v18 .nx-band .nx-row { min-height: 38px; gap: 4px 20px; flex-wrap: wrap; }
.sec-nav.v18 .nx-band .nx-tel small { color: var(--text); font-weight: 600; }
.sec-nav.v18 .nx-band .nx-tel small::after { content: ' :'; }
.sec-nav.v18 .nx-band .nx-hours { color: var(--muted); }
.sec-nav.v18 .nx-main { min-height: 88px; }
.sec-nav.v18 nav.nx-menu { margin-left: auto; }
/* 19: 작은 탭 윗줄 + 과목 칩 */
.sec-nav.v19 .nx-top { min-height: 36px; padding-top: 6px; }
.sec-nav.v19 .nx-top .nx-cta.sm { height: 26px; border-radius: 999px; }
.sec-nav.v19 .nx-main { min-height: 74px; gap: 14px; }
.sec-nav.v19 nav.nx-menu { margin-left: auto; gap: 0 36px; }
.sec-nav.v19 .nx-menu a { font-weight: 700; }
/* 20: 펼친 카드판 (키가 커서 따라 내려오지 않는다) */
.sec-nav.v20 { position: relative; }
.sec-nav.v20 .nx-panel { background: var(--bg-alt); border-top: 1px solid var(--line); }
.sec-nav.v20 .nx-panel .nx-row { align-items: stretch; gap: 20px; padding-top: 28px; padding-bottom: 28px; }
.sec-nav.v20 nav.nx-cards { flex: 1; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; align-content: start; }
.sec-nav.v20 .nx-cards a { display: flex; justify-content: space-between; align-items: center; gap: 10px; min-height: 64px; padding: 14px 20px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); font-size: 1.02rem; font-weight: 700; }
.sec-nav.v20 .nx-cards a i { font-style: normal; color: var(--muted); }
.sec-nav.v20 .nx-cards a[aria-current] { border-color: var(--brand); }
.sec-nav.v20 .nx-info { flex: 0 0 280px; display: flex; flex-direction: column; gap: 10px; padding: 20px 22px; background: var(--surface); border: 2px solid var(--text); border-radius: var(--radius); }
.sec-nav.v20 .nx-info-h { font-size: 1.05rem; padding-bottom: 8px; border-bottom: 1px solid var(--line); }
.sec-nav.v20 .nx-info .nx-hours { font-size: .9rem; color: var(--muted); }
.sec-nav.v20 .nx-info .nx-cta { margin-top: auto; justify-content: center; }
/* 21: 학원 사진 위에 겹친 메뉴 */
.sec-nav.v21 { --text: var(--dark-text); --muted: var(--dark-muted); overflow: hidden; border-bottom: 0; background: linear-gradient(120deg, var(--dark-bg), color-mix(in srgb, var(--brand) 55%, var(--dark-bg))); }
.sec-nav.v21 .nx-bgimg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.sec-nav.v21::before { content: ''; position: absolute; inset: 0; z-index: 1; background: linear-gradient(180deg, color-mix(in srgb, var(--dark-bg) 84%, transparent), color-mix(in srgb, var(--dark-bg) 52%, transparent)); }
.sec-nav.v21 .nx-row { position: relative; z-index: 2; min-height: 100px; }
.sec-nav.v21 nav.nx-menu { margin-left: auto; gap: 0 32px; }
.sec-nav.v21 .nx-cta.line { color: var(--dark-text); border-color: var(--dark-text); }
/* 22: 세 줄 단추 + 가운데 로고 */
.sec-nav.v22 .nx-row { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); min-height: 68px; }
.sec-nav.v22 .nx-row > .nx-end { justify-self: end; }
.sec-nav.v22 nav.nx-quick { display: flex; flex: none; gap: 20px; }
.sec-nav.v22 .nx-quick a { font-size: .9rem; font-weight: 500; white-space: nowrap; }
.sec-nav.v22 .a-logo { font-size: 1.4rem; }
/* 23: 가운데 큰 로고 + 아래 고르게 펼친 메뉴 */
.sec-nav.v23 .nx-top { min-height: 36px; border-bottom: 1px solid var(--line); }
.sec-nav.v23 .nx-logo { justify-content: center; min-height: 100px; }
.sec-nav.v23 .nx-logo .a-logo { font-size: 1.6rem; }
.sec-nav.v23 .nx-line .nx-row { min-height: 60px; }
.sec-nav.v23 nav.nx-menu { flex: 1; justify-content: space-around; }
.sec-nav.v23 .nx-menu a { font-size: 1.05rem; font-weight: 700; }
/* 24: 로고 가운데 + 가운데 모인 메뉴 줄 */
.sec-nav.v24 .nx-grid3 { min-height: 84px; }
.sec-nav.v24 .nx-grid3 .a-logo { font-size: 1.45rem; }
.sec-nav.v24 .nx-line .nx-row { justify-content: center; min-height: 56px; }
.sec-nav.v24 nav.nx-menu { gap: 0 clamp(28px, 5vw, 80px); }
.sec-nav.v24 .nx-menu a[aria-current] { color: var(--brand-text); }
/* 25: 카톡·전화 버튼 */
.sec-nav.v25 .nx-row { min-height: 84px; }
.sec-nav.v25 nav.nx-menu { margin-left: auto; }
.sec-nav.v25 .nx-end { margin-left: 16px; }
.sec-nav.v25 .nx-cta svg { width: 17px; height: 17px; }
.sec-nav.v25 .nx-cta.soft { background: var(--brand-soft); color: var(--brand-text); border-color: transparent; }
/* 26: 위 연락, 아래 전체메뉴 단추 */
.sec-nav.v26 .nx-row { min-height: 72px; }
.sec-nav.v26 .nx-end { gap: 22px; }
.sec-nav.v26 .nx-tel.big b { font-size: 1.2rem; font-weight: 800; }
.sec-nav.v26 .nx-row2 { min-height: 56px; gap: 32px; }
.sec-nav.v26 .nx-all summary { width: auto; height: 38px; display: inline-flex; align-items: center; gap: 8px; padding: 0 16px; border-radius: var(--radius); background: var(--text); color: var(--bg); font-size: .88rem; font-weight: 700; white-space: nowrap; }
.sec-nav.v26 .nx-all .nx-bars { display: grid; gap: 3px; width: 14px; }
.sec-nav.v26 .nx-all .nx-bars i { display: block; height: 2px; background: currentColor; }
.sec-nav.v26 nav.nx-menu { gap: 0 clamp(24px, 4vw, 52px); }
/* 27: 주색 윗띠 + 세 줄 단추 */
.sec-nav.v27 .nx-band { background: var(--brand); color: var(--brand-contrast); }
.sec-nav.v27 .nx-band .nx-row { min-height: 38px; font-size: 13px; }
.sec-nav.v27 .nx-band .nx-small, .sec-nav.v27 .nx-band .nx-tel, .sec-nav.v27 .nx-band .nx-kakao { color: var(--brand-contrast); font-weight: 500; font-size: 13px; }
.sec-nav.v27 .nx-main { min-height: 84px; }
.sec-nav.v27 nav.nx-menu { flex: 1; justify-content: space-evenly; gap: 0 20px; }
.sec-nav.v27 .nx-menu a { font-size: 1.02rem; font-weight: 700; }
/* 28: 가운데 로고 + 양옆 안내 상자 */
.sec-nav.v28 { border-bottom: 3px solid var(--brand); }
.sec-nav.v28 .nx-grid3 { min-height: 112px; gap: 28px; }
.sec-nav.v28 .nx-grid3 .a-logo { font-size: 1.6rem; }
.sec-nav.v28 .nx-card { justify-self: start; display: grid; gap: 2px; max-width: 300px; padding: 12px 18px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); font-size: .9rem; }
.sec-nav.v28 .nx-card.nx-r { justify-self: end; margin-left: 0; }
.sec-nav.v28 .nx-card small { font-size: 12px; color: var(--muted); }
.sec-nav.v28 .nx-card .nx-tel { display: grid; gap: 2px; }
.sec-nav.v28 .nx-card .nx-tel small { font-size: 12px; }
.sec-nav.v28 .nx-card .nx-tel b { font-size: 1.25rem; font-weight: 800; color: var(--brand-text); }
.sec-nav.v28 .nx-line .nx-row { justify-content: center; min-height: 58px; }
.sec-nav.v28 nav.nx-menu { gap: 0 clamp(28px, 4.5vw, 64px); }
.sec-nav.v28 .nx-menu a { font-weight: 700; }
/* 29: 주색 바탕 + 흰 알약 버튼 */
.sec-nav.v29 { --text: var(--brand-contrast); --muted: color-mix(in srgb, var(--brand-contrast) 74%, var(--brand)); --line: color-mix(in srgb, var(--brand-contrast) 22%, var(--brand)); background: var(--brand); border-bottom-color: transparent; }
.sec-nav.v29 .nx-row { min-height: 80px; }
.sec-nav.v29 nav.nx-menu { flex: 1; justify-content: center; gap: 0 40px; }
.sec-nav.v29 .nx-menu a { color: var(--muted); font-weight: 500; }
.sec-nav.v29 .nx-cta { background: var(--brand-contrast); color: var(--brand); border-color: var(--brand-contrast); border-radius: 999px; }
.sec-nav.v29 nav.nx-drawer { background: var(--brand); border-color: var(--line); }
/* 30: 지금 메뉴 밑줄 + 테두리·채움 버튼 */
.sec-nav.v30 .nx-row { min-height: 88px; }
.sec-nav.v30 nav.nx-menu { margin-left: auto; gap: 0 34px; }
.sec-nav.v30 .nx-menu a { padding: 10px 0; }
.sec-nav.v30 .nx-menu a[aria-current] { color: var(--text); box-shadow: inset 0 -2px 0 var(--brand); }
.sec-nav.v30 .nx-end { margin-left: 12px; }
.sec-nav.v30 .nx-cta { height: 48px; padding: 0 20px; border-radius: 4px; }
.sec-nav.v30 .nx-cta.line { color: var(--text); border-color: var(--line); }
/* 31: 꺾쇠 메뉴 + 둥근 네모 버튼 */
.sec-nav.v31 nav.nx-menu { flex: 1; justify-content: center; gap: 0 40px; }
.sec-nav.v31 .nx-menu a { display: inline-flex; align-items: center; gap: 8px; }
.sec-nav.v31 .nx-menu a::after { content: ''; width: 6px; height: 6px; margin-top: -4px; border: solid var(--muted); border-width: 0 1.5px 1.5px 0; transform: rotate(45deg); }
.sec-nav.v31 .nx-cta.box { background: var(--surface); color: var(--text); border: 1px solid var(--line); border-radius: 12px; height: 42px; font-weight: 600; }
.sec-nav.v31 .nx-sq { display: grid; place-items: center; width: 42px; height: 42px; border: 1px solid var(--line); border-radius: 12px; color: var(--text); }
.sec-nav.v31 .nx-sq svg { width: 18px; height: 18px; }
/* 32: 서류철 탭 메뉴 */
.sec-nav.v32 { border-bottom: 0; }
.sec-nav.v32 .nx-main { min-height: 84px; }
.sec-nav.v32 .nx-tabline { border-bottom: 3px solid var(--brand); }
.sec-nav.v32 .nx-tabline .nx-row { min-height: 0; align-items: flex-end; }
.sec-nav.v32 nav.nx-tabs { gap: 4px; }
.sec-nav.v32 .nx-tabs a { padding: 11px 22px 10px; background: var(--bg-alt); border-radius: 12px 12px 0 0; color: var(--muted); font-weight: 600; }
.sec-nav.v32 .nx-tabs a:hover { color: var(--text); }
.sec-nav.v32 .nx-tabs a[aria-current] { background: var(--brand); color: var(--brand-contrast); }
/* 33: 동그란 메뉴 단추 + 알약 안내 */
.sec-nav.v33 .nx-grid3 { min-height: 84px; }
.sec-nav.v33 .nx-grid3 .a-logo { font-size: 1.5rem; }
.sec-nav.v33 .nx-row2 { min-height: 64px; gap: 28px; }
.sec-nav.v33 .nx-round summary { width: 44px; height: 44px; padding: 0 12px; border: 1px solid var(--line); border-radius: 50%; }
.sec-nav.v33 nav.nx-menu { flex: 1; justify-content: space-around; gap: 0 20px; }
.sec-nav.v33 .nx-menu a { font-size: 1.05rem; font-weight: 700; }
.sec-nav.v33 .nx-cta.promo { height: 40px; padding: 0 6px 0 18px; border-radius: 999px; background: transparent; color: var(--text); border-color: var(--brand); font-weight: 600; }
.sec-nav.v33 .nx-cta.promo i { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); font-style: normal; font-size: 1.1rem; }
/* 34: 아이콘 바로가기 */
.sec-nav.v34 .nx-row { min-height: 84px; }
.sec-nav.v34 nav.nx-menu { flex: 1; justify-content: center; gap: 0 36px; }
.sec-nav.v34 .nx-end { gap: 18px; }
.sec-nav.v34 .nx-ico { display: grid; justify-items: center; gap: 4px; color: var(--text); text-decoration: none; font-size: 11.5px; font-weight: 600; white-space: nowrap; }
.sec-nav.v34 .nx-ico svg { color: var(--brand-text); }
/* 35: 오른쪽 큰 전화번호 */
.sec-nav.v35 .nx-row { min-height: 84px; }
.sec-nav.v35 nav.nx-menu { flex: 1; justify-content: center; gap: 0 36px; }
.sec-nav.v35 .nx-bigtel { display: inline-flex; align-items: center; gap: 10px; color: var(--text); text-decoration: none; white-space: nowrap; }
.sec-nav.v35 .nx-bigtel svg { width: 34px; height: 34px; padding: 7px; border-radius: 50%; background: var(--brand-soft); color: var(--brand-text); }
.sec-nav.v35 .nx-bigtel span { display: grid; line-height: 1.2; }
.sec-nav.v35 .nx-bigtel small { font-size: 12px; color: var(--muted); }
.sec-nav.v35 .nx-bigtel b { font-size: 1.3rem; font-weight: 800; color: var(--brand-text); letter-spacing: .01em; }

/* 휴대폰: 메뉴는 아래 줄로 내려 옆으로 밀어 본다 */
@media (max-width: 860px) {
  .sec-nav.nx .nx-row { flex-wrap: wrap; gap: 8px 14px; min-height: 0; padding-top: 10px; padding-bottom: 10px; }
  .sec-nav.nx .nx-row nav.nx-menu { order: 5; flex: 1 0 100%; justify-content: flex-start; gap: 0 22px; overflow-x: auto; scrollbar-width: none; padding: 2px 0; }
  .sec-nav.nx .nx-row nav.nx-menu::-webkit-scrollbar { display: none; }
  .sec-nav.nx .nx-cta { height: 36px; padding: 0 14px; font-size: .88rem; }
  .sec-nav.nx .nx-chip { display: none; }
}
@media (max-width: 720px) {
  .sec-nav.nx .nx-hide-m { display: none; }
  .sec-nav.nx .nx-row .a-logo { font-size: 1.15rem; }
  .sec-nav.v14 .nx-stack { margin-left: 0; flex: 1 0 100%; align-items: flex-start; padding: 0; }
  .sec-nav.v14 .nx-stack nav.nx-menu { flex: none; width: 100%; }
  .sec-nav.v18 .nx-band .nx-row, .sec-nav.v27 .nx-band .nx-row { padding-top: 6px; padding-bottom: 6px; }
  .sec-nav.v19 .nx-top { padding-top: 6px; }
  .sec-nav.v20 .nx-panel .nx-row { flex-direction: column; padding-top: 16px; padding-bottom: 16px; }
  .sec-nav.v20 nav.nx-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .sec-nav.v20 .nx-cards a { min-height: 52px; padding: 10px 14px; font-size: .95rem; }
  .sec-nav.v20 .nx-info { flex: none; }
  .sec-nav.v22 .nx-row, .sec-nav.v24 .nx-grid3, .sec-nav.v33 .nx-grid3 { grid-template-columns: auto minmax(0, 1fr) auto; }
  .sec-nav.v22 .nx-row > .a-logo, .sec-nav.nx .nx-grid3 > .a-logo { justify-self: center; }
  .sec-nav.v22 nav.nx-quick { display: none; }
  .sec-nav.v23 .nx-logo { min-height: 64px; }
  .sec-nav:is(.v23, .v24, .v28) .nx-line .nx-row { min-height: 0; }
  .sec-nav.v26 .nx-row2 { gap: 8px 14px; }
  .sec-nav.v26 .nx-row2 > .nx-end { display: none; }
  .sec-nav.v26 .nx-tel.big b { font-size: 1rem; }
  .sec-nav.v27 .nx-main .nx-burger, .sec-nav.v29 .nx-burger { display: none; }
  .sec-nav.v28 .nx-grid3 { grid-template-columns: 1fr 1fr; gap: 10px; padding-top: 14px; }
  .sec-nav.v28 .nx-grid3 > .a-logo { grid-column: 1 / -1; order: -1; }
  .sec-nav.v28 .nx-card { max-width: none; width: 100%; padding: 8px 12px; font-size: .82rem; }
  .sec-nav.v28 .nx-card .nx-tel b { font-size: 1.02rem; }
  .sec-nav.v30 .nx-end, .sec-nav.v25 .nx-end { margin-left: auto; }
  .sec-nav.v30 .nx-cta { height: 36px; padding: 0 12px; }
  .sec-nav.v30 .nx-cta.line { display: none; }
  .sec-nav.v31 .nx-menu a::after { display: none; }
  .sec-nav.v31 .nx-cta.box { height: 36px; }
  .sec-nav.v31 .nx-sq { width: 36px; height: 36px; }
  .sec-nav.v32 nav.nx-tabs { overflow-x: auto; scrollbar-width: none; flex: 1 0 100%; }
  .sec-nav.v32 .nx-tabs a { padding: 9px 14px 8px; white-space: nowrap; }
  .sec-nav.v33 .nx-row2 { gap: 8px 14px; }
  .sec-nav.v33 .nx-row2 > .nx-end { margin-left: auto; }
  .sec-nav.v33 .nx-cta.promo { height: 36px; }
  .sec-nav.v34 .nx-end { gap: 12px; }
  .sec-nav.v35 .nx-bigtel svg { display: none; }
  .sec-nav.v35 .nx-bigtel b { font-size: 1.05rem; }
}`;

// ───────── 새 블록: 하위메뉴탭 (페이지 안 탭·LNB 줄) ─────────
/** 탭 목록: props.탭 이 있으면 그것, 비었으면 사이트 페이지 목록 */
function tabsOf(c) {
  const own = asList(c.props.탭).map((t) => (typeof t === 'string' ? { 글자: t, 링크: '#' } : t ?? {})).filter((t) => !isBlank(t.글자));
  if (own.length) return own;
  return asList(c.pages).map((pg) => ({ 글자: pg.제목, 링크: pg.file, 현재: pg.id === c.page?.id })).filter((t) => !isBlank(t.글자));
}
const tabLinks = (list) => list.map((t) => `<a href="${esc(safeUrl(t.링크 || '#'))}"${t.현재 ? ' aria-current="page"' : ''}>${esc(t.글자)}</a>`).join('');
const subNav = (id, c, inner) => {
  const list = tabsOf(c);
  if (!list.length) return `<nav class="sec-subtabs v${id}" hidden></nav>`;
  return `<nav class="sec-subtabs v${id}" aria-label="하위 메뉴"><div class="st-in">${inner(list)}</div></nav>`;
};
const 하위메뉴탭 = {
  type: '하위메뉴탭', kind: 'section', slug: 'subtabs', label: '하위 메뉴 탭', bare: true,
  easyName: '하위 메뉴 탭', group: '맨 위·맨 아래',
  desc: '페이지 안에서 같은 갈래의 메뉴(과정·학년 등)를 탭으로 나란히 보여 주는 줄',
  inputs: {
    탭: { label: '탭 목록 [{글자, 링크, 현재}] (비우면 페이지 목록에서 자동)', type: 'list' },
    제목: { label: '왼쪽 갈래 이름 (모양 3, 비우면 없음)', type: 'text' },
  },
  sample: {
    탭: [{ 글자: '전체 과정', 링크: '#', 현재: true }, { 글자: '초등부', 링크: '#' }, { 글자: '중등부', 링크: '#' }, { 글자: '고등부', 링크: '#' }, { 글자: '방학 특강', 링크: '#' }, { 글자: '1:1 클리닉', 링크: '#' }],
    제목: '수업 안내',
  },
  variants: [
    { id: 1, name: '둥근 알약 탭', 묶음: '탭 단추', usage: 3, source: 'shots/f48641f2612f/p2_s02.jpg',
      html: (c) => subNav(1, c, tabLinks) },
    { id: 2, name: '밑줄 탭 줄', 묶음: '밑줄 탭', usage: 1, source: 'shots/5e64c6a07d48/p2_s04.jpg',
      html: (c) => subNav(2, c, tabLinks) },
    { id: 3, name: '회색 띠 칸 나눔', 묶음: '칸 나눔 띠', usage: 3, source: 'shots/0260647ff794/p0_s02.jpg',
      html: (c) => subNav(3, c, (list) => `${isBlank(c.props.제목) ? '' : `<b class="st-title">${esc(c.props.제목)}</b>`}<div class="st-cells">${tabLinks(list)}</div>`) },
  ],
  css: `.sec-subtabs { padding: 24px 20px; background: var(--bg); }
.sec-subtabs .st-in { max-width: var(--width); margin: 0 auto; }
.sec-subtabs a { text-decoration: none; white-space: nowrap; }
/* 1: 둥근 알약 탭, 여러 줄로 가운데 */
.sec-subtabs.v1 .st-in { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
.sec-subtabs.v1 a { display: inline-flex; align-items: center; min-height: 46px; padding: 0 24px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); color: var(--muted); font-weight: 700; }
.sec-subtabs.v1 a:hover { color: var(--brand-text); border-color: var(--brand); }
.sec-subtabs.v1 a[aria-current] { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }
/* 2: 밑줄 탭 줄 */
.sec-subtabs.v2 { padding-top: 8px; padding-bottom: 8px; }
.sec-subtabs.v2 .st-in { display: flex; gap: 0 40px; border-bottom: 1px solid var(--line); overflow-x: auto; scrollbar-width: none; }
.sec-subtabs.v2 .st-in::-webkit-scrollbar { display: none; }
.sec-subtabs.v2 a { padding: 16px 2px 13px; margin-bottom: -1px; border-bottom: 3px solid transparent; color: var(--muted); font-weight: 600; }
.sec-subtabs.v2 a:hover { color: var(--text); }
.sec-subtabs.v2 a[aria-current] { color: var(--brand-text); border-bottom-color: var(--brand); font-weight: 800; }
/* 3: 회색 띠, 칸을 고르게 나눔 */
.sec-subtabs.v3 { padding: 0; background: var(--bg-alt); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
.sec-subtabs.v3 .st-in { display: flex; align-items: stretch; }
.sec-subtabs.v3 .st-title { flex: none; display: flex; align-items: center; padding: 0 30px; background: var(--brand); color: var(--brand-contrast); font-weight: 800; }
.sec-subtabs.v3 .st-cells { flex: 1; display: flex; min-width: 0; }
.sec-subtabs.v3 .st-cells a { flex: 1 1 0; display: flex; align-items: center; justify-content: center; min-width: 0; min-height: 58px; padding: 0 10px; border-left: 1px solid var(--line); color: var(--text); font-weight: 600; text-align: center; white-space: normal; word-break: keep-all; }
.sec-subtabs.v3 .st-cells a:last-child { border-right: 1px solid var(--line); }
.sec-subtabs.v3 .st-cells a:hover { color: var(--brand-text); }
.sec-subtabs.v3 .st-cells a[aria-current] { background: var(--bg); color: var(--brand-text); font-weight: 800; box-shadow: inset 0 -3px 0 var(--brand); }
@media (max-width: 720px) {
  .sec-subtabs { padding: 16px; }
  .sec-subtabs.v1 .st-in { justify-content: flex-start; gap: 8px; }
  .sec-subtabs.v1 a { min-height: 40px; padding: 0 16px; font-size: .92rem; }
  .sec-subtabs.v2 { padding-top: 0; padding-bottom: 0; }
  .sec-subtabs.v2 .st-in { gap: 0 24px; }
  .sec-subtabs.v3 { padding: 0; }
  .sec-subtabs.v3 .st-in { flex-direction: column; }
  .sec-subtabs.v3 .st-title { padding: 12px 16px; }
  .sec-subtabs.v3 .st-cells { flex-wrap: wrap; }
  .sec-subtabs.v3 .st-cells a { flex: 1 1 50%; min-height: 48px; border-bottom: 1px solid var(--line); }
  .sec-subtabs.v3 .st-cells a:last-child { border-right: 0; }
}`,
};

export default {
  blocks: [하위메뉴탭],
  shapes: [{ type: '상단메뉴', variants: NAV, css: NAV_CSS }],
};
