// T-104 2단계(한 학원 모양까지 전부) 묶음 (p14-about-bands). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-135): 조사 영역 '학원소개'(0~44) → 학원소개 101~112, '슬로건·제목 띠'(0~5) → 슬로건띠 101~102,
//                 '숫자 카운터 띠'(0~28) → 숫자띠 101~109.
// 모양(배치·칸 수·비율)만 참고했다. 학원 실제 사진·로고·문구는 쓰지 않는다. 빈 값은 그 조각을 빼고 그린다.
//
// 학원소개 군집 → 처리 (45개: 새 모양 12개가 13군집, 같은 모양 19, 제외 13)
//   새 모양: 18→101 19→102 21→103 22→104 23→105 26→106 27→107 32→108 38·35→109 37→110 41→111 42→112
//   같은 모양: 반복 군집 0~17 은 T-109(more/d-people.js 11~22) 가 근거로 쓴 군집 + 기존 1·6·9,
//              20→#19(글·버튼 + 오른쪽 그림), 25→#1(사진 + 글)
//   제외: 14 제목 띠 / 24·33 빈 캡처 / 28 교재 / 29 페이지 제목 띠 / 30 안내문 / 31·39·40 팝업 / 34 하위메뉴 탭
//         36 슬로건띠(슬로건띠#5 모양) / 43 합격실적 / 44 지도
// 슬로건·제목 띠 군집 → 처리 (6개: 새 2, 같은 모양 3, 제외 1)
//   새 모양: 3→101 4→102 / 같은 모양: 0→#4 1→#5 2→#6 (T-108 more/c-bands.js) / 제외: 5 팝업
// 숫자 카운터 띠 군집 → 처리 (29개: 새 모양 9개가 10군집, 같은 모양 6, 제외 13)
//   새 모양: 5→101 6·19→102 8→103 13→104 16→105 21→106 24→107 25→108 28→109
//   같은 모양: 0→#5 1→#4 2→#6 3→#7 4→#8 (T-108) 27→#5(가운데 제목 + 숫자 카드 3칸)
//   제외: 7 특장점 번호 목록 / 9·14 메인배너 / 10 커리큘럼 로드맵 / 11·18·20 팝업 / 12 띠배너 / 15·23 캡처 없음
//         17 후기 / 22 빈 캡처 / 26 과정 단계
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { list, str, head, photos, img } from '../parts.js';
import { 학원소개 } from '../info.js';

const addInputs = (def, more) => { if (def) for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(학원소개, {
  버튼글자: { label: '버튼 글자 (모양 107·110·111·112, 비우면 버튼 없음)', type: 'text', default: '상담 신청하기' },
  링크: { label: '버튼 링크 (비면 전화 걸기)', type: 'link' },
  연혁: { label: '연혁 [{연도, 글}] (모양 109, 비우면 숫자 목록으로)', type: 'list' },
});

const S = (p) => `shots/${p}.jpg`;
const 조 = (kind) => (cluster, sd, brands = 1) => ({ kind, cluster, sd, brands });
const AB = 조('학원소개');
const SL = 조('슬로건·제목 띠');
const ST = 조('숫자 카운터 띠');

// ───────── 공용 조각 ─────────
const hl = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>').replace(/\r?\n/g, '<br>');
const brs = (s) => esc(s).replace(/\r?\n/g, '<br>');
const ext = (href) => (/^https?:/i.test(str(href)) ? ' rel="noopener"' : '');
const arrow = (href) => (/^https?:\/\//i.test(str(href)) ? '↗' : '→');
const defTone = (c, tone) => (isBlank(c.props.바탕) ? tone : '');
/** 버튼: 글자가 있어야 그린다. 링크가 비면 학원 전화 */
const btn = (c, cls = 'fill') => {
  const p = c.props;
  if (isBlank(p.버튼글자)) return '';
  const href = isBlank(p.링크) ? (isBlank(c.academy?.전화) ? '' : telHref(c.academy.전화)) : safeUrl(p.링크);
  return href ? `<a class="a-btn ${cls} p14-btn" href="${esc(href)}"${ext(href)}>${esc(p.버튼글자)}<span aria-hidden="true"> ${arrow(href)}</span></a>` : '';
};
/** "120명+" → ["120", "명+"] */
const splitNum = (s) => { const m = /^\s*([+\-]?[\d][\d.,:~]*)\s*(.*)$/.exec(str(s)); return m ? [m[1], m[2].trim()] : [str(s).trim(), '']; };
const numB = (r, cls = 'p14-n') => `<p class="${cls}"><b>${esc(r.num)}</b>${r.unit ? `<span>${esc(r.unit)}</span>` : ''}</p>`;
const labelP = (v, cls = 'p14-label') => (isBlank(v) ? '' : `<p class="${cls}">${esc(v)}</p>`);

// 학원소개 조각
const feats = (c) => list(c.props.특징).map((f) => (typeof f === 'string' ? { 제목: f } : f ?? {})).filter((f) => !isBlank(f.제목));
const aNums = (c) => list(c.props.숫자).filter((n) => n && !isBlank(n.숫자)).map((n) => {
  const [num, unit] = splitNum(n.숫자);
  return { num, unit, label: str(n.제목), sub: str(n.글), year: str(n.연도) };
});
const pics = (c) => photos(c.props.사진);
const bodyA = (c) => (isBlank(c.props.본문) ? '' : c.atom('본문', 1, { 글: c.props.본문 }));
const fIcon = (f, i, cls = 'p14-ic') => `<span class="${cls}" aria-hidden="true">${esc(isBlank(f.아이콘) ? String(i + 1).padStart(2, '0') : f.아이콘)}</span>`;
const fText = (f, cls = '') => (isBlank(f.글) ? '' : `<p${cls ? ` class="${cls}"` : ''}>${esc(f.글)}</p>`);

// 숫자띠 조각 (학원 실적 {숫자: '12명', 제목, 글} 도 받는다)
const sItems = (p) => list(p.항목).map((r) => {
  if (r == null || typeof r !== 'object' || isBlank(str(r.숫자).trim())) return null;
  const [num, unit] = r.단위 == null ? splitNum(r.숫자) : [str(r.숫자).trim(), str(r.단위)];
  return { num, unit, label: str(r.라벨 ?? r.제목), sub: str(r.글 ?? r.설명 ?? '') };
}).filter(Boolean);
const sTitle = (p, cls = 'p14-st-title', tag = 'h2') => (isBlank(str(p.제목).trim()) ? '' : `<${tag} class="${cls}">${hl(p.제목)}</${tag}>`);
const sHead = (p, cls = '') => {
  const h = `${labelP(p.라벨, 'p14-st-label')}${sTitle(p)}${isBlank(p.소개) ? '' : `<p class="p14-st-sub">${brs(p.소개)}</p>`}`;
  return h ? `<div class="p14-st-head${cls ? ` ${cls}` : ''}">${h}</div>` : '';
};
const labSub = (r) => `${r.label ? `<p class="p14-lab">${esc(r.label)}</p>` : ''}${r.sub ? `<p class="p14-sub">${esc(r.sub)}</p>` : ''}`;
const numVal = (r) => Number.parseFloat(String(r.num).replace(/,/g, ''));

// ═════════════════════════════════════════════════════════
// 학원소개 101~112
// ═════════════════════════════════════════════════════════
const ABOUT = [
  // 군집 18: 번호 붙은 제목("01. 왜 ~인가?") + 들여 쓴 문단. 특징은 02·03… 으로 이어진다
  { id: 101, name: '번호 제목 + 문단', 묶음: '글 위주', usage: 1, source: S('00bd00c06784/p1_s01'), 조사: [AB(18, 6146)],
    html: (c) => {
      const fs = feats(c);
      const first = `<article class="p14-101-it"><p class="p14-101-no" aria-hidden="true">01.</p><div>${head(c)}${bodyA(c)}</div></article>`;
      return c.wrap(`<div class="p14-101-list">${first}${fs.map((f, i) => `<article class="p14-101-it"><p class="p14-101-no" aria-hidden="true">${String(i + 2).padStart(2, '0')}.</p><div><h3>${esc(f.제목)}</h3>${fText(f)}</div></article>`).join('')}</div>`);
    } },
  // 군집 19: 사진 바탕(어둡게) · 가운데 제목 · 큰 기호 + 글자 + 설명이 '+' 로 이어진 공식 4칸
  { id: 102, name: '사진 바탕 + 공식 칸', 묶음: '사진 바탕', usage: 1, source: S('65fcd007445c/p1_s02'), 조사: [AB(19, 26)],
    html: (c) => {
      const ph = pics(c)[0];
      const fs = feats(c).slice(0, 5);
      const cells = fs.map((f, i) => `${i ? '<li class="p14-102-plus" aria-hidden="true">+</li>' : ''}<li class="p14-102-cell">${fIcon(f, i, 'p14-102-ic')}<b>${esc(f.제목)}</b>${fText(f)}</li>`).join('');
      return c.wrap(`${ph ? `<div class="p14-102-bg" aria-hidden="true">${img({ ...ph, 설명: '' })}</div>` : ''}<div class="p14-102-in">${head(c)}${bodyA(c)}${fs.length ? `<ul class="p14-102-eq">${cells}</ul>` : ''}</div>`, defTone(c, 'dark'));
    } },
  // 군집 21: 옅은 색 번짐 바탕 · 가운데 큰 제목 · 가운데 글 · 체크 표시 목록
  { id: 103, name: '가운데 글 + 체크 목록', 묶음: '가운데 정렬', usage: 1, source: S('a711b5b87b5f/p1_s05'), 조사: [AB(21, 1044)],
    html: (c) => {
      const fs = feats(c);
      return c.wrap(`<div class="p14-103-in">${head(c)}${bodyA(c)}${fs.length ? `<ul class="p14-103-checks">${fs.map((f) => `<li><span aria-hidden="true">✓</span><b>${esc(f.제목)}</b>${isBlank(f.글) ? '' : ` <em>${esc(f.글)}</em>`}</li>`).join('')}</ul>` : ''}</div>`);
    } },
  // 군집 22: 형광펜 칠한 제목 · 문단 · 아래 왼쪽 작은 제목 / 오른쪽 단계별(초·중·고) 줄 목록
  { id: 104, name: '형광 제목 + 단계별 줄', 묶음: '글 위주', usage: 1, source: S('586ff67350a5/p1_s01'), 조사: [AB(22, 76)],
    html: (c) => {
      const fs = feats(c);
      const side = labelP(c.props.라벨, 'p14-104-side');
      const rows = fs.length ? `<div class="p14-104-rows${side ? '' : ' solo'}">${side}<dl>${fs.map((f) => `<div><dt>${esc(f.제목)}</dt><dd>${isBlank(f.글) ? '' : esc(f.글)}</dd></div>`).join('')}</dl></div>` : '';
      return c.wrap(`<div class="p14-104-top">${head(c)}${bodyA(c)}</div>${rows}`);
    } },
  // 군집 23: 사진 바탕 큰 판 · 왼쪽 소개 글 / 오른쪽 제목 + 3칸 격자 칸(첫 칸 강조)
  { id: 105, name: '사진 판 + 격자 칸', 묶음: '사진 바탕', usage: 1, source: S('480bfcbf494c/p0_s04'), 조사: [AB(23, 156)],
    html: (c) => {
      const ph = pics(c)[0];
      const fs = feats(c).slice(0, 6);
      return c.wrap(`<div class="p14-105-board">${ph ? `<div class="p14-105-bg" aria-hidden="true">${img({ ...ph, 설명: '' })}</div>` : ''}<div class="p14-105-left"><span class="p14-105-bar" aria-hidden="true"></span>${labelP(c.props.라벨)}${bodyA(c)}</div><div class="p14-105-right">${head(c)}${fs.length ? `<ul class="p14-105-grid">${fs.map((f, i) => `<li${i === 0 ? ' class="on"' : ''}><b>${esc(f.제목)}</b>${fText(f)}</li>`).join('')}</ul>` : ''}</div></div>`);
    } },
  // 군집 26: 대표색 바탕 전체 · 가운데 아주 큰 문장 · 양옆 작은 꼬리말
  { id: 106, name: '대표색 큰 문장 + 양옆 꼬리', 묶음: '색 바탕', usage: 1, source: S('78668aa4accc/p0_s05'), 조사: [AB(26, 637)],
    html: (c) => {
      const fs = feats(c);
      const big = isBlank(c.props.본문) ? '' : `<p class="p14-106-big">${brs(c.props.본문)}</p>`;
      const side = (f, cls) => (f ? `<p class="p14-106-side ${cls}"><span aria-hidden="true">•</span> ${esc(f.제목)}</p>` : '');
      return c.wrap(`<div class="p14-106-in">${side(fs[0], 'l')}<div class="p14-106-mid">${head(c)}${big}</div>${side(fs[1], 'r')}</div>`, defTone(c, 'tone-brand'));
    } },
  // 군집 27: 옅은 색 바탕 · 가운데 작은 머리말 + 큰 제목 · 글 · 숫자 카드 3칸 · 아래 긴 상담 줄
  { id: 107, name: '가운데 제목 + 숫자 카드 + 상담 줄', 묶음: '숫자 함께', usage: 1, source: S('4ef278ba3beb/p0_s02'), 조사: [AB(27, 1159)],
    html: (c) => {
      const ns = aNums(c).slice(0, 4);
      const b = btn(c);
      const name = isBlank(c.academy?.이름) ? '' : `<p><b>${esc(c.academy.이름)}</b>와 함께 시작하세요</p>`;
      return c.wrap(`<div class="p14-107-in">${labelP(c.props.라벨)}${head(c)}${bodyA(c)}${ns.length ? `<div class="p14-107-cards">${ns.map((n) => `<article>${numB(n)}${labSub(n)}</article>`).join('')}</div>` : ''}${b ? `<div class="p14-107-bar">${name}${b}</div>` : ''}</div>`);
    } },
  // 군집 32: 가운데 큰 제목 · 따옴표 문장 · 회색 카드 3칸(제목 → 설명 → 아래 큰 기호)
  { id: 108, name: '인용 문장 + 아래 기호 카드', 묶음: '카드', usage: 1, source: S('34fb00f176ff/p1_s02'), 조사: [AB(32, 4495)],
    html: (c) => {
      const fs = feats(c);
      const q = isBlank(c.props.본문) ? '' : `<blockquote class="p14-108-q">“${brs(c.props.본문)}”</blockquote>`;
      return c.wrap(`<div class="p14-108-top">${head(c)}${q}</div>${fs.length ? `<div class="p14-108-cards">${fs.map((f, i) => `<article><h3>${esc(f.제목)}</h3>${fText(f)}${fIcon(f, i, 'p14-108-ic')}</article>`).join('')}</div>` : ''}`);
    } },
  // 군집 38(·35 팝업 아래 보이는 연혁 줄): 가로 선 위 점 · 큰 연도 · 그 해 이야기 (넘기기)
  { id: 109, name: '연혁 가로 줄', 묶음: '숫자 함께', usage: 2, source: S('32539bd47ce6/p1_s04'), 조사: [AB(38, 6087), AB(35, 5545)],
    html: (c) => {
      const his = list(c.props.연혁).filter((h) => h && !isBlank(h.연도)).map((h) => ({ big: str(h.연도), text: str(h.글) }));
      const items = his.length ? his : aNums(c).map((n) => ({ big: `${n.num}${n.unit}`, text: [n.label, n.sub].filter(Boolean).join(' · ') }));
      return c.wrap(`${head(c)}${bodyA(c)}${items.length ? `<ol class="p14-109-line">${items.map((h) => `<li><span class="p14-109-dot" aria-hidden="true"></span><b>${esc(h.big)}</b>${h.text ? `<p>${brs(h.text)}</p>` : ''}</li>`).join('')}</ol>` : ''}`, defTone(c, 'tone-cream'));
    } },
  // 군집 37: 둥근 큰 판 · 오른쪽 사진이 곡선으로 들어옴 · 왼쪽 제목·글 · 겹친 색 글 상자 · 오른쪽 아래 둥근 버튼
  { id: 110, name: '둥근 판 · 사진 + 겹친 글 상자', 묶음: '사진 함께', usage: 1, source: S('b2789da02ca3/p0_s03'), 조사: [AB(37, 5930)],
    html: (c) => {
      const ph = pics(c)[0];
      const fs = feats(c);
      const b = btn(c, 'p14-110-btn');
      const box = fs.length ? `<div class="p14-110-box"><span class="p14-110-ic" aria-hidden="true">${esc(isBlank(fs[0].아이콘) ? '✦' : fs[0].아이콘)}</span><ul>${fs.map((f) => `<li>${esc(f.제목)}${isBlank(f.글) ? '' : ` — ${esc(f.글)}`}</li>`).join('')}</ul></div>` : '';
      return c.wrap(`<div class="p14-110-card${ph ? '' : ' nophoto'}">${ph ? `<div class="p14-110-ph">${img(ph)}</div>` : ''}<div class="p14-110-txt"><span class="p14-110-bar" aria-hidden="true"></span>${head(c)}${bodyA(c)}${box}</div>${b ? `<div class="p14-110-cta">${b}</div>` : ''}</div>`);
    } },
  // 군집 41: 왼쪽 이름·제목·글·테두리 버튼 / 오른쪽 사진 카드 넘김(사진 아래 짧은 선 + 제목 | 설명 두 칸)
  { id: 111, name: '왼쪽 글 + 사진 카드 넘김', 묶음: '사진 함께', usage: 1, source: S('28a4c8a9e294/p0_s03'), 조사: [AB(41, 6660)],
    html: (c) => {
      const ps = pics(c);
      const fs = feats(c);
      const cards = fs.map((f, i) => { const p = ps.length ? ps[i % ps.length] : null; return `<article>${p ? img(p, 'p14-111-img') : ''}<div class="p14-111-cap"><h3>${esc(f.제목)}</h3>${fText(f)}</div></article>`; }).join('');
      return c.wrap(`<div class="p14-111-split${cards ? '' : ' solo'}"><div class="p14-111-side">${labelP(c.props.라벨 || c.academy?.이름, 'p14-111-name')}${head(c)}${bodyA(c)}${btn(c, 'line')}</div>${cards ? `<div class="p14-111-row">${cards}</div>` : ''}</div>`);
    } },
  // 군집 42: 작은 영문 머리말 · 큰 제목 · 한 줄 글 / 오른쪽 끝 테두리 버튼
  { id: 112, name: '제목 줄 + 오른쪽 버튼', 묶음: '글 위주', usage: 1, source: S('5d9f21e8d03d/p1_s02'), 조사: [AB(42, 6925)],
    html: (c) => {
      const b = btn(c, 'line');
      return c.wrap(`<div class="p14-112-row"><div class="p14-112-txt">${labelP(c.props.라벨)}${head(c)}${bodyA(c)}</div>${b ? `<div class="p14-112-btn">${b}</div>` : ''}</div>`);
    } },
];

const A = '.sec-about';
const ABOUT_CSS = `
${A} .p14-label { margin: 0 0 10px; font-size: var(--label-size, .85rem); font-weight: 700; letter-spacing: var(--label-tracking, .08em); color: var(--brand-text, var(--brand)); text-transform: uppercase; }
${A} .p14-ic { display: inline-flex; align-items: center; justify-content: center; }
${A} .p14-n { margin: 0; line-height: 1.1; }
${A} .p14-n b { font-size: clamp(2rem, 3.6vw, 2.8rem); font-weight: 800; letter-spacing: -.02em; }
${A} .p14-n span { margin-left: 2px; font-size: 1.1rem; font-weight: 700; }
${A} .p14-lab { margin: 8px 0 0; font-weight: 700; }
${A} .p14-sub { margin: 4px 0 0; color: var(--muted); font-size: .85rem; }

/* 101 번호 제목 + 문단 */
${A}.v101 .p14-101-list { display: grid; gap: 36px; max-width: 980px; }
${A}.v101 .p14-101-it { display: grid; grid-template-columns: 72px minmax(0, 1fr); gap: 4px 16px; align-items: baseline; }
${A}.v101 .p14-101-no { margin: 0; color: var(--brand-text, var(--brand)); font-size: clamp(1.6rem, 2.6vw, 2.2rem); font-weight: 800; }
${A}.v101 .sec-head { margin: 0 0 14px; text-align: left; }
${A}.v101 .p14-101-it h3 { margin: 0 0 10px; font-size: clamp(1.3rem, 2.2vw, 1.7rem); }
${A}.v101 .p14-101-it p { margin: 0; color: var(--muted); line-height: 1.9; }

/* 102 사진 바탕 + 공식 칸 */
${A}.v102 { position: relative; overflow: hidden; }
${A}.v102 .p14-102-bg { position: absolute; inset: 0; }
${A}.v102 .p14-102-bg img { width: 100%; height: 100%; object-fit: cover; }
${A}.v102 .p14-102-bg::after { content: ''; position: absolute; inset: 0; background: color-mix(in srgb, var(--bg) 74%, transparent); }
${A}.v102 .p14-102-in { position: relative; text-align: center; }
${A}.v102 .p14-102-in .sec-head { text-align: center; }
${A}.v102 .p14-102-eq { display: flex; justify-content: center; align-items: flex-start; gap: 8px 20px; margin: 40px 0 0; padding: 0; list-style: none; }
${A}.v102 .p14-102-cell { flex: 0 1 180px; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 10px; }
${A}.v102 .p14-102-ic { width: 76px; height: 76px; border-radius: 14px 50% 14px 50%; background: var(--accent, var(--brand)); color: var(--accent-contrast, #fff); font-size: 1.8rem; font-weight: 800; }
${A}.v102 .p14-102-cell b { font-size: clamp(1.3rem, 2.4vw, 1.9rem); font-weight: 800; }
${A}.v102 .p14-102-cell p { margin: 0; color: var(--muted); font-size: .92rem; }
${A}.v102 .p14-102-plus { align-self: center; margin-top: -40px; font-size: 1.8rem; font-weight: 700; opacity: .8; }

/* 103 가운데 글 + 체크 목록 */
${A}.v103 { background-image: radial-gradient(ellipse at 50% 0%, var(--brand-soft), transparent 70%); }
${A}.v103 .p14-103-in { max-width: 920px; margin: 0 auto; text-align: center; }
${A}.v103 .p14-103-in .sec-head { text-align: center; }
${A}.v103 .p14-103-in .sec-head h2 { font-size: clamp(1.8rem, 3.8vw, 3rem); }
${A}.v103 .p14-103-checks { display: inline-grid; gap: 14px; margin: 48px 0 0; padding: 0; list-style: none; text-align: left; }
${A}.v103 .p14-103-checks li { display: flex; flex-wrap: wrap; gap: 4px 10px; align-items: baseline; font-size: 1.05rem; }
${A}.v103 .p14-103-checks span { color: var(--accent-text, var(--brand)); font-weight: 800; }
${A}.v103 .p14-103-checks em { font-style: normal; color: var(--muted); }

/* 104 형광 제목 + 단계별 줄 */
${A}.v104 .p14-104-top { max-width: 820px; margin-left: auto; }
${A}.v104 .p14-104-top .sec-head { text-align: left; }
${A}.v104 .p14-104-top .sec-head h2 { display: inline; padding: 0 .2em; background: linear-gradient(transparent 38%, color-mix(in srgb, var(--accent, var(--brand)) 45%, transparent) 38%); box-decoration-break: clone; -webkit-box-decoration-break: clone; }
${A}.v104 .p14-104-top .sec-head h2 + * { margin-top: 18px; }
${A}.v104 .p14-104-top p { color: var(--muted); line-height: 1.85; }
${A}.v104 .p14-104-rows { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 820px); gap: 32px; margin-top: 56px; }
${A}.v104 .p14-104-rows.solo { grid-template-columns: minmax(0, 820px); justify-content: end; }
${A}.v104 .p14-104-side { margin: 0; font-size: 1.3rem; font-weight: 800; line-height: 1.4; }
${A}.v104 .p14-104-rows dl { margin: 0; }
${A}.v104 .p14-104-rows dl > div { display: grid; grid-template-columns: 90px minmax(0, 1fr); gap: 16px; padding: 22px 0; border-top: 1px solid var(--line); }
${A}.v104 .p14-104-rows dt { color: var(--accent-text, var(--brand)); font-weight: 800; font-size: 1.1rem; }
${A}.v104 .p14-104-rows dd { margin: 0; color: var(--muted); line-height: 1.8; }

/* 105 사진 판 + 격자 칸 */
${A}.v105 .p14-105-board { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: 40px; padding: clamp(32px, 6vw, 96px) clamp(24px, 5vw, 64px); overflow: hidden; border-radius: var(--radius); background: var(--brand-soft); }
${A}.v105 .p14-105-bg { position: absolute; inset: 0; }
${A}.v105 .p14-105-bg img { width: 100%; height: 100%; object-fit: cover; }
${A}.v105 .p14-105-bg::after { content: ''; position: absolute; inset: 0; background: color-mix(in srgb, var(--bg) 78%, transparent); }
${A}.v105 .p14-105-left, ${A}.v105 .p14-105-right { position: relative; min-width: 0; }
${A}.v105 .p14-105-bar { display: block; width: 28px; height: 3px; margin-bottom: 18px; background: var(--brand); }
${A}.v105 .p14-105-left p { line-height: 1.8; }
${A}.v105 .p14-105-right .sec-head { text-align: right; }
${A}.v105 .p14-105-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1px; margin: 0; padding: 0; list-style: none; background: var(--line); border: 1px solid var(--line); }
${A}.v105 .p14-105-grid li { display: flex; flex-direction: column; justify-content: center; gap: 4px; min-height: 96px; padding: 14px 12px; text-align: center; background: color-mix(in srgb, var(--surface) 88%, transparent); }
${A}.v105 .p14-105-grid li:last-child:nth-child(3n+1) { grid-column: span 3; } ${A}.v105 .p14-105-grid li:last-child:nth-child(3n+2) { grid-column: span 2; }
${A}.v105 .p14-105-grid li.on { background: var(--brand); color: var(--brand-contrast, #fff); }
${A}.v105 .p14-105-grid li p { margin: 0; font-size: .82rem; color: var(--muted); }
${A}.v105 .p14-105-grid li.on p { color: inherit; opacity: .85; }

/* 106 대표색 큰 문장 + 양옆 꼬리 */
${A}.v106 .p14-106-in { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 4fr) minmax(0, 1fr); gap: 20px; align-items: center; min-height: 420px; }
${A}.v106 .p14-106-mid { text-align: center; }
${A}.v106 .p14-106-mid .sec-head { text-align: center; margin-bottom: 18px; }
${A}.v106 .p14-106-mid .sec-head h2 { font-size: 1rem; font-weight: 700; letter-spacing: .08em; opacity: .85; }
${A}.v106 .p14-106-big { margin: 0; font-size: clamp(2rem, 5vw, 4rem); font-weight: 800; line-height: 1.15; letter-spacing: -.03em; }
${A}.v106 .p14-106-side { margin: 0; font-size: .78rem; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; }
${A}.v106 .p14-106-side.r { text-align: right; }

/* 107 가운데 제목 + 숫자 카드 + 상담 줄 */
${A}.v107 { background-image: linear-gradient(160deg, var(--brand-soft), transparent 60%); }
${A}.v107 .p14-107-in { max-width: 1000px; margin: 0 auto; text-align: center; }
${A}.v107 .p14-107-in .sec-head { text-align: center; }
${A}.v107 .p14-107-in .sec-head h2 { font-size: clamp(2rem, 4.4vw, 3.2rem); color: var(--accent-text, var(--brand)); }
${A}.v107 .p14-107-in > p, ${A}.v107 .p14-107-in .sec-head + * { color: var(--muted); }
${A}.v107 .p14-107-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; margin-top: 40px; }
${A}.v107 .p14-107-cards article { padding: 28px 16px; border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
${A}.v107 .p14-107-bar { display: flex; flex-wrap: wrap; gap: 12px 20px; align-items: center; justify-content: space-between; margin-top: 14px; padding: 14px 14px 14px 24px; border-radius: 999px; background: var(--surface); box-shadow: var(--shadow); text-align: left; }
${A}.v107 .p14-107-bar p { margin: 0; }
${A}.v107 .p14-107-bar .a-btn { border-radius: 999px; }

/* 108 인용 문장 + 아래 기호 카드 */
${A}.v108 .p14-108-top { max-width: 820px; margin: 0 auto; text-align: center; }
${A}.v108 .p14-108-top .sec-head { text-align: center; }
${A}.v108 .p14-108-q { margin: 0; color: var(--muted); font-size: 1.05rem; line-height: 1.8; }
${A}.v108 .p14-108-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 28px; margin-top: 44px; }
${A}.v108 .p14-108-cards article { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 32px 22px 28px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--bg-alt, var(--brand-soft)); text-align: center; }
${A}.v108 .p14-108-cards h3 { margin: 0; font-size: 1.4rem; }
${A}.v108 .p14-108-cards p { margin: 0; color: var(--muted); font-size: .9rem; }
${A}.v108 .p14-108-ic { margin-top: auto; padding-top: 16px; font-size: 2.4rem; color: var(--text); font-weight: 300; }

/* 109 연혁 가로 줄 */
${A}.v109 .sec-head { text-align: left; }
${A}.v109 .p14-109-line { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(240px, 1fr); gap: 32px; margin: 40px 0 0; padding: 0 0 10px; list-style: none; overflow-x: auto; scroll-snap-type: x proximity; }
${A}.v109 .p14-109-line li { position: relative; padding-top: 34px; scroll-snap-align: start; }
${A}.v109 .p14-109-line li::before { content: ''; position: absolute; top: 7px; left: 0; right: -32px; height: 1.5px; background: var(--text); }
${A}.v109 .p14-109-line li:last-child::before { right: 0; }
${A}.v109 .p14-109-dot { position: absolute; top: 2px; left: 24px; width: 12px; height: 12px; border-radius: 50%; background: var(--text); }
${A}.v109 .p14-109-line b { display: block; font-size: clamp(1.8rem, 2.8vw, 2.4rem); font-weight: 800; line-height: 1.2; }
${A}.v109 .p14-109-line p { margin: 12px 0 0; color: var(--muted); line-height: 1.8; }

/* 110 둥근 판 · 사진 + 겹친 글 상자 */
${A}.v110 .p14-110-card { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); min-height: 520px; overflow: hidden; border-radius: calc(var(--radius) * 2); background: var(--bg-alt, var(--brand-soft)); box-shadow: var(--shadow); }
${A}.v110 .p14-110-card.nophoto { grid-template-columns: minmax(0, 1fr); }
${A}.v110 .p14-110-ph { grid-column: 2; grid-row: 1; position: relative; margin-left: -12%; border-radius: 60% 0 0 0 / 100% 0 0 0; overflow: hidden; }
${A}.v110 .p14-110-ph img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
${A}.v110 .p14-110-txt { grid-column: 1; grid-row: 1; position: relative; z-index: 1; padding: clamp(28px, 4vw, 56px); }
${A}.v110 .p14-110-bar { display: block; width: 36px; height: 3px; margin-bottom: 22px; background: var(--accent, var(--brand)); }
${A}.v110 .sec-head { text-align: left; }
${A}.v110 .p14-110-txt > p, ${A}.v110 .p14-110-txt .sec-head + * { line-height: 1.85; }
${A}.v110 .p14-110-box { display: flex; gap: 20px; align-items: center; margin: 28px -18% 0 0; padding: 22px 28px; border-radius: 0 calc(var(--radius) * 3) calc(var(--radius) * 3) 0; background: var(--brand); color: var(--brand-contrast, #fff); box-shadow: var(--shadow); }
${A}.v110 .p14-110-ic { flex: none; width: 52px; height: 52px; border: 1.5px solid currentColor; border-radius: 50%; font-size: 1.4rem; display: inline-flex; align-items: center; justify-content: center; }
${A}.v110 .p14-110-box ul { margin: 0; padding: 0 0 0 20px; border-left: 1px solid color-mix(in srgb, currentColor 40%, transparent); list-style: none; line-height: 1.75; font-size: .95rem; }
${A}.v110 .p14-110-cta { position: absolute; right: 28px; bottom: 28px; z-index: 2; }
${A}.v110 .p14-110-btn { border-radius: 999px; background: var(--surface); color: var(--text); border-color: var(--surface); box-shadow: var(--shadow); }

/* 111 왼쪽 글 + 사진 카드 넘김 */
${A}.v111 .p14-111-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr); gap: 48px; align-items: center; }
${A}.v111 .p14-111-split.solo { grid-template-columns: minmax(0, 1fr); }
${A}.v111 .p14-111-name { margin: 0 0 14px; font-size: clamp(1.4rem, 2.4vw, 2rem); font-weight: 600; color: var(--muted); letter-spacing: .02em; }
${A}.v111 .sec-head { text-align: left; }
${A}.v111 .sec-head h2 { font-size: 1.25rem; font-weight: 500; color: var(--muted); }
${A}.v111 .p14-111-side p { color: var(--muted); line-height: 1.8; }
${A}.v111 .p14-111-side .a-btn { width: 100%; max-width: 280px; margin-top: 22px; border-radius: 0; }
${A}.v111 .p14-111-row { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(240px, 46%); gap: 28px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 14px; }
${A}.v111 .p14-111-row article { scroll-snap-align: start; min-width: 0; }
${A}.v111 .p14-111-img { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; }
${A}.v111 .p14-111-cap { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 14px; padding-top: 16px; }
${A}.v111 .p14-111-cap h3 { margin: 0; padding-top: 10px; border-top: 3px solid var(--line); font-size: .95rem; }
${A}.v111 .p14-111-cap p { margin: 0; padding-left: 14px; border-left: 1px solid var(--line); color: var(--muted); font-size: .85rem; line-height: 1.7; }

/* 112 제목 줄 + 오른쪽 버튼 */
${A}.v112 .p14-112-row { display: flex; gap: 24px; align-items: flex-end; justify-content: space-between; }
${A}.v112 .p14-112-txt { min-width: 0; }
${A}.v112 .p14-112-txt .p14-label { color: var(--text); }
${A}.v112 .sec-head { text-align: left; margin-bottom: 10px; }
${A}.v112 .sec-head h2 { font-size: clamp(1.8rem, 3.6vw, 2.6rem); }
${A}.v112 .p14-112-txt p { margin: 0; color: var(--muted); }
${A}.v112 .p14-112-btn .a-btn { border-radius: 6px; min-height: 40px; color: var(--text); border-color: var(--text); font-size: .9rem; }

@media (max-width: 900px) {
  ${A}.v105 .p14-105-board, ${A}.v111 .p14-111-split { grid-template-columns: minmax(0, 1fr); }
  ${A}.v105 .p14-105-right .sec-head { text-align: left; }
  ${A}.v104 .p14-104-rows { grid-template-columns: minmax(0, 1fr); gap: 16px; }
}
@media (max-width: 720px) {
  ${A}.v101 .p14-101-it { grid-template-columns: minmax(0, 1fr); }
  ${A}.v101 .p14-101-list { gap: 28px; }
  ${A}.v102 .p14-102-eq { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px 12px; }
  ${A}.v102 .p14-102-plus { display: none; }
  ${A}.v102 .p14-102-ic { width: 60px; height: 60px; font-size: 1.4rem; }
  ${A}.v103 .p14-103-checks { margin-top: 32px; }
  ${A}.v104 .p14-104-rows dl > div { grid-template-columns: minmax(0, 1fr); gap: 4px; padding: 16px 0; }
  ${A}.v105 .p14-105-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  ${A}.v105 .p14-105-grid li:last-child:nth-child(n) { grid-column: auto; } ${A}.v105 .p14-105-grid li:last-child:nth-child(odd) { grid-column: span 2; }
  ${A}.v106 .p14-106-in { grid-template-columns: minmax(0, 1fr); min-height: 300px; }
  ${A}.v106 .p14-106-side { display: none; }
  ${A}.v109 .p14-109-line { grid-auto-flow: row; grid-auto-columns: auto; gap: 24px; overflow: visible; padding: 0; }
  ${A}.v109 .p14-109-line li { padding: 0 0 0 30px; }
  ${A}.v109 .p14-109-line li::before { top: 6px; bottom: -24px; left: 5px; right: auto; width: 1.5px; height: auto; }
  ${A}.v109 .p14-109-line li:last-child::before { bottom: 0; }
  ${A}.v109 .p14-109-dot { top: 6px; left: 0; }
  ${A}.v110 .p14-110-card { grid-template-columns: minmax(0, 1fr); min-height: 0; }
  ${A}.v110 .p14-110-ph { grid-column: 1; grid-row: 1; margin: 0; aspect-ratio: 4 / 3; border-radius: 0 0 0 40% / 0 0 0 22%; }
  ${A}.v110 .p14-110-txt { grid-row: 2; padding: 24px 20px 88px; }
  ${A}.v110 .p14-110-card.nophoto .p14-110-txt { grid-row: 1; }
  ${A}.v110 .p14-110-box { margin-right: 0; padding: 18px; gap: 14px; border-radius: var(--radius); }
  ${A}.v110 .p14-110-ic { width: 40px; height: 40px; font-size: 1.1rem; }
  ${A}.v110 .p14-110-box ul { padding-left: 14px; }
  ${A}.v110 .p14-110-cta { right: 20px; bottom: 20px; }
  ${A}.v111 .p14-111-row { grid-auto-columns: 82%; gap: 16px; }
  ${A}.v112 .p14-112-row { flex-direction: column; align-items: flex-start; }
}
`;

// ═════════════════════════════════════════════════════════
// 슬로건띠 101~102
// ═════════════════════════════════════════════════════════
/** 제목: *표시* 가 있으면 그것을, 없으면 둘째 줄부터를 강조한다 */
const slTitle = (t) => {
  const s = str(t);
  if (s.includes('*')) return hl(s);
  const [first, ...rest] = s.split(/\r?\n/);
  return `${esc(first)}${rest.length ? `<br><em>${rest.map(esc).join('<br>')}</em>` : ''}`;
};
const firstPara = (s) => str(s).split(/\r?\n\s*\r?\n/).map((x) => x.trim()).filter(Boolean)[0] ?? '';
const SLOGAN = [
  // 군집 3: 그림 바탕 · 양옆 줄 달린 작은 머리말 · 가운데 큰 두 줄 문장(강조 말은 색 띠) · 아래 둥근 화살표 단추
  { id: 101, name: '가운데 큰 문장 + 강조 띠 + 화살표', 묶음: '가운데 정렬', usage: 1, source: S('1248babcfcd3/p0_s05'), 조사: [SL(3, 5489)],
    html: (c) => {
      const p = c.props;
      const down = isBlank(p.링크) ? '' : `<a class="p14-s101-down" href="${esc(safeUrl(p.링크))}"${ext(p.링크)} aria-label="${esc(isBlank(p.링크글자) ? '자세히 보기' : p.링크글자)}"><span aria-hidden="true"></span></a>`;
      return c.wrap(`<div class="p14-s101-in">${isBlank(p.라벨) ? '' : `<p class="p14-s101-label"><span>${esc(p.라벨)}</span></p>`}<h2 class="p14-s101-title">${slTitle(p.제목)}</h2>${down}</div>`);
    } },
  // 군집 4: 따뜻한 옅은 바탕 · 왼쪽 작은 영문 머리말 + 가는 큰 제목(가운데 줄 강조색) / 오른쪽 한쪽 모서리만 크게 둥근 사진
  { id: 102, name: '가는 큰 제목 + 오른쪽 사진', 묶음: '사진 함께', usage: 1, source: S('b2789da02ca3/p1_s01'), 조사: [SL(4, 5938)],
    html: (c) => {
      const p = c.props;
      const ph = photos(p.사진)[0];
      const sub = firstPara(p.글);
      return c.wrap(`<div class="p14-s102-split${ph ? '' : ' solo'}"><div class="p14-s102-txt">${isBlank(p.라벨) ? '' : `<p class="p14-s102-label">${esc(p.라벨)}</p>`}<h2 class="p14-s102-title">${slTitle(p.제목)}</h2>${sub ? `<p class="p14-s102-sub">${brs(sub)}</p>` : ''}</div>${ph ? `<div class="p14-s102-ph">${img(ph)}</div>` : ''}</div>`, defTone(c, 'tone-cream'));
    } },
];
const SL_ = '.sec-slogan';
const SLOGAN_CSS = `
/* 101 가운데 큰 문장 + 강조 띠 + 화살표 */
${SL_}.v101 { background-image: radial-gradient(ellipse at 15% 100%, var(--brand-soft), transparent 55%), radial-gradient(ellipse at 85% 0%, color-mix(in srgb, var(--accent, var(--brand)) 14%, transparent), transparent 55%); }
${SL_}.v101 .p14-s101-in { display: flex; flex-direction: column; align-items: center; text-align: center; }
${SL_}.v101 .p14-s101-label { display: flex; align-items: center; gap: 18px; width: min(100%, 720px); margin: 0 0 18px; color: var(--brand-text, var(--brand)); font-weight: 800; letter-spacing: .06em; }
${SL_}.v101 .p14-s101-label::before, ${SL_}.v101 .p14-s101-label::after { content: ''; flex: 1; height: 2px; background: currentColor; opacity: .5; }
${SL_}.v101 .p14-s101-title { margin: 0; font-size: clamp(1.8rem, 4.4vw, 3.4rem); font-weight: 900; line-height: 1.35; letter-spacing: -.03em; }
${SL_}.v101 .p14-s101-title em { display: inline-block; margin: 6px 0; padding: 0 .35em; border-radius: 999px; background: var(--accent, var(--brand)); color: var(--accent-contrast, #fff); font-style: normal; transform: rotate(-1.5deg); }
${SL_}.v101 .p14-s101-down { display: inline-flex; align-items: center; justify-content: center; width: 120px; height: 44px; margin-top: 28px; border-radius: 999px; background: var(--accent, var(--brand)); box-shadow: var(--shadow); }
${SL_}.v101 .p14-s101-down span { width: 14px; height: 14px; margin-top: -8px; border: solid var(--accent-contrast, #fff); border-width: 0 3px 3px 0; transform: rotate(45deg); }

/* 102 가는 큰 제목 + 오른쪽 사진 */
${SL_}.v102 .p14-s102-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(28px, 6vw, 96px); align-items: center; }
${SL_}.v102 .p14-s102-split.solo { grid-template-columns: minmax(0, 1fr); }
${SL_}.v102 .p14-s102-label { margin: 0 0 18px; font-size: .72rem; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
${SL_}.v102 .p14-s102-title { margin: 0; font-size: clamp(2rem, 4vw, 3.2rem); font-weight: 400; line-height: 1.35; letter-spacing: -.02em; }
${SL_}.v102 .p14-s102-title em { font-style: normal; color: var(--accent-text, var(--brand)); }
${SL_}.v102 .p14-s102-sub { margin: 22px 0 0; color: var(--muted); line-height: 1.8; }
${SL_}.v102 .p14-s102-ph img { display: block; width: 100%; aspect-ratio: 16 / 11; object-fit: cover; border-radius: 30% 6px 6px 6px / 40% 6px 6px 6px; }
@media (max-width: 720px) {
  ${SL_}.v101 .p14-s101-label { gap: 10px; font-size: .85rem; }
  ${SL_}.v102 .p14-s102-split { grid-template-columns: minmax(0, 1fr); }
}
`;

// ═════════════════════════════════════════════════════════
// 숫자띠 101~109
// ═════════════════════════════════════════════════════════
const flip = (s) => [...str(s)].map((ch) => (/\d/.test(ch) ? `<span class="p14-fd">${ch}</span>` : `<span class="p14-fs">${esc(ch)}</span>`)).join('');
const ringPct = (r, i) => { const v = numVal(r); return /%/.test(r.unit) && v > 0 && v <= 100 ? Math.round(v) : [78, 62, 86, 70, 92, 55][i % 6]; };
const STATS = [
  // 군집 5: 가운데 제목 · 첫 숫자를 검은 숫자판 칸에 한 자씩 · 아래 나머지 숫자 줄
  { id: 101, name: '숫자판 카운터 크게', 묶음: '가운데 정렬', usage: 1, source: S('38e38dcd1788/p2_s13'), 조사: [ST(5, 901)],
    html: (c) => {
      const [f, ...rest] = sItems(c.props).slice(0, 5);
      return c.wrap(`${sHead(c.props, 'center')}${f ? `<div class="p14-101-board"><p class="p14-flip" aria-label="${esc(`${f.num}${f.unit}`)}"><span aria-hidden="true">${flip(f.num)}${f.unit ? `<span class="p14-fu">${esc(f.unit)}</span>` : ''}</span></p>${labSub(f)}</div>` : ''}${rest.length ? `<ul class="p14-101-rest">${rest.map((r) => `<li>${r.label ? `<span>${esc(r.label)}</span>` : ''}${numB(r)}</li>`).join('')}</ul>` : ''}`);
    } },
  // 군집 6(·19): 왼쪽 기준 말 + 아주 큰 색 숫자 / 오른쪽 나머지 숫자 글 두 단 · 아래 가운데 버튼
  { id: 102, name: '왼쪽 큰 숫자 + 오른쪽 두 단', 묶음: '좌우 나눔', usage: 2, source: S('9dd0b4b3d037/p0_s13'), 조사: [ST(6, 57), ST(19, 6255)],
    html: (c) => {
      const [f, ...rest] = sItems(c.props).slice(0, 5);
      const b = btn(c);
      return c.wrap(`<div class="p14-102-split${rest.length ? '' : ' solo'}"><div class="p14-102-main">${labelP(c.props.라벨, 'p14-st-label')}${sTitle(c.props, 'p14-102-title', 'h2')}${f ? `<p class="p14-102-big"><b>${esc(f.num)}</b>${f.unit ? `<span>${esc(f.unit)}</span>` : ''}</p>${labSub(f)}` : ''}</div>${rest.length ? `<div class="p14-102-cols">${rest.map((r) => `<div><h3>${esc(r.label || `${r.num}${r.unit}`)}</h3>${r.label ? numB(r) : ''}${r.sub ? `<p class="p14-sub">${esc(r.sub)}</p>` : ''}</div>`).join('')}</div>` : ''}</div>${b ? `<p class="p14-btnrow">${b}</p>` : ''}`);
    } },
  // 군집 8: 가운데 세로로 쌓인 큰 숫자 · 첫 숫자는 기울어진 색 판 위, 아래로 갈수록 옅게
  { id: 103, name: '세로로 쌓인 큰 숫자', 묶음: '가운데 정렬', usage: 1, source: S('78668aa4accc/p0_s10'), 조사: [ST(8, 642)],
    html: (c) => {
      const it = sItems(c.props).slice(0, 5);
      return c.wrap(`${sHead(c.props, 'center')}<ol class="p14-103-stack">${it.map((r, i) => `<li class="k${Math.min(i, 3)}">${numB(r)}${r.label ? `<p class="p14-lab">${esc(r.label)}</p>` : ''}</li>`).join('')}</ol>`);
    } },
  // 군집 13: 가운데 머리말 · 왼쪽 어두운 큰 카드(첫 숫자) / 오른쪽 작은 카드 줄(번호 · 라벨 · 숫자 오른쪽)
  { id: 104, name: '큰 숫자 카드 + 옆 숫자 줄', 묶음: '카드형', usage: 1, source: S('c03055fabb9f/p0_s02'), 조사: [ST(13, 4971)],
    html: (c) => {
      const [f, ...rest] = sItems(c.props).slice(0, 4);
      return c.wrap(`${sHead(c.props, 'center')}${f ? `<div class="p14-104-grid${rest.length ? '' : ' solo'}"><article class="p14-104-lead">${f.sub ? `<p class="p14-104-tag">${esc(f.sub)}</p>` : ''}${numB(f, 'p14-104-big')}${f.label ? `<h3>${esc(f.label)}</h3>` : ''}</article>${rest.length ? `<div class="p14-104-list">${rest.map((r, i) => `<article><div><p class="p14-104-no">${String(i + 2).padStart(2, '0')}</p>${r.label ? `<h3>${esc(r.label)}</h3>` : ''}${r.sub ? `<p class="p14-sub">${esc(r.sub)}</p>` : ''}</div>${numB(r)}</article>`).join('')}</div>` : ''}</div>` : ''}`);
    } },
  // 군집 16: 어두운 바탕 · 진행 고리 4칸(고리 안 숫자·라벨) · 아래 가운데 제목
  { id: 105, name: '어두운 바탕 진행 고리', 묶음: '어두운 바탕', usage: 1, source: S('e7300e81f4c6/p0_s07'), 조사: [ST(16, 5630)],
    html: (c) => {
      const it = sItems(c.props).slice(0, 4);
      return c.wrap(`<ul class="p14-105-rings n${it.length}">${it.map((r, i) => `<li class="c${i % 4}" style="--p:${ringPct(r, i)}"><div>${numB(r)}${r.label ? `<p class="p14-lab">${esc(r.label)}</p>` : ''}</div></li>`).join('')}</ul>${sHead(c.props, 'center p14-105-head')}`, defTone(c, 'dark'));
    } },
  // 군집 21: 가로 카드 줄 · 왼쪽 숫자 + 두 줄 제목 + 짧은 선 + 설명 / 오른쪽 사진
  { id: 106, name: '숫자 글 + 사진 가로 카드', 묶음: '사진 함께', usage: 1, source: S('5d9f21e8d03d/p1_s04'), 조사: [ST(21, 6927)],
    html: (c) => {
      const it = sItems(c.props).slice(0, 4);
      const ps = photos(c.props.사진);
      return c.wrap(`${sHead(c.props)}<div class="p14-106-list">${it.map((r, i) => { const p = ps.length ? ps[i % ps.length] : null; return `<article class="${p ? '' : 'nophoto'}"><div class="p14-106-txt">${numB(r)}${r.label ? `<h3>${esc(r.label)}</h3>` : ''}<span class="p14-106-dash" aria-hidden="true"></span>${r.sub ? `<p class="p14-sub">${esc(r.sub)}</p>` : ''}</div>${p ? `<div class="p14-106-ph">${img(p)}</div>` : ''}</article>`; }).join('')}</div>`);
    } },
  // 군집 24: 어두운 바탕 · 왼쪽 머리말 + 두 줄 제목 · 테두리 카드 4칸(마지막 카드만 색 칠)
  { id: 107, name: '어두운 테두리 카드 · 끝 강조', 묶음: '어두운 바탕', usage: 1, source: S('3cbbfb9c146c/p0_s11'), 조사: [ST(24, 7287)],
    html: (c) => {
      const it = sItems(c.props).slice(0, 4);
      return c.wrap(`${sHead(c.props)}<div class="p14-107-cards n${it.length}">${it.map((r) => `<article>${numB(r)}${labSub(r)}</article>`).join('')}</div>`, defTone(c, 'dark'));
    } },
  // 군집 25: 왼쪽 큰 제목 + 글 / 오른쪽 두 줄로 엇갈린 흰 숫자 카드
  { id: 108, name: '왼쪽 글 + 엇갈린 숫자 카드', 묶음: '좌우 나눔', usage: 1, source: S('3cbbfb9c146c/p1_s09'), 조사: [ST(25, 7303)],
    html: (c) => {
      const it = sItems(c.props).slice(0, 6);
      const h = sHead(c.props);
      return c.wrap(`<div class="p14-108-split${h ? '' : ' solo'}">${h}<div class="p14-108-cards">${it.map((r) => `<article>${numB(r)}${labSub(r)}</article>`).join('')}</div></div>`, defTone(c, 'tone-cream'));
    } },
  // 군집 28: 사진 바탕 어두운 판 · 왼쪽 아주 큰 숫자 + 설명 · 짧은 선 · 제목·글·버튼 / 아래 세로선 4칸 숫자
  { id: 109, name: '사진 바탕 초대형 숫자 + 4칸', 묶음: '사진 바탕', usage: 1, source: S('6ead4f6e4ff2/p0_s01'), 조사: [ST(28, 8841)],
    html: (c) => {
      const it = sItems(c.props).slice(0, 4);
      const f = it[0];
      const ph = photos(c.props.사진)[0];
      const b = btn(c);
      return c.wrap(`<div class="p14-109-top">${ph ? `<div class="p14-109-bg" aria-hidden="true">${img({ ...ph, 설명: '' })}</div>` : ''}<div class="p14-109-in">${labelP(c.props.라벨, 'p14-st-label')}${f ? `<p class="p14-109-big"><b>${esc(f.num)}</b>${f.unit ? `<span>${esc(f.unit)}</span>` : ''}</p>${f.label ? `<p class="p14-109-cap">${esc(f.label)}</p>` : ''}` : ''}<span class="p14-109-bar" aria-hidden="true"></span>${sTitle(c.props)}${isBlank(c.props.소개) ? '' : `<p class="p14-st-sub">${brs(c.props.소개)}</p>`}${b}</div></div>${it.length > 1 ? `<div class="p14-109-row n${it.length}">${it.map((r) => `<div>${numB(r)}${r.label ? `<p class="p14-lab">${esc(r.label)}</p>` : ''}</div>`).join('')}</div>` : ''}`, defTone(c, 'dark'));
    } },
];
// 숫자띠: 새 입력 없음 (라벨·제목·소개·사진·버튼글자·링크는 기존 것을 쓴다)

const T = '.sec-stats';
const STATS_CSS = `
${T} .p14-st-head { margin-bottom: clamp(28px, 4vw, 48px); }
${T} .p14-st-head.center { text-align: center; max-width: 760px; margin-left: auto; margin-right: auto; }
${T} .p14-st-label { margin: 0 0 12px; font-size: var(--label-size, .85rem); font-weight: 700; letter-spacing: var(--label-tracking, .08em); color: var(--brand-text, var(--brand)); text-transform: uppercase; }
${T} .p14-st-title { margin: 0; font-size: clamp(1.7rem, 3.2vw, 2.5rem); font-weight: 800; line-height: 1.3; letter-spacing: -.02em; }
${T} .p14-st-title em { font-style: normal; color: var(--accent-text, var(--brand-text, var(--brand))); }
${T} .p14-st-sub { margin: 14px 0 0; color: var(--muted); line-height: 1.75; }
${T} .p14-n { margin: 0; line-height: 1.1; }
${T} .p14-n b { font-size: clamp(2rem, 3.4vw, 2.8rem); font-weight: 800; letter-spacing: -.02em; }
${T} .p14-n span { margin-left: 2px; font-size: 1.05rem; font-weight: 700; }
${T} .p14-lab { margin: 8px 0 0; font-weight: 700; }
${T} .p14-sub { margin: 4px 0 0; color: var(--muted); font-size: .85rem; }
${T} .p14-btnrow { margin: 36px 0 0; text-align: center; }

/* 101 숫자판 카운터 크게 */
${T}.v101 .p14-101-board { text-align: center; }
${T}.v101 .p14-flip { display: inline-flex; margin: 0; padding: 14px; border-radius: 10px; background: var(--dark-bg); box-shadow: var(--shadow); }
${T}.v101 .p14-flip > span { display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-end; gap: 6px; }
${T}.v101 .p14-fd { position: relative; display: inline-flex; align-items: center; justify-content: center; width: clamp(40px, 6vw, 64px); height: clamp(58px, 8.6vw, 92px); border-radius: 6px; background: linear-gradient(var(--dark-surface) 50%, color-mix(in srgb, var(--dark-surface) 80%, #000) 50%); color: var(--dark-text); font-size: clamp(1.8rem, 4.6vw, 3.4rem); font-weight: 800; }
${T}.v101 .p14-fd::after { content: ''; position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: rgba(0, 0, 0, .5); }
${T}.v101 .p14-fs, ${T}.v101 .p14-fu { color: var(--dark-text); font-size: clamp(1.4rem, 3.4vw, 2.4rem); font-weight: 800; line-height: 1; }
${T}.v101 .p14-fu { margin-left: 4px; font-size: clamp(1.1rem, 2.4vw, 1.6rem); }
${T}.v101 .p14-101-board .p14-lab { margin-top: 16px; font-size: 1.1rem; }
${T}.v101 .p14-101-rest { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; margin: 32px 0 0; padding: 0; list-style: none; }
${T}.v101 .p14-101-rest li { display: flex; align-items: baseline; gap: 10px; padding: 10px 20px; border-radius: 999px; background: var(--brand-soft); }
${T}.v101 .p14-101-rest span { color: var(--muted); font-size: .9rem; font-weight: 700; }
${T}.v101 .p14-101-rest .p14-n b { font-size: 1.4rem; color: var(--brand-text, var(--brand)); }
${T}.v101 .p14-101-rest .p14-n span { font-size: .9rem; color: var(--brand-text, var(--brand)); }

/* 102 왼쪽 큰 숫자 + 오른쪽 두 단 */
${T}.v102 .p14-102-split { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 48px; align-items: center; }
${T}.v102 .p14-102-split.solo { grid-template-columns: minmax(0, 1fr); }
${T}.v102 .p14-102-title { margin: 0; font-size: clamp(1.2rem, 2vw, 1.6rem); font-weight: 700; }
${T}.v102 .p14-102-title em { font-style: normal; }
${T}.v102 .p14-102-big { margin: 10px 0 0; line-height: 1; color: var(--accent-text, var(--brand)); }
${T}.v102 .p14-102-big b { font-size: clamp(3.4rem, 8vw, 6.4rem); font-weight: 900; letter-spacing: -.04em; }
${T}.v102 .p14-102-big span { margin-left: 6px; font-size: clamp(1.2rem, 2.2vw, 1.8rem); font-weight: 800; color: var(--text); }
${T}.v102 .p14-102-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px 32px; }
${T}.v102 .p14-102-cols h3 { margin: 0 0 8px; font-size: 1.2rem; }
${T}.v102 .p14-102-cols .p14-n b { font-size: 1.6rem; color: var(--brand-text, var(--brand)); }

/* 103 세로로 쌓인 큰 숫자 */
${T}.v103 .p14-103-stack { display: flex; flex-direction: column; align-items: center; gap: 4px; margin: 0; padding: 0; list-style: none; text-align: center; }
${T}.v103 .p14-103-stack .p14-n b { font-size: clamp(3.4rem, 9vw, 6.6rem); font-weight: 900; letter-spacing: -.04em; }
${T}.v103 .p14-103-stack .p14-n span { font-size: clamp(1.3rem, 2.6vw, 2rem); }
${T}.v103 .p14-103-stack .p14-lab { margin: 0 0 10px; font-size: .9rem; color: var(--muted); }
${T}.v103 .p14-103-stack li.k0 { padding: 18px clamp(28px, 5vw, 64px) 14px; margin-bottom: 16px; border-radius: 18px; background: linear-gradient(140deg, var(--brand), color-mix(in srgb, var(--brand) 60%, var(--dark-bg))); color: var(--brand-contrast, #fff); transform: rotate(-3deg) skewX(-3deg); box-shadow: var(--shadow); }
${T}.v103 .p14-103-stack li.k0 .p14-lab { color: inherit; opacity: .85; margin-bottom: 0; }
/* 아래로 갈수록 옅게 — 숫자만 살짝 옅게 하고 글자 대비는 4.5:1 이상 지킨다 */
${T}.v103 .p14-103-stack li.k1 .p14-n { color: color-mix(in srgb, var(--text) 88%, var(--bg)); }
${T}.v103 .p14-103-stack li.k2 .p14-n { color: color-mix(in srgb, var(--text) 78%, var(--bg)); }
${T}.v103 .p14-103-stack li.k3 .p14-n { color: color-mix(in srgb, var(--text) 70%, var(--bg)); }
${T}.v103 .p14-103-stack li:not(.k0) .p14-lab { color: var(--text); opacity: .8; }

/* 104 큰 숫자 카드 + 옆 숫자 줄 */
${T}.v104 .p14-104-grid { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 16px; }
${T}.v104 .p14-104-grid.solo { grid-template-columns: minmax(0, 1fr); }
${T}.v104 .p14-104-lead { position: relative; overflow: hidden; display: flex; flex-direction: column; justify-content: center; padding: clamp(28px, 4vw, 48px); border-radius: calc(var(--radius) * 1.5); background: linear-gradient(140deg, var(--dark-bg), color-mix(in srgb, var(--brand) 45%, var(--dark-bg))); color: var(--dark-text); }
${T}.v104 .p14-104-lead::after { content: ''; position: absolute; right: -60px; top: -60px; width: 220px; height: 220px; border-radius: 50%; background: rgba(255, 255, 255, .06); }
${T}.v104 .p14-104-tag { margin: 0 0 14px; font-size: .78rem; font-weight: 700; letter-spacing: .12em; opacity: .75; }
${T}.v104 .p14-104-big b { font-size: clamp(4rem, 9vw, 6.6rem); font-weight: 900; letter-spacing: -.05em; }
${T}.v104 .p14-104-big span { vertical-align: top; font-size: 1.4rem; }
${T}.v104 .p14-104-lead h3 { margin: 18px 0 0; font-size: 1.25rem; color: inherit; }
${T}.v104 .p14-104-list { display: grid; gap: 12px; }
${T}.v104 .p14-104-list article { display: flex; gap: 16px; align-items: center; justify-content: space-between; padding: 20px 24px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--bg-alt, var(--brand-soft)); }
${T}.v104 .p14-104-no { margin: 0 0 4px; font-size: .72rem; font-weight: 800; letter-spacing: .1em; color: var(--brand-text, var(--brand)); }
${T}.v104 .p14-104-list h3 { margin: 0; font-size: 1rem; }
${T}.v104 .p14-104-list .p14-n { flex: none; }
${T}.v104 .p14-104-list .p14-n b { font-size: 1.9rem; }
${T}.v104 .p14-104-list .p14-n span { font-size: .8rem; color: var(--brand-text, var(--brand)); }

/* 105 어두운 바탕 진행 고리 */
${T}.v105 .p14-105-rings { display: grid; grid-template-columns: repeat(var(--n, 4), minmax(0, 1fr)); gap: clamp(16px, 3vw, 40px); margin: 0; padding: 0; list-style: none; }
${T}.v105 .p14-105-rings.n1 { --n: 1; max-width: 260px; margin: 0 auto; } ${T}.v105 .p14-105-rings.n2 { --n: 2; max-width: 560px; margin: 0 auto; } ${T}.v105 .p14-105-rings.n3 { --n: 3; }
${T}.v105 .p14-105-rings li { --c: var(--brand); position: relative; display: flex; align-items: center; justify-content: center; aspect-ratio: 1; text-align: center; }
${T}.v105 .p14-105-rings li.c1 { --c: var(--accent, var(--brand)); } ${T}.v105 .p14-105-rings li.c2 { --c: color-mix(in srgb, var(--brand) 55%, var(--accent, #fff)); } ${T}.v105 .p14-105-rings li.c3 { --c: color-mix(in srgb, var(--accent, var(--brand)) 60%, #fff); }
${T}.v105 .p14-105-rings li::before { content: ''; position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(var(--c) calc(var(--p) * 1%), rgba(255, 255, 255, .14) 0); -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 9px), #000 calc(100% - 8px)); mask: radial-gradient(farthest-side, transparent calc(100% - 9px), #000 calc(100% - 8px)); }
${T}.v105 .p14-105-rings li > div { position: relative; padding: 0 12%; }
/* 고리 색은 그대로, 글자는 바탕 글자색 쪽으로 섞어 어두운 바탕에서도 4.5:1 이상 */
${T}.v105 .p14-105-rings .p14-n { color: color-mix(in srgb, var(--c) 30%, var(--text)); }
${T}.v105 .p14-105-rings .p14-n b { font-size: clamp(1.6rem, 3vw, 2.4rem); }
${T}.v105 .p14-105-rings .p14-lab { margin-top: 6px; font-weight: 500; font-size: .9rem; color: var(--text); opacity: .85; }
${T}.v105 .p14-105-head { margin: clamp(32px, 5vw, 56px) auto 0; }

/* 106 숫자 글 + 사진 가로 카드 */
${T}.v106 .p14-106-list { display: grid; gap: 18px; }
${T}.v106 .p14-106-list article { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.7fr); overflow: hidden; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
${T}.v106 .p14-106-list article.nophoto { grid-template-columns: minmax(0, 1fr); }
${T}.v106 .p14-106-txt { padding: clamp(22px, 3vw, 36px); }
${T}.v106 .p14-106-txt h3 { margin: 6px 0 0; font-size: 1.35rem; color: var(--accent-text, var(--brand)); }
${T}.v106 .p14-106-dash { display: block; width: 14px; height: 2px; margin: 18px 0 12px; background: var(--muted); }
${T}.v106 .p14-106-txt .p14-sub { font-size: .95rem; line-height: 1.7; }
${T}.v106 .p14-106-ph { position: relative; min-height: 220px; }
${T}.v106 .p14-106-ph img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }

/* 107 어두운 테두리 카드 · 끝 강조 */
${T}.v107 .p14-107-cards { display: grid; grid-template-columns: repeat(var(--n, 4), minmax(0, 1fr)); gap: 14px; }
${T}.v107 .p14-107-cards.n1 { --n: 1; } ${T}.v107 .p14-107-cards.n2 { --n: 2; } ${T}.v107 .p14-107-cards.n3 { --n: 3; }
${T}.v107 .p14-107-cards article { padding: 24px 20px; border: 1px solid color-mix(in srgb, var(--text) 30%, transparent); border-radius: calc(var(--radius) * 1.2); }
${T}.v107 .p14-107-cards .p14-n b { color: var(--accent-text, var(--accent, var(--brand))); }
${T}.v107 .p14-107-cards article:last-child:not(:first-child) { border-color: var(--accent, var(--brand)); background: var(--accent, var(--brand)); color: var(--accent-contrast, #fff); }
${T}.v107 .p14-107-cards article:last-child:not(:first-child) .p14-n b, ${T}.v107 .p14-107-cards article:last-child:not(:first-child) .p14-sub { color: inherit; }
${T}.v107 .p14-107-cards .p14-lab { font-size: .9rem; }

/* 108 왼쪽 글 + 엇갈린 숫자 카드 */
${T}.v108 .p14-108-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(28px, 5vw, 64px); align-items: start; }
${T}.v108 .p14-108-split.solo { grid-template-columns: minmax(0, 1fr); }
${T}.v108 .p14-108-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 18px; padding-bottom: 28px; }
${T}.v108 .p14-108-cards article { padding: 24px; border-radius: calc(var(--radius) * 1.2); background: var(--surface); box-shadow: var(--shadow); }
${T}.v108 .p14-108-cards article:nth-child(even) { transform: translateY(28px); }
${T}.v108 .p14-108-cards .p14-n b { font-size: 2rem; }
${T}.v108 .p14-108-cards .p14-lab { margin-top: 18px; font-weight: 500; color: var(--muted); }

/* 109 사진 바탕 초대형 숫자 + 4칸 */
${T}.v109 .p14-109-top { position: relative; overflow: hidden; padding: clamp(40px, 7vw, 96px) clamp(20px, 4vw, 48px); border-radius: var(--radius); }
${T}.v109 .p14-109-bg { position: absolute; inset: 0; }
${T}.v109 .p14-109-bg img { width: 100%; height: 100%; object-fit: cover; }
${T}.v109 .p14-109-bg::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, color-mix(in srgb, var(--bg) 88%, transparent), color-mix(in srgb, var(--bg) 40%, transparent)), linear-gradient(transparent 50%, var(--bg)); }
${T}.v109 .p14-109-in { position: relative; max-width: 560px; }
${T}.v109 .p14-109-big { margin: 0; line-height: .95; }
${T}.v109 .p14-109-big b { font-size: clamp(4.2rem, 11vw, 8.4rem); font-weight: 900; letter-spacing: -.05em; }
${T}.v109 .p14-109-big span { margin-left: 4px; font-size: clamp(1.6rem, 3vw, 2.6rem); font-weight: 800; color: var(--accent, var(--brand)); }
${T}.v109 .p14-109-cap { margin: 14px 0 0; font-weight: 700; font-size: .95rem; }
${T}.v109 .p14-109-bar { display: block; width: 36px; height: 2px; margin: 32px 0 18px; background: var(--accent, var(--brand)); }
${T}.v109 .p14-109-in .p14-st-title { font-size: clamp(1.5rem, 2.8vw, 2.1rem); }
${T}.v109 .p14-109-in .a-btn { margin-top: 22px; }
${T}.v109 .p14-109-row { display: grid; grid-template-columns: repeat(var(--n, 4), minmax(0, 1fr)); margin-top: 28px; text-align: center; }
${T}.v109 .p14-109-row.n2 { --n: 2; } ${T}.v109 .p14-109-row.n3 { --n: 3; }
${T}.v109 .p14-109-row > div { padding: 12px 8px; border-left: 1px solid var(--line); }
${T}.v109 .p14-109-row > div:first-child { border-left: 0; }
${T}.v109 .p14-109-row .p14-n b { font-size: clamp(2rem, 4vw, 3rem); letter-spacing: -.04em; }
${T}.v109 .p14-109-row .p14-lab { font-size: .82rem; }

@media (max-width: 900px) {
  ${T}.v104 .p14-104-grid, ${T}.v108 .p14-108-split { grid-template-columns: minmax(0, 1fr); }
  ${T}.v105 .p14-105-rings, ${T}.v107 .p14-107-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  ${T}.v105 .p14-105-rings.n1 { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 720px) {
  ${T}.v101 .p14-flip { padding: 10px; }
  ${T}.v101 .p14-flip > span { gap: 4px; }
  ${T}.v102 .p14-102-split { grid-template-columns: minmax(0, 1fr); gap: 32px; }
  ${T}.v102 .p14-102-cols { gap: 20px 16px; }
  ${T}.v104 .p14-104-list article { padding: 16px 18px; }
  ${T}.v105 .p14-105-rings { gap: 14px; }
  ${T}.v105 .p14-105-rings li::before { -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 7px), #000 calc(100% - 6px)); mask: radial-gradient(farthest-side, transparent calc(100% - 7px), #000 calc(100% - 6px)); }
  ${T}.v105 .p14-105-rings .p14-n b { font-size: 1.5rem; }
  ${T}.v105 .p14-105-rings .p14-lab { font-size: .78rem; }
  ${T}.v106 .p14-106-list article { grid-template-columns: minmax(0, 1fr); }
  ${T}.v106 .p14-106-ph { order: -1; min-height: 0; aspect-ratio: 16 / 9; }
  ${T}.v107 .p14-107-cards { gap: 10px; }
  ${T}.v107 .p14-107-cards article { padding: 18px 14px; }
  ${T}.v107 .p14-107-cards .p14-n b { font-size: 1.8rem; }
  ${T}.v108 .p14-108-cards { gap: 12px; }
  ${T}.v108 .p14-108-cards article { padding: 18px 16px; }
  ${T}.v108 .p14-108-cards .p14-n b { font-size: 1.6rem; }
  ${T}.v109 .p14-109-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  ${T}.v109 .p14-109-row.n3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  ${T}.v109 .p14-109-row > div:nth-child(3) { border-left: 0; }
  ${T}.v109 .p14-109-row.n3 > div:nth-child(3) { border-left: 1px solid var(--line); }
}
`;

// ═════════════════════════════════════════════════════════
// 같은 모양 · 제외
// ═════════════════════════════════════════════════════════
const cov = (mk) => (cluster, sd, brands, by) => ({ ...mk(cluster, sd, brands), by });
const ab = cov(AB);
const sl = cov(SL);
const st = cov(ST);
const covered = [
  // 학원소개 — 같은 모양 (T-109 more/d-people.js 가 근거로 쓴 반복 군집 · 기존 모양)
  ab(0, 5436, 54, '학원소개#11'), ab(1, 614, 8, '학원소개#12'), ab(2, 6197, 7, '학원소개#6'), ab(3, 2830, 7, '학원소개#13'),
  ab(4, 4364, 6, '학원소개#14'), ab(5, 5041, 6, '학원소개#15'), ab(6, 5940, 5, '학원소개#16'), ab(7, 323, 5, '학원소개#17'),
  ab(8, 620, 4, '학원소개#18'), ab(9, 4561, 4, '학원소개#19'), ab(10, 1045, 4, '학원소개#9'), ab(11, 1923, 4, '학원소개#20'),
  ab(12, 6534, 4, '학원소개#21'), ab(13, 1043, 3, '학원소개#22'), ab(15, 1088, 2, '학원소개#17'), ab(16, 6670, 2, '학원소개#15'),
  ab(17, 6830, 2, '학원소개#1'),
  ab(20, 64, 1, '학원소개#19'), // 꼬리표 + 큰 제목 + 글 + 버튼 / 오른쪽 큰 그림 판
  ab(25, 568, 1, '학원소개#1'), // 왼쪽 사진(아래 이름 띠) + 오른쪽 인사말 글
  // 학원소개 — 제외
  ab(14, 318, 2, '제외:다른 영역(제목 띠)'),
  ab(24, 289, 1, '제외:빈 캡처'),
  ab(28, 851, 1, '제외:다른 영역(교재)'),
  ab(29, 1700, 1, '제외:다른 영역(페이지 제목 띠)'),
  ab(30, 1929, 1, '제외:다른 영역(안내문)'),
  ab(31, 4347, 1, '제외:팝업에 가림'),
  ab(33, 4961, 1, '제외:빈 캡처'),
  ab(34, 5534, 1, '제외:다른 영역(하위메뉴 탭)'),
  ab(36, 5727, 1, '제외:다른 영역(슬로건띠 — 슬로건띠#5 와 같은 어두운 한 줄 + 링크)'),
  ab(39, 6212, 1, '제외:팝업에 가림'),
  ab(40, 6213, 1, '제외:팝업에 가림'),
  ab(43, 8738, 1, '제외:다른 영역(합격실적)'),
  ab(44, 8814, 1, '제외:다른 영역(지도)'),
  // 슬로건·제목 띠 — 같은 모양 (T-108 more/c-bands.js) · 제외
  sl(0, 1245, 83, '슬로건띠#4'), sl(1, 4958, 9, '슬로건띠#5'), sl(2, 5384, 3, '슬로건띠#6'),
  sl(5, 7203, 1, '제외:팝업에 가림'),
  // 숫자 카운터 띠 — 같은 모양 (T-108 more/c-bands.js) · 제외
  st(0, 641, 15, '숫자띠#5'), st(1, 634, 5, '숫자띠#4'), st(2, 5626, 2, '숫자띠#6'), st(3, 549, 2, '숫자띠#7'), st(4, 4793, 2, '숫자띠#8'),
  st(27, 7792, 1, '숫자띠#5'), // 가운데 머리말 + 숫자 카드 3칸 (밝은 카드)
  st(7, 548, 1, '제외:다른 영역(특장점 번호 목록)'),
  st(9, 1158, 1, '제외:다른 영역(메인배너)'),
  st(10, 700, 1, '제외:다른 영역(커리큘럼 로드맵)'),
  st(11, 2529, 1, '제외:팝업에 가림'),
  st(12, 2802, 1, '제외:다른 영역(띠배너)'),
  st(14, 5157, 1, '제외:다른 영역(메인배너, 잘린 캡처)'),
  st(15, 5339, 1, '제외:캡처 없음'),
  st(17, 5671, 1, '제외:다른 영역(후기)'),
  st(18, 5900, 1, '제외:팝업에 가림'),
  st(20, 6260, 1, '제외:팝업에 가림'),
  st(22, 7021, 1, '제외:빈 캡처'),
  st(23, 7235, 1, '제외:캡처 없음'),
  st(26, 7623, 1, '제외:다른 영역(과정 단계)'),
];

export default {
  blocks: [],
  shapes: [
    { type: '학원소개', variants: ABOUT, css: ABOUT_CSS },
    { type: '슬로건띠', variants: SLOGAN, css: SLOGAN_CSS },
    { type: '숫자띠', variants: STATS, css: STATS_CSS },
  ],
  covered,
};
