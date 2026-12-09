// T-104 2단계(한 학원 모양까지 전부) 묶음 (p15-forms). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-136): 조사 영역(variants_r0.12.json) '상담폼' 군집 0~51 → 상담폼 101~119,
//                 '채용·강사지원 폼' 0~6 → 채용폼 101~103, '카카오상담' 0~6 → 카카오상담 101~105.
// 배치·칸 수·단추 자리만 참고했다. 학원 실제 사진·로고·문구는 쓰지 않는다. 내용은 props·학원 정보에서 오고 빈 값이면 그 조각을 뺀다.
// 보낼 곳 처리는 기존 상담폼과 같다: 보낼주소가 비면 action="#" + 보내기를 막고 안내한다.
// 군집 → 처리
//   상담폼  새 모양: 0→101 3·48→102 6→103 7→104 10→105 15→106 17→107 18→108 19→109 21→110 22→111 24→112
//                   29→113 31→114 32→115 35→116 39→117 45→118 47→119
//           같은 모양: 1→상담폼#13, 4→#14, 49→#13
//           제외: 팝업에 가림 2·5·8·9·26·27·30·41 / 다른 영역 11·12·13·14·16·20·23·25·28·36·37·38·40·42·43·44·46·50·51 / 캡처 없음 33·34
//   채용폼  새 모양: 1→101 5→102 6→103 / 같은 모양: 0→채용폼#1, 4→#2 / 제외: 2(강좌 홍보 목록) 3(로그인·상품)
//   카카오상담 새 모양: 1→101 3→102 4→103 5→104 6→105 / 같은 모양: 0→카카오상담#9, 2→#8
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { list, photos, mapLink } from '../parts.js';
import { 상담폼 } from '../extra.js';

// 새 모양이 읽는 입력. 기본값을 두지 않아 기존 모양의 props·HTML 은 그대로다. 다른 묶음이 먼저 더했으면 그것을 쓴다.
const addInputs = (def, more) => { if (def) for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(상담폼, {
  관심과목: { label: '관심 과목 고르기 목록 (모양 101·107·108, 비우면 학원 과목)', type: 'list' },
});

const S = 'shots';
const R = (kind, cluster, sd, brands = 1) => ({ kind, cluster, sd, brands });
const X = (kind, cluster, sd, why, brands = 1) => ({ kind, cluster, sd, brands, by: `제외:${why}` });
const Same = (kind, cluster, sd, by, brands = 1) => ({ kind, cluster, sd, brands, by });
const KF = '상담폼';
const KR = '채용·강사지원 폼';
const KK = '카카오상담';

// ───────── 작은 도우미 ─────────
const text = (v) => (v == null ? '' : String(v));
const lines = (s) => esc(s).replace(/\r?\n/g, '<br>');
const SVG = (d) => `<svg class="q15-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  tel: SVG('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
  chat: SVG('<path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z"/>'),
  pin: SVG('<path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>'),
  clock: SVG('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  link: SVG('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  camera: SVG('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/>'),
  pen: SVG('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
  home: SVG('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'),
  monitor: SVG('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'),
  send: SVG('<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>'),
  check: SVG('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  arrow: SVG('<path d="M9 5l7 7-7 7"/>'),
};
const wayIcon = (m) => (/전화/.test(m) ? ICON.tel : /온라인|화상|카톡|카카오/.test(m) ? ICON.monitor : /방문/.test(m) ? ICON.home : ICON.chat);

/** 학원 연락 통로: 전화·카카오·오시는 길(·운영시간). 빈 것은 빠진다 */
const channels = (c, { hours = false } = {}) => {
  const a = c.academy ?? {};
  return [
    isBlank(a.전화) ? null : { key: 'tel', 이름: '전화 상담', 값: text(a.전화), 링크: telHref(a.전화), 버튼: '전화 걸기', ic: ICON.tel },
    isBlank(a.카카오채널) ? null : { key: 'kakao', 이름: '카카오톡 상담', 값: '채널로 문의', 링크: safeUrl(a.카카오채널), 버튼: '카카오톡 열기', ic: ICON.chat, ext: true },
    isBlank(a.주소) ? null : { key: 'map', 이름: '방문 상담', 값: text(a.주소), 링크: mapLink(a.주소), 버튼: '오시는 길', ic: ICON.pin, ext: true },
    hours && !isBlank(a.운영시간) ? { key: 'hours', 이름: '운영 시간', 값: text(a.운영시간), ic: ICON.clock } : null,
  ].filter(Boolean);
};
const snsList = (a) => list(a?.SNS).map((s) => (typeof s === 'string' ? { 이름: '', 링크: s } : s ?? {})).filter((s) => !isBlank(s.링크)).map((s) => {
  const u = text(s.링크);
  const name = !isBlank(s.이름) ? text(s.이름) : /instagram/.test(u) ? '인스타그램' : /blog/.test(u) ? '블로그' : /youtu/.test(u) ? '유튜브' : 'SNS';
  return { 이름: name, 링크: safeUrl(u), ic: /인스타|instagram/i.test(name + u) ? ICON.camera : ICON.link, ext: true };
});
const aLink = (ch, cls, inner) => (ch?.링크 ? `<a class="${cls}" href="${esc(ch.링크)}"${ch.ext ? ' rel="noopener"' : ''}>${inner}</a>` : `<span class="${cls}">${inner}</span>`);

// ───────── 폼 공통 ─────────
const formOpen = (c, cls, multipart = false) => {
  const none = isBlank(c.props.보낼주소);
  const action = none ? '#' : safeUrl(c.props.보낼주소);
  const guard = none ? ` onsubmit="alert('접수처가 아직 정해지지 않았습니다. 전화로 문의해 주세요.');return false"` : '';
  return `<form class="fm q15-fm ${cls}" method="post" action="${esc(action)}"${multipart ? ' enctype="multipart/form-data"' : ''}${guard}>`;
};
const FIELDS = {
  이름: ['text', '이름', 'name'], 전화: ['tel', '연락처', 'phone'], 학년: ['grade', '학년', 'grade'], 문의: ['area', '문의 내용', 'message'],
  이메일: ['email', '이메일', 'email'], 경력: ['career', '경력', 'career'], 소개: ['area', '자기소개·지원 동기', 'intro'], 이력서: ['file', '이력서 첨부', 'resume'],
};
const OPTS = { grade: ['초등', '중1', '중2', '중3', '고1', '고2', '고3', '성인'], career: ['신입', '1~3년', '3~5년', '5년 이상'] };
const typeOf = (k) => (FIELDS[k] ?? ['text'])[0];
const phOf = (k) => (FIELDS[k] ?? ['', text(k)])[1];
const isLong = (k) => typeOf(k) === 'area' || typeOf(k) === 'file';
/** 입력칸 하나. labelled 면 위에 이름표 */
const field = (kind, { labelled = true, cls = '' } = {}) => {
  const [type, ph, name] = FIELDS[kind] ?? ['text', text(kind), text(kind)];
  const req = kind === '이름' || kind === '전화' ? ' required' : '';
  let ctl;
  if (type === 'area') ctl = `<textarea name="${esc(name)}" rows="4" placeholder="${esc(ph)}"></textarea>`;
  else if (OPTS[type]) ctl = `<select name="${esc(name)}" aria-label="${esc(ph)}"><option value="">${esc(ph)} 선택</option>${OPTS[type].map((g) => `<option>${esc(g)}</option>`).join('')}</select>`;
  else if (type === 'file') ctl = `<input type="file" name="${esc(name)}" aria-label="${esc(ph)}" accept=".pdf,.doc,.docx,.hwp,.hwpx,image/*">`;
  else ctl = `<input type="${type}" name="${esc(name)}" placeholder="${esc(ph)}" aria-label="${esc(ph)}"${req}>`;
  const wide = type === 'area' || type === 'file' ? ' is-wide' : '';
  return `<label class="fi fi-${type}${wide}${cls ? ` ${cls}` : ''}">${labelled ? `<span>${esc(ph)}${req ? '<em aria-hidden="true">*</em>' : ''}</span>` : ''}${ctl}</label>`;
};
const keys = (c) => list(c.props.항목).filter((k) => !isBlank(k)).map(text);
const fields = (c, opt = {}, only) => keys(c).filter((k) => (only ? only(k) : true)).map((k) => field(k, opt)).join('');
const agree = (what = '상담') => `<label class="fi-agree"><input type="checkbox" name="agree" required> 개인정보 수집·이용에 동의합니다 <small>(${esc(what)} 연락에만 씁니다)</small></label>`;
const submit = (c, cls = '', inner) => `<button class="fi-submit${cls ? ` ${cls}` : ''}" type="submit">${inner ?? esc(c.props.버튼글자)}</button>`;
const tTitle = (c, tag = 'h2') => (isBlank(c.props.제목) ? '' : `<${tag} class="fi-title">${lines(c.props.제목)}</${tag}>`);
const tIntro = (c, key = '소개') => (isBlank(c.props[key]) ? '' : `<p class="fi-intro">${lines(c.props[key])}</p>`);
const formHead = (c, cls = 'fi-head') => { const h = tTitle(c) + tIntro(c); return h ? `<div class="${cls}">${h}</div>` : ''; };
/** 관심 과목: props.관심과목 → 학원 과목 */
const subjects = (c) => { const own = list(c.props.관심과목).filter((x) => !isBlank(x)).map(text); return own.length ? own : list(c.academy?.과목).filter((x) => !isBlank(x)).map(text); };
const ways = (c) => { const w = list(c.props.상담방식).filter((x) => !isBlank(x)).map(text); return w.length ? w : ['방문 상담', '전화 상담', '온라인 상담']; };
const checks = (arr, name, cls) => arr.map((s) => `<label class="${cls}"><input type="checkbox" name="${name}" value="${esc(s)}"><span>${esc(s)}</span></label>`).join('');
const radios = (arr, name, cls, icon = false) => arr.map((s, i) => `<label class="${cls}"><input type="radio" name="${name}" value="${esc(s)}"${i === 0 ? ' checked' : ''}><span>${icon ? wayIcon(s) : ''}<b>${esc(s)}</b></span></label>`).join('');
const pics = (c) => photos(c.academy?.사진);
const img = (p) => (p ? `<img src="${esc(safeUrl(p.그림))}" alt="${esc(p.설명 ?? '')}" loading="lazy">` : '');
const telBig = (c, cls) => (isBlank(c.academy?.전화) ? '' : `<a class="${cls}" href="${esc(telHref(c.academy.전화))}">${ICON.tel}<b>${esc(c.academy.전화)}</b></a>`);
const hoursLine = (c, cls) => (isBlank(c.academy?.운영시간) ? '' : `<p class="${cls}">${ICON.clock}<span>${esc(c.academy.운영시간)}</span></p>`);
const F = (c, html, extra = '') => c.wrap(html, `q15${extra ? ` ${extra}` : ''}`, '', 'consult-form');

// ═════════════════════════════════════════════════════════
// 상담폼 101~119
// ═════════════════════════════════════════════════════════
const FORM = [
  // 군집 0 (6곳): 제목 아래 관심 과목을 네모 체크칸 격자로 고르고, 그 아래 입력칸 두 줄
  { id: 101, name: '체크칸 격자 고르기', 묶음: '고르기 칸', usage: 6, source: `${S}/5cf5d21f824e/p2_s01.jpg`, 조사: [R(KF, 0, 1658, 6)],
    html: (c) => {
      const subs = subjects(c);
      const pick = subs.length ? `<fieldset class="f101-part"><legend>관심 과목</legend><div class="f101-grid">${checks(subs, 'subject', 'f101-cell')}</div></fieldset>` : '';
      const fs = fields(c);
      return F(c, `${formHead(c)}${formOpen(c, 'f101')}${pick}${fs ? `<fieldset class="f101-part"><legend>신청자 정보</legend><div class="q15-g2">${fs}</div></fieldset>` : ''}${agree()}<div class="q15-act">${submit(c)}</div></form>`);
    } },
  // 군집 3·48 (2+1곳): 어두운 띠 한 줄 — 왼쪽 짧은 제목, 가운데 입력칸 가로 줄, 오른쪽 단추
  { id: 102, name: '어두운 띠 한 줄 신청', 묶음: '한 줄·띠', usage: 3, source: `${S}/0a5d7cb0f43a/p0_s01.jpg`, 조사: [R(KF, 3, 581, 2), R(KF, 48, 6811)],
    html: (c) => {
      const fs = fields(c, { labelled: false }, (k) => !isLong(k));
      return F(c, `<div class="f102">${tTitle(c, 'h2')}${formOpen(c, 'f102-fm')}<div class="f102-row">${fs}${submit(c)}</div>${agree()}</form></div>`, 'dark');
    } },
  // 군집 6 (2곳): 회색 큰 상자 안 '글 남기기' — 위 이름·연락처 한 줄, 큰 글칸, 오른쪽 아래 단추
  { id: 103, name: '회색 상자 글 남기기', 묶음: '상자·카드', usage: 2, source: `${S}/beb47dcc7165/p2_s04.jpg`, 조사: [R(KF, 6, 5882, 2)],
    html: (c) => {
      const short = fields(c, { labelled: false }, (k) => !isLong(k));
      const long = fields(c, { labelled: false }, (k) => isLong(k)) || field('문의', { labelled: false });
      return F(c, `<div class="f103-box"><p class="f103-tag">${ICON.pen}<span>글 남기기</span></p>${formHead(c)}${formOpen(c, 'f103')}${short ? `<div class="f103-row">${short}</div>` : ''}${long}<div class="f103-foot">${agree()}${submit(c)}</div></form></div>`);
    } },
  // 군집 7 (2곳): 왼쪽 큰 제목·글 / 오른쪽 둥근 폼 상자, 맨 위 학부모·학생 고르기
  { id: 104, name: '왼쪽 제목 + 둥근 폼 상자', 묶음: '좌우 나눔', usage: 2, source: `${S}/9885c1df4976/p0_s08.jpg`, 조사: [R(KF, 7, 8610, 2)],
    html: (c) => F(c, `<div class="f104"><div class="f104-copy">${formHead(c)}${telBig(c, 'q15-tel')}${hoursLine(c, 'q15-hours')}</div><div class="f104-box">${formOpen(c, 'f104-fm')}<div class="f104-who" role="radiogroup" aria-label="신청자">${radios(['학부모', '학생'], 'who', 'f104-r')}</div><div class="q15-g2">${fields(c)}</div>${agree()}${submit(c, 'is-full')}</form></div></div>`) },
  // 군집 10 (1곳): 상담 방식을 큰 타일 단추로 고르고 아래 입력칸
  { id: 105, name: '타일 단추 고르기', 묶음: '고르기 칸', usage: 1, source: `${S}/69a3c36b30b2/p0_s09.jpg`, 조사: [R(KF, 10, 6602)],
    html: (c) => F(c, `${formHead(c, 'fi-head is-center')}${formOpen(c, 'f105')}<div class="f105-tiles" role="radiogroup" aria-label="상담 방식">${radios(ways(c), 'method', 'f105-t', true)}</div><div class="q15-g2">${fields(c)}</div>${agree()}<div class="q15-act">${submit(c)}</div></form>`) },
  // 군집 15 (1곳): 왼쪽 색 아이콘 칸(전화·카카오·방문) / 오른쪽 폼
  { id: 106, name: '색 아이콘 칸 + 폼', 묶음: '좌우 나눔', usage: 1, source: `${S}/13bf0bb30f8b/p1_s02.jpg`, 조사: [R(KF, 15, 5356)],
    html: (c) => {
      const cells = channels(c, { hours: true }).map((ch, i) => aLink(ch, `f106-cell is-${i % 4}`, `${ch.ic}<strong>${esc(ch.이름)}</strong><small>${esc(ch.값)}</small>`)).join('');
      return F(c, `<div class="f106">${cells ? `<div class="f106-cells">${cells}</div>` : ''}<div class="f106-form">${formHead(c)}${formOpen(c, 'f106-fm')}<div class="q15-g2">${fields(c)}</div>${agree()}${submit(c, 'is-full')}</form></div></div>`);
    } },
  // 군집 17 (1곳): 왼쪽 관심 칩 고르기 / 오른쪽 간편 신청 카드
  { id: 107, name: '관심 칩 고르기 + 간편 신청', 묶음: '고르기 칸', usage: 1, source: `${S}/9d58f4f253d3/p1_s01.jpg`, 조사: [R(KF, 17, 6585)],
    html: (c) => {
      const subs = subjects(c);
      return F(c, `${formOpen(c, 'f107')}<div class="f107-l">${formHead(c)}${subs.length ? `<p class="f107-q">어떤 과목이 궁금하세요?</p><div class="f107-chips">${checks(subs, 'subject', 'f107-chip')}</div>` : ''}${telBig(c, 'q15-tel')}${hoursLine(c, 'q15-hours')}</div><div class="f107-card"><p class="f107-t">간편 신청</p>${fields(c)}${agree()}${submit(c, 'is-full')}</div></form>`);
    } },
  // 군집 18 (1곳): 왼쪽 연한 체크 패널(과목·상담 방식) / 오른쪽 입력칸
  { id: 108, name: '체크 패널 + 오른쪽 입력', 묶음: '고르기 칸', usage: 1, source: `${S}/5d9f21e8d03d/p1_s08.jpg`, 조사: [R(KF, 18, 6931)],
    html: (c) => {
      const subs = subjects(c);
      const panel = `<div class="f108-panel">${subs.length ? `<fieldset><legend>관심 과목</legend>${checks(subs, 'subject', 'f108-c')}</fieldset>` : ''}<fieldset><legend>상담 방식</legend>${checks(ways(c), 'method', 'f108-c')}</fieldset></div>`;
      return F(c, `${formHead(c)}${formOpen(c, 'f108')}${panel}<div class="f108-in">${fields(c)}${agree()}${submit(c, 'is-full')}</div></form>`);
    } },
  // 군집 19 (1곳): 대표색 바탕 큰 글 + STEP 칩 / 오른쪽 어두운 폼 카드
  { id: 109, name: '색 바탕 큰 글 + 어두운 폼 카드', 묶음: '어두운·색 바탕', usage: 1, source: `${S}/3cbbfb9c146c/p0_s16.jpg`, 조사: [R(KF, 19, 7292)],
    html: (c) => {
      const steps = ['신청서 작성', '담당자 연락', '맞춤 상담'].map((s, i) => `<li><b>STEP ${i + 1}</b><span>${s}</span></li>`).join('');
      return F(c, `<div class="f109">${`<div class="f109-copy">${tTitle(c)}${tIntro(c)}<ol class="f109-steps">${steps}</ol></div>`}<div class="f109-card">${formOpen(c, 'f109-fm')}${fields(c)}${agree()}${submit(c, 'is-full')}</form></div></div>`, 'tone-brand');
    } },
  // 군집 21 (1곳): 왼쪽 지도 자리(주소·길찾기) / 오른쪽 문의 폼
  { id: 110, name: '지도 자리 옆 문의 폼', 묶음: '좌우 나눔', usage: 1, source: `${S}/6fc66a960ee2/p0_s05.jpg`, 조사: [R(KF, 21, 572)],
    html: (c) => {
      const a = c.academy ?? {};
      const map = isBlank(a.주소) ? '' : `<a class="f110-map" href="${esc(mapLink(a.주소))}" rel="noopener"><span class="f110-pin">${ICON.pin}</span><strong>${esc(a.주소)}</strong><small>지도에서 길 찾기 →</small></a>`;
      return F(c, `<div class="f110${map ? '' : ' is-one'}">${map}<div>${formHead(c)}${formOpen(c, 'f110-fm')}${fields(c)}${agree()}${submit(c)}</form></div></div>`);
    } },
  // 군집 22 (1곳): 가운데 제목 + 연락처 한 칸 보내기 + 아래 SNS
  { id: 111, name: '연락처 한 칸 보내기 + SNS', 묶음: '한 줄·띠', usage: 1, source: `${S}/6fc66a960ee2/p1_s01.jpg`, 조사: [R(KF, 22, 575)],
    html: (c) => {
      const sns = snsList(c.academy).map((s) => aLink(s, 'f111-sns', `${s.ic}<span>${esc(s.이름)}</span>`)).join('');
      return F(c, `${formHead(c, 'fi-head is-center')}${formOpen(c, 'f111')}<div class="f111-one">${field('전화', { labelled: false })}${submit(c, '', `${ICON.send}<span>${esc(c.props.버튼글자)}</span>`)}</div>${agree()}</form>${sns ? `<div class="f111-snsrow">${sns}</div>` : ''}`);
    } },
  // 군집 24 (1곳): 어두운 바탕 — 왼쪽 큰 전화 카드 + 운영시간 / 오른쪽 폼
  { id: 112, name: '어두운 전화 카드 + 폼', 묶음: '어두운·색 바탕', usage: 1, source: `${S}/b2f30bf8d675/p0_s18.jpg`, 조사: [R(KF, 24, 1683)],
    html: (c) => {
      const tel = telBig(c, 'f112-tel');
      const card = `<div class="f112-card">${tTitle(c)}${tIntro(c)}${tel ? `<p class="f112-lab">전화 상담</p>${tel}` : ''}${hoursLine(c, 'f112-hours')}</div>`;
      return F(c, `<div class="f112">${card}${formOpen(c, 'f112-fm')}<div class="q15-g2">${fields(c)}</div>${agree()}${submit(c, 'is-full')}</form></div>`, 'dark');
    } },
  // 군집 29 (1곳): 왼쪽 폼 / 오른쪽 학원 사진 + 이름·소개
  { id: 113, name: '폼 + 학원 소개·사진', 묶음: '좌우 나눔', usage: 1, source: 'shots2/b8576858e67e/pg628_n11.jpg', 조사: [R(KF, 29, 4246)],
    html: (c) => {
      const a = c.academy ?? {};
      const p = pics(c)[0];
      const side = `<aside class="f113-side"><div class="f113-ph">${p ? img(p) : ICON.home}</div>${isBlank(a.이름) ? '' : `<strong>${esc(a.이름)}</strong>`}${isBlank(a.소개) ? '' : `<p>${esc(a.소개)}</p>`}</aside>`;
      return F(c, `<div class="f113"><div>${formHead(c)}${formOpen(c, 'f113-fm')}<div class="q15-g2">${fields(c)}</div>${agree()}${submit(c)}</form></div>${side}</div>`);
    } },
  // 군집 31 (1곳): 가운데 좁은 폼, 둥근 알약 입력칸과 알약 단추
  { id: 114, name: '둥근 알약 칸 좁은 폼', 묶음: '상자·카드', usage: 1, source: `${S}/d73b6aead39a/p0_s12.jpg`, 조사: [R(KF, 31, 4777)],
    html: (c) => F(c, `<div class="f114">${formHead(c, 'fi-head is-center')}${formOpen(c, 'f114-fm')}${fields(c, { labelled: false })}${agree()}${submit(c, 'is-full')}</form></div>`) },
  // 군집 32 (1곳): 연한 바탕, 왼쪽 이름 칸이 붙은 입력 줄 + 폭 가득 띠 단추
  { id: 115, name: '이름 칸 줄 + 폭 가득 띠 단추', 묶음: '한 줄·띠', usage: 1, source: `${S}/19be7c4840d5/p0_s07.jpg`, 조사: [R(KF, 32, 4823)],
    html: (c) => {
      const rows = keys(c).map((k) => `<div class="f115-row"><span class="f115-th">${esc(phOf(k))}</span>${field(k, { labelled: false })}</div>`).join('');
      return F(c, `${formHead(c)}${formOpen(c, 'f115')}${rows}${agree()}${submit(c, 'f115-band')}</form>`, 'tone-cream');
    } },
  // 군집 35 (1곳): 위 진행 순서 안내 카드 / 아래 방식 탭이 붙은 신청서
  { id: 116, name: '진행 순서 카드 + 탭 신청서', 묶음: '상자·카드', usage: 1, source: `${S}/c03055fabb9f/p2_s01.jpg`, 조사: [R(KF, 35, 4990)],
    html: (c) => {
      const steps = [['신청', '아래 신청서를 남겨 주세요'], ['연락', '담당 선생님이 연락드려요'], ['상담', '학습 상태를 함께 살펴봐요']]
        .map(([t, g], i) => `<li><span class="f116-no">${String(i + 1).padStart(2, '0')}</span><strong>${t}</strong><small>${g}</small></li>`).join('');
      return F(c, `${formHead(c)}<ol class="f116-steps">${steps}</ol><div class="f116-box">${formOpen(c, 'f116-fm')}<div class="f116-tabs" role="radiogroup" aria-label="상담 방식">${radios(ways(c), 'method', 'f116-tab')}</div><div class="f116-body"><div class="q15-g2">${fields(c)}</div>${agree()}<div class="q15-act">${submit(c)}</div></div></form></div>`);
    } },
  // 군집 39 (1곳): 한 상자 안 왼쪽 대표색 안내 판(제목·전화) / 오른쪽 흰 폼
  { id: 117, name: '대표색 안내 판 + 흰 폼', 묶음: '상자·카드', usage: 1, source: `${S}/d55c9119e7ce/p0_s12.jpg`, 조사: [R(KF, 39, 5269)],
    html: (c) => F(c, `<div class="f117"><div class="f117-l">${tTitle(c)}${tIntro(c)}${telBig(c, 'f117-tel')}${hoursLine(c, 'f117-hours')}</div><div class="f117-r">${formOpen(c, 'f117-fm')}<div class="q15-g2">${fields(c)}</div>${agree()}${submit(c, 'is-full')}</form></div></div>`) },
  // 군집 45 (1곳): 검은 바탕, 한 줄에 두 칸씩 이름 칸·입력칸이 놓인 표 양식
  { id: 118, name: '검은 바탕 두 칸 표 양식', 묶음: '어두운·색 바탕', usage: 1, source: `${S}/32539bd47ce6/p0_s07.jpg`, 조사: [R(KF, 45, 6081)],
    html: (c) => {
      const cells = keys(c).map((k) => `<div class="f118-c${isLong(k) ? ' is-wide' : ''}"><span class="f118-th">${esc(phOf(k))}</span>${field(k, { labelled: false })}</div>`).join('');
      return F(c, `${formHead(c, 'fi-head is-center')}${formOpen(c, 'f118')}<div class="f118-t">${cells}</div>${agree()}<div class="q15-act">${submit(c)}</div></form>`, 'dark');
    } },
  // 군집 47 (1곳): 색 타일 모음(제목·전화·시간) 가운데 작은 폼 타일
  { id: 119, name: '색 타일 모음 안 작은 폼', 묶음: '상자·카드', usage: 1, source: `${S}/3de57b517619/p0_s05.jpg`, 조사: [R(KF, 47, 6846)],
    html: (c) => {
      const a = c.academy ?? {};
      const t1 = `<div class="f119-tile is-brand">${tTitle(c)}${tIntro(c)}</div>`;
      const t2 = isBlank(a.전화) ? '' : `<a class="f119-tile is-soft" href="${esc(telHref(a.전화))}">${ICON.tel}<small>전화 상담</small><strong>${esc(a.전화)}</strong></a>`;
      const t3 = isBlank(a.운영시간) ? '' : `<div class="f119-tile is-alt">${ICON.clock}<small>상담 시간</small><strong>${esc(a.운영시간)}</strong></div>`;
      const fm = `<div class="f119-tile is-form">${formOpen(c, 'f119-fm')}<div class="q15-g2">${fields(c, { labelled: false })}</div>${agree()}${submit(c, 'is-full')}</form></div>`;
      return F(c, `<div class="f119">${t1}${fm}${t2}${t3}</div>`);
    } },
];

const FORM_BASE = (s) => `${s} .q15-fm { display: grid; gap: 14px; }
${s} .q15-ic { width: 1.2em; height: 1.2em; flex: none; }
${s} .fi { display: grid; gap: 6px; min-width: 0; }
${s} .fi > span { font-size: .9rem; font-weight: 700; color: var(--text); }
${s} .fi em { margin-left: 2px; color: var(--accent); font-style: normal; }
${s} .fi input, ${s} .fi select, ${s} .fi textarea { font: inherit; width: 100%; min-width: 0; padding: .7em .9em; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); color: var(--text); }
${s} .fi input::placeholder, ${s} .fi textarea::placeholder { color: var(--muted); }
${s} .fi input[type="file"] { padding: .55em .7em; }
${s} .fi-head { display: grid; gap: 8px; margin-bottom: 28px; }
${s} .fi-head.is-center { text-align: center; justify-items: center; }
${s} .fi-title { margin: 0; font-family: var(--font-head); font-size: var(--h-sec); font-weight: var(--h-weight); letter-spacing: var(--h-tracking); line-height: var(--h-leading); word-break: keep-all; color: var(--text); }
${s} .fi-intro { margin: 0; color: var(--muted); }
${s} .fi-agree { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: .92rem; color: var(--text); }
${s} .fi-agree small { color: var(--muted); }
${s} input[type="checkbox"], ${s} input[type="radio"] { width: 18px; height: 18px; flex: none; accent-color: var(--brand); }
${s} .fi-submit { font: inherit; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: calc(var(--btn-h) + 4px); padding: 0 32px; border: 0; border-radius: var(--btn-radius); background: var(--brand); color: var(--brand-contrast); }
${s} .fi-submit.is-full { width: 100%; }
${s} .q15-g2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 18px; }
${s} .q15-g2 .is-wide { grid-column: 1 / -1; }
${s} .q15-act { display: flex; justify-content: center; }
@media (max-width: 720px) { ${s} .q15-g2 { grid-template-columns: 1fr; } }`;

const FS = '.sec-form.q15';
const FORM_CSS = `/* 상담폼 101~119 (T-136) */
${FORM_BASE(FS)}
${FS} .f101-part { margin: 0; padding: 0; border: 0; min-width: 0; }
${FS} .f101-part legend { width: 100%; padding: 0 0 10px; margin-bottom: 14px; border-bottom: 2px solid var(--text); font-weight: 800; font-size: 1.08rem; }
${FS} .f101-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); border-top: 1px solid var(--line); border-left: 1px solid var(--line); }
${FS} .f101-cell { display: flex; align-items: center; gap: 10px; min-height: 52px; padding: 10px 16px; border-right: 1px solid var(--line); border-bottom: 1px solid var(--line); background: var(--surface); cursor: pointer; font-weight: 600; }
${FS} .f101-cell:has(input:checked) { background: var(--brand-soft); color: var(--brand-text); }
${FS}.v102 { padding-top: 36px; padding-bottom: 36px; }
${FS} .f102 { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 9fr); gap: 18px 40px; align-items: center; }
${FS} .f102 .fi-title { font-size: clamp(1.3rem, 2.2vw, 1.7rem); }
${FS} .f102-fm { gap: 10px; }
${FS} .f102-row { display: flex; flex-wrap: wrap; gap: 10px; }
${FS} .f102-row .fi { flex: 1 1 150px; }
${FS} .f102-row .fi-submit { flex: 0 0 auto; }
${FS} .f102 .fi-agree { font-size: .86rem; }
${FS} .f103-box { max-width: 960px; margin: 0 auto; padding: clamp(24px, 4vw, 48px); background: var(--bg-alt); border-radius: var(--radius); }
${FS} .f103-tag { display: inline-flex; align-items: center; gap: 6px; margin: 0 0 12px; color: var(--brand-text); font-weight: 800; }
${FS} .f103-box .fi-head { margin-bottom: 20px; }
${FS} .f103-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
${FS} .f103 textarea { min-height: 180px; }
${FS} .f103-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 20px; }
${FS} .f104 { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 32px clamp(32px, 6vw, 96px); align-items: center; }
${FS} .q15-tel { display: inline-flex; align-items: center; gap: 10px; margin-top: 24px; color: var(--brand-text); text-decoration: none; font-size: clamp(1.3rem, 2.4vw, 1.8rem); font-weight: 800; }
${FS} .q15-hours { display: flex; align-items: center; gap: 8px; margin: 8px 0 0; color: var(--muted); }
${FS} .f104-copy .fi-head { margin-bottom: 0; }
${FS} .f104-copy .fi-title { font-size: calc(var(--h-sec) * 1.15); }
${FS} .f104-box { padding: clamp(22px, 3vw, 40px); background: var(--surface); border: var(--card-line); border-radius: calc(var(--radius) * 2 + 12px); box-shadow: var(--shadow); }
${FS} .f104-who { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 6px; border-radius: 999px; background: var(--bg-alt); }
${FS} .f104-r { position: relative; cursor: pointer; }
${FS} .f104-r input { position: absolute; opacity: 0; }
${FS} .f104-r span { display: grid; place-items: center; min-height: 42px; border-radius: 999px; font-weight: 700; color: var(--muted); }
${FS} .f104-r input:checked + span { background: var(--brand); color: var(--brand-contrast); }
${FS} .f104-r input:focus-visible + span { outline: 2px solid var(--brand); outline-offset: 2px; }
${FS} .f105 { max-width: 860px; margin: 0 auto; }
${FS} .f105-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-bottom: 8px; }
${FS} .f105-t { position: relative; cursor: pointer; }
${FS} .f105-t input { position: absolute; opacity: 0; }
${FS} .f105-t span { display: grid; justify-items: center; gap: 10px; padding: 22px 12px; border: 2px solid var(--line); border-radius: var(--radius); background: var(--surface); text-align: center; }
${FS} .f105-t .q15-ic { width: 34px; height: 34px; color: var(--muted); }
${FS} .f105-t input:checked + span { border-color: var(--brand); background: var(--brand-soft); color: var(--brand-text); }
${FS} .f105-t input:checked + span .q15-ic { color: var(--brand-text); }
${FS} .f105-t input:focus-visible + span { outline: 2px solid var(--brand); outline-offset: 2px; }
${FS} .f106 { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 28px clamp(28px, 5vw, 72px); align-items: start; }
${FS} .f106-cells { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
${FS} .f106-cell { display: grid; gap: 6px; align-content: start; min-height: 150px; padding: 22px; border-radius: var(--radius); text-decoration: none; color: var(--text); min-width: 0; }
${FS} .f106-cell .q15-ic { width: 34px; height: 34px; margin-bottom: 8px; }
${FS} .f106-cell small { color: var(--muted); overflow-wrap: anywhere; }
${FS} .f106-cell.is-0 { background: var(--brand); color: var(--brand-contrast); }
${FS} .f106-cell.is-0 small { color: inherit; opacity: .85; }
${FS} .f106-cell.is-1 { background: var(--kakao-bg, #fee500); color: var(--kakao-ink, #191919); }
${FS} .f106-cell.is-1 small { color: inherit; opacity: .8; }
${FS} .f106-cell.is-2 { background: var(--brand-soft); color: var(--brand-text); }
${FS} .f106-cell.is-3 { background: var(--bg-alt); }
${FS} .f107 { display: grid; grid-template-columns: minmax(0, 6fr) minmax(0, 5fr); gap: 28px clamp(28px, 5vw, 72px); align-items: start; }
${FS} .f107-q { margin: 0 0 12px; font-weight: 800; }
${FS} .f107-chips { display: flex; flex-wrap: wrap; gap: 10px; }
${FS} .f107-chip { position: relative; cursor: pointer; }
${FS} .f107-chip input { position: absolute; opacity: 0; }
${FS} .f107-chip span { display: inline-flex; align-items: center; min-height: 44px; padding: 0 22px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); font-weight: 600; }
${FS} .f107-chip input:checked + span { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }
${FS} .f107-chip input:focus-visible + span { outline: 2px solid var(--brand); outline-offset: 2px; }
${FS} .f107-card { display: grid; gap: 12px; padding: clamp(20px, 3vw, 32px); background: var(--bg-alt); border-radius: calc(var(--radius) + 6px); }
${FS} .f107-t { margin: 0; font-weight: 800; font-size: 1.15rem; }
${FS} .f108 { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 20px clamp(24px, 4vw, 56px); align-items: start; }
${FS} .f108-panel { display: grid; gap: 18px; padding: 24px; background: var(--brand-soft); border-radius: var(--radius); }
${FS} .f108-panel fieldset { margin: 0; padding: 0; border: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 12px; min-width: 0; }
${FS} .f108-panel legend { grid-column: 1 / -1; padding: 0; margin-bottom: 8px; font-weight: 800; color: var(--brand-text); }
${FS} .f108-c { display: flex; align-items: center; gap: 8px; min-height: 36px; cursor: pointer; }
${FS} .f108-in { display: grid; gap: 12px; }
${FS} .f109 { display: grid; grid-template-columns: minmax(0, 6fr) minmax(0, 5fr); gap: 32px clamp(32px, 6vw, 96px); align-items: center; }
${FS} .f109-copy .fi-title { font-size: calc(var(--h-sec) * 1.3); }
${FS} .f109-copy .fi-intro { margin-top: 12px; }
${FS} .f109-steps { display: flex; flex-wrap: wrap; gap: 10px; margin: 28px 0 0; padding: 0; list-style: none; }
${FS} .f109-steps li { display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px 8px 8px; border: 1px solid var(--line); border-radius: 999px; }
${FS} .f109-steps b { padding: 4px 10px; border-radius: 999px; background: var(--text); color: var(--bg); font-size: .78rem; }
${FS} .f109-card { --text: var(--dark-text); --muted: var(--dark-muted); --line: rgba(255,255,255,.16); --surface: var(--dark-surface); --brand: var(--dark-btn); --brand-contrast: var(--dark-btn-text); --accent: var(--dark-accent);
  padding: clamp(22px, 3vw, 36px); background: var(--dark-bg); color: var(--dark-text); border: 1px solid rgba(255,255,255,.18); border-radius: calc(var(--radius) + 8px); box-shadow: var(--shadow-hover); }
${FS} .f110 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 28px clamp(28px, 5vw, 64px); align-items: stretch; }
${FS} .f110.is-one { grid-template-columns: minmax(0, 720px); justify-content: center; }
${FS} .f110-map { display: grid; place-content: center; justify-items: center; gap: 8px; min-height: 360px; padding: 28px; text-align: center; color: var(--text); text-decoration: none; border-radius: var(--radius);
  background: linear-gradient(90deg, var(--line) 1px, transparent 1px) 0 0 / 40px 40px, linear-gradient(var(--line) 1px, transparent 1px) 0 0 / 40px 40px, var(--bg-alt); }
${FS} .f110-pin { display: grid; place-items: center; width: 64px; height: 64px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); box-shadow: var(--shadow); }
${FS} .f110-pin .q15-ic { width: 30px; height: 30px; }
${FS} .f110-map strong { max-width: 320px; overflow-wrap: anywhere; }
${FS} .f110-map small { color: var(--brand-text); font-weight: 700; }
${FS} .f110 .fi-submit { justify-self: start; }
${FS} .f111 { max-width: 640px; margin: 0 auto; }
${FS} .f111-one { display: flex; gap: 0; border: 2px solid var(--brand); border-radius: 999px; overflow: hidden; background: var(--surface); }
${FS} .f111-one .fi { flex: 1; }
${FS} .f111-one .fi input { border: 0; border-radius: 0; padding: 0 22px; min-height: 56px; background: transparent; }
${FS} .f111-one .fi-submit { border-radius: 0; padding: 0 26px; }
${FS} .f111 .fi-agree { justify-content: center; }
${FS} .f111-snsrow { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 28px; }
${FS} .f111-sns { display: inline-flex; align-items: center; gap: 8px; min-height: 42px; padding: 0 18px; border: 1px solid var(--line); border-radius: 999px; color: var(--text); text-decoration: none; font-weight: 600; }
${FS} .f112 { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 28px clamp(28px, 5vw, 72px); align-items: center; }
${FS} .f112-card { display: grid; gap: 10px; padding: clamp(24px, 3vw, 40px); background: var(--surface); border-radius: calc(var(--radius) + 6px); border: 1px solid var(--line); }
${FS} .f112-lab { margin: 16px 0 0; color: var(--muted); font-size: .9rem; font-weight: 700; }
${FS} .f112-tel { display: inline-flex; align-items: center; gap: 10px; color: var(--accent); text-decoration: none; font-size: clamp(1.6rem, 3vw, 2.3rem); font-weight: 800; letter-spacing: -.01em; }
${FS} .f112-hours, ${FS} .f117-hours { display: flex; align-items: center; gap: 8px; margin: 0; color: var(--muted); }
${FS} .f113 { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 28px clamp(28px, 5vw, 72px); align-items: start; }
${FS} .f113-fm .fi-submit { justify-self: start; }
${FS} .f113-side { display: grid; gap: 10px; padding: 16px; background: var(--bg-alt); border-radius: var(--radius); }
${FS} .f113-ph { display: grid; place-items: center; aspect-ratio: 4 / 3; overflow: hidden; border-radius: var(--radius); background: var(--brand-soft); color: var(--brand-text); }
${FS} .f113-ph img { width: 100%; height: 100%; object-fit: cover; display: block; }
${FS} .f113-ph .q15-ic { width: 48px; height: 48px; }
${FS} .f113-side strong { font-size: 1.15rem; padding: 0 6px; }
${FS} .f113-side p { margin: 0; padding: 0 6px 6px; color: var(--muted); }
${FS} .f114 { max-width: 480px; margin: 0 auto; }
${FS} .f114 .fi input, ${FS} .f114 .fi select { border-radius: 999px; padding: .8em 1.3em; background: var(--bg-alt); border-color: transparent; }
${FS} .f114 .fi textarea { border-radius: 24px; padding: 1em 1.3em; background: var(--bg-alt); border-color: transparent; }
${FS} .f114 .fi-submit { border-radius: 999px; }
${FS} .f114 .fi-agree { justify-content: center; }
${FS} .f115 { gap: 10px; }
${FS} .f115-row { display: grid; grid-template-columns: 140px minmax(0, 1fr); align-items: stretch; background: var(--surface); border: 1px solid var(--line); }
${FS} .f115-th { display: flex; align-items: center; padding: 0 18px; background: var(--brand-soft); color: var(--brand-text); font-weight: 700; font-size: .95rem; }
${FS} .f115-row .fi input, ${FS} .f115-row .fi select, ${FS} .f115-row .fi textarea { border: 0; border-radius: 0; }
${FS} .f115 .fi-agree { padding: 6px 2px; }
${FS} .f115-band { width: 100%; border-radius: 0; min-height: 64px; font-size: 1.1rem; }
${FS} .f116-steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin: 0 0 28px; padding: 0; list-style: none; }
${FS} .f116-steps li { display: grid; gap: 4px; padding: 20px 22px; background: var(--bg-alt); border-radius: var(--radius); }
${FS} .f116-no { color: var(--brand-text); font-weight: 800; font-size: 1.3rem; }
${FS} .f116-steps small { color: var(--muted); }
${FS} .f116-box { border: var(--card-line); border-radius: var(--radius); overflow: hidden; background: var(--surface); }
${FS} .f116-fm { gap: 0; }
${FS} .f116-tabs { display: flex; border-bottom: 1px solid var(--line); background: var(--bg-alt); }
${FS} .f116-tab { position: relative; flex: 1; cursor: pointer; }
${FS} .f116-tab input { position: absolute; opacity: 0; }
${FS} .f116-tab span { display: grid; place-items: center; min-height: 54px; padding: 0 8px; color: var(--muted); font-weight: 700; text-align: center; border-bottom: 3px solid transparent; }
${FS} .f116-tab input:checked + span { color: var(--brand-text); background: var(--surface); border-bottom-color: var(--brand); }
${FS} .f116-tab input:focus-visible + span { outline: 2px solid var(--brand); outline-offset: -4px; }
${FS} .f116-body { display: grid; gap: 14px; padding: clamp(20px, 3vw, 36px); }
${FS} .f117 { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); border-radius: calc(var(--radius) + 6px); overflow: hidden; box-shadow: var(--shadow); border: var(--card-line); }
${FS} .f117-l { --text: var(--tone-brand-on); --muted: var(--tone-brand-muted); --accent: var(--tone-brand-on); display: grid; align-content: center; gap: 12px; padding: clamp(28px, 4vw, 52px); background: var(--tone-brand-bg); color: var(--tone-brand-on); }
${FS} .f117-tel { display: inline-flex; align-items: center; gap: 10px; margin-top: 14px; color: inherit; text-decoration: none; font-size: clamp(1.4rem, 2.6vw, 2rem); font-weight: 800; }
${FS} .f117-r { padding: clamp(24px, 3vw, 44px); background: var(--surface); }
${FS} .f118 { max-width: 1000px; margin: 0 auto; }
${FS} .f118-t { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); border-top: 2px solid var(--text); }
${FS} .f118-c { display: grid; grid-template-columns: 120px minmax(0, 1fr); border-bottom: 1px solid var(--line); }
${FS} .f118-c.is-wide { grid-column: 1 / -1; }
${FS} .f118-th { display: flex; align-items: center; justify-content: center; padding: 12px; background: var(--surface); font-weight: 700; font-size: .92rem; text-align: center; }
${FS} .f118-c .fi { padding: 10px 12px; }
${FS} .f118-c .fi input, ${FS} .f118-c .fi select, ${FS} .f118-c .fi textarea { border-radius: 0; background: transparent; }
${FS} .f118 .fi-agree { padding: 10px 2px; }
${FS} .f118 .fi-submit { min-width: 200px; border-radius: 0; }
${FS} .f119 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(170px, auto); gap: 12px; }
${FS} .f119-tile { display: grid; align-content: end; gap: 6px; padding: 24px; border-radius: var(--radius); min-width: 0; text-decoration: none; color: var(--text); }
${FS} .f119-tile .q15-ic { width: 30px; height: 30px; margin-bottom: auto; }
${FS} .f119-tile small { color: var(--muted); font-weight: 700; }
${FS} .f119-tile strong { overflow-wrap: anywhere; font-size: 1.1rem; }
${FS} .f119-tile.is-brand { --text: var(--tone-brand-on); --muted: var(--tone-brand-muted); grid-column: span 2; background: var(--tone-brand-bg); color: var(--tone-brand-on); align-content: center; }
${FS} .f119-tile.is-soft { background: var(--brand-soft); color: var(--brand-text); align-content: stretch; }
${FS} .f119-tile.is-soft strong { color: var(--brand-text); font-size: 1.4rem; }
${FS} .f119-tile.is-alt { background: var(--bg-alt); align-content: stretch; }
${FS} .f119-tile.is-form { grid-column: span 2; grid-row: span 2; align-content: center; background: var(--surface); border: var(--card-line); box-shadow: var(--shadow); }
@media (max-width: 900px) {
  ${FS} .f119 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  ${FS} .f119-tile.is-form { grid-row: auto; }
}
@media (max-width: 720px) {
  ${FS} .f101-grid { grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); }
  ${FS} .f102, ${FS} .f104, ${FS} .f106, ${FS} .f107, ${FS} .f108, ${FS} .f109, ${FS} .f110, ${FS} .f112, ${FS} .f113, ${FS} .f117 { grid-template-columns: minmax(0, 1fr); }
  ${FS} .f102-row .fi-submit { flex: 1 1 100%; }
  ${FS} .f103-foot .fi-submit { width: 100%; }
  ${FS} .f110-map { min-height: 220px; }
  ${FS} .f111-one .fi-submit { padding: 0 16px; }
  ${FS} .f111-one .fi-submit span { display: none; }
  ${FS} .f115-row { grid-template-columns: 96px minmax(0, 1fr); }
  ${FS} .f115-th { padding: 0 10px; font-size: .88rem; }
  ${FS} .f116-steps { grid-template-columns: minmax(0, 1fr); }
  ${FS} .f118-t { grid-template-columns: minmax(0, 1fr); }
  ${FS} .f118-c { grid-template-columns: 88px minmax(0, 1fr); }
  ${FS} .f119 { grid-template-columns: minmax(0, 1fr); grid-auto-rows: auto; }
  ${FS} .f119-tile.is-brand, ${FS} .f119-tile.is-form { grid-column: auto; }
  ${FS} .f119-tile .q15-ic { margin-bottom: 8px; }
}`;

// ═════════════════════════════════════════════════════════
// 채용폼 101~103
// ═════════════════════════════════════════════════════════
const rSubjects = (c) => list(c.props.과목).filter((x) => !isBlank(x)).map(text);
const rNotes = (c) => list(c.props.안내).filter((x) => !isBlank(x)).map(text);
const subjectPick = (c, cls = 'r-checks') => { const s = rSubjects(c); return s.length ? `<fieldset class="r-part"><legend>지원 과목 <em aria-hidden="true">*</em></legend><div class="${cls}">${checks(s, 'subject', 'r-check')}</div></fieldset>` : ''; };
const Rw = (c, html, extra = '') => c.wrap(html, `q15${extra ? ` ${extra}` : ''}`, '', 'recruit');

const RECRUIT = [
  // 군집 1 (1곳): 가운데 큰 제목 위 영문 부제, 아래 가운데 지원서 카드
  { id: 101, name: '가운데 큰 제목 + 지원서 카드', 묶음: '가운데 정렬', usage: 1, source: `${S}/efc69df66486/p1_s01.jpg`, 조사: [R(KR, 1, 7135)],
    html: (c) => Rw(c, `<div class="r101-head"><span class="r101-en" aria-hidden="true">RECRUIT</span>${tTitle(c)}${tIntro(c)}</div><div class="r101-card">${formOpen(c, 'r101', true)}${subjectPick(c)}<div class="q15-g2">${fields(c)}</div>${agree('채용')}<div class="q15-act">${submit(c)}</div></form></div>`) },
  // 군집 5 (1곳): 모집 과목 표(과목·모집·자격) + 아래 지원서
  { id: 102, name: '모집 과목 표 + 지원서', 묶음: '표 양식', usage: 1, source: `${S}/eaad36c1aaa9/p0_s04.jpg`, 조사: [R(KR, 5, 4586)],
    html: (c) => {
      const subs = rSubjects(c);
      const notes = rNotes(c);
      const tbl = subs.length ? `<div class="r102-scroll"><table class="r102-t"><caption>모집 과목</caption><thead><tr><th scope="col">과목</th><th scope="col">모집</th><th scope="col">자격·우대</th></tr></thead><tbody>${subs.map((s, i) => `<tr><th scope="row">${esc(s)}</th><td><span class="r102-on">모집 중</span></td><td>${esc(notes[i % Math.max(notes.length, 1)] ?? '-')}</td></tr>`).join('')}</tbody></table></div>` : '';
      return Rw(c, `${formHead(c)}${tbl}<h3 class="r102-sub">${ICON.pen}<span>지원서 작성</span></h3>${formOpen(c, 'r102', true)}${subjectPick(c)}<div class="q15-g2">${fields(c)}</div>${agree('채용')}<div class="q15-act">${submit(c)}</div></form>`);
    } },
  // 군집 6 (1곳): 큰 제목 + 지원 단추, 대표색 과목 띠, 아래 지원서 상자
  { id: 103, name: '큰 제목 + 과목 띠 + 지원서 상자', 묶음: '띠·배경', usage: 1, source: `${S}/5d9f21e8d03d/p1_s06.jpg`, 조사: [R(KR, 6, 6929)],
    html: (c) => {
      const subs = rSubjects(c);
      const band = subs.length ? `<div class="r103-band" aria-label="모집 과목">${subs.map((s) => `<span>${esc(s)}</span>`).join('')}</div>` : '';
      return Rw(c, `<div class="r103-top">${formHead(c, 'fi-head r103-copy')}<a class="r103-go" href="#recruit-form">지원하기 ${ICON.arrow}</a></div>${band}<div class="r103-box" id="recruit-form">${formOpen(c, 'r103', true)}${subjectPick(c)}<div class="q15-g2">${fields(c)}</div>${agree('채용')}${submit(c, 'is-full')}</form></div>`);
    } },
];
const RS = '.sec-recruit.q15';
const RECRUIT_CSS = `/* 채용폼 101~103 (T-136) */
${FORM_BASE(RS)}
${RS} .r-part { margin: 0; padding: 0; border: 0; min-width: 0; }
${RS} .r-part legend { padding: 0; margin-bottom: 10px; font-weight: 800; }
${RS} .r-part legend em { color: var(--accent); font-style: normal; }
${RS} .r-checks { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 8px 14px; }
${RS} .r-check { display: inline-flex; align-items: center; gap: 8px; min-height: 36px; cursor: pointer; }
${RS} .r101-head { display: grid; justify-items: center; gap: 10px; margin-bottom: 32px; text-align: center; }
${RS} .r101-en { color: var(--brand-text); font-weight: 800; letter-spacing: .3em; font-size: .85rem; }
${RS} .r101-head .fi-title { font-size: calc(var(--h-sec) * 1.25); }
${RS} .r101-card { max-width: 860px; margin: 0 auto; padding: clamp(22px, 4vw, 48px); background: var(--surface); border: var(--card-line); border-radius: calc(var(--radius) + 8px); box-shadow: var(--shadow); }
${RS} .r102-scroll { overflow-x: auto; margin-bottom: 36px; }
${RS} .r102-t { width: 100%; border-collapse: collapse; border-top: 2px solid var(--text); }
${RS} .r102-t td { overflow-wrap: anywhere; }
@media (max-width: 600px) { ${RS} .r102-t th, ${RS} .r102-t td { padding: 12px 8px; } }
${RS} .r102-t caption { text-align: left; font-weight: 800; padding-bottom: 10px; }
${RS} .r102-t th, ${RS} .r102-t td { padding: 14px 16px; border-bottom: 1px solid var(--line); text-align: left; }
${RS} .r102-t thead th { background: var(--bg-alt); font-size: .9rem; color: var(--muted); }
${RS} .r102-t tbody th { font-weight: 800; white-space: nowrap; }
${RS} .r102-on { display: inline-block; padding: 3px 10px; border-radius: 999px; background: var(--brand-soft); color: var(--brand-text); font-size: .85rem; font-weight: 700; white-space: nowrap; }
${RS} .r102-sub { display: flex; align-items: center; gap: 8px; margin: 0 0 16px; padding-bottom: 10px; border-bottom: 1px solid var(--text); font-size: 1.2rem; }
${RS} .r103-top { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 18px 32px; margin-bottom: 26px; }
${RS} .r103-copy { margin: 0; max-width: 680px; }
${RS} .r103-copy .fi-title { font-size: calc(var(--h-sec) * 1.3); }
${RS} .r103-go { display: inline-flex; align-items: center; gap: 6px; min-height: var(--btn-h); padding: 0 26px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-weight: 700; text-decoration: none; }
${RS} .r103-band { display: flex; flex-wrap: wrap; gap: 0; margin-bottom: 28px; background: var(--tone-brand-bg); color: var(--tone-brand-on); border-radius: var(--radius); overflow: hidden; }
${RS} .r103-band span { flex: 1 1 120px; padding: 18px 12px; text-align: center; font-weight: 800; font-size: 1.1rem; border-right: 1px solid var(--tone-brand-line); }
${RS} .r103-band span:last-child { border-right: 0; }
${RS} .r103-box { padding: clamp(22px, 3vw, 40px); background: var(--bg-alt); border-radius: calc(var(--radius) + 6px); }
@media (max-width: 720px) {
  ${RS} .r103-go { width: 100%; justify-content: center; }
  ${RS} .r103-band span { flex-basis: 33%; padding: 14px 8px; font-size: 1rem; }
}`;

// ═════════════════════════════════════════════════════════
// 카카오상담 101~105
// ═════════════════════════════════════════════════════════
const KAKAO_BG = 'var(--kakao-bg, #fee500)';
const KAKAO_INK = 'var(--kakao-ink, #191919)';
const kakao = (c) => ({ 이름: isBlank(c.props.버튼글자) ? '카카오톡 상담' : text(c.props.버튼글자), 링크: safeUrl(c.academy?.카카오채널), ic: ICON.chat, ext: true });
const kTitle = (c, tag = 'h2') => (isBlank(c.props.제목) ? '' : `<${tag} class="k-title">${lines(c.props.제목)}</${tag}>`);
const kText = (c) => (isBlank(c.props.글) ? '' : `<p class="k-text">${lines(c.props.글)}</p>`);
const K = (c, html, extra = '') => c.wrap(html, `q15${extra ? ` ${extra}` : ''}`);

const KAKAO = [
  // 군집 1 (2곳): 어두운 바탕 세 칸 — 전화 / SNS / 실시간 상담(카카오)
  { id: 101, name: '어두운 세 칸 연락', 묶음: '칸 나눔', usage: 2, source: `${S}/0bb492ba2330/p0_s09.jpg`, 조사: [R(KK, 1, 4223, 2)],
    html: (c) => {
      const a = c.academy ?? {};
      const sns = snsList(a)[0];
      const k = kakao(c);
      const cells = [
        isBlank(a.전화) ? '' : `<a class="k101-c" href="${esc(telHref(a.전화))}">${ICON.tel}<small>전화 상담</small><strong>${esc(a.전화)}</strong></a>`,
        sns ? aLink(sns, 'k101-c', `${sns.ic}<small>${esc(sns.이름)}</small><strong>바로가기</strong>`) : '',
        aLink(k, 'k101-c is-kk', `${k.ic}<small>실시간 상담</small><strong>${esc(k.이름)}</strong>`),
      ].filter(Boolean).join('');
      return K(c, `${kTitle(c) || kText(c) ? `<div class="k101-head">${kTitle(c)}${kText(c)}</div>` : ''}<div class="k101-row">${cells}</div>`, 'dark');
    } },
  // 군집 3 (1곳): '고객센터' 머리 아래 두 칸 — 왼쪽 큰 전화번호·운영시간 / 오른쪽 카카오 바로가기
  { id: 102, name: '고객센터 두 칸 + 바로가기', 묶음: '칸 나눔', usage: 1, source: `${S}/60fbbd4e5bf5/p0_s08.jpg`, 조사: [R(KK, 3, 1276)],
    html: (c) => {
      const a = c.academy ?? {};
      const k = kakao(c);
      const left = isBlank(a.전화) ? '' : `<div class="k102-c"><small>고객센터</small><a class="k102-tel" href="${esc(telHref(a.전화))}">${esc(a.전화)}</a>${isBlank(a.운영시간) ? '' : `<p>${ICON.clock}<span>${esc(a.운영시간)}</span></p>`}</div>`;
      const right = `<div class="k102-c">${kTitle(c, 'h3')}${kText(c)}${aLink(k, 'k102-go', `${k.ic}<span>${esc(k.이름)}</span><i aria-hidden="true">›</i>`)}</div>`;
      return K(c, `<div class="k102${left ? '' : ' is-one'}">${left}${right}</div>`);
    } },
  // 군집 4 (1곳): 연한 바탕 가운데 제목·글 + 단추 두 개(카카오 / 전화)
  { id: 103, name: '연한 바탕 가운데 두 단추', 묶음: '가운데 정렬', usage: 1, source: `${S}/c096ea139edc/p2_s05.jpg`, 조사: [R(KK, 4, 5073)],
    html: (c) => {
      const a = c.academy ?? {};
      const k = kakao(c);
      const tel = isBlank(a.전화) ? '' : `<a class="k103-b is-line" href="${esc(telHref(a.전화))}">${ICON.tel}<span>${esc(a.전화)}</span></a>`;
      return K(c, `<div class="k103">${kTitle(c)}${kText(c)}<div class="k103-btns">${aLink(k, 'k103-b is-kk', `${k.ic}<span>${esc(k.이름)}</span>`)}${tel}</div></div>`, 'tone-cream');
    } },
  // 군집 5 (1곳): 위 연락 통로 아이콘 칸 줄 + 아래 상담 안내 목록
  { id: 104, name: '연락 아이콘 칸 + 안내 목록', 묶음: '아이콘 목록', usage: 1, source: `${S}/7da95d50d853/p0_s03.jpg`, 조사: [R(KK, 5, 6859)],
    html: (c) => {
      const a = c.academy ?? {};
      const items = [kakao(c), ...channels(c).filter((ch) => ch.key !== 'kakao'), ...snsList(a).slice(0, 2)];
      const cells = items.map((x, i) => aLink(x, `k104-i${i === 0 ? ' is-kk' : ''}`, `<span class="k104-ic">${x.ic}</span><b>${esc(x.이름)}</b>`)).join('');
      const rows = [['상담 시간', a.운영시간], ['전화', a.전화], ['주소', a.주소]].filter(([, v]) => !isBlank(v))
        .map(([t, v]) => `<li><span>${t}</span><strong>${esc(v)}</strong></li>`).join('');
      return K(c, `<div class="k104-head">${kTitle(c)}${kText(c)}</div><div class="k104-cells">${cells}</div>${rows ? `<ul class="k104-list">${rows}</ul>` : ''}`);
    } },
  // 군집 6 (1곳): 대표색 띠 — 큰 학원 이름 + 테두리 단추
  { id: 105, name: '대표색 띠 큰 이름 + 테두리 단추', 묶음: '띠형', usage: 1, source: `${S}/482051e4fcb0/p0_s04.jpg`, 조사: [R(KK, 6, 6883)],
    html: (c) => {
      const a = c.academy ?? {};
      const k = kakao(c);
      const name = isBlank(a.이름) ? '' : `<strong class="k105-name">${esc(a.이름)}</strong>`;
      const tel = isBlank(a.전화) ? '' : `<a class="k105-b" href="${esc(telHref(a.전화))}">${ICON.tel}<span>전화 상담</span></a>`;
      return K(c, `<div class="k105">${`<div class="k105-copy">${name}${kTitle(c, 'h2')}${kText(c)}</div>`}<div class="k105-btns">${aLink(k, 'k105-b', `${k.ic}<span>${esc(k.이름)}</span>`)}${tel}</div></div>`, 'tone-brand');
    } },
];
const KS = '.sec-kakao.q15';
const KAKAO_CSS = `/* 카카오상담 101~105 (T-136) */
${KS} .q15-ic { width: 22px; height: 22px; flex: none; }
${KS} .k-title { margin: 0; font-family: var(--font-head); font-size: var(--h-sec); font-weight: var(--h-weight); line-height: var(--h-leading); letter-spacing: var(--h-tracking); word-break: keep-all; color: var(--text); }
${KS} .k-text { margin: 8px 0 0; color: var(--muted); }
${KS} .k101-head { margin-bottom: 26px; }
${KS} .k101-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; }
${KS} .k101-c { display: grid; gap: 4px; align-content: center; min-height: 140px; padding: 26px clamp(20px, 3vw, 36px); color: var(--text); text-decoration: none; border-left: 1px solid var(--line); min-width: 0; }
${KS} .k101-c:first-child { border-left: 0; }
${KS} .k101-c .q15-ic { width: 30px; height: 30px; margin-bottom: 10px; color: var(--accent); }
${KS} .k101-c small { color: var(--muted); font-weight: 700; }
${KS} .k101-c strong { font-size: 1.3rem; overflow-wrap: anywhere; }
${KS} .k101-c.is-kk { background: ${KAKAO_BG}; color: ${KAKAO_INK}; }
${KS} .k101-c.is-kk small { color: inherit; opacity: .75; }
${KS} .k101-c.is-kk .q15-ic { color: inherit; }
${KS} .k102 { display: grid; grid-template-columns: 1fr 1fr; border-top: 2px solid var(--text); border-bottom: 1px solid var(--line); }
${KS} .k102.is-one { grid-template-columns: 1fr; }
${KS} .k102-c { display: grid; gap: 8px; align-content: center; padding: 32px clamp(20px, 3vw, 40px); min-width: 0; }
${KS} .k102-c + .k102-c { border-left: 1px solid var(--line); }
${KS} .k102-c > small { color: var(--muted); font-weight: 700; }
${KS} .k102-tel { color: var(--text); text-decoration: none; font-size: clamp(1.8rem, 3.4vw, 2.6rem); font-weight: 800; letter-spacing: -.01em; }
${KS} .k102-c p { display: flex; align-items: center; gap: 8px; margin: 0; color: var(--muted); }
${KS} .k102-c .k-title { font-size: 1.3rem; }
${KS} .k102-c .k-text { margin: 0; }
${KS} .k102-go { justify-self: start; display: inline-flex; align-items: center; gap: 10px; min-height: var(--btn-h); margin-top: 6px; padding: 0 20px; border-radius: var(--btn-radius); background: ${KAKAO_BG}; color: ${KAKAO_INK}; font-weight: 700; text-decoration: none; }
${KS} .k102-go i { font-style: normal; font-size: 1.3rem; }
${KS} .k103 { display: grid; justify-items: center; text-align: center; max-width: 720px; margin: 0 auto; }
${KS} .k103-btns { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; margin-top: 26px; }
${KS} .k103-b { display: inline-flex; align-items: center; gap: 8px; min-height: calc(var(--btn-h) + 4px); padding: 0 28px; border-radius: 999px; font-weight: 700; text-decoration: none; }
${KS} .k103-b.is-kk { background: ${KAKAO_BG}; color: ${KAKAO_INK}; }
${KS} .k103-b.is-line { border: 1px solid var(--text); color: var(--text); background: transparent; }
${KS} .k104-head { margin-bottom: 24px; }
${KS} .k104-cells { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; }
${KS} .k104-i { display: grid; justify-items: center; gap: 10px; padding: 22px 10px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); color: var(--text); text-decoration: none; text-align: center; }
${KS} .k104-ic { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 50%; background: var(--brand-soft); color: var(--brand-text); }
${KS} .k104-i.is-kk .k104-ic { background: ${KAKAO_BG}; color: ${KAKAO_INK}; }
${KS} .k104-list { margin: 24px 0 0; padding: 0; list-style: none; border-top: 2px solid var(--text); }
${KS} .k104-list li { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: 16px; padding: 14px 6px; border-bottom: 1px solid var(--line); }
${KS} .k104-list span { color: var(--muted); font-weight: 700; }
${KS} .k104-list strong { overflow-wrap: anywhere; }
${KS} .k105 { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 20px 40px; }
${KS} .k105-copy { display: grid; gap: 6px; min-width: 0; flex: 1 1 360px; }
${KS} .k105-name { font-family: var(--font-head); font-size: clamp(2rem, 5vw, 3.4rem); font-weight: 900; line-height: 1.1; letter-spacing: -.02em; overflow-wrap: anywhere; }
${KS} .k105 .k-title { font-size: 1.25rem; }
${KS} .k105 .k-text { margin: 0; }
${KS} .k105-btns { display: flex; flex-wrap: wrap; gap: 10px; }
${KS} .k105-b { display: inline-flex; align-items: center; gap: 8px; min-height: calc(var(--btn-h) + 4px); padding: 0 24px; border: 2px solid currentColor; border-radius: var(--btn-radius); color: inherit; font-weight: 700; text-decoration: none; }
${KS} .k105-b:hover { background: var(--tone-brand-on); color: var(--tone-brand-bg); }
@media (max-width: 720px) {
  ${KS} .k101-c { border-left: 0; border-top: 1px solid var(--line); min-height: 0; }
  ${KS} .k101-c:first-child { border-top: 0; }
  ${KS} .k102 { grid-template-columns: 1fr; }
  ${KS} .k102-c + .k102-c { border-left: 0; border-top: 1px solid var(--line); }
  ${KS} .k104-cells { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  ${KS} .k104-list li { grid-template-columns: 84px minmax(0, 1fr); }
  ${KS} .k105-btns, ${KS} .k105-b { width: 100%; justify-content: center; }
}`;

export default {
  blocks: [],
  shapes: [
    { type: '상담폼', variants: FORM, css: FORM_CSS },
    { type: '채용폼', variants: RECRUIT, css: RECRUIT_CSS },
    { type: '카카오상담', variants: KAKAO, css: KAKAO_CSS },
  ],
  covered: [
    // 상담폼 — 같은 모양
    Same(KF, 1, 5228, '상담폼#13', 5), Same(KF, 4, 1175, '상담폼#14', 2), Same(KF, 49, 6953, '상담폼#13'),
    // 상담폼 — 제외: 팝업에 가림
    X(KF, 2, 1599, '팝업에 가림', 2), X(KF, 5, 2332, '팝업에 가림', 2), X(KF, 8, 732, '팝업에 가림'), X(KF, 9, 4740, '팝업에 가림'),
    X(KF, 26, 2597, '팝업에 가림'), X(KF, 27, 2866, '팝업에 가림'), X(KF, 30, 4351, '팝업에 가림'), X(KF, 41, 5565, '팝업에 가림'),
    // 상담폼 — 제외: 다른 영역
    X(KF, 11, 1271, '다른 영역(후기)'), X(KF, 16, 5616, '다른 영역(후기 글)'),
    X(KF, 12, 1608, '다른 영역(수강료)'), X(KF, 13, 2151, '다른 영역(수강료)'), X(KF, 14, 2500, '다른 영역(수강료)'), X(KF, 25, 2468, '다른 영역(수강료)'), X(KF, 50, 7130, '다른 영역(수강료)'),
    X(KF, 20, 180, '다른 영역(FAQ)'), X(KF, 23, 1201, '다른 영역(배너)'),
    X(KF, 28, 4181, '다른 영역(공지)'), X(KF, 36, 5192, '다른 영역(공지)'), X(KF, 38, 5196, '다른 영역(공지)'),
    X(KF, 37, 5179, '다른 영역(소개)'), X(KF, 43, 5796, '다른 영역(소개)'), X(KF, 44, 5798, '다른 영역(소개)'),
    X(KF, 40, 5482, '다른 영역(시간표)'), X(KF, 42, 5680, '다른 영역(시간표)'),
    X(KF, 46, 6421, '다른 영역(합격실적)'), X(KF, 51, 8529, '다른 영역(지점)'),
    // 상담폼 — 제외: 캡처 없음
    X(KF, 33, 4912, '캡처 없음'), X(KF, 34, 4942, '캡처 없음'),
    // 채용폼
    Same(KR, 0, 7138, '채용폼#1', 2), Same(KR, 4, 4585, '채용폼#2'),
    X(KR, 2, 2051, '다른 영역(강좌 홍보 목록)'), X(KR, 3, 4583, '다른 영역(로그인·상품)'),
    // 카카오상담
    Same(KK, 0, 5066, '카카오상담#9', 7), Same(KK, 2, 2653, '카카오상담#8', 2),
  ],
};
