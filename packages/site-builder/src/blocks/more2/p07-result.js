// T-104 2단계(한 학원 모양까지 전부) 묶음 (p07-result). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-128): 조사 영역 '합격실적' 군집 0~53 (r=0.12, 54개) → 합격실적 모양 101~116.
// 근거: analysis2/variants_r0.12.json, 캡처 경로는 design-assets 기준. 배치·비율만 참고하고 학생 이름·학교·사진·문구는 쓰지 않는다.
// 내용은 블록 props(항목 = 학원.실적)와 학원 샘플 사진에서 온다. 사진이 없으면 색면·도형으로 그린다.
//
// 군집 → 모양 (54 = 새 모양 17군집/16모양 + 같은 모양 17 + 제외 20)
//   8→101  11→102  18→103  19→104  24→105  27→106  30→107  31→108  32→109  34→110  35·48→111
//   38→112 41→113  44→114  47→115  53→116
//   같은 모양(1단계 T-111 에서 만든 13~26 등): 0→13 1→14 2→15 3→16 4→17 5→18 6→19 7→20 9→21 10→22 12→23 13→24
//            20→25 21→26 16→4(긴 글 명단) 29→1(합격수기 표) 52→24(사진 배경 가운데 숫자 상자)
//   제외: 14(푸터) 15(수강료 비교 팝업) 17·43(영상 후기) 22·37(교재 홍보) 23·33·39·40·45·50(팝업이 가림)
//         25·46·49(홍보 배너) 26(할인 쿠폰) 28(강사소개) 36(긴 홍보 상세 페이지) 42(수강 신청 상품) 51(빈 캡처: 탭만)
import { esc, safeUrl, isBlank } from '../../util.js';
import { head } from '../parts.js';

const K = '합격실적';
const list = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (v == null ? '' : String(v));
const opt = (v, html) => (isBlank(v) ? '' : html);

// ───────── 공용 조각 ─────────
const items = (p) => list(p.항목).map((r) => (typeof r === 'string' ? { 제목: r } : r ?? {})).filter((r) => !isBlank(r.제목) || !isBlank(r.숫자));
const big = (r) => (isBlank(r.숫자) ? str(r.연도) : str(r.숫자));
/** "1,200명" → 큰 숫자 + 작은 단위 */
const numHtml = (s) => {
  const m = str(s).match(/^(\D*?)(\d[\d,.]*)(.*)$/);
  return m ? `${m[1] ? `<small>${esc(m[1])}</small>` : ''}${esc(m[2])}${m[3] ? `<small>${esc(m[3])}</small>` : ''}` : esc(s);
};
const pics = (c) => list(c.academy?.사진).map((p) => (typeof p === 'string' ? p : p?.그림 ?? '')).filter((p) => !isBlank(p));
/** 항목 사진 → 없으면 학원 사진을 차례로 → 그래도 없으면 빈 글자 */
const picOf = (c, r, i) => (!isBlank(r.사진) ? str(r.사진) : (pics(c)[i % Math.max(1, pics(c).length)] ?? ''));
const img = (src, alt, cls) => (isBlank(src) ? '' : `<img class="${cls}" src="${esc(safeUrl(src))}" alt="${esc(alt)}" loading="lazy">`);
const label = (c, cls = 'r7-label') => opt(c.props.라벨, `<p class="${cls}">${esc(c.props.라벨)}</p>`);
const title = (c) => opt(c.props.제목, c.atom('제목', 2, { 글: c.props.제목 }));
const intro = (c) => opt(c.props.소개, c.atom('본문', 1, { 글: c.props.소개 }));
const button = (c, v = 1) => opt(c.props.버튼글자, `<div class="r7-btn">${c.atom('버튼', v, { 글자: c.props.버튼글자, 링크: c.props.버튼링크 || '#' })}</div>`);
const headC = (c) => `<div class="sec-head r7-hc">${label(c)}${title(c)}${intro(c)}</div>`;
const more = (r, text = '자세히 보기') => opt(r.링크, `<a class="r7-more" href="${esc(safeUrl(r.링크))}">${esc(text)} <span aria-hidden="true">→</span></a>`);
const pad2 = (n) => String(n).padStart(2, '0');

const ICON = {
  medal: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M15 4h8l4 12h-8zM33 4h-8l-4 12h8z" fill="currentColor" opacity=".55"/><circle cx="24" cy="30" r="13" fill="none" stroke="currentColor" stroke-width="3"/><path d="M24 22l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" fill="currentColor"/></svg>',
  trophy: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 6h20v12a10 10 0 0 1-20 0z" fill="currentColor"/><path d="M14 10H7v4a7 7 0 0 0 7 7M34 10h7v4a7 7 0 0 1-7 7" fill="none" stroke="currentColor" stroke-width="3"/><path d="M21 28h6v8h-6zM15 38h18v5H15z" fill="currentColor"/></svg>',
  person: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="17" r="9" fill="currentColor"/><path d="M7 44c1-10 8-15 17-15s16 5 17 15z" fill="currentColor"/></svg>',
  book: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 9c7-2 13-1 18 3 5-4 11-5 18-3v29c-7-2-13-1-18 3-5-4-11-5-18-3z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M24 12v29" stroke="currentColor" stroke-width="3"/></svg>',
  cap: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M2 18L24 8l22 10-22 10z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M11 23v10c4 4 22 4 26 0V23M42 20v12" fill="none" stroke="currentColor" stroke-width="3"/></svg>',
  target: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="24" r="10" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="24" r="3" fill="currentColor"/></svg>',
};
const ICON_CYCLE = [ICON.book, ICON.cap, ICON.target, ICON.medal, ICON.trophy];
const LAUREL = (flip) => `<svg class="r7-laurel${flip ? ' r' : ''}" viewBox="0 0 24 64" aria-hidden="true"><path d="M18 62C6 50 4 30 12 4" fill="none" stroke="currentColor" stroke-width="1.6"/>${[10, 20, 30, 40, 50].map((y, i) => `<ellipse cx="${7 + i * 0.4}" cy="${y}" rx="5" ry="2.4" transform="rotate(-35 ${7 + i * 0.4} ${y})" fill="currentColor"/><ellipse cx="${15 + i * 0.3}" cy="${y + 4}" rx="4.4" ry="2" transform="rotate(30 ${15 + i * 0.3} ${y + 4})" fill="currentColor"/>`).join('')}</svg>`;

// ───────── 101 (군집 8): 수상 로고 4칸 + 점 목록 ─────────
const rs101 = (c) => {
  const its = items(c.props);
  const logos = its.slice(0, 4).map((r, i) => `<div class="r7-101-logo"><span class="r7-101-ic">${i % 2 ? ICON.trophy : ICON.medal}</span><b>${esc(big(r))}</b><span>${esc(r.제목)}</span></div>`).join('');
  const rows = its.map((r) => `<li><strong>${esc(r.제목)}</strong>${opt(r.글, ` — ${esc(r.글)}`)}${opt(r.연도, ` <time>(${esc(r.연도)})</time>`)}</li>`).join('');
  return c.wrap(`<div class="r7-101">${label(c)}${title(c)}${intro(c)}<div class="r7-101-logos">${logos}</div><ul class="r7-101-list">${rows}</ul></div>`);
};

// ───────── 102 (군집 11): 어두운 바탕 사진 카드 3칸 ─────────
const rs102 = (c) => {
  const cards = items(c.props).map((r, i) => {
    const src = picOf(c, r, i);
    return `<article class="r7-102-card">${src ? img(src, r.제목, 'r7-102-img') : `<div class="r7-102-ph"><b>${numHtml(big(r))}</b></div>`}<h4>${esc(r.제목)}</h4>${opt(r.숫자, `<p class="r7-102-num">${esc(r.숫자)}</p>`)}${opt(r.글, `<p>${esc(r.글)}</p>`)}${opt(r.링크, `<a class="r7-102-all" href="${esc(safeUrl(r.링크))}">전체보기</a>`)}</article>`;
  }).join('');
  return c.wrap(`${head(c)}<div class="r7-102-grid">${cards}</div>${button(c, 2)}`, 'dark');
};

// ───────── 103 (군집 18): 왼쪽 글 + 오른쪽 사진 + 아래 정보 줄 ─────────
const rs103 = (c) => {
  const its = items(c.props);
  const src = pics(c)[0];
  const cells = its.slice(0, 4).map((r) => `<div class="r7-103-cell"><strong>${esc(r.제목)}</strong>${opt(big(r), `<b>${esc(big(r))}</b>`)}${opt(r.글, `<span>${esc(r.글)}</span>`)}</div>`).join('');
  return c.wrap(`<div class="r7-103-top${src ? '' : ' no-img'}"><div class="r7-103-copy">${label(c)}${title(c)}${intro(c)}${button(c, 1)}</div>${src ? `<figure class="r7-103-fig">${img(src, '', 'r7-103-img')}</figure>` : ''}</div>${cells ? `<div class="r7-103-row">${cells}</div>` : ''}`, 'tone-cream');
};

// ───────── 104 (군집 19): 큰 테두리 연도 + 2단 글 ─────────
const rs104 = (c) => {
  const its = items(c.props);
  const year = its.map((r) => str(r.연도)).find((y) => !isBlank(y)) || big(its[0] ?? {});
  const paras = its.map((r) => `<p><strong>${esc(r.제목)}${opt(r.숫자, ` ${esc(r.숫자)}`)}</strong>${opt(r.글, ` ${esc(r.글)}`)}</p>`).join('');
  return c.wrap(`<div class="r7-104-top">${label(c)}${title(c)}</div><div class="r7-104-grid"><div class="r7-104-left">${opt(year, `<p class="r7-104-year">${esc(year)}</p>`)}${intro(c)}</div><div class="r7-104-right">${paras}${button(c, 2)}</div></div>`);
};

// ───────── 105 (군집 24): 막대 그래프 상자 + 아래 띠 ─────────
const rs105 = (c) => {
  const its = items(c.props).slice(0, 6);
  const n = its.length;
  const bars = its.map((r, i) => `<div class="r7-105-bar${i === n - 1 ? ' on' : ''}"><b>${esc(big(r))}</b><i style="--h:${Math.round(35 + (65 * (i + 1)) / Math.max(1, n))}%"></i><span>${esc(r.제목)}</span></div>`).join('');
  const last = its[n - 1];
  const band = !isBlank(c.props.버튼글자) ? `<div class="r7-105-band">${opt(c.props.라벨, `<strong>${esc(c.props.라벨)}</strong>`)}${button(c, 1)}</div>` : '';
  return c.wrap(`${headC(c)}<div class="r7-105-box">${last ? `<div class="r7-105-sum"><p>${esc(last.제목)}</p><b>${numHtml(big(last))}</b>${opt(last.글, `<span>${esc(last.글)}</span>`)}</div>` : ''}<div class="r7-105-chart">${bars}</div></div>${band}`, 'r7-soft');
};

// ───────── 106 (군집 27): 어두운 바탕 강조 카드 2장 + 작은 카드 격자 ─────────
const rs106 = (c) => {
  const its = items(c.props);
  const hi = its.slice(0, 2).map((r, i) => `<article class="r7-106-hi"><div><h4>${esc(r.제목)}</h4>${opt(big(r), `<b>${numHtml(big(r))}</b>`)}${opt(r.글, `<p>${esc(r.글)}</p>`)}</div><span class="r7-106-ic">${i ? ICON.trophy : ICON.medal}</span></article>`).join('');
  const rest = its.slice(2).map((r) => `<article class="r7-106-card">${opt(r.글, `<p>${esc(r.글)}</p>`)}<div class="r7-106-who"><span>${ICON.person}</span><strong>${esc(r.제목)}</strong>${opt(big(r), `<em>${esc(big(r))}</em>`)}</div></article>`).join('');
  return c.wrap(`${headC(c)}<div class="r7-106-his">${hi}</div>${rest ? `<div class="r7-106-grid">${rest}</div>` : ''}`, 'dark');
};

// ───────── 107 (군집 30): 어두운 상자 — 왼쪽 합계 + 오른쪽 숫자 목록 ─────────
const rs107 = (c) => {
  const its = items(c.props);
  const year = its.map((r) => str(r.연도)).find((y) => !isBlank(y));
  const tiles = its.slice(0, 2).map((r) => `<div class="r7-107-tile"><b>${esc(big(r))}</b><span>${esc(r.제목)}</span></div>`).join('');
  const rows = its.map((r) => `<li><span>${esc(r.제목)}${opt(r.글, ` <small>${esc(r.글)}</small>`)}</span><b>${esc(big(r))}</b></li>`).join('');
  return c.wrap(`<div class="r7-107-box"><div class="r7-107-left">${opt(year, `<p class="r7-107-year">${esc(year)}</p>`)}${title(c)}${intro(c)}<p class="r7-107-total">${its.length}<small>건</small></p>${tiles ? `<div class="r7-107-tiles">${tiles}</div>` : ''}${button(c, 2)}</div><ul class="r7-107-list">${rows}</ul></div>`, 'dark');
};

// ───────── 108 (군집 31): 그림 위 수상 카드 4칸 + 알약 단추 ─────────
const rs108 = (c) => {
  const cards = items(c.props).map((r, i) => {
    const src = picOf(c, r, i);
    const pill = !isBlank(r.링크)
      ? `<a class="r7-108-pill" href="${esc(safeUrl(r.링크))}">${esc(big(r) || '자세히 보기')} ›</a>`
      : opt(big(r), `<span class="r7-108-pill">${esc(big(r))}</span>`);
    return `<article class="r7-108-card"><div class="r7-108-pic">${src ? img(src, r.제목, 'r7-108-img') : `<span class="r7-108-ph">${ICON.trophy}</span>`}${opt(r.연도, `<span class="r7-108-tag">${esc(r.연도)}</span>`)}</div><div class="r7-108-body"><p class="r7-108-no">AWARDS ${pad2(i + 1)}</p><h4>${esc(r.제목)}</h4>${opt(r.글, `<p>${esc(r.글)}</p>`)}${pill}</div></article>`;
  }).join('');
  return c.wrap(`${head(c)}<div class="r7-108-grid">${cards}</div>`, 'r7-soft');
};

// ───────── 109 (군집 32): 색 상자 숫자 3칸 + 아래 안내 띠 ─────────
const rs109 = (c) => {
  const cells = items(c.props).slice(0, 4).map((r) => `<div class="r7-109-cell"><span class="r7-109-pill">${esc(r.제목)}</span><b>${numHtml(big(r))}</b>${opt(r.글, `<small>${esc(r.글)}</small>`)}</div>`).join('');
  const bar = isBlank(c.props.버튼글자) && isBlank(c.props.라벨) ? '' : `<div class="r7-109-bar">${opt(c.props.라벨, `<p>${esc(c.props.라벨)}</p>`)}${button(c, 1)}</div>`;
  return c.wrap(`<div class="sec-head r7-hc">${title(c)}${intro(c)}</div><div class="r7-109-box">${cells}</div>${bar}`, 'r7-soft');
};

// ───────── 110 (군집 34): 합격증 그림 + 글 목록 ─────────
const rs110 = (c) => {
  const rows = items(c.props).map((r) => `<article class="r7-110-row"><div class="r7-110-doc" aria-hidden="true"><span class="r7-110-dt">${esc(r.연도 || '증명서')}</span><i></i><i></i><i class="s"></i><b>${esc(big(r))}</b></div><div class="r7-110-tx"><h4>${esc(r.제목)}${opt(r.숫자, ` <em>${esc(r.숫자)}</em>`)}</h4>${opt(r.글, `<p>${esc(r.글)}</p>`)}${more(r)}</div></article>`).join('');
  return c.wrap(`${headC(c)}<div class="r7-110-list">${rows}</div>${button(c, 1)}`, 'r7-soft');
};

// ───────── 111 (군집 35·48): 월계 이름표 + 한마디 줄 ─────────
const rs111 = (c) => {
  const rows = items(c.props).map((r) => `<article class="r7-111-row"><div class="r7-111-badge">${LAUREL(false)}<div><strong>${esc(r.제목)}</strong>${opt(big(r), `<span>- ${esc(big(r))} -</span>`)}</div>${LAUREL(true)}</div><p class="r7-111-quote">${esc(r.글 || r.제목)}</p></article>`).join('');
  return c.wrap(`${headC(c)}<div class="r7-111-list">${rows}</div>`, 'r7-soft');
};

// ───────── 112 (군집 38): 검은 바탕 명단 흐름 ─────────
const rs112 = (c) => {
  const its = items(c.props);
  // 한 줄 = 연도 · 제목 ········ 숫자 (한 열로 흐른다. 강조는 숫자만)
  const line = (r) => `<li>${opt(r.연도, `<span class="r7-112-y">${esc(r.연도)}</span>`)}<span class="r7-112-t">${esc(r.제목)}</span>${opt(r.숫자, `<b>${esc(r.숫자)}</b>`)}</li>`;
  // 줄이 적으면 창(높이 약 6줄)이 비지 않게 6줄이 넘을 때까지 되풀이한다
  // (되풀이한 줄은 화면 읽기 프로그램에 숨기고, 움직임 줄이기 설정에서는 감춘다)
  const once = its.map(line).join('');
  const rep = its.length ? Math.ceil(6 / its.length) - 1 : 0;
  const lines = once + once.replaceAll('<li>', '<li class="r7-112-rep" aria-hidden="true">').repeat(rep);
  // 줄이 적으면 흐름이 끊기지 않게 같은 줄을 한 번 더 붙인다(화면 읽기 프로그램에는 숨김)
  return c.wrap(`${headC(c)}<div class="r7-112-win"><ul class="r7-112-roll">${lines}</ul><ul class="r7-112-roll r7-112-dup" aria-hidden="true">${lines}</ul></div>`, 'dark');
};

// ───────── 113 (군집 41): 기간 강조 넘김 카드 ─────────
const rs113 = (c) => {
  const its = items(c.props);
  const slides = its.map((r, i) => `<article class="r7-113-slide" id="r7-113-${i}"><div class="r7-113-key"><b>${esc(big(r) || r.제목)}</b></div><h4>${esc(r.제목)}</h4>${opt(r.글, `<div class="r7-113-card"><p>${esc(r.글)}</p>${opt(r.연도, `<small>${esc(r.연도)}</small>`)}</div>`)}</article>`).join('');
  const dots = its.length > 1 ? `<div class="r7-113-dots" aria-hidden="true">${its.map((_, i) => `<span${i ? '' : ' class="on"'}></span>`).join('')}</div>` : '';
  return c.wrap(`${headC(c)}<div class="r7-113-wrap">${its.length > 1 ? '<span class="r7-113-arr" aria-hidden="true">‹</span>' : ''}<div class="r7-113-track" tabindex="0" aria-label="실적 넘겨 보기">${slides}</div>${its.length > 1 ? '<span class="r7-113-arr" aria-hidden="true">›</span>' : ''}</div>${dots}`);
};

// ───────── 114 (군집 44): 동그라미 아이콘 카드 4칸 + 강조 카드 ─────────
const rs114 = (c) => {
  const its = items(c.props).slice(0, 8);
  const on = Math.min(2, its.length - 1);
  const cards = its.map((r, i) => `<article class="r7-114-card${i === on ? ' on' : ''}"><span class="r7-114-av">${ICON.person}</span><h4>${esc(r.제목)}</h4>${opt(r.글, `<p>${esc(r.글)}</p>`)}<div class="r7-114-tags">${[r.연도, r.숫자].filter((x) => !isBlank(x)).map((x) => `<span>#${esc(x)}</span>`).join('')}</div></article>`).join('');
  return c.wrap(`${head(c)}<div class="r7-114-grid">${cards}</div>${opt(c.props.라벨, `<p class="r7-114-live"><span aria-hidden="true">●</span> ${esc(c.props.라벨)}</p>`)}`, 'dark');
};

// ───────── 115 (군집 47): 색 띠 한마디 + 아래 명단 3단 ─────────
const rs115 = (c) => {
  const its = items(c.props);
  const rows = its.map((r, i) => `<article class="r7-115-row t${i % 3}"><span class="r7-115-av">${ICON.person}</span><div><p>${esc(r.글 || r.제목)}</p><small>- ${esc([r.연도, r.제목, r.숫자].filter((x) => !isBlank(x)).join(' '))} -</small></div></article>`).join('');
  const names = its.map((r) => `<li>${esc([r.연도, r.제목, r.숫자].filter((x) => !isBlank(x)).join(' '))}</li>`).join('');
  return c.wrap(`${headC(c)}<div class="r7-115-rows">${rows}</div><div class="r7-115-names">${opt(c.props.라벨, `<h3>${esc(c.props.라벨)}</h3>`)}<ul>${names}</ul></div>`);
};

// ───────── 116 (군집 53): 왼쪽 글 + 색 네모 아이콘 칸 ─────────
const rs116 = (c) => {
  const bg = c.props.배경사진;
  const tiles = items(c.props).slice(0, 4).map((r, i) => `<div class="r7-116-tile"><span class="r7-116-ic">${ICON_CYCLE[i % ICON_CYCLE.length]}</span><strong>${esc(r.제목)}</strong>${opt(big(r), `<b>${esc(big(r))}</b>`)}</div>`).join('');
  return c.wrap(`${opt(bg, `<img class="r7-116-bg" src="${esc(safeUrl(bg))}" alt="" loading="lazy">`)}<div class="r7-116-in"><div class="r7-116-copy">${label(c)}${title(c)}${intro(c)}${button(c, 2)}</div><div class="r7-116-tiles">${tiles}</div></div>`, `dark r7-116${isBlank(bg) ? '' : ' has-bg'}`);
};

const S = '.sec-results';
const CSS = `
${S} .r7-label { margin: 0 0 .5rem; color: var(--brand-text, var(--brand)); font-size: var(--label-size, .8rem); font-weight: 700; letter-spacing: var(--label-tracking, .08em); }
${S} .r7-hc { text-align: center; }
${S} .r7-hc > * { margin-left: auto; margin-right: auto; }
${S} .r7-btn { margin-top: 1.5rem; }
${S} .r7-more { display: inline-flex; gap: 4px; margin-top: .6rem; color: var(--brand-text, var(--brand)); font-size: .88rem; font-weight: 600; text-decoration: none; }
${S}.r7-soft { background: var(--bg-alt); }
${S} small { font-size: .55em; font-weight: 600; margin-left: 2px; }

/* 101 수상 로고 4칸 + 점 목록 */
${S}.v101 .r7-101-logos { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin: 1.6rem 0 1.4rem; }
${S}.v101 .r7-101-logo { display: grid; justify-items: center; gap: 4px; padding: 20px 12px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); text-align: center; }
${S}.v101 .r7-101-ic { width: 54px; height: 54px; display: grid; place-items: center; border-radius: 50%; background: var(--brand-soft); color: var(--brand); }
${S}.v101 .r7-101-ic svg { width: 32px; height: 32px; }
${S}.v101 .r7-101-logo b { font-size: 1.25rem; color: var(--brand-text, var(--brand)); }
${S}.v101 .r7-101-logo span:last-child { color: var(--muted); font-size: .88rem; }
${S}.v101 .r7-101-list { margin: 0; padding-left: 1.1em; display: grid; gap: 6px; color: var(--muted); font-size: .95rem; }
${S}.v101 .r7-101-list strong { color: var(--text); }

/* 102 어두운 바탕 사진 카드 3칸 */
${S}.v102 .r7-102-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
${S}.v102 .r7-102-card { display: flex; flex-direction: column; padding: 14px 14px 22px; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--line); }
${S}.v102 .r7-102-img, ${S}.v102 .r7-102-ph { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: calc(var(--radius) * .7); }
${S}.v102 .r7-102-ph { display: grid; place-items: center; background: var(--brand-soft); color: var(--brand); font-size: 2rem; }
${S}.v102 h4 { margin: 1rem 6px .3rem; font-size: 1.4rem; }
${S}.v102 .r7-102-num { margin: 0 6px; color: var(--brand-text, var(--brand)); font-weight: 700; }
${S}.v102 .r7-102-card p { margin: .4rem 6px 0; color: var(--muted); line-height: 1.6; }
${S}.v102 .r7-102-all { align-self: flex-start; margin: 1.2rem 6px 0; padding: 8px 18px; border: 1px solid var(--line); border-radius: 999px; color: var(--text); font-size: .88rem; text-decoration: none; }

/* 103 왼쪽 글 + 오른쪽 사진 + 아래 정보 줄 */
${S}.v103 .r7-103-top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(24px, 4vw, 56px); align-items: center; }
${S}.v103 .r7-103-top.no-img { grid-template-columns: 1fr; }
${S}.v103 .r7-103-fig { margin: 0; }
${S}.v103 .r7-103-img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius); display: block; }
${S}.v103 .r7-103-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); margin-top: 2.2rem; border-top: 2px solid var(--text); }
${S}.v103 .r7-103-cell { display: grid; gap: 2px; padding: 14px 16px; border-bottom: 1px solid var(--line); }
${S}.v103 .r7-103-cell + .r7-103-cell { border-left: 1px solid var(--line); }
${S}.v103 .r7-103-cell b { color: var(--brand-text, var(--brand)); }
${S}.v103 .r7-103-cell span { color: var(--muted); font-size: .85rem; }

/* 104 큰 테두리 연도 + 2단 글 */
${S}.v104 .r7-104-top { margin-bottom: 2rem; }
${S}.v104 .r7-104-grid { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); gap: clamp(24px, 5vw, 80px); border-top: 1px solid var(--line); padding-top: 2rem; }
${S}.v104 .r7-104-year { margin: 0 0 .6rem; font-size: clamp(3rem, 8vw, 5.5rem); font-weight: 800; line-height: 1; color: transparent; -webkit-text-stroke: 2px var(--brand); }
${S}.v104 .r7-104-right p { margin: 0 0 1rem; color: var(--muted); line-height: 1.8; font-size: .95rem; }
${S}.v104 .r7-104-right strong { color: var(--text); }

/* 105 막대 그래프 상자 */
${S}.v105 .r7-105-box { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 5fr); gap: 32px; align-items: end; max-width: 900px; margin: 0 auto; padding: 32px; border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
${S}.v105 .r7-105-sum p { margin: 0; font-weight: 700; }
${S}.v105 .r7-105-sum b { display: block; font-size: 2.4rem; color: var(--brand-text, var(--brand)); line-height: 1.2; }
${S}.v105 .r7-105-sum span { color: var(--muted); font-size: .9rem; }
${S}.v105 .r7-105-chart { display: flex; align-items: flex-end; gap: 14px; height: 220px; border-bottom: 1px solid var(--line); }
${S}.v105 .r7-105-bar { flex: 1 1 0; min-width: 0; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; text-align: center; }
${S}.v105 .r7-105-bar i { display: block; width: min(56px, 70%); height: var(--h); border-radius: 6px 6px 0 0; background: color-mix(in srgb, var(--brand) 30%, var(--bg-alt)); }
${S}.v105 .r7-105-bar.on i { background: var(--brand); }
${S}.v105 .r7-105-bar b { font-size: .9rem; margin-bottom: 4px; }
${S}.v105 .r7-105-bar span { order: 3; margin: 6px 0 -28px; color: var(--muted); font-size: .78rem; line-height: 1.2; height: 22px; overflow: hidden; }
${S}.v105 .r7-105-chart { margin-bottom: 28px; }
${S}.v105 .r7-105-band { display: flex; justify-content: center; align-items: center; flex-wrap: wrap; gap: 8px 24px; max-width: 760px; margin: -12px auto 0; padding: 14px 24px; border-radius: var(--radius); background: var(--text); color: var(--bg); position: relative; }
${S}.v105 .r7-105-band .r7-btn { margin: 0; }

/* 106 어두운 바탕 강조 카드 + 격자 */
${S}.v106 .r7-106-his { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; max-width: 820px; margin: 0 auto 24px; }
${S}.v106 .r7-106-hi { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 22px 24px; border-radius: var(--radius); background: var(--brand); color: var(--brand-contrast); }
${S}.v106 .r7-106-hi h4 { margin: 0; font-size: 1rem; }
${S}.v106 .r7-106-hi b { display: block; font-size: 1.8rem; line-height: 1.2; }
${S}.v106 .r7-106-hi p { margin: .2rem 0 0; font-size: .85rem; }
${S}.v106 .r7-106-ic svg { width: 56px; height: 56px; opacity: .9; }
${S}.v106 .r7-106-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; max-width: 820px; margin: 0 auto; }
${S}.v106 .r7-106-card { padding: 18px; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--line); }
${S}.v106 .r7-106-card p { margin: 0 0 12px; color: var(--muted); font-size: .9rem; line-height: 1.6; }
${S}.v106 .r7-106-who { display: flex; align-items: center; gap: 8px; }
${S}.v106 .r7-106-who span { width: 30px; height: 30px; padding: 5px; border-radius: 50%; background: var(--brand-soft); color: var(--brand); }
${S}.v106 .r7-106-who em { margin-left: auto; font-style: normal; color: var(--brand-text, var(--brand)); font-weight: 700; }

/* 107 어두운 상자 합계 + 숫자 목록 */
${S}.v107 .r7-107-box { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); gap: 32px; padding: clamp(20px, 3vw, 36px); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
${S}.v107 .r7-107-year { margin: 0; font-size: 1.4rem; font-weight: 800; }
${S}.v107 .r7-107-total { margin: 1rem 0; font-size: 2.8rem; font-weight: 800; line-height: 1; }
${S}.v107 .r7-107-tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
${S}.v107 .r7-107-tile { display: grid; justify-items: center; padding: 14px 8px; border: 1px solid var(--line); border-radius: calc(var(--radius) * .7); text-align: center; }
${S}.v107 .r7-107-tile b { font-size: 1.3rem; color: var(--brand-text, var(--brand)); }
${S}.v107 .r7-107-tile span { font-size: .8rem; color: var(--muted); }
${S}.v107 .r7-107-list { margin: 0; padding: 0; list-style: none; }
${S}.v107 .r7-107-list li { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 16px 18px; border-radius: 6px; }
${S}.v107 .r7-107-list li + li { border-top: 1px solid var(--line); }
${S}.v107 .r7-107-list small { color: var(--muted); font-size: .8rem; }
${S}.v107 .r7-107-list b { color: var(--brand-text, var(--brand)); white-space: nowrap; }

/* 108 그림 위 수상 카드 4칸 + 알약 단추 */
${S}.v108 .r7-108-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
${S}.v108 .r7-108-card { overflow: hidden; border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); display: flex; flex-direction: column; }
${S}.v108 .r7-108-pic { position: relative; }
${S}.v108 .r7-108-img, ${S}.v108 .r7-108-ph { display: grid; place-items: center; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; background: var(--brand-soft); color: var(--brand); }
${S}.v108 .r7-108-ph svg { width: 48px; height: 48px; }
${S}.v108 .r7-108-tag { position: absolute; top: 10px; left: 10px; padding: 3px 10px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-size: .75rem; font-weight: 700; }
${S}.v108 .r7-108-body { display: flex; flex-direction: column; flex: 1; padding: 16px 18px 20px; }
${S}.v108 .r7-108-no { margin: 0; color: var(--brand-text, var(--brand)); font-size: .72rem; font-weight: 800; letter-spacing: .08em; }
${S}.v108 h4 { margin: .3rem 0; font-size: 1.15rem; }
${S}.v108 .r7-108-body p:not(.r7-108-no) { margin: 0 0 14px; color: var(--muted); font-size: .88rem; }
${S}.v108 .r7-108-pill { align-self: flex-start; margin-top: auto; padding: 7px 16px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-size: .82rem; font-weight: 700; text-decoration: none; }

/* 109 색 상자 숫자 칸 + 안내 띠 */
${S}.v109 .r7-109-box { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); padding: 30px 12px; border-radius: calc(var(--radius) * 1.5); background: linear-gradient(120deg, var(--brand), color-mix(in srgb, var(--brand) 55%, var(--accent, var(--brand)))); color: var(--brand-contrast); text-align: center; }
${S}.v109 .r7-109-cell { display: grid; justify-items: center; gap: 6px; padding: 6px 16px; }
${S}.v109 .r7-109-cell + .r7-109-cell { border-left: 1px solid color-mix(in srgb, var(--brand-contrast) 30%, transparent); }
${S}.v109 .r7-109-pill { padding: 3px 12px; border-radius: 999px; background: color-mix(in srgb, var(--text) 75%, transparent); color: var(--bg); font-size: .75rem; font-weight: 700; }
${S}.v109 .r7-109-cell b { font-size: clamp(2rem, 4vw, 3rem); line-height: 1.1; }
${S}.v109 .r7-109-cell small { font-size: .8rem; opacity: .85; margin: 0; font-weight: 400; }
${S}.v109 .r7-109-bar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px 20px; margin-top: 14px; padding: 12px 14px 12px 22px; border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
${S}.v109 .r7-109-bar p { margin: 0; color: var(--muted); font-size: .9rem; }
${S}.v109 .r7-109-bar .r7-btn { margin: 0; }

/* 110 합격증 그림 + 글 목록 */
${S}.v110 .r7-110-list { display: grid; gap: 14px; max-width: 760px; margin: 0 auto; }
${S}.v110 .r7-110-row { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: 20px; align-items: center; padding: 16px; border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
${S}.v110 .r7-110-doc { display: grid; gap: 5px; justify-items: center; padding: 10px 8px; aspect-ratio: 3 / 4; border: 4px double color-mix(in srgb, var(--brand) 55%, var(--line)); background: var(--bg); }
${S}.v110 .r7-110-dt { font-size: .62rem; font-weight: 800; }
${S}.v110 .r7-110-doc i { display: block; width: 80%; height: 3px; background: var(--line); }
${S}.v110 .r7-110-doc i.s { width: 50%; }
${S}.v110 .r7-110-doc b { margin-top: auto; font-size: .78rem; color: var(--brand-text, var(--brand)); }
${S}.v110 h4 { margin: 0 0 .3rem; font-size: 1.05rem; }
${S}.v110 h4 em { font-style: normal; color: var(--brand-text, var(--brand)); font-size: .85rem; }
${S}.v110 .r7-110-tx p { margin: 0; color: var(--muted); font-size: .9rem; line-height: 1.6; }
${S}.v110 .r7-btn { text-align: center; }

/* 111 월계 이름표 + 한마디 줄 */
${S}.v111 .r7-111-list { display: grid; gap: 14px; max-width: 860px; margin: 0 auto; }
${S}.v111 .r7-111-row { display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: 24px; align-items: center; padding: 20px 28px; border-radius: var(--radius); background: var(--surface); }
${S}.v111 .r7-111-badge { display: flex; align-items: center; justify-content: center; gap: 6px; color: var(--muted); text-align: center; }
${S}.v111 .r7-laurel { width: 18px; height: 52px; flex: none; opacity: .45; }
${S}.v111 .r7-laurel.r { transform: scaleX(-1); }
${S}.v111 .r7-111-badge strong { display: block; color: var(--brand-text, var(--brand)); font-size: 1.2rem; line-height: 1.3; }
${S}.v111 .r7-111-badge span { font-size: .8rem; }
${S}.v111 .r7-111-quote { margin: 0; line-height: 1.7; }

/* 112 검은 바탕 명단 흐름 */
${S}.v112 .r7-112-win { position: relative; max-width: 640px; height: 15em; margin: 0 auto; overflow: hidden; -webkit-mask-image: linear-gradient(transparent, #000 12%, #000 88%, transparent); mask-image: linear-gradient(transparent, #000 12%, #000 88%, transparent); }
${S}.v112 .r7-112-roll { margin: 0; padding: 0; list-style: none; animation: r7-112-up 18s linear infinite; }
${S}.v112 .r7-112-roll li { display: flex; align-items: baseline; gap: 14px; padding: .7em 4px; border-bottom: 1px solid var(--line); color: var(--text); font-size: 1.05rem; }
${S}.v112 .r7-112-y { flex: none; color: var(--muted); font-size: .85em; font-variant-numeric: tabular-nums; }
${S}.v112 .r7-112-t { flex: 1 1 auto; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
${S}.v112 .r7-112-roll b { flex: none; color: var(--brand-text, var(--brand)); font-size: 1.1em; font-weight: 800; }
@keyframes r7-112-up { to { transform: translateY(-100%); } }
@media (prefers-reduced-motion: reduce) { ${S}.v112 .r7-112-roll { animation: none; } ${S}.v112 .r7-112-dup, ${S}.v112 .r7-112-rep { display: none; } ${S}.v112 .r7-112-win { height: auto; -webkit-mask-image: none; mask-image: none; } }

/* 113 기간 강조 넘김 카드 */
${S}.v113 .r7-113-wrap { display: flex; align-items: flex-start; gap: 12px; max-width: 760px; margin: 0 auto; }
${S}.v113 .r7-113-arr { flex: none; display: grid; place-items: center; width: 34px; height: 34px; margin-top: 10px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); font-size: 1.3rem; line-height: 1; }
${S}.v113 .r7-113-track { flex: 1; min-width: 0; display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
${S}.v113 .r7-113-track::-webkit-scrollbar { display: none; }
${S}.v113 .r7-113-slide { flex: 0 0 100%; scroll-snap-align: start; text-align: center; }
${S}.v113 .r7-113-key b { display: inline-block; padding: 8px 40px; border: 1px solid var(--line); border-radius: calc(var(--radius) * .7); background: var(--surface); font-size: 1.6rem; }
${S}.v113 .r7-113-slide h4 { margin: .7rem 0 1.2rem; color: var(--brand-text, var(--brand)); font-size: 1.5rem; }
${S}.v113 .r7-113-card { padding: 22px 26px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--bg-alt); text-align: left; }
${S}.v113 .r7-113-card p { margin: 0; line-height: 1.7; }
${S}.v113 .r7-113-card small { display: block; margin: .8rem 0 0; color: var(--muted); font-weight: 400; font-size: .8rem; }
${S}.v113 .r7-113-dots { display: flex; justify-content: center; gap: 6px; margin-top: 18px; }
${S}.v113 .r7-113-dots span { width: 7px; height: 7px; border-radius: 50%; background: var(--line); }
${S}.v113 .r7-113-dots span.on { background: var(--brand); }

/* 114 동그라미 아이콘 카드 + 강조 카드 */
${S}.v114 .r7-114-card { --text: var(--dark-bg); --line: color-mix(in srgb, var(--dark-bg) 18%, transparent); background: var(--dark-text); }
${S}.v114 .r7-114-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
${S}.v114 .r7-114-card { display: grid; justify-items: center; align-content: start; gap: 6px; padding: 26px 16px 22px; border-radius: var(--radius); color: var(--text); text-align: center; }
${S}.v114 .r7-114-av { width: 64px; height: 64px; padding: 12px; border-radius: 50%; background: var(--brand-soft); color: var(--brand); }
${S}.v114 h4 { margin: .4rem 0 0; font-size: 1.05rem; }
${S}.v114 .r7-114-card p { margin: 0; color: color-mix(in srgb, var(--text) 65%, transparent); font-size: .85rem; }
${S}.v114 .r7-114-tags { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; margin-top: 8px; }
${S}.v114 .r7-114-tags span { padding: 2px 10px; border: 1px solid var(--line); border-radius: 999px; font-size: .75rem; color: color-mix(in srgb, var(--text) 65%, transparent); }
${S}.v114 .r7-114-card.on { background: var(--brand); --text: var(--brand-contrast); }
${S}.v114 .r7-114-card.on .r7-114-av { background: var(--brand-contrast); }
${S}.v114 .r7-114-card.on p { color: var(--text); }
${S}.v114 .r7-114-card.on .r7-114-tags span { background: var(--brand-contrast); color: var(--brand); border-color: transparent; }
${S}.v114 .r7-114-card.on .r7-114-av { color: var(--brand); }
${S}.v114 .r7-114-live { width: fit-content; margin: 22px auto 0; padding: 8px 20px; border-radius: 999px; background: var(--surface); font-size: .85rem; }
${S}.v114 .r7-114-live span { color: var(--brand); }

/* 115 색 띠 한마디 + 명단 3단 */
${S}.v115 .r7-115-rows { display: grid; gap: 12px; }
${S}.v115 .r7-115-row { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 20px; align-items: center; padding: 20px 26px; border-radius: var(--radius); background: var(--brand-soft); }
${S}.v115 .r7-115-row.t1 { background: color-mix(in srgb, var(--accent, var(--brand)) 14%, var(--bg)); }
${S}.v115 .r7-115-row.t2 { background: var(--bg-alt); }
${S}.v115 .r7-115-av { width: 64px; height: 64px; padding: 12px; border-radius: 50%; background: var(--surface); color: var(--muted); }
${S}.v115 .r7-115-row p { margin: 0; line-height: 1.7; }
${S}.v115 .r7-115-row small { display: block; margin: .4rem 0 0; color: var(--muted); font-size: .8rem; font-weight: 400; }
${S}.v115 .r7-115-names { margin-top: 2.4rem; text-align: center; }
${S}.v115 .r7-115-names h3 { margin: 0 0 1rem; }
${S}.v115 .r7-115-names ul { margin: 0; padding: 0; list-style: none; columns: 3; column-gap: 24px; color: var(--muted); font-size: .85rem; line-height: 2; }

/* 116 왼쪽 글 + 색 네모 아이콘 칸 */
${S}.r7-116 { position: relative; overflow: hidden; }
${S}.r7-116 .r7-116-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: .35; }
${S}.r7-116 .r7-116-in { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 32px; align-items: center; }
${S}.r7-116 .r7-116-tiles { display: grid; grid-auto-flow: column; grid-auto-columns: 150px; gap: 4px; }
${S}.r7-116 .r7-116-tile { display: grid; justify-items: center; align-content: center; gap: 8px; aspect-ratio: 1; padding: 12px; background: var(--brand); color: var(--brand-contrast); text-align: center; }
${S}.r7-116 .r7-116-ic svg { width: 52px; height: 52px; }
${S}.r7-116 .r7-116-tile strong { font-size: .92rem; }
${S}.r7-116 .r7-116-tile b { font-size: .9rem; }

@media (max-width: 720px) {
  ${S}.v101 .r7-101-logos, ${S}.v108 .r7-108-grid, ${S}.v114 .r7-114-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  ${S}.v102 .r7-102-grid, ${S}.v106 .r7-106-his, ${S}.v106 .r7-106-grid { grid-template-columns: 1fr; }
  ${S}.v103 .r7-103-top, ${S}.v104 .r7-104-grid, ${S}.v105 .r7-105-box, ${S}.v107 .r7-107-box { grid-template-columns: 1fr; }
  ${S}.v103 .r7-103-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  ${S}.v103 .r7-103-cell + .r7-103-cell { border-left: 0; }
  ${S}.v103 .r7-103-cell:nth-child(even) { border-left: 1px solid var(--line); }
  ${S}.v105 .r7-105-box { padding: 20px; }
  ${S}.v105 .r7-105-chart { gap: 6px; height: 180px; }
  ${S}.v109 .r7-109-box { grid-auto-flow: row; padding: 10px 16px; }
  ${S}.v109 .r7-109-cell { padding: 16px 0; }
  ${S}.v109 .r7-109-cell + .r7-109-cell { border-left: 0; border-top: 1px solid color-mix(in srgb, var(--brand-contrast) 30%, transparent); }
  ${S}.v110 .r7-110-row { grid-template-columns: 72px minmax(0, 1fr); gap: 14px; }
  ${S}.v111 .r7-111-row { grid-template-columns: 1fr; gap: 10px; padding: 18px; text-align: center; }
  ${S}.v112 .r7-112-roll li { gap: 10px; font-size: .92rem; }
  ${S}.v113 .r7-113-arr { display: none; }
  ${S}.v113 .r7-113-key b { padding: 8px 24px; font-size: 1.3rem; }
  ${S}.v114 .r7-114-card { padding: 20px 10px; }
  ${S}.v115 .r7-115-row { grid-template-columns: 44px minmax(0, 1fr); gap: 12px; padding: 16px; }
  ${S}.v115 .r7-115-av { width: 44px; height: 44px; padding: 8px; }
  ${S}.v115 .r7-115-names ul { columns: 1; }
  ${S}.r7-116 .r7-116-in { grid-template-columns: 1fr; }
  ${S}.r7-116 .r7-116-tiles { grid-auto-flow: row; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-columns: auto; }
  ${S}.r7-116 .r7-116-ic svg { width: 34px; height: 34px; }
  ${S}.r7-116 .r7-116-tile { aspect-ratio: auto; min-height: 128px; padding: 14px 8px; word-break: keep-all; }
}`;

const SH = 'shots';
const sv = (cluster, sd, brands) => ({ kind: K, cluster, sd, brands });
export default {
  blocks: [],
  shapes: [
    {
      type: K,
      variants: [
        { id: 101, name: '수상 로고 4칸 + 점 목록', 묶음: '목록형', usage: 4, source: `${SH}/0bb492ba2330/p1_s02.jpg`, 조사: [sv(8, 4227, 4)], html: rs101 },
        { id: 102, name: '어두운 사진 카드 3칸', 묶음: '어두운·사진 바탕', usage: 3, source: `${SH}/9fcca82a5839/p0_s08.jpg`, 조사: [sv(11, 6215, 3)], html: rs102 },
        { id: 103, name: '글·사진 + 아래 정보 줄', 묶음: '머리 좌우', usage: 2, source: `${SH}/c096ea139edc/p1_s01.jpg`, 조사: [sv(18, 5058, 2)], html: rs103 },
        { id: 104, name: '큰 테두리 연도 + 2단 글', 묶음: '머리 좌우', usage: 2, source: `${SH}/8cd0f9c1862b/p1_s02.jpg`, 조사: [sv(19, 5978, 2)], html: rs104 },
        { id: 105, name: '막대 그래프 상자', 묶음: '색 바탕 강조', usage: 1, source: `${SH}/0624fab02b3a/p1_s02.jpg`, 조사: [sv(24, 1202, 1)], html: rs105 },
        { id: 106, name: '어두운 강조 2장 + 격자', 묶음: '어두운·사진 바탕', usage: 1, source: `${SH}/6620753a842f/p1_s03.jpg`, 조사: [sv(27, 2458, 1)], html: rs106 },
        { id: 107, name: '어두운 합계 + 숫자 목록', 묶음: '어두운·사진 바탕', usage: 1, source: `${SH}/d55c9119e7ce/p0_s05.jpg`, 조사: [sv(30, 5262, 1)], html: rs107 },
        { id: 108, name: '수상 카드 4칸 + 알약', 묶음: '카드 격자', usage: 1, source: `${SH}/88a5974c225c/p0_s13.jpg`, 조사: [sv(31, 6325, 1)], html: rs108 },
        { id: 109, name: '색 상자 숫자 칸 + 띠', 묶음: '색 바탕 강조', usage: 1, source: `${SH}/4ef278ba3beb/p0_s10.jpg`, 조사: [sv(32, 1167, 1)], html: rs109 },
        { id: 110, name: '합격증 그림 + 글 목록', 묶음: '목록형', usage: 1, source: `${SH}/0624fab02b3a/p1_s04.jpg`, 조사: [sv(34, 1204, 1)], html: rs110 },
        { id: 111, name: '월계 이름표 + 한마디 줄', 묶음: '목록형', usage: 2, source: `${SH}/0624fab02b3a/p1_s06.jpg`, 조사: [sv(35, 1206, 1), sv(48, 2584, 1)], html: rs111 },
        { id: 112, name: '검은 바탕 명단 흐름', 묶음: '넘김·흐름', usage: 1, source: `${SH}/7930cdb7f60b/p2_s12.jpg`, 조사: [sv(38, 1251, 1)], html: rs112 },
        { id: 113, name: '기간 강조 넘김 카드', 묶음: '넘김·흐름', usage: 1, source: `${SH}/229bfc782b0f/p1_s07.jpg`, 조사: [sv(41, 2067, 1)], html: rs113 },
        { id: 114, name: '동그라미 카드 4칸 + 강조', 묶음: '카드 격자', usage: 1, source: `${SH}/7dc33587ef13/p0_s07.jpg`, 조사: [sv(44, 2262, 1)], html: rs114 },
        { id: 115, name: '색 띠 한마디 + 명단 3단', 묶음: '목록형', usage: 1, source: `${SH}/a6eed17e6ed8/p1_s03.jpg`, 조사: [sv(47, 2579, 1)], html: rs115 },
        { id: 116, name: '왼쪽 글 + 색 네모 아이콘', 묶음: '색 바탕 강조', usage: 1, source: `${SH}/cfc8ef43a25a/p0_s04.jpg`, 조사: [sv(53, 4743, 1)], html: rs116 },
      ],
      css: CSS,
    },
  ],
  covered: [
    // 같은 모양 (이미 있는 합격실적 모양)
    { ...sv(0, 6636, 24), by: '합격실적#13' },
    { ...sv(1, 6400, 10), by: '합격실적#14' },
    { ...sv(2, 6254, 8), by: '합격실적#15' },
    { ...sv(3, 1594, 6), by: '합격실적#16' },
    { ...sv(4, 4902, 6), by: '합격실적#17' },
    { ...sv(5, 7246, 6), by: '합격실적#18' },
    { ...sv(6, 8800, 5), by: '합격실적#19' },
    { ...sv(7, 2469, 4), by: '합격실적#20' },
    { ...sv(9, 4894, 3), by: '합격실적#21' },
    { ...sv(10, 5932, 3), by: '합격실적#22' },
    { ...sv(12, 7398, 3), by: '합격실적#23' },
    { ...sv(13, 4736, 3), by: '합격실적#24' },
    { ...sv(16, 1619, 2), by: '합격실적#4' },
    { ...sv(20, 6078, 2), by: '합격실적#25' },
    { ...sv(21, 6226, 2), by: '합격실적#26' },
    { ...sv(29, 2484, 1), by: '합격실적#1' },
    { ...sv(52, 4654, 1), by: '합격실적#24' },
    // 제외 (다른 영역이거나 캡처가 가려짐)
    { ...sv(14, 2306, 2), by: '제외:다른 영역(푸터)' },
    { ...sv(15, 2457, 2), by: '제외:다른 영역(수강료 비교 팝업)' },
    { ...sv(17, 2764, 2), by: '제외:다른 영역(영상 후기)' },
    { ...sv(22, 1616, 1), by: '제외:다른 영역(교재 홍보)' },
    { ...sv(23, 2587, 1), by: '제외:팝업이 가림' },
    { ...sv(25, 1225, 1), by: '제외:다른 영역(홍보 배너)' },
    { ...sv(26, 2154, 1), by: '제외:다른 영역(할인 쿠폰)' },
    { ...sv(28, 2476, 1), by: '제외:다른 영역(강사소개)' },
    { ...sv(33, 736, 1), by: '제외:팝업이 가림' },
    { ...sv(36, 1208, 1), by: '제외:다른 영역(긴 홍보 상세 페이지)' },
    { ...sv(37, 1285, 1), by: '제외:다른 영역(교재 홍보)' },
    { ...sv(39, 1696, 1), by: '제외:팝업이 가림' },
    { ...sv(40, 2055, 1), by: '제외:팝업이 가림' },
    { ...sv(42, 2081, 1), by: '제외:다른 영역(수강 신청 상품)' },
    { ...sv(43, 2110, 1), by: '제외:다른 영역(영상 후기)' },
    { ...sv(45, 2449, 1), by: '제외:팝업이 가림' },
    { ...sv(46, 2561, 1), by: '제외:다른 영역(홍보 배너)' },
    { ...sv(49, 2663, 1), by: '제외:다른 영역(홍보 배너)' },
    { ...sv(50, 2680, 1), by: '제외:팝업이 가림' },
    { ...sv(51, 2757, 1), by: '제외:빈 캡처(탭만)' },
  ],
};
