// T-190 몫 2/7 (p23-news2, T-193): 공지소식 19 · 자료실 3 · 팝업 1 · 하위메뉴(LNB·탭) 1 군집 → 새 모양 401~415.
// 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/add-shapes.md, docs/plans/t104-shapes.md.
// 모양(배치·칸 수·비율)만 참고했다. 학원 실제 사진·로고·문구는 쓰지 않는다(샘플 없이 대표색 칸). 빈 값은 그 조각을 빼고 그린다.
// 소개 문구·이름에 곳 수·개수를 쓰지 않는다.
//
// 공지소식 군집 → 처리 (19)
//   새 모양: 20·48·56→401 18→402 30→403 36·51·52·53→404 31→405 37→406 38→407 46→408 47→409
//            49·57→410 54→411 55→412
//   같은 모양: 35→404 (T-201)
// 자료실 군집 → 처리 (3)
//   새 모양: 5·6→413 3→416 (T-201: 학부모 질문 모음, 큰 글 카드 + 질문 목록)
// 팝업 군집 → 처리 (1): 4→414
// 하위메뉴(LNB·탭) 군집 → 처리 (1): 0→415 (어두운 세로 메뉴 탭)
import { esc, safeUrl, isBlank } from '../../util.js';
import { list, str, head } from '../parts.js';

const S = (p) => `shots/${p}.jpg`;
const 조사 = (kind, ...cs) => cs.map(([cluster, sd, brands = 1]) => ({ kind, cluster, sd, brands }));
const variant = (id, name, 묶음, source, 조, html) => ({ id, name, 묶음, usage: 조.reduce((s, x) => s + x.brands, 0), source, 조사: 조, html });

// ───────── 공용 조각 ─────────
const items = (c, def, max = 12) => list(c.props.항목)
  .map((n) => (typeof n === 'string' ? { 제목: n } : n ?? {}))
  .filter((n) => !isBlank(str(n.제목).trim()))
  .slice(0, Math.min(Number(c.props.개수) || def, max));
const plain = (n) => str(n.제목).replace(/^\s*\[[^\]]{1,12}\]\s*/, '');
const ttl = (n) => esc(plain(n));
const dt = (n) => (isBlank(n.날짜) ? '' : `<time>${esc(n.날짜)}</time>`);
const ext = (h) => (/^https?:/i.test(str(h)) ? ' rel="noopener"' : '');
/** 사진이 있으면 그림, 없으면 대표색 칸 */
const pic = (n, cls) => (isBlank(n.그림)
  ? `<span class="${cls} nx-ph" aria-hidden="true"></span>`
  : `<img class="${cls}" src="${esc(safeUrl(n.그림))}" alt="" loading="lazy">`);
/** 링크가 있으면 <a>, 없으면 <div> */
const box = (n, cls, inner) => (isBlank(n.링크)
  ? `<div class="${cls}">${inner}</div>`
  : `<a class="${cls}" href="${esc(safeUrl(n.링크))}"${ext(n.링크)}>${inner}</a>`);
const more = (c, label) => (isBlank(c.props.전체링크) ? ''
  : `<a class="nx-more" href="${esc(safeUrl(c.props.전체링크))}"${ext(c.props.전체링크)}>${label}</a>`);
const pad = (n) => String(n).padStart(2, '0');

// ═════════════════ 공지소식 401~412 ═════════════════
// 401: 사진 가로 넘김 + 사진 위 글 (군집 20·48·56)
const h401 = (c) => {
  const all = items(c, 6);
  return c.wrap(`${head(c)}<div class="nx401-track" tabindex="0" aria-label="공지 넘겨 보기">${all.map((n) => box(n, 'nx401', `${pic(n, 'nx401-img')}<span class="nx401-cap"><b>${ttl(n)}</b>${dt(n)}</span>`)).join('')}</div>${more(c, '더보기 ›')}`);
};

// 402: 작은 썸네일 + 제목 줄 목록 (군집 18)
const h402 = (c) => {
  const all = items(c, 5);
  return c.wrap(`${head(c)}<ul class="nx402">${all.map((n) => `<li>${box(n, 'nx402-row', `${pic(n, 'nx402-th')}<span class="nx402-txt"><b>${ttl(n)}</b>${dt(n)}</span>`)}</li>`).join('')}</ul>${more(c, '전체 보기 ›')}`);
};

// 403: 큰 글 1 + 오른쪽 2×2 글 (군집 30)
const h403 = (c) => {
  const [first, ...rest] = items(c, 5);
  if (!first) return c.wrap(head(c));
  const side = rest.slice(0, 4);
  return c.wrap(`${head(c)}<div class="nx403"><div class="nx403-big">${box(first, 'nx403-a', `${pic(first, 'nx403-bimg')}<b>${ttl(first)}</b>${dt(first)}`)}</div>${side.length ? `<div class="nx403-grid">${side.map((n) => box(n, 'nx403-s', `${pic(n, 'nx403-simg')}<b>${ttl(n)}</b>${dt(n)}`)).join('')}</div>` : ''}</div>${more(c, '더보기 ›')}`);
};

// 404: 왼쪽 제목·더보기 + 오른쪽 날짜 줄 목록 (군집 36·51·52·53)
const h404 = (c) => {
  const all = items(c, 5);
  return c.wrap(`<div class="nx404"><div class="nx404-l">${head(c)}${more(c, '더보기')}</div><ul class="nx404-r">${all.map((n) => `<li>${box(n, 'nx404-row', `<span class="nx404-t">${ttl(n)}</span>${dt(n)}`)}</li>`).join('')}</ul></div>`);
};

// 405: 2열 카드 · 번호 표시 + 사진 (군집 31)
const h405 = (c) => {
  const all = items(c, 6);
  return c.wrap(`${head(c)}<div class="nx405">${all.map((n, i) => box(n, 'nx405-c', `<span class="nx405-no">${pad(i + 1)}</span>${pic(n, 'nx405-img')}<span class="nx405-tx"><b>${ttl(n)}</b>${dt(n)}</span>`)).join('')}</div>`);
};

// 406: 3열 사진 카드 (군집 37)
const h406 = (c) => {
  const all = items(c, 6);
  return c.wrap(`${head(c)}<div class="nx406">${all.map((n) => box(n, 'nx406-c', `${pic(n, 'nx406-img')}<span class="nx406-tx"><b>${ttl(n)}</b>${dt(n)}</span>`)).join('')}</div>${more(c, '더보기 ›')}`);
};

// 407: 1열 배지 목록 (군집 38)
const h407 = (c) => {
  const all = items(c, 6);
  return c.wrap(`${head(c)}<ul class="nx407">${all.map((n) => `<li>${box(n, 'nx407-row', `<span class="nx407-badge">${esc(str(n.분류).trim() || (n.고정 ? '공지' : '새 소식'))}</span><span class="nx407-t">${ttl(n)}</span>${dt(n)}`)}</li>`).join('')}</ul>`);
};

// 408: 5열 사진 카드 + 자세히 보기 버튼 (군집 46)
const h408 = (c) => {
  const all = items(c, 5);
  return c.wrap(`${head(c)}<div class="nx408">${all.map((n) => `<article>${pic(n, 'nx408-img')}<div><h4>${ttl(n)}</h4>${dt(n)}${isBlank(n.링크) ? '' : `<a class="nx408-btn" href="${esc(safeUrl(n.링크))}"${ext(n.링크)}>자세히 보기</a>`}</div></article>`).join('')}</div>`);
};

// 409: 6열 날짜 칸 (군집 47)
const h409 = (c) => {
  const all = items(c, 6, 12);
  return c.wrap(`${head(c)}<div class="nx409">${all.map((n) => box(n, 'nx409-c', `${dt(n)}<b>${ttl(n)}</b>`)).join('')}</div>`);
};

// 410: 어두운 바탕 3칸 사진 카드 (군집 49·57)
const h410 = (c) => {
  const all = items(c, 3);
  return c.wrap(`${head(c)}<div class="nx410">${all.map((n) => box(n, 'nx410-c', `${pic(n, 'nx410-img')}<span class="nx410-tx"><b>${ttl(n)}</b>${dt(n)}</span>`)).join('')}</div>`, 'dark');
};

// 411: 색 바탕 · 왼쪽 제목 + 오른쪽 글 목록 (군집 54)
const h411 = (c) => {
  const all = items(c, 4);
  return c.wrap(`<div class="nx411"><div class="nx411-l">${head(c)}${more(c, '더보기 ›')}</div><ul class="nx411-r">${all.map((n) => `<li>${box(n, 'nx411-row', `<b>${ttl(n)}</b>${dt(n)}`)}</li>`).join('')}</ul></div>`);
};

// 412: 1열 가로 넘김 글 칸 · 몇 번째인지 표시 (군집 55)
const h412 = (c) => {
  const all = items(c, 8);
  return c.wrap(`${head(c)}<div class="nx412-track" tabindex="0" aria-label="소식 넘겨 보기">${all.map((n, i) => box(n, 'nx412-c', `<span class="nx412-no">${i + 1} / ${all.length}</span>${dt(n)}<b>${ttl(n)}</b>`)).join('')}</div>`);
};

const NOTICE = [
  variant(401, '사진 가로 넘김 + 사진 위 글', '카드 넘김', S('a601154b9d7e/p0_s02'), 조사('공지소식', [20, 17207, 4], [48, 9844, 2], [56, 14404, 2]), h401),
  variant(402, '썸네일 줄 목록', '목록형', S('26022a399427/p0_s01'), 조사('공지소식', [18, 17336, 5]), h402),
  variant(403, '큰 글 + 오른쪽 2×2', '사진 강조', S('d4bcb41ca2fa/p0_s05'), 조사('공지소식', [30, 12419, 3]), h403),
  variant(404, '왼쪽 제목 + 오른쪽 날짜 줄', '좌우 나눔', S('673fccc67bda/p0_s03'), 조사('공지소식', [36, 13471, 2], [51, 10501, 2], [52, 11689, 2], [53, 12283, 2]), h404),
  variant(405, '2열 번호 카드', '카드 격자', S('f65037932d98/p0_s02'), 조사('공지소식', [31, 13628, 3]), h405),
  variant(406, '3열 사진 카드', '카드 격자', S('94a9ea9001ff/p0_s06'), 조사('공지소식', [37, 15629, 2]), h406),
  variant(407, '1열 배지 목록', '목록형', S('ef4805128dad/p1_s01'), 조사('공지소식', [38, 16345, 2]), h407),
  variant(408, '5열 사진 카드 + 버튼', '카드 격자', S('c354324974eb/p2_s11'), 조사('공지소식', [46, 9324, 2]), h408),
  variant(409, '6열 날짜 칸', '카드 격자', S('818736dd135a/p2_s02'), 조사('공지소식', [47, 9789, 2]), h409),
  variant(410, '어두운 바탕 3칸 사진', '어두운 바탕', S('4191e5ecb778/p0_s04'), 조사('공지소식', [49, 9886, 2], [57, 16783, 2]), h410),
  variant(411, '색 바탕 · 제목 옆 글 목록', '색 바탕', S('8727ecb2fc27/p0_s02'), 조사('공지소식', [54, 12707, 2]), h411),
  variant(412, '가로 넘김 글 칸 + 순번', '카드 넘김', S('c231d75fed57/p0_s03'), 조사('공지소식', [55, 14353, 2]), h412),
];

// ═════════════════ 자료실 413 ═════════════════
// 413: 2열 글 카드 · 설명 + 날짜 (군집 5·6)
const h413 = (c) => {
  const all = items(c, 6);
  return c.wrap(`${head(c)}<div class="nx413">${all.map((n) => box(n, 'nx413-c', `<b>${ttl(n)}</b>${isBlank(n.글) ? '' : `<p>${esc(n.글)}</p>`}<span class="nx413-f">${dt(n)}</span>`)).join('')}</div>`);
};
// 416: 왼쪽 큰 글 카드(사진·제목·설명) + 오른쪽 질문 목록 (군집 3, 학부모 질문 모음)
const h416 = (c) => {
  const all = items(c, 5);
  const [first, ...rest] = all;
  if (!first) return c.wrap(head(c));
  return c.wrap(`${head(c)}<div class="nx416"><div class="nx416-feat">${box(first, 'nx416-card', `${pic(first, 'nx416-img')}<span class="nx416-tx"><b>${ttl(first)}</b>${isBlank(first.글) ? '' : `<p>${esc(first.글)}</p>`}</span>`)}</div><div class="nx416-side">${rest.length ? `<ul>${rest.map((n) => `<li>${box(n, 'nx416-row', `<b>${ttl(n)}</b>${dt(n)}`)}</li>`).join('')}</ul>` : ''}${more(c, '질문 전체 보기')}</div></div>`);
};
const BOARD = [
  variant(413, '2열 글 카드 + 설명', '카드 격자', S('e899c2c18340/p1_s05'), 조사('자료실', [5, 14985, 2], [6, 16119, 2]), h413),
  variant(416, '큰 글 카드 + 오른쪽 질문 목록', '좌우 나눔', S('7bc1cd5121c4/p0_s06'), 조사('자료실', [3, 18271, 3]), h416),
];

// ═════════════════ 팝업 414 ═════════════════
// 414: 가로 넘김 큰 사진 카드 · 사진 위 글 (군집 4)
const h414 = (c) => {
  const all = items(c, 5);
  return c.wrap(`${head(c)}<div class="nx414-track" tabindex="0" aria-label="팝업 넘겨 보기">${all.map((n) => box(n, 'nx414-c', `${pic(n, 'nx414-img')}<span class="nx414-cap">${ttl(n)}</span>`)).join('')}</div>${more(c, '자세히 보기')}`);
};
const POPUP = [
  variant(414, '가로 넘김 큰 사진 카드', '카드 넘김', S('5096162459ea/p0_s00'), 조사('팝업', [4, 17825, 2]), h414),
];

// ═════════════════ 하위메뉴탭 415 ═════════════════
// 415: 어두운 세로 메뉴 (군집 0, 좁은 화면에서는 가로로)
const h415 = (c) => {
  const all = items(c, 8, 10);
  return c.wrap(`<ul class="nx415">${all.map((n) => `<li>${box(n, 'nx415-a', `<span>${ttl(n)}</span>`)}</li>`).join('')}</ul>`, 'dark');
};
const SUB = [
  variant(415, '어두운 세로 메뉴', '메뉴 flat', S('991b3aa57941/p0_s02'), 조사('하위메뉴(LNB·탭)', [0, 12008, 4]), h415),
];

// ═════════════════ CSS ═════════════════
const NOTICE_CSS = `/* 공지소식 401~412 (T-193) */
.sec-notice :is(.nx401-img, .nx402-th, .nx403-bimg, .nx403-simg, .nx405-img, .nx406-img, .nx408-img, .nx410-img) { display: block; width: 100%; object-fit: cover; background: var(--brand-soft); }
.sec-notice .nx-ph { display: block; background: var(--brand-soft); }
.sec-notice .nx-more { display: inline-flex; align-items: center; min-height: 44px; margin-top: 18px; padding: 0 22px; border: 1px solid var(--text); border-radius: var(--btn-radius, 999px); color: var(--text); font-weight: 700; text-decoration: none; }
.sec-notice time { font-size: .8rem; color: var(--muted); font-variant-numeric: tabular-nums; }
.sec-notice b { overflow-wrap: anywhere; }
.sec-notice.v401 .nx401-track { display: flex; gap: 14px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 6px; }
.sec-notice.v401 .nx401 { position: relative; flex: 0 0 min(72%, 300px); scroll-snap-align: start; min-width: 0; overflow: hidden; border-radius: var(--radius); color: var(--text); text-decoration: none; }
.sec-notice.v401 .nx401-img { aspect-ratio: 4 / 3; }
.sec-notice.v401 .nx401-cap { position: absolute; left: 0; right: 0; bottom: 0; display: grid; gap: 4px; padding: 12px 14px 14px; background: rgba(0, 0, 0, .74); color: #fff; }
.sec-notice.v401 .nx401-cap time { color: #fff; }
.sec-notice.v402 .nx402 { list-style: none; margin: 0; padding: 0; display: grid; }
.sec-notice.v402 .nx402-row { display: flex; gap: 14px; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--line); color: inherit; text-decoration: none; min-width: 0; }
.sec-notice.v402 .nx402-th { flex: none; width: 84px; aspect-ratio: 1; border-radius: var(--radius); }
.sec-notice.v402 .nx402-txt { display: grid; gap: 4px; min-width: 0; }
.sec-notice.v403 .nx403 { display: grid; gap: 18px; }
@media (min-width: 760px) { .sec-notice.v403 .nx403 { grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); align-items: start; } }
.sec-notice.v403 .nx403-a, .sec-notice.v403 .nx403-s { display: grid; gap: 8px; min-width: 0; color: inherit; text-decoration: none; }
.sec-notice.v403 .nx403-bimg { aspect-ratio: 16 / 10; border-radius: var(--radius); }
.sec-notice.v403 .nx403-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.sec-notice.v403 .nx403-simg { aspect-ratio: 4 / 3; border-radius: var(--radius); }
.sec-notice.v404 .nx404 { display: grid; gap: 24px; }
@media (min-width: 760px) { .sec-notice.v404 .nx404 { grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr); align-items: start; gap: 40px; } }
.sec-notice.v404 .nx404-r { list-style: none; margin: 0; padding: 0; }
.sec-notice.v404 .nx404-r li { border-bottom: 1px solid var(--line); }
.sec-notice.v404 .nx404-row { display: flex; justify-content: space-between; gap: 14px; align-items: baseline; padding: 14px 0; color: inherit; text-decoration: none; min-width: 0; }
.sec-notice.v404 .nx404-t { min-width: 0; overflow-wrap: anywhere; }
.sec-notice.v404 .nx404-row time { flex: none; }
.sec-notice.v405 .nx405 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.sec-notice.v405 .nx405-c { position: relative; display: grid; gap: 10px; min-width: 0; padding: 12px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); color: inherit; text-decoration: none; }
.sec-notice.v405 .nx405-no { position: absolute; top: 20px; left: 20px; z-index: 1; padding: 2px 8px; border-radius: 999px; background: var(--surface); color: var(--text); font-size: .78rem; font-weight: 800; font-variant-numeric: tabular-nums; }
.sec-notice.v405 .nx405-img { aspect-ratio: 16 / 10; border-radius: calc(var(--radius) - 2px); }
.sec-notice.v405 .nx405-tx { display: grid; gap: 4px; }
.sec-notice.v406 .nx406 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
@media (max-width: 600px) { .sec-notice.v406 .nx406 { grid-template-columns: 1fr; } }
.sec-notice.v406 .nx406-c { display: grid; gap: 10px; min-width: 0; color: inherit; text-decoration: none; }
.sec-notice.v406 .nx406-img { aspect-ratio: 4 / 3; border-radius: var(--radius); }
.sec-notice.v406 .nx406-tx { display: grid; gap: 4px; }
.sec-notice.v407 .nx407 { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--text); }
.sec-notice.v407 .nx407-row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 14px 4px; border-bottom: 1px solid var(--line); color: inherit; text-decoration: none; }
@media (max-width: 600px) { .sec-notice.v407 .nx407-row { grid-template-columns: minmax(0, 1fr); gap: 6px; } }
.sec-notice.v407 .nx407-badge { padding: 2px 10px; border: 1px solid var(--text); border-radius: 999px; font-size: .78rem; font-weight: 700; white-space: nowrap; }
.sec-notice.v407 .nx407-t { min-width: 0; overflow-wrap: anywhere; }
.sec-notice.v408 .nx408 { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 14px; }
@media (max-width: 900px) { .sec-notice.v408 .nx408 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.sec-notice.v408 article { display: grid; gap: 10px; align-content: start; min-width: 0; }
.sec-notice.v408 .nx408-img { aspect-ratio: 4 / 3; border-radius: var(--radius); }
.sec-notice.v408 h4 { margin: 0; font-size: .95rem; overflow-wrap: anywhere; }
.sec-notice.v408 .nx408-btn { justify-self: start; display: inline-flex; align-items: center; min-height: 40px; margin-top: 8px; padding: 0 14px; border: 1px solid var(--text); border-radius: var(--btn-radius, 999px); color: var(--text); font-size: .85rem; font-weight: 700; text-decoration: none; }
.sec-notice.v409 .nx409 { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; }
@media (max-width: 900px) { .sec-notice.v409 .nx409 { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 600px) { .sec-notice.v409 .nx409 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.sec-notice.v409 .nx409-c { display: grid; gap: 8px; align-content: start; min-width: 0; min-height: 120px; padding: 14px; border: 1px solid var(--line); border-radius: var(--radius); color: inherit; text-decoration: none; }
.sec-notice.v409 .nx409-c b { font-size: .9rem; }
.sec-notice.v410 { --text: #fff; --muted: #c9ced8; --line: #3a3f4a; background: #14161b; color: #fff; }
.sec-notice.v410 .nx410 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
@media (max-width: 600px) { .sec-notice.v410 .nx410 { grid-template-columns: 1fr; } }
.sec-notice.v410 .nx410-c { display: grid; gap: 12px; min-width: 0; color: #fff; text-decoration: none; }
.sec-notice.v410 .nx410-img { aspect-ratio: 16 / 10; border-radius: var(--radius); }
.sec-notice.v410 .nx410-tx { display: grid; gap: 4px; }
.sec-notice.v411 { padding: 36px 28px; border-radius: var(--radius); background: var(--brand-soft); color: var(--text); }
.sec-notice.v411 .nx411 { display: grid; gap: 24px; }
@media (min-width: 760px) { .sec-notice.v411 .nx411 { grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); align-items: start; gap: 48px; } }
.sec-notice.v411 .nx411-r { list-style: none; margin: 0; padding: 0; }
.sec-notice.v411 .nx411-r li { border-top: 1px solid var(--line); }
.sec-notice.v411 .nx411-row { display: grid; gap: 4px; padding: 14px 0; min-width: 0; color: inherit; text-decoration: none; }
.sec-notice.v412 .nx412-track { display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 6px; }
.sec-notice.v412 .nx412-c { position: relative; flex: 0 0 min(78%, 320px); scroll-snap-align: start; display: grid; gap: 8px; align-content: start; min-width: 0; min-height: 132px; padding: 16px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); color: inherit; text-decoration: none; }
.sec-notice.v412 .nx412-no { position: absolute; top: 14px; right: 14px; color: var(--muted); font-size: .78rem; font-variant-numeric: tabular-nums; }
`;

const BOARD_CSS = `/* 자료실 413 (T-193) */
.sec-board.v413 .nx413 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
@media (max-width: 600px) { .sec-board.v413 .nx413 { grid-template-columns: 1fr; } }
.sec-board.v413 .nx413-c { display: grid; gap: 8px; min-width: 0; padding: 18px; border: 1px solid var(--line); border-radius: var(--radius); color: inherit; text-decoration: none; }
.sec-board.v413 .nx413-c b { overflow-wrap: anywhere; }
.sec-board.v413 .nx413-c p { margin: 0; color: var(--muted); font-size: .9rem; line-height: 1.55; }
.sec-board.v413 .nx413-f { display: flex; justify-content: space-between; gap: 8px; color: var(--muted); font-size: .8rem; }
.sec-board.v416 .nx416 { display: grid; gap: 24px; }
@media (min-width: 760px) { .sec-board.v416 .nx416 { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); align-items: start; gap: 32px; } }
.sec-board.v416 .nx416-card { display: grid; gap: 14px; padding: 18px; min-width: 0; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); color: inherit; text-decoration: none; }
.sec-board.v416 .nx416-img { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: calc(var(--radius) - 2px); background: var(--brand-soft); }
.sec-board.v416 .nx416-tx { display: grid; gap: 8px; }
.sec-board.v416 .nx416-tx b { overflow-wrap: anywhere; }
.sec-board.v416 .nx416-tx p { margin: 0; color: var(--muted); font-size: .9rem; line-height: 1.55; }
.sec-board.v416 .nx416-side ul { list-style: none; margin: 0; padding: 0; }
.sec-board.v416 .nx416-side li { border-bottom: 1px solid var(--line); }
.sec-board.v416 .nx416-row { display: grid; gap: 4px; padding: 12px 0; min-width: 0; color: inherit; text-decoration: none; }
.sec-board.v416 .nx416-row time { color: var(--muted); font-size: .8rem; }
.sec-board.v416 .nx-more { display: inline-flex; align-items: center; min-height: 44px; margin-top: 16px; padding: 0 22px; border: 1px solid var(--text); border-radius: var(--btn-radius, 999px); color: var(--text); font-weight: 700; text-decoration: none; }
`;

const POPUP_CSS = `/* 팝업 414 (T-193) */
.sec-popup.v414 .nx414-track { display: flex; gap: 14px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 6px; }
.sec-popup.v414 .nx414-c { position: relative; flex: 0 0 min(80%, 360px); scroll-snap-align: start; min-width: 0; color: inherit; text-decoration: none; }
.sec-popup.v414 .nx414-img { display: block; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; border-radius: var(--radius); background: var(--brand-soft); }
.sec-popup.v414 .nx414-cap { position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 14px 14px; background: rgba(0, 0, 0, .74); color: #fff; font-weight: 700; overflow-wrap: anywhere; border-radius: 0 0 var(--radius) var(--radius); }
.sec-popup.v414 .nx-more { display: inline-flex; align-items: center; min-height: 44px; margin-top: 16px; padding: 0 22px; border: 1px solid var(--text); border-radius: var(--btn-radius, 999px); color: var(--text); font-weight: 700; text-decoration: none; }
`;

const SUB_CSS = `/* 하위메뉴탭 415 (T-193) */
.sec-subtabs.v415 { background: #1c1f26; color: #fff; }
.sec-subtabs.v415 .nx415 { list-style: none; margin: 0; padding: 8px 0; display: flex; flex-direction: column; }
@media (max-width: 600px) { .sec-subtabs.v415 .nx415 { flex-direction: row; overflow-x: auto; } }
.sec-subtabs.v415 .nx415-a { display: block; padding: 12px 18px; border-left: 3px solid transparent; color: #fff; font-weight: 600; text-decoration: none; white-space: nowrap; }
.sec-subtabs.v415 .nx415-a:hover, .sec-subtabs.v415 .nx415-a:focus-visible { border-left-color: #ffd166; color: #ffd166; }
`;

// ═════════════════ 내보내기 ═════════════════
// 공지소식 35(sd 12828): 탭 공지 목록 + 옆 로그인 칸 배치 → 기존 404(왼쪽 제목·오른쪽 날짜 줄)와 같은 배치.
const covered = [
  { kind: '공지소식', cluster: 35, sd: 12828, brands: 2, by: '공지소식#404' },
];

export default {
  blocks: [],
  shapes: [
    { type: '공지소식', variants: NOTICE, css: NOTICE_CSS },
    { type: '자료실', variants: BOARD, css: BOARD_CSS },
    { type: '팝업', variants: POPUP, css: POPUP_CSS },
    { type: '하위메뉴탭', variants: SUB, css: SUB_CSS },
  ],
  covered,
};
