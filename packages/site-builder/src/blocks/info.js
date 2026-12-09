// 4단계 정보 블록: 커리큘럼 · 시간표 · 수강료 · 학원 소개
import { esc, isBlank } from '../util.js';
import { list, str, titleInputs, cardInput, head, cardVariant, tags, photos, img } from './parts.js';
import { paramVariant } from './variants.js';
import { ph, bgStyle } from './extra.js';

const emptyList = (p) => list(p.항목).length === 0;

// ───────── 커리큘럼 ─────────
// 항목: {단계, 제목, 대상, 글}  (단계는 숫자 또는 글자)
const step = (s, i) => (isBlank(s.단계) ? i + 1 : s.단계);
const cuBody = (s) => `<h4>${esc(s.제목)}</h4>${isBlank(s.대상) ? '' : `<div class="tags">${tags([s.대상])}</div>`}<p>${esc(s.글)}</p>`;
export const 커리큘럼 = {
  type: '커리큘럼', kind: 'section', slug: 'curri', label: '커리큘럼',
  inputs: { ...titleInputs('커리큘럼'), 항목: { label: '단계 목록 [{단계, 제목, 대상, 글}]', type: 'list', default: '{학원.커리큘럼}' } },
  emptyWhen: emptyList, emptyReason: '커리큘럼이 하나도 없습니다 (학원.json의 "커리큘럼"이 비어 있음)',
  variants: [
    { id: 1, name: '계단', html: (c) => c.wrap(`${head(c)}<ol class="cu-stairs">${list(c.props.항목).map((s, i) => `<li style="margin-left:${Math.min(i, 5) * 4}%"><span class="no">${esc(step(s, i))}</span><div>${cuBody(s)}</div></li>`).join('')}</ol>`) },
    { id: 2, name: '카드', html: (c) => c.wrap(`${head(c)}<div class="cu-cards">${list(c.props.항목).map((s, i) => `<article><span class="no">${esc(step(s, i))}</span>${cuBody(s)}</article>`).join('')}</div>`) },
    { id: 3, name: '타임라인', html: (c) => c.wrap(`${head(c)}<ol class="cu-line">${list(c.props.항목).map((s, i) => `<li><span class="dot">${esc(step(s, i))}</span><div>${cuBody(s)}</div></li>`).join('')}</ol>`) },
    paramVariant({ id: 4, name: '번호 줄 목록', usage: 19, source: 'variants.json curri-01·03', params: { card: 'plain', align: 'left', bg: 'plain' },
      body: (c) => `${head(c)}<ol class="cu-rows">${list(c.props.항목).map((s, i) => `<li><span class="no">${esc(step(s, i))}</span><div>${cuBody(s)}</div></li>`).join('')}</ol>` }),
    paramVariant({ id: 5, name: '가운데 한 줄', usage: 10, source: 'variants.json curri-05·22·28', params: { align: 'center', card: 'plain', bg: 'plain' },
      body: (c) => `${head(c)}<ol class="cu-center">${list(c.props.항목).map((s, i) => `<li><span class="no">${esc(step(s, i))}</span>${cuBody(s)}</li>`).join('')}</ol>` }),
    paramVariant({ id: 6, name: '사진 옆 카드', usage: 8, source: 'variants.json curri-02', params: { photo: 'side', card: 'plain', align: 'left', bg: 'plain' },
      body: (c) => `${head(c)}<ol class="cu-side">${list(c.props.항목).map((s, i) => `<li class="tc">${ph('', esc(step(s, i)))}<div>${cuBody(s)}</div></li>`).join('')}</ol>` }),
    paramVariant({ id: 7, name: '세 칸 격자 (평평)', usage: 5, source: 'variants.json curri-06', params: { cols: 3, card: 'plain', align: 'left', bg: 'plain' },
      body: (c) => `${head(c)}<div class="cu-grid">${list(c.props.항목).map((s, i) => `<article class="tc"><span class="no">${esc(step(s, i))}</span>${cuBody(s)}</article>`).join('')}</div>` }),
    paramVariant({ id: 8, name: '네 칸 격자', usage: 6, source: 'variants.json curri-15·18', params: { cols: 4, card: 'plain', align: 'left', bg: 'plain' },
      body: (c) => `${head(c)}<div class="cu-grid">${list(c.props.항목).map((s, i) => `<article class="tc"><span class="no">${esc(step(s, i))}</span>${cuBody(s)}</article>`).join('')}</div>` }),
    paramVariant({ id: 9, name: '두 칸 연한 바탕', usage: 7, source: 'variants.json curri-04', params: { cols: 2, card: 'plain', align: 'left' },
      body: (c) => `${head(c)}<div class="cu-grid">${list(c.props.항목).map((s, i) => `<article class="tc cu-tint"><span class="no">${esc(step(s, i))}</span>${cuBody(s)}</article>`).join('')}</div>` }),
    paramVariant({ id: 10, name: '두 칸 테두리 카드', usage: 2, source: 'variants.json curri-23', params: { cols: 2, card: 'card', align: 'left', bg: 'plain' },
      body: (c) => `${head(c)}<div class="cu-grid">${list(c.props.항목).map((s, i) => `<article class="tc cu-box"><span class="no">${esc(step(s, i))}</span>${cuBody(s)}</article>`).join('')}</div>` }),
    paramVariant({ id: 11, name: '사진 위 격자', usage: 10, source: 'variants.json curri-11·12·27·30', params: { photo: 'top', card: 'plain', align: 'left', bg: 'plain' },
      body: (c) => `${head(c)}<div class="cu-grid">${list(c.props.항목).map((s, i) => `<article class="tc">${ph('cu-top', esc(step(s, i)))}<div>${cuBody(s)}</div></article>`).join('')}</div>` }),
    paramVariant({ id: 12, name: '다섯 칸 이상 요약', usage: 10, source: 'variants.json curri-10·16·21·26', params: {},
      body: (c) => `${head(c)}<div class="cu-five">${list(c.props.항목).map((s, i) => `<article class="tc cu-mini"><span class="no">${esc(step(s, i))}</span><h4>${esc(s.제목)}</h4></article>`).join('')}</div>` }),
    paramVariant({ id: 13, name: '한 줄 배경 띠', usage: 5, source: 'variants.json curri-17·25', params: { card: 'plain', align: 'left' },
      body: (c) => `${head(c)}<ol class="cu-band">${list(c.props.항목).map((s, i) => `<li><span class="no">${esc(step(s, i))}</span><div>${cuBody(s)}</div></li>`).join('')}</ol>` }),
  ],
  css: `.sec-curri h4 { margin: 0 0 4px; font-size: 1.1rem; }
.sec-curri p { margin: .3em 0 0; color: var(--muted); }
.sec-curri .no, .sec-curri .dot { flex: none; width: 2.2em; height: 2.2em; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); display: inline-flex; align-items: center; justify-content: center; font-weight: 800; }
.sec-curri ol { list-style: none; margin: 0; padding: 0; }
.sec-curri .cu-stairs li { display: flex; gap: 14px; align-items: flex-start; background: var(--brand-soft); border-radius: var(--radius); padding: 14px 18px; margin-bottom: 10px; }
.sec-curri .cu-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 20px; }
.sec-curri .cu-cards article { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 20px; }
.sec-curri .cu-cards .no { margin-bottom: 10px; }
.sec-curri .cu-line { position: relative; padding-left: 8px; }
.sec-curri .cu-line::before { content: ''; position: absolute; left: calc(1.1em + 8px); top: 10px; bottom: 10px; width: 3px; background: var(--line); }
.sec-curri .cu-line li { display: flex; gap: 16px; position: relative; padding-bottom: 22px; }
@media (max-width: 700px) { .sec-curri .cu-stairs li { margin-left: 0 !important; } }
.sec-curri .ph { background: linear-gradient(135deg, var(--brand-soft), #eef1f5); border-radius: var(--radius); }
.sec-curri .cu-rows { display: grid; gap: 0; border-top: 2px solid var(--text); }
.sec-curri .cu-rows li { display: flex; gap: 14px; align-items: flex-start; padding: 16px 4px; border-bottom: 1px solid var(--line); }
.sec-curri .cu-center li { display: grid; justify-items: center; gap: 6px; text-align: center; padding: 22px 0; border-bottom: 1px solid var(--line); }
.sec-curri .cu-center .no { margin: 0; }
.sec-curri .cu-side li.tc { display: flex; gap: 16px; align-items: center; margin-bottom: 14px; }
.sec-curri .cu-side .ph { aspect-ratio: 1 / 1; }
.sec-curri .cu-grid { display: grid; gap: 20px; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.sec-curri .cu-grid .tc { padding: 16px 0 0; border-top: 3px solid var(--brand); }
.sec-curri .cu-grid .no { margin-bottom: 8px; }
.sec-curri .cu-tint { background: var(--brand-soft); border-top: 0 !important; border-radius: var(--radius); padding: 20px !important; }
.sec-curri .cu-box { background: var(--surface); border: 1px solid var(--line); border-top: 0 !important; border-radius: var(--radius); box-shadow: var(--shadow); padding: 22px !important; }
.sec-curri .cu-grid .ph.cu-top { aspect-ratio: 16 / 9; margin-bottom: 12px; }
.sec-curri .cu-five { display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); }
.sec-curri .cu-mini { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 14px; }
.sec-curri .cu-mini h4 { margin: 6px 0 0; font-size: 1rem; }
.sec-curri .cu-band li { display: flex; gap: 14px; align-items: flex-start; background: linear-gradient(120deg, var(--brand-soft), #fff); border-radius: var(--radius); padding: 16px 20px; margin-bottom: 10px; }
.sec-curri.v13 .cu-band { padding: 0; }`,
};

// ───────── 시간표 ─────────
// 항목: {반, 요일("월·수·금" 또는 ["월","수"]), 시간, 대상}
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const daysOf = (v) => {
  const s = Array.isArray(v) ? v.join('') : str(v);
  return DAYS.filter((d) => s.includes(d));
};
const dayText = (v) => (Array.isArray(v) ? v.join('·') : str(v));
const ttText = (it) => `<b>${esc(it.반)}</b><span>${esc(dayText(it.요일))} · ${esc(it.시간)}</span>${isBlank(it.대상) ? '' : `<em>${esc(it.대상)}</em>`}`;
export const 시간표 = {
  type: '시간표', kind: 'section', slug: 'timetable', label: '시간표',
  inputs: { ...titleInputs('시간표'), 항목: { label: '반 목록 [{반, 요일, 시간, 대상}]', type: 'list', default: '{학원.시간표}' } },
  emptyWhen: emptyList, emptyReason: '시간표가 하나도 없습니다 (학원.json의 "시간표"가 비어 있음)',
  variants: [
    {
      id: 1, name: '요일 표',
      html: (c) => {
        const items = list(c.props.항목);
        const cols = DAYS.filter((d) => items.some((it) => daysOf(it.요일).includes(d)));
        const shown = cols.length ? cols : DAYS.slice(0, 5);
        return c.wrap(`${head(c)}<div class="tt-scroll"><table class="tt-table"><thead><tr>${shown.map((d) => `<th>${d}</th>`).join('')}</tr></thead><tbody><tr>${shown.map((d) => `<td>${items.filter((it) => daysOf(it.요일).includes(d)).map((it) => `<div class="tt-cell"><b>${esc(it.반)}</b><span>${esc(it.시간)}</span>${isBlank(it.대상) ? '' : `<em>${esc(it.대상)}</em>`}</div>`).join('')}</td>`).join('')}</tr></tbody></table></div>`);
      },
    },
    {
      id: 2, name: '반별 카드',
      html: (c) => c.wrap(`${head(c)}<div class="tt-cards">${list(c.props.항목).map((it) => `<article><h4>${esc(it.반)}</h4>${isBlank(it.대상) ? '' : `<div class="tags">${tags([it.대상])}</div>`}<p>${esc(dayText(it.요일))}<br><strong>${esc(it.시간)}</strong></p></article>`).join('')}</div>`),
    },
    {
      id: 3, name: '목록',
      html: (c) => c.wrap(`${head(c)}<ul class="tt-list">${list(c.props.항목).map((it) => `<li><b>${esc(it.반)}</b><span>${esc(dayText(it.요일))} ${esc(it.시간)}</span>${isBlank(it.대상) ? '' : `<em>${esc(it.대상)}</em>`}</li>`).join('')}</ul>`),
    },
    paramVariant({ id: 4, name: '한 줄 · 사진 옆', usage: 6, source: 'variants.json timetable-04·09', params: { photo: 'side', card: 'plain', align: 'left', bg: 'plain' },
      body: (c) => `${head(c)}<ol class="tt-rows">${list(c.props.항목).map((it) => `<li class="tc">${ph('tt-ph')}<div>${ttText(it)}</div></li>`).join('')}</ol>` }),
    paramVariant({ id: 5, name: '두 칸 테두리 카드', usage: 4, source: 'variants.json timetable-05', params: { cols: 2, card: 'card', align: 'left', bg: 'plain' },
      body: (c) => `${head(c)}<div class="tt-grid">${list(c.props.항목).map((it) => `<article class="tt-box"><h4>${esc(it.반)}</h4>${isBlank(it.대상) ? '' : `<div class="tags">${tags([it.대상])}</div>`}<p>${esc(dayText(it.요일))}<br><strong>${esc(it.시간)}</strong></p></article>`).join('')}</div>` }),
    paramVariant({ id: 6, name: '세 칸 테두리 카드', usage: 3, source: 'variants.json timetable-06', params: { cols: 3, card: 'card', align: 'left', bg: 'plain' },
      body: (c) => `${head(c)}<div class="tt-grid">${list(c.props.항목).map((it) => `<article class="tt-box"><h4>${esc(it.반)}</h4>${isBlank(it.대상) ? '' : `<div class="tags">${tags([it.대상])}</div>`}<p>${esc(dayText(it.요일))}<br><strong>${esc(it.시간)}</strong></p></article>`).join('')}</div>` }),
    paramVariant({ id: 7, name: '세 칸 격자 · 평평한 줄', usage: 2, source: 'variants.json timetable-07', params: { cols: 3, card: 'plain', align: 'left', bg: 'plain' },
      body: (c) => `${head(c)}<div class="tt-grid">${list(c.props.항목).map((it) => `<article class="tt-flat"><h4>${esc(it.반)}</h4>${isBlank(it.대상) ? '' : `<div class="tags">${tags([it.대상])}</div>`}<p>${esc(dayText(it.요일))}<br><strong>${esc(it.시간)}</strong></p></article>`).join('')}</div>` }),
    paramVariant({ id: 8, name: '세 칸 격자 · 가운데 정렬', usage: 2, source: 'variants.json timetable-12', params: { cols: 3, card: 'plain', align: 'center', bg: 'plain' },
      body: (c) => `${head(c)}<div class="tt-grid">${list(c.props.항목).map((it) => `<article class="tt-flat"><h4>${esc(it.반)}</h4><p>${esc(dayText(it.요일))}<br><strong>${esc(it.시간)}</strong></p></article>`).join('')}</div>` }),
    paramVariant({ id: 9, name: '가운데 한 줄', usage: 2, source: 'variants.json timetable-10', params: { card: 'plain', align: 'center', bg: 'plain' },
      body: (c) => `${head(c)}<ol class="tt-center">${list(c.props.항목).map((it) => `<li>${ttText(it)}</li>`).join('')}</ol>` }),
    { id: 10, name: '글자 줄 · 카드 없음', usage: 5, source: 'variants.json timetable-03',
      html: (c) => c.wrap(`${head(c)}<div class="tt-plain">${list(c.props.항목).map((it) => `<p>${ttText(it)}</p>`).join('')}</div>`) },
    paramVariant({ id: 11, name: '띠 배경 줄', usage: 4, source: 'variants.json timetable-08·11', params: { card: 'plain', align: 'left', bg: 'plain' },
      body: (c) => `${head(c)}<ol class="tt-band">${list(c.props.항목).map((it) => `<li>${ttText(it)}</li>`).join('')}</ol>` }),
  ],
  css: `.sec-timetable .tt-scroll { overflow-x: auto; }
.sec-timetable .tt-table { width: 100%; min-width: 560px; border-collapse: collapse; table-layout: fixed; }
.sec-timetable .tt-table th { background: var(--brand); color: var(--brand-contrast); padding: 10px; }
.sec-timetable .tt-table td { vertical-align: top; border: 1px solid var(--line); padding: 8px; }
.sec-timetable .tt-cell { background: var(--brand-soft); border-radius: calc(var(--radius) / 2); padding: 8px 10px; margin-bottom: 8px; display: grid; font-size: .9rem; }
.sec-timetable .tt-cell em { color: var(--muted); font-style: normal; font-size: .85em; }
.sec-timetable .tt-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 20px; }
.sec-timetable .tt-cards article { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 20px; }
.sec-timetable h4 { margin: 0 0 6px; }
.sec-timetable .tt-list { list-style: none; margin: 0; padding: 0; border-top: 2px solid var(--text); }
.sec-timetable .tt-list li { display: flex; flex-wrap: wrap; gap: 6px 20px; padding: 12px 4px; border-bottom: 1px solid var(--line); }
.sec-timetable .tt-list b { min-width: 8em; }
.sec-timetable .tt-list em { color: var(--muted); font-style: normal; margin-left: auto; }
.sec-timetable .tt-rows { list-style: none; margin: 0; padding: 0; }
.sec-timetable .tt-rows li { display: flex; gap: 16px; align-items: flex-start; padding: 14px 0; border-bottom: 1px solid var(--line); }
.sec-timetable .tt-rows li > div { display: grid; gap: 4px; }
.sec-timetable .tt-rows em { color: var(--muted); font-style: normal; }
.sec-timetable .tt-ph { flex: none; width: 96px; height: 96px; border-radius: var(--radius); background: linear-gradient(135deg, var(--brand-soft), #eef1f5); }
.sec-timetable .tt-grid { display: grid; gap: 20px; }
.sec-timetable .tt-box { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 20px; }
.sec-timetable .tt-flat { border-top: 3px solid var(--brand); padding-top: 14px; }
.sec-timetable .tt-box h4, .sec-timetable .tt-flat h4 { margin: 0 0 6px; }
.sec-timetable .tt-center { list-style: none; margin: 0; padding: 0; }
.sec-timetable .tt-center li { display: grid; justify-items: center; gap: 4px; padding: 16px 0; border-bottom: 1px solid var(--line); }
.sec-timetable .tt-center span { color: var(--muted); }
.sec-timetable .tt-plain p { display: flex; flex-wrap: wrap; gap: 6px 18px; margin: 0; padding: 10px 0; border-bottom: 1px solid var(--line); }
.sec-timetable .tt-plain span { color: var(--muted); }
.sec-timetable .tt-band { list-style: none; margin: 0; padding: 0; }
.sec-timetable .tt-band li { display: flex; flex-wrap: wrap; gap: 6px 20px; align-items: center; background: linear-gradient(120deg, var(--brand-soft), #fff); border-radius: var(--radius); padding: 14px 20px; margin-bottom: 10px; }
.sec-timetable .tt-band span { color: var(--muted); }`,
};

// ───────── 수강료 ─────────
// 항목: {과정, 횟수, 금액, 글}
export const 수강료 = {
  type: '수강료', kind: 'section', slug: 'fees', label: '수강료',
  inputs: {
    ...titleInputs('수강료'),
    항목: { label: '수강료 목록 [{과정, 횟수, 금액, 글}]', type: 'list', default: '{학원.수강료}' },
    안내글: { label: "'상담 후 안내' 모양에서 보일 글", type: 'longtext', default: '수강료는 학년·과목·수업 횟수에 따라 달라, 상담 후 안내해 드립니다.' },
  },
  emptyWhen: (p, variant) => variant !== 3 && emptyList(p), emptyReason: '수강료가 하나도 없습니다 (학원.json의 "수강료"가 비어 있음). 모양 3(상담 후 안내)이면 비어도 됩니다',
  variants: [
    {
      id: 1, name: '표',
      html: (c) => c.wrap(`${head(c)}<table class="fe-table"><thead><tr><th>과정</th><th>횟수</th><th>금액</th></tr></thead><tbody>${list(c.props.항목).map((f) => `<tr><td><strong>${esc(f.과정)}</strong>${isBlank(f.글) ? '' : `<br><small>${esc(f.글)}</small>`}</td><td>${esc(f.횟수)}</td><td class="amt">${esc(f.금액)}</td></tr>`).join('')}</tbody></table>`),
    },
    {
      id: 2, name: '가격 카드',
      html: (c) => c.wrap(`${head(c)}<div class="fe-cards">${list(c.props.항목).map((f) => `<article><h4>${esc(f.과정)}</h4><div class="amt">${esc(f.금액)}</div><div class="cnt">${esc(f.횟수)}</div>${isBlank(f.글) ? '' : `<p>${esc(f.글)}</p>`}</article>`).join('')}</div>`),
    },
    { id: 3, name: "'상담 후 안내' 글", html: (c) => c.wrap(`${head(c)}${c.atom('본문', 3, { 글: c.props.안내글 })}${isBlank(c.academy.전화) ? '' : `<p>${c.atom('전화', 2, {})}</p>`}`) },
    paramVariant({ id: 4, name: '가운데 · 연한 바탕', usage: 1, source: 'variants.json fees-04', params: { card: 'plain', align: 'center', bg: 'tint' },
      body: (c) => `${head(c)}<div class="fe-center">${list(c.props.항목).map((f) => `<article><h4>${esc(f.과정)}</h4><div class="amt">${esc(f.금액)}</div><div class="cnt">${esc(f.횟수)}</div></article>`).join('')}</div>` }),
    paramVariant({ id: 5, name: '네 칸 격자 · 평평한 줄', usage: 1, source: 'variants.json fees-08', params: { cols: 4, card: 'plain', align: 'left', bg: 'plain' },
      body: (c) => `${head(c)}<div class="fe-grid">${list(c.props.항목).map((f) => `<article class="fe-flat"><h4>${esc(f.과정)}</h4><div class="amt">${esc(f.금액)}</div><div class="cnt">${esc(f.횟수)}</div></article>`).join('')}</div>` }),
    { id: 6, name: '어두운 패널 · 한 줄', usage: 1, source: 'variants.json fees-06',
      html: (c) => c.wrap(`${head(c)}<div class="fe-dark">${list(c.props.항목).map((f) => `<div class="fe-line"><b>${esc(f.과정)}</b><span>${esc(f.횟수)}</span><strong>${esc(f.금액)}</strong></div>`).join('')}</div>`) },
    { id: 7, name: '다섯 칸 이상 격자', usage: 1, source: 'variants.json fees-07',
      html: (c) => c.wrap(`${head(c)}<div class="fe-five">${list(c.props.항목).map((f) => `<article class="fe-flat"><h4>${esc(f.과정)}</h4><div class="amt">${esc(f.금액)}</div></article>`).join('')}</div>`) },
    { id: 8, name: '글자 목록 · 카드 없음', usage: 5, source: 'variants.json fees-02·03',
      html: (c) => c.wrap(`${head(c)}<ul class="fe-text">${list(c.props.항목).map((f) => `<li><b>${esc(f.과정)}</b><span>${esc(f.횟수)}</span><em class="amt">${esc(f.금액)}</em></li>`).join('')}</ul>`) },
  ],
  css: `.sec-fees .fe-table { width: 100%; border-collapse: collapse; border-top: 2px solid var(--text); }
.sec-fees .fe-table th, .sec-fees .fe-table td { padding: 14px 10px; border-bottom: 1px solid var(--line); text-align: left; }
.sec-fees .fe-table th { color: var(--muted); font-size: .9rem; font-weight: 600; }
.sec-fees .amt { font-weight: 800; color: var(--brand); }
.sec-fees small { color: var(--muted); }
.sec-fees .fe-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 20px; }
.sec-fees .fe-cards article { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 24px; text-align: center; }
.sec-fees .fe-cards h4 { margin: 0 0 8px; }
.sec-fees .fe-cards .amt { font-size: 1.8rem; }
.sec-fees .fe-cards .cnt { color: var(--muted); }
.sec-fees .fe-center { display: grid; gap: 4px; }
.sec-fees .fe-center article { padding: 16px 0; border-bottom: 1px solid var(--line); }
.sec-fees .fe-center .cnt { color: var(--muted); }
.sec-fees .fe-grid { display: grid; gap: 20px; }
.sec-fees .fe-flat { border-top: 3px solid var(--brand); padding-top: 14px; }
.sec-fees .fe-flat h4 { margin: 0 0 6px; }
.sec-fees .fe-flat .cnt { color: var(--muted); }
.sec-fees .fe-dark { background: #1f2430; color: #f4f5f7; border-radius: var(--radius); padding: 24px 28px; }
.sec-fees .fe-line { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 20px; padding: 12px 0; border-bottom: 1px solid rgba(255, 255, 255, .18); }
.sec-fees .fe-line:last-child { border-bottom: 0; }
.sec-fees .fe-line strong { color: #ffd166; }
.sec-fees .fe-five { display: grid; gap: 14px; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); }
.sec-fees .fe-five h4 { margin: 0 0 4px; font-size: .95rem; }
.sec-fees .fe-five .amt { font-size: 1.1rem; }
.sec-fees .fe-text { list-style: none; margin: 0; padding: 0; border-top: 2px solid var(--text); }
.sec-fees .fe-text li { display: flex; flex-wrap: wrap; gap: 6px 18px; align-items: baseline; padding: 12px 4px; border-bottom: 1px solid var(--line); }
.sec-fees .fe-text span { color: var(--muted); }
.sec-fees .fe-text .amt { margin-left: auto; }`,
};

// ───────── 학원 소개 ─────────
// 특징: {제목, 글, 아이콘}
const abEmpty = (p, variant) => {
  if (variant === 1) return isBlank(p.본문);
  if (variant === 2) return list(p.특징).length === 0;
  if (variant === 3) return list(p.숫자).filter((n) => !isBlank(n.숫자)).length === 0;
  return isBlank(p.본문) && list(p.특징).length === 0;
};
const abIntro = (c) => `${head(c)}${isBlank(c.props.본문) ? '' : c.atom('본문', 1, { 글: c.props.본문 })}`;
const abRows = (c) => `<dl class="ab-rows">${list(c.props.특징).map((f) => `<div><dt>${esc(f.제목)}</dt><dd>${esc(f.글)}</dd></div>`).join('')}</dl>`;
const abPhoto = (c) => { const p = photos(c.props.사진)[0]; return p ? img(p, 'ab-pimg') : ph('ab-pimg'); };
const abBgUrl = (c) => photos(c.props.사진)[0]?.그림 ?? '';
export const 학원소개 = {
  type: '학원소개', kind: 'section', slug: 'about', label: '학원 소개',
  inputs: {
    ...titleInputs('학원 소개'),
    본문: { label: '소개 글', type: 'longtext', default: '{학원.소개}' },
    사진: { label: '사진 목록(첫 장 사용)', type: 'list', default: '{학원.사진}' },
    특징: { label: '특징 목록 [{제목, 글, 아이콘}]', type: 'list', default: '{학원.특징}' },
    숫자: { label: '숫자 목록 [{숫자, 제목}] (비우면 학원.실적에서)', type: 'list', default: '{학원.실적}' },
    카드: cardInput(['아이콘 위', '아이콘 옆', '숫자형']),
  },
  emptyWhen: abEmpty,
  emptyReason: '소개에 쓸 내용이 없습니다 (모양 1은 "소개", 2는 "특징", 3은 숫자가 있는 "실적"이 필요)',
  variants: [
    {
      id: 1, name: '글+사진',
      html: (c) => {
        const p = photos(c.props.사진)[0];
        return c.wrap(`<div class="ab-two">${p ? `<div>${img(p, 'ab-img')}</div>` : ''}<div>${head(c)}${c.atom('본문', 1, { 글: c.props.본문 })}</div></div>`);
      },
    },
    {
      id: 2, name: '특징 카드',
      html: (c) => {
        const v = cardVariant(c);
        return c.wrap(`${head(c)}${isBlank(c.props.본문) ? '' : c.atom('본문', 1, { 글: c.props.본문 })}<div class="ab-feats f${v}">${list(c.props.특징).map((f, i) => `<article><span class="ic">${esc(v === 3 ? i + 1 : f.아이콘 ?? '✔')}</span><div><h4>${esc(f.제목)}</h4><p>${esc(f.글)}</p></div></article>`).join('')}</div>`);
      },
    },
    {
      id: 3, name: '숫자로 소개',
      html: (c) => c.wrap(`${head(c)}${isBlank(c.props.본문) ? '' : c.atom('본문', 1, { 글: c.props.본문 })}<div class="ab-nums">${list(c.props.숫자).filter((n) => !isBlank(n.숫자)).map((n) => `<div><b>${esc(n.숫자)}</b><span>${esc(n.제목)}</span></div>`).join('')}</div>`),
    },
    paramVariant({ id: 4, name: '글 줄 목록 · 카드 없음', usage: 14, source: 'variants.json about-01·04·09', params: { card: 'plain', align: 'left', bg: 'plain' },
      body: (c) => `${abIntro(c)}${abRows(c)}` }),
    paramVariant({ id: 5, name: '세 칸 격자 · 평평한 줄', usage: 5, source: 'variants.json about-02', params: { cols: 3, card: 'plain', align: 'left', bg: 'plain' },
      body: (c) => `${abIntro(c)}<div class="ab-grid">${list(c.props.특징).map((f) => `<article class="ab-flat"><h4>${esc(f.제목)}</h4><p>${esc(f.글)}</p></article>`).join('')}</div>` }),
    { id: 6, name: '배경 사진 · 왼쪽 글', usage: 8, source: 'variants.json about-03·06',
      html: (c) => c.wrap(`<div class="ab-bg"${bgStyle(abBgUrl(c))}>${abIntro(c)}${abRows(c)}</div>`) },
    { id: 7, name: '배경 사진 · 가운데 글', usage: 3, source: 'variants.json about-07',
      html: (c) => c.wrap(`<div class="ab-bg ab-c"${bgStyle(abBgUrl(c))}>${abIntro(c)}${abRows(c)}</div>`) },
    paramVariant({ id: 8, name: '사진 옆 · 특징 줄', usage: 8, source: 'variants.json about-05·10', params: { photo: 'side', card: 'plain', align: 'left', bg: 'plain' },
      body: (c) => `<div class="tc">${abPhoto(c)}<div>${abIntro(c)}${abRows(c)}</div></div>` }),
    paramVariant({ id: 9, name: '사진 옆 · 가운데 글', usage: 3, source: 'variants.json about-11', params: { photo: 'side', card: 'plain', align: 'center', bg: 'plain' },
      body: (c) => `<div class="tc">${abPhoto(c)}<div>${abIntro(c)}</div></div>` }),
    { id: 10, name: '다섯 칸 요약', usage: 3, source: 'variants.json about-08',
      html: (c) => c.wrap(`${abIntro(c)}<div class="ab-five">${list(c.props.특징).map((f, i) => `<article><span class="ic">${esc(f.아이콘 ?? i + 1)}</span><h4>${esc(f.제목)}</h4></article>`).join('')}</div>`) },
  ],
  css: `.sec-about .ab-two { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; align-items: center; }
.sec-about .ab-two:not(:has(.ab-img)) { grid-template-columns: 1fr; }
.sec-about .ab-img { width: 100%; aspect-ratio: 4/3; object-fit: cover; border-radius: var(--radius); }
.sec-about .ab-feats { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 20px; margin-top: 20px; }
.sec-about .ab-feats article { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 22px; }
.sec-about .ab-feats h4 { margin: 0 0 4px; font-size: 1.1rem; }
.sec-about .ab-feats p { margin: 0; color: var(--muted); }
.sec-about .ab-feats .ic { display: inline-flex; width: 2.4em; height: 2.4em; border-radius: 50%; background: var(--brand-soft); color: var(--brand); align-items: center; justify-content: center; font-weight: 800; margin-bottom: 10px; }
.sec-about .ab-feats.f2 article { display: flex; gap: 14px; align-items: flex-start; }
.sec-about .ab-feats.f2 .ic { margin: 0; flex: none; }
.sec-about .ab-feats.f3 .ic { background: var(--brand); color: var(--brand-contrast); }
.sec-about .ab-nums { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 20px; text-align: center; margin-top: 20px; }
.sec-about .ab-nums b { display: block; font-size: 2.6rem; color: var(--brand); line-height: 1.2; }
.sec-about .ab-nums span { color: var(--muted); }
@media (max-width: 760px) { .sec-about .ab-two { grid-template-columns: 1fr; } }
.sec-about .ab-rows { margin: 20px 0 0; border-top: 2px solid var(--text); }
.sec-about .ab-rows > div { display: grid; grid-template-columns: minmax(120px, 1fr) 2fr; gap: 16px; padding: 14px 4px; border-bottom: 1px solid var(--line); }
.sec-about .ab-rows dt { font-weight: 700; }
.sec-about .ab-rows dd { margin: 0; color: var(--muted); }
.sec-about .ab-grid { display: grid; gap: 28px; margin-top: 20px; }
.sec-about .ab-flat { border-top: 3px solid var(--brand); padding-top: 14px; }
.sec-about .ab-flat h4 { margin: 0 0 4px; font-size: 1.1rem; }
.sec-about .ab-flat p { margin: 0; color: var(--muted); }
.sec-about .ab-bg { position: relative; overflow: hidden; background: var(--brand-soft) center / cover no-repeat; border-radius: var(--radius); padding: 48px 40px; }
.sec-about .ab-bg::before { content: ''; position: absolute; inset: 0; background: rgba(255, 255, 255, .9); }
.sec-about .ab-bg > * { position: relative; }
.sec-about .ab-bg.ab-c { text-align: center; }
.sec-about .ab-pimg { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius); }
.sec-about .ab-five { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 14px; margin-top: 20px; }
.sec-about .ab-five article { text-align: center; padding: 14px 6px; border-top: 2px solid var(--brand); }
.sec-about .ab-five h4 { margin: 8px 0 0; font-size: .95rem; }
.sec-about .ab-five .ic { display: inline-flex; width: 2.2em; height: 2.2em; border-radius: 50%; background: var(--brand-soft); color: var(--brand); align-items: center; justify-content: center; font-weight: 800; }
@media (max-width: 760px) { .sec-about .ab-five { grid-template-columns: repeat(2, minmax(0, 1fr)); } }`,
};

export const INFO = [커리큘럼, 시간표, 수강료, 학원소개];
