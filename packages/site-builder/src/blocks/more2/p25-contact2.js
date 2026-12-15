// T-190 3단계(1,125곳 조사 '새 모양 필요' 군집) 묶음 (p25-contact2). 이 파일은 이 몫 작업자만 고친다.
// 맡은 영역: 상담신청 11·상담폼 6·카카오상담 3·채용폼 1·자주묻는질문 7 (docs/research/academy-shape-gaps-1000.md '새 모양 필요 목록').
// 새 모양 번호는 401~415 (상담신청 401~409 · 상담폼 410 · 카카오상담 411~413 · 자주묻는질문 414~415).
// 같은 모양·제외 군집은 covered 에 적는다. 조사 sd = 1000곳 군집 center_sd_id.
//
// 모양(배치·칸 수·바탕)만 참고했다. 학원 실제 사진·로고·문구는 쓰지 않는다(색 칸·도형·기본 문구만).
// 빈 값은 그 조각을 빼고 그린다. 모든 글은 esc() 로 감싼다. 색은 CSS 변수만 쓴다.
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { list, str } from '../parts.js';
import { 상담신청 } from '../sections.js';
import { 상담폼, 카카오상담 } from '../extra.js';

// 새 입력 항목 (이미 있으면 그대로 둔다)
const addInputs = (def, more) => { if (def) for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(상담신청, {
  상담항목: { label: '상담 항목 목록 (모양 401~409, 글을 주려면 {제목, 글} 로)', type: 'list', default: ['수강 상담', '레벨 테스트', '입학 상담', '학습 상담', '체험 수업'] },
});
addInputs(상담폼, {
  문의분류: { label: '문의 분류 고르기 목록 (모양 410)', type: 'list', default: ['수강 상담', '레벨 테스트', '입학 문의', '기타 문의'] },
});
addInputs(카카오상담, {
  카드항목: { label: '카드 항목 목록 (모양 412·413)', type: 'list', default: ['수강 상담', '입학 문의', '자료 요청'] },
});

// ───────── 공용 조각 ─────────
const toItem = (x) => (typeof x === 'string' ? { 제목: x } : x ?? {});
const items = (v) => list(v).map(toItem).filter((x) => !isBlank(str(x.제목).trim()));
const brs = (s) => esc(s).replace(/\r?\n/g, '<br>');
const ttl = (c, cls = 'cs2-title') => (isBlank(c.props.제목) ? '' : `<h2 class="${cls}">${esc(c.props.제목)}</h2>`);
const txt = (s, cls = 'cs2-text') => (isBlank(s) ? '' : `<p class="${cls}">${brs(s)}</p>`);
const sub = (x) => (isBlank(x.글) ? '' : `<small>${brs(x.글)}</small>`);
const tel = (c) => (isBlank(c.academy?.전화) ? '' : telHref(c.academy.전화));
const kakao = (c) => (isBlank(c.academy?.카카오채널) ? '' : safeUrl(c.academy.카카오채널));
const go = (c) => tel(c) || kakao(c);
const extOf = (h) => (/^https?:/i.test(str(h)) ? ' rel="noopener"' : '');
/** 전화 · 카카오 버튼 줄 (없으면 빈 값) */
const btnRow = (c) => {
  const t = tel(c); const k = kakao(c);
  if (!t && !k) return '';
  return `<div class="cs2-btns">${t ? `<a class="cs2-btn is-main" href="${esc(t)}">전화 상담</a>` : ''}${k ? `<a class="cs2-btn" href="${esc(k)}"${extOf(k)}>카카오톡 상담</a>` : ''}</div>`;
};
/** 항목 옆 작은 신청 단추 (전화 우선, 없으면 카카오, 둘 다 없으면 빈 값) */
const pill = (c, label = '신청하기') => {
  const h = go(c);
  return h ? `<a class="cs2-pill" href="${esc(h)}"${extOf(h)}>${esc(label)}</a>` : '';
};

// ═════════════════ 상담신청 401~409 ═════════════════
// 401 (군집 7·9곳): 번호 붙은 3칸 카드 · 윗선 굵게 (아이콘 행 대신 번호)
const c401 = (c) => c.wrap(`${ttl(c)}${txt(c.props.글)}<ol class="cs2-num">${items(c.props.상담항목).map((x, i) => `<li><span>${String(i + 1).padStart(2, '0')}</span><b>${esc(x.제목)}</b>${sub(x)}</li>`).join('')}</ol>${btnRow(c)}`);

// 402 (군집 10·6곳): 2열 카드 · 제목 + 배지
const c402 = (c) => c.wrap(`${ttl(c)}<div class="cs2-grid2">${items(c.props.상담항목).map((x, i) => `<article class="cs2-card"><span class="cs2-badge">${esc(isBlank(x.배지) ? String(i + 1).padStart(2, '0') : x.배지)}</span><h3>${esc(x.제목)}</h3>${sub(x)}</article>`).join('')}</div>${btnRow(c)}`);

// 403 (군집 13·5곳): 왼쪽 제목·버튼 / 오른쪽 세로 카드 3장 (좌우 분할)
const c403 = (c) => c.wrap(`<div class="cs2-split"><div>${ttl(c)}${txt(c.props.글)}${btnRow(c)}</div><ul class="cs2-stack">${items(c.props.상담항목).slice(0, 3).map((x) => `<li><h3>${esc(x.제목)}</h3>${sub(x)}</li>`).join('')}</ul></div>`);

// 404 (군집 19·3곳): 사진 칸 + 상담 안내 나란히 (색 칸 사진 자리)
const c404 = (c) => c.wrap(`<div class="cs2-pair"><div class="cs2-ph" aria-hidden="true"></div><div>${ttl(c)}${txt(c.props.글)}<ul class="cs2-dots">${items(c.props.상담항목).map((x) => `<li>${esc(x.제목)}</li>`).join('')}</ul>${btnRow(c)}</div></div>`);

// 405 (군집 20·3곳): 연한 대표색 바탕 · 원 아이콘 카드 2×2
const c405 = (c) => c.wrap(`${ttl(c)}${txt(c.props.글)}<div class="cs2-grid2">${items(c.props.상담항목).slice(0, 4).map((x) => `<article><span class="cs2-dot" aria-hidden="true"></span><h3>${esc(x.제목)}</h3>${sub(x)}</article>`).join('')}</div>${btnRow(c)}`);

// 406 (군집 26·3곳): 둥근 칩 5열 · 상담 과정 한눈에
const c406 = (c) => c.wrap(`${ttl(c)}${txt(c.props.글)}<ul class="cs2-chips">${items(c.props.상담항목).slice(0, 5).map((x) => `<li>${esc(x.제목)}</li>`).join('')}</ul>${btnRow(c)}`);

// 407 (군집 27·3곳): 목록 줄 · 오른쪽 신청 단추
const c407 = (c) => c.wrap(`${ttl(c)}${txt(c.props.글)}<ul class="cs2-rows">${items(c.props.상담항목).map((x) => `<li><div><b>${esc(x.제목)}</b>${sub(x)}</div>${pill(c)}</li>`).join('')}</ul>`);

// 408 (군집 34·2곳): 어두운 바탕 · 문구 왼쪽 / 버튼 오른쪽
const c408 = (c) => c.wrap(`<div class="cs2-dark"><div>${ttl(c)}${txt(c.props.글)}</div>${btnRow(c)}</div>`);

// 409 (군집 36·2곳): 세 칸 카드 · 칸마다 신청 단추
const c409 = (c) => c.wrap(`${ttl(c)}<div class="cs2-grid3">${items(c.props.상담항목).slice(0, 3).map((x) => `<article class="cs2-card"><h3>${esc(x.제목)}</h3>${sub(x)}${pill(c)}</article>`).join('')}</div>`);

const CONSULT_CSS = `/* 상담신청 401~409 (T-195) */
:is(.sec-consult, .sec-form) .cs2-title { margin: 0 0 12px; font-family: var(--font-head); font-size: var(--h-sec); font-weight: var(--h-weight); letter-spacing: var(--h-tracking); line-height: var(--h-leading); overflow-wrap: anywhere; }
:is(.sec-consult, .sec-form) .cs2-text { margin: 0 0 24px; color: var(--muted); line-height: var(--leading); overflow-wrap: anywhere; }
:is(.sec-consult, .sec-form) .cs2-btns { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 24px; }
:is(.sec-consult, .sec-form) .cs2-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 22px; border: 1px solid var(--text); border-radius: var(--btn-radius, var(--radius)); color: var(--text); font-weight: 700; text-decoration: none; }
:is(.sec-consult, .sec-form) .cs2-btn.is-main { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }
:is(.sec-consult, .sec-form) .cs2-card { min-width: 0; padding: 22px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
:is(.sec-consult, .sec-form) h3 { margin: 0; font-size: 1.05rem; line-height: 1.45; overflow-wrap: anywhere; }
:is(.sec-consult, .sec-form) small { display: block; margin-top: 6px; color: var(--muted); line-height: 1.5; overflow-wrap: anywhere; }
:is(.sec-consult, .sec-form) .cs2-pill { flex: none; display: inline-flex; align-items: center; min-height: 40px; padding: 0 18px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-weight: 700; text-decoration: none; }
.sec-consult .cs2-grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.sec-consult .cs2-grid3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.sec-consult .cs2-badge { display: inline-flex; width: max-content; padding: 2px 10px; border-radius: 999px; background: var(--brand-soft); color: var(--brand-text); font-size: .78rem; font-weight: 800; }
.sec-consult.v401 .cs2-num { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.sec-consult.v401 .cs2-num li { display: grid; gap: 6px; align-content: start; min-width: 0; padding: 22px; border-top: 2px solid var(--text); background: var(--surface); }
.sec-consult.v401 .cs2-num span { font-weight: 800; color: var(--brand-text); font-variant-numeric: tabular-nums; }
.sec-consult.v401 .cs2-num b { font-size: 1.05rem; overflow-wrap: anywhere; }
.sec-consult.v401 .cs2-num small { margin: 0; }
.sec-consult.v402 .cs2-card { display: grid; gap: 8px; align-content: start; }
.sec-consult.v403 .cs2-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 40px; align-items: center; }
.sec-consult.v403 .cs2-stack { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; min-width: 0; }
.sec-consult.v403 .cs2-stack li { min-width: 0; padding: 18px 20px; border-left: 4px solid var(--brand); background: var(--surface); }
.sec-consult.v404 .cs2-pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 32px; align-items: center; }
.sec-consult.v404 .cs2-ph { aspect-ratio: 4 / 3; border-radius: var(--radius); background: var(--brand-soft); }
.sec-consult.v404 .cs2-dots { list-style: none; margin: 18px 0 0; padding: 0; display: grid; gap: 10px; }
.sec-consult.v404 .cs2-dots li { position: relative; padding-left: 22px; overflow-wrap: anywhere; }
.sec-consult.v404 .cs2-dots li::before { content: ''; position: absolute; left: 0; top: .55em; width: 10px; height: 10px; border-radius: 50%; background: var(--brand); }
.sec-consult.v405 { background: var(--brand-soft); }
.sec-consult.v405 .cs2-grid2 article { display: grid; gap: 8px; align-content: start; min-width: 0; padding: 22px; border-radius: var(--radius); background: var(--surface); border: 0; }
.sec-consult.v405 .cs2-dot { display: block; width: 36px; height: 36px; border-radius: 50%; background: var(--brand); }
.sec-consult.v406 .cs2-chips { list-style: none; margin: 0 0 24px; padding: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; }
.sec-consult.v406 .cs2-chips li { min-width: 0; padding: 14px 8px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); text-align: center; font-weight: 700; font-size: .95rem; overflow-wrap: anywhere; }
.sec-consult.v407 .cs2-rows { list-style: none; margin: 0; padding: 0; border-top: 2px solid var(--text); }
.sec-consult.v407 .cs2-rows li { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-width: 0; padding: 18px 4px; border-bottom: 1px solid var(--line); }
.sec-consult.v407 .cs2-rows div { min-width: 0; }
.sec-consult.v407 .cs2-rows b { overflow-wrap: anywhere; }
.sec-consult.v408 .cs2-dark { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 24px; align-items: center; padding: clamp(24px, 4vw, 40px); border-radius: var(--radius); background: var(--dark-bg); color: var(--dark-text); }
.sec-consult.v408 .cs2-dark :is(.cs2-title, .cs2-text, .cs2-btn) { color: inherit; }
.sec-consult.v408 .cs2-dark .cs2-btn { border-color: currentColor; }
.sec-consult.v408 .cs2-dark .cs2-btn.is-main { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }
.sec-consult.v408 .cs2-dark .cs2-btns { margin-top: 0; }
.sec-consult.v409 .cs2-card { display: grid; gap: 10px; align-content: start; border-top: 3px solid var(--brand); }
.sec-consult.v409 .cs2-pill { margin-top: 6px; justify-self: start; }
@media (max-width: 720px) {
  .sec-consult .cs2-grid2, .sec-consult .cs2-grid3, .sec-consult.v401 .cs2-num, .sec-consult.v403 .cs2-split, .sec-consult.v404 .cs2-pair, .sec-consult.v408 .cs2-dark { grid-template-columns: minmax(0, 1fr); }
  .sec-consult.v406 .cs2-chips { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-consult.v407 .cs2-rows li { align-items: flex-start; flex-direction: column; }
}`;

// ═════════════════ 상담폼 410 ═════════════════
// 410 (군집 15·4곳): 문의 분류 고르기 칩 + 입력칸 두 칸 격자 + 가운데 넓은 단추 (분류는 라디오, 자바스크립트 없이 동작)
const fields = (c) => list(c.props.항목).map((k) => str(k).trim()).filter(Boolean)
  .map((k) => (/문의|내용|메모|말씀/.test(k)
    ? `<label class="cs2-f cs2-wide"><span>${esc(k)}</span><textarea name="${esc(k)}" rows="3"></textarea></label>`
    : `<label class="cs2-f"><span>${esc(k)}</span><input name="${esc(k)}"></label>`)).join('');
const FORM_BOX = (c) => {
  const none = isBlank(c.props.보낼주소);
  const action = none ? '#' : safeUrl(c.props.보낼주소);
  const guard = none ? ` onsubmit="alert('상담 접수처가 아직 정해지지 않았습니다. 전화로 문의해 주세요.');return false"` : '';
  return `<form class="cs2-form" method="post" action="${esc(action)}"${guard}>`;
};
const f410 = (c) => {
  const cats = list(c.props.문의분류).map((x) => str(x).trim()).filter(Boolean);
  const chips = cats.map((s, i) => `<label class="cs2-chip"><input type="radio" name="category" value="${esc(s)}"${i === 0 ? ' checked' : ''}><span>${esc(s)}</span></label>`).join('');
  return c.wrap(`${ttl(c)}${txt(c.props.소개)}${cats.length ? `<div class="cs2-cat" role="radiogroup" aria-label="문의 분류">${chips}</div>` : ''}${FORM_BOX(c)}<div class="cs2-fgrid">${fields(c)}</div><button class="cs2-submit" type="submit">${esc(c.props.버튼글자)}</button></form>`);
};
const FORM = [
  { id: 410, name: '분류 칩 · 두 칸 입력', 묶음: '칩 고르기', usage: 2, source: 'shots/3d98cc87edff/p1_s05.jpg', 조사: [{ kind: '상담폼', cluster: 15, sd: 12781, brands: 2 }], html: f410 },
];

const FORM_CSS = `/* 상담폼 410·418~420 (T-195, T-202) */
.sec-form .cs2-cat { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 18px; }
.sec-form .cs2-chip { position: relative; }
.sec-form .cs2-chip input { position: absolute; opacity: 0; width: 1px; height: 1px; margin: 0; }
.sec-form .cs2-chip span { display: inline-flex; align-items: center; min-height: 40px; padding: 0 16px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); color: var(--text); font-weight: 600; cursor: pointer; }
.sec-form .cs2-chip input:checked + span { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }
.sec-form .cs2-chip input:focus-visible + span { outline: 2px solid var(--brand-text); outline-offset: 2px; }
.sec-form .cs2-fgrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 16px; }
.sec-form .cs2-f { display: grid; gap: 6px; min-width: 0; }
.sec-form .cs2-f span { font-size: .9rem; font-weight: 700; }
.sec-form .cs2-f input, .sec-form .cs2-f textarea { font: inherit; width: 100%; min-width: 0; padding: .7em .9em; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); color: var(--text); }
.sec-form .cs2-wide { grid-column: 1 / -1; }
.sec-form .cs2-submit { width: 100%; min-height: calc(var(--btn-h, 48px) + 4px); margin-top: 18px; border: 0; border-radius: var(--btn-radius, var(--radius)); background: var(--brand); color: var(--brand-contrast); font: inherit; font-weight: 800; cursor: pointer; }
@media (max-width: 720px) { .sec-form .cs2-fgrid { grid-template-columns: minmax(0, 1fr); } }`;

// ═════════════════ 카카오상담 411~413 ═════════════════
const pair = (c) => {
  const t = isBlank(c.props.제목) ? '' : `<strong>${esc(c.props.제목)}</strong>`;
  const g = isBlank(c.props.글) ? '' : `<span>${brs(c.props.글)}</span>`;
  return t || g ? `<div>${t}${g}</div>` : '';
};
const kk = (c) => {
  const h = kakao(c);
  return h ? `<a class="kk2-btn" href="${esc(h)}" rel="noopener">${esc(c.props.버튼글자)}</a>` : '';
};
// 411 (군집 2·13곳): 어두운 띠 · 문구 왼쪽 / 노랑 대신 강조 단추 오른쪽
const k411 = (c) => c.wrap(`<div class="kk2-band">${pair(c)}${kk(c)}</div>`);
// 412 (군집 4·5곳): 어두운 바탕 · 가운데 제목 + 카드 3칸 + 단추
const k412 = (c) => c.wrap(`<div class="kk2-dk">${isBlank(c.props.제목) ? '' : `<strong class="kk2-t">${esc(c.props.제목)}</strong>`}<div class="kk2-grid">${items(c.props.카드항목).slice(0, 3).map((x) => `<article><h3>${esc(x.제목)}</h3>${sub(x)}</article>`).join('')}</div>${kk(c)}</div>`);
// 413 (군집 5·3곳): 강조 색 띠 · 가운데 칩 + 단추
const k413 = (c) => c.wrap(`<div class="kk2-tone">${pair(c)}<ul class="kk2-chips">${items(c.props.카드항목).slice(0, 3).map((x) => `<li>${esc(x.제목)}</li>`).join('')}</ul>${kk(c)}</div>`);
const KAKAO = [
  { id: 411, name: '어두운 띠 · 문구 왼쪽 단추 오른쪽', 묶음: '어두운 바탕', usage: 6, source: 'shots/58ba05bec00e/p0_s08.jpg', 조사: [{ kind: '카카오상담', cluster: 2, sd: 14085, brands: 6 }], html: k411 },
  { id: 412, name: '어두운 바탕 · 카드 3칸', 묶음: '카드 격자', usage: 2, source: 'shots/423563543085/p1_s03.jpg', 조사: [{ kind: '카카오상담', cluster: 4, sd: 15415, brands: 2 }], html: k412 },
  { id: 413, name: '강조 색 띠 · 칩 3개', 묶음: '색 띠', usage: 2, source: 'shots/647bb5bda750/p1_s07.jpg', 조사: [{ kind: '카카오상담', cluster: 5, sd: 10587, brands: 2 }], html: k413 },
];
const KAKAO_CSS = `/* 카카오상담 411~413 (T-195) */
.sec-kakao .kk2-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 22px; border-radius: var(--btn-radius, var(--radius)); background: var(--brand); color: var(--brand-contrast); font-weight: 800; text-decoration: none; }
.sec-kakao.v411 .kk2-band { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 20px; align-items: center; padding: clamp(20px, 3vw, 32px); border-radius: var(--radius); background: var(--dark-bg); color: var(--dark-text); }
.sec-kakao.v411 .kk2-band strong { display: block; font-size: 1.2rem; overflow-wrap: anywhere; }
.sec-kakao.v411 .kk2-band span { display: block; margin-top: 6px; overflow-wrap: anywhere; }
.sec-kakao.v412 .kk2-dk { padding: clamp(24px, 4vw, 40px); border-radius: var(--radius); background: var(--dark-bg); color: var(--dark-text); text-align: center; }
.sec-kakao.v412 .kk2-t { display: block; font-size: 1.3rem; overflow-wrap: anywhere; }
.sec-kakao.v412 .kk2-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin: 24px 0; }
.sec-kakao.v412 .kk2-grid article { min-width: 0; padding: 18px; border: 1px solid currentColor; border-radius: var(--radius); }
.sec-kakao.v412 h3 { margin: 0; font-size: 1rem; overflow-wrap: anywhere; }
.sec-kakao.v412 small { display: block; margin-top: 6px; color: inherit; }
.sec-kakao.v412 .kk2-btn { margin: 0 auto; }
.sec-kakao.v413 .kk2-tone { display: grid; gap: 14px; justify-items: center; padding: clamp(24px, 4vw, 36px); border-radius: var(--radius); background: var(--brand); color: var(--brand-contrast); text-align: center; }
.sec-kakao.v413 .kk2-tone strong { font-size: 1.2rem; overflow-wrap: anywhere; }
.sec-kakao.v413 .kk2-tone span { overflow-wrap: anywhere; }
.sec-kakao.v413 .kk2-chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 0; padding: 0; list-style: none; }
.sec-kakao.v413 .kk2-chips li { padding: 6px 14px; border-radius: 999px; background: color-mix(in srgb, var(--brand-contrast) 16%, transparent); font-size: .92rem; font-weight: 600; }
.sec-kakao.v413 .kk2-btn { background: var(--surface); color: var(--text); }
@media (max-width: 720px) {
  .sec-kakao.v411 .kk2-band, .sec-kakao.v412 .kk2-grid { grid-template-columns: minmax(0, 1fr); }
}`;

// ═════════════════ 자주묻는질문 414~415 ═════════════════
const qs = (c) => list(c.props.항목).map((x) => (typeof x === 'string' ? { 질문: x } : x ?? {})).filter((x) => !isBlank(x.질문));
const faqHead = (c) => `<div class="faq2-head">${isBlank(c.props.라벨) ? '' : `<p class="faq2-lab">${esc(c.props.라벨)}</p>`}${ttl(c, 'faq2-title')}${txt(c.props.소개, 'faq2-intro')}</div>`;
// 414 (군집 4·7곳): 2열 펼침 목록 · Q 번호 + 질문 + '자세히' 표시
const f414 = (c) => c.wrap(`${faqHead(c)}<div class="faq2-grid">${qs(c).map((x, i) => `<details class="faq2-item"${i === 0 && Number(c.props.처음열기) === 1 ? ' open' : ''}><summary><span class="faq2-no">Q${i + 1}</span><span class="faq2-q">${esc(x.질문)}</span><span class="faq2-more" aria-hidden="true">자세히</span></summary>${isBlank(x.답) ? '' : `<div class="faq2-a">${brs(x.답)}</div>`}</details>`).join('')}</div>`);
// 415 (군집 17·2곳): 질문 카드 3장 · 위 큰 제목
const f415 = (c) => c.wrap(`${faqHead(c)}<div class="faq3-grid">${qs(c).slice(0, 3).map((x) => `<article><h3>${esc(x.질문)}</h3>${isBlank(x.답) ? '' : `<p>${brs(x.답)}</p>`}</article>`).join('')}</div>`);
const FAQ = [
  { id: 414, name: '2열 펼침 목록 · 자세히 표시', 묶음: '펼침 목록', usage: 5, source: 'shots/0496aacb73b5/p0_s06.jpg', 조사: [{ kind: '자주 묻는 질문(FAQ)', cluster: 4, sd: 13157, brands: 5 }], html: f414 },
  { id: 415, name: '질문 카드 3장 · 답 함께', 묶음: '카드형', usage: 2, source: 'shots/2cf34d3e3c88/p0_s04.jpg', 조사: [{ kind: '자주 묻는 질문(FAQ)', cluster: 17, sd: 18289, brands: 2 }], html: f415 },
];
const FAQ_CSS = `/* 자주묻는질문 414~415 (T-195) */
.sec-faq .faq2-head { margin-bottom: 28px; }
.sec-faq .faq2-lab { margin: 0 0 6px; font-size: .82rem; font-weight: 800; letter-spacing: .08em; color: var(--brand-text); }
.sec-faq .faq2-title { margin: 0 0 10px; font-family: var(--font-head); font-size: var(--h-sec); font-weight: var(--h-weight); letter-spacing: var(--h-tracking); line-height: var(--h-leading); overflow-wrap: anywhere; }
.sec-faq .faq2-intro { margin: 0; color: var(--muted); line-height: var(--leading); overflow-wrap: anywhere; }
.sec-faq.v414 .faq2-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.sec-faq.v414 .faq2-item { min-width: 0; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
.sec-faq.v414 .faq2-item summary { display: flex; align-items: center; gap: 12px; min-height: 60px; padding: 14px 16px; cursor: pointer; list-style: none; }
.sec-faq.v414 .faq2-item summary::-webkit-details-marker { display: none; }
.sec-faq.v414 .faq2-item summary:focus-visible { outline: 2px solid var(--brand-text); outline-offset: 2px; }
.sec-faq.v414 .faq2-no { flex: none; font-weight: 800; color: var(--brand-text); font-variant-numeric: tabular-nums; }
.sec-faq.v414 .faq2-q { flex: 1; min-width: 0; font-weight: 700; line-height: 1.5; overflow-wrap: anywhere; }
.sec-faq.v414 .faq2-more { flex: none; padding: 4px 10px; border-radius: 999px; background: var(--brand-soft); color: var(--brand-text); font-size: .78rem; font-weight: 700; }
.sec-faq.v414 .faq2-item[open] .faq2-more { display: none; }
.sec-faq.v414 .faq2-a { padding: 0 16px 16px 48px; color: var(--muted); line-height: var(--leading); overflow-wrap: anywhere; }
.sec-faq.v415 .faq3-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.sec-faq.v415 article { display: grid; gap: 10px; align-content: start; min-width: 0; padding: 22px; border-radius: var(--radius); background: var(--surface); border-top: 3px solid var(--brand); box-shadow: var(--shadow); }
.sec-faq.v415 h3 { margin: 0; font-size: 1.02rem; line-height: 1.5; overflow-wrap: anywhere; }
.sec-faq.v415 article p { margin: 0; color: var(--muted); line-height: var(--leading); overflow-wrap: anywhere; }
@media (max-width: 720px) {
  .sec-faq.v414 .faq2-grid, .sec-faq.v415 .faq3-grid { grid-template-columns: minmax(0, 1fr); }
  .sec-faq.v414 .faq2-a { padding-left: 16px; }
}`;

// ═════════════════ 상담신청 · 상담폼 · 카카오 · 자주묻는질문 모양 묶음 ═════════════════
const CONSULT = [
  { id: 401, name: '번호 붙은 3칸 카드', 묶음: '카드 격자', usage: 9, source: 'shots/9368ea89baf0/p0_s06.jpg', 조사: [{ kind: '상담신청', cluster: 7, sd: 14622, brands: 9 }], html: c401 },
  { id: 402, name: '2열 카드 · 제목과 배지', 묶음: '카드 격자', usage: 6, source: 'shots/609cd89e6f80/p1_s06.jpg', 조사: [{ kind: '상담신청', cluster: 10, sd: 10249, brands: 6 }], html: c402 },
  { id: 403, name: '왼쪽 문구 · 오른쪽 세로 카드', 묶음: '좌우 나눔', usage: 5, source: 'shots/20a74de05cc0/p0_s10.jpg', 조사: [{ kind: '상담신청', cluster: 13, sd: 14801, brands: 5 }], html: c403 },
  { id: 404, name: '사진 칸 옆 상담 안내', 묶음: '좌우 나눔', usage: 3, source: 'shots/4db1babfb439/p1_s07.jpg', 조사: [{ kind: '상담신청', cluster: 19, sd: 14384, brands: 3 }], html: c404 },
  { id: 405, name: '연한 바탕 · 원 아이콘 2×2', 묶음: '색 바탕', usage: 3, source: 'shots/0df919e22251/p1_s06.jpg', 조사: [{ kind: '상담신청', cluster: 20, sd: 17371, brands: 3 }], html: c405 },
  { id: 406, name: '둥근 칩 5열 · 상담 과정', 묶음: '목록형', usage: 3, source: 'shots/cefadeb2e56f/p2_s02.jpg', 조사: [{ kind: '상담신청', cluster: 26, sd: 10183, brands: 3 }], html: c406 },
  { id: 407, name: '목록 줄 · 오른쪽 신청 단추', 묶음: '목록형', usage: 3, source: 'shots/609cd89e6f80/p1_s05.jpg', 조사: [{ kind: '상담신청', cluster: 27, sd: 10248, brands: 3 }], html: c407 },
  { id: 408, name: '어두운 바탕 · 문구 왼쪽 단추 오른쪽', 묶음: '어두운 바탕', usage: 2, source: 'shots/647bb5bda750/p0_s01.jpg', 조사: [{ kind: '상담신청', cluster: 34, sd: 10562, brands: 2 }], html: c408 },
  { id: 409, name: '세 칸 카드 · 칸마다 신청', 묶음: '카드 격자', usage: 2, source: 'shots/0496aacb73b5/p0_s24.jpg', 조사: [{ kind: '상담신청', cluster: 36, sd: 13175, brands: 2 }], html: c409 },
];

// 같은 모양·제외 군집 (covered). by: '<블록>#<모양 번호>' 또는 '제외:<이유>'
const cov = (kind, cluster, sd, brands, by) => ({ kind, cluster, sd, brands, by });
const covered = [
  // 상담신청 (11곳 중 9곳은 새 모양 401~409, 2곳은 제외)
  // 상담폼 (6곳 중 1곳 새 모양 410, 2곳 같은 모양, 3곳 제외)
  cov('상담폼', 14, 10348, 2, '상담폼#1'),
  cov('상담폼', 6, 9590, 3, '상담폼#4'),
  // 채용·강사지원 폼 (1곳, 제외)
  // 자주 묻는 질문(FAQ) (7곳 중 2곳 새 모양 414~415, 1곳 같은 모양, 4곳 제외)
  cov('자주 묻는 질문(FAQ)', 14, 11322, 2, '자주묻는질문#6'),
];

// 카카오상담: 새 모양 411~413 (3곳 전부 새 모양, covered 없음)

// ═════════════════ T-202: 제외였던 10곳 → 새 모양 416~425 ═════════════════
// 각 군집의 캡처 배치를 보고 새 모양으로 만든다. 기존 모양과 비교해 같은 것이 없었다.
const thumbsRow = (c) => c.wrap(`${ttl(c)}${txt(c.props.글)}<ul class="cs2-thumbs">${items(c.props.상담항목).map((x) => `<li><span class="cs2-th" aria-hidden="true"></span><div><b>${esc(x.제목)}</b>${sub(x)}</div></li>`).join('')}</ul>${btnRow(c)}`);
const quoteBox = (c) => c.wrap(`<div class="cs2-quote"><p>${brs(c.props.제목)}</p>${isBlank(c.props.글) ? '' : `<span>${brs(c.props.글)}</span>`}</div>${btnRow(c)}`);
const tilesForm = (c) => c.wrap(`${ttl(c)}<div class="cs2-tiles" aria-hidden="true"><i></i><i></i><i></i><i></i></div>${FORM_BOX(c)}<div class="cs2-fgrid">${fields(c)}</div><button class="cs2-submit" type="submit">${esc(c.props.버튼글자)}</button></form>`);
const cards6Form = (c) => c.wrap(`${ttl(c)}${txt(c.props.소개)}<ul class="cs2-cards6">${items(c.props.문의분류).map((x) => `<li>${esc(x.제목)}</li>`).join('')}</ul>${FORM_BOX(c)}<div class="cs2-fgrid">${fields(c)}</div><button class="cs2-submit" type="submit">${esc(c.props.버튼글자)}</button></form>`);
const sideForm = (c) => c.wrap(`<div class="cs2-side"><div>${ttl(c)}${txt(c.props.소개)}<div class="cs2-ph" aria-hidden="true"></div></div>${FORM_BOX(c)}<div class="cs2-fgrid">${fields(c)}</div><button class="cs2-submit" type="submit">${esc(c.props.버튼글자)}</button></form></div>`);
const darkFaq = (c) => c.wrap(`<div class="faq2-dk"><div>${faqHead(c)}</div><div class="faq2-dk-ph" aria-hidden="true"></div></div><ul class="faq2-dk-list">${qs(c).map((x) => `<li><b>${esc(x.질문)}</b>${isBlank(x.답) ? '' : `<span>${brs(x.답)}</span>`}</li>`).join('')}</ul>`);
const splitFaq = (c) => c.wrap(`<div class="faq2-split"><div class="faq2-grid4" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div>${faqHead(c)}<ul class="faq2-plain">${qs(c).map((x) => `<li><b>${esc(x.질문)}</b>${isBlank(x.답) ? '' : `<span>${brs(x.답)}</span>`}</li>`).join('')}</ul></div></div>`);
const ctaFaq = (c) => c.wrap(`<div class="faq2-cta">${ttl(c, 'faq2-title')}${txt(c.props.소개, 'faq2-intro')}${btnRow(c)}</div>`);
const centerFaq = (c) => c.wrap(`<div class="faq2-center">${faqHead(c)}</div><ul class="faq2-list">${qs(c).map((x) => `<li><span>${esc(x.질문)}</span><i aria-hidden="true"></i></li>`).join('')}</ul>${tel(c) ? `<p class="faq2-foot"><a class="faq2-fill" href="${esc(tel(c))}">전화 문의</a></p>` : ''}`);
const jobCard = (c) => c.wrap(`<div class="rc2-card"><div class="rc2-main"><span class="rc2-badge">모집 중</span>${ttl(c, 'rc2-title')}${txt(c.props.소개, 'rc2-text')}<ul class="rc2-chips">${list(c.props.과목).map((s) => str(s).trim()).filter(Boolean).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>${pill(c, '지원 문의')}</div><div class="rc2-ph" aria-hidden="true"></div></div>`);

const NEW_CONSULT = [
  { id: 416, name: '작은 사진 줄 목록 · 제목과 글', 묶음: '목록형', usage: 2, source: 'shots/a1dd386328ed/p1_s03.jpg', 조사: [{ kind: '상담신청', cluster: 33, sd: 10202, brands: 2 }], html: thumbsRow },
  { id: 417, name: '큰 인용 문장 · 상담 단추', 묶음: '큰 글', usage: 2, source: 'shots/33f564fabc58/p0_s05.jpg', 조사: [{ kind: '상담신청', cluster: 35, sd: 13095, brands: 2 }], html: quoteBox },
];
const NEW_FORM = [
  { id: 418, name: '사진 넘김 띠 · 아래 입력칸 한 줄', 묶음: '사진 띠', usage: 4, source: 'shots/2287029a0fc0/p1_s01.jpg', 조사: [{ kind: '상담폼', cluster: 5, sd: 9433, brands: 4 }], html: tilesForm },
  { id: 419, name: '6칸 카드 + 입력칸', 묶음: '카드 격자', usage: 3, source: 'shots/70eebd3ff23f/p1_s01.jpg', 조사: [{ kind: '상담폼', cluster: 7, sd: 16073, brands: 3 }], html: cards6Form },
  { id: 420, name: '왼쪽 사진 · 오른쪽 입력칸', 묶음: '좌우 나눔', usage: 2, source: 'shots/a5d7e6c67cb3/p2_s01.jpg', 조사: [{ kind: '상담폼', cluster: 17, sd: 13064, brands: 2 }], html: sideForm },
];
const NEW_FAQ = [
  { id: 421, name: '어두운 바탕 · 질문과 답 + 사진', 묶음: '어두운 바탕', usage: 3, source: 'shots/be6490fa83cb/p0_s03.jpg', 조사: [{ kind: '자주 묻는 질문(FAQ)', cluster: 11, sd: 14835, brands: 3 }], html: darkFaq },
  { id: 422, name: '사진 격자 + 질문 목록 나눔', 묶음: '좌우 나눔', usage: 2, source: 'shots/5c2e7a706988/p0_s08.jpg', 조사: [{ kind: '자주 묻는 질문(FAQ)', cluster: 13, sd: 9469, brands: 2 }], html: splitFaq },
  { id: 423, name: '어두운 띠 · 문의 단추 두 개', 묶음: '어두운 바탕', usage: 2, source: 'shots/58ba05bec00e/p1_s14.jpg', 조사: [{ kind: '자주 묻는 질문(FAQ)', cluster: 16, sd: 14102, brands: 2 }], html: ctaFaq },
  { id: 424, name: '가운데 제목 · 질문 줄 목록 · 채움 단추', 묶음: '목록형', usage: 2, source: 'shots/c59bc4bd1661/p2_s04.jpg', 조사: [{ kind: '자주 묻는 질문(FAQ)', cluster: 15, sd: 12534, brands: 2 }], html: centerFaq },
];
const NEW_RECRUIT = [
  { id: 425, name: '모집 공고 카드 · 과목 칩 + 사진', 묶음: '카드형', usage: 2, source: 'shots/b24101b5165a/p1_s08.jpg', 조사: [{ kind: '채용·강사지원 폼', cluster: 2, sd: 14055, brands: 2 }], html: jobCard },
];

const NEW_CSS_CONSULT = `/* 상담신청 416~417 (T-202) */
.sec-consult .cs2-thumbs { list-style: none; margin: 0 0 24px; padding: 0; border-top: 1px solid var(--line); }
.sec-consult .cs2-thumbs li { display: grid; grid-template-columns: 72px minmax(0, 1fr); gap: 16px; align-items: center; min-width: 0; padding: 14px 0; border-bottom: 1px solid var(--line); }
.sec-consult .cs2-th { width: 72px; height: 56px; border-radius: 6px; background: var(--brand-soft); }
.sec-consult .cs2-quote { max-width: 900px; margin: 0 0 24px; font-size: clamp(1.15rem, 2.4vw, 1.55rem); line-height: 1.6; font-weight: 600; overflow-wrap: anywhere; }
.sec-consult .cs2-quote span { display: block; margin-top: 14px; font-size: .95rem; font-weight: 400; color: var(--muted); }
@media (max-width: 720px) { .sec-consult .cs2-thumbs li { grid-template-columns: 56px minmax(0, 1fr); } .sec-consult .cs2-th { width: 56px; height: 44px; } }`;

const NEW_CSS_FORM = `/* 상담폼 418~420 (T-202) */
.sec-form .cs2-tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin: 0 0 24px; }
.sec-form .cs2-tiles i { display: block; aspect-ratio: 16 / 9; border-radius: var(--radius); background: var(--brand-soft); }
.sec-form .cs2-cards6 { list-style: none; margin: 0 0 24px; padding: 0; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px; }
.sec-form .cs2-cards6 li { min-width: 0; aspect-ratio: 1 / 1; display: grid; place-items: center; padding: 6px; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--line); font-size: .85rem; font-weight: 700; text-align: center; overflow-wrap: anywhere; }
.sec-form.v420 .cs2-side { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 36px; align-items: start; }
.sec-form.v420 .cs2-ph { aspect-ratio: 4 / 3; border-radius: var(--radius); background: var(--brand-soft); margin-top: 20px; }
.sec-form.v420 .cs2-submit { background: transparent; color: var(--text); border: 1px solid var(--text); border-radius: 999px; }
@media (max-width: 720px) {
  .sec-form .cs2-tiles, .sec-form .cs2-cards6 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-form.v420 .cs2-side { grid-template-columns: minmax(0, 1fr); }
}`;

const NEW_CSS_FAQ = `/* 자주묻는질문 421~424 (T-202) */
.sec-faq .faq2-dk { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 28px; align-items: center; padding: clamp(24px, 4vw, 40px); border-radius: var(--radius); background: var(--dark-bg); color: var(--dark-text); }
.sec-faq .faq2-dk .faq2-title, .sec-faq .faq2-dk .faq2-intro, .sec-faq .faq2-dk .faq2-lab { color: inherit; }
.sec-faq .faq2-dk-ph { aspect-ratio: 4 / 3; border-radius: var(--radius); background: color-mix(in srgb, var(--dark-text) 14%, var(--dark-bg)); }
.sec-faq .faq2-dk-list { list-style: none; margin: 24px 0 0; padding: 0; display: grid; gap: 10px; }
.sec-faq .faq2-dk-list li { min-width: 0; padding: 14px 0; border-bottom: 1px solid color-mix(in srgb, currentColor 25%, transparent); }
.sec-faq .faq2-dk-list b { display: block; overflow-wrap: anywhere; }
.sec-faq .faq2-dk-list span { display: block; margin-top: 6px; overflow-wrap: anywhere; }
.sec-faq .faq2-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr); gap: 36px; align-items: start; }
.sec-faq .faq2-grid4 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.sec-faq .faq2-grid4 i { display: block; aspect-ratio: 4 / 3; border-radius: var(--radius); background: var(--brand-soft); }
.sec-faq .faq2-plain { list-style: none; margin: 20px 0 0; padding: 0; display: grid; gap: 8px; }
.sec-faq .faq2-plain li { min-width: 0; padding: 14px 16px; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--line); }
.sec-faq .faq2-plain b { display: block; overflow-wrap: anywhere; }
.sec-faq .faq2-plain span { display: block; margin-top: 4px; color: var(--muted); overflow-wrap: anywhere; }
.sec-faq .faq2-cta { padding: clamp(28px, 4vw, 44px); border-radius: var(--radius); background: var(--dark-bg); color: var(--dark-text); text-align: center; }
.sec-faq .faq2-cta .faq2-title, .sec-faq .faq2-cta .faq2-intro { color: inherit; }
.sec-faq .faq2-cta .faq2-intro { opacity: 1; }
.sec-faq .faq2-cta .cs2-btns { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 22px; }
.sec-faq .faq2-cta .cs2-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 22px; border: 1px solid currentColor; border-radius: var(--btn-radius, var(--radius)); font-weight: 700; text-decoration: none; }
.sec-faq .faq2-cta .cs2-btn { color: inherit; border-color: currentColor; }
.sec-faq .faq2-cta .cs2-btn.is-main { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }
.sec-faq .faq2-center { text-align: center; margin-bottom: 24px; }
.sec-faq .faq2-center .faq2-intro { margin-left: auto; margin-right: auto; }
.sec-faq .faq2-list { list-style: none; margin: 0; padding: 0; border-top: 2px solid var(--text); }
.sec-faq .faq2-list li { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-width: 0; padding: 18px 4px; border-bottom: 1px solid var(--line); font-weight: 700; }
.sec-faq .faq2-list span { min-width: 0; overflow-wrap: anywhere; }
.sec-faq .faq2-list i { flex: none; width: 10px; height: 10px; border-right: 2px solid var(--text); border-bottom: 2px solid var(--text); transform: rotate(45deg); }
.sec-faq .faq2-foot { margin: 24px 0 0; text-align: center; }
.sec-faq .faq2-fill { display: inline-flex; align-items: center; min-height: 48px; padding: 0 28px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-weight: 800; text-decoration: none; }
@media (max-width: 720px) {
  .sec-faq .faq2-dk, .sec-faq .faq2-split { grid-template-columns: minmax(0, 1fr); }
}`;

const NEW_CSS_RECRUIT = `/* 채용폼 425 (T-202) */
.sec-recruit .rc2-card { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 28px; align-items: center; padding: clamp(22px, 3vw, 36px); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
.sec-recruit .rc2-badge { display: inline-flex; width: max-content; padding: 2px 10px; border-radius: 999px; background: var(--brand-soft); color: var(--brand-text); font-size: .78rem; font-weight: 800; }
.sec-recruit .rc2-title { margin: 12px 0 8px; font-family: var(--font-head); font-size: var(--h-sec); font-weight: var(--h-weight); line-height: var(--h-leading); overflow-wrap: anywhere; }
.sec-recruit .rc2-text { margin: 0 0 16px; color: var(--muted); overflow-wrap: anywhere; }
.sec-recruit .rc2-chips { list-style: none; margin: 0 0 20px; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
.sec-recruit .rc2-chips li { min-width: 0; padding: 6px 14px; border-radius: 999px; border: 1px solid var(--line); font-size: .9rem; font-weight: 600; overflow-wrap: anywhere; }
.sec-recruit .rc2-ph { aspect-ratio: 4 / 3; border-radius: var(--radius); background: var(--brand-soft); }
.sec-recruit .rc2-main .cs2-pill { display: inline-flex; align-items: center; min-height: 44px; padding: 0 22px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-weight: 700; text-decoration: none; }
@media (max-width: 720px) { .sec-recruit .rc2-card { grid-template-columns: minmax(0, 1fr); } }`;

export default {
  blocks: [],
  shapes: [
    { type: '상담신청', variants: CONSULT, css: CONSULT_CSS },
    { type: '상담폼', variants: FORM, css: FORM_CSS },
    { type: '카카오상담', variants: KAKAO, css: KAKAO_CSS },
    { type: '자주묻는질문', variants: FAQ, css: FAQ_CSS },
    { type: '상담신청', variants: NEW_CONSULT, css: NEW_CSS_CONSULT },
    { type: '상담폼', variants: NEW_FORM, css: NEW_CSS_FORM },
    { type: '자주묻는질문', variants: NEW_FAQ, css: NEW_CSS_FAQ },
    { type: '채용폼', variants: NEW_RECRUIT, css: NEW_CSS_RECRUIT },
  ],
  covered,
};
