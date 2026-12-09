// T-104 2단계(한 학원 모양까지 전부) 묶음 (p13-news). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-134): 조사 영역 '공지소식' 군집 0~73 → 공지소식 모양 101~119 / '자료실' 군집 0~10 → 자료실 모양 101~106.
// 모양(배치·칸 수·비율)만 참고했다. 학원 실제 사진·로고·문구는 쓰지 않는다.
// 사진이 없으면 학원 사진을 차례로 쓰고, 그것도 없으면 대표색 칸으로 그린다. 빈 값은 그 조각을 빼고 그린다.
// 분류 걸러보기(탭·알약)는 자바스크립트 없이 라디오 버튼 + CSS 로 동작한다(분류가 둘 이상일 때만 보인다).
//
// 공지소식 군집 → 처리
//   새 모양: 29→101 31→102 36→103 37→104 38·44→105 40→106 41→107 42→108 48→109 52→110
//            53→111 54→112 59→113 60→114 63→115 64→116 66→117 67→118 72→119
//   같은 모양(covered): 0~21 반복 군집은 T-112(more/g-news.js) 가 근거로 쓴 군집 → #11~#26
//            43·68·73 → #26 (공지 목록 + 사진 둘러보기)  57·69 → #18 (번호 표 게시판)
//   제외(covered): 팝업에 가림 13·15·18·25·27·30·32·33·35·49·51·58·61·62 / 빈 캡처 47·56·70 / 캡처 없음 45·46
//            다른 영역 11(갤러리)·19(영상)·22(하위메뉴탭)·23(채용)·24(SNS 띠)·26(학원소개)·28(교재)·34(이벤트 페이지)
//                      39(커리큘럼)·50·65(강사소개)·55(학과 안내)·71(띠배너)
// 자료실 군집 → 처리
//   새 모양: 3→101 4→102 6→103 7→104 9→105 10→106
//   같은 모양(covered): 0→#12 1→#13 (T-112)
//   제외(covered): 2 다른 영역(고객센터 띠) / 5 다른 영역(사이트맵 탭) / 8 팝업에 가림
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { list, str, photos, img, pinFirst, mapLink } from '../parts.js';
import { 공지소식 } from '../sections.js';
import { 자료실 } from '../extra.js';

const addInputs = (def, more) => { if (def) for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(공지소식, {
  전체링크: { label: '제목 옆 "더보기" 이동할 곳 (비면 버튼 없음)', type: 'link' },
});
addInputs(자료실, {
  전체링크: { label: '"전체 보기" 버튼 이동할 곳 (자료실 모양 104·105, 비면 버튼 없음)', type: 'link' },
});

// ───────── 공용 조각 ─────────
const S = (p) => `shots/${p}.jpg`;
const brs = (s) => esc(s).replace(/\r?\n/g, '<br>');
const ext = (href) => (/^https?:/i.test(str(href)) ? ' rel="noopener"' : '');
/** 링크가 있으면 <a>, 없으면 <div> */
const box = (href, inner, cls = '') => (isBlank(href)
  ? `<div class="${cls}">${inner}</div>`
  : `<a class="${cls}" href="${esc(safeUrl(href))}"${ext(href)}>${inner}</a>`);
const toItem = (n) => (typeof n === 'string' ? { 제목: n } : n ?? {});
const BRACKET = /^\s*\[([^\]]{1,12})\]\s*/;
const plain = (n) => str(n.제목).replace(BRACKET, '');
const title = (n) => esc(plain(n));
/** 분류: 항목의 분류 → 제목 앞 [분류] → 고정이면 '중요 공지', 아니면 '새 소식' */
const catOf = (n) => str(n.분류).trim() || BRACKET.exec(str(n.제목))?.[1] || (n.고정 ? '중요 공지' : '새 소식');
const tag = (n) => (n.고정 ? '<span class="p13-pin">공지</span>' : '');
const date = (n) => (isBlank(n.날짜) ? '' : `<time>${esc(n.날짜)}</time>`);
const body = (n, cls = 'p13-text') => (isBlank(n.글) ? '' : `<p class="${cls}">${brs(n.글)}</p>`);
const hashId = (s) => { let h = 0; for (const ch of s) h = (h * 31 + ch.codePointAt(0)) >>> 0; return h.toString(36); };
const defTone = (c, tone) => (isBlank(c.props.바탕) ? tone : '');

/** 항목 목록: 고정 먼저, 개수만큼, 제목 없는 것은 뺀다 */
const pick = (p, def, max = 99) => pinFirst(list(p.항목).map(toItem).filter((n) => !isBlank(str(n.제목).trim())))
  .slice(0, Math.min(Number(p.개수) || def, max));
const notes = (c, max) => pick(c.props, 5, max);
const posts = (c, max) => pick(c.props, 10, max);
/** 분류별 묶음 (나온 차례대로) */
const groups = (items, max = 4) => {
  const m = new Map();
  for (const n of items) { const k = catOf(n); if (!m.has(k)) m.set(k, []); m.get(k).push(n); }
  return [...m.entries()].slice(0, max);
};
/** 항목 사진 → 없으면 학원 사진을 차례로 → 둘 다 없으면 null */
const photoOf = (c, n, i) => {
  if (!isBlank(n.사진)) return { 그림: n.사진, 설명: plain(n) };
  const ps = photos(c.academy.사진);
  return ps.length ? { ...ps[i % ps.length], 설명: plain(n) } : null;
};
/** 사진 칸: 사진이 없으면 대표색 칸(분류 글자) */
const fig = (c, n, i, cls = 'p13-fig') => { const p = photoOf(c, n, i); return `<div class="${cls}${p ? '' : ' p13-nop'}">${p ? img(p) : `<span>${esc(catOf(n))}</span>`}</div>`; };
const head = (c) => `<div class="sec-head">${c.atom('제목', 2, { 글: c.props.제목 })}${isBlank(c.props.소개) ? '' : c.atom('본문', 1, { 글: c.props.소개 })}</div>`;
const moreHref = (c) => c.props.전체링크;
const more = (c, label = '더보기', cls = 'p13-more') => (isBlank(moreHref(c)) ? '' : `<a class="${cls}" href="${esc(safeUrl(moreHref(c)))}"${ext(moreHref(c))}>${label}</a>`);
const topRow = (c, label) => `<div class="p13-top">${c.atom('제목', 2, { 글: c.props.제목 })}${more(c, label)}</div>`;
const rowIn = (n, pre = '') => `${tag(n)}${pre}<span class="p13-t">${title(n)}</span>${date(n)}`;
const rows = (items, cls = 'p13-rows', it = () => '', pre = () => '') => (items.length
  ? `<ul class="${cls}">${items.map((n) => `<li class="${it(n)}">${box(n.링크, rowIn(n, pre(n)), 'p13-row')}</li>`).join('')}</ul>` : '');

/** 분류 걸러보기: 라디오(전체 + 분류) → .p13-it 항목 중 맞는 것만 보인다. 분류가 하나면 끈다. */
const MAXCAT = 5;
const filter = (key, items) => {
  const cats = [...new Set(items.map(catOf))].slice(0, MAXCAT);
  if (cats.length < 2) return { on: false, radios: '', labels: () => '', k: () => ' p13-it' };
  const id = `p13${key}-${hashId(items.map((n) => catOf(n) + plain(n)).join('|'))}`;
  const all = ['전체', ...cats];
  return {
    on: true,
    radios: all.map((_, i) => `<input type="radio" class="p13-r" name="${id}" id="${id}-${i}"${i ? '' : ' checked'}>`).join(''),
    labels: (cls = '') => `<div class="p13-tabs ${cls}">${all.map((k, i) => `<label for="${id}-${i}">${esc(k)}</label>`).join('')}</div>`,
    k: (n) => { const i = cats.indexOf(catOf(n)); return ` p13-it ${i >= 0 ? `p13-k${i + 1}` : 'p13-kx'}`; },
  };
};

const ICON = {
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  talk: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h.01M12 10h.01M16 10h.01"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  horn: '<path d="M3 10v4h4l6 4V6l-6 4z"/><path d="M16 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>',
  news: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
};
const ic = (k, cls = 'p13-ic') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

const 조사 = (kind, ...cs) => cs.map(([cluster, sd, brands = 1]) => ({ kind, cluster, sd, brands }));

// ── 날짜 → 달력 (모양 104) ──
const DATE = /(\d{2,4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/;
const ymd = (n) => {
  const m = DATE.exec(str(n.날짜)); if (!m) return null;
  let y = Number(m[1]); if (y < 100) y += 2000;
  const mo = Number(m[2]); const d = Number(m[3]);
  return mo >= 1 && mo <= 12 && d >= 1 && d <= 31 ? { y, mo, d } : null;
};
const calendar = (items) => {
  const ds = items.map(ymd).filter(Boolean);
  if (!ds.length) return '';
  const top = ds.reduce((a, b) => (b.y * 1000 + b.mo * 40 + b.d > a.y * 1000 + a.mo * 40 + a.d ? b : a));
  const { y, mo } = top;
  const marks = new Map();
  for (const n of items) { const t = ymd(n); if (t && t.y === y && t.mo === mo) { if (!marks.has(t.d)) marks.set(t.d, []); marks.get(t.d).push(plain(n)); } }
  const first = new Date(Date.UTC(y, mo - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const cells = [...Array(first).fill(0), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(0);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  const td = (d) => {
    if (!d) return '<td></td>';
    const m = marks.get(d);
    return m ? `<td class="on"><b>${d}</b><small>${esc(m.join(', '))}</small></td>` : `<td><b>${d}</b></td>`;
  };
  return `<table class="p13-cal"><caption>${y}년 ${mo}월</caption><thead><tr>${['일', '월', '화', '수', '목', '금', '토'].map((w) => `<th scope="col">${w}</th>`).join('')}</tr></thead><tbody>${weeks.map((w) => `<tr>${w.map(td).join('')}</tr>`).join('')}</tbody></table>`;
};

// ═════════════════════════════════════════════════════════
// 공지소식 101~119
// ═════════════════════════════════════════════════════════
const NOTICE = [
  // 군집 29: 공지 목록 왼쪽 + 오른쪽 지도·주소 칸 (팝업에 일부 가렸지만 배치는 보임)
  { id: 101, name: '공지 목록 + 지도 칸', 묶음: '좌우 나눔', usage: 1, source: S('0ec485978879/p0_s04'), 조사: 조사('공지소식', [29, 1484]),
    html: (c) => {
      const a = c.academy;
      const map = isBlank(a.주소) ? '' : `<a class="p13-map" href="${esc(mapLink(a.주소))}" rel="noopener"><span class="p13-map-art">${ic('pin')}</span><span class="p13-map-txt"><b>오시는 길</b><span>${esc(a.주소)}</span></span><span class="p13-map-go">지도 보기 ›</span></a>`;
      return c.wrap(`<div class="p13-split${map ? '' : ' p13-one'}"><div>${topRow(c, '더보기 ›')}${rows(notes(c))}</div>${map}</div>`);
    } },
  // 군집 31: 연한 바탕 · 왼쪽 큰 제목 + 아래 더보기, 오른쪽 점선 줄 목록
  { id: 102, name: '왼쪽 제목 + 점선 줄', 묶음: '좌우 나눔', usage: 1, source: S('0ba92a5ae0c6/p0_s05'), 조사: 조사('공지소식', [31, 1759]),
    html: (c) => c.wrap(`<div class="p13-102">${`<div class="p13-102-side">${c.atom('제목', 2, { 글: c.props.제목 })}${more(c)}</div>`}${rows(notes(c), 'p13-102-rows')}</div>`, defTone(c, 'p13-tint')) },
  // 군집 36: 제목 + 전체보기, 줄마다 테두리 분류 알약 + 제목
  { id: 103, name: '테두리 분류 알약 줄', 묶음: '목록형', usage: 1, source: S('b6e612f4546f/p0_s05'), 조사: 조사('공지소식', [36, 2794]),
    html: (c) => c.wrap(`${topRow(c, '전체보기 ›')}${rows(notes(c), 'p13-rows p13-103', () => '', (n) => `<span class="p13-ocat">${esc(catOf(n))}</span>`)}`) },
  // 군집 37: 가운데 제목, 왼쪽 달력(소식 있는 날 표시) + 오른쪽 사진 소식 카드
  { id: 104, name: '달력 + 일정 소식 카드', 묶음: '달력·일정', usage: 1, source: S('146d66e5bff6/p0_s02'), 조사: 조사('공지소식', [37, 4470]),
    html: (c) => {
      const items = notes(c);
      const cal = calendar(items);
      const cards = items.slice(0, 3).map((n, i) => `<li>${box(n.링크, `${fig(c, n, i, 'p13-fig p13-104-th')}<div class="p13-104-tx"><h3>${title(n)}</h3>${date(n)}</div>`, 'p13-104-card')}</li>`).join('');
      return c.wrap(`${head(c)}<div class="p13-104${cal ? '' : ' p13-one'}">${cal}${cards ? `<ul class="p13-104-list">${cards}</ul>` : ''}</div>`);
    } },
  // 군집 38·44: 전체 건수 줄 + 테두리 표(번호·제목·글쓴이·날짜), 머리줄 연한 바탕
  { id: 105, name: '상자 표 + 글쓴이 칸', 묶음: '표 게시판', usage: 2, source: S('146d66e5bff6/p1_s01'), 조사: 조사('공지소식', [38, 4475], [44, 5374]),
    html: (c) => {
      const items = notes(c);
      let no = items.filter((n) => !n.고정).length;
      const who = str(c.academy.이름).trim();
      const trs = items.map((n) => {
        const num = n.고정 ? '<span class="p13-pin">공지</span>' : String(no--);
        const t = isBlank(n.링크) ? title(n) : `<a href="${esc(safeUrl(n.링크))}"${ext(n.링크)}>${title(n)}</a>`;
        return `<tr${n.고정 ? ' class="pin"' : ''}><td class="p13-no">${num}</td><td class="p13-tt">${t}</td>${who ? `<td class="p13-who">${esc(who)}</td>` : ''}<td class="p13-dt">${esc(n.날짜 ?? '')}</td></tr>`;
      }).join('');
      return c.wrap(`${head(c)}<div class="p13-bar"><p>전체 <b>${items.length}</b>건</p>${more(c, '전체 글 보기', 'p13-btn')}</div><div class="p13-105-wrap"><table class="p13-105"><thead><tr><th class="p13-no" scope="col">번호</th><th scope="col">제목</th>${who ? '<th class="p13-who" scope="col">글쓴이</th>' : ''}<th class="p13-dt" scope="col">날짜</th></tr></thead><tbody>${trs}</tbody></table></div>`);
    } },
  // 군집 40: 어두운 바탕 · 가운데 제목 · 사진 위 글씨 5칸 + 아래 알약 버튼
  { id: 106, name: '어두운 사진 글씨 5칸', 묶음: '어두운 바탕', usage: 1, source: S('0cde1d3a465f/p0_s03'), 조사: 조사('공지소식', [40, 5184]),
    html: (c) => {
      const tiles = notes(c, 5).map((n, i) => {
        const p = photoOf(c, n, i);
        return `<li>${box(n.링크, `${p ? img(p) : ''}<span class="p13-106-t">${title(n)}</span>${n.고정 ? '<i class="p13-106-n" aria-label="중요">N</i>' : ''}`, `p13-106-tile${p ? '' : ' p13-nop'}`)}</li>`;
      }).join('');
      return c.wrap(`${head(c)}<ul class="p13-106">${tiles}</ul>${more(c, '전체 보기 ›', 'p13-pill')}`, defTone(c, 'dark'));
    } },
  // 군집 41: 왼쪽 분류 글자 탭 · 가운데 제목, 아래 사진 카드 옆으로 넘기기(분류 네모 + 제목 + 요약)
  { id: 107, name: '탭 + 가운데 제목 + 넘김 카드', 묶음: '카드 넘김', usage: 1, source: S('333de62d7cf3/p0_s04'), 조사: 조사('공지소식', [41, 5204]),
    html: (c) => {
      const items = notes(c); const f = filter('107', items);
      const cards = items.map((n, i) => `<li class="${f.k(n).trim()}">${box(n.링크, `${fig(c, n, i)}<div class="p13-107-tx"><p><span class="p13-sq">${esc(catOf(n))}</span><b>${title(n)}</b></p>${body(n)}</div>`, 'p13-107-card')}</li>`).join('');
      return c.wrap(`<div class="p13-flt">${f.radios}<div class="p13-107-h">${f.on ? f.labels('p13-107-tabs') : '<span></span>'}${c.atom('제목', 2, { 글: c.props.제목 })}<span></span></div><ul class="p13-107" tabindex="0" aria-label="소식 넘겨 보기">${cards}</ul></div>`);
    } },
  // 군집 42: 제목 + 더보기 →, 사진 카드 3칸 · 테두리 배지 · 굵은 제목 · 요약 · 날짜
  { id: 108, name: '사진 3칸 + 배지·요약', 묶음: '카드 격자', usage: 1, source: S('6819686d0929/p0_s04'), 조사: 조사('공지소식', [42, 5219]),
    html: (c) => c.wrap(`${topRow(c, '더보기 →')}<ul class="p13-108">${notes(c, 3).map((n, i) => `<li>${box(n.링크, `${fig(c, n, i)}<span class="p13-ocat">${esc(catOf(n))}</span><h3>${title(n)}</h3>${body(n)}${date(n)}`, 'p13-108-card')}</li>`).join('')}</ul>`) },
  // 군집 48: 아이콘 + 가운데 제목 · 분류 알약 걸러보기 · 사진 카드 4칸(화살표 동그라미) + 전체 소식 보기 칸
  { id: 109, name: '알약 걸러보기 + 4칸 카드', 묶음: '카드 격자', usage: 1, source: S('1bc100e91a35/p0_s03'), 조사: 조사('공지소식', [48, 5529]),
    html: (c) => {
      const items = notes(c, 7); const f = filter('109', items);
      const cards = items.map((n, i) => `<li class="${f.k(n).trim()}">${box(n.링크, `${fig(c, n, i)}<div class="p13-109-tx"><p class="p13-meta">${esc(catOf(n))}${isBlank(n.날짜) ? '' : ` · ${esc(n.날짜)}`}</p><h3>${title(n)}</h3>${n.링크 ? `<span class="p13-go">${ic('arrow')}</span>` : ''}</div>`, 'p13-109-card')}</li>`).join('');
      const all = isBlank(moreHref(c)) ? '' : `<li class="p13-109-all"><a href="${esc(safeUrl(moreHref(c)))}"${ext(moreHref(c))}><small>More</small><b>전체 소식 보기</b><span class="p13-go">${ic('arrow')}</span></a></li>`;
      return c.wrap(`<div class="p13-109-h">${ic('horn', 'p13-ic p13-109-ic')}${c.atom('제목', 2, { 글: c.props.제목 })}</div><div class="p13-flt">${f.radios}${f.on ? f.labels('p13-pills') : ''}<ul class="p13-109">${cards}${all}</ul></div>`);
    } },
  // 군집 52: 큰 사진 카드 옆으로 넘기기 + 아래 막대 표시(누르면 그 카드로)
  { id: 110, name: '큰 사진 넘김 + 막대 표시', 묶음: '카드 넘김', usage: 1, source: S('32539bd47ce6/p0_s06'), 조사: 조사('공지소식', [52, 6080]),
    html: (c) => {
      const items = notes(c);
      const id = `p13s-${hashId(items.map(plain).join('|'))}`;
      const cards = items.map((n, i) => `<li id="${id}-${i}">${box(n.링크, `${fig(c, n, i)}<h3>${title(n)}</h3>`, 'p13-110-card')}</li>`).join('');
      const bars = items.length > 1 ? `<nav class="p13-bars" aria-label="소식 고르기">${items.map((n, i) => `<a href="#${id}-${i}" aria-label="${i + 1}번째 소식"${i ? '' : ' class="on"'}></a>`).join('')}</nav>` : '';
      return c.wrap(`${head(c)}<ul class="p13-110" tabindex="0" aria-label="소식 넘겨 보기">${cards}</ul>${bars}`);
    } },
  // 군집 53: 게시판 두 개 나란히(분류별) · 큰 제목 + 네모 +, 위 굵은 줄 · 제목 + 날짜
  { id: 111, name: '분류별 게시판 둘 나란히', 묶음: '좌우 나눔', usage: 1, source: S('7958125870b1/p0_s06'), 조사: 조사('공지소식', [53, 6116]),
    html: (c) => {
      const gs = groups(notes(c, 10), 2);
      const plus = isBlank(moreHref(c)) ? '' : `<a class="p13-plus" href="${esc(safeUrl(moreHref(c)))}"${ext(moreHref(c))} aria-label="더보기">+</a>`;
      const cols = gs.map(([k, arr]) => `<div class="p13-111-col"><div class="p13-111-h"><h3>${esc(k)}</h3>${plus}</div>${rows(arr)}</div>`).join('');
      return c.wrap(`${head(c)}<div class="p13-111${gs.length > 1 ? '' : ' p13-one'}">${cols}</div>`);
    } },
  // 군집 54: 왼쪽 색 머리 + 메뉴(분류) · 오른쪽 번호 표
  { id: 112, name: '왼쪽 메뉴 + 게시판 표', 묶음: '표 게시판', usage: 1, source: S('d3836c85651c/p1_s01'), 조사: 조사('공지소식', [54, 6132]),
    html: (c) => {
      const items = notes(c); const f = filter('112', items);
      let no = items.filter((n) => !n.고정).length;
      const trs = items.map((n) => {
        const num = n.고정 ? '<span class="p13-pin">공지</span>' : String(no--);
        const t = isBlank(n.링크) ? title(n) : `<a href="${esc(safeUrl(n.링크))}"${ext(n.링크)}>${title(n)}</a>`;
        return `<tr class="${f.k(n).trim()}${n.고정 ? ' pin' : ''}"><td class="p13-no">${num}</td><td class="p13-tt">${t}</td><td class="p13-dt">${esc(n.날짜 ?? '')}</td></tr>`;
      }).join('');
      return c.wrap(`<div class="p13-flt p13-112">${f.radios}<aside class="p13-112-side"><p class="p13-112-hd">알림마당</p>${f.labels('p13-112-menu')}</aside><div class="p13-112-main">${head(c)}<table class="p13-tbl"><thead><tr><th class="p13-no" scope="col">번호</th><th scope="col">제목</th><th class="p13-dt" scope="col">날짜</th></tr></thead><tbody>${trs}</tbody></table></div></div>`);
    } },
  // 군집 59: 테두리 상자 안 목록(첫 줄 강조) + 그림, 오른쪽 이벤트 배너 한 장
  { id: 113, name: '목록 상자 + 이벤트 배너', 묶음: '좌우 나눔', usage: 1, source: S('311fca87eb6a/p0_s06'), 조사: 조사('공지소식', [59, 6557]),
    html: (c) => {
      const items = notes(c);
      const lead = items.find((n) => n.고정) ?? items[0];
      if (!lead) return c.wrap(head(c));
      const rest = items.filter((n) => n !== lead);
      const art = photos(c.academy.사진)[1] ?? photos(c.academy.사진)[0];
      const plus = isBlank(moreHref(c)) ? '' : `<a class="p13-113-plus" href="${esc(safeUrl(moreHref(c)))}"${ext(moreHref(c))} aria-label="더보기">+</a>`;
      const left = rest.length ? `<div class="p13-113-l"><div class="p13-113-h">${c.atom('제목', 2, { 글: c.props.제목 })}${plus}</div><div class="p13-113-box${art ? '' : ' p13-one'}"><ul class="p13-113-ls">${rest.map((n, i) => `<li${i ? '' : ' class="on"'}>${box(n.링크, `<span class="p13-t">${title(n)}</span>`, 'p13-row')}</li>`).join('')}</ul>${art ? `<div class="p13-113-art">${img(art)}</div>` : ''}</div></div>` : '';
      const p = photoOf(c, lead, 0);
      const ban = `<div class="p13-113-r"><div class="p13-113-h"><h3>${esc(catOf(lead))}</h3></div>${box(lead.링크, `${p ? img(p) : ''}<div class="p13-113-cap"><strong>${title(lead)}</strong>${body(lead)}${date(lead)}</div>`, `p13-113-ban${p ? '' : ' p13-nop'}`)}</div>`;
      return c.wrap(`<div class="p13-113${left ? '' : ' p13-one'}">${left || `<div class="p13-113-h">${c.atom('제목', 2, { 글: c.props.제목 })}</div>`}${ban}</div>`);
    } },
  // 군집 60: 총 N개 + 분류 알약 걸러보기 + 표(번호·구분·제목·날짜), 고정 줄 연한 바탕
  { id: 114, name: '분류 알약 + 구분 표', 묶음: '표 게시판', usage: 1, source: S('311fca87eb6a/p1_s01'), 조사: 조사('공지소식', [60, 6562]),
    html: (c) => {
      const items = notes(c); const f = filter('114', items);
      let no = items.filter((n) => !n.고정).length;
      const trs = items.map((n) => {
        const t = isBlank(n.링크) ? title(n) : `<a href="${esc(safeUrl(n.링크))}"${ext(n.링크)}>${title(n)}</a>`;
        return `<tr class="${f.k(n).trim()}${n.고정 ? ' pin' : ''}"><td class="p13-no">${n.고정 ? '공지' : no--}</td><td class="p13-cat">${esc(catOf(n))}</td><td class="p13-tt">${t}</td><td class="p13-dt">${esc(n.날짜 ?? '')}</td></tr>`;
      }).join('');
      return c.wrap(`${head(c)}<div class="p13-flt">${f.radios}<p class="p13-count">총 <b>${items.length}</b>개</p>${f.on ? f.labels('p13-pills p13-114-pills') : ''}<table class="p13-tbl p13-114"><thead><tr><th class="p13-no" scope="col">번호</th><th class="p13-cat" scope="col">구분</th><th scope="col">제목</th><th class="p13-dt" scope="col">날짜</th></tr></thead><tbody>${trs}</tbody></table></div>`);
    } },
  // 군집 63: 아이콘 + 가운데 제목 · 위 큰 사진 2칸 + 아래 사진 3칸 · 더보기
  { id: 115, name: '큰 사진 2칸 + 작은 3칸', 묶음: '사진 강조', usage: 1, source: S('482051e4fcb0/p0_s02'), 조사: 조사('공지소식', [63, 6881]),
    html: (c) => {
      const items = notes(c, 8);
      const card = (n, i) => `<li>${box(n.링크, `${fig(c, n, i)}<h3>${title(n)}</h3>${date(n) ? `<p class="p13-meta">${date(n)}</p>` : ''}`, 'p13-115-card')}</li>`;
      const big = items.slice(0, 2); const small = items.slice(2);
      return c.wrap(`<div class="p13-115-h">${ic('news', 'p13-ic p13-115-ic')}${c.atom('제목', 2, { 글: c.props.제목 })}</div>${big.length ? `<ul class="p13-115 p13-115-big">${big.map(card).join('')}</ul>` : ''}${small.length ? `<ul class="p13-115 p13-115-sm">${small.map((n, i) => card(n, i + 2)).join('')}</ul>` : ''}${more(c, '더보기 +', 'p13-pill p13-115-more')}`);
    } },
  // 군집 64: 왼쪽 바로가기 상자(상담·오시는 길) + 전화 띠, 오른쪽 탭 소식(진한 공지 꼬리표 + 테두리 분류)
  { id: 116, name: '바로가기 상자 + 탭 소식', 묶음: '좌우 나눔', usage: 1, source: S('37c191b19491/p0_s03'), 조사: 조사('공지소식', [64, 6899]),
    html: (c) => {
      const a = c.academy;
      const quick = [
        isBlank(a.카카오채널) ? '' : [a.카카오채널, 'talk', '카카오톡 상담', '편하게 물어보세요'],
        isBlank(a.주소) ? '' : [mapLink(a.주소), 'pin', '오시는 길', a.주소],
        isBlank(a.운영시간) ? '' : ['', 'clock', '상담 시간', a.운영시간],
      ].filter(Boolean).map(([href, k, t, d]) => `<li>${box(href, `<span class="p13-116-ic">${ic(k)}</span><span class="p13-116-q"><b>${esc(t)}</b><small>${esc(d)}</small></span>${href ? '<span class="p13-116-arr" aria-hidden="true">›</span>' : ''}`, 'p13-116-row')}</li>`).join('');
      const tel = isBlank(a.전화) ? '' : `<a class="p13-116-tel" href="${esc(telHref(a.전화))}">${ic('phone', 'p13-ic p13-116-tic')}<span><small>${esc(a.이름 ?? '')} 상담 전화</small><b>${esc(a.전화)}</b></span></a>`;
      const side = quick || tel ? `<div class="p13-116-side">${quick ? `<ul class="p13-116-quick">${quick}</ul>` : ''}${tel}</div>` : '';
      const items = notes(c); const f = filter('116', items);
      const news = `<div class="p13-116-news p13-flt">${f.radios}${c.atom('제목', 2, { 글: c.props.제목 })}<div class="p13-116-bar">${f.on ? f.labels('p13-pills') : '<span></span>'}${more(c, 'MORE +')}</div>${rows(items, 'p13-116-rows', (n) => f.k(n).trim(), (n) => `<span class="p13-ocat">${esc(catOf(n))}</span>`)}</div>`;
      return c.wrap(`<div class="p13-116${side ? '' : ' p13-one'}">${side}${news}</div>`);
    } },
  // 군집 66: 제목 + MORE 알약, 줄마다 큰 번호(아래 날짜) + 제목
  { id: 117, name: '큰 번호 + 날짜 목록', 묶음: '목록형', usage: 1, source: S('b54b6d1cc3e8/p0_s03'), 조사: 조사('공지소식', [66, 7319]),
    html: (c) => {
      const items = notes(c);
      const lis = items.map((n, i) => `<li>${box(n.링크, `<span class="p13-117-no"><b>${i + 1}</b>${isBlank(n.날짜) ? '' : `<small>${esc(n.날짜)}</small>`}</span>${tag(n)}<span class="p13-t">${title(n)}</span>`, 'p13-117-row')}</li>`).join('');
      return c.wrap(`<div class="p13-117-top">${c.atom('제목', 2, { 글: c.props.제목 })}${isBlank(c.props.소개) ? '' : `<p>${esc(c.props.소개)}</p>`}${more(c, 'MORE', 'p13-pill p13-117-more')}</div><ul class="p13-117${items.length >= 6 ? ' p13-117-two' : ''}">${lis}</ul>`);
    } },
  // 군집 67: 색 바탕 · 제목 + (+), 점 목록 + 날짜, 오른쪽 '오시는 길' 네모 칸
  { id: 118, name: '색 바탕 목록 + 오시는 길', 묶음: '색 바탕', usage: 1, source: S('85844e4375b1/p0_s02'), 조사: 조사('공지소식', [67, 7532]),
    html: (c) => {
      const a = c.academy;
      const plus = isBlank(moreHref(c)) ? '' : `<a class="p13-118-plus" href="${esc(safeUrl(moreHref(c)))}"${ext(moreHref(c))} aria-label="더보기">+</a>`;
      const way = isBlank(a.주소) ? '' : `<a class="p13-118-way" href="${esc(mapLink(a.주소))}" rel="noopener">${ic('pin', 'p13-ic p13-118-ic')}<b>오시는 길</b><small>${esc(a.주소)}</small></a>`;
      return c.wrap(`<div class="p13-118${way ? '' : ' p13-one'}"><div><div class="p13-118-h">${c.atom('제목', 2, { 글: c.props.제목 })}${plus}</div>${rows(notes(c), 'p13-118-rows')}</div>${way}</div>`, defTone(c, 'tone-brand'));
    } },
  // 군집 72: 아이콘 제목 + 글 카드 3칸 격자, 오른쪽 학원 소개 상자 · 최근 글 · 상담 상자
  { id: 119, name: '글 카드 격자 + 옆 안내', 묶음: '카드 격자', usage: 1, source: S('e212ddb22e47/p0_s02'), 조사: 조사('공지소식', [72, 8498]),
    html: (c) => {
      const a = c.academy; const items = notes(c, 6);
      const cards = items.map((n, i) => `<li>${box(n.링크, `${fig(c, n, i)}<div class="p13-119-tx"><h3>${title(n)}</h3>${body(n)}</div>`, 'p13-119-card')}</li>`).join('');
      const intro = isBlank(a.이름) && isBlank(a.소개) ? '' : `<div class="p13-119-intro">${isBlank(a.이름) ? '' : `<b>${esc(a.이름)}</b>`}${isBlank(a.소개) ? '' : `<p>${esc(a.소개)}</p>`}</div>`;
      const recent = items.slice(0, 3).map((n, i) => `<li>${box(n.링크, `${fig(c, n, i, 'p13-fig p13-119-th')}<span><span class="p13-t2">${title(n)}</span>${date(n)}</span>`, 'p13-119-mini')}</li>`).join('');
      const call = isBlank(a.전화) ? '' : `<a class="p13-119-call" href="${esc(telHref(a.전화))}"><small>상담 문의</small><b>${esc(a.전화)}</b>${isBlank(a.운영시간) ? '' : `<span>${esc(a.운영시간)}</span>`}</a>`;
      return c.wrap(`<div class="p13-119"><div><div class="p13-119-h">${ic('news', 'p13-ic p13-119-ic')}${c.atom('제목', 2, { 글: c.props.제목 })}</div><ul class="p13-119-grid">${cards}</ul></div><aside class="p13-119-side">${intro}${recent ? `<ul class="p13-119-recent">${recent}</ul>` : ''}${call}</aside></div>`);
    } },
];

const flt = (scope) => `${scope} .p13-r { position: absolute; opacity: 0; pointer-events: none; }
${Array.from({ length: MAXCAT }, (_, i) => i + 1).map((k) => `${scope} .p13-r:nth-of-type(${k + 1}):checked ~ * .p13-it:not(.p13-k${k}) { display: none; }`).join('\n')}
${Array.from({ length: MAXCAT + 1 }, (_, i) => i + 1).map((k) => `${scope} .p13-r:nth-of-type(${k}):checked ~ * .p13-tabs label:nth-of-type(${k}), ${scope} .p13-r:nth-of-type(${k}):checked ~ .p13-tabs label:nth-of-type(${k}) { background: var(--p13-on-bg, transparent); color: var(--p13-on-fg, var(--brand-text)); border-color: var(--p13-on-bd, var(--brand)); font-weight: 700; }
${scope} .p13-r:nth-of-type(${k}):focus-visible ~ * .p13-tabs label:nth-of-type(${k}), ${scope} .p13-r:nth-of-type(${k}):focus-visible ~ .p13-tabs label:nth-of-type(${k}) { outline: 2px solid var(--brand); outline-offset: 2px; }`).join('\n')}
${scope} .p13-tabs label { cursor: pointer; }`;

const NOTICE_CSS = `
.sec-notice .p13-ic { width: 1em; height: 1em; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; flex: none; }
.sec-notice .p13-row { display: flex; align-items: baseline; gap: 10px; color: inherit; text-decoration: none; min-width: 0; }
.sec-notice a.p13-row:hover .p13-t { color: var(--brand-text); }
.sec-notice .p13-t { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-notice .p13-row time { flex: none; color: var(--muted); font-size: .86rem; }
.sec-notice .p13-rows { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--text); }
.sec-notice .p13-rows li { border-bottom: 1px solid var(--line); }
.sec-notice .p13-rows .p13-row { padding: 13px 4px; }
.sec-notice .p13-pin { flex: none; display: inline-block; background: var(--brand); color: var(--brand-contrast); font-size: .72rem; font-weight: 700; padding: 2px 8px; border-radius: 99px; line-height: 1.5; }
.sec-notice .p13-ocat { flex: none; display: inline-block; border: 1px solid var(--brand); color: var(--brand-text); font-size: .74rem; font-weight: 600; padding: 1px 10px; border-radius: 99px; line-height: 1.6; white-space: nowrap; }
.sec-notice .p13-text { margin: .3em 0 0; color: var(--muted); font-size: .92rem; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.sec-notice .p13-top { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 1.4rem; }
.sec-notice .p13-top > :first-child { margin: 0; min-width: 0; }
.sec-notice .p13-more { flex: none; font-size: .92rem; font-weight: 600; color: var(--muted); text-decoration: none; white-space: nowrap; }
.sec-notice .p13-more:hover { color: var(--brand-text); }
.sec-notice .p13-pill { display: table; margin: 28px auto 0; padding: 9px 22px; border-radius: 99px; border: 1px solid var(--line); color: var(--text); text-decoration: none; font-size: .9rem; font-weight: 600; }
.sec-notice .p13-btn { display: inline-flex; align-items: center; min-height: 38px; padding: 0 16px; border-radius: calc(var(--radius) / 2); background: var(--text); color: var(--bg, #fff); text-decoration: none; font-size: .86rem; font-weight: 600; }
.sec-notice .p13-fig { aspect-ratio: 16 / 10; border-radius: var(--radius); overflow: hidden; background: var(--brand-soft); }
.sec-notice .p13-fig img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sec-notice .p13-fig.p13-nop { display: grid; place-items: center; color: var(--brand-text); font-weight: 700; font-size: .9rem; }
.sec-notice .p13-meta { margin: 0; color: var(--muted); font-size: .82rem; }
.sec-notice .p13-meta time { color: inherit; }
.sec-notice .p13-split { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: clamp(24px, 4vw, 56px); align-items: start; }
.sec-notice .p13-one { grid-template-columns: minmax(0, 1fr) !important; }
.sec-notice.p13-tint { background: var(--bg-alt); }
.sec-notice .p13-pills { display: flex; flex-wrap: wrap; gap: 8px; --p13-on-bg: var(--brand); --p13-on-fg: var(--brand-contrast); --p13-on-bd: var(--brand); }
.sec-notice .p13-pills label { padding: 6px 16px; border: 1px solid var(--line); border-radius: 99px; font-size: .88rem; color: var(--muted); background: var(--surface); }
.sec-notice .p13-tbl { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: .94rem; }
.sec-notice .p13-tbl th { padding: 12px 8px; font-weight: 600; color: var(--muted); font-size: .86rem; border-bottom: 1px solid var(--line); background: var(--bg-alt); }
.sec-notice .p13-tbl td { padding: 13px 8px; border-bottom: 1px solid var(--line); }
.sec-notice .p13-no { width: 72px; text-align: center; color: var(--muted); }
.sec-notice .p13-dt { width: 116px; text-align: center; color: var(--muted); font-size: .86rem; white-space: nowrap; }
.sec-notice .p13-tt { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-notice .p13-tt a { color: inherit; text-decoration: none; }
.sec-notice .p13-tt a:hover { color: var(--brand-text); }
.sec-notice tr.pin { background: var(--brand-soft); }
.sec-notice tr.pin .p13-tt { font-weight: 700; }
@media (max-width: 720px) {
  .sec-notice .p13-split { grid-template-columns: minmax(0, 1fr); }
  .sec-notice .p13-top { flex-wrap: wrap; align-items: baseline; }
  .sec-notice .p13-no { width: 48px; padding-inline: 2px !important; }
  .sec-notice .p13-dt { width: 86px; font-size: .78rem; padding-inline: 2px !important; }
  .sec-notice .p13-row { flex-wrap: wrap; row-gap: 4px; }
  .sec-notice .p13-row .p13-t { flex-basis: 60%; }
}
${flt('.sec-notice')}

/* 101 공지 목록 + 지도 칸 */
.sec-notice.v101 .p13-map { display: flex; flex-direction: column; gap: 12px; padding: 14px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); color: inherit; text-decoration: none; }
.sec-notice.v101 .p13-map-art { aspect-ratio: 16 / 10; border-radius: calc(var(--radius) * .7); display: grid; place-items: center; font-size: 3rem; color: var(--brand); background: linear-gradient(var(--line) 1px, transparent 1px) 0 0 / 28px 28px, linear-gradient(90deg, var(--line) 1px, transparent 1px) 0 0 / 28px 28px, var(--brand-soft); }
.sec-notice.v101 .p13-map-txt { display: flex; flex-direction: column; gap: 4px; padding: 0 4px; }
.sec-notice.v101 .p13-map-txt span { color: var(--muted); font-size: .92rem; }
.sec-notice.v101 .p13-map-go { align-self: flex-end; padding: 0 4px 2px; font-size: .88rem; font-weight: 600; color: var(--brand-text); }

/* 102 왼쪽 제목 + 점선 줄 */
.sec-notice.v102 .p13-102 { display: grid; grid-template-columns: minmax(160px, 260px) minmax(0, 1fr); gap: clamp(20px, 5vw, 80px); }
.sec-notice.v102 .p13-102-side { display: flex; flex-direction: column; justify-content: space-between; gap: 16px; }
.sec-notice.v102 .p13-102-side > :first-child { margin: 0; font-weight: 500; }
.sec-notice.v102 .p13-102-side .p13-more { color: var(--text); text-decoration: underline; text-underline-offset: 4px; }
.sec-notice.v102 .p13-102-rows { list-style: none; margin: 0; padding: 0; }
.sec-notice.v102 .p13-102-rows li + li { border-top: 1px dashed var(--muted); }
.sec-notice.v102 .p13-102-rows .p13-row { padding: 14px 2px; color: var(--muted); }
@media (max-width: 720px) { .sec-notice.v102 .p13-102 { grid-template-columns: minmax(0, 1fr); } .sec-notice.v102 .p13-102-side .p13-more { order: 2; } }

/* 103 테두리 분류 알약 줄 */
.sec-notice.v103 .p13-top { border-bottom: 2px solid var(--text); padding-bottom: 14px; margin-bottom: 0; }
.sec-notice.v103 .p13-top > :first-child { font-size: 1.35rem; }
.sec-notice.v103 .p13-rows { border-top: 0; }
.sec-notice.v103 .p13-rows .p13-row { padding: 15px 4px; align-items: center; gap: 12px; }

/* 104 달력 + 일정 소식 카드 */
.sec-notice.v104 .sec-head { text-align: center; }
.sec-notice.v104 .p13-104 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px; align-items: start; }
.sec-notice.v104 .p13-cal { width: 100%; border-collapse: collapse; table-layout: fixed; background: var(--surface); }
.sec-notice.v104 .p13-cal caption { caption-side: top; text-align: left; padding: 0 0 10px; font-weight: 700; font-size: 1.05rem; }
.sec-notice.v104 .p13-cal th { padding: 8px 4px; font-size: .82rem; font-weight: 600; background: var(--brand-soft); color: var(--text); border: 1px solid var(--line); }
.sec-notice.v104 .p13-cal th:first-child { color: var(--brand-text); }
.sec-notice.v104 .p13-cal td { height: 64px; vertical-align: top; padding: 6px; border: 1px solid var(--line); font-size: .8rem; }
.sec-notice.v104 .p13-cal td b { display: inline-grid; place-items: center; min-width: 1.8em; height: 1.8em; font-weight: 600; color: var(--muted); }
.sec-notice.v104 .p13-cal td:first-child b { color: var(--brand-text); }
.sec-notice.v104 .p13-cal td.on b { background: var(--brand); color: var(--brand-contrast); border-radius: 50%; }
.sec-notice.v104 .p13-cal td small { display: block; margin-top: 3px; font-size: .72rem; line-height: 1.3; color: var(--text); overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.sec-notice.v104 .p13-104-list { list-style: none; margin: 0; padding: 0; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
.sec-notice.v104 .p13-104-list li + li { border-top: 1px solid var(--line); }
.sec-notice.v104 .p13-104-card { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: 16px; align-items: center; padding: 14px; color: inherit; text-decoration: none; }
.sec-notice.v104 .p13-104-th { aspect-ratio: 3 / 4; border-radius: calc(var(--radius) / 2); }
.sec-notice.v104 .p13-104-tx h3 { margin: 0 0 6px; font-size: 1.05rem; font-weight: 500; line-height: 1.4; }
.sec-notice.v104 .p13-104-tx time { color: var(--muted); font-size: .84rem; }
@media (max-width: 720px) { .sec-notice.v104 .p13-104 { grid-template-columns: minmax(0, 1fr); } .sec-notice.v104 .p13-cal td { height: 44px; padding: 3px; text-align: center; } .sec-notice.v104 .p13-cal td small { display: none; } .sec-notice.v104 .p13-104-card { grid-template-columns: 72px minmax(0, 1fr); } }

/* 105 상자 표 + 글쓴이 칸 */
.sec-notice.v105 .p13-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.sec-notice.v105 .p13-bar p { margin: 0; color: var(--muted); font-size: .9rem; }
.sec-notice.v105 .p13-bar b { color: var(--brand-text); }
.sec-notice.v105 .p13-105-wrap { border: 1px solid var(--line); }
.sec-notice.v105 .p13-105 { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: .92rem; }
.sec-notice.v105 .p13-105 th { padding: 13px 8px; background: var(--bg-alt); font-weight: 600; font-size: .86rem; border-bottom: 1px solid var(--line); }
.sec-notice.v105 .p13-105 td { padding: 13px 8px; border-bottom: 1px solid var(--line); }
.sec-notice.v105 .p13-105 tr:last-child td { border-bottom: 0; }
.sec-notice.v105 .p13-who { width: 120px; text-align: center; color: var(--muted); font-size: .86rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (max-width: 720px) { .sec-notice.v105 .p13-who { display: none; } }

/* 106 어두운 사진 글씨 5칸 */
.sec-notice.v106 .sec-head { text-align: center; }
.sec-notice.v106 .p13-106 { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 16px; }
.sec-notice.v106 .p13-106-tile { position: relative; display: block; aspect-ratio: 1 / 1; overflow: hidden; border-radius: var(--radius); background: var(--brand); color: #fff; text-decoration: none; }
.sec-notice.v106 .p13-106-tile img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; filter: brightness(.62); transition: transform .3s; }
.sec-notice.v106 a.p13-106-tile:hover img { transform: scale(1.05); }
.sec-notice.v106 .p13-106-tile.p13-nop { color: var(--brand-contrast); }
.sec-notice.v106 .p13-106-t { position: relative; display: block; padding: 22px 14px 0; text-align: center; font-weight: 700; font-size: 1.05rem; line-height: 1.35; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
.sec-notice.v106 .p13-106-n { position: absolute; top: 8px; right: 8px; width: 20px; height: 20px; display: grid; place-items: center; border-radius: 50%; background: var(--accent, var(--brand)); color: #fff; font-style: normal; font-size: .7rem; font-weight: 800; }
.sec-notice.v106 .p13-pill { border-color: var(--line); color: var(--text); background: var(--surface); }
@media (max-width: 720px) { .sec-notice.v106 .p13-106 { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; } .sec-notice.v106 .p13-106 li:first-child { grid-column: 1 / -1; } .sec-notice.v106 .p13-106 li:first-child .p13-106-tile { aspect-ratio: 2 / 1; } .sec-notice.v106 .p13-106-t { font-size: .95rem; padding-top: 16px; } }

/* 107 탭 + 가운데 제목 + 넘김 카드 */
.sec-notice.v107 .p13-107-h { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 16px; margin-bottom: 28px; }
.sec-notice.v107 .p13-107-h > h2, .sec-notice.v107 .p13-107-h > :nth-child(2) { margin: 0; text-align: center; }
.sec-notice.v107 .p13-107-tabs { display: flex; flex-wrap: wrap; gap: 4px 18px; --p13-on-fg: var(--brand-text); }
.sec-notice.v107 .p13-107-tabs label { position: relative; padding: 6px 0; font-size: .92rem; color: var(--muted); border: 0; }
.sec-notice.v107 .p13-107 { list-style: none; margin: 0; padding: 2px 2px 14px; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(260px, calc((100% - 40px) / 3)); gap: 20px; overflow-x: auto; scroll-snap-type: x mandatory; }
.sec-notice.v107 .p13-107 li { scroll-snap-align: start; display: flex; }
.sec-notice.v107 .p13-107-card { flex: 1; display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: calc(var(--radius) / 2); background: var(--surface); overflow: hidden; color: inherit; text-decoration: none; }
.sec-notice.v107 .p13-fig { border-radius: 0; }
.sec-notice.v107 .p13-107-tx { padding: 16px 16px 18px; }
.sec-notice.v107 .p13-107-tx p:first-child { margin: 0; display: flex; align-items: center; gap: 8px; min-width: 0; }
.sec-notice.v107 .p13-107-tx b { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 1.02rem; }
.sec-notice.v107 .p13-sq { flex: none; padding: 1px 7px; background: var(--brand); color: var(--brand-contrast); font-size: .74rem; font-weight: 600; }
.sec-notice.v107 .p13-text { -webkit-line-clamp: 1; }
@media (max-width: 720px) { .sec-notice.v107 .p13-107-h { grid-template-columns: minmax(0, 1fr); } .sec-notice.v107 .p13-107-h > span:empty { display: none; } .sec-notice.v107 .p13-107-tabs { order: 2; justify-content: center; } .sec-notice.v107 .p13-107 { grid-auto-columns: 82%; } }

/* 108 사진 3칸 + 배지·요약 */
.sec-notice.v108 .p13-108 { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(16px, 2.5vw, 28px); }
.sec-notice.v108 .p13-108-card { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; color: inherit; text-decoration: none; }
.sec-notice.v108 .p13-fig { width: 100%; aspect-ratio: 3 / 2; margin-bottom: 4px; }
.sec-notice.v108 .p13-108-card h3 { margin: 0; font-size: 1.05rem; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sec-notice.v108 .p13-text { margin: 0; font-size: .86rem; }
.sec-notice.v108 .p13-108-card time { color: var(--muted); font-size: .82rem; }
@media (max-width: 720px) { .sec-notice.v108 .p13-108 { grid-template-columns: minmax(0, 1fr); } }

/* 109 알약 걸러보기 + 4칸 카드 */
.sec-notice.v109 .p13-109-h { display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; margin-bottom: 18px; }
.sec-notice.v109 .p13-109-h > :last-child { margin: 0; }
.sec-notice.v109 .p13-109-ic { font-size: 1.8rem; color: var(--brand); }
.sec-notice.v109 .p13-pills { justify-content: center; margin-bottom: 24px; }
.sec-notice.v109 .p13-109 { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
.sec-notice.v109 .p13-109 li { display: flex; }
.sec-notice.v109 .p13-109-card, .sec-notice.v109 .p13-109-all a { flex: 1; display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); overflow: hidden; color: inherit; text-decoration: none; }
.sec-notice.v109 .p13-fig { border-radius: 0; aspect-ratio: 16 / 9; }
.sec-notice.v109 .p13-109-tx { flex: 1; display: flex; flex-direction: column; gap: 8px; padding: 14px 16px 16px; }
.sec-notice.v109 .p13-109-tx h3 { margin: 0; font-size: 1rem; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sec-notice.v109 .p13-go { margin-top: auto; align-self: flex-end; width: 30px; height: 30px; display: grid; place-items: center; border: 1px solid var(--line); border-radius: 50%; color: var(--brand-text); }
.sec-notice.v109 .p13-109-all a { border-style: dashed; padding: 16px; gap: 6px; min-height: 160px; }
.sec-notice.v109 .p13-109-all small { color: var(--muted); }
@media (max-width: 960px) { .sec-notice.v109 .p13-109 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 520px) { .sec-notice.v109 .p13-109 { grid-template-columns: minmax(0, 1fr); } .sec-notice.v109 .p13-109-all a { min-height: 0; } }

/* 110 큰 사진 넘김 + 막대 표시 */
.sec-notice.v110 .p13-110 { list-style: none; margin: 0; padding: 0 0 6px; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(260px, calc((100% - 40px) / 2.6)); gap: 20px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-behavior: smooth; }
.sec-notice.v110 .p13-110 li { scroll-snap-align: start; }
.sec-notice.v110 .p13-110-card { display: block; position: relative; color: inherit; text-decoration: none; }
.sec-notice.v110 .p13-110-card::before { content: ""; position: absolute; top: 0; left: 0; z-index: 1; width: 18px; height: 6px; background: var(--text); }
.sec-notice.v110 .p13-fig { aspect-ratio: 1 / 1; border-radius: 0; }
.sec-notice.v110 .p13-110-card h3 { margin: 14px 0 0; font-size: 1.08rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-notice.v110 .p13-bars { display: flex; justify-content: center; gap: 6px; margin-top: 26px; flex-wrap: wrap; }
.sec-notice.v110 .p13-bars a { width: 34px; height: 4px; background: var(--line); }
.sec-notice.v110 .p13-bars a.on, .sec-notice.v110 .p13-bars a:hover, .sec-notice.v110 .p13-bars a:focus-visible { background: var(--text); }
@media (max-width: 720px) { .sec-notice.v110 .p13-110 { grid-auto-columns: 78%; } .sec-notice.v110 .p13-bars a { width: 22px; } }

/* 111 분류별 게시판 둘 나란히 */
.sec-notice.v111 .p13-111 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: clamp(24px, 4vw, 56px); }
.sec-notice.v111 .p13-111-h { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-bottom: 14px; }
.sec-notice.v111 .p13-111-h h3 { margin: 0; font-size: 1.4rem; }
.sec-notice.v111 .p13-plus { width: 26px; height: 26px; display: grid; place-items: center; border: 1px solid var(--text); color: var(--text); text-decoration: none; line-height: 1; font-size: 1.1rem; }
.sec-notice.v111 .p13-rows { border-top: 2px solid var(--text); }
.sec-notice.v111 .p13-rows .p13-row { padding: 12px 2px; font-size: .95rem; }
@media (max-width: 720px) { .sec-notice.v111 .p13-111 { grid-template-columns: minmax(0, 1fr); } }

/* 112 왼쪽 메뉴 + 게시판 표 */
.sec-notice.v112 .p13-112 { display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: clamp(20px, 4vw, 48px); align-items: start; }
.sec-notice.v112 .p13-112-hd { margin: 0; padding: 30px 20px; background: var(--brand); color: var(--brand-contrast); font-family: var(--font-head); font-weight: 800; font-size: 1.3rem; }
.sec-notice.v112 .p13-112-menu { display: flex; flex-direction: column; --p13-on-bg: var(--brand-soft); --p13-on-fg: var(--brand-text); --p13-on-bd: var(--line); }
.sec-notice.v112 .p13-112-menu label { display: flex; justify-content: space-between; padding: 11px 16px; border-bottom: 1px solid var(--line); font-size: .92rem; }
.sec-notice.v112 .p13-112-menu label::after { content: "›"; color: var(--muted); }
.sec-notice.v112 .p13-112-main .sec-head { border-bottom: 1px solid var(--line); padding-bottom: 12px; margin-bottom: 16px; text-align: left; }
.sec-notice.v112 .p13-tbl { border-top: 2px solid var(--brand); }
.sec-notice.v112 .p13-tbl th { background: transparent; }
@media (max-width: 720px) {
  .sec-notice.v112 .p13-112 { grid-template-columns: minmax(0, 1fr); }
  .sec-notice.v112 .p13-112-hd { padding: 14px 16px; font-size: 1.05rem; }
  .sec-notice.v112 .p13-112-menu { flex-direction: row; overflow-x: auto; }
  .sec-notice.v112 .p13-112-menu label { flex: none; border-bottom: 0; border-right: 1px solid var(--line); }
  .sec-notice.v112 .p13-112-menu label::after { content: none; }
}

/* 113 목록 상자 + 이벤트 배너 */
.sec-notice.v113 .p13-113 { display: grid; grid-template-columns: minmax(0, 1.65fr) minmax(0, 1fr); gap: 20px; align-items: stretch; }
.sec-notice.v113 .p13-113-l, .sec-notice.v113 .p13-113-r { display: flex; flex-direction: column; min-width: 0; }
.sec-notice.v113 .p13-113-h { display: flex; align-items: center; gap: 8px; min-height: 44px; margin-bottom: 12px; }
.sec-notice.v113 .p13-113-h > :first-child { margin: 0; font-size: 1.35rem; }
.sec-notice.v113 .p13-113-h h3 { margin: 0; font-size: 1.35rem; }
.sec-notice.v113 .p13-113-plus { color: var(--text); text-decoration: none; font-size: 1.4rem; font-weight: 700; line-height: 1; }
.sec-notice.v113 .p13-113-box { flex: 1; display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 20px; align-items: center; padding: 22px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
.sec-notice.v113 .p13-113-ls { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
.sec-notice.v113 .p13-113-ls .p13-row { padding: 10px 16px; border: 1px solid transparent; border-radius: calc(var(--radius) / 2); font-size: .94rem; }
.sec-notice.v113 .p13-113-ls li.on .p13-row { background: var(--brand-soft); border-color: var(--brand); color: var(--brand-text); font-weight: 600; }
.sec-notice.v113 .p13-113-ls li.on .p13-row::before { content: "•"; }
.sec-notice.v113 .p13-113-art img { width: 100%; aspect-ratio: 1 / 1; object-fit: cover; border-radius: var(--radius); display: block; }
.sec-notice.v113 .p13-113-ban { position: relative; flex: 1; display: flex; flex-direction: column; justify-content: flex-end; min-height: 240px; overflow: hidden; border-radius: var(--radius); background: var(--brand); color: #fff; text-decoration: none; }
.sec-notice.v113 .p13-113-ban.p13-nop { color: var(--brand-contrast); }
.sec-notice.v113 .p13-113-ban img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.sec-notice.v113 .p13-113-cap { position: relative; display: flex; flex-direction: column; gap: 6px; padding: 48px 22px 22px; }
.sec-notice.v113 .p13-113-ban:not(.p13-nop) .p13-113-cap { background: linear-gradient(transparent, rgba(0,0,0,.72)); }
.sec-notice.v113 .p13-113-cap strong { font-size: 1.2rem; line-height: 1.35; }
.sec-notice.v113 .p13-113-cap .p13-text { color: inherit; opacity: .88; -webkit-line-clamp: 2; }
.sec-notice.v113 .p13-113-cap time { font-size: .82rem; opacity: .85; }
@media (max-width: 720px) { .sec-notice.v113 .p13-113, .sec-notice.v113 .p13-113-box { grid-template-columns: minmax(0, 1fr); } .sec-notice.v113 .p13-113-art { display: none; } .sec-notice.v113 .p13-113-box { padding: 12px; } }

/* 114 분류 알약 + 구분 표 */
.sec-notice.v114 .p13-count { margin: 0 0 12px; font-size: .92rem; color: var(--muted); }
.sec-notice.v114 .p13-count b { color: var(--brand-text); }
.sec-notice.v114 .p13-114-pills { margin-bottom: 18px; }
.sec-notice.v114 .p13-114-pills label { flex: 1 1 0; min-width: 5.5em; text-align: center; border-color: var(--brand); color: var(--brand-text); }
.sec-notice.v114 .p13-114 { border-top: 2px solid var(--text); }
.sec-notice.v114 .p13-114 th { background: var(--bg-alt); color: var(--text); }
.sec-notice.v114 .p13-cat { width: 90px; text-align: center; color: var(--muted); font-size: .86rem; }
.sec-notice.v114 tr.pin { background: color-mix(in srgb, var(--brand-soft) 70%, var(--surface)); }
.sec-notice.v114 tr.pin .p13-no { color: var(--brand-text); font-weight: 700; }
@media (max-width: 720px) { .sec-notice.v114 .p13-cat { display: none; } .sec-notice.v114 .p13-114-pills label { flex: none; min-width: 0; } }

/* 115 큰 사진 2칸 + 작은 3칸 */
.sec-notice.v115 .p13-115-h { display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; margin-bottom: 28px; }
.sec-notice.v115 .p13-115-h > :last-child { margin: 0; letter-spacing: .04em; font-weight: 500; }
.sec-notice.v115 .p13-115-ic { font-size: 1.6rem; color: var(--muted); }
.sec-notice.v115 .p13-115 { list-style: none; margin: 0; padding: 0; display: grid; gap: 22px 12px; }
.sec-notice.v115 .p13-115-big { grid-template-columns: repeat(2, minmax(0, 1fr)); margin-bottom: 28px; }
.sec-notice.v115 .p13-115-sm { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.sec-notice.v115 .p13-115-card { display: block; color: inherit; text-decoration: none; }
.sec-notice.v115 .p13-fig { border-radius: 0; aspect-ratio: 16 / 9; }
.sec-notice.v115 .p13-115-sm .p13-fig { aspect-ratio: 4 / 3; }
.sec-notice.v115 .p13-115-card h3 { margin: 10px 0 4px; font-size: .95rem; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (max-width: 720px) { .sec-notice.v115 .p13-115-big { grid-template-columns: minmax(0, 1fr); } .sec-notice.v115 .p13-115-sm { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

/* 116 바로가기 상자 + 탭 소식 */
.sec-notice.v116 .p13-116 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: clamp(20px, 3vw, 40px); align-items: start; }
.sec-notice.v116 .p13-116-side { display: grid; gap: 16px; }
.sec-notice.v116 .p13-116-quick { list-style: none; margin: 0; padding: 4px 20px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
.sec-notice.v116 .p13-116-quick li + li { border-top: 1px solid var(--line); }
.sec-notice.v116 .p13-116-row { display: flex; align-items: center; gap: 14px; padding: 16px 0; color: inherit; text-decoration: none; }
.sec-notice.v116 .p13-116-ic { flex: none; width: 40px; height: 40px; display: grid; place-items: center; border-radius: 50%; background: var(--bg-alt); font-size: 1.15rem; }
.sec-notice.v116 .p13-116-q { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.sec-notice.v116 .p13-116-q small { color: var(--muted); font-size: .82rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-notice.v116 .p13-116-arr { color: var(--muted); font-size: 1.3rem; }
.sec-notice.v116 .p13-116-tel { display: flex; align-items: center; gap: 16px; padding: 22px 24px; border-radius: calc(var(--radius) / 2); background: var(--dark-bg); color: var(--dark-text); text-decoration: none; }
.sec-notice.v116 .p13-116-tic { font-size: 2rem; color: var(--accent, var(--brand)); }
.sec-notice.v116 .p13-116-tel span { display: flex; flex-direction: column; }
.sec-notice.v116 .p13-116-tel small { color: var(--dark-muted); font-size: .84rem; }
.sec-notice.v116 .p13-116-tel b { font-size: clamp(1.4rem, 2.6vw, 1.8rem); letter-spacing: .02em; }
.sec-notice.v116 .p13-116-news > h2, .sec-notice.v116 .p13-116-news > :nth-child(n) { min-width: 0; }
.sec-notice.v116 .p13-116-news .a-title, .sec-notice.v116 .p13-116-news h2 { margin: 0 0 14px; }
.sec-notice.v116 .p13-116-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.sec-notice.v116 .p13-116-bar .p13-pills label { padding: 5px 14px; font-size: .82rem; background: var(--bg-alt); border-color: transparent; }
.sec-notice.v116 .p13-116-rows { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.sec-notice.v116 .p13-116-rows .p13-row { align-items: center; padding: 14px 16px; background: var(--bg-alt); border-radius: 4px; font-size: .94rem; }
.sec-notice.v116 .p13-116-rows .p13-pin { border-radius: 3px; background: var(--text); color: var(--bg, #fff); }
.sec-notice.v116 .p13-116-rows .p13-ocat { border-radius: 3px; }
@media (max-width: 720px) { .sec-notice.v116 .p13-116 { grid-template-columns: minmax(0, 1fr); } .sec-notice.v116 .p13-116-news { order: -1; } .sec-notice.v116 .p13-116-bar { flex-wrap: wrap; } }

/* 117 큰 번호 + 날짜 목록 */
.sec-notice.v117 .p13-117-top { display: flex; align-items: baseline; gap: 14px; padding-bottom: 14px; border-bottom: 1px solid var(--muted); flex-wrap: wrap; }
.sec-notice.v117 .p13-117-top > :first-child { margin: 0; }
.sec-notice.v117 .p13-117-top p { margin: 0; color: var(--muted); }
.sec-notice.v117 .p13-117-more { margin: 0 0 0 auto; padding: 5px 18px; font-size: .78rem; color: var(--muted); }
.sec-notice.v117 .p13-117 { list-style: none; margin: 0; padding: 0; }
.sec-notice.v117 .p13-117-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 40px; }
.sec-notice.v117 .p13-117 li { border-bottom: 1px solid var(--line); }
.sec-notice.v117 .p13-117-row { display: flex; align-items: center; gap: 18px; padding: 14px 4px; color: inherit; text-decoration: none; min-width: 0; }
.sec-notice.v117 .p13-117-no { flex: none; width: 4.6em; display: flex; flex-direction: column; align-items: center; }
.sec-notice.v117 .p13-117-no b { font-family: var(--font-head); font-size: 1.6rem; line-height: 1.1; }
.sec-notice.v117 .p13-117-no small { color: var(--muted); font-size: .72rem; white-space: nowrap; }
.sec-notice.v117 .p13-t { font-size: 1.02rem; }
@media (max-width: 720px) { .sec-notice.v117 .p13-117-two { grid-template-columns: minmax(0, 1fr); } .sec-notice.v117 .p13-117-row { gap: 10px; } }

/* 118 색 바탕 목록 + 오시는 길 */
.sec-notice.v118 .p13-118 { display: grid; grid-template-columns: minmax(0, 1fr) 220px; gap: clamp(24px, 5vw, 80px); align-items: center; }
.sec-notice.v118 .p13-118-h { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.sec-notice.v118 .p13-118-h > :first-child { margin: 0; font-size: 1.45rem; }
.sec-notice.v118 .p13-118-plus { color: inherit; text-decoration: none; font-size: 1.8rem; font-weight: 300; line-height: 1; }
.sec-notice.v118 .p13-118-rows { list-style: none; margin: 0; padding: 0; }
.sec-notice.v118 .p13-118-rows .p13-row { padding: 5px 0; font-size: .92rem; }
.sec-notice.v118 .p13-118-rows .p13-row::before { content: "·"; margin-right: 2px; }
.sec-notice.v118 .p13-118-rows time { color: inherit; opacity: .85; }
.sec-notice.v118 .p13-118-rows .p13-pin { background: transparent; color: inherit; border: 1px solid currentColor; }
.sec-notice.v118 .p13-118-way { aspect-ratio: 1 / 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 18px; text-align: center; background: color-mix(in srgb, currentColor 10%, transparent); color: inherit; text-decoration: none; }
.sec-notice.v118 .p13-118-ic { font-size: 2.6rem; }
.sec-notice.v118 .p13-118-way small { font-size: .78rem; opacity: .85; }
@media (max-width: 720px) { .sec-notice.v118 .p13-118 { grid-template-columns: minmax(0, 1fr); } .sec-notice.v118 .p13-118-way { aspect-ratio: auto; flex-direction: row; justify-content: flex-start; text-align: left; flex-wrap: wrap; } .sec-notice.v118 .p13-118-ic { font-size: 1.6rem; } }

/* 119 글 카드 격자 + 옆 안내 */
.sec-notice.v119 .p13-119 { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: clamp(20px, 3vw, 32px); align-items: start; }
.sec-notice.v119 .p13-119-h { display: flex; align-items: center; gap: 10px; margin-bottom: 18px; }
.sec-notice.v119 .p13-119-h > :last-child { margin: 0; font-size: 1.5rem; }
.sec-notice.v119 .p13-119-ic { font-size: 1.5rem; color: var(--brand); }
.sec-notice.v119 .p13-119-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.sec-notice.v119 .p13-119-grid li { display: flex; }
.sec-notice.v119 .p13-119-card { flex: 1; display: flex; flex-direction: column; background: var(--surface); box-shadow: var(--shadow); color: inherit; text-decoration: none; }
.sec-notice.v119 .p13-119-card .p13-fig { border-radius: 0; }
.sec-notice.v119 .p13-119-tx { padding: 16px; }
.sec-notice.v119 .p13-119-tx h3 { margin: 0; font-size: 1.02rem; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.sec-notice.v119 .p13-119-tx .p13-text { font-size: .84rem; -webkit-line-clamp: 4; margin-top: 10px; }
.sec-notice.v119 .p13-119-side { display: grid; gap: 16px; }
.sec-notice.v119 .p13-119-intro { padding: 22px; text-align: center; background: var(--bg-alt); }
.sec-notice.v119 .p13-119-intro b { display: block; margin-bottom: 8px; color: var(--brand-text); font-size: 1.1rem; }
.sec-notice.v119 .p13-119-intro p { margin: 0; color: var(--muted); font-size: .88rem; }
.sec-notice.v119 .p13-119-recent { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
.sec-notice.v119 .p13-119-mini { display: grid; grid-template-columns: 56px minmax(0, 1fr); gap: 10px; align-items: center; padding: 10px 0; color: inherit; text-decoration: none; font-size: .88rem; }
.sec-notice.v119 .p13-119-th { aspect-ratio: 1 / 1; border-radius: 0; font-size: .6rem !important; }
.sec-notice.v119 .p13-t2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sec-notice.v119 .p13-119-mini time { display: block; color: var(--muted); font-size: .76rem; margin-top: 2px; }
.sec-notice.v119 .p13-119-call { display: flex; flex-direction: column; gap: 4px; padding: 22px; background: var(--dark-bg); color: var(--dark-text); text-decoration: none; text-align: center; }
.sec-notice.v119 .p13-119-call small, .sec-notice.v119 .p13-119-call span { color: var(--dark-muted); font-size: .82rem; }
.sec-notice.v119 .p13-119-call b { font-size: 1.5rem; color: var(--accent, var(--dark-text)); }
@media (max-width: 960px) { .sec-notice.v119 .p13-119 { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 720px) { .sec-notice.v119 .p13-119-grid { grid-template-columns: minmax(0, 1fr); } }
`;

// ═════════════════════════════════════════════════════════
// 자료실 101~106
// ═════════════════════════════════════════════════════════
const clip = (n) => (isBlank(n.첨부) ? '' : `<span class="p13-clip" title="첨부 ${esc(n.첨부)}">📎 ${esc(n.첨부)}</span>`);
const btitle = (n) => esc(str(n.제목));

const BOARD = [
  // 자료실 군집 3: 왼쪽 큰 배너(첫 글) + 오른쪽 색 바로가기 단추 3개(다음 글)
  { id: 101, name: '큰 배너 + 색 바로가기', 묶음: '색 상자', usage: 1, source: S('dbc19ecf4774/p0_s03'), 조사: 조사('자료실', [3, 1935]),
    html: (c) => {
      const [lead, ...rest] = posts(c);
      if (!lead) return c.wrap(head(c));
      const big = box(lead.링크, `<div class="p13-b101-tx"><strong>${btitle(lead)}</strong>${body(lead)}${clip(lead)}${isBlank(lead.링크) ? '' : '<span class="p13-b101-go">자세히 보기</span>'}</div>`, 'p13-b101-big');
      const keys = rest.slice(0, 3).map((n, i) => `<li>${box(n.링크, `<b>${btitle(n)}</b>${ic('arrow')}`, `p13-b101-key p13-tone${i + 1}`)}</li>`).join('');
      return c.wrap(`${head(c)}<div class="p13-b101${keys ? '' : ' p13-one'}">${big}${keys ? `<ul class="p13-b101-keys">${keys}</ul>` : ''}</div>`);
    } },
  // 자료실 군집 4: 분류 글자 걸러보기 + 사진 카드 4칸 격자
  { id: 102, name: '분류 글자 + 사진 4칸', 묶음: '사진 강조', usage: 1, source: S('6c0f716523fd/p0_s01'), 조사: 조사('자료실', [4, 4]),
    html: (c) => {
      const items = posts(c, 12); const f = filter('b102', items);
      const cards = items.map((n, i) => `<li class="${f.k(n).trim()}">${box(n.링크, `${fig(c, n, i)}<b>${btitle(n)}</b>`, 'p13-b102-card')}</li>`).join('');
      return c.wrap(`${head(c)}<div class="p13-flt">${f.radios}${f.on ? f.labels('p13-b102-cats') : ''}<ul class="p13-b102">${cards}</ul></div>`);
    } },
  // 자료실 군집 6: 촘촘한 표(번호·분류·제목·첨부·날짜), 고정 글 위
  { id: 103, name: '번호·분류 표 게시판', 묶음: '표 게시판', usage: 1, source: S('eaad36c1aaa9/p0_s06'), 조사: 조사('자료실', [6, 4588]),
    html: (c) => {
      const items = posts(c);
      let no = items.filter((n) => !n.고정).length;
      const trs = items.map((n) => {
        const t = isBlank(n.링크) ? btitle(n) : `<a href="${esc(safeUrl(n.링크))}"${ext(n.링크)}>${btitle(n)}</a>`;
        return `<tr${n.고정 ? ' class="pin"' : ''}><td class="p13-no">${n.고정 ? '<span class="p13-b-pin">필독</span>' : no--}</td><td class="p13-cat">${esc(catOf(n))}</td><td class="p13-tt">${t}${isBlank(n.첨부) ? '' : ' <span class="p13-clip" aria-label="첨부 있음">📎</span>'}</td><td class="p13-dt">${esc(n.날짜 ?? '')}</td></tr>`;
      }).join('');
      return c.wrap(`${head(c)}<table class="p13-b103"><thead><tr><th class="p13-no" scope="col">번호</th><th class="p13-cat" scope="col">분류</th><th scope="col">제목</th><th class="p13-dt" scope="col">날짜</th></tr></thead><tbody>${trs}</tbody></table>`);
    } },
  // 자료실 군집 7: 양옆 줄 + 가운데 제목, 사진 글 카드 넘기기 + 점 표시 + 진한 more 단추
  { id: 104, name: '사진 글 카드 넘김 + 점', 묶음: '카드 넘김', usage: 1, source: S('968cfdd2cae5/p0_s11'), 조사: 조사('자료실', [7, 5611]),
    html: (c) => {
      const items = posts(c, 8);
      const id = `p13b-${hashId(items.map((n) => str(n.제목)).join('|'))}`;
      const cards = items.map((n, i) => `<li id="${id}-${i}">${box(n.링크, `${fig(c, n, i)}<div class="p13-b104-tx"><h3>${btitle(n)}</h3>${body(n)}${clip(n)}</div>`, 'p13-b104-card')}</li>`).join('');
      const dots = items.length > 1 ? `<nav class="p13-dots" aria-label="자료 고르기">${items.map((n, i) => `<a href="#${id}-${i}" aria-label="${i + 1}번째 자료"${i ? '' : ' class="on"'}></a>`).join('')}</nav>` : '';
      const intro = isBlank(c.props.소개) ? '' : `<p class="p13-b104-sub">${esc(c.props.소개)}</p>`;
      return c.wrap(`<div class="p13-b104-h">${c.atom('제목', 2, { 글: c.props.제목 })}${intro}</div><ul class="p13-b104" tabindex="0" aria-label="자료 넘겨 보기">${cards}</ul>${dots}${more(c, '+ more', 'p13-b104-more')}`);
    } },
  // 자료실 군집 9: 작은 색 글씨 + 가운데 제목, 큰 글씨 얹은 사진 카드 3칸 + 전체보기 알약
  { id: 105, name: '큰 글씨 사진 카드 3칸', 묶음: '사진 강조', usage: 1, source: S('9fcca82a5839/p0_s14'), 조사: 조사('자료실', [9, 6221]),
    html: (c) => {
      const cards = posts(c, 3).map((n, i) => {
        const p = photoOf(c, n, i);
        return `<li>${box(n.링크, `${p ? img(p) : ''}<span class="p13-b105-no">NO. ${String(i + 1).padStart(2, '0')}</span><strong>${btitle(n)}</strong>`, `p13-b105-card${p ? '' : ' p13-nop'}`)}</li>`;
      }).join('');
      const label = isBlank(c.props.소개) ? '' : `<p class="p13-b105-lb">${esc(c.props.소개)}</p>`;
      return c.wrap(`<div class="p13-b105-h">${label}${c.atom('제목', 2, { 글: c.props.제목 })}</div><ul class="p13-b105">${cards}</ul>${more(c, '전체보기 ›', 'p13-b105-more')}`);
    } },
  // 자료실 군집 10: 둥근 어두운 큰 배너 한 장(뒤에 자료 표지 격자) · 왼쪽 아래 제목·설명 · 오른쪽 아래 단추
  { id: 106, name: '어두운 큰 배너 한 장', 묶음: '색 상자', usage: 1, source: S('c78ba7ea37b3/p0_s24'), 조사: 조사('자료실', [10, 6529]),
    html: (c) => {
      const items = posts(c);
      const lead = items[0];
      if (!lead) return c.wrap(head(c));
      // 배경 모자이크는 항목이 적어도 12칸을 돌려 채운다(빈 어두운 칸 방지)
      const tiles = Array.from({ length: 12 }, (_, i) => items[i % items.length]).map((n, i) => { const p = photoOf(c, n, i); return `<span class="p13-b106-tile p13-tone${(i % 3) + 1}">${p ? img(p) : `<i>${btitle(n)}</i>`}</span>`; }).join('');
      const others = items.slice(1);
      const go = isBlank(lead.링크) ? '' : `<a class="p13-b106-go" href="${esc(safeUrl(lead.링크))}"${ext(lead.링크)}>자세히 보기 →</a>`;
      return c.wrap(`<div class="p13-b106"><div class="p13-b106-bg" aria-hidden="true">${tiles}</div><div class="p13-b106-tx"><h2>${btitle(lead)}</h2>${isBlank(lead.글) ? (isBlank(c.props.소개) ? '' : `<p>${esc(c.props.소개)}</p>`) : `<p>${brs(lead.글)}</p>`}${clip(lead)}</div>${go}</div>${others.length ? `<ul class="p13-b106-more">${others.map((n) => `<li>${box(n.링크, `<span>${btitle(n)}</span>${clip(n)}${date(n)}`, 'p13-b106-row')}</li>`).join('')}</ul>` : ''}`);
    } },
];

const BOARD_CSS = `
.sec-board .p13-ic { width: 1em; height: 1em; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; flex: none; }
.sec-board .p13-clip { flex: none; color: var(--muted); font-size: .8rem; white-space: nowrap; }
.sec-board .p13-text { margin: .3em 0 0; color: var(--muted); font-size: .9rem; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.sec-board .p13-fig { aspect-ratio: 16 / 10; overflow: hidden; background: var(--brand-soft); }
.sec-board .p13-fig img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sec-board .p13-fig.p13-nop { display: grid; place-items: center; color: var(--brand-text); font-weight: 700; font-size: .9rem; }
.sec-board .p13-one { grid-template-columns: minmax(0, 1fr) !important; }
.sec-board .p13-tone1 { background: var(--brand); color: var(--brand-contrast); }
.sec-board .p13-tone2 { background: var(--dark-bg); color: var(--dark-text); }
.sec-board .p13-tone3 { background: var(--brand-soft); color: var(--brand-text); }
${flt('.sec-board')}

/* 자료실 101 큰 배너 + 색 바로가기 */
.sec-board.v101 .p13-b101 { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 24px; }
.sec-board.v101 .p13-b101-big { display: flex; align-items: center; min-height: 280px; padding: clamp(24px, 4vw, 48px); border-radius: calc(var(--radius) * 1.5); background: linear-gradient(135deg, var(--dark-bg), color-mix(in srgb, var(--brand) 55%, var(--dark-bg))); color: var(--dark-text); text-decoration: none; }
.sec-board.v101 .p13-b101-tx { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; max-width: 30em; }
.sec-board.v101 .p13-b101-tx strong { font-family: var(--font-head); font-size: clamp(1.4rem, 2.6vw, 2rem); line-height: 1.3; }
.sec-board.v101 .p13-b101-tx .p13-text, .sec-board.v101 .p13-b101-tx .p13-clip { color: var(--dark-muted); }
.sec-board.v101 .p13-b101-go { margin-top: 8px; padding: 9px 20px; border: 1px solid currentColor; border-radius: 99px; font-size: .9rem; }
.sec-board.v101 .p13-b101-keys { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; grid-auto-rows: 1fr; }
.sec-board.v101 .p13-b101-key { height: 100%; min-height: 72px; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 18px 22px; border-radius: var(--radius); text-decoration: none; }
.sec-board.v101 .p13-b101-key b { font-size: 1.05rem; line-height: 1.35; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.sec-board.v101 .p13-b101-key .p13-ic { font-size: 1.6rem; }
@media (max-width: 720px) { .sec-board.v101 .p13-b101 { grid-template-columns: minmax(0, 1fr); } .sec-board.v101 .p13-b101-big { min-height: 200px; } }

/* 자료실 102 분류 글자 + 사진 4칸 */
.sec-board.v102 .p13-b102-cats { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); margin-bottom: 18px; --p13-on-fg: var(--brand-text); --p13-on-bd: transparent; }
.sec-board.v102 .p13-b102-cats label { padding: 10px 8px; text-align: center; color: var(--muted); font-size: .92rem; border: 0; }
.sec-board.v102 .p13-b102 { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px 16px; }
.sec-board.v102 .p13-b102-card { display: flex; flex-direction: column; gap: 8px; color: inherit; text-decoration: none; }
.sec-board.v102 .p13-fig { aspect-ratio: 4 / 3; border: 1px solid var(--line); }
.sec-board.v102 .p13-b102-card b { font-weight: 500; font-size: .92rem; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
@media (max-width: 720px) { .sec-board.v102 .p13-b102 { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 10px; } .sec-board.v102 .p13-b102-cats { grid-template-columns: repeat(3, minmax(0, 1fr)); } }

/* 자료실 103 번호·분류 표 게시판 */
.sec-board.v103 .p13-b103 { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: .88rem; border-top: 2px solid var(--brand); }
.sec-board.v103 th { padding: 9px 6px; font-weight: 600; font-size: .82rem; color: var(--muted); border-bottom: 1px solid var(--line); background: var(--bg-alt); }
.sec-board.v103 td { padding: 8px 6px; border-bottom: 1px dotted var(--line); }
.sec-board.v103 .p13-no { width: 64px; text-align: center; color: var(--muted); }
.sec-board.v103 .p13-cat { width: 96px; text-align: center; color: var(--brand-text); font-weight: 600; font-size: .8rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-board.v103 .p13-dt { width: 100px; text-align: center; color: var(--muted); font-size: .8rem; white-space: nowrap; }
.sec-board.v103 .p13-tt { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-board.v103 .p13-tt a { color: inherit; text-decoration: none; }
.sec-board.v103 .p13-tt a:hover { color: var(--brand-text); text-decoration: underline; }
.sec-board.v103 tr.pin .p13-tt { font-weight: 700; }
.sec-board.v103 .p13-b-pin { display: inline-block; padding: 1px 6px; border-radius: 3px; background: var(--brand); color: var(--brand-contrast); font-size: .72rem; font-weight: 700; }
@media (max-width: 720px) { .sec-board.v103 .p13-cat { display: none; } .sec-board.v103 .p13-no { width: 46px; } .sec-board.v103 .p13-dt { width: 80px; font-size: .74rem; } }

/* 자료실 104 사진 글 카드 넘김 + 점 */
.sec-board.v104 .p13-b104-h { text-align: center; margin-bottom: 28px; }
.sec-board.v104 .p13-b104-h > :first-child { margin: 0 0 10px; }
.sec-board.v104 .p13-b104-sub { display: flex; align-items: center; gap: 18px; margin: 0; color: var(--muted); font-size: 1.05rem; }
.sec-board.v104 .p13-b104-sub::before, .sec-board.v104 .p13-b104-sub::after { content: ""; flex: 1; height: 1px; background: var(--line); }
.sec-board.v104 .p13-b104 { list-style: none; margin: 0; padding: 2px 2px 12px; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(250px, calc((100% - 60px) / 3.4)); gap: 20px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-behavior: smooth; }
.sec-board.v104 .p13-b104 li { scroll-snap-align: start; display: flex; }
.sec-board.v104 .p13-b104-card { flex: 1; display: flex; flex-direction: column; border: 1px solid var(--line); background: var(--surface); color: inherit; text-decoration: none; }
.sec-board.v104 .p13-b104-tx { padding: 16px 14px 18px; }
.sec-board.v104 .p13-b104-tx h3 { margin: 0 0 4px; font-size: 1.02rem; line-height: 1.45; }
.sec-board.v104 .p13-text { -webkit-line-clamp: 5; font-size: .86rem; }
.sec-board.v104 .p13-dots { display: flex; justify-content: center; gap: 8px; margin-top: 20px; }
.sec-board.v104 .p13-dots a { width: 8px; height: 8px; border-radius: 99px; background: var(--line); }
.sec-board.v104 .p13-dots a.on { width: 22px; background: var(--muted); }
.sec-board.v104 .p13-b104-more { display: table; margin: 24px auto 0; padding: 9px 22px; background: var(--dark-bg); color: var(--dark-text); text-decoration: none; font-size: .82rem; font-weight: 600; }
@media (max-width: 720px) { .sec-board.v104 .p13-b104 { grid-auto-columns: 80%; } }

/* 자료실 105 큰 글씨 사진 카드 3칸 */
.sec-board.v105 .p13-b105-h { text-align: center; margin-bottom: 32px; }
.sec-board.v105 .p13-b105-h > :last-child { margin: 0; }
.sec-board.v105 .p13-b105-lb { margin: 0 0 8px; color: var(--brand-text); font-size: .9rem; font-weight: 600; }
.sec-board.v105 .p13-b105 { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.sec-board.v105 .p13-b105-card { position: relative; display: flex; flex-direction: column; justify-content: space-between; aspect-ratio: 16 / 10; padding: 16px 18px; overflow: hidden; border-radius: calc(var(--radius) * 1.2); background: var(--dark-bg); color: #fff; text-decoration: none; }
.sec-board.v105 .p13-b105-card::after { content: ""; position: absolute; inset: 6px; border: 1px solid rgba(255,255,255,.6); border-radius: calc(var(--radius) * .9); pointer-events: none; }
.sec-board.v105 .p13-b105-card.p13-nop { background: var(--brand); color: var(--brand-contrast); }
.sec-board.v105 .p13-b105-card img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; filter: brightness(.55); }
.sec-board.v105 .p13-b105-no, .sec-board.v105 .p13-b105-card strong { position: relative; }
.sec-board.v105 .p13-b105-no { font-size: .8rem; font-weight: 700; letter-spacing: .04em; }
.sec-board.v105 .p13-b105-card strong { font-family: var(--font-head); font-size: clamp(1.4rem, 2.6vw, 2.1rem); line-height: 1.2; font-weight: 800; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sec-board.v105 .p13-b105-more { display: table; margin: 30px auto 0; padding: 9px 22px; border: 1px solid var(--line); border-radius: 99px; background: var(--surface); color: var(--text); text-decoration: none; font-size: .9rem; font-weight: 700; }
@media (max-width: 720px) { .sec-board.v105 .p13-b105 { grid-template-columns: minmax(0, 1fr); } }

/* 자료실 106 어두운 큰 배너 한 장 */
.sec-board.v106 .p13-b106 { position: relative; display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; min-height: 320px; padding: clamp(22px, 4vw, 40px); overflow: hidden; border-radius: calc(var(--radius) * 2); background: var(--dark-bg); color: var(--dark-text); box-shadow: var(--shadow); }
.sec-board.v106 .p13-b106-bg { position: absolute; inset: -20px -20px auto auto; width: 115%; display: grid; grid-template-columns: repeat(6, 1fr); gap: 14px; transform: rotate(-8deg); opacity: .5; pointer-events: none; }
.sec-board.v106 .p13-b106-tile { aspect-ratio: 3 / 4; overflow: hidden; border-radius: calc(var(--radius) * .6); display: grid; place-items: center; }
.sec-board.v106 .p13-b106-tile img { width: 100%; height: 100%; object-fit: cover; }
.sec-board.v106 .p13-b106-tile i { padding: 8px; font-style: normal; font-weight: 800; font-size: .8rem; text-align: center; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
.sec-board.v106 .p13-b106::after { content: ""; position: absolute; inset: 0; background: linear-gradient(transparent 30%, color-mix(in srgb, var(--dark-bg) 92%, transparent)); pointer-events: none; }
.sec-board.v106 .p13-b106-tx, .sec-board.v106 .p13-b106-go { position: relative; z-index: 1; }
.sec-board.v106 .p13-b106-tx h2 { margin: 0 0 8px; color: var(--dark-text); font-family: var(--font-head); font-size: clamp(1.4rem, 2.8vw, 2rem); line-height: 1.3; }
.sec-board.v106 .p13-b106-tx p { margin: 0; color: var(--dark-muted); font-size: .95rem; }
.sec-board.v106 .p13-b106-tx .p13-clip { color: var(--dark-muted); }
.sec-board.v106 .p13-b106-go { flex: none; padding: 10px 18px; border-radius: 10px; background: color-mix(in srgb, var(--dark-text) 14%, transparent); color: var(--dark-text); text-decoration: none; font-size: .86rem; font-weight: 600; }
.sec-board.v106 .p13-b106-more { list-style: none; margin: 18px 0 0; padding: 0; }
.sec-board.v106 .p13-b106-more li { border-bottom: 1px solid var(--line); }
.sec-board.v106 .p13-b106-row { display: flex; align-items: baseline; gap: 10px; padding: 12px 4px; color: inherit; text-decoration: none; font-size: .94rem; }
.sec-board.v106 .p13-b106-row > span:first-child { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-board.v106 .p13-b106-row time { color: var(--muted); font-size: .84rem; }
@media (max-width: 720px) { .sec-board.v106 .p13-b106 { flex-direction: column; align-items: flex-start; justify-content: flex-end; min-height: 280px; } .sec-board.v106 .p13-b106-bg { grid-template-columns: repeat(4, 1fr); width: 140%; } }
`;

// ───────── 같은 모양 · 제외 ─────────
const same = (kind, cluster, sd, brands, by) => ({ kind, cluster, sd, brands, by });
const N = (cluster, sd, brands, by) => same('공지소식', cluster, sd, brands, by);
const B = (cluster, sd, brands, by) => same('자료실', cluster, sd, brands, by);
const covered = [
  // 공지소식 · 같은 모양 (T-112 more/g-news.js 가 근거로 쓴 반복 군집)
  N(0, 2684, 27, '공지소식#11'), N(1, 5359, 8, '공지소식#12'), N(2, 2245, 5, '공지소식#13'), N(3, 6200, 5, '공지소식#14'),
  N(4, 4428, 5, '공지소식#15'), N(5, 5500, 5, '공지소식#16'), N(6, 6202, 5, '공지소식#17'), N(7, 2885, 4, '공지소식#18'),
  N(8, 530, 4, '공지소식#19'), N(9, 21, 4, '공지소식#20'), N(10, 5186, 3, '공지소식#21'), N(12, 1140, 3, '공지소식#22'),
  N(14, 5070, 3, '공지소식#23'), N(16, 6600, 2, '공지소식#24'), N(17, 5351, 2, '공지소식#25'), N(20, 5335, 2, '공지소식#25'),
  N(21, 7509, 2, '공지소식#26'),
  // 공지소식 · 같은 모양 (기존 모양과 배치가 같음)
  N(43, 5267, 1, '공지소식#26'), // 공지 목록 + 오른쪽 사진 격자(팝업에 일부 가림)
  N(68, 7589, 1, '공지소식#26'), // 공지 목록 + 학원 둘러보기 사진 넘김
  N(73, 8609, 1, '공지소식#26'), // 분류 글자 목록 + 사진 2×2
  N(57, 6430, 1, '공지소식#18'), // 긴 번호 표 게시판
  N(69, 7655, 1, '공지소식#18'), // 번호·구분·제목·작성자 표
  // 공지소식 · 제외
  N(11, 274, 3, '제외:다른 영역(갤러리)'),
  N(13, 4350, 3, '제외:팝업에 가림'), N(15, 2009, 2, '제외:팝업에 가림'), N(18, 1189, 2, '제외:팝업에 가림'),
  N(19, 4905, 2, '제외:다른 영역(영상)'),
  N(22, 1816, 1, '제외:다른 영역(하위메뉴탭)'),
  N(23, 1341, 1, '제외:다른 영역(채용)'),
  N(24, 1062, 1, '제외:다른 영역(SNS 띠)'),
  N(25, 132, 1, '제외:팝업에 가림'),
  N(26, 273, 1, '제외:다른 영역(학원소개)'),
  N(27, 741, 1, '제외:팝업에 가림'),
  N(28, 1207, 1, '제외:다른 영역(교재)'),
  N(30, 1596, 1, '제외:팝업에 가림'), N(32, 2301, 1, '제외:팝업에 가림'), N(33, 2568, 1, '제외:팝업에 가림'),
  N(34, 2586, 1, '제외:다른 영역(이벤트 페이지)'),
  N(35, 2634, 1, '제외:팝업에 가림'),
  N(39, 4859, 1, '제외:다른 영역(커리큘럼)'),
  N(45, 5333, 1, '제외:캡처 없음'), N(46, 5343, 1, '제외:캡처 없음'),
  N(47, 5390, 1, '제외:빈 캡처'),
  N(49, 5563, 1, '제외:팝업에 가림'),
  N(50, 5647, 1, '제외:다른 영역(강사소개)'),
  N(51, 5893, 1, '제외:팝업에 가림'),
  N(55, 6135, 1, '제외:다른 영역(학과 안내)'),
  N(56, 6285, 1, '제외:빈 캡처'),
  N(58, 6481, 1, '제외:팝업에 가림'), N(61, 6580, 1, '제외:팝업에 가림'), N(62, 6814, 1, '제외:팝업에 가림'),
  N(65, 7273, 1, '제외:다른 영역(강사소개)'),
  N(70, 7685, 1, '제외:빈 캡처'),
  N(71, 7790, 1, '제외:다른 영역(띠배너)'),
  // 자료실
  B(0, 1827, 4, '자료실#12'), B(1, 1236, 1, '자료실#13'),
  B(2, 1338, 1, '제외:다른 영역(고객센터 띠)'),
  B(5, 1833, 1, '제외:다른 영역(사이트맵 탭)'),
  B(8, 6220, 1, '제외:팝업에 가림'),
];

export default {
  blocks: [],
  shapes: [
    { type: '공지소식', variants: NOTICE, css: NOTICE_CSS },
    { type: '자료실', variants: BOARD, css: BOARD_CSS },
  ],
  covered,
};
