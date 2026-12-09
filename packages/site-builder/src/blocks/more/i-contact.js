// T-104 모양 늘리기 묶음 (i-contact). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md.
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에 넣는다 (형식은 src/blocks/extend.js 맨 위 설명).
//
// T-114 맡은 일: 상담신청 12~18 (조사 kinds['상담신청'] 반복 군집 15가지 기준), 상담폼 13~14, 카카오상담 8~9,
// 새 블록 '채용폼'(recruit) 1~2 (kinds['채용·강사지원 폼'] 참고).
// 근거: crawler-data/design-assets/analysis2/variants_r0.12.json. 모양(배치·칸 수·버튼 자리)만 참고했고
// 학원 실제 사진·로고·문구는 쓰지 않았다. 내용은 모두 props·학원 정보에서 오고, 빈 값이면 그 조각을 뺀다.
//
// 상담신청 반복 군집 중 건너뛴 것(이미 있는 모양): 0 흰 바탕 한 줄(31곳)→5, 2 어두운 한 줄(11곳)→8·11,
// 3 키 큰 카드(7곳)→3, 7 4칸 사진 카드(4곳)→12 와 같은 꼴·9, 11 사진 띠(2곳)→6, 13 3칸 설명 카드(2곳)→10, 14 가운데 큰 카드(2곳)→3.
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { list, photos, mapLink, titleInputs } from '../parts.js';
import { 상담신청 } from '../sections.js';
import { 상담폼 } from '../extra.js';

// 새 모양이 읽는 입력. 기본값을 두지 않아 기존 모양의 props·HTML 은 그대로다. 다른 묶음이 먼저 더했으면 그것을 쓴다.
const addInputs = (def, more) => { for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(상담신청, {
  배경사진: { label: '배경 사진 (모양 16, 비우면 학원 첫 사진, 그것도 없으면 어두운 바탕)', type: 'image' },
});
addInputs(상담폼, {
  상담방식: { label: '상담 방식 고르기 목록 (모양 14, 비우면 방문 / 전화 / 온라인)', type: 'list' },
});

// ───────── 작은 도우미 ─────────
const text = (v) => (v == null ? '' : String(v));
const lines = (s) => esc(s).replace(/\r?\n/g, '<br>');
const SVG = (d) => `<svg class="ic-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  tel: SVG('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
  chat: SVG('<path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z"/>'),
  pin: SVG('<path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>'),
  clock: SVG('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  link: SVG('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  camera: SVG('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/>'),
  pen: SVG('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
};

/** 학원 연락 통로 목록: 전화·카카오·오시는 길(·운영시간). 빈 것은 빠진다 */
const channels = (c, { hours = false } = {}) => {
  const a = c.academy ?? {};
  return [
    isBlank(a.전화) ? null : { key: 'tel', 이름: '전화 상담', 값: text(a.전화), 글: '바로 전화로 물어보세요', 링크: telHref(a.전화), 버튼: '전화 걸기', ic: ICON.tel },
    isBlank(a.카카오채널) ? null : { key: 'kakao', 이름: '카카오톡 상담', 값: '채널로 문의', 글: '채널을 추가하고 편하게 물어보세요', 링크: safeUrl(a.카카오채널), 버튼: '카카오톡 열기', ic: ICON.chat, ext: true },
    isBlank(a.주소) ? null : { key: 'map', 이름: '방문 상담', 값: text(a.주소), 글: '학원에 들러 직접 상담받으세요', 링크: mapLink(a.주소), 버튼: '오시는 길', ic: ICON.pin, ext: true },
    hours && !isBlank(a.운영시간) ? { key: 'hours', 이름: '운영 시간', 값: text(a.운영시간), ic: ICON.clock } : null,
  ].filter(Boolean);
};
const aLink = (ch, cls, inner) => `<a class="${cls}" href="${esc(ch.링크)}"${ch.ext ? ' rel="noopener"' : ''}>${inner}</a>`;
const copy = (c, cls = 'ci-copy', tag = 'h2') => {
  const t = isBlank(c.props.제목) ? '' : `<${tag} class="ci-title">${lines(c.props.제목)}</${tag}>`;
  const g = isBlank(c.props.글) ? '' : `<p class="ci-text">${lines(c.props.글)}</p>`;
  return t || g ? `<div class="${cls}">${t}${g}</div>` : '';
};
/** 상담 버튼 줄 (전화·카카오·오시는 길). n 개까지 */
const btnRow = (c, n = 3, { cls = 'ci-btns', showNum = false } = {}) => {
  const chs = channels(c).slice(0, n);
  if (!chs.length) return '';
  return `<div class="${cls}">${chs.map((ch, i) => aLink(ch, `ci-btn${i === 0 ? ' is-main' : ''}`, `${esc(ch.key === 'map' ? '오시는 길' : ch.이름)}${showNum && ch.key === 'tel' ? ` <b>${esc(ch.값)}</b>` : ''}`)).join('')}</div>`;
};

// ───────── 상담신청 12~18 ─────────
const CONSULT = [
  // 군집 1 (13곳): 사진이 위에 있는 카드 여러 칸, 사진 아래 걸친 색 이름표, 오른쪽 아래 '바로가기'
  { id: 12, name: '사진 카드 3칸 바로가기', 묶음: '카드 격자', usage: 13, source: 'shots/f6c7d5387d48/p0_s11.jpg',
    html: (c) => {
      const chs = channels(c);
      const cards = chs.map((ch) => `<article class="ci12-card"><div class="ci12-ph" aria-hidden="true">${ch.ic}</div><span class="ci12-tag">${esc(ch.이름)}</span><p class="ci12-val">${esc(ch.값)}</p>${aLink(ch, 'ci12-go', `${esc(ch.버튼)} <span aria-hidden="true">›</span>`)}</article>`).join('');
      return c.wrap(`${copy(c)}${cards ? `<div class="ci12-grid">${cards}</div>` : ''}`, '', '', 'consult');
    } },
  // 군집 5 (5곳): 둥근 큰 판(색 바탕) 안 왼쪽 큰 제목·글, 오른쪽 둥근 버튼 줄
  { id: 13, name: '둥근 색 판 + 버튼 줄', 묶음: '색 바탕', usage: 5, source: 'shots/88a5974c225c/p0_s20.jpg',
    html: (c) => c.wrap(`<div class="ci13-panel"><span class="ci13-deco" aria-hidden="true"></span>${copy(c)}${btnRow(c, 3)}</div>`, '', '', 'consult') },
  // 군집 10 (3곳): 연한 바탕 가운데 큰 제목·글, 각진 버튼 2개, 아래 학원 정보 한 줄
  { id: 14, name: '가운데 제목 + 정보 한 줄', 묶음: '가운데 정렬', usage: 3, source: 'shots/6bfb267a1a76/p1_s07.jpg',
    html: (c) => {
      const a = c.academy ?? {};
      const info = [a.이름, a.주소, a.운영시간].filter((x) => !isBlank(x)).map((x) => `<span>${esc(x)}</span>`).join('<i aria-hidden="true">·</i>');
      return c.wrap(`${copy(c)}${btnRow(c, 2, { showNum: true })}${info ? `<p class="ci14-info">${info}</p>` : ''}`, '', '', 'consult');
    } },
  // 군집 6 (4곳): 화면 폭 가득 대표색 바탕, 가운데 작은 물음 글 + 큰 제목 + 알약 버튼 하나
  { id: 15, name: '꽉 찬 대표색 가운데', 묶음: '색 바탕', usage: 4, source: 'shots/b2f30bf8d675/p0_s17.jpg',
    html: (c) => {
      const ch = channels(c)[0];
      const q = isBlank(c.props.글) ? '' : `<p class="ci15-q">${lines(c.props.글)}</p>`;
      const t = isBlank(c.props.제목) ? '' : `<h2 class="ci-title">${lines(c.props.제목)}</h2>`;
      return c.wrap(`<div class="ci15-in">${q}${t}${ch ? aLink(ch, 'ci15-btn', `${ch.ic}${esc(ch.이름)}`) : ''}</div>`, '', '', 'consult');
    } },
  // 군집 9 (3곳): 사진이 꽉 찬 띠 위 가운데 흰 제목·글, 테두리 알약 버튼 2개
  { id: 16, name: '사진 바탕 가운데 버튼', 묶음: '사진 강조', usage: 3, source: 'shots/4ef278ba3beb/p0_s11.jpg',
    html: (c) => {
      const pic = isBlank(c.props.배경사진) ? photos(c.academy?.사진)[0]?.그림 : c.props.배경사진;
      const attr = isBlank(pic) ? '' : ` style="--ci16-bg:url('${esc(safeUrl(pic))}')"`;
      return c.wrap(`<div class="ci16-in">${copy(c)}${btnRow(c, 2)}</div>`, isBlank(pic) ? 'ci16-nopic' : 'ci16-pic', attr, 'consult');
    } },
  // 군집 4·8 (6+4곳): 가운데 제목 아래, 위에 이름표가 걸친 연락 카드 2~3칸
  { id: 17, name: '이름표 달린 연락 카드', 묶음: '카드 격자', usage: 6, source: 'shots/0ba92a5ae0c6/p1_s12.jpg',
    html: (c) => {
      const cards = channels(c).map((ch) => `<article class="ci17-card"><span class="ci17-tag">${esc(ch.이름)}</span><p class="ci17-val">${esc(ch.값)}</p><p class="ci17-sub">${esc(ch.글)}</p>${aLink(ch, 'ci17-btn', esc(ch.버튼))}</article>`).join('');
      return c.wrap(`${copy(c)}${cards ? `<div class="ci17-grid">${cards}</div>` : ''}`, '', '', 'consult');
    } },
  // 군집 12 (2곳): 왼쪽 제목·글 / 오른쪽 큰 전화번호 + 버튼, 그 아래 운영 시간
  { id: 18, name: '왼쪽 글 + 큰 전화번호', 묶음: '좌우 나눔', usage: 2, source: 'shots/661831e0b937/p0_s02.jpg',
    html: (c) => {
      const chs = channels(c, { hours: true });
      const rows = chs.filter((ch) => ch.key === 'tel' || ch.key === 'kakao' || ch.key === 'hours').map((ch) => (ch.key === 'hours'
        ? `<p class="ci18-hours">${ch.ic}${esc(ch.값)}</p>`
        : `<div class="ci18-row"><div><small>${esc(ch.이름)}</small><strong>${esc(ch.key === 'tel' ? ch.값 : '카카오톡 채널')}</strong></div>${aLink(ch, 'ci18-btn', esc(ch.버튼))}</div>`)).join('');
      return c.wrap(`<div class="ci18-wrap">${copy(c)}${rows ? `<div class="ci18-side">${rows}</div>` : ''}</div>`, '', '', 'consult');
    } },
];

const BTN_CSS = `/* 상담신청 12~18 공통 (T-114) */
.sec-consult .ci-copy { display: grid; gap: 8px; }
.sec-consult .ci-title { margin: 0; font-family: var(--font-head); font-size: var(--h-sec); font-weight: var(--h-weight); letter-spacing: var(--h-tracking); line-height: var(--h-leading); word-break: keep-all; }
.sec-consult .ci-text { margin: 0; color: var(--muted); }
.sec-consult .ic-svg { width: 1.15em; height: 1.15em; flex: none; }
.sec-consult .ci-btns { display: flex; flex-wrap: wrap; gap: 10px; }
.sec-consult .ci-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: var(--btn-h); padding: 0 22px; border-radius: var(--btn-radius); border: 1px solid var(--line); background: var(--surface); color: var(--text); font-weight: 700; text-decoration: none; }
.sec-consult .ci-btn.is-main { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }`;

const CONSULT_CSS = `${BTN_CSS}
.sec-consult.v12 .ci-copy { margin-bottom: 28px; }
.sec-consult .ci12-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: var(--card-gap); }
.sec-consult .ci12-card { position: relative; display: flex; flex-direction: column; background: var(--surface); border: var(--card-line); }
.sec-consult .ci12-ph { display: grid; place-items: center; aspect-ratio: 4 / 3; background: linear-gradient(135deg, var(--brand-soft), var(--bg-alt)); color: var(--brand-text); }
.sec-consult .ci12-ph .ic-svg { width: 56px; height: 56px; opacity: .55; }
.sec-consult .ci12-tag { align-self: flex-start; margin: -22px 0 0 20px; padding: 8px 14px; background: var(--brand); color: var(--brand-contrast); font-weight: 700; position: relative; }
.sec-consult .ci12-val { margin: 18px 20px 24px; flex: 1; overflow-wrap: anywhere; }
.sec-consult .ci12-go { align-self: flex-end; margin: 0 20px 18px; padding-bottom: 4px; border-bottom: 1px solid currentColor; color: var(--muted); text-decoration: none; font-size: .92rem; }
.sec-consult .ci13-panel { position: relative; overflow: hidden; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 24px 40px; padding: clamp(32px, 5vw, 64px); border-radius: calc(var(--radius) * 2 + 12px); background: linear-gradient(120deg, var(--dark-bg), var(--dark-surface)); color: var(--dark-text); box-shadow: var(--shadow-hover); }
.sec-consult .ci13-deco { position: absolute; right: -80px; top: -120px; width: 320px; height: 320px; border-radius: 50%; background: var(--dark-text); opacity: .07; }
.sec-consult .ci13-panel .ci-copy { position: relative; flex: 1 1 360px; max-width: 620px; }
.sec-consult .ci13-panel .ci-text { color: var(--dark-muted); }
.sec-consult .ci13-panel .ci-btns { position: relative; }
.sec-consult .ci13-panel .ci-btn { border-radius: 999px; background: transparent; color: var(--dark-text); border-color: color-mix(in srgb, var(--dark-text) 35%, transparent); }
.sec-consult .ci13-panel .ci-btn.is-main { background: var(--dark-btn); color: var(--dark-btn-text); border-color: var(--dark-btn); }
.sec-consult.v14 { background: var(--tone-cream); text-align: center; }
.sec-consult.v14 .ci-copy { justify-items: center; }
.sec-consult.v14 .ci-btns { justify-content: center; margin-top: 26px; }
.sec-consult.v14 .ci-btn { border-radius: 0; }
.sec-consult.v14 .ci-btn.is-main { background: var(--text); border-color: var(--text); color: var(--surface); }
.sec-consult.v14 .ci14-info { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 8px; margin: 22px 0 0; color: var(--muted); font-size: .92rem; }
.sec-consult.v15 { background: var(--tone-brand-bg); color: var(--tone-brand-on); padding-block: calc(var(--gap) * 1.4); }
.sec-consult.v15 .ci15-in { display: grid; justify-items: center; gap: 14px; text-align: center; }
.sec-consult.v15 .ci15-q { margin: 0; font-weight: 700; color: var(--tone-brand-muted); font-size: 1.1rem; }
.sec-consult.v15 .ci-title { font-size: clamp(30px, 5vw, 56px); }
.sec-consult.v15 .ci15-btn { display: inline-flex; align-items: center; gap: 8px; margin-top: 18px; min-height: calc(var(--btn-h) + 6px); padding: 0 30px; border-radius: 999px; background: var(--tone-brand-on); color: var(--tone-brand-bg); font-weight: 700; text-decoration: none; box-shadow: var(--shadow); }
.sec-consult.v16 { position: relative; color: var(--dark-text); text-align: center; padding-block: calc(var(--gap) * 1.3); background: var(--dark-bg); }
.sec-consult.v16.ci16-pic { background: linear-gradient(color-mix(in srgb, var(--dark-bg) 72%, transparent), color-mix(in srgb, var(--dark-bg) 72%, transparent)), var(--ci16-bg) center / cover no-repeat; }
.sec-consult.v16.ci16-nopic { background: radial-gradient(circle at 20% 30%, var(--dark-surface), var(--dark-bg) 70%); }
.sec-consult.v16 .ci-copy { justify-items: center; }
.sec-consult.v16 .ci-text { color: var(--dark-muted); }
.sec-consult.v16 .ci-btns { justify-content: center; margin-top: 28px; }
.sec-consult.v16 .ci-btn, .sec-consult.v16 .ci-btn.is-main { min-width: 160px; border-radius: 999px; background: transparent; color: var(--dark-text); border-color: color-mix(in srgb, var(--dark-text) 70%, transparent); }
.sec-consult.v17 { background: var(--brand-soft); }
.sec-consult.v17 .ci-copy { justify-items: center; text-align: center; margin-bottom: 44px; }
.sec-consult .ci17-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 40px var(--card-gap); }
.sec-consult .ci17-card { position: relative; display: grid; justify-items: center; gap: 8px; padding: 40px 24px 28px; text-align: center; background: var(--surface); border-radius: calc(var(--radius) + 10px); box-shadow: var(--shadow); }
.sec-consult .ci17-tag { position: absolute; top: 0; left: 50%; transform: translate(-50%, -50%); padding: 7px 18px; border-radius: 999px; background: var(--accent); color: var(--surface); font-weight: 700; font-size: .92rem; white-space: nowrap; }
.sec-consult .ci17-val { margin: 0; font-size: 1.3rem; font-weight: 800; color: var(--brand-text); overflow-wrap: anywhere; }
.sec-consult .ci17-sub { margin: 0 0 8px; padding-top: 12px; width: 100%; border-top: 1px dashed var(--line); color: var(--muted); font-size: .94rem; }
.sec-consult .ci17-btn { display: inline-flex; align-items: center; min-height: 44px; padding: 0 20px; border-radius: var(--btn-radius); border: 1px solid var(--brand); color: var(--brand-text); font-weight: 700; text-decoration: none; }
.sec-consult .ci18-wrap { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 32px 56px; align-items: center; }
.sec-consult .ci18-side { display: grid; gap: 18px; padding-left: 56px; border-left: 1px solid var(--line); }
.sec-consult .ci18-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 20px; }
.sec-consult .ci18-row small { display: block; color: var(--muted); font-weight: 700; }
.sec-consult .ci18-row strong { display: block; font-size: clamp(26px, 3.2vw, 40px); line-height: 1.15; color: var(--brand-text); letter-spacing: -.01em; }
.sec-consult .ci18-btn { display: inline-flex; align-items: center; min-height: 44px; padding: 0 20px; border-radius: 999px; background: var(--brand-soft); color: var(--brand-text); font-weight: 700; text-decoration: none; }
.sec-consult .ci18-hours { display: flex; align-items: center; gap: 6px; margin: 0; color: var(--muted); font-size: .92rem; }
@media (max-width: 720px) {
  .sec-consult .ci13-panel { padding: 28px 22px; }
  .sec-consult .ci13-panel .ci-btns, .sec-consult.v16 .ci-btns { width: 100%; }
  .sec-consult .ci13-panel .ci-btn, .sec-consult.v16 .ci-btn { flex: 1 1 140px; min-width: 0; }
  .sec-consult .ci17-grid { grid-template-columns: 1fr; }
  .sec-consult .ci18-wrap { grid-template-columns: 1fr; }
  .sec-consult .ci18-side { padding-left: 0; padding-top: 22px; border-left: 0; border-top: 1px solid var(--line); }
}`;

// ───────── 폼 공통 (상담폼 13~14, 채용폼) ─────────
// 보낼 곳 처리는 기존 상담폼(extra.js)과 같다: 보낼주소가 비면 action="#" + 보내기 막고 안내.
const formOpen = (c, cls, multipart = false) => {
  const none = isBlank(c.props.보낼주소);
  const action = none ? '#' : safeUrl(c.props.보낼주소);
  const guard = none ? ` onsubmit="alert('접수처가 아직 정해지지 않았습니다. 전화로 문의해 주세요.');return false"` : '';
  return `<form class="fm ${cls}" method="post" action="${esc(action)}"${multipart ? ' enctype="multipart/form-data"' : ''}${guard}>`;
};
const FIELDS = {
  이름: ['text', '이름', 'name'], 전화: ['tel', '연락처', 'phone'], 학년: ['grade', '학년', 'grade'], 문의: ['area', '문의 내용', 'message'],
  이메일: ['email', '이메일', 'email'], 경력: ['career', '경력', 'career'], 소개: ['area', '자기소개·지원 동기', 'intro'], 이력서: ['file', '이력서 첨부', 'resume'],
};
const OPTS = { grade: ['초등', '중1', '중2', '중3', '고1', '고2', '고3', '성인'], career: ['신입', '1~3년', '3~5년', '5년 이상'] };
/** 입력칸 하나. labelled 면 위에 이름표 */
const field = (kind, { labelled = true, cls = '' } = {}) => {
  const [type, ph, name] = FIELDS[kind] ?? ['text', text(kind), text(kind)];
  const req = kind === '이름' || kind === '전화' ? ' required' : '';
  let ctl;
  if (type === 'area') ctl = `<textarea name="${esc(name)}" rows="4" placeholder="${esc(ph)}"></textarea>`;
  else if (OPTS[type]) ctl = `<select name="${esc(name)}"><option value="">${esc(ph)} 선택</option>${OPTS[type].map((g) => `<option>${esc(g)}</option>`).join('')}</select>`;
  else if (type === 'file') ctl = `<input type="file" name="${esc(name)}" accept=".pdf,.doc,.docx,.hwp,.hwpx,image/*">`;
  else ctl = `<input type="${type}" name="${esc(name)}" placeholder="${esc(ph)}"${req}>`;
  const wide = type === 'area' || type === 'file' ? ' is-wide' : '';
  return `<label class="fi fi-${type}${wide}${cls ? ` ${cls}` : ''}">${labelled ? `<span>${esc(ph)}${req ? '<em aria-hidden="true">*</em>' : ''}</span>` : ''}${ctl}</label>`;
};
const agree = (what = '상담') => `<label class="fi-agree"><input type="checkbox" name="agree" required> 개인정보 수집·이용에 동의합니다 <small>(${esc(what)} 연락에만 씁니다)</small></label>`;
const submit = (c, cls = '') => `<button class="fi-submit${cls ? ` ${cls}` : ''}" type="submit">${esc(c.props.버튼글자)}</button>`;
const formHead = (c, cls = 'fi-head') => {
  const t = isBlank(c.props.제목) ? '' : `<h2 class="fi-title">${lines(c.props.제목)}</h2>`;
  const g = isBlank(c.props.소개) ? '' : `<p class="fi-intro">${lines(c.props.소개)}</p>`;
  return t || g ? `<div class="${cls}">${t}${g}</div>` : '';
};
const FORM_BASE = (s) => `${s} .fm { display: grid; gap: 14px; }
${s} .fi { display: grid; gap: 6px; min-width: 0; }
${s} .fi > span { font-size: .9rem; font-weight: 700; color: var(--text); }
${s} .fi em { margin-left: 2px; color: var(--accent); font-style: normal; }
${s} .fi input, ${s} .fi select, ${s} .fi textarea { font: inherit; width: 100%; min-width: 0; padding: .7em .9em; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); color: var(--text); }
${s} .fi input[type="file"] { padding: .55em .7em; }
${s} .fi-head { display: grid; gap: 8px; margin-bottom: 28px; }
${s} .fi-title { margin: 0; font-family: var(--font-head); font-size: var(--h-sec); font-weight: var(--h-weight); letter-spacing: var(--h-tracking); line-height: var(--h-leading); }
${s} .fi-intro { margin: 0; color: var(--muted); }
${s} .fi-agree { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: .92rem; color: var(--text); }
${s} .fi-agree small { color: var(--muted); }
${s} .fi-agree input { width: 18px; height: 18px; accent-color: var(--brand); }
${s} .fi-submit { font: inherit; font-weight: 700; cursor: pointer; min-height: calc(var(--btn-h) + 4px); padding: 0 32px; border: 0; border-radius: var(--btn-radius); background: var(--brand); color: var(--brand-contrast); }`;

// ───────── 상담폼 13~14 ─────────
const FORM = [
  // 군집 1 (5곳): 가운데 제목 아래 표처럼 왼쪽 회색 이름 칸 / 오른쪽 입력칸, 동의 체크 줄, 가운데 어두운 버튼
  { id: 13, name: '표 양식 (왼쪽 이름 칸)', 묶음: '표 양식', usage: 5, source: 'shots/6819686d0929/p1_s03.jpg',
    html: (c) => {
      const rows = list(c.props.항목).map((k) => {
        const [, ph] = FIELDS[k] ?? ['', text(k)];
        return `<div class="ft-row"><div class="ft-th">${esc(ph)}</div><div class="ft-td">${field(k, { labelled: false })}</div></div>`;
      }).join('');
      return c.wrap(`${formHead(c, 'fi-head is-center')}${formOpen(c, 'ft')}<div class="ft-table">${rows}</div>${agree()}<div class="ft-act">${submit(c)}</div></form>`, '', '', 'consult-form');
    } },
  // 군집 4 (2곳): 번호 매긴 단계(1 기본 정보 / 2 상담 방식 / 3 남기실 말씀) 긴 신청서, 폭 가득 둥근 버튼
  { id: 14, name: '번호 단계 신청서', 묶음: '단계형 신청서', usage: 2, source: 'shots/4ef278ba3beb/p1_s04.jpg',
    html: (c) => {
      const keys = list(c.props.항목);
      const basic = keys.filter((k) => (FIELDS[k]?.[0] ?? 'text') !== 'area');
      const longs = keys.filter((k) => (FIELDS[k]?.[0] ?? 'text') === 'area');
      const ways = list(c.props.상담방식).filter((x) => !isBlank(x));
      const methods = (ways.length ? ways : ['방문 상담', '전화 상담', '온라인 상담']).map((m, i) => `<label class="fs-chip"><input type="radio" name="method" value="${esc(m)}"${i === 0 ? ' checked' : ''}><span>${esc(m)}</span></label>`).join('');
      const steps = [
        basic.length ? ['기본 정보', `<div class="fs-grid">${basic.map((k) => field(k)).join('')}</div>`] : null,
        ['상담 방식', `<div class="fs-chips" role="radiogroup" aria-label="상담 방식">${methods}</div>`],
        longs.length ? ['남기실 말씀', longs.map((k) => field(k, { labelled: false })).join('')] : null,
      ].filter(Boolean);
      const body = steps.map(([t, inner], i) => `<fieldset class="fs-step"><legend><b>${i + 1}</b>${esc(t)}</legend>${inner}</fieldset>`).join('');
      return c.wrap(`<div class="fs-box">${formHead(c)}${formOpen(c, 'fs')}${body}${agree()}${submit(c, 'is-full')}</form></div>`, '', '', 'consult-form');
    } },
];
const FORM_CSS = `/* 상담폼 13~14 (T-114) */
${FORM_BASE('.sec-form:is(.v13, .v14)')}
.sec-form .fi-head.is-center { text-align: center; justify-items: center; }
.sec-form.v13 { background: var(--bg-alt); }
.sec-form .ft-table { border-top: 2px solid var(--text); }
.sec-form .ft-row { display: grid; grid-template-columns: 180px minmax(0, 1fr); border-bottom: 1px solid var(--line); }
.sec-form .ft-th { display: flex; align-items: center; justify-content: center; padding: 12px; background: color-mix(in srgb, var(--text) 62%, var(--surface)); color: var(--surface); font-weight: 700; font-size: .95rem; text-align: center; }
.sec-form .ft-td { padding: 10px 14px; background: var(--surface); }
.sec-form .ft-td .fi input, .sec-form .ft-td .fi select { max-width: 360px; border-radius: 0; }
.sec-form .ft-td .fi textarea { border-radius: 0; }
.sec-form.v13 .fi-agree { padding: 14px 4px; border-bottom: 1px solid var(--line); }
.sec-form .ft-act { display: flex; justify-content: center; margin-top: 18px; }
.sec-form.v13 .fi-submit { min-width: 180px; border-radius: 0; background: var(--text); color: var(--surface); }
.sec-form .fs-box { max-width: 880px; margin: 0 auto; padding: clamp(24px, 4vw, 44px); background: var(--surface); border: var(--card-line); border-radius: calc(var(--radius) + 6px); box-shadow: var(--shadow); }
.sec-form .fs { gap: 0; }
.sec-form .fs-step { margin: 0; padding: 22px 0; border: 0; border-top: 1px solid var(--line); min-width: 0; }
.sec-form .fs-step legend { display: flex; align-items: center; gap: 10px; float: left; width: 100%; margin-bottom: 16px; padding: 0; font-weight: 800; font-size: 1.08rem; }
.sec-form .fs-step legend + * { clear: both; }
.sec-form .fs-step legend b { display: inline-grid; place-items: center; width: 30px; height: 30px; border-radius: 8px; background: var(--brand-soft); color: var(--brand-text); font-size: .9rem; }
.sec-form .fs-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 18px; }
.sec-form .fs-grid .is-wide { grid-column: 1 / -1; }
.sec-form .fs-chips { display: flex; flex-wrap: wrap; gap: 8px 18px; }
.sec-form .fs-chip { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; cursor: pointer; font-weight: 600; }
.sec-form .fs-chip input { width: 18px; height: 18px; accent-color: var(--brand); }
.sec-form.v14 .fi-agree { padding: 18px 0; border-top: 1px solid var(--line); }
.sec-form .fi-submit.is-full { width: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--brand), var(--accent)); }
@media (max-width: 720px) {
  .sec-form .ft-row { grid-template-columns: 96px minmax(0, 1fr); }
  .sec-form .ft-th { padding: 10px 6px; font-size: .88rem; }
  .sec-form .ft-td { padding: 8px; }
  .sec-form .fs-grid { grid-template-columns: 1fr; }
}`;

// ───────── 카카오상담 8~9 ─────────
const KAKAO_BG = 'var(--kakao-bg, #fee500)';
const KAKAO_INK = 'var(--kakao-ink, #191919)';
const kakaoLink = (c) => safeUrl(c.academy?.카카오채널);
const snsList = (a) => list(a?.SNS).map((s) => (typeof s === 'string' ? { 이름: '', 링크: s } : s ?? {})).filter((s) => !isBlank(s.링크)).map((s) => {
  const u = text(s.링크);
  const name = !isBlank(s.이름) ? text(s.이름) : /instagram/.test(u) ? '인스타그램' : /blog/.test(u) ? '블로그' : /youtu/.test(u) ? '유튜브' : 'SNS';
  return { 이름: name, 링크: safeUrl(u), ic: /인스타|instagram/i.test(name + u) ? ICON.camera : ICON.link };
});
const KAKAO = [
  // 군집 2 (2곳): 노란 띠를 두 칸으로 나눠 왼쪽 카톡 상담 / 오른쪽 전화(또는 둘째 안내)
  { id: 8, name: '두 칸 노란 띠', 묶음: '띠형', usage: 2, source: 'shots/047b5c52eeb7/p0_s08.jpg',
    html: (c) => {
      const a = c.academy ?? {};
      const left = `<a class="kk8-cell" href="${esc(kakaoLink(c))}" rel="noopener"><span class="kk8-ic">${ICON.chat}</span><span><strong>${esc(c.props.제목)}</strong>${isBlank(c.props.글) ? '' : `<small>${esc(c.props.글)}</small>`}</span></a>`;
      const right = isBlank(a.전화) ? '' : `<a class="kk8-cell" href="${esc(telHref(a.전화))}"><span class="kk8-ic">${ICON.tel}</span><span><strong>${esc(a.전화)}</strong><small>${esc(isBlank(a.운영시간) ? '전화로도 상담할 수 있어요' : a.운영시간)}</small></span></a>`;
      return c.wrap(`<div class="kk8-band${right ? '' : ' is-one'}">${left}${right}</div>`);
    } },
  // 군집 0 (7곳): 연락 통로를 아이콘 + 이름으로 두 줄 두 칸에 나눠 놓은 목록
  { id: 9, name: '연락 아이콘 목록', 묶음: '아이콘 목록', usage: 7, source: 'shots/08a1443f582b/p0_s08.jpg',
    html: (c) => {
      const a = c.academy ?? {};
      const items = [
        { 이름: isBlank(c.props.버튼글자) ? '카카오톡 상담' : text(c.props.버튼글자), 값: '채널 추가 후 바로 문의', 링크: kakaoLink(c), ic: ICON.chat, kk: true, ext: true },
        isBlank(a.전화) ? null : { 이름: '전화 상담', 값: text(a.전화), 링크: telHref(a.전화), ic: ICON.tel },
        ...snsList(a).slice(0, 2).map((s) => ({ ...s, 값: '바로가기', ext: true })),
      ].filter(Boolean);
      const lis = items.map((x) => `<li><a href="${esc(x.링크)}"${x.ext ? ' rel="noopener"' : ''}><span class="kk9-ic${x.kk ? ' is-kk' : ''}">${x.ic}</span><span class="kk9-t"><strong>${esc(x.이름)}</strong><small>${esc(x.값)}</small></span><span class="kk9-ar" aria-hidden="true">›</span></a></li>`).join('');
      return c.wrap(`<div class="kk9-wrap"><div class="kk9-copy"><h2>${esc(c.props.제목)}</h2>${isBlank(c.props.글) ? '' : `<p>${esc(c.props.글)}</p>`}</div><ul class="kk9-list">${lis}</ul></div>`);
    } },
];
const KAKAO_CSS = `/* 카카오상담 8~9 (T-114) */
.sec-kakao:is(.v8, .v9) .ic-svg { width: 22px; height: 22px; flex: none; }
.sec-kakao .kk8-band { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); background: ${KAKAO_BG}; color: ${KAKAO_INK}; border-radius: var(--radius); overflow: hidden; }
.sec-kakao .kk8-band.is-one { grid-template-columns: 1fr; }
.sec-kakao .kk8-cell { display: flex; align-items: center; gap: 16px; min-width: 0; padding: 26px clamp(20px, 3vw, 40px); color: inherit; text-decoration: none; }
.sec-kakao .kk8-cell + .kk8-cell { border-left: 1px solid color-mix(in srgb, ${KAKAO_INK} 15%, transparent); }
.sec-kakao .kk8-cell:hover { background: color-mix(in srgb, ${KAKAO_INK} 5%, transparent); }
.sec-kakao .kk8-ic { display: grid; place-items: center; flex: none; width: 52px; height: 52px; border-radius: 50%; background: ${KAKAO_INK}; color: ${KAKAO_BG}; }
.sec-kakao .kk8-cell strong { display: block; font-size: 1.15rem; overflow-wrap: anywhere; }
.sec-kakao .kk8-cell small { display: block; margin-top: 2px; font-size: .9rem; opacity: .8; }
.sec-kakao .kk9-wrap { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 8fr); gap: 28px clamp(32px, 6vw, 96px); align-items: center; }
.sec-kakao .kk9-copy h2 { margin: 0; font-family: var(--font-head); font-size: var(--h-sec); font-weight: var(--h-weight); line-height: var(--h-leading); word-break: keep-all; }
.sec-kakao .kk9-copy p { margin: 10px 0 0; color: var(--muted); }
.sec-kakao .kk9-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 32px; margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--line); }
.sec-kakao .kk9-list li { border-bottom: 1px solid var(--line); }
.sec-kakao .kk9-list a { display: flex; align-items: center; gap: 14px; min-height: 76px; padding: 12px 4px; color: var(--text); text-decoration: none; }
.sec-kakao .kk9-ic { display: grid; place-items: center; flex: none; width: 44px; height: 44px; border-radius: 50%; background: var(--brand-soft); color: var(--brand-text); }
.sec-kakao .kk9-ic.is-kk { background: ${KAKAO_BG}; color: ${KAKAO_INK}; }
.sec-kakao .kk9-t { flex: 1; min-width: 0; }
.sec-kakao .kk9-t strong { display: block; }
.sec-kakao .kk9-t small { display: block; color: var(--muted); overflow-wrap: anywhere; }
.sec-kakao .kk9-ar { color: var(--muted); font-size: 1.4rem; }
@media (max-width: 720px) {
  .sec-kakao .kk8-band { grid-template-columns: 1fr; }
  .sec-kakao .kk8-cell + .kk8-cell { border-left: 0; border-top: 1px solid color-mix(in srgb, ${KAKAO_INK} 15%, transparent); }
  .sec-kakao .kk9-wrap, .sec-kakao .kk9-list { grid-template-columns: 1fr; }
}`;

// ───────── 새 블록: 채용폼 (강사 채용·지원) ─────────
const RECRUIT_SAMPLE = {
  제목: '함께할 선생님을 찾습니다',
  소개: '아이들의 성장을 함께 고민할 선생님을 모십니다. 아래 지원서를 보내 주시면 확인 후 연락드립니다.',
  과목: ['국어', '영어', '수학', '과학', '사회', '논술'],
  안내: ['주 3일 이상 근무 가능하신 분', '관련 전공자·강의 경력자 우대', '서류 검토 후 시범 강의 진행'],
  항목: ['이름', '전화', '이메일', '경력', '소개', '이력서'],
  버튼글자: '지원서 보내기',
};
const subjects = (c) => list(c.props.과목).filter((x) => !isBlank(x)).map(text);
const subjectChecks = (c) => subjects(c).map((s) => `<label class="rc-check"><input type="checkbox" name="subject" value="${esc(s)}"><span>${esc(s)}</span></label>`).join('');
const 채용폼 = {
  type: '채용폼', kind: 'section', slug: 'recruit', label: '강사 채용·지원 폼',
  easyName: '강사 채용·지원', group: '상담 받기',
  desc: '선생님을 모집하는 안내와 지원서(과목 고르기·경력·이력서 첨부)를 받는 칸',
  defaultShow: false,
  inputs: {
    ...titleInputs('강사 모집'),
    보낼주소: { label: '접수 주소(지원서를 보낼 곳). 접수처가 정해지면 채운다', type: 'link', default: '' },
    과목: { label: '모집 과목 목록 (지원자가 고른다)', type: 'list', default: ['국어', '영어', '수학', '과학'] },
    안내: { label: '모집 안내·자격 목록 (모양 2 왼쪽)', type: 'list', default: ['관련 전공자·강의 경력자 우대'] },
    항목: { label: '입력칸 목록 (이름 / 전화 / 이메일 / 경력 / 소개 / 이력서)', type: 'list', default: ['이름', '전화', '이메일', '경력', '소개', '이력서'] },
    버튼글자: { label: '보내기 버튼 글자', type: 'text', default: '지원서 보내기' },
  },
  sample: RECRUIT_SAMPLE,
  warn: (p) => (isBlank(p.보낼주소) ? '"보낼주소"가 비어 있어 지원서를 보내도 접수되지 않습니다 (접수처 확정 후 props.보낼주소를 채우세요)' : ''),
  variants: [
    // 군집 0 (2곳): 굵은 칸 제목 + 아래 선, 과목 체크칸이 여러 줄로 놓인 한 장짜리 지원서
    { id: 1, name: '한 장 지원서', 묶음: '표 양식', usage: 2, source: 'shots/efc69df66486/p1_s04.jpg',
      html: (c) => {
        const checks = subjectChecks(c);
        const fields = list(c.props.항목).map((k) => field(k)).join('');
        const parts = [
          checks ? `<fieldset class="rc-part"><legend>지원 과목 <em aria-hidden="true">*</em></legend><div class="rc-checks">${checks}</div></fieldset>` : '',
          fields ? `<fieldset class="rc-part"><legend>지원자 정보</legend><div class="rc-grid">${fields}</div></fieldset>` : '',
        ].join('');
        return c.wrap(`${formHead(c)}${formOpen(c, 'rc1', true)}${parts}${agree('채용')}<div class="rc-act">${submit(c)}</div></form>`, '', '', 'recruit');
      } },
    // 군집 3·4 (1곳씩): 왼쪽 모집 안내(과목 알약·자격 목록·전화) / 오른쪽 카드 안 지원 폼
    { id: 2, name: '모집 안내 + 지원 카드', 묶음: '좌우 나눔', usage: 1, source: 'shots/eaad36c1aaa9/p0_s03.jpg',
      html: (c) => {
        const subs = subjects(c);
        const pills = subs.map((s) => `<span class="rc-pill">${esc(s)}</span>`).join('');
        const notes = list(c.props.안내).filter((x) => !isBlank(x)).map((x) => `<li>${esc(x)}</li>`).join('');
        const tel = c.academy?.전화;
        const side = `<div class="rc-side">${formHead(c)}${pills ? `<div class="rc-pills" aria-label="모집 과목">${pills}</div>` : ''}${notes ? `<ul class="rc-notes">${notes}</ul>` : ''}${isBlank(tel) ? '' : `<a class="rc-tel" href="${esc(telHref(tel))}">${ICON.tel}<span>채용 문의 <b>${esc(tel)}</b></span></a>`}</div>`;
        const pick = subs.length ? `<label class="fi"><span>지원 과목<em aria-hidden="true">*</em></span><select name="subject" required><option value="">과목 선택</option>${subs.map((s) => `<option>${esc(s)}</option>`).join('')}</select></label>` : '';
        const card = `<div class="rc-card"><p class="rc-card-t">${ICON.pen}지원서 작성</p>${formOpen(c, 'rc2', true)}${pick}${list(c.props.항목).map((k) => field(k)).join('')}${agree('채용')}${submit(c, 'is-full')}</form></div>`;
        return c.wrap(`<div class="rc-split">${side}${card}</div>`, '', '', 'recruit');
      } },
  ],
  css: `/* 채용폼 (T-114) */
${FORM_BASE('.sec-recruit')}
.sec-recruit .ic-svg { width: 20px; height: 20px; flex: none; }
.sec-recruit .rc-part { margin: 0 0 26px; padding: 0; border: 0; min-width: 0; }
.sec-recruit .rc-part legend { width: 100%; padding: 0 0 12px; margin-bottom: 16px; border-bottom: 1px solid var(--text); font-size: 1.3rem; font-weight: 800; }
.sec-recruit .rc-part legend em { color: var(--accent); font-style: normal; }
.sec-recruit .rc-checks { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 12px 16px; }
.sec-recruit .rc-check { display: inline-flex; align-items: center; gap: 8px; min-height: 36px; cursor: pointer; }
.sec-recruit .rc-check input, .sec-recruit .fi-agree input { width: 18px; height: 18px; accent-color: var(--brand); }
.sec-recruit .rc-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 18px; }
.sec-recruit .rc-grid .is-wide { grid-column: 1 / -1; }
.sec-recruit .rc-act { display: flex; justify-content: center; margin-top: 22px; }
.sec-recruit .rc-act .fi-submit { min-width: 220px; }
.sec-recruit .rc-split { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 32px clamp(32px, 5vw, 72px); align-items: start; }
.sec-recruit .rc-side .fi-head { margin-bottom: 20px; }
.sec-recruit .rc-pills { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px; }
.sec-recruit .rc-pill { padding: 6px 14px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); font-size: .92rem; font-weight: 600; }
.sec-recruit .rc-notes { display: grid; gap: 8px; margin: 0 0 22px; padding: 0; list-style: none; }
.sec-recruit .rc-notes li { position: relative; padding-left: 22px; color: var(--text); }
.sec-recruit .rc-notes li::before { content: ''; position: absolute; left: 4px; top: .62em; width: 8px; height: 8px; border-radius: 50%; background: var(--brand); }
.sec-recruit .rc-tel { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; color: var(--text); text-decoration: none; }
.sec-recruit .rc-tel b { color: var(--brand-text); }
.sec-recruit .rc-card { padding: clamp(22px, 3vw, 34px); background: var(--bg-alt); border: var(--card-line); border-radius: calc(var(--radius) + 6px); }
.sec-recruit .rc-card-t { display: flex; align-items: center; gap: 8px; margin: 0 0 16px; font-weight: 800; font-size: 1.1rem; color: var(--brand-text); }
.sec-recruit .fi-submit.is-full { width: 100%; }
@media (max-width: 720px) {
  .sec-recruit .rc-grid, .sec-recruit .rc-split { grid-template-columns: 1fr; }
  .sec-recruit .rc-checks { grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); }
}`,
};

export default {
  blocks: [채용폼],
  shapes: [
    { type: '상담신청', variants: CONSULT, css: CONSULT_CSS },
    { type: '상담폼', variants: FORM, css: FORM_CSS },
    { type: '카카오상담', variants: KAKAO, css: KAKAO_CSS },
  ],
};
