// T-104 2단계(한 학원 모양까지 전부) 묶음 (p11-course). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-132): 조사 영역 '커리큘럼'(variants_r0.12.json) 군집 0~39 (40개) → 커리큘럼 모양 101~125.
// 배치·비율·여백만 참고했다. 학원 실제 사진·로고·문구는 쓰지 않는다. 내용은 props(학원.커리큘럼·학원.사진)에서 오고 빈 값이면 그 조각을 뺀다.
// 군집 → 처리
//   새 모양: 0→101 3→102 4→103 9→104 14→105 16→106 18→107 19→108 20→109 21→110 22→111 24→112 25→113 26→114
//            27→115 28→116 29→117 30→118 31→119 32→120 33→121 34→122 35→123 36→124 37→125
//   같은 모양(covered): 1→#18 2→#17 5→#11 6→#19 7→#20 8→#21 10→#22 11→#23 12→#24 13→#25 15→#27 17→#26 23→#28
//   제외(covered): 팝업에 가림 38·39
import { esc, safeUrl, isBlank } from '../../util.js';
import { head, photos } from '../parts.js';
import { 커리큘럼 } from '../info.js';

const K = '커리큘럼';
const R = (cluster, sd, brands = 1) => ({ kind: K, cluster, sd, brands });
const C = (cluster, sd, brands, by) => ({ kind: K, cluster, sd, brands, by });

// ───────── 새 입력 항목 (기본값 없음: 기존 모양은 그대로) ─────────
const addInputs = (def, more) => { if (def) for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(커리큘럼, {
  라벨: { label: '제목 위 작은 글자(선택)', type: 'text' },
  버튼글자: { label: '버튼 글자(비우면 버튼 없음)', type: 'text' },
  버튼링크: { label: '버튼 링크', type: 'text' },
});

// ───────── 작은 도우미 ─────────
const list = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (v == null ? '' : String(v));
const opt = (v, html) => (isBlank(v) ? '' : html);
const pad2 = (n) => String(n).padStart(2, '0');
const href = (u) => esc(safeUrl(u));
const items = (c) => list(c.props.항목).map((s) => (typeof s === 'string' ? { 제목: s } : s ?? {})).filter((s) => !isBlank(s.제목) || !isBlank(s.글));
const step = (s, i) => (isBlank(s.단계) ? i + 1 : s.단계);
const stepNo = (s, i) => (isBlank(s.단계) || !/^\d+$/.test(str(s.단계)) ? pad2(i + 1) : pad2(s.단계));
const pics = (c) => { const own = photos(c.props.사진); return own.length ? own : photos(c.academy?.사진); };
const itemPic = (c, s, i) => { const ps = pics(c); return photos(s.사진)[0] ?? (ps.length ? ps[i % ps.length] : null); };
const pic = (p, cls = '') => `<img${cls ? ` class="${cls}"` : ''} src="${href(p.그림)}" alt="${esc(p.설명)}" loading="lazy">`;
const p_ = (s, cls = '') => opt(s, `<p${cls ? ` class="${cls}"` : ''}>${esc(s)}</p>`);
const span = (s, cls) => opt(s, `<span class="${cls}">${esc(s)}</span>`);
const chips = (s) => [...list(s.목록), ...(isBlank(s.대상) ? [] : [s.대상])].map(str).filter((x) => !isBlank(x));
const label = (c, cls = 'k-label') => opt(c.props.라벨, `<p class="${cls}">${esc(c.props.라벨)}</p>`);
const title = (c) => c.atom('제목', 2, { 글: c.props.제목 });
const intro = (c) => opt(c.props.소개, c.atom('본문', 1, { 글: c.props.소개 }));
const button = (c, v = 1, cls = 'k-btn') => opt(c.props.버튼글자, `<div class="${cls}">${c.atom('버튼', v, { 글자: c.props.버튼글자, 링크: c.props.버튼링크 || '#' })}</div>`);
const textLink = (c, cls = 'k-more') => opt(c.props.버튼글자, `<a class="${cls}" href="${href(c.props.버튼링크 || '#')}">${esc(c.props.버튼글자)} <span aria-hidden="true">→</span></a>`);
const headL = (c) => `<div class="sec-head">${label(c)}${title(c)}${intro(c)}</div>`;
const itemLink = (s, inner, cls) => (isBlank(s.링크) ? `<span class="${cls}">${inner}</span>` : `<a class="${cls}" href="${href(s.링크)}">${inner}</a>`);
/** 제목 첫 낱말만 굵고 대표색으로 (두 톤 제목) */
const twoTone = (t) => { const s = str(t).trim(); const at = s.indexOf(' '); return at < 0 ? `<b>${esc(s)}</b>` : `<b>${esc(s.slice(0, at))}</b> ${esc(s.slice(at + 1))}`; };
const initial = (s) => esc(str(s).trim().slice(0, 1));

// ───────── 모양 ─────────
// 101: 두 톤 큰 제목 + 긴 소개 + 굵은 소제목 문단 (군집 0)
const k101 = (c) => c.wrap(`<div class="k101-doc"><div class="sec-head">${label(c)}<h2 class="k101-t">${twoTone(c.props.제목)}</h2>${intro(c)}</div>${items(c).map((s) => `<section class="k101-p"><h4>${esc(s.제목)}${span(s.대상, 'k101-for')}</h4>${p_(s.글)}</section>`).join('')}${button(c)}</div>`);

// 102: 윗줄 색 카드 + 대상 칩 (군집 3)
const k102 = (c) => c.wrap(`${headL(c)}<div class="k102-grid">${items(c).map((s, i) => `<article>${span(s.대상, 'k102-chip')}<h4>${esc(s.제목)}</h4><p class="k102-sub">STEP ${stepNo(s, i)}</p>${opt(s.글, `<hr>${p_(s.글)}`)}</article>`).join('')}</div>`);

// 103: 왼쪽 큰 제목 · 오른쪽 문단과 버튼 (군집 4)
const k103 = (c) => c.wrap(`<div class="k103-wrap"><div class="k103-l">${label(c)}${title(c)}</div><div class="k103-r">${intro(c)}${items(c).map((s) => `<div class="k103-p"><h4>${esc(s.제목)}${span(s.대상, 'k103-for')}</h4>${p_(s.글)}</div>`).join('')}${button(c)}</div></div>`);

// 104: 강좌 썸네일 줄 (군집 9)
const k104 = (c) => c.wrap(`<div class="k104-top">${title(c)}${textLink(c)}</div>${intro(c)}<div class="k104-row">${items(c).map((s, i) => {
  const p = itemPic(c, s, i);
  return `<article><figure class="k104-pic">${p ? pic(p) : `<span>${esc(step(s, i))}</span>`}</figure>${span(s.대상, 'k104-chip')}<h4>${esc(s.제목)}</h4>${p_(s.글)}</article>`;
}).join('')}</div>`);

// 105: 어두운 띠 · 왼쪽 확인 목록 + 오른쪽 전화 상담 (군집 14)
const k105 = (c) => {
  const tel = str(c.academy?.전화);
  const side = isBlank(tel) && isBlank(c.props.버튼글자) ? '' : `<div class="k105-call">${opt(tel, `<p class="k105-lab">전화 상담</p><a class="k105-tel" href="tel:${esc(tel.replace(/[^\d+]/g, ''))}">${esc(tel)}</a>`)}${opt(c.academy?.운영시간, `<p class="k105-hours">${esc(Array.isArray(c.academy.운영시간) ? c.academy.운영시간.join(' · ') : c.academy.운영시간)}</p>`)}${button(c, 1, 'k-btn')}</div>`;
  return c.wrap(`<div class="sec-head k-center">${label(c)}${title(c)}${intro(c)}</div><div class="k105-cols${side ? '' : ' solo'}"><ol class="k105-list">${items(c).map((s) => `<li><b>${esc(s.제목)}</b>${span(s.대상, 'k105-for')}</li>`).join('')}</ol>${side}</div>`, 'dark');
};

// 106: ▶ 물음 제목 + 문단 + 아래 그림 두 장 (군집 16)
const k106 = (c) => {
  const ps = pics(c).slice(0, 2);
  return c.wrap(`<div class="k106-top">${title(c)}${textLink(c)}</div>${intro(c)}<div class="k106-qa">${items(c).map((s) => `<section><h4><span aria-hidden="true">▶</span> ${esc(s.제목)}</h4>${p_(s.대상, 'k106-for')}${p_(s.글)}</section>`).join('')}</div>${ps.length ? `<div class="k106-pics">${ps.map((p) => `<figure>${pic(p)}${opt(p.설명, `<figcaption>${esc(p.설명)}</figcaption>`)}</figure>`).join('')}</div>` : ''}`);
};

// 107: 글 + 연한 틀 속 사진, 아래 요점 칸 (군집 18)
const k107 = (c) => {
  const p = pics(c)[0];
  return c.wrap(`<div class="k107-top${p ? '' : ' no-pic'}"><div class="k107-copy">${label(c)}${title(c)}${intro(c)}${button(c)}</div>${p ? `<figure class="k107-frame">${pic(p)}</figure>` : ''}</div><div class="k107-boxes">${items(c).map((s) => `<article><h4>${esc(s.제목)}</h4>${p_(s.대상 || s.글)}</article>`).join('')}</div>`);
};

// 108: 둥근 판 · 질문 + 알약 버튼 줄 (군집 19)
const k108 = (c) => c.wrap(`<div class="k108-panel"><div class="sec-head k-center">${label(c)}${title(c)}${intro(c)}</div><div class="k108-pills">${items(c).map((s) => itemLink(s, esc(s.제목), 'k108-pill')).join('')}</div></div>`);

// 109: 사진 바탕 · 왼쪽 단계 이름 상자 + 오른쪽 설명 (군집 20)
const k109 = (c) => {
  const p = pics(c)[0];
  const its = items(c);
  return c.wrap(`<div class="k109-stage">${p ? pic(p, 'k109-bg') : ''}<div class="k109-in"><ol class="k109-names">${its.map((s, i) => `<li${i === 0 ? ' class="on"' : ''}>${esc(s.제목)}</li>`).join('')}</ol><div class="k109-copy">${label(c)}${title(c)}${intro(c)}${its.map((s) => `<div class="k109-p"><h4>${esc(s.제목)}${span(s.대상, 'k109-for')}</h4>${p_(s.글)}</div>`).join('')}</div></div></div>`, 'dark');
};

// 110: 회색 판 · 대상 글자 줄 + 번호 링크 카드 (군집 21)
const k110 = (c) => {
  const tabs = [...new Set(items(c).map((s) => str(s.대상)).filter((x) => !isBlank(x)))];
  return c.wrap(`${headL(c)}<div class="k110-panel">${tabs.length ? `<p class="k110-tabs">${tabs.map((t) => `<span>${esc(t)}</span>`).join('')}</p>` : ''}<div class="k110-grid">${items(c).map((s, i) => itemLink(s, `<span class="k110-no">${esc(step(s, i))}</span><span class="k110-txt">${span(s.글, 'k110-sm')}<b>${esc(s.제목)}</b></span>`, 'k110-card')).join('')}</div>${isBlank(c.props.버튼글자) ? '' : `<div class="k110-bar">${button(c, 1, 'k-btn')}</div>`}</div>`);
};

// 111: 흐린 바탕 · 정사각 이름 칸 (군집 22)
const k111 = (c) => c.wrap(`<div class="k111-soft">${label(c, 'k111-lab')}${title(c)}${intro(c)}<div class="k111-row">${items(c).map((s, i) => itemLink(s, `<i aria-hidden="true"></i><b>${esc(s.제목)}</b>${span(s.대상, 'k111-for')}`, `k111-sq${i === 0 ? ' on' : ''}`)).join('')}</div></div>`);

// 112: 사진 위 글 겹친 카드 4칸 (군집 24)
const k112 = (c) => c.wrap(`<div class="sec-head k-center"><h2 class="k112-t">${twoTone(c.props.제목)}</h2>${intro(c)}</div><div class="k112-grid">${items(c).map((s, i) => {
  const p = itemPic(c, s, i);
  return itemLink(s, `${p ? pic(p, 'k112-bg') : ''}<span class="k112-shade" aria-hidden="true"></span>${span(s.대상, 'k112-lv')}<b class="k112-name">${esc(s.제목)}</b>${span(s.글, 'k112-go')}`, `k112-card${p ? '' : ' no-pic'}`);
}).join('')}</div>`);

// 113: 큰 문구 + 글자 링크 · 오른쪽 큰 그림 (군집 25)
const k113 = (c) => {
  const p = pics(c)[0];
  const its = items(c);
  return c.wrap(`<div class="k113-wrap${p ? '' : ' no-pic'}"><div class="k113-copy">${its.length ? `<p class="k113-tags">${its.map((s) => `<span>${esc(s.제목)}</span>`).join('')}</p>` : ''}${label(c)}<h2 class="k113-t">${esc(c.props.제목)}</h2>${intro(c)}${textLink(c)}</div>${p ? `<figure class="k113-pic">${pic(p)}</figure>` : ''}</div>`);
};

// 114: 원형 단계 도표 + 옆 설명 (군집 26)
const k114 = (c) => {
  const its = items(c);
  const n = Math.max(its.length, 1);
  const stops = its.map((_, i) => `color-mix(in srgb, var(--brand) ${100 - (i % 4) * 18}%, var(--brand-contrast)) ${(i * 100) / n}% ${((i + 1) * 100) / n}%`).join(', ');
  // 번호 자리는 원 둘레에 %로 놓는다 (T-327: cqi 변환은 일부 브라우저에서 안 먹혀 번호가 전부 가운데에 겹쳤다)
  const marks = its.map((s, i) => { const r = ((((i + 0.5) / n) * 360) * Math.PI) / 180; return `<span class="k114-mark" style="left: ${(50 + 38 * Math.sin(r)).toFixed(2)}%; top: ${(50 - 38 * Math.cos(r)).toFixed(2)}%">${esc(step(s, i))}</span>`; }).join('');
  return c.wrap(`<div class="k114-band"><div class="sec-head k-center">${label(c)}${title(c)}${intro(c)}</div><div class="k114-wrap"><div class="k114-ring"><div class="k114-pie" style="background: conic-gradient(${stops})">${marks}</div><div class="k114-hole"><b>${its.length}단계</b>${span(its[0]?.대상 && its.at(-1)?.대상 ? `${its[0].대상} → ${its.at(-1).대상}` : '', 'k114-range')}</div></div><ol class="k114-legend">${its.map((s, i) => `<li><span class="k114-no">${esc(step(s, i))}</span><div><b>${esc(s.제목)}</b>${span(s.대상, 'k114-for')}${p_(s.글)}</div></li>`).join('')}</ol></div></div>`);
};

// 115: 어두운 띠 · 번호 혜택 카드 (위 2칸 + 아래 3칸) (군집 27)
const k115 = (c) => c.wrap(`<div class="sec-head k-center">${label(c, 'k115-lab')}${title(c)}${intro(c)}</div><div class="k115-grid">${items(c).map((s, i) => `<article><p class="k115-no">STEP ${stepNo(s, i)}</p><h4>${esc(s.제목)}</h4>${p_(s.글)}${span(s.대상, 'k115-badge')}</article>`).join('')}</div>${button(c, 1, 'k-btn k-center')}`, 'dark');

// 116: 레벨 막대 도표 (군집 28)
const k116 = (c) => {
  const its = items(c);
  const n = Math.max(its.length, 1);
  return c.wrap(`<div class="sec-head k-center">${label(c)}${title(c)}${intro(c)}</div>${textLink(c, 'k-more k116-all')}<div class="k116-chart" style="--n:${n}"><div class="k116-row k116-headrow"><span class="k116-lab">과정</span>${its.map((s, i) => `<span class="k116-lv">LEVEL ${esc(step(s, i))}</span>`).join('')}</div>${its.map((s, i) => `<div class="k116-row"><span class="k116-lab">${esc(s.제목)}</span><span class="k116-bar" style="grid-column: 2 / span ${i + 1}; --mix: ${(12 + (i * 30) / Math.max(n - 1, 1)).toFixed(1)}%">${esc(isBlank(s.글) ? s.대상 ?? '' : s.글)}</span></div>`).join('')}</div>`);
};

// 117: 색 머리 큰 카드 2칸 + 해시태그 (군집 29)
const k117 = (c) => c.wrap(`<div class="sec-head k-center">${label(c, 'k117-lab')}${title(c)}${intro(c)}</div><div class="k117-grid">${items(c).map((s, i) => {
  const p = photos(s.사진)[0];
  const cs = chips(s);
  return `<article class="${i % 2 ? 'alt' : ''}"><h4 class="k117-head">${esc(s.제목)}</h4><div class="k117-body">${cs.length ? `<p class="k117-tags">${cs.map((t) => `<span>#${esc(t)}</span>`).join('')}</p>` : ''}${p ? `<figure>${pic(p)}</figure>` : ''}${p_(s.글)}${opt(s.링크, `<a class="k117-go" href="${href(s.링크)}">자세히 보기</a>`)}</div></article>`;
}).join('')}</div>`);

// 118: 색 원 + 제목 + 작은 버튼 (군집 30)
const k118 = (c) => c.wrap(`${opt(c.props.제목, `<div class="sec-head k-center">${label(c)}${title(c)}${intro(c)}</div>`)}<div class="k118-grid">${items(c).map((s, i) => `<article><span class="k118-dot c${i % 3}" aria-hidden="true">${initial(s.제목)}</span><h4>${esc(s.제목)}</h4>${p_(s.대상, 'k118-for')}${p_(s.글)}${opt(s.링크, `<a class="k118-go" href="${href(s.링크)}">More view</a>`)}</article>`).join('')}</div>`);

// 119: 강조 제목 + 더보기 · 분류 글자 강좌 카드, 양옆 화살표 (군집 31)
const k119 = (c) => c.wrap(`<div class="k119-top"><h2 class="k119-t">${twoTone(c.props.제목)}</h2>${textLink(c)}</div>${intro(c)}<div class="k119-rail"><span class="k119-arr l" aria-hidden="true">‹</span><div class="k119-row">${items(c).map((s, i) => {
  const p = itemPic(c, s, i);
  return `<article><figure class="k119-pic">${p ? pic(p) : `<span>${esc(step(s, i))}</span>`}</figure>${span(s.대상, 'k119-cat')}<h4>${esc(s.제목)}</h4>${p_(s.글)}</article>`;
}).join('')}</div><span class="k119-arr r" aria-hidden="true">›</span></div>`);

// 120: 과목 글 + 큰 사진 · 아래 작은 사진 줄 (군집 32)
const k120 = (c) => {
  const ps = pics(c);
  const its = items(c);
  const sub = its.map((s) => str(s.제목)).filter((x) => !isBlank(x)).join(' · ');
  return c.wrap(`<div class="k120-top"><h2 class="k120-t">${esc(c.props.제목)}</h2>${opt(sub, `<p class="k120-sub">${esc(sub)}</p>`)}</div><div class="k120-wrap${ps.length ? '' : ' no-pic'}"><div class="k120-copy">${intro(c)}${its.map((s) => `<p><b>${esc(s.제목)}</b>${isBlank(s.글) ? '' : ` — ${esc(s.글)}`}</p>`).join('')}${button(c, 2)}</div>${ps.length ? `<div class="k120-gal"><figure class="k120-big">${pic(ps[0])}</figure><p class="k120-cap">${esc(ps[0].설명 || '')}${ps[0].설명 ? ' ' : ''}01 / ${pad2(ps.length)}</p>${ps.length > 1 ? `<div class="k120-thumbs">${ps.slice(0, 5).map((p, i) => `<span class="${i === 0 ? 'on' : ''}">${pic(p)}</span>`).join('')}</div>` : ''}</div>` : ''}</div>`);
};

// 121: 큰 문구 · 체크 줄 + 어두운 그림판 위 쪽지 (군집 33)
const k121 = (c) => {
  const its = items(c);
  return c.wrap(`<div class="k121-wrap"><div class="k121-copy">${label(c, 'k121-chip')}<h2 class="k121-t"><span>${esc(c.props.제목)}</span></h2>${intro(c)}${button(c)}<ul class="k121-checks">${its.map((s) => `<li>${esc(s.제목)}</li>`).join('')}</ul></div><div class="k121-board" aria-hidden="true"><span class="k121-grid"></span><svg class="k121-curve" viewBox="0 0 200 120" preserveAspectRatio="none"><path d="M10 20 Q100 190 190 20"/></svg>${its.slice(0, 2).map((s, i) => `<span class="k121-note n${i}"><i>${esc(step(s, i))}</i><b>${esc(s.제목)}</b>${span(s.대상, 'k121-for')}</span>`).join('')}</div></div>`);
};

// 122: 나눈 머리 + 큰 번호 카드와 체크 칩 (군집 34)
const k122 = (c) => c.wrap(`<div class="k122-head"><p class="k122-lab">${esc(c.props.라벨 || 'PROGRAM')}</p><div>${title(c)}${intro(c)}</div></div><div class="k122-grid">${items(c).map((s, i) => {
  const cs = chips(s);
  return `<article><div class="k122-top">${span(s.대상, 'k122-for')}<span class="k122-no">${stepNo(s, i)}</span></div><h4>${esc(s.제목)}</h4>${p_(s.글)}${cs.length ? `<p class="k122-chips">${cs.map((t) => `<span>✓ ${esc(t)}</span>`).join('')}</p>` : ''}</article>`;
}).join('')}</div>`);

// 123: 탭 머리 + 테두리 판 (사진 + 큰 제목 + 요점 칸) (군집 35)
const k123 = (c) => {
  const its = items(c);
  const lead = its[0] ?? {};
  const p = itemPic(c, lead, 0);
  return c.wrap(`${headL(c)}<div class="k123-tabs" role="list">${its.map((s, i) => `<span role="listitem" class="${i === 0 ? 'on' : ''}">${span(s.대상, 'k123-sm')}<b>${esc(s.제목)}</b></span>`).join('')}</div><div class="k123-panel${p ? '' : ' no-pic'}">${p ? `<figure class="k123-pic">${pic(p)}</figure>` : ''}<div class="k123-copy"><h3>${esc(lead.제목)}</h3>${p_(lead.글)}<div class="k123-points">${its.map((s) => `<div><b>${esc(s.제목)}</b>${span(s.대상, 'k123-sm')}</div>`).join('')}</div></div></div>`);
};

// 124: 가운데 · 영상 판 + 요점 목록 + 큰 알약 버튼 (군집 36)
const k124 = (c) => {
  const p = pics(c)[0];
  return c.wrap(`<div class="k124-col"><div class="sec-head k-center">${label(c, 'k124-lab')}${title(c)}${intro(c)}</div>${p ? `<figure class="k124-media">${pic(p)}<span class="k124-play" aria-hidden="true"></span></figure>` : ''}<ul class="k124-points">${items(c).map((s) => `<li>${esc(s.제목)}${isBlank(s.글) ? '' : ` <em>${esc(s.글)}</em>`}</li>`).join('')}</ul>${button(c, 1, 'k-btn k-center k124-btn')}</div>`);
};

// 125: POINT 큰 번호 + 제목 줄 (군집 37)
const k125 = (c) => c.wrap(`${headL(c)}<ol class="k125-list">${items(c).map((s, i) => `<li><div class="k125-no"><small>POINT</small>${stepNo(s, i)}</div><div class="k125-txt">${p_(s.대상, 'k125-for')}<h4><span>${esc(s.제목)}</span></h4>${p_(s.글)}</div></li>`).join('')}</ol>`);

// ───────── CSS ─────────
const S = '.sec-curri';
const CSS = `/* 커리큘럼 101~125 (T-132) */
${S} .k-label { margin: 0 0 10px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); color: var(--brand-text); }
${S} .k-center { text-align: center; margin-left: auto; margin-right: auto; }
${S} .k-btn { margin-top: 24px; }
${S} .k-btn.k-center { display: flex; justify-content: center; }
${S} .k-more { display: inline-flex; align-items: center; gap: 6px; font-size: .9rem; font-weight: 600; color: var(--text); text-decoration: none; white-space: nowrap; }
${S} .k-more:hover { color: var(--brand-text); }
${S} :is(.k105-list, .k109-names, .k114-legend, .k121-checks, .k124-points, .k125-list) { list-style: none; margin: 0; padding: 0; }
${S} :is(h4, h3) { overflow-wrap: anywhere; }
${S} img { display: block; max-width: 100%; }
/* 101 */
${S}.v101 .k101-doc { max-width: 760px; margin: 0 auto; }
${S}.v101 .k101-t { margin: 0 0 18px; font-size: clamp(1.7rem, 3.4vw, 2.5rem); font-weight: 300; line-height: 1.3; color: var(--text); }
${S}.v101 .k101-t b { font-weight: 800; color: var(--brand-text); }
${S}.v101 .k101-p { margin-top: 28px; }
${S}.v101 .k101-p h4 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; margin: 0 0 6px; font-size: 1.05rem; }
${S}.v101 .k101-for { font-size: .85rem; font-weight: 600; color: var(--muted); }
${S}.v101 .k101-p p { margin: 0; color: var(--muted); line-height: 1.8; }
/* 102 */
${S}.v102 .k102-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: var(--card-gap, 20px); }
${S}.v102 article { padding: 26px 24px; background: var(--surface); border: 1px solid var(--line); border-top: 4px solid var(--brand); border-radius: var(--radius); box-shadow: var(--shadow); }
${S}.v102 .k102-chip { display: inline-block; padding: 4px 12px; font-size: .76rem; font-weight: 700; color: var(--brand-text); background: var(--brand-soft); border-radius: 999px; }
${S}.v102 h4 { margin: 14px 0 2px; font-size: 1.3rem; }
${S}.v102 .k102-sub { margin: 0; font-size: .8rem; font-weight: 700; letter-spacing: .06em; color: var(--muted); }
${S}.v102 hr { margin: 16px 0; border: 0; border-top: 1px solid var(--line); }
${S}.v102 article p:not(.k102-sub) { margin: 0; color: var(--muted); line-height: 1.75; }
/* 103 */
${S}.v103 .k103-wrap { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: clamp(28px, 6vw, 96px); align-items: start; }
${S}.v103 .k103-l h2 { margin: 0; font-size: clamp(1.8rem, 3.6vw, 2.8rem); line-height: 1.25; }
${S}.v103 .k103-r > :first-child { margin-top: 0; }
${S}.v103 .k103-p { margin-top: 22px; }
${S}.v103 .k103-p h4 { margin: 0 0 4px; font-size: 1.02rem; }
${S}.v103 .k103-for { margin-left: 8px; font-size: .82rem; font-weight: 600; color: var(--brand-text); }
${S}.v103 .k103-p p { margin: 0; color: var(--muted); line-height: 1.8; }
/* 104 */
${S}.v104 .k104-top, ${S}.v106 .k106-top, ${S}.v119 .k119-top { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 18px; }
${S}.v104 .k104-top h2 { margin: 0; font-size: 1.5rem; }
${S}.v104 .k104-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 18px; margin-top: 12px; }
${S}.v104 .k104-pic { aspect-ratio: 4 / 3; margin: 0 0 12px; overflow: hidden; border-radius: calc(var(--radius) + 6px); background: var(--brand-soft); display: grid; place-items: center; }
${S}.v104 .k104-pic img { width: 100%; height: 100%; object-fit: cover; }
${S}.v104 .k104-pic span { font-size: 2.4rem; font-weight: 800; color: var(--brand-text); }
${S}.v104 .k104-chip { display: inline-block; margin-bottom: 6px; padding: 2px 10px; font-size: .72rem; font-weight: 700; color: var(--brand-contrast); background: var(--brand); border-radius: 999px; }
${S}.v104 h4 { margin: 0 0 4px; font-size: 1rem; }
${S}.v104 article p { margin: 0; font-size: .85rem; color: var(--muted); line-height: 1.55; }
/* 105 */
${S}.v105 .k105-cols { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(28px, 6vw, 80px); max-width: 860px; margin: 32px auto 0; }
${S}.v105 .k105-cols.solo { grid-template-columns: minmax(0, 1fr); max-width: 560px; }
${S}.v105 .k105-list li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; padding: 14px 0; border-bottom: 1px solid var(--line); }
${S}.v105 .k105-list li:first-child { border-top: 1px solid var(--line); }
${S}.v105 .k105-for { font-size: .82rem; color: var(--muted); }
${S}.v105 .k105-lab { margin: 0 0 6px; font-size: .85rem; color: var(--muted); }
${S}.v105 .k105-tel { display: block; font-size: clamp(1.9rem, 4vw, 2.6rem); font-weight: 800; letter-spacing: -.01em; color: var(--text); text-decoration: none; overflow-wrap: anywhere; }
${S}.v105 .k105-hours { margin: 6px 0 0; font-size: .85rem; color: var(--muted); }
/* 106 */
${S}.v106 .k106-top h2 { margin: 0; }
${S}.v106 .k106-qa section { margin-top: 26px; }
${S}.v106 .k106-qa h4 { margin: 0 0 8px; font-size: 1.3rem; color: var(--brand-text); }
${S}.v106 .k106-qa p { margin: 0; color: var(--muted); line-height: 1.8; }
${S}.v106 .k106-qa .k106-for { font-size: .85rem; font-weight: 700; color: var(--text); }
${S}.v106 .k106-pics { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px; margin-top: 32px; }
${S}.v106 .k106-pics figure { margin: 0; }
${S}.v106 .k106-pics img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border: 1px solid var(--line); }
${S}.v106 figcaption { margin-top: 8px; text-align: center; font-size: .85rem; color: var(--muted); }
/* 107 */
${S}.v107 .k107-top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(28px, 5vw, 72px); align-items: center; }
${S}.v107 .k107-top.no-pic { grid-template-columns: minmax(0, 1fr); }
${S}.v107 .k107-copy h2 { margin: 0 0 14px; font-size: clamp(1.8rem, 3.6vw, 2.7rem); line-height: 1.25; }
${S}.v107 .k107-frame { margin: 0; padding: clamp(14px, 2.4vw, 26px); background: var(--brand-soft); border-radius: calc(var(--radius) * 2 + 16px); }
${S}.v107 .k107-frame img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; border-radius: calc(var(--radius) * 2 + 4px); }
${S}.v107 .k107-boxes { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; margin-top: clamp(32px, 5vw, 56px); }
${S}.v107 .k107-boxes article { padding: 22px 18px; text-align: center; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
${S}.v107 .k107-boxes h4 { margin: 0 0 6px; color: var(--brand-text); }
${S}.v107 .k107-boxes p { margin: 0; font-size: .88rem; color: var(--muted); }
/* 108 */
${S}.v108 .k108-panel { padding: clamp(28px, 4vw, 44px) clamp(18px, 4vw, 44px); border: 1px solid var(--line); border-radius: calc(var(--radius) * 2 + 8px); background: var(--surface); }
${S}.v108 .k108-panel .sec-head { margin-bottom: 22px; }
${S}.v108 .k108-pills { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
${S}.v108 .k108-pill { flex: 1 1 120px; max-width: 200px; padding: 14px 16px; text-align: center; font-weight: 600; color: var(--text); text-decoration: none; background: var(--bg-alt); border-radius: 999px; overflow-wrap: anywhere; }
${S}.v108 a.k108-pill:hover { color: var(--brand-contrast); background: var(--brand); }
/* 109 */
${S}.v109 .k109-stage { position: relative; overflow: hidden; border-radius: var(--radius); background: var(--dark-bg); }
${S}.v109 .k109-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: .28; }
${S}.v109 .k109-in { position: relative; display: grid; grid-template-columns: minmax(150px, 220px) minmax(0, 1fr); gap: clamp(24px, 5vw, 64px); align-items: start; padding: clamp(28px, 5vw, 64px); }
${S}.v109 .k109-names { padding: 22px 0; background: rgb(0 0 0 / .45); border-radius: var(--radius); }
${S}.v109 .k109-names li { padding: 10px 26px; color: var(--muted); overflow-wrap: anywhere; }
${S}.v109 .k109-names li.on { position: relative; color: var(--text); font-weight: 700; }
${S}.v109 .k109-names li.on::before { content: ''; position: absolute; left: 0; top: 50%; width: 18px; border-top: 2px solid var(--accent); }
${S}.v109 .k109-copy h2 { margin: 0 0 12px; }
${S}.v109 .k109-p { margin-top: 18px; }
${S}.v109 .k109-p h4 { margin: 0 0 4px; }
${S}.v109 .k109-for { margin-left: 8px; font-size: .8rem; color: var(--accent-text); }
${S}.v109 .k109-p p { margin: 0; color: var(--muted); line-height: 1.75; }
/* 110 */
${S}.v110 .k110-panel { padding: clamp(18px, 3vw, 30px); background: var(--bg-alt); border-radius: var(--radius); }
${S}.v110 .k110-tabs { display: flex; flex-wrap: wrap; margin: 0 0 16px; font-size: .9rem; }
${S}.v110 .k110-tabs span { padding: 0 12px; border-left: 1px solid var(--line); color: var(--muted); }
${S}.v110 .k110-tabs span:first-child { padding-left: 0; border-left: 0; color: var(--brand-text); font-weight: 700; }
${S}.v110 .k110-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px; }
${S}.v110 .k110-card { display: flex; align-items: center; gap: 16px; padding: 18px 20px; color: var(--text); text-decoration: none; background: var(--surface); border-radius: var(--radius); }
${S}.v110 .k110-no { flex: none; display: grid; place-items: center; width: 52px; height: 52px; font-size: 1.3rem; font-weight: 800; color: var(--brand-text); background: var(--brand-soft); border-radius: 50%; }
${S}.v110 .k110-txt { display: grid; gap: 2px; min-width: 0; }
${S}.v110 .k110-sm { font-size: .82rem; color: var(--muted); }
${S}.v110 .k110-txt b { font-size: 1.1rem; overflow-wrap: anywhere; }
${S}.v110 .k110-bar { display: flex; justify-content: center; margin-top: 20px; }
${S}.v110 .k110-bar .k-btn { margin: 0; }
/* 111 */
${S}.v111 .k111-soft { padding: clamp(28px, 5vw, 56px); border-radius: var(--radius); background: linear-gradient(160deg, var(--bg-alt), var(--surface) 60%, var(--brand-soft)); }
${S}.v111 .k111-lab { margin: 0 0 6px; font-size: .78rem; font-weight: 700; color: var(--muted); }
${S}.v111 h2 { margin: 0 0 6px; font-size: 1.4rem; }
${S}.v111 .k111-row { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 180px)); gap: 18px; margin-top: 22px; }
${S}.v111 .k111-sq { position: relative; display: grid; place-content: center; gap: 6px; aspect-ratio: 1; padding: 14px; text-align: center; color: var(--muted); text-decoration: none; background: var(--surface); border-radius: calc(var(--radius) + 8px); box-shadow: var(--shadow); }
${S}.v111 .k111-sq.on { color: var(--text); }
${S}.v111 .k111-sq b { font-size: 1.1rem; overflow-wrap: anywhere; }
${S}.v111 .k111-for { font-size: .78rem; color: var(--muted); }
${S}.v111 .k111-sq i { position: absolute; top: 14px; right: 14px; width: 7px; height: 7px; border-radius: 50%; background: var(--line); }
${S}.v111 .k111-sq.on i { background: var(--brand); }
/* 112 */
${S}.v112 .k112-t { font-size: clamp(1.8rem, 3.6vw, 2.6rem); font-weight: 700; }
${S}.v112 .k112-t b { color: var(--brand-text); }
${S}.v112 .k112-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin-top: 28px; }
@media (max-width: 960px) { ${S}.v112 .k112-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
${S}.v112 .k112-card { position: relative; display: flex; flex-direction: column; justify-content: flex-end; gap: 6px; min-height: 260px; padding: 18px; overflow: hidden; color: var(--dark-text); text-decoration: none; border-radius: calc(var(--radius) + 4px); background: var(--brand); }
${S}.v112 .k112-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
${S}.v112 .k112-shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgb(0 0 0 / .05) 25%, rgb(0 0 0 / .72)); }
${S}.v112 .no-pic .k112-shade { background: linear-gradient(180deg, transparent, rgb(0 0 0 / .25)); }
${S}.v112 :is(.k112-lv, .k112-name, .k112-go) { position: relative; }
${S}.v112 .k112-lv { align-self: flex-start; padding: 3px 10px; font-size: .74rem; font-weight: 700; color: var(--brand-contrast); background: var(--brand); border: 1px solid rgb(255 255 255 / .5); border-radius: 999px; }
${S}.v112 .k112-name { font-size: 1.25rem; line-height: 1.3; overflow-wrap: anywhere; }
${S}.v112 .k112-go { padding-top: 10px; font-size: .84rem; text-align: right; border-top: 1px solid rgb(255 255 255 / .35); }
/* 113 */
${S}.v113 .k113-wrap { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 6fr); gap: clamp(28px, 5vw, 72px); align-items: center; }
${S}.v113 .k113-wrap.no-pic { grid-template-columns: minmax(0, 1fr); }
${S}.v113 .k113-tags { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 16px; }
${S}.v113 .k113-tags span { padding: 3px 10px; font-size: .76rem; color: var(--muted); background: var(--bg-alt); border-radius: 6px; }
${S}.v113 .k113-tags span:first-child { color: var(--text); font-weight: 700; }
${S}.v113 .k113-t { margin: 0 0 18px; font-size: clamp(2.2rem, 5vw, 3.6rem); font-weight: 800; line-height: 1.12; letter-spacing: -.03em; }
${S}.v113 .k113-copy .k-more { margin-top: 22px; color: var(--brand-text); }
${S}.v113 .k113-pic { margin: 0; }
${S}.v113 .k113-pic img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; border-radius: var(--radius); }
/* 114 */
${S}.v114 .k114-band { padding: clamp(32px, 5vw, 60px) clamp(18px, 4vw, 48px); color: var(--brand-contrast); background: var(--brand); border-radius: var(--radius);
  --text: var(--brand-contrast); --muted: color-mix(in srgb, var(--brand-contrast) 78%, transparent); --brand-text: var(--brand-contrast); }
${S}.v114 .k114-wrap { display: grid; grid-template-columns: minmax(0, 340px) minmax(0, 1fr); gap: clamp(28px, 5vw, 64px); align-items: center; margin-top: 32px; }
${S}.v114 .k114-ring { position: relative; container-type: inline-size; width: 100%; max-width: 340px; aspect-ratio: 1; margin: 0 auto; }
${S}.v114 .k114-pie { position: absolute; inset: 0; border-radius: 50%; border: 6px solid color-mix(in srgb, var(--brand-contrast) 55%, transparent); }
${S}.v114 .k114-mark { position: absolute; left: 50%; top: 50%; display: grid; place-items: center; width: 32px; height: 32px; margin: -16px 0 0 -16px; font-weight: 800; color: var(--brand); background: var(--brand-contrast); border-radius: 50%; }
${S}.v114 .k114-hole { position: absolute; inset: 27%; display: grid; place-content: center; gap: 4px; padding: 8px; text-align: center; color: var(--brand); background: var(--brand-contrast); border-radius: 50%; }
${S}.v114 .k114-hole b { font-size: clamp(1.2rem, 9cqi, 1.8rem); }
${S}.v114 .k114-range { font-size: .76rem; opacity: .8; }
${S}.v114 .k114-legend li { display: flex; gap: 14px; padding: 12px 0; border-bottom: 1px solid color-mix(in srgb, var(--brand-contrast) 25%, transparent); }
${S}.v114 .k114-no { flex: none; display: grid; place-items: center; width: 30px; height: 30px; font-size: .85rem; font-weight: 800; color: var(--brand); background: var(--brand-contrast); border-radius: 50%; }
${S}.v114 .k114-legend b { display: inline-block; margin-right: 8px; }
${S}.v114 .k114-for { font-size: .8rem; color: var(--muted); }
${S}.v114 .k114-legend p { margin: 4px 0 0; font-size: .9rem; color: var(--muted); }
/* 115 */
${S}.v115 .k115-lab { margin: 0 0 8px; font-size: .95rem; font-weight: 600; letter-spacing: .04em; color: var(--accent-text); }
${S}.v115 .k115-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 16px; margin-top: 32px; }
${S}.v115 .k115-grid article { grid-column: span 2; position: relative; padding: 24px 22px 28px; color: var(--text); background: var(--surface); border: 1px solid var(--line); border-radius: calc(var(--radius) + 2px); }
${S}.v115 .k115-grid article:nth-child(-n+2) { grid-column: span 3; }
${S}.v115 .k115-no { margin: 0 0 10px; font-size: .95rem; font-weight: 700; color: var(--accent-text); }
${S}.v115 .k115-grid h4 { margin: 0 0 8px; font-size: 1.3rem; color: var(--text); }
${S}.v115 .k115-grid p:not(.k115-no) { margin: 0; font-size: .9rem; color: var(--muted); line-height: 1.7; }
${S}.v115 .k115-badge { display: inline-grid; place-items: center; margin-top: 14px; padding: 6px 14px; font-size: .78rem; font-weight: 700; color: var(--brand-contrast); background: var(--brand); border-radius: 999px; }
/* 116 */
${S}.v116 .k116-all { display: flex; justify-content: flex-end; margin: -8px 0 14px; }
${S}.v116 .k116-chart { display: grid; gap: 3px; margin-top: 18px; font-size: .86rem; }
${S}.v116 .k116-row { display: grid; grid-template-columns: minmax(6em, 11em) repeat(var(--n), minmax(0, 1fr)); gap: 3px; }
${S}.v116 .k116-lab { grid-column: 1; display: grid; place-items: center; padding: 12px 8px; text-align: center; font-weight: 700; background: var(--bg-alt); overflow-wrap: anywhere; }
${S}.v116 .k116-lv { display: grid; place-items: center; padding: 10px 4px; text-align: center; font-size: .78rem; font-weight: 700; letter-spacing: .03em; color: var(--brand-contrast); background: var(--brand); overflow-wrap: anywhere; }
${S}.v116 .k116-headrow .k116-lab { color: var(--brand-contrast); background: color-mix(in srgb, var(--brand) 80%, var(--text)); }
${S}.v116 .k116-bar { display: grid; place-items: center; padding: 12px 8px; text-align: center; background: color-mix(in srgb, var(--brand) var(--mix), var(--surface)); color: var(--text); border-left: 4px solid var(--brand); overflow-wrap: anywhere; min-width: 0; }
/* 117 */
${S}.v117 .k117-lab { margin: 0 0 6px; font-size: 1rem; font-weight: 800; color: var(--accent-text); }
${S}.v117 .k117-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; margin-top: 28px; }
${S}.v117 article { overflow: hidden; border: 2px solid var(--brand); border-radius: calc(var(--radius) + 4px); background: var(--surface); }
${S}.v117 article.alt { border-color: var(--accent); }
${S}.v117 .k117-head { margin: 0; padding: 16px 20px; text-align: center; font-size: 1.15rem; color: var(--brand-contrast); background: var(--brand); }
${S}.v117 .alt .k117-head { color: var(--text); background: color-mix(in srgb, var(--accent) 35%, var(--surface)); }
${S}.v117 .k117-body { display: grid; justify-items: center; gap: 14px; padding: 20px; text-align: center; }
${S}.v117 .k117-tags { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin: 0; }
${S}.v117 .k117-tags span { padding: 4px 12px; font-size: .8rem; border: 1px solid var(--line); border-radius: 999px; }
${S}.v117 .k117-tags span:first-child { color: var(--brand-text); border-color: var(--brand); background: var(--brand-soft); }
${S}.v117 figure { margin: 0; }
${S}.v117 figure img { width: 100%; max-width: 280px; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius); }
${S}.v117 .k117-body p { margin: 0; color: var(--muted); }
${S}.v117 .k117-go { padding: 10px 24px; font-size: .86rem; font-weight: 600; color: var(--text); text-decoration: none; border: 1px solid var(--line); border-radius: 6px; }
/* 118 */
${S}.v118 .k118-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 32px; }
${S}.v118 article { display: grid; justify-items: center; align-content: start; text-align: center; }
${S}.v118 .k118-dot { display: grid; place-items: center; width: 140px; height: 140px; margin-bottom: 18px; font-size: 2.6rem; font-weight: 800; color: var(--brand-text); border-radius: 50%; background: var(--brand-soft); }
${S}.v118 .k118-dot.c1 { color: var(--text); background: color-mix(in srgb, var(--accent) 35%, var(--surface)); }
${S}.v118 .k118-dot.c2 { color: var(--brand-contrast); background: var(--brand); }
${S}.v118 h4 { margin: 0 0 6px; font-size: 1.2rem; }
${S}.v118 .k118-for { margin: 0 0 6px; font-size: .82rem; font-weight: 700; color: var(--brand-text); }
${S}.v118 article p:not(.k118-for) { margin: 0; max-width: 26em; color: var(--muted); line-height: 1.6; }
${S}.v118 .k118-go { margin-top: 14px; padding: 7px 18px; font-size: .76rem; font-weight: 700; letter-spacing: .06em; color: var(--dark-text); background: var(--dark-bg); text-decoration: none; }
/* 119 */
${S}.v119 .k119-t { margin: 0; font-size: clamp(1.4rem, 2.6vw, 1.9rem); font-weight: 800; }
${S}.v119 .k119-t b { color: var(--text); }
${S}.v119 .k119-t { color: var(--brand-text); }
${S}.v119 .k119-rail { position: relative; }
${S}.v119 .k119-row { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; }
${S}.v119 .k119-arr { position: absolute; top: 70px; z-index: 1; display: grid; place-items: center; width: 34px; height: 34px; font-size: 1.3rem; color: var(--muted); background: var(--surface); border: 1px solid var(--line); border-radius: 50%; box-shadow: var(--shadow); }
${S}.v119 .k119-arr.l { left: -17px; }
${S}.v119 .k119-arr.r { right: -17px; }
${S}.v119 .k119-pic { aspect-ratio: 16 / 10; margin: 0 0 12px; overflow: hidden; border-radius: 6px; background: var(--brand-soft); display: grid; place-items: center; }
${S}.v119 .k119-pic img { width: 100%; height: 100%; object-fit: cover; }
${S}.v119 .k119-pic span { font-size: 2rem; font-weight: 800; color: var(--brand-text); }
${S}.v119 .k119-cat { display: block; margin-bottom: 4px; font-size: .78rem; font-weight: 700; color: var(--brand-text); }
${S}.v119 h4 { margin: 0 0 6px; font-size: 1rem; line-height: 1.4; }
${S}.v119 article p { margin: 0; font-size: .84rem; color: var(--muted); }
/* 120 */
${S}.v120 .k120-top { margin-bottom: 24px; }
${S}.v120 .k120-t { margin: 0 0 4px; font-size: 1.6rem; color: var(--brand-text); }
${S}.v120 .k120-sub { margin: 0; font-size: .85rem; color: var(--muted); }
${S}.v120 .k120-wrap { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 6fr); gap: clamp(24px, 4vw, 56px); align-items: start; }
${S}.v120 .k120-wrap.no-pic { grid-template-columns: minmax(0, 1fr); }
${S}.v120 .k120-copy > :first-child { margin-top: 0; }
${S}.v120 .k120-copy p { margin: 0 0 12px; color: var(--muted); line-height: 1.8; }
${S}.v120 .k120-copy p b { color: var(--text); }
${S}.v120 .k120-big { margin: 0; }
${S}.v120 .k120-big img { width: 100%; aspect-ratio: 5 / 4; object-fit: cover; }
${S}.v120 .k120-cap { margin: 10px 0; font-size: .8rem; color: var(--muted); }
${S}.v120 .k120-thumbs { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; }
${S}.v120 .k120-thumbs span { padding: 3px; border: 1px solid var(--line); }
${S}.v120 .k120-thumbs span.on { border: 2px solid var(--brand); }
${S}.v120 .k120-thumbs img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
/* 121 */
${S}.v121 .k121-wrap { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(28px, 5vw, 64px); align-items: center; }
${S}.v121 .k121-chip { display: inline-block; margin: 0 0 16px; padding: 4px 10px; font-size: .74rem; font-weight: 700; letter-spacing: .04em; color: var(--brand-text); background: var(--brand-soft); border-radius: 4px; }
${S}.v121 .k121-t { margin: 0 0 18px; font-size: clamp(1.8rem, 3.4vw, 2.6rem); font-weight: 800; line-height: 1.3; }
${S}.v121 .k121-t span { background: linear-gradient(transparent 62%, color-mix(in srgb, var(--accent) 45%, transparent) 62%); }
${S}.v121 .k121-checks { display: flex; flex-wrap: wrap; gap: 8px 20px; margin-top: 26px; font-size: .9rem; }
${S}.v121 .k121-checks li::before { content: '✓'; display: inline-grid; place-items: center; width: 18px; height: 18px; margin-right: 6px; font-size: .7rem; color: var(--brand-contrast); background: var(--brand); border-radius: 50%; }
${S}.v121 .k121-board { position: relative; min-height: 340px; overflow: hidden; border-radius: calc(var(--radius) + 6px); background: var(--dark-bg); }
${S}.v121 .k121-grid { position: absolute; inset: 0; background-image: linear-gradient(rgb(255 255 255 / .06) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / .06) 1px, transparent 1px); background-size: 32px 32px; }
${S}.v121 .k121-curve { position: absolute; inset: 18% 14%; width: 72%; height: 64%; }
${S}.v121 .k121-curve path { fill: none; stroke: var(--dark-accent); stroke-width: 2; vector-effect: non-scaling-stroke; }
${S}.v121 .k121-note { position: absolute; display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 10px; align-items: center; max-width: 62%; padding: 12px 16px; color: var(--text); background: var(--surface); border-radius: 8px; box-shadow: 0 10px 28px rgb(0 0 0 / .25); }
${S}.v121 .k121-note.n0 { top: 10%; right: 6%; }
${S}.v121 .k121-note.n1 { bottom: 12%; left: 6%; }
${S}.v121 .k121-note i { grid-row: span 2; display: grid; place-items: center; width: 30px; height: 30px; font-style: normal; font-weight: 800; color: var(--brand-text); background: var(--brand-soft); border-radius: 6px; }
${S}.v121 .k121-note b { font-size: .9rem; overflow-wrap: anywhere; }
${S}.v121 .k121-for { font-size: .72rem; color: var(--muted); }
/* 122 */
${S}.v122 .k122-head { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: 24px; margin-bottom: clamp(28px, 4vw, 48px); }
${S}.v122 .k122-lab { margin: 6px 0 0; font-size: .72rem; font-weight: 700; letter-spacing: .14em; color: var(--muted); }
${S}.v122 .k122-head h2 { margin: 0 0 14px; font-size: clamp(2rem, 4.4vw, 3.2rem); font-weight: 400; line-height: 1.15; letter-spacing: -.02em; }
${S}.v122 .k122-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 18px; }
${S}.v122 article { display: flex; flex-direction: column; padding: 22px 22px 20px; background: var(--surface); border: 1px solid var(--line); border-radius: calc(var(--radius) + 4px); }
${S}.v122 .k122-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; min-height: 56px; }
${S}.v122 .k122-for { font-size: .72rem; font-weight: 700; letter-spacing: .1em; color: var(--brand-text); }
${S}.v122 .k122-no { margin-left: auto; font-size: 2.8rem; font-weight: 800; line-height: 1; color: transparent; -webkit-text-stroke: 1.5px color-mix(in srgb, var(--muted) 85%, #ffffff); }
${S}.v122 h4 { margin: 10px 0 8px; font-size: 1.4rem; font-weight: 600; }
${S}.v122 article > p { margin: 0; font-size: .9rem; color: var(--muted); line-height: 1.7; }
${S}.v122 .k122-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: auto 0 0 !important; padding-top: 18px; border-top: 1px solid var(--line); }
${S}.v122 article > p + .k122-chips { margin-top: 18px !important; }
${S}.v122 .k122-chips span { padding: 4px 10px; font-size: .75rem; color: var(--brand-text); background: var(--brand-soft); border-radius: 999px; }
/* 123 */
${S}.v123 .k123-tabs { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 6px; }
${S}.v123 .k123-tabs > span { display: grid; gap: 2px; padding: 12px 10px; text-align: center; color: var(--muted); background: var(--brand-soft); border-radius: calc(var(--radius) + 4px) calc(var(--radius) + 4px) 0 0; overflow-wrap: anywhere; }
${S}.v123 .k123-tabs > span.on { color: var(--brand-contrast); background: var(--brand); }
${S}.v123 .k123-tabs span.on .k123-sm { color: inherit; opacity: .85; }
${S}.v123 .k123-sm { font-size: .76rem; color: var(--muted); }
${S}.v123 .k123-panel { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); gap: clamp(20px, 4vw, 40px); padding: clamp(18px, 3vw, 32px); border: 2px solid var(--brand); background: var(--surface); }
${S}.v123 .k123-panel.no-pic { grid-template-columns: minmax(0, 1fr); }
${S}.v123 .k123-pic { margin: 0; }
${S}.v123 .k123-pic img { width: 100%; height: 100%; min-height: 220px; object-fit: cover; }
${S}.v123 .k123-copy h3 { margin: 0 0 8px; font-size: clamp(1.4rem, 2.6vw, 2rem); }
${S}.v123 .k123-copy > p { margin: 0 0 20px; color: var(--muted); }
${S}.v123 .k123-points { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 12px; }
${S}.v123 .k123-points div { display: grid; place-content: center; gap: 4px; min-height: 110px; padding: 14px; text-align: center; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); }
/* 124 */
${S}.v124 .k124-col { max-width: 760px; margin: 0 auto; padding-top: 28px; border-top: 2px solid var(--brand); }
${S}.v124 .k124-lab { margin: 0 0 6px; font-size: 1.05rem; color: var(--muted); }
${S}.v124 .k124-media { position: relative; margin: 24px 0 0; overflow: hidden; background: var(--dark-bg); }
${S}.v124 .k124-media img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; opacity: .72; }
${S}.v124 .k124-play { position: absolute; left: 50%; top: 50%; width: 76px; height: 76px; margin: -38px 0 0 -38px; border: 3px solid var(--dark-text); border-radius: 50%; }
${S}.v124 .k124-play::after { content: ''; position: absolute; left: 30px; top: 22px; border-left: 22px solid var(--dark-text); border-top: 13px solid transparent; border-bottom: 13px solid transparent; }
${S}.v124 .k124-points { display: grid; gap: 12px; width: fit-content; max-width: 100%; margin: 28px auto 0; }
${S}.v124 .k124-points li { position: relative; padding-left: 20px; font-size: 1.08rem; font-weight: 600; }
${S}.v124 .k124-points li::before { content: ''; position: absolute; left: 2px; top: .6em; width: 7px; height: 7px; border-radius: 50%; background: var(--brand); }
${S}.v124 .k124-points em { font-style: normal; color: var(--brand-text); }
${S}.v124 .k124-btn :is(a, button) { min-width: min(100%, 360px); border-radius: 999px; }
/* 125 */
${S}.v125 .k125-list li { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: 24px; align-items: center; padding: 26px 0; border-bottom: 1px solid var(--line); }
${S}.v125 .k125-no { display: grid; font-size: 3.2rem; font-weight: 300; line-height: 1; color: var(--brand-text); }
${S}.v125 .k125-no small { margin-bottom: 4px; font-size: .9rem; font-weight: 600; letter-spacing: .06em; color: var(--muted); }
${S}.v125 .k125-for { margin: 0 0 4px; color: var(--muted); }
${S}.v125 .k125-txt h4 { margin: 0 0 6px; font-size: clamp(1.3rem, 2.6vw, 1.9rem); font-weight: 800; }
${S}.v125 .k125-txt h4 span { background: linear-gradient(transparent 60%, color-mix(in srgb, var(--accent) 40%, transparent) 60%); }
${S}.v125 .k125-txt p:not(.k125-for) { margin: 0; color: var(--muted); }
@media (max-width: 720px) {
  ${S}:is(.v103, .v107, .v113, .v120, .v121) :is(.k103-wrap, .k107-top, .k113-wrap, .k120-wrap, .k121-wrap) { grid-template-columns: minmax(0, 1fr); }
  ${S}.v105 .k105-cols { grid-template-columns: minmax(0, 1fr); }
  ${S}.v109 .k109-in { grid-template-columns: minmax(0, 1fr); }
  ${S}.v109 .k109-names { display: flex; flex-wrap: wrap; padding: 8px; }
  ${S}.v109 .k109-names li { padding: 6px 12px; }
  ${S}.v109 .k109-names li.on::before { display: none; }
  ${S}.v109 .k109-names li.on { color: var(--accent-text); }
  ${S}.v114 .k114-wrap { grid-template-columns: minmax(0, 1fr); }
  ${S}.v114 .k114-ring { max-width: 260px; }
  ${S}.v115 .k115-grid { grid-template-columns: minmax(0, 1fr); }
  ${S}.v115 .k115-grid article, ${S}.v115 .k115-grid article:nth-child(-n+2) { grid-column: auto; }
  ${S}.v116 .k116-chart { font-size: .76rem; }
  ${S}.v116 .k116-row { grid-template-columns: 5em repeat(var(--n), minmax(0, 1fr)); gap: 2px; }
  ${S}.v116 .k116-lv { font-size: .66rem; letter-spacing: 0; }
  ${S}.v116 :is(.k116-lab, .k116-bar) { padding: 10px 4px; }
  ${S}.v117 .k117-grid, ${S}.v112 .k112-grid, ${S}.v119 .k119-row, ${S}.v102 .k102-grid, ${S}.v122 .k122-grid, ${S}.v110 .k110-grid { grid-template-columns: minmax(0, 1fr); }
  ${S}.v104 .k104-row, ${S}.v111 .k111-row { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  ${S}.v104 .k104-row article:last-child:nth-child(odd) { grid-column: 1 / -1; }
  ${S}.v104 .k104-row article:last-child:nth-child(odd) .k104-pic { aspect-ratio: 2 / 1; }
  ${S}.v119 .k119-arr { display: none; }
  ${S}.v119 .k119-top, ${S}.v104 .k104-top, ${S}.v106 .k106-top { flex-wrap: wrap; }
  ${S}.v121 .k121-board { min-height: 260px; }
  ${S}.v122 .k122-head { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  ${S}.v123 .k123-panel { grid-template-columns: minmax(0, 1fr); }
  ${S}.v123 .k123-pic img { min-height: 0; aspect-ratio: 16 / 10; }
  ${S}.v125 .k125-list li { grid-template-columns: 72px minmax(0, 1fr); gap: 14px; }
  ${S}.v125 .k125-no { font-size: 2.2rem; }
  ${S}.v118 .k118-dot { width: 110px; height: 110px; }
}`;

const SH = 'shots';
export default {
  blocks: [],
  shapes: [
    {
      type: K,
      variants: [
        { id: 101, name: '두 톤 제목 · 문단형', 묶음: '목록형', usage: 38, source: `${SH}/f48641f2612f/p1_s14.jpg`, 조사: [R(0, 1139, 38)], html: k101 },
        { id: 102, name: '윗줄 색 카드 + 대상 칩', 묶음: '카드 격자', usage: 7, source: `${SH}/5e64c6a07d48/p1_s07.jpg`, 조사: [R(3, 4417, 7)], html: k102 },
        { id: 103, name: '왼쪽 큰 제목 · 오른쪽 문단', 묶음: '좌우 나눔', usage: 6, source: `${SH}/f48641f2612f/p1_s12.jpg`, 조사: [R(4, 6511, 6)], html: k103 },
        { id: 104, name: '강좌 썸네일 줄', 묶음: '사진 강조', usage: 3, source: `${SH}/6ceb270123c9/p0_s08.jpg`, 조사: [R(9, 1132, 3)], html: k104 },
        { id: 105, name: '어두운 띠 · 목록과 전화', 묶음: '어두운 바탕', usage: 3, source: `${SH}/c78ba7ea37b3/p1_s08.jpg`, 조사: [R(14, 6545, 3)], html: k105 },
        { id: 106, name: '▶ 물음 제목 문단', 묶음: '목록형', usage: 3, source: `${SH}/0ff95c6591c0/p0_s14.jpg`, 조사: [R(16, 4936, 3)], html: k106 },
        { id: 107, name: '글 + 연한 틀 사진', 묶음: '사진 강조', usage: 2, source: `${SH}/53520a3751b0/p2_s03.jpg`, 조사: [R(18, 353, 2)], html: k107 },
        { id: 108, name: '질문 + 알약 버튼 줄', 묶음: '가운데 정렬', usage: 2, source: `${SH}/6ceb270123c9/p2_s01.jpg`, 조사: [R(19, 1148, 2)], html: k108 },
        { id: 109, name: '사진 바탕 · 단계 이름 상자', 묶음: '어두운 바탕', usage: 2, source: `${SH}/19bf8d45a02d/p0_s24.jpg`, 조사: [R(20, 691, 2)], html: k109 },
        { id: 110, name: '회색 판 · 번호 링크 카드', 묶음: '카드 격자', usage: 2, source: `${SH}/60fbbd4e5bf5/p0_s04.jpg`, 조사: [R(21, 1272, 2)], html: k110 },
        { id: 111, name: '흐린 바탕 정사각 칸', 묶음: '가운데 정렬', usage: 2, source: `${SH}/c78ba7ea37b3/p0_s18.jpg`, 조사: [R(22, 6523, 2)], html: k111 },
        { id: 112, name: '사진 위 글 카드 4칸', 묶음: '사진 강조', usage: 1, source: `${SH}/5cf5d21f824e/p1_s03.jpg`, 조사: [R(24, 1648, 1)], html: k112 },
        { id: 113, name: '큰 문구 + 오른쪽 그림', 묶음: '좌우 나눔', usage: 1, source: `${SH}/ff505a6c1ec8/p0_s10.jpg`, 조사: [R(25, 1110, 1)], html: k113 },
        { id: 114, name: '원형 단계 도표', 묶음: '가운데 정렬', usage: 1, source: `${SH}/38e38dcd1788/p2_s11.jpg`, 조사: [R(26, 899, 1)], html: k114 },
        { id: 115, name: '어두운 띠 · 단계 카드 2+3', 묶음: '어두운 바탕', usage: 1, source: `${SH}/d9668402655c/p1_s14.jpg`, 조사: [R(27, 1617, 1)], html: k115 },
        { id: 116, name: '레벨 막대 도표', 묶음: '목록형', usage: 1, source: `${SH}/5cf5d21f824e/p1_s09.jpg`, 조사: [R(28, 1654, 1)], html: k116 },
        { id: 117, name: '색 머리 큰 카드 + 태그', 묶음: '카드 격자', usage: 1, source: `${SH}/13bf0bb30f8b/p0_s03.jpg`, 조사: [R(29, 5348, 1)], html: k117 },
        { id: 118, name: '색 원 + 작은 버튼', 묶음: '가운데 정렬', usage: 1, source: `${SH}/968cfdd2cae5/p0_s07.jpg`, 조사: [R(30, 5607, 1)], html: k118 },
        { id: 119, name: '분류 글자 강좌 카드', 묶음: '사진 강조', usage: 1, source: `${SH}/1656fa32fd89/p0_s05.jpg`, 조사: [R(31, 5728, 1)], html: k119 },
        { id: 120, name: '과목 글 + 큰 사진 줄', 묶음: '좌우 나눔', usage: 1, source: 'shots2/376d07fc9550/pg984_n04.jpg', 조사: [R(32, 6275, 1)], html: k120 },
        { id: 121, name: '체크 줄 + 어두운 그림판', 묶음: '좌우 나눔', usage: 1, source: `${SH}/43c5d9d55dda/p0_s01.jpg`, 조사: [R(33, 544, 1)], html: k121 },
        { id: 122, name: '큰 번호 카드 + 체크 칩', 묶음: '카드 격자', usage: 1, source: `${SH}/0b7ceee41d89/p0_s04.jpg`, 조사: [R(34, 594, 1)], html: k122 },
        { id: 123, name: '탭 머리 + 사진 판', 묶음: '사진 강조', usage: 1, source: `${SH}/0624fab02b3a/p2_s06.jpg`, 조사: [R(35, 1219, 1)], html: k123 },
        { id: 124, name: '영상 판 + 요점 + 큰 버튼', 묶음: '가운데 정렬', usage: 1, source: `${SH}/7930cdb7f60b/p2_s19.jpg`, 조사: [R(36, 1258, 1)], html: k124 },
        { id: 125, name: 'POINT 큰 번호 줄', 묶음: '목록형', usage: 1, source: `${SH}/b093bfd31c6d/p1_s06.jpg`, 조사: [R(37, 1548, 1)], html: k125 },
      ],
      css: CSS,
    },
  ],
  covered: [
    C(1, 5045, 19, '커리큘럼#18'), C(2, 6540, 10, '커리큘럼#17'), C(5, 6812, 6, '커리큘럼#11'), C(6, 4827, 5, '커리큘럼#19'),
    C(7, 5246, 5, '커리큘럼#20'), C(8, 6193, 4, '커리큘럼#21'), C(10, 5592, 3, '커리큘럼#22'), C(11, 5947, 3, '커리큘럼#23'),
    C(12, 4559, 3, '커리큘럼#24'), C(13, 4943, 3, '커리큘럼#25'), C(15, 348, 3, '커리큘럼#27'), C(17, 6359, 2, '커리큘럼#26'),
    C(23, 6994, 2, '커리큘럼#28'),
    C(38, 1593, 1, '제외:팝업에 가림'), C(39, 1694, 1, '제외:팝업에 가림'),
  ],
};
