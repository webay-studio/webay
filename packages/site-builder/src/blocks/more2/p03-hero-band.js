// T-104 2단계(한 학원 모양까지 전부) 묶음 (p03-hero-band). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// T-123 맡은 것: 조사 영역 '통이미지(글이 그림 안)' 군집 0~21 → 메인배너 301~314,
//                '중간 띠 배너(이벤트·홍보)' 군집 0~36 → 띠배너 101~125.
// 통이미지형은 글을 그림에 굽지 않고, 색면·도형·샘플 사진 위에 HTML 글자로 얹는다.
// 사람 사진이 필요한 자리는 실제 사진 대신 도형 실루엣으로 그린다. 학원 실제 사진·로고·문구는 쓰지 않는다.
import { esc, safeUrl, isBlank } from '../../util.js';
import { list, str, photos, img } from '../parts.js';
import { 메인배너 } from '../sections.js';
import mc from '../more/c-bands.js';

const 띠배너 = mc.blocks.find((b) => b.type === '띠배너');
const addInputs = (def, more) => { for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(메인배너, { 마감: { label: '위 마감 안내 띠 (모양 301·303·309·313, 비우면 띠 없음)', type: 'text', default: '12월 31일 마감' } });
addInputs(띠배너, { 마감: { label: '위 마감 안내 띠 (모양 101, 비우면 띠 없음)', type: 'text', default: '12월 31일 마감' } });

const HK = '통이미지(글이 그림 안)';
const MK = '중간 띠 배너(이벤트·홍보)';
const sv = (kind, cluster, sd, brands = 1) => ({ kind, cluster, sd, brands });

// ── 공용 조각 ──────────────────────────────────────────────
const hl = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>').replace(/\r?\n/g, '<br>');
const brs = (s) => esc(s).replace(/\r?\n/g, '<br>');
const one = (s) => str(s).split(/\r?\n/).map((x) => x.trim()).filter(Boolean).join(' ');
const ext = (href) => (/^https?:/i.test(str(href)) ? ' rel="noopener"' : '');
const feats = (c) => list(c.academy.특징).map((f) => (typeof f === 'string' ? { 제목: f } : f)).filter((f) => !isBlank(f?.제목));
const courses = (c) => list(c.academy.커리큘럼).filter((x) => !isBlank(x?.제목));
const teachers = (c) => list(c.academy.강사).filter((t) => !isBlank(t?.이름));
const reviews = (c) => list(c.academy.후기).filter((r) => !isBlank(r?.글));
const results = (c) => list(c.academy.실적).filter((r) => !isBlank(r?.숫자) || !isBlank(r?.제목));
const notices = (c) => list(c.academy.공지).filter((n) => !isBlank(n?.제목));
const subjects = (c) => list(c.academy.과목).filter((s) => !isBlank(s));
/** 특징 + 커리큘럼을 한 줄 목록으로 {제목, 글, 아이콘, 작은} */
const items = (c, n) => [
  ...feats(c).map((f) => ({ 제목: f.제목, 글: f.글, 아이콘: f.아이콘 })),
  ...courses(c).map((k) => ({ 제목: k.제목, 글: k.글, 작은: k.대상 })),
].slice(0, n);
/** 사진: 블록 사진 먼저, 모자라면 학원 사진 */
const pics = (c, n) => {
  const seen = new Set();
  return [...photos(c.props.사진), ...photos(c.academy.사진)].filter((p) => (seen.has(p.그림) ? false : seen.add(p.그림))).slice(0, n);
};
const pic = (p, cls = '') => (p ? img(p, cls) : '');
/** 숫자는 한 칸씩 상자에 담는다 (마감 띠·숫자판) */
const digits = (s) => esc(s).replace(/(\d)/g, '<i>$1</i>');
/** 위 마감 안내 띠 */
const deadline = (s, tail = '') => (isBlank(s) ? '' : `<div class="p3-dl"><span class="p3-dl-v">${digits(s)}</span>${tail}</div>`);
/** 사람 자리: 실제 사진 대신 도형 실루엣 */
const person = (name = '', sub = '') => `<figure class="p3-person"><span class="p3-fig" aria-hidden="true"></span>${isBlank(name) ? '' : `<figcaption><b>${esc(name)}</b>${isBlank(sub) ? '' : `<span>${esc(sub)}</span>`}</figcaption>`}</figure>`;
const arrows = () => '<span class="p3-arr p3-prev" aria-hidden="true">‹</span><span class="p3-arr p3-next" aria-hidden="true">›</span>';

// 메인배너 조각 (편집 화면에서 글을 눌러 고칠 수 있게 atom 으로 그린다)
const hTitle = (c) => (isBlank(c.props.제목) ? '' : c.atom('제목', 1, { 글: c.props.제목 }));
const hBody = (c) => (isBlank(c.props.본문) ? '' : c.atom('본문', 1, { 글: c.props.본문 }));
const hBtn = (c) => (isBlank(c.props.버튼글자) ? '' : c.atom('버튼', 1, { 글자: c.props.버튼글자, 링크: c.props.버튼링크 || '#consult' }));
const hLabel = (c, fb = '') => (isBlank(c.props.라벨) && isBlank(fb) ? '' : `<p class="p3-label">${esc(isBlank(c.props.라벨) ? fb : c.props.라벨)}</p>`);
const hLink = (c, cls = 'p3-mini') => (isBlank(c.props.버튼글자) ? '' : `<a class="${cls}" href="${esc(safeUrl(c.props.버튼링크 || '#consult'))}"${ext(c.props.버튼링크)}>${esc(c.props.버튼글자)} ›</a>`);
const tabs = (names, cls = 'p3-tabs') => (names.length ? `<div class="${cls}" role="list">${names.map((n, i) => `<span role="listitem" class="${i === 0 ? 'on' : ''}">${esc(n)}</span>`).join('')}</div>` : '');

const heroShapes = [
  {
    id: 301, name: '마감 띠 + 넘기는 카드', 묶음: '마감 띠', usage: 1, source: 'shots/21180ac7cd53/p1_s06.jpg', 조사: [sv(HK, 4, 802)],
    html: (c) => {
      const cards = items(c, 2).map((f) => `<div class="p3-wcard">${f.아이콘 ? `<span class="p3-ico" aria-hidden="true">${esc(f.아이콘)}</span>` : ''}<strong>${esc(f.제목)}</strong>${isBlank(f.글) ? '' : `<span>${esc(f.글)}</span>`}</div>`).join('');
      return c.wrap(`${deadline(c.props.마감, hLink(c))}<div class="p3-c">${hLabel(c)}${hTitle(c)}${hBody(c)}</div>${cards ? `<div class="p3-panel">${arrows()}<div class="p3-wrow">${cards}</div></div>` : ''}${hBtn(c) ? `<div class="p3-foot">${hBtn(c)}</div>` : ''}`, 'tone-brand');
    },
  },
  {
    id: 302, name: '번호 제목 + 색 카드 4장', 묶음: '색 카드 줄', usage: 1, source: 'shots/60fbbd4e5bf5/p1_s06.jpg', 조사: [sv(HK, 5, 1287)],
    html: (c) => {
      const ph = pics(c, 4); const it = items(c, 4);
      const cards = it.map((f, i) => `<div class="p3-ccard"><div class="p3-ccopy"><strong>${esc(f.제목)}</strong>${isBlank(f.글) ? '' : `<span>${esc(f.글)}</span>`}</div>${ph[i] ? `<div class="p3-cph">${pic(ph[i])}</div>` : ''}</div>`).join('');
      return c.wrap(`<div class="p3-c"><span class="p3-num">${esc(isBlank(c.props.라벨) ? '01' : c.props.라벨)}</span>${hTitle(c)}${hBody(c)}</div>${cards ? `<div class="p3-crow">${cards}</div>` : ''}${hBtn(c) ? `<div class="p3-foot">${hBtn(c)}</div>` : ''}`, 'tone-cream');
    },
  },
  {
    id: 303, name: '어두운 무대 + 인물 둘', 묶음: '어두운 바탕', usage: 1, source: 'shots/484622142d56/p1_s11.jpg', 조사: [sv(HK, 6, 2109)],
    html: (c) => {
      const ts = teachers(c).slice(0, 2);
      const people = ts.length ? ts.map((t) => person(t.이름, list(t.과목).join('·'))).join('') : person() + person();
      return c.wrap(`${deadline(c.props.마감, hLink(c))}<div class="p3-c">${hLabel(c)}${hTitle(c)}</div><div class="p3-stage"><span class="p3-glow" aria-hidden="true"></span>${people}</div><div class="p3-c p3-under">${hBody(c)}${hBtn(c)}</div>`, 'dark');
    },
  },
  {
    id: 304, name: '글 + 점 카드 + 오른쪽 인물', 묶음: '인물 강조', usage: 1, source: 'shots/efbd32a0c766/p1_s15.jpg', 조사: [sv(HK, 7, 2160)],
    html: (c) => {
      const f = feats(c); const t = teachers(c)[0];
      const checks = f.slice(0, 3).map((x) => `<li>${esc(x.제목)}</li>`).join('');
      const points = f.slice(0, 2).map((x, i) => `<li><b>POINT ${String(i + 1).padStart(2, '0')}</b><span>${esc(x.글 || x.제목)}</span></li>`).join('');
      return c.wrap(`<div class="p3-split"><div class="p3-left">${hLabel(c)}${hTitle(c)}${checks ? `<ul class="p3-checks">${checks}</ul>` : ''}<div class="p3-dcard">${isBlank(c.props.본문) ? '' : `<p class="p3-quote">${esc(c.props.본문)}</p>`}${points ? `<ul class="p3-points">${points}</ul>` : ''}</div>${hBtn(c)}</div><div class="p3-right">${person(t?.이름, list(t?.약력)[0])}</div></div>`, 'tone-brand');
    },
  },
  {
    id: 305, name: '알림 띠 + 탭 + 인물 카드', 묶음: '탭 + 카드', usage: 1, source: 'shots/d9668402655c/p1_s11.jpg', 조사: [sv(HK, 9, 1614)],
    html: (c) => {
      const t = teachers(c)[0]; const r = reviews(c)[0];
      const top = isBlank(c.props.본문) ? '' : `<div class="p3-alert"><span>${esc(one(c.props.본문))}</span>${hLink(c)}</div>`;
      const card = `<div class="p3-pcard"><div class="p3-pcopy">${t ? `<p class="p3-who">${esc(t.이름)}${list(t.과목).length ? ` · ${esc(list(t.과목).join('·'))}` : ''}</p>` : ''}${list(t?.약력).length ? `<h3>${esc(list(t.약력).join(', '))}</h3>` : ''}${r ? `<blockquote><p>${esc(r.글)}</p>${isBlank(r.이름) ? '' : `<cite>${esc(r.이름)}</cite>`}</blockquote>` : ''}</div>${person()}</div>`;
      return c.wrap(`${top}<div class="p3-c">${hLabel(c, 'Reason.01')}${hTitle(c)}</div>${tabs(subjects(c))}${t || r ? card : ''}`, 'dark');
    },
  },
  {
    id: 306, name: '알림 띠 + 탭 + 체크 두 칸', 묶음: '탭 + 카드', usage: 1, source: 'shots/d9668402655c/p1_s12.jpg', 조사: [sv(HK, 10, 1615)],
    html: (c) => {
      const ks = courses(c).slice(0, 2);
      const top = isBlank(c.props.본문) ? '' : `<div class="p3-alert"><span>${esc(one(c.props.본문))}</span>${hLink(c)}</div>`;
      const cols = ks.map((k) => `<div class="p3-ccol"><b>${esc(k.제목)}</b><ul>${[k.글, k.대상 && `대상 ${k.대상}`].filter((x) => !isBlank(x)).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('');
      return c.wrap(`${top}<div class="p3-c">${hTitle(c)}</div>${tabs(subjects(c))}${cols ? `<div class="p3-wbox">${hLabel(c, 'Point.01')}<div class="p3-cols">${cols}</div></div>` : ''}`, 'tone-brand');
    },
  },
  {
    id: 307, name: '탭 + 질문·답 카드', 묶음: '탭 + 카드', usage: 1, source: 'shots/07f0f0b0ea1f/p1_s07.jpg', 조사: [sv(HK, 11, 1843)],
    html: (c) => {
      const f = feats(c);
      const qa = f[0] ? `<div class="p3-qa"><div class="p3-q">${person()}<p><b>Q.</b> ${esc(f[0].제목)}</p></div>${isBlank(f[0].글) && isBlank(c.props.본문) ? '' : `<div class="p3-a"><p><b>A.</b> ${esc(f[0].글 || '')}${isBlank(c.props.본문) ? '' : ` ${esc(c.props.본문)}`}</p></div>`}</div>` : '';
      return c.wrap(`<div class="p3-c p3-row"><span class="p3-badge">${esc(isBlank(c.props.라벨) ? '바로 답변' : c.props.라벨)}</span>${hTitle(c)}</div>${tabs(f.map((x) => x.제목), 'p3-tabs p3-sq')}${qa}${hBtn(c) ? `<div class="p3-foot">${hBtn(c)}</div>` : ''}`, 'dark');
    },
  },
  {
    id: 308, name: '큰 숫자 + 말풍선 그림', 묶음: '색 면 강조', usage: 1, source: 'shots/38e38dcd1788/p0_s05.jpg', 조사: [sv(HK, 13, 852)],
    html: (c) => {
      const p = pics(c, 1)[0]; const bubbles = feats(c).slice(0, 3).map((f, i) => `<span class="p3-bub b${i + 1}">${esc(f.제목)}</span>`).join('');
      return c.wrap(`<div class="p3-soft"><div class="p3-left"><span class="p3-big" aria-hidden="true">2</span>${hLabel(c)}${hTitle(c)}${hBody(c)}${hBtn(c)}</div><div class="p3-right">${p ? `<div class="p3-tilt">${pic(p)}</div>` : '<div class="p3-tilt p3-blank"></div>'}${bubbles}</div></div>`);
    },
  },
  {
    id: 309, name: '마감 띠 + 탭 + 두 칸 비교', 묶음: '마감 띠', usage: 1, source: 'shots/7930cdb7f60b/p2_s20.jpg', 조사: [sv(HK, 14, 1259)],
    html: (c) => {
      const ks = courses(c).slice(0, 2);
      const cols = ks.map((k, i) => `<div class="p3-vcol${i ? ' alt' : ''}"><b>${esc(k.제목)}</b><p>${esc(k.글 || '')}</p>${isBlank(k.대상) ? '' : `<small>${esc(k.대상)}</small>`}</div>`).join('');
      return c.wrap(`<div class="p3-c"><span class="p3-num sm">${esc(isBlank(c.props.라벨) ? '03' : c.props.라벨)}</span>${hTitle(c)}</div>${deadline(c.props.마감, hLink(c, 'p3-mini fill'))}${tabs(subjects(c), 'p3-tabs p3-line')}${cols ? `<div class="p3-vs">${cols}<span class="p3-stamp" aria-hidden="true">추천</span></div>` : ''}${hBody(c) ? `<div class="p3-c p3-under">${hBody(c)}</div>` : ''}`, 'dark');
    },
  },
  {
    id: 310, name: '단계 탭 + 안내 화면', 묶음: '단계 안내', usage: 1, source: 'shots/49dc5646bc21/p2_s15.jpg', 조사: [sv(HK, 15, 1926)],
    html: (c) => {
      const ks = courses(c);
      const steps = ks.length ? ks.map((k, i) => `STEP${String(i + 1).padStart(2, '0')}`) : [];
      const k0 = ks[0];
      return c.wrap(`<div class="p3-c">${hLabel(c)}${hTitle(c)}</div>${tabs(steps, 'p3-tabs p3-steps')}<div class="p3-screen">${k0 ? `<p class="p3-callout">${esc(k0.제목)}</p>` : ''}<div class="p3-bar"><div>${isBlank(c.props.본문) ? '' : `<b>${esc(c.props.본문)}</b>`}${k0 && !isBlank(k0.글) ? `<span>${esc(k0.글)}</span>` : ''}</div>${hLink(c, 'p3-mini line')}</div>${isBlank(c.props.버튼글자) ? '' : `<a class="p3-add" href="${esc(safeUrl(c.props.버튼링크 || '#consult'))}">+ ${esc(c.props.버튼글자)}</a>`}<span class="p3-down" aria-hidden="true"></span><div class="p3-rows">${ks.slice(1).map((k) => `<div><b>${esc(k.제목)}</b><span>${esc(k.대상 || k.글 || '')}</span></div>`).join('')}</div></div>`);
    },
  },
  {
    id: 311, name: '책 카드 + 내려받기 카드', 묶음: '단계 안내', usage: 1, source: 'shots/229bfc782b0f/p1_s05.jpg', 조사: [sv(HK, 16, 2065)],
    html: (c) => {
      const tags = feats(c).slice(0, 4).map((f) => `<span>${esc(f.제목)}</span>`).join('');
      const d = list(c.academy.자료).filter((x) => !isBlank(x?.제목))[0];
      const name = esc(c.academy.이름 || '');
      return c.wrap(`<div class="p3-col"><div class="p3-bookcard"><div class="p3-book" aria-hidden="true"><b>${name}</b><i></i></div><div>${isBlank(c.props.라벨) ? '' : `<p class="p3-small">${esc(c.props.라벨)}</p>`}${tags ? `<div class="p3-chips">${tags}</div>` : ''}</div></div><div class="p3-c">${hTitle(c)}${hBody(c)}</div>${d ? `<div class="p3-dlcard"><div class="p3-books" aria-hidden="true"><i></i><i></i></div><div><b>${esc(d.제목)}</b>${isBlank(d.날짜) ? '' : `<small>${esc(d.날짜)}</small>`}${isBlank(d.링크) ? '' : `<a class="p3-mini fill" href="${esc(safeUrl(d.링크))}">내려받기 ›</a>`}</div></div>` : ''}${hBtn(c) ? `<div class="p3-foot">${hBtn(c)}</div>` : ''}</div>`);
    },
  },
  {
    id: 312, name: '큰 금액 숫자판 + 그래프', 묶음: '색 면 강조', usage: 1, source: 'shots/229bfc782b0f/p1_s08.jpg', 조사: [sv(HK, 17, 2068)],
    html: (c) => {
      const r = results(c)[0];
      const board = r && !isBlank(r.숫자) ? `<div class="p3-board" aria-label="${esc(r.숫자)}">${digits(r.숫자)}</div>${isBlank(r.제목) ? '' : `<p class="p3-small">${esc(r.제목)}${isBlank(r.글) ? '' : ` · ${esc(r.글)}`}</p>`}` : '';
      return c.wrap(`<div class="p3-split p3-graphrow"><div class="p3-left">${hLabel(c)}${hTitle(c)}${hBody(c)}${board}${hBtn(c)}</div><div class="p3-right"><span class="p3-cup" aria-hidden="true"></span><svg class="p3-graph" viewBox="0 0 300 160" aria-hidden="true"><polyline points="10,150 70,132 130,110 190,80 250,46 290,14" /><g><circle cx="70" cy="132" r="5"/><circle cx="130" cy="110" r="5"/><circle cx="190" cy="80" r="5"/><circle cx="250" cy="46" r="5"/><circle cx="290" cy="14" r="6"/></g></svg></div></div>`);
    },
  },
  {
    id: 313, name: '흰 카드 속 문서 + 설명표', 묶음: '마감 띠', usage: 1, source: 'shots/efbd32a0c766/p1_s18.jpg', 조사: [sv(HK, 18, 2163)],
    html: (c) => {
      const notes = feats(c).slice(0, 3).map((f, i) => `<span class="p3-note n${i + 1}">${esc(f.글 || f.제목)}</span>`).join('');
      return c.wrap(`${deadline(c.props.마감, hLink(c))}<div class="p3-panel p3-doccard">${arrows()}<div class="p3-c">${hLabel(c)}${hTitle(c)}${hBody(c)}</div><div class="p3-docs" aria-hidden="true"><span class="p3-sheet"></span><span class="p3-sheet s2"></span></div>${notes ? `<div class="p3-notes">${notes}</div>` : ''}${hBtn(c) ? `<div class="p3-foot">${hBtn(c)}</div>` : ''}</div>`, 'tone-brand');
    },
  },
  {
    id: 314, name: '어두운 사진 + 동그라미 단계', 묶음: '단계 안내', usage: 1, source: 'shots/661831e0b937/p2_s14.jpg', 조사: [sv(HK, 19, 6503)],
    html: (c) => {
      const p = pics(c, 1)[0];
      const steps = items(c, 4).map((f, i) => `<li><small>STEP ${i + 1}</small><b>${esc(f.제목)}</b></li>`).join('');
      return c.wrap(`${p ? `<div class="p3-bg" aria-hidden="true">${img({ ...p, 설명: '' })}</div>` : ''}<div class="p3-c p3-over">${hLabel(c)}${hTitle(c)}${hBody(c)}${steps ? `<ol class="p3-circles">${steps}</ol>` : ''}${isBlank(c.props.버튼글자) ? '' : `<a class="p3-wide" href="${esc(safeUrl(c.props.버튼링크 || '#consult'))}"${ext(c.props.버튼링크)}>${esc(c.props.버튼글자)}</a>`}</div>`, 'dark p3-photo');
    },
  },
];

// 공용 조각 CSS (메인배너·띠배너 둘 다)
const SHARED_CSS = `:is(.sec-hero, .sec-midband) .p3-dl { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px 16px; margin: 0 auto 28px; padding: 10px 18px; max-width: 760px; border-radius: var(--radius); background: var(--dark-bg); color: var(--dark-text); }
:is(.sec-hero, .sec-midband) .p3-dl-v { font-weight: 700; letter-spacing: .02em; }
:is(.sec-hero, .sec-midband) .p3-dl i, :is(.sec-hero, .sec-midband) .p3-board i { display: inline-block; min-width: 1.15em; margin: 0 1px; padding: 2px 3px; border-radius: 4px; background: var(--dark-surface); color: var(--dark-text); font-style: normal; text-align: center; font-variant-numeric: tabular-nums; }
:is(.sec-hero, .sec-midband) .p3-mini { display: inline-flex; align-items: center; min-height: 36px; padding: 0 16px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-size: .88rem; font-weight: 700; text-decoration: none; white-space: nowrap; }
:is(.sec-hero, .sec-midband) .p3-mini.line { background: transparent; color: inherit; border: 1px solid currentColor; }
:is(.sec-hero, .sec-midband) .p3-person { margin: 0; display: grid; justify-items: center; gap: 8px; text-align: center; }
:is(.sec-hero, .sec-midband) .p3-fig { position: relative; display: block; width: 100%; max-width: 220px; aspect-ratio: 4 / 5; overflow: hidden; }
:is(.sec-hero, .sec-midband) .p3-fig::before { content: ''; position: absolute; left: 32%; top: 10%; width: 36%; aspect-ratio: 1; border-radius: 50%; background: color-mix(in srgb, currentColor 30%, transparent); }
:is(.sec-hero, .sec-midband) .p3-fig::after { content: ''; position: absolute; left: 12%; right: 12%; top: 52%; height: 70%; border-radius: 50% 50% 0 0; background: color-mix(in srgb, currentColor 30%, transparent); }
:is(.sec-hero, .sec-midband) .p3-person figcaption b { display: block; }
:is(.sec-hero, .sec-midband) .p3-person figcaption span { font-size: .85rem; color: var(--muted); }
:is(.sec-hero, .sec-midband) .p3-arr { position: absolute; top: 50%; transform: translateY(-50%); z-index: 2; display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; background: var(--surface); color: var(--text); box-shadow: var(--shadow); font-size: 1.4rem; line-height: 1; }
:is(.sec-hero, .sec-midband) .p3-prev { left: -18px; }
:is(.sec-hero, .sec-midband) .p3-next { right: -18px; }
:is(.sec-hero, .sec-midband) .p3-tabs { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin: 24px auto; padding: 6px; width: fit-content; max-width: 100%; border-radius: 999px; background: color-mix(in srgb, currentColor 10%, transparent); }
:is(.sec-hero, .sec-midband) .p3-tabs span { padding: 8px 22px; border-radius: 999px; font-weight: 700; opacity: .75; }
:is(.sec-hero, .sec-midband) .p3-tabs span.on { background: var(--accent); color: #ffffff; opacity: 1; }
:is(.sec-hero, .sec-midband).tone-brand .p3-tabs span.on { color: var(--tone-brand-bg); }
@media (max-width: 720px) {
  :is(.sec-hero, .sec-midband) .p3-prev { left: -6px; }
  :is(.sec-hero, .sec-midband) .p3-next { right: -6px; }
  :is(.sec-hero, .sec-midband) .p3-arr { width: 30px; height: 30px; }
  :is(.sec-hero, .sec-midband) .p3-tabs span { padding: 6px 14px; }
}`;

const HERO_CSS = `${SHARED_CSS}
.sec-hero:is(.v301,.v302,.v303,.v304,.v305,.v306,.v307,.v308,.v309,.v310,.v311,.v312,.v313,.v314) .p3-label { margin: 0 0 10px; font-weight: 700; color: var(--accent); letter-spacing: .04em; }
.sec-hero.dark:is(.v301,.v302,.v303,.v304,.v305,.v306,.v307,.v308,.v309,.v310,.v311,.v312,.v313,.v314) .p3-label { color: color-mix(in srgb, var(--accent) 50%, var(--dark-text)); }
.sec-hero:is(.v301,.v302,.v303,.v305,.v306,.v307,.v309,.v310,.v311,.v313) .p3-c { text-align: center; display: flex; flex-direction: column; align-items: center; }
.sec-hero:is(.v301,.v302,.v303,.v305,.v306,.v307,.v309,.v310,.v311,.v313) .p3-c .a-text { margin-left: auto; margin-right: auto; }
.sec-hero:is(.v301,.v302,.v311,.v313,.v307) .p3-foot { margin-top: 28px; text-align: center; }
.sec-hero:is(.v301,.v313) .p3-panel { position: relative; margin: 32px auto 0; max-width: 820px; padding: clamp(20px, 3vw, 36px); border-radius: calc(var(--radius) * 2); background: var(--surface); color: var(--text); --text: var(--text); }
.sec-hero.v301 .p3-panel { background: #fff; color: #222; --muted: #666; }
.sec-hero.v301 .p3-wrow { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.sec-hero.v301 .p3-wcard { display: grid; gap: 6px; justify-items: center; text-align: center; padding: 18px; border-radius: var(--radius); }
.sec-hero.v301 .p3-wcard + .p3-wcard { border-left: 1px solid #ddd; }
.sec-hero.v301 .p3-wcard strong { color: var(--tone-brand-bg); font-size: 1.15rem; }
.sec-hero.v301 .p3-wcard span { color: #666; font-size: .92rem; }
.sec-hero .p3-ico { font-size: 1.8rem; }
/* 302 */
.sec-hero.v302 .p3-num { display: grid; place-items: center; width: 40px; height: 40px; margin-bottom: 10px; border-radius: 50%; background: var(--text); color: var(--bg); font-weight: 800; font-size: .9rem; }
.sec-hero.v302 .p3-crow { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-top: 32px; }
.sec-hero.v302 .p3-ccard { display: flex; flex-direction: column; overflow: hidden; border-radius: var(--radius); background: var(--brand); color: var(--brand-contrast); }
.sec-hero.v302 .p3-ccard:nth-child(2n) { background: var(--accent); color: var(--accent-contrast, #fff); }
.sec-hero.v302 .p3-ccopy { display: grid; gap: 4px; padding: 18px 16px 12px; }
.sec-hero.v302 .p3-ccopy strong { font-size: 1.1rem; line-height: 1.3; }
.sec-hero.v302 .p3-ccopy span { font-size: .85rem; opacity: .9; }
.sec-hero.v302 .p3-cph { margin-top: auto; padding: 0 12px 12px; }
.sec-hero.v302 .p3-cph img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: calc(var(--radius) * .6); }
/* 303 */
.sec-hero.v303 .p3-stage { position: relative; display: flex; justify-content: center; gap: clamp(16px, 6vw, 80px); margin: 28px auto 0; max-width: 640px; }
.sec-hero.v303 .p3-glow { position: absolute; left: 10%; right: 10%; bottom: 0; height: 60%; border-radius: 50%; background: radial-gradient(closest-side, color-mix(in srgb, var(--brand) 55%, transparent), transparent); filter: blur(10px); }
.sec-hero.v303 .p3-person { position: relative; flex: 1 1 0; max-width: 220px; color: var(--dark-text); }
.sec-hero.v303 .p3-under { margin-top: 24px; gap: 14px; }
.sec-hero.v303 .p3-under .a-text { text-decoration: underline; text-underline-offset: 6px; }
/* 304 · 312 좌우 */
.sec-hero:is(.v304,.v312) .p3-split { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 32px; align-items: center; }
.sec-hero.v304 .p3-checks { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 16px 0; padding: 0; list-style: none; font-size: .9rem; }
.sec-hero.v304 .p3-checks li::before { content: '✓ '; color: var(--accent); font-weight: 800; }
.sec-hero.v304 .p3-dcard { margin: 18px 0 22px; padding: 22px 24px; border-radius: var(--radius); background: var(--dark-bg); color: var(--dark-text); }
.sec-hero.v304 .p3-quote { margin: 0 0 14px; font-weight: 700; }
.sec-hero.v304 .p3-quote::before { content: '“ '; color: var(--dark-accent); }
.sec-hero.v304 .p3-points { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; font-size: .9rem; }
.sec-hero.v304 .p3-points b { display: inline-block; margin-right: 8px; padding: 1px 8px; border-radius: 99px; background: var(--dark-accent); color: #ffffff; font-size: .72rem; }
.sec-hero.v304 .p3-right .p3-person { color: var(--text); }
.sec-hero.v304 .p3-right .p3-fig { max-width: 300px; }
/* 305 · 306 알림 띠 */
.sec-hero:is(.v305,.v306) { padding-top: 0; }
.sec-hero:is(.v305,.v306) .p3-alert { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 10px 20px; margin: 0 -20px 36px; padding: 14px 20px; background: var(--brand); color: var(--brand-contrast, #fff); font-weight: 800; text-align: center; }
.sec-hero:is(.v305,.v306) .p3-alert .p3-mini { background: var(--dark-bg); color: var(--dark-text); }
.sec-hero.v305 .p3-pcard { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 1fr); gap: 20px; align-items: end; max-width: 860px; margin: 0 auto; padding: 28px 28px 0; border-radius: calc(var(--radius) * 1.5) calc(var(--radius) * 1.5) 0 0; background: #fff; color: #222; }
.sec-hero.v305 .p3-pcopy { padding-bottom: 28px; }
.sec-hero.v305 .p3-who { margin: 0 0 8px; color: var(--tone-cream-brand-text); font-weight: 700; }
.sec-hero.v305 .p3-pcard h3 { margin: 0 0 16px; font-size: clamp(18px, 2vw, 24px); color: #222; }
.sec-hero.v305 blockquote { margin: 0; padding: 14px 18px; border-radius: var(--radius); background: color-mix(in srgb, var(--brand) 10%, #fff); border: 1px solid color-mix(in srgb, var(--brand) 25%, #fff); }
.sec-hero.v305 blockquote p { margin: 0 0 4px; }
.sec-hero.v305 cite { font-style: normal; font-size: .85rem; color: #666; }
.sec-hero.v305 .p3-pcard .p3-person { color: #555; }
.sec-hero.v306 .p3-wbox { max-width: 760px; margin: 0 auto; padding: 26px; border-radius: var(--radius); background: #fff; color: #222; text-align: center; }
.sec-hero.v306 .p3-wbox .p3-label { color: var(--tone-brand-bg); }
.sec-hero.v306 .p3-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; text-align: left; }
.sec-hero.v306 .p3-ccol { overflow: hidden; border-radius: calc(var(--radius) * .6); background: #f5f5f5; }
.sec-hero.v306 .p3-ccol b { display: block; padding: 8px 14px; background: var(--accent); color: var(--dark-bg); text-align: center; }
.sec-hero.v306 .p3-ccol ul { margin: 0; padding: 12px 16px; list-style: none; font-size: .9rem; display: grid; gap: 6px; }
.sec-hero.v306 .p3-ccol li::before { content: '✓ '; color: var(--accent); font-weight: 800; }
/* 307 */
.sec-hero.v307 .p3-row { flex-direction: row; justify-content: center; gap: 16px; text-align: left; }
.sec-hero.v307 .p3-badge { flex: none; display: grid; place-items: center; width: 72px; height: 72px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); font-size: .78rem; font-weight: 800; text-align: center; line-height: 1.2; padding: 6px; }
.sec-hero.v307 .p3-sq { border-radius: var(--radius); background: transparent; gap: 8px; }
.sec-hero.v307 .p3-sq span { border-radius: calc(var(--radius) * .6); background: color-mix(in srgb, var(--brand) 35%, var(--dark-bg)); }
.sec-hero.v307 .p3-sq span.on { background: var(--brand); color: var(--brand-contrast); }
.sec-hero.v307 .p3-qa { max-width: 760px; margin: 0 auto; overflow: hidden; border-radius: var(--radius); background: #fff; color: #222; }
.sec-hero.v307 .p3-q { display: flex; align-items: center; gap: 16px; padding: 18px 22px; }
.sec-hero.v307 .p3-q .p3-person { flex: none; width: 56px; color: #888; }
.sec-hero.v307 .p3-q .p3-fig { border-radius: 50%; background: #eee; aspect-ratio: 1; }
.sec-hero.v307 .p3-q p, .sec-hero.v307 .p3-a p { margin: 0; }
.sec-hero.v307 .p3-a { padding: 18px 22px; background: color-mix(in srgb, var(--brand) 14%, #fff); }
/* 308 */
.sec-hero.v308 .p3-soft { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 28px; align-items: center; padding: clamp(28px, 4vw, 52px); border-radius: calc(var(--radius) * 1.5); background: var(--brand-soft); }
.sec-hero.v308 .p3-big { display: block; font-size: clamp(72px, 10vw, 140px); font-weight: 900; line-height: .9; color: color-mix(in srgb, var(--brand) 40%, #fff); }
.sec-hero.v308 .p3-right { position: relative; padding: 20px 0; }
.sec-hero.v308 .p3-tilt { overflow: hidden; border-radius: var(--radius); box-shadow: var(--shadow); transform: rotate(-3deg); }
.sec-hero.v308 .p3-tilt img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
.sec-hero.v308 .p3-blank { aspect-ratio: 4 / 3; background: var(--surface); }
.sec-hero.v308 .p3-bub { position: absolute; padding: 8px 16px; border-radius: 999px; background: var(--accent); color: #fff; font-size: .88rem; font-weight: 700; box-shadow: var(--shadow); white-space: nowrap; }
.sec-hero.v308 .b1 { top: 6%; left: -4%; }
.sec-hero.v308 .b2 { top: 42%; right: -4%; background: var(--brand); color: var(--brand-contrast); }
.sec-hero.v308 .b3 { bottom: 4%; left: 12%; background: var(--surface); color: var(--text); }
/* 309 */
.sec-hero.v309 .p3-num.sm { display: grid; place-items: center; width: 34px; height: 34px; margin-bottom: 10px; border: 1px solid var(--accent); border-radius: 50%; color: color-mix(in srgb, var(--accent) 50%, var(--dark-text)); font-size: .8rem; font-weight: 800; }
.sec-hero.v309 .p3-dl { margin-top: 20px; background: var(--dark-surface); }
.sec-hero .p3-mini.fill { background: var(--accent); color: #ffffff; }
.sec-hero.v309 .p3-line { background: transparent; border-radius: 0; border-bottom: 1px solid var(--line); padding: 0; }
.sec-hero.v309 .p3-line span { border-radius: 0; }
.sec-hero.v309 .p3-line span.on { background: transparent; color: var(--text); border-bottom: 3px solid var(--text); }
.sec-hero.v309 .p3-vs { position: relative; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); max-width: 620px; margin: 0 auto; background: #fff; color: #222; }
.sec-hero.v309 .p3-vcol { padding: 0 0 22px; }
.sec-hero.v309 .p3-vcol b { display: block; padding: 16px; background: #1d1d1d; color: #fff; text-align: center; }
.sec-hero.v309 .p3-vcol.alt b { background: var(--accent); color: #ffffff; }
.sec-hero.v309 .p3-vcol p { margin: 16px 18px 6px; font-size: .9rem; }
.sec-hero.v309 .p3-vcol small { margin: 0 18px; color: #666; }
.sec-hero.v309 .p3-stamp { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%) rotate(-14deg); display: grid; place-items: center; width: 76px; height: 76px; border-radius: 50%; background: #e3342f; color: #fff; font-weight: 900; font-size: 1.2rem; box-shadow: 0 0 0 4px #fff, var(--shadow); }
.sec-hero.v309 .p3-under { margin-top: 24px; }
/* 310 */
.sec-hero.v310 .p3-steps { background: transparent; border-radius: 0; gap: 0 clamp(10px, 3vw, 40px); border-bottom: 1px solid var(--line); padding: 0; }
.sec-hero.v310 .p3-steps span { border-radius: 0; font-size: clamp(16px, 2vw, 24px); font-weight: 900; color: var(--muted); padding: 8px 4px; }
.sec-hero.v310 .p3-steps span.on { background: transparent; color: var(--text); border-bottom: 3px solid var(--text); }
.sec-hero.v310 .p3-screen { display: grid; gap: 16px; max-width: 760px; margin: 0 auto; padding: clamp(18px, 3vw, 32px); border: 1px solid var(--line); border-radius: calc(var(--radius) * 1.5); box-shadow: var(--shadow); background: var(--surface); }
.sec-hero.v310 .p3-callout { justify-self: start; margin: 0; padding: 6px 14px; border: 3px solid var(--accent); background: var(--brand); color: var(--brand-contrast); font-weight: 800; }
.sec-hero.v310 .p3-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 18px 20px; border-radius: var(--radius); background: var(--brand); color: var(--brand-contrast); }
.sec-hero.v310 .p3-bar b { display: block; }
.sec-hero.v310 .p3-bar span { font-size: .85rem; opacity: .9; }
.sec-hero.v310 .p3-add { display: block; padding: 14px; border: 3px solid var(--accent); text-align: center; font-weight: 800; color: var(--brand-text); text-decoration: none; }
.sec-hero.v310 .p3-down { justify-self: center; width: 0; height: 0; border: 14px solid transparent; border-top: 16px solid var(--accent); border-bottom: 0; }
.sec-hero.v310 .p3-rows { display: grid; border-top: 2px solid var(--text); }
.sec-hero.v310 .p3-rows div { display: flex; gap: 16px; padding: 10px 6px; border-bottom: 1px solid var(--line); font-size: .9rem; }
.sec-hero.v310 .p3-rows span { color: var(--muted); }
/* 311 */
.sec-hero.v311 .p3-col { display: grid; gap: 24px; max-width: 560px; margin: 0 auto; }
.sec-hero.v311 .p3-bookcard, .sec-hero.v311 .p3-dlcard { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 18px; align-items: center; padding: 18px 20px; border: 1px solid var(--brand); border-radius: var(--radius); background: var(--surface); }
.sec-hero.v311 .p3-book { position: relative; display: grid; align-content: start; width: 92px; height: 120px; padding: 10px 8px; border-radius: 3px 8px 8px 3px; background: linear-gradient(90deg, color-mix(in srgb, var(--brand) 70%, #000) 0 8px, var(--brand) 8px); color: var(--brand-contrast); font-size: .72rem; box-shadow: var(--shadow); }
.sec-hero.v311 .p3-book b { padding-left: 6px; }
.sec-hero.v311 .p3-book i { position: absolute; left: 16px; right: 8px; bottom: 12px; height: 26px; border-radius: 3px; background: color-mix(in srgb, var(--brand-contrast) 25%, transparent); }
.sec-hero.v311 .p3-small { margin: 0 0 8px; font-size: .85rem; color: var(--muted); }
.sec-hero.v311 .p3-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.sec-hero.v311 .p3-chips span { padding: 4px 12px; border-radius: 999px; background: var(--brand-soft); color: var(--brand-text); font-size: .8rem; font-weight: 600; }
.sec-hero.v311 .p3-books { display: flex; gap: 4px; }
.sec-hero.v311 .p3-books i { width: 36px; height: 50px; border-radius: 2px 5px 5px 2px; background: var(--brand); box-shadow: var(--shadow); }
.sec-hero.v311 .p3-books i + i { background: var(--accent); }
.sec-hero.v311 .p3-dlcard b { display: block; }
.sec-hero.v311 .p3-dlcard small { display: block; margin-bottom: 8px; color: var(--muted); }
.sec-hero.v311 .p3-dlcard .p3-mini { background: var(--text); color: var(--bg); }
/* 312 */
.sec-hero.v312 .p3-board { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 2px; margin-top: 18px; padding: 10px 14px; border-radius: var(--radius); background: var(--dark-bg); color: var(--dark-text); font-size: clamp(22px, 3vw, 34px); font-weight: 800; }
.sec-hero.v312 .p3-small { margin: 8px 0 18px; color: var(--muted); font-size: .88rem; }
.sec-hero.v312 .p3-right { position: relative; min-height: 220px; }
.sec-hero.v312 .p3-graph { position: absolute; inset: 10% 0 0 18%; width: 82%; height: 80%; }
.sec-hero.v312 .p3-graph polyline { fill: none; stroke: var(--brand); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; opacity: .55; }
.sec-hero.v312 .p3-graph circle { fill: var(--surface); stroke: var(--brand); stroke-width: 3; }
.sec-hero.v312 .p3-cup { position: absolute; left: 0; bottom: 0; width: 120px; height: 150px; }
.sec-hero.v312 .p3-cup::before { content: ''; position: absolute; left: 10px; right: 10px; top: 0; height: 90px; border-radius: 0 0 60px 60px; background: linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 55%, #000)); }
.sec-hero.v312 .p3-cup::after { content: ''; position: absolute; left: 30px; right: 30px; bottom: 0; height: 60px; background: linear-gradient(var(--accent), var(--accent)) center top / 16px 34px no-repeat, linear-gradient(color-mix(in srgb, var(--accent) 60%, #000), color-mix(in srgb, var(--accent) 60%, #000)) center bottom / 100% 24px no-repeat; }
/* 313 */
.sec-hero.v313 .p3-doccard { display: grid; gap: 20px; }
.sec-hero.v313 .p3-doccard .a-title, .sec-hero.v313 .p3-doccard .a-text { color: #222; }
.sec-hero.v313 .p3-panel { background: #fff; color: #222; }
.sec-hero.v313 .p3-docs { position: relative; height: 180px; max-width: 420px; width: 100%; margin: 0 auto; }
.sec-hero.v313 .p3-sheet { position: absolute; left: 6%; top: 0; width: 52%; height: 100%; background: repeating-linear-gradient(#fff 0 12px, #e5e5e5 12px 14px) content-box, #fff; padding: 18px 14px; border: 1px solid #ddd; box-shadow: 0 6px 20px rgba(0,0,0,.08); }
.sec-hero.v313 .p3-sheet.s2 { left: auto; right: 6%; top: 14px; }
.sec-hero.v313 .p3-notes { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
.sec-hero.v313 .p3-note { padding: 8px 14px; border: 2px solid var(--tone-brand-bg); border-radius: 6px; background: #fff; color: #222; font-size: .85rem; box-shadow: var(--shadow); }
/* 314 */
.sec-hero.v314 { position: relative; overflow: hidden; }
.sec-hero.v314 > .sec-inner { position: static; animation: none; }
.sec-hero.v314 .p3-bg { position: absolute; inset: 0; }
.sec-hero.v314 .p3-bg img { width: 100%; height: 100%; object-fit: cover; filter: grayscale(.6); }
.sec-hero.v314 .p3-bg::after { content: ''; position: absolute; inset: 0; background: color-mix(in srgb, var(--dark-bg) 80%, transparent); }
.sec-hero.v314 .p3-over { position: relative; text-align: center; display: flex; flex-direction: column; align-items: center; }
.sec-hero.v314 .p3-over .a-text { margin-left: auto; margin-right: auto; }
.sec-hero.v314 .p3-circles { display: flex; flex-wrap: wrap; justify-content: center; gap: 28px; margin: 28px 0; padding: 0; list-style: none; counter-reset: s; }
.sec-hero.v314 .p3-circles li { position: relative; display: grid; place-content: center; gap: 4px; width: 140px; aspect-ratio: 1; padding: 12px; border-radius: 50%; background: #fff; color: #222; box-shadow: 0 0 0 5px color-mix(in srgb, var(--accent) 70%, transparent); font-size: .88rem; }
.sec-hero.v314 .p3-circles li small { color: color-mix(in srgb, var(--dark-accent, var(--accent)) 38%, #161616); font-weight: 800; } /* 흰 동그라미 위 4.5:1 이상 */
.sec-hero.v314 .p3-circles li + li::before { content: '›'; position: absolute; left: -22px; top: 50%; transform: translateY(-50%); color: var(--dark-text); font-size: 1.5rem; }
.sec-hero.v314 .p3-wide { display: block; width: min(100%, 420px); padding: 16px; border-radius: 4px; background: color-mix(in srgb, var(--accent) 50%, #fff); color: var(--dark-bg); font-weight: 800; text-align: center; text-decoration: none; } /* 밝힌 강조색 + 어두운 글자: 어떤 강조색이든 4.5:1 이상 */
@media (max-width: 720px) {
  .sec-hero.v301 .p3-wrow, .sec-hero.v306 .p3-cols { grid-template-columns: minmax(0, 1fr); }
  .sec-hero.v301 .p3-wcard + .p3-wcard { border-left: 0; border-top: 1px solid #ddd; }
  .sec-hero.v302 .p3-crow { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .sec-hero:is(.v304,.v312) .p3-split, .sec-hero.v308 .p3-soft { grid-template-columns: minmax(0, 1fr); }
  .sec-hero.v304 .p3-right .p3-fig { max-width: 180px; }
  .sec-hero.v305 .p3-pcard { grid-template-columns: minmax(0, 1fr); padding-top: 20px; }
  .sec-hero.v305 .p3-pcard .p3-person { display: none; }
  .sec-hero.v307 .p3-row { flex-direction: column; text-align: center; }
  .sec-hero.v308 .p3-bub { position: static; display: inline-block; margin: 8px 6px 0 0; }
  .sec-hero.v308 .p3-tilt { transform: none; }
  .sec-hero.v309 .p3-vs { grid-template-columns: minmax(0, 1fr); padding-bottom: 90px; }
  .sec-hero.v311 .p3-bookcard, .sec-hero.v311 .p3-dlcard { gap: 12px; padding: 14px; }
  .sec-hero.v311 .p3-book { width: 70px; height: 92px; }
  .sec-hero.v312 .p3-right { min-height: 170px; }
  .sec-hero.v314 .p3-circles { gap: 12px; }
  .sec-hero.v314 .p3-circles li { width: 128px; }
  .sec-hero.v314 .p3-circles li + li::before { display: none; }
}`;

// ═════════════════════ 띠배너 ═════════════════════
const mBadge = (p, cls = 'p3-badge') => (isBlank(p.라벨) ? '' : `<span class="${cls}">${esc(p.라벨)}</span>`);
const mTitle = (p, cls = 'p3-t') => (isBlank(p.제목) ? '' : `<h2 class="${cls}">${hl(p.제목)}</h2>`);
const mTitle1 = (p, cls = 'p3-t') => (isBlank(p.제목) ? '' : `<h2 class="${cls}">${hl(one(p.제목))}</h2>`);
const mText = (p, cls = 'p3-x') => (isBlank(p.글) ? '' : `<p class="${cls}">${brs(p.글)}</p>`);
const mHref = (p) => esc(safeUrl(p.링크));
const mBtn = (p, cls = 'p3-btn') => (isBlank(p.링크) || isBlank(p.버튼글자) ? '' : `<a class="${cls}" href="${mHref(p)}"${ext(p.링크)}>${esc(p.버튼글자)} ›</a>`);
const card = (f, extra = '') => `<strong>${esc(f.제목)}</strong>${isBlank(f.글) ? '' : `<span>${esc(f.글)}</span>`}${extra}`;

const midShapes = [
  {
    id: 101, name: '마감 띠 + 쿠폰권 카드 2장', 묶음: '마감·혜택', usage: 1, source: 'shots/21180ac7cd53/p1_s05.jpg', 조사: [sv(MK, 7, 801)],
    html: (c) => {
      const p = c.props;
      const cards = items(c, 2).map((f) => `<div class="p3-tk">${card(f)}<span class="p3-ticket" aria-hidden="true"><b>${esc(f.제목)}</b></span></div>`).join('');
      return c.wrap(`${deadline(p.마감, mBtn(p, 'p3-mini'))}<div class="p3-mc">${mBadge(p)}${mTitle(p)}${mText(p)}</div>${cards ? `<div class="p3-tks">${cards}</div>` : ''}`);
    },
  },
  {
    id: 102, name: '기획전 포스터 카드 줄', 묶음: '카드 줄', usage: 1, source: 'shots/7930cdb7f60b/p0_s07.jpg', 조사: [sv(MK, 8, 1229)],
    html: (c) => {
      const p = c.props; const it = items(c, 2); const ph = pics(c, 1)[0]; const t = teachers(c)[0];
      const first = `<div class="p3-po soft">${mBadge(p)}${mTitle(p, 'p3-pt')}${t ? person(t.이름) : ''}</div>`;
      const mids = it.map((f, i) => `<div class="p3-po ${i ? 'acc' : 'brand'}"><small>${esc(f.작은 || c.academy.이름 || '')}</small><strong>${esc(f.제목)}</strong>${isBlank(f.글) ? '' : `<span>${esc(f.글)}</span>`}${mBtn(p, 'p3-pobtn')}</div>`).join('');
      const last = ph ? `<div class="p3-po photo">${pic(ph)}${mText(p)}</div>` : '';
      return c.wrap(`<div class="p3-head"><b>${esc(isBlank(p.라벨) ? '기획전' : p.라벨)}</b><span aria-hidden="true">‹ 1 / 4 ›</span></div><div class="p3-pos">${first}${mids}${last}</div>`);
    },
  },
  {
    id: 103, name: '색 카드 2장 + 아래 설명', 묶음: '카드 줄', usage: 1, source: 'shots/7dc33587ef13/p0_s02.jpg', 조사: [sv(MK, 10, 2257)],
    html: (c) => {
      const p = c.props; const ph = pics(c, 2);
      const cs = items(c, 2).map((f, i) => `<div class="p3-cc"><div class="p3-cctop${i ? ' alt' : ''}"><div><strong>${esc(f.제목)}</strong>${isBlank(f.작은 || p.라벨) ? '' : `<span class="p3-pill">${esc(f.작은 || p.라벨)}</span>`}</div>${ph[i] ? pic(ph[i]) : ''}</div><div class="p3-ccbot"><b>${esc(f.제목)}</b>${isBlank(f.글) ? '' : `<span>${esc(f.글)} ›</span>`}</div></div>`).join('');
      return c.wrap(`${mTitle1(p, 'p3-t sm')}<div class="p3-ccs">${cs}</div>`);
    },
  },
  {
    id: 104, name: '썸네일 배너 3장', 묶음: '카드 줄', usage: 1, source: 'shots/6620753a842f/p1_s07.jpg', 조사: [sv(MK, 11, 2462)],
    html: (c) => {
      const p = c.props; const ph = pics(c, 3);
      const tiles = items(c, 3).map((f, i) => `<a class="p3-th" href="${isBlank(p.링크) ? '#' : mHref(p)}">${ph[i] ? `<span class="p3-thbg" aria-hidden="true">${img({ ...ph[i], 설명: '' })}</span>` : ''}<small>${esc(c.academy.이름 || '')}</small><strong>${esc(f.제목)}</strong></a>`).join('');
      return c.wrap(`${isBlank(p.제목) ? '' : `<h2 class="p3-vh">${esc(one(p.제목).replace(/\*/g, ''))}</h2>`}<div class="p3-ths">${tiles}</div>`);
    },
  },
  {
    id: 105, name: '어두운 바탕 + 도형 + 긴 띠', 묶음: '어두운 바탕', usage: 1, source: 'shots/e8cfa6923ac6/p0_s03.jpg', 조사: [sv(MK, 12, 278)],
    html: (c) => {
      const p = c.props;
      return c.wrap(`<span class="p3-ring" aria-hidden="true"></span><span class="p3-ring r2" aria-hidden="true"></span><span class="p3-tri" aria-hidden="true"></span><div class="p3-mc">${mBadge(p)}${mText(p)}${mTitle(p)}</div><div class="p3-long"><span>${esc(isBlank(p.라벨) ? '' : p.라벨)}</span>${mBtn(p, 'p3-mini')}</div>`, 'dark');
    },
  },
  {
    id: 106, name: '과정 탭 + 반반 색면 + 시계', 묶음: '탭 + 그림', usage: 1, source: 'shots/19bf8d45a02d/p0_s12.jpg', 조사: [sv(MK, 13, 679)],
    html: (c) => {
      const p = c.props; const ks = courses(c); const ph = pics(c, 1)[0]; const f = feats(c)[0];
      const time = list(c.academy.시간표).find((x) => !isBlank(x?.시간));
      return c.wrap(`${tabs(ks.map((k) => k.제목), 'p3-bar')}<div class="p3-mc">${mTitle(p)}${mText(p)}</div><div class="p3-half"><div class="p3-hl">${f ? `<strong>${esc(f.제목)}</strong>${isBlank(f.글) ? '' : `<span>${esc(f.글)}</span>`}` : ''}${mBtn(p)}</div><div class="p3-hr">${ph ? pic(ph) : ''}</div>${time ? `<div class="p3-clock" aria-label="수업 시간 ${esc(time.시간)}"><small>${esc(time.요일 || '')}</small><b>${esc(str(time.시간).split('~')[0])}</b><small>${esc(time.반 || '')}</small></div>` : ''}</div>`);
    },
  },
  {
    id: 107, name: '과정 탭 + 동그라미 넘기기', 묶음: '탭 + 그림', usage: 1, source: 'shots/19bf8d45a02d/p0_s34.jpg', 조사: [sv(MK, 14, 701)],
    html: (c) => {
      const p = c.props; const f = feats(c).slice(0, 3);
      const circles = f.map((x, i) => `<div class="p3-ci${i === 1 ? ' on' : ''}"><span aria-hidden="true">${esc(x.아이콘 || '●')}</span><b>${esc(x.제목)}</b></div>`).join('');
      return c.wrap(`${tabs(courses(c).map((k) => k.제목), 'p3-bar')}<div class="p3-mc">${mTitle(p)}</div>${circles ? `<div class="p3-cis">${circles}</div><p class="p3-pager" aria-hidden="true">‹ <b>02</b> ›</p>` : ''}<div class="p3-mc">${mText(p)}${mBtn(p)}</div><span class="p3-dot d1" aria-hidden="true"></span><span class="p3-dot d2" aria-hidden="true"></span><span class="p3-dot d3" aria-hidden="true"></span>`);
    },
  },
  {
    id: 108, name: '버튼 카드 3장 + 아래 띠', 묶음: '카드 줄', usage: 1, source: 'shots2/0624fab02b3a/pg163_n07.jpg', 조사: [sv(MK, 15, 1190)],
    html: (c) => {
      const p = c.props;
      const cs = items(c, 3).map((f) => `<div class="p3-bc"><div>${card(f)}</div>${isBlank(p.버튼글자) ? '' : `<a class="p3-bcbtn" href="${isBlank(p.링크) ? '#' : mHref(p)}">${esc(p.버튼글자)} ›</a>`}</div>`).join('');
      return c.wrap(`<div class="p3-bcs">${cs}</div><div class="p3-strip">${mBadge(p)}${mTitle1(p, 'p3-st')}${mText(p)}</div>`);
    },
  },
  {
    id: 109, name: '어두운 바탕 + 후기 카드 줄', 묶음: '어두운 바탕', usage: 1, source: 'shots/7930cdb7f60b/p2_s11.jpg', 조사: [sv(MK, 16, 1250)],
    html: (c) => {
      const p = c.props;
      const cs = reviews(c).slice(0, 4).map((r) => `<div class="p3-rv">${isBlank(r.태그) ? '' : `<b>${esc(r.태그)}</b>`}<p>${esc(r.글)}</p>${isBlank(r.이름) ? '' : `<small>- ${esc(r.이름)} -</small>`}</div>`).join('');
      return c.wrap(`<div class="p3-mc">${mBadge(p)}${mTitle(p)}${mText(p)}${mBtn(p)}</div>${cs ? `<div class="p3-rvs">${cs}</div>` : ''}`, 'dark');
    },
  },
  {
    id: 110, name: '가운데 카드 + 양옆 흐린 카드', 묶음: '카드형', usage: 1, source: 'shots/d5a8fbab9a66/p0_s05.jpg', 조사: [sv(MK, 18, 1809)],
    html: (c) => {
      const p = c.props; const f = feats(c); const r = results(c)[0];
      const side = (x) => `<div class="p3-side" aria-hidden="true">${x ? `<b>${esc(x.제목)}</b><span>${esc(x.글 || '')}</span>` : ''}</div>`;
      return c.wrap(`<div class="p3-peek">${side(f[0])}<div class="p3-main"><div>${mBadge(p, 'p3-small')}${mTitle(p)}${r && !isBlank(r.숫자) ? `<p class="p3-bignum">${esc(r.숫자)}<small>${esc(r.제목 || '')}</small></p>` : ''}${mBtn(p, 'p3-mini')}</div>${person()}</div>${side(f[1])}</div>`, 'tone-brand');
    },
  },
  {
    id: 111, name: '설명회 날짜 큰 글 + 연한 띠', 묶음: '가운데 큰 글', usage: 1, source: 'shots/49dc5646bc21/p0_s15.jpg', 조사: [sv(MK, 19, 1879)],
    html: (c) => {
      const p = c.props;
      return c.wrap(`<div class="p3-date">${arrows()}${mBadge(p, 'p3-small')}${mTitle1(p)}${isBlank(p.글) ? '' : `<p class="p3-gray">${esc(str(p.글).split(/\r?\n|\. /)[0])}</p>`}</div>${mBtn(p) ? `<div class="p3-soft">${mBtn(p, 'p3-link')}</div>` : ''}`);
    },
  },
  {
    id: 112, name: '글만 카드 두 장', 묶음: '카드형', usage: 1, source: 'shots/86b2b284452f/p0_s04.jpg', 조사: [sv(MK, 20, 2371)],
    html: (c) => {
      const p = c.props;
      const cs = items(c, 2).map((f, i) => `<div class="p3-tc">${isBlank(p.버튼글자) ? '' : `<span class="p3-tctop${i ? ' alt' : ''}">${esc(p.버튼글자)}</span>`}<strong>${esc(f.제목)}</strong>${isBlank(f.글) ? '' : `<a href="${isBlank(p.링크) ? '#' : mHref(p)}">${esc(f.글)} ›</a>`}</div>`).join('');
      return c.wrap(`${mTitle1(p, 'p3-t sm')}<div class="p3-tcs">${cs}</div>`);
    },
  },
  {
    id: 113, name: '혜택 목록 + 주의 글', 묶음: '목록형', usage: 1, source: 'shots/6620753a842f/p1_s35.jpg', 조사: [sv(MK, 21, 2490)],
    html: (c) => {
      const p = c.props;
      const li = items(c, 6).map((f) => `<li>${esc(f.제목)}${isBlank(f.글) ? '' : ` <span>(${esc(f.글)})</span>`}</li>`).join('');
      return c.wrap(`<div class="p3-box"><div class="p3-boxh">${isBlank(p.라벨) ? '' : `<span>${esc(p.라벨)}</span>`}${mTitle1(p, 'p3-bt')}</div>${li ? `<ol class="p3-ben">${li}</ol>` : ''}${isBlank(p.글) ? '' : `<p class="p3-notes2">※ ${brs(p.글)}</p>`}${mBtn(p)}</div>`);
    },
  },
  {
    id: 114, name: '큰 할인 문구 띠', 묶음: '색 바탕', usage: 1, source: 'shots/1c31197abb27/p0_s07.jpg', 조사: [sv(MK, 22, 2683)],
    html: (c) => {
      const p = c.props;
      const cell = (hide) => `<div class="p3-dc"${hide ? ' aria-hidden="true"' : ''}>${mTitle(p, 'p3-dt')}${mText(p)}${hide ? '' : mBtn(p, 'p3-mini')}</div>`;
      return c.wrap(`<div class="p3-dcs">${cell(false)}${cell(true)}<span class="p3-pg" aria-hidden="true">1 / 2</span></div>`, 'tone-brand');
    },
  },
  {
    id: 115, name: '그라데이션 띠 3개', 묶음: '색 바탕', usage: 1, source: 'shots/8e9114398de6/p0_s03.jpg', 조사: [sv(MK, 23, 2763)],
    html: (c) => {
      const p = c.props;
      const rows = items(c, 3).map((f, i) => `<div class="p3-gr g${i + 1}"><div><span>${esc(f.글 || f.작은 || '')}</span><strong>${esc(f.제목)}</strong></div><span class="p3-gico" aria-hidden="true">${esc(f.아이콘 || '★')}</span></div>`).join('');
      return c.wrap(`${isBlank(p.제목) ? '' : `<h2 class="p3-vh">${hl(one(p.제목))}</h2>`}<div class="p3-grs">${rows}</div>${mBtn(p) ? `<div class="p3-mc">${mBtn(p)}</div>` : ''}`);
    },
  },
  {
    id: 116, name: '할인 표 줄', 묶음: '목록형', usage: 1, source: 'shots/f27dbfb041ad/p1_s24.jpg', 조사: [sv(MK, 25, 4870)],
    html: (c) => {
      const p = c.props;
      const rows = list(c.academy.수강료).filter((x) => !isBlank(x?.과정)).map((x) => `<li><span>${esc(x.과정)}${isBlank(x.횟수) ? '' : ` · ${esc(x.횟수)}`}</span><b>${esc(x.금액 || '')}</b></li>`).join('');
      return c.wrap(`<div class="p3-box">${mTitle1(p, 'p3-bt')}${rows ? `<ul class="p3-fee">${rows}</ul>` : ''}${mText(p, 'p3-notes2')}${mBtn(p)}</div>`);
    },
  },
  {
    id: 117, name: '색 바탕 + 아이콘 카드 4장', 묶음: '색 바탕', usage: 1, source: 'shots/6819686d0929/p1_s02.jpg', 조사: [sv(MK, 26, 5227)],
    html: (c) => {
      const p = c.props;
      const cs = items(c, 4).map((f) => `<div class="p3-ic"><span aria-hidden="true">${esc(f.아이콘 || '✓')}</span><b>${esc(f.제목)}</b></div>`).join('');
      return c.wrap(`<div class="p3-mc">${mTitle1(p)}${isBlank(p.글) ? '' : `<p class="p3-x p3-dash">${esc(one(p.글))}</p>`}</div>${cs ? `<div class="p3-ics">${arrows()}${cs}</div>` : ''}${mBtn(p) ? `<div class="p3-mc">${mBtn(p)}</div>` : ''}`, 'tone-brand');
    },
  },
  {
    id: 118, name: '숫자판 + 흐르는 명단', 묶음: '가운데 큰 글', usage: 1, source: 'shots/493c44088989/p2_s02.jpg', 조사: [sv(MK, 27, 5669)],
    html: (c) => {
      const p = c.props; const r = results(c).find((x) => !isBlank(x.숫자));
      const names = [...results(c).map((x) => `${x.연도 || ''} ${x.제목 || ''}`.trim()), ...reviews(c).map((x) => `${x.태그 || ''} ${x.이름 || ''}`.trim()), ...notices(c).map((x) => x.제목)].filter((x) => !isBlank(x));
      return c.wrap(`<div class="p3-mc">${mBadge(p)}${r ? `<p class="p3-count">${isBlank(r.제목) ? '' : `<span>${esc(r.제목)}</span>`}<b class="p3-board">${digits(r.숫자)}</b></p>` : ''}${names.length ? `<div class="p3-roll" aria-hidden="true"><ul>${[...names, ...names].map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>` : ''}${mTitle1(p, 'p3-t sm')}${mText(p)}${mBtn(p)}</div>`);
    },
  },
  {
    id: 119, name: '왼쪽 제목 + 카드 4장', 묶음: '카드 줄', usage: 1, source: 'shots/1656fa32fd89/p0_s07.jpg', 조사: [sv(MK, 28, 5730)],
    html: (c) => {
      const p = c.props; const ph = pics(c, 4);
      const cs = items(c, 4).map((f, i) => `<div class="p3-lc">${ph[i] ? `<div class="p3-lcph">${pic(ph[i])}</div>` : `<div class="p3-lcph p3-face" aria-hidden="true">${esc(f.아이콘 || '')}</div>`}<small>${esc(f.작은 || p.라벨 || '')}</small><b>${esc(f.제목)}</b>${isBlank(f.글) ? '' : `<span>${esc(f.글)}</span>`}</div>`).join('');
      return c.wrap(`<div class="p3-lr"><div class="p3-ll">${mTitle(p)}${mText(p)}${mBtn(p, 'p3-link')}</div><div class="p3-lcs">${cs}</div></div>`);
    },
  },
  {
    id: 120, name: '기사 카드 + 오른쪽 목록', 묶음: '카드형', usage: 1, source: 'shots/beb47dcc7165/p0_s02.jpg', 조사: [sv(MK, 30, 5872)],
    html: (c) => {
      const p = c.props; const ph = pics(c, 1)[0];
      const li = notices(c).slice(0, 6).map((n, i) => `<li class="${i ? '' : 'on'}"><span>${esc(n.제목)}</span><i>+ 더보기</i></li>`).join('');
      return c.wrap(`<div class="p3-news"><div class="p3-nl">${mBadge(p)}${mTitle(p)}${mText(p)}${mBtn(p, 'p3-link')}<p class="p3-pages" aria-hidden="true">1 <b>2</b> 3</p></div>${ph ? `<div class="p3-nph">${pic(ph)}</div>` : ''}${li ? `<ul class="p3-nlist">${li}</ul>` : ''}</div>`);
    },
  },
  {
    id: 121, name: '배너 그림 두 장', 묶음: '색 바탕', usage: 1, source: 'shots/e53b70683234/p0_s02.jpg', 조사: [sv(MK, 31, 6411)],
    html: (c) => {
      const p = c.props; const f = feats(c)[0];
      return c.wrap(`<div class="p3-two"><a class="p3-b1" href="${isBlank(p.링크) ? '#' : mHref(p)}">${mBadge(p, 'p3-small')}<strong>${hl(one(p.제목))}</strong>${isBlank(p.글) ? '' : `<span>[${esc(one(p.글))}]</span>`}<em>${esc(c.academy.이름 || '')}</em></a>${f ? `<div class="p3-b2"><strong>${esc(f.제목)}</strong>${isBlank(f.글) ? '' : `<span>${esc(f.글)}</span>`}</div>` : ''}</div>`);
    },
  },
  {
    id: 122, name: '파스텔 카드 3장 + 알약 버튼', 묶음: '카드형', usage: 1, source: 'shots/de38d892509d/p0_s04.jpg', 조사: [sv(MK, 32, 6682)],
    html: (c) => {
      const p = c.props;
      const cs = items(c, 3).map((f, i) => `<div class="p3-pc c${i + 1}"><small>${esc(c.academy.이름 || '')}</small><strong>${esc(f.제목)}</strong>${isBlank(f.글) ? '' : `<span>${esc(f.글)}</span>`}${mBtn(p, 'p3-pill2')}</div>`).join('');
      return c.wrap(`${mTitle1(p, 'p3-t sm')}<div class="p3-pcs">${cs}</div>`);
    },
  },
  {
    id: 123, name: '사진 바탕 + 인물 카드 4장', 묶음: '사진 바탕', usage: 1, source: 'shots/3de57b517619/p0_s04.jpg', 조사: [sv(MK, 33, 6845)],
    html: (c) => {
      const p = c.props; const bg = pics(c, 1)[0]; const ts = teachers(c).slice(0, 4);
      const cs = ts.map((t) => `<div class="p3-pp">${person()}<b>${esc(t.이름)}</b>${list(t.약력).length ? `<span>${esc(list(t.약력).join(' / '))}</span>` : ''}</div>`).join('');
      return c.wrap(`${bg ? `<div class="p3-bg" aria-hidden="true">${img({ ...bg, 설명: '' })}</div>` : ''}<div class="p3-mc p3-over">${mBadge(p, 'p3-small')}${isBlank(p.제목) ? '' : `<h2 class="p3-spaced">${esc(one(p.제목).replace(/\*/g, ''))}</h2>`}${mText(p)}${subjects(c).length ? `<p class="p3-links">${subjects(c).map((s, i) => `<span class="${i ? '' : 'on'}">${esc(s)}</span>`).join('')}</p>` : ''}</div>${cs ? `<div class="p3-pps">${arrows()}${cs}</div>` : ''}`, 'dark p3-photo');
    },
  },
  {
    id: 124, name: '어두운 바탕 + 소식 카드 + 사진', 묶음: '어두운 바탕', usage: 1, source: 'shots/d6a2f44224b3/p0_s03.jpg', 조사: [sv(MK, 35, 7757)],
    html: (c) => {
      const p = c.props; const n = notices(c)[0]; const ph = pics(c, 1)[0];
      return c.wrap(`<span class="p3-ring" aria-hidden="true"></span><span class="p3-ring r2" aria-hidden="true"></span><div class="p3-mc">${mTitle(p, 'p3-t p3-faint')}</div><div class="p3-nw"><div class="p3-nwc">${mBadge(p)}${n ? `<b>${esc(n.제목)}</b>${isBlank(n.글) ? '' : `<p>${esc(n.글)}</p>`}` : ''}${mText(p)}${mBtn(p, 'p3-link')}<p class="p3-nav" aria-hidden="true"><span>‹</span><span>›</span></p></div>${ph ? `<div class="p3-nwph">${pic(ph)}</div>` : ''}</div>`, 'dark');
    },
  },
  {
    id: 125, name: '혜택 카드 3장 (첫 칸 강조)', 묶음: '카드 줄', usage: 1, source: 'shots/325627596adf/p0_s05.jpg', 조사: [sv(MK, 36, 8527)],
    html: (c) => {
      const p = c.props;
      const cs = items(c, 3).map((f, i) => `<div class="p3-be${i ? '' : ' big'}"><strong>${esc(f.제목)}</strong>${isBlank(f.글) ? '' : `<span>${esc(f.글)}</span>`}${i === 0 && f.아이콘 ? `<i aria-hidden="true">${esc(f.아이콘)}</i>` : ''}${isBlank(p.링크) ? '' : `<a href="${mHref(p)}">자세히 보기 ›</a>`}</div>`).join('');
      return c.wrap(`${mTitle1(p, 'p3-t sm p3-lt')}<div class="p3-bes">${cs}</div>`);
    },
  },
];

const MID_CSS = `${SHARED_CSS}
.sec-midband:is(.v101,.v102,.v103,.v104,.v105,.v106,.v107,.v108,.v109,.v110,.v111,.v112,.v113,.v114,.v115,.v116,.v117,.v118,.v119,.v120,.v121,.v122,.v123,.v124,.v125) .p3-t { margin: 0; font-family: var(--font-head); font-size: clamp(24px, 3vw, 38px); font-weight: 800; letter-spacing: -0.03em; line-height: 1.25; color: var(--text); }
.sec-midband .p3-t em, .sec-midband .p3-dt em, .sec-midband .p3-vh em, .sec-midband .p3-b1 em { font-style: normal; color: var(--accent); }
.sec-midband .p3-t.sm { font-size: clamp(20px, 2.2vw, 28px); margin-bottom: 20px; }
.sec-midband .p3-x { margin: 12px 0 0; color: var(--muted); }
.sec-midband .p3-btn { display: inline-flex; align-items: center; margin-top: 20px; min-height: 44px; padding: 0 22px; border-radius: var(--radius); background: var(--brand); color: var(--brand-contrast); font-weight: 700; text-decoration: none; }
.sec-midband .p3-link { display: inline-block; margin-top: 16px; color: var(--brand-text); font-weight: 700; text-decoration: none; border-bottom: 1px solid currentColor; }
.sec-midband .p3-badge { display: inline-block; margin-bottom: 12px; padding: 3px 12px; border-radius: 99px; background: var(--brand); color: var(--brand-contrast); font-size: .78rem; font-weight: 700; letter-spacing: .06em; }
.sec-midband .p3-small { display: block; margin: 0 0 8px; font-size: .88rem; font-weight: 700; color: var(--accent); }
.sec-midband .p3-mc { position: relative; z-index: 1; text-align: center; display: flex; flex-direction: column; align-items: center; max-width: 820px; margin: 0 auto; }
.sec-midband .p3-vh { margin: 0 0 18px; font-size: 1.1rem; font-weight: 800; text-align: center; }
.sec-midband .p3-bar { width: 100%; border-radius: 0; margin: 0 0 32px; padding: 0; gap: 0; background: var(--dark-bg); color: var(--dark-text); display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); }
.sec-midband .p3-bar span { border-radius: 0; padding: 12px 8px; text-align: center; font-size: .9rem; }
.sec-midband .p3-bar span.on { background: var(--brand); color: var(--brand-contrast); }
/* 101 */
.sec-midband .p3-tks { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; max-width: 760px; margin: 28px auto 0; }
.sec-midband .p3-tk { display: grid; gap: 6px; align-content: start; padding: 24px; border: 1px solid var(--line); border-radius: calc(var(--radius) * 2); background: var(--surface); box-shadow: var(--shadow); }
.sec-midband .p3-tk > strong { font-size: 1.25rem; }
.sec-midband .p3-tk > span { color: var(--muted); font-size: .88rem; }
.sec-midband .p3-ticket { justify-self: center; margin-top: 14px; display: grid; place-items: center; width: 80%; min-height: 72px; padding: 10px 18px; border-radius: 8px; transform: rotate(-6deg); background: linear-gradient(135deg, var(--brand), color-mix(in srgb, var(--brand) 60%, var(--accent))); color: var(--brand-contrast); text-align: center; -webkit-mask: radial-gradient(circle 10px at 0 50%, #0000 98%, #000) left / 51% 100% no-repeat, radial-gradient(circle 10px at 100% 50%, #0000 98%, #000) right / 51% 100% no-repeat; mask: radial-gradient(circle 10px at 0 50%, #0000 98%, #000) left / 51% 100% no-repeat, radial-gradient(circle 10px at 100% 50%, #0000 98%, #000) right / 51% 100% no-repeat; }
/* 102 */
.sec-midband .p3-head { display: flex; justify-content: space-between; margin-bottom: 14px; font-size: .9rem; color: var(--muted); }
.sec-midband .p3-head b { color: var(--text); }
.sec-midband .p3-pos { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; align-items: stretch; }
.sec-midband .p3-po { display: flex; flex-direction: column; gap: 8px; min-height: 280px; padding: 20px 16px; border-radius: 6px; overflow: hidden; }
.sec-midband .p3-po.soft { background: var(--brand-soft); }
.sec-midband .p3-po .p3-pt { margin: 0; font-size: 1.2rem; line-height: 1.35; }
.sec-midband .p3-po.soft .p3-person { margin-top: auto; color: var(--brand-text); }
.sec-midband .p3-po.soft .p3-fig { max-width: 120px; }
.sec-midband .p3-po.brand { background: var(--brand); color: var(--brand-contrast); border: 3px solid var(--accent); }
.sec-midband .p3-po.acc { background: var(--accent); color: #fff; border: 3px solid var(--brand); }
.sec-midband .p3-po small { font-size: .78rem; opacity: .9; }
.sec-midband .p3-po strong { font-size: 1.3rem; line-height: 1.3; }
.sec-midband .p3-po span { font-size: .85rem; opacity: .9; }
.sec-midband .p3-pobtn { margin-top: auto; padding: 10px; border-radius: 4px; background: #111; color: #fff; text-align: center; font-size: .85rem; font-weight: 700; text-decoration: none; }
.sec-midband .p3-po.photo { padding: 0; gap: 0; }
.sec-midband .p3-po.photo img { width: 100%; flex: 1; min-height: 160px; object-fit: cover; }
.sec-midband .p3-po.photo .p3-x { margin: 0; padding: 12px; font-size: .85rem; }
/* 103 */
.sec-midband .p3-ccs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
.sec-midband .p3-cctop { display: grid; grid-template-columns: minmax(0, 1fr) 42%; gap: 12px; align-items: end; padding: 24px 24px 0; border-radius: var(--radius) var(--radius) 0 0; background: color-mix(in srgb, var(--brand) 18%, var(--surface)); min-height: 180px; }
.sec-midband .p3-cctop.alt { background: color-mix(in srgb, var(--accent) 20%, var(--surface)); }
.sec-midband .p3-cctop > div { align-self: center; padding-bottom: 24px; }
.sec-midband .p3-cctop strong { display: block; font-size: 1.35rem; line-height: 1.3; margin-bottom: 12px; }
.sec-midband .p3-pill { display: inline-block; padding: 4px 14px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-size: .8rem; font-weight: 700; }
.sec-midband .p3-cctop img { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 8px 8px 0 0; }
.sec-midband .p3-ccbot { display: grid; gap: 2px; padding: 14px 18px; border: 1px solid var(--line); border-top: 0; border-radius: 0 0 var(--radius) var(--radius); background: var(--surface); }
.sec-midband .p3-ccbot span { color: var(--muted); font-size: .85rem; }
/* 104 */
.sec-midband .p3-ths { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.sec-midband .p3-th { position: relative; display: flex; flex-direction: column; justify-content: flex-end; gap: 4px; aspect-ratio: 16 / 9; padding: 14px; overflow: hidden; background: linear-gradient(135deg, var(--brand), var(--accent)); color: #fff; text-decoration: none; }
.sec-midband .p3-thbg { position: absolute; inset: 0; }
.sec-midband .p3-thbg img { width: 100%; height: 100%; object-fit: cover; }
.sec-midband .p3-thbg::after { content: ''; position: absolute; inset: 0; background: linear-gradient(transparent 30%, color-mix(in srgb, var(--brand) 85%, #000)); }
.sec-midband .p3-th small, .sec-midband .p3-th strong { position: relative; }
.sec-midband .p3-th small { position: absolute; top: 10px; left: 12px; font-size: .72rem; font-weight: 700; }
.sec-midband .p3-th strong { font-size: clamp(18px, 2vw, 26px); font-weight: 900; line-height: 1.2; text-shadow: 0 2px 0 #000, 0 0 6px rgba(0,0,0,.5); }
/* 105 · 124 장식 */
.sec-midband:is(.v105,.v124) { position: relative; overflow: hidden; }
.sec-midband:is(.v105,.v124) > .sec-inner { position: relative; }
.sec-midband .p3-ring { position: absolute; top: -30px; left: -40px; width: 160px; height: 160px; border-radius: 50%; border: 18px solid color-mix(in srgb, var(--dark-text) 75%, transparent); box-shadow: inset 6px 6px 12px rgba(0,0,0,.4), 4px 4px 14px rgba(0,0,0,.4); pointer-events: none; }
.sec-midband .p3-ring.r2 { left: auto; right: -30px; top: 10px; width: 120px; height: 120px; border-width: 22px; }
.sec-midband .p3-tri { position: absolute; right: 22%; bottom: 10px; width: 0; height: 0; border-left: 40px solid transparent; border-right: 40px solid transparent; border-top: 70px solid color-mix(in srgb, var(--dark-text) 60%, transparent); transform: rotate(-20deg); pointer-events: none; }
.sec-midband.v105 .p3-x { margin: 0 0 6px; }
.sec-midband .p3-long { position: relative; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 28px; padding: 10px 10px 10px 24px; border-radius: 999px; background: color-mix(in srgb, var(--dark-text) 18%, transparent); color: var(--dark-muted); }
/* 106 */
.sec-midband.v106 .p3-mc { margin-bottom: 28px; }
.sec-midband .p3-half { position: relative; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); min-height: 320px; overflow: hidden; border-radius: var(--radius); }
.sec-midband .p3-hl { display: flex; flex-direction: column; justify-content: center; gap: 6px; padding: 32px 30% 32px 32px; background: var(--accent); color: #fff; }
.sec-midband .p3-hl strong { font-size: 1.4rem; }
.sec-midband .p3-hl .p3-btn { align-self: flex-start; background: #fff; color: var(--text); }
.sec-midband .p3-hr img { width: 100%; height: 100%; object-fit: cover; }
.sec-midband .p3-clock { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); display: grid; place-content: center; justify-items: center; width: 180px; aspect-ratio: 1; border-radius: 50%; background: color-mix(in srgb, var(--dark-bg) 80%, transparent); color: #fff; box-shadow: 0 0 0 6px color-mix(in srgb, var(--brand) 70%, transparent); }
.sec-midband .p3-clock b { font-size: 2.6rem; line-height: 1.1; }
.sec-midband .p3-clock small { font-size: .78rem; opacity: .85; }
/* 107 */
.sec-midband.v107 { position: relative; overflow: hidden; }
.sec-midband.v107 > .sec-inner { position: relative; }
.sec-midband .p3-cis { display: flex; justify-content: center; align-items: center; gap: clamp(16px, 4vw, 48px); margin: 32px 0 12px; }
.sec-midband .p3-ci { display: grid; justify-items: center; align-content: center; gap: 8px; width: 120px; aspect-ratio: 1; border-radius: 50%; opacity: .72; text-align: center; font-size: .8rem; }
.sec-midband .p3-ci span { font-size: 2rem; }
.sec-midband .p3-ci.on { width: 200px; opacity: 1; border: 4px solid var(--text); background: var(--surface); font-size: .92rem; }
.sec-midband .p3-ci.on span { font-size: 2.8rem; }
.sec-midband .p3-pager { margin: 0 0 10px; text-align: center; color: var(--muted); font-size: 1.4rem; }
.sec-midband .p3-pager b { margin: 0 18px; font-size: 1rem; color: var(--text); }
.sec-midband .p3-dot { position: absolute; border-radius: 50%; pointer-events: none; }
.sec-midband .p3-dot.d1 { left: 2%; bottom: 18%; width: 60px; height: 60px; background: color-mix(in srgb, var(--brand) 60%, transparent); }
.sec-midband .p3-dot.d2 { left: 16%; bottom: 6%; width: 22px; height: 22px; background: var(--accent); opacity: .5; }
.sec-midband .p3-dot.d3 { right: 14%; bottom: 10%; width: 34px; height: 34px; background: color-mix(in srgb, var(--brand) 35%, transparent); }
/* 108 */
.sec-midband .p3-bcs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.sec-midband .p3-bc { display: flex; flex-direction: column; justify-content: space-between; gap: 14px; min-height: 160px; padding: 18px; border-radius: 6px; background: linear-gradient(160deg, var(--brand), color-mix(in srgb, var(--brand) 55%, #000)); color: var(--brand-contrast); }
.sec-midband .p3-bc:nth-child(2) { background: linear-gradient(160deg, var(--accent), color-mix(in srgb, var(--accent) 60%, #000)); color: #fff; }
.sec-midband .p3-bc strong { display: block; font-size: 1.2rem; }
.sec-midband .p3-bc span { font-size: .85rem; opacity: .9; }
.sec-midband .p3-bcbtn { padding: 10px; border-radius: 4px; background: #111; color: #fff; text-align: center; font-weight: 700; font-size: .88rem; text-decoration: none; }
.sec-midband .p3-strip { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 18px; margin-top: 14px; padding: 14px 20px; border-radius: 6px; background: color-mix(in srgb, var(--accent) 85%, #000); color: #fff; }
.sec-midband .p3-strip .p3-badge { margin: 0; background: #fff; color: var(--text); }
.sec-midband .p3-st { margin: 0; font-size: 1.15rem; }
.sec-midband .p3-strip .p3-x { margin: 0; color: inherit; opacity: .85; font-size: .88rem; }
/* 109 */
.sec-midband .p3-rvs { display: flex; gap: 16px; margin: 32px -20px 0 0; overflow: hidden; }
.sec-midband .p3-rv { flex: 0 0 min(300px, 78%); display: grid; gap: 10px; align-content: start; padding: 24px; border-radius: var(--radius); background: #fff; color: #222; text-align: center; }
.sec-midband .p3-rv b { font-size: 1.15rem; }
.sec-midband .p3-rv p { margin: 0; color: #444; }
.sec-midband .p3-rv small { color: #666; }
/* 110 */
.sec-midband .p3-peek { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 3fr) minmax(0, 1fr); gap: 20px; align-items: center; }
.sec-midband .p3-side { display: grid; gap: 8px; min-height: 200px; align-content: center; padding: 18px; border-radius: var(--radius); background: color-mix(in srgb, var(--surface) 25%, transparent); opacity: .55; font-size: .85rem; overflow: hidden; }
.sec-midband .p3-main { display: grid; grid-template-columns: minmax(0, 1fr) 160px; gap: 16px; align-items: end; padding: 28px 28px 0; border-radius: var(--radius); background: #fff; color: #222; --text: #222; box-shadow: var(--shadow); }
.sec-midband .p3-main > div { padding-bottom: 28px; }
.sec-midband .p3-main .p3-small { color: #555; }
.sec-midband .p3-main .p3-t em { color: var(--tone-brand-bg); }
.sec-midband .p3-bignum { margin: 8px 0 14px; font-size: clamp(30px, 4vw, 48px); font-weight: 900; color: var(--tone-brand-bg); line-height: 1.1; }
.sec-midband .p3-bignum small { display: block; font-size: .85rem; color: #666; font-weight: 600; }
.sec-midband.v110 .p3-mini { background: var(--tone-brand-bg); color: #fff; }
.sec-midband .p3-main .p3-person { color: #888; }
/* 111 */
.sec-midband .p3-date { position: relative; text-align: center; padding: 10px 40px 28px; }
.sec-midband .p3-date .p3-t { font-size: clamp(26px, 3.6vw, 44px); }
.sec-midband .p3-gray { margin: 10px 0 0; font-size: clamp(22px, 3vw, 36px); color: var(--muted); font-weight: 600; }
.sec-midband .p3-date .p3-arr { background: transparent; box-shadow: none; color: var(--muted); }
.sec-midband .p3-soft { padding: 22px; text-align: center; background: var(--brand-soft); border-radius: var(--radius); }
.sec-midband .p3-soft .p3-link { margin: 0; font-size: .9rem; }
/* 112 */
.sec-midband .p3-tcs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.sec-midband .p3-tc { position: relative; display: grid; gap: 10px; justify-items: center; padding: 40px 20px 26px; border-radius: var(--radius); background: color-mix(in srgb, var(--brand) 75%, #000); color: #fff; text-align: center; }
.sec-midband .p3-tc strong { font-size: 1.4rem; line-height: 1.3; }
.sec-midband .p3-tc a { color: inherit; opacity: .85; font-size: .88rem; text-decoration: underline; }
.sec-midband .p3-tctop { position: absolute; top: -12px; left: 50%; transform: translateX(-50%); padding: 5px 18px; border-radius: 6px; background: #d0302b; color: #fff; font-size: .82rem; font-weight: 700; white-space: nowrap; }
.sec-midband .p3-tctop.alt { background: var(--accent); }
/* 113 · 116 상자 */
.sec-midband .p3-box { max-width: 760px; margin: 0 auto; overflow: hidden; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding-bottom: 20px; }
.sec-midband .p3-boxh { display: flex; justify-content: center; gap: 10px; padding: 10px; background: color-mix(in srgb, var(--text) 10%, var(--surface)); }
.sec-midband .p3-boxh span { font-weight: 800; color: var(--brand-text); }
.sec-midband .p3-bt { margin: 0; font-size: 1rem; font-weight: 800; }
.sec-midband.v116 .p3-bt { padding: 16px 20px 6px; }
.sec-midband .p3-ben { margin: 16px 20px 0 40px; padding: 0; display: grid; gap: 4px; }
.sec-midband .p3-ben span { color: var(--muted); font-size: .9rem; }
.sec-midband .p3-notes2 { margin: 14px 20px 0; padding-top: 12px; border-top: 1px dashed var(--line); color: var(--muted); font-size: .85rem; }
.sec-midband .p3-box .p3-btn { margin-left: 20px; }
.sec-midband .p3-fee { margin: 8px 16px 0; padding: 0; list-style: none; display: grid; gap: 8px; }
.sec-midband .p3-fee li { display: flex; justify-content: space-between; gap: 12px; padding: 14px 16px; border-radius: 8px; background: color-mix(in srgb, var(--text) 5%, var(--surface)); }
.sec-midband .p3-fee b { color: var(--accent); }
/* 114 */
.sec-midband.v114 { padding-top: 24px; padding-bottom: 24px; }
.sec-midband .p3-dcs { position: relative; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; }
.sec-midband .p3-dc { text-align: center; }
.sec-midband .p3-dt { margin: 0; font-size: clamp(24px, 3vw, 40px); font-weight: 900; line-height: 1.2; letter-spacing: -0.03em; }
.sec-midband .p3-dc .p3-x { margin: 8px 0 0; color: var(--text); font-weight: 700; }
.sec-midband .p3-dc .p3-mini { margin-top: 12px; background: var(--accent); color: var(--tone-brand-bg); }
.sec-midband .p3-pg { position: absolute; top: 0; right: 0; padding: 2px 10px; border-radius: 99px; background: rgba(0,0,0,.3); color: #fff; font-size: .75rem; }
/* 115 */
.sec-midband .p3-grs { display: grid; gap: 16px; max-width: 820px; margin: 0 auto; }
.sec-midband .p3-gr { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 28px 32px; border-radius: calc(var(--radius) * 2); color: #fff; background: linear-gradient(100deg, var(--brand), color-mix(in srgb, var(--brand) 40%, var(--accent))); }
.sec-midband .p3-gr.g2 { background: linear-gradient(100deg, color-mix(in srgb, var(--brand) 60%, #000), color-mix(in srgb, var(--brand) 85%, #fff)); }
.sec-midband .p3-gr.g3 { background: linear-gradient(100deg, var(--accent), color-mix(in srgb, var(--accent) 40%, var(--brand))); }
.sec-midband .p3-gr span { display: block; font-size: .95rem; opacity: .9; }
.sec-midband .p3-gr strong { font-size: clamp(20px, 2.4vw, 30px); font-weight: 900; }
.sec-midband .p3-gico { flex: none; display: grid !important; place-items: center; width: 72px; height: 72px; border-radius: 50%; background: #fff; font-size: 2rem !important; opacity: 1 !important; }
.sec-midband.v115 .p3-mc { margin-top: 20px; }
/* 117 */
.sec-midband .p3-dash::before, .sec-midband .p3-dash::after { content: ' — '; }
.sec-midband .p3-ics { position: relative; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-top: 28px; }
.sec-midband .p3-ic { display: grid; justify-items: center; align-content: center; gap: 12px; aspect-ratio: 1; padding: 16px; background: #fff; color: #222; text-align: center; font-size: .9rem; }
.sec-midband .p3-ic span { font-size: 2.2rem; }
.sec-midband.v117 .p3-mc + .p3-mc { margin-top: 20px; }
/* 118 */
.sec-midband.v118 { background: linear-gradient(180deg, var(--brand-soft), var(--bg)); }
.sec-midband .p3-count { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 12px; margin: 0; font-size: clamp(22px, 3vw, 34px); font-weight: 800; }
.sec-midband .p3-count .p3-board { font-size: clamp(26px, 3.4vw, 40px); }
.sec-midband .p3-roll { width: min(100%, 560px); height: 150px; margin: 24px 0; overflow: hidden; padding: 0 18px; border: 1px solid var(--line); border-radius: var(--radius); background: color-mix(in srgb, var(--surface) 75%, transparent); box-shadow: var(--shadow); -webkit-mask: linear-gradient(transparent, #000 25%, #000 75%, transparent); mask: linear-gradient(transparent, #000 25%, #000 75%, transparent); }
.sec-midband .p3-roll ul { margin: 0; padding: 0; list-style: none; columns: 2; column-gap: 28px; font-size: .85rem; color: var(--muted); animation: p3roll 14s linear infinite; }
.sec-midband .p3-roll li { padding: 4px 0; break-inside: avoid; }
@keyframes p3roll { to { transform: translateY(-50%); } }
@media (prefers-reduced-motion: reduce) { .sec-midband .p3-roll ul { animation: none; } }
/* 119 */
.sec-midband .p3-lr { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 3fr); gap: 28px; align-items: start; }
.sec-midband .p3-ll .p3-t { font-size: clamp(22px, 2.4vw, 30px); }
.sec-midband .p3-lcs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.sec-midband .p3-lc { display: grid; gap: 4px; align-content: start; font-size: .85rem; }
.sec-midband .p3-lcph { overflow: hidden; margin-bottom: 8px; border-radius: 6px; background: color-mix(in srgb, var(--accent) 20%, var(--surface)); }
.sec-midband .p3-lcph img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; }
.sec-midband .p3-face { display: grid; place-items: center; aspect-ratio: 16 / 10; font-size: 2rem; }
.sec-midband .p3-lc small { color: var(--brand-text); font-weight: 700; }
.sec-midband .p3-lc b { font-size: .98rem; }
.sec-midband .p3-lc span { color: var(--muted); }
/* 120 */
.sec-midband .p3-news { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) minmax(0, .9fr); overflow: hidden; border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
.sec-midband .p3-nl { padding: 28px; }
.sec-midband .p3-nl .p3-t { font-size: clamp(20px, 2.2vw, 28px); }
.sec-midband .p3-pages { margin: 20px 0 0; color: var(--muted); letter-spacing: .5em; font-size: .85rem; }
.sec-midband .p3-pages b { color: var(--text); }
.sec-midband .p3-nph img { width: 100%; height: 100%; object-fit: cover; }
.sec-midband .p3-nlist { margin: 0; padding: 0; list-style: none; border-left: 1px solid var(--line); }
.sec-midband .p3-nlist li { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 12px 14px; border-bottom: 1px solid var(--line); font-size: .85rem; }
.sec-midband .p3-nlist li.on { background: var(--brand); color: var(--brand-contrast); }
.sec-midband .p3-nlist i { flex: none; padding: 1px 8px; border-radius: 99px; background: color-mix(in srgb, currentColor 14%, transparent); font-style: normal; font-size: .72rem; }
/* 121 */
.sec-midband .p3-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.sec-midband .p3-two > * { display: flex; flex-direction: column; justify-content: center; gap: 8px; min-height: 180px; padding: 20px 24px; text-decoration: none; overflow: hidden; }
.sec-midband .p3-b1 { position: relative; border: 2px solid var(--brand); background: var(--surface); color: var(--text); text-align: center; padding-bottom: 52px !important; }
.sec-midband .p3-b1 strong { font-size: clamp(24px, 3vw, 38px); font-weight: 900; color: var(--brand-text); line-height: 1.2; }
.sec-midband .p3-b1 span { font-size: .85rem; font-weight: 700; color: var(--text); }
.sec-midband .p3-b1 > em { position: absolute; left: 0; right: 0; bottom: 0; padding: 8px; background: var(--brand); color: var(--brand-contrast) !important; font-style: normal; font-weight: 800; }
.sec-midband .p3-b2 { background: linear-gradient(120deg, var(--brand), var(--accent) 55%, color-mix(in srgb, var(--accent) 50%, #fff)); color: #fff; }
.sec-midband .p3-b2 strong { font-size: clamp(26px, 3.4vw, 42px); font-weight: 900; font-style: italic; text-shadow: 0 3px 0 rgba(0,0,0,.2); }
.sec-midband .p3-b2 span { font-size: .85rem; }
/* 122 */
.sec-midband .p3-pcs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0; overflow: hidden; border-radius: var(--radius); box-shadow: var(--shadow); }
.sec-midband .p3-pc { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 32px 18px; text-align: center; }
.sec-midband .p3-pc.c1 { background: color-mix(in srgb, var(--accent) 14%, var(--surface)); }
.sec-midband .p3-pc.c2 { background: color-mix(in srgb, var(--brand) 12%, var(--surface)); }
.sec-midband .p3-pc.c3 { background: color-mix(in srgb, var(--brand) 22%, var(--surface)); }
.sec-midband .p3-pc small { font-size: .8rem; color: color-mix(in srgb, var(--muted) 55%, var(--text)); }
.sec-midband .p3-pc strong { font-size: 1.3rem; line-height: 1.3; }
.sec-midband .p3-pc span { font-size: .85rem; color: color-mix(in srgb, var(--muted) 55%, var(--text)); }
.sec-midband .p3-pill2 { margin-top: auto; padding: 8px 20px; border-radius: 999px; background: var(--surface); color: var(--text); box-shadow: var(--shadow); font-size: .85rem; font-weight: 700; text-decoration: none; }
/* 123 */
.sec-midband.v123 { position: relative; overflow: hidden; }
.sec-midband.v123 > .sec-inner { position: static; animation: none; }
.sec-midband .p3-bg { position: absolute; inset: 0; }
.sec-midband .p3-bg img { width: 100%; height: 100%; object-fit: cover; }
.sec-midband .p3-bg::after { content: ''; position: absolute; inset: 0; background: color-mix(in srgb, var(--dark-bg) 72%, transparent); }
.sec-midband .p3-over { position: relative; }
.sec-midband .p3-spaced { margin: 0; font-size: clamp(20px, 2.6vw, 30px); letter-spacing: .25em; font-weight: 500; }
.sec-midband .p3-links { display: flex; flex-wrap: wrap; justify-content: center; gap: 0; margin: 14px 0 0; font-size: .88rem; }
.sec-midband .p3-links span { padding: 0 12px; border-left: 1px solid var(--line); }
.sec-midband .p3-links span:first-child { border: 0; }
.sec-midband .p3-links span.on { color: var(--accent); }
.sec-midband .p3-pps { position: relative; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px; max-width: 900px; margin: 28px auto 0; }
.sec-midband .p3-pp { display: grid; gap: 4px; justify-items: center; text-align: center; font-size: .82rem; }
.sec-midband .p3-pp .p3-person { width: 100%; }
.sec-midband .p3-pp .p3-fig { max-width: none; background: color-mix(in srgb, var(--dark-text) 18%, transparent); color: var(--dark-text); }
.sec-midband .p3-pp span { color: var(--muted); }
/* 124 */
.sec-midband .p3-faint { opacity: .82; } /* 은은하되 제목이 흐려 보이지 않게 (T-104 마무리) */
.sec-midband .p3-faint em { color: color-mix(in srgb, var(--accent) 40%, var(--dark-text)); }
.sec-midband .p3-nw { position: relative; z-index: 1; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 24px; align-items: center; margin-top: 28px; }
.sec-midband .p3-nwc { padding: 28px; border-radius: var(--radius); background: color-mix(in srgb, var(--dark-text) 6%, transparent); }
.sec-midband .p3-nwc .p3-badge { background: #fff; color: #111; }
.sec-midband .p3-nwc b { display: block; font-size: 1.3rem; }
.sec-midband .p3-nwc p { margin: 8px 0 0; color: var(--muted); }
.sec-midband .p3-nav { display: flex; gap: 8px; margin: 20px 0 0 !important; }
.sec-midband .p3-nav span { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: color-mix(in srgb, var(--dark-text) 14%, transparent); }
.sec-midband .p3-nwph { overflow: hidden; border-radius: var(--radius); }
.sec-midband .p3-nwph img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; filter: saturate(.7) hue-rotate(-20deg); }
/* 125 */
.sec-midband .p3-lt { text-align: left; }
.sec-midband .p3-bes { display: grid; grid-template-columns: 1.6fr 1fr 1fr; gap: 14px; }
.sec-midband .p3-be { position: relative; display: flex; flex-direction: column; gap: 6px; min-height: 170px; padding: 24px; overflow: hidden; border-radius: var(--radius); background: color-mix(in srgb, var(--text) 6%, var(--surface)); }
.sec-midband .p3-be strong { font-size: 1.25rem; }
.sec-midband .p3-be span { font-size: .88rem; color: var(--muted); }
.sec-midband .p3-be a { margin-top: auto; align-self: flex-end; font-size: .82rem; color: var(--muted); }
.sec-midband .p3-be.big { background: var(--brand); color: var(--brand-contrast); }
.sec-midband .p3-be.big span, .sec-midband .p3-be.big a { color: inherit; opacity: .9; }
.sec-midband .p3-be i { position: absolute; right: 18px; bottom: 14px; font-size: 3.4rem; font-style: normal; opacity: .9; }
.sec-midband .p3-be.big a { align-self: flex-start; }
@media (max-width: 720px) {
  .sec-midband :is(.p3-tks, .p3-ccs, .p3-tcs, .p3-two, .p3-bcs, .p3-lr, .p3-nw, .p3-bes, .p3-pcs) { grid-template-columns: minmax(0, 1fr); }
  .sec-midband :is(.p3-pos, .p3-lcs, .p3-ics, .p3-pps) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-midband .p3-ths { grid-template-columns: minmax(0, 1fr); }
  .sec-midband .p3-po { min-height: 200px; }
  .sec-midband .p3-half { grid-template-columns: minmax(0, 1fr); }
  .sec-midband .p3-hl { padding: 28px 24px 100px; }
  .sec-midband .p3-hr img { aspect-ratio: 4 / 3; height: auto; }
  .sec-midband .p3-clock { width: 130px; top: auto; bottom: calc(75vw - 120px); transform: translateX(-50%); }
  .sec-midband .p3-clock b { font-size: 1.8rem; }
  .sec-midband .p3-bar { grid-auto-flow: row; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-midband .p3-ci { width: 76px; }
  .sec-midband .p3-ci.on { width: 140px; }
  .sec-midband .p3-ci span { font-size: 1.4rem; }
  .sec-midband .p3-peek { grid-template-columns: minmax(0, 1fr); }
  .sec-midband .p3-side { display: none; }
  .sec-midband .p3-main { grid-template-columns: minmax(0, 1fr) 90px; padding: 22px 18px 0; }
  .sec-midband .p3-dcs { grid-template-columns: minmax(0, 1fr); }
  .sec-midband .p3-dc[aria-hidden] { display: none; }
  .sec-midband .p3-gr { padding: 20px; }
  .sec-midband .p3-gico { width: 52px; height: 52px; font-size: 1.5rem !important; }
  .sec-midband .p3-news { grid-template-columns: minmax(0, 1fr); }
  .sec-midband .p3-nph img { aspect-ratio: 16 / 9; }
  .sec-midband .p3-nlist { border-left: 0; }
  .sec-midband .p3-roll ul { columns: 1; }
  .sec-midband .p3-long { flex-wrap: wrap; border-radius: var(--radius); padding: 12px; }
  .sec-midband .p3-pps { gap: 14px; }
}`;

export default {
  blocks: [],
  shapes: [
    { type: '메인배너', variants: heroShapes, css: HERO_CSS },
    { type: '띠배너', variants: midShapes, css: MID_CSS },
  ],
  covered: [
    // 통이미지 → 메인배너: 이미 있는 모양과 같음
    { kind: HK, cluster: 0, sd: 1930, brands: 23, by: '메인배너#45' },
    { kind: HK, cluster: 1, sd: 1928, brands: 11, by: '메인배너#46' },
    { kind: HK, cluster: 2, sd: 8673, brands: 9, by: '메인배너#48' },
    { kind: HK, cluster: 3, sd: 2740, brands: 3, by: '메인배너#47' },
    // 통이미지: 다른 영역이 잘못 들어온 것 · 빈 캡처
    { kind: HK, cluster: 8, sd: 4708, brands: 1, by: '제외:다른 영역(지점별 설명회 일정표)' },
    { kind: HK, cluster: 12, sd: 6096, brands: 1, by: '제외:다른 영역(과제 안내문·작품 사진)' },
    { kind: HK, cluster: 20, sd: 7022, brands: 1, by: '제외:빈 캡처' },
    { kind: HK, cluster: 21, sd: 7440, brands: 1, by: '제외:다른 영역(갤러리)' },
    // 중간 띠 배너 → 띠배너: 이미 있는 모양과 같음
    { kind: MK, cluster: 0, sd: 2565, brands: 12, by: '띠배너#2' },
    { kind: MK, cluster: 1, sd: 1867, brands: 5, by: '띠배너#1' },
    { kind: MK, cluster: 2, sd: 7120, brands: 5, by: '띠배너#5' },
    { kind: MK, cluster: 3, sd: 2316, brands: 3, by: '띠배너#3' },
    { kind: MK, cluster: 4, sd: 4774, brands: 2, by: '띠배너#4' },
    { kind: MK, cluster: 5, sd: 5206, brands: 2, by: '띠배너#8' },
    { kind: MK, cluster: 6, sd: 5688, brands: 2, by: '띠배너#7' },
    { kind: MK, cluster: 9, sd: 1377, brands: 1, by: '띠배너#9' },
    { kind: MK, cluster: 17, sd: 1756, brands: 1, by: '띠배너#6' },
    { kind: MK, cluster: 24, sd: 4335, brands: 1, by: '띠배너#5' },
    // 중간 띠 배너: 다른 영역이 잘못 들어온 것
    { kind: MK, cluster: 29, sd: 5867, brands: 1, by: '제외:다른 영역(시간표)' },
    { kind: MK, cluster: 34, sd: 7118, brands: 1, by: '제외:다른 영역(팝업)' },
  ],
};
