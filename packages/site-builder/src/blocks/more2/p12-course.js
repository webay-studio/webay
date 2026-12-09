// T-104 2단계(한 학원 모양까지 전부) 묶음 (p12-course). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-133): 조사 영역 '커리큘럼'(variants_r0.12.json) 군집 40~79 (40개, 모두 brands=1) → 커리큘럼 모양 201~226.
// 배치·비율·여백만 참고했다. 학원 실제 사진·로고·문구는 쓰지 않는다. 내용은 props(학원.커리큘럼)에서 오고 빈 값이면 그 조각을 뺀다.
// 사진 자리는 항목 사진 → 블록 사진 → 학원 사진 순으로 쓰고, 없으면 색면으로 그린다.
// 군집 → 처리
//   새 모양: 40→201 41→202 42→203 43→204 44→205 45→206 46→207 47→208 48→209 51→210 54→211 55→212 56→213
//            59→214 60→215 61→216 62→217 63→218 64→219 67→220 69→221 70→222 73→223 75→224 76→225 77→226
//   같은 모양(covered): 없음 (기존 1~28과 겹치는 군집 없음)
//   제외(covered): 다른 영역 — 상담 연락처 49 / 팝업·개강 안내 57 / 시간표 58 / 합격실적 띠 66 / 비교표 74·79
//                  팝업에 가림 52·68·71·72 / 빈 캡처 53·65·78 / 캡처 없음 50
import { esc, safeUrl, isBlank } from '../../util.js';
import { list, str, photos } from '../parts.js';

const K = '커리큘럼';
const R = (cluster, sd, brands = 1) => ({ kind: K, cluster, sd, brands });
const X = (cluster, sd, why) => ({ kind: K, cluster, sd, brands: 1, by: `제외:${why}` });
const S = 'shots';

// ───────── 작은 도우미 ─────────
const pad2 = (n) => String(n).padStart(2, '0');
const opt = (v, html) => (isBlank(v) ? '' : html);
const items = (c) => list(c.props.항목).map((x) => (typeof x === 'string' ? { 제목: x } : x ?? {})).filter((s) => !isBlank(s.제목) || !isBlank(s.글));
const no = (s, i) => (isBlank(s.단계) ? i + 1 : s.단계);
const noTxt = (s, i) => { const n = no(s, i); return typeof n === 'number' || /^\d+$/.test(str(n)) ? pad2(n) : str(n); };
const strList = (v) => (typeof v === 'string' ? v.split(/\n|·/) : list(v)).map((x) => str(typeof x === 'string' ? x : x?.글 ?? x?.제목).trim()).filter((x) => !isBlank(x));
/** 항목의 글머리 목록: 목록[] 이 있으면 그것, 없으면 글을 문장 단위로 나눈 것 */
const bullets = (s) => { const own = strList(s.목록); return own.length ? own : strList(s.글); };
const pics = (c) => { const own = photos(c.props.사진); return own.length ? own : photos(c.academy?.사진); };
const picOf = (c, s, i) => photos(s.사진)[0] ?? pics(c)[i];
const img = (p, cls = '') => (p ? `<img${cls ? ` class="${cls}"` : ''} src="${esc(safeUrl(p.그림))}" alt="${esc(p.설명 ?? '')}" loading="lazy">` : '');
const title = (c) => c.atom('제목', 2, { 글: c.props.제목 });
const intro = (c) => opt(c.props.소개, c.atom('본문', 1, { 글: c.props.소개 }));
const head = (c, cls = '') => `<div class="sec-head${cls ? ` ${cls}` : ''}">${title(c)}${intro(c)}</div>`;
const p_ = (s, cls) => opt(s, `<p${cls ? ` class="${cls}"` : ''}>${esc(s)}</p>`);
const span = (s, cls) => opt(s, `<span class="${cls}">${esc(s)}</span>`);
const linkOr = (s, inner, cls) => (isBlank(s.링크) ? `<span class="${cls}">${inner}</span>` : `<a class="${cls}" href="${esc(safeUrl(s.링크))}">${inner}</a>`);
const more = (s, text = '자세히 보기') => opt(s.링크, `<a class="q2-more" href="${esc(safeUrl(s.링크))}">${text} →</a>`);
const ICONS = [
  '<path d="M4 19V5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM8 7h7M8 11h5"/>',
  '<path d="M12 3l9 5-9 5-9-5zM7 10.5V16c0 1.5 2.5 3 5 3s5-1.5 5-3v-5.5"/>',
  '<path d="M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3"/>',
  '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  '<path d="M5 20V10M12 20V4M19 20v-7"/>',
  '<path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.3 6.8 19l1-5.8L3.5 9.2l5.9-.8z"/>',
];
const icon = (i, s = 26) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[i % ICONS.length]}</svg>`;
const CHECK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const ARROW = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const PLUS = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
/** 얼굴 그림 대신 쓰는 단순 사람 모양 */
const FACE = '<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="32" r="14" fill="currentColor"/><path d="M14 80c0-16 12-26 26-26s26 10 26 26z" fill="currentColor"/></svg>';

// ═════════════════════════════════════════════════════════
// 커리큘럼 201~226
// ═════════════════════════════════════════════════════════

// 201 (군집 40) 대표색 가는 띠: 왼쪽 제목 + 오른쪽 동그라미 그림, 아래 단계 줄
const s201 = (c) => {
  const p = pics(c)[0];
  const rows = items(c).map((s, i) => `<li><span class="q201-no">${esc(noTxt(s, i))}</span><div><h4>${esc(s.제목)}${span(s.대상, 'q2-for')}</h4>${p_(s.글)}</div></li>`).join('');
  return c.wrap(`<div class="q201-band"><div class="q201-t">${title(c)}${intro(c)}</div><div class="q201-art" aria-hidden="true">${p ? img(p) : `<i></i><i></i><i></i>`}</div></div><ol class="q201-list">${rows}</ol>`, 'q2');
};

// 202 (군집 41) 따옴표 큰 제목 + 소개, 라벨 탭이 붙은 카드 + 사이 화살표
const s202 = (c) => {
  const cards = items(c).map((s, i) => {
    const p = picOf(c, s, i);
    return `${i ? `<span class="q202-arr" aria-hidden="true">${ARROW}</span>` : ''}<article class="q202-card"><span class="q202-tab">${esc(s.대상 || noTxt(s, i))}</span>${p ? `<figure>${img(p)}</figure>` : ''}<h4>${esc(s.제목)}</h4>${p_(s.글)}</article>`;
  }).join('');
  return c.wrap(`<div class="sec-head q202-head"><div class="q202-quote">${title(c)}</div>${intro(c)}</div><div class="q202-row">${cards}</div>`, 'q2');
};

// 203 (군집 42) STEP 카드: 왼쪽 어두운 영상판 + 오른쪽 제목·글머리 목록
const s203 = (c) => {
  const cards = items(c).map((s, i) => {
    const p = picOf(c, s, i);
    const bl = bullets(s);
    return `<article class="q203-card"><div class="q203-thumb">${img(p)}<span class="q203-step">STEP ${esc(noTxt(s, i))}</span><b>${esc(s.제목)}</b><span class="q203-play">${PLAY}</span></div><div class="q203-body">${span(s.대상, 'q203-for')}<h4>${esc(s.제목)}</h4>${bl.length ? `<ul>${bl.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}${more(s)}</div></article>`;
  }).join('');
  return c.wrap(`${head(c, 'q2-center')}<div class="q203-list">${cards}</div>`, 'q2');
};

// 204 (군집 43) 글 문서형: 가운데 작은 소제목 + 글머리 줄, 사이 가는 선
const s204 = (c) => {
  const parts = items(c).map((s, i) => {
    const bl = bullets(s);
    return `<section class="q204-part"><h4>${esc(s.제목)}</h4>${opt(s.대상, `<p class="q204-for">대상 · ${esc(s.대상)}</p>`)}${bl.length ? `<ul>${bl.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}<span class="q204-n" aria-hidden="true">${esc(noTxt(s, i))}</span></section>`;
  }).join('');
  return c.wrap(`${head(c, 'q2-center')}<div class="q204-doc">${parts}</div>`, 'q2');
};

// 205 (군집 44) 왼쪽 강조 제목 + 오른쪽 화살표, 넓은 사진 카드에 해시태그 띠
const s205 = (c) => {
  const cards = items(c).map((s, i) => {
    const p = picOf(c, s, i);
    return `<article class="q205-card"><div class="q205-pic">${p ? img(p) : '<span class="q205-ph"></span>'}<span class="q205-tag">#${esc(s.제목)}</span></div>${opt(s.대상 || s.글, `<p>${[s.대상, s.글].filter((x) => !isBlank(x)).map(esc).join(' · ')}</p>`)}</article>`;
  }).join('');
  return c.wrap(`<div class="q205-head"><div>${title(c)}${intro(c)}</div><span class="q205-go" aria-hidden="true">${ARROW}</span></div><div class="q205-track" tabindex="0" aria-label="과정 넘겨 보기">${cards}</div>`, 'q2');
};

// 206 (군집 45) 가운데 제목, 왼쪽 아이콘 줄 목록 + 오른쪽 큰 그림
const s206 = (c) => {
  const p = pics(c)[0];
  const rows = items(c).map((s, i) => `<li><span class="q206-ic">${icon(i)}</span><div><h4>${esc(s.제목)}</h4>${opt(s.대상, `<p class="q206-for">${esc(s.대상)}</p>`)}${p_(s.글)}</div></li>`).join('');
  return c.wrap(`${head(c, 'q2-center')}<div class="q206-wrap${p ? '' : ' one'}"><ul class="q206-list">${rows}</ul>${p ? `<figure class="q206-art">${img(p)}</figure>` : ''}</div>`, 'q2');
};

// 207 (군집 46) 회색 바탕 + 흰 카드: 위 사진, 가운데 제목·글, 작은 채움 단추
const s207 = (c) => {
  const cards = items(c).map((s, i) => {
    const p = picOf(c, s, i);
    return `<article class="q207-card">${p ? `<figure>${img(p)}</figure>` : `<div class="q207-ph"><b>${esc(noTxt(s, i))}</b></div>`}<div class="q207-body"><h4>${esc(s.제목)}</h4>${span(s.대상, 'q2-for')}${p_(s.글)}${isBlank(s.링크) ? '' : `<a class="q207-btn" href="${esc(safeUrl(s.링크))}">자세히 보기</a>`}</div></article>`;
  }).join('');
  return c.wrap(`${head(c, 'q2-center')}<div class="q207-grid">${cards}</div>`, 'q2 q2-gray');
};

// 208 (군집 47) 왼쪽 큰 질문 제목 + 단계 탭 줄(첫 칸 진하게) + 아래 3칸 상세 판
const s208 = (c) => {
  const its = items(c);
  const [lead] = its;
  const tabs = its.map((s, i) => `<li class="${i === 0 ? 'on' : ''}"><b>${esc(s.제목)}</b>${span(s.대상, 'q208-sub')}</li>`).join('');
  const bl = lead ? bullets(lead) : [];
  const detail = lead ? `<div class="q208-panel"><div class="q208-lv"><p class="q208-k">STEP ${esc(noTxt(lead, 0))}</p><h3>${esc(lead.제목)}</h3>${opt(lead.대상, `<p class="q208-box"><span>대상</span><b>${esc(lead.대상)}</b></p>`)}</div>${opt(lead.글, `<div class="q208-col"><p class="q208-k">수업 내용</p><p>${esc(lead.글)}</p></div>`)}${bl.length > 1 ? `<div class="q208-col"><p class="q208-k">핵심</p><ul>${bl.map((b) => `<li>${esc(b)}</li>`).join('')}</ul></div>` : ''}</div>` : '';
  return c.wrap(`${head(c, 'q208-head')}<ul class="q208-tabs" role="list">${tabs}</ul>${detail}`, 'q2');
};

// 209 (군집 48) 흐린 판 위 유리 카드 3+2, 동그라미 아이콘, 마지막 카드만 대표색
const s209 = (c) => {
  const its = items(c);
  const cards = its.map((s, i) => `<article class="q209-card${i === its.length - 1 && its.length > 1 ? ' on' : ''}"><span class="q209-ic">${icon(i, 30)}</span>${span(s.대상, 'q209-for')}<h4>${esc(s.제목)}</h4>${p_(s.글)}</article>`).join('');
  return c.wrap(`<div class="q209-stage">${head(c, 'q2-center')}<div class="q209-grid">${cards}</div></div>`, 'q2');
};

// 210 (군집 51) 제목 + 대상별 알약 탭 + 흰 판 안 번호 동그라미 칩 목록
const s210 = (c) => {
  const its = items(c);
  const keys = [...new Set(its.map((s) => str(s.대상).trim()).filter(Boolean))];
  const pills = keys.length > 1 ? `<div class="q210-pills">${keys.map((k, i) => `<span class="${i === 0 ? 'on' : ''}">${esc(k)}</span>`).join('')}</div>` : '';
  const chips = its.map((s, i) => `<li><span class="q210-n">${i + 1}</span>${esc(s.제목)}</li>`).join('');
  const lead = its[0];
  return c.wrap(`${head(c)}${pills}<div class="q210-box">${opt(lead?.대상, `<p class="q210-k">${esc(lead.대상)}</p>`)}<ol class="q210-chips">${chips}</ol></div>`, 'q2');
};

// 211 (군집 54) 강좌 카드 4칸: 위 썸네일 + 제목 2줄 + 아래 정보 줄(대상·단계), 오른쪽 위 쪽 표시
const s211 = (c) => {
  const its = items(c);
  const cards = its.map((s, i) => {
    const p = picOf(c, s, i);
    const rows = [['대상', s.대상], ['단계', isBlank(s.단계) ? '' : noTxt(s, i)]].filter(([, v]) => !isBlank(v));
    return `<article class="q211-card"><div class="q211-thumb">${p ? img(p) : `<span>${esc(s.제목)}</span>`}</div><div class="q211-body"><h4>${esc(s.제목)}</h4>${p_(s.글, 'q211-desc')}${rows.length ? `<dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}${more(s)}</div></article>`;
  }).join('');
  return c.wrap(`<div class="q211-head">${title(c)}<span class="q211-page" aria-hidden="true"><i>‹</i><b>1</b> / ${Math.max(1, Math.ceil(its.length / 4))}<i>›</i></span></div>${intro(c)}<div class="q211-grid">${cards}</div>`, 'q2');
};

// 212 (군집 55) 왼쪽 제목·소개 + 오른쪽 겹친 카드 더미(가운데 카드만 앞으로)
const s212 = (c) => {
  const its = items(c);
  const front = its.length > 1 ? 1 : 0;
  const cards = its.map((s, i) => `<article class="q212-card${i === front ? ' on' : ''}"><h4>${esc(s.제목)}${span(s.대상, 'q2-for')}</h4>${p_(s.글)}</article>`).join('');
  return c.wrap(`<div class="q212-wrap"><div class="q212-left"><span class="q212-mark" aria-hidden="true">${icon(2, 34)}</span>${title(c)}${intro(c)}</div><div class="q212-stack">${cards}</div></div>`, 'q2');
};

// 213 (군집 56) 어두운 사진 덮개 카드 3열: 오른쪽 위 색 번호, 작은 영문 라벨, 큰 제목, 아래 색 줄
const s213 = (c) => {
  const cards = items(c).map((s, i) => {
    const p = picOf(c, s, i);
    return `<article class="q213-card">${img(p, 'q213-bg')}<span class="q213-no">${esc(noTxt(s, i))}</span><div class="q213-txt">${span(s.대상, 'q213-lab')}<h4>${esc(s.제목)}</h4>${p_(s.글)}${more(s)}</div></article>`;
  }).join('');
  return c.wrap(`${head(c)}<div class="q213-grid">${cards}</div>`, 'q2');
};

// 214 (군집 59) 가로로 흐르는 사진 줄(양 끝 잘림) + 사진 아래 이름 + 테두리 더보기 단추
const s214 = (c) => {
  const its = items(c);
  const cards = its.map((s, i) => {
    const p = picOf(c, s, i);
    return `<figure class="q214-item">${p ? img(p) : `<span class="q214-ph">${esc(noTxt(s, i))}</span>`}<figcaption>${esc(s.제목)}</figcaption></figure>`;
  }).join('');
  const link = its.find((s) => !isBlank(s.링크))?.링크;
  return c.wrap(`${head(c, 'q2-center')}<div class="q214-track" tabindex="0" aria-label="과정 사진 넘겨 보기">${cards}</div>${link ? `<div class="q214-btn"><a href="${esc(safeUrl(link))}">더 보기 ${ARROW}</a></div>` : ''}`, 'q2');
};

// 215 (군집 60) 이런 분께: 흰 카드 4열, 큰 색 동그라미 얼굴 + 아래 가운데 글(대상 강조)
const s215 = (c) => {
  const cards = items(c).map((s, i) => `<article class="q215-card"><span class="q215-face t${i % 4}">${FACE}</span><p><b>${esc(s.대상 || s.제목)}</b>${isBlank(s.대상) ? '' : ` ${esc(s.제목)}`}</p>${p_(s.글, 'q215-sub')}</article>`).join('');
  return c.wrap(`${head(c, 'q2-center')}<div class="q215-grid">${cards}</div>`, 'q2 q2-gray');
};

// 216 (군집 61) 가운데 줄바꿈 알약 칩, 첫 칩만 대표색 채움
const s216 = (c) => {
  const chips = items(c).map((s, i) => `<li>${linkOr(s, esc(s.제목), i === 0 ? 'q216-chip on' : 'q216-chip')}</li>`).join('');
  return c.wrap(`${head(c, 'q2-center')}<ul class="q216-chips">${chips}</ul>`, 'q2');
};

// 217 (군집 62) 위 연한 판(제목·영문 부제·사진·가운데 글) + 아래 번호 테두리 줄
const s217 = (c) => {
  const p = pics(c)[0];
  const rows = items(c).map((s, i) => `<li><span class="q217-no">${esc(noTxt(s, i))}</span><div><b>${esc(s.제목)}</b>${opt(s.글, `<span>${esc(s.글)}</span>`)}</div>${span(s.대상, 'q217-for')}</li>`).join('');
  return c.wrap(`<div class="q217-panel">${head(c, 'q2-center')}${p ? `<figure>${img(p)}</figure>` : ''}</div><ol class="q217-rows">${rows}</ol>`, 'q2');
};

// 218 (군집 63) 가운데 대표색 제목 + 기간 머리(진해지는 색) 칸, 아래 흰 글
const s218 = (c) => {
  const its = items(c);
  const n = Math.max(1, its.length);
  const cols = its.map((s, i) => `<div class="q218-col" style="--k:${i === 0 ? 22 : Math.round(72 + (28 * i) / Math.max(1, n - 1))}%"><div class="q218-top"><p class="q218-when">${esc(s.대상 || `${noTxt(s, i)}단계`)}</p><h4>${esc(s.제목)}</h4></div>${p_(s.글, 'q218-txt')}</div>`).join('');
  return c.wrap(`${head(c, 'q2-center q218-head')}<div class="q218-grid" style="--n:${Math.min(n, 4)}">${cols}</div>`, 'q2');
};

// 219 (군집 64) 굵은 제목 + 작은 회색 부제, 오른쪽 + 펼침 줄 목록
const s219 = (c) => {
  const rows = items(c).map((s) => {
    const bl = bullets(s);
    const sub = [s.대상, ...strList(s.목록)].filter((x) => !isBlank(x)).join(' · ');
    return `<details class="q219-row"><summary><div><b>${esc(s.제목)}</b>${opt(sub, `<span>${esc(sub)}</span>`)}</div><i aria-hidden="true">${PLUS}</i></summary>${bl.length ? `<ul>${bl.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}${more(s)}</details>`;
  }).join('');
  return c.wrap(`${head(c)}<div class="q219-list">${rows}</div>`, 'q2');
};

// 220 (군집 67) 어두운 바탕 · 꺾쇠 제목 · 흰 카드 2열(제목 + 꽉 찬 어두운 단추)
const s220 = (c) => {
  const cards = items(c).map((s) => `<article class="q220-card"><h4>${esc(s.제목)}</h4>${p_(s.대상, 'q220-for')}${linkOr(s, esc(s.글 || s.제목), 'q220-btn')}</article>`).join('');
  return c.wrap(`<div class="sec-head q2-center q220-head"><div class="q220-t"><span aria-hidden="true">‹</span>${title(c)}<span aria-hidden="true">›</span></div>${intro(c)}</div><div class="q220-grid">${cards}</div>`, 'q2 dark');
};

// 221 (군집 69) 왼쪽 영문 라벨 + 두 줄 큰 제목 + 소개 + 아이콘 2열 / 오른쪽 꽉 찬 사진
const s221 = (c) => {
  const p = pics(c)[0];
  const feats = items(c).map((s, i) => `<li><span class="q221-ic">${icon(i, 20)}</span><div><b>${esc(s.제목)}</b>${p_(s.글 || s.대상)}</div></li>`).join('');
  return c.wrap(`<div class="q221-wrap${p ? '' : ' one'}"><div class="q221-left"><p class="q221-lab">CURRICULUM</p>${title(c)}${intro(c)}<ul class="q221-feats">${feats}</ul></div>${p ? `<figure class="q221-pic">${img(p)}</figure>` : ''}</div>`, 'q2');
};

// 222 (군집 70) 가운데 제목 + 왼쪽 단계 상자(아래 꼬리) / 오른쪽 그 단계의 흐름 칩(화살표 연결)
const s222 = (c) => {
  const rows = items(c).map((s) => {
    const flow = strList(s.목록).length ? strList(s.목록) : [s.대상, s.글].filter((x) => !isBlank(x)).map(str);
    return `<li><span class="q222-box">${esc(s.제목)}</span><div class="q222-flow">${flow.map((f, j) => `${j ? `<i aria-hidden="true">${ARROW}</i>` : ''}<span>${esc(f)}</span>`).join('')}</div></li>`;
  }).join('');
  return c.wrap(`${head(c, 'q2-center')}<ol class="q222-rows">${rows}</ol>`, 'q2 q2-soft');
};

// 223 (군집 73) 큰 타일 2열씩, 어두운·밝은 판이 번갈아(영문 라벨 + 제목 + 밑줄 + 굵은 한 줄)
const s223 = (c) => {
  const tiles = items(c).map((s, i) => `<article class="q223-tile ${i % 2 ? 'lt' : 'dk'}"><p class="q223-lab">STEP ${esc(noTxt(s, i))}</p><h4>${esc(s.제목)}</h4>${p_(s.글, 'q223-txt')}${opt(s.대상, `<p class="q223-for">${esc(s.대상)}</p>`)}${more(s)}</article>`).join('');
  return c.wrap(`${head(c)}<div class="q223-grid">${tiles}</div>`, 'q2');
};

// 224 (군집 75) 노란 알약 라벨 + 제목, 회색 탭 판(첫 탭 진하게) + 처방 판(주의 줄·체크 칩), 아래 체크 카드 4열
const s224 = (c) => {
  const its = items(c);
  const [lead] = its;
  const tabs = its.map((s, i) => `<span class="${i === 0 ? 'on' : ''}">${esc(s.제목)}</span>`).join('');
  const checks = lead ? bullets(lead) : [];
  const panel = lead ? `<div class="q224-panel">${span(lead.대상, 'q224-tag')}<h3>${esc(lead.제목)}</h3>${checks.length ? `<ul class="q224-checks">${checks.map((b) => `<li>${CHECK}<span>${esc(b)}</span></li>`).join('')}</ul>` : ''}</div>` : '';
  const cards = its.map((s, i) => `<article class="q224-card"><h4>${esc(noTxt(s, i))}. ${esc(s.제목)}</h4><ul>${[s.대상, ...bullets(s)].filter((x) => !isBlank(x)).map((b) => `<li>${CHECK}<span>${esc(b)}</span></li>`).join('')}</ul></article>`).join('');
  return c.wrap(`<div class="q224-wrap"><div class="sec-head q224-head"><span class="q224-pill">CURRICULUM</span>${title(c)}${intro(c)}</div><div class="q224-tabs">${tabs}</div>${panel}<div class="q224-grid">${cards}</div></div>`, 'q2');
};

// 225 (군집 76) 흐린 큰 번호 + 선 사이 작은 라벨 + 제목 + 소개, 윗선 색 카드 2열, 인용 한 줄
const s225 = (c) => {
  const its = items(c);
  const cards = its.map((s, i) => `<article class="q225-card t${i % 3}"><h4>${esc(s.제목)}</h4>${span(s.대상, 'q2-for')}${p_(s.글)}</article>`).join('');
  return c.wrap(`<div class="sec-head q2-center q225-head"><p class="q225-big" aria-hidden="true">01</p><p class="q225-lab">커리큘럼</p>${title(c)}${intro(c)}</div><div class="q225-grid">${cards}</div>${opt(its[0]?.제목, `<p class="q225-quote">“${esc(its.map((s) => s.제목).filter((x) => !isBlank(x)).join(', '))}”</p>`)}`, 'q2');
};

// 226 (군집 77) 사진 위 어둡게 덮은 판 한 장씩 넘김: 가운데 알약 번호 + 큰 제목 + 글, 오른쪽 위 점
const s226 = (c) => {
  const its = items(c);
  const slides = its.map((s, i) => {
    const p = picOf(c, s, i);
    return `<article class="q226-slide">${img(p, 'q226-bg')}<div class="q226-txt"><span class="q226-pill">${esc(s.대상 || `과정 ${noTxt(s, i)}`)}</span><h3>${esc(s.제목)}</h3>${p_(s.글)}${more(s)}</div><span class="q226-dots" aria-hidden="true">${its.map((_, j) => `<i${j === i ? ' class="on"' : ''}></i>`).join('')}</span></article>`;
  }).join('');
  return c.wrap(`${head(c, 'q2-center')}<div class="q226-track" tabindex="0" aria-label="과정 넘겨 보기">${slides}</div>`, 'q2');
};

// ═════════════════ CSS ═════════════════
const V = (id) => `.sec-curri.v${id}`;
const CSS = `
.sec-curri.q2 h4 { margin: 0; }
.sec-curri.q2 p { margin: 0; }
.sec-curri.q2 :is(ol, ul) { list-style: none; margin: 0; padding: 0; }
.sec-curri.q2 img { display: block; width: 100%; height: 100%; object-fit: cover; }
.sec-curri.q2 .q2-center { text-align: center; }
.sec-curri.q2 .q2-for { display: inline-block; margin-left: 8px; padding: 2px 10px; border-radius: 999px; background: var(--brand-soft); color: var(--brand-text, var(--brand)); font-size: .78rem; font-weight: 700; vertical-align: middle; }
.sec-curri.q2 .q2-more { display: inline-block; margin-top: 10px; color: var(--brand-text, var(--brand)); font-size: .88rem; font-weight: 700; text-decoration: none; }
body .sec-curri.q2-gray { background: var(--bg-alt); }
body .sec-curri.q2-soft { background: var(--brand-soft); }

${V(201)} .q201-band { display: flex; align-items: center; justify-content: space-between; gap: 24px; min-height: 120px; padding: 18px clamp(20px, 5vw, 64px); border-radius: var(--radius); background: var(--brand); color: var(--brand-contrast); overflow: hidden; }
${V(201)} .q201-t :is(h1, h2, h3, p) { color: inherit; margin: 0; }
${V(201)} .q201-t p { opacity: .9; margin-top: 6px; }
${V(201)} .q201-art { flex: none; width: 150px; height: 110px; position: relative; }
${V(201)} .q201-art img { border-radius: 50%; width: 110px; height: 110px; margin-left: auto; border: 4px solid color-mix(in srgb, var(--brand-contrast) 50%, transparent); }
${V(201)} .q201-art i { position: absolute; border-radius: 50%; background: var(--brand-contrast); opacity: .22; }
${V(201)} .q201-art i:nth-child(1) { width: 90px; height: 90px; right: 0; top: 10px; }
${V(201)} .q201-art i:nth-child(2) { width: 46px; height: 46px; right: 80px; top: 0; opacity: .35; }
${V(201)} .q201-art i:nth-child(3) { width: 30px; height: 30px; right: 70px; bottom: 0; opacity: .5; }
${V(201)} .q201-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0 28px; margin-top: 28px !important; }
${V(201)} .q201-list li { display: flex; gap: 14px; padding: 16px 0; border-bottom: 1px solid var(--line); }
${V(201)} .q201-no { flex: none; font-size: 1.5rem; font-weight: 800; color: var(--brand-text, var(--brand)); line-height: 1.1; }
${V(201)} .q201-list p { margin-top: 4px; color: var(--muted); }

${V(202)} .q202-quote :is(h1, h2, h3) { font-size: clamp(1.6rem, 3.4vw, 2.4rem); }
${V(202)} .q202-quote :is(h1, h2, h3)::before { content: '“'; color: var(--accent-text, var(--brand)); }
${V(202)} .q202-quote :is(h1, h2, h3)::after { content: '”'; color: var(--accent-text, var(--brand)); }
${V(202)} .q202-head { text-align: center; max-width: 720px; margin-inline: auto; }
${V(202)} .q202-row { display: flex; align-items: stretch; gap: 10px; }
${V(202)} .q202-card { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; padding: 0 16px 20px; border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); border: 1px solid var(--line); }
${V(202)} .q202-tab { margin-top: -1px; padding: 6px 22px; border-radius: 0 0 12px 12px; background: var(--brand); color: var(--brand-contrast); font-weight: 800; font-size: .9rem; }
${V(202)} .q202-card figure { margin: 4px 0 0; width: 100%; aspect-ratio: 4 / 3; border-radius: calc(var(--radius) * .6); overflow: hidden; }
${V(202)} .q202-card p { color: var(--muted); font-size: .9rem; }
${V(202)} .q202-arr { flex: none; align-self: center; color: var(--accent-text, var(--brand)); }

${V(203)} .q203-list { display: grid; gap: 18px; max-width: 920px; margin-inline: auto; }
${V(203)} .q203-card { display: grid; grid-template-columns: minmax(0, 300px) minmax(0, 1fr); gap: 28px; align-items: center; padding: 16px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
${V(203)} .q203-thumb { position: relative; aspect-ratio: 16 / 9; border-radius: calc(var(--radius) * .7); overflow: hidden; background: var(--dark-bg); color: var(--dark-text); padding: 16px; display: flex; flex-direction: column; justify-content: flex-start; }
${V(203)} .q203-thumb img { position: absolute; inset: 0; opacity: .38; }
${V(203)} .q203-thumb > :not(img) { position: relative; }
${V(203)} .q203-step { font-size: .78rem; font-weight: 800; letter-spacing: .08em; opacity: .85; }
${V(203)} .q203-thumb b { font-size: 1.15rem; margin-top: 4px; }
${V(203)} .q203-play { position: absolute !important; left: 16px; bottom: 14px; width: 38px; height: 38px; border-radius: 50%; background: var(--dark-text); color: var(--dark-bg); display: grid; place-items: center; }
${V(203)} .q203-for { color: var(--accent-text, var(--brand)); font-size: .86rem; font-weight: 800; }
${V(203)} .q203-body h4 { margin: 4px 0 10px; font-size: 1.1rem; }
${V(203)} .q203-body li { position: relative; padding-left: 14px; color: var(--muted); font-size: .92rem; line-height: 1.7; }
${V(203)} .q203-body li::before { content: ''; position: absolute; left: 2px; top: .8em; width: 4px; height: 4px; border-radius: 50%; background: currentColor; }

${V(204)} .q204-doc { max-width: 860px; margin-inline: auto; border-top: 2px solid var(--text); }
${V(204)} .q204-part { position: relative; padding: 26px 8px 26px 56px; border-bottom: 1px solid var(--line); }
${V(204)} .q204-n { position: absolute; left: 8px; top: 26px; font-weight: 800; color: var(--muted); font-size: .9rem; }
${V(204)} .q204-part h4 { font-size: 1.02rem; }
${V(204)} .q204-for { margin-top: 4px !important; font-size: .84rem; color: var(--accent-text, var(--brand)); font-weight: 700; }
${V(204)} .q204-part ul { margin-top: 10px !important; }
${V(204)} .q204-part li { font-size: .9rem; color: var(--muted); line-height: 1.75; }
${V(204)} .q204-part li::before { content: '- '; }

${V(205)} .q205-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 22px; }
${V(205)} .q205-head :is(h1, h2, h3) { margin: 0; }
${V(205)} .q205-head :is(h1, h2, h3)::first-letter { color: var(--accent-text, var(--brand)); }
${V(205)} .q205-head p { margin-top: 6px; color: var(--muted); }
${V(205)} .q205-go { flex: none; color: var(--text); }
${V(205)} .q205-track { display: flex; gap: 24px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 8px; }
${V(205)} .q205-card { flex: 0 0 calc(50% - 12px); min-width: 0; scroll-snap-align: start; }
${V(205)} .q205-pic { position: relative; aspect-ratio: 16 / 9; border-radius: var(--radius); overflow: hidden; background: var(--brand-soft); }
${V(205)} .q205-ph { display: block; width: 100%; height: 100%; background: linear-gradient(135deg, var(--brand-soft), var(--bg-alt)); }
${V(205)} .q205-tag { position: absolute; left: 16px; bottom: 16px; max-width: calc(100% - 32px); padding: 6px 12px; background: var(--brand); color: var(--brand-contrast); font-weight: 800; font-size: 1.05rem; }
${V(205)} .q205-card > p { margin-top: 10px; color: var(--muted); font-size: .92rem; }

${V(206)} .q206-wrap { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(24px, 5vw, 64px); align-items: center; }
${V(206)} .q206-wrap.one { grid-template-columns: minmax(0, 1fr); max-width: 720px; margin-inline: auto; }
${V(206)} .q206-list { display: grid; gap: 34px; }
${V(206)} .q206-list li { display: grid; grid-template-columns: 52px minmax(0, 1fr); gap: 18px; align-items: start; }
${V(206)} .q206-ic { width: 52px; height: 52px; border-radius: 14px; background: var(--brand-soft); color: var(--brand-text, var(--brand)); display: grid; place-items: center; }
${V(206)} .q206-list h4 { font-size: 1rem; letter-spacing: .02em; }
${V(206)} .q206-for { margin-top: 2px !important; font-size: .84rem; font-weight: 700; color: var(--accent-text, var(--brand)); }
${V(206)} .q206-list p:not(.q206-for) { margin-top: 6px; color: var(--muted); font-size: .92rem; }
${V(206)} .q206-art { margin: 0; aspect-ratio: 4 / 3; border-radius: 40% 60% 55% 45% / 50% 45% 55% 50%; overflow: hidden; }

${V(207)} .q207-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 22px; }
${V(207)} .q207-card { background: var(--surface); box-shadow: var(--shadow); overflow: hidden; display: flex; flex-direction: column; }
${V(207)} .q207-card figure { margin: 0; aspect-ratio: 4 / 3; }
${V(207)} .q207-ph { aspect-ratio: 4 / 3; display: grid; place-items: center; background: var(--brand-soft); color: var(--brand-text, var(--brand)); font-size: 2rem; }
${V(207)} .q207-body { padding: 20px 18px 24px; text-align: center; display: grid; justify-items: center; gap: 10px; }
${V(207)} .q207-body p { color: var(--muted); font-size: .9rem; }
${V(207)} .q207-btn { padding: 6px 14px; background: var(--brand); color: var(--brand-contrast); font-size: .82rem; text-decoration: none; border-radius: 3px; }

${V(208)} .q208-head { text-align: left; }
${V(208)} .q208-head :is(h1, h2, h3) { font-size: clamp(1.6rem, 3.2vw, 2.3rem); }
${V(208)} .q208-tabs { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; margin-bottom: 18px !important; }
${V(208)} .q208-tabs li { display: grid; justify-items: center; gap: 2px; padding: 14px 10px; border: 1px solid var(--line); border-radius: calc(var(--radius) * .8); background: var(--surface); text-align: center; }
${V(208)} .q208-tabs li.on { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }
${V(208)} .q208-tabs b { font-size: 1.02rem; }
${V(208)} .q208-sub { font-size: .8rem; opacity: .75; }
${V(208)} .q208-panel { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0; padding: 28px 8px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
${V(208)} .q208-panel > div { padding: 0 24px; }
${V(208)} .q208-panel > div + div { border-left: 1px solid var(--line); }
${V(208)} .q208-k { font-size: .78rem; letter-spacing: .08em; color: var(--muted); font-weight: 700; margin-bottom: 10px !important; }
${V(208)} .q208-lv h3 { margin: 0 0 14px; font-size: 1.7rem; }
${V(208)} .q208-box { display: grid; gap: 4px; padding: 12px 14px; border-radius: calc(var(--radius) * .6); background: var(--brand-soft); }
${V(208)} .q208-box span { font-size: .78rem; color: var(--muted); }
${V(208)} .q208-box b { font-size: 1.1rem; color: var(--brand-text, var(--brand)); }
${V(208)} .q208-col p:not(.q208-k), ${V(208)} .q208-col li { line-height: 1.75; }
${V(208)} .q208-col li::before { content: '· '; color: var(--brand-text, var(--brand)); }

${V(209)} .q209-stage { padding: clamp(24px, 4vw, 48px); border-radius: calc(var(--radius) * 1.5); background: linear-gradient(135deg, var(--brand-soft), var(--bg-alt) 55%, var(--brand-soft)); }
${V(209)} .q209-grid { display: flex; flex-wrap: wrap; justify-content: center; gap: 18px; }
${V(209)} .q209-card { flex: 0 1 calc((100% - 36px) / 3); min-width: 220px; display: grid; justify-items: center; align-content: start; gap: 10px; text-align: center; padding: 28px 22px; border-radius: calc(var(--radius) * 1.2); background: color-mix(in srgb, var(--surface) 78%, transparent); border: 1px solid color-mix(in srgb, var(--surface) 60%, var(--line)); box-shadow: var(--shadow); }
${V(209)} .q209-card.on { background: var(--brand); color: var(--brand-contrast); border-color: var(--brand); }
${V(209)} .q209-ic { width: 68px; height: 68px; border-radius: 50%; display: grid; place-items: center; background: var(--brand); color: var(--brand-contrast); }
${V(209)} .q209-card.on .q209-ic { background: var(--brand-contrast); color: var(--brand); }
${V(209)} .q209-for { font-size: .86rem; font-weight: 800; color: var(--brand-text, var(--brand)); }
${V(209)} .q209-card.on .q209-for { color: inherit; }
${V(209)} .q209-card h4 { font-size: 1.2rem; }
${V(209)} .q209-card p { font-size: .9rem; color: var(--muted); }
${V(209)} .q209-card.on p { color: inherit; opacity: .88; }

${V(210)} .q210-pills { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
${V(210)} .q210-pills span { padding: 7px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surface); font-size: .86rem; font-weight: 700; }
${V(210)} .q210-pills .on { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }
${V(210)} .q210-box { padding: 20px 22px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
${V(210)} .q210-k { font-size: .78rem; color: var(--muted); }
${V(210)} .q210-k { margin-bottom: 12px !important; font-weight: 700; }
${V(210)} .q210-chips { display: flex; flex-wrap: wrap; gap: 10px 18px; }
${V(210)} .q210-chips li { display: inline-flex; align-items: center; gap: 8px; font-size: .9rem; }
${V(210)} .q210-n { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; background: var(--brand); color: var(--brand-contrast); font-size: .76rem; font-weight: 800; }

${V(211)} .q211-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
${V(211)} .q211-head :is(h1, h2, h3) { margin: 0; }
${V(211)} .q211-page { display: inline-flex; align-items: center; gap: 8px; color: var(--muted); font-size: .88rem; white-space: nowrap; }
${V(211)} .q211-page i { font-style: normal; width: 26px; height: 26px; border-radius: 50%; border: 1px solid var(--line); display: grid; place-items: center; }
${V(211)} .q211-page b { color: var(--text); }
${V(211)} .q211-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; margin-top: 18px; }
${V(211)} .q211-card { border: 1px solid var(--line); border-radius: calc(var(--radius) * .8); overflow: hidden; background: var(--surface); display: flex; flex-direction: column; }
${V(211)} .q211-thumb { aspect-ratio: 16 / 10; background: var(--brand-soft); display: grid; place-items: center; color: var(--brand-text, var(--brand)); font-weight: 800; }
${V(211)} .q211-body { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
${V(211)} .q211-body h4 { font-size: .98rem; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
${V(211)} .q211-desc { font-size: .84rem; color: var(--muted); }
${V(211)} .q211-body dl { margin: auto 0 0; display: grid; gap: 4px; }
${V(211)} .q211-body dl div { display: flex; justify-content: space-between; gap: 8px; font-size: .84rem; }
${V(211)} .q211-body dt { color: var(--muted); }
${V(211)} .q211-body dd { margin: 0; font-weight: 800; }

${V(212)} .q212-wrap { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: clamp(24px, 5vw, 64px); align-items: center; }
${V(212)} .q212-mark { color: var(--accent-text, var(--brand)); }
${V(212)} .q212-left :is(h1, h2, h3) { margin: 10px 0; }
${V(212)} .q212-left :is(h1, h2, h3)::first-line { color: var(--brand-text, var(--brand)); }
${V(212)} .q212-left p { color: var(--muted); }
${V(212)} .q212-stack { display: grid; }
${V(212)} .q212-card { padding: 22px 26px; border-radius: calc(var(--radius) * 1.4); background: var(--surface); border: 1px solid var(--line); box-shadow: var(--shadow); margin-left: 40px; background: var(--bg-alt); }
${V(212)} .q212-card + .q212-card { margin-top: -18px; }
${V(212)} .q212-card.on { position: relative; z-index: 1; margin-left: 0; margin-right: 40px; background: var(--surface); box-shadow: var(--shadow-hover, var(--shadow)); }
${V(212)} .q212-card h4 { font-size: 1.02rem; }
${V(212)} .q212-card p { margin-top: 8px; color: var(--muted); font-size: .9rem; line-height: 1.7; }

${V(213)} .q213-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
${V(213)} .q213-card { position: relative; min-height: 260px; border-radius: calc(var(--radius) * .7); overflow: hidden; background: var(--dark-bg); color: var(--dark-text); display: flex; align-items: flex-end; border-bottom: 4px solid var(--accent, var(--brand)); }
${V(213)} .q213-bg { position: absolute; inset: 0; }
${V(213)} .q213-card::before { content: ''; position: absolute; inset: 0; z-index: 1; background: linear-gradient(180deg, rgb(0 0 0 / .1), rgb(0 0 0 / .78)); }
${V(213)} .q213-no { position: absolute; z-index: 2; right: 16px; top: 12px; font-size: 1.3rem; font-weight: 800; color: var(--dark-text); text-shadow: 0 1px 4px rgb(0 0 0 / .5); }
${V(213)} .q213-txt { position: relative; z-index: 2; padding: 20px; display: grid; gap: 6px; }
${V(213)} .q213-lab { font-size: .7rem; letter-spacing: .12em; font-weight: 800; text-transform: uppercase; opacity: .85; }
${V(213)} .q213-txt h4 { font-size: 1.45rem; color: var(--dark-text); }
${V(213)} .q213-txt p { font-size: .88rem; color: var(--dark-text); opacity: .9; }
${V(213)} .q213-txt .q2-more { color: var(--dark-text); font-size: .8rem; font-weight: 600; opacity: .85; }

${V(214)} .q214-track { display: flex; gap: 18px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 4px 0 8px; margin-inline: calc(var(--pad, 20px) * -1); padding-inline: var(--pad, 20px); scroll-padding-inline: var(--pad, 20px); }
${V(214)} .q214-item { flex: 0 0 clamp(180px, 22vw, 240px); margin: 0; scroll-snap-align: start; text-align: center; }
${V(214)} .q214-track { align-items: flex-start; }
${V(214)} .q214-item img, ${V(214)} .q214-ph { height: auto; aspect-ratio: 3 / 2; border-radius: calc(var(--radius) * .6); }
${V(214)} .q214-ph { display: grid; place-items: center; background: var(--brand-soft); color: var(--brand-text, var(--brand)); font-weight: 800; font-size: 1.4rem; }
${V(214)} figcaption { margin-top: 12px; font-size: .95rem; }
${V(214)} .q214-btn { margin-top: 26px; text-align: center; }
${V(214)} .q214-btn a { display: inline-flex; align-items: center; gap: 34px; padding: 12px 18px 12px 26px; border: 1.5px solid var(--text); border-radius: 999px; color: var(--text); text-decoration: none; font-weight: 700; }

${V(215)} .q215-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
${V(215)} .q215-card { display: grid; justify-items: center; align-content: start; gap: 16px; padding: 22px 16px 26px; text-align: center; background: var(--surface); border: 1px solid var(--line); border-radius: calc(var(--radius) * .8); }
${V(215)} .q215-face { width: min(70%, 140px); aspect-ratio: 1; border-radius: 50%; overflow: hidden; display: flex; align-items: flex-end; justify-content: center; }
${V(215)} .q215-face svg { width: 74%; height: auto; }
${V(215)} .q215-face.t0 { background: var(--brand-soft); color: var(--brand); }
${V(215)} .q215-face.t1 { background: color-mix(in srgb, var(--accent, var(--brand)) 22%, var(--surface)); color: var(--accent, var(--brand)); }
${V(215)} .q215-face.t2 { background: var(--bg-alt); color: var(--muted); }
${V(215)} .q215-face.t3 { background: color-mix(in srgb, var(--brand) 32%, var(--surface)); color: var(--brand); }
${V(215)} .q215-card > p { font-size: .95rem; line-height: 1.6; }
${V(215)} .q215-card b { color: var(--accent-text, var(--brand)); }
${V(215)} .q215-sub { font-size: .84rem !important; color: var(--muted); }

${V(216)} .q216-chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; max-width: 900px; margin-inline: auto; }
${V(216)} .q216-chip { display: inline-block; min-width: 120px; padding: 13px 28px; border-radius: 999px; border: 1px solid var(--line); background: var(--surface); color: var(--muted); text-align: center; font-weight: 600; text-decoration: none; }
${V(216)} .q216-chip.on { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }

${V(217)} .q217-panel { padding: clamp(24px, 4vw, 44px); border-radius: var(--radius); background: var(--brand-soft); }
${V(217)} .q217-panel figure { margin: 18px auto 0; max-width: 640px; aspect-ratio: 16 / 7; border-radius: var(--radius); overflow: hidden; }
${V(217)} .q217-rows { display: grid; gap: 14px; max-width: 760px; margin: 36px auto 0 !important; }
${V(217)} .q217-rows li { display: flex; align-items: center; gap: 16px; padding: 12px 18px; border: 1.5px solid var(--brand); border-radius: calc(var(--radius) * .6); }
${V(217)} .q217-no { flex: none; width: 34px; height: 34px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); display: grid; place-items: center; font-size: .84rem; font-weight: 800; }
${V(217)} .q217-rows div { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: baseline; }
${V(217)} .q217-rows div span { color: var(--muted); font-size: .88rem; }
${V(217)} .q217-for { flex: none; font-size: .8rem; color: var(--brand-text, var(--brand)); font-weight: 700; }

${V(218)} .q218-head :is(h1, h2, h3) { color: var(--brand-text, var(--brand)); }
${V(218)} .q218-grid { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); border: 1px solid var(--line); }
${V(218)} .q218-col + .q218-col { border-left: 1px solid var(--line); }
${V(218)} .q218-top { background: color-mix(in srgb, var(--brand) var(--k), var(--surface)); color: var(--brand-contrast); padding: 0; }
${V(218)} .q218-col:first-child .q218-top { color: var(--text); }
${V(218)} .q218-when, ${V(218)} .q218-top h4 { padding: 12px 18px; font-size: 1.05rem; }
${V(218)} .q218-when { color: inherit; border-bottom: 1px solid color-mix(in srgb, currentColor 25%, transparent); font-weight: 600; }
${V(218)} .q218-top h4 { font-size: 1.15rem; }
${V(218)} .q218-txt { padding: 18px; color: var(--text); line-height: 1.8; }

${V(219)} .q219-list { border-top: 1px solid var(--line); }
${V(219)} .q219-row { border-bottom: 1px solid var(--line); }
${V(219)} .q219-row summary { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 18px 4px; cursor: pointer; list-style: none; }
${V(219)} .q219-row summary::-webkit-details-marker { display: none; }
${V(219)} .q219-row summary b { display: block; font-size: 1.1rem; }
${V(219)} .q219-row summary span { display: block; margin-top: 4px; font-size: .8rem; color: var(--muted); }
${V(219)} .q219-row summary i { flex: none; color: var(--muted); transition: transform .2s; }
${V(219)} .q219-row[open] summary i { transform: rotate(45deg); }
${V(219)} .q219-row ul { padding: 0 4px 16px !important; }
${V(219)} .q219-row li { color: var(--muted); font-size: .92rem; line-height: 1.7; }
${V(219)} .q219-row .q2-more { margin: 0 4px 16px; }

${V(220)} .q220-t { display: inline-flex; align-items: center; gap: 12px; }
${V(220)} .q220-t span { font-size: 1.6rem; opacity: .7; }
${V(220)} .q220-t :is(h1, h2, h3) { margin: 0; }
${V(220)} .q220-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 22px; max-width: 900px; margin-inline: auto; }
${V(220)} .q220-card { display: grid; gap: 14px; justify-items: stretch; text-align: center; padding: 28px 30px; border-radius: calc(var(--radius) * .7); background: var(--dark-text); color: var(--dark-bg); }
${V(220)} .q220-card h4 { font-size: 1.12rem; color: var(--dark-bg); }
${V(220)} .q220-for { font-size: .86rem; color: var(--dark-bg); opacity: .75; }
${V(220)} .q220-btn { display: block; padding: 13px 14px; background: var(--dark-bg); color: var(--dark-text); font-weight: 700; text-decoration: none; }

${V(221)} .q221-wrap { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(24px, 4vw, 56px); align-items: stretch; }
${V(221)} .q221-wrap.one { grid-template-columns: minmax(0, 1fr); }
${V(221)} .q221-left { align-self: center; }
${V(221)} .q221-lab { font-size: .8rem; font-weight: 800; letter-spacing: .14em; color: var(--accent-text, var(--brand)); }
${V(221)} .q221-left :is(h1, h2, h3) { margin: 12px 0 16px; font-size: clamp(1.8rem, 4vw, 2.8rem); line-height: 1.25; }
${V(221)} .q221-left > p, ${V(221)} .q221-left .sec-head p { color: var(--muted); }
${V(221)} .q221-feats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 18px; margin-top: 28px !important; }
${V(221)} .q221-feats li { display: flex; gap: 12px; align-items: flex-start; }
${V(221)} .q221-ic { flex: none; width: 40px; height: 40px; border-radius: 50%; background: var(--brand-soft); color: var(--brand-text, var(--brand)); display: grid; place-items: center; }
${V(221)} .q221-feats b { font-size: .95rem; }
${V(221)} .q221-feats p { margin-top: 2px; font-size: .84rem; color: var(--muted); }
${V(221)} .q221-pic { margin: 0; min-height: 320px; border-radius: var(--radius) 0 0 var(--radius); overflow: hidden; }

${V(222)} .q222-rows { display: grid; gap: 22px; max-width: 980px; margin-inline: auto; }
${V(222)} .q222-rows li { display: grid; grid-template-columns: 180px minmax(0, 1fr); gap: 32px; align-items: center; }
${V(222)} .q222-box { position: relative; display: grid; place-items: center; min-height: 58px; padding: 10px 14px; border-radius: calc(var(--radius) * .8); background: var(--brand); color: var(--brand-contrast); font-weight: 800; text-align: center; }
${V(222)} .q222-rows li + li .q222-box::before { content: ''; position: absolute; top: -16px; left: 50%; width: 0; height: 0; border: 7px solid transparent; border-top-color: var(--brand); transform: translateX(-50%); }
${V(222)} .q222-flow { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
${V(222)} .q222-flow span { padding: 8px 16px; border-radius: 999px; background: var(--surface); border: 1px solid var(--line); font-size: .9rem; }
${V(222)} .q222-flow i { color: var(--brand-text, var(--brand)); display: inline-flex; }

${V(223)} .q223-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
${V(223)} .q223-tile { min-height: 200px; padding: 32px clamp(20px, 3vw, 40px); display: grid; align-content: center; gap: 10px; }
${V(223)} .q223-tile.dk { background: var(--dark-bg); color: var(--dark-text); --text: var(--dark-text); --muted: var(--dark-muted); }
${V(223)} .q223-tile.lt { background: var(--bg-alt); color: var(--text); }
${V(223)} .q223-lab { font-size: .9rem; letter-spacing: .06em; color: var(--muted); }
${V(223)} .q223-tile h4 { font-size: 1.45rem; padding-bottom: 14px; border-bottom: 1px solid currentColor; width: fit-content; min-width: 50%; }
${V(223)} .q223-tile.dk h4 { color: var(--dark-text); }
${V(223)} .q223-txt { font-size: .86rem; color: var(--muted); }
${V(223)} .q223-for { font-weight: 800; font-size: 1.05rem; }
${V(223)} .q223-tile.dk .q2-more { color: var(--dark-text); }

${V(224)} .q224-wrap { padding: clamp(22px, 4vw, 40px); border: 1px solid var(--line); border-radius: calc(var(--radius) * 1.4); background: var(--surface); }
${V(224)} .q224-head { text-align: left; }
${V(224)} .q224-pill { display: inline-block; padding: 5px 14px; border-radius: 999px; background: color-mix(in srgb, var(--accent, var(--brand)) 18%, var(--surface)); color: var(--text); font-size: .76rem; font-weight: 800; letter-spacing: .04em; }
${V(224)} .q224-head :is(h1, h2, h3) { margin: 12px 0 8px; }
${V(224)} .q224-tabs { display: flex; gap: 6px; padding: 6px; border-radius: calc(var(--radius) * .9); background: var(--bg-alt); overflow-x: auto; }
${V(224)} .q224-tabs span { flex: 1 0 auto; padding: 12px 18px; border-radius: calc(var(--radius) * .7); text-align: center; font-size: .9rem; font-weight: 700; color: var(--muted); white-space: nowrap; }
${V(224)} .q224-tabs .on { background: var(--brand); color: var(--brand-contrast); }
${V(224)} .q224-panel { margin-top: 18px; padding: 24px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--bg-alt); }
${V(224)} .q224-tag { display: inline-block; padding: 3px 10px; border-radius: 4px; background: var(--brand-soft); color: var(--brand-text, var(--brand)); font-size: .76rem; font-weight: 800; }
${V(224)} .q224-panel h3 { margin: 10px 0 16px; font-size: 1.3rem; }
${V(224)} .q224-checks { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; }
${V(224)} .q224-checks li { display: flex; gap: 8px; align-items: center; padding: 12px 14px; border: 1px solid var(--line); border-radius: calc(var(--radius) * .6); background: var(--surface); font-size: .86rem; }
${V(224)} .q224-checks svg, ${V(224)} .q224-card svg { flex: none; color: var(--brand-text, var(--brand)); }
${V(224)} .q224-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 14px; margin-top: 30px; padding-top: 30px; border-top: 1px solid var(--line); }
${V(224)} .q224-card { padding: 18px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--bg-alt); }
${V(224)} .q224-card h4 { font-size: 1rem; margin-bottom: 10px; }
${V(224)} .q224-card li { display: flex; gap: 6px; align-items: flex-start; font-size: .84rem; color: var(--muted); line-height: 1.6; }
${V(224)} .q224-card li svg { margin-top: 3px; }

${V(225)} .q225-head { max-width: 680px; margin-inline: auto; }
${V(225)} .q225-big { font-size: clamp(2.4rem, 5vw, 3.4rem); font-weight: 800; line-height: 1; color: var(--line); }
${V(225)} .q225-lab { display: inline-flex; align-items: center; gap: 8px; margin: 8px 0 10px !important; font-size: .76rem; font-weight: 700; }
${V(225)} .q225-lab::before, ${V(225)} .q225-lab::after { content: ''; width: 14px; height: 1px; background: currentColor; }
${V(225)} .q225-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; max-width: 760px; margin-inline: auto; }
${V(225)} .q225-card { padding: 18px 20px; border-radius: calc(var(--radius) * .8); border: 1px solid var(--line); border-top: 3px solid var(--brand); background: var(--bg-alt); }
${V(225)} .q225-card.t1 { border-top-color: var(--accent, var(--brand)); }
${V(225)} .q225-card.t2 { border-top-color: var(--muted); }
${V(225)} .q225-card h4 { display: inline; font-size: .98rem; color: var(--brand-text, var(--brand)); }
${V(225)} .q225-card p { margin-top: 8px; font-size: .86rem; color: var(--muted); line-height: 1.7; }
${V(225)} .q225-quote { margin-top: 30px !important; text-align: center; font-size: clamp(1.1rem, 2.4vw, 1.4rem); font-weight: 700; color: var(--accent-text, var(--brand)); }

${V(226)} .q226-track { display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 6px; }
${V(226)} .q226-slide { position: relative; flex: 0 0 100%; min-height: 340px; scroll-snap-align: start; border-radius: calc(var(--radius) * 1.4); overflow: hidden; background: var(--dark-bg); color: var(--dark-text); display: grid; place-items: center; text-align: center; }
${V(226)} .q226-bg { position: absolute; inset: 0; }
${V(226)} .q226-slide::before { content: ''; position: absolute; inset: 0; z-index: 1; background: rgb(0 0 0 / .62); }
${V(226)} .q226-txt { position: relative; z-index: 2; max-width: 760px; padding: 40px 24px; display: grid; justify-items: center; gap: 14px; }
${V(226)} .q226-pill { padding: 5px 14px; border-radius: 999px; background: rgb(0 0 0 / .55); border: 1px solid var(--accent, var(--brand)); font-size: .82rem; font-weight: 700; color: var(--dark-text); }
${V(226)} .q226-txt h3 { margin: 0; font-size: clamp(1.5rem, 3.4vw, 2.2rem); color: var(--dark-text); }
${V(226)} .q226-txt p { color: var(--dark-text); opacity: .92; line-height: 1.8; }
${V(226)} .q226-txt .q2-more { color: var(--dark-text); }
${V(226)} .q226-dots { position: absolute; z-index: 2; right: 22px; top: 20px; display: flex; gap: 7px; }
${V(226)} .q226-dots i { width: 10px; height: 10px; border-radius: 50%; background: var(--dark-text); opacity: .9; }
${V(226)} .q226-dots i.on { background: var(--accent, var(--brand)); opacity: 1; }

@media (max-width: 720px) {
  ${V(201)} .q201-band { min-height: 96px; }
  ${V(201)} .q201-art { width: 80px; height: 80px; }
  ${V(201)} .q201-art img { width: 80px; height: 80px; }
  ${V(201)} .q201-art i:nth-child(1) { width: 64px; height: 64px; top: 8px; }
  ${V(201)} .q201-art i:nth-child(2) { right: 50px; }
  ${V(201)} .q201-art i:nth-child(3) { right: 46px; }
  ${V(202)} .q202-row { flex-direction: column; }
  ${V(202)} .q202-arr { transform: rotate(90deg); }
  ${V(203)} .q203-card { grid-template-columns: minmax(0, 1fr); gap: 16px; }
  ${V(204)} .q204-part { padding-left: 40px; }
  ${V(205)} .q205-card { flex-basis: 86%; }
  ${V(206)} .q206-wrap { grid-template-columns: minmax(0, 1fr); }
  ${V(206)} .q206-art { order: -1; }
  ${V(206)} .q206-list { gap: 22px; }
  ${V(208)} .q208-tabs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  ${V(208)} .q208-panel { grid-template-columns: minmax(0, 1fr); gap: 20px; padding: 22px 0; }
  ${V(208)} .q208-panel > div { padding: 0 20px; }
  ${V(208)} .q208-panel > div + div { border-left: 0; border-top: 1px solid var(--line); padding-top: 20px; }
  ${V(209)} .q209-card { flex-basis: 100%; min-width: 0; }
  ${V(211)} .q211-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  ${V(212)} .q212-wrap { grid-template-columns: minmax(0, 1fr); }
  ${V(212)} .q212-card { margin-left: 18px; }
  ${V(212)} .q212-card.on { margin-right: 18px; }
  ${V(213)} .q213-grid { grid-template-columns: minmax(0, 1fr); }
  ${V(213)} .q213-card { min-height: 220px; }
  ${V(215)} .q215-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  ${V(216)} .q216-chip { min-width: 0; padding: 10px 18px; }
  ${V(218)} .q218-grid { grid-template-columns: minmax(0, 1fr); }
  ${V(218)} .q218-col + .q218-col { border-left: 0; border-top: 1px solid var(--line); }
  ${V(220)} .q220-card { padding: 22px 18px; }
  ${V(221)} .q221-wrap { grid-template-columns: minmax(0, 1fr); }
  ${V(221)} .q221-feats { grid-template-columns: minmax(0, 1fr); }
  ${V(221)} .q221-pic { min-height: 220px; border-radius: var(--radius); }
  ${V(222)} .q222-rows li { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  ${V(223)} .q223-grid { grid-template-columns: minmax(0, 1fr); }
  ${V(223)} .q223-tile { min-height: 160px; }
  ${V(224)} .q224-panel { padding: 18px; }
  ${V(226)} .q226-slide { min-height: 300px; }
  ${V(226)} .q226-dots { right: 50%; transform: translateX(50%); top: 14px; }
}`;

export default {
  blocks: [],
  shapes: [
    {
      type: '커리큘럼',
      variants: [
        { id: 201, name: '색 띠 제목 + 동그라미 그림', 묶음: '띠·배경', usage: 1, source: `${S}/39196f8413bb/p2_s00.jpg`, 조사: [R(40, 1706)], html: s201 },
        { id: 202, name: '따옴표 제목 + 라벨 탭 카드', 묶음: '카드 흐름', usage: 1, source: `${S}/0ba92a5ae0c6/p1_s06.jpg`, 조사: [R(41, 1767)], html: s202 },
        { id: 203, name: '영상판 STEP + 글머리', 묶음: '목록·문서', usage: 1, source: `${S}/229bfc782b0f/p1_s13.jpg`, 조사: [R(42, 2073)], html: s203 },
        { id: 204, name: '글 문서형 소제목 줄', 묶음: '목록·문서', usage: 1, source: `${S}/229bfc782b0f/p1_s18.jpg`, 조사: [R(43, 2078)], html: s204 },
        { id: 205, name: '사진 카드 + 해시태그 띠', 묶음: '사진 강조', usage: 1, source: `${S}/2cea4a9466c2/p0_s06.jpg`, 조사: [R(44, 2713)], html: s205 },
        { id: 206, name: '아이콘 줄 + 큰 그림', 묶음: '좌우 나눔', usage: 1, source: `${S}/28f50a79ef41/p0_s02.jpg`, 조사: [R(45, 4333)], html: s206 },
        { id: 207, name: '사진 카드 + 작은 단추', 묶음: '사진 강조', usage: 1, source: `${S}/28f50a79ef41/p0_s03.jpg`, 조사: [R(46, 4334)], html: s207 },
        { id: 208, name: '단계 탭 + 3칸 상세 판', 묶음: '탭·펼침', usage: 1, source: `${S}/5e64c6a07d48/p1_s06.jpg`, 조사: [R(47, 4416)], html: s208 },
        { id: 209, name: '유리 카드 3+2 끝 강조', 묶음: '카드 흐름', usage: 1, source: `${S}/f4f19d474efa/p0_s03.jpg`, 조사: [R(48, 4553)], html: s209 },
        { id: 210, name: '대상 알약 + 번호 칩 판', 묶음: '탭·펼침', usage: 1, source: `${S}/d55c9119e7ce/p0_s06.jpg`, 조사: [R(51, 5263)], html: s210 },
        { id: 211, name: '강좌 카드 4칸 + 정보 줄', 묶음: '사진 강조', usage: 1, source: `${S}/9e65e587ed1c/p0_s04.jpg`, 조사: [R(54, 5686)], html: s211 },
        { id: 212, name: '왼쪽 소개 + 겹친 카드', 묶음: '좌우 나눔', usage: 1, source: `${S}/1656fa32fd89/p0_s09.jpg`, 조사: [R(55, 5732)], html: s212 },
        { id: 213, name: '어두운 사진 카드 색 번호', 묶음: '사진 강조', usage: 1, source: `${S}/6a3899535172/p0_s08.jpg`, 조사: [R(56, 5812)], html: s213 },
        { id: 214, name: '사진 흐름 줄 + 더보기', 묶음: '사진 강조', usage: 1, source: `${S}/f48641f2612f/p0_s06.jpg`, 조사: [R(59, 6014)], html: s214 },
        { id: 215, name: '동그라미 얼굴 대상 카드', 묶음: '카드 흐름', usage: 1, source: `${S}/f48641f2612f/p1_s13.jpg`, 조사: [R(60, 6036)], html: s215 },
        { id: 216, name: '가운데 알약 칩 모음', 묶음: '탭·펼침', usage: 1, source: `${S}/f48641f2612f/p1_s16.jpg`, 조사: [R(61, 6039)], html: s216 },
        { id: 217, name: '소개 판 + 번호 테두리 줄', 묶음: '목록·문서', usage: 1, source: `${S}/f48641f2612f/p2_s03.jpg`, 조사: [R(62, 6046)], html: s217 },
        { id: 218, name: '기간 색 머리 칸 표', 묶음: '목록·문서', usage: 1, source: `${S}/32539bd47ce6/p2_s06.jpg`, 조사: [R(63, 6095)], html: s218 },
        { id: 219, name: '+ 펼침 줄 목록', 묶음: '탭·펼침', usage: 1, source: 'shots2/376d07fc9550/pg984_n08.jpg', 조사: [R(64, 6279)], html: s219 },
        { id: 220, name: '어두운 바탕 이름 카드 단추', 묶음: '띠·배경', usage: 1, source: `${S}/661831e0b937/p2_s03.jpg`, 조사: [R(67, 6492)], html: s220 },
        { id: 221, name: '큰 제목 아이콘 2열 + 사진', 묶음: '좌우 나눔', usage: 1, source: `${S}/3c44161d09cb/p1_s02.jpg`, 조사: [R(69, 6993)], html: s221 },
        { id: 222, name: '단계 상자 + 흐름 칩 줄', 묶음: '띠·배경', usage: 1, source: `${S}/dc6bbaf0b385/p0_s06.jpg`, 조사: [R(70, 7007)], html: s222 },
        { id: 223, name: '명암 교차 큰 타일', 묶음: '띠·배경', usage: 1, source: `${S}/734d6a9db7a8/p0_s04.jpg`, 조사: [R(73, 7430)], html: s223 },
        { id: 224, name: '유형 탭 + 처방 판 + 체크', 묶음: '탭·펼침', usage: 1, source: `${S}/2c06c61912ec/p1_s04.jpg`, 조사: [R(75, 7547)], html: s224 },
        { id: 225, name: '흐린 큰 번호 + 윗선 카드', 묶음: '카드 흐름', usage: 1, source: `${S}/bdf0a2fd802f/p0_s03.jpg`, 조사: [R(76, 7621)], html: s225 },
        { id: 226, name: '사진 덮개 한 장 넘김', 묶음: '사진 강조', usage: 1, source: `${S}/c2ecd490842c/p0_s11.jpg`, 조사: [R(77, 8763)], html: s226 },
      ],
      css: CSS,
    },
  ],
  covered: [
    // 제외: 커리큘럼이 아닌 다른 영역
    X(49, 4672, '다른 영역(상담 연락처 단추)'), X(57, 5848, '다른 영역(팝업·개강 안내)'), X(58, 5865, '다른 영역(시간표)'),
    X(66, 6448, '다른 영역(합격실적 띠)'), X(74, 7545, '다른 영역(비교표)'), X(79, 8775, '다른 영역(비교표)'),
    // 제외: 캡처로 모양을 알 수 없음
    X(52, 5289, '팝업에 가림'), X(68, 6578, '팝업에 가림'), X(71, 7113, '팝업에 가림'), X(72, 7117, '팝업에 가림'),
    X(53, 5245, '빈 캡처(작업 화면 틀)'), X(65, 6284, '빈 캡처'), X(78, 8769, '빈 캡처'),
    X(50, 4931, '캡처 없음'),
  ],
};
