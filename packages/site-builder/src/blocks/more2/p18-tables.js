// T-104 2단계(한 학원 모양까지 전부) 묶음 (p18-tables). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-139): 조사 영역 '시간표'(0~29) → 시간표 101~115, '수강료'(0~17) → 수강료 101~110,
//                 '비교표·표 안내'(0~10) → 비교표 101~102, '교재·도서'(0~7) → 교재 101~102.
// 모양(배치·칸 수·비율)만 참고했다. 학원 실제 사진·문구·가격은 쓰지 않는다(샘플만). 빈 값은 그 조각을 빼고 그린다.
//
// 시간표 군집 → 처리 (30개: 새 15, 같은 모양 3, 제외 12)
//   새 모양: 1→101 2→102 3→103 4→104 6→105 9→106 10→107 11→108 16→109 18→110 19→111 22→112 24→113 26→114 29→115
//   같은 모양: 0·7→#13(대상별 개강일 줄) 8→#14(모집 반 정보 카드)
//   제외: 5 띠배너 / 12·13·14·25 공지 / 15 빈 캡처 / 17 팝업 / 20 서브 제목 / 21 안내문 / 23 강사소개 / 27 학원소개 / 28 자료실
// 수강료 군집 → 처리 (18개: 새 10, 같은 모양 4, 제외 4)
//   새 모양: 0→101 1→102 2→103 3→104 4→105 6→106 8→107 10→108 12→109 13→110
//   같은 모양: 5·7→#9 9→#10 17→#3 / 제외: 11·14·15 팝업, 16 빈 캡처
// 비교표·표 안내 (11개: 새 2, 같은 모양 6, 제외 3) 새: 6→101 10→102 / 같은: 0~5→#1~#6 / 제외: 7 강사소개 8 강의 목록 9 빈 게시판
// 교재·도서 (8개: 새 2, 같은 모양 3, 제외 3) 새: 3→101 4→102 / 같은: 1→#1 2→#2 6→#3 / 제외: 0 빈 캡처 5·7 팝업
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { list, str, head, photos } from '../parts.js';
import { 시간표, 수강료 } from '../info.js';
import eCourse from '../more/e-course.js';

const 교재 = eCourse.blocks.find((b) => b.type === '교재');
const 비교표 = eCourse.blocks.find((b) => b.type === '비교표');
void 비교표;

// ───────── 새 입력 항목 (기존 모양은 그대로) ─────────
const TT_PLAN = [
  { 날짜: '2027.03.02', 제목: '1학기 개강', 글: '정규반 수업을 시작합니다.' },
  { 날짜: '2027.04.19', 제목: '중간고사 대비', 글: '학교별 내신 집중 기간입니다.' },
  { 날짜: '2027.06.28', 제목: '기말고사 대비', 글: '기출 분석과 실전 연습을 합니다.' },
  { 날짜: '2027.07.19', 제목: '방학 특강', 글: '부족한 단원을 집중해서 보강합니다.' },
  { 날짜: '2027.08.23', 제목: '2학기 개강', 글: '반을 다시 나눈 뒤 수업을 시작합니다.' },
];
const addInputs = (def, more) => { if (def) for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(시간표, {
  일정: { label: '학기 일정 [{날짜, 제목, 글}] (모양 105·108·109·111·114, 날짜는 2027.03.02 꼴)', type: 'list', default: TT_PLAN },
  달력월: { label: '달력에 보일 달 (모양 108, 예: 2027-03, 비우면 일정 첫 달)', type: 'text' },
  버튼글자: { label: '버튼 글자 (모양 101·111, 비우면 버튼 없음)', type: 'text', default: '수강 신청' },
  링크: { label: '버튼 링크 (비면 전화 걸기)', type: 'link' },
});
addInputs(수강료, {
  버튼글자: { label: '버튼 글자 (모양 103·110, 비우면 버튼 없음)', type: 'text', default: '수강 상담 신청' },
  링크: { label: '버튼 링크 (비면 전화 걸기)', type: 'link' },
});
addInputs(교재, {
  버튼글자: { label: '아래 버튼 글자 (모양 102, 비우면 버튼 없음)', type: 'text', default: '교재 문의하기' },
  버튼링크: { label: '아래 버튼 링크 (비면 전화 걸기)', type: 'link' },
});

const S = (p) => `shots/${p}.jpg`;
const 조 = (kind) => (cluster, sd, brands = 1) => ({ kind, cluster, sd, brands });
const TT = 조('시간표');
const FE = 조('수강료');
const CM = 조('비교표·표 안내');
const BK = 조('교재·도서');

// ───────── 공용 조각 ─────────
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const pad2 = (n) => String(n).padStart(2, '0');
const objs = (v) => list(v).map((x) => (typeof x === 'string' ? { 제목: x } : x)).filter((x) => x && typeof x === 'object');
const items = (c) => objs(c.props.항목);
const daysOf = (v) => (Array.isArray(v) ? v.map(str) : [...str(v)]).filter((d) => DAYS.includes(d));
const dayText = (v) => (Array.isArray(v) ? v.join('·') : str(v));
const strList = (v) => (typeof v === 'string' ? v.split(/\n|·/) : list(v)).map((x) => str(typeof x === 'string' ? x : x?.글 ?? x?.제목).trim()).filter((s) => !isBlank(s));
const p_ = (s, cls) => (isBlank(s) ? '' : `<p${cls ? ` class="${cls}"` : ''}>${esc(s)}</p>`);
const span = (s, cls) => (isBlank(s) ? '' : `<span class="${cls}">${esc(s)}</span>`);
const ext = (h) => (/^https?:/i.test(h) ? ' rel="noopener"' : '');
/** 링크가 비면 학원 전화, 그것도 없으면 '' */
const linkOf = (c, link) => (isBlank(link) ? (isBlank(c.academy?.전화) ? '' : telHref(c.academy.전화)) : safeUrl(link));
const btn = (c, cls, txt = c.props.버튼글자, link = c.props.링크) => {
  if (isBlank(txt)) return '';
  const h = linkOf(c, link);
  return h ? `<a class="${cls}" href="${esc(h)}"${ext(h)}>${esc(txt)} <span aria-hidden="true">›</span></a>` : '';
};
const groupBy = (arr, key, none) => {
  const m = new Map();
  for (const it of arr) { const k = isBlank(it[key]) ? none : str(it[key]); m.set(k, [...(m.get(k) ?? []), it]); }
  return [...m];
};
/** 열·행 → 표. 좁은 화면에서는 줄마다 카드로 쌓인다(data-th 가 칸 이름). */
const table = (cls, cols, rows, opts = {}) => {
  const thead = `<thead><tr>${cols.map((k) => `<th scope="col">${esc(k)}</th>`).join('')}</tr></thead>`;
  const body = rows.map((r, i) => `<tr${opts.hi === i ? ' class="hi"' : ''}>${r.map((v, j) => (j === 0 && opts.first
    ? `<th scope="row" data-th="${esc(cols[j])}">${opts.raw ? v : esc(v)}</th>`
    : `<td data-th="${esc(cols[j])}"${isBlank(v) ? ' class="nil"' : ''}>${opts.raw ? v : esc(v)}</td>`)).join('')}</tr>`).join('');
  return `<table class="p18-tbl ${cls}">${thead}<tbody>${body}</tbody></table>`;
};
/** 값이 하나라도 있는 열만 남긴다 */
const usedCols = (arr, pairs) => pairs.filter(([, f]) => arr.some((it) => !isBlank(f(it))));
const tblCss = (sc) => `
${sc} .p18-tbl { width: 100%; border-collapse: collapse; font-size: .93rem; font-variant-numeric: tabular-nums; }
${sc} .p18-tbl :is(th, td) { padding: 13px 12px; border-bottom: 1px solid var(--line); text-align: center; vertical-align: middle; overflow-wrap: anywhere; }
${sc} .p18-tbl thead th { font-size: .85rem; font-weight: 700; color: var(--muted); }
${sc} .p18-tbl:has(tbody th[scope="row"]) thead th:first-child, ${sc} .p18-tbl tbody th[scope="row"] { text-align: left; }
@media (max-width: 720px) {
  ${sc} .p18-tbl, ${sc} .p18-tbl tbody, ${sc} .p18-tbl tr { display: block; width: 100%; }
  ${sc} .p18-tbl thead { display: none; }
  ${sc} .p18-tbl tr { padding: 12px 4px; border-bottom: 1px solid var(--line); }
  ${sc} .p18-tbl :is(th, td) { display: flex; justify-content: space-between; gap: 12px; padding: 5px 0; border: 0; text-align: right; }
  ${sc} .p18-tbl :is(th, td)::before { content: attr(data-th); flex: none; font-size: .8rem; font-weight: 600; color: var(--muted); text-align: left; }
  ${sc} .p18-tbl th[scope="row"] { font-size: 1rem; }
  ${sc} .p18-tbl .nil { display: none; }
}`;

// ═════════════════ 시간표 101~115 ═════════════════
const T = '.sec-timetable';
const plan = (c) => objs(c.props.일정).filter((p) => !isBlank(p.제목) || !isBlank(p.날짜));
/** '2027.03.02' → {y, m, d} (못 읽으면 null) */
const ymd = (s) => { const m = /(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/.exec(str(s)); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; };
const ttInfo = (it) => [['요일', dayText(it.요일)], ['시간', it.시간], ['선생님', it.선생님], ['장소', it.장소], ['정원', it.정원], ['수강료', it.금액]].filter(([, v]) => !isBlank(v));

// 101: 반 카드 · 위 대상/반 이름/글, 아래 띠에 요일·시간 + 신청 버튼 (군집 1)
const tt101 = (c) => c.wrap(`${head(c)}<div class="p18-t101">${items(c).map((it) => {
  const b = btn(c, 'p18-t101-btn', c.props.버튼글자, isBlank(it.링크) ? c.props.링크 : it.링크);
  return `<article><div class="p18-t101-top">${span(it.대상, 'p18-t101-for')}<h4>${esc(it.반)}</h4>${p_(it.글)}</div><div class="p18-t101-bot"><p><b>${esc(dayText(it.요일))}</b>${isBlank(it.시간) ? '' : `<span>${esc(it.시간)}</span>`}</p>${b}</div></article>`;
}).join('')}</div>`);

// 102: 요일 머리 + 그 아래 반 카드 칸 (군집 2)
const tt102 = (c) => {
  const its = items(c);
  const cols = DAYS.filter((d) => its.some((it) => daysOf(it.요일).includes(d)));
  return c.wrap(`${head(c)}<div class="p18-t102" style="--n:${Math.max(cols.length, 1)}">${cols.map((d) => `<div class="p18-t102-col"><p class="p18-t102-day">${d}</p>${its.filter((it) => daysOf(it.요일).includes(d)).map((it) => `<div class="p18-t102-card"><b>${esc(it.반)}</b>${span(it.시간, 'p18-t102-time')}${span(it.대상, 'p18-t102-for')}</div>`).join('')}</div>`).join('')}</div>`);
};

// 103: 지그재그 색 카드 · 대표색/연한 색이 번갈아, 좌우로 비켜 놓임 (군집 3)
const tt103 = (c) => c.wrap(`${head(c)}<ol class="p18-t103">${items(c).map((it, i) => `<li class="${i % 2 ? 'r' : 'l'}"><span class="p18-t103-no">${pad2(i + 1)}</span><div><h4>${esc(it.반)}</h4><p>${esc([dayText(it.요일), it.시간].filter((x) => !isBlank(x)).join(' · '))}</p>${p_(it.대상, 'p18-t103-for')}</div></li>`).join('')}</ol>`);

// 104: 시간(행) × 요일(열) 묶음 표 (군집 4)
const tt104 = (c) => {
  const its = items(c);
  const days = DAYS.filter((d) => its.some((it) => daysOf(it.요일).includes(d)));
  const times = [...new Set(its.map((it) => str(it.시간)).filter((t) => !isBlank(t)))].sort();
  if (!days.length || !times.length) return tt101(c);
  const cell = (t, d) => its.filter((it) => str(it.시간) === t && daysOf(it.요일).includes(d)).map((it) => `<span class="p18-t104-cls">${esc(it.반)}</span>`).join('');
  return c.wrap(`${head(c)}<div class="p18-t104-scroll"><table class="p18-t104"><thead><tr><th scope="col">시간</th>${days.map((d) => `<th scope="col">${d}</th>`).join('')}</tr></thead><tbody>${times.map((t) => `<tr><th scope="row">${esc(t)}</th>${days.map((d) => `<td>${cell(t, d)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
};

// 105: 개강일 3칸 · 연도 + 큰 날짜 + 라벨 (군집 6)
const tt105 = (c) => {
  const ps = plan(c).slice(0, 3);
  return c.wrap(`${head(c)}<div class="p18-t105">${ps.map((p) => {
    const d = ymd(p.날짜);
    return `<div class="p18-t105-cell">${d ? `<p class="p18-t105-y">${d.y}</p><p class="p18-t105-d">${pad2(d.m)}.${pad2(d.d)}</p>` : `<p class="p18-t105-d sm">${esc(p.날짜)}</p>`}${p_(p.제목, 'p18-t105-lab')}${p_(p.글, 'p18-t105-txt')}</div>`;
  }).join('')}</div>`);
};

// 106: 회차 목차 표 · 번호 + 수업 + 요일·시간 (군집 9)
const tt106 = (c) => {
  const its = items(c);
  const cols = usedCols(its, [['요일', (it) => dayText(it.요일)], ['시간', (it) => it.시간], ['대상', (it) => it.대상], ['선생님', (it) => it.선생님]]);
  return c.wrap(`${head(c)}${table('p18-t106', ['회차', '수업', ...cols.map(([k]) => k)], its.map((it, i) => [`${i + 1}회`, str(it.반), ...cols.map(([, f]) => str(f(it)))]))}`);
};

// 107: 반 카드 · 요일 알약 7개(수업 요일만 칠함) + 시간 + 개강~종강 (군집 10)
const tt107 = (c) => c.wrap(`${head(c)}<div class="p18-t107">${items(c).map((it) => {
  const on = daysOf(it.요일);
  const term = [it.개강, it.종강].filter((x) => !isBlank(x)).map(str).join(' ~ ');
  return `<article><div class="p18-t107-top">${span(it.대상, 'p18-t107-for')}<h4>${esc(it.반)}</h4></div><p class="p18-t107-days" aria-label="수업 요일 ${esc(on.join(','))}">${DAYS.map((d) => `<span${on.includes(d) ? ' class="on"' : ''}>${d}</span>`).join('')}</p>${p_(it.시간, 'p18-t107-time')}${term ? `<p class="p18-t107-term"><b>개강~종강</b> ${esc(term)}</p>` : ''}</article>`;
}).join('')}</div>`);

// 108: 월 달력 · 일정 있는 날 표시 + 수업 요일 점 (군집 11)
const tt108 = (c) => {
  const ps = plan(c);
  const m0 = /^(\d{4})\D+(\d{1,2})/.exec(str(c.props.달력월)) ?? null;
  const first = m0 ? { y: +m0[1], m: +m0[2] } : ps.map((p) => ymd(p.날짜)).find(Boolean) ?? { y: 2027, m: 3 };
  const { y, m } = first;
  const start = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // 월요일 시작
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const classDays = new Set(items(c).flatMap((it) => daysOf(it.요일)));
  const evs = new Map();
  for (const p of ps) { const d = ymd(p.날짜); if (d && d.y === y && d.m === m) evs.set(d.d, [...(evs.get(d.d) ?? []), p]); }
  const cells = [...Array(start).fill('<div class="p18-t108-cell nil"></div>'), ...Array.from({ length: last }, (_, i) => {
    const d = i + 1; const wd = DAYS[(start + i) % 7]; const ev = evs.get(d);
    return `<div class="p18-t108-cell${ev ? ' ev' : ''}${wd === '일' ? ' sun' : ''}"><span class="p18-t108-n">${d}</span>${classDays.has(wd) ? '<i class="p18-t108-dot" aria-hidden="true"></i>' : ''}${ev ? ev.map((p) => `<span class="p18-t108-ev">${esc(p.제목)}</span>`).join('') : ''}</div>`;
  })];
  const evList = [...evs].sort((a, b) => a[0] - b[0]).flatMap(([d, arr]) => arr.map((p) => `<li><b>${m}/${d}</b> ${esc(p.제목)}</li>`)).join('');
  return c.wrap(`${head(c)}<div class="p18-t108"><p class="p18-t108-month"><b>${y}</b> ${m}월</p><div class="p18-t108-grid">${DAYS.map((d) => `<p class="p18-t108-wd">${d}</p>`).join('')}${cells.join('')}</div>${classDays.size ? '<p class="p18-t108-key"><i class="p18-t108-dot" aria-hidden="true"></i> 수업 있는 요일</p>' : ''}${evList ? `<ul class="p18-t108-list">${evList}</ul>` : ''}</div>`);
};

// 109: 학기 일정 색 띠 · 칸마다 날짜/제목 (군집 16)
const tt109 = (c) => c.wrap(`${head(c)}<ol class="p18-t109">${plan(c).map((p, i) => `<li class="${i % 2 ? 'b' : 'a'}">${p_(p.날짜, 'p18-t109-date')}<h4>${esc(p.제목)}</h4>${p_(p.글)}</li>`).join('')}</ol>`);

// 110: 대상별 제목 + 상세 표 (반·요일·시간·선생님·장소·금액) (군집 18)
const tt110 = (c) => {
  const groups = groupBy(items(c), '대상', '전체 반');
  return c.wrap(`${head(c)}<div class="p18-t110">${groups.map(([k, arr]) => {
    const cols = usedCols(arr, [['요일', (it) => dayText(it.요일)], ['시간', (it) => it.시간], ['선생님', (it) => it.선생님], ['장소', (it) => it.장소], ['수강료', (it) => it.금액]]);
    return `<div class="p18-t110-grp"><h4>${esc(k)}</h4>${table('p18-t110-tbl', ['반', ...cols.map(([n]) => n)], arr.map((it) => [str(it.반), ...cols.map(([, f]) => str(f(it)))]), { first: true })}</div>`;
  }).join('')}</div>`);
};

// 111: 어두운 판 · 왼쪽 반 목록 + 오른쪽 개강일 카드 (군집 19)
const tt111 = (c) => {
  const its = items(c);
  const st = its.map((it) => it.개강).find((x) => !isBlank(x)) ?? plan(c)[0]?.날짜;
  const d = ymd(st);
  const card = isBlank(st) ? '' : `<aside class="p18-t111-card"><p class="p18-t111-lab">개강일</p><p class="p18-t111-date">${d ? `${pad2(d.m)}.${pad2(d.d)}` : esc(st)}</p>${d ? `<p class="p18-t111-y">${d.y}</p>` : ''}${btn(c, 'p18-t111-btn')}</aside>`;
  return c.wrap(`<div class="p18-t111${card ? '' : ' solo'}"><div>${head(c)}<ul class="p18-t111-list">${its.map((it) => `<li><b>${esc(it.반)}</b><span>${esc([dayText(it.요일), it.시간].filter((x) => !isBlank(x)).join(' · '))}</span></li>`).join('')}</ul></div>${card}</div>`, 'dark');
};

// 112: 원형 사진 + 하루 일과 표 (한 줄 강조) (군집 22)
const tt112 = (c) => {
  const p = photos(c.academy?.사진)[0];
  const its = items(c);
  const hi = Math.max(0, its.findIndex((it) => !isBlank(it.상태)));
  return c.wrap(`<div class="p18-t112${p ? '' : ' no-pic'}">${p ? `<figure class="p18-t112-pic"><img src="${esc(safeUrl(p.그림))}" alt="${esc(p.설명)}" loading="lazy"></figure>` : ''}<div>${head(c)}<ol class="p18-t112-list">${its.map((it, i) => `<li${i === hi ? ' class="hi"' : ''}><span class="p18-t112-time">${esc(it.시간)}</span><b>${esc(it.반)}</b><span class="p18-t112-sub">${esc([dayText(it.요일), it.대상].filter((x) => !isBlank(x)).join(' · '))}</span></li>`).join('')}</ol></div></div>`);
};

// 113: 선 칸 4열 안내 · 위 굵은 선 + 반 이름 + 정보 줄 (군집 24)
const tt113 = (c) => c.wrap(`${head(c)}<div class="p18-t113">${items(c).map((it) => `<article>${span(it.대상, 'p18-t113-for')}<h4>${esc(it.반)}</h4><dl>${ttInfo(it).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></article>`).join('')}</div>`);

// 114: 일정 5단계 순환 카드 + 진행선 (군집 26)
const tt114 = (c) => {
  const ps = plan(c).slice(0, 6);
  return c.wrap(`${head(c)}<ol class="p18-t114" style="--n:${Math.max(ps.length, 1)}">${ps.map((p, i) => `<li><span class="p18-t114-dot">${pad2(i + 1)}</span><div class="p18-t114-card">${p_(p.날짜, 'p18-t114-date')}<h4>${esc(p.제목)}</h4>${p_(p.글)}</div></li>`).join('')}</ol>${ps.length > 2 ? '<p class="p18-t114-loop"><span aria-hidden="true">↻</span> 학기마다 같은 흐름으로 이어집니다</p>' : ''}`);
};

// 115: 분류(대상) 칸 → 과정 칸 두 줄 (군집 29)
const tt115 = (c) => c.wrap(`${head(c)}<div class="p18-t115">${groupBy(items(c), '대상', '전체').map(([k, arr]) => `<div class="p18-t115-row"><p class="p18-t115-cat">${esc(k)}</p><ul>${arr.map((it) => `<li><b>${esc(it.반)}</b><span>${esc([dayText(it.요일), it.시간].filter((x) => !isBlank(x)).join(' · '))}</span></li>`).join('')}</ul></div>`).join('')}</div>`);

const TT_CSS = `/* 시간표 101~115 (T-139) */
${tblCss(T)}
${T}.v101 .p18-t101 { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr)); gap: 20px; }
${T}.v101 article { display: flex; flex-direction: column; min-width: 0; background: var(--surface); border: var(--card-line); border-radius: var(--radius); overflow: hidden; box-shadow: var(--shadow); }
${T}.v101 .p18-t101-top { flex: 1; padding: 24px 22px 18px; }
${T}.v101 .p18-t101-for { display: inline-block; margin-bottom: 8px; padding: 3px 10px; border-radius: 999px; background: var(--brand-soft); color: var(--brand-text); font-size: .76rem; font-weight: 700; }
${T}.v101 h4 { margin: 0; font-size: 1.12rem; }
${T}.v101 .p18-t101-top p { margin: 8px 0 0; font-size: .9rem; color: var(--muted); }
${T}.v101 .p18-t101-bot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 14px 22px; border-top: 1px solid var(--line); background: var(--bg-alt); }
${T}.v101 .p18-t101-bot p { display: grid; margin: 0; font-size: .9rem; }
${T}.v101 .p18-t101-bot span { color: var(--muted); font-variant-numeric: tabular-nums; }
${T}.v101 .p18-t101-btn { display: inline-flex; align-items: center; min-height: 40px; padding: 0 16px; border-radius: var(--btn-radius, 999px); background: var(--brand); color: var(--brand-contrast); font-size: .86rem; font-weight: 700; text-decoration: none; }

${T}.v102 .p18-t102 { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 12px; }
${T}.v102 .p18-t102-col { display: grid; align-content: start; gap: 8px; min-width: 0; }
${T}.v102 .p18-t102-day { margin: 0 0 4px; padding: 10px 0; border-radius: calc(var(--radius) / 2); background: var(--brand); color: var(--brand-contrast); text-align: center; font-weight: 800; }
${T}.v102 .p18-t102-card { display: grid; gap: 2px; padding: 12px; background: var(--surface); border: 1px solid var(--line); border-radius: calc(var(--radius) / 2); font-size: .88rem; overflow-wrap: anywhere; }
${T}.v102 .p18-t102-time { font-variant-numeric: tabular-nums; color: var(--muted); font-size: .82rem; }
${T}.v102 .p18-t102-for { font-size: .76rem; font-weight: 700; color: var(--brand-text); }

${T}.v103 .p18-t103 { list-style: none; margin: 0; padding: 0; display: grid; gap: 16px; }
${T}.v103 li { display: flex; align-items: center; gap: 18px; width: min(100%, 640px); padding: 22px 26px; border-radius: var(--radius); background: var(--brand-soft); color: var(--brand-text); }
${T}.v103 li.l { background: var(--brand); color: var(--brand-contrast); }
${T}.v103 li.r { margin-left: auto; }
${T}.v103 .p18-t103-no { flex: none; font-size: 2rem; font-weight: 900; line-height: 1; opacity: .85; }
${T}.v103 li div { min-width: 0; }
${T}.v103 h4 { margin: 0; font-size: 1.1rem; color: inherit; }
${T}.v103 li p { margin: 4px 0 0; font-size: .9rem; color: inherit; }
${T}.v103 .p18-t103-for { font-weight: 700; }

${T}.v104 .p18-t104-scroll { overflow-x: auto; }
${T}.v104 .p18-t104 { width: 100%; min-width: 520px; border-collapse: collapse; table-layout: fixed; font-size: .88rem; }
${T}.v104 .p18-t104 :is(th, td) { padding: 10px 8px; border: 1px solid var(--line); text-align: center; vertical-align: middle; }
${T}.v104 .p18-t104 thead th { background: var(--brand); color: var(--brand-contrast); }
${T}.v104 .p18-t104 tbody th { width: 120px; background: var(--bg-alt); font-weight: 700; font-variant-numeric: tabular-nums; }
${T}.v104 .p18-t104-cls { display: block; margin: 2px 0; padding: 6px 4px; border-radius: 6px; background: var(--brand-soft); color: var(--brand-text); font-weight: 700; }

${T}.v105 .p18-t105 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); border-top: 2px solid var(--text); }
${T}.v105 .p18-t105-cell { padding: 30px 20px; text-align: center; border-bottom: 1px solid var(--line); }
${T}.v105 .p18-t105-cell + .p18-t105-cell { border-left: 1px solid var(--line); }
${T}.v105 .p18-t105-y { margin: 0; font-size: .9rem; font-weight: 700; color: var(--muted); letter-spacing: .08em; }
${T}.v105 .p18-t105-d { margin: 4px 0 10px; font-size: clamp(2.2rem, 5vw, 3.2rem); font-weight: 900; line-height: 1.05; color: var(--brand-text); font-variant-numeric: tabular-nums; }
${T}.v105 .p18-t105-d.sm { font-size: 1.4rem; }
${T}.v105 .p18-t105-lab { display: inline-block; margin: 0; padding: 4px 14px; border-radius: 999px; background: var(--text); color: var(--bg); font-size: .84rem; font-weight: 700; }
${T}.v105 .p18-t105-txt { margin: 10px 0 0; font-size: .88rem; color: var(--muted); }

${T}.v106 .p18-t106 { border-top: 2px solid var(--brand); }
${T}.v106 .p18-t106 tbody td:first-child { width: 80px; font-weight: 800; color: var(--brand-text); }
${T}.v106 .p18-t106 :is(tbody td, thead th):nth-child(2) { text-align: left; }
${T}.v106 .p18-t106 tbody td:nth-child(2) { font-weight: 600; }

${T}.v107 .p18-t107 { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr)); gap: 18px; }
${T}.v107 article { min-width: 0; padding: 22px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); }
${T}.v107 .p18-t107-for { font-size: .78rem; font-weight: 700; color: var(--brand-text); }
${T}.v107 h4 { margin: 2px 0 0; font-size: 1.1rem; }
${T}.v107 .p18-t107-days { display: flex; flex-wrap: wrap; gap: 5px; margin: 14px 0 10px; }
${T}.v107 .p18-t107-days span { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 999px; border: 1px solid var(--line); font-size: .8rem; color: var(--muted); }
${T}.v107 .p18-t107-days .on { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); font-weight: 800; }
${T}.v107 .p18-t107-time { margin: 0; font-weight: 700; font-variant-numeric: tabular-nums; }
${T}.v107 .p18-t107-term { margin: 8px 0 0; padding-top: 10px; border-top: 1px dashed var(--line); font-size: .86rem; color: var(--muted); }
${T}.v107 .p18-t107-term b { margin-right: 6px; color: var(--text); }

${T}.v108 .p18-t108 { max-width: 760px; margin: 0 auto; }
${T}.v108 .p18-t108-month { margin: 0 0 14px; text-align: center; font-size: 1.5rem; font-weight: 800; }
${T}.v108 .p18-t108-month b { margin-right: 6px; font-size: 1rem; color: var(--muted); }
${T}.v108 .p18-t108-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); border-top: 2px solid var(--text); border-left: 1px solid var(--line); }
${T}.v108 .p18-t108-wd { margin: 0; padding: 8px 0; text-align: center; font-size: .82rem; font-weight: 700; border-right: 1px solid var(--line); border-bottom: 1px solid var(--line); background: var(--bg-alt); }
${T}.v108 .p18-t108-cell { position: relative; min-height: 78px; min-width: 0; padding: 6px; border-right: 1px solid var(--line); border-bottom: 1px solid var(--line); overflow: hidden; }
${T}.v108 .p18-t108-n { font-size: .84rem; font-weight: 700; font-variant-numeric: tabular-nums; }
${T}.v108 .sun .p18-t108-n { color: var(--muted); }
${T}.v108 .p18-t108-cell.ev { background: var(--brand-soft); }
${T}.v108 .p18-t108-ev { display: block; margin-top: 4px; padding: 2px 4px; border-radius: 4px; background: var(--brand); color: var(--brand-contrast); font-size: .72rem; font-weight: 700; line-height: 1.3; overflow-wrap: anywhere; }
${T}.v108 .p18-t108-dot { display: inline-block; width: 6px; height: 6px; margin-left: 4px; border-radius: 50%; background: var(--brand); vertical-align: middle; }
${T}.v108 .p18-t108-key { margin: 10px 0 0; font-size: .8rem; color: var(--muted); }
${T}.v108 .p18-t108-key .p18-t108-dot { margin: 0 4px 0 0; }
${T}.v108 .p18-t108-list { list-style: none; margin: 14px 0 0; padding: 0; display: none; gap: 6px; font-size: .9rem; }
${T}.v108 .p18-t108-list b { color: var(--brand-text); margin-right: 6px; }

${T}.v109 .p18-t109 { list-style: none; margin: 0; padding: 0; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); border-radius: var(--radius); overflow: hidden; }
${T}.v109 li { min-width: 0; padding: 26px 20px; background: var(--brand); color: var(--brand-contrast); }
${T}.v109 li.b { background: var(--brand-soft); color: var(--brand-text); }
${T}.v109 .p18-t109-date { margin: 0 0 6px; font-size: .82rem; font-weight: 700; font-variant-numeric: tabular-nums; color: inherit; }
${T}.v109 h4 { margin: 0; font-size: 1.05rem; color: inherit; }
${T}.v109 li p:not(.p18-t109-date) { margin: 8px 0 0; font-size: .86rem; color: inherit; }

${T}.v110 .p18-t110 { display: grid; gap: 36px; }
${T}.v110 .p18-t110-grp h4 { margin: 0 0 12px; padding-left: 12px; border-left: 4px solid var(--brand); font-size: 1.15rem; }
${T}.v110 .p18-t110-tbl { border-top: 2px solid var(--text); }
${T}.v110 .p18-t110-tbl :is(tbody, thead) th:first-child { text-align: left; }
${T}.v110 .p18-t110-tbl tbody th { font-weight: 700; }

${T}.v111 .p18-t111 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 300px); gap: clamp(24px, 5vw, 64px); align-items: center; }
${T}.v111 .p18-t111.solo { grid-template-columns: minmax(0, 1fr); }
${T}.v111 .p18-t111-list { list-style: none; margin: 0; padding: 0; }
${T}.v111 .p18-t111-list li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 16px; padding: 14px 0; border-bottom: 1px solid var(--line); }
${T}.v111 .p18-t111-list span { color: var(--muted); font-variant-numeric: tabular-nums; }
/* 어두운 판 안의 카드: 대표색은 어두운 바탕에서 흐려질 수 있어 본문색 뒤집기로 대비를 지킨다 */
${T}.v111 .p18-t111-card { padding: 30px 26px; border-radius: var(--radius); background: var(--text); color: var(--bg); text-align: center; }
${T}.v111 .p18-t111-card p { margin: 0; color: inherit; }
${T}.v111 .p18-t111-lab { font-size: .86rem; font-weight: 700; letter-spacing: .1em; }
${T}.v111 .p18-t111-date { margin: 6px 0 2px !important; font-size: clamp(2.6rem, 6vw, 3.6rem); font-weight: 900; line-height: 1; font-variant-numeric: tabular-nums; }
${T}.v111 .p18-t111-y { font-size: .9rem; opacity: .9; }
${T}.v111 .p18-t111-btn { display: inline-flex; align-items: center; min-height: 44px; margin-top: 20px; padding: 0 22px; border-radius: var(--btn-radius, 999px); background: var(--bg); color: var(--text); font-weight: 800; text-decoration: none; }

${T}.v112 .p18-t112 { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 7fr); gap: clamp(28px, 5vw, 72px); align-items: center; }
${T}.v112 .p18-t112.no-pic { grid-template-columns: minmax(0, 1fr); }
${T}.v112 .p18-t112-pic { margin: 0; }
${T}.v112 .p18-t112-pic img { display: block; width: 100%; max-width: 360px; aspect-ratio: 1; margin: 0 auto; object-fit: cover; border-radius: 50%; }
${T}.v112 .p18-t112-list { list-style: none; margin: 0; padding: 0; border-top: 2px solid var(--text); }
${T}.v112 .p18-t112-list li { display: grid; grid-template-columns: 9.5em minmax(0, 1fr) auto; gap: 6px 16px; align-items: center; padding: 14px 12px; border-bottom: 1px solid var(--line); }
${T}.v112 .p18-t112-list li.hi { background: var(--brand); color: var(--brand-contrast); border-bottom-color: var(--brand); }
${T}.v112 .p18-t112-time { font-weight: 700; font-variant-numeric: tabular-nums; }
${T}.v112 .p18-t112-sub { font-size: .84rem; color: var(--muted); }
${T}.v112 li.hi .p18-t112-sub { color: inherit; }

${T}.v113 .p18-t113 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 0 24px; }
${T}.v113 article { min-width: 0; padding: 20px 0 24px; border-top: 3px solid var(--text); }
${T}.v113 .p18-t113-for { font-size: .78rem; font-weight: 700; color: var(--brand-text); }
${T}.v113 h4 { margin: 2px 0 12px; font-size: 1.08rem; }
${T}.v113 dl { margin: 0; display: grid; gap: 6px; }
${T}.v113 dl div { display: grid; grid-template-columns: 4em minmax(0, 1fr); gap: 8px; padding-bottom: 6px; border-bottom: 1px solid var(--line); font-size: .88rem; }
${T}.v113 dt { color: var(--muted); }
${T}.v113 dd { margin: 0; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }

${T}.v114 .p18-t114 { position: relative; list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 14px; }
${T}.v114 .p18-t114::before { content: ''; position: absolute; left: 6%; right: 6%; top: 21px; height: 3px; background: var(--brand-soft); }
${T}.v114 li { position: relative; display: grid; justify-items: center; gap: 14px; min-width: 0; }
${T}.v114 .p18-t114-dot { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); font-weight: 800; font-size: .9rem; }
${T}.v114 .p18-t114-card { width: 100%; padding: 18px 14px; text-align: center; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); }
${T}.v114 .p18-t114-date { margin: 0 0 4px; font-size: .78rem; font-weight: 700; color: var(--brand-text); font-variant-numeric: tabular-nums; }
${T}.v114 h4 { margin: 0; font-size: 1rem; }
${T}.v114 .p18-t114-card p:not(.p18-t114-date) { margin: 6px 0 0; font-size: .84rem; color: var(--muted); }
${T}.v114 .p18-t114-loop { margin: 22px 0 0; text-align: center; font-size: .88rem; color: var(--muted); }
${T}.v114 .p18-t114-loop span { color: var(--brand-text); font-weight: 800; }

${T}.v115 .p18-t115 { border-top: 2px solid var(--text); }
${T}.v115 .p18-t115-row { display: grid; grid-template-columns: minmax(0, 220px) minmax(0, 1fr); border-bottom: 1px solid var(--line); }
${T}.v115 .p18-t115-cat { margin: 0; padding: 20px; background: var(--brand-soft); color: var(--brand-text); font-weight: 800; font-size: 1.05rem; display: flex; align-items: center; }
${T}.v115 ul { list-style: none; margin: 0; padding: 8px 20px; }
${T}.v115 li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 16px; padding: 10px 0; }
${T}.v115 li + li { border-top: 1px dashed var(--line); }
${T}.v115 li span { color: var(--muted); font-variant-numeric: tabular-nums; }

@media (max-width: 720px) {
  ${T}.v102 .p18-t102 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  ${T}.v104 .p18-t104 tbody th { width: 92px; font-size: .8rem; }
  ${T}.v106 .p18-t106 tbody td:first-child { width: auto; }
  ${T}.v103 li { width: 100%; padding: 18px; }
  ${T}.v105 .p18-t105-cell + .p18-t105-cell { border-left: 0; }
  ${T}.v108 .p18-t108-cell { min-height: 48px; padding: 4px 3px; }
  ${T}.v108 .p18-t108-ev { display: none; }
  ${T}.v108 .p18-t108-list { display: grid; }
  ${T}.v109 .p18-t109 { grid-auto-flow: row; }
  ${T}.v111 .p18-t111, ${T}.v112 .p18-t112 { grid-template-columns: minmax(0, 1fr); }
  ${T}.v112 .p18-t112-pic img { max-width: 220px; }
  ${T}.v112 .p18-t112-list li { grid-template-columns: minmax(0, 1fr) auto; }
  ${T}.v112 .p18-t112-time { grid-column: 1 / -1; }
  ${T}.v114 .p18-t114 { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  ${T}.v114 .p18-t114::before { left: 21px; right: auto; top: 10px; bottom: 10px; width: 3px; height: auto; }
  ${T}.v114 li { grid-template-columns: 44px minmax(0, 1fr); justify-items: stretch; align-items: start; }
  ${T}.v114 .p18-t114-card { text-align: left; }
  ${T}.v115 .p18-t115-row { grid-template-columns: minmax(0, 1fr); }
  ${T}.v115 .p18-t115-cat { padding: 12px 16px; }
  ${T}.v115 ul { padding: 4px 16px; }
}`;

// ═════════════════ 수강료 101~110 ═════════════════
const F = '.sec-fees';
const fees = (c) => items(c).filter((f) => !isBlank(f.과정) || !isBlank(f.금액));
const strike = (f) => (isBlank(f.정가) ? '' : `<s class="p18-f-was">${esc(f.정가)}</s>`);
const dots = (f, cls = 'p18-f-dots') => { const d = strList(f.글); return d.length ? `<ul class="${cls}">${d.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''; };
const feeCols = (arr) => usedCols(arr, [['횟수', (f) => f.횟수], ['정가', (f) => f.정가], ['수강료', (f) => f.금액], ['안내', (f) => f.글]]);
const feeTable = (cls, arr) => { const cols = feeCols(arr); return table(cls, ['과정', ...cols.map(([k]) => k)], arr.map((f) => [str(f.과정), ...cols.map(([, g]) => str(g(f)))]), { first: true }); };

// 101: 알약 바로가기 + 표 (군집 0)
const fe101 = (c) => {
  const arr = fees(c);
  const pills = [...new Set(arr.map((f) => str(isBlank(f.대상) ? f.과정 : f.대상)).filter((s) => !isBlank(s)))];
  return c.wrap(`${head(c)}${pills.length > 1 ? `<p class="p18-f101-pills">${pills.map((s, i) => `<span${i === 0 ? ' class="on"' : ''}>${esc(s)}</span>`).join('')}</p>` : ''}${feeTable('p18-f101', arr)}`);
};
// 102: 왼쪽 제목 + 오른쪽 표 상자 (군집 1)
const fe102 = (c) => c.wrap(`<div class="p18-f102">${head(c)}<div class="p18-f102-box">${fees(c).map((f) => `<div class="p18-f102-row"><div><b>${esc(f.과정)}</b>${p_(f.횟수, 'p18-f-cnt')}</div><p class="p18-f-price">${strike(f)}<strong class="amt">${esc(f.금액)}</strong></p></div>`).join('')}</div></div>`);
// 103: 색 띠 행 · 대표색 과정 칸 + 내용 + 큰 가격 + 신청 칸 (군집 2)
const fe103 = (c) => c.wrap(`${head(c)}<div class="p18-f103">${fees(c).map((f) => {
  const b = btn(c, 'p18-f103-btn', isBlank(f.버튼글자) ? c.props.버튼글자 : f.버튼글자, isBlank(f.링크) ? c.props.링크 : f.링크);
  return `<article class="${b ? '' : 'nb'}"><h4>${esc(f.과정)}</h4><div class="p18-f103-mid">${p_(f.횟수, 'p18-f-cnt')}${p_(f.글)}</div><p class="p18-f-price">${strike(f)}<strong class="amt">${esc(f.금액)}</strong></p>${b}</article>`;
}).join('')}</div>`);
// 104: 옵션 체크 가격 카드 (군집 3)
const fe104 = (c) => c.wrap(`${head(c)}<div class="p18-f104">${fees(c).map((f) => `<article><h4>${esc(f.과정)}</h4>${p_(f.횟수, 'p18-f-cnt')}${dots(f, 'p18-f104-chk')}<p class="p18-f-price">${strike(f)}<strong class="amt">${esc(f.금액)}</strong></p></article>`).join('')}</div>`);
// 105: 좌우 나눈 제목 + 2×2 카드 (군집 4)
const fe105 = (c) => c.wrap(`<div class="p18-f105">${head(c)}<div class="p18-f105-grid">${fees(c).map((f, i) => `<article><span class="p18-f105-no">${pad2(i + 1)}</span><h4>${esc(f.과정)}</h4>${p_(f.횟수, 'p18-f-cnt')}<p class="p18-f-price">${strike(f)}<strong class="amt">${esc(f.금액)}</strong></p>${p_(f.글, 'p18-f-txt')}</article>`).join('')}</div></div>`);
// 106: 어두운 바탕 · 탭 + 가격 줄(줄 그은 원래 가격) (군집 6)
const fe106 = (c) => {
  const arr = fees(c);
  const tabs = [...new Set(arr.map((f) => str(f.대상)).filter((s) => !isBlank(s)))];
  return c.wrap(`${head(c)}${tabs.length > 1 ? `<p class="p18-f106-tabs">${tabs.map((s, i) => `<span${i === 0 ? ' class="on"' : ''}>${esc(s)}</span>`).join('')}</p>` : ''}<ul class="p18-f106">${arr.map((f) => `<li><div><b>${esc(f.과정)}</b>${p_(f.횟수, 'p18-f-cnt')}</div><p class="p18-f-price">${strike(f)}<strong class="amt">${esc(f.금액)}</strong></p></li>`).join('')}</ul>`, 'dark');
};
// 107: 라벨 줄 상품 카드 · 위 연한 띠에 횟수·대상 (군집 8)
const fe107 = (c) => c.wrap(`${head(c)}<div class="p18-f107">${fees(c).map((f) => {
  const lab = [f.대상, f.횟수].filter((x) => !isBlank(x)).map(str).join(' · ');
  return `<article>${lab ? `<p class="p18-f107-lab">${esc(lab)}</p>` : ''}<div class="p18-f107-body"><h4>${esc(f.과정)}</h4><p class="p18-f-price">${strike(f)}<strong class="amt">${esc(f.금액)}</strong></p>${dots(f)}</div></article>`;
}).join('')}</div>`);
// 108: 색 바탕 판 · 상품 비교 열(가운데 강조) (군집 10)
const fe108 = (c) => {
  const arr = fees(c);
  const hi = arr.length >= 3 ? 1 : 0;
  return c.wrap(`<div class="p18-f108">${head(c)}<div class="p18-f108-cols">${arr.map((f, i) => `<article${i === hi ? ' class="hi"' : ''}><h4>${esc(f.과정)}</h4>${p_(f.횟수, 'p18-f-cnt')}<p class="p18-f-price">${strike(f)}<strong class="amt">${esc(f.금액)}</strong></p>${dots(f)}</article>`).join('')}</div></div>`);
};
// 109: 금액 알약 혜택 카드 (군집 12)
const fe109 = (c) => c.wrap(`${head(c)}<div class="p18-f109">${fees(c).map((f) => `<article><h4>${esc(f.과정)}</h4>${p_(f.횟수, 'p18-f-cnt')}${isBlank(f.금액) ? '' : `<p class="p18-f109-pill">${strike(f)}<strong>${esc(f.금액)}</strong></p>`}${dots(f)}</article>`).join('')}</div>`);
// 110: 할인가 상자 3칸 + 큰 버튼 (군집 13)
const fe110 = (c) => {
  const b = btn(c, 'p18-f110-btn');
  return c.wrap(`${head(c)}<div class="p18-f110">${fees(c).map((f) => `<article><h4>${esc(f.과정)}</h4>${p_(f.횟수, 'p18-f-cnt')}${isBlank(f.정가) ? '' : `<p class="p18-f110-was"><span>정가</span> <s>${esc(f.정가)}</s></p>`}<p class="p18-f110-now">${isBlank(f.정가) ? '' : '<span>할인가</span>'}<strong>${esc(f.금액)}</strong></p></article>`).join('')}</div>${b ? `<p class="p18-f110-row">${b}</p>` : ''}`);
};

const FE_CSS = `/* 수강료 101~110 (T-139) */
${tblCss(F)}
${F} .p18-f-was { display: block; font-size: .84rem; color: var(--muted); }
${F} .p18-f-cnt { margin: 2px 0 0; font-size: .86rem; color: var(--muted); }
${F} .p18-f-txt { margin: 8px 0 0; font-size: .86rem; color: var(--muted); }
${F} .p18-f-price { margin: 0; }
${F} .p18-f-price strong { font-size: 1.3rem; font-variant-numeric: tabular-nums; }
${F} .p18-f-dots { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 4px; font-size: .88rem; }
${F} .p18-f-dots li::before { content: '· '; color: var(--brand-text); font-weight: 800; }

${F}.v101 .p18-f101-pills { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 20px; }
${F}.v101 .p18-f101-pills span { padding: 8px 18px; border-radius: 999px; border: 1px solid var(--line); font-size: .88rem; font-weight: 600; color: var(--muted); }
${F}.v101 .p18-f101-pills .on { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }
${F}.v101 .p18-f101 { border-top: 2px solid var(--text); }
${F}.v101 .p18-f101 tbody th { text-align: left; font-weight: 700; }
${F}.v101 .p18-f101 td:nth-last-child(1), ${F}.v101 .p18-f101 td[data-th="수강료"] { font-weight: 800; color: var(--brand-text); }

${F}.v102 .p18-f102 { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 7fr); gap: clamp(24px, 5vw, 64px); align-items: start; }
${F}.v102 .p18-f102 .sec-head { text-align: left; margin: 0; }
${F}.v102 .p18-f102-box { padding: 8px 28px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); }
${F}.v102 .p18-f102-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 20px; padding: 18px 0; }
${F}.v102 .p18-f102-row + .p18-f102-row { border-top: 1px solid var(--line); }
${F}.v102 .p18-f-price { text-align: right; }

${F}.v103 .p18-f103 { display: grid; gap: 12px; }
${F}.v103 article { display: grid; grid-template-columns: minmax(0, 200px) minmax(0, 1fr) auto auto; align-items: stretch; border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; background: var(--surface); }
${F}.v103 article.nb { grid-template-columns: minmax(0, 200px) minmax(0, 1fr) auto; }
${F}.v103 h4 { display: flex; align-items: center; margin: 0; padding: 20px; background: var(--brand); color: var(--brand-contrast); font-size: 1.05rem; }
${F}.v103 .p18-f103-mid { padding: 18px 20px; align-self: center; min-width: 0; }
${F}.v103 .p18-f103-mid p { margin: 2px 0 0; font-size: .88rem; color: var(--muted); }
${F}.v103 .p18-f-price { display: flex; flex-direction: column; justify-content: center; padding: 18px 20px; text-align: right; }
${F}.v103 .p18-f-price strong { font-size: 1.6rem; }
${F}.v103 .p18-f103-btn { display: flex; align-items: center; justify-content: center; gap: 4px; min-width: 120px; padding: 0 18px; background: var(--brand-soft); color: var(--brand-text); font-weight: 800; text-decoration: none; }

${F}.v104 .p18-f104 { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 250px), 1fr)); gap: 20px; }
${F}.v104 article { display: flex; flex-direction: column; min-width: 0; padding: 26px 24px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); }
${F}.v104 h4 { margin: 0; font-size: 1.12rem; }
${F}.v104 .p18-f104-chk { list-style: none; flex: 1; margin: 16px 0; padding: 0; display: grid; align-content: start; gap: 8px; font-size: .9rem; }
${F}.v104 .p18-f104-chk li { display: flex; gap: 8px; }
${F}.v104 .p18-f104-chk li::before { content: '✓'; display: grid; place-items: center; flex: none; width: 20px; height: 20px; border-radius: 4px; background: var(--brand); color: var(--brand-contrast); font-size: .72rem; font-weight: 900; }
${F}.v104 .p18-f-price { margin-top: auto; padding-top: 16px; border-top: 1px solid var(--line); text-align: right; }

${F}.v105 .p18-f105 { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 8fr); gap: clamp(24px, 5vw, 64px); align-items: start; }
${F}.v105 .p18-f105 .sec-head { text-align: left; margin: 0; }
${F}.v105 .p18-f105-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
${F}.v105 article { min-width: 0; padding: 24px; background: var(--bg-alt); border-radius: var(--radius); }
${F}.v105 .p18-f105-no { font-size: .8rem; font-weight: 800; color: var(--brand-text); }
${F}.v105 h4 { margin: 4px 0 0; font-size: 1.08rem; }
${F}.v105 .p18-f-price { margin-top: 14px; }

${F}.v106 .sec-head { text-align: center; }
${F}.v106 .p18-f106-tabs { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 0 0 22px; }
${F}.v106 .p18-f106-tabs span { padding: 9px 20px; border-radius: 999px; border: 1px solid var(--line); font-size: .88rem; color: var(--muted); }
${F}.v106 .p18-f106-tabs .on { background: var(--text); border-color: var(--text); color: var(--bg); font-weight: 700; }
${F}.v106 .p18-f106 { list-style: none; max-width: 820px; margin: 0 auto; padding: 0; }
${F}.v106 .p18-f106 li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 20px; padding: 20px 4px; border-bottom: 1px solid var(--line); }
${F}.v106 .p18-f-price { display: flex; align-items: baseline; gap: 12px; }
${F}.v106 .amt { color: var(--text); }

${F}.v107 .p18-f107 { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr)); gap: 18px; }
${F}.v107 article { min-width: 0; border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; background: var(--surface); }
${F}.v107 .p18-f107-lab { margin: 0; padding: 10px 20px; background: var(--brand-soft); color: var(--brand-text); font-size: .82rem; font-weight: 700; }
${F}.v107 .p18-f107-body { padding: 20px; }
${F}.v107 h4 { margin: 0 0 10px; font-size: 1.08rem; }

${F}.v108 .p18-f108 { padding: clamp(28px, 5vw, 56px) clamp(18px, 4vw, 48px); border-radius: var(--radius); background: var(--brand-soft); }
${F}.v108 .sec-head { text-align: center; }
${F}.v108 .p18-f108-cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 16px; align-items: stretch; }
${F}.v108 article { min-width: 0; padding: 28px 22px; text-align: center; background: var(--surface); border-radius: var(--radius); }
${F}.v108 article.hi { background: var(--brand); color: var(--brand-contrast); }
${F}.v108 article.hi :is(h4, .p18-f-cnt, .p18-f-was, .amt, .p18-f-dots li, .p18-f-dots li::before) { color: inherit; }
${F}.v108 h4 { margin: 0; font-size: 1.1rem; }
${F}.v108 .p18-f-price { margin-top: 14px; }
${F}.v108 .p18-f-dots { justify-items: center; }

${F}.v109 .p18-f109 { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 250px), 1fr)); gap: 20px; }
${F}.v109 article { min-width: 0; padding: 26px 22px; text-align: center; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); }
${F}.v109 h4 { margin: 0; font-size: 1.08rem; }
${F}.v109 .p18-f109-pill { display: inline-flex; flex-wrap: wrap; align-items: baseline; justify-content: center; gap: 4px 8px; margin: 14px 0 0; padding: 8px 20px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); }
${F}.v109 .p18-f109-pill strong { font-size: 1.15rem; }
${F}.v109 .p18-f109-pill .p18-f-was { display: inline; color: inherit; opacity: .85; }
${F}.v109 .p18-f-dots { text-align: left; padding-top: 14px; border-top: 1px dashed var(--line); }

${F}.v110 .p18-f110 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 14px; }
${F}.v110 article { min-width: 0; padding: 26px 20px; text-align: center; border: 2px solid var(--line); border-radius: var(--radius); }
${F}.v110 article:first-child { border-color: var(--brand); }
${F}.v110 h4 { margin: 0; font-size: 1.05rem; }
${F}.v110 .p18-f110-was { margin: 12px 0 0; font-size: .85rem; color: var(--muted); }
${F}.v110 .p18-f110-now { margin: 4px 0 0; display: grid; gap: 2px; }
${F}.v110 .p18-f110-now span { font-size: .78rem; font-weight: 700; color: var(--brand-text); }
${F}.v110 .p18-f110-now strong { font-size: 1.7rem; font-weight: 900; color: var(--brand-text); font-variant-numeric: tabular-nums; }
${F}.v110 .p18-f110-row { margin: 24px 0 0; }
${F}.v110 .p18-f110-btn { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 56px; border-radius: var(--btn-radius, var(--radius)); background: var(--brand); color: var(--brand-contrast); font-size: 1.05rem; font-weight: 800; text-decoration: none; }

@media (max-width: 720px) {
  ${F}.v102 .p18-f102, ${F}.v105 .p18-f105 { grid-template-columns: minmax(0, 1fr); }
  ${F}.v102 .p18-f102-box { padding: 4px 18px; }
  ${F}.v103 article, ${F}.v103 article.nb { grid-template-columns: minmax(0, 1fr) auto; }
  ${F}.v103 h4 { grid-column: 1 / -1; padding: 12px 16px; }
  ${F}.v103 .p18-f103-mid { padding: 12px 16px; }
  ${F}.v103 .p18-f-price { padding: 12px 16px; }
  ${F}.v103 .p18-f103-btn { grid-column: 1 / -1; min-height: 44px; }
}
@media (max-width: 480px) { ${F}.v105 .p18-f105-grid { grid-template-columns: minmax(0, 1fr); } }`;

// ═════════════════ 비교표 101~102 ═════════════════
const C = '.sec-compare';
const cmpCols = (c) => list(c.props.열).map((x) => str(typeof x === 'string' ? x : x?.이름 ?? x?.제목));
const cmpRows = (c) => {
  const cols = cmpCols(c);
  return list(c.props.행).map((r) => (Array.isArray(r) ? r : Array.isArray(r?.칸) ? r.칸 : r && typeof r === 'object' ? cols.map((k) => r[k]) : [r]))
    .map((r) => r.map((x) => str(x))).filter((r) => r.some((x) => !isBlank(x)));
};
const cmpWidth = (c) => Math.max(cmpCols(c).length, ...cmpRows(c).map((r) => r.length), 1);
const cmpNames = (c) => { const cols = cmpCols(c); return Array.from({ length: cmpWidth(c) }, (_, j) => cols[j] ?? ''); };
const cmpPad = (c) => { const w = cmpWidth(c); return cmpRows(c).map((r) => Array.from({ length: w }, (_, j) => r[j] ?? '')); };

// 101: 지점 알약 + 정보 상자 + 층별(구분별) 표 (군집 6)
const cm101 = (c) => {
  const tabs = list(c.props.탭).map(str).filter((s) => !isBlank(s));
  const note = isBlank(c.props.아래글) ? '' : `<div class="p18-c101-info"><span class="p18-c101-ic" aria-hidden="true">i</span><p>${esc(c.props.아래글)}</p></div>`;
  const b = isBlank(c.props.버튼글자) ? '' : `<p class="p18-c101-row"><a class="p18-c101-btn" href="${esc(safeUrl(c.props.버튼링크 || '#'))}">${esc(c.props.버튼글자)} <span aria-hidden="true">›</span></a></p>`;
  return c.wrap(`${head(c)}${tabs.length ? `<p class="p18-c101-tabs">${tabs.map((t, i) => `<span${i === 0 ? ' class="on"' : ''}>${esc(t)}</span>`).join('')}</p>` : ''}${note}${table('p18-c101', cmpNames(c), cmpPad(c), { first: true })}${b}`);
};
// 102: 첫 칸 둥근 그림 + 끝 칸 버튼 (군집 10)
const cm102 = (c) => {
  const ps = photos(c.props.사진);
  const names = cmpNames(c);
  const link = safeUrl(c.props.버튼링크 || '#');
  const bt = isBlank(c.props.버튼글자) ? '자세히' : str(c.props.버튼글자);
  const rows = cmpPad(c).map((r, i) => {
    const p = ps[i];
    const fig = p ? `<img src="${esc(safeUrl(p.그림))}" alt="" loading="lazy">` : `<span>${esc(str(r[0]).trim().slice(0, 1))}</span>`;
    return [`<span class="p18-c102-first"><span class="p18-c102-pic" aria-hidden="true">${fig}</span><b>${esc(r[0])}</b></span>`, ...r.slice(1).map(esc), `<a class="p18-c102-btn" href="${esc(link)}">${esc(bt)}</a>`];
  });
  return c.wrap(`${head(c)}${table('p18-c102', [...names, '신청'], rows, { first: true, raw: true })}`);
};

const CM_CSS = `/* 비교표 101~102 (T-139) */
${tblCss(C)}
${C}.v101 .p18-c101-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 18px; }
${C}.v101 .p18-c101-tabs span { padding: 8px 20px; border-radius: 999px; background: var(--bg-alt); border: 1px solid var(--line); font-size: .88rem; font-weight: 600; color: var(--muted); }
${C}.v101 .p18-c101-tabs .on { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }
${C}.v101 .p18-c101-info { display: flex; gap: 12px; align-items: flex-start; margin: 0 0 22px; padding: 16px 20px; border-radius: var(--radius); background: var(--brand-soft); color: var(--brand-text); font-size: .9rem; }
${C}.v101 .p18-c101-info p { margin: 0; color: inherit; }
${C}.v101 .p18-c101-ic { display: grid; place-items: center; flex: none; width: 22px; height: 22px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); font-weight: 900; font-size: .8rem; font-style: italic; }
${C}.v101 .p18-c101 { border-top: 2px solid var(--text); }
${C}.v101 .p18-c101 thead th { background: var(--bg-alt); color: var(--text); }
${C}.v101 .p18-c101 tbody th { background: var(--bg-alt); font-weight: 800; }
${C}.v101 .p18-c101-row { margin: 24px 0 0; text-align: center; }
${C}.v101 .p18-c101-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 22px; border-radius: var(--btn-radius, 999px); background: var(--text); color: var(--bg); font-weight: 700; text-decoration: none; }
${C}.v102 .p18-c102 { border-top: 2px solid var(--brand); }
${C}.v102 .p18-c102 tbody th { text-align: left; }
${C}.v102 .p18-c102-first { display: inline-flex; align-items: center; gap: 12px; }
${C}.v102 .p18-c102-pic { display: grid; place-items: center; flex: none; width: 52px; height: 52px; border-radius: 50%; overflow: hidden; background: var(--brand); color: var(--brand-contrast); font-weight: 800; }
${C}.v102 .p18-c102-pic img { width: 100%; height: 100%; object-fit: cover; }
${C}.v102 .p18-c102-btn { display: inline-flex; align-items: center; min-height: 36px; padding: 0 16px; border-radius: var(--btn-radius, 999px); border: 1px solid var(--brand); color: var(--brand-text); font-size: .84rem; font-weight: 700; text-decoration: none; white-space: nowrap; }
@media (max-width: 720px) {
  ${C}.v101 .p18-c101 tbody th { background: none; }
  ${C}.v102 .p18-c102 tbody th::before { display: none; }
  ${C}.v102 .p18-c102 td:last-child::before { content: none; }
  ${C}.v102 .p18-c102 td:last-child { justify-content: flex-end; padding-top: 10px; }
}`;

// ═════════════════ 교재 101~102 ═════════════════
const B = '.sec-books';
const books = (c) => objs(c.props.항목).filter((b) => !isBlank(b.제목));

// 101: 위 반원 띠 + 큰 번호 + 대상 알약 (군집 3)
const bk101 = (c) => c.wrap(`<div class="p18-b101">${head(c)}<ol class="p18-b101-list">${books(c).map((b, i) => `<li><span class="p18-b101-no">${pad2(i + 1)}</span><div>${span(b.대상, 'p18-b101-for')}<h4>${esc(b.제목)}</h4>${p_(b.글)}${p_(b.저자, 'p18-b101-by')}</div></li>`).join('')}</ol></div>`);
// 102: 큰 제목 + 아이콘 3칸 + 가운데 버튼 (군집 4)
const bk102 = (c) => {
  const b = btn(c, 'p18-b102-btn', c.props.버튼글자, c.props.버튼링크);
  return c.wrap(`${head(c)}<div class="p18-b102">${books(c).slice(0, 3).map((x) => `<article><span class="p18-b102-ic" aria-hidden="true"><i></i></span>${span(x.대상, 'p18-b102-for')}<h4>${esc(x.제목)}</h4>${p_(x.글)}</article>`).join('')}</div>${b ? `<p class="p18-b102-row">${b}</p>` : ''}`);
};

const BK_CSS = `/* 교재 101~102 (T-139) */
${B}.v101 .p18-b101 { position: relative; padding-top: clamp(24px, 4vw, 48px); }
${B}.v101 .p18-b101::before { content: ''; position: absolute; z-index: 0; left: 50%; top: 0; width: min(100%, 720px); aspect-ratio: 2 / 1; transform: translateX(-50%); border-radius: 0 0 999px 999px; background: var(--brand-soft); }
${B}.v101 .p18-b101 > * { position: relative; z-index: 1; }
${B}.v101 .sec-head { text-align: center; }
${B}.v101 .p18-b101-list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 16px; }
${B}.v101 .p18-b101-list li { display: flex; gap: 18px; min-width: 0; padding: 24px; background: var(--surface); border: var(--card-line); border-radius: var(--radius); box-shadow: var(--shadow); }
${B}.v101 .p18-b101-no { flex: none; font-size: 2.6rem; font-weight: 900; line-height: 1; color: var(--brand-text); font-variant-numeric: tabular-nums; }
${B}.v101 .p18-b101-list div { min-width: 0; }
${B}.v101 .p18-b101-for { display: inline-block; margin-bottom: 6px; padding: 3px 12px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-size: .76rem; font-weight: 700; }
${B}.v101 h4 { margin: 0; font-size: 1.08rem; }
${B}.v101 .p18-b101-list p { margin: 6px 0 0; font-size: .88rem; color: var(--muted); }
${B}.v101 .p18-b101-by { font-size: .8rem !important; }
${B}.v102 .sec-head { text-align: center; }
${B}.v102 .sec-head h2 { font-size: clamp(1.8rem, 4vw, 2.6rem); }
${B}.v102 .p18-b102 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 24px; text-align: center; }
${B}.v102 article { min-width: 0; padding: 10px 8px; }
${B}.v102 .p18-b102-ic { display: grid; place-items: center; width: 84px; height: 84px; margin: 0 auto 16px; border-radius: 50%; background: var(--brand-soft); }
${B}.v102 .p18-b102-ic i { position: relative; width: 34px; height: 42px; border-radius: 2px 5px 5px 2px; background: var(--brand); box-shadow: inset 6px 0 0 color-mix(in srgb, var(--brand) 65%, var(--text)); }
${B}.v102 .p18-b102-ic i::after { content: ''; position: absolute; left: 11px; right: 6px; top: 9px; height: 2px; background: var(--brand-contrast); opacity: .8; }
${B}.v102 .p18-b102-for { display: block; font-size: .78rem; font-weight: 700; color: var(--brand-text); }
${B}.v102 h4 { margin: 4px 0 0; font-size: 1.1rem; }
${B}.v102 article p { margin: 8px 0 0; font-size: .9rem; color: var(--muted); }
${B}.v102 .p18-b102-row { margin: 32px 0 0; text-align: center; }
${B}.v102 .p18-b102-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 50px; padding: 0 32px; border-radius: var(--btn-radius, 999px); background: var(--brand); color: var(--brand-contrast); font-weight: 800; text-decoration: none; }`;

// ═════════════════ 모양 목록 ═════════════════
const TIMETABLE = [
  { id: 101, name: '반 카드 + 아래 시간·신청', 묶음: '카드 격자', usage: 3, source: S('586ff67350a5/p0_s03'), 조사: [TT(1, 73, 3)], html: tt101 },
  { id: 102, name: '요일 머리 + 반 칸 카드', 묶음: '요일 표', usage: 2, source: S('45deeb9fefc1/p1_s03'), 조사: [TT(2, 5097, 2)], html: tt102 },
  { id: 103, name: '지그재그 색 카드', 묶음: '색 강조', usage: 2, source: S('f4f19d474efa/p0_s04'), 조사: [TT(3, 4554, 2)], html: tt103 },
  { id: 104, name: '시간 × 요일 묶음 표', 묶음: '요일 표', usage: 2, source: S('0a5d7cb0f43a/p0_s06'), 조사: [TT(4, 586, 2)], html: tt104 },
  { id: 105, name: '개강일 큰 날짜 3칸', 묶음: '일정', usage: 2, source: S('1ba8e740475c/p0_s01'), 조사: [TT(6, 4679, 2)], html: tt105 },
  { id: 106, name: '회차 목차 표', 묶음: '목록형', usage: 1, source: S('60fbbd4e5bf5/p1_s07'), 조사: [TT(9, 1288)], html: tt106 },
  { id: 107, name: '요일 알약 반 카드 + 개강·종강', 묶음: '카드 격자', usage: 1, source: S('b2f30bf8d675/p0_s19'), 조사: [TT(10, 1684)], html: tt107 },
  { id: 108, name: '월 달력', 묶음: '일정', usage: 1, source: S('b8576858e67e/p2_s01'), 조사: [TT(11, 4255)], html: tt108 },
  { id: 109, name: '학기 일정 색 띠', 묶음: '일정', usage: 1, source: S('f27dbfb041ad/p1_s16'), 조사: [TT(16, 4862)], html: tt109 },
  { id: 110, name: '대상별 제목 + 상세 표', 묶음: '목록형', usage: 1, source: S('047b5c52eeb7/p1_s01'), 조사: [TT(18, 5373)], html: tt110 },
  { id: 111, name: '어두운 판 + 개강일 카드', 묶음: '어두운 바탕', usage: 1, source: S('6a3899535172/p2_s01'), 조사: [TT(19, 5832)], html: tt111 },
  { id: 112, name: '원형 사진 + 하루 일과', 묶음: '사진 강조', usage: 1, source: S('c78ba7ea37b3/p0_s14'), 조사: [TT(22, 6519)], html: tt112 },
  { id: 113, name: '선 칸 4열 안내', 묶음: '카드 격자', usage: 1, source: S('bafd54d70f9a/p0_s02'), 조사: [TT(24, 6939)], html: tt113 },
  { id: 114, name: '일정 단계 카드 + 진행선', 묶음: '일정', usage: 1, source: S('3cbbfb9c146c/p0_s10'), 조사: [TT(26, 7286)], html: tt114 },
  { id: 115, name: '분류 칸 → 과정 칸', 묶음: '좌우 나눔', usage: 1, source: S('96ec598bb147/p2_s02'), 조사: [TT(29, 8818)], html: tt115 },
];
const FEES = [
  { id: 101, name: '알약 바로가기 + 표', 묶음: '표', usage: 5, source: S('9885c1df4976/p1_s01'), 조사: [FE(0, 4918, 5)], html: fe101 },
  { id: 102, name: '왼쪽 제목 + 표 상자', 묶음: '좌우 나눔', usage: 5, source: S('c096ea139edc/p2_s03'), 조사: [FE(1, 5071, 5)], html: fe102 },
  { id: 103, name: '색 띠 줄 + 큰 가격 + 신청', 묶음: '색 강조', usage: 2, source: S('b093bfd31c6d/p1_s02'), 조사: [FE(2, 1544, 2)], html: fe103 },
  { id: 104, name: '체크 목록 가격 카드', 묶음: '카드 격자', usage: 1, source: S('60fbbd4e5bf5/p1_s02'), 조사: [FE(3, 1283)], html: fe104 },
  { id: 105, name: '왼쪽 제목 + 2×2 카드', 묶음: '좌우 나눔', usage: 1, source: S('88a5974c225c/p0_s17'), 조사: [FE(4, 6329)], html: fe105 },
  { id: 106, name: '어두운 바탕 탭 + 가격 줄', 묶음: '어두운 바탕', usage: 1, source: S('0624fab02b3a/p2_s07'), 조사: [FE(6, 1220)], html: fe106 },
  { id: 107, name: '라벨 띠 상품 카드', 묶음: '카드 격자', usage: 1, source: S('229bfc782b0f/p1_s06'), 조사: [FE(8, 2066)], html: fe107 },
  { id: 108, name: '색 판 위 상품 비교 열', 묶음: '색 강조', usage: 1, source: S('efbd32a0c766/p1_s10'), 조사: [FE(10, 2155)], html: fe108 },
  { id: 109, name: '금액 알약 혜택 카드', 묶음: '카드 격자', usage: 1, source: S('6620753a842f/p1_s11'), 조사: [FE(12, 2466)], html: fe109 },
  { id: 110, name: '할인가 상자 + 큰 버튼', 묶음: '가운데 정렬', usage: 1, source: S('a6eed17e6ed8/p1_s04'), 조사: [FE(13, 2580)], html: fe110 },
];
const COMPARE = [
  { id: 101, name: '알약 탭 + 안내 상자 + 구분 표', 묶음: '줄 표', usage: 1, source: S('9f0334180f9e/p1_s01'), 조사: [CM(6, 4436)], html: cm101 },
  { id: 102, name: '둥근 그림 첫 칸 + 신청 버튼 표', 묶음: '사진 강조', usage: 1, source: S('82ec3247bd1d/p0_s01'), 조사: [CM(10, 8519)], html: cm102 },
];
const BOOKS = [
  { id: 101, name: '반원 띠 + 큰 번호 목록', 묶음: '큰 카드', usage: 1, source: S('9dd0b4b3d037/p0_s06'), 조사: [BK(3, 50)], html: bk101 },
  { id: 102, name: '큰 제목 + 아이콘 3칸 + 버튼', 묶음: '가운데 정렬', usage: 1, source: S('a711b5b87b5f/p1_s02'), 조사: [BK(4, 1041)], html: bk102 },
];

// ═════════════════ 같은 모양 · 제외 ═════════════════
const cov = (mk) => (cluster, sd, brands, by) => ({ ...mk(cluster, sd, brands), by });
const tt = cov(TT); const fe = cov(FE); const cm = cov(CM); const bk = cov(BK);
const covered = [
  // 시간표
  tt(0, 5839, 12, '시간표#13'), tt(7, 5838, 1, '시간표#13'), tt(8, 1122, 1, '시간표#14'),
  tt(5, 2297, 2, '제외:다른 영역(띠배너)'),
  tt(12, 4359, 1, '제외:다른 영역(공지)'), tt(13, 4624, 1, '제외:다른 영역(공지)'), tt(14, 4687, 1, '제외:다른 영역(공지)'), tt(25, 6971, 1, '제외:다른 영역(공지)'),
  tt(15, 4921, 1, '제외:빈 캡처'),
  tt(17, 5080, 1, '제외:팝업에 가림'),
  tt(20, 5860, 1, '제외:다른 영역(서브 제목 띠)'),
  tt(21, 6362, 1, '제외:다른 영역(안내문)'),
  tt(23, 6549, 1, '제외:다른 영역(강사소개)'),
  tt(27, 7305, 1, '제외:다른 영역(학원소개)'),
  tt(28, 7659, 1, '제외:다른 영역(자료실)'),
  // 수강료
  fe(5, 587, 1, '수강료#9'), fe(7, 1685, 1, '수강료#9'), fe(9, 2152, 1, '수강료#10'), fe(17, 4864, 1, '수강료#3'),
  fe(11, 2315, 1, '제외:팝업에 가림'), fe(14, 2593, 1, '제외:팝업에 가림'), fe(15, 4352, 1, '제외:팝업에 가림'),
  fe(16, 4919, 1, '제외:빈 캡처'),
  // 비교표·표 안내
  cm(0, 38, 10, '비교표#1'), cm(1, 1074, 2, '비교표#2'), cm(2, 8666, 2, '비교표#3'), cm(3, 2365, 2, '비교표#4'), cm(4, 6034, 2, '비교표#5'), cm(5, 1844, 1, '비교표#6'),
  cm(7, 5455, 1, '제외:다른 영역(강사소개)'), cm(8, 5696, 1, '제외:다른 영역(강의 목록)'), cm(9, 7167, 1, '제외:빈 게시판'),
  // 교재·도서
  bk(1, 2006, 2, '교재#1'), bk(2, 1274, 1, '교재#2'), bk(6, 1765, 1, '교재#3'),
  bk(0, 1197, 2, '제외:빈 캡처(글만)'), bk(5, 738, 1, '제외:팝업에 가림'), bk(7, 4712, 1, '제외:팝업에 가림'),
];

export default {
  blocks: [],
  shapes: [
    { type: '시간표', variants: TIMETABLE, css: TT_CSS },
    { type: '수강료', variants: FEES, css: FE_CSS },
    { type: '비교표', variants: COMPARE, css: CM_CSS },
    { type: '교재', variants: BOOKS, css: BK_CSS },
  ],
  covered,
};
