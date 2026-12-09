// T-104 2단계(한 학원 모양까지 전부) 묶음 (p17-review). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-138): 조사 영역 '후기' 군집 0~52 (53개) → 후기 모양 101~115.
// 모양(배치·칸 수·비율)만 참고했다. 실제 후기 글·학생 이름·사진·로고는 쓰지 않는다(내용은 학원.json 의 후기에서).
// 사진이 없는 자리는 이름 첫 글자·따옴표를 대표색 칸에 그린다. 빈 값은 그 조각을 빼고 그린다.
//
// 후기 군집 → 처리 (53개: 새 모양 15개가 15군집, 같은 모양 8, 제외 30)
//   새 모양: 0→101 1→102 2→103 4→104 8→105 10→106 23→107 25→108 27→109 32→110 34→111 42→112 44→113 47→114 48→115
//   같은 모양: 6→#14(별점·작성자 게시판 줄) 12→#14 13→#13 14→#7(사람 아이콘 줄 카드) 15→#3(한 줄 후기 칸)
//              22→#16 37→#15 38→#15(따옴표·꼬리표 카드 넘김, 팝업에 일부 가림)
//   제외: 3 제목 띠만 / 5 상단메뉴 / 7·45 영상 / 9·17·28·29·39·49·50 팝업 / 11·24 갤러리 / 16·33·51 학원소개
//         18·19·36·41 빈 캡처 / 20 띠배너 / 21 공지소식 / 26 게시판 글 보기 화면 / 30 메인배너 / 31 띠배너(광고)
//         35·43 특장점 / 40 하위메뉴 탭 / 46·52 합격실적
import { esc, safeUrl, isBlank } from '../../util.js';
import { list, str, stars, initial } from '../parts.js';

const 조 = (cluster, sd, brands = 1) => ({ kind: '후기', cluster, sd, brands });
const S = (p) => `shots/${p}.jpg`;

// ───────── 공용 조각 ─────────
const opt = (v, html) => (isBlank(v) ? '' : html);
const reviews = (c) => list(c.props.항목).map((r) => (typeof r === 'string' ? { 글: r } : r ?? {})).filter((r) => !isBlank(r.글));
const whoName = (r) => (isBlank(r.이름) ? '학부모' : str(r.이름));
const who = (r, cls = 'rv-who') => `<span class="${cls}">${esc(whoName(r))}</span>`;
const star = (r) => opt(r.별점, `<span class="stars" aria-label="별점 ${esc(r.별점)}">${stars(r.별점)}</span>`);
const tagList = (r) => (r.태그 ? [].concat(r.태그).filter((t) => !isBlank(t)).map(String) : []);
const tagChips = (r, cls = 'p17-tag') => tagList(r).map((t) => `<span class="${cls}">${esc(t)}</span>`).join('');
/** 제목이 없으면 글 앞부분(첫 문장, 최대 n자)을 제목처럼 */
const shortTitle = (r, n = 34) => {
  if (!isBlank(r.제목)) return str(r.제목);
  const s = str(r.글).split(/(?<=[.!?。])\s|\n/)[0];
  return s.length > n ? `${s.slice(0, n)}…` : s;
};
const pic = (r) => { const p = typeof r.사진 === 'string' ? r.사진 : r.사진?.그림; return isBlank(p) ? '' : p; };
/** 사진, 없으면 이름 첫 글자 칸 */
const face = (r, cls) => (pic(r)
  ? `<img class="${cls}" src="${esc(safeUrl(pic(r)))}" alt="" loading="lazy">`
  : `<span class="${cls} p17-ini" aria-hidden="true">${initial(whoName(r))}</span>`);
const linkTo = (href, text, cls = 'p17-more') => opt(href, `<a class="${cls}" href="${esc(safeUrl(href))}"${/^https?:/i.test(str(href)) ? ' rel="noopener"' : ''}>${esc(text)}<span aria-hidden="true"> →</span></a>`);
const label = (c, cls = 'p17-label') => opt(c.props.라벨, `<p class="${cls}">${esc(c.props.라벨)}</p>`);
const title = (c) => c.atom('제목', 2, { 글: c.props.제목 });
const intro = (c) => opt(c.props.소개, c.atom('본문', 1, { 글: c.props.소개 }));
const head = (c, cls = '') => `<div class="sec-head p17-head ${cls}">${label(c)}${title(c)}${intro(c)}</div>`;
/** 영역 버튼: 글자가 있어야 그린다 */
const button = (c, v = 1, cls = 'p17-btn') => opt(c.props.버튼글자, `<div class="${cls}">${c.atom('버튼', v, { 글자: c.props.버튼글자, 링크: c.props.버튼링크 || '#' })}</div>`);
const tone = (c, t) => (isBlank(c.props.바탕) ? t : '');
const pad2 = (n) => String(n).padStart(2, '0');
const hashId = (s) => { let h = 5381; for (const ch of s) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(36); };

// ───────── 101 번호 사연 카드 3장 (군집 0) ─────────
const rv101 = (c) => {
  const cards = reviews(c).map((r, i) => `<article class="p17-101-card"><p class="p17-101-no"><b>${pad2(i + 1)}</b>${tagList(r).length ? `<span>${esc(tagList(r).join(' · '))}</span>` : ''}</p><h3>${esc(shortTitle(r))}</h3><p class="p17-101-txt">${esc(r.글)}</p><footer>${star(r)}${who(r)}</footer>${linkTo(r.링크, '이야기 읽기', 'p17-101-more')}</article>`).join('');
  return c.wrap(`${head(c)}<div class="p17-101-grid">${cards}</div>${button(c, 2, 'p17-btn p17-btn-end')}`);
};

// ───────── 102 색 타일 제목 카드 (군집 1) ─────────
const rv102 = (c) => {
  const cards = reviews(c).map((r, i) => {
    const inner = `<div class="p17-102-tile t${i % 3}"><span class="p17-102-badge">후기</span><span class="p17-102-q" aria-hidden="true">“</span><p class="p17-102-h">${esc(shortTitle(r, 26))}</p><span class="p17-102-q e" aria-hidden="true">”</span></div><p class="p17-102-cap">${esc(whoName(r))}${tagList(r).length ? ` · ${esc(tagList(r).join(' · '))}` : ''}</p>`;
    return isBlank(r.링크) ? `<article class="p17-102-card">${inner}</article>` : `<a class="p17-102-card" href="${esc(safeUrl(r.링크))}">${inner}</a>`;
  }).join('');
  const more = isBlank(c.props.버튼링크) ? '' : `<a class="p17-102-all" href="${esc(safeUrl(c.props.버튼링크))}">${esc(isBlank(c.props.버튼글자) ? '더 보기' : c.props.버튼글자)} +</a>`;
  return c.wrap(`<div class="p17-102-top">${title(c)}${more}</div>${intro(c)}<div class="p17-102-track" tabindex="0" aria-label="후기 넘겨 보기">${cards}</div>`);
};

// ───────── 103 이름·별점 머리 카드 넘김 + 버튼 (군집 2) ─────────
const rv103 = (c) => {
  const cards = reviews(c).map((r) => `<article class="p17-103-card"><header><b>${esc(whoName(r))}</b>${star(r)}</header>${tagList(r).length || !isBlank(r.날짜) ? `<p class="p17-103-meta">${esc([...tagList(r), str(r.날짜)].filter(Boolean).join(' · '))}</p>` : ''}<p class="p17-103-txt">${esc(r.글)}</p></article>`).join('');
  return c.wrap(`${head(c)}<div class="p17-103-track" tabindex="0" aria-label="후기 넘겨 보기">${cards}</div>${button(c, 1, 'p17-btn p17-btn-c')}`);
};

// ───────── 104 색 머리판 + 겹친 글 카드 (군집 4) ─────────
const rv104 = (c) => {
  const cards = reviews(c).map((r) => `<article class="p17-104-card">${star(r)}<p>${esc(r.글)}</p><footer>${who(r)}</footer></article>`).join('');
  return c.wrap(`<div class="p17-104-board">${label(c)}${title(c)}${intro(c)}</div><div class="p17-104-grid">${cards}</div>${button(c, 1, 'p17-btn p17-btn-c')}`);
};

// ───────── 105 두 단 그림 목록 (군집 8) ─────────
const rv105 = (c) => {
  const all = linkTo(c.props.버튼링크, isBlank(c.props.버튼글자) ? '전체보기' : c.props.버튼글자, 'p17-105-all');
  const rows = reviews(c).map((r) => `<li>${pic(r) ? `<img class="p17-105-th" src="${esc(safeUrl(pic(r)))}" alt="" loading="lazy">` : `<span class="p17-105-th p17-105-q" aria-hidden="true">“</span>`}<div><h3>${esc(shortTitle(r, 28))}</h3><p>${esc(r.글)}</p><small>${esc(whoName(r))}${opt(r.날짜, ` · ${esc(r.날짜)}`)}</small></div></li>`).join('');
  return c.wrap(`<div class="p17-105-top"><div class="p17-105-t">${title(c)}${intro(c)}</div>${all}</div><ul class="p17-105-list">${rows}</ul>`);
};

// ───────── 106 색 바탕 알약 흐름 2줄 (군집 10) ─────────
const rv106 = (c) => {
  const rs = reviews(c);
  const pill = (r) => `<li><b>${esc(whoName(r))}</b>${tagList(r).length ? `<span>${esc(tagList(r).join(' · '))}</span>` : ''}<em>${esc(shortTitle(r, 24))}</em></li>`;
  const row = (arr, k) => (arr.length ? `<div class="p17-106-row r${k}"><ul>${arr.map(pill).join('')}</ul><ul aria-hidden="true">${arr.map(pill).join('')}</ul></div>` : '');
  const half = Math.ceil(rs.length / 2);
  const rows = rs.length < 4 ? row(rs, 0) + row([...rs].reverse(), 1) : row(rs.slice(0, half), 0) + row(rs.slice(half), 1);
  return c.wrap(`${head(c)}<div class="p17-106-flow">${rows}</div>${button(c, 1, 'p17-btn p17-btn-c')}`, tone(c, 'tone-brand'));
};

// ───────── 107 분류 칩 + 제목 카드 3장 (군집 23) ─────────
const rv107 = (c) => {
  const rs = reviews(c);
  const cats = [...new Set(rs.flatMap((r) => tagList(r).slice(0, 1)))];
  const id = `p17c${hashId(JSON.stringify(rs))}`;
  const chips = cats.length < 2 ? '' : [['전체', -1], ...cats.map((t, k) => [t, k])].map(([t, k]) => `<input type="radio" name="${id}" id="${id}-${k + 1}" class="p17-107-r"${k < 0 ? ' checked' : ''}><label for="${id}-${k + 1}">${esc(t)}</label>`).join('');
  const rules = cats.length < 2 ? '' : `<style>${cats.map((_, k) => `#${id}-${k + 1}:checked ~ .p17-107-grid > :not(.k${k})`).join(',')}{display:none}</style>`;
  const cards = rs.map((r) => {
    const k = cats.indexOf(tagList(r)[0]);
    return `<article class="p17-107-card${k >= 0 ? ` k${k}` : ''}"><h3>${esc(shortTitle(r))}</h3>${star(r)}<p>${esc(r.글)}</p><footer>${tagChips(r)}${who(r)}</footer></article>`;
  }).join('');
  // 분류 칩(라디오)과 카드 칸은 형제여야 ':checked ~' 로 거를 수 있다. 분류가 2개 미만이면 칩 없이 카드만.
  return c.wrap(`${head(c, 'p17-hc')}${rules}<div class="p17-107-box"${chips ? ' role="group" aria-label="분류별로 보기"' : ''}>${chips}<div class="p17-107-grid">${cards}</div></div>${button(c, 1, 'p17-btn p17-btn-c')}`);
};

// ───────── 108 어두운 바탕 점수 카드 (군집 25) ─────────
const rv108 = (c) => {
  const cards = reviews(c).map((r) => {
    const score = isBlank(r.점수) ? (isBlank(r.별점) ? '' : `${Number(r.별점).toFixed(1)}`) : str(r.점수);
    return `<article class="p17-108-card">${score ? `<div class="p17-108-score"><small>${isBlank(r.점수) ? '만족도' : '점수'}</small><b>${esc(score)}</b>${isBlank(r.점수) ? '<span>/ 5.0</span>' : ''}</div>` : ''}<h3>${esc(whoName(r))}</h3>${tagList(r).length ? `<p class="p17-108-tags">${tagChips(r)}</p>` : ''}<p class="p17-108-txt">${esc(r.글)}</p></article>`;
  }).join('');
  const all = linkTo(c.props.버튼링크, isBlank(c.props.버튼글자) ? '전체 후기 보기' : c.props.버튼글자, 'p17-108-all');
  return c.wrap(`${head(c, 'p17-hc')}<div class="p17-108-track" tabindex="0" aria-label="후기 넘겨 보기">${cards}</div>${all ? `<p class="p17-108-foot">${all}</p>` : ''}`, tone(c, 'dark'));
};

// ───────── 109 가운데 제목 + 큰 글씨 한 편 (군집 27) ─────────
const rv109 = (c) => {
  const [first, ...rest] = reviews(c);
  const big = `<figure class="p17-109-big"><blockquote>${esc(first.글)}</blockquote><figcaption>- ${esc(whoName(first))} 후기${opt(first.별점, ` ${star(first)}`)}</figcaption></figure>`;
  const more = rest.length ? `<ul class="p17-109-rest">${rest.map((r) => `<li>“${esc(shortTitle(r, 40))}” ${who(r)}</li>`).join('')}</ul>` : '';
  return c.wrap(`${head(c, 'p17-hc')}${big}${more}${button(c, 2, 'p17-btn p17-btn-c')}`);
};

// ───────── 110 분류 꼬리표 제목 목록 (군집 32) ─────────
const rv110 = (c) => {
  const rows = reviews(c).map((r) => `<li>${tagList(r).length ? `<span class="p17-110-cat">[${esc(tagList(r).join(' · '))}]</span>` : ''}<p>${esc(r.글)}</p><span class="p17-110-who">${esc(whoName(r))}</span></li>`).join('');
  const all = linkTo(c.props.버튼링크, isBlank(c.props.버튼글자) ? '더 많은 후기 보기' : c.props.버튼글자, 'p17-110-all');
  return c.wrap(`${head(c, 'p17-hc p17-110-h')}<ul class="p17-110-list">${rows}</ul>${all ? `<p class="p17-110-foot">${all}</p>` : ''}`);
};

// ───────── 111 얼굴 동그라미 + 인용 제목 카드 (군집 34) ─────────
const rv111 = (c) => {
  const cards = reviews(c).map((r) => `<article class="p17-111-card">${face(r, 'p17-111-face')}<div><h3>“${esc(shortTitle(r, 30))}”</h3><p>${esc(r.글)}</p><p class="p17-111-pill">${esc(tagList(r).length ? `${whoName(r)} · ${tagList(r).join(' · ')}` : whoName(r))}</p></div></article>`).join('');
  return c.wrap(`${head(c, 'p17-hc')}<div class="p17-111-grid">${cards}</div>${button(c, 1, 'p17-btn p17-btn-c')}`, tone(c, 'tone-cream'));
};

// ───────── 112 가운데 제목 + 표 목록 (군집 42) ─────────
const rv112 = (c) => {
  const rs = reviews(c);
  const hasTag = rs.some((r) => tagList(r).length);
  const hasStar = rs.some((r) => !isBlank(r.별점));
  const rows = rs.map((r) => `<tr>${hasTag ? `<td class="p17-112-cat" data-k="분류">${esc(tagList(r).join(' · ') || '-')}</td>` : ''}<td class="p17-112-txt" data-k="후기">${esc(r.글)}</td>${hasStar ? `<td class="p17-112-star" data-k="별점">${star(r) || '-'}</td>` : ''}<td class="p17-112-who" data-k="작성자">${esc(whoName(r))}</td></tr>`).join('');
  return c.wrap(`${head(c, 'p17-hc')}<div class="p17-112-wrap"><table class="p17-112-tbl"><thead><tr>${hasTag ? '<th scope="col">분류</th>' : ''}<th scope="col">후기</th>${hasStar ? '<th scope="col">별점</th>' : ''}<th scope="col">작성자</th></tr></thead><tbody>${rows}</tbody></table></div>${button(c, 2, 'p17-btn p17-btn-c')}`);
};

// ───────── 113 색 바탕 SNS 글 카드 넘김 (군집 44) ─────────
const rv113 = (c) => {
  const cards = reviews(c).map((r) => `<article class="p17-113-card"><header>${face(r, 'p17-113-face')}<div><b>${esc(whoName(r))}</b>${opt(r.날짜, `<small>${esc(r.날짜)}</small>`)}</div>${star(r)}</header>${pic(r) ? `<img class="p17-113-pic" src="${esc(safeUrl(pic(r)))}" alt="" loading="lazy">` : ''}<p>${esc(r.글)}</p>${tagList(r).length ? `<p class="p17-113-hash">${tagList(r).map((t) => `#${esc(t)}`).join(' ')}</p>` : ''}</article>`).join('');
  return c.wrap(`${head(c, 'p17-hc')}<div class="p17-113-track" tabindex="0" aria-label="후기 넘겨 보기">${cards}</div>${button(c, 1, 'p17-btn p17-btn-c')}`, tone(c, 'tone-brand'));
};

// ───────── 114 사진 옆 긴 후기 2단 (군집 47) ─────────
const rv114 = (c) => {
  const cards = reviews(c).map((r) => `<article class="p17-114-card">${face(r, 'p17-114-face')}<div class="p17-114-body"><h3>${esc(tagList(r).length ? `${tagList(r).join(' · ')} ` : '')}<u>${esc(whoName(r))}</u></h3>${isBlank(r.제목) ? '' : `<p class="p17-114-q">“${esc(r.제목)}”</p>`}${star(r)}<p class="p17-114-txt">${esc(r.글)}</p>${linkTo(r.링크, '더 많은 후기 보기', 'p17-114-more')}</div></article>`).join('');
  return c.wrap(`${head(c)}<div class="p17-114-grid">${cards}</div>${button(c, 2, 'p17-btn p17-btn-c')}`);
};

// ───────── 115 글 + 오른쪽 작은 그림 목록 (군집 48) ─────────
const rv115 = (c) => {
  const rows = reviews(c).map((r) => `<li><div class="p17-115-body"><p class="p17-115-meta">${esc(whoName(r))}${tagList(r).length ? ` / ${esc(tagList(r).join(' · '))}` : ''}${opt(r.별점, ` ${star(r)}`)}</p><h3>${esc(shortTitle(r, 40))}</h3><p class="p17-115-txt">${esc(r.글)}</p></div>${pic(r) ? `<img class="p17-115-th" src="${esc(safeUrl(pic(r)))}" alt="" loading="lazy">` : ''}</li>`).join('');
  return c.wrap(`${head(c, 'p17-hc')}<ul class="p17-115-list">${rows}</ul>${button(c, 2, 'p17-btn p17-btn-c')}`);
};

const CSS = `.sec-reviews .p17-label { margin: 0 0 10px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); color: var(--brand-text); }
.sec-reviews .p17-hc { text-align: center; }
.sec-reviews .p17-hc > * { margin-left: auto; margin-right: auto; }
.sec-reviews .p17-btn { margin-top: 28px; display: flex; }
.sec-reviews .p17-btn-c { justify-content: center; }
.sec-reviews .p17-btn-end { justify-content: flex-end; }
.sec-reviews .p17-tag { display: inline-block; padding: 2px 10px; border-radius: 99px; background: var(--brand-soft); color: var(--brand-text); font-size: 12px; font-weight: 600; }
.sec-reviews .p17-ini { display: inline-flex; align-items: center; justify-content: center; background: var(--brand-soft); color: var(--brand-text); font-weight: 800; }
.sec-reviews .p17-more { display: inline-flex; align-items: center; min-height: 44px; font-size: 14px; font-weight: 600; color: var(--brand-text); text-decoration: none; }
.sec-reviews [tabindex="0"]:focus-visible { outline: 2px solid var(--brand); outline-offset: 4px; }
/* 101 번호 사연 카드 */
.sec-reviews.v101 .p17-101-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
.sec-reviews.v101 .p17-101-card { display: flex; flex-direction: column; gap: 10px; padding: 22px 22px 8px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); min-width: 0; }
.sec-reviews.v101 .p17-101-no { margin: 0; display: flex; gap: 10px; align-items: baseline; font-size: 12px; color: var(--muted); }
.sec-reviews.v101 .p17-101-no b { color: var(--brand-text); }
.sec-reviews.v101 .p17-101-card h3 { margin: 0; font-size: 1.2rem; line-height: 1.45; word-break: keep-all; }
.sec-reviews.v101 .p17-101-txt { margin: 0; color: var(--muted); font-size: .92rem; }
.sec-reviews.v101 footer { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; font-size: .85rem; padding-bottom: 14px; border-bottom: 1px solid var(--line); margin-top: auto; }
.sec-reviews.v101 .p17-101-more { display: flex; justify-content: space-between; align-items: center; min-height: 44px; font-size: 13px; font-weight: 600; color: var(--text); text-decoration: none; }
/* 102 색 타일 제목 카드 */
.sec-reviews.v102 .p17-102-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.sec-reviews.v102 .p17-102-all { flex: none; padding: 4px 12px; border-radius: 99px; background: var(--muted); color: var(--surface); font-size: 12px; text-decoration: none; }
.sec-reviews.v102 .p17-102-track { display: flex; gap: 18px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 16px 0 8px; }
.sec-reviews.v102 .p17-102-card { flex: 0 0 min(260px, 78%); scroll-snap-align: start; color: inherit; text-decoration: none; }
.sec-reviews.v102 .p17-102-tile { position: relative; aspect-ratio: 16 / 10; border-radius: var(--radius); background: var(--brand); color: var(--brand-contrast); display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 16px 20px; }
.sec-reviews.v102 .p17-102-tile.t1 { background: var(--accent); color: var(--surface); }
.sec-reviews.v102 .p17-102-tile.t2 { background: var(--brand-soft); color: var(--brand-text); }
.sec-reviews.v102 .p17-102-badge { padding: 2px 12px; border-radius: 99px; background: var(--surface); color: var(--text); font-size: 12px; font-weight: 700; }
.sec-reviews.v102 .p17-102-q { font-size: 28px; line-height: .6; font-weight: 900; margin-top: 8px; }
.sec-reviews.v102 .p17-102-q.e { margin: 6px 0 0; }
.sec-reviews.v102 .p17-102-h { margin: 6px 0 0; font-size: 1.1rem; font-weight: 800; line-height: 1.35; word-break: keep-all; }
.sec-reviews.v102 .p17-102-cap { margin: 10px 0 0; text-align: center; font-size: .9rem; color: var(--muted); }
/* 103 이름·별점 머리 카드 넘김 */
.sec-reviews.v103 .p17-103-track { display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 6px 4px 14px; }
.sec-reviews.v103 .p17-103-card { flex: 0 0 min(300px, 84%); scroll-snap-align: start; background: var(--surface); border-radius: var(--radius); box-shadow: var(--shadow); padding: 20px; }
.sec-reviews.v103 .p17-103-card header { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.sec-reviews.v103 .p17-103-meta { margin: 4px 0 0; font-size: 12px; color: var(--muted); }
.sec-reviews.v103 .p17-103-txt { margin: 12px 0 0; font-size: .92rem; display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; }
/* 104 색 머리판 + 겹친 카드 */
.sec-reviews.v104 .p17-104-board { --text: var(--tone-brand-on); --muted: var(--tone-brand-muted); --brand-text: var(--tone-brand-on); --accent: var(--tone-brand-accent); background: var(--tone-brand-bg); color: var(--tone-brand-on); border-radius: var(--radius); padding: 48px 24px 96px; text-align: center; }
.sec-reviews.v104 .p17-104-board > * { margin-left: auto; margin-right: auto; }
.sec-reviews.v104 .p17-104-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin: -64px 24px 0; position: relative; }
.sec-reviews.v104 .p17-104-card { background: var(--surface); border-radius: var(--radius); box-shadow: var(--shadow); padding: 24px 20px; text-align: center; }
.sec-reviews.v104 .p17-104-card p { margin: 8px 0; }
.sec-reviews.v104 .p17-104-card footer { font-size: .85rem; }
/* 105 두 단 그림 목록 */
.sec-reviews.v105 .p17-105-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding-bottom: 14px; border-bottom: 2px solid var(--text); }
.sec-reviews.v105 .p17-105-t > * { margin: 0; }
.sec-reviews.v105 .p17-105-all { flex: none; display: inline-flex; align-items: center; min-height: 36px; padding: 0 14px; border: 1px solid var(--brand); border-radius: 99px; color: var(--brand-text); font-size: 13px; text-decoration: none; }
.sec-reviews.v105 .p17-105-list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 40px; }
.sec-reviews.v105 .p17-105-list li { display: flex; gap: 16px; padding: 18px 0; border-bottom: 1px solid var(--line); min-width: 0; }
.sec-reviews.v105 .p17-105-th { flex: none; width: 88px; height: 66px; border-radius: 6px; object-fit: cover; }
.sec-reviews.v105 .p17-105-q { display: flex; align-items: center; justify-content: center; background: var(--brand-soft); color: var(--brand-text); font-size: 36px; font-weight: 900; }
.sec-reviews.v105 .p17-105-list div { min-width: 0; }
.sec-reviews.v105 .p17-105-list h3 { margin: 0; font-size: 1rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sec-reviews.v105 .p17-105-list p { margin: 4px 0; font-size: .88rem; color: var(--muted); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sec-reviews.v105 .p17-105-list small { color: var(--muted); font-size: 12px; }
/* 106 색 바탕 알약 흐름 */
.sec-reviews.v106 .p17-106-flow { display: grid; gap: 14px; overflow: hidden; margin: 0 calc(-1 * var(--gap, 24px)); }
.sec-reviews.v106 .p17-106-row { display: flex; width: max-content; animation: p17flow 40s linear infinite; }
.sec-reviews.v106 .p17-106-row.r1 { animation-direction: reverse; margin-left: -120px; }
.sec-reviews.v106 .p17-106-flow:hover .p17-106-row { animation-play-state: paused; }
.sec-reviews.v106 .p17-106-row ul { list-style: none; margin: 0; padding: 0 14px 0 0; display: flex; gap: 14px; }
.sec-reviews.v106 .p17-106-row li { display: flex; align-items: center; gap: 12px; padding: 14px 24px; background: var(--surface); color: var(--text); border-radius: 99px; white-space: nowrap; font-size: .92rem; }
.sec-reviews.v106 .p17-106-row b { color: var(--brand-text); }
.sec-reviews.v106 .p17-106-row span { color: var(--muted); font-size: .82rem; }
.sec-reviews.v106 .p17-106-row em { font-style: normal; }
@keyframes p17flow { from { transform: translateX(0); } to { transform: translateX(-50%); } }
@media (prefers-reduced-motion: reduce) { .sec-reviews.v106 .p17-106-row { animation: none; } .sec-reviews.v106 .p17-106-flow { overflow-x: auto; } }
/* 107 분류 칩 + 제목 카드 */
.sec-reviews.v107 .p17-107-r { position: absolute; opacity: 0; pointer-events: none; }
.sec-reviews.v107 .p17-107-box label { display: inline-flex; align-items: center; min-height: 40px; padding: 0 18px; border-radius: 99px; background: var(--bg-alt); border: 1px solid var(--line); font-size: 14px; cursor: pointer; }
.sec-reviews.v107 .p17-107-r:checked + label { background: var(--text); color: var(--surface); border-color: var(--text); }
.sec-reviews.v107 .p17-107-r:focus-visible + label { outline: 2px solid var(--brand); outline-offset: 2px; }
.sec-reviews.v107 .p17-107-box { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
.sec-reviews.v107 .p17-107-grid { flex: 0 0 100%; margin-top: 16px; display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
.sec-reviews.v107 .p17-107-card { display: flex; flex-direction: column; gap: 8px; padding: 22px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
.sec-reviews.v107 .p17-107-card h3 { margin: 0; font-size: 1.05rem; line-height: 1.4; }
.sec-reviews.v107 .p17-107-card p { margin: 0; color: var(--muted); font-size: .9rem; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
.sec-reviews.v107 footer { margin-top: auto; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 8px 10px; border-radius: 8px; background: var(--bg-alt); font-size: .85rem; }
/* 108 어두운 바탕 점수 카드 */
.sec-reviews.v108 .p17-108-track { display: grid; grid-auto-flow: column; grid-auto-columns: calc((100% - 64px) / 5); gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 8px; }
.sec-reviews.v108 .p17-108-card { scroll-snap-align: start; background: var(--surface); border-radius: var(--radius); overflow: hidden; min-width: 0; }
.sec-reviews.v108 .p17-108-score { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; padding: 20px 16px; background: var(--brand-soft); }
.sec-reviews.v108 .p17-108-score small { width: 100%; font-size: 11px; font-weight: 700; color: var(--accent-text); letter-spacing: .04em; }
.sec-reviews.v108 .p17-108-score b { font-size: 2.2rem; line-height: 1; color: var(--text); }
.sec-reviews.v108 .p17-108-score span { color: var(--muted); font-size: .85rem; }
.sec-reviews.v108 .p17-108-card h3 { margin: 14px 16px 0; font-size: 1rem; }
.sec-reviews.v108 .p17-108-tags { margin: 8px 16px 0; display: flex; flex-wrap: wrap; gap: 4px; }
.sec-reviews.v108 .p17-108-txt { margin: 10px 16px 18px; font-size: .85rem; color: var(--muted); display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
.sec-reviews.v108 .p17-108-foot { margin: 20px 0 0; text-align: center; }
.sec-reviews.v108 .p17-108-all { display: inline-flex; align-items: center; min-height: 44px; color: var(--text); font-size: 14px; font-weight: 600; text-decoration: none; }
/* 109 큰 글씨 한 편 */
.sec-reviews.v109 .p17-109-big { margin: 0 auto; max-width: 880px; padding: 36px 0 28px; border-bottom: 1px solid var(--line); }
.sec-reviews.v109 blockquote { margin: 0; font-size: clamp(1.4rem, 3vw, 2rem); line-height: 1.6; font-weight: 500; word-break: keep-all; }
.sec-reviews.v109 figcaption { margin-top: 20px; color: var(--muted); font-size: 1.05rem; }
.sec-reviews.v109 .p17-109-rest { list-style: none; margin: 18px auto 0; padding: 0; max-width: 880px; display: grid; gap: 10px; color: var(--muted); font-size: .95rem; }
/* 110 분류 꼬리표 제목 목록 */
.sec-reviews.v110 .p17-110-h { padding-bottom: 14px; border-bottom: 2px solid var(--text); margin-bottom: 0; }
.sec-reviews.v110 .p17-110-list { list-style: none; margin: 0; padding: 0; }
.sec-reviews.v110 .p17-110-list li { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 16px; padding: 14px 4px; border-bottom: 1px solid var(--line); }
.sec-reviews.v110 .p17-110-cat { grid-column: 1 / -1; font-size: 12px; color: var(--brand-text); font-weight: 600; }
.sec-reviews.v110 .p17-110-list p { margin: 2px 0 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sec-reviews.v110 .p17-110-who { align-self: end; color: var(--muted); font-size: .85rem; white-space: nowrap; }
.sec-reviews.v110 .p17-110-foot { margin: 12px 0 0; text-align: center; }
.sec-reviews.v110 .p17-110-all { display: inline-flex; align-items: center; min-height: 44px; font-size: 13px; color: var(--muted); text-decoration: none; }
/* 111 얼굴 동그라미 + 인용 제목 카드 */
.sec-reviews.v111 .p17-111-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; }
.sec-reviews.v111 .p17-111-card { display: flex; gap: 16px; align-items: flex-start; padding: 20px; background: var(--surface); border-radius: var(--radius); box-shadow: var(--shadow); min-width: 0; }
.sec-reviews.v111 .p17-111-face { flex: none; width: 64px; height: 64px; border-radius: 50%; object-fit: cover; font-size: 22px; }
.sec-reviews.v111 .p17-111-card > div { min-width: 0; }
.sec-reviews.v111 .p17-111-card h3 { margin: 0; font-size: 1rem; line-height: 1.4; }
.sec-reviews.v111 .p17-111-card p { margin: 6px 0 0; font-size: .86rem; color: var(--muted); }
.sec-reviews.v111 .p17-111-pill { display: inline-block; margin-top: 10px !important; padding: 4px 14px; border-radius: 99px; background: var(--text); color: var(--surface) !important; font-size: 12px !important; }
/* 112 표 목록 */
.sec-reviews.v112 .p17-112-wrap { overflow-x: auto; }
.sec-reviews.v112 .p17-112-tbl { width: 100%; border-collapse: collapse; font-size: .9rem; border-top: 2px solid var(--text); }
.sec-reviews.v112 th { padding: 12px 10px; background: var(--bg-alt); font-weight: 600; border-bottom: 1px solid var(--line); white-space: nowrap; }
.sec-reviews.v112 td { padding: 14px 10px; border-bottom: 1px solid var(--line); text-align: center; vertical-align: middle; }
.sec-reviews.v112 td.p17-112-txt { text-align: left; }
.sec-reviews.v112 td.p17-112-cat, .sec-reviews.v112 td.p17-112-who, .sec-reviews.v112 td.p17-112-star { white-space: nowrap; color: var(--muted); }
/* 113 색 바탕 SNS 글 카드 */
.sec-reviews.v113 .p17-113-track { display: flex; gap: 18px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 4px 2px 12px; }
.sec-reviews.v113 .p17-113-card { flex: 0 0 min(260px, 80%); scroll-snap-align: start; background: var(--surface); color: var(--text); border-radius: 6px; padding: 16px; display: flex; flex-direction: column; gap: 10px; box-shadow: var(--shadow); }
.sec-reviews.v113 .p17-113-card header { display: flex; align-items: center; gap: 10px; }
.sec-reviews.v113 .p17-113-card header div { flex: 1; min-width: 0; display: grid; }
.sec-reviews.v113 .p17-113-card header b { font-size: .88rem; }
.sec-reviews.v113 .p17-113-card header small { font-size: 11px; color: var(--muted); }
.sec-reviews.v113 .stars { font-size: 11px; }
.sec-reviews.v113 .p17-113-face { flex: none; width: 36px; height: 36px; border-radius: 50%; object-fit: cover; font-size: 14px; }
.sec-reviews.v113 .p17-113-pic { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 4px; }
.sec-reviews.v113 .p17-113-card p { margin: 0; font-size: .86rem; display: -webkit-box; -webkit-line-clamp: 6; -webkit-box-orient: vertical; overflow: hidden; }
.sec-reviews.v113 .p17-113-hash { color: var(--brand-text); font-size: .8rem !important; }
/* 114 사진 옆 긴 후기 2단 */
.sec-reviews.v114 .p17-114-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
.sec-reviews.v114 .p17-114-card { display: flex; gap: 24px; padding: 28px; min-width: 0; border-bottom: 1px solid var(--line); }
.sec-reviews.v114 .p17-114-card:nth-child(odd) { border-right: 1px solid var(--line); }
.sec-reviews.v114 .p17-114-face { flex: none; width: 128px; height: 156px; border-radius: 10px; object-fit: cover; font-size: 44px; }
.sec-reviews.v114 .p17-114-body { min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.sec-reviews.v114 .p17-114-card h3 { margin: 0; font-size: 1.05rem; font-weight: 500; }
.sec-reviews.v114 .p17-114-card h3 u { font-weight: 800; text-underline-offset: 4px; }
.sec-reviews.v114 .p17-114-q { margin: 0; color: var(--accent-text); font-weight: 700; font-size: .95rem; }
.sec-reviews.v114 .p17-114-txt { margin: 0; font-size: .9rem; color: var(--muted); }
.sec-reviews.v114 .p17-114-more { align-self: flex-end; display: inline-flex; align-items: center; min-height: 36px; padding: 0 14px; border: 1px solid var(--line); border-radius: 99px; font-size: 12px; color: var(--text); text-decoration: none; }
/* 115 글 + 오른쪽 작은 그림 목록 */
.sec-reviews.v115 .p17-115-list { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--line); }
.sec-reviews.v115 .p17-115-list li { display: flex; gap: 20px; align-items: flex-start; padding: 20px 4px; border-bottom: 1px solid var(--line); }
.sec-reviews.v115 .p17-115-body { flex: 1; min-width: 0; }
.sec-reviews.v115 .p17-115-meta { margin: 0; font-size: 12px; color: var(--muted); }
.sec-reviews.v115 .p17-115-meta .stars { font-size: 11px; }
.sec-reviews.v115 .p17-115-body h3 { margin: 4px 0 6px; font-size: 1rem; }
.sec-reviews.v115 .p17-115-txt { margin: 0; font-size: .88rem; color: var(--muted); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.sec-reviews.v115 .p17-115-th { flex: none; width: 112px; height: 84px; border-radius: 8px; object-fit: cover; }
@media (max-width: 720px) {
  .sec-reviews.v104 .p17-104-board { padding: 36px 18px 80px; }
  .sec-reviews.v104 .p17-104-grid { margin: -56px 12px 0; }
  .sec-reviews.v105 .p17-105-list { grid-template-columns: minmax(0, 1fr); }
  .sec-reviews.v105 .p17-105-th { width: 64px; height: 52px; font-size: 26px; }
  .sec-reviews.v106 .p17-106-row li { padding: 10px 18px; font-size: .85rem; }
  .sec-reviews.v108 .p17-108-track { grid-auto-columns: 72%; }
  .sec-reviews.v111 .p17-111-grid { grid-template-columns: minmax(0, 1fr); }
  .sec-reviews.v111 .p17-111-face { width: 52px; height: 52px; font-size: 18px; }
  .sec-reviews.v112 thead { display: none; }
  .sec-reviews.v112 .p17-112-tbl, .sec-reviews.v112 tbody, .sec-reviews.v112 tr, .sec-reviews.v112 td { display: block; }
  .sec-reviews.v112 tr { padding: 12px 4px; border-bottom: 1px solid var(--line); }
  .sec-reviews.v112 td { border: 0; padding: 2px 0; text-align: left; }
  .sec-reviews.v112 td.p17-112-txt { padding: 4px 0; color: var(--text); }
  .sec-reviews.v112 td.p17-112-cat, .sec-reviews.v112 td.p17-112-who, .sec-reviews.v112 td.p17-112-star { display: inline-block; margin-right: 10px; font-size: .82rem; }
  .sec-reviews.v114 .p17-114-grid { grid-template-columns: minmax(0, 1fr); }
  .sec-reviews.v114 .p17-114-card { gap: 16px; padding: 20px; border-right: 0 !important; }
  .sec-reviews.v114 .p17-114-face { width: 76px; height: 92px; font-size: 28px; }
  .sec-reviews.v115 .p17-115-th { width: 76px; height: 60px; }
}`;

export default {
  blocks: [],
  shapes: [
    {
      type: '후기',
      variants: [
        { id: 101, name: '번호 사연 카드 3장', 묶음: '카드', usage: 12, source: S('6a3899535172/p0_s13'), 조사: [조(0, 5817, 12)], html: rv101 },
        { id: 102, name: '색 타일 제목 카드', 묶음: '넘김', usage: 12, source: 'shots2/0624fab02b3a/pg163_n09.jpg', 조사: [조(1, 1192, 12)], html: rv102 },
        { id: 103, name: '이름·별점 카드 넘김', 묶음: '넘김', usage: 5, source: S('047b5c52eeb7/p0_s07'), 조사: [조(2, 5368, 5)], html: rv103 },
        { id: 104, name: '색 머리판 + 겹친 카드', 묶음: '색 바탕', usage: 2, source: S('21180ac7cd53/p2_s07'), 조사: [조(4, 831, 2)], html: rv104 },
        { id: 105, name: '두 단 그림 목록', 묶음: '목록형', usage: 2, source: S('0bb492ba2330/p0_s06'), 조사: [조(8, 4220, 2)], html: rv105 },
        { id: 106, name: '색 바탕 알약 흐름', 묶음: '색 바탕', usage: 2, source: S('6819686d0929/p0_s06'), 조사: [조(10, 5221, 2)], html: rv106 },
        { id: 107, name: '분류 칩 + 제목 카드', 묶음: '카드', usage: 1, source: S('6ceb270123c9/p0_s04'), 조사: [조(23, 1128)], html: rv107 },
        { id: 108, name: '어두운 점수 카드 5칸', 묶음: '색 바탕', usage: 1, source: S('4ef278ba3beb/p0_s04'), 조사: [조(25, 1161)], html: rv108 },
        { id: 109, name: '큰 글씨 후기 한 편', 묶음: '가운데 강조', usage: 1, source: S('e09b7804e72f/p0_s15'), 조사: [조(27, 2326)], html: rv109 },
        { id: 110, name: '분류 꼬리표 제목 목록', 묶음: '목록형', usage: 1, source: S('3d2b5ec0681d/p0_s08'), 조사: [조(32, 2805)], html: rv110 },
        { id: 111, name: '얼굴 동그라미 인용 카드', 묶음: '카드', usage: 1, source: S('d73b6aead39a/p0_s03'), 조사: [조(34, 4768)], html: rv111 },
        { id: 112, name: '가운데 제목 + 표 목록', 묶음: '목록형', usage: 1, source: S('493c44088989/p1_s03'), 조사: [조(42, 5664)], html: rv112 },
        { id: 113, name: '색 바탕 글 카드 넘김', 묶음: '넘김', usage: 1, source: S('f48641f2612f/p0_s05'), 조사: [조(44, 6013)], html: rv113 },
        { id: 114, name: '사진 옆 긴 후기 2단', 묶음: '좌우 나눔', usage: 1, source: S('661831e0b937/p2_s11'), 조사: [조(47, 6500)], html: rv114 },
        { id: 115, name: '글 + 오른쪽 그림 목록', 묶음: '목록형', usage: 1, source: S('dabe3a722467/p2_s06'), 조사: [조(48, 6651)], html: rv115 },
      ],
      css: CSS,
    },
  ],
  covered: [
    // 같은 모양
    { ...조(6, 2656, 2), by: '후기#14' },
    { ...조(12, 2594), by: '후기#14' },
    { ...조(13, 1853), by: '후기#13' },
    { ...조(14, 2618), by: '후기#7' },
    { ...조(15, 5352), by: '후기#3' },
    { ...조(22, 1118), by: '후기#16' },
    { ...조(37, 4986), by: '후기#15' },
    { ...조(38, 5261), by: '후기#15' },
    // 제외
    { ...조(3, 5672, 3), by: '제외:제목 띠만(후기 칸 없음)' },
    { ...조(5, 992, 2), by: '제외:다른 영역(상단메뉴)' },
    { ...조(7, 2739, 2), by: '제외:다른 영역(영상)' },
    { ...조(9, 5117, 2), by: '제외:팝업' },
    { ...조(11, 6599, 2), by: '제외:다른 영역(갤러리·소식)' },
    { ...조(16, 5928), by: '제외:다른 영역(학원소개)' },
    { ...조(17, 7109), by: '제외:팝업' },
    { ...조(18, 995), by: '제외:빈 캡처' },
    { ...조(19, 1068), by: '제외:빈 캡처' },
    { ...조(20, 433), by: '제외:다른 영역(띠배너)' },
    { ...조(21, 570), by: '제외:다른 영역(공지소식)' },
    { ...조(24, 1160), by: '제외:다른 영역(갤러리)' },
    { ...조(26, 1564), by: '제외:게시판 글 보기 화면' },
    { ...조(28, 2451), by: '제외:팝업' },
    { ...조(29, 2528), by: '제외:팝업' },
    { ...조(30, 2557), by: '제외:다른 영역(메인배너)' },
    { ...조(31, 2749), by: '제외:다른 영역(띠배너)' },
    { ...조(33, 4362), by: '제외:다른 영역(학원소개)' },
    { ...조(35, 4805), by: '제외:다른 영역(특장점)' },
    { ...조(36, 4914), by: '제외:빈 캡처' },
    { ...조(39, 5588), by: '제외:팝업' },
    { ...조(40, 5597), by: '제외:다른 영역(하위메뉴 탭)' },
    { ...조(41, 5663), by: '제외:빈 캡처' },
    { ...조(43, 5809), by: '제외:다른 영역(특장점)' },
    { ...조(45, 6413), by: '제외:다른 영역(영상)' },
    { ...조(46, 6415), by: '제외:다른 영역(합격실적)' },
    { ...조(49, 7101), by: '제외:팝업' },
    { ...조(50, 7106), by: '제외:팝업' },
    { ...조(51, 7298), by: '제외:다른 영역(학원소개)' },
    { ...조(52, 7405), by: '제외:다른 영역(합격실적)' },
  ],
};
