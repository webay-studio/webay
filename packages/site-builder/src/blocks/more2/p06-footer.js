// T-104 2단계(한 학원 모양까지 전부) 묶음 (p06-footer). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-127): 조사 영역 '푸터' 군집 0~61 → 푸터 모양 101~125,
//                 조사 영역 '로고·제휴 띠' 군집 0~1 → 새 블록 '제휴로고띠' 모양 1~3.
// 모양(배치·칸 수·띠 자리)만 참고했다. 학원 실제 로고·문구·사업자정보는 쓰지 않는다. 내용은 props·학원 정보에서 오고, 빈 값이면 그 조각을 뺀다.
// 제휴 로고 자리는 실제 로고 대신 회색 글자 상자·도형으로 그린다(사용자가 자기 그림을 넣으면 그 그림).
//
// 푸터 군집 → 처리
//   새 모양: 6→101  8→102  11→103  12→104  16→105  17·23→106  18→107  19→108  21→109  22→110  24→111  25→112  26→113
//            27→114  28→115  29→116  33→117  34→118  36→119  42→120  45→121  49→122  52→123  58→124  59→125
//   같은 모양(covered): 0→#12 1→#11 2→#15 3→#16 4→#14 5→#17 7→#13 9→#18 10→#19 14→#20 (T-108 c-bands 가 근거로 쓴 군집)
//                       31→#7 32→#5 35→#12 41→#17
//   제외(covered): 팝업에 가림 15·20·30·43·47 / 다른 영역 13·37·38·39·40·44·46·48·50·51·53·54·55·56·57·60·61
// 로고·제휴 띠 군집 → 새 블록 제휴로고띠: 0→1  1→2  (+ 푸터 8 의 위쪽 로고 줄 → 3)
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { list, str, photos, img, mapLink } from '../parts.js';
import { 푸터 } from '../sections.js';
import { TONE_CLASS } from '../common.js';

const addInputs = (def, more) => { if (def) for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(푸터, {
  정책링크: { label: '약관·정책 링크 [{글자: "개인정보처리방침", 링크}] (모양 101~125, 비우면 없음)', type: 'list' },
  패밀리사이트: { label: '패밀리 사이트 [{글자, 링크}] (모양 102·103·108·110·115·122, 비우면 없음)', type: 'list' },
  인증: { label: '인증·수상 배지 글 ["2026 우수 학원"] (모양 103·106·122, 비우면 없음)', type: 'list' },
  제휴: { label: '제휴·계열 이름 ["○○어학원"] (모양 102 위 회색 이름 상자 줄, 비우면 없음)', type: 'list' },
  지점정보: { label: '지점 [{이름, 주소, 전화, 글}] (모양 107·109·112·114·117·121·125, 비우면 학원 정보 하나)', type: 'list' },
  보낼주소: { label: '빠른상담 신청 받을 주소 (모양 117, 비우면 전화 안내 창)', type: 'link' },
});

// ───────── 작은 도우미 ─────────
const join = (...xs) => xs.filter(Boolean).join('');
const href = (h, d = '#') => esc(safeUrl(isBlank(h) ? d : h));
const ext = (h) => (/^https?:/i.test(str(h)) ? ' rel="noopener"' : '');
const box = (cls, inner, tag = 'div') => (inner ? `<${tag} class="${cls}">${inner}</${tag}>` : '');
const SVG = (d, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  tel: (s) => SVG('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>', s),
  chat: (s) => SVG('<path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z"/>', s),
  pin: (s) => SVG('<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>', s),
  clock: (s) => SVG('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', s),
  plus: (s) => SVG('<path d="M12 5v14M5 12h14"/>', s),
  down: (s) => SVG('<path d="m6 9 6 6 6-6"/>', s),
  go: (s) => SVG('<path d="M5 12h14M13 6l6 6-6 6"/>', s),
};

/** 바탕(공통 props)이 있으면 그 톤, 없으면 모양별 기본. 푸터는 bare 블록이라 .sec·톤을 여기서 붙인다 */
const ftWrap = (c, id, defTone, inner, extra = '') => {
  const tone = TONE_CLASS[c.props.바탕] ?? defTone;
  return `<footer class="sec-footer v${id} p6 sec${tone ? ` ${tone}` : ''}${extra ? ` ${extra}` : ''}"><div class="ft-in">${inner}</div></footer>`;
};
const logo = (c, v = 1) => `<div class="p6-logo">${c.atom('로고', v, {})}</div>`;
const nameOf = (c) => str(c.academy.이름).trim();
const phoneOf = (c) => str(c.academy.전화).trim();
const kakaoOf = (c) => (isBlank(c.academy.카카오채널) ? '' : c.academy.카카오채널);
const telA = (n, cls = '', inner) => (isBlank(n) ? '' : `<a${cls ? ` class="${cls}"` : ''} href="${esc(telHref(n))}">${inner ?? esc(n)}</a>`);
const copy = (c) => (isBlank(c.props.저작권) ? '' : `<small class="p6-copy">${esc(c.props.저작권)}</small>`);
const firstLine = (s) => str(s).split(/\r?\n/)[0].trim();

/** 학원 정보 조각 [{k, v(html)}] : 상호·주소·전화·운영시간 + 정보줄. 빈 값은 뺀다 */
function infoParts(c, keys = ['상호', '주소', '전화', '운영시간']) {
  const a = c.academy;
  const src = { 상호: a.이름, 주소: a.주소, 전화: a.전화, 운영시간: a.운영시간 };
  const base = keys.filter((k) => !isBlank(src[k])).map((k) => ({ k, v: k === '전화' ? telA(src[k]) : esc(src[k]) }));
  const more = list(c.props.정보줄).map(str).map((s) => s.trim()).filter(Boolean).map((s) => ({ k: '', v: esc(s) }));
  return [...base, ...more];
}
/** 한 줄로 이어지는 정보 (구분선) */
const infoLine = (c, keys, cls = 'p6-info') => { const ps = infoParts(c, keys); return ps.length ? `<p class="${cls}">${ps.map((x) => `<span>${x.k ? `<b>${x.k}</b> ` : ''}${x.v}</span>`).join('')}</p>` : ''; };
/** 라벨 칸 + 값 칸 줄 목록 */
const infoRows = (c, keys, cls = 'p6-rows') => { const ps = infoParts(c, keys); return ps.length ? `<dl class="${cls}">${ps.map((x) => `<div><dt>${x.k || '·'}</dt><dd>${x.v}</dd></div>`).join('')}</dl>` : ''; };

const menuItems = (c) => list(c.pages).filter((pg) => pg && !isBlank(pg.file)).map((pg) => ({ 글자: str(pg.제목), 링크: pg.file }));
const linkItems = (v) => list(v).map((x) => (typeof x === 'string' ? { 글자: x, 링크: '' } : x ?? {})).filter((x) => !isBlank(x.글자) && !isBlank(x.링크));
const policyItems = (c) => linkItems(c.props.정책링크);
const linkA = (x, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${href(x.링크)}"${ext(x.링크)}>${esc(x.글자)}</a>`;
/** 링크 줄 (메뉴·정책). 첫 정책 링크는 굵게(개인정보처리방침 자리) */
const linkRow = (items, cls = 'p6-links', label = '바닥 메뉴') => (items.length ? `<nav class="${cls}" aria-label="${label}">${items.map((x) => linkA(x, x.강조 ? 'on' : '')).join('')}</nav>` : '');
const policyRow = (c, cls = 'p6-links p6-policy') => linkRow(policyItems(c).map((x, i) => ({ ...x, 강조: i === 1 || (policyItems(c).length === 1) })), cls, '약관·정책');
const menuRow = (c, cls = 'p6-links') => linkRow(menuItems(c), cls);

const hostName = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return str(url); } };
const snsName = (u) => (/instagram/i.test(u) ? '인스타그램' : /youtu/i.test(u) ? '유튜브' : /blog/i.test(u) ? '블로그' : /facebook/i.test(u) ? '페이스북' : /kakao/i.test(u) ? '카카오' : hostName(u));
const snsItems = (c) => list(c.props.SNS).map((s) => (typeof s === 'string' ? { 링크: s } : s ?? {}))
  .map((s) => ({ 링크: str(s.링크 ?? s.주소), 글자: str(s.이름) }))
  .filter((s) => !isBlank(s.링크))
  .map((s) => ({ ...s, 글자: isBlank(s.글자) ? snsName(s.링크) : s.글자 }));
/** SNS 를 첫 글자 동그라미(또는 네모)로. kakao: true 면 카카오 상담도 하나 더 */
const snsMarks = (c, cls = 'p6-dots', kakao = false) => {
  const s = snsItems(c);
  if (kakao && kakaoOf(c)) s.push({ 링크: kakaoOf(c), 글자: '카카오톡' });
  return s.length ? `<p class="${cls}">${s.map((x) => `<a href="${esc(safeUrl(x.링크))}" rel="noopener" aria-label="${esc(x.글자)}"><span aria-hidden="true">${esc(x.글자.slice(0, 1))}</span></a>`).join('')}</p>` : '';
};
/** SNS 를 아이콘 + 이름 단추로 */
const snsTiles = (c, cls = 'p6-tiles', kakao = false) => {
  const s = snsItems(c);
  if (kakao && kakaoOf(c)) s.push({ 링크: kakaoOf(c), 글자: '카카오톡' });
  return s.length ? `<p class="${cls}">${s.map((x) => `<a href="${esc(safeUrl(x.링크))}" rel="noopener"><span class="p6-ic" aria-hidden="true">${esc(x.글자.slice(0, 1))}</span><small>${esc(x.글자)}</small></a>`).join('')}</p>` : '';
};
/** 패밀리 사이트 펼침 (스크립트 없이 details) */
const family = (c, cls = 'p6-family') => {
  const xs = linkItems(c.props.패밀리사이트);
  return xs.length ? `<details class="${cls}"><summary>FAMILY SITE ${ICON.down(16)}</summary><ul>${xs.map((x) => `<li>${linkA(x)}</li>`).join('')}</ul></details>` : '';
};
const badgeTexts = (c) => list(c.props.인증).map((x) => (typeof x === 'string' ? x : x?.글자)).map(str).map((s) => s.trim()).filter(Boolean).slice(0, 6);
/** 인증·수상 배지 (동그라미 도형 + 글) */
const badges = (c, cls = 'p6-badges') => { const b = badgeTexts(c); return b.length ? `<ul class="${cls}">${b.map((t) => `<li><span class="p6-medal" aria-hidden="true"></span><span>${esc(t)}</span></li>`).join('')}</ul>` : ''; };
/** 지점 목록. 비면 학원 정보 하나로 */
const branches = (c) => {
  const xs = list(c.props.지점정보).map((b) => (typeof b === 'string' ? { 이름: b } : b ?? {})).filter((b) => !isBlank(b.이름) && (!isBlank(b.주소) || !isBlank(b.전화) || !isBlank(b.글)));
  if (xs.length) return xs.slice(0, 6);
  const a = c.academy;
  return isBlank(a.주소) && isBlank(a.전화) ? [] : [{ 이름: a.이름 ?? '', 주소: a.주소, 전화: a.전화, 글: a.운영시간 }];
};
const branchBody = (b, labels = true) => join(
  isBlank(b.주소) ? '' : `<span>${labels ? '<b>주소</b> ' : ''}${esc(b.주소)}</span>`,
  isBlank(b.전화) ? '' : `<span>${labels ? '<b>전화</b> ' : ''}${telA(b.전화)}</span>`,
  isBlank(b.글) ? '' : `<span>${esc(b.글)}</span>`,
);
const notices = (c, n) => list(c.academy.공지).filter((x) => x && !isBlank(x.제목)).slice(0, n);
const ctaText = (c) => (isBlank(c.props.상담문구) ? '' : esc(c.props.상담문구));
const kakaoBtn = (c, label = '카카오톡 상담', cls = 'a-btn line p6-btn') => (kakaoOf(c) ? `<a class="${cls}" href="${esc(safeUrl(kakaoOf(c)))}" rel="noopener">${ICON.chat(18)}${esc(label)}</a>` : '');
const telBtn = (c, label = '전화 상담', cls = 'a-btn fill p6-btn') => (phoneOf(c) ? `<a class="${cls}" href="${esc(telHref(phoneOf(c)))}">${ICON.tel(18)}${esc(label)}</a>` : '');

// ───────── 푸터 101~125 ─────────
const FOOTERS = [
  // 군집 6 (4곳): 어두운 바탕, 로고 위 · 정보 여러 줄 · 작은 정책 링크 · 저작권, 오른쪽 위 둥근 SNS 단추
  { id: 101, name: '정보 쌓기 + 둥근 SNS 단추', 묶음: '어두운 바탕', usage: 4, source: 'shots/88c66b4d3286/p0_s02.jpg',
    조사: [{ kind: '푸터', cluster: 6, sd: 4485, brands: 4 }],
    html: (c) => ftWrap(c, 101, 'dark', `<div class="p6-split">${box('p6-body', join(logo(c, 3), infoLine(c), policyRow(c), copy(c)))}${snsTiles(c, 'p6-tiles p6-tiles-col', true)}</div>`) },
  // 군집 8 (3곳): 위 회색 띠에 계열·제휴 이름 줄, 아래 어두운 한 줄(로고 · 링크 · SNS · 패밀리 사이트)
  { id: 102, name: '제휴 이름 줄 + 어두운 한 줄', 묶음: '띠·막대', usage: 3, source: 'shots/9d58f4f253d3/p0_s09.jpg',
    조사: [{ kind: '푸터', cluster: 8, sd: 6583, brands: 3 }],
    html: (c) => {
      const ps = list(c.props.제휴).map((x) => (typeof x === 'string' ? x : x?.이름)).map(str).filter((s) => s.trim()).slice(0, 8);
      const strip = ps.length ? `<ul class="p6-partners" aria-label="제휴·계열">${ps.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
      return ftWrap(c, 102, 'dark', `${strip}<div class="p6-bar">${logo(c)}${linkRow([...menuItems(c), ...policyItems(c)])}<div class="p6-end">${snsMarks(c)}${family(c)}</div></div>${copy(c)}`);
    } },
  // 군집 11 (2곳): 회색 링크 막대 + 오른쪽 FAMILY SITE / 로고 · 정보 · 인증 배지 · 오른쪽 전화 상자
  { id: 103, name: '회색 링크 막대 + 전화 상자', 묶음: '띠·막대', usage: 2, source: 'shots/9e65e587ed1c/p0_s09.jpg',
    조사: [{ kind: '푸터', cluster: 11, sd: 5691, brands: 2 }],
    html: (c) => {
      const bar = linkRow([...menuItems(c), ...policyItems(c)]) || family(c) ? `<div class="p6-topbar"><div class="p6-row">${linkRow([...menuItems(c), ...policyItems(c)])}${family(c, 'p6-family p6-family-dark')}</div></div>` : '';
      const call = phoneOf(c) || kakaoOf(c) ? `<div class="p6-callbox">${telA(phoneOf(c), 'p6-bigtel')}${isBlank(c.academy.운영시간) ? '' : `<p>${esc(c.academy.운영시간)}</p>`}${kakaoBtn(c, '카톡 상담', 'p6-kakao')}</div>` : '';
      return ftWrap(c, 103, 'tone-white', `${bar}<div class="p6-mid">${logo(c, 3)}${box('p6-body', join(infoLine(c), copy(c)))}${badges(c)}${call}</div>`);
    } },
  // 군집 12 (2곳): 흰 바탕, 왼쪽 로고 / 오른쪽 SNS + 큰 전화, 아래 라벨 정보, 맨 아래 저작권 ↔ 정책 링크
  { id: 104, name: '큰 전화 오른쪽 + 라벨 정보', 묶음: '밝은 바탕', usage: 2, source: 'shots/8cd0f9c1862b/p0_s10.jpg',
    조사: [{ kind: '푸터', cluster: 12, sd: 5975, brands: 2 }],
    html: (c) => ftWrap(c, 104, 'tone-white', `<div class="p6-head">${logo(c, 3)}<div class="p6-right">${snsMarks(c)}${telA(phoneOf(c), 'p6-bigtel')}</div></div>${infoLine(c, ['주소', '전화', '운영시간'])}${copy(c) || policyItems(c).length ? `<div class="p6-foot">${copy(c)}${policyRow(c)}</div>` : ''}`) },
  // 군집 16 (1곳): 흰 바탕, 로고 · 링크 줄 · 정보 여러 줄 / 오른쪽 세로선 너머 안내 상자
  { id: 105, name: '정보 + 오른쪽 안내 상자', 묶음: '밝은 바탕', usage: 1, source: 'shots/e752835e9667/p2_s02.jpg',
    조사: [{ kind: '푸터', cluster: 16, sd: 1479, brands: 1 }],
    html: (c) => {
      const a = c.academy;
      const aside = ctaText(c) || phoneOf(c) ? `<aside class="p6-aside"><p class="p6-h">상담 안내</p>${ctaText(c) ? `<p>${ctaText(c)}</p>` : ''}${telA(phoneOf(c), 'p6-tel')}${isBlank(a.운영시간) ? '' : `<p class="p6-small">${esc(a.운영시간)}</p>`}${kakaoBtn(c, '카카오톡 상담', 'p6-chip')}</aside>` : '';
      return ftWrap(c, 105, 'tone-white', `<div class="p6-split">${box('p6-body', join(logo(c), linkRow([...menuItems(c), ...policyItems(c)], 'p6-links p6-sep'), infoLine(c, undefined, 'p6-info p6-col'), copy(c)))}${aside}</div>`);
    } },
  // 군집 17 (1곳) · 23 (1곳): 왼쪽 정책 링크 + 정보, 오른쪽 인증·수상 배지 줄, 맨 아래 저작권 띠
  { id: 106, name: '정보 + 인증 배지 줄', 묶음: '어두운 바탕', usage: 2, source: 'shots/65fcd007445c/p0_s04.jpg',
    조사: [{ kind: '푸터', cluster: 17, sd: 23, brands: 1 }, { kind: '푸터', cluster: 23, sd: 6442, brands: 1 }],
    html: (c) => ftWrap(c, 106, 'dark', `<div class="p6-split">${box('p6-body', join(policyRow(c) || menuRow(c), infoLine(c, undefined, 'p6-info p6-col')))}${badges(c)}</div>${box('p6-bottom', copy(c))}`) },
  // 군집 18 (1곳): 어두운 바탕, 로고 + 작은 테두리 단추, 아래 지점 3칸 (지점 이름 강조 + 정보)
  { id: 107, name: '로고 + 지점 3칸', 묶음: '여러 칸', usage: 1, source: 'shots/53520a3751b0/p0_s05.jpg',
    조사: [{ kind: '푸터', cluster: 18, sd: 344, brands: 1 }],
    html: (c) => {
      const bs = branches(c);
      const btns = menuItems(c).slice(0, 2).map((x) => linkA(x, 'p6-ghost')).join('');
      const cols = bs.length ? `<ul class="p6-branches">${bs.map((b) => `<li><p class="p6-bname">${esc(b.이름)}</p><p class="p6-info p6-col">${branchBody(b, false)}</p></li>`).join('')}</ul>` : '';
      return ftWrap(c, 107, 'dark', `<div class="p6-head p6-head-l">${logo(c, 3)}${btns ? `<div class="p6-ghosts">${btns}</div>` : ''}</div>${cols}${copy(c)}`);
    } },
  // 군집 19 (1곳): 어두운 바탕 영문 열 제목 4칸 (ABOUT · CONTACT · GALLERY 사진 격자 · LINK), 맨 아래 둥근 저작권 막대
  { id: 108, name: '영문 4칸 + 사진 격자', 묶음: '여러 칸', usage: 1, source: 'shots/1ba8e740475c/p0_s04.jpg',
    조사: [{ kind: '푸터', cluster: 19, sd: 4682, brands: 1 }],
    html: (c) => {
      const a = c.academy;
      const ps = photos(a.사진).slice(0, 6);
      const contact = join(
        isBlank(a.주소) ? '' : `<li>${ICON.pin(16)}<span>${esc(a.주소)}</span></li>`,
        phoneOf(c) ? `<li>${ICON.tel(16)}<span>${telA(phoneOf(c))}</span></li>` : '',
        isBlank(a.운영시간) ? '' : `<li>${ICON.clock(16)}<span>${esc(a.운영시간)}</span></li>`,
      );
      const links = [...menuItems(c), ...policyItems(c)];
      const cols = [
        isBlank(a.소개) ? '' : `<div><p class="p6-eh">ABOUT</p><p>${esc(firstLine(a.소개))}</p></div>`,
        contact ? `<div><p class="p6-eh">CONTACT</p><ul class="p6-icons">${contact}</ul></div>` : '',
        ps.length ? `<div><p class="p6-eh">GALLERY</p><ul class="p6-thumbs">${ps.map((p) => `<li>${img(p)}</li>`).join('')}</ul></div>` : '',
        links.length || family(c) ? `<div><p class="p6-eh">LINK</p>${family(c, 'p6-family p6-family-box')}${linkRow(links, 'p6-links p6-col')}</div>` : '',
      ].filter(Boolean);
      return ftWrap(c, 108, 'dark', `${cols.length ? `<div class="p6-cols" style="--p6-n:${cols.length}">${cols.join('')}</div>` : logo(c)}${box('p6-pill', copy(c))}`);
    } },
  // 군집 21 (1곳): 검은 바탕, 로고 · 점으로 나눈 링크 줄 · 정보 두 덩이([지점] 이름 + 정보), 오른쪽 아래 네모 SNS
  { id: 109, name: '정보 두 덩이 + 네모 SNS', 묶음: '어두운 바탕', usage: 1, source: 'shots/047b5c52eeb7/p0_s10.jpg',
    조사: [{ kind: '푸터', cluster: 21, sd: 5371, brands: 1 }],
    html: (c) => {
      const bs = branches(c).slice(0, 2);
      const blocks = bs.length ? `<div class="p6-two">${bs.map((b) => `<p class="p6-info"><span><b>[${esc(b.이름)}]</b></span>${branchBody(b)}</p>`).join('')}</div>` : '';
      return ftWrap(c, 109, 'dark', `${logo(c, 3)}${linkRow([...menuItems(c), ...policyItems(c)], 'p6-links p6-dotsep')}<div class="p6-split p6-split-end">${box('p6-body', join(blocks, copy(c)))}${snsMarks(c, 'p6-dots p6-sq')}</div>`, 'p6-black');
    } },
  // 군집 22 (1곳): 어두운 바탕, 윗줄 링크 + 오른쪽 Family Site, 선 아래 로고 · 강조 전화 줄 · 정보 · 오른쪽 SNS
  { id: 110, name: '윗 링크줄 + 패밀리 사이트', 묶음: '띠·막대', usage: 1, source: 'shots/fbfe47474368/p0_s06.jpg',
    조사: [{ kind: '푸터', cluster: 22, sd: 5393, brands: 1 }],
    html: (c) => {
      const links = [...policyItems(c), ...menuItems(c)];
      const top = links.length || family(c) ? `<div class="p6-line">${linkRow(links)}${family(c, 'p6-family p6-family-box')}</div>` : '';
      const hi = phoneOf(c) ? `<p class="p6-hi">대표 전화 ${telA(phoneOf(c))}</p>` : '';
      return ftWrap(c, 110, 'dark', `${top}<div class="p6-mid">${logo(c, 3)}${box('p6-body', join(hi, infoLine(c, ['상호', '주소', '운영시간'], 'p6-info p6-col'), copy(c)))}${snsMarks(c, 'p6-dots p6-sq')}</div>`);
    } },
  // 군집 24 (1곳): 연한 바탕 4칸 (소개 · 연락처 라벨 · 공지 글 목록 · 사진 3×3), 맨 아래 저작권 ↔ 메뉴
  { id: 111, name: '소개·연락·소식·사진 4칸', 묶음: '여러 칸', usage: 1, source: 'shots/7da95d50d853/p0_s07.jpg',
    조사: [{ kind: '푸터', cluster: 24, sd: 6863, brands: 1 }],
    html: (c) => {
      const a = c.academy;
      const ns = notices(c, 5);
      const ps = photos(a.사진).slice(0, 9);
      const cols = [
        `<div>${logo(c, 3)}${isBlank(a.소개) ? '' : `<p class="p6-small">${esc(firstLine(a.소개))}</p>`}</div>`,
        infoParts(c, ['주소', '전화', '운영시간']).length ? `<div><p class="p6-h">연락처</p>${infoRows(c, ['주소', '전화', '운영시간'], 'p6-stack')}</div>` : '',
        ns.length ? `<div><p class="p6-h">소식</p><ul class="p6-news">${ns.map((n) => `<li><span>${esc(n.제목)}</span>${isBlank(n.날짜) ? '' : `<time>${esc(n.날짜)}</time>`}</li>`).join('')}</ul></div>` : '',
        ps.length ? `<div><p class="p6-h">사진</p><ul class="p6-thumbs p6-thumbs3">${ps.map((p) => `<li>${img(p)}</li>`).join('')}</ul></div>` : '',
      ].filter(Boolean);
      return ftWrap(c, 111, 'tone-white', `<div class="p6-cols" style="--p6-n:${cols.length}">${cols.join('')}</div>${copy(c) || menuItems(c).length ? `<div class="p6-foot">${copy(c)}${menuRow(c)}</div>` : ''}`, 'p6-grey');
    } },
  // 군집 25 (1곳): 어두운 바탕, 큰 로고 ↔ 대표색 동그라미 SNS 단추(아래 이름), 선 아래 지점별 정보
  { id: 112, name: '큰 로고 + 색 동그라미 SNS', 묶음: '어두운 바탕', usage: 1, source: 'shots/1815d7a76d9a/p0_s05.jpg',
    조사: [{ kind: '푸터', cluster: 25, sd: 7391, brands: 1 }],
    html: (c) => {
      const bs = branches(c);
      const rows = bs.length ? `<div class="p6-blist">${bs.map((b) => `<p class="p6-info"><span><b>${esc(b.이름)}</b></span>${branchBody(b, false)}</p>`).join('')}</div>` : '';
      return ftWrap(c, 112, 'dark', `<div class="p6-head">${logo(c, 3)}${snsTiles(c, 'p6-tiles p6-tiles-brand', true)}</div>${rows}${copy(c)}`);
    } },
  // 군집 26 (1곳): 위 칸마다 + 표시가 있는 메뉴 막대, 아래 로고(연하게) · 정책 링크 · 정보 · 오른쪽 작은 SNS
  { id: 113, name: '+ 메뉴 막대 + 정보', 묶음: '띠·막대', usage: 1, source: 'shots/85844e4375b1/p0_s04.jpg',
    조사: [{ kind: '푸터', cluster: 26, sd: 7534, brands: 1 }],
    html: (c) => {
      const m = menuItems(c).slice(0, 6);
      const bar = m.length ? `<nav class="p6-plusbar" aria-label="바닥 메뉴"><div class="p6-row">${m.map((x) => `<a href="${href(x.링크)}">${esc(x.글자)}${ICON.plus(16)}</a>`).join('')}</div></nav>` : '';
      return ftWrap(c, 113, 'tone-white', `${bar}<div class="p6-mid">${logo(c, 3)}${box('p6-body', join(policyRow(c), infoLine(c, undefined, 'p6-info p6-col'), copy(c)))}${snsMarks(c, 'p6-dots p6-mini')}</div>`);
    } },
  // 군집 27 (1곳): 대표색 바탕, 왼쪽 로고 + 캠퍼스별 정보 · 정책 링크 · SNS / 오른쪽 '상담문의' 큰 번호(여럿)
  { id: 114, name: '대표색 + 오른쪽 큰 상담번호', 묶음: '색 바탕', usage: 1, source: 'shots/50e5aa8a20cf/p0_s10.jpg',
    조사: [{ kind: '푸터', cluster: 27, sd: 8739, brands: 1 }],
    html: (c) => {
      const bs = branches(c);
      const tels = [...new Set([phoneOf(c), ...bs.map((b) => str(b.전화).trim())].filter(Boolean))].slice(0, 3);
      const right = tels.length ? `<div class="p6-tels"><p>${esc(nameOf(c) ? `${nameOf(c)} 상담문의` : '상담문의')}</p>${tels.map((t) => telA(t, 'p6-bigtel')).join('')}</div>` : '';
      const blocks = bs.map((b) => `<div class="p6-bblock"><p class="p6-bname">${esc(b.이름)}</p><p class="p6-info">${branchBody(b)}</p></div>`).join('');
      return ftWrap(c, 114, 'tone-brand', `<div class="p6-split p6-split-end"><div class="p6-body p6-withlogo">${logo(c, 3)}<div>${blocks}${copy(c)}${policyRow(c)}${snsMarks(c)}</div></div>${right}</div>`);
    } },
  // 군집 28 (1곳): 어두운 바탕, 왼쪽 패밀리 사이트 + '고객센터' 큰 번호 + 운영시간 / 오른쪽 링크 · 네모 SNS · 정보 · 강조 정책 링크
  { id: 115, name: '왼쪽 고객센터 큰 번호', 묶음: '어두운 바탕', usage: 1, source: 'shots/c2ecd490842c/p0_s30.jpg',
    조사: [{ kind: '푸터', cluster: 28, sd: 8782, brands: 1 }],
    html: (c) => {
      const a = c.academy;
      const left = join(family(c, 'p6-family p6-family-box'), phoneOf(c) ? `<p class="p6-center"><span>고객센터</span> ${telA(phoneOf(c))}</p>` : '', isBlank(a.운영시간) ? '' : `<p class="p6-small">${esc(a.운영시간)}</p>`);
      return ftWrap(c, 115, 'dark', `<div class="p6-split p6-split-l">${box('p6-desk', left)}${box('p6-body', join(menuRow(c, 'p6-links p6-bold'), snsMarks(c, 'p6-dots p6-sq p6-color', true), infoLine(c, ['상호', '주소']), policyRow(c, 'p6-links p6-policy p6-accent'), copy(c)))}</div>`);
    } },
  // 군집 29 (1곳): 위 진한 정책 링크 막대, 아래 제목칸 행 (공지 · 공식 SNS · 고객센터 큰 번호 + 채팅 단추), 맨 아래 회색 정보 상자
  { id: 116, name: '제목칸 행 (공지·SNS·고객센터)', 묶음: '밝은 바탕', usage: 1, source: 'shots/5cf5d21f824e/p2_s05.jpg',
    조사: [{ kind: '푸터', cluster: 29, sd: 1662, brands: 1 }],
    html: (c) => {
      const a = c.academy;
      const n = notices(c, 1)[0];
      const rows = [
        n ? ['공지', `<a class="p6-notice" href="#news"><span>${esc(n.제목)}</span>${ICON.go(18)}</a>`] : null,
        snsItems(c).length ? ['공식 SNS', snsMarks(c, 'p6-dots p6-ring')] : null,
        phoneOf(c) || kakaoOf(c) ? ['고객센터', join(telA(phoneOf(c), 'p6-bigtel'), isBlank(a.운영시간) ? '' : `<p class="p6-small">${esc(a.운영시간)}</p>`, kakaoBtn(c, '채팅 상담', 'p6-chip'))] : null,
      ].filter(Boolean);
      const top = policyRow(c, 'p6-links') ? `<div class="p6-darkbar">${policyRow(c, 'p6-links')}</div>` : '';
      const grey = join(nameOf(c) ? `<p class="p6-h">${esc(nameOf(c))}</p>` : '', infoLine(c, ['주소', '전화'], 'p6-info p6-col'), copy(c));
      return ftWrap(c, 116, 'tone-white', `${top}${rows.length ? `<dl class="p6-table">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}${box('p6-greybox', grey)}`);
    } },
  // 군집 33 (1곳): 연한 바탕 '빠른상담 신청' (이름·연락처 + 동의 + 큰 단추), 아래 지점 2칸 정보, 맨 아래 정책 링크 줄
  { id: 117, name: '빠른상담 칸 + 지점 2칸', 묶음: '상담 함께', usage: 1, source: 'shots/d73b6aead39a/p1_s01.jpg',
    조사: [{ kind: '푸터', cluster: 33, sd: 4780, brands: 1 }],
    html: (c) => {
      const to = c.props.보낼주소;
      const guard = isBlank(to) ? ` onsubmit="alert('상담 접수처가 아직 정해지지 않았습니다. 전화로 문의해 주세요.');return false"` : '';
      const form = `<form class="p6-form" method="post" action="${href(to)}"${guard}><p class="p6-h">빠른상담 신청</p>${ctaText(c) ? `<p class="p6-small">${ctaText(c)}</p>` : ''}<div class="p6-fields"><label><span>이름</span><input name="이름" placeholder="이름" autocomplete="name" required></label><label><span>연락처</span><input name="연락처" type="tel" placeholder="연락처" autocomplete="tel" required></label></div><label class="p6-agree"><input type="checkbox" name="동의" required> 개인정보 수집·이용에 동의합니다</label><button class="a-btn fill p6-submit" type="submit">빠른상담 신청</button></form>`;
      const bs = branches(c).slice(0, 2);
      const two = bs.length ? `<div class="p6-two p6-divided">${bs.map((b) => `<div><p class="p6-bname">${esc(b.이름)}</p><p class="p6-info">${branchBody(b, false)}</p></div>`).join('')}</div>` : '';
      return ftWrap(c, 117, 'tone-white', `<div class="p6-formband">${form}</div>${two}${policyRow(c) || copy(c) ? `<div class="p6-foot">${policyRow(c)}${copy(c)}</div>` : ''}`);
    } },
  // 군집 34 (1곳): 연한 바탕, 제목 달린 링크 목록 칸 ↔ 오른쪽 정책 링크 · 알약 단추, 선 아래 학원 이름 · 정보 · 오른쪽 SNS
  { id: 118, name: '링크 목록 칸 + 알약 단추', 묶음: '여러 칸', usage: 1, source: 'shots/f8be2d082351/p0_s06.jpg',
    조사: [{ kind: '푸터', cluster: 34, sd: 8554, brands: 1 }],
    html: (c) => {
      const m = menuItems(c);
      const ask = [phoneOf(c) ? { 글자: '전화 상담', 링크: telHref(phoneOf(c)) } : null, kakaoOf(c) ? { 글자: '카카오톡 상담', 링크: kakaoOf(c) } : null, { 글자: '상담 신청', 링크: '#consult' }].filter(Boolean);
      const lists = join(m.length ? `<div><p class="p6-h">많이 찾는 메뉴</p>${linkRow(m, 'p6-links p6-col')}</div>` : '', `<div><p class="p6-h">상담·문의</p>${linkRow(ask, 'p6-links p6-col')}</div>`);
      const pills = snsItems(c).length ? `<p class="p6-pills">${snsItems(c).map((x) => `<a href="${esc(safeUrl(x.링크))}" rel="noopener">${esc(x.글자)}</a>`).join('')}</p>` : '';
      return ftWrap(c, 118, 'tone-white', `<div class="p6-head p6-head-top"><div class="p6-lists">${lists}</div><div class="p6-right p6-right-col">${policyRow(c)}${pills}</div></div><div class="p6-under"><div class="p6-body">${nameOf(c) ? `<p class="p6-h">${esc(nameOf(c))}</p>` : ''}${infoLine(c, ['주소', '전화', '운영시간'])}${copy(c)}</div>${snsMarks(c, 'p6-dots p6-mini')}</div>`, 'p6-grey');
    } },
  // 군집 36 (1곳): 흰 바탕, 왼쪽 로고 · 주소 · '상담예약' 전화 · SNS 단추 / 오른쪽 '오시는 길' 지도 상자
  { id: 119, name: '정보 + 오른쪽 지도 상자', 묶음: '좌우 나눔', usage: 1, source: 'shots/1b7ed0e77ce0/p0_s07.jpg',
    조사: [{ kind: '푸터', cluster: 36, sd: 434, brands: 1 }],
    html: (c) => {
      const a = c.academy;
      const left = join(logo(c, 3), isBlank(a.주소) ? '' : `<p class="p6-addr">${esc(a.주소)}</p>`, phoneOf(c) ? `<p class="p6-hl">${ICON.tel(18)}상담예약</p><p class="p6-info p6-col"><span>${telA(phoneOf(c), 'p6-strong')}</span>${isBlank(a.운영시간) ? '' : `<span>${esc(a.운영시간)}</span>`}</p>` : '', snsTiles(c, 'p6-tiles p6-tiles-row', true), copy(c));
      const map = isBlank(a.주소) ? '' : `<div class="p6-mapcol"><p class="p6-h">${ICON.pin(20)}오시는 길</p><a class="p6-map" href="${esc(mapLink(a.주소))}" rel="noopener" aria-label="지도에서 보기: ${esc(a.주소)}"><span class="p6-pin" aria-hidden="true">${ICON.pin(30)}</span><span class="p6-maplabel">${esc(a.주소)}</span><span class="p6-mapgo">지도에서 보기 ↗</span></a></div>`;
      return ftWrap(c, 119, 'tone-white', `<div class="p6-halves${map ? '' : ' p6-one'}"><div class="p6-body">${left}</div>${map}</div>`);
    } },
  // 군집 42 (1곳): 회색 바탕, '대표전화' 굵은 줄 + 오른쪽 둥근 전화 단추, 아래 칸을 고르게 나눈 링크 줄, 이름 · 정보
  { id: 120, name: '대표전화 줄 + 고른 링크 칸', 묶음: '띠·막대', usage: 1, source: 'shots/03eaf3d5ef64/p0_s01.jpg',
    조사: [{ kind: '푸터', cluster: 42, sd: 2625, brands: 1 }],
    html: (c) => {
      const links = [...menuItems(c), ...policyItems(c)].slice(0, 6);
      const top = phoneOf(c) ? `<div class="p6-telbar"><p>${esc(nameOf(c) ? `${nameOf(c)} 대표전화` : '대표전화')} ${telA(phoneOf(c))}</p>${telA(phoneOf(c), 'p6-round', ICON.tel(20))}</div>` : '';
      return ftWrap(c, 120, 'tone-white', `${top}${links.length ? `<nav class="p6-even" aria-label="바닥 메뉴">${links.map((x) => linkA(x)).join('')}</nav>` : ''}${nameOf(c) ? `<p class="p6-h">${esc(nameOf(c))}</p>` : ''}${infoLine(c, ['주소', '운영시간'], 'p6-info p6-col')}${copy(c)}`, 'p6-grey');
    } },
  // 군집 45 (1곳): 대표색 띠에 흰 동그라미(전화 아이콘 + 번호)가 지점마다, 아래 지점 이름
  { id: 121, name: '지점별 전화 동그라미 줄', 묶음: '색 바탕', usage: 1, source: 'shots/4f441c5aab01/p0_s05.jpg',
    조사: [{ kind: '푸터', cluster: 45, sd: 4806, brands: 1 }],
    html: (c) => {
      const bs = branches(c).filter((b) => !isBlank(b.전화));
      const items = bs.map((b) => `<li><a href="${esc(telHref(b.전화))}"><span class="p6-circle">${ICON.tel(22)}<small>${esc(b.전화)}</small></span><b>${esc(isBlank(b.이름) ? '대표 전화' : b.이름)}</b></a></li>`);
      if (kakaoOf(c)) items.push(`<li><a href="${esc(safeUrl(kakaoOf(c)))}" rel="noopener"><span class="p6-circle">${ICON.chat(22)}<small>상담</small></span><b>카카오톡</b></a></li>`);
      return ftWrap(c, 121, 'tone-brand', `${items.length ? `<ul class="p6-circles">${items.join('')}</ul>` : logo(c)}${copy(c)}`);
    } },
  // 군집 49 (1곳): 어두운 바탕, 진한 윗줄(Family Site ↔ 점 구분 정책 링크), 왼쪽 이름 · 한 줄 소개 · 동그라미 SNS / 오른쪽 라벨 정보 2칸 · 배지
  { id: 122, name: '패밀리 윗줄 + 라벨 정보 2칸', 묶음: '어두운 바탕', usage: 1, source: 'shots/e7300e81f4c6/p0_s12.jpg',
    조사: [{ kind: '푸터', cluster: 49, sd: 5635, brands: 1 }],
    html: (c) => {
      const a = c.academy;
      const top = family(c) || policyItems(c).length ? `<div class="p6-darkbar"><div class="p6-row">${family(c, 'p6-family p6-family-box')}${policyRow(c, 'p6-links p6-dotsep')}</div></div>` : '';
      const left = join(nameOf(c) ? `<p class="p6-brand">${esc(nameOf(c))}</p>` : logo(c), isBlank(a.소개) ? '' : `<p class="p6-small">${esc(firstLine(a.소개))}</p>`, snsMarks(c, 'p6-dots p6-mini'));
      return ftWrap(c, 122, 'dark', `${top}<div class="p6-split p6-split-l">${box('p6-body', left)}<div class="p6-body">${infoRows(c, undefined, 'p6-rows p6-rows2')}${badges(c, 'p6-badges p6-badges-sm')}</div></div>${box('p6-bottom', copy(c))}`);
    } },
  // 군집 52 (1곳): 어두운 사진 바탕 가운데 큰 문구 + 둥근 상담 단추, 아래 작은 정보 줄
  { id: 123, name: '어두운 사진 + 가운데 상담 문구', 묶음: '색 바탕', usage: 1, source: 'shots/8cd0f9c1862b/p0_s09.jpg',
    조사: [{ kind: '푸터', cluster: 52, sd: 5974, brands: 1 }],
    html: (c) => {
      const ph = photos(c.academy.사진)[0];
      const hero = ctaText(c) ? `<div class="p6-photo">${ph ? img(ph, 'p6-bgimg') : ''}<div class="p6-photo-in"><p class="p6-big">${ctaText(c)}</p><a class="a-btn fill p6-btn p6-pillbtn" href="#consult">상담 신청하기</a></div></div>` : '';
      return ftWrap(c, 123, 'dark', `${hero}<div class="p6-bar">${logo(c)}${infoLine(c, ['주소', '전화'])}${copy(c)}</div>`);
    } },
  // 군집 58 (1곳): 어두운 바탕, 왼쪽 로고 + 흰 알약 SNS · 굵은 라벨 정보 / 오른쪽 위 링크 줄 · 아래 오른쪽 정렬 시간·저작권
  { id: 124, name: '굵은 라벨 정보 + 오른쪽 저작권', 묶음: '어두운 바탕', usage: 1, source: 'shots/89d814932b9d/p2_s01.jpg',
    조사: [{ kind: '푸터', cluster: 58, sd: 8669, brands: 1 }],
    html: (c) => {
      const a = c.academy;
      const right = join(linkRow([...menuItems(c), ...policyItems(c)], 'p6-links p6-bold'), isBlank(a.운영시간) ? '' : `<p class="p6-small"><b>상담 시간</b> ${esc(a.운영시간)}</p>`, copy(c));
      return ftWrap(c, 124, 'dark', `<div class="p6-split p6-split-even"><div class="p6-body"><div class="p6-logoline">${logo(c, 3)}${snsMarks(c, 'p6-dots p6-whitepill', true)}</div>${infoLine(c, ['상호', '주소', '전화'], 'p6-info p6-col p6-caps')}</div>${box('p6-right p6-right-col', right)}</div>`);
    } },
  // 군집 59 (1곳): 흰 바탕 3칸 격자 — 왼쪽 바로가기 상자 둘 + 상담&문의 전화 목록 / 가운데 공지 목록 + 카카오 상자 / 오른쪽 대표색 홍보 칸
  { id: 125, name: '바로가기 상자 + 공지 + 홍보 칸', 묶음: '여러 칸', usage: 1, source: 'shots/9d112c8f360a/p0_s04.jpg',
    조사: [{ kind: '푸터', cluster: 59, sd: 8674, brands: 1 }],
    html: (c) => {
      const a = c.academy;
      const quick = menuItems(c).slice(0, 2).map((x, i) => `<a class="p6-quick" href="${href(x.링크)}"><span><b>${esc(x.글자)}</b><small>${i ? '궁금한 점을 알아보세요' : '바로 보러 가기'}</small></span><i class="p6-shape p6-s${i}" aria-hidden="true"></i></a>`).join('');
      const bs = branches(c).filter((b) => !isBlank(b.전화));
      const desk = bs.length ? `<div class="p6-desk2"><p class="p6-h">${ICON.tel(20)}상담 &amp; 문의</p><ul>${bs.map((b) => `<li><span>${esc(b.이름 || '대표')}</span>${telA(b.전화)}</li>`).join('')}</ul>${isBlank(a.운영시간) ? '' : `<p class="p6-hours">${esc(a.운영시간)}</p>`}</div>` : '';
      const ns = notices(c, 6);
      const mid = join(ns.length ? `<div class="p6-cell"><p class="p6-h p6-brandh">공지사항</p><ul class="p6-bul">${ns.map((n) => `<li>${esc(n.제목)}</li>`).join('')}</ul></div>` : '', kakaoOf(c) ? `<a class="p6-cell p6-kbox" href="${esc(safeUrl(kakaoOf(c)))}" rel="noopener"><b>카카오톡 채널</b><span>궁금한 점을 언제든 편하게 물어보세요</span></a>` : '');
      const promo = ctaText(c) ? `<div class="p6-promo"><p>${ctaText(c)}</p><a class="p6-more" href="#consult">자세히 보기 ${ICON.go(16)}</a></div>` : '';
      const cols = [join(quick, desk), mid, promo].filter(Boolean);
      return ftWrap(c, 125, 'tone-white', `${cols.length ? `<div class="p6-portal" style="--p6-n:${cols.length}">${cols.map((x) => `<div class="p6-pcol">${x}</div>`).join('')}</div>` : ''}<div class="p6-foot">${logo(c)}${infoLine(c, ['주소', '전화'])}${copy(c)}</div>`);
    } },
];

const FOOTER_CSS = `/* 푸터 101~125 (T-127) */
.sec-footer.p6 { padding: clamp(40px, 5vw, 64px) 20px clamp(28px, 3vw, 40px); color: var(--muted); font-size: .9rem; line-height: 1.7; }
.sec-footer.p6 a, .sec-footer.p6 .a-logo { color: var(--text); }
.sec-footer.p6 .ft-in { display: block; text-align: left; }
.sec-footer.p6 :is(p, ul, dl, dd) { margin: 0; }
.sec-footer.p6 .a-logo img { max-height: 44px; width: auto; }
.sec-footer.p6.tone-white { border-top: 1px solid var(--line); }
body .sec-footer.p6.p6-grey.sec { background-color: color-mix(in srgb, var(--text) 5%, #ffffff); }
body .sec-footer.p6.p6-black.sec { background-color: color-mix(in srgb, var(--dark-bg) 60%, #000000); }
.sec-footer.p6 .p6-row { max-width: var(--width); margin: 0 auto; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 24px; }
.sec-footer.p6 .p6-body { min-width: 0; display: grid; gap: 12px; align-content: start; }
.sec-footer.p6 .p6-split { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 24px clamp(24px, 4vw, 64px); align-items: start; }
.sec-footer.p6 .p6-split-end { align-items: end; }
.sec-footer.p6 .p6-split-l { grid-template-columns: minmax(0, 4fr) minmax(0, 7fr); }
.sec-footer.p6 .p6-split-even { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.sec-footer.p6 .p6-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px 32px; }
.sec-footer.p6 .p6-right { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 12px 24px; }
.sec-footer.p6 .p6-right-col { flex-direction: column; align-items: flex-end; text-align: right; }
.sec-footer.p6 .p6-mid { display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto; gap: 20px clamp(20px, 3vw, 48px); align-items: start; }
.sec-footer.p6 .p6-foot { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px 24px; margin-top: clamp(24px, 3vw, 36px); padding-top: 16px; border-top: 1px solid var(--line); }
.sec-footer.p6 .p6-bottom { margin: clamp(28px, 4vw, 44px) -20px calc(-1 * clamp(28px, 3vw, 40px)); padding: 14px 20px; text-align: center; background: color-mix(in srgb, var(--bg) 70%, #000000); }
.sec-footer.p6 .p6-h { font-family: var(--font-head); font-size: 1.02rem; font-weight: 700; color: var(--text); margin-bottom: 10px; display: flex; align-items: center; gap: 6px; }
.sec-footer.p6 .p6-eh { font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); color: var(--text); margin-bottom: 14px; text-decoration: underline; text-underline-offset: 6px; }
.sec-footer.p6 .p6-small { font-size: .84rem; }
.sec-footer.p6 .p6-info { display: flex; flex-wrap: wrap; gap: 2px 18px; }
.sec-footer.p6 .p6-info.p6-col { flex-direction: column; gap: 2px; }
.sec-footer.p6 .p6-info span { overflow-wrap: anywhere; min-width: 0; }
.sec-footer.p6 .p6-info b { font-weight: 600; color: var(--text); }
.sec-footer.p6 .p6-info a, .sec-footer.p6 .p6-rows a { text-decoration: none; }
.sec-footer.p6 .p6-copy { display: block; font-size: .78rem; }
.sec-footer.p6 .p6-links { display: flex; flex-wrap: wrap; gap: 2px 20px; }
.sec-footer.p6 .p6-links a { min-height: 32px; display: inline-flex; align-items: center; text-decoration: none; font-size: .88rem; }
.sec-footer.p6 .p6-links a:hover { text-decoration: underline; text-underline-offset: 3px; }
.sec-footer.p6 .p6-links a.on { font-weight: 700; }
.sec-footer.p6 .p6-links.p6-col { flex-direction: column; gap: 0; }
.sec-footer.p6 .p6-links.p6-bold a { font-weight: 600; }
.sec-footer.p6 .p6-links.p6-accent a { color: var(--accent-text, var(--brand-text)); }
.sec-footer.p6 .p6-links.p6-sep a + a::before, .sec-footer.p6 .p6-links.p6-dotsep a + a::before { content: ''; display: inline-block; width: 1px; height: 10px; margin-right: 20px; margin-left: -20px; background: var(--line); }
.sec-footer.p6 .p6-links.p6-dotsep a + a::before { width: 3px; height: 3px; border-radius: 50%; background: var(--muted); margin-right: 8px; margin-left: -12px; }
.sec-footer.p6 .p6-links.p6-dotsep { gap: 2px 20px; }
.sec-footer.p6 .p6-dots { display: flex; flex-wrap: wrap; gap: 8px; }
.sec-footer.p6 .p6-dots a { width: 40px; height: 40px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: color-mix(in srgb, var(--text) 10%, transparent); color: var(--text); font-weight: 700; text-decoration: none; font-size: .9rem; }
.sec-footer.p6 .p6-dots.p6-sq a { border-radius: 6px; background: transparent; border: 1.5px solid var(--text); }
.sec-footer.p6 .p6-dots.p6-mini a { width: 32px; height: 32px; font-size: .78rem; }
.sec-footer.p6 .p6-dots.p6-ring a { width: 48px; height: 48px; background: var(--surface); border: 1px solid var(--line); }
.sec-footer.p6 .p6-dots.p6-color a { border-radius: 10px; border: 0; background: var(--brand); color: var(--brand-contrast); }
.sec-footer.p6 .p6-dots.p6-whitepill { gap: 0; padding: 4px 10px; border-radius: 99px; background: #ffffff; }
.sec-footer.p6 .p6-dots.p6-whitepill a { background: transparent; color: #1a1a1a; width: 34px; height: 34px; }
.sec-footer.p6 .p6-tiles { display: flex; flex-wrap: wrap; gap: 10px; }
.sec-footer.p6 .p6-tiles a { display: inline-flex; flex-direction: column; align-items: center; gap: 4px; min-width: 64px; padding: 10px 8px; border-radius: 14px; background: var(--surface); color: var(--text); text-decoration: none; }
.sec-footer.p6 .p6-tiles .p6-ic { width: 30px; height: 30px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: var(--brand); color: var(--brand-contrast); font-weight: 700; font-size: .85rem; }
.sec-footer.p6 .p6-tiles small { font-size: .72rem; line-height: 1.2; }
.sec-footer.p6 .p6-tiles-col { flex-direction: column; }
.sec-footer.p6 .p6-tiles-brand a { background: transparent; padding: 0; }
.sec-footer.p6 .p6-tiles-brand .p6-ic { width: 52px; height: 52px; border-radius: 14px; font-size: 1.1rem; }
.sec-footer.p6 .p6-tiles-brand small { color: var(--brand-text); }
.sec-footer.p6.dark .p6-tiles-brand small { color: var(--muted); }
.sec-footer.p6 .p6-tiles-row a { flex-direction: row; min-width: 0; padding: 6px 12px; border: 1px solid var(--line); border-radius: 8px; }
.sec-footer.p6 .p6-tiles-row .p6-ic { width: 24px; height: 24px; font-size: .72rem; }
.sec-footer.p6 .p6-tiles-row small { font-size: .82rem; font-weight: 600; }
.sec-footer.p6 .p6-family { position: relative; font-size: .82rem; }
.sec-footer.p6 .p6-family summary { list-style: none; cursor: pointer; min-height: 40px; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 14px; border: 1px solid var(--line); border-radius: 6px; color: var(--text); font-weight: 600; letter-spacing: .04em; }
.sec-footer.p6 .p6-family summary::-webkit-details-marker { display: none; }
.sec-footer.p6 .p6-family[open] svg { transform: rotate(180deg); }
.sec-footer.p6 .p6-family ul { list-style: none; padding: 6px 0; position: absolute; z-index: 5; left: 0; right: 0; bottom: calc(100% + 4px); min-width: 180px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); }
.sec-footer.p6 .p6-family li a { display: block; padding: 6px 14px; text-decoration: none; color: var(--text); }
.sec-footer.p6 .p6-family-box summary { min-width: 200px; background: color-mix(in srgb, var(--text) 6%, transparent); }
.sec-footer.p6 .p6-family-dark summary { min-height: 44px; border: 0; border-radius: 0; background: color-mix(in srgb, var(--text) 75%, transparent); color: var(--bg); min-width: 160px; }
.sec-footer.p6 .p6-badges { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: 16px; justify-content: flex-end; }
.sec-footer.p6 .p6-badges li { width: 88px; display: grid; justify-items: center; gap: 6px; text-align: center; font-size: .74rem; line-height: 1.35; color: var(--text); }
.sec-footer.p6 .p6-medal { width: 52px; height: 52px; border-radius: 50%; background: radial-gradient(circle at 50% 50%, transparent 0 15px, color-mix(in srgb, var(--accent, var(--brand)) 55%, transparent) 16px 18px, transparent 19px), color-mix(in srgb, var(--accent, var(--brand)) 30%, var(--surface)); border: 2px solid color-mix(in srgb, var(--accent, var(--brand)) 60%, transparent); }
.sec-footer.p6 .p6-badges-sm { justify-content: flex-start; margin-top: 8px; }
.sec-footer.p6 .p6-badges-sm li { width: auto; grid-auto-flow: column; align-items: center; font-size: .72rem; }
.sec-footer.p6 .p6-badges-sm .p6-medal { width: 28px; height: 28px; background: color-mix(in srgb, var(--accent, var(--brand)) 30%, var(--surface)); }
.sec-footer.p6 .p6-bigtel { font-family: var(--font-head); font-size: clamp(26px, 2.8vw, 36px); font-weight: 800; letter-spacing: -0.02em; line-height: 1.2; text-decoration: none; font-variant-numeric: tabular-nums; color: var(--text); }
.sec-footer.p6 .a-btn.p6-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 48px; }
.sec-footer.p6 a.a-btn.fill { color: var(--brand-contrast); }
.sec-footer.p6 .p6-chip, .sec-footer.p6 .p6-kakao { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 14px; border: 1px solid var(--line); border-radius: 8px; font-weight: 600; text-decoration: none; width: fit-content; }
.sec-footer.p6 .p6-bname { font-family: var(--font-head); font-size: 1.05rem; font-weight: 700; color: var(--brand-text); margin-bottom: 6px; }
.sec-footer.p6.dark .p6-bname { color: var(--accent-text, var(--brand-text)); }
.sec-footer.p6 .p6-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px clamp(24px, 4vw, 56px); }
.sec-footer.p6 .p6-cols { display: grid; grid-template-columns: repeat(var(--p6-n, 4), minmax(0, 1fr)); gap: 32px clamp(24px, 3vw, 48px); align-items: start; }
.sec-footer.p6 .p6-thumbs { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; max-width: 220px; }
.sec-footer.p6 .p6-thumbs img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; display: block; border-radius: 4px; }
.sec-footer.p6 .p6-thumbs3 img { aspect-ratio: 1; }
.sec-footer.p6 .p6-stack { display: grid; gap: 8px; }
.sec-footer.p6 .p6-stack dt { font-weight: 700; color: var(--text); font-size: .84rem; }
.sec-footer.p6 .p6-news { list-style: none; padding: 0; display: grid; }
.sec-footer.p6 .p6-news li { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; border-bottom: 1px solid var(--line); font-size: .84rem; color: var(--text); }
.sec-footer.p6 .p6-news li span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-footer.p6 .p6-news time { flex: none; color: var(--muted); font-variant-numeric: tabular-nums; }
.sec-footer.p6 .p6-rows { display: grid; gap: 6px; }
.sec-footer.p6 .p6-rows > div { display: flex; gap: 14px; }
.sec-footer.p6 .p6-rows dt { flex: none; min-width: 5em; font-weight: 600; color: var(--text); }
.sec-footer.p6 .p6-rows dd { min-width: 0; overflow-wrap: anywhere; }
.sec-footer.p6 .p6-rows2 { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 32px; }
/* 101 */
.sec-footer.v101 .p6-body { gap: 16px; }
/* 102 */
.sec-footer.v102 { padding-top: 0; }
.sec-footer.v102 .p6-partners { list-style: none; padding: 0; margin: 0 -20px clamp(28px, 3vw, 40px); display: flex; flex-wrap: wrap; justify-content: center; gap: 1px; background: color-mix(in srgb, var(--text) 12%, transparent); }
.sec-footer.v102 .p6-partners li { flex: 1 1 140px; max-width: 220px; min-height: 52px; display: flex; align-items: center; justify-content: center; padding: 6px 12px; background: color-mix(in srgb, #ffffff 85%, var(--dark-bg, #000000)); color: #6b6f76; font-weight: 700; letter-spacing: -0.01em; text-align: center; font-size: .86rem; }
.sec-footer.p6 .p6-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 32px; margin-bottom: 14px; }
.sec-footer.p6 .p6-bar .p6-links { flex: 1 1 auto; justify-content: center; }
.sec-footer.p6 .p6-end { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
/* 103 */
.sec-footer.v103 { padding-top: 0; }
.sec-footer.v103 .p6-topbar { margin: 0 -20px clamp(28px, 3vw, 40px); padding: 0 20px; background: color-mix(in srgb, var(--text) 78%, #ffffff); }
.sec-footer.v103 .p6-topbar .p6-links a { color: #ffffff; }
.sec-footer.v103 .p6-topbar .p6-family-dark summary { color: #ffffff; background: color-mix(in srgb, var(--text) 80%, #000000); }
.sec-footer.v103 .p6-callbox { display: grid; gap: 4px; justify-items: center; text-align: center; padding: 14px 18px; border-radius: var(--radius); background: var(--brand-soft); color: var(--text); font-size: .8rem; }
.sec-footer.v103 .p6-callbox .p6-bigtel { font-size: clamp(22px, 2vw, 28px); }
.sec-footer.v103 .p6-kakao { margin-top: 6px; background: var(--brand); color: var(--brand-contrast); border: 0; }
/* 104 */
.sec-footer.v104 .p6-head { margin-bottom: clamp(24px, 3vw, 40px); }
.sec-footer.v104 .p6-right { flex-direction: column; align-items: flex-end; }
.sec-footer.v104 .p6-info { gap: 6px 32px; font-size: .95rem; }
.sec-footer.v104 .p6-info b { color: var(--muted); font-weight: 500; margin-right: 6px; }
.sec-footer.v104 .p6-info span { color: var(--text); }
/* 105 */
.sec-footer.v105 .p6-aside { width: min(300px, 100%); display: grid; gap: 8px; padding-left: clamp(20px, 3vw, 40px); border-left: 1px solid var(--line); font-size: .84rem; }
.sec-footer.v105 .p6-tel { font-weight: 700; font-size: 1.15rem; text-decoration: none; }
/* 106 */
.sec-footer.v106 .p6-badges { max-width: 620px; }
/* 107 */
.sec-footer.p6 .p6-head-l { justify-content: flex-start; margin-bottom: clamp(24px, 3vw, 40px); }
.sec-footer.v107 .p6-ghosts { display: flex; gap: 8px; }
.sec-footer.v107 .p6-ghost { min-height: 32px; display: inline-flex; align-items: center; padding: 0 12px; border: 1px solid var(--line); font-size: .82rem; text-decoration: none; }
.sec-footer.v107 .p6-branches { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 24px clamp(24px, 4vw, 56px); margin-bottom: 24px; font-size: .84rem; }
/* 108 */
.sec-footer.v108 .p6-icons { list-style: none; padding: 0; display: grid; gap: 8px; }
.sec-footer.v108 .p6-icons li { display: flex; gap: 8px; align-items: flex-start; }
.sec-footer.v108 .p6-icons svg { flex: none; margin-top: 4px; color: var(--text); }
.sec-footer.v108 .p6-links.p6-col { margin-top: 8px; }
.sec-footer.p6 .p6-pill { margin-top: clamp(28px, 4vw, 44px); padding: 14px 20px; border-radius: var(--radius); background: color-mix(in srgb, var(--text) 6%, transparent); text-align: center; }
/* 109 */
.sec-footer.v109 .p6-links { margin: 16px 0 20px; }
.sec-footer.v109 .p6-two { font-size: .82rem; }
/* 110 */
.sec-footer.p6 .p6-line { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px 24px; padding-bottom: 16px; margin-bottom: clamp(24px, 3vw, 36px); border-bottom: 1px solid var(--line); }
.sec-footer.p6 .p6-family-box ul { top: calc(100% + 4px); bottom: auto; }
.sec-footer.p6 .p6-hi { color: var(--accent-text, var(--brand-text)); font-weight: 600; }
.sec-footer.p6 .p6-hi a { color: inherit; }
.sec-footer.v110 .p6-mid, .sec-footer.v113 .p6-mid { grid-template-columns: auto minmax(0, 1fr) auto; }
/* 111 */
.sec-footer.v111 .p6-cols .p6-small { margin-top: 14px; }
/* 112 */
.sec-footer.v112 .p6-head { padding-bottom: clamp(24px, 3vw, 36px); margin-bottom: clamp(20px, 3vw, 32px); border-bottom: 1px solid var(--line); }
.sec-footer.v112 .p6-head .a-logo { font-size: 1.5em; }
.sec-footer.v112 .p6-blist { display: grid; gap: 10px; margin-bottom: 16px; font-size: .84rem; }
/* 113 */
.sec-footer.v113 { padding-top: 0; }
.sec-footer.p6 .p6-plusbar { margin: 0 -20px clamp(28px, 3vw, 44px); padding: 0 20px; border-bottom: 1px solid var(--line); background: color-mix(in srgb, var(--text) 4%, #ffffff); }
.sec-footer.p6 .p6-plusbar .p6-row { justify-content: flex-start; gap: 0; }
.sec-footer.p6 .p6-plusbar a { flex: 0 1 160px; min-height: 52px; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 16px; border-left: 1px solid var(--line); text-decoration: none; font-size: .88rem; }
.sec-footer.p6 .p6-plusbar a:last-child { border-right: 1px solid var(--line); }
.sec-footer.v113 .p6-logo { opacity: .7; }
.sec-footer.v113 .p6-policy a:first-child { color: var(--brand-text); font-weight: 700; }
/* 114 */
.sec-footer.p6 .p6-withlogo { grid-template-columns: auto minmax(0, 1fr); gap: 12px 24px; }
.sec-footer.p6 .p6-withlogo > div { display: grid; gap: 12px; }
.sec-footer.v114 .p6-bblock .p6-bname { color: var(--text); font-size: .95rem; margin-bottom: 2px; }
.sec-footer.v114 .p6-bblock .p6-info { font-size: .82rem; }
.sec-footer.v114 .p6-tels { display: grid; justify-items: end; text-align: right; gap: 0; color: var(--text); }
.sec-footer.v114 .p6-tels p { font-size: 1.05rem; font-weight: 600; }
/* 115 */
.sec-footer.v115 .p6-desk { display: grid; gap: 14px; align-content: start; }
.sec-footer.v115 .p6-center { font-family: var(--font-head); font-size: clamp(20px, 2vw, 26px); font-weight: 800; color: var(--text); }
.sec-footer.v115 .p6-center a { text-decoration: none; }
/* 116 */
.sec-footer.v116 { padding-top: 0; }
.sec-footer.p6 .p6-darkbar { margin: 0 -20px; padding: 8px 20px; background: color-mix(in srgb, var(--text) 85%, #000000); }
.sec-footer.p6 .p6-darkbar .p6-links { max-width: var(--width); margin: 0 auto; }
.sec-footer.p6 .p6-darkbar .p6-links a { color: #ffffff; font-weight: 600; font-size: .95rem; }
.sec-footer.v116 .p6-table > div { display: grid; grid-template-columns: minmax(100px, 200px) minmax(0, 1fr); gap: 16px; padding: 22px 0; border-bottom: 1px solid var(--line); }
.sec-footer.v116 .p6-table dt { font-family: var(--font-head); font-weight: 700; font-size: 1.1rem; color: var(--text); }
.sec-footer.v116 .p6-table dd { display: grid; gap: 6px; justify-items: start; min-width: 0; }
.sec-footer.p6 .p6-notice { display: flex; justify-content: space-between; align-items: center; gap: 12px; width: 100%; text-decoration: none; font-weight: 600; }
.sec-footer.p6 .p6-notice span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sec-footer.p6 .p6-greybox { margin: 0 -20px calc(-1 * clamp(28px, 3vw, 40px)); padding: 28px 20px; background: color-mix(in srgb, var(--text) 5%, #ffffff); display: grid; gap: 10px; }
/* 117 */
.sec-footer.v117 { padding-top: 0; }
.sec-footer.v117 .p6-formband { margin: 0 -20px clamp(28px, 3vw, 40px); padding: clamp(32px, 4vw, 56px) 20px; background: var(--brand-soft); }
.sec-footer.v117 .p6-form { max-width: 560px; margin: 0 auto; display: grid; gap: 12px; }
.sec-footer.v117 .p6-form .p6-h { font-size: 1.3rem; margin: 0; }
.sec-footer.v117 .p6-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.sec-footer.v117 .p6-fields label span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
.sec-footer.v117 .p6-fields input { width: 100%; box-sizing: border-box; min-height: 48px; padding: 0 16px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); color: var(--text); font: inherit; }
.sec-footer.v117 .p6-agree { display: flex; align-items: center; gap: 8px; font-size: .84rem; color: var(--text); }
.sec-footer.v117 .p6-agree input { width: 20px; height: 20px; }
.sec-footer.v117 .p6-submit { min-height: 54px; border-radius: 999px; font-size: 1.02rem; }
.sec-footer.p6 .p6-divided > div + div { padding-left: clamp(20px, 3vw, 40px); border-left: 1px solid var(--line); }
.sec-footer.v117 .p6-bname { color: var(--text); font-size: .98rem; }
/* 118 */
.sec-footer.p6 .p6-head-top { align-items: flex-start; }
.sec-footer.v118 .p6-lists { display: flex; flex-wrap: wrap; gap: 24px clamp(32px, 5vw, 80px); }
.sec-footer.v118 .p6-lists .p6-h { font-size: .9rem; }
.sec-footer.p6 .p6-pills { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; }
.sec-footer.p6 .p6-pills a { min-height: 36px; display: inline-flex; align-items: center; padding: 0 14px; border-radius: 8px; background: var(--text); color: var(--bg); font-size: .82rem; font-weight: 600; text-decoration: none; }
.sec-footer.p6 .p6-under { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 16px; margin-top: clamp(24px, 3vw, 40px); padding-top: clamp(20px, 3vw, 32px); border-top: 1px solid var(--line); }
/* 119 */
.sec-footer.p6 .p6-halves { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 32px clamp(32px, 5vw, 80px); align-items: start; }
.sec-footer.p6 .p6-halves.p6-one { grid-template-columns: minmax(0, 1fr); }
.sec-footer.v119 .p6-addr { color: var(--text); font-weight: 600; }
.sec-footer.v119 .p6-hl { display: flex; align-items: center; gap: 6px; color: var(--brand-text); font-weight: 700; }
.sec-footer.v119 .p6-strong { font-weight: 700; font-size: 1.05rem; }
.sec-footer.p6 .p6-map { position: relative; display: block; min-height: 220px; border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; text-decoration: none; background-color: color-mix(in srgb, var(--brand) 6%, #f6f4ef); background-image: linear-gradient(90deg, transparent 47%, #ffffff 47% 53%, transparent 53%), linear-gradient(0deg, transparent 45%, #ffffff 45% 51%, transparent 51%), linear-gradient(32deg, transparent 70%, color-mix(in srgb, var(--brand) 18%, #ffffff) 70% 73%, transparent 73%), repeating-linear-gradient(0deg, transparent 0 38px, rgba(0,0,0,.05) 38px 40px), repeating-linear-gradient(90deg, transparent 0 54px, rgba(0,0,0,.05) 54px 56px); }
.sec-footer.p6 .p6-pin { position: absolute; left: 50%; top: 42%; transform: translate(-50%, -100%); color: var(--brand); }
.sec-footer.p6 .p6-maplabel { position: absolute; left: 12px; top: 12px; max-width: calc(100% - 24px); padding: 6px 10px; border: 1px solid var(--line); background: #ffffff; color: #222222; font-size: .78rem; font-weight: 600; }
.sec-footer.p6 .p6-mapgo { position: absolute; right: 12px; bottom: 12px; padding: 6px 12px; border-radius: 99px; background: var(--brand); color: var(--brand-contrast); font-size: .78rem; font-weight: 700; }
/* 120 */
.sec-footer.v120 .p6-telbar { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding-bottom: 20px; border-bottom: 1px solid var(--line); }
.sec-footer.v120 .p6-telbar p { font-family: var(--font-head); font-weight: 700; font-size: clamp(16px, 1.5vw, 19px); color: var(--text); }
.sec-footer.v120 .p6-telbar p a { text-decoration: none; }
.sec-footer.p6 .p6-round { flex: none; width: 44px; height: 44px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: var(--surface); border: 1px solid var(--line); }
.sec-footer.p6 .p6-even { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); margin: 8px 0 20px; border-bottom: 1px solid var(--line); }
.sec-footer.p6 .p6-even a { min-height: 48px; display: flex; align-items: center; justify-content: center; text-decoration: none; font-size: .88rem; }
.sec-footer.p6 .p6-even a + a { border-left: 1px solid var(--line); }
/* 121 */
.sec-footer.v121 .p6-circles { list-style: none; padding: 0; display: flex; flex-wrap: wrap; justify-content: center; gap: 20px clamp(20px, 4vw, 64px); margin-bottom: 20px; }
.sec-footer.v121 .p6-circles a { display: grid; justify-items: center; gap: 10px; text-decoration: none; }
.sec-footer.p6 .p6-circle { width: 76px; height: 76px; border-radius: 50%; display: grid; place-content: center; justify-items: center; gap: 2px; background: #ffffff; color: #333333; }
.sec-footer.p6 .p6-circle small { font-size: .6rem; line-height: 1.1; letter-spacing: -0.02em; max-width: 68px; overflow-wrap: anywhere; text-align: center; }
.sec-footer.v121 .p6-circles b { font-weight: 600; color: var(--text); }
.sec-footer.v121 .p6-copy { text-align: center; }
/* 122 */
.sec-footer.v122 { padding-top: 0; }
.sec-footer.v122 .p6-darkbar { background: color-mix(in srgb, var(--bg) 70%, #000000); margin-bottom: clamp(28px, 3vw, 40px); }
.sec-footer.v122 .p6-darkbar .p6-links a { font-size: .82rem; color: var(--text); }
.sec-footer.p6 .p6-brand { font-family: var(--font-head); font-size: 1.35rem; font-weight: 800; color: var(--text); }
/* 123 */
.sec-footer.v123 { padding-top: 0; }
.sec-footer.p6 .p6-photo { position: relative; margin: 0 -20px clamp(24px, 3vw, 36px); min-height: clamp(280px, 30vw, 400px); display: grid; place-items: center; overflow: hidden; background: color-mix(in srgb, var(--dark-bg, #111111) 80%, #000000); }
.sec-footer.p6 .p6-bgimg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: .28; filter: grayscale(.4); }
.sec-footer.p6 .p6-photo-in { position: relative; padding: 32px 20px; display: grid; justify-items: center; gap: 24px; text-align: center; }
.sec-footer.p6 .p6-big { font-family: var(--font-head); font-size: clamp(24px, 3.2vw, 40px); font-weight: 800; letter-spacing: -0.03em; line-height: 1.35; color: #ffffff; max-width: 18em; }
.sec-footer.p6 .p6-pillbtn { border-radius: 999px; padding: 0 28px; }
.sec-footer.v123 .p6-bar { margin-bottom: 0; }
.sec-footer.v123 .p6-bar .p6-info { flex: 1 1 auto; }
/* 124 */
.sec-footer.p6 .p6-logoline { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; margin-bottom: 8px; }
.sec-footer.p6 .p6-caps b { font-weight: 800; letter-spacing: .02em; }
.sec-footer.v124 .p6-right-col { gap: 10px; }
.sec-footer.v124 .p6-links { justify-content: flex-end; }
/* 125 */
.sec-footer.p6 .p6-portal { display: grid; grid-template-columns: repeat(var(--p6-n, 3), minmax(0, 1fr)); border: 1px solid var(--line); }
.sec-footer.p6 .p6-pcol { display: grid; align-content: start; min-width: 0; }
.sec-footer.p6 .p6-pcol + .p6-pcol { border-left: 1px solid var(--line); }
.sec-footer.p6 .p6-quick { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 20px; border-bottom: 1px solid var(--line); text-decoration: none; }
.sec-footer.p6 .p6-quick span { display: grid; gap: 2px; }
.sec-footer.p6 .p6-quick b { font-family: var(--font-head); font-size: 1.15rem; color: var(--brand-text); }
.sec-footer.p6 .p6-quick small { color: var(--muted); }
.sec-footer.p6 .p6-shape { flex: none; width: 56px; height: 56px; border-radius: 50%; background: var(--brand-soft); }
.sec-footer.p6 .p6-shape.p6-s1 { border-radius: 16px; background: color-mix(in srgb, var(--accent, var(--brand)) 25%, #ffffff); }
.sec-footer.p6 .p6-desk2 { padding: 20px; }
.sec-footer.p6 .p6-desk2 ul { list-style: none; padding: 0; display: grid; gap: 4px; font-size: .84rem; }
.sec-footer.p6 .p6-desk2 li { display: flex; justify-content: space-between; gap: 12px; }
.sec-footer.p6 .p6-desk2 li a { text-decoration: none; font-variant-numeric: tabular-nums; }
.sec-footer.p6 .p6-hours { margin-top: 12px; padding: 6px 12px; border-radius: 6px; background: color-mix(in srgb, var(--text) 8%, transparent); font-size: .8rem; color: var(--text); }
.sec-footer.p6 .p6-cell { padding: 20px; }
.sec-footer.p6 .p6-cell + .p6-cell { border-top: 1px solid var(--line); }
.sec-footer.p6 .p6-brandh { color: var(--brand-text); }
.sec-footer.p6 .p6-bul { list-style: none; padding: 0; display: grid; gap: 6px; font-size: .86rem; }
.sec-footer.p6 .p6-bul li { position: relative; padding-left: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sec-footer.p6 .p6-bul li::before { content: ''; position: absolute; left: 0; top: .7em; width: 4px; height: 4px; border-radius: 50%; background: var(--muted); }
.sec-footer.p6 .p6-kbox { display: grid; gap: 4px; text-decoration: none; background: var(--brand-soft); }
.sec-footer.p6 .p6-kbox b { color: var(--brand-text); font-size: 1.05rem; }
.sec-footer.p6 .p6-promo { height: 100%; box-sizing: border-box; display: grid; align-content: center; justify-items: center; gap: 18px; padding: 32px 24px; text-align: center; background: var(--brand); color: var(--brand-contrast); }
.sec-footer.p6 .p6-promo p { font-family: var(--font-head); font-size: clamp(20px, 2vw, 26px); font-weight: 800; line-height: 1.35; }
.sec-footer.p6 .p6-promo .p6-more { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 16px; border: 1px solid currentColor; color: inherit; text-decoration: none; font-weight: 600; }
.sec-footer.p6 .p6-pcol:has(> .p6-promo) { align-content: stretch; }
.sec-footer.v125 .p6-foot { margin-top: 24px; }
@media (max-width: 900px) {
  .sec-footer.p6 .p6-cols { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-footer.p6 .p6-mid { grid-template-columns: auto minmax(0, 1fr); }
  .sec-footer.p6 .p6-mid > :nth-child(n + 3) { grid-column: 1 / -1; }
  .sec-footer.p6 .p6-portal { grid-template-columns: minmax(0, 1fr); }
  .sec-footer.p6 .p6-pcol + .p6-pcol { border-left: 0; border-top: 1px solid var(--line); }
}
@media (max-width: 720px) {
  .sec-footer.p6 :is(.p6-split, .p6-split-l, .p6-split-even, .p6-halves, .p6-two, .p6-mid, .p6-withlogo, .p6-rows2, .v117 .p6-fields) { grid-template-columns: minmax(0, 1fr); }
  .sec-footer.p6 .p6-mid > * { grid-column: auto; }
  .sec-footer.p6 .p6-cols { grid-template-columns: minmax(0, 1fr); }
  .sec-footer.p6 .p6-right, .sec-footer.p6 .p6-right-col { align-items: flex-start; justify-content: flex-start; text-align: left; }
  .sec-footer.p6 .p6-pills, .sec-footer.p6 .p6-badges, .sec-footer.v124 .p6-links { justify-content: flex-start; }
  .sec-footer.p6 .p6-divided > div + div { padding-left: 0; border-left: 0; padding-top: 16px; border-top: 1px solid var(--line); }
  .sec-footer.p6 .p6-tiles-col { flex-direction: row; }
  .sec-footer.v105 .p6-aside { padding-left: 0; border-left: 0; padding-top: 20px; border-top: 1px solid var(--line); width: 100%; }
  .sec-footer.v114 .p6-tels { justify-items: start; text-align: left; }
  .sec-footer.v116 .p6-table > div { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .sec-footer.p6 .p6-plusbar .p6-row { flex-wrap: nowrap; overflow-x: auto; }
  .sec-footer.p6 .p6-plusbar a { flex: 0 0 auto; }
  .sec-footer.p6 .p6-even { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-footer.p6 .p6-even a:nth-child(odd) { border-left: 0; }
  .sec-footer.p6 .p6-family-box summary { min-width: 0; }
  .sec-footer.v121 .p6-circles { gap: 16px; }
  .sec-footer.p6 .p6-circle { width: 64px; height: 64px; }
}`;

// ───────── 새 블록: 제휴로고띠 1~3 ─────────
// 로고 자리는 회색 글자 상자·도형. 사용자가 항목.그림 에 자기 로고를 넣으면 그 그림을 쓴다.
const partnerItems = (p) => list(p.항목).map((x) => (typeof x === 'string' ? { 이름: x } : x ?? {})).filter((x) => !isBlank(x.이름)).slice(0, 12);
const SHAPES = ['circle', 'diamond', 'flag', 'shield', 'square', 'hex'];
/** 로고 자리: 그림이 있으면 그림, 없으면 회색 도형 + 이름 글자 */
const mark = (x, i, cls = 'pl-mark') => (isBlank(x.그림)
  ? `<span class="${cls} pl-${SHAPES[i % SHAPES.length]}" aria-hidden="true"><i></i><b>${esc(str(x.이름).replace(/\s+/g, '').slice(0, 4))}</b></span>`
  : `<span class="${cls} pl-img">${img({ 그림: x.그림, 설명: `${x.이름} 로고` })}</span>`);
const wrapLink = (x, inner, cls) => (isBlank(x.링크) ? `<div class="${cls}">${inner}</div>` : `<a class="${cls}" href="${href(x.링크)}"${ext(x.링크)}>${inner}</a>`);
const plHead = (p, cls = 'pl-head') => {
  const h = join(isBlank(p.라벨) ? '' : `<p class="pl-label">${esc(p.라벨)}</p>`, isBlank(p.제목) ? '' : `<h2 class="pl-title">${esc(p.제목).replace(/\r?\n/g, '<br>')}</h2>`, isBlank(p.글) ? '' : `<p class="pl-text">${esc(p.글)}</p>`);
  return h ? `<div class="${cls}">${h}</div>` : '';
};

const PL_SAMPLE = [
  { 이름: '가나고등학교', 글: '방과후 수학 심화반 운영' },
  { 이름: '다라중학교', 글: '진로 탐색 특강 3년째 진행' },
  { 이름: '마바도서관', 글: '독서 토론 교실 협력' },
  { 이름: '사아교육센터', 글: '학습 상담 프로그램 공동 운영' },
  { 이름: '자차과학관', 글: '체험 실험 수업' },
  { 이름: '카타출판사', 글: '교재 공동 개발' },
];
const 제휴로고띠 = {
  type: '제휴로고띠', kind: 'section', slug: 'partners', label: '로고·제휴 띠',
  easyName: '함께하는 기관 띠', group: '믿음 주기', desc: '협력 학교·기관·제휴처 이름을 로고 자리와 함께 한 줄로 보여 주기',
  inputs: {
    라벨: { label: '작은 영문 표시 (선택)', type: 'text', default: 'OUR PARTNERS' },
    제목: { label: '제목 (줄바꿈 가능, 선택)', type: 'longtext', default: '함께하는 학교와 기관' },
    글: { label: '설명 (선택)', type: 'longtext' },
    항목: { label: '기관 목록 [{이름, 글, 그림(우리 로고 그림, 선택), 링크}] (그림이 없으면 회색 도형으로)', type: 'list', default: PL_SAMPLE },
  },
  sample: { 라벨: 'OUR PARTNERS', 제목: '함께하는 학교와 기관', 글: '지역 학교·기관과 함께 수업을 만들고 있어요.', 항목: PL_SAMPLE },
  emptyWhen: (p) => partnerItems(p).length === 0, emptyReason: '기관 목록이 비어 있습니다',
  variants: [
    // 로고·제휴 띠 군집 0 (1곳): 가운데 작은 영문 표시 + 큰 제목, 아래 로고 한 줄
    { id: 1, name: '가운데 제목 + 로고 한 줄', 묶음: '가운데 정렬', usage: 1, source: 'shots/a8456a1ce0d7/p0_s18.jpg',
      조사: [{ kind: '로고·제휴 띠', cluster: 0, sd: 5173, brands: 1 }],
      html: (c) => {
        const xs = partnerItems(c.props);
        return c.wrap(`${plHead(c.props, 'pl-head pl-center')}${xs.length ? `<ul class="pl-row">${xs.map((x, i) => `<li>${wrapLink(x, `${mark(x, i)}<span class="pl-name">${esc(x.이름)}</span>`, 'pl-item')}</li>`).join('')}</ul>` : ''}`, 'pl');
      } },
    // 로고·제휴 띠 군집 1 (1곳): 로고 상자 + 기관 이름 + 두 줄 설명 카드 3칸
    { id: 2, name: '로고 카드 3칸 + 설명', 묶음: '카드 격자', usage: 1, source: 'shots/a8456a1ce0d7/p0_s19.jpg',
      조사: [{ kind: '로고·제휴 띠', cluster: 1, sd: 5174, brands: 1 }],
      html: (c) => {
        const xs = partnerItems(c.props);
        return c.wrap(`${plHead(c.props, 'pl-head pl-center')}${xs.length ? `<ul class="pl-cards">${xs.map((x, i) => `<li>${wrapLink(x, `${mark(x, i, 'pl-mark pl-lg')}<h3>${esc(x.이름)}</h3>${isBlank(x.글) ? '' : `<p>${esc(x.글)}</p>`}`, 'pl-card')}</li>`).join('')}</ul>` : ''}`, 'pl');
      } },
    // 푸터 군집 8 (3곳) 위쪽의 회색 계열·제휴 이름 줄: 칸막이로 나눈 납작한 이름 상자 한 줄 (제목은 왼쪽 작게)
    { id: 3, name: '회색 칸막이 이름 줄', 묶음: '띠형', usage: 3, source: 'shots/9d58f4f253d3/p0_s09.jpg',
      조사: [{ kind: '푸터', cluster: 8, sd: 6583, brands: 3 }],
      html: (c) => {
        const xs = partnerItems(c.props);
        const t = isBlank(c.props.제목) ? '' : `<p class="pl-side">${esc(c.props.제목)}</p>`;
        return c.wrap(`<div class="pl-strip">${t}${xs.length ? `<ul class="pl-flat">${xs.map((x, i) => `<li>${wrapLink(x, `${mark(x, i, 'pl-mark pl-sm')}<span>${esc(x.이름)}</span>`, 'pl-flatitem')}</li>`).join('')}</ul>` : ''}</div>`, 'pl pl-compact');
      } },
  ],
  css: `/* 제휴로고띠 1~3 (T-127) — 로고 자리는 회색 도형 */
.sec-partners .pl-head { display: grid; gap: 10px; margin-bottom: clamp(28px, 4vw, 48px); }
.sec-partners .pl-center { justify-items: center; text-align: center; }
.sec-partners .pl-label { margin: 0; font-size: var(--label-size); font-weight: 800; letter-spacing: .08em; color: var(--brand-text); }
.sec-partners .pl-title { margin: 0; font-family: var(--font-head); font-size: var(--h-sec); font-weight: var(--h-weight); letter-spacing: var(--h-tracking); line-height: var(--h-leading); color: var(--text); }
.sec-partners .pl-text { margin: 0; color: var(--muted); max-width: 40em; }
.sec-partners ul { list-style: none; margin: 0; padding: 0; }
.sec-partners a { color: inherit; text-decoration: none; }
.sec-partners .pl-mark { position: relative; display: inline-grid; place-items: center; width: 64px; height: 64px; flex: none; color: #6f737a; }
.sec-partners .pl-mark i { position: absolute; inset: 6px; background: #d9dbdf; }
.sec-partners .pl-mark b { position: relative; font-size: .72rem; font-weight: 800; letter-spacing: -0.02em; color: #5d6168; line-height: 1.1; text-align: center; max-width: 52px; overflow-wrap: anywhere; }
.sec-partners .pl-circle i { border-radius: 50%; }
.sec-partners .pl-diamond i { inset: 12px; transform: rotate(45deg); }
.sec-partners .pl-flag i { inset: 14px 4px; transform: skewX(-12deg); }
.sec-partners .pl-shield i { inset: 4px 10px; border-radius: 6px 6px 50% 50%; }
.sec-partners .pl-square i { inset: 8px; border-radius: 10px; }
.sec-partners .pl-hex i { inset: 6px 4px; clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%); }
.sec-partners .pl-img { width: auto; height: 64px; }
.sec-partners .pl-img img { max-height: 100%; max-width: 160px; object-fit: contain; filter: grayscale(1); opacity: .75; }
.sec-partners.v1 .pl-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 20px clamp(24px, 4vw, 56px); }
.sec-partners.v1 .pl-item { display: flex; align-items: center; gap: 10px; min-height: 64px; }
.sec-partners.v1 .pl-name { font-weight: 700; color: var(--muted); }
.sec-partners.v2 .pl-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(28px, 4vw, 56px) clamp(20px, 3vw, 40px); }
.sec-partners.v2 .pl-card { display: grid; justify-items: center; gap: 8px; text-align: center; }
.sec-partners .pl-lg { width: 150px; height: 120px; }
.sec-partners .pl-lg i { inset: 14px 24px; }
.sec-partners .pl-lg.pl-diamond i { inset: 22px 37px; }
.sec-partners .pl-lg b { font-size: .95rem; max-width: 90px; }
.sec-partners.v2 .pl-card h3 { margin: 10px 0 0; font-family: var(--font-head); font-size: var(--h-card); font-weight: 700; color: var(--text); }
.sec-partners.v2 .pl-card p { margin: 0; color: var(--muted); font-size: .92rem; max-width: 26em; }
.sec-partners.pl-compact { padding-top: 0; padding-bottom: 0; }
.sec-partners .pl-strip { display: flex; align-items: stretch; gap: 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); background: color-mix(in srgb, var(--text) 4%, var(--bg)); }
.sec-partners .pl-side { margin: 0; flex: none; display: flex; align-items: center; padding: 0 20px; font-weight: 700; font-size: .86rem; color: var(--text); border-right: 1px solid var(--line); }
.sec-partners .pl-flat { flex: 1 1 auto; display: flex; overflow-x: auto; scrollbar-width: thin; }
.sec-partners .pl-flat li { flex: 1 0 150px; }
.sec-partners .pl-flat li + li { border-left: 1px solid var(--line); }
.sec-partners .pl-flatitem { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 60px; padding: 0 12px; color: var(--muted); font-weight: 700; font-size: .86rem; white-space: nowrap; }
.sec-partners .pl-sm { width: 28px; height: 28px; }
.sec-partners .pl-sm i { inset: 3px; }
.sec-partners .pl-sm b { display: none; }
@media (max-width: 720px) {
  .sec-partners.v2 .pl-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sec-partners .pl-lg { width: 112px; height: 92px; }
  .sec-partners .pl-lg i { inset: 10px 16px; }
  .sec-partners .pl-lg.pl-diamond i { inset: 16px 26px; }
  .sec-partners.v1 .pl-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .sec-partners .pl-strip { flex-direction: column; }
  .sec-partners .pl-side { padding: 10px 16px; border-right: 0; border-bottom: 1px solid var(--line); }
  .sec-partners .pl-flat { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); overflow: visible; }
  .sec-partners .pl-flat li { border-bottom: 1px solid var(--line); }
  .sec-partners .pl-flat li:nth-child(odd) { border-left: 0; }
  .sec-partners .pl-flat li:nth-last-child(-n+2):nth-child(odd), .sec-partners .pl-flat li:last-child { border-bottom: 0; }
  .sec-partners .pl-flatitem { white-space: normal; text-align: center; min-height: 52px; }
}`,
};

// ───────── 같은 모양 · 제외 ─────────
const same = (cluster, sd, brands, by) => ({ kind: '푸터', cluster, sd, brands, by });
const covered = [
  // 같은 모양 (T-108 c-bands 푸터 11~20 이 근거로 쓴 군집)
  same(0, 4716, 146, '푸터#12'), same(1, 2097, 13, '푸터#11'), same(2, 5567, 12, '푸터#15'), same(3, 2329, 9, '푸터#16'),
  same(4, 4951, 7, '푸터#14'), same(5, 7060, 5, '푸터#17'), same(7, 6990, 3, '푸터#13'), same(9, 5944, 3, '푸터#18'),
  same(10, 8613, 3, '푸터#19'), same(14, 550, 2, '푸터#20'),
  // 같은 모양 (기존 모양과 배치가 같음)
  same(31, 2766, 1, '푸터#7'), // 위는 메인배너급 큰 그림, 푸터 자체는 회색 가운데 세로 정보
  same(32, 4338, 1, '푸터#5'), // 로고 + 영문 열 제목 3칸 + 아래 진한 저작권 줄
  same(35, 996, 1, '푸터#12'), // 거의 빈 캡처, 아래 어두운 로고 + 정보 줄
  same(41, 2575, 1, '푸터#17'), // 사업자정보 접기(휴대폰 화면)
  // 제외
  same(13, 6047, 2, '제외:다른 영역(갤러리)'),
  same(15, 2247, 2, '제외:팝업에 가림'),
  same(20, 5093, 1, '제외:팝업에 가림'),
  same(30, 2638, 1, '제외:팝업에 가림'),
  same(37, 598, 1, '제외:다른 영역(지도)'),
  same(38, 1116, 1, '제외:다른 영역(자주 묻는 질문)'),
  same(39, 1117, 1, '제외:다른 영역(상담신청)'),
  same(40, 1776, 1, '제외:다른 영역(상담폼)'),
  same(43, 2796, 1, '제외:팝업에 가림'),
  same(44, 4776, 1, '제외:다른 영역(지점·캠퍼스 안내)'),
  same(46, 5176, 1, '제외:다른 영역(상담폼)'),
  same(47, 5566, 1, '제외:팝업에 가림'),
  same(48, 5634, 1, '제외:다른 영역(상담폼)'),
  same(50, 5799, 1, '제외:다른 영역(학원소개)'),
  same(51, 5818, 1, '제외:다른 영역(상담신청)'),
  same(53, 6040, 1, '제외:다른 영역(커리큘럼)'),
  same(54, 6041, 1, '제외:다른 영역(영상)'),
  same(55, 6626, 1, '제외:다른 영역(학원소개)'),
  same(56, 7259, 1, '제외:다른 영역(공지소식)'),
  same(57, 7382, 1, '제외:다른 영역(강사소개)'),
  same(60, 8859, 1, '제외:다른 영역(지점·캠퍼스 안내)'),
  same(61, 8860, 1, '제외:다른 영역(시간표)'),
];

export default {
  blocks: [제휴로고띠],
  shapes: [{ type: '푸터', variants: FOOTERS, css: FOOTER_CSS }],
  covered,
};
