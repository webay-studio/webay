// T-104 모양 늘리기 묶음 (g-news). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md.
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// T-112 (모양 늘리기 G: 공지소식·자료실·팝업·안내문)
//   공지소식 11~26 · 자료실 12~13 · 팝업 11~12 · 새 블록 안내문(notice-doc) 1~3
// 근거: analysis2/variants_r0.12.json kinds['공지소식'·'자료실'·'팝업'·'안내문·규정'].
//   공지소식 반복 군집 22개 중 건너뜀: 11번째(사진 격자 = 갤러리 몫) · 13·15·18번째(팝업 창 = 팝업 몫)
//   · 19번째(유튜브 = 영상 몫) · 20번째(공지 + 고객센터 = 25번과 같은 모양이라 합침).
// 배치·비율·여백만 참고했다. 색·글꼴·모서리는 CSS 변수만 쓴다. 빈 값이면 그 조각은 그리지 않는다.
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { list, str, photos, img, pinFirst } from '../parts.js';
import { 공지소식 } from '../sections.js';

const addInputs = (def, more) => { for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(공지소식, {
  전체링크: { label: '제목 옆 "더보기" 이동할 곳 (모양 13·15·17·19·21·22, 비면 버튼 없음)', type: 'link' },
  사진제목: { label: '오른쪽 사진 칸 제목 (모양 26)', type: 'text', default: '학원 둘러보기' },
});

// ── 공용 조각 ──────────────────────────────────────────────
const brs = (s) => esc(s).replace(/\r?\n/g, '<br>');
const ext = (href) => (/^https?:/i.test(str(href)) ? ' rel="noopener"' : '');
/** 링크가 있으면 <a>, 없으면 <div> 로 감싼다 (cls 는 둘 다에 붙는다) */
const box = (href, inner, cls = '') => (isBlank(href)
  ? `<div class="${cls}">${inner}</div>`
  : `<a class="${cls}" href="${esc(safeUrl(href))}"${ext(href)}>${inner}</a>`);
const toItem = (n) => (typeof n === 'string' ? { 제목: n } : n ?? {});
const tag = (n) => (n.고정 ? '<span class="gn-pin">공지</span>' : '');
const date = (n) => (isBlank(n.날짜) ? '' : `<time>${esc(n.날짜)}</time>`);
const body = (n, cls = 'gn-text') => (isBlank(n.글) ? '' : `<p class="${cls}">${brs(n.글)}</p>`);
/** 제목 앞 [분류] 를 떼어 낸 제목 */
const BRACKET = /^\s*\[([^\]]{1,12})\]\s*/;
const plain = (n) => str(n.제목).replace(BRACKET, '');
const title = (n) => esc(plain(n));
/** 분류: 항목의 분류 → 제목 앞 [분류] → 고정이면 '중요 공지', 아니면 '새 소식' */
const catOf = (n) => str(n.분류).trim() || BRACKET.exec(str(n.제목))?.[1] || (n.고정 ? '중요 공지' : '새 소식');
const catTag = (n) => `<span class="gn-cat">${esc(catOf(n))}</span>`;

/** 공지 목록: 고정 먼저, 개수(기본 5)만큼, 제목 없는 것은 뺀다 */
const notes = (c, max = 99) => pinFirst(list(c.props.항목).map(toItem).filter((n) => !isBlank(str(n.제목).trim())))
  .slice(0, Math.min(Number(c.props.개수) || 5, max));
/** 분류별로 묶기 (나온 차례대로) */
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
const fig = (c, n, i, cls = 'gn-fig') => { const p = photoOf(c, n, i); return p ? `<div class="${cls}">${img(p)}</div>` : ''; };
const head = (c) => `<div class="sec-head">${c.atom('제목', 2, { 글: c.props.제목 })}</div>`;
const more = (c, label = '더보기') => (isBlank(c.props.전체링크) ? '' : `<a class="gn-more" href="${esc(safeUrl(c.props.전체링크))}"${ext(c.props.전체링크)}>${label}<span aria-hidden="true"> ›</span></a>`);
/** 제목 왼쪽 + 더보기 오른쪽 한 줄 */
const topRow = (c) => `<div class="gn-top">${c.atom('제목', 2, { 글: c.props.제목 })}${more(c)}</div>`;
const row = (n) => `<li${n.고정 ? ' class="pin"' : ''}>${box(n.링크, `${tag(n)}<span class="gn-t">${title(n)}</span>${date(n)}`, 'gn-row')}</li>`;
const rows = (items, cls = 'gn-rows') => (items.length ? `<ul class="${cls}">${items.map(row).join('')}</ul>` : '');
/** 같은 화면에 탭이 둘 있어도 겹치지 않게, 내용으로 만든 짧은 이름 */
const hashId = (s) => { let h = 0; for (const ch of s) h = (h * 31 + ch.codePointAt(0)) >>> 0; return h.toString(36); };

// ═════════════════════════════════════════════════════════
// 공지소식 11~26
// ═════════════════════════════════════════════════════════
const noticeShapes = [
  {
    id: 11, name: '큰 소식 + 옆 목록', 묶음: '좌우 나눔', usage: 27, source: 'shots/1c31197abb27/p0_s08.jpg',
    html: (c) => {
      const [first, ...rest] = notes(c);
      if (!first) return c.wrap(head(c));
      const lead = box(first.링크, `${fig(c, first, 0)}<div class="gn-lead-txt">${tag(first)}${date(first)}<h3>${title(first)}</h3>${body(first)}</div>`, 'gn-lead');
      return c.wrap(`${head(c)}<div class="gn-split${rest.length ? '' : ' gn-one'}">${lead}${rows(rest)}</div>`);
    },
  },
  {
    id: 12, name: '첫 글 펼침 + 다음 글', 묶음: '목록형', usage: 8, source: 'shots/13bf0bb30f8b/p2_s01.jpg',
    html: (c) => {
      const [first, ...rest] = notes(c, 4);
      if (!first) return c.wrap(head(c));
      const art = `<article class="gn-doc"><header>${tag(first)}<h3>${title(first)}</h3>${date(first)}</header>${body(first, 'gn-doc-body')}</article>`;
      const nav = rest.length ? `<ul class="gn-nav">${rest.map((n) => `<li>${box(n.링크, `<b>다음 소식</b><span class="gn-t">${title(n)}</span>${date(n)}`, 'gn-row')}</li>`).join('')}</ul>` : '';
      return c.wrap(`${head(c)}${art}${nav}`);
    },
  },
  {
    id: 13, name: '왼쪽 안내 + 사진 배너', 묶음: '사진 강조', usage: 5, source: 'shots2/c583225c5ad8/pg282_n09.jpg',
    html: (c) => {
      const items = notes(c, 3);
      const side = `<div class="gn-intro">${c.atom('제목', 2, { 글: c.props.제목 })}${items.length ? `<p class="gn-count">새 소식 <b>${items.length}</b>건</p>` : ''}${more(c, '전체 보기')}</div>`;
      const tiles = items.map((n, i) => {
        const p = photoOf(c, n, i);
        return box(n.링크, `${p ? img(p) : ''}<div class="gn-cap">${catTag(n)}<strong>${title(n)}</strong>${date(n)}</div>`, `gn-banner${p ? '' : ' gn-nophoto'}`);
      }).join('');
      return c.wrap(`<div class="gn-intro-row">${side}${tiles ? `<div class="gn-banners" style="--gn-n:${items.length}">${tiles}</div>` : ''}</div>`);
    },
  },
  {
    id: 14, name: '가운데 큰 한 줄', 묶음: '가운데 정렬', usage: 5, source: 'shots/f6c7d5387d48/p0_s10.jpg',
    html: (c) => {
      const [first, ...rest] = notes(c);
      const label = isBlank(c.props.제목) ? '' : `<p class="gn-label">${esc(c.props.제목)}</p>`;
      if (!first) return c.wrap(label);
      const big = box(first.링크, `<span class="gn-mark">${title(first)}</span>`, 'gn-big');
      const sub = [date(first), isBlank(first.글) ? '' : `<span>${esc(first.글)}</span>`].filter(Boolean).join('');
      const others = rest.length ? `<ul class="gn-dots">${rest.map((n) => `<li>${box(n.링크, title(n), 'gn-dot')}</li>`).join('')}</ul>` : '';
      return c.wrap(`${label}${big}${sub ? `<p class="gn-sub">${sub}</p>` : ''}${others}`);
    },
  },
  {
    id: 15, name: '테두리 상자 + 더보기', 묶음: '상자형', usage: 5, source: 'shots/9f0334180f9e/p0_s02.jpg',
    html: (c) => {
      const gs = groups(notes(c), 3);
      const plus = isBlank(c.props.전체링크) ? '' : `<a class="gn-plus" href="${esc(safeUrl(c.props.전체링크))}"${ext(c.props.전체링크)} aria-label="더보기">+</a>`;
      const boxes = gs.map(([k, arr]) => `<div class="gn-box"><div class="gn-box-h"><strong>${esc(k)}</strong>${plus}</div><ul class="gn-bul">${arr.map((n) => `<li>${box(n.링크, `<span class="gn-t">${title(n)}</span>${date(n)}`, 'gn-row')}</li>`).join('')}</ul></div>`).join('');
      return c.wrap(`${head(c)}<div class="gn-boxes">${boxes}</div>`);
    },
  },
  {
    id: 16, name: '옆으로 넘기는 카드', 묶음: '카드 격자', usage: 5, source: 'shots/1248babcfcd3/p0_s16.jpg',
    html: (c) => {
      const cards = notes(c).map((n) => `<li>${box(n.링크, `${catTag(n)}<h3>${title(n)}</h3>${body(n)}${date(n)}`, 'gn-slide')}</li>`).join('');
      return c.wrap(`${head(c)}<ul class="gn-track" tabindex="0" aria-label="소식 넘겨 보기">${cards}</ul>`);
    },
  },
  {
    id: 17, name: '색 라벨 + 목록 줄', 묶음: '좌우 나눔', usage: 5, source: 'shots/f6c7d5387d48/p0_s12.jpg',
    html: (c) => {
      const gs = groups(notes(c), 4);
      const lines = gs.map(([k, arr]) => `<div class="gn-band">${box(c.props.전체링크, `<strong>${esc(k)}</strong><span aria-hidden="true">+</span>`, 'gn-chip')}${rows(arr.slice(0, 3))}</div>`).join('');
      return c.wrap(`${head(c)}<div class="gn-bands">${lines}</div>`);
    },
  },
  {
    id: 18, name: '번호 표 게시판', 묶음: '목록형', usage: 4, source: 'shots/b075428749e6/p2_s01.jpg',
    html: (c) => {
      const items = notes(c);
      let no = items.filter((n) => !n.고정).length;
      const trs = items.map((n) => {
        const num = n.고정 ? '<span class="gn-pin">공지</span>' : String(no--);
        const t = isBlank(n.링크) ? title(n) : `<a href="${esc(safeUrl(n.링크))}"${ext(n.링크)}>${title(n)}</a>`;
        return `<tr${n.고정 ? ' class="pin"' : ''}><td class="gn-no">${num}</td><td class="gn-tt">${t}</td><td class="gn-dt">${esc(n.날짜 ?? '')}</td></tr>`;
      }).join('');
      return c.wrap(`${head(c)}<table class="gn-table"><thead><tr><th class="gn-no" scope="col">번호</th><th scope="col">제목</th><th class="gn-dt" scope="col">날짜</th></tr></thead><tbody>${trs}</tbody></table>`);
    },
  },
  {
    id: 19, name: '가운데 제목 + 글 카드', 묶음: '카드 격자', usage: 4, source: 'shots/2785522d51fc/p0_s03.jpg',
    html: (c) => {
      const cards = notes(c).map((n) => `<li>${box(n.링크, `<h3>${title(n)}</h3>${body(n)}${date(n)}`, 'gn-paper')}</li>`).join('');
      return c.wrap(`${head(c)}${more(c) ? `<div class="gn-pill-row">${more(c)}</div>` : ''}<ul class="gn-papers">${cards}</ul>`);
    },
  },
  {
    id: 20, name: '분류 탭 목록', 묶음: '목록형', usage: 4, source: 'shots/65fcd007445c/p0_s02.jpg',
    html: (c) => {
      const gs = groups(notes(c), 4);
      if (!gs.length) return c.wrap(head(c));
      const id = `gn20-${hashId(gs.map(([k, a]) => k + a.length).join('|'))}`;
      const radios = gs.map((_, i) => `<input type="radio" name="${id}" id="${id}-${i}" class="gn-r"${i === 0 ? ' checked' : ''}>`).join('');
      const labels = gs.map(([k], i) => `<label for="${id}-${i}">${esc(k)}</label>`).join('');
      const panels = gs.map(([, arr]) => `<div class="gn-panel">${rows(arr)}</div>`).join('');
      return c.wrap(`${head(c)}<div class="gn-tabs">${radios}<div class="gn-tablist">${labels}</div><div class="gn-panels">${panels}</div></div>`);
    },
  },
  {
    id: 21, name: '제목 옆 더보기 + 사진 3장', 묶음: '사진 강조', usage: 3, source: 'shots/0cde1d3a465f/p0_s05.jpg',
    html: (c) => {
      const cards = notes(c, 3).map((n, i) => `<li>${box(n.링크, `${fig(c, n, i)}<h3>${title(n)}</h3>${date(n)}`, 'gn-news')}</li>`).join('');
      return c.wrap(`${topRow(c)}<ul class="gn-three">${cards}</ul>`);
    },
  },
  {
    id: 22, name: '이벤트 배너 4칸', 묶음: '사진 강조', usage: 3, source: 'shots/6ceb270123c9/p0_s16.jpg',
    html: (c) => {
      const tiles = notes(c, 4).map((n, i) => {
        const p = photoOf(c, n, i);
        return `<li>${box(n.링크, `${p ? img(p) : ''}<div class="gn-cap">${catTag(n)}<strong>${title(n)}</strong></div>`, `gn-banner${p ? '' : ' gn-nophoto'}`)}</li>`;
      }).join('');
      return c.wrap(`${topRow(c)}<ul class="gn-four">${tiles}</ul>`);
    },
  },
  {
    id: 23, name: '분류 배지 + 4칸 카드', 묶음: '카드 격자', usage: 3, source: 'shots/c096ea139edc/p2_s02.jpg',
    html: (c) => {
      const cards = notes(c, 4).map((n) => `<li><article class="gn-step">${catTag(n)}<h3>${title(n)}</h3>${body(n)}${isBlank(n.링크) ? date(n) : `<a class="gn-go" href="${esc(safeUrl(n.링크))}"${ext(n.링크)}>자세히 보기 →</a>`}</article></li>`).join('');
      return c.wrap(`${head(c)}<ul class="gn-steps">${cards}</ul>`, isBlank(c.props.바탕) ? 'gn-tint' : '');
    },
  },
  {
    id: 24, name: '가운데 큰 사진 셋', 묶음: '사진 강조', usage: 2, source: 'shots/69a3c36b30b2/p0_s07.jpg',
    html: (c) => {
      const items = notes(c, 3);
      // 고정(첫) 소식을 가운데에 둔다: [둘째, 첫째, 셋째]
      const order = items.length >= 2 ? [items[1], items[0], ...items.slice(2)] : items;
      const cards = order.map((n) => {
        const i = items.indexOf(n);
        const p = photoOf(c, n, i);
        return `<li class="${n === items[0] ? 'gn-mid' : ''}">${box(n.링크, `${p ? `<div class="gn-fig">${img(p)}</div>` : `<div class="gn-fig gn-fig-txt">${catTag(n)}</div>`}<h3>${title(n)}</h3>${date(n)}`, 'gn-show')}</li>`;
      }).join('');
      return c.wrap(`${head(c)}<ul class="gn-stage gn-n${order.length}">${cards}</ul>`);
    },
  },
  {
    id: 25, name: '공지 + 상담 전화 칸', 묶음: '좌우 나눔', usage: 4, source: 'shots/13bf0bb30f8b/p0_s06.jpg',
    html: (c) => {
      const a = c.academy;
      const call = isBlank(a.전화) && isBlank(a.운영시간) && isBlank(a.카카오채널) ? '' : `<div class="gn-desk"><p class="gn-desk-h">상담 안내</p>${isBlank(a.전화) ? '' : `<a class="gn-tel" href="${esc(telHref(a.전화))}">${esc(a.전화)}</a>`}${isBlank(a.운영시간) ? '' : `<p class="gn-hours">${esc(a.운영시간)}</p>`}${isBlank(a.카카오채널) ? '' : `<a class="a-btn line gn-kakao" href="${esc(safeUrl(a.카카오채널))}" rel="noopener">카카오톡 상담</a>`}</div>`;
      return c.wrap(`<div class="gn-split${call ? '' : ' gn-one'}"><div>${topRow(c)}${rows(notes(c))}</div>${call}</div>`);
    },
  },
  {
    id: 26, name: '목록 + 사진 둘러보기', 묶음: '좌우 나눔', usage: 2, source: 'shots/e98ef5902445/p0_s06.jpg',
    html: (c) => {
      const ps = photos(c.academy.사진).slice(0, 2);
      const tour = ps.length ? `<div class="gn-tour">${isBlank(c.props.사진제목) ? '' : `<p class="gn-tour-h">${esc(c.props.사진제목)}</p>`}<ul class="gn-tour-ps">${ps.map((p) => `<li>${img(p)}${isBlank(p.설명) ? '' : `<span>${esc(p.설명)}</span>`}</li>`).join('')}</ul></div>` : '';
      return c.wrap(`<div class="gn-split gn-split-even${tour ? '' : ' gn-one'}"><div>${head(c)}${rows(notes(c))}</div>${tour}</div>`);
    },
  },
];

const NOTICE_CSS = `
.sec-notice .gn-row { display: flex; align-items: baseline; gap: 12px; color: inherit; text-decoration: none; min-width: 0; }
.sec-notice a.gn-row:hover .gn-t, .sec-notice a.gn-news:hover h3, .sec-notice a.gn-paper:hover h3 { color: var(--brand-text); }
.sec-notice .gn-t { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-notice .gn-pin { flex: none; display: inline-block; background: var(--brand); color: var(--brand-contrast); font-size: .72rem; font-weight: 700; padding: 2px 8px; border-radius: 99px; }
.sec-notice .gn-cat { display: inline-block; align-self: flex-start; background: var(--brand-soft); color: var(--brand-text); font-size: .75rem; font-weight: 700; padding: 3px 10px; border-radius: 99px; }
.sec-notice .gn-text { margin: .3em 0 0; color: var(--muted); font-size: .94rem; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.sec-notice .gn-rows { list-style: none; margin: 0; padding: 0; border-top: 2px solid var(--text); }
.sec-notice .gn-rows li { border-bottom: 1px solid var(--line); }
.sec-notice .gn-rows .gn-row { padding: 14px 4px; }
.sec-notice .gn-more { flex: none; font-size: .92rem; font-weight: 600; color: var(--muted); text-decoration: none; white-space: nowrap; }
.sec-notice .gn-more:hover { color: var(--brand-text); }
.sec-notice .gn-top { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 1.6rem; }
.sec-notice .gn-top > :first-child { margin: 0; min-width: 0; }
.sec-notice .gn-fig { aspect-ratio: 16 / 10; border-radius: var(--radius); overflow: hidden; background: var(--brand-soft); }
.sec-notice .gn-fig img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sec-notice .gn-split { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: clamp(24px, 4vw, 56px); align-items: start; }
.sec-notice .gn-split-even { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.sec-notice .gn-split.gn-one { grid-template-columns: minmax(0, 1fr); }
@media (max-width: 720px) { .sec-notice .gn-split, .sec-notice .gn-split-even { grid-template-columns: minmax(0, 1fr); } .sec-notice .gn-top { flex-wrap: wrap; align-items: baseline; } }

/* 11 큰 소식 + 옆 목록 */
.sec-notice.v11 .gn-lead { display: grid; gap: 16px; color: inherit; text-decoration: none; }
.sec-notice.v11 .gn-lead-txt { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }
.sec-notice.v11 .gn-lead h3 { flex-basis: 100%; margin: .1em 0 0; font-size: var(--h-card); line-height: var(--h-leading); }
.sec-notice.v11 .gn-lead .gn-text { flex-basis: 100%; }
.sec-notice.v11 .gn-rows { border-top-width: 1px; }

/* 12 첫 글 펼침 + 다음 글 */
.sec-notice.v12 .gn-doc { border-top: 2px solid var(--text); }
.sec-notice.v12 .gn-doc header { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; padding: 18px 8px; border-bottom: 1px solid var(--line); background: var(--bg-alt); }
.sec-notice.v12 .gn-doc h3 { flex: 1; min-width: 0; margin: 0; font-size: var(--h-card); }
.sec-notice.v12 .gn-doc time { color: var(--muted); font-size: .88rem; }
.sec-notice.v12 .gn-doc-body { margin: 0; padding: 28px 8px 32px; line-height: var(--leading); border-bottom: 1px solid var(--line); }
.sec-notice.v12 .gn-nav { list-style: none; margin: 0; padding: 0; border-bottom: 1px solid var(--text); }
.sec-notice.v12 .gn-nav li + li { border-top: 1px solid var(--line); }
.sec-notice.v12 .gn-nav .gn-row { padding: 12px 8px; font-size: .94rem; }
.sec-notice.v12 .gn-nav b { flex: none; width: 6em; color: var(--muted); font-weight: 600; font-size: .86rem; }
.sec-notice.v12 .gn-nav time { color: var(--muted); font-size: .86rem; }

/* 13 왼쪽 안내 + 사진 배너 */
.sec-notice.v13 .gn-intro-row { display: grid; grid-template-columns: minmax(180px, 1fr) minmax(0, 3fr); gap: 20px; align-items: stretch; }
.sec-notice.v13 .gn-intro { background: var(--brand-soft); border-radius: var(--radius); padding: 28px 24px; display: flex; flex-direction: column; gap: 12px; }
.sec-notice.v13 .gn-intro > :first-child { margin: 0; }
.sec-notice.v13 .gn-count { margin: 0; color: var(--muted); }
.sec-notice.v13 .gn-count b { color: var(--brand-text); font-size: 1.4em; }
.sec-notice.v13 .gn-intro .gn-more { margin-top: auto; }
.sec-notice.v13 .gn-banners { display: grid; grid-template-columns: repeat(var(--gn-n), minmax(0, 1fr)); gap: 14px; }
.sec-notice .gn-banner { position: relative; display: block; overflow: hidden; border-radius: var(--radius); aspect-ratio: 4 / 5; background: var(--brand); color: var(--brand-contrast); text-decoration: none; }
.sec-notice .gn-banner img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.sec-notice .gn-banner .gn-cap { position: absolute; left: 0; right: 0; bottom: 0; display: flex; flex-direction: column; gap: 6px; padding: 40px 18px 18px; background: linear-gradient(transparent, rgba(0,0,0,.72)); color: var(--dark-text); }
.sec-notice .gn-banner.gn-nophoto .gn-cap { top: 0; justify-content: flex-end; background: none; color: inherit; }
.sec-notice .gn-banner strong { font-size: 1.08rem; line-height: 1.35; }
.sec-notice .gn-banner time { font-size: .82rem; opacity: .85; color: inherit; }
@media (max-width: 720px) {
  .sec-notice.v13 .gn-intro-row { grid-template-columns: minmax(0, 1fr); }
  .sec-notice.v13 .gn-banners { grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: 72%; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 6px; }
  .sec-notice.v13 .gn-banner { scroll-snap-align: start; }
}

/* 14 가운데 큰 한 줄 */
.sec-notice.v14 .sec-inner { text-align: center; }
.sec-notice.v14 .gn-label { margin: 0 0 18px; color: var(--brand-text); font-weight: 700; font-size: .95rem; letter-spacing: var(--label-tracking); }
.sec-notice.v14 .gn-big { display: inline-block; max-width: 900px; color: var(--text); text-decoration: none; font-family: var(--font-head); font-weight: var(--h-weight); font-size: var(--h-sec); line-height: 1.5; }
.sec-notice.v14 .gn-mark { background: linear-gradient(transparent 62%, var(--brand-soft) 62%); padding: 0 .15em; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
.sec-notice.v14 .gn-sub { margin: 16px 0 0; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 14px; }
.sec-notice.v14 .gn-dots { list-style: none; margin: 28px auto 0; padding: 18px 0 0; border-top: 1px solid var(--line); max-width: 760px; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 22px; }
.sec-notice.v14 .gn-dot { color: var(--muted); text-decoration: none; font-size: .94rem; }
.sec-notice.v14 .gn-dot::before { content: "·"; margin-right: 8px; color: var(--brand); font-weight: 800; }

/* 15 테두리 상자 + 더보기 */
.sec-notice.v15 .gn-boxes { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 20px; }
.sec-notice.v15 .gn-box { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); overflow: hidden; }
.sec-notice.v15 .gn-box-h { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 16px 20px; border-bottom: 1px solid var(--line); }
.sec-notice.v15 .gn-box-h strong { font-size: 1.05rem; }
.sec-notice.v15 .gn-plus { width: 26px; height: 26px; display: grid; place-items: center; border: 1px solid var(--line); border-radius: 4px; color: var(--muted); text-decoration: none; line-height: 1; }
.sec-notice.v15 .gn-bul { list-style: none; margin: 0; padding: 4px 20px 8px; }
.sec-notice.v15 .gn-bul li + li { border-top: 1px solid var(--line); }
.sec-notice.v15 .gn-bul .gn-row { padding: 13px 0; font-size: .95rem; }
.sec-notice.v15 .gn-bul .gn-t::before { content: "·"; margin-right: 8px; color: var(--muted); }
.sec-notice.v15 .gn-bul time { color: var(--muted); font-size: .84rem; }

/* 16 옆으로 넘기는 카드 */
.sec-notice.v16 .gn-track { list-style: none; margin: 0; padding: 4px 2px 14px; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(260px, calc((100% - 60px) / 4)); gap: 20px; overflow-x: auto; scroll-snap-type: x mandatory; }
.sec-notice.v16 .gn-track li { scroll-snap-align: start; display: flex; }
.sec-notice.v16 .gn-slide { flex: 1; display: flex; flex-direction: column; gap: 10px; padding: 24px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); color: inherit; text-decoration: none; }
.sec-notice.v16 .gn-slide h3 { margin: 0; font-size: var(--h-card); line-height: 1.4; }
.sec-notice.v16 .gn-slide time { margin-top: auto; padding-top: 8px; color: var(--muted); font-size: .86rem; }
@media (max-width: 720px) { .sec-notice.v16 .gn-track { grid-auto-columns: 80%; } }

/* 17 색 라벨 + 목록 줄 */
.sec-notice.v17 .gn-bands { display: grid; gap: 22px; }
.sec-notice.v17 .gn-band { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 24px; align-items: start; }
.sec-notice.v17 .gn-chip { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 64px; padding: 14px 20px; background: var(--brand); color: var(--brand-contrast); border-radius: var(--radius); text-decoration: none; }
.sec-notice.v17 .gn-chip span { width: 26px; height: 26px; display: grid; place-items: center; border-radius: 50%; background: var(--brand-contrast); color: var(--brand); font-weight: 800; flex: none; }
.sec-notice.v17 .gn-rows { border-top: 0; }
.sec-notice.v17 .gn-rows .gn-row { padding: 9px 2px; }
.sec-notice.v17 .gn-rows time { color: var(--muted); font-size: .86rem; }
@media (max-width: 720px) { .sec-notice.v17 .gn-band { grid-template-columns: minmax(0, 1fr); gap: 8px; } .sec-notice.v17 .gn-chip { min-height: 0; } }

/* 18 번호 표 게시판 */
.sec-notice.v18 .gn-table { width: 100%; border-collapse: collapse; table-layout: fixed; border-top: 2px solid var(--text); font-size: .95rem; }
.sec-notice.v18 th { padding: 12px 8px; font-weight: 600; color: var(--muted); font-size: .86rem; border-bottom: 1px solid var(--line); background: var(--bg-alt); }
.sec-notice.v18 td { padding: 13px 8px; border-bottom: 1px solid var(--line); }
.sec-notice.v18 .gn-no { width: 80px; text-align: center; color: var(--muted); }
.sec-notice.v18 .gn-dt { width: 120px; text-align: center; color: var(--muted); font-size: .88rem; white-space: nowrap; }
.sec-notice.v18 .gn-tt { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-notice.v18 .gn-tt a { color: inherit; text-decoration: none; }
.sec-notice.v18 tr.pin { background: var(--brand-soft); }
.sec-notice.v18 tr.pin .gn-tt { font-weight: 700; }
@media (max-width: 720px) { .sec-notice.v18 .gn-no { width: 56px; padding-inline: 2px; } .sec-notice.v18 .gn-dt { width: 92px; font-size: .8rem; padding-inline: 2px; } }

/* 19 가운데 제목 + 글 카드 */
.sec-notice.v19 .sec-head { text-align: center; margin-bottom: 1rem; }
.sec-notice.v19 .gn-pill-row { text-align: center; margin-bottom: 2rem; }
.sec-notice.v19 .gn-pill-row .gn-more { display: inline-block; padding: 6px 18px; border-radius: 99px; background: var(--brand); color: var(--brand-contrast); font-size: .86rem; }
.sec-notice.v19 .gn-papers { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 14px; }
.sec-notice.v19 .gn-papers li { display: flex; }
.sec-notice.v19 .gn-paper { flex: 1; display: flex; flex-direction: column; gap: 10px; min-height: 220px; padding: 22px 18px; border: 1px solid var(--line); background: var(--surface); color: inherit; text-decoration: none; }
.sec-notice.v19 .gn-paper h3 { margin: 0; font-size: 1.02rem; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sec-notice.v19 .gn-paper .gn-text { -webkit-line-clamp: 4; font-size: .88rem; }
.sec-notice.v19 .gn-paper time { margin-top: auto; color: var(--muted); font-size: .84rem; }
@media (max-width: 720px) { .sec-notice.v19 .gn-paper { min-height: 0; } }

/* 20 분류 탭 목록 */
.sec-notice.v20 .gn-r { position: absolute; opacity: 0; pointer-events: none; }
.sec-notice.v20 .gn-tablist { display: flex; flex-wrap: wrap; gap: 0; border-bottom: 1px solid var(--line); margin-bottom: 4px; }
.sec-notice.v20 .gn-tablist label { flex: 1 1 0; min-width: 6em; text-align: center; padding: 12px 10px; cursor: pointer; color: var(--muted); font-weight: 600; border-bottom: 3px solid transparent; margin-bottom: -1px; }
.sec-notice.v20 .gn-panel { display: none; }
.sec-notice.v20 .gn-panel .gn-rows { border-top: 0; }
.sec-notice.v20 .gn-panel time { color: var(--muted); font-size: .86rem; }
${[1, 2, 3, 4].map((k) => `.sec-notice.v20 .gn-r:nth-of-type(${k}):checked ~ .gn-tablist label:nth-child(${k}) { color: var(--brand-text); border-bottom-color: var(--brand); }
.sec-notice.v20 .gn-r:nth-of-type(${k}):checked ~ .gn-panels .gn-panel:nth-child(${k}) { display: block; }
.sec-notice.v20 .gn-r:nth-of-type(${k}):focus-visible ~ .gn-tablist label:nth-child(${k}) { outline: 2px solid var(--brand); outline-offset: -2px; }`).join('\n')}

/* 21 제목 옆 더보기 + 사진 3장 */
.sec-notice.v21 .gn-three { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(16px, 2.5vw, 28px); }
.sec-notice.v21 .gn-news { display: flex; flex-direction: column; gap: 10px; color: inherit; text-decoration: none; }
.sec-notice.v21 .gn-news h3 { margin: 6px 0 0; font-size: var(--h-card); line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sec-notice.v21 .gn-news:not(:has(.gn-fig)) { border-top: 2px solid var(--text); padding-top: 14px; }
.sec-notice.v21 .gn-news time { color: var(--muted); font-size: .86rem; }
@media (max-width: 720px) { .sec-notice.v21 .gn-three { grid-template-columns: minmax(0, 1fr); } }

/* 22 이벤트 배너 4칸 */
.sec-notice.v22 .gn-four { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
.sec-notice.v22 .gn-banner { aspect-ratio: 4 / 3; }
@media (max-width: 720px) { .sec-notice.v22 .gn-four { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; } .sec-notice.v22 .gn-banner .gn-cap { padding: 28px 12px 12px; } .sec-notice.v22 .gn-banner strong { font-size: .95rem; } }

/* 23 분류 배지 + 4칸 카드 */
.sec-notice.gn-tint { background: var(--bg-alt); }
.sec-notice.v23 .gn-steps { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 16px; }
.sec-notice.v23 .gn-steps li { display: flex; }
.sec-notice.v23 .gn-step { flex: 1; display: flex; flex-direction: column; gap: 10px; padding: 24px 22px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); }
.sec-notice.v23 .gn-step h3 { margin: 4px 0 0; font-size: var(--h-card); }
.sec-notice.v23 .gn-step .gn-text { -webkit-line-clamp: 5; }
.sec-notice.v23 .gn-step time { margin-top: auto; color: var(--muted); font-size: .86rem; }
.sec-notice.v23 .gn-go { margin-top: auto; color: var(--brand-text); font-weight: 600; font-size: .9rem; text-decoration: underline; text-underline-offset: 3px; }

/* 24 가운데 큰 사진 셋 */
.sec-notice.v24 .sec-head { text-align: center; }
.sec-notice.v24 .gn-stage { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.45fr) minmax(0, 1fr); gap: clamp(14px, 2.5vw, 32px); align-items: center; }
.sec-notice.v24 .gn-stage.gn-n1 { grid-template-columns: minmax(0, 520px); justify-content: center; }
.sec-notice.v24 .gn-stage.gn-n2 { grid-template-columns: minmax(0, 1fr) minmax(0, 1.45fr); }
.sec-notice.v24 .gn-show { display: flex; flex-direction: column; gap: 8px; text-align: center; color: inherit; text-decoration: none; }
.sec-notice.v24 .gn-fig { aspect-ratio: 3 / 4; }
.sec-notice.v24 li:not(.gn-mid) .gn-show { opacity: .9; }
.sec-notice.v24 .gn-mid .gn-fig { box-shadow: var(--shadow); }
.sec-notice.v24 .gn-fig-txt { display: grid; place-items: center; }
.sec-notice.v24 .gn-show h3 { margin: 6px 0 0; font-size: 1.02rem; }
.sec-notice.v24 .gn-mid h3 { font-size: var(--h-card); }
.sec-notice.v24 .gn-show time { color: var(--muted); font-size: .84rem; }
@media (max-width: 720px) {
  .sec-notice.v24 .gn-stage, .sec-notice.v24 .gn-stage.gn-n2 { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .sec-notice.v24 .gn-mid { grid-column: 1 / -1; grid-row: 1; }
  .sec-notice.v24 .gn-fig { aspect-ratio: 4 / 3; }
}

/* 25 공지 + 상담 전화 칸 */
.sec-notice.v25 .gn-split { grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); }
.sec-notice.v25 .gn-split.gn-one { grid-template-columns: minmax(0, 1fr); }
.sec-notice.v25 .gn-rows { border-top-width: 1px; }
.sec-notice.v25 .gn-rows .gn-row { padding: 11px 2px; font-size: .95rem; }
.sec-notice.v25 .gn-rows time { color: var(--muted); font-size: .84rem; }
.sec-notice.v25 .gn-desk { display: flex; flex-direction: column; gap: 10px; padding: 26px 24px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
.sec-notice.v25 .gn-desk-h { margin: 0; font-weight: 700; font-size: 1.05rem; }
.sec-notice.v25 .gn-tel { color: var(--brand-text); font-family: var(--font-head); font-weight: 800; font-size: clamp(1.6rem, 3vw, 2.2rem); text-decoration: none; letter-spacing: -.01em; }
.sec-notice.v25 .gn-hours { margin: 0; color: var(--muted); font-size: .9rem; }
.sec-notice.v25 .gn-kakao { align-self: flex-start; margin-top: 4px; }
@media (max-width: 720px) { .sec-notice.v25 .gn-split { grid-template-columns: minmax(0, 1fr); } }

/* 26 목록 + 사진 둘러보기 */
.sec-notice.v26 .gn-rows { border-top-width: 1px; }
.sec-notice.v26 .gn-rows time { color: var(--muted); font-size: .86rem; }
.sec-notice.v26 .gn-tour-h { margin: 0 0 2.5rem; font-family: var(--font-head); font-weight: var(--h-weight); font-size: var(--h-sec); line-height: var(--h-leading); }
.sec-notice.v26 .gn-tour-ps { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.sec-notice.v26 .gn-tour-ps img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius); display: block; }
.sec-notice.v26 .gn-tour-ps span { display: block; margin-top: 8px; font-size: .9rem; color: var(--muted); }
@media (max-width: 720px) { .sec-notice.v26 .gn-tour-h { margin-bottom: 1rem; font-size: 1.3rem; } }
`;

// ═════════════════════════════════════════════════════════
// 자료실 12~13
// ═════════════════════════════════════════════════════════
const posts = (p) => pinFirst(list(p.항목).map(toItem).filter((n) => !isBlank(str(n.제목).trim()))).slice(0, Number(p.개수) || 10);
const bdHead = (c) => `<div class="sec-head">${c.atom('제목', 2, { 글: c.props.제목 })}${isBlank(c.props.소개) ? '' : c.atom('본문', 1, { 글: c.props.소개 })}</div>`;
const clip = (n) => (isBlank(n.첨부) ? '' : `<span class="bx-clip" title="첨부 ${esc(n.첨부)}">📎 ${esc(n.첨부)}</span>`);

const boardShapes = [
  {
    id: 12, name: '목록 + 문의 상자', 묶음: '좌우 나눔', usage: 4, source: 'shots/c47c313a5e4b/p0_s05.jpg',
    html: (c) => {
      const a = c.academy;
      const ls = `<ul class="bx-rows">${posts(c.props).map((n) => `<li>${box(n.링크, `${n.고정 ? '<span class="pin-tag">고정</span>' : ''}<span class="bx-t">${esc(n.제목)}</span>${clip(n)}${date(n)}`, 'bx-row')}</li>`).join('')}</ul>`;
      const desk = isBlank(a.전화) && isBlank(a.운영시간) ? '' : `<aside class="bx-desk"><p class="bx-desk-h">자료 문의</p>${isBlank(a.전화) ? '' : `<a class="bx-tel" href="${esc(telHref(a.전화))}">${esc(a.전화)}</a>`}${isBlank(a.운영시간) ? '' : `<p class="bx-hours">${esc(a.운영시간)}</p>`}</aside>`;
      return c.wrap(`${bdHead(c)}<div class="bx-split${desk ? '' : ' bx-one'}">${ls}${desk}</div>`);
    },
  },
  {
    id: 13, name: '연한 버튼 격자', 묶음: '격자형', usage: 1, source: 'shots/7930cdb7f60b/p1_s01.jpg',
    html: (c) => {
      const btns = posts(c.props).map((n) => `<li>${box(n.링크, `<span class="bx-t">${esc(n.제목)}</span>${isBlank(n.첨부) ? '' : '<span class="bx-ic" aria-label="첨부 있음">📎</span>'}`, `bx-btn${n.고정 ? ' pin' : ''}`)}</li>`).join('');
      return c.wrap(`${bdHead(c)}<ul class="bx-grid">${btns}</ul>`);
    },
  },
];
const BOARD_CSS = `
.sec-board .bx-row { display: flex; align-items: center; gap: 10px; color: inherit; text-decoration: none; min-width: 0; }
.sec-board .bx-t { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-board .bx-clip { flex: none; color: var(--muted); font-size: .82rem; max-width: 10em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-board.v12 .bx-split { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: clamp(20px, 3vw, 40px); align-items: start; }
.sec-board.v12 .bx-split.bx-one { grid-template-columns: minmax(0, 1fr); }
.sec-board.v12 .bx-rows { list-style: none; margin: 0; padding: 0; border-top: 2px solid var(--text); }
.sec-board.v12 .bx-rows li { border-bottom: 1px solid var(--line); }
.sec-board.v12 .bx-row { padding: 14px 4px; }
.sec-board.v12 .bx-desk { display: flex; flex-direction: column; gap: 8px; padding: 24px; background: var(--bg-alt); border-radius: var(--radius); }
.sec-board.v12 .bx-desk-h { margin: 0; font-weight: 700; }
.sec-board.v12 .bx-tel { color: var(--brand-text); font-family: var(--font-head); font-weight: 800; font-size: 1.7rem; text-decoration: none; }
.sec-board.v12 .bx-hours { margin: 0; color: var(--muted); font-size: .9rem; }
@media (max-width: 720px) { .sec-board.v12 .bx-split { grid-template-columns: minmax(0, 1fr); } .sec-board.v12 .bx-clip { display: none; } }
.sec-board.v13 .sec-head { text-align: center; }
.sec-board.v13 .bx-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr)); gap: 12px; }
.sec-board.v13 .bx-btn { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 52px; padding: 12px 16px; background: var(--bg-alt); border: 1px solid var(--line); border-radius: calc(var(--radius) / 2); color: inherit; text-decoration: none; text-align: center; font-size: .95rem; }
.sec-board.v13 .bx-btn .bx-t { flex: 0 1 auto; }
.sec-board.v13 a.bx-btn:hover { border-color: var(--brand); }
.sec-board.v13 .bx-btn.pin { background: var(--brand-soft); border-color: var(--brand); color: var(--brand-text); font-weight: 700; }
.sec-board.v13 .bx-ic { flex: none; font-size: .85rem; }
`;

// ═════════════════════════════════════════════════════════
// 팝업 11~12 (기존 팝업과 같은 닫기 방식: 체크박스)
// ═════════════════════════════════════════════════════════
const popShell = (id, cls, card) => `<aside class="sec-popup v${id} ${cls}"><input type="checkbox" id="pop-close" class="pop-chk" aria-label="팝업 닫기"><div class="pop-wrap">${card}</div></aside>`;
const popBtn = (c) => (isBlank(c.props.버튼글자) ? '' : c.atom('버튼', 1, { 글자: c.props.버튼글자, 링크: c.props.버튼링크 }));
const popPic = (c) => (isBlank(c.props.사진) ? '' : `<img src="${esc(safeUrl(c.props.사진))}" alt="">`);
const popupShapes = [
  {
    id: 11, name: '어두운 카드 + 큰 글자', 묶음: '어두운 바탕', usage: 3, source: 'shots/5d9f21e8d03d/p0_s01.jpg',
    html: (c) => {
      const p = c.props; const pic = popPic(c);
      return popShell(11, 'px-dark', `<div class="pop-card${pic ? '' : ' px-nopic'}"><label for="pop-close" class="pop-x" aria-label="닫기">×</label><div class="px-copy"><h3>${brs(p.제목)}</h3>${isBlank(p.글) ? '' : `<p>${brs(p.글)}</p>`}${popBtn(c)}</div>${pic ? `<div class="px-pic">${pic}</div>` : ''}</div>`);
    },
  },
  {
    id: 12, name: '그림 한 장 + 닫기 줄', 묶음: '사진 강조', usage: 2, source: 'shots/53520a3751b0/p0_s06.jpg',
    html: (c) => {
      const p = c.props; const pic = popPic(c);
      const face = pic || `<div class="px-face"><h3>${brs(p.제목)}</h3>${isBlank(p.글) ? '' : `<p>${brs(p.글)}</p>`}</div>`;
      const linked = isBlank(p.버튼링크) ? face : `<a class="px-link" href="${esc(safeUrl(p.버튼링크))}"${ext(p.버튼링크)} aria-label="${esc(p.제목)}">${face}</a>`;
      const cap = pic || !isBlank(p.버튼글자) ? `<span class="px-cap">${esc(pic ? p.제목 : p.버튼글자)}</span>` : '<span class="px-cap"></span>';
      return popShell(12, 'px-image', `<div class="pop-card">${linked}<div class="px-bar">${cap}<label for="pop-close" class="px-close">닫기 ×</label></div></div>`);
    },
  },
];
const POPUP_CSS = `
.sec-popup.v11 .pop-wrap, .sec-popup.v12 .pop-wrap { inset: 0; background: rgba(0,0,0,.55); display: flex; align-items: center; justify-content: center; padding: 20px; }
.sec-popup.v11 .pop-card { max-width: 680px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, .8fr); gap: 24px; align-items: center; padding: 40px 36px; background: var(--dark-bg); color: var(--dark-text); }
.sec-popup.v11 .pop-card.px-nopic { grid-template-columns: minmax(0, 1fr); max-width: 520px; }
.sec-popup.v11 .pop-card h3 { margin: 0 0 .5em; font-family: var(--font-head); font-size: clamp(1.5rem, 3.4vw, 2.1rem); line-height: 1.25; color: var(--dark-text); }
.sec-popup.v11 .pop-card p { margin: 0 0 1.4em; color: var(--dark-muted); }
.sec-popup.v11 .pop-x { color: var(--dark-text); top: 12px; right: 16px; }
.sec-popup.v11 .px-pic img { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: calc(var(--radius) / 2); margin: 0; }
.sec-popup.v12 .pop-card { max-width: 400px; padding: 0; overflow: hidden; }
.sec-popup.v12 .px-link { display: block; color: inherit; text-decoration: none; }
.sec-popup.v12 .pop-card img { display: block; width: 100%; margin: 0; border-radius: 0; aspect-ratio: 4 / 5; object-fit: cover; }
.sec-popup.v12 .px-face { aspect-ratio: 4 / 5; display: flex; flex-direction: column; justify-content: center; gap: 12px; padding: 32px; background: var(--brand); color: var(--brand-contrast); text-align: center; }
.sec-popup.v12 .px-face h3 { margin: 0; font-family: var(--font-head); font-size: clamp(1.5rem, 5vw, 2rem); line-height: 1.3; color: inherit; }
.sec-popup.v12 .px-face p { margin: 0; color: inherit; opacity: .88; }
.sec-popup.v12 .px-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 16px; background: var(--dark-bg); color: var(--dark-text); font-size: .86rem; }
.sec-popup.v12 .px-cap { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-popup.v12 .px-close { flex: none; cursor: pointer; }
@media (max-width: 720px) {
  .sec-popup.v11 .pop-card { grid-template-columns: minmax(0, 1fr); padding: 32px 22px 24px; }
  .sec-popup.v11 .px-pic { order: -1; }
  .sec-popup.v11 .px-pic img { aspect-ratio: 16 / 9; }
}
`;

// ═════════════════════════════════════════════════════════
// 새 블록: 안내문·규정 (notice-doc) 1~3
// ═════════════════════════════════════════════════════════
/** 항목: "소제목: 내용" 글자 또는 {제목, 글} → {k, v} (소제목은 20자 안쪽일 때만 떼어 낸다) */
const clauses = (p) => list(p.항목).map((x) => {
  if (x && typeof x === 'object') return { k: str(x.제목).trim(), v: str(x.글).trim() };
  const s = str(x).trim();
  const m = /^([^:：\n]{1,20})[:：]\s*([\s\S]+)$/.exec(s);
  return m ? { k: m[1].trim(), v: m[2].trim() } : { k: '', v: s };
}).filter((x) => x.k || x.v);
const ndNote = (p) => (isBlank(p.글) ? '' : `<p class="nd-note">${brs(p.글)}</p>`);
const ndTitle = (p, tag = 'h2') => (isBlank(p.제목) ? '' : `<${tag} class="nd-title">${esc(p.제목)}</${tag}>`);
const clauseHtml = (x) => `${x.k ? `<strong>${esc(x.k)}</strong>` : ''}${x.v ? `<span>${brs(x.v)}</span>` : ''}`;

const 안내문 = {
  type: '안내문', kind: 'section', slug: 'notice-doc', label: '안내문·규정',
  easyName: '안내문·규정', group: '소식·자료', desc: '환불 규정·유의사항·이용 안내처럼 지켜야 할 내용을 차례로 적는 글',
  inputs: {
    제목: { label: '제목', type: 'text', default: '수강 안내 및 환불 규정' },
    항목: { label: '항목 목록 (한 줄에 하나. "소제목: 내용" 으로 쓰면 소제목이 굵게 나와요)', type: 'list', default: ['수강 신청: 상담 후 등록서를 작성하면 접수됩니다.', '수업 결석: 미리 알려 주시면 보충 수업을 잡아 드립니다.', '환불 기준: 학원법에 따라 수업 전 전액, 1/3 경과 전 2/3, 1/2 경과 전 1/2을 돌려드립니다.'] },
    글: { label: '아래 덧붙임 글 (선택)', type: 'longtext', default: '자세한 내용은 전화로 문의해 주세요.' },
  },
  sample: {
    제목: '수강 안내 및 환불 규정',
    항목: [
      '수강 신청: 상담 후 등록서를 작성하면 접수됩니다. 첫 수업 전까지 수강료를 내 주세요.',
      '수업 결석: 하루 전까지 알려 주시면 보충 수업 날짜를 잡아 드립니다.',
      '교재: 교재비는 수강료와 따로 받으며, 첫 수업 날 나누어 드립니다.',
      '환불 기준: 수업 시작 전에는 전액, 총 수업의 1/3 이 지나기 전에는 2/3, 1/2 이 지나기 전에는 1/2 을 돌려드립니다.',
      '개인 정보: 상담 때 받은 연락처는 수업 안내에만 쓰고, 그만두면 바로 지웁니다.',
    ],
    글: '「학원의 설립·운영 및 과외교습에 관한 법률」에 따릅니다. 자세한 내용은 전화로 문의해 주세요.',
  },
  emptyWhen: (p) => clauses(p).length === 0 && isBlank(p.글), emptyReason: '안내 항목과 글이 모두 비어 있습니다',
  variants: [
    {
      id: 1, name: '가운데 제목 + 번호 조항', 묶음: '문서형', usage: 2, source: 'shots/38e38dcd1788/p2_s21.jpg',
      html: (c) => {
        const xs = clauses(c.props);
        return c.wrap(`<div class="nd-paper">${ndTitle(c.props)}${xs.length ? `<ol class="nd-ol">${xs.map((x) => `<li>${clauseHtml(x)}</li>`).join('')}</ol>` : ''}${ndNote(c.props)}</div>`);
      },
    },
    {
      id: 2, name: '어두운 바탕 유의사항', 묶음: '어두운 바탕', usage: 1, source: 'shots/0ba92a5ae0c6/p1_s16.jpg',
      html: (c) => {
        const xs = clauses(c.props);
        return c.wrap(`<div class="nd-narrow">${ndTitle(c.props, 'h3')}${xs.length ? `<ul class="nd-ul">${xs.map((x) => `<li>${clauseHtml(x)}</li>`).join('')}</ul>` : ''}${ndNote(c.props)}</div>`, isBlank(c.props.바탕) ? 'dark' : '');
      },
    },
    {
      id: 3, name: '왼쪽 제목 + 오른쪽 표', 묶음: '좌우 나눔', usage: 1, source: 'shots/9885c1df4976/p1_s04.jpg',
      html: (c) => {
        const xs = clauses(c.props);
        const table = xs.length ? `<div class="nd-box"><dl class="nd-dl">${xs.map((x) => (x.k ? `<div><dt>${esc(x.k)}</dt><dd>${brs(x.v)}</dd></div>` : `<div class="nd-full"><dd>${brs(x.v)}</dd></div>`)).join('')}</dl></div>` : '';
        return c.wrap(`<div class="nd-side${table ? '' : ' nd-one'}"><div class="nd-left">${ndTitle(c.props)}${ndNote(c.props)}</div>${table}</div>`);
      },
    },
  ],
  css: `.sec-notice-doc .nd-title { margin: 0; font-family: var(--font-head); font-weight: var(--h-weight); letter-spacing: var(--h-tracking); line-height: var(--h-leading); }
.sec-notice-doc .nd-note { margin: 0; color: var(--muted); font-size: .9rem; line-height: var(--leading); }
.sec-notice-doc strong { font-weight: 700; }
.sec-notice-doc.v1 .nd-paper { max-width: 880px; margin: 0 auto; }
.sec-notice-doc.v1 .nd-title { text-align: center; font-size: var(--h-card); padding-bottom: 18px; border-bottom: 2px solid var(--text); }
.sec-notice-doc.v1 .nd-ol { margin: 0; padding: 8px 0 0 0; list-style: none; counter-reset: nd; }
.sec-notice-doc.v1 .nd-ol li { counter-increment: nd; display: grid; grid-template-columns: 2.2em minmax(0, 1fr); column-gap: 6px; padding: 16px 4px; border-bottom: 1px solid var(--line); line-height: var(--leading); }
.sec-notice-doc.v1 .nd-ol li::before { content: counter(nd) "."; grid-row: span 2; color: var(--brand-text); font-weight: 800; }
.sec-notice-doc.v1 .nd-ol strong { display: block; margin-bottom: 2px; }
.sec-notice-doc.v1 .nd-ol span { color: var(--text); }
.sec-notice-doc.v1 .nd-note { margin-top: 18px; padding: 14px 16px; background: var(--bg-alt); border-radius: calc(var(--radius) / 2); }
.sec-notice-doc.v2 .nd-narrow { max-width: 760px; }
.sec-notice-doc.v2 .nd-title { font-size: var(--h-card); margin-bottom: 16px; }
.sec-notice-doc.v2 .nd-ul { margin: 0; padding: 0 0 0 1.2em; display: grid; gap: 8px; line-height: var(--leading); color: var(--muted); }
.sec-notice-doc.v2 .nd-ul li::marker { color: var(--brand); }
.sec-notice-doc.v2 .nd-ul strong { color: var(--text); margin-right: 8px; }
.sec-notice-doc.v2 .nd-note { margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--line); }
.sec-notice-doc.v3 .nd-side { display: grid; grid-template-columns: minmax(180px, 1fr) minmax(0, 3fr); gap: clamp(20px, 4vw, 56px); align-items: start; }
.sec-notice-doc.v3 .nd-side.nd-one { grid-template-columns: minmax(0, 1fr); }
.sec-notice-doc.v3 .nd-left { display: grid; gap: 12px; }
.sec-notice-doc.v3 .nd-title { font-size: var(--h-sec); }
.sec-notice-doc.v3 .nd-box { border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: 8px 24px; }
.sec-notice-doc.v3 .nd-dl { margin: 0; }
.sec-notice-doc.v3 .nd-dl > div { display: grid; grid-template-columns: 9em minmax(0, 1fr); gap: 16px; padding: 14px 0; border-bottom: 1px solid var(--line); line-height: var(--leading); }
.sec-notice-doc.v3 .nd-dl > div:last-child { border-bottom: 0; }
.sec-notice-doc.v3 .nd-dl > .nd-full { grid-template-columns: minmax(0, 1fr); }
.sec-notice-doc.v3 dt { font-weight: 700; }
.sec-notice-doc.v3 dd { margin: 0; color: var(--muted); }
@media (max-width: 720px) {
  .sec-notice-doc.v3 .nd-side { grid-template-columns: minmax(0, 1fr); }
  .sec-notice-doc.v3 .nd-box { padding: 4px 16px; }
  .sec-notice-doc.v3 .nd-dl > div { grid-template-columns: minmax(0, 1fr); gap: 4px; }
}`,
};

export default {
  blocks: [안내문],
  shapes: [
    { type: '공지소식', variants: noticeShapes, css: NOTICE_CSS },
    { type: '자료실', variants: boardShapes, css: BOARD_CSS },
    { type: '팝업', variants: popupShapes, css: POPUP_CSS },
  ],
};
