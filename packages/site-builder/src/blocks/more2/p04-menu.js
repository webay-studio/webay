// T-104 2단계(한 학원 모양까지 전부) 묶음 (p04-menu). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-125): 조사 영역 '상단메뉴' 군집 0~49 → 상단메뉴 모양 101~114,
//                 조사 영역 '하위메뉴(LNB·탭)' 군집 0~3 → 하위메뉴탭 모양 101~102.
// 모양(배치·줄 수·버튼 자리)만 참고했다. 학원 실제 로고·사진·문구는 쓰지 않는다. 내용은 props·학원 정보에서 오고, 빈 값이면 그 조각을 뺀다.
// 공통 뼈대(.nx-row·.nx-menu·.nx-burger·.nx-cta 와 휴대폰에서 메뉴를 아래 줄로 내려 옆으로 미는 규칙)는 more/a-menu.js 의 상단메뉴 CSS 를 그대로 쓴다.
//
// 상단메뉴 군집 → 처리
//   새 모양: 11→101  17→102  21→103  24→104  30·32→105  33→106  34→107  35·36→108  38→109  39→110  42→111  45→112  47→113  49→114
//   같은 모양(covered): 0·2·4~10·14~16·18~20·22·29·31·48 (T-105 a-menu 14~35 가 근거로 쓴 군집), 1·3·12·23·25·37·41·44
//   제외(covered): 공지소식 13 / 메인배너 26·43 / 하위메뉴 28 / 팝업 40 / 흐린 캡처 46
//   + 27(왼쪽 세로 LNB) 은 상단메뉴가 아니라 하위메뉴 모양이라 하위메뉴탭 102 로 만들었다.
// 하위메뉴(LNB·탭) 군집 → 처리
//   새 모양: 3→하위메뉴탭 101   같은 모양: 0→하위메뉴탭#1(#3 도 같은 군집)  2→하위메뉴탭#2   제외: 1(상단메뉴 모양)
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { 상단메뉴 } from '../sections.js';
import aMenu from '../more/a-menu.js';

const addInputs = (def, more) => { if (def) for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(상단메뉴, {
  디데이: { label: '디데이 글 (예: "수능 D-100", 모양 108·111·114, 비우면 없음)', type: 'text' },
  배지: { label: '버튼·메뉴에 붙는 작은 배지 글 (모양 109·110, 비우면 없음)', type: 'text' },
  검색글: { label: '검색칸 안내 글 (모양 106·111·113·114, 누르면 커리큘럼으로)', type: 'text' },
});
const 하위메뉴탭 = (aMenu.blocks ?? []).find((b) => b.type === '하위메뉴탭');
addInputs(하위메뉴탭, {
  버튼글자: { label: '오른쪽 상담 버튼 글자 (모양 101, 비우면 "상담 신청")', type: 'text' },
  버튼링크: { label: '오른쪽 상담 버튼 이동할 곳 (모양 101)', type: 'link' },
  설명: { label: '오른쪽 큰 제목 아래 한 줄 설명 (모양 102, 비우면 없음)', type: 'text' },
});

// ───────── 작은 도우미 ─────────
const asList = (v) => (Array.isArray(v) ? v : []);
const text = (v) => (v == null ? '' : String(v));
const join = (...xs) => xs.filter(Boolean).join('');
const href = (h, d = '#') => esc(safeUrl(isBlank(h) ? d : h));
const items = (p) => asList(p.메뉴).filter((m) => m && !isBlank(m.글자));
const linkHtml = (m, inner) => `<a href="${href(m.링크)}"${m.현재 ? ' aria-current="page"' : ''}>${inner ?? esc(m.글자)}</a>`;
const links = (p) => items(p).map((m) => linkHtml(m)).join('');
const menu = (c, cls = '') => (items(c.props).length ? `<nav class="nx-menu${cls ? ` ${cls}` : ''}" aria-label="주 메뉴">${links(c.props)}</nav>` : '');
const logo = (c) => c.atom('로고', 3, {});
const box = (cls, inner) => (inner ? `<div class="${cls}">${inner}</div>` : '');
const row = (inner, cls = '') => `<div class="nx-row${cls ? ` ${cls}` : ''}">${inner}</div>`;
const head = (id, inner, extra = '') => `<header class="sec-nav v${id} nx q4${extra ? ` ${extra}` : ''}">${inner}</header>`;
const phoneOf = (c) => text(c.academy.전화).trim();
const kakaoOf = (c) => (isBlank(c.academy.카카오채널) ? '' : c.academy.카카오채널);
const ctaLabel = (c) => c.props.버튼글자 ?? '상담 신청';
const ctaLink = (c) => c.props.버튼링크 || '#consult';
const cta = (c, cls = '', inner) => (isBlank(ctaLabel(c)) ? '' : `<a class="nx-cta${cls ? ` ${cls}` : ''}" href="${href(ctaLink(c))}">${inner ?? esc(ctaLabel(c))}</a>`);
const tel = (c, label = '', cls = 'nx-tel') => { const n = phoneOf(c); return n ? `<a class="${cls}" href="${esc(telHref(n))}">${label ? `<small>${esc(label)}</small>` : ''}<b>${esc(n)}</b></a>` : ''; };
const kakao = (c, label = '카카오톡 상담', cls = 'q4-link') => (kakaoOf(c) ? `<a class="${cls}" href="${esc(safeUrl(kakaoOf(c)))}" rel="noopener">${esc(label)}</a>` : '');
const subjects = (c) => { const s = c.academy.과목; return (Array.isArray(s) ? s : isBlank(s) ? [] : String(s).split(/[,·]/)).map((x) => text(x).trim()).filter(Boolean).slice(0, 6); };
const courses = (c, n) => asList(c.academy.커리큘럼).map((x) => (typeof x === 'string' ? x : x?.제목)).filter((x) => !isBlank(x)).slice(0, n);
const firstNotice = (c) => asList(c.academy.공지).find((x) => !isBlank(x?.제목));
const dday = (c, cls = 'q4-dday') => (isBlank(c.props.디데이) ? '' : `<span class="${cls}">${esc(c.props.디데이)}</span>`);
const badge = (c, cls = 'q4-badge') => (isBlank(c.props.배지) ? '' : `<span class="${cls}">${esc(c.props.배지)}</span>`);
const searchText = (c) => (isBlank(c.props.검색글) ? '어떤 수업을 찾으세요?' : c.props.검색글);
/** 검색칸 모양 링크 (정적 사이트라 커리큘럼으로 보낸다) */
const search = (c, cls = 'q4-search') => `<a class="${cls}" href="#curriculum"><span>${esc(searchText(c))}</span>${ICON.search}</a>`;
/** 오른쪽 위 작은 글자 링크 줄: 오시는 길 · 카카오 상담 · 전화 */
const util = (c, cls = 'q4-util') => {
  const n = phoneOf(c);
  const h = join(isBlank(c.academy.주소) ? '' : '<a href="#map">오시는 길</a>', kakao(c, '카카오 상담', ''), n ? `<a href="${esc(telHref(n))}">전화 상담</a>` : '');
  return h ? `<nav class="${cls}" aria-label="바로가기">${h}</nav>` : '';
};
/** 세 줄 단추 + 펼친 메뉴 (a-menu 의 .nx-burger 모양) */
const burger = (c, cls = '', label = '') => (items(c.props).length === 0 ? ''
  : `<details class="nx-burger${cls ? ` ${cls}` : ''}"><summary aria-label="전체 메뉴 열기">${label ? `<span class="nx-bars" aria-hidden="true"><i></i><i></i><i></i></span>${esc(label)}` : '<i></i><i></i><i></i>'}</summary><nav class="nx-drawer" aria-label="전체 메뉴">${links(c.props)}${tel(c, '상담전화')}</nav></details>`);
const SVG = (d, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  tel: SVG('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
  chat: SVG('<path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z"/>'),
  pen: SVG('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
  pin: SVG('<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>'),
  search: SVG('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 20),
  check: SVG('<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>', 18),
  star: SVG('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>', 18),
};
/** 아이콘 + 작은 글 바로가기 (전화·카톡·상담) */
const iconLinks = (c, cls = 'q4-ico') => {
  const n = phoneOf(c);
  return join(
    n ? `<a class="${cls}" href="${esc(telHref(n))}">${ICON.tel}<span>전화</span></a>` : '',
    kakaoOf(c) ? `<a class="${cls}" href="${esc(safeUrl(kakaoOf(c)))}" rel="noopener">${ICON.chat}<span>카톡</span></a>` : '',
    isBlank(ctaLabel(c)) ? '' : `<a class="${cls}" href="${href(ctaLink(c))}">${ICON.pen}<span>${esc(ctaLabel(c))}</span></a>`,
  );
};

// ───────── 상단메뉴 101~114 ─────────
const NAV = [
  // 군집 11 (3곳): 맨 위 홍보 띠, 세 줄 단추·가운데 로고·오른쪽 아이콘, 아래 메뉴가 칸마다 고르게
  { id: 101, name: '홍보 띠 + 고른 메뉴 칸', 묶음: '두 줄 메뉴', usage: 3, source: 'shots/8e9114398de6/p0_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 11, sd: 2628, brands: 3 }],
    html: (c) => {
      const top = isBlank(c.props.윗띠) ? '' : `<div class="q4-promo">${row(`<span>${esc(c.props.윗띠)}</span>`)}</div>`;
      const m = items(c.props);
      const cells = m.length ? `<div class="nx-line">${row(`<nav class="nx-menu q4-even" aria-label="주 메뉴">${links(c.props)}</nav>`)}</div>` : '';
      return head(101, top + row(`<div class="nx-left">${burger(c)}</div>${logo(c)}<div class="nx-end">${iconLinks(c)}</div>`, 'nx-grid3') + cells);
    } },
  // 군집 17 (2곳): 윗줄 왼쪽 SNS·실시간 상담 링크, 오른쪽 회색 '대표번호' 상자 / 아래 로고·메뉴
  { id: 102, name: 'SNS 윗줄 + 대표번호 상자', 묶음: '윗줄 띠', usage: 2, source: 'shots/0bb492ba2330/p0_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 17, sd: 4214, brands: 2 }],
    html: (c) => {
      const sns = asList(c.academy.SNS).map((s) => (typeof s === 'string' ? { 링크: s } : s ?? {})).filter((s) => !isBlank(s.링크)).slice(0, 4);
      const name = (s) => text(s.이름) || (/instagram/.test(s.링크) ? '인스타그램' : /youtu/.test(s.링크) ? '유튜브' : /blog/.test(s.링크) ? '블로그' : 'SNS');
      const snsHtml = sns.length ? `<span class="q4-sns"><small>SNS</small>${sns.map((s) => `<a href="${href(s.링크)}" rel="noopener" aria-label="${esc(name(s))}">${esc(name(s).slice(0, 1))}</a>`).join('')}</span>` : '';
      const k = kakaoOf(c) ? `<span class="q4-sns"><small>실시간 상담</small><a class="on" href="${esc(safeUrl(kakaoOf(c)))}" rel="noopener" aria-label="카카오톡 상담">톡</a></span>` : '';
      const left = join(snsHtml, k);
      const n = phoneOf(c);
      const rep = n ? `<a class="q4-rep" href="${esc(telHref(n))}"><small>대표번호</small><b>${esc(n)}</b></a>` : '';
      const top = left || rep ? `<div class="q4-topline">${row(box('q4-sns-wrap', left) + rep)}</div>` : '';
      return head(102, top + row(logo(c) + menu(c), 'nx-main'));
    } },
  // 군집 21 (2곳): 진한 바탕, 윗줄 오른쪽 연락처, 가운데 로고 + 오른쪽 흰 알약 버튼, 아래 메뉴 줄
  { id: 103, name: '진한 바탕 가운데 로고', 묶음: '어두운·색 바탕', usage: 2, source: 'shots/86de80d45605/p0_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 21, sd: 5428, brands: 2 }],
    html: (c) => {
      const top = join(tel(c, '상담'), kakao(c, '카카오톡 상담', 'q4-link'), isBlank(c.academy.운영시간) ? '' : `<span class="q4-hours">${esc(c.academy.운영시간)}</span>`);
      return head(103, (top ? row(box('nx-small nx-r', top), 'q4-top') : '') + row(`<span></span>${logo(c)}<div class="nx-end">${cta(c, 'q4-pill')}</div>`, 'nx-grid3') + (items(c.props).length ? row(menu(c), 'q4-menurow') : ''), 'q4-dark');
    } },
  // 군집 24 (2곳): 세 줄 단추·가운데 로고·오른쪽 아이콘 / 왼쪽 메뉴 줄 / 회색 띠의 알약(과목) 줄
  { id: 104, name: '가운데 로고 + 과목 알약 줄', 묶음: '두 줄 메뉴', usage: 2, source: 'shots/1c31197abb27/p1_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 24, sd: 2688, brands: 2 }],
    html: (c) => {
      const pills = subjects(c);
      return head(104, row(`<div class="nx-left">${burger(c)}</div>${logo(c)}<div class="nx-end">${iconLinks(c)}</div>`, 'nx-grid3')
        + (items(c.props).length ? `<div class="nx-line">${row(menu(c))}</div>` : '')
        + (pills.length ? `<div class="q4-pillrow">${row(pills.map((s, i) => `<a class="${i === 0 ? 'on' : ''}" href="#curriculum">${esc(s)}</a>`).join(''))}</div>` : ''));
    } },
  // 군집 30 (1곳)·32 (1곳): 맨 위 가운데 알림 한 줄, 그 아래 왼쪽 갈래(과목) 링크 / 오른쪽 작은 링크, 로고·메뉴·버튼
  { id: 105, name: '알림 한 줄 + 갈래 링크', 묶음: '윗줄 띠', usage: 2, source: 'shots/484622142d56/p0_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 30, sd: 2091, brands: 1 }, { kind: '상단메뉴', cluster: 32, sd: 2236, brands: 1 }],
    html: (c) => {
      const note = isBlank(c.props.윗띠) ? firstNotice(c)?.제목 : c.props.윗띠;
      const bar = isBlank(note) ? '' : `<a class="q4-notice" href="#notice">${ICON.check}<span>${esc(note)}</span><i aria-hidden="true">⌄</i></a>`;
      const subs = subjects(c);
      const left = subs.length ? `<nav class="q4-cats" aria-label="과목">${subs.map((s) => `<a href="#curriculum">${esc(s)}</a>`).join('')}</nav>` : '';
      const mid = left || util(c) ? row(join(left, util(c)), 'q4-mid') : '';
      return head(105, bar + mid + row(logo(c) + menu(c) + box('nx-end', cta(c)), 'nx-main'));
    } },
  // 군집 33 (1곳): 위 작은 알림·링크 줄, 가운데 큰 검색칸 + 오른쪽 아이콘 링크, 아래 메뉴 줄
  { id: 106, name: '가운데 검색칸 + 아이콘', 묶음: '검색칸', usage: 1, source: 'shots/13bf0bb30f8b/p0_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 33, sd: 5345, brands: 1 }],
    html: (c) => {
      const nt = firstNotice(c);
      const top = join(nt ? `<a class="q4-tick" href="#notice"><span>${esc(nt.제목)}</span></a>` : '', util(c));
      return head(106, (top ? row(top, 'q4-top') : '') + row(logo(c) + search(c) + box('nx-end', iconLinks(c)), 'nx-main') + (items(c.props).length ? `<div class="nx-line">${row(menu(c))}</div>` : ''));
    } },
  // 군집 34 (1곳): 가운데 로고(왼쪽 안내·오른쪽 작은 링크), 주색 메뉴 띠 + '전체 과정' 펼침판(과정 목록 + 상담 카드)
  { id: 107, name: '주색 메뉴 띠 + 펼침판', 묶음: '전체메뉴 펼침', usage: 1, source: 'shots/60fbbd4e5bf5/p1_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 34, sd: 1281, brands: 1 }],
    html: (c) => {
      const subs = subjects(c);
      const left = subs.length ? `<span class="q4-chip">${esc(subs.slice(0, 3).join('·'))} 전문</span>` : '<span></span>';
      const cs = courses(c, 12);
      const n = phoneOf(c);
      const cards = join(isBlank(ctaLabel(c)) ? '' : `<a class="q4-mcard" href="${href(ctaLink(c))}"><b>${esc(ctaLabel(c))}</b><i aria-hidden="true">›</i></a>`, n ? `<a class="q4-mcard" href="${esc(telHref(n))}"><b>${esc(n)}</b><i aria-hidden="true">›</i></a>` : '');
      const mega = cs.length || cards ? `<details class="q4-mega"><summary>전체 과정 <i aria-hidden="true">▾</i></summary><div class="q4-mega-panel">${row((cs.length ? `<nav class="q4-mega-list" aria-label="전체 과정">${cs.map((t) => `<a href="#curriculum">${esc(t)}</a>`).join('')}</nav>` : '') + box('q4-mega-cards', cards))}</div></details>` : '';
      return head(107, row(left + logo(c) + `<div class="nx-end">${util(c)}</div>`, 'nx-grid3') + (items(c.props).length || mega ? `<div class="q4-bar">${row(menu(c) + mega)}</div>` : ''));
    } },
  // 군집 35·36 (1곳씩): 위 과목 탭 + 작은 링크 / 가운데 로고(왼쪽 버튼 둘·오른쪽 디데이) / 메뉴(지금 메뉴 굵은 밑줄, 끝 칸은 채운 버튼) / 아래 작은 과정 줄
  { id: 108, name: '세 줄 메뉴 + 끝 칸 버튼', 묶음: '두 줄 메뉴', usage: 2, source: 'shots/e752835e9667/p2_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 35, sd: 1477, brands: 1 }, { kind: '상단메뉴', cluster: 36, sd: 1213, brands: 1 }],
    html: (c) => {
      const subs = subjects(c);
      const tabs = subs.length ? `<nav class="q4-tabs" aria-label="과목">${subs.map((s, i) => `<a class="${i === 0 ? 'on' : ''}" href="#curriculum">${esc(s)}</a>`).join('')}</nav>` : '';
      const top = join(tabs, util(c));
      const pair = join(cta(c, 'sm'), kakao(c, '카톡 상담', 'nx-cta line sm'));
      const right = dday(c) || tel(c, '상담전화');
      const cs = courses(c, 8);
      return head(108, (top ? row(top, 'q4-top') : '')
        + row(`${box('q4-pair', pair) || '<span></span>'}${logo(c)}<div class="nx-end">${right}</div>`, 'nx-grid3')
        + (items(c.props).length || !isBlank(ctaLabel(c)) ? `<div class="nx-line">${row(menu(c) + cta(c, 'q4-endcell'), 'q4-menurow')}</div>` : '')
        + (cs.length ? `<div class="q4-subrow">${row(cs.map((t) => `<a href="#curriculum">${esc(t)}</a>`).join(''))}</div>` : ''));
    } },
  // 군집 38 (1곳): 오른쪽 위 작은 링크, 큰 글씨 메뉴 + 아이콘 + 큰 알약 버튼(아래 작은 배지)
  { id: 109, name: '큰 글씨 메뉴 + 배지 버튼', 묶음: '버튼 강조', usage: 1, source: 'shots/6ceb270123c9/p0_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 38, sd: 1124, brands: 1 }],
    html: (c) => {
      const big = isBlank(ctaLabel(c)) ? '' : `<a class="q4-bigbtn" href="${href(ctaLink(c))}">${esc(ctaLabel(c))}${badge(c)}</a>`;
      return head(109, (util(c) ? row(box('nx-small nx-r', util(c)), 'q4-top') : '') + row(logo(c) + menu(c) + box('nx-end', join(iconLinks({ ...c, props: { ...c.props, 버튼글자: '' } }), big)), 'nx-main'));
    } },
  // 군집 39 (1곳): 로고 / 첫 메뉴 위에 작은 색 배지, 메뉴마다 꺾쇠 / 오른쪽 작은 글자 링크
  { id: 110, name: '메뉴 위 작은 배지', 묶음: '한 줄 메뉴', usage: 1, source: 'shots/4ef278ba3beb/p0_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 39, sd: 1157, brands: 1 }],
    html: (c) => {
      const m = items(c.props);
      const nav = m.length ? `<nav class="nx-menu" aria-label="주 메뉴">${m.map((x, i) => (i === 0 && !isBlank(c.props.배지) ? linkHtml(x, `${badge(c)}${esc(x.글자)}`) : linkHtml(x))).join('')}</nav>` : '';
      return head(110, row(logo(c) + nav + box('nx-end', util(c, 'q4-util q4-util-in'))));
    } },
  // 군집 42 (1곳): 연한 윗줄 링크 / 로고·검색칸·채운 버튼·디데이 / 메뉴 줄(첫 칸 '전체보기' 채움, 끝 칸 연한 색 전화)
  { id: 111, name: '검색칸 + 전체보기 칸', 묶음: '검색칸', usage: 1, source: 'shots/dbc19ecf4774/p0_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 42, sd: 1932, brands: 1 }],
    html: (c) => {
      const n = phoneOf(c);
      const last = n ? `<a class="q4-telcell" href="${esc(telHref(n))}">${ICON.tel}<span>${esc(n)}</span></a>` : '';
      const dd = dday(c, 'q4-dday big');
      return head(111, (util(c) ? `<div class="q4-topline">${row(box('nx-small nx-r', util(c)))}</div>` : '')
        + row(logo(c) + search(c) + cta(c, 'q4-hide-m') + (dd ? box('nx-end', dd) : ''), 'nx-main')
        + (items(c.props).length ? `<div class="nx-line">${row(burger(c, 'q4-all', '전체보기') + menu(c) + last, 'q4-menurow')}</div>` : ''));
    } },
  // 군집 45 (1곳): 위 로고 + 과목 글 / 오른쪽 테두리 알약 버튼, 아래 메뉴 + 넓은 색 버튼
  { id: 112, name: '아래 줄 넓은 색 버튼', 묶음: '버튼 강조', usage: 1, source: 'shots/88c66b4d3286/p0_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 45, sd: 4480, brands: 1 }],
    html: (c) => {
      const subs = subjects(c);
      const n = phoneOf(c);
      const right = join(kakao(c, '카톡 상담', 'q4-opill'), n ? `<a class="q4-ocircle" href="${esc(telHref(n))}" aria-label="전화 ${esc(n)}">${ICON.tel}</a>` : '');
      const wide = isBlank(ctaLabel(c)) ? '' : `<a class="q4-widebtn" href="${href(ctaLink(c))}">${esc(ctaLabel(c))}${ICON.star}</a>`;
      return head(112, row(logo(c) + (subs.length ? `<span class="q4-sub">${esc(subs.join('·'))}</span>` : '') + box('nx-end', right), 'nx-main')
        + (items(c.props).length || wide ? `<div class="nx-line">${row(menu(c) + box('nx-end', wide), 'q4-menurow')}</div>` : ''));
    } },
  // 군집 47 (1곳): 위 로고 + 연한 알약 안내 + 회색·색 알약 버튼 / 아래 메뉴 + 끝에 밑줄 검색칸
  { id: 113, name: '알약 안내 + 밑줄 검색칸', 묶음: '검색칸', usage: 1, source: 'shots/9e65e587ed1c/p0_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 47, sd: 5682, brands: 1 }],
    html: (c) => {
      const info = isBlank(c.props.윗띠) ? c.academy.운영시간 : c.props.윗띠;
      const right = join(isBlank(info) ? '' : `<span class="q4-info">${esc(info)}</span>`, kakao(c, '카톡 상담', 'q4-gpill'), cta(c, 'q4-pill sm'));
      return head(113, row(logo(c) + box('nx-end', right), 'nx-main') + `<div class="q4-under">${row(menu(c) + search(c, 'q4-search line'), 'q4-menurow')}</div>`);
    } },
  // 군집 49 (1곳): 윗줄 왼쪽 디데이 / 오른쪽 작은 링크 + 둥근 검색칸, 아래 로고 + 테두리 칩 / 오른쪽 메뉴 + 세 줄 단추
  { id: 114, name: '디데이 윗줄 + 둥근 검색칸', 묶음: '검색칸', usage: 1, source: 'shots/de38d892509d/p0_s02.jpg',
    조사: [{ kind: '상단메뉴', cluster: 49, sd: 6680, brands: 1 }],
    html: (c) => {
      const left = dday(c) ? `<span class="q4-ddwrap">${ICON.check}${dday(c)}</span>` : '<span></span>';
      const subs = subjects(c);
      const chip = subs.length ? `<a class="q4-ochip" href="#curriculum">${esc(subs.length > 1 ? '전체 과목' : subs[0])} ›</a>` : '';
      return head(114, row(left + `<div class="nx-end">${util(c)}${search(c, 'q4-search pill')}</div>`, 'q4-top')
        + row(logo(c) + chip + menu(c) + burger(c, 'right'), 'nx-main'));
    } },
];

const NAV_CSS = `/* 상단메뉴 101~114 (T-125 p04) — 뼈대는 a-menu 의 .nx 를 함께 쓴다 */
.sec-nav.q4 .q4-top { min-height: 38px; font-size: 12.5px; color: var(--muted); gap: 8px 18px; }
.sec-nav.q4 nav.q4-util { display: flex; flex: none; flex-wrap: nowrap; align-items: center; gap: 0; margin-left: auto; font-size: 12.5px; white-space: nowrap; }
.sec-nav.q4 .q4-util a { color: var(--muted); text-decoration: none; padding: 0 10px; }
.sec-nav.q4 .q4-util a + a { border-left: 1px solid var(--line); }
.sec-nav.q4 .q4-util a:last-child { padding-right: 0; }
.sec-nav.q4 .q4-link { color: inherit; text-decoration: none; font-weight: 600; white-space: nowrap; }
.sec-nav.q4 .q4-ico { display: grid; justify-items: center; gap: 3px; color: var(--text); text-decoration: none; font-size: 11px; font-weight: 600; white-space: nowrap; }
.sec-nav.q4 .q4-ico svg { width: 22px; height: 22px; }
.sec-nav.q4 .q4-dday { font-weight: 800; color: var(--brand-text); white-space: nowrap; }
.sec-nav.q4 .q4-search { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex: 0 1 420px; min-width: 0; height: 46px; padding: 0 16px 0 20px; border: 2px solid var(--brand); border-radius: var(--radius); background: var(--surface); color: var(--muted); text-decoration: none; font-size: .92rem; }
.sec-nav.q4 .q4-search span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-nav.q4 .q4-search svg { flex: none; color: var(--brand-text); }
.sec-nav.q4 .nx-cta.q4-pill { border-radius: 999px; }

/* 101: 홍보 띠 + 고른 메뉴 칸 */
.sec-nav.v101 .q4-promo { background: var(--dark-bg); color: var(--dark-text); }
.sec-nav.v101 .q4-promo .nx-row { min-height: 56px; justify-content: center; font-size: 1.05rem; font-weight: 800; text-align: center; }
.sec-nav.v101 .nx-grid3 { min-height: 84px; }
.sec-nav.v101 .nx-grid3 .a-logo { font-size: 1.4rem; }
.sec-nav.v101 .nx-end { gap: 22px; }
.sec-nav.v101 nav.q4-even { flex: 1; justify-content: space-between; }
.sec-nav.v101 .q4-even a { flex: 1 1 0; text-align: center; padding: 14px 0; }
/* 102: SNS 윗줄 + 대표번호 상자 */
.sec-nav.v102 .q4-topline { border-bottom: 1px solid var(--line); }
.sec-nav.v102 .q4-topline .nx-row { min-height: 44px; gap: 12px; align-items: stretch; }
.sec-nav.v102 .q4-sns-wrap { display: flex; align-items: center; gap: 0; font-size: 12.5px; color: var(--muted); min-width: 0; }
.sec-nav.v102 .q4-sns { display: inline-flex; align-items: center; gap: 6px; padding: 0 14px; white-space: nowrap; }
.sec-nav.v102 .q4-sns:first-child { padding-left: 0; }
.sec-nav.v102 .q4-sns + .q4-sns { border-left: 1px solid var(--line); }
.sec-nav.v102 .q4-sns small { margin-right: 4px; font-size: 12.5px; }
.sec-nav.v102 .q4-sns a { display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; background: var(--bg-alt); border: 1px solid var(--line); color: var(--text); font-size: 11px; font-weight: 700; text-decoration: none; }
.sec-nav.v102 .q4-sns a.on { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }
.sec-nav.v102 .q4-rep { margin-left: auto; display: flex; align-items: center; gap: 8px; padding: 0 28px; background: var(--bg-alt); color: var(--text); text-decoration: none; font-size: 13px; white-space: nowrap; }
.sec-nav.v102 .q4-rep small { font-size: 12px; font-weight: 700; }
.sec-nav.v102 .nx-main { min-height: 80px; }
.sec-nav.v102 nav.nx-menu { margin-left: auto; gap: 0 34px; }
/* 103: 진한 바탕, 가운데 로고 */
.sec-nav.q4-dark { --text: var(--dark-text); --muted: var(--dark-muted); --line: color-mix(in srgb, var(--dark-text) 16%, transparent); background: var(--dark-bg); border-bottom-color: transparent; }
.sec-nav.v103 .q4-top { min-height: 34px; border-bottom: 1px solid var(--line); }
.sec-nav.v103 .q4-top .nx-tel b { font-weight: 600; }
.sec-nav.v103 .q4-top .nx-tel small { color: var(--muted); }
.sec-nav.v103 .q4-hours { color: var(--muted); }
.sec-nav.v103 .nx-grid3 { min-height: 76px; }
.sec-nav.v103 .nx-grid3 .a-logo { font-size: 1.5rem; }
.sec-nav.v103 .nx-cta.q4-pill { background: var(--dark-text); color: var(--dark-bg); border-color: var(--dark-text); }
.sec-nav.v103 .q4-menurow { min-height: 52px; justify-content: center; }
.sec-nav.v103 nav.nx-menu { gap: 0 clamp(32px, 6vw, 110px); }
.sec-nav.v103 .nx-menu a { font-weight: 700; }
.sec-nav.v103 .nx-menu a:hover, .sec-nav.v103 .nx-menu a[aria-current] { color: var(--text); text-decoration: underline; text-underline-offset: 7px; text-decoration-thickness: 2px; }
/* 104: 가운데 로고 + 과목 알약 줄 */
.sec-nav.v104 .nx-grid3 { min-height: 92px; }
.sec-nav.v104 .nx-grid3 .a-logo { font-size: 1.45rem; }
.sec-nav.v104 .nx-end { gap: 20px; }
.sec-nav.v104 .nx-line .nx-row { min-height: 54px; }
.sec-nav.v104 nav.nx-menu { gap: 0 40px; }
.sec-nav.v104 .nx-menu a { font-weight: 700; }
.sec-nav.v104 .nx-menu a[aria-current] { color: var(--brand-text); }
.sec-nav.v104 .q4-pillrow { background: var(--bg-alt); }
.sec-nav.v104 .q4-pillrow .nx-row { min-height: 52px; gap: 8px; flex-wrap: wrap; }
.sec-nav.v104 .q4-pillrow a { padding: 5px 14px; border-radius: 999px; color: var(--muted); font-size: .88rem; font-weight: 600; text-decoration: none; }
.sec-nav.v104 .q4-pillrow a.on { background: var(--surface); color: var(--brand-text); box-shadow: var(--shadow); }
/* 105: 알림 한 줄 + 갈래 링크 */
.sec-nav.v105 .q4-notice { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 40px; padding: 0 20px; background: var(--bg-alt); color: var(--text); text-decoration: none; font-size: .88rem; font-weight: 600; }
.sec-nav.v105 .q4-notice span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-nav.v105 .q4-notice svg { flex: none; color: var(--brand-text); }
.sec-nav.v105 .q4-notice i { font-style: normal; color: var(--muted); }
.sec-nav.v105 .q4-mid { min-height: 36px; border-bottom: 1px solid var(--line); }
.sec-nav.v105 nav.q4-cats { display: flex; flex: 0 1 auto; flex-wrap: nowrap; min-width: 0; gap: 0; font-size: 12.5px; }
.sec-nav.v105 .q4-cats a { padding: 0 12px; color: var(--muted); text-decoration: none; white-space: nowrap; }
.sec-nav.v105 .q4-cats a:first-child { padding-left: 0; }
.sec-nav.v105 .q4-cats a + a { border-left: 1px solid var(--line); }
.sec-nav.v105 .nx-main { min-height: 80px; }
.sec-nav.v105 nav.nx-menu { flex: 1; justify-content: center; gap: 0 36px; }
/* 106: 가운데 검색칸 + 아이콘 */
.sec-nav.v106 .q4-top { border-bottom: 1px solid var(--line); }
.sec-nav.v106 .q4-tick { min-width: 0; max-width: 46%; color: var(--muted); text-decoration: none; }
.sec-nav.v106 .q4-tick span { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-nav.v106 .q4-tick::before { content: '알림'; margin-right: 8px; padding: 1px 6px; border: 1px solid var(--line); border-radius: 4px; font-size: 11px; float: left; }
.sec-nav.v106 .nx-main { min-height: 96px; gap: 40px; }
.sec-nav.v106 .q4-search { flex: 1 1 420px; max-width: 460px; margin: 0 auto; border-radius: 999px; }
.sec-nav.v106 .nx-end { margin-left: 0; gap: 22px; }
.sec-nav.v106 .nx-line .nx-row { min-height: 54px; }
.sec-nav.v106 nav.nx-menu { gap: 0 40px; }
.sec-nav.v106 .nx-menu a { font-weight: 700; }
/* 107: 주색 메뉴 띠 + 펼침판 */
.sec-nav.v107 .nx-grid3 { min-height: 92px; }
.sec-nav.v107 .nx-grid3 .a-logo { font-size: 1.5rem; }
.sec-nav.v107 .q4-chip { justify-self: start; padding: 6px 14px; border-radius: 999px; background: var(--brand-soft); color: var(--brand-text); font-size: .85rem; font-weight: 700; white-space: nowrap; }
.sec-nav.v107 .q4-bar { position: relative; background: var(--brand); --text: var(--brand-contrast); }
.sec-nav.v107 .q4-bar .nx-row { min-height: 52px; }
.sec-nav.v107 .q4-bar nav.nx-menu { flex: 1; justify-content: space-around; }
.sec-nav.v107 .q4-bar .nx-menu a { color: var(--brand-contrast); font-weight: 600; }
.sec-nav.v107 .q4-bar .nx-menu a:hover, .sec-nav.v107 .q4-bar .nx-menu a[aria-current] { color: var(--brand-contrast); text-decoration: underline; text-underline-offset: 7px; text-decoration-thickness: 2px; }
.sec-nav.v107 .q4-mega { flex: none; margin-left: auto; }
.sec-nav.v107 .q4-mega summary { list-style: none; cursor: pointer; padding: 6px 14px; border: 1px solid color-mix(in srgb, var(--brand-contrast) 50%, transparent); border-radius: 999px; color: var(--brand-contrast); font-size: .88rem; font-weight: 700; white-space: nowrap; }
.sec-nav.v107 .q4-mega summary::-webkit-details-marker { display: none; }
.sec-nav.v107 .q4-mega summary i { font-style: normal; font-size: .75em; }
.sec-nav.v107 .q4-mega-panel { position: absolute; left: 0; right: 0; top: 100%; z-index: 30; background: var(--bg); --text: var(--text); border-bottom: 1px solid var(--line); box-shadow: var(--shadow-hover); }
.sec-nav.v107 .q4-mega-panel .nx-row { align-items: stretch; gap: 24px; padding-top: 24px; padding-bottom: 24px; }
.sec-nav.v107 nav.q4-mega-list { flex: 1; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px 20px; align-content: start; }
.sec-nav.v107 .q4-mega-list a { padding: 6px 0; border-bottom: 1px dashed var(--line); font-size: .9rem; overflow-wrap: anywhere; }
.sec-nav.v107 .q4-mega-cards { flex: 0 0 220px; display: grid; gap: 10px; align-content: start; }
.sec-nav.v107 .q4-mcard { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; border: 1px solid var(--brand); border-radius: var(--radius); color: var(--brand-text); text-decoration: none; }
.sec-nav.v107 .q4-mcard i { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); font-style: normal; }
/* 108: 세 줄 메뉴 + 끝 칸 버튼 */
.sec-nav.v108 .q4-top { border-bottom: 1px solid var(--line); align-items: stretch; min-height: 34px; }
.sec-nav.v108 nav.q4-tabs { display: flex; }
.sec-nav.v108 .q4-tabs a { display: flex; align-items: center; padding: 0 16px; border-right: 1px solid var(--line); color: var(--muted); text-decoration: none; white-space: nowrap; }
.sec-nav.v108 .q4-tabs a:first-child { border-left: 1px solid var(--line); }
.sec-nav.v108 .q4-tabs a.on { color: var(--brand-text); font-weight: 700; }
.sec-nav.v108 .q4-top nav.q4-util { align-self: center; }
.sec-nav.v108 .nx-grid3 { min-height: 84px; }
.sec-nav.v108 .nx-grid3 .a-logo { font-size: 1.4rem; }
.sec-nav.v108 .q4-pair { display: flex; justify-self: start; }
.sec-nav.v108 .q4-pair .nx-cta { border-radius: 0; }
.sec-nav.v108 .q4-pair .nx-cta:first-child { border-radius: var(--btn-radius) 0 0 var(--btn-radius); }
.sec-nav.v108 .q4-pair .nx-cta:last-child { border-radius: 0 var(--btn-radius) var(--btn-radius) 0; }
.sec-nav.v108 .q4-pair .nx-cta:only-child { border-radius: var(--btn-radius); }
.sec-nav.v108 .q4-dday { font-size: 1.5rem; }
.sec-nav.v108 .q4-menurow { min-height: 0; align-items: stretch; gap: 0; }
.sec-nav.v108 nav.nx-menu { flex: 1; justify-content: space-around; gap: 0; }
.sec-nav.v108 .nx-menu a { padding: 16px 10px 13px; border-bottom: 3px solid transparent; font-weight: 700; }
.sec-nav.v108 .nx-menu a[aria-current], .sec-nav.v108 .nx-menu a:hover { color: var(--brand-text); border-bottom-color: var(--brand); }
.sec-nav.v108 .nx-cta.q4-endcell { height: auto; border-radius: 0; padding: 0 26px; }
.sec-nav.v108 .q4-subrow { background: var(--bg-alt); border-top: 1px solid var(--line); }
.sec-nav.v108 .q4-subrow .nx-row { min-height: 44px; justify-content: space-around; gap: 4px 20px; flex-wrap: wrap; }
.sec-nav.v108 .q4-subrow a { color: var(--muted); font-size: .86rem; text-decoration: none; white-space: nowrap; }
.sec-nav.v108 .q4-subrow a:hover { color: var(--brand-text); }
/* 109: 큰 글씨 메뉴 + 배지 버튼 */
.sec-nav.v109 .q4-top { min-height: 30px; padding-top: 6px; }
.sec-nav.v109 .nx-main { min-height: 78px; gap: 28px; align-items: center; padding-bottom: 10px; }
.sec-nav.v109 nav.nx-menu { gap: 0 22px; }
.sec-nav.v109 .nx-menu a { font-size: 1.28rem; font-weight: 600; letter-spacing: -.02em; }
.sec-nav.v109 .nx-end { gap: 20px; }
.sec-nav.v109 .q4-bigbtn { position: relative; display: inline-flex; align-items: center; height: 50px; padding: 0 26px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-weight: 800; font-size: 1.02rem; text-decoration: none; white-space: nowrap; box-shadow: var(--shadow); }
.sec-nav.v109 .q4-badge { position: absolute; left: 50%; bottom: -10px; transform: translateX(-50%); padding: 1px 9px; border-radius: 6px; background: var(--dark-bg); color: var(--dark-text); font-size: 11px; font-weight: 700; white-space: nowrap; }
/* 110: 메뉴 위 작은 배지 */
.sec-nav.v110 .nx-row { min-height: 84px; gap: 40px; }
.sec-nav.v110 nav.nx-menu { gap: 0 30px; }
.sec-nav.v110 .nx-menu a { position: relative; display: inline-flex; align-items: center; gap: 6px; font-weight: 700; font-size: .95rem; }
.sec-nav.v110 .nx-menu a:not(:first-child)::after { content: ''; width: 5px; height: 5px; margin-top: -3px; border: solid var(--muted); border-width: 0 1.5px 1.5px 0; transform: rotate(45deg); }
.sec-nav.v110 .q4-badge { position: absolute; left: 0; bottom: calc(100% - 2px); padding: 2px 8px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-size: 11px; font-weight: 700; white-space: nowrap; }
.sec-nav.v110 nav.q4-util-in a { font-size: 12.5px; color: var(--text); font-weight: 600; }
/* 111: 검색칸 + 전체보기 칸 */
.sec-nav.v111 .q4-topline { background: var(--bg-alt); border-bottom: 1px solid var(--line); }
.sec-nav.v111 .q4-topline .nx-row { min-height: 34px; }
.sec-nav.v111 .q4-topline .q4-util a { color: var(--brand-text); }
.sec-nav.v111 .nx-main { min-height: 92px; gap: 20px; }
.sec-nav.v111 .q4-search { margin-left: 32px; border: 1px solid var(--line); background: var(--bg-alt); border-radius: var(--radius); }
.sec-nav.v111 .nx-cta { height: 46px; }
.sec-nav.v111 .q4-dday.big { font-size: 1.6rem; }
.sec-nav.v111 .q4-menurow { min-height: 0; gap: 0; align-items: stretch; }
.sec-nav.v111 .q4-all summary { width: auto; height: 52px; display: inline-flex; align-items: center; gap: 10px; padding: 0 26px; background: var(--brand); color: var(--brand-contrast); font-weight: 700; white-space: nowrap; }
.sec-nav.v111 .q4-all .nx-bars { display: grid; gap: 3px; width: 14px; }
.sec-nav.v111 .q4-all .nx-bars i { display: block; height: 2px; background: currentColor; }
.sec-nav.v111 nav.nx-menu { padding-left: 28px; gap: 0 36px; }
.sec-nav.v111 .nx-menu a { font-weight: 700; }
.sec-nav.v111 .q4-telcell { margin-left: auto; display: flex; align-items: center; gap: 8px; padding: 0 22px; background: var(--brand-soft); color: var(--brand-text); text-decoration: none; font-weight: 700; white-space: nowrap; }
.sec-nav.v111 .q4-telcell svg { width: 18px; height: 18px; }
/* 112: 아래 줄 넓은 색 버튼 */
.sec-nav.v112 .nx-main { min-height: 80px; gap: 16px; }
.sec-nav.v112 .q4-sub { padding-left: 16px; border-left: 1px solid var(--line); color: var(--muted); font-size: .88rem; font-weight: 600; white-space: nowrap; }
.sec-nav.v112 .q4-opill { display: inline-flex; align-items: center; height: 36px; padding: 0 16px; border: 1px solid var(--line); border-radius: 999px; color: var(--text); text-decoration: none; font-size: .85rem; white-space: nowrap; }
.sec-nav.v112 .q4-ocircle { display: grid; place-items: center; width: 36px; height: 36px; border: 1.5px solid var(--text); border-radius: 10px; color: var(--text); }
.sec-nav.v112 .q4-ocircle svg { width: 16px; height: 16px; }
.sec-nav.v112 .q4-menurow { min-height: 72px; }
.sec-nav.v112 nav.nx-menu { flex: 1; justify-content: space-between; max-width: 760px; }
.sec-nav.v112 .nx-menu a { font-size: 1.02rem; font-weight: 600; }
.sec-nav.v112 .q4-widebtn { display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-width: 200px; height: 48px; padding: 0 24px; border-radius: var(--radius); background: linear-gradient(100deg, var(--brand), color-mix(in srgb, var(--brand) 72%, var(--brand-contrast))); color: var(--brand-contrast); font-weight: 700; text-decoration: none; white-space: nowrap; }
/* 113: 알약 안내 + 밑줄 검색칸 */
.sec-nav.v113 .nx-main { min-height: 74px; }
.sec-nav.v113 .nx-end { gap: 8px; }
.sec-nav.v113 .q4-info { padding: 8px 18px; border-radius: 999px; background: var(--brand-soft); color: var(--brand-text); font-size: .85rem; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 380px; }
.sec-nav.v113 .q4-gpill { display: inline-flex; align-items: center; height: 36px; padding: 0 16px; border-radius: 999px; background: var(--bg-alt); color: var(--text); text-decoration: none; font-size: .88rem; font-weight: 600; white-space: nowrap; }
.sec-nav.v113 .nx-cta.sm { height: 36px; }
.sec-nav.v113 .q4-menurow { min-height: 54px; }
.sec-nav.v113 nav.nx-menu { gap: 0 48px; }
.sec-nav.v113 .nx-menu a { font-weight: 700; }
.sec-nav.v113 .q4-search.line { margin-left: auto; flex: 0 1 200px; height: 34px; padding: 0 2px; border: 0; border-bottom: 2px solid var(--text); border-radius: 0; background: none; font-size: .85rem; }
.sec-nav.v113 .q4-search.line svg { color: var(--text); width: 18px; height: 18px; }
/* 114: 디데이 윗줄 + 둥근 검색칸 */
.sec-nav.v114 .q4-top { min-height: 52px; }
.sec-nav.v114 .q4-ddwrap { display: inline-flex; align-items: center; gap: 6px; color: var(--brand-text); }
.sec-nav.v114 .q4-top .nx-end { gap: 14px; }
.sec-nav.v114 .q4-search.pill { flex: 0 1 300px; width: 300px; height: 38px; border-width: 1px; border-color: var(--line); border-radius: 999px; font-size: .82rem; }
.sec-nav.v114 .nx-main { min-height: 76px; gap: 14px; }
.sec-nav.v114 .q4-ochip { padding: 4px 12px; border: 1px solid var(--line); border-radius: 999px; color: var(--muted); font-size: .8rem; text-decoration: none; white-space: nowrap; }
.sec-nav.v114 nav.nx-menu { margin-left: auto; gap: 0 30px; }
.sec-nav.v114 .nx-menu a { font-size: 1.05rem; font-weight: 700; }

/* 휴대폰: 윗줄 작은 링크는 숨기고, 메뉴는 아래 줄로 내려 옆으로 밀어 본다(a-menu 공통 규칙) */
@media (max-width: 860px) {
  .sec-nav.q4 .q4-search { flex: 1 0 100%; max-width: none; margin: 0; order: 4; height: 40px; }
  .sec-nav.v106 .nx-main, .sec-nav.v111 .nx-main { gap: 10px 14px; }
  .sec-nav.v107 .q4-bar .nx-row { flex-wrap: nowrap; }
  .sec-nav.v107 .q4-bar nav.nx-menu { order: 0; flex: 1 1 auto; }
  .sec-nav.v108 .q4-menurow, .sec-nav.v111 .q4-menurow { flex-wrap: nowrap; padding-top: 0; padding-bottom: 0; }
  .sec-nav.v108 .q4-menurow nav.nx-menu, .sec-nav.v111 .q4-menurow nav.nx-menu { order: 0; flex: 1 1 auto; }
  .sec-nav.v109 .nx-menu a { font-size: 1rem; }
}
@media (max-width: 720px) {
  .sec-nav.q4 .q4-hide-m, .sec-nav.q4 .q4-top nav.q4-util, .sec-nav.q4 .q4-mid nav.q4-util { display: none; }
  .sec-nav.q4 .q4-ico span { display: none; }
  .sec-nav.q4 .nx-grid3 { grid-template-columns: auto minmax(0, 1fr) auto; min-height: 0; }
  .sec-nav.q4 .nx-grid3 > .a-logo { justify-self: center; }
  .sec-nav.v101 .q4-promo .nx-row { min-height: 0; font-size: .9rem; }
  .sec-nav.v101 .q4-even a { flex: none; padding: 8px 0; }
  .sec-nav.v102 .q4-sns:not(:first-child) { display: none; }
  .sec-nav.v102 .q4-rep { padding: 0 12px; }
  .sec-nav.v103 .q4-top .q4-hours, .sec-nav.v103 .q4-top .q4-link { display: none; }
  .sec-nav.v103 .q4-top { min-height: 0; }
  .sec-nav.v103 .q4-menurow nav.nx-menu { gap: 0 22px; }
  .sec-nav.v104 .nx-end, .sec-nav.v101 .nx-end { gap: 12px; }
  .sec-nav.v104 .q4-pillrow .nx-row { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; }
  .sec-nav.v105 .q4-mid { min-height: 0; }
  .sec-nav.v105 nav.q4-cats { overflow-x: auto; scrollbar-width: none; }
  .sec-nav.v106 .q4-tick { max-width: 100%; }
  .sec-nav.v106 .nx-end { margin-left: auto; }
  .sec-nav.v107 .q4-chip { display: none; }
  .sec-nav.v107 nav.q4-mega-list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-nav.v107 .q4-mega-panel .nx-row { flex-direction: column; }
  .sec-nav.v107 .q4-mega-cards { flex: none; }
  .sec-nav.v108 nav.q4-tabs { overflow-x: auto; scrollbar-width: none; }
  .sec-nav.v108 .q4-pair { display: none; }
  .sec-nav.v108 .nx-grid3 > .nx-end .nx-tel small { display: none; }
  .sec-nav.v108 .q4-dday { font-size: 1rem; }
  .sec-nav.v108 .nx-menu a { padding: 12px 4px 9px; }
  .sec-nav.v108 .nx-cta.q4-endcell { padding: 0 12px; }
  .sec-nav.v108 .q4-subrow .nx-row { flex-wrap: nowrap; justify-content: flex-start; overflow-x: auto; scrollbar-width: none; }
  .sec-nav.v109 .nx-end .q4-ico { display: none; }
  .sec-nav.v109 .q4-bigbtn { height: 40px; padding: 0 16px; font-size: .9rem; }
  .sec-nav.v109 .nx-main { padding-bottom: 14px; }
  .sec-nav.v110 .nx-row { gap: 8px 14px; }
  .sec-nav.v110 nav.nx-menu { padding-top: 18px; }
  .sec-nav.v110 .nx-end { display: none; }
  .sec-nav.v111 .nx-main .nx-end { margin-left: auto; }
  .sec-nav.v111 .q4-dday.big { font-size: 1.05rem; }
  .sec-nav.v111 .q4-all summary { height: 44px; padding: 0 14px; }
  .sec-nav.v111 .q4-all nav.nx-drawer { position: fixed; left: 12px; right: 12px; top: auto; width: auto; }
  .sec-nav.v111 .nx-row nav.nx-menu { padding-left: 14px; gap: 0 20px; }
  .sec-nav.v111 .q4-telcell span { display: none; }
  .sec-nav.v111 .q4-telcell { padding: 0 14px; }
  .sec-nav.v112 .q4-sub, .sec-nav.v112 .q4-opill { display: none; }
  .sec-nav.v112 .q4-menurow { min-height: 0; }
  .sec-nav.v112 .q4-menurow > .nx-end { flex: 1 0 100%; order: 6; margin-left: 0; }
  .sec-nav.v112 .q4-widebtn { width: 100%; min-width: 0; height: 42px; }
  .sec-nav.v113 .q4-info, .sec-nav.v113 .q4-gpill { display: none; }
  .sec-nav.v113 .q4-search.line { flex: 1 0 100%; order: 7; }
  .sec-nav.v114 .q4-top { min-height: 0; }
  .sec-nav.v114 .q4-top .nx-end { flex: 1 0 100%; margin-left: 0; }
  .sec-nav.v114 .q4-search.pill { width: auto; flex: 1 1 auto; order: 0; }
  .sec-nav.v114 .q4-ochip { display: none; }
  .sec-nav.v114 .nx-burger { margin-left: auto; }
}`;

// ───────── 하위메뉴탭 101~102 ─────────
function tabsOf(c) {
  const own = asList(c.props.탭).map((t) => (typeof t === 'string' ? { 글자: t, 링크: '#' } : t ?? {})).filter((t) => !isBlank(t.글자));
  if (own.length) return own;
  return asList(c.pages).map((pg) => ({ 글자: pg.제목, 링크: pg.file, 현재: pg.id === c.page?.id })).filter((t) => !isBlank(t.글자));
}
const tabLinks = (list) => list.map((t) => `<a href="${href(t.링크)}"${t.현재 ? ' aria-current="page"' : ''}>${esc(t.글자)}</a>`).join('');
const subNav = (id, c, inner) => {
  const list = tabsOf(c);
  if (!list.length) return `<nav class="sec-subtabs v${id}" hidden></nav>`;
  return `<nav class="sec-subtabs v${id}" aria-label="하위 메뉴"><div class="st-in">${inner(list)}</div></nav>`;
};
const SUB = [
  // 하위메뉴 군집 3 (1곳): 연한 띠 왼쪽 글자 탭(지금 탭은 주색) + 오른쪽 테두리 상자 상담 버튼
  { id: 101, name: '탭 줄 + 상담 상자 버튼', 묶음: '칸 나눔 띠', usage: 1, source: 'shots/55bf306baa81/p1_s03.jpg',
    조사: [{ kind: '하위메뉴(LNB·탭)', cluster: 3, sd: 4638, brands: 1 }],
    html: (c) => subNav(101, c, (list) => {
      const label = c.props.버튼글자 ?? '상담 신청';
      const btn = isBlank(label) ? '' : `<a class="st-box" href="${href(c.props.버튼링크, '#consult')}">${ICON.chat}<span>${esc(label)}</span></a>`;
      return `<div class="st-tabs">${tabLinks(list)}</div>${btn}`;
    }) },
  // 상단메뉴 군집 27 (2곳): 왼쪽 세로 메뉴(LNB: 갈래 제목 + 칸 목록 + 전화 상자), 오른쪽 위치 줄 + 지금 페이지 큰 제목
  { id: 102, name: '왼쪽 세로 메뉴(LNB)', 묶음: '세로 메뉴', usage: 2, source: 'shots/58ef43539c7f/p1_s00.jpg',
    조사: [{ kind: '상단메뉴', cluster: 27, sd: 4189, brands: 2 }],
    html: (c) => subNav(102, c, (list) => {
      const cur = list.find((t) => t.현재) ?? list[0];
      const n = phoneOf(c);
      const telBox = n ? `<a class="st-tel" href="${esc(telHref(n))}"><small>전화 문의</small><b>${esc(n)}</b></a>` : '';
      const ttl = isBlank(c.props.제목) ? '' : `<b class="st-title">${esc(c.props.제목)}</b>`;
      const crumb = `<p class="st-crumb"><span>처음</span>${isBlank(c.props.제목) ? '' : `<span>${esc(c.props.제목)}</span>`}<span>${esc(cur.글자)}</span></p>`;
      return `<aside class="st-side">${ttl}<div class="st-list">${tabLinks(list)}</div>${telBox}</aside><div class="st-main">${crumb}<h2>${esc(cur.글자)}</h2>${isBlank(c.props.설명) ? '' : `<p class="st-desc">${esc(c.props.설명)}</p>`}</div>`;
    }) },
];
const SUB_CSS = `/* 하위메뉴탭 101~102 (T-125 p04) */
/* 101: 탭 줄 + 오른쪽 상담 상자 */
.sec-subtabs.v101 { padding: 0 20px; background: var(--bg-alt); border-bottom: 1px solid var(--line); }
.sec-subtabs.v101 .st-in { display: flex; align-items: center; gap: 24px; min-height: 64px; }
.sec-subtabs.v101 .st-tabs { flex: 1; display: flex; gap: 0 34px; min-width: 0; overflow-x: auto; scrollbar-width: none; }
.sec-subtabs.v101 .st-tabs::-webkit-scrollbar { display: none; }
.sec-subtabs.v101 .st-tabs a { padding: 18px 0; color: var(--text); font-weight: 500; }
.sec-subtabs.v101 .st-tabs a:hover, .sec-subtabs.v101 .st-tabs a[aria-current] { color: var(--brand-text); font-weight: 700; }
.sec-subtabs.v101 .st-box { flex: none; display: inline-flex; align-items: center; gap: 10px; padding: 8px 18px; border: 3px solid var(--text); background: var(--surface); color: var(--text); font-weight: 800; font-size: 1.05rem; }
.sec-subtabs.v101 .st-box svg { width: 26px; height: 26px; }
/* 102: 왼쪽 세로 메뉴(LNB) */
.sec-subtabs.v102 { padding: 40px 20px; }
.sec-subtabs.v102 .st-in { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 40px; align-items: start; }
.sec-subtabs.v102 .st-side { display: grid; gap: 14px; }
.sec-subtabs.v102 .st-title { padding: 14px 4px 12px; border-top: 4px solid var(--brand); font-size: 1.45rem; font-weight: 800; color: var(--brand-text); }
.sec-subtabs.v102 .st-list { display: grid; border-top: 1px solid var(--line); }
.sec-subtabs.v102 .st-list a { padding: 11px 14px; border-bottom: 1px solid var(--line); color: var(--muted); font-size: .92rem; white-space: normal; }
.sec-subtabs.v102 .st-list a:hover { color: var(--text); }
.sec-subtabs.v102 .st-list a[aria-current] { background: var(--brand); color: var(--brand-contrast); font-weight: 700; }
.sec-subtabs.v102 .st-tel { display: grid; gap: 2px; padding: 12px 14px; border: 1px solid var(--line); border-radius: var(--radius); color: var(--text); }
.sec-subtabs.v102 .st-tel small { font-size: .8rem; color: var(--muted); }
.sec-subtabs.v102 .st-tel b { font-size: 1.1rem; color: var(--brand-text); }
.sec-subtabs.v102 .st-main { padding-top: 6px; min-width: 0; }
.sec-subtabs.v102 .st-crumb { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; margin: 0 0 18px; font-size: .8rem; color: var(--muted); }
.sec-subtabs.v102 .st-crumb span + span::before { content: '›'; margin-right: 6px; }
.sec-subtabs.v102 h2 { margin: 0; padding-bottom: 16px; border-bottom: 2px solid var(--text); font-size: clamp(1.4rem, 2.6vw, 2rem); }
.sec-subtabs.v102 .st-desc { margin: 14px 0 0; color: var(--muted); }
@media (max-width: 720px) {
  .sec-subtabs.v101 { padding: 0 16px; }
  .sec-subtabs.v101 .st-in { gap: 12px; min-height: 52px; }
  .sec-subtabs.v101 .st-tabs { gap: 0 20px; }
  .sec-subtabs.v101 .st-tabs a { padding: 14px 0; }
  .sec-subtabs.v101 .st-box { padding: 6px 10px; border-width: 2px; font-size: .85rem; }
  .sec-subtabs.v101 .st-box svg { width: 18px; height: 18px; }
  .sec-subtabs.v102 { padding: 20px 16px; }
  .sec-subtabs.v102 .st-in { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  .sec-subtabs.v102 .st-list { display: flex; overflow-x: auto; scrollbar-width: none; border-top: 0; gap: 6px; }
  .sec-subtabs.v102 .st-list a { flex: none; border: 1px solid var(--line); border-radius: 999px; padding: 7px 14px; white-space: nowrap; }
  .sec-subtabs.v102 .st-title { font-size: 1.15rem; }
  .sec-subtabs.v102 .st-tel { display: none; }
  .sec-subtabs.v102 .st-main { order: -1; }
  .sec-subtabs.v102 .st-crumb { justify-content: flex-start; margin-bottom: 8px; }
}`;

// ───────── 조사 근거 / covered ─────────
const T = '상단메뉴';
const S = '하위메뉴(LNB·탭)';
const C = (kind, cluster, sd, brands, by) => ({ kind, cluster, sd, brands, by });

export default {
  blocks: [],
  shapes: [
    { type: '상단메뉴', variants: NAV, css: NAV_CSS },
    { type: '하위메뉴탭', variants: SUB, css: SUB_CSS },
  ],
  covered: [
    // 상단메뉴: 같은 모양 (T-105 a-menu 가 근거로 쓴 군집)
    C(T, 0, 4694, 61, '상단메뉴#14'), C(T, 2, 7754, 23, '상단메뉴#15'), C(T, 4, 2363, 6, '상단메뉴#16'), C(T, 5, 612, 5, '상단메뉴#17'),
    C(T, 6, 427, 4, '상단메뉴#18'), C(T, 7, 407, 4, '상단메뉴#19'), C(T, 8, 7540, 4, '상단메뉴#20'), C(T, 9, 421, 3, '상단메뉴#21'),
    C(T, 10, 5006, 3, '상단메뉴#22'), C(T, 14, 824, 2, '상단메뉴#23'), C(T, 15, 128, 2, '상단메뉴#20'), C(T, 16, 182, 2, '상단메뉴#24'),
    C(T, 18, 6432, 2, '상단메뉴#25'), C(T, 19, 6575, 2, '상단메뉴#26'), C(T, 20, 152, 2, '상단메뉴#27'), C(T, 22, 5870, 2, '상단메뉴#28'),
    C(T, 29, 6938, 2, '상단메뉴#29'), C(T, 31, 7408, 1, '상단메뉴#34'), C(T, 48, 6551, 1, '상단메뉴#33'),
    // 상단메뉴: 기존 모양과 사실상 같음
    C(T, 1, 6702, 27, '상단메뉴#12'), // 로고 / 가운데 메뉴 / 오른쪽 채운 상담 버튼
    C(T, 3, 6170, 13, '상단메뉴#31'), // 메뉴마다 꺾쇠 + 오른쪽 진한 둥근 버튼
    C(T, 12, 590, 3, '상단메뉴#29'), // 진한 바탕 + 흰 알약 버튼
    C(T, 23, 1762, 2, '상단메뉴#21'), // 사진 위에 겹친 메뉴
    C(T, 25, 559, 2, '상단메뉴#12'), // 오른쪽 채운 버튼 한 줄
    C(T, 37, 1566, 1, '상단메뉴#106'), // 로고 + 검색칸 + 작은 링크, 아래 색 메뉴 줄
    C(T, 41, 1724, 1, '상단메뉴#18'), // 회색 윗줄 + 로고·오른쪽 메뉴
    C(T, 44, 2707, 1, '상단메뉴#24'), // 세 줄 단추·가운데 큰 로고·아래 메뉴 줄
    // 상단메뉴: 제외 (다른 영역이거나 흐린 캡처)
    C(T, 13, 4799, 3, '제외:다른 영역(공지소식)'),
    C(T, 26, 1125, 2, '제외:다른 영역(메인배너)'), C(T, 43, 2659, 1, '제외:다른 영역(메인배너)'),
    C(T, 28, 5243, 2, '제외:다른 영역(하위메뉴, 하위메뉴탭#2 와 같음)'),
    C(T, 40, 1183, 1, '제외:다른 영역(팝업)'),
    C(T, 46, 5078, 1, '제외:흐린 캡처(팝업 뒤)'),
    // 하위메뉴(LNB·탭)
    C(S, 0, 2526, 3, '하위메뉴탭#1'), // 둥근 탭(#1)·회색 띠 칸 나눔(#3) 이 이 군집에서 나옴
    C(S, 2, 4424, 1, '하위메뉴탭#2'),
    C(S, 1, 2676, 1, '제외:다른 영역(상단메뉴, 상단메뉴#104 와 같음)'),
  ],
};
