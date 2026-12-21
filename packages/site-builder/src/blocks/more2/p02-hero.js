// T-104 2단계(한 학원 모양까지 전부) 묶음 (p02-hero). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-122): 조사 영역 '메인배너' 군집 76~134 (r=0.12, 59개, 모두 brands=1) → 메인배너 모양 201~231.
// 근거: analysis2/variants_r0.12.json, 캡처 경로는 design-assets 기준. 배치·비율만 참고하고 학원 사진·로고·문구는 쓰지 않는다.
// 사진은 학원 정보의 사진(샘플 사진)을 쓰고, 없으면 그 조각을 빼거나 색면으로 그린다.
//
// 군집 → 모양 (59 = 새 모양 32군집/31모양 + 같은 모양 9 + 제외 18)
//   76→201  78→202  81→203  82→204  79→205  84→206  86→207  87·89→208  88→209  91→210  92→211  127→212
//   93→213  96→214  97→215  99→216  100→217 101→218 102→219 103→220 104→221 105→222 107→223 109→224
//   115→225 118→226 120→227 126→228 130→229 131→230 132→231
//   같은 모양: 77→18  95→21  108→11  111→2  112→20  113→37  124→32  128→14  129→12
//   제외: 80·94(글 본문) 83·98·119(팝업) 85·110·121(합격실적) 90(강좌 상세 탭) 106·117·122·123·134(강사소개)
//         114(시간표) 116(지도) 125(빈 캡처) 133(공지 목록)
import { esc, safeUrl, isBlank } from '../../util.js';
import { 메인배너 } from '../sections.js';

const list = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (v == null ? '' : String(v));

function addInputs(def, more) {
  for (const [k, d] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = d;
}
addInputs(메인배너, {
  탭: { label: '위·아래 탭 글자 ["…"] (모양 215·224·228, 비우면 커리큘럼 제목)', type: 'list' },
  말풍선: { label: '오른쪽 말풍선 글 ["…"] (모양 230, 비우면 후기 글)', type: 'list' },
  마감글: { label: '맨 위 띠 알림 글 (모양 222, 비우면 첫 공지 제목)', type: 'text' },
});

// ───────── 공용 조각 ─────────
const M = 'shots/';
const photos = (v) => (Array.isArray(v) ? v : isBlank(v) ? [] : [v])
  .map((p) => (typeof p === 'string' ? p : p?.그림 ?? '')).filter((p) => !isBlank(p));
const pics = (c) => photos(c.props.사진);
const altOf = (c) => str(c.props.제목).replace(/\*/g, '');
const img = (src, alt, cls) => (isBlank(src) ? '' : `<img class="${cls}" src="${esc(safeUrl(src))}" alt="${esc(alt)}" loading="eager">`);
const bgStyle = (src) => (isBlank(src) ? '' : ` style="--q-img:url('${esc(safeUrl(src))}')"`);
/** 섹션 바탕에 사진을 깐다(없으면 q-noimg 로 색 바탕). */
const photoWrap = (c, inner, src, extra = '') => c.wrap(inner, ['q-photo', src ? '' : 'q-noimg', extra].filter(Boolean).join(' '), bgStyle(src));
const label = (s, cls = 'q-label') => (isBlank(s) ? '' : `<p class="${cls}">${esc(s)}</p>`);
const title = (c) => (isBlank(c.props.제목) ? '' : c.atom('제목', 1, { 글: c.props.제목 }));
const body = (c) => (isBlank(c.props.본문) ? '' : c.atom('본문', 1, { 글: c.props.본문 }));
const btn1 = (c) => (isBlank(c.props.버튼글자) ? '' : c.atom('버튼', 1, { 글자: c.props.버튼글자, 링크: c.props.버튼링크 || '#consult' }));
const btn2 = (c) => (isBlank(c.props.버튼2글자) ? '' : c.atom('버튼', 2, { 글자: c.props.버튼2글자, 링크: c.props.버튼2링크 || '#' }));
const btns = (c) => { const h = btn1(c) + btn2(c); return h ? `<div class="q-btns">${h}</div>` : ''; };
const copy = (c, cls = '', o = {}) => `<div class="hero-copy q-copy${cls ? ' ' + cls : ''}">${o.noLabel ? '' : label(c.props.라벨)}${title(c)}${o.noBody ? '' : body(c)}${o.mid ?? ''}${o.noBtn ? '' : btns(c)}</div>`;
const norm = (x) => (typeof x === 'string' ? { 제목: x } : x ?? {});
const courses = (c) => list(c.academy.커리큘럼).map(norm).filter((x) => !isBlank(x.제목));
const feats = (c) => list(c.academy.특징).map(norm).filter((x) => !isBlank(x.제목));
const stats = (c) => list(c.academy.실적).filter((x) => !isBlank(x?.숫자) && !isBlank(x?.제목));
const notices = (c) => list(c.academy.공지).map(norm).filter((x) => !isBlank(x.제목));
const chipsOf = (c) => {
  const own = list(c.props.칩).map((q) => (typeof q === 'string' ? { 글자: q } : q ?? {})).filter((q) => !isBlank(q.글자));
  return own.length ? own : list(c.academy.과목).filter((s) => !isBlank(s)).map((s) => ({ 글자: str(s) }));
};
const quickOf = (c) => {
  const own = list(c.props.바로가기).map((q) => (typeof q === 'string' ? { 글자: q } : q ?? {})).filter((q) => !isBlank(q.글자));
  return own.length ? own : courses(c).map((x) => ({ 글자: x.제목, 링크: '#curriculum' }));
};
const tabsOf = (c) => {
  const own = list(c.props.탭).map((t) => (typeof t === 'string' ? t : t?.글자 ?? '')).filter((t) => !isBlank(t));
  return own.length ? own : courses(c).map((x) => x.제목);
};
const firstVideo = (c) => { const v = list(c.academy.영상)[0]; return typeof v === 'string' ? v : v?.주소 ?? ''; };
const telLink = (c, cls, text) => (isBlank(c.academy.전화) ? '' : `<a class="${cls}" href="tel:${esc(str(c.academy.전화).replace(/[^0-9+]/g, ''))}">${text ?? esc(c.academy.전화)}</a>`);
const chipRow = (items, cls = 'q-chips') => (items.length ? `<ul class="${cls}">${items.map((q) => `<li>${q.링크 ? `<a href="${esc(safeUrl(q.링크))}">${esc(q.글자)}</a>` : esc(q.글자)}</li>`).join('')}</ul>` : '');
const statList = (items, cls = 'q-stats') => (items.length ? `<dl class="${cls}">${items.map((x) => `<div><dt>${esc(x.제목)}</dt><dd>${esc(x.숫자)}</dd></div>`).join('')}</dl>` : '');
const consultHref = (c) => esc(safeUrl(c.props.버튼링크 || '#consult'));
const pad2 = (n) => String(n).padStart(2, '0');
const play = (href, text = '영상 보기') => `<a class="q-play" href="${esc(safeUrl(href))}" target="_blank" rel="noopener"><span class="q-play-i" aria-hidden="true"></span><span>${esc(text)}</span></a>`;
/** 빠른 상담 입력 줄 (이름·연락처·동의 + 보내기). 실제 접수는 상담 영역(#consult)에서 한다. */
const quickForm = (c, cls = '') => `<form class="q-form${cls ? ' ' + cls : ''}" action="${consultHref(c)}" onsubmit="location.hash='consult';return false;">
<strong class="q-form-t">빠른 상담 신청${isBlank(c.academy.전화) ? '' : ` <span>☎ ${esc(c.academy.전화)}</span>`}</strong>
<label><span>이름</span><input type="text" name="이름" placeholder="이름" autocomplete="name"></label>
<label><span>연락처</span><input type="tel" name="연락처" placeholder="휴대폰 번호" autocomplete="tel"></label>
<label class="q-form-ok"><input type="checkbox" name="동의"> <span>개인정보 수집 동의</span></label>
<button type="submit">상담 신청 →</button></form>`;

// ───────── 201 (군집 76): 어두운 글 상자 + 가운데 사진 + 작은 홍보 칸 ─────────
const h201 = (c) => {
  const [p0, p1] = pics(c);
  const ns = notices(c).slice(0, 3).map((n) => `<li><span class="q201-tag">소식</span>${esc(n.제목)}</li>`).join('');
  const cs = courses(c)[0];
  const promo = cs ? `<aside class="q201-promo">${p1 ? img(p1, '', 'q201-pimg') : ''}<div class="q201-ptx"><p class="q201-pl">${esc(cs.대상 || '추천 과정')}</p><h3>${esc(cs.제목)}</h3><a href="#curriculum">과정 보기 ›</a></div></aside>` : '';
  return c.wrap(`<div class="q201-grid${p0 ? '' : ' no-img'}${promo ? '' : ' no-promo'}"><div class="q201-box dark">${copy(c, '', { mid: ns ? `<ul class="q201-ns">${ns}</ul>` : '' })}</div>${p0 ? `<figure class="q201-fig">${img(p0, altOf(c), 'q201-img')}</figure>` : ''}${promo}</div>`);
};

// ───────── 202 (군집 78): 밝게 흐린 사진 + 왼쪽 글 ─────────
const h202 = (c) => photoWrap(c, copy(c), pics(c)[0], 'q-light');

// ───────── 203 (군집 81): 아주 흐린 사진 + 가운데 작은 글 ─────────
const h203 = (c) => photoWrap(c, copy(c), pics(c)[0], 'q-light');

// ───────── 204 (군집 82): 낮은 사진 띠 + 아래 흰 알약 바로가기 ─────────
const h204 = (c) => {
  const qs = quickOf(c).slice(0, 4);
  const pill = qs.length ? `<nav class="q204-pill" aria-label="바로가기">${qs.map((q) => `<a href="${esc(safeUrl(q.링크 || '#'))}">${esc(q.글자)}</a>`).join('<span aria-hidden="true">/</span>')}</nav>` : '';
  return photoWrap(c, `${copy(c, 'q-ondark', { noBody: true })}${pill}`, pics(c)[0]);
};

// ───────── 205 (군집 79): 어두운 둥근 띠 + 과정 카드 줄 ─────────
const h205 = (c) => {
  const chips = chipsOf(c).slice(0, 5);
  const band = `<div class="q205-band dark">${chips.length ? chipRow(chips, 'q205-chips') : ''}<div class="q205-row"><div class="hero-copy q-copy">${label(c.props.라벨)}${title(c)}${body(c)}</div>${btns(c)}</div></div>`;
  const ps = pics(c);
  const cards = courses(c).slice(0, 4).map((x, i) => `<article class="q205-card">${ps.length ? img(ps[(i + 1) % ps.length], '', 'q205-img') : '<span class="q205-ph" aria-hidden="true"></span>'}<div class="q205-tx">${isBlank(x.대상) ? '' : `<p class="q205-tag">${esc(x.대상)}</p>`}<h3>${esc(x.제목)}</h3><div class="q205-acts"><a class="q205-more" href="#curriculum">과정 상세</a><a class="q205-go" href="${consultHref(c)}">상담 신청</a></div></div></article>`).join('');
  return c.wrap(`${band}${cards ? `<div class="q205-cards">${cards}</div>` : ''}`);
};

// ───────── 206 (군집 84): 어두운 사진(영상) 배경 + 가운데 제목 + 스크롤 표시 + 숫자 줄 ─────────
const h206 = (c) => {
  const st = stats(c).slice(0, 4).map((x) => `<li><b>${esc(x.숫자)}</b><span>${esc(x.제목)}</span></li>`).join('');
  const name = isBlank(c.academy.이름) ? '' : `<p class="q206-name">${esc(c.academy.이름)}</p>`;
  return photoWrap(c, `<div class="q206-stage">${copy(c, 'q-ondark')}${name}<span class="q206-mouse" aria-hidden="true"></span></div>${st ? `<ul class="q206-stats">${st}</ul>` : ''}`, pics(c)[0], 'dark');
};

// ───────── 207 (군집 86): 번호 과정 카드 + 아래 빠른 상담 줄 ─────────
const h207 = (c) => {
  const ps = pics(c);
  const cards = courses(c).slice(0, 4).map((x, i) => `<article class="q207-card"><div class="q207-pic">${ps.length ? img(ps[i % ps.length], '', 'q207-img') : ''}<span class="q207-no">${i + 1}</span></div><h3>${esc(x.제목)}</h3>${isBlank(x.글) ? '' : `<p>${esc(x.글)}</p>`}</article>`).join('');
  return c.wrap(`<div class="q207-head">${copy(c, '', { noBtn: true })}${btns(c)}</div>${cards ? `<div class="q207-cards">${cards}</div>` : ''}${quickForm(c, 'q-form-brand')}`);
};

// ───────── 208 (군집 87·89): 가운데 큰 카드 + 양옆 작은 카드 ─────────
const h208 = (c) => {
  const ps = pics(c);
  const items = courses(c).slice(0, 5);
  const mid = Math.floor((items.length - 1) / 2);
  const cards = items.map((x, i) => `<article class="q208-card${i === mid ? ' on' : ''}">${ps.length ? img(ps[i % ps.length], '', 'q208-img') : '<span class="q208-ph" aria-hidden="true"></span>'}<div class="q208-tx">${isBlank(x.대상) ? '' : `<p class="q208-tag">${esc(x.대상)}</p>`}<h3>${esc(x.제목)}</h3>${isBlank(x.글) ? '' : `<p>${esc(x.글)}</p>`}</div></article>`).join('');
  return c.wrap(`${copy(c, 'q208-copy')}${cards ? `<div class="q208-row" style="--q208-n:${items.length}">${cards}</div>` : ''}`);
};

// ───────── 209 (군집 88): 넓은 색 띠 + 오른쪽 사진 + 넘김 표시 ─────────
const h209 = (c) => {
  const src = pics(c)[0];
  return c.wrap(`<div class="q209-band${src ? '' : ' no-img'}">${copy(c, 'q-onbrand')}${src ? `<figure class="q209-fig">${img(src, altOf(c), 'q209-img')}</figure>` : ''}<span class="q209-pager" aria-hidden="true">‹ 01 / 03 ›</span></div>`);
};

// ───────── 210 (군집 91): 어두운 사진 + 강조 제목 + 오른쪽 아래 상담 카드 ─────────
const h210 = (c) => {
  const chips = chipsOf(c).slice(0, 5).map((q) => esc(q.글자)).join(' · ');
  const card = `<a class="q210-card" href="${consultHref(c)}"><small>상담 문의</small><b>상담 접수</b><span aria-hidden="true">→</span></a>`;
  return photoWrap(c, `${copy(c, 'q-ondark', { mid: chips ? `<p class="q210-sub">${chips}</p>` : '' })}${card}`, pics(c)[0], 'dark');
};

// ───────── 211 (군집 92): 어두운 사진 + 오른쪽 아래 숫자·상담 띠 ─────────
const h211 = (c) => {
  const st = stats(c).slice(0, 2).map((x) => `<div class="q211-st"><b>${esc(x.숫자)}</b><span>${esc(x.제목)}</span></div>`).join('');
  return photoWrap(c, `${copy(c, 'q-ondark')}<div class="q211-strip">${st}<a class="q211-go" href="${consultHref(c)}"><small>상담 문의</small>상담 접수 <span aria-hidden="true">→</span></a></div>`, pics(c)[0], 'dark');
};

// ───────── 212 (군집 127): 어두운 사진 + 글 아래 숫자 상자 + 아래 큰 버튼 ─────────
const h212 = (c) => {
  const p = c.props;
  const pill = isBlank(p.라벨) ? '' : `<p class="q212-pill">${esc(p.라벨)}</p>`;
  const st = statList(stats(c).slice(0, 4), 'q212-stats');
  const cta = isBlank(p.버튼글자) ? '' : `<a class="q212-cta" href="${consultHref(c)}">${esc(p.버튼글자)} <span aria-hidden="true">→</span></a>`;
  return photoWrap(c, `<div class="hero-copy q-copy q-ondark">${pill}${title(c)}${body(c)}${st}</div>${cta}`, pics(c)[0], 'dark');
};

// ───────── 213 (군집 93): 색 바탕 + 가운데 반투명 상자 + 고르기 칩 ─────────
const h213 = (c) => {
  const p = c.props;
  const chips = chipRow(chipsOf(c).slice(0, 6), 'q213-chips');
  const wide = isBlank(p.버튼글자) ? '' : `<a class="q213-wide" href="${consultHref(c)}">${esc(p.버튼글자)} →</a>`;
  const note = isBlank(p.주석) ? '' : `<p class="q213-note">${esc(p.주석)}</p>`;
  return c.wrap(`<div class="q213-box"><span class="q213-ic" aria-hidden="true">✦</span>${label(p.라벨)}${title(c)}${body(c)}${chips}${wide}${note}</div>`);
};

// ───────── 214 (군집 96): 어두운 띠 + 숫자 3칸 + 오른쪽 목록 ─────────
const h214 = (c) => {
  const st = statList(stats(c).slice(0, 3), 'q214-stats');
  const ns = notices(c).slice(0, 4).map((n) => `<li>${esc(n.제목)}</li>`).join('');
  const more = isBlank(c.props.버튼글자) ? '' : `<a class="q214-more" href="${consultHref(c)}">${esc(c.props.버튼글자)} →</a>`;
  return c.wrap(`<div class="q214-grid${ns ? '' : ' no-list'}"><div class="q214-main"><div class="q214-top">${title(c)}${more}</div>${st}</div>${ns ? `<ul class="q214-list">${ns}</ul>` : ''}</div>`, 'dark');
};

// ───────── 215 (군집 97): 검은 바탕 큰 문구 + 꺾쇠 + 아래 탭 줄 ─────────
const h215 = (c) => {
  const ts = tabsOf(c).slice(0, 4);
  const tabs = ts.length ? `<nav class="q215-tabs" aria-label="바로가기">${ts.map((t, i) => `<a href="#curriculum"${i === 0 ? ' class="on"' : ''}>${esc(t)}</a>`).join('')}</nav>` : '';
  const fs = feats(c).slice(0, 2).map((f) => `<p class="q215-eq"><span>${esc(f.제목)}</span>${isBlank(f.글) ? '' : `<i aria-hidden="true">=</i><b>${esc(f.글)}</b>`}</p>`).join('');
  return c.wrap(`<div class="hero-copy q-copy">${fs}${fs ? '<span class="q215-chev" aria-hidden="true"></span>' : ''}${title(c)}${body(c)}${btns(c)}</div>${tabs}`, 'dark');
};

// ───────── 216 (군집 99): 배너·공지·영상 타일 격자 + 아이콘 칸 ─────────
const h216 = (c) => {
  const ps = pics(c);
  const ns = notices(c).slice(0, 4).map((n) => `<li><span>${esc(n.제목)}</span>${isBlank(n.날짜) ? '' : `<time>${esc(n.날짜)}</time>`}</li>`).join('');
  const v = firstVideo(c);
  const vid = ps[1] || v ? `<div class="q216-tile q216-vid dark">${img(ps[1] ?? ps[0], '', 'q216-bg')}${v ? play(v) : ''}</div>` : '';
  const icons = feats(c).slice(0, 4).map((f) => `<a class="q216-ic" href="#about"><span aria-hidden="true">${esc(f.아이콘 || '◎')}</span><b>${esc(f.제목)}</b><small>GO ›</small></a>`).join('');
  const promo = courses(c)[0];
  return c.wrap(`<div class="q216-grid"><div class="q216-tile q216-main">${copy(c)}</div>${ns ? `<div class="q216-tile q216-ns"><p class="q216-h">공지사항</p><ul>${ns}</ul></div>` : ''}${vid}${promo ? `<a class="q216-tile q216-promo" href="#curriculum"><small>${esc(promo.대상 || '추천 과정')}</small><b>${esc(promo.제목)}</b></a>` : ''}${icons ? `<div class="q216-icons">${icons}</div>` : ''}</div>`);
};

// ───────── 217 (군집 100): 아주 큰 세로 제목 + 곡선 장식 + 두 색 꼬리표 ─────────
const h217 = (c) => {
  const p = c.props;
  const name = str(c.academy.이름);
  const tag = isBlank(name) && isBlank(p.라벨) ? '' : `<p class="q217-tag">${isBlank(name) ? '' : `<b>${esc(name)}</b>`}${isBlank(p.라벨) ? '' : `<span>${esc(p.라벨)}</span>`}</p>`;
  const deco = '<span class="q217-arc a1" aria-hidden="true"></span><span class="q217-arc a2" aria-hidden="true"></span><span class="q217-arc a3" aria-hidden="true"></span>';
  return c.wrap(`${deco}<div class="hero-copy q-copy">${title(c)}${btns(c)}${tag}${body(c)}</div>`);
};

// ───────── 218 (군집 101): 어두운 사진 + 오른쪽 유리 카드 3장 ─────────
const h218 = (c) => {
  const p = c.props;
  const pill = isBlank(p.라벨) ? '' : `<p class="q218-pill">${esc(p.라벨)}</p>`;
  const chips = chipsOf(c).slice(0, 5);
  const n = notices(c)[0];
  const st = stats(c).slice(0, 3);
  const cs = courses(c)[0];
  const cards = [
    n ? `<div class="q218-card"><span class="q218-new">NEW</span><b>${esc(n.제목)}</b>${isBlank(n.글) ? '' : `<small>${esc(n.글)}</small>`}</div>` : '',
    st.length ? `<div class="q218-card"><small>주요 결과</small><div class="q218-nums">${st.map((x) => `<span><b>${esc(x.숫자)}</b><i>${esc(x.제목)}</i></span>`).join('')}</div></div>` : '',
    cs ? `<a class="q218-card q218-go" href="#curriculum"><span class="q218-new">과정</span><b>${esc(cs.제목)}</b><small>과정 보기 →</small></a>` : '',
  ].join('');
  return photoWrap(c, `<div class="q218-grid${cards ? '' : ' solo'}"><div class="hero-copy q-copy q-ondark">${pill}${title(c)}${body(c)}${chipRow(chips, 'q218-dots')}${btns(c)}</div>${cards ? `<div class="q218-cards">${cards}</div>` : ''}</div>`, pics(c)[0], 'dark');
};

// ───────── 219 (군집 102): 아치 사진 줄 + 뒤 큰 흐린 글자 + 아래 상담 줄 ─────────
const h219 = (c) => {
  const ps = pics(c);
  const arches = ps.length ? `<div class="q219-row" aria-hidden="true">${Array.from({ length: 5 }, (_, i) => `<span class="q219-arch a${i}" style="background-image:url('${esc(safeUrl(ps[i % ps.length]))}')"></span>`).join('')}</div>` : '';
  const word = str(c.academy.이름);
  const t = isBlank(c.props.제목) ? '' : `<strong>${esc(altOf(c))}</strong>`;
  const b = isBlank(c.props.본문) ? '' : `<span>${esc(c.props.본문)}</span>`;
  return c.wrap(`<div class="q219-stage${arches ? '' : ' no-img'}">${isBlank(word) ? '' : `<span class="q219-word" aria-hidden="true">${esc(word)}</span>`}${arches}</div><div class="q219-bar"><span class="q219-logo" aria-hidden="true">${esc(word.slice(0, 1) || '★')}</span><p class="q219-tx">${t}${b}</p>${btns(c)}</div>`);
};

// ───────── 220 (군집 103): 포스터 카드 + 흰 알약 글 상자 + 오른쪽 목록 ─────────
const h220 = (c) => {
  const p = c.props;
  const pills = [p.버튼글자 ? `<a class="q220-pill" href="${consultHref(c)}">${esc(p.버튼글자)}</a>` : '', isBlank(c.academy.운영시간) ? '' : `<p class="q220-pill">${esc(c.academy.운영시간)}</p>`].join('');
  const ns = notices(c).slice(0, 6).map((n) => `<li>${esc(n.제목)}</li>`).join('');
  return c.wrap(`<div class="q220-grid${ns ? '' : ' solo'}"><div class="q220-poster dark"><div class="hero-copy q-copy">${label(p.라벨)}${title(c)}${body(c)}${pills ? `<div class="q220-pills">${pills}</div>` : ''}</div>${isBlank(c.academy.이름) ? '' : `<p class="q220-foot">${esc(c.academy.이름)}</p>`}</div>${ns ? `<ul class="q220-list">${ns}</ul>` : ''}</div>`);
};

// ───────── 221 (군집 104): 가운데 큰 제목 + 큰 버튼 2개 + 옆 꼬리표 + 아래 상담 입력 줄 ─────────
const h221 = (c) => {
  const tags = courses(c).slice(0, 5).map((x) => `<a href="#curriculum">${esc(x.제목)}</a>`).join('');
  return photoWrap(c, `<div class="q221-stage">${copy(c, 'q-ondark')}${tags ? `<nav class="q221-tags" aria-label="과정 바로가기">${tags}</nav>` : ''}</div>${quickForm(c, 'q-form-dark')}`, pics(c)[0], 'dark q-faint');
};

// ───────── 222 (군집 105): 위 알림 띠 + 가운데 아주 큰 글 + 숫자 카드 ─────────
const h222 = (c) => {
  const p = c.props;
  const note = isBlank(p.마감글) ? notices(c)[0]?.제목 ?? '' : p.마감글;
  const bar = isBlank(note) ? '' : `<div class="q222-bar"><b>${esc(note)}</b>${telLink(c, 'q222-tel', '지금 바로 상담 신청하기')}</div>`;
  const s = stats(c)[0];
  const card = s ? `<div class="q222-card"><b>${esc(s.숫자)}</b><span>${esc(s.제목)}</span></div>` : '';
  return c.wrap(`${bar}<div class="q222-main"><span class="q222-dot d1" aria-hidden="true"></span><span class="q222-dot d2" aria-hidden="true"></span>${copy(c, '', { mid: card })}</div>`);
};

// ───────── 223 (군집 107): 왼쪽 번호 목록 + 오른쪽 큰 사진 카드 ─────────
const h223 = (c) => {
  const items = courses(c).slice(0, 6);
  const ps = pics(c);
  const ol = items.length ? `<ol class="q223-list">${items.map((x, i) => `<li${i === 0 ? ' class="on"' : ''}><span>${pad2(i + 1)}</span>${esc(x.제목)}</li>`).join('')}</ol>` : '';
  const cards = ps.slice(0, 2).map((s, i) => `<figure class="q223-card"><figcaption>${pad2(i + 1)} ${esc(items[i]?.제목 ?? '')}</figcaption>${img(s, items[i]?.제목 ?? '', 'q223-img')}</figure>`).join('');
  return c.wrap(`<div class="q223-grid${cards ? '' : ' solo'}"><div class="hero-copy q-copy">${label(c.props.라벨)}${title(c)}${body(c)}${ol}${btns(c)}</div>${cards ? `<div class="q223-cards">${cards}<span class="q223-bar" aria-hidden="true"></span></div>` : ''}</div>`);
};

// ───────── 224 (군집 109): 탭 + 모집 안내 상자 + 아래 버튼 격자 ─────────
const h224 = (c) => {
  const a = c.academy;
  const ts = tabsOf(c).slice(0, 3);
  const tabs = ts.length ? `<nav class="q224-tabs" aria-label="과정">${ts.map((t, i) => `<a href="#curriculum"${i === 0 ? ' class="on"' : ''}>${esc(t)}</a>`).join('')}</nav>` : '';
  const cs = courses(c)[0];
  const rows = [['대상', cs?.대상], ['수업', a.운영시간], ['문의', a.전화], ['장소', a.주소]].filter(([, v]) => !isBlank(v))
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  const qs = quickOf(c).concat(chipsOf(c).map((q) => ({ 글자: q.글자, 링크: '#curriculum' }))).slice(0, 8);
  const grid = qs.length ? `<div class="q224-btns">${qs.map((q) => `<a href="${esc(safeUrl(q.링크 || '#'))}">${esc(q.글자)}</a>`).join('')}</div>` : '';
  return c.wrap(`${tabs}<div class="q224-box${rows ? '' : ' solo'}"><div class="q224-lead">${copy(c, '', { noBtn: true })}</div>${rows ? `<dl class="q224-info">${rows}</dl>` : ''}</div>${btns(c)}${grid}`);
};

// ───────── 225 (군집 115): 연한 색 카드 3장 (가운데 정렬, 아래 알약 버튼) ─────────
const h225 = (c) => {
  const p = c.props;
  const first = `<article class="q225-card k0"><div class="hero-copy q-copy">${label(p.라벨)}${title(c)}${body(c)}</div>${isBlank(p.버튼글자) ? '' : `<a class="q225-btn" href="${consultHref(c)}">${esc(p.버튼글자)} ›</a>`}</article>`;
  const more = courses(c).slice(0, 2).map((x, i) => `<article class="q225-card k${i + 1}">${isBlank(x.대상) ? '' : `<p class="q225-tag">${esc(x.대상)}</p>`}<h3>${esc(x.제목)}</h3>${isBlank(x.글) ? '' : `<p class="q225-d">${esc(x.글)}</p>`}<a class="q225-btn" href="#curriculum">자세히 보기 ›</a></article>`).join('');
  return c.wrap(`<div class="q225-row">${first}${more}</div>`);
};

// ───────── 226 (군집 118): 흐린 큰 제목 + 가운데 상징 + 둘레 특징 카드 ─────────
const h226 = (c) => {
  const items = [...feats(c), ...courses(c)].slice(0, 4);
  const s = stats(c)[0];
  const emblem = `<div class="q226-emb" aria-hidden="true"><span class="q226-lv">❦</span><b>${esc(s ? s.숫자 : str(c.academy.이름).slice(0, 4) || '1')}</b><small>${esc(s ? s.제목 : '')}</small></div>`;
  const card = (f) => `<article class="q226-card"><h3>${esc(f.제목)}</h3>${isBlank(f.글) ? '' : `<p>${esc(f.글)}</p>`}<span class="q226-ic" aria-hidden="true">${esc(f.아이콘 || '✓')}</span></article>`;
  const half = Math.ceil(items.length / 2);
  return c.wrap(`${copy(c, 'q226-copy')}<div class="q226-row">${items.slice(0, half).map(card).join('')}${emblem}${items.slice(half).map(card).join('')}</div>`);
};

// ───────── 227 (군집 120): 검은 바탕 + 숫자 상자 제목 줄 + 오른쪽 버튼 ─────────
const h227 = (c) => {
  const fs = feats(c).slice(0, 3);
  const lines = fs.length ? `<ol class="q227-lines">${fs.map((f, i) => `<li><span class="q227-no">${i + 1}</span>${esc(f.제목)}</li>`).join('')}</ol>` : '';
  const v = firstVideo(c);
  return c.wrap(`<div class="hero-copy q-copy">${label(c.props.라벨)}${title(c)}${lines}<div class="q227-foot">${body(c)}${btns(c)}</div></div>${v ? `<a class="q227-play" href="${esc(safeUrl(v))}" target="_blank" rel="noopener">▶ 재생</a>` : ''}`, 'dark');
};

// ───────── 228 (군집 126): 폴더 탭 + 글 + 큰 사진 카드 + 아래 소식 줄 ─────────
const h228 = (c) => {
  const ts = tabsOf(c).slice(0, 3);
  const tabs = ts.length ? `<nav class="q228-tabs" aria-label="과정">${ts.map((t, i) => `<a href="#curriculum" class="k${i}">${esc(t)}</a>`).join('')}</nav>` : '';
  const src = pics(c)[0];
  const cs = courses(c)[0];
  const card = src ? `<figure class="q228-card">${img(src, altOf(c), 'q228-img')}${cs ? `<figcaption><b>${esc(cs.제목)}</b>${isBlank(cs.글) ? '' : `<span>${esc(cs.글)}</span>`}</figcaption>` : ''}</figure>` : '';
  const n = notices(c)[0];
  const d = list(c.academy.자료).map(norm).find((x) => !isBlank(x.제목));
  const foot = n || d ? `<div class="q228-foot dark">${n ? `<p><b>공지사항</b>${esc(n.제목)}</p>` : ''}${d ? `<p><b>자료실</b>${esc(d.제목)}</p>` : ''}</div>` : '';
  return c.wrap(`${tabs}<div class="q228-grid${card ? '' : ' solo'}">${copy(c, '', { mid: chipRow(chipsOf(c).slice(0, 5), 'q-chips q228-chips') })}${card}</div>${foot}`);
};

// ───────── 229 (군집 130): 어두운 사진 + 아래 두 색 칸(모집 안내 · 오시는 길) ─────────
const h229 = (c) => {
  const n = notices(c)[0];
  const a = c.academy;
  const left = `<a class="q229-cell k0" href="#notice"><b>모집 안내</b><span>${esc(n?.제목 ?? '모집 일정은 상담으로 안내해 드려요')}</span></a>`;
  const right = isBlank(a.주소) ? '' : `<a class="q229-cell k1" href="#map"><b>오시는 길</b><span>${esc(a.주소)}</span><i aria-hidden="true">⌖</i></a>`;
  return photoWrap(c, `${copy(c, 'q-ondark')}<div class="q229-cells${right ? '' : ' solo'}">${left}${right}</div>`, pics(c)[0], 'dark');
};

// ───────── 230 (군집 131): 질문형 큰 제목 + 오른쪽 말풍선 ─────────
const h230 = (c) => {
  const own = list(c.props.말풍선).map((s) => (typeof s === 'string' ? s : s?.글 ?? '')).filter((s) => !isBlank(s));
  const msgs = (own.length ? own : list(c.academy.후기).map((r) => str(r?.글)).filter((s) => !isBlank(s))).slice(0, 4);
  const bubbles = msgs.length ? `<ul class="q230-bubbles">${msgs.map((m, i) => `<li class="b${i % 2}">${esc(m)}</li>`).join('')}</ul>` : '';
  return photoWrap(c, `<div class="q230-grid${bubbles ? '' : ' solo'}">${copy(c, 'q-ondark')}${bubbles}</div>`, pics(c)[0], 'dark');
};

// ───────── 231 (군집 132): 과정 타일 격자 + 큰 영상 칸 ─────────
const h231 = (c) => {
  const ps = pics(c);
  const tiles = courses(c).slice(0, 4).map((x, i) => `<article class="q231-tile dark">${ps.length ? img(ps[i % ps.length], '', 'q231-bg') : ''}<div class="q231-tx">${isBlank(x.대상) ? '' : `<p class="q231-tag">${esc(x.대상)}</p>`}<h3>${esc(x.제목)}</h3>${isBlank(x.글) ? '' : `<p>· ${esc(x.글)}</p>`}<a href="#curriculum">자세히 보기</a></div></article>`).join('');
  const v = firstVideo(c);
  const vid = v && ps.length ? `<div class="q231-tile q231-vid dark">${img(ps[ps.length - 1], '', 'q231-bg')}${play(v)}</div>` : '';
  return c.wrap(`<div class="q231-grid"><div class="q231-tile q231-main">${copy(c)}</div>${tiles}${vid}</div>`);
};

// ───────── CSS (색·글꼴·모서리는 변수만) ─────────
const S = (ids, rule) => ids.map((i) => `.sec-hero.v${i}${rule}`).join(', ');
const PHOTO = [202, 203, 204, 206, 210, 211, 212, 218, 221, 229, 230];
const CSS = `/* P02 공용 */
${S([...PHOTO, 201, 205, 207, 208, 209, 213, 214, 215, 216, 217, 219, 220, 222, 223, 224, 225, 226, 227, 228, 231], ' .q-copy')} { min-width: 0; overflow-wrap: anywhere; }
${S([...PHOTO, 201, 205, 207, 208, 209, 213, 214, 215, 216, 217, 219, 220, 222, 223, 224, 225, 226, 227, 228, 231], ' .q-label')} { margin: 0 0 12px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); color: var(--brand-text); }
${S([...PHOTO, 201, 205, 207, 208, 209, 213, 214, 215, 216, 217, 219, 220, 222, 223, 224, 225, 226, 227, 228, 231], ' .q-btns')} { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 24px; }
${S(PHOTO, '')} { position: relative; overflow: hidden; isolation: isolate; background-image: var(--q-img, none); background-size: cover; background-position: center; }
${S(PHOTO, '::before')} { content: ''; position: absolute; inset: 0; z-index: -1; background: color-mix(in srgb, var(--dark-bg) 62%, transparent); }
${S(PHOTO, '.q-noimg::before')} { background: linear-gradient(135deg, var(--dark-bg), color-mix(in srgb, var(--brand) 45%, var(--dark-bg))); }
.sec-hero.q-light::before { background: color-mix(in srgb, var(--surface) 78%, transparent); }
.sec-hero.q-light.q-noimg::before { background: linear-gradient(135deg, var(--brand-soft), var(--surface)); }
.sec-hero .q-ondark { color: var(--dark-text); }
.sec-hero .q-ondark .a-title, .sec-hero .q-ondark .a-text { color: var(--dark-text); }
.sec-hero .q-ondark .q-label { color: var(--dark-accent); }
.sec-hero .q-ondark .a-btn.fill { background: var(--dark-btn); color: var(--dark-btn-text); border-color: var(--dark-btn); }
.sec-hero .q-ondark .a-btn.line { color: var(--dark-text); border-color: color-mix(in srgb, var(--dark-text) 60%, transparent); }
.sec-hero .q-onbrand, .sec-hero .q-onbrand .a-title, .sec-hero .q-onbrand .a-text, .sec-hero .q-onbrand .q-label { color: var(--brand-contrast); }
.sec-hero .q-onbrand .a-btn.fill { background: var(--brand-contrast); color: var(--brand); border-color: var(--brand-contrast); }
.sec-hero .q-onbrand .a-btn.line { color: var(--brand-contrast); border-color: var(--brand-contrast); }
.sec-hero .q-chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 16px 0 0; padding: 0; list-style: none; }
.sec-hero .q-chips li { padding: 4px 12px; border: 1px solid var(--line); border-radius: 99px; font-size: .85rem; }
.sec-hero .q-play { display: inline-flex; align-items: center; gap: 10px; color: var(--dark-text); text-decoration: none; font-weight: 600; }
.sec-hero .q-play-i { position: relative; flex: none; width: 52px; height: 52px; border-radius: 50%; background: color-mix(in srgb, var(--dark-bg) 55%, transparent); border: 1.5px solid var(--dark-text); }
.sec-hero .q-play-i::after { content: ''; position: absolute; left: 20px; top: 16px; border-style: solid; border-width: 10px 0 10px 16px; border-color: transparent transparent transparent var(--dark-text); }
/* 빠른 상담 입력 줄 */
.sec-hero .q-form { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; margin-top: 32px; padding: 16px 20px; border-radius: var(--radius); }
.sec-hero .q-form-t { flex: 1 1 100%; font-size: 1rem; }
.sec-hero .q-form-t span { font-weight: 500; opacity: .85; margin-left: 6px; }
.sec-hero .q-form label { display: flex; align-items: center; gap: 6px; font-size: .85rem; }
.sec-hero .q-form label > span:first-child:not(:only-child) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
.sec-hero .q-form input[type=text], .sec-hero .q-form input[type=tel] { width: 180px; max-width: 100%; height: 40px; padding: 0 12px; border: 1px solid var(--line); border-radius: calc(var(--radius) / 2); background: var(--surface); color: var(--text); font: inherit; }
.sec-hero .q-form button { margin-left: auto; height: 44px; padding: 0 22px; border: 0; border-radius: calc(var(--radius) / 2); background: var(--brand); color: var(--brand-contrast); font: inherit; font-weight: 700; cursor: pointer; }
.sec-hero .q-form-brand { background: var(--brand); color: var(--brand-contrast); }
.sec-hero .q-form-brand button { background: var(--brand-contrast); color: var(--brand); }
.sec-hero .q-form-dark { position: relative; background: color-mix(in srgb, var(--dark-bg) 85%, transparent); color: var(--dark-text); border: 1px solid color-mix(in srgb, var(--dark-text) 20%, transparent); }
.sec-hero .q-form-dark button { background: var(--dark-btn); color: var(--dark-btn-text); }

/* 201 */
.sec-hero.v201 .q201-grid { display: grid; grid-template-columns: 1fr 1.25fr .8fr; min-height: 340px; border-radius: var(--radius); overflow: hidden; }
.sec-hero.v201 .q201-grid.no-img { grid-template-columns: 1.4fr .8fr; }
.sec-hero.v201 .q201-grid.no-promo { grid-template-columns: 1fr 1.25fr; }
.sec-hero.v201 .q201-grid.no-img.no-promo { grid-template-columns: 1fr; }
.sec-hero.v201 .q201-box { padding: 32px 28px; background: var(--dark-bg); }
/* 영역 안쪽 어두운 상자: 영역 전체가 다크가 아니어도 그 상자 안에서만 어두운 판 색을 쓴다 */
.sec-hero :is(.q201-box, .q205-band, .q216-tile, .q228-foot, .q231-tile, .q220-poster).dark { color: var(--dark-text); --text: var(--dark-text); --muted: var(--dark-muted); --line: rgba(255,255,255,.14); --surface: var(--dark-surface); --brand: var(--dark-ink); --brand-contrast: var(--dark-ink-contrast); --brand-text: var(--dark-ink); --accent: var(--dark-accent); --accent-text: var(--dark-accent); }
.sec-hero :is(.q201-box, .q205-band, .q216-tile, .q228-foot, .q231-tile, .q220-poster).dark :is(.a-title, .a-text, h3) { color: inherit; }
.sec-hero :is(.q201-box, .q205-band, .q216-tile, .q228-foot, .q231-tile, .q220-poster).dark .a-btn.fill { background: var(--dark-btn); color: var(--dark-btn-text); border-color: var(--dark-btn); }
.sec-hero.v201 .q201-box .a-title { font-size: clamp(26px, 2.6vw, 34px); }
.sec-hero.v201 .q201-box .a-text { font-size: .95rem; }
.sec-hero.v201 .q201-ns { margin: 18px 0 0; padding: 14px 0 0; list-style: none; border-top: 1px solid var(--line); display: grid; gap: 8px; font-size: .9rem; }
.sec-hero.v201 .q201-ns li { display: flex; gap: 8px; align-items: baseline; min-width: 0; }
.sec-hero.v201 .q201-tag { flex: none; padding: 1px 6px; font-size: .72rem; border: 1px solid var(--line); border-radius: 4px; }
.sec-hero.v201 .q201-fig { margin: 0; min-height: 260px; }
.sec-hero.v201 .q201-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sec-hero.v201 .q201-promo { display: flex; flex-direction: column; background: var(--brand); color: var(--brand-contrast); }
.sec-hero.v201 .q201-pimg { width: 100%; height: 150px; object-fit: cover; display: block; }
.sec-hero.v201 .q201-ptx { padding: 20px; margin-top: auto; }
.sec-hero.v201 .q201-ptx h3 { margin: 4px 0 12px; font-size: 1.35rem; color: inherit; }
.sec-hero.v201 .q201-pl { margin: 0; font-size: .8rem; opacity: .85; }
.sec-hero.v201 .q201-ptx a { display: inline-block; padding: 6px 14px; border-radius: 99px; background: var(--brand-contrast); color: var(--brand); font-size: .85rem; font-weight: 700; text-decoration: none; }
/* 202·203 */
.sec-hero.v202 { min-height: 420px; display: flex; align-items: center; }
.sec-hero.v202 .sec-inner { width: 100%; }
.sec-hero.v202 .q-copy { max-width: 560px; }
.sec-hero.v202 .q-label { font-size: clamp(24px, 2.6vw, 36px); font-weight: 300; letter-spacing: 0; color: var(--text); margin-bottom: 4px; }
.sec-hero.v203 { min-height: 440px; display: flex; align-items: flex-start; padding-top: 72px; }
.sec-hero.v203 .sec-inner { width: 100%; }
.sec-hero.v203 .q-copy { text-align: center; max-width: 640px; margin: 0 auto; opacity: .9; }
.sec-hero.v203 .a-title { font-size: clamp(22px, 2.2vw, 30px); color: var(--muted); }
.sec-hero.v203 .a-text { margin-left: auto; margin-right: auto; font-size: .95rem; color: var(--muted); }
.sec-hero.v203 .q-btns { justify-content: center; }
/* 204 */
.sec-hero.v204 { min-height: 300px; display: flex; align-items: flex-end; padding-bottom: 32px; }
.sec-hero.v204 .sec-inner { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 20px; }
.sec-hero.v204 .q-copy { text-align: center; }
.sec-hero.v204 .q-btns { justify-content: center; margin-top: 12px; }
.sec-hero.v204 .q204-pill { display: inline-flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px 10px; max-width: 100%; padding: 10px 22px; background: var(--surface); color: var(--text); border-radius: 6px; font-weight: 700; font-size: .95rem; box-shadow: 0 6px 18px rgba(0,0,0,.18); }
.sec-hero.v204 .q204-pill a { color: inherit; text-decoration: none; }
.sec-hero.v204 .q204-pill a:hover { color: var(--brand-text); }
.sec-hero.v204 .q204-pill span { color: var(--muted); }
/* 205 */
.sec-hero.v205 .q205-band { padding: 24px 32px; border-radius: calc(var(--radius) * 1.5); background: var(--dark-bg); }
.sec-hero.v205 .q205-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 14px; padding: 0; list-style: none; }
.sec-hero.v205 .q205-chips li { padding: 2px 12px; border-radius: 99px; font-size: .78rem; border: 1px solid color-mix(in srgb, var(--dark-text) 40%, transparent); }
.sec-hero.v205 .q205-chips li:first-child { background: var(--accent); border-color: var(--accent); color: #ffffff; }
.sec-hero.v205 .q205-row { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; }
.sec-hero.v205 .q205-row .a-title { font-size: clamp(22px, 2.2vw, 30px); margin-bottom: 8px; }
.sec-hero.v205 .q205-row .a-text { margin: 0; font-size: .9rem; color: var(--dark-muted); }
.sec-hero.v205 .q205-row .q-btns { margin: 0; flex: none; }
.sec-hero.v205 .q205-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-top: 32px; }
.sec-hero.v205 .q205-card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; display: flex; flex-direction: column; }
.sec-hero.v205 .q205-img, .sec-hero.v205 .q205-ph { display: block; width: 100%; height: 130px; object-fit: cover; background: var(--brand-soft); }
.sec-hero.v205 .q205-tx { padding: 14px 16px 16px; display: flex; flex-direction: column; flex: 1; }
.sec-hero.v205 .q205-tag { margin: 0; font-size: .78rem; color: var(--brand-text); font-weight: 700; }
.sec-hero.v205 .q205-card h3 { margin: 4px 0 14px; font-size: 1.05rem; }
.sec-hero.v205 .q205-acts { margin-top: auto; display: grid; gap: 6px; }
.sec-hero.v205 .q205-acts a { display: block; padding: 8px; text-align: center; border-radius: calc(var(--radius) / 2); font-size: .85rem; font-weight: 700; text-decoration: none; }
.sec-hero.v205 .q205-more { border: 1px solid var(--line); color: var(--text); }
.sec-hero.v205 .q205-go { background: var(--brand); color: var(--brand-contrast); }
/* 206 */
.sec-hero.v206 { padding-bottom: 0; }
.sec-hero.v206 .q206-stage { min-height: 440px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
.sec-hero.v206 .q-btns { justify-content: center; }
.sec-hero.v206 .a-text { margin-left: auto; margin-right: auto; }
.sec-hero.v206 .q206-name { margin: 40px 0 8px; font-weight: 700; color: var(--dark-text); }
.sec-hero.v206 .q206-mouse { width: 18px; height: 28px; border: 2px solid var(--dark-text); border-radius: 10px; position: relative; }
.sec-hero.v206 .q206-mouse::after { content: ''; position: absolute; left: 50%; top: 5px; width: 2px; height: 6px; margin-left: -1px; background: var(--dark-text); }
.sec-hero.v206 .q206-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 24px; margin: 48px 0 0; padding: 40px 0 56px; list-style: none; border-top: 1px solid color-mix(in srgb, var(--dark-text) 18%, transparent); text-align: center; }
.sec-hero.v206 .q206-stats b { display: block; font-size: clamp(28px, 3vw, 40px); color: var(--dark-text); padding-bottom: 12px; margin-bottom: 12px; border-bottom: 1px solid color-mix(in srgb, var(--dark-text) 40%, transparent); width: fit-content; margin-left: auto; margin-right: auto; }
.sec-hero.v206 .q206-stats span { color: var(--dark-muted); font-size: .9rem; }
/* 207 */
.sec-hero.v207 .q207-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; }
.sec-hero.v207 .q207-head .q-btns { margin: 0 0 1em; }
.sec-hero.v207 .q207-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-top: 12px; }
.sec-hero.v207 .q207-card { border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; background: var(--surface); }
.sec-hero.v207 .q207-pic { position: relative; height: 150px; background: var(--brand-soft); }
.sec-hero.v207 .q207-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sec-hero.v207 .q207-no { position: absolute; left: 12px; bottom: -14px; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); font-weight: 800; }
.sec-hero.v207 .q207-card h3 { margin: 22px 16px 6px; font-size: 1.05rem; }
.sec-hero.v207 .q207-card p { margin: 0 16px 16px; color: var(--muted); font-size: .88rem; }
/* 208 */
.sec-hero.v208 .q208-copy { text-align: center; max-width: 760px; margin: 0 auto; }
.sec-hero.v208 .q208-copy .a-text { margin-left: auto; margin-right: auto; }
.sec-hero.v208 .q-btns { justify-content: center; }
.sec-hero.v208 .q208-row { display: flex; justify-content: center; align-items: center; gap: 14px; margin-top: 36px; }
.sec-hero.v208 .q208-card { flex: 0 1 200px; min-width: 0; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; opacity: .9; }
.sec-hero.v208 .q208-card.on { flex-basis: 280px; opacity: 1; box-shadow: 0 14px 34px rgba(0,0,0,.16); }
.sec-hero.v208 .q208-img, .sec-hero.v208 .q208-ph { display: block; width: 100%; height: 120px; object-fit: cover; background: var(--brand-soft); }
.sec-hero.v208 .on .q208-img, .sec-hero.v208 .on .q208-ph { height: 170px; }
.sec-hero.v208 .q208-tx { padding: 14px 16px 18px; }
.sec-hero.v208 .q208-tag { margin: 0; font-size: .78rem; color: var(--brand-text); font-weight: 700; }
.sec-hero.v208 .q208-card h3 { margin: 4px 0 6px; font-size: 1rem; }
.sec-hero.v208 .q208-card p { margin: 0; color: var(--muted); font-size: .85rem; }
/* 209 */
.sec-hero.v209 .q209-band { position: relative; display: grid; grid-template-columns: 1fr auto; align-items: end; min-height: 300px; padding: 0 48px; border-radius: var(--radius); overflow: hidden; background: linear-gradient(110deg, var(--brand), color-mix(in srgb, var(--brand) 60%, var(--accent))); }
.sec-hero.v209 .q209-band.no-img { grid-template-columns: 1fr; }
.sec-hero.v209 .q-copy { align-self: center; padding: 40px 0; }
.sec-hero.v209 .q209-fig { margin: 0; align-self: stretch; display: flex; align-items: flex-end; }
.sec-hero.v209 .q209-img { display: block; width: min(420px, 38vw); height: 280px; object-fit: cover; border-radius: var(--radius) var(--radius) 0 0; }
.sec-hero.v209 .q209-pager { position: absolute; right: 20px; bottom: 16px; padding: 4px 14px; border-radius: 99px; background: var(--surface); color: var(--text); font-size: .8rem; font-weight: 700; }
/* 210·211·212: 어두운 사진 */
${S([210, 211, 212], '')} { min-height: 480px; display: flex; align-items: center; }
${S([210, 211, 212], ' .sec-inner')} { width: 100%; position: relative; }
${S([210, 211], ' .q-copy')} { max-width: 600px; padding-bottom: 40px; }
.sec-hero.v210 .a-title em, .sec-hero.v212 .a-title em, .sec-hero.v218 .a-title em, .sec-hero.v221 .a-title em { color: var(--dark-accent); }
.sec-hero.v210 .q210-sub { margin: 0; color: var(--dark-text); font-weight: 700; font-size: .95rem; }
.sec-hero.v210 .q210-card { position: absolute; right: 0; bottom: 0; display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 2px 24px; padding: 14px 20px; min-width: 220px; border-radius: var(--radius); background: var(--dark-text); color: var(--dark-bg); text-decoration: none; }
.sec-hero.v210 .q210-card small { grid-column: 1; font-size: .72rem; opacity: .8; }
.sec-hero.v210 .q210-card b { grid-column: 1; }
.sec-hero.v210 .q210-card span { grid-column: 2; grid-row: 1 / 3; font-size: 1.3rem; }
.sec-hero.v211 .q211-strip { position: absolute; right: 0; bottom: 0; display: flex; align-items: stretch; border-radius: var(--radius); overflow: hidden; background: color-mix(in srgb, var(--dark-bg) 88%, transparent); }
.sec-hero.v211 .q211-st { padding: 14px 22px; border-right: 1px solid color-mix(in srgb, var(--dark-text) 15%, transparent); }
.sec-hero.v211 .q211-st b { display: block; font-size: 1.5rem; color: var(--dark-accent); }
.sec-hero.v211 .q211-st span { font-size: .75rem; color: var(--dark-muted); }
.sec-hero.v211 .q211-go { display: flex; flex-direction: column; justify-content: center; gap: 2px; min-width: 160px; padding: 14px 20px; margin: 8px; border-radius: calc(var(--radius) / 2); background: var(--dark-text); color: var(--dark-bg); font-weight: 700; text-decoration: none; }
.sec-hero.v211 .q211-go small { font-size: .7rem; font-weight: 500; }
.sec-hero.v212 .q-copy { max-width: 680px; }
.sec-hero.v212 .q212-pill { display: inline-block; margin: 0 0 16px; padding: 4px 14px; border: 1px solid color-mix(in srgb, var(--dark-text) 60%, transparent); border-radius: 99px; font-size: .82rem; }
.sec-hero.v212 .q212-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); margin: 28px 0 0; padding: 18px 8px; border: 1px solid color-mix(in srgb, var(--dark-text) 25%, transparent); border-radius: var(--radius); background: color-mix(in srgb, var(--dark-bg) 50%, transparent); max-width: 560px; }
.sec-hero.v212 .q212-stats div { text-align: center; }
.sec-hero.v212 .q212-stats dt { font-size: .75rem; color: var(--dark-muted); }
.sec-hero.v212 .q212-stats dd { margin: 4px 0 0; font-size: 1.6rem; font-weight: 800; color: var(--dark-text); }
.sec-hero.v212 .q212-cta { display: inline-block; margin-top: 20px; padding: 12px 28px; border-radius: calc(var(--radius) / 2); background: var(--dark-text); color: var(--dark-bg); font-weight: 800; text-decoration: none; white-space: nowrap; }

/* 213 */
.sec-hero.v213 { background: linear-gradient(160deg, color-mix(in srgb, var(--brand) 75%, var(--surface)), var(--brand)); }
.sec-hero.v213 .q213-box { max-width: 620px; margin: 0 auto; padding: 36px 32px; text-align: center; border-radius: calc(var(--radius) * 1.5); background: color-mix(in srgb, var(--dark-bg) 22%, transparent); border: 1px solid color-mix(in srgb, var(--brand-contrast) 25%, transparent); color: var(--brand-contrast); }
.sec-hero.v213 .a-title { font-size: clamp(24px, 2.4vw, 32px); color: var(--brand-contrast); }
.sec-hero.v213 .a-text { color: var(--brand-contrast); opacity: .9; font-size: .92rem; margin-left: auto; margin-right: auto; }
.sec-hero.v213 .q-label { color: var(--brand-contrast); }
.sec-hero.v213 .q213-ic { display: inline-grid; place-items: center; width: 44px; height: 44px; margin-bottom: 12px; border-radius: 50%; background: var(--accent); color: var(--dark-bg); font-size: 1.2rem; }
.sec-hero.v213 .q213-chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 8px 0 0; padding: 0; list-style: none; }
.sec-hero.v213 .q213-chips li { padding: 4px 12px; border-radius: 99px; font-size: .8rem; background: color-mix(in srgb, var(--brand-contrast) 14%, transparent); border: 1px solid color-mix(in srgb, var(--brand-contrast) 30%, transparent); }
.sec-hero.v213 .q213-chips a { color: inherit; text-decoration: none; }
.sec-hero.v213 .q213-wide { display: block; max-width: 280px; margin: 24px auto 0; padding: 12px; border: 1.5px solid var(--brand-contrast); border-radius: calc(var(--radius) / 2); color: var(--brand-contrast); font-weight: 700; text-decoration: none; }
.sec-hero.v213 .q213-note { margin: 12px 0 0; font-size: .75rem; opacity: .8; }
/* 214 */
.sec-hero.v214 { padding-top: 40px; padding-bottom: 40px; }
.sec-hero.v214 .q214-grid { display: grid; grid-template-columns: 1fr minmax(220px, 300px); gap: 32px; align-items: center; }
.sec-hero.v214 .q214-grid.no-list { grid-template-columns: 1fr; }
.sec-hero.v214 .q214-top { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: center; gap: 8px 20px; text-align: center; }
.sec-hero.v214 .q214-top .a-title { font-size: clamp(20px, 2vw, 26px); margin: 0; }
.sec-hero.v214 .q214-more { font-size: .82rem; color: color-mix(in srgb, var(--dark-accent) 50%, var(--dark-text)); text-decoration: underline; }
.sec-hero.v214 .q214-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); margin: 24px 0 0; }
.sec-hero.v214 .q214-stats div { text-align: center; padding: 0 12px; border-left: 1px solid var(--line); }
.sec-hero.v214 .q214-stats div:first-child { border-left: 0; }
.sec-hero.v214 .q214-stats dt { font-size: .8rem; color: var(--muted); }
.sec-hero.v214 .q214-stats dd { margin: 4px 0 0; font-size: 1.6rem; font-weight: 800; }
.sec-hero.v214 .q214-list { margin: 0; padding: 0 0 0 20px; list-style: none; border-left: 1px solid var(--line); display: grid; gap: 6px; font-size: .88rem; color: var(--muted); }
.sec-hero.v214 .q214-list li::before { content: '· '; color: var(--accent); }
/* 215 */
.sec-hero.v215 { background: var(--dark-bg); padding-bottom: 0; }
.sec-hero.v215 .q-copy { text-align: center; padding-bottom: 56px; }
.sec-hero.v215 .a-text { margin-left: auto; margin-right: auto; }
.sec-hero.v215 .q-btns { justify-content: center; }
.sec-hero.v215 .q215-eq { display: flex; justify-content: center; align-items: center; gap: 12px; margin: 0 0 8px; font-size: clamp(18px, 2vw, 26px); font-weight: 700; color: var(--muted); }
.sec-hero.v215 .q215-eq i { font-style: normal; display: inline-grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: var(--accent); color: var(--dark-bg); font-size: .9rem; }
.sec-hero.v215 .q215-eq b { color: var(--dark-text); font-style: italic; }
.sec-hero.v215 .q215-chev { display: block; width: 26px; height: 26px; margin: 14px auto 18px; border-right: 4px solid var(--accent); border-bottom: 4px solid var(--accent); transform: rotate(45deg); }
.sec-hero.v215 .a-title { font-size: clamp(36px, 5vw, 68px); font-style: italic; }
.sec-hero.v215 .q215-tabs { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; border-top: 1px solid var(--line); }
.sec-hero.v215 .q215-tabs a { padding: 20px 12px; text-align: center; color: var(--muted); font-weight: 700; font-size: 1.05rem; text-decoration: none; border-bottom: 4px solid transparent; }
.sec-hero.v215 .q215-tabs a.on { color: var(--dark-text); border-bottom-color: var(--accent); }
/* 216 */
.sec-hero.v216 .q216-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.sec-hero.v216 .q216-tile { min-height: 180px; border: 1px solid var(--line); border-radius: calc(var(--radius) / 2); padding: 20px; background: var(--surface); overflow: hidden; }
.sec-hero.v216 .q216-main { border: 3px double var(--brand); }
.sec-hero.v216 .q216-main .a-title { font-size: clamp(22px, 2vw, 28px); }
.sec-hero.v216 .q216-main .a-text { font-size: .88rem; }
.sec-hero.v216 .q216-h { display: inline-block; margin: 0 0 10px; padding: 3px 12px; background: var(--brand); color: var(--brand-contrast); border-radius: 4px; font-size: .8rem; font-weight: 700; }
.sec-hero.v216 .q216-ns ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 8px; font-size: .85rem; }
.sec-hero.v216 .q216-ns li { display: flex; justify-content: space-between; gap: 10px; }
.sec-hero.v216 .q216-ns li span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-hero.v216 .q216-ns time { flex: none; color: var(--muted); font-size: .78rem; }
.sec-hero.v216 .q216-vid { position: relative; display: grid; place-items: center; padding: 0; background: var(--dark-bg); }
.sec-hero.v216 .q216-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: .55; }
.sec-hero.v216 .q216-vid .q-play { position: relative; }
.sec-hero.v216 .q216-promo { display: flex; flex-direction: column; justify-content: center; gap: 6px; min-height: 110px; background: var(--brand-soft); color: var(--text); text-decoration: none; }
.sec-hero.v216 .q216-promo small { color: var(--brand-text); font-weight: 700; }
.sec-hero.v216 .q216-promo b { font-size: 1.25rem; }
.sec-hero.v216 .q216-icons { grid-column: span 2; display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 0; border-radius: calc(var(--radius) / 2); overflow: hidden; background: var(--muted); }
.sec-hero.v216 .q216-ic { display: flex; flex-direction: column; justify-content: center; gap: 4px; padding: 14px 16px; color: var(--surface); text-decoration: none; border-left: 1px solid color-mix(in srgb, var(--surface) 25%, transparent); }
.sec-hero.v216 .q216-ic:first-child { border-left: 0; }
.sec-hero.v216 .q216-ic span { font-size: 1.5rem; }
.sec-hero.v216 .q216-ic small { align-self: flex-end; font-size: .7rem; padding: 1px 6px; background: var(--surface); color: var(--text); border-radius: 3px; }
/* 217 */
.sec-hero.v217 { position: relative; overflow: hidden; padding-top: 72px; padding-bottom: 72px; }
.sec-hero.v217 .q-copy { position: relative; z-index: 1; text-align: center; }
.sec-hero.v217 .a-title { max-width: 6.2em; margin: 0 auto .5em; font-size: clamp(44px, 6.4vw, 92px); line-height: 1.08; word-break: keep-all; }
.sec-hero.v217 .a-text { margin: 14px auto 0; color: var(--muted); }
.sec-hero.v217 .q-btns { justify-content: center; margin-top: 8px; }
.sec-hero.v217 .a-btn { border-radius: 99px; }
.sec-hero.v217 .q217-tag { display: inline-flex; flex-wrap: wrap; margin: 28px 0 0; font-weight: 800; font-size: clamp(15px, 1.5vw, 20px); }
.sec-hero.v217 .q217-tag b { padding: 4px 10px; background: var(--brand); color: var(--brand-contrast); }
.sec-hero.v217 .q217-tag span { padding: 4px 10px; background: var(--dark-bg); color: var(--accent); }
.sec-hero.v217 .q217-arc { position: absolute; width: 90px; height: 90px; border-radius: 50%; border: 14px solid var(--accent); border-color: var(--accent) transparent transparent transparent; opacity: .85; pointer-events: none; }
.sec-hero.v217 .q217-arc.a1 { left: 8%; top: 38%; transform: rotate(-30deg); }
.sec-hero.v217 .q217-arc.a2 { right: 10%; top: 14%; transform: rotate(-60deg); border-top-color: var(--brand); }
.sec-hero.v217 .q217-arc.a3 { left: 26%; top: -30px; transform: rotate(180deg); }
/* 218 */
.sec-hero.v218 { min-height: 460px; display: flex; align-items: center; }
.sec-hero.v218 .sec-inner { width: 100%; }
.sec-hero.v218 .q218-grid { display: grid; grid-template-columns: 1.3fr minmax(240px, .8fr); gap: 40px; align-items: center; }
.sec-hero.v218 .q218-grid.solo { grid-template-columns: 1fr; }
.sec-hero.v218 .q218-pill { display: inline-block; margin: 0 0 16px; padding: 4px 14px; border-radius: 99px; border: 1px solid color-mix(in srgb, var(--dark-text) 40%, transparent); font-size: .78rem; letter-spacing: .06em; }
.sec-hero.v218 .q218-dots { display: flex; flex-wrap: wrap; gap: 6px 16px; margin: 0; padding: 0; list-style: none; font-size: .82rem; color: var(--dark-muted); }
.sec-hero.v218 .q218-dots li::before { content: '●'; margin-right: 6px; font-size: .6em; color: var(--dark-accent); vertical-align: middle; }
.sec-hero.v218 .a-btn { border-radius: 99px; }
.sec-hero.v218 .q218-cards { display: grid; gap: 12px; }
.sec-hero.v218 .q218-card { display: grid; gap: 6px; padding: 16px 18px; border-radius: var(--radius); background: color-mix(in srgb, var(--dark-surface) 55%, transparent); border: 1px solid color-mix(in srgb, var(--dark-text) 22%, transparent); backdrop-filter: blur(6px); color: var(--dark-text); text-decoration: none; }
.sec-hero.v218 .q218-card small { color: var(--dark-muted); font-size: .78rem; }
.sec-hero.v218 .q218-new { justify-self: start; padding: 1px 8px; border-radius: 99px; background: var(--accent); color: #ffffff; font-size: .7rem; font-weight: 800; }
.sec-hero.v218 .q218-nums { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.sec-hero.v218 .q218-nums span { padding: 8px 6px; border-radius: calc(var(--radius) / 2); background: color-mix(in srgb, var(--dark-bg) 50%, transparent); text-align: center; }
.sec-hero.v218 .q218-nums b { display: block; font-size: 1.2rem; color: var(--dark-accent); }
.sec-hero.v218 .q218-nums i { font-style: normal; font-size: .68rem; color: var(--dark-muted); }
/* 219 */
.sec-hero.v219 .q219-stage { position: relative; min-height: 340px; display: flex; align-items: flex-start; justify-content: center; }
.sec-hero.v219 .q219-stage.no-img { min-height: 160px; align-items: center; }
.sec-hero.v219 .q219-word { position: absolute; left: 0; right: 0; top: 48%; transform: translateY(-50%); text-align: center; font-size: clamp(56px, 11vw, 150px); font-weight: 900; line-height: 1; color: var(--text); opacity: .06; white-space: nowrap; overflow: hidden; }
.sec-hero.v219 .q219-row { position: relative; display: flex; align-items: flex-start; justify-content: center; gap: clamp(8px, 2vw, 24px); width: 100%; }
.sec-hero.v219 .q219-arch { flex: 0 1 150px; height: 220px; border-radius: 999px 999px 999px 999px; background-size: cover; background-position: center; box-shadow: 0 10px 24px rgba(0,0,0,.12); }
.sec-hero.v219 .q219-arch.a0 { height: 300px; border-radius: 0 0 999px 999px; }
.sec-hero.v219 .q219-arch.a1 { height: 170px; border-radius: 0 0 999px 999px; }
.sec-hero.v219 .q219-arch.a2 { height: 110px; border-radius: 0 0 999px 999px; }
.sec-hero.v219 .q219-arch.a3 { height: 190px; border-radius: 0 0 999px 999px; }
.sec-hero.v219 .q219-arch.a4 { height: 320px; border-radius: 0 0 999px 999px; }
.sec-hero.v219 .q219-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 18px; margin-top: 28px; padding: 16px 20px; border-radius: 99px; background: var(--surface); box-shadow: 0 10px 30px rgba(0,0,0,.1); }
.sec-hero.v219 .q219-logo { flex: none; width: 40px; height: 40px; display: grid; place-items: center; border-radius: 50%; background: var(--dark-bg); color: var(--dark-text); font-weight: 800; }
.sec-hero.v219 .q219-tx { flex: 1 1 260px; min-width: 0; margin: 0; display: grid; gap: 2px; }
.sec-hero.v219 .q219-tx strong { font-size: 1rem; }
.sec-hero.v219 .q219-tx span { font-size: .82rem; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-hero.v219 .q-btns { margin: 0; }
.sec-hero.v219 .a-btn { border-radius: 99px; min-height: 40px; }
/* 220 */
.sec-hero.v220 .q220-grid { display: grid; grid-template-columns: minmax(0, 560px) minmax(200px, 1fr); gap: 32px; justify-content: center; align-items: start; }
.sec-hero.v220 .q220-grid.solo { grid-template-columns: minmax(0, 620px); }
.sec-hero.v220 .q220-poster { padding: 44px 40px 28px; background: linear-gradient(170deg, var(--dark-bg) 40%, color-mix(in srgb, var(--brand) 55%, var(--dark-bg)) 80%, color-mix(in srgb, var(--accent) 50%, var(--brand))); }
.sec-hero.v220 .a-title { font-size: clamp(34px, 4.4vw, 58px); }
.sec-hero.v220 .a-title em { color: var(--dark-accent); }
.sec-hero.v220 .q220-pills { display: grid; gap: 10px; margin-top: 22px; }
.sec-hero.v220 .q220-pill { margin: 0; padding: 12px 20px; border-radius: 99px; background: var(--dark-text); color: var(--dark-bg); text-align: center; font-weight: 800; font-size: clamp(15px, 1.6vw, 20px); text-decoration: none; }
.sec-hero.v220 .q220-foot { margin: 28px 0 0; padding-top: 16px; border-top: 1px solid var(--line); text-align: center; color: var(--dark-text); font-weight: 700; }
.sec-hero.v220 .q220-list { margin: 0; padding: 0; list-style: none; display: grid; gap: 0; font-size: .85rem; color: var(--muted); }
.sec-hero.v220 .q220-list li { padding: 10px 0; border-bottom: 1px solid var(--line); }
/* 221 */
.sec-hero.q-faint::before { background: color-mix(in srgb, var(--dark-bg) 82%, transparent); }
.sec-hero.v221 .q221-stage { position: relative; padding-right: 160px; }
.sec-hero.v221 .q-copy { text-align: center; }
.sec-hero.v221 .a-title { font-size: clamp(32px, 4.4vw, 60px); }
.sec-hero.v221 .a-text { margin-left: auto; margin-right: auto; }
.sec-hero.v221 .q-btns { justify-content: center; }
.sec-hero.v221 .a-btn { min-width: 180px; border-radius: 4px; }
.sec-hero.v221 .q221-tags { position: absolute; right: 0; top: 50%; transform: translateY(-50%); display: grid; gap: 4px; width: 140px; }
.sec-hero.v221 .q221-tags a { padding: 7px 10px; background: color-mix(in srgb, var(--dark-bg) 72%, transparent); border: 1px solid color-mix(in srgb, var(--dark-text) 35%, transparent); color: var(--dark-text); font-size: .78rem; font-weight: 700; text-decoration: none; text-align: center; }
/* 222 */
.sec-hero.v222 { padding-top: 0; background: var(--brand-soft); }
.sec-hero.v222 .sec-inner { max-width: none; }
.sec-hero.v222 .q222-bar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px 20px; margin: 0 -20px; padding: 12px max(20px, calc((100% - var(--width)) / 2 + 20px)); background: var(--dark-bg); color: color-mix(in srgb, var(--accent) 50%, var(--dark-text)); }
.sec-hero.v222 .q222-tel { padding: 6px 16px; background: var(--surface); color: var(--text); font-size: .85rem; font-weight: 700; text-decoration: none; }
.sec-hero.v222 .q222-main { position: relative; max-width: var(--width); margin: 0 auto; padding-top: 48px; text-align: center; }
.sec-hero.v222 .q-copy { position: relative; z-index: 1; }
.sec-hero.v222 .q-label { font-size: clamp(16px, 1.6vw, 22px); color: var(--text); }
.sec-hero.v222 .a-title { font-size: clamp(40px, 6.6vw, 96px); color: var(--brand-text); }
.sec-hero.v222 .a-text { margin-left: auto; margin-right: auto; font-size: 1.15rem; }
.sec-hero.v222 .q-btns { justify-content: center; }
.sec-hero.v222 .q222-card { display: inline-flex; flex-direction: column; align-items: center; gap: 4px; min-width: 240px; margin-top: 12px; padding: 18px 28px; border-radius: var(--radius); background: var(--surface); box-shadow: 0 8px 24px rgba(0,0,0,.08); }
.sec-hero.v222 .q222-card b { font-size: clamp(36px, 4vw, 56px); line-height: 1; color: var(--text); }
.sec-hero.v222 .q222-card span { padding-top: 8px; border-top: 1px solid var(--line); color: var(--muted); font-size: .9rem; }
.sec-hero.v222 .q222-dot { position: absolute; border-radius: 50%; background: color-mix(in srgb, var(--brand) 18%, transparent); pointer-events: none; }
.sec-hero.v222 .q222-dot.d1 { width: 140px; height: 140px; left: 4%; top: 30%; }
.sec-hero.v222 .q222-dot.d2 { width: 90px; height: 90px; right: 6%; bottom: 10%; background: color-mix(in srgb, var(--accent) 30%, transparent); }
/* 223 */
.sec-hero.v223 .q223-grid { display: grid; grid-template-columns: minmax(240px, 360px) 1fr; gap: 48px; align-items: start; }
.sec-hero.v223 .q223-grid.solo { grid-template-columns: 1fr; }
.sec-hero.v223 .a-title { font-size: clamp(26px, 2.8vw, 38px); }
.sec-hero.v223 .q223-list { margin: 20px 0 0; padding: 0; list-style: none; }
.sec-hero.v223 .q223-list li { display: flex; gap: 18px; padding: 12px 4px; border-bottom: 1px solid var(--line); color: var(--muted); }
.sec-hero.v223 .q223-list li span { font-size: 1.1rem; min-width: 1.6em; }
.sec-hero.v223 .q223-list li.on { color: var(--text); font-weight: 700; }
.sec-hero.v223 .q223-cards { position: relative; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; padding-bottom: 20px; }
.sec-hero.v223 .q223-card { margin: 0; }
.sec-hero.v223 .q223-card figcaption { margin-bottom: 8px; font-size: .85rem; font-weight: 700; }
.sec-hero.v223 .q223-img { display: block; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; border-radius: var(--radius); }
.sec-hero.v223 .q223-bar { position: absolute; left: 0; right: 0; bottom: 0; height: 4px; background: var(--line); }
.sec-hero.v223 .q223-bar::after { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 60%; background: var(--text); }
/* 224 */
.sec-hero.v224 .q224-tabs { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; border-bottom: 1px solid var(--line); margin-bottom: 14px; }
.sec-hero.v224 .q224-tabs a { padding: 12px 8px; text-align: center; color: var(--text); font-size: .92rem; text-decoration: none; border-bottom: 2px solid transparent; }
.sec-hero.v224 .q224-tabs a.on { color: var(--brand-text); font-weight: 700; border-bottom-color: var(--brand); }
.sec-hero.v224 .q224-box { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid var(--line); border-radius: calc(var(--radius) / 2); overflow: hidden; }
.sec-hero.v224 .q224-box.solo { grid-template-columns: 1fr; }
.sec-hero.v224 .q224-lead { padding: 28px; background: var(--brand-soft); text-align: center; display: grid; place-items: center; }
.sec-hero.v224 .q224-lead .a-title { font-size: clamp(22px, 2.2vw, 30px); margin: 0; }
.sec-hero.v224 .q224-lead .q-copy { display: flex; flex-direction: column-reverse; }
.sec-hero.v224 .q224-lead .a-text { margin: 0 0 6px; font-size: .9rem; color: var(--muted); }
.sec-hero.v224 .q224-info { margin: 0; padding: 24px 28px; display: grid; gap: 8px; align-content: center; font-size: .9rem; }
.sec-hero.v224 .q224-info div { display: grid; grid-template-columns: 4.5em 1fr; gap: 12px; }
.sec-hero.v224 .q224-info dt { color: var(--muted); }
.sec-hero.v224 .q224-info dt::before { content: '· '; }
.sec-hero.v224 .q224-info dd { margin: 0; min-width: 0; overflow-wrap: anywhere; }
.sec-hero.v224 .q224-btns { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 8px; margin-top: 20px; }
.sec-hero.v224 .q224-btns a { padding: 10px 8px; border: 1px solid var(--line); border-radius: 4px; text-align: center; color: var(--text); font-size: .85rem; text-decoration: none; }
.sec-hero.v224 .q224-btns a:hover { border-color: var(--brand); color: var(--brand-text); }
/* 225 */
.sec-hero.v225 .q225-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0; border-radius: var(--radius); overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,.08); }
.sec-hero.v225 .q225-card { display: flex; flex-direction: column; align-items: center; text-align: center; min-height: 300px; padding: 32px 24px 24px; }
.sec-hero.v225 .q225-card.k0 { background: linear-gradient(180deg, var(--surface), color-mix(in srgb, var(--brand) 16%, var(--surface))); }
.sec-hero.v225 .q225-card.k1 { background: linear-gradient(180deg, var(--surface), color-mix(in srgb, var(--accent) 20%, var(--surface))); }
.sec-hero.v225 .q225-card.k2 { background: linear-gradient(180deg, var(--surface), color-mix(in srgb, var(--brand) 8%, color-mix(in srgb, var(--accent) 10%, var(--surface)))); }
.sec-hero.v225 .q225-card .a-title, .sec-hero.v225 .q225-card h3 { font-size: clamp(22px, 2.2vw, 30px); margin: 6px 0 10px; }
.sec-hero.v225 .q225-card .a-text, .sec-hero.v225 .q225-d { font-size: .9rem; color: var(--muted); margin: 0 auto; }
.sec-hero.v225 .q225-tag { margin: 0; font-size: .85rem; color: var(--muted); }
.sec-hero.v225 .q225-d { color: var(--brand-text); font-weight: 700; }
.sec-hero.v225 .q225-btn { margin-top: auto; padding: 10px 26px; border-radius: 99px; background: var(--surface); color: var(--text); font-size: .88rem; font-weight: 700; text-decoration: none; box-shadow: 0 3px 10px rgba(0,0,0,.08); }
.sec-hero.v225 .q225-card .q-copy { margin-bottom: 20px; }
/* 226 */
.sec-hero.v226 { background: linear-gradient(180deg, var(--brand-soft), var(--surface)); }
.sec-hero.v226 .q226-copy { text-align: center; }
.sec-hero.v226 .q226-copy .a-title { color: color-mix(in srgb, var(--text) 84%, var(--bg)); } /* 흐린 느낌은 두되 4.5:1 이상 */
.sec-hero.v226 .q226-copy .a-text { margin-left: auto; margin-right: auto; }
.sec-hero.v226 .q-btns { justify-content: center; }
.sec-hero.v226 .q226-row { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 16px; align-items: center; margin-top: 28px; }
.sec-hero.v226 .q226-card { display: flex; flex-direction: column; min-height: 230px; padding: 22px 20px; border-radius: var(--radius); background: var(--surface); box-shadow: 0 10px 28px rgba(0,0,0,.08); }
.sec-hero.v226 .q226-card h3 { margin: 0 0 8px; font-size: 1.02rem; }
.sec-hero.v226 .q226-card p { margin: 0; color: var(--muted); font-size: .86rem; }
.sec-hero.v226 .q226-ic { margin-top: auto; align-self: center; display: grid; place-items: center; width: 56px; height: 56px; border-radius: 50%; background: var(--brand-soft); font-size: 1.5rem; }
.sec-hero.v226 .q226-emb { display: flex; flex-direction: column; align-items: center; justify-content: center; aspect-ratio: 1; border-radius: 50%; background: radial-gradient(circle, color-mix(in srgb, var(--accent) 28%, var(--surface)) 0 58%, var(--accent) 100%); color: var(--text); text-align: center; padding: 12px; box-shadow: 0 16px 36px color-mix(in srgb, var(--accent) 40%, transparent); }
.sec-hero.v226 .q226-lv { font-size: 1.6rem; color: var(--brand-text); }
.sec-hero.v226 .q226-emb b { font-size: clamp(24px, 2.6vw, 38px); line-height: 1.1; }
.sec-hero.v226 .q226-emb small { font-size: .78rem; font-weight: 700; }
/* 227 */
.sec-hero.v227 { background: var(--dark-bg); min-height: 460px; display: flex; align-items: center; }
.sec-hero.v227 .sec-inner { width: 100%; position: relative; }
.sec-hero.v227 .q-label { color: var(--dark-accent); font-size: clamp(18px, 1.8vw, 24px); }
.sec-hero.v227 .a-title { font-size: clamp(22px, 2.2vw, 30px); }
.sec-hero.v227 .q227-lines { margin: 0 0 28px; padding: 0; list-style: none; display: grid; gap: 10px; }
.sec-hero.v227 .q227-lines li { display: flex; align-items: center; gap: 14px; font-size: clamp(26px, 3.4vw, 46px); font-weight: 800; color: var(--dark-text); line-height: 1.15; }
.sec-hero.v227 .q227-no { flex: none; display: grid; place-items: center; width: 1.1em; height: 1.1em; border-radius: 6px; background: var(--dark-text); color: var(--dark-bg); }
.sec-hero.v227 .q227-foot { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px 32px; }
.sec-hero.v227 .q227-foot .a-text { margin: 0; max-width: 34em; }
.sec-hero.v227 .q227-foot .q-btns { margin: 0; }
.sec-hero.v227 .q227-play { position: absolute; right: 0; bottom: -40px; padding: 4px 14px; border: 1px solid var(--line); border-radius: 99px; color: var(--dark-text); font-size: .78rem; text-decoration: none; }
/* 228 */
.sec-hero.v228 { background: var(--brand-soft); padding-bottom: 0; }
.sec-hero.v228 .q228-tabs { display: flex; gap: 0; margin-bottom: 0; }
.sec-hero.v228 .q228-tabs a { padding: 12px 34px 12px 24px; clip-path: polygon(0 0, calc(100% - 18px) 0, 100% 100%, 0 100%); color: var(--surface); font-size: .9rem; font-weight: 700; text-decoration: none; margin-right: -8px; }
.sec-hero.v228 .q228-tabs a.k0 { background: var(--surface); color: var(--text); }
.sec-hero.v228 .q228-tabs a.k1 { background: var(--brand); color: var(--brand-contrast); }
.sec-hero.v228 .q228-tabs a.k2 { background: var(--dark-bg); color: var(--dark-text); }
.sec-hero.v228 .q228-grid { display: grid; grid-template-columns: 1fr 1.3fr; gap: 32px; align-items: center; padding: 32px; background: var(--surface); }
.sec-hero.v228 .q228-grid.solo { grid-template-columns: 1fr; }
.sec-hero.v228 .q-copy { text-align: center; }
.sec-hero.v228 .a-title { font-size: clamp(28px, 3.2vw, 44px); }
.sec-hero.v228 .a-text { margin-left: auto; margin-right: auto; font-size: .95rem; }
.sec-hero.v228 .q-btns { justify-content: center; }
.sec-hero.v228 .q228-chips { justify-content: center; }
.sec-hero.v228 .q228-chips li { color: var(--muted); }
.sec-hero.v228 .q228-card { position: relative; margin: 0; border-radius: var(--radius); overflow: hidden; }
.sec-hero.v228 .q228-img { display: block; width: 100%; height: 300px; object-fit: cover; }
.sec-hero.v228 .q228-card figcaption { position: absolute; left: 0; right: 0; bottom: 0; display: grid; gap: 4px; padding: 40px 24px 20px; background: linear-gradient(transparent, color-mix(in srgb, var(--brand) 88%, transparent)); color: var(--brand-contrast); }
.sec-hero.v228 .q228-card figcaption b { font-size: clamp(22px, 2.4vw, 32px); }
.sec-hero.v228 .q228-foot { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 0; padding: 14px 20px; background: var(--dark-bg); font-size: .85rem; }
.sec-hero.v228 .q228-foot p { margin: 0; color: var(--dark-muted); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-hero.v228 .q228-foot b { color: var(--dark-text); margin-right: 14px; }
/* 229 */
.sec-hero.v229 { padding-bottom: 0; }
.sec-hero.v229 .q-copy { max-width: 620px; min-height: 300px; display: flex; flex-direction: column; justify-content: center; }
.sec-hero.v229 .q229-cells { display: grid; grid-template-columns: 1fr 1fr; margin: 40px -20px 0; }
.sec-hero.v229 .q229-cells.solo { grid-template-columns: 1fr; }
.sec-hero.v229 .q229-cell { position: relative; display: grid; gap: 10px; padding: 26px max(20px, calc((100vw - var(--width)) / 4)); color: var(--dark-text); text-decoration: none; min-width: 0; }
.sec-hero.v229 .q229-cell.k0 { background: color-mix(in srgb, var(--brand) 30%, var(--dark-bg)); }
.sec-hero.v229 .q229-cell.k1 { background: color-mix(in srgb, var(--accent) 45%, var(--dark-bg)); }
.sec-hero.v229 .q229-cell b { padding-bottom: 10px; border-bottom: 1px solid color-mix(in srgb, var(--dark-text) 25%, transparent); }
.sec-hero.v229 .q229-cell span { font-size: .88rem; color: var(--dark-muted); overflow-wrap: anywhere; }
.sec-hero.v229 .q229-cell i { position: absolute; right: 24px; bottom: 18px; width: 56px; height: 56px; display: grid; place-items: center; border-radius: 50%; background: var(--surface); color: var(--text); font-style: normal; font-size: 1.4rem; }
/* 230 */
.sec-hero.v230 { min-height: 460px; display: flex; align-items: center; }
.sec-hero.v230 .sec-inner { width: 100%; }
.sec-hero.v230 .q230-grid { display: grid; grid-template-columns: 1fr minmax(260px, 1fr); gap: 40px; align-items: center; }
.sec-hero.v230 .q230-grid.solo { grid-template-columns: 1fr; }
.sec-hero.v230 .a-text { font-size: .95rem; }
.sec-hero.v230 .q230-bubbles { margin: 0; padding: 0; list-style: none; display: grid; gap: 14px; }
.sec-hero.v230 .q230-bubbles li { max-width: 300px; padding: 14px 18px; border-radius: 14px; background: var(--surface); color: var(--text); font-weight: 700; font-size: .92rem; box-shadow: 0 8px 22px rgba(0,0,0,.25); }
.sec-hero.v230 .q230-bubbles li.b1 { justify-self: end; }
/* 231 */
.sec-hero.v231 .q231-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.sec-hero.v231 .q231-tile { position: relative; min-height: 220px; overflow: hidden; }
.sec-hero.v231 .q231-main { padding: 22px; background: var(--brand-soft); }
.sec-hero.v231 .q231-main .a-title { font-size: clamp(22px, 2vw, 28px); }
.sec-hero.v231 .q231-main .a-text { font-size: .88rem; }
.sec-hero.v231 .q231-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.sec-hero.v231 .q231-tile.dark::after { content: ''; position: absolute; inset: 0; background: color-mix(in srgb, var(--dark-bg) 62%, transparent); }
.sec-hero.v231 .q231-tx { position: relative; z-index: 1; padding: 20px; color: var(--dark-text); }
.sec-hero.v231 .q231-tag { margin: 0; font-size: .75rem; color: var(--dark-muted); }
.sec-hero.v231 .q231-tx h3 { margin: 2px 0 10px; font-size: 1.3rem; color: var(--dark-text); }
.sec-hero.v231 .q231-tx p { margin: 0 0 14px; font-size: .85rem; }
.sec-hero.v231 .q231-tx a { display: inline-block; padding: 6px 18px; border: 1px solid var(--dark-text); border-radius: 99px; color: var(--dark-text); font-size: .8rem; text-decoration: none; }
.sec-hero.v231 .q231-vid { grid-column: span 2; display: grid; place-items: center; }
.sec-hero.v231 .q231-vid .q-play { position: relative; z-index: 1; }

@media (max-width: 720px) {
  ${S(PHOTO, ':not(.q-light):not(.q-noimg):not(.q-faint)::before')} { background: color-mix(in srgb, var(--dark-bg) 78%, transparent); }
  .sec-hero.q-light:not(.q-noimg)::before { background: color-mix(in srgb, var(--surface) 90%, transparent); }
  .sec-hero.v201 .q201-grid, .sec-hero.v201 .q201-grid.no-img, .sec-hero.v201 .q201-grid.no-promo { grid-template-columns: 1fr; }
  .sec-hero.v201 .q201-fig { min-height: 0; height: 200px; }
  .sec-hero.v202, .sec-hero.v203 { min-height: 320px; }
  .sec-hero.v205 .q205-band { padding: 20px; }
  .sec-hero.v205 .q205-row, .sec-hero.v207 .q207-head { flex-direction: column; align-items: flex-start; }
  .sec-hero.v206 .q206-stage { min-height: 340px; }
  .sec-hero.v206 .q206-stats { grid-template-columns: 1fr 1fr; }
  .sec-hero.v207 .q-form input[type=text], .sec-hero.v207 .q-form input[type=tel], .sec-hero.v221 .q-form input[type=text], .sec-hero.v221 .q-form input[type=tel] { width: 100%; }
  .sec-hero .q-form label:not(.q-form-ok) { flex: 1 1 100%; }
  .sec-hero .q-form button { flex: 1 1 100%; margin-left: 0; }
  .sec-hero.v208 .q208-row { flex-direction: column; align-items: stretch; }
  .sec-hero.v208 .q208-card, .sec-hero.v208 .q208-card.on { flex-basis: auto; opacity: 1; }
  .sec-hero.v208 .q208-card:not(.on) .q208-img, .sec-hero.v208 .q208-card:not(.on) .q208-ph { display: none; }
  .sec-hero.v209 .q209-band { grid-template-columns: 1fr; padding: 0 20px; }
  .sec-hero.v209 .q209-img { width: 100%; height: 200px; }
  .sec-hero.v209 .q-copy { padding: 32px 0 20px; }
  .sec-hero.v210, .sec-hero.v211, .sec-hero.v212 { min-height: 0; }
  .sec-hero.v210 .q210-card, .sec-hero.v211 .q211-strip { position: static; margin-top: 8px; }
  .sec-hero.v211 .q211-strip { flex-wrap: wrap; }
  .sec-hero.v211 .q211-go { flex: 1 1 100%; }
  .sec-hero.v212 .q212-cta { position: static; transform: none; display: block; text-align: center; margin-top: 24px; white-space: normal; }
  .sec-hero.v212 { padding-bottom: var(--gap); }
  .sec-hero.v212 .q212-stats { grid-template-columns: 1fr 1fr; gap: 12px 0; }
  .sec-hero.v213 .q213-box { padding: 28px 18px; }
  .sec-hero.v214 .q214-grid { grid-template-columns: 1fr; }
  .sec-hero.v214 .q214-list { border-left: 0; padding-left: 0; border-top: 1px solid var(--line); padding-top: 14px; }
  .sec-hero.v214 .q214-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .sec-hero.v214 .q214-stats div { padding: 0 4px; }
  .sec-hero.v214 .q214-stats dd { font-size: 1.2rem; }
  .sec-hero.v215 .q215-tabs { grid-auto-flow: row; grid-template-columns: 1fr 1fr; }
  .sec-hero.v215 .q215-tabs a { padding: 14px 8px; font-size: .92rem; }
  .sec-hero.v215 .q215-eq { flex-wrap: wrap; }
  .sec-hero.v216 .q216-grid { grid-template-columns: 1fr; }
  .sec-hero.v216 .q216-icons { grid-column: auto; grid-template-columns: 1fr 1fr; }
  .sec-hero.v216 .q216-ic { border-top: 1px solid color-mix(in srgb, var(--surface) 25%, transparent); }
  .sec-hero.v217 .q217-arc { width: 56px; height: 56px; border-width: 9px; }
  .sec-hero.v217 .q217-arc.a1 { left: -10px; top: 50%; }
  .sec-hero.v217 .q217-arc.a3 { display: none; }
  .sec-hero.v217 .q217-arc.a2 { right: -14px; top: 4px; }
  .sec-hero.v218 .q218-grid { grid-template-columns: 1fr; }
  .sec-hero.v219 .q219-stage { min-height: 200px; }
  .sec-hero.v219 .q219-arch { height: 120px !important; }
  .sec-hero.v219 .q219-arch.a3, .sec-hero.v219 .q219-arch.a4 { display: none; }
  .sec-hero.v219 .q219-bar { border-radius: var(--radius); }
  .sec-hero.v219 .q219-tx span { white-space: normal; }
  .sec-hero.v220 .q220-grid, .sec-hero.v220 .q220-grid.solo { grid-template-columns: 1fr; }
  .sec-hero.v220 .q220-poster { padding: 32px 20px 20px; }
  .sec-hero.v221 .q221-stage { padding-right: 0; }
  .sec-hero.v221 .q221-tags { position: static; transform: none; width: auto; display: flex; flex-wrap: wrap; justify-content: center; margin-top: 20px; }
  .sec-hero.v221 .a-btn { min-width: 0; }
  .sec-hero.v222 .q222-card { min-width: 0; width: 100%; }
  .sec-hero.v222 .q222-dot { display: none; }
  .sec-hero.v223 .q223-grid { grid-template-columns: 1fr; gap: 28px; }
  .sec-hero.v224 .q224-box { grid-template-columns: 1fr; }
  .sec-hero.v224 .q224-tabs { grid-auto-flow: row; grid-template-columns: 1fr; }
  .sec-hero.v224 .q224-btns { grid-template-columns: 1fr 1fr; }
  .sec-hero.v225 .q225-card { min-height: 0; }
  .sec-hero.v226 .q226-row { grid-auto-flow: row; grid-template-columns: 1fr 1fr; }
  .sec-hero.v226 .q226-emb { grid-column: 1 / -1; order: -1; width: 160px; justify-self: center; }
  .sec-hero.v226 .q226-card { min-height: 0; padding: 16px 14px; }
  .sec-hero.v227 { min-height: 0; }
  .sec-hero.v227 .q227-play { position: static; display: inline-block; margin-top: 20px; }
  .sec-hero.v228 .q228-tabs a { padding: 10px 22px 10px 12px; font-size: .78rem; }
  .sec-hero.v228 .q228-grid { grid-template-columns: 1fr; padding: 24px 16px; }
  .sec-hero.v228 .q228-img { height: 220px; }
  .sec-hero.v228 .q228-foot { grid-template-columns: 1fr; gap: 6px; }
  .sec-hero.v229 .q229-cells { grid-template-columns: 1fr; }
  .sec-hero.v229 .q229-cell { padding: 22px 20px; }
  .sec-hero.v230 .q230-grid { grid-template-columns: 1fr; }
  .sec-hero.v231 .q231-grid { grid-template-columns: 1fr 1fr; }
  .sec-hero.v231 .q231-main, .sec-hero.v231 .q231-vid { grid-column: 1 / -1; }
  .sec-hero.v231 .q231-tile { min-height: 180px; }
  .sec-hero.v231 .q231-tx { padding: 14px; }
}`;

const shape = (id, name, 묶음, cl, sd, src, html) => ({ id, name, 묶음, usage: cl.length, source: `${M}${src}`, 조사: cl.map((cluster, i) => ({ kind: '메인배너', cluster, sd: sd[i], brands: 1 })), html });

export default {
  blocks: [],
  shapes: [
    {
      type: '메인배너',
      variants: [
        shape(201, '글 상자 + 사진 + 홍보 칸', '좌우 나눔', [76], [5182], '0cde1d3a465f/p0_s01.jpg', h201),
        shape(202, '밝게 흐린 사진 + 왼쪽 글', '사진 위 글', [78], [5200], '333de62d7cf3/p0_s00.jpg', h202),
        shape(203, '아주 흐린 사진 + 작은 글', '사진 위 글', [81], [5389], 'fbfe47474368/p0_s02.jpg', h203),
        shape(204, '낮은 사진 띠 + 흰 알약 링크', '사진 강조', [82], [5467], '32682bd46729/p0_s00.jpg', h204),
        shape(205, '어두운 둥근 띠 + 과정 카드', '카드 줄', [79], [5218], '6819686d0929/p0_s03.jpg', h205),
        shape(206, '어두운 배경 + 스크롤 표시 + 숫자', '어두운 바탕', [84], [5645], 'e02032b500f4/p0_s00.jpg', h206),
        shape(207, '번호 과정 카드 + 상담 입력 줄', '카드 줄', [86], [5684], '9e65e587ed1c/p0_s02.jpg', h207),
        shape(208, '가운데 큰 카드 + 양옆 작은 카드', '카드 줄', [87, 89], [5685, 5726], '9e65e587ed1c/p0_s03.jpg', h208),
        shape(209, '넓은 색 띠 + 오른쪽 사진', '좌우 나눔', [88], [5724], '1656fa32fd89/p0_s01.jpg', h209),
        shape(210, '어두운 사진 + 상담 카드', '사진 위 글', [91], [5805], '6a3899535172/p0_s01.jpg', h210),
        shape(211, '어두운 사진 + 숫자·상담 띠', '사진 위 글', [92], [5823], '6a3899535172/p1_s02.jpg', h211),
        shape(212, '어두운 사진 + 숫자 상자', '사진 위 글', [127], [7773], 'eca59f796ac9/p0_s01.jpg', h212),
        shape(213, '색 바탕 + 반투명 상자 + 칩', '가운데 큰 글', [93], [5803], 'a336ed412428/p0_s02.jpg', h213),
        shape(214, '어두운 띠 + 숫자 + 목록', '어두운 바탕', [96], [6113], '7958125870b1/p0_s03.jpg', h214),
        shape(215, '검은 바탕 큰 문구 + 탭', '어두운 바탕', [97], [6127], '7958125870b1/p2_s02.jpg', h215),
        shape(216, '배너·공지·영상 타일 격자', '좌우 나눔', [99], [6130], 'd3836c85651c/p0_s01.jpg', h216),
        shape(217, '아주 큰 세로 제목 + 곡선', '가운데 큰 글', [100], [6283], '6d5fad4969b7/p0_s01.jpg', h217),
        shape(218, '어두운 사진 + 유리 카드 3장', '사진 위 글', [101], [6225], '5d459705398c/p0_s01.jpg', h218),
        shape(219, '아치 사진 줄 + 상담 줄', '사진 강조', [102], [6548], 'c78ba7ea37b3/p2_s01.jpg', h219),
        shape(220, '포스터 카드 + 알약 글 상자', '색 카드', [103], [6412], 'e53b70683234/p0_s03.jpg', h220),
        shape(221, '큰 제목 + 상담 입력 줄', '어두운 바탕', [104], [6449], '81781560e6d7/p2_s03.jpg', h221),
        shape(222, '알림 띠 + 아주 큰 글 + 숫자', '가운데 큰 글', [105], [6490], '661831e0b937/p2_s01.jpg', h222),
        shape(223, '번호 목록 + 큰 사진 카드', '좌우 나눔', [107], [6595], '69a3c36b30b2/p0_s02.jpg', h223),
        shape(224, '탭 + 모집 안내 상자', '띠 배너', [109], [6700], 'de38d892509d/p2_s02.jpg', h224),
        shape(225, '연한 색 카드 3장', '색 카드', [115], [6959], '42ee02f5e668/p0_s03.jpg', h225),
        shape(226, '가운데 상징 + 특징 카드', '카드 줄', [118], [7018], '5b32d1836bba/p0_s02.jpg', h226),
        shape(227, '검은 바탕 + 숫자 상자 줄', '어두운 바탕', [120], [7277], '3cbbfb9c146c/p0_s01.jpg', h227),
        shape(228, '폴더 탭 + 큰 사진 카드', '좌우 나눔', [126], [7714], 'ce928075a507/p0_s01.jpg', h228),
        shape(229, '어두운 사진 + 아래 두 색 칸', '사진 위 글', [130], [8657], '89d814932b9d/p0_s01.jpg', h229),
        shape(230, '질문 제목 + 말풍선', '어두운 바탕', [131], [8624], '22d8daee4bd8/p0_s02.jpg', h230),
        shape(231, '과정 타일 격자 + 영상 칸', '카드 줄', [132], [8731], '50e5aa8a20cf/p0_s02.jpg', h231),
      ],
      css: CSS,
    },
  ],
  covered: [
    // 기존 모양과 사실상 같은 군집
    { kind: '메인배너', cluster: 77, sd: 5198, brands: 1, by: '메인배너#18' },
    { kind: '메인배너', cluster: 95, sd: 6076, brands: 1, by: '메인배너#21' },
    { kind: '메인배너', cluster: 108, sd: 6620, brands: 1, by: '메인배너#11' },
    { kind: '메인배너', cluster: 111, sd: 6703, brands: 1, by: '메인배너#2' },
    { kind: '메인배너', cluster: 112, sd: 6810, brands: 1, by: '메인배너#20' },
    { kind: '메인배너', cluster: 113, sd: 6898, brands: 1, by: '메인배너#37' },
    { kind: '메인배너', cluster: 124, sd: 7619, brands: 1, by: '메인배너#32' },
    { kind: '메인배너', cluster: 128, sd: 7727, brands: 1, by: '메인배너#14' },
    { kind: '메인배너', cluster: 129, sd: 8444, brands: 1, by: '메인배너#12' },
    // 메인배너가 아닌 것(잘못 분류) · 빈 캡처
    { kind: '메인배너', cluster: 80, sd: 5304, brands: 1, by: '제외:다른 영역(공지 글 본문)' },
    { kind: '메인배너', cluster: 83, sd: 5542, brands: 1, by: '제외:다른 영역(팝업)' },
    { kind: '메인배너', cluster: 85, sd: 5654, brands: 1, by: '제외:다른 영역(합격실적 카드 + 팝업)' },
    { kind: '메인배너', cluster: 90, sd: 5737, brands: 1, by: '제외:다른 영역(강좌 상세 탭)' },
    { kind: '메인배너', cluster: 94, sd: 5871, brands: 1, by: '제외:다른 영역(기사 본문)' },
    { kind: '메인배너', cluster: 98, sd: 6100, brands: 1, by: '제외:다른 영역(팝업)' },
    { kind: '메인배너', cluster: 106, sd: 6566, brands: 1, by: '제외:다른 영역(강사소개)' },
    { kind: '메인배너', cluster: 110, sd: 6659, brands: 1, by: '제외:다른 영역(합격실적)' },
    { kind: '메인배너', cluster: 114, sd: 6947, brands: 1, by: '제외:다른 영역(시간표)' },
    { kind: '메인배너', cluster: 116, sd: 6967, brands: 1, by: '제외:다른 영역(지도)' },
    { kind: '메인배너', cluster: 117, sd: 6999, brands: 1, by: '제외:다른 영역(강사소개)' },
    { kind: '메인배너', cluster: 119, sd: 7097, brands: 1, by: '제외:다른 영역(팝업)' },
    { kind: '메인배너', cluster: 121, sd: 7386, brands: 1, by: '제외:다른 영역(합격실적 통이미지)' },
    { kind: '메인배너', cluster: 122, sd: 7513, brands: 1, by: '제외:다른 영역(강사소개)' },
    { kind: '메인배너', cluster: 123, sd: 7531, brands: 1, by: '제외:다른 영역(강사소개)' },
    { kind: '메인배너', cluster: 125, sd: 7682, brands: 1, by: '제외:빈 캡처' },
    { kind: '메인배너', cluster: 133, sd: 8831, brands: 1, by: '제외:다른 영역(공지 목록)' },
    { kind: '메인배너', cluster: 134, sd: 8835, brands: 1, by: '제외:다른 영역(강사소개)' },
  ],
};
