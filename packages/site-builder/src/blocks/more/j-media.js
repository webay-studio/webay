// T-104 모양 늘리기 묶음 (j-media). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md.
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// T-115 (모양 늘리기 J: 영상·갤러리·지도)
//   영상 13~16 · 갤러리 13~16 · 지도 12~15
// 근거: analysis2/variants_r0.12.json kinds['영상'·'갤러리'·'지도'].
//   영상 반복 군집 12개 — 건너뜀: 0(제목+영상 한 편 = 1·8) · 2(두 칸 = 5) · 3(제목 목록 = 7) · 5(가운데 제목+영상 = 8)
//     · 6(사진 넘김 = 3) · 8(가운데 = 8) · 11(배너 속 영상 = 4). 새로: 9 → 13, 7 → 14, 10·1 → 15, brands=1 의 23 → 16.
//   갤러리 반복 군집 12개 — 건너뜀: 0(격자 = 1·9) · 1(한 줄 = 7) · 2·4(글 설명 = 6) · 3·9(넘김 = 2) · 7(4칸 = 10) · 8(큰+작은 = 3) · 11(3칸 = 11).
//     새로: 6 → 13, 5 → 14, 10 → 16, brands=1 의 15 → 15.
//   지도 반복 군집 11개 — 건너뜀: 0(글만 = 3·5) · 1(안내 칸 = 4·6) · 2(지도 크게 = 1) · 4(2칸 = 2) · 6(지도 배경 = 7)
//     · 7·8(표 = 11) · 9(아이콘 = 10) · 10(칸 = 6). 새로: 3 → 13, 5 → 15, brands=1 의 12 → 12, 13 → 14.
// 지도는 외부 지도 삽입 없이 기존 방식(주소 상자·약도 그림 + 지도 바로가기 링크)만 쓴다.
// 배치·비율·여백만 참고했다. 색·글꼴·모서리는 CSS 변수만 쓴다. 빈 값이면 그 조각은 그리지 않는다.
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { list, str, photos, img, youtubeId } from '../parts.js';

// ── 공용 조각 ──────────────────────────────────────────────
const brs = (s) => esc(s).replace(/\r?\n/g, '<br>');
const ext = (href) => (/^https?:/i.test(str(href)) ? ' rel="noopener"' : '');
const intro = (c) => (isBlank(c.props.소개) ? c.academy?.소개 : c.props.소개);
/** 제목 + 소개(비면 학원 소개) */
const head = (c, cls = '') => `<div class="sec-head ${cls}">${c.atom('제목', 2, { 글: c.props.제목 })}${isBlank(intro(c)) ? '' : c.atom('본문', 1, { 글: intro(c) })}</div>`;
/** 제목만 */
const headOnly = (c, cls = '') => `<div class="sec-head ${cls}">${c.atom('제목', 2, { 글: c.props.제목 })}</div>`;

// ── 영상 ──────────────────────────────────────────────
const videos = (p) => list(p.항목).map((v) => (typeof v === 'string' ? { 주소: v, 제목: '' } : v ?? {})).filter((v) => !isBlank(v.주소));
const vTitle = (v) => str(v.제목).trim() || '수업 영상';
const vBox = (v) => {
  const id = youtubeId(v.주소);
  return id
    ? `<div class="vd"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(vTitle(v))}" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`
    : `<a class="vd vd-link" href="${esc(safeUrl(v.주소))}"${ext(v.주소)}>▶ ${esc(vTitle(v))}</a>`;
};
const vLink = (v) => `<a href="${esc(safeUrl(v.주소))}"${ext(v.주소)}><span class="jm-play" aria-hidden="true">▶</span><span>${esc(vTitle(v))}</span></a>`;

const videoShapes = [
  {
    id: 13, name: '큰 영상 + 옆 제목 목록', 묶음: '좌우 나눔', usage: 2, source: 'shots/fdc523231f16/p0_s03.jpg',
    html: (c) => {
      const vs = videos(c.props);
      return c.wrap(`${headOnly(c)}<div class="jm-vlist">${vBox(vs[0])}<ol>${vs.slice(0, 6).map((v) => `<li>${vLink(v)}</li>`).join('')}</ol></div>`);
    },
  },
  {
    id: 14, name: '어두운 바탕 한 편', 묶음: '어두운 바탕', usage: 2, source: 'shots/63777222a374/p0_s00.jpg',
    html: (c) => {
      const v = videos(c.props)[0];
      return c.wrap(`${head(c, 'jm-center')}<div class="jm-vframe">${vBox(v)}${isBlank(v.제목) ? '' : `<p>${esc(v.제목)}</p>`}</div>`, 'jm-dark');
    },
  },
  {
    id: 15, name: '가로로 넘기는 영상', 묶음: '넘기기', usage: 2, source: 'shots/74109f29a4a3/p1_s01.jpg',
    html: (c) => c.wrap(`${headOnly(c)}<div class="jm-vslide">${videos(c.props).map((v) => `<figure>${vBox(v)}${isBlank(v.제목) ? '' : `<figcaption>${esc(v.제목)}</figcaption>`}</figure>`).join('')}</div>${videos(c.props).length > 1 ? '<p class="jm-hint" aria-hidden="true">← 옆으로 넘겨 보세요 →</p>' : ''}`),
  },
  {
    id: 16, name: '왼쪽 글 · 오른쪽 영상', 묶음: '좌우 나눔', usage: 1, source: 'shots/e64398f54173/p0_s03.jpg',
    html: (c) => {
      const vs = videos(c.props);
      const rest = vs.slice(1, 5);
      return c.wrap(`<div class="jm-vtext"><div>${head(c)}${rest.length ? `<ul>${rest.map((v) => `<li>${vLink(v)}</li>`).join('')}</ul>` : ''}</div>${vBox(vs[0])}</div>`);
    },
  },
];
const VIDEO_CSS = `.sec-video .jm-play { color: var(--brand); font-size: .8em; }
.sec-video.v13 .jm-vlist { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr); gap: 24px; align-items: start; }
.sec-video.v13 ol { list-style: none; margin: 0; padding: 0; border-top: 2px solid var(--text); counter-reset: jmv; }
.sec-video.v13 li { border-bottom: 1px solid var(--line); counter-increment: jmv; }
.sec-video.v13 li a { display: flex; gap: 10px; align-items: baseline; padding: 14px 4px; color: inherit; text-decoration: none; font-weight: 600; }
.sec-video.v13 li a::before { content: counter(jmv, decimal-leading-zero); color: var(--muted); font-size: .8rem; font-weight: 700; }
.sec-video.v13 li a .jm-play { display: none; }
.sec-video.v13 li:first-child a { color: var(--brand); }
.sec-video.jm-dark { background: var(--dark-bg); color: var(--dark-text); }
.sec-video.jm-dark h2, .sec-video.jm-dark h3 { color: var(--dark-text); }
.sec-video.jm-dark .sec-head p { color: var(--dark-muted); }
.sec-video .jm-center { text-align: center; }
.sec-video.v14 .jm-vframe { max-width: 900px; margin: 0 auto; padding: 12px; background: var(--dark-surface); border-radius: var(--radius); }
.sec-video.v14 .jm-vframe p { margin: 12px 4px 2px; color: var(--dark-muted); font-size: .92rem; }
.sec-video.v15 .jm-vslide { display: flex; gap: 18px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 8px; }
.sec-video.v15 .jm-vslide figure { flex: 0 0 min(520px, 82%); scroll-snap-align: start; margin: 0; }
.sec-video.v15 .jm-hint { margin: 8px 0 0; text-align: center; color: var(--muted); font-size: .82rem; }
.sec-video.v16 .jm-vtext { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr); gap: 36px; align-items: center; }
.sec-video.v16 .jm-vtext ul { list-style: none; margin: 18px 0 0; padding: 0; }
.sec-video.v16 .jm-vtext li a { display: flex; gap: 8px; padding: 8px 0; border-bottom: 1px dashed var(--line); color: inherit; text-decoration: none; font-size: .95rem; }
@media (max-width: 720px) {
  .sec-video.v13 .jm-vlist, .sec-video.v16 .jm-vtext { grid-template-columns: 1fr; gap: 18px; }
  .sec-video.v14 .jm-vframe { padding: 6px; }
}`;

// ── 갤러리 ──────────────────────────────────────────────
const cap = (p) => (isBlank(p.설명) ? '' : `<figcaption>${esc(p.설명)}</figcaption>`);
const galleryShapes = [
  {
    id: 13, name: '사진 세 장 + 옆 글', 묶음: '좌우 나눔', usage: 4, source: 'shots/5e64c6a07d48/p0_s09.jpg',
    html: (c) => {
      const ps = photos(c.props.항목).slice(0, 3);
      const caps = photos(c.props.항목).filter((p) => !isBlank(p.설명)).slice(0, 4);
      return c.wrap(`<div class="jm-gside"><div class="jm-gtrio n${ps.length}">${ps.map((p) => `<figure>${img(p)}${isBlank(p.설명) ? '' : `<span class="jm-tag">${esc(p.설명)}</span>`}</figure>`).join('')}</div><div class="jm-gtext">${head(c)}${caps.length ? `<ul>${caps.map((p) => `<li>${esc(p.설명)}</li>`).join('')}</ul>` : ''}</div></div>`);
    },
  },
  {
    id: 14, name: '가운데 큰 사진 넘김', 묶음: '넘기기', usage: 5, source: 'shots/047b5c52eeb7/p2_s09.jpg',
    html: (c) => {
      const ps = photos(c.props.항목);
      return c.wrap(`${headOnly(c, 'jm-gtitle')}<div class="jm-gcenter">${ps.map((p, i) => `<figure>${img(p)}<span class="jm-count">${i + 1} / ${ps.length}</span>${cap(p)}</figure>`).join('')}</div>`);
    },
  },
  {
    id: 15, name: '빈틈 없는 3칸 사진 벽', 묶음: '사진 격자', usage: 1, source: 'shots/08a1443f582b/p0_s06.jpg',
    html: (c) => c.wrap(`${headOnly(c)}<div class="jm-gwall">${photos(c.props.항목).map((p) => `<figure>${img(p)}${cap(p)}</figure>`).join('')}</div>`),
  },
  {
    id: 16, name: '어두운 바탕 두 칸', 묶음: '어두운 바탕', usage: 3, source: 'shots/6d5fad4969b7/p0_s06.jpg',
    html: (c) => c.wrap(`${head(c)}<div class="jm-gdark">${photos(c.props.항목).map((p) => `<figure>${img(p)}${cap(p)}</figure>`).join('')}</div>`, 'jm-dark'),
  },
];
const GALLERY_CSS = `.sec-gallery.v13 .jm-gside { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 40px; align-items: center; }
.sec-gallery.v13 .jm-gtrio { display: grid; grid-template-columns: 1.2fr 1fr; grid-template-rows: 1fr 1fr; gap: 10px; }
.sec-gallery.v13 .jm-gtrio figure:first-child { grid-row: span 2; }
.sec-gallery.v13 .jm-gtrio.n1, .sec-gallery.v13 .jm-gtrio.n2 { grid-template-rows: auto; }
.sec-gallery.v13 .jm-gtrio.n1 { grid-template-columns: 1fr; }
.sec-gallery.v13 .jm-gtrio.n2 figure:first-child { grid-row: auto; }
.sec-gallery.v13 .jm-gtrio img { height: 100%; aspect-ratio: 4 / 3; }
.sec-gallery.v13 .jm-gtrio figure:first-child img { aspect-ratio: 3 / 4; }
.sec-gallery.v13 .jm-gtrio.n1 figure:first-child img, .sec-gallery.v13 .jm-gtrio.n2 figure:first-child img { aspect-ratio: 4 / 3; }
.sec-gallery.v13 .jm-tag { position: absolute; left: 8px; bottom: 8px; padding: 2px 8px; border-radius: 999px; background: rgba(0, 0, 0, .55); color: var(--dark-text); font-size: .75rem; }
.sec-gallery.v13 .jm-gtext ul { list-style: none; margin: 16px 0 0; padding: 0; display: grid; gap: 8px; }
.sec-gallery.v13 .jm-gtext li::before { content: '✔'; color: var(--brand); margin-right: 8px; font-weight: 700; }
.sec-gallery .jm-gtitle { text-align: center; }
.sec-gallery .jm-gtitle::after { content: ''; display: block; width: 40px; height: 2px; margin: 14px auto 0; background: var(--text); }
.sec-gallery.v14 .jm-gcenter { display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 0 12% 8px; scroll-padding: 0 12%; }
.sec-gallery.v14 .jm-gcenter figure { flex: 0 0 76%; scroll-snap-align: center; }
.sec-gallery.v14 .jm-gcenter img { aspect-ratio: 16 / 9; }
.sec-gallery.v14 .jm-count { position: absolute; right: 12px; top: 12px; padding: 2px 10px; border-radius: 999px; background: var(--surface); color: var(--text); font-size: .78rem; font-weight: 700; }
.sec-gallery.v15 .jm-gwall { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; }
.sec-gallery.v15 .jm-gwall img { aspect-ratio: 1 / 1; border-radius: 0; }
.sec-gallery.v15 .jm-gwall figcaption { position: absolute; inset: auto 0 0 0; margin: 0; padding: 18px 10px 8px; background: linear-gradient(transparent, rgba(0, 0, 0, .6)); color: var(--dark-text); font-size: .82rem; opacity: 0; transition: opacity .2s; }
.sec-gallery.v15 .jm-gwall figure:hover figcaption, .sec-gallery.v15 .jm-gwall figure:focus-within figcaption { opacity: 1; }
.sec-gallery.jm-dark { background: var(--dark-bg); color: var(--dark-text); }
.sec-gallery.jm-dark h2, .sec-gallery.jm-dark h3 { color: var(--dark-text); }
.sec-gallery.jm-dark .sec-head p, .sec-gallery.jm-dark figcaption { color: var(--dark-muted); }
.sec-gallery.v16 .jm-gdark { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
.sec-gallery.v16 .jm-gdark figure { background: var(--dark-surface); border-radius: var(--radius); padding: 12px; }
.sec-gallery.v16 .jm-gdark img { aspect-ratio: 16 / 10; }
.sec-gallery.v16 .jm-gdark figcaption { margin: 10px 4px 2px; }
@media (max-width: 720px) {
  .sec-gallery.v13 .jm-gside { grid-template-columns: 1fr; gap: 20px; }
  .sec-gallery.v14 .jm-gcenter { padding: 0 6% 8px; scroll-padding: 0 6%; }
  .sec-gallery.v14 .jm-gcenter figure { flex-basis: 88%; }
  .sec-gallery.v15 .jm-gwall { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-gallery.v15 .jm-gwall figcaption { opacity: 1; }
  .sec-gallery.v16 .jm-gdark { grid-template-columns: 1fr; gap: 14px; }
}`;

// ── 지도 ──────────────────────────────────────────────
// 지도 바로가기(외부 지도 삽입 없음): 약도 그림이 있으면 그림, 없으면 주소 상자
const mapHref = (c) => esc(safeUrl(c.props.지도링크));
const mapBox = (c, cls = '') => (isBlank(c.props.지도그림)
  ? `<a class="mp-box ${cls}" href="${mapHref(c)}" rel="noopener"><span>📍 ${esc(c.academy.주소)}</span><em>지도 열기 ›</em></a>`
  : `<a class="mp-box ${cls}" href="${mapHref(c)}" rel="noopener">${img({ 그림: c.props.지도그림, 설명: '약도' })}</a>`);
const facts = (c, keys = ['주소', '전화', '운영시간', '교통']) => keys
  .map((k) => [k, k === '교통' ? c.props.교통 : c.academy?.[k]]).filter(([, v]) => !isBlank(v));
const ICON = { 주소: '📍', 전화: '📞', 운영시간: '🕒', 교통: '🚌' };
const factVal = (k, v) => (k === '전화' ? `<a href="${esc(telHref(v))}">${esc(v)}</a>` : brs(v));
const btns = (c) => `<div class="jm-btns"><a class="a-btn fill" href="${mapHref(c)}" rel="noopener">길찾기</a>${isBlank(c.academy?.전화) ? '' : `<a class="a-btn line" href="${esc(telHref(c.academy.전화))}">전화하기</a>`}</div>`;
/** 교통 글: 줄마다 한 칸. "버스: …" 처럼 쓰면 앞말이 칸 제목 */
const ways = (c) => str(c.props.교통).split(/\r?\n/).map((s) => s.trim()).filter(Boolean).map((s) => {
  const m = /^([^:：]{1,12})[:：]\s*(.+)$/.exec(s);
  return m ? { 제목: m[1], 글: m[2] } : { 제목: '', 글: s };
});

const mapShapes = [
  {
    id: 12, name: '어두운 글 + 오른쪽 지도', 묶음: '어두운 바탕', usage: 1, source: 'shots/ca9183edc47c/p1_s10.jpg',
    html: (c) => c.wrap(`<div class="jm-msplit"><div class="jm-mtext">${head(c)}<dl>${facts(c).map(([k, v]) => `<div><dt>${k}</dt><dd>${factVal(k, v)}</dd></div>`).join('')}</dl>${btns(c)}</div>${mapBox(c)}</div>`, 'jm-dark'),
  },
  {
    id: 13, name: '한 줄 정보 + 아래 큰 지도', 묶음: '지도 크게', usage: 3, source: 'shots/333de62d7cf3/p2_s01.jpg',
    html: (c) => {
      const way = facts(c, ['교통']);
      return c.wrap(`${headOnly(c)}<ul class="jm-mline">${facts(c, ['주소', '전화', '운영시간']).map(([k, v]) => `<li><span aria-hidden="true">${ICON[k]}</span><b>${k}</b>${factVal(k, v)}</li>`).join('')}</ul>${mapBox(c, 'jm-mwide')}${way.length ? `<p class="jm-mway">${ICON.교통} ${brs(way[0][1])}</p>` : ''}`);
    },
  },
  {
    id: 14, name: '정보 카드 쌓기 + 지도', 묶음: '좌우 나눔', usage: 1, source: 'shots/88a5974c225c/p0_s19.jpg',
    html: (c) => c.wrap(`${head(c, 'jm-mhead')}<div class="jm-mstack"><div><div class="jm-mcards">${facts(c).map(([k, v], i) => `<div class="jm-mcard${i === 0 ? ' first' : ''}"><small>${k}</small><strong>${factVal(k, v)}</strong></div>`).join('')}</div>${btns(c)}</div><div class="jm-mframe">${mapBox(c)}</div></div>`),
  },
  {
    id: 15, name: '지도 + 교통편 칸', 묶음: '지도 크게', usage: 2, source: 'shots/79f61c2443b7/p1_s01.jpg',
    html: (c) => {
      const ws = ways(c);
      const bar = facts(c, ['주소', '전화']).map(([k, v]) => `<span><b>${k}</b> ${factVal(k, v)}</span>`).join('');
      return c.wrap(`${headOnly(c)}${mapBox(c, 'jm-mwide')}${bar ? `<div class="jm-mbar">${bar}</div>` : ''}${ws.length ? `<div class="jm-mways">${ws.map((w) => `<div class="jm-mw"><span class="jm-mic" aria-hidden="true">${ICON.교통}</span><div>${isBlank(w.제목) ? '' : `<h4>${esc(w.제목)}</h4>`}<p>${esc(w.글)}</p></div></div>`).join('')}</div>` : ''}`);
    },
  },
];
const MAP_CSS = `.sec-map .jm-btns { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 18px; }
.sec-map.jm-dark { background: var(--dark-bg); color: var(--dark-text); }
.sec-map.jm-dark h2, .sec-map.jm-dark h3 { color: var(--dark-text); }
.sec-map.jm-dark .sec-head p, .sec-map.jm-dark dt { color: var(--dark-muted); }
.sec-map.jm-dark dd a { color: var(--dark-text); }
.sec-map.jm-dark .mp-box span { color: var(--text); }
.sec-map.jm-dark .a-btn.fill { background: var(--dark-btn); color: var(--dark-btn-text); border-color: var(--dark-btn); }
.sec-map.jm-dark .a-btn.line { color: var(--dark-text); border-color: var(--dark-muted); background: transparent; }
.sec-map.v12 .jm-msplit { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); gap: 36px; align-items: stretch; }
.sec-map.v12 dl { margin: 0; display: grid; gap: 12px; }
.sec-map.v12 dl div { display: grid; grid-template-columns: 70px minmax(0, 1fr); gap: 10px; font-size: .95rem; }
.sec-map.v12 dd { margin: 0; overflow-wrap: anywhere; }
.sec-map.v12 .mp-box { min-height: 320px; height: 100%; }
.sec-map.v13 .jm-mline { list-style: none; margin: 0 0 18px; padding: 0 0 16px; display: flex; flex-wrap: wrap; gap: 10px 32px; border-bottom: 1px solid var(--line); }
.sec-map.v13 .jm-mline li { display: flex; gap: 8px; align-items: baseline; font-size: .95rem; overflow-wrap: anywhere; }
.sec-map.v13 .jm-mline b { color: var(--brand); white-space: nowrap; }
.sec-map .jm-mwide { min-height: 420px; }
.sec-map.v13 .jm-mway { margin: 14px 0 0; color: var(--muted); }
.sec-map .jm-mhead h2 { font-size: clamp(1.6rem, 3.2vw, 2.3rem); }
.sec-map.v14 .jm-mstack { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 32px; align-items: start; }
.sec-map.v14 .jm-mcards { display: grid; gap: 12px; }
.sec-map.v14 .jm-mcard { display: grid; gap: 4px; padding: 16px 20px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); }
.sec-map.v14 .jm-mcard small { color: var(--brand); font-size: .72rem; font-weight: 700; letter-spacing: .08em; }
.sec-map.v14 .jm-mcard strong { font-size: 1.02rem; overflow-wrap: anywhere; }
.sec-map.v14 .jm-mcard.first { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }
.sec-map.v14 .jm-mcard.first small { color: inherit; opacity: .8; }
.sec-map.v14 .jm-mframe { padding: 10px; border: 6px solid var(--text); border-radius: calc(var(--radius) + 8px); }
.sec-map.v14 .jm-mframe .mp-box { min-height: 360px; }
.sec-map.v15 .jm-mbar { margin-top: 12px; display: flex; flex-wrap: wrap; gap: 8px 28px; padding: 14px 4px; border-bottom: 2px solid var(--text); font-size: .95rem; overflow-wrap: anywhere; }
.sec-map.v15 .jm-mbar b { margin-right: 6px; }
.sec-map.v15 .jm-mways { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 28px; margin-top: 20px; }
.sec-map.v15 .jm-mw { display: flex; gap: 12px; align-items: flex-start; }
.sec-map.v15 .jm-mic { flex: none; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; border: 1px solid var(--line); }
.sec-map.v15 .jm-mw h4 { margin: 0 0 4px; }
.sec-map.v15 .jm-mw p { margin: 0; color: var(--muted); font-size: .93rem; }
@media (max-width: 720px) {
  .sec-map.v12 .jm-msplit, .sec-map.v14 .jm-mstack, .sec-map.v15 .jm-mways { grid-template-columns: 1fr; gap: 20px; }
  .sec-map.v12 .mp-box { min-height: 240px; }
  .sec-map .jm-mwide { min-height: 280px; }
  .sec-map.v14 .jm-mframe { border-width: 4px; padding: 6px; }
}`;

export default {
  blocks: [],
  shapes: [
    { type: '영상', variants: videoShapes, css: VIDEO_CSS },
    { type: '갤러리', variants: galleryShapes, css: GALLERY_CSS },
    { type: '지도', variants: mapShapes, css: MAP_CSS },
  ],
};
