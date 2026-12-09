// 3단계 신뢰 블록: 강사 소개 · 합격/수상 실적 · 후기 · 갤러리 · 지도
import { esc, safeUrl, isBlank } from '../util.js';
import { list, str, titleInputs, cardInput, head, cardVariant, stars, tags, photos, img, initial, mapLink, rollKeyframes } from './parts.js';
import { paramVariant } from './variants.js';

// 4번 이후 새 변형은 수집 자료(design-assets/analysis/variants.json)의 배치 빈도로 붙인다. SITE_TOTAL 은 성공 사이트 수.
const SITE_TOTAL = 515;
const src = (n) => `수집 ${SITE_TOTAL}곳 중 ${n}곳 배치 참고`;

// ───────── 강사 소개 ─────────
function teacherCard(t, v) {
  const pic = v === 3 ? '' : isBlank(t.사진) ? `<div class="ph">${initial(t.이름)}</div>` : img({ 그림: t.사진, 설명: `${str(t.이름)} 강사` });
  return `<article class="tc tc${v}">${pic}<div class="tc-body"><h4>${esc(t.이름)}</h4><div class="tags">${tags(t.과목)}</div><ul>${list(t.약력).map((b) => `<li>${esc(b)}</li>`).join('')}</ul></div></article>`;
}
// 새 변형용 강사 카드: 글만 / 사진을 칸 배경으로 깐 카드
const teacherBody = (t) => `<div class="tc-body"><h4>${esc(t.이름)}</h4><div class="tags">${tags(t.과목)}</div><ul>${list(t.약력).map((b) => `<li>${esc(b)}</li>`).join('')}</ul></div>`;
const teacherText = (t) => `<article class="tc">${teacherBody(t)}</article>`;
const teacherPhoto = (t) => `<article class="tc tc-photo">${isBlank(t.사진) ? `<div class="tc-bg ph">${initial(t.이름)}</div>` : img({ 그림: t.사진, 설명: `${str(t.이름)} 강사` }, 'tc-bg')}${teacherBody(t)}</article>`;
export const 강사소개 = {
  type: '강사소개', kind: 'section', slug: 'teachers', label: '강사 소개',
  inputs: {
    ...titleInputs('강사 소개'),
    항목: { label: '강사 목록 [{이름, 사진, 약력[], 과목[], 대표}]', type: 'list', default: '{학원.강사}' },
    카드: cardInput(['사진 위', '사진 옆', '글 카드']),
  },
  emptyWhen: (p) => list(p.항목).length === 0, emptyReason: '강사가 하나도 없습니다 (학원.json의 "강사"가 비어 있음)',
  variants: [
    { id: 1, name: '가로 줄', html: (c) => c.wrap(`${head(c)}<div class="tr-row">${list(c.props.항목).map((t) => teacherCard(t, cardVariant(c))).join('')}</div>`) },
    { id: 2, name: '격자', html: (c) => c.wrap(`${head(c)}<div class="tr-grid">${list(c.props.항목).map((t) => teacherCard(t, cardVariant(c))).join('')}</div>`) },
    {
      id: 3, name: '대표 강사 크게',
      html: (c) => {
        const items = list(c.props.항목);
        const lead = items.find((t) => t.대표) ?? items[0];
        const rest = items.filter((t) => t !== lead);
        return c.wrap(`${head(c)}<div class="tr-lead">${teacherCard(lead, 2)}</div>${rest.length ? `<div class="tr-grid">${rest.map((t) => teacherCard(t, cardVariant(c))).join('')}</div>` : ''}`);
      },
    },
    paramVariant({
      id: 4, name: '한 줄 · 사진 옆 · 가운데', usage: 34, source: src(34),
      params: { photo: 'side', card: 'plain', align: 'center' },
      body: (c) => `${head(c)}<div class="tr-stack">${list(c.props.항목).map((t) => teacherCard(t, 1)).join('')}</div>`,
    }),
    paramVariant({
      id: 5, name: '한 줄 · 글자 위주 · 가운데', usage: 41, source: src(41),
      params: { card: 'plain', align: 'center' },
      body: (c) => `${head(c)}<div class="tr-stack">${list(c.props.항목).map((t) => teacherText(t)).join('')}</div>`,
    }),
    {
      id: 6, name: '5칸 격자 · 어두운 배경 사진', usage: 10, source: src(10),
      html: (c) => c.wrap(`${head(c)}<div class="tr-five">${list(c.props.항목).map((t) => teacherPhoto(t)).join('')}</div>`, 'tr-dark'),
    },
    {
      id: 7, name: '4칸 격자 · 사진 배경 카드', usage: 10, source: src(10),
      html: (c) => c.wrap(`${head(c)}<div class="tr-four">${list(c.props.항목).map((t) => teacherPhoto(t)).join('')}</div>`),
    },
    paramVariant({
      id: 8, name: '4칸 격자 · 글자 위주', usage: 7, source: src(7),
      params: { cols: 4, card: 'plain', align: 'left' },
      body: (c) => `${head(c)}<div class="tr-grid">${list(c.props.항목).map((t) => teacherText(t)).join('')}</div>`,
    }),
    {
      id: 9, name: '한 줄 · 사진 배경', usage: 7, source: src(7),
      html: (c) => c.wrap(`${head(c)}<div class="tr-stack">${list(c.props.항목).map((t) => teacherPhoto(t)).join('')}</div>`),
    },
    paramVariant({
      id: 10, name: '2칸 격자 · 사진 옆', usage: 3, source: src(3),
      params: { cols: 2, photo: 'side', card: 'plain', align: 'left' },
      body: (c) => `${head(c)}<div class="tr-grid">${list(c.props.항목).map((t) => teacherCard(t, 1)).join('')}</div>`,
    }),
    {
      id: 11, name: '한 줄 · 카드 없음 · 글자 위주', usage: 7, source: src(7),
      html: (c) => c.wrap(`${head(c)}<div class="tr-plain">${list(c.props.항목).map((t) => teacherText(t)).join('')}</div>`),
    },
  ],
  css: `.sec-teachers .tr-row { display: flex; gap: 20px; overflow-x: auto; padding-bottom: 8px; scroll-snap-type: x proximity; }
.sec-teachers .tr-row .tc { flex: 0 0 240px; scroll-snap-align: start; }
.sec-teachers .tr-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 20px; }
.sec-teachers .tr-lead { margin-bottom: 24px; }
.sec-teachers .tr-lead .tc { font-size: 1.1rem; }
.sec-teachers .tr-lead .tc img, .sec-teachers .tr-lead .tc .ph { width: 220px; }
.tc { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); overflow: hidden; }
.tc img, .tc .ph { width: 100%; aspect-ratio: 1/1; object-fit: cover; background: var(--brand-soft); display: flex; align-items: center; justify-content: center; font-size: 3rem; color: var(--brand); font-weight: 800; }
.tc-body { padding: 16px 18px; }
.tc h4 { margin: 0 0 6px; font-size: 1.15rem; }
.tc ul { margin: 8px 0 0; padding-left: 1.1em; color: var(--muted); font-size: .92rem; }
.tc2 { display: flex; }
.tc2 img, .tc2 .ph { width: 38%; aspect-ratio: auto; min-height: 150px; flex: none; }
.tc2 .tc-body { flex: 1; }
.tc3 { border-left: 4px solid var(--brand); }
@media (max-width: 600px) { .sec-teachers .tr-lead .tc { flex-direction: column; } .sec-teachers .tr-lead .tc img, .sec-teachers .tr-lead .tc .ph { width: 100%; } }
.sec-teachers .tr-stack { display: grid; gap: 16px; }
.sec-teachers .tr-four { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.sec-teachers .tr-five { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
.sec-teachers .tr-plain .tc { box-shadow: none; border: 0; border-bottom: 1px solid var(--line); border-radius: 0; background: transparent; }
.sec-teachers .tr-plain .tc-body { padding: 14px 0; }
.sec-teachers .tc-photo { position: relative; min-height: 260px; display: flex; flex-direction: column; justify-content: flex-end; color: #fff; border: 0; background: var(--brand); }
.sec-teachers .tr-stack .tc-photo { min-height: 220px; }
.sec-teachers .tc-photo::before { content: ''; position: absolute; inset: 0; z-index: 1; background: linear-gradient(transparent 30%, rgba(0, 0, 0, .78)); }
.sec-teachers .tc-photo .tc-bg { position: absolute; inset: 0; z-index: 0; width: 100%; height: 100%; aspect-ratio: auto; border-radius: 0; object-fit: cover; }
.sec-teachers .tc-photo .tc-body { position: relative; z-index: 2; }
.sec-teachers .tc-photo h4, .sec-teachers .tc-photo li { color: #fff; }
.sec-teachers .tc-photo ul { color: #e5e7ec; }
.sec-teachers.tr-dark { background: #1d222b; color: #f4f5f7; }
.sec-teachers.tr-dark h2, .sec-teachers.tr-dark h3 { color: #fff; }
@media (max-width: 900px) { .sec-teachers .tr-five, .sec-teachers .tr-four { grid-template-columns: repeat(2, minmax(0, 1fr)); } }`,
};

// ───────── 합격·수상 실적 ─────────
const resultItems = (p) => list(p.항목);
// 새 변형용 실적 조각: 연도 옆 한 줄 / 큰 숫자 타일
const rsLine = (r) => `<div class="rs-line"><time>${esc(r.연도)}</time><div><strong>${esc(r.제목)}</strong>${isBlank(r.숫자) ? '' : ` <span class="tag">${esc(r.숫자)}</span>`}<p>${esc(r.글)}</p></div></div>`;
const rsCard = (r) => `<article class="rs-card"><time>${esc(r.연도)}</time><h4>${esc(r.제목)}</h4>${isBlank(r.숫자) ? '' : `<b>${esc(r.숫자)}</b>`}<p>${esc(r.글)}</p></article>`;
const rsTile = (r) => `<div class="rs-tile"><b>${esc(isBlank(r.숫자) ? r.연도 : r.숫자)}</b><span>${esc(r.제목)}</span></div>`;
export const 합격실적 = {
  type: '합격실적', kind: 'section', slug: 'results', label: '합격·수상 실적',
  inputs: {
    ...titleInputs('합격·수상 실적'),
    항목: { label: '실적 목록 [{제목, 글, 연도, 숫자}] (숫자 예: "120명")', type: 'list', default: '{학원.실적}' },
  },
  emptyWhen: (p) => resultItems(p).length === 0, emptyReason: '실적이 하나도 없습니다 (학원.json의 "실적"이 비어 있음)',
  variants: [
    {
      id: 1, name: '표',
      html: (c) => c.wrap(`${head(c)}<table class="rs-table"><thead><tr><th>연도</th><th>성과</th><th>내용</th></tr></thead><tbody>${resultItems(c.props).map((r) => `<tr><td>${esc(r.연도)}</td><td><strong>${esc(r.제목)}</strong>${isBlank(r.숫자) ? '' : ` <span class="tag">${esc(r.숫자)}</span>`}</td><td>${esc(r.글)}</td></tr>`).join('')}</tbody></table>`),
    },
    {
      id: 2, name: '큰 숫자 모음',
      html: (c) => c.wrap(`${head(c)}<div class="rs-nums">${resultItems(c.props).map((r) => `<div class="rs-num"><b>${esc(isBlank(r.숫자) ? r.연도 : r.숫자)}</b><span>${esc(r.제목)}</span></div>`).join('')}</div>`),
    },
    {
      id: 3, name: '카드',
      html: (c) => c.wrap(`${head(c)}<div class="tr-grid">${resultItems(c.props).map((r) => `<article class="rs-card"><time>${esc(r.연도)}</time><h4>${esc(r.제목)}</h4>${isBlank(r.숫자) ? '' : `<b>${esc(r.숫자)}</b>`}<p>${esc(r.글)}</p></article>`).join('')}</div>`),
    },
    paramVariant({
      id: 4, name: '한 줄 · 연도 옆 목록', usage: 17, source: src(17),
      params: { card: 'plain', align: 'left' },
      body: (c) => `${head(c)}<div class="rs-lines">${resultItems(c.props).map(rsLine).join('')}</div>`,
    }),
    paramVariant({
      id: 5, name: '한 줄 · 그림자 카드', usage: 5, source: src(5),
      params: { card: 'card', align: 'left' },
      body: (c) => `${head(c)}<div class="rs-stack">${resultItems(c.props).map(rsCard).join('')}</div>`,
    }),
    paramVariant({
      id: 6, name: '4칸 카드', usage: 4, source: src(4),
      params: { cols: 4, card: 'card', align: 'left' },
      body: (c) => `${head(c)}<div class="tr-grid">${resultItems(c.props).map(rsCard).join('')}</div>`,
    }),
    paramVariant({
      id: 7, name: '2칸 카드', usage: 2, source: src(2),
      params: { cols: 2, card: 'card', align: 'left' },
      body: (c) => `${head(c)}<div class="tr-grid">${resultItems(c.props).map(rsCard).join('')}</div>`,
    }),
    paramVariant({
      id: 8, name: '3칸 가운데 글', usage: 3, source: src(3),
      params: { cols: 3, card: 'plain', align: 'center' },
      body: (c) => `${head(c)}<div class="tr-grid">${resultItems(c.props).map(rsCard).join('')}</div>`,
    }),
    {
      id: 9, name: '5칸 숫자 타일', usage: 14, source: src(14),
      html: (c) => c.wrap(`${head(c)}<div class="rs-tiles">${resultItems(c.props).map(rsTile).join('')}</div>`),
    },
    {
      id: 10, name: '어두운 바탕 목록', usage: 3, source: src(3),
      html: (c) => c.wrap(`${head(c)}<div class="rs-lines">${resultItems(c.props).map(rsLine).join('')}</div>`, 'rs-dark'),
    },
    paramVariant({
      id: 11, name: '연한 바탕 목록', usage: 2, source: src(2),
      params: { card: 'plain', align: 'left', bg: 'tint' },
      body: (c) => `${head(c)}<div class="rs-lines">${resultItems(c.props).map(rsLine).join('')}</div>`,
    }),
  ],
  css: `.sec-results .rs-table { width: 100%; border-collapse: collapse; border-top: 2px solid var(--text); }
.sec-results .rs-table th, .sec-results .rs-table td { padding: 12px 10px; border-bottom: 1px solid var(--line); text-align: left; }
.sec-results .rs-table th { color: var(--muted); font-weight: 600; font-size: .9rem; }
.sec-results .rs-nums { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 20px; text-align: center; }
.sec-results .rs-num b { display: block; font-size: 2.6rem; color: var(--brand); line-height: 1.2; }
.sec-results .rs-num span { color: var(--muted); }
.sec-results .tr-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 20px; }
.sec-results .rs-card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 20px; }
.sec-results .rs-card h4 { margin: .3em 0; font-size: 1.1rem; }
.sec-results .rs-card b { color: var(--brand); font-size: 1.6rem; }
.sec-results .rs-card p { margin: .3em 0 0; color: var(--muted); }
.sec-results .rs-card time { color: var(--muted); font-size: .85rem; }
.sec-results .rs-lines { display: grid; }
.sec-results .rs-line { display: grid; grid-template-columns: 90px minmax(0, 1fr); gap: 16px; padding: 14px 0; border-bottom: 1px solid var(--line); }
.sec-results .rs-line time { color: var(--muted); font-size: .9rem; padding-top: 3px; }
.sec-results .rs-line p { margin: .3em 0 0; color: var(--muted); }
.sec-results .rs-stack { display: grid; gap: 14px; }
.sec-results .rs-tiles { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
.sec-results .rs-tile { background: var(--brand-soft); border-radius: var(--radius); padding: 18px 10px; text-align: center; }
.sec-results .rs-tile b { display: block; font-size: 1.5rem; color: var(--brand); line-height: 1.3; }
.sec-results .rs-tile span { color: var(--muted); font-size: .9rem; }
.sec-results.rs-dark { background: #1d222b; color: #f4f5f7; }
.sec-results.rs-dark h2, .sec-results.rs-dark h3 { color: #fff; }
.sec-results.rs-dark .rs-line { border-color: #3a414e; }
.sec-results.rs-dark .rs-line time, .sec-results.rs-dark .rs-line p { color: #b9bfca; }
@media (max-width: 900px) { .sec-results .rs-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); } }`,
};

// ───────── 후기 ─────────
function reviewCard(r, v) {
  const who = `<span class="rv-who">${esc(r.이름 ?? '학부모')}</span>`;
  const star = isBlank(r.별점) ? '' : `<span class="stars" aria-label="별점 ${esc(r.별점)}">${stars(r.별점)}</span>`;
  if (v === 3) return `<p class="rv rv3">${star} “${esc(r.글)}” ${who}</p>`;
  return `<article class="rv rv${v}">${star}<p>${esc(r.글)}</p><footer>${who}${tags(r.태그 ? [].concat(r.태그) : [])}</footer></article>`;
}
// 새 변형용 후기 조각: 글만 / 연한 타일 / 가운데 한 줄
const rvStar = (r) => (isBlank(r.별점) ? '' : `<span class="stars" aria-label="별점 ${esc(r.별점)}">${stars(r.별점)}</span>`);
const rvWho = (r) => `<span class="rv-who">${esc(r.이름 ?? '학부모')}</span>`;
const rvText = (r) => `<article class="rv rv-txt">${rvStar(r)}<p>${esc(r.글)}</p><footer>${rvWho(r)}</footer></article>`;
const rvTile = (r) => `<article class="rv rv-tile">${rvStar(r)}<p>${esc(r.글)}</p><footer>${rvWho(r)}</footer></article>`;
const rvCenter = (r) => `<p class="rv rv-center">${rvStar(r)} “${esc(r.글)}” ${rvWho(r)}</p>`;
export const 후기 = {
  type: '후기', kind: 'section', slug: 'reviews', label: '후기',
  inputs: {
    ...titleInputs('학부모·학생 후기'),
    항목: { label: '후기 목록 [{글, 별점, 이름(가림), 태그}] — 학원 동의 받은 내용만', type: 'list', default: '{학원.후기}' },
    카드: cardInput(['말풍선', '카드', '한 줄']),
  },
  emptyWhen: (p) => list(p.항목).length === 0, emptyReason: '후기가 하나도 없습니다 (학원.json의 "후기"가 비어 있음)',
  variants: [
    { id: 1, name: '카드 격자', html: (c) => c.wrap(`${head(c)}<div class="rv-grid">${list(c.props.항목).map((r) => reviewCard(r, cardVariant(c))).join('')}</div>`) },
    { id: 2, name: '슬라이드', html: (c) => c.wrap(`${head(c)}<div class="rv-slide">${list(c.props.항목).map((r) => reviewCard(r, cardVariant(c))).join('')}</div>`) },
    {
      id: 3, name: '한 줄 롤링',
      html: (c) => {
        const items = list(c.props.항목);
        const n = items.length;
        return c.wrap(`${head(c)}<div class="rv-roll"><style>${rollKeyframes('rvroll' + n, n)}</style><ul style="animation:rvroll${n} ${n * 4}s infinite">${items.map((r) => `<li>${isBlank(r.별점) ? '' : `<span class="stars">${stars(r.별점)}</span> `}“${esc(r.글)}” <span class="rv-who">${esc(r.이름 ?? '학부모')}</span></li>`).join('')}</ul></div>`);
      },
    },
    {
      id: 4, name: '5칸 격자 · 짧은 글', usage: 7, source: src(7),
      html: (c) => c.wrap(`${head(c)}<div class="rv-five">${list(c.props.항목).map((r) => rvText(r)).join('')}</div>`),
    },
    {
      id: 5, name: '5칸 격자 · 연한 타일', usage: 9, source: src(9),
      html: (c) => c.wrap(`${head(c)}<div class="rv-five">${list(c.props.항목).map((r) => rvTile(r)).join('')}</div>`),
    },
    {
      id: 6, name: '가운데 한 줄 · 어두운 바탕', usage: 3, source: src(3),
      html: (c) => c.wrap(`${head(c)}<div class="rv-center-list">${list(c.props.항목).map((r) => rvCenter(r)).join('')}</div>`, 'rv-dark'),
    },
    {
      id: 7, name: '한 줄 카드 목록', usage: 13, source: src(13),
      html: (c) => c.wrap(`${head(c)}<div class="rv-stack">${list(c.props.항목).map((r) => reviewCard(r, 2)).join('')}</div>`),
    },
    {
      id: 8, name: '한 줄 · 카드 없음 · 구분선', usage: 2, source: src(2),
      html: (c) => c.wrap(`${head(c)}<div class="rv-stack">${list(c.props.항목).map((r) => reviewCard(r, 3)).join('')}</div>`),
    },
    {
      id: 9, name: '한 줄 · 연한 바탕', usage: 2, source: src(2),
      html: (c) => c.wrap(`${head(c)}<div class="rv-stack">${list(c.props.항목).map((r) => rvText(r)).join('')}</div>`, 'rv-tint'),
    },
    {
      id: 10, name: '5칸 격자 · 그림자 카드', usage: 3, source: src(3),
      html: (c) => c.wrap(`${head(c)}<div class="rv-five">${list(c.props.항목).map((r) => reviewCard(r, 2)).join('')}</div>`),
    },
  ],
  css: `.stars { color: #f5a623; letter-spacing: 2px; }
.sec-reviews .rv-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 20px; }
.sec-reviews .rv-slide { display: flex; gap: 20px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 8px; }
.sec-reviews .rv-slide .rv { flex: 0 0 min(320px, 85%); scroll-snap-align: start; }
.sec-reviews .rv { margin: 0; }
.sec-reviews .rv1 { background: var(--brand-soft); border-radius: var(--radius); padding: 18px 20px; position: relative; }
.sec-reviews .rv1::after { content: ''; position: absolute; left: 28px; bottom: -10px; border: 10px solid transparent; border-top-color: var(--brand-soft); border-bottom: 0; }
.sec-reviews .rv2 { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 20px; }
.sec-reviews .rv p { margin: .4em 0; }
.sec-reviews .rv footer { color: var(--muted); font-size: .88rem; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.sec-reviews .rv3 { border-bottom: 1px solid var(--line); padding: 10px 0; margin: 0; }
.sec-reviews .rv-who { color: var(--muted); font-size: .88rem; }
.sec-reviews .rv-roll { height: 1.7em; overflow: hidden; background: var(--brand-soft); border-radius: var(--radius); padding: 10px 18px; box-sizing: content-box; }
.sec-reviews .rv-roll ul { list-style: none; margin: 0; padding: 0; }
.sec-reviews .rv-roll li { height: 1.7em; line-height: 1.7em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sec-reviews .rv-five { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 14px; }
.sec-reviews .rv-txt { border-top: 3px solid var(--brand); padding-top: 12px; font-size: .92rem; }
.sec-reviews .rv-tile { background: var(--brand-soft); border-radius: var(--radius); padding: 16px; font-size: .92rem; }
.sec-reviews .rv-center-list { display: grid; gap: 14px; }
.sec-reviews .rv-center { text-align: center; }
.sec-reviews.rv-dark { background: #1d222b; color: #f4f5f7; }
.sec-reviews.rv-dark h2, .sec-reviews.rv-dark h3 { color: #fff; }
.sec-reviews.rv-dark .rv-who { color: #b9bfca; }
.sec-reviews .rv-stack { display: grid; gap: 16px; }
.sec-reviews.rv-tint { background: var(--brand-soft); }
.sec-reviews.rv-tint .rv-stack { gap: 0; }
.sec-reviews.rv-tint .rv-txt { border-top: 0; border-bottom: 1px solid var(--line); padding: 14px 0; }
@media (max-width: 900px) { .sec-reviews .rv-five { grid-template-columns: repeat(2, minmax(0, 1fr)); } }`,
};

// ───────── 갤러리·시설 ─────────
// 새 변형용 사진 설명
const glCap = (p) => (isBlank(p.설명) ? '' : `<figcaption>${esc(p.설명)}</figcaption>`);
export const 갤러리 = {
  type: '갤러리', kind: 'section', slug: 'gallery', label: '갤러리·시설',
  inputs: { ...titleInputs('시설·수업 사진'), 항목: { label: '사진 목록 [그림 경로 또는 {그림, 설명}]', type: 'list', default: '{학원.사진}' } },
  emptyWhen: (p) => photos(p.항목).length === 0, emptyReason: '사진이 하나도 없습니다 (학원.json의 "사진"이 비어 있음)',
  variants: [
    { id: 1, name: '격자', html: (c) => c.wrap(`${head(c)}<div class="gl-grid">${photos(c.props.항목).map((p) => `<figure>${img(p)}${p.설명 ? `<figcaption>${esc(p.설명)}</figcaption>` : ''}</figure>`).join('')}</div>`) },
    { id: 2, name: '슬라이드', html: (c) => c.wrap(`${head(c)}<div class="gl-slide">${photos(c.props.항목).map((p) => `<figure>${img(p)}${p.설명 ? `<figcaption>${esc(p.설명)}</figcaption>` : ''}</figure>`).join('')}</div>`) },
    {
      id: 3, name: '큰 사진 하나+작은 사진',
      html: (c) => {
        const [first, ...rest] = photos(c.props.항목);
        return c.wrap(`${head(c)}<div class="gl-big"><figure class="big">${img(first)}${first.설명 ? `<figcaption>${esc(first.설명)}</figcaption>` : ''}</figure>${rest.length ? `<div class="gl-small">${rest.slice(0, 4).map((p) => `<figure>${img(p)}</figure>`).join('')}</div>` : ''}</div>`);
      },
    },
    {
      id: 4, name: '5칸 격자 · 작은 사진', usage: 6, source: src(6),
      html: (c) => c.wrap(`${head(c)}<div class="gl-five">${photos(c.props.항목).map((p) => `<figure>${img(p)}${glCap(p)}</figure>`).join('')}</div>`),
    },
    {
      id: 5, name: '3칸 격자 · 설명 겹침', usage: 5, source: src(5),
      html: (c) => c.wrap(`${head(c)}<div class="gl-three">${photos(c.props.항목).map((p) => `<figure class="ov">${img(p)}${glCap(p)}</figure>`).join('')}</div>`),
    },
    {
      id: 6, name: '한 줄 · 사진 옆 설명', usage: 3, source: src(3),
      html: (c) => c.wrap(`${head(c)}<div class="gl-rows">${photos(c.props.항목).map((p) => `<figure class="gl-row">${img(p)}${glCap(p)}</figure>`).join('')}</div>`),
    },
    {
      id: 7, name: '한 줄 · 큰 사진', usage: 7, source: src(7),
      html: (c) => c.wrap(`${head(c)}<div class="gl-stack">${photos(c.props.항목).map((p) => `<figure>${img(p)}${glCap(p)}</figure>`).join('')}</div>`),
    },
    {
      id: 8, name: '5칸 격자 · 세로 사진', usage: 8, source: src(8),
      html: (c) => c.wrap(`${head(c)}<div class="gl-five tall">${photos(c.props.항목).map((p) => `<figure>${img(p)}${glCap(p)}</figure>`).join('')}</div>`),
    },
    paramVariant({
      id: 9, name: '4칸 카드', usage: 2, source: src(2),
      params: { cols: 4, card: 'card' },
      body: (c) => `${head(c)}<div class="gl-grid">${photos(c.props.항목).map((p) => `<figure class="gl-card">${img(p)}${glCap(p)}</figure>`).join('')}</div>`,
    }),
    paramVariant({
      id: 10, name: '4칸 · 가운데 설명', usage: 2, source: src(2),
      params: { cols: 4, photo: 'top', align: 'center' },
      body: (c) => `${head(c)}<div class="gl-grid">${photos(c.props.항목).map((p) => `<figure>${img(p)}${glCap(p)}</figure>`).join('')}</div>`,
    }),
    paramVariant({
      id: 11, name: '3칸 · 연한 바탕', usage: 2, source: src(2),
      params: { cols: 3, bg: 'tint' },
      body: (c) => `${head(c)}<div class="gl-grid">${photos(c.props.항목).map((p) => `<figure>${img(p)}${glCap(p)}</figure>`).join('')}</div>`,
    }),
  ],
  css: `.sec-gallery figure { margin: 0; position: relative; }
.sec-gallery img { width: 100%; aspect-ratio: 4/3; object-fit: cover; border-radius: var(--radius); background: var(--brand-soft); }
.sec-gallery figcaption { color: var(--muted); font-size: .88rem; margin-top: 6px; }
.sec-gallery .gl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
.sec-gallery .gl-slide { display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; }
.sec-gallery .gl-slide figure { flex: 0 0 min(420px, 85%); scroll-snap-align: start; }
.sec-gallery .gl-big { display: grid; grid-template-columns: 2fr 1fr; gap: 16px; }
.sec-gallery .gl-big .big img { aspect-ratio: 16/10; height: 100%; }
.sec-gallery .gl-small { display: grid; gap: 16px; align-content: start; }
@media (max-width: 700px) { .sec-gallery .gl-big { grid-template-columns: 1fr; } .sec-gallery .gl-small { grid-template-columns: 1fr 1fr; } }
.sec-gallery .gl-five { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; }
.sec-gallery .gl-five img { aspect-ratio: 1 / 1; }
.sec-gallery .gl-five.tall img { aspect-ratio: 3 / 4; }
.sec-gallery .gl-five figcaption { font-size: .8rem; }
.sec-gallery .gl-three { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.sec-gallery .gl-three figure.ov { overflow: hidden; border-radius: var(--radius); }
.sec-gallery .gl-three figure.ov img { border-radius: 0; }
.sec-gallery .gl-three figure.ov figcaption { position: absolute; left: 0; right: 0; bottom: 0; margin: 0; padding: 26px 14px 12px; color: #fff; background: linear-gradient(transparent, rgba(0, 0, 0, .7)); }
.sec-gallery .gl-rows { display: grid; gap: 22px; }
.sec-gallery .gl-row { display: grid; grid-template-columns: 40% minmax(0, 1fr); gap: 22px; align-items: center; }
.sec-gallery .gl-row figcaption { margin: 0; font-size: 1rem; color: var(--text); }
.sec-gallery .gl-stack { display: grid; gap: 26px; }
.sec-gallery .gl-stack img { aspect-ratio: 16 / 9; }
.sec-gallery .gl-card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 10px; }
.sec-gallery .gl-card img { border-radius: calc(var(--radius) - 2px); }
@media (max-width: 900px) { .sec-gallery .gl-five { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 600px) { .sec-gallery .gl-three, .sec-gallery .gl-five { grid-template-columns: repeat(2, minmax(0, 1fr)); } .sec-gallery .gl-row { grid-template-columns: 1fr; } }`,
};

// ───────── 지도·오시는길 ─────────
const mapBox = (c) => (isBlank(c.props.지도그림)
  ? `<a class="mp-box" href="${esc(safeUrl(c.props.지도링크))}" rel="noopener"><span>📍 ${esc(c.academy.주소)}</span><em>지도 열기 ›</em></a>`
  : `<a class="mp-box" href="${esc(safeUrl(c.props.지도링크))}" rel="noopener">${img({ 그림: c.props.지도그림, 설명: '약도' })}</a>`);
const mapText = (c) => `<div class="mp-text"><div>${c.atom('주소', 2, {})}</div>${isBlank(c.academy.운영시간) ? '' : `<div class="hours">🕒 ${esc(c.academy.운영시간)}</div>`}${isBlank(c.academy.전화) ? '' : `<div>${c.atom('전화', 1, {})}</div>`}${isBlank(c.props.교통) ? '' : `<div class="mp-way">${c.atom('본문', 3, { 글: c.props.교통 })}</div>`}<a class="a-btn line" href="${esc(safeUrl(c.props.지도링크))}" rel="noopener">길찾기</a></div>`;
// 새 변형용 안내 항목: 비어 있는 값은 뺀다
const mapFacts = (c) => [['주소', c.academy.주소], ['전화', c.academy.전화], ['운영시간', c.academy.운영시간], ['교통', c.props.교통]].filter(([, v]) => !isBlank(v));
const mapCells = (c) => mapFacts(c).map(([k, v]) => `<div class="mp-cell"><b>${k}</b><span>${esc(v)}</span></div>`).join('');
const mapRows = (c) => `<dl class="mp-rows">${mapFacts(c).map(([k, v]) => `<div class="mp-row"><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}<div class="mp-row"><dt>길찾기</dt><dd><a href="${esc(safeUrl(c.props.지도링크))}" rel="noopener">지도에서 보기 ›</a></dd></div></dl>`;
export const 지도 = {
  type: '지도', kind: 'section', slug: 'map', label: '지도·오시는길',
  inputs: {
    ...titleInputs('오시는 길'),
    지도링크: { label: '지도 서비스 링크 (비우면 주소로 네이버 지도 검색)', type: 'link', default: '' },
    지도그림: { label: '약도 그림(선택)', type: 'image' },
    교통: { label: '교통 안내 글', type: 'longtext' },
  },
  variants: [
    { id: 1, name: '지도 크게', html: (c) => c.wrap(`${head(c)}<div class="mp-big">${mapBox(c)}</div>${mapText(c)}`) },
    { id: 2, name: '지도+글 두 칸', html: (c) => c.wrap(`${head(c)}<div class="mp-two">${mapBox(c)}${mapText(c)}</div>`) },
    { id: 3, name: '글만', html: (c) => c.wrap(`${head(c)}${mapText(c)}`) },
    {
      id: 4, name: '지도 크게 + 안내 칸', usage: 58, source: src(58),
      html: (c) => c.wrap(`${head(c)}<div class="mp-big">${mapBox(c)}</div><div class="mp-cells">${mapCells(c)}</div>`),
    },
    {
      id: 5, name: '글 카드 한 줄', usage: 44, source: src(44),
      html: (c) => c.wrap(`${head(c)}<div class="mp-card">${mapText(c)}</div>`),
    },
    paramVariant({
      id: 6, name: '3칸 안내 칸', usage: 6, source: src(6),
      params: { cols: 3, align: 'left' },
      body: (c) => `${head(c)}<div class="mp-grid">${mapCells(c)}</div>`,
    }),
    {
      id: 7, name: '지도 배경 + 글 얹기', usage: 5, source: src(5),
      html: (c) => c.wrap(`${head(c)}<div class="mp-hero">${isBlank(c.props.지도그림) ? '' : img({ 그림: c.props.지도그림, 설명: '약도' }, 'mp-bgimg')}<div class="mp-over">${mapText(c)}</div></div>`),
    },
    {
      id: 8, name: '가운데 정렬 · 작은 지도', usage: 4, source: src(4),
      html: (c) => c.wrap(`${head(c)}<div class="mp-center"><div class="mp-small">${mapBox(c)}</div>${mapText(c)}</div>`),
    },
    paramVariant({
      id: 9, name: '연한 바탕 글', usage: 2, source: src(2),
      params: { bg: 'tint' },
      body: (c) => `${head(c)}${mapText(c)}`,
    }),
    {
      id: 10, name: '지도 옆 · 안내 2×2', usage: 5, source: src(5),
      html: (c) => c.wrap(`${head(c)}<div class="mp-side"><div>${mapBox(c)}</div><div class="mp-cells mp-2x2">${mapCells(c)}</div></div>`),
    },
    {
      id: 11, name: '줄마다 구분선 표', usage: 5, source: src(5),
      html: (c) => c.wrap(`${head(c)}${mapRows(c)}`),
    },
  ],
  prepare: (props, academy) => (isBlank(props.지도링크) ? { ...props, 지도링크: mapLink(academy.주소) } : props),
  css: `.sec-map .mp-box { display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 8px; min-height: 260px; background: var(--brand-soft); border-radius: var(--radius); text-decoration: none; overflow: hidden; }
.sec-map .mp-box img { width: 100%; height: 100%; object-fit: cover; }
.sec-map .mp-box em { color: var(--brand); font-style: normal; font-weight: 700; }
.sec-map .mp-big .mp-box { min-height: 380px; margin-bottom: 20px; }
.sec-map .mp-two { display: grid; grid-template-columns: 1.2fr 1fr; gap: 28px; align-items: start; }
.sec-map .mp-text { display: grid; gap: 10px; justify-items: start; }
.sec-map .mp-way { width: 100%; }
@media (max-width: 700px) { .sec-map .mp-two { grid-template-columns: 1fr; } }
.sec-map .mp-cells { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-top: 18px; }
.sec-map .mp-cell { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 12px 14px; }
.sec-map .mp-cell b { display: block; color: var(--brand); font-size: .85rem; }
.sec-map .mp-cell span { font-size: .95rem; }
.sec-map .mp-grid { display: grid; gap: 14px; }
.sec-map .mp-2x2 { grid-template-columns: repeat(2, minmax(0, 1fr)); margin-top: 0; }
.sec-map .mp-card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 20px 24px; }
.sec-map .mp-hero { position: relative; min-height: 420px; display: flex; align-items: flex-end; border-radius: var(--radius); overflow: hidden; background: var(--brand-soft); }
.sec-map .mp-bgimg { position: absolute; inset: 0; width: 100%; height: 100%; aspect-ratio: auto; border-radius: 0; object-fit: cover; }
.sec-map .mp-over { position: relative; margin: 24px; padding: 20px 22px; max-width: 520px; background: rgba(255, 255, 255, .95); border-radius: var(--radius); }
.sec-map .mp-center { text-align: center; }
.sec-map .mp-center .mp-text { justify-items: center; }
.sec-map .mp-small { max-width: 560px; margin: 0 auto 20px; }
.sec-map .mp-side { display: grid; grid-template-columns: 1.1fr 1fr; gap: 22px; align-items: start; }
.sec-map .mp-rows { margin: 0; }
.sec-map .mp-row { display: grid; grid-template-columns: 110px minmax(0, 1fr); gap: 14px; padding: 12px 0; border-bottom: 1px solid var(--line); }
.sec-map .mp-row dt { color: var(--muted); font-weight: 600; }
.sec-map .mp-row dd { margin: 0; }
@media (max-width: 700px) { .sec-map .mp-side { grid-template-columns: 1fr; } .sec-map .mp-hero { min-height: 320px; } }`,
};

export const TRUST = [강사소개, 합격실적, 후기, 갤러리, 지도];
