// T-104 2단계(한 학원 모양까지 전부) 묶음 (p16-contact). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-137): variants_r0.12.json 의 '상담신청' 군집 0~54(55개) → 상담신청 101~124,
//                 '팝업' 군집 0~11(12개) → 팝업 101~107, '안내문·규정' 군집 0~2(3개) → 안내문(새 모양 없음).
// 배치·비율·여백만 참고했다. 학원 실제 사진·로고·문구는 쓰지 않는다. 내용은 props·학원 정보에서 오고 빈 값이면 그 조각을 뺀다.
// 군집 → 처리
//   상담신청 새 모양: 15→101 16·27→102 17→103 18→104 19→105 20→106 21→107 22→108 23→109 24→110 25→111 26→112
//                    28→113 39→114 29→115 30→116 33→117 34→118 36→119 40→120 43→121 52→122 53→123 54→124
//   상담신청 같은 모양: 0→#5 1→#12 2→#8 3→#3 4→#17 5→#13 6→#15 7→#12 8→#17 9→#16 10→#14 11→#6 12→#18 13→#10 14→#3 (T-114 판단)
//                    42→#16 48→#5
//   상담신청 제외: 31·41 팝업에 가림, 32·46 빈 캡처, 35·38·44 다른 영역(팝업), 37 다른 영역(갤러리), 45 다른 영역(메인배너),
//                 47 다른 영역(강사소개), 49 다른 영역(띠배너), 50·51 다른 영역(상단메뉴)
//   팝업 새 모양: 2→101 3→102 5→103 6→104 7→105 9→106 11→107 / 같은 모양: 0→#11 1→#12 8→#12 / 제외: 4 다른 영역(영상), 10 빈 캡처
//   안내문 같은 모양: 0→#1 1→#2 2→#3
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { photos, mapLink } from '../parts.js';
import { 상담신청 } from '../sections.js';
import { 팝업 } from '../extra.js';

// ───────── 새 입력 항목 (기본값 없음: 기존 모양은 그대로) ─────────
const addInputs = (def, more) => { if (def) for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(상담신청, {
  라벨: { label: '제목 위 작은 글자(선택)', type: 'text' },
  항목: { label: '항목 목록 (모양 102·108·109·113 등. 한 줄에 "제목: 설명")', type: 'list' },
  버튼글자: { label: '신청 버튼 글자(비우면 전화·카카오 버튼)', type: 'text' },
  버튼링크: { label: '신청 버튼 링크', type: 'link' },
  사진: { label: '사진(선택, 비우면 학원 사진)', type: 'image' },
  안내: { label: '아래 안내 상자 글(선택)', type: 'longtext' },
  가격: { label: '가격 글자(모양 114, 선택)', type: 'text' },
});
addInputs(팝업, {
  라벨: { label: '작은 머리 글자(선택)', type: 'text' },
  항목: { label: '카드 여러 장 (모양 101~103. 한 줄에 "제목: 설명")', type: 'list' },
});
// 모양 고르는 창·새로 넣을 때 쓰는 예시 내용. 다른 묶음이 이미 정했으면 그대로 둔다.
if (상담신청 && !상담신청.sample) {
  상담신청.sample = {
    제목: '상담부터 첫 수업까지',
    글: '지금 학습 상태를 듣고, 맞는 과정과 수업 시간을 함께 정합니다.',
    라벨: '무료 상담',
    항목: ['상담 문의: 전화나 카카오톡으로 편하게 연락 주세요', '학습 상태 확인: 지금 배우는 내용과 고민을 들어요', '레벨 진단: 짧은 테스트로 시작점을 찾아요', '수업 안내: 맞는 반과 시간표를 알려 드려요'],
    버튼글자: '상담 신청하기',
    버튼링크: '#consult',
    안내: '수업 시간표는 학기마다 달라집니다. 남은 자리는 문의해 주시면 바로 알려 드려요.',
    가격: '월 280,000원',
  };
}
if (팝업 && !팝업.sample) {
  팝업.sample = {
    제목: '겨울방학 특강 접수 중',
    글: '지금 신청하면 첫 달 혜택이 있어요.',
    라벨: '방학 특강',
    항목: ['중등 내신반: 학교별 시험 범위에 맞춘 수업', '고등 개념반: 방학 동안 한 학기 개념 완성', '개별 상담: 우리 아이에게 맞는 반 찾기'],
    버튼글자: '자세히 보기',
    버튼링크: '#consult',
  };
}

// ───────── 작은 도우미 ─────────
const list = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (v == null ? '' : String(v));
const lines = (s) => esc(str(s)).replace(/\r?\n/g, '<br>');
const opt = (v, html) => (isBlank(v) ? '' : html);
const href = (u) => esc(safeUrl(u));
const pad2 = (n) => String(n).padStart(2, '0');
/** 항목: "제목: 설명" 글자 또는 {제목, 글} → {제목, 글} */
const items = (c) => list(c.props.항목).map((x) => {
  if (x && typeof x === 'object') return { 제목: str(x.제목).trim(), 글: str(x.글).trim(), 링크: x.링크 };
  const s = str(x).trim();
  const m = /^([^:：\n]{1,30})[:：]\s*([\s\S]+)$/.exec(s);
  return m ? { 제목: m[1].trim(), 글: m[2].trim() } : { 제목: s, 글: '' };
}).filter((x) => x.제목 || x.글);
const pics = (c) => { const own = photos(c.props.사진); return own.length ? own : photos(c.academy?.사진); };
const img = (p, cls = '') => `<img${cls ? ` class="${cls}"` : ''} src="${href(p.그림)}" alt="${esc(p.설명 ?? '')}" loading="lazy">`;
const SVG = (d) => `<svg class="q-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  tel: SVG('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
  chat: SVG('<path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z"/>'),
  pin: SVG('<path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>'),
  clock: SVG('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  pen: SVG('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
  play: '<svg class="q-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
};

// ═════════════════════════════════════════════════════════
// 상담신청 101~124
// ═════════════════════════════════════════════════════════
const K = '상담신청';
const R = (cluster, sd, brands = 1) => ({ kind: K, cluster, sd, brands });
const C = (cluster, sd, brands, by) => ({ kind: K, cluster, sd, brands, by });

/** 학원 연락 통로: 전화·카카오·오시는 길(·운영시간). 빈 것은 빠진다 */
const channels = (c, { hours = false } = {}) => {
  const a = c.academy ?? {};
  return [
    isBlank(a.전화) ? null : { key: 'tel', 이름: '전화 상담', 값: str(a.전화), 링크: telHref(a.전화), ic: ICON.tel },
    isBlank(a.카카오채널) ? null : { key: 'kakao', 이름: '카카오톡 상담', 값: '채널로 문의', 링크: safeUrl(a.카카오채널), ic: ICON.chat, ext: true },
    isBlank(a.주소) ? null : { key: 'map', 이름: '오시는 길', 값: str(a.주소), 링크: mapLink(a.주소), ic: ICON.pin, ext: true },
    hours && !isBlank(a.운영시간) ? { key: 'hours', 이름: '운영 시간', 값: str(a.운영시간), ic: ICON.clock } : null,
  ].filter(Boolean);
};
const chA = (ch, cls, inner) => (ch.링크 ? `<a class="${cls}" href="${esc(ch.링크)}"${ch.ext ? ' rel="noopener"' : ''}>${inner}</a>` : `<span class="${cls}">${inner}</span>`);
/** 신청 버튼: 버튼글자가 있으면 그것, 없으면 첫 연락 통로 */
const mainCta = (c) => {
  if (!isBlank(c.props.버튼글자)) return { 글: str(c.props.버튼글자), 링크: safeUrl(c.props.버튼링크 || '#consult') };
  const ch = channels(c)[0];
  return ch ? { 글: ch.이름, 링크: ch.링크, ext: ch.ext } : null;
};
const ctaA = (c, cls, after = '') => { const b = mainCta(c); return b ? `<a class="${cls}" href="${esc(b.링크)}"${b.ext ? ' rel="noopener"' : ''}>${esc(b.글)}${after}</a>` : ''; };
/** 버튼 줄: 신청 버튼(있으면) + 연락 통로 n 개 */
const btnRow = (c, n = 2, cls = 'q-btns') => {
  const out = [];
  if (!isBlank(c.props.버튼글자)) out.push(ctaA(c, 'q-btn is-main'));
  channels(c).slice(0, n).forEach((ch) => out.push(chA(ch, `q-btn${out.length ? '' : ' is-main'}`, `${ch.ic}${esc(ch.key === 'tel' ? ch.값 : ch.이름)}`)));
  return out.length ? `<div class="${cls}">${out.join('')}</div>` : '';
};
const label = (c, cls = 'q-label') => opt(c.props.라벨, `<p class="${cls}">${esc(c.props.라벨)}</p>`);
const title = (c, cls = 'q-title', tag = 'h2') => opt(c.props.제목, `<${tag} class="${cls}">${lines(c.props.제목)}</${tag}>`);
/** 제목 두 줄: 줄바꿈 뒤(없으면 마지막 낱말)를 강조색으로 */
const title2 = (c, cls = 'q-title') => {
  const s = str(c.props.제목).trim();
  if (!s) return '';
  const nl = s.indexOf('\n');
  const at = nl >= 0 ? nl : s.lastIndexOf(' ');
  const html = at < 0 ? esc(s) : `${esc(s.slice(0, at))}${nl >= 0 ? '<br>' : ' '}<em>${esc(s.slice(at + 1).trim())}</em>`;
  return `<h2 class="${cls}">${html}</h2>`;
};
const text = (c, cls = 'q-text') => opt(c.props.글, `<p class="${cls}">${lines(c.props.글)}</p>`);
const note = (c, cls = 'q-note') => opt(c.props.안내, `<p class="${cls}">${lines(c.props.안내)}</p>`);
const hours = (c) => str(c.academy?.운영시간);
const W = (c, inner, extra = '') => c.wrap(inner, extra, '', 'consult');

const CONSULT = [
  // 101 (군집 15): 둥근 테 사진 + 옆 직함·제목·글
  { id: 101, name: '둥근 사진 옆 인사말', 묶음: '좌우 나눔', usage: 1, source: 'shots/fcd51a15a2f5/p1_s36.jpg', 조사: [R(15, 222)],
    html: (c) => {
      const p = pics(c)[0];
      return W(c, `<div class="q101-wrap${p ? '' : ' no-pic'}">${p ? `<figure class="q101-pic">${img(p)}</figure>` : ''}<div class="q101-copy">${label(c)}${title(c)}${text(c)}${btnRow(c, 2)}</div></div>`);
    } },
  // 102 (군집 16·27): 연한 색 판 안 가운데 제목 + 혜택 카드 + 큰 알약 버튼
  { id: 102, name: '색 판 혜택 카드 + 알약', 묶음: '색 바탕', usage: 2, source: 'shots/07f0f0b0ea1f/p1_s02.jpg', 조사: [R(16, 1838), R(27, 2062)],
    html: (c) => {
      const its = items(c);
      return W(c, `<div class="q102-panel"><div class="q-head">${label(c)}${title2(c)}${text(c)}</div>${its.length ? `<div class="q102-grid">${its.map((s, i) => `<article><span class="q102-no">혜택 ${pad2(i + 1)}</span><h4>${esc(s.제목)}</h4>${opt(s.글, `<p>${esc(s.글)}</p>`)}</article>`).join('')}</div>` : ''}${ctaA(c, 'q102-btn', ' <span aria-hidden="true">›</span>')}</div>`);
    } },
  // 103 (군집 17): 왼쪽 연락 목록 + 오른쪽 사진, 아래 지도 자리
  { id: 103, name: '연락 목록 + 사진 + 지도', 묶음: '좌우 나눔', usage: 1, source: 'shots/08163828600a/p0_s05.jpg', 조사: [R(17, 6785)],
    html: (c) => {
      const p = pics(c)[0];
      const chs = channels(c, { hours: true });
      const map = chs.find((ch) => ch.key === 'map');
      const dl = chs.length ? `<dl class="q103-dl">${chs.map((ch) => `<div><dt>${esc(ch.이름)}</dt><dd>${ch.링크 && ch.key !== 'map' ? chA(ch, '', esc(ch.값)) : esc(ch.값)}</dd></div>`).join('')}</dl>` : '';
      return W(c, `<div class="q103-top${p ? '' : ' no-pic'}"><div class="q103-copy">${label(c)}${title(c)}${text(c)}${dl}</div>${p ? `<figure class="q103-pic">${img(p)}</figure>` : ''}</div>${map ? `<a class="q103-map" href="${esc(map.링크)}" rel="noopener"><span class="q103-pin">${ICON.pin}</span><b>${esc(map.값)}</b><span class="q103-go">지도에서 보기 ›</span></a>` : ''}`);
    } },
  // 104 (군집 18): 연한 바탕 위 구름 모양 흰 판, 가운데 작은 글 + 큰 질문
  { id: 104, name: '구름 판 가운데 질문', 묶음: '가운데 정렬', usage: 1, source: 'shots/5cf5d21f824e/p1_s02.jpg', 조사: [R(18, 1647)],
    html: (c) => W(c, `<div class="q104-cloud"><span class="q104-b1" aria-hidden="true"></span><span class="q104-b2" aria-hidden="true"></span><div class="q104-in">${label(c, 'q104-lab')}${title2(c)}${text(c)}${btnRow(c, 2)}</div></div>`) },
  // 105 (군집 19): 어두운 띠 · 점선 상자 마감 글 + 큰 제목 + 색 버튼
  { id: 105, name: '마감 안내 띠', 묶음: '어두운 바탕', usage: 1, source: 'shots/6620753a842f/p1_s19.jpg', 조사: [R(19, 2474)],
    html: (c) => W(c, `<div class="q105-bar">${label(c, 'q105-tag')}<div class="q105-copy">${title(c, 'q105-t', 'h3')}${text(c)}</div>${ctaA(c, 'q105-btn')}</div>`, 'dark') },
  // 106 (군집 20): 가운데 글 양옆 전화 칸, 아래 큰 둥근 버튼 둘
  { id: 106, name: '양옆 전화 + 큰 버튼 둘', 묶음: '가운데 정렬', usage: 1, source: 'shots/69638fa6f637/p0_s08.jpg', 조사: [R(20, 2621)],
    html: (c) => {
      const chs = channels(c);
      const side = (ch) => (ch ? `<div class="q106-side"><span class="q106-chip">${esc(ch.이름)}</span><b>${esc(ch.값)}</b>${opt(hours(c), `<small>${esc(hours(c))}</small>`)}</div>` : '');
      const tel = chs.find((ch) => ch.key === 'tel');
      const other = chs.find((ch) => ch.key !== 'tel');
      const big = chs.slice(0, 2).map((ch) => chA(ch, 'q106-big', `<span class="q106-ic">${ch.ic}</span><b>${esc(ch.이름)}</b><span aria-hidden="true" class="q106-arr">›</span>`)).join('');
      return W(c, `<div class="q106-top">${side(tel)}<div class="q106-copy">${label(c)}${title(c)}${text(c)}</div>${side(other)}</div>${big ? `<div class="q106-bigs">${big}</div>` : ''}`);
    } },
  // 107 (군집 21): 왼쪽 세로 정보 기둥(전화·시간·아이콘 칸·노란 버튼) + 오른쪽 바로가기 목록
  { id: 107, name: '세로 정보 기둥 + 바로가기', 묶음: '좌우 나눔', usage: 1, source: 'shots/bbaebcfb258d/p0_s01.jpg', 조사: [R(21, 540)],
    html: (c) => {
      const chs = channels(c);
      const tel = chs.find((ch) => ch.key === 'tel');
      const icons = chs.filter((ch) => ch.key !== 'tel').map((ch) => chA(ch, 'q107-ic', `${ch.ic}<span>${esc(ch.이름)}</span>`)).join('');
      const pillar = [
        tel ? `<div class="q107-box"><p class="q107-h">${ICON.tel}상담 문의</p>${chA(tel, 'q107-tel', esc(tel.값))}</div>` : '',
        hours(c) ? `<div class="q107-box"><p class="q107-h">${ICON.clock}운영 시간</p><p class="q107-v">${esc(hours(c))}</p></div>` : '',
        icons ? `<div class="q107-icons">${icons}</div>` : '',
        ctaA(c, 'q107-cta'),
      ].join('');
      const its = items(c);
      return W(c, `<div class="q107-wrap${pillar ? '' : ' solo'}">${pillar ? `<aside class="q107-pillar">${pillar}</aside>` : ''}<div class="q107-main">${label(c)}${title(c)}${text(c)}${its.length ? `<ul class="q107-list">${its.map((s) => `<li><b>${esc(s.제목)}</b>${opt(s.글, `<span>${esc(s.글)}</span>`)}<i aria-hidden="true">›</i></li>`).join('')}</ul>` : ''}</div></div>`);
    } },
  // 108 (군집 22): 크림 바탕 · 번호 라벨 + 큰 제목 + 단계 칸 한 줄 + 아래 문단
  { id: 108, name: '상담 절차 칸 한 줄', 묶음: '목록형', usage: 1, source: 'shots/6bfb267a1a76/p1_s02.jpg', 조사: [R(22, 560)],
    html: (c) => {
      const its = items(c);
      return W(c, `${opt(c.props.라벨, `<p class="q108-lab">01 <i aria-hidden="true"></i> ${esc(c.props.라벨)}</p>`)}${title(c)}${text(c)}${its.length ? `<ol class="q108-steps">${its.map((s, i) => `<li><span>${pad2(i + 1)}</span><b>${esc(s.제목)}</b></li>`).join('')}</ol>` : ''}${note(c)}${btnRow(c, 2)}`, 'tone-cream');
    } },
  // 109 (군집 23): 크림 상자 안 묻는 말 목록(굵은 물음 + 답)
  { id: 109, name: '상담 전 묻는 말 목록', 묶음: '목록형', usage: 1, source: 'shots/6bfb267a1a76/p1_s06.jpg', 조사: [R(23, 564)],
    html: (c) => {
      const its = items(c);
      return W(c, `<div class="q109-wrap">${label(c)}${title(c)}${text(c)}${its.length ? `<dl class="q109-box">${its.map((s) => `<div><dt>${esc(s.제목)}</dt>${opt(s.글, `<dd>${esc(s.글)}</dd>`)}</div>`).join('')}</dl>` : ''}${btnRow(c, 2)}</div>`);
    } },
  // 110 (군집 24): 어두운 판 · 두 톤 큰 제목 + 그림과 혜택 글 + 아래 색 띠 버튼
  { id: 110, name: '어두운 혜택 판 + 아래 띠', 묶음: '어두운 바탕', usage: 1, source: 'shots/0ba92a5ae0c6/p1_s02.jpg', 조사: [R(24, 1763)],
    html: (c) => {
      const p = pics(c)[0];
      const its = items(c).slice(0, 3);
      return W(c, `<div class="q-head q110-head">${label(c, 'q110-lab')}${title2(c)}</div><div class="q110-mid${p ? '' : ' no-pic'}">${p ? `<figure class="q110-pic">${img(p)}</figure>` : ''}<div class="q110-copy">${text(c)}${its.length ? `<ul>${its.map((s) => `<li><b>${esc(s.제목)}</b>${opt(s.글, ` ${esc(s.글)}`)}</li>`).join('')}</ul>` : ''}</div></div>${mainCta(c) ? `<div class="q-strip">${opt(c.props.안내, `<b>${esc(c.props.안내)}</b>`)}${ctaA(c, 'q-strip-btn', ' <span aria-hidden="true">›</span>')}</div>` : ''}`, 'dark');
    } },
  // 111 (군집 25): 큰 따옴표 제목 + 가운데 문단 + 양옆 동그라미 장식 + 아래 색 띠 버튼
  { id: 111, name: '따옴표 제목 + 아래 색 띠', 묶음: '가운데 정렬', usage: 1, source: 'shots/0ba92a5ae0c6/p1_s05.jpg', 조사: [R(25, 1766)],
    html: (c) => W(c, `<div class="q111-stage"><span class="q111-d1" aria-hidden="true"></span><span class="q111-d2" aria-hidden="true"></span><div class="q111-in">${label(c)}${opt(c.props.제목, `<h2 class="q-title q111-t">“${lines(c.props.제목)}”</h2>`)}${text(c)}</div></div>${mainCta(c) ? `<div class="q-strip">${opt(c.props.안내, `<b>${esc(c.props.안내)}</b>`)}${ctaA(c, 'q-strip-btn', ' <span aria-hidden="true">›</span>')}</div>` : ''}`) },
  // 112 (군집 26): 어두운 짧은 띠 · 가운데 두 줄 제목 + 작은 주석, 색종이 점 장식
  { id: 112, name: '어두운 띠 가운데 + 점 장식', 묶음: '어두운 바탕', usage: 1, source: 'shots/0ba92a5ae0c6/p1_s13.jpg', 조사: [R(26, 1774)],
    html: (c) => W(c, `<div class="q112-band"><i class="q112-c1" aria-hidden="true"></i><i class="q112-c2" aria-hidden="true"></i><i class="q112-c3" aria-hidden="true"></i><i class="q112-c4" aria-hidden="true"></i><div class="q112-in">${title2(c)}${text(c, 'q112-sm')}${isBlank(c.props.버튼글자) ? '' : ctaA(c, 'q-btn is-main')}</div></div>`, 'dark') },
  // 113 (군집 28): 과정 줄 카드 · 왼쪽 라벨·제목·설명 + 오른쪽 회색 칸 신청 버튼
  { id: 113, name: '과정 줄 + 오른쪽 신청', 묶음: '목록형', usage: 1, source: 'shots/3d326374554e/p2_s01.jpg', 조사: [R(28, 2308)],
    html: (c) => {
      const its = items(c);
      const b = mainCta(c);
      const row = (s, i) => `<article class="q113-row"><div class="q113-l">${opt(c.props.라벨, `<span class="q113-tag">${esc(c.props.라벨)}</span>`)}<h4>${esc(s.제목)}</h4>${opt(s.글, `<p>${esc(s.글)}</p>`)}</div><div class="q113-r"><small>${pad2(i + 1)}</small>${b ? `<a class="q113-btn" href="${esc(b.링크)}"${b.ext ? ' rel="noopener"' : ''}>${esc(b.글)}</a>` : ''}</div></article>`;
      return W(c, `<div class="q-head">${title(c)}${text(c)}</div>${its.length ? `<div class="q113-list">${its.map(row).join('')}</div>` : btnRow(c, 2)}`);
    } },
  // 114 (군집 39): 썸네일 + 과정 정보 표 + 가격 · 오른쪽 작은 버튼 둘과 큰 신청 버튼
  { id: 114, name: '썸네일 + 과정 정보 + 신청', 묶음: '좌우 나눔', usage: 1, source: 'shots/1656fa32fd89/p2_s01.jpg', 조사: [R(39, 5736)],
    html: (c) => {
      const p = pics(c)[0];
      const its = items(c);
      const small = channels(c).slice(0, 2).map((ch) => chA(ch, 'q114-sm', `${ch.ic}${esc(ch.이름)}`)).join('');
      const side = `${small ? `<div class="q114-sms">${small}</div>` : ''}${ctaA(c, 'q114-cta')}`;
      return W(c, `<div class="q114-wrap${p ? '' : ' no-pic'}">${p ? `<figure class="q114-pic">${img(p)}</figure>` : ''}<div class="q114-info">${title(c, 'q114-t', 'h3')}${text(c)}${its.length ? `<dl class="q114-dl">${its.map((s) => `<div><dt>${esc(s.제목)}</dt>${opt(s.글, `<dd>${esc(s.글)}</dd>`)}</div>`).join('')}</dl>` : ''}${opt(c.props.가격, `<p class="q114-price"><span>수강료</span><b>${esc(c.props.가격)}</b></p>`)}${note(c)}</div>${side ? `<div class="q114-side">${side}</div>` : ''}</div>`);
    } },
  // 115 (군집 29): 색 그라디언트 카드 가운데 제목 + 흰 버튼, 아래 정보 줄
  { id: 115, name: '색 카드 배너 + 정보 줄', 묶음: '색 바탕', usage: 1, source: 'shots/8e9114398de6/p0_s05.jpg', 조사: [R(29, 2765)],
    html: (c) => {
      const rows = channels(c, { hours: true }).map((ch) => `<li><span class="q115-k">${ch.ic}${esc(ch.이름)}</span><span class="q115-v">${ch.링크 && ch.key !== 'map' ? chA(ch, '', esc(ch.값)) : esc(ch.값)}</span></li>`).join('');
      return W(c, `<div class="q115-card">${label(c, 'q115-lab')}${title(c)}${text(c)}${ctaA(c, 'q115-btn')}</div>${rows ? `<ul class="q115-rows">${rows}</ul>` : ''}`);
    } },
  // 116 (군집 30): 둥근 아이콘 바로가기 줄 + 끝의 큰 색 원
  { id: 116, name: '둥근 아이콘 줄 + 큰 원', 묶음: '카드 격자', usage: 1, source: 'shots/3d2b5ec0681d/p0_s06.jpg', 조사: [R(30, 2803)],
    html: (c) => {
      const chs = channels(c);
      const its = items(c).filter((s) => s.링크);
      const circles = [...chs.map((ch) => chA(ch, 'q116-dot', `<span class="q116-c">${ch.ic}</span><b>${esc(ch.이름)}</b>`)), ...its.map((s) => `<a class="q116-dot" href="${href(s.링크)}"><span class="q116-c">${ICON.pen}</span><b>${esc(s.제목)}</b></a>`)].join('');
      const b = mainCta(c);
      const big = isBlank(c.props.제목) && !b ? '' : `<a class="q116-big" href="${esc(b?.링크 ?? '#consult')}"${b?.ext ? ' rel="noopener"' : ''}><b>${lines(c.props.제목)}</b>${b ? `<small>${esc(b.글)} ›</small>` : ''}</a>`;
      return W(c, `${text(c, 'q116-txt')}<div class="q116-row">${circles}${big}</div>`);
    } },
  // 117 (군집 33): 영문 라벨 + 큰 제목 + 번호 원 카드 목록 + 연한 안내 상자 + 버튼 둘
  { id: 117, name: '번호 카드 목록 + 안내 상자', 묶음: '목록형', usage: 1, source: 'shots/f27dbfb041ad/p2_s05.jpg', 조사: [R(33, 4885)],
    html: (c) => {
      const its = items(c);
      return W(c, `${label(c)}${title(c)}${text(c)}${its.length ? `<ol class="q117-list">${its.map((s, i) => `<li><span class="q117-no">${i + 1}</span><div><b>${esc(s.제목)}</b>${opt(s.글, `<p>${esc(s.글)}</p>`)}</div></li>`).join('')}</ol>` : ''}${note(c, 'q117-note')}${btnRow(c, 2, 'q-btns q117-btns')}`);
    } },
  // 118 (군집 34): 가운데 라벨·제목 + 알약 줄 + 버튼 격자 3열
  { id: 118, name: '알약 줄 + 버튼 격자', 묶음: '카드 격자', usage: 1, source: 'shots/c03055fabb9f/p0_s03.jpg', 조사: [R(34, 4972)],
    html: (c) => {
      const its = items(c);
      const pills = channels(c).map((ch, i) => chA(ch, `q118-pill${i === 0 ? ' on' : ''}`, `${ch.ic}${esc(ch.이름)}`)).join('');
      return W(c, `<div class="q-head q-center">${label(c)}${title(c)}${text(c)}</div>${pills ? `<div class="q118-pills">${pills}</div>` : ''}${its.length ? `<div class="q118-grid">${its.map((s) => (s.링크 ? `<a class="q118-cell" href="${href(s.링크)}">` : '<div class="q118-cell">') + `<b>${esc(s.제목)}</b>${opt(s.글, `<span>${esc(s.글)}</span>`)}${s.링크 ? '</a>' : '</div>'}`).join('')}</div>` : ''}`);
    } },
  // 119 (군집 36): 왼쪽 큰 두 줄 질문 + 굵은 부제 + 글 + 버튼, 오른쪽 사진(뒤에 색 판)
  { id: 119, name: '큰 질문 + 오른쪽 사진', 묶음: '사진 강조', usage: 1, source: 'shots/a8456a1ce0d7/p0_s01.jpg', 조사: [R(36, 5156)],
    html: (c) => {
      const p = pics(c)[0];
      return W(c, `<div class="q119-wrap${p ? '' : ' no-pic'}"><div class="q119-copy">${title2(c)}${label(c, 'q119-sub')}${text(c)}${ctaA(c, 'q119-btn', ' <span aria-hidden="true">→</span>')}</div>${p ? `<figure class="q119-pic"><span aria-hidden="true"></span>${img(p)}</figure>` : ''}</div>`);
    } },
  // 120 (군집 40): 어두운 띠 · 왼쪽 라벨·제목 + 오른쪽 테두리 링크 칸 4개
  { id: 120, name: '어두운 띠 + 링크 칸 넷', 묶음: '어두운 바탕', usage: 1, source: 'shots/6a3899535172/p0_s15.jpg', 조사: [R(40, 5819)],
    html: (c) => {
      const its = items(c);
      const b = mainCta(c);
      const cells = its.length
        ? its.slice(0, 4).map((s) => `<a class="q120-cell" href="${esc(s.링크 ? safeUrl(s.링크) : b?.링크 ?? '#consult')}"><b>${esc(s.제목)}</b>${opt(s.글, `<small>${esc(s.글)}</small>`)}<i aria-hidden="true">↗</i></a>`).join('')
        : channels(c).map((ch) => chA(ch, 'q120-cell', `<b>${esc(ch.이름)}</b><small>${esc(ch.값)}</small><i aria-hidden="true">↗</i>`)).join('');
      return W(c, `<div class="q120-wrap"><div class="q120-copy">${label(c, 'q120-lab')}${title(c, 'q120-t', 'h3')}${text(c, 'q120-sm')}</div>${cells ? `<div class="q120-cells">${cells}</div>` : ''}</div>`, 'dark');
    } },
  // 121 (군집 43): 연한 바탕 · 머리글 + 오른쪽 작은 일정 카드 / 어두운 큰 카드 + 옆 카드 셋 / 아래 긴 띠 카드
  { id: 121, name: '어두운 큰 카드 + 옆 카드 셋', 묶음: '카드 격자', usage: 1, source: 'shots/5d459705398c/p0_s05.jpg', 조사: [R(43, 6229)],
    html: (c) => {
      const its = items(c);
      const side = its.slice(0, 3).map((s, i) => `<article class="q121-card"><small>STEP ${pad2(i + 1)}</small><h4>${esc(s.제목)}</h4>${opt(s.글, `<p>${esc(s.글)}</p>`)}</article>`).join('');
      const chips = channels(c).map((ch) => chA(ch, 'q121-chip', esc(ch.이름))).join('');
      const big = `<div class="q121-big">${label(c, 'q121-lab')}${title(c, 'q121-bt', 'h3')}${text(c, 'q121-sm')}${chips ? `<div class="q121-chips">${chips}</div>` : ''}${ctaA(c, 'q121-btn')}</div>`;
      return W(c, `<div class="q121-grid${side ? '' : ' solo'}">${big}${side ? `<div class="q121-side">${side}</div>` : ''}</div>${opt(c.props.안내, `<div class="q121-foot"><p>${lines(c.props.안내)}</p>${opt(hours(c), `<small>${esc(hours(c))}</small>`)}</div>`)}`, 'q121-bg');
    } },
  // 122 (군집 52): 넓은 띠 · 왼쪽 사진(바탕으로 스밈) + 오른쪽 정렬 큰 글 + 각진 버튼
  { id: 122, name: '왼쪽 사진 + 오른쪽 큰 글', 묶음: '사진 강조', usage: 1, source: 'shots/50e5aa8a20cf/p0_s08.jpg', 조사: [R(52, 8737)],
    html: (c) => {
      const p = pics(c)[0];
      return W(c, `<div class="q122-band${p ? '' : ' no-pic'}">${p ? `<figure class="q122-pic">${img(p)}</figure>` : ''}<div class="q122-copy">${label(c, 'q122-lab')}${title(c)}${text(c, 'q122-sub')}${ctaA(c, 'q122-btn', ' <span aria-hidden="true">»</span>')}</div></div>`);
    } },
  // 123 (군집 53): 어두운 바탕 · "— 라벨" 줄 + 큰 두 줄 제목(둘째 줄 강조색) + 부제
  { id: 123, name: '어두운 바탕 큰 두 줄 알림', 묶음: '어두운 바탕', usage: 1, source: 'shots/f56a7eddf241/p0_s02.jpg', 조사: [R(53, 8798)],
    html: (c) => W(c, `<div class="q123-in">${opt(c.props.라벨, `<p class="q123-lab"><i aria-hidden="true"></i>${esc(c.props.라벨)}</p>`)}${title2(c, 'q123-t')}${text(c, 'q123-sub')}${btnRow(c, 1)}</div>`, 'dark') },
  // 124 (군집 54): 어두운 바탕 사진 카드 2열 · 칩 + 번호 + 제목 + 설명 + 각진 색 버튼
  { id: 124, name: '어두운 사진 카드 2열', 묶음: '어두운 바탕', usage: 1, source: 'shots/6ead4f6e4ff2/p0_s05.jpg', 조사: [R(54, 8845)],
    html: (c) => {
      const its = items(c);
      const ps = pics(c);
      const b = mainCta(c);
      const n = its.length;
      const card = (s, i) => `<article class="q124-card">${ps.length ? `<figure>${img(ps[i % ps.length])}</figure>` : ''}<div class="q124-body"><p class="q124-meta">${opt(c.props.라벨, `<span class="q124-chip">${esc(c.props.라벨)}</span>`)}<span class="q124-n">${pad2(i + 1)} / ${pad2(n)}</span></p><h4>${esc(s.제목)}</h4>${opt(s.글, `<p>${esc(s.글)}</p>`)}${b ? `<a class="q124-btn" href="${esc(s.링크 ? safeUrl(s.링크) : b.링크)}"${!s.링크 && b.ext ? ' rel="noopener"' : ''}>${esc(b.글)} <span aria-hidden="true">▸</span></a>` : ''}</div></article>`;
      return W(c, `<div class="q-head">${title(c)}${text(c)}</div>${n ? `<div class="q124-grid">${its.map(card).join('')}</div>` : btnRow(c, 2)}`, 'dark');
    } },
];

const CONSULT_CSS = `/* 상담신청 101~124 공통 (T-137) */
.sec-consult:is(.v101,.v102,.v103,.v104,.v105,.v106,.v107,.v108,.v109,.v110,.v111,.v112,.v113,.v114,.v115,.v116,.v117,.v118,.v119,.v120,.v121,.v122,.v123,.v124) {
  --q-gap: clamp(20px, 4vw, 48px); }
.sec-consult .q-ic { width: 1.15em; height: 1.15em; flex: none; }
.sec-consult .q-label { margin: 0 0 10px; color: var(--brand-text); font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); }
.sec-consult .q-title { margin: 0; font-family: var(--font-head); font-size: var(--h-sec); font-weight: var(--h-weight); letter-spacing: var(--h-tracking); line-height: var(--h-leading); word-break: keep-all; }
.sec-consult .q-title em { font-style: normal; color: var(--brand-text); }
.sec-consult .q-text { margin: 12px 0 0; color: var(--muted); line-height: var(--leading); }
.sec-consult .q-note { margin: 20px 0 0; padding: 14px 18px; background: var(--brand-soft); border-radius: calc(var(--radius) / 2); line-height: var(--leading); }
.sec-consult .q-head { margin-bottom: 28px; }
.sec-consult .q-center { text-align: center; }
.sec-consult .q-btns { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 22px; }
.sec-consult .q-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: var(--btn-h); padding: 0 20px; border-radius: var(--btn-radius); border: 1px solid var(--line); background: var(--surface); color: var(--text); font-weight: 700; text-decoration: none; }
.sec-consult .q-btn.is-main { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }
.sec-consult.dark .q-btn.is-main { background: var(--dark-btn); border-color: var(--dark-btn); color: var(--dark-btn-text); }
.sec-consult.dark .q-btn:not(.is-main) { background: transparent; border-color: rgba(255,255,255,.28); color: inherit; }
.sec-consult .q-strip { margin-top: 32px; display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; justify-content: space-between; padding: 18px clamp(18px, 3vw, 36px); background: var(--brand); color: var(--brand-contrast); border-radius: var(--radius); }
.sec-consult .q-strip b { font-size: 1.1rem; }
.sec-consult .q-strip-btn { display: inline-flex; align-items: center; gap: 6px; min-height: var(--btn-h); padding: 0 24px; border-radius: 999px; background: var(--brand-contrast); color: var(--brand); font-weight: 800; text-decoration: none; margin-left: auto; }
/* 101 */
.sec-consult .q101-wrap { display: grid; grid-template-columns: minmax(140px, 220px) minmax(0, 1fr); gap: var(--q-gap); align-items: center; padding-bottom: 28px; border-bottom: 1px solid var(--line); }
.sec-consult .q101-wrap.no-pic { grid-template-columns: minmax(0, 1fr); }
.sec-consult .q101-pic { margin: 0; aspect-ratio: 1; border-radius: 50%; padding: 6px; border: 3px solid var(--brand); }
.sec-consult .q101-pic img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; display: block; }
.sec-consult.v101 .q-title { font-size: var(--h-card); color: var(--brand-text); }
/* 102 */
.sec-consult .q102-panel { padding: clamp(28px, 5vw, 56px); background: var(--brand-soft); border-radius: calc(var(--radius) * 2); text-align: center; }
.sec-consult .q102-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 16px; margin-bottom: 28px; text-align: center; }
.sec-consult .q102-grid article { background: var(--surface); border-radius: var(--radius); padding: 22px 18px; box-shadow: var(--shadow); }
.sec-consult .q102-no { display: inline-block; padding: 3px 12px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-size: .78rem; font-weight: 700; }
.sec-consult .q102-grid h4 { margin: 12px 0 6px; }
.sec-consult .q102-grid p { margin: 0; color: var(--muted); font-size: .92rem; }
.sec-consult .q102-btn { display: inline-flex; align-items: center; gap: 8px; min-height: 54px; padding: 0 36px; border-radius: 999px; background: var(--text); color: var(--surface); font-weight: 800; text-decoration: none; }
/* 103 */
.sec-consult .q103-top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--q-gap); align-items: stretch; }
.sec-consult .q103-top.no-pic { grid-template-columns: minmax(0, 1fr); }
.sec-consult .q103-dl { margin: 24px 0 0; display: grid; gap: 14px; }
.sec-consult .q103-dl dt { font-weight: 800; font-size: .88rem; }
.sec-consult .q103-dl dd { margin: 2px 0 0; color: var(--muted); overflow-wrap: anywhere; }
.sec-consult .q103-dl a { color: inherit; }
.sec-consult .q103-pic { margin: 0; min-height: 240px; }
.sec-consult .q103-pic img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sec-consult .q103-map { margin-top: 20px; display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; min-height: 160px; padding: 24px; border: 1px solid var(--line); background: repeating-linear-gradient(45deg, var(--bg-alt) 0 14px, var(--surface) 14px 28px); color: var(--text); text-decoration: none; justify-content: center; text-align: center; }
.sec-consult .q103-pin { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); }
.sec-consult .q103-go { color: var(--brand-text); font-weight: 700; }
/* 104 */
.sec-consult.v104 { background: var(--brand-soft); }
.sec-consult .q104-cloud { position: relative; max-width: 860px; margin: 40px auto 0; padding: clamp(36px, 6vw, 64px) clamp(20px, 5vw, 56px); background: var(--surface); border-radius: 120px; box-shadow: 0 18px 40px color-mix(in srgb, var(--brand) 14%, transparent); text-align: center; }
.sec-consult .q104-cloud > span { position: absolute; background: var(--surface); border-radius: 50%; z-index: 0; }
.sec-consult .q104-b1 { width: 38%; aspect-ratio: 1; max-width: 240px; top: -60px; left: 16%; }
.sec-consult .q104-b2 { width: 30%; aspect-ratio: 1; max-width: 190px; top: -40px; right: 18%; }
.sec-consult .q104-in { position: relative; z-index: 1; }
.sec-consult .q104-lab { margin: 0 0 10px; color: var(--muted); font-size: .8rem; letter-spacing: .3em; }
.sec-consult.v104 .q-btns { justify-content: center; }
/* 105 */
.sec-consult .q105-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 16px 28px; }
.sec-consult .q105-tag { margin: 0; padding: 10px 16px; border: 2px dashed var(--accent); color: var(--accent-text); font-weight: 800; }
.sec-consult .q105-copy { flex: 1 1 300px; min-width: 0; }
.sec-consult .q105-t { margin: 0; font-size: clamp(1.3rem, 2.6vw, 1.9rem); letter-spacing: .02em; }
.sec-consult.v105 .q-text { margin-top: 6px; }
.sec-consult .q105-btn { display: inline-flex; align-items: center; min-height: var(--btn-h); padding: 0 24px; border-radius: calc(var(--radius) / 2); background: var(--dark-btn); color: var(--dark-btn-text); font-weight: 800; text-decoration: none; }
/* 106 */
.sec-consult.v106 { background: var(--bg-alt); }
.sec-consult .q106-top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr); gap: var(--q-gap); align-items: center; text-align: center; }
.sec-consult .q106-side { display: grid; justify-items: center; gap: 6px; }
.sec-consult .q106-chip { padding: 4px 14px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-size: .8rem; font-weight: 700; }
.sec-consult .q106-side b { font-size: clamp(1.1rem, 2vw, 1.5rem); overflow-wrap: anywhere; }
.sec-consult .q106-side small { color: var(--muted); }
.sec-consult .q106-bigs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 20px; margin-top: 32px; }
.sec-consult .q106-big { display: flex; align-items: center; gap: 16px; min-height: 100px; padding: 0 32px; border-radius: 28px; background: var(--brand); color: var(--brand-contrast); text-decoration: none; font-size: clamp(1.2rem, 2.4vw, 1.7rem); }
.sec-consult .q106-big + .q106-big { background: var(--text); color: var(--surface); }
.sec-consult .q106-big b { flex: 1; }
.sec-consult .q106-ic .q-ic { width: 34px; height: 34px; }
.sec-consult .q106-arr { font-size: 2rem; line-height: 1; }
/* 107 */
.sec-consult .q107-wrap { display: grid; grid-template-columns: minmax(200px, 260px) minmax(0, 1fr); gap: var(--q-gap); align-items: start; }
.sec-consult .q107-wrap.solo { grid-template-columns: minmax(0, 1fr); }
.sec-consult .q107-pillar { display: grid; gap: 12px; }
.sec-consult .q107-box { padding: 14px 4px; border-bottom: 2px solid var(--line); text-align: center; }
.sec-consult .q107-h { margin: 0 0 6px; display: flex; justify-content: center; align-items: center; gap: 6px; color: var(--brand-text); font-weight: 800; }
.sec-consult .q107-tel { font-size: 1.15rem; font-weight: 700; color: var(--text); text-decoration: none; }
.sec-consult .q107-v { margin: 0; color: var(--muted); font-size: .9rem; }
.sec-consult .q107-icons { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1px; background: var(--line); border: 1px solid var(--line); }
.sec-consult .q107-ic { display: grid; justify-items: center; gap: 4px; padding: 14px 6px; background: var(--surface); color: var(--text); text-decoration: none; font-size: .82rem; }
.sec-consult .q107-ic .q-ic { width: 26px; height: 26px; color: var(--brand-text); }
.sec-consult .q107-cta { display: block; padding: 18px; background: var(--accent); color: var(--surface); text-align: center; font-weight: 800; text-decoration: none; }
.sec-consult .q107-list { list-style: none; margin: 22px 0 0; padding: 0; border-top: 2px solid var(--text); }
.sec-consult .q107-list li { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 12px; padding: 16px 4px; border-bottom: 1px solid var(--line); }
.sec-consult .q107-list span { grid-column: 1; color: var(--muted); font-size: .9rem; }
.sec-consult .q107-list i { grid-column: 2; grid-row: 1 / span 2; align-self: center; font-style: normal; color: var(--muted); font-size: 1.3rem; }
/* 108 */
.sec-consult .q108-lab { margin: 0 0 12px; display: flex; align-items: center; gap: 8px; color: var(--brand-text); font-size: .8rem; font-weight: 800; }
.sec-consult .q108-lab i { width: 18px; height: 1px; background: currentColor; }
.sec-consult .q108-steps { list-style: none; margin: 28px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); border: 1px solid var(--line); background: var(--surface); }
.sec-consult .q108-steps li { padding: 18px 16px 22px; border-right: 1px solid var(--line); display: grid; gap: 8px; }
.sec-consult .q108-steps li:last-child { border-right: 0; }
.sec-consult .q108-steps span { color: var(--brand-text); font-size: .78rem; font-weight: 800; }
.sec-consult.v108 .q-note { background: transparent; padding: 0; color: var(--muted); max-width: 760px; }
/* 109 */
.sec-consult .q109-wrap { max-width: 900px; margin: 0 auto; }
.sec-consult .q109-box { margin: 26px 0 0; background: var(--tone-cream); border: 1px solid var(--line); }
.sec-consult .q109-box > div { padding: 20px 22px; border-bottom: 1px solid var(--line); }
.sec-consult .q109-box > div:last-child { border-bottom: 0; }
.sec-consult .q109-box dt { font-weight: 800; }
.sec-consult .q109-box dd { margin: 6px 0 0; color: var(--muted); font-size: .92rem; line-height: var(--leading); }
/* 110 */
.sec-consult .q110-head { text-align: center; }
.sec-consult .q110-lab { margin: 0 0 6px; font-size: clamp(1.1rem, 2.2vw, 1.5rem); }
.sec-consult.v110 .q-title em, .sec-consult.v112 .q-title em { color: var(--accent); }
.sec-consult .q110-mid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--q-gap); align-items: center; max-width: 900px; margin: 0 auto; }
.sec-consult .q110-mid.no-pic { grid-template-columns: minmax(0, 1fr); text-align: center; }
.sec-consult .q110-pic { margin: 0; aspect-ratio: 4 / 3; border-radius: var(--radius); overflow: hidden; transform: rotate(-2deg); }
.sec-consult .q110-pic img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sec-consult .q110-copy ul { list-style: none; margin: 16px 0 0; padding: 0; display: grid; gap: 8px; }
.sec-consult .q110-copy li { color: var(--muted); }
.sec-consult .q110-copy li b { display: inline-block; margin-right: 6px; padding: 2px 10px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-size: .82rem; }
.sec-consult.v110 .q-strip { background: var(--dark-btn); color: var(--dark-btn-text); }
.sec-consult.v110 .q-strip-btn { background: var(--dark-btn-text); color: var(--dark-btn); }
/* 111 */
.sec-consult .q111-stage { position: relative; text-align: center; padding: 0 clamp(0px, 12vw, 160px); }
.sec-consult .q111-stage > span { position: absolute; top: 50%; width: clamp(60px, 9vw, 110px); aspect-ratio: 1; border-radius: 50%; background: var(--brand-soft); }
.sec-consult .q111-d1 { left: 0; transform: translateY(-50%); }
.sec-consult .q111-d2 { right: 0; transform: translateY(-20%); background: color-mix(in srgb, var(--accent) 18%, var(--surface)) !important; }
.sec-consult .q111-in { position: relative; }
.sec-consult .q111-t { font-size: clamp(1.7rem, 4vw, 2.6rem); }
.sec-consult.v111 .q-text { max-width: 640px; margin-inline: auto; font-size: 1.05rem; }
.sec-consult.v111 .q-strip { border-radius: 0; }
/* 112 */
.sec-consult .q112-band { position: relative; overflow: hidden; padding: clamp(28px, 5vw, 56px) 20px; text-align: center; }
.sec-consult .q112-band > i { position: absolute; width: 12px; height: 12px; background: var(--accent); border-radius: 2px; opacity: .8; }
.sec-consult .q112-c1 { left: 6%; top: 20%; transform: rotate(25deg); }
.sec-consult .q112-c2 { left: 14%; bottom: 18%; border-radius: 50% !important; background: var(--brand) !important; }
.sec-consult .q112-c3 { right: 10%; top: 24%; width: 26px !important; height: 6px !important; transform: rotate(-30deg); }
.sec-consult .q112-c4 { right: 5%; bottom: 22%; border-radius: 50% !important; }
.sec-consult .q112-in { position: relative; display: grid; justify-items: center; gap: 10px; }
.sec-consult.v112 .q-title { font-size: clamp(1.4rem, 3vw, 2rem); max-width: 640px; }
.sec-consult .q112-sm { margin: 0; color: var(--muted); font-size: .85rem; }
/* 113 */
.sec-consult .q113-list { display: grid; gap: 14px; }
.sec-consult .q113-row { display: grid; grid-template-columns: minmax(0, 1fr) 200px; border: 1px solid var(--line); background: var(--surface); }
.sec-consult .q113-l { padding: 22px 24px; }
.sec-consult .q113-tag { display: inline-block; padding: 2px 8px; background: var(--brand); color: var(--brand-contrast); font-size: .75rem; font-weight: 700; }
.sec-consult .q113-row h4 { margin: 10px 0 4px; color: var(--brand-text); }
.sec-consult .q113-row p { margin: 0; color: var(--muted); font-size: .92rem; }
.sec-consult .q113-r { display: flex; flex-direction: column; justify-content: center; gap: 10px; padding: 20px; background: var(--bg-alt); }
.sec-consult .q113-r small { color: var(--muted); font-weight: 700; }
.sec-consult .q113-btn { display: flex; align-items: center; justify-content: center; min-height: 44px; background: var(--brand); color: var(--brand-contrast); font-weight: 700; text-decoration: none; }
/* 114 */
.sec-consult .q114-wrap { display: grid; grid-template-columns: minmax(160px, 1fr) minmax(0, 2.2fr) minmax(180px, 1fr); gap: 24px; align-items: start; }
.sec-consult .q114-wrap.no-pic { grid-template-columns: minmax(0, 2.2fr) minmax(180px, 1fr); }
.sec-consult .q114-pic { margin: 0; aspect-ratio: 4 / 3; overflow: hidden; border-radius: calc(var(--radius) / 2); }
.sec-consult .q114-pic img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sec-consult .q114-t { margin: 0; font-size: var(--h-card); }
.sec-consult.v114 .q-text { margin-top: 6px; font-size: .92rem; }
.sec-consult .q114-dl { margin: 16px 0 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 20px; font-size: .9rem; }
.sec-consult .q114-dl > div { display: grid; grid-template-columns: 6em minmax(0, 1fr); gap: 8px; }
.sec-consult .q114-dl dt { color: var(--muted); overflow-wrap: anywhere; }
.sec-consult .q114-dl dd { margin: 0; font-weight: 700; overflow-wrap: anywhere; }
.sec-consult .q114-price { margin: 14px 0 0; display: flex; gap: 12px; align-items: baseline; }
.sec-consult .q114-price span { color: var(--muted); font-size: .9rem; }
.sec-consult .q114-price b { color: var(--brand-text); font-size: 1.35rem; }
.sec-consult.v114 .q-note { font-size: .85rem; padding: 10px 14px; background: var(--bg-alt); }
.sec-consult .q114-side { display: grid; gap: 10px; }
.sec-consult .q114-sms { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); border: 1px solid var(--line); border-radius: calc(var(--radius) / 2); overflow: hidden; }
.sec-consult .q114-sm { display: flex; align-items: center; justify-content: center; gap: 6px; padding: 10px 8px; color: var(--text); text-decoration: none; font-size: .85rem; font-weight: 700; }
.sec-consult .q114-sm + .q114-sm { border-left: 1px solid var(--line); }
.sec-consult .q114-cta { display: flex; align-items: center; justify-content: center; min-height: 48px; border-radius: calc(var(--radius) / 2); background: var(--brand); color: var(--brand-contrast); font-weight: 800; text-decoration: none; }
/* 115 */
.sec-consult .q115-card { max-width: 760px; margin: 0 auto; padding: clamp(32px, 5vw, 56px) 24px; text-align: center; color: var(--brand-contrast); background: linear-gradient(120deg, var(--brand), color-mix(in srgb, var(--brand) 55%, var(--accent))); border-radius: var(--radius); }
.sec-consult .q115-card .q-title { color: var(--brand-contrast); }
.sec-consult .q115-card .q-text { color: var(--brand-contrast); opacity: .9; }
.sec-consult .q115-lab { margin: 0 0 8px; font-weight: 700; opacity: .9; }
.sec-consult .q115-btn { display: inline-flex; align-items: center; margin-top: 22px; min-height: var(--btn-h); padding: 0 28px; border-radius: calc(var(--radius) / 2); background: var(--surface); color: var(--brand-text); font-weight: 800; text-decoration: none; }
.sec-consult .q115-rows { list-style: none; max-width: 760px; margin: 28px auto 0; padding: 0; }
.sec-consult .q115-rows li { display: grid; grid-template-columns: 10em minmax(0, 1fr); gap: 16px; padding: 16px 6px; border-bottom: 1px solid var(--line); font-size: .92rem; }
.sec-consult .q115-k { display: flex; align-items: center; gap: 8px; font-weight: 800; }
.sec-consult .q115-v { color: var(--muted); text-align: right; overflow-wrap: anywhere; }
.sec-consult .q115-v a { color: inherit; }
/* 116 */
.sec-consult .q116-txt { margin: 0 0 20px; text-align: center; color: var(--muted); }
.sec-consult .q116-row { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 20px clamp(16px, 4vw, 48px); }
.sec-consult .q116-dot { display: grid; justify-items: center; gap: 10px; color: var(--text); text-decoration: none; font-size: .9rem; }
.sec-consult .q116-c { display: grid; place-items: center; width: clamp(88px, 11vw, 120px); aspect-ratio: 1; border-radius: 50%; background: var(--bg-alt); color: var(--text); }
.sec-consult .q116-c .q-ic { width: 40%; height: 40%; }
.sec-consult .q116-big { display: grid; place-content: center; justify-items: center; gap: 6px; width: clamp(150px, 16vw, 190px); aspect-ratio: 1; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); text-decoration: none; text-align: center; padding: 18px; box-shadow: var(--shadow-hover); }
.sec-consult .q116-big b { font-size: clamp(1.2rem, 2vw, 1.6rem); line-height: 1.2; word-break: keep-all; }
.sec-consult .q116-big small { opacity: .9; }
/* 117 */
.sec-consult .q117-list { list-style: none; margin: 24px 0 0; padding: 0; display: grid; gap: 12px; }
.sec-consult .q117-list li { display: grid; grid-template-columns: 28px minmax(0, 1fr); gap: 12px; padding: 18px 20px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
.sec-consult .q117-no { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: var(--brand-soft); color: var(--brand-text); font-size: .85rem; font-weight: 800; }
.sec-consult .q117-list p { margin: 6px 0 0; color: var(--muted); font-size: .92rem; line-height: var(--leading); }
.sec-consult .q117-note { margin: 14px 0 0; padding: 16px 20px; border-radius: var(--radius); background: color-mix(in srgb, var(--accent) 12%, var(--surface)); line-height: var(--leading); }
.sec-consult .q117-btns .q-btn { border-radius: calc(var(--radius) / 2); }
/* 118 */
.sec-consult .q118-pills { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-bottom: 24px; }
.sec-consult .q118-pill { display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surface); color: var(--text); font-size: .88rem; font-weight: 700; text-decoration: none; }
.sec-consult .q118-pill.on { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); }
.sec-consult .q118-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr)); gap: 10px; max-width: 1000px; margin: 0 auto; }
.sec-consult .q118-cell { display: grid; gap: 2px; padding: 12px 16px; border: 1px solid var(--line); border-radius: calc(var(--radius) / 2); background: var(--bg-alt); color: var(--text); text-decoration: none; }
.sec-consult .q118-cell span { color: var(--muted); font-size: .82rem; }
/* 119 */
.sec-consult .q119-wrap { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: var(--q-gap); align-items: center; }
.sec-consult .q119-wrap.no-pic { grid-template-columns: minmax(0, 1fr); }
.sec-consult.v119 .q-title { font-size: clamp(1.7rem, 3.6vw, 2.6rem); }
.sec-consult .q119-sub { margin: 18px 0 0; font-weight: 800; font-size: 1.05rem; }
.sec-consult .q119-btn { display: inline-flex; align-items: center; gap: 8px; margin-top: 28px; min-height: var(--btn-h); padding: 0 22px; background: var(--brand); color: var(--brand-contrast); font-weight: 700; text-decoration: none; border-radius: calc(var(--radius) / 3); }
.sec-consult .q119-pic { position: relative; margin: 0; padding: 0 0 0 12%; }
.sec-consult .q119-pic span { position: absolute; left: 0; right: 18%; top: 22%; bottom: 0; background: var(--brand); }
.sec-consult .q119-pic img { position: relative; width: 100%; aspect-ratio: 4 / 5; object-fit: cover; display: block; }
/* 120 */
.sec-consult .q120-wrap { display: grid; grid-template-columns: minmax(200px, 1fr) minmax(0, 3fr); gap: var(--q-gap); align-items: center; }
.sec-consult .q120-lab { margin: 0 0 8px; color: var(--accent-text); font-size: .75rem; font-weight: 800; letter-spacing: .08em; }
.sec-consult .q120-t { margin: 0; font-size: clamp(1.3rem, 2.4vw, 1.7rem); font-weight: 500; }
.sec-consult .q120-sm { margin: 8px 0 0; color: var(--muted); font-size: .82rem; }
.sec-consult .q120-cells { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr)); border: 1px solid var(--line); }
.sec-consult .q120-cell { position: relative; display: grid; align-content: start; gap: 6px; min-height: 96px; padding: 18px 36px 18px 18px; color: var(--text); text-decoration: none; border-right: 1px solid var(--line); }
.sec-consult .q120-cell:last-child { border-right: 0; }
.sec-consult .q120-cell small { color: var(--muted); font-size: .8rem; overflow-wrap: anywhere; }
.sec-consult .q120-cell i { position: absolute; right: 14px; top: 50%; transform: translateY(-50%); font-style: normal; color: var(--muted); }
/* 121 */
.sec-consult.q121-bg { background: linear-gradient(160deg, color-mix(in srgb, var(--accent) 6%, var(--surface)), var(--surface) 55%, var(--brand-soft)); }
.sec-consult .q121-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; }
.sec-consult .q121-grid.solo { grid-template-columns: minmax(0, 1fr); }
.sec-consult .q121-big { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; padding: clamp(24px, 4vw, 44px); border-radius: calc(var(--radius) * 2); background: var(--dark-bg); color: var(--dark-text); }
.sec-consult .q121-lab { margin: 0; padding: 4px 12px; border: 1px solid color-mix(in srgb, var(--dark-text) 40%, transparent); border-radius: 999px; font-size: .75rem; font-weight: 700; letter-spacing: .06em; }
.sec-consult .q121-bt { margin: 0; font-size: clamp(1.5rem, 3vw, 2.1rem); color: var(--dark-text); }
.sec-consult .q121-sm { margin: 0; color: var(--dark-muted); line-height: var(--leading); }
.sec-consult .q121-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.sec-consult .q121-chip { padding: 6px 14px; border-radius: 999px; background: color-mix(in srgb, var(--dark-text) 14%, transparent); color: var(--dark-text); font-size: .82rem; text-decoration: none; }
.sec-consult .q121-btn { margin-top: auto; display: inline-flex; align-items: center; min-height: 44px; padding: 0 22px; border-radius: 999px; background: var(--dark-btn); color: var(--dark-btn-text); font-weight: 800; text-decoration: none; }
.sec-consult .q121-side { display: grid; gap: 14px; }
.sec-consult .q121-card { padding: 20px 22px; border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); border-top: 3px solid var(--brand); }
.sec-consult .q121-card small { color: var(--brand-text); font-size: .72rem; font-weight: 800; letter-spacing: .08em; }
.sec-consult .q121-card h4 { margin: 6px 0 4px; }
.sec-consult .q121-card p { margin: 0; color: var(--muted); font-size: .88rem; }
.sec-consult .q121-foot { margin-top: 16px; display: flex; flex-wrap: wrap; gap: 8px 24px; align-items: center; justify-content: space-between; padding: 20px 24px; border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
.sec-consult .q121-foot p { margin: 0; font-weight: 700; }
.sec-consult .q121-foot small { color: var(--muted); }
/* 122 */
.sec-consult .q122-band { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); align-items: center; background: var(--bg-alt); overflow: hidden; min-height: 300px; }
.sec-consult .q122-band.no-pic { grid-template-columns: minmax(0, 1fr); }
.sec-consult .q122-pic { margin: 0; height: 100%; -webkit-mask-image: linear-gradient(90deg, #000 70%, transparent); mask-image: linear-gradient(90deg, #000 70%, transparent); }
.sec-consult .q122-pic img { width: 100%; height: 100%; min-height: 300px; object-fit: cover; display: block; }
.sec-consult .q122-copy { padding: 32px clamp(20px, 4vw, 48px); text-align: right; display: grid; justify-items: end; }
.sec-consult .q122-lab { margin: 0 0 6px; font-size: 1.05rem; letter-spacing: .4em; color: var(--muted); }
.sec-consult.v122 .q-title { font-size: clamp(1.8rem, 4vw, 3rem); }
.sec-consult .q122-sub { margin: 10px 0 0; color: var(--accent-text); font-weight: 700; }
.sec-consult .q122-btn { display: inline-flex; align-items: center; gap: 6px; margin-top: 18px; padding: 8px 16px; background: var(--text); color: var(--surface); font-weight: 800; text-decoration: none; border-radius: 4px; }
/* 123 */
.sec-consult .q123-in { max-width: 860px; }
.sec-consult .q123-lab { margin: 0 0 18px; display: flex; align-items: center; gap: 12px; font-weight: 700; color: var(--muted); }
.sec-consult .q123-lab i { width: 36px; height: 1px; background: currentColor; }
.sec-consult .q123-t { margin: 0; font-size: clamp(1.7rem, 4vw, 2.8rem); line-height: 1.35; word-break: keep-all; }
.sec-consult .q123-t em { font-style: normal; color: var(--accent); }
.sec-consult .q123-sub { margin: 20px 0 0; color: var(--muted); font-size: 1.05rem; line-height: var(--leading); }
/* 124 */
.sec-consult .q124-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.sec-consult .q124-card { background: var(--surface); border: 1px solid var(--line); overflow: hidden; }
.sec-consult .q124-card figure { margin: 0; aspect-ratio: 16 / 7; overflow: hidden; }
.sec-consult .q124-card img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sec-consult .q124-body { padding: 20px 22px 24px; }
.sec-consult .q124-meta { margin: 0; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.sec-consult .q124-chip { padding: 2px 8px; border: 1px solid var(--accent); color: var(--accent-text); font-size: .7rem; font-weight: 700; letter-spacing: .1em; }
.sec-consult .q124-n { margin-left: auto; color: var(--muted); font-size: .75rem; }
.sec-consult .q124-card h4 { margin: 12px 0 6px; }
.sec-consult .q124-card p:not(.q124-meta) { margin: 0; color: var(--muted); font-size: .9rem; line-height: var(--leading); }
.sec-consult .q124-btn { display: inline-flex; align-items: center; gap: 6px; margin-top: 18px; padding: 10px 16px; background: var(--dark-btn); color: var(--dark-btn-text); font-size: .85rem; font-weight: 800; text-decoration: none; }
@media (max-width: 720px) {
  .sec-consult .q101-wrap { grid-template-columns: minmax(0, 1fr); justify-items: start; }
  .sec-consult .q101-pic { width: 140px; }
  .sec-consult .q103-top, .sec-consult .q110-mid, .sec-consult .q119-wrap, .sec-consult .q120-wrap, .sec-consult .q121-grid, .sec-consult .q107-wrap { grid-template-columns: minmax(0, 1fr); }
  .sec-consult .q104-cloud { border-radius: 48px; margin-top: 28px; }
  .sec-consult .q104-b1 { top: -30px; } .sec-consult .q104-b2 { top: -20px; }
  .sec-consult .q106-top { grid-template-columns: minmax(0, 1fr); }
  .sec-consult .q106-top .q106-copy { order: -1; }
  .sec-consult .q106-big { min-height: 76px; padding: 0 22px; border-radius: 20px; }
  .sec-consult .q108-steps { grid-template-columns: minmax(0, 1fr); }
  .sec-consult .q108-steps li { border-right: 0; border-bottom: 1px solid var(--line); grid-template-columns: 2.4em minmax(0, 1fr); }
  .sec-consult .q108-steps li:last-child { border-bottom: 0; }
  .sec-consult .q111-stage { padding: 0; }
  .sec-consult .q111-stage > span { display: none; }
  .sec-consult .q113-row { grid-template-columns: minmax(0, 1fr); }
  .sec-consult .q113-r { flex-direction: row; align-items: center; justify-content: space-between; padding: 12px 16px; }
  .sec-consult .q113-btn { padding: 0 18px; }
  .sec-consult .q114-wrap, .sec-consult .q114-wrap.no-pic { grid-template-columns: minmax(0, 1fr); }
  .sec-consult .q114-dl { grid-template-columns: minmax(0, 1fr); }
  .sec-consult .q115-rows li { grid-template-columns: minmax(0, 1fr); gap: 4px; }
  .sec-consult .q115-v { text-align: left; }
  .sec-consult .q116-c { width: 76px; }
  .sec-consult .q116-big { width: 140px; }
  .sec-consult .q120-cell { border-right: 0; border-bottom: 1px solid var(--line); min-height: 0; }
  .sec-consult .q120-cell:last-child { border-bottom: 0; }
  .sec-consult .q122-band { grid-template-columns: minmax(0, 1fr); }
  .sec-consult .q122-pic { -webkit-mask-image: linear-gradient(180deg, #000 70%, transparent); mask-image: linear-gradient(180deg, #000 70%, transparent); }
  .sec-consult .q122-pic img { min-height: 0; aspect-ratio: 16 / 9; }
  .sec-consult .q122-copy { text-align: left; justify-items: start; }
  .sec-consult .q122-lab { letter-spacing: .15em; }
  .sec-consult .q124-grid { grid-template-columns: minmax(0, 1fr); }
}`;

// ═════════════════════════════════════════════════════════
// 팝업 101~107 (기존 팝업과 같은 닫기 방식: 체크박스)
// ═════════════════════════════════════════════════════════
const KP = '팝업';
const RP = (cluster, sd, brands = 1) => ({ kind: KP, cluster, sd, brands });
const CP = (cluster, sd, brands, by) => ({ kind: KP, cluster, sd, brands, by });
const popShell = (id, inner) => `<aside class="sec-popup v${id}"><input type="checkbox" id="pop-close" class="pop-chk" aria-label="팝업 닫기"><div class="pop-wrap">${inner}</div></aside>`;
const popX = (cls = 'py-x') => `<label for="pop-close" class="${cls}" aria-label="닫기">×</label>`;
const popToday = (cls = 'py-today') => `<label for="pop-close" class="${cls}"><span class="py-box" aria-hidden="true"></span>오늘 하루 보지 않기</label>`;
const popBtnA = (c, cls = 'py-btn', glyph = '') => (isBlank(c.props.버튼글자) ? '' : `<a class="${cls}" href="${href(c.props.버튼링크 || '#')}">${esc(c.props.버튼글자)}${glyph}</a>`);
const popPic = (c) => (isBlank(c.props.사진) ? '' : `<img src="${href(c.props.사진)}" alt="">`);
/** 카드 목록: 항목이 있으면 항목, 없으면 제목·글 한 장 */
const popCards = (c) => { const its = items(c); return its.length ? its : [{ 제목: str(c.props.제목), 글: str(c.props.글) }].filter((x) => x.제목 || x.글); };
const pLabel = (c, cls) => opt(c.props.라벨, `<span class="${cls}">${esc(c.props.라벨)}</span>`);

const POPUP = [
  // 101 (군집 2): 연한 색 카드 세 장 나란히 + 아래 닫기 줄
  { id: 101, name: '색 카드 세 장 나란히', 묶음: '카드 여러 장', usage: 1, source: 'shots/484622142d56/p0_s01.jpg', 조사: [RP(2, 2092)],
    html: (c) => {
      const cs = popCards(c).slice(0, 3);
      return popShell(101, `<div class="py-frame"><div class="py101-row">${cs.map((s) => `<article class="py101-card">${pLabel(c, 'py101-lab')}<h3>${esc(s.제목)}</h3>${opt(s.글, `<p>${esc(s.글)}</p>`)}${popBtnA(c, 'py101-btn', ' ›')}</article>`).join('')}</div><div class="py-foot py101-foot">${popToday()}${popX('py-close')}</div></div>`);
    } },
  // 102 (군집 3): 테두리 큰 카드 둘 + 아래 넓은 카드, 어두운 닫기 줄
  { id: 102, name: '큰 카드 둘 + 넓은 카드', 묶음: '카드 여러 장', usage: 1, source: 'shots/97cf8a1b287c/p0_s02.jpg', 조사: [RP(3, 5580)],
    html: (c) => {
      const cs = popCards(c);
      const two = cs.slice(0, 2);
      const wide = cs[2];
      return popShell(102, `<div class="py-frame py102-frame"><div class="py102-two">${two.map((s) => `<article class="py102-card">${pLabel(c, 'py102-lab')}<h3>${esc(s.제목)}</h3>${opt(s.글, `<p>${esc(s.글)}</p>`)}${popBtnA(c, 'py102-btn', ' ▸')}</article>`).join('')}</div>${wide ? `<article class="py102-wide"><div><h3>${esc(wide.제목)}</h3>${opt(wide.글, `<p>${esc(wide.글)}</p>`)}</div>${popBtnA(c, 'py102-btn2', ' ▸')}</article>` : ''}<div class="py-foot py102-foot">${popToday()}${popX('py-close')}</div></div>`);
    } },
  // 103 (군집 5): 어두운 창 · 머리 제목 + 작은 카드 둘 + 아래 닫기 줄
  { id: 103, name: '어두운 창 + 작은 카드', 묶음: '어두운 바탕', usage: 1, source: 'shots/f32251fefbf6/p0_s00.jpg', 조사: [RP(5, 4346)],
    html: (c) => {
      const its = items(c).slice(0, 4);
      return popShell(103, `<div class="py103-win"><div class="py103-head"><h3>${esc(c.props.제목)}</h3>${popX('py103-x')}</div><div class="py103-body">${opt(c.props.글, `<p class="py103-txt">${lines(c.props.글)}</p>`)}${its.length ? `<div class="py103-grid">${its.map((s) => `<article>${pLabel(c, 'py103-chip')}<h4>${esc(s.제목)}</h4>${opt(s.글, `<p>${esc(s.글)}</p>`)}${popBtnA(c, 'py103-btn')}</article>`).join('')}</div>` : popBtnA(c, 'py103-btn')}</div><div class="py-foot py103-foot">${popToday()}<label for="pop-close" class="py-close">닫기 ×</label></div></div>`);
    } },
  // 104 (군집 6): 굵은 색 테두리 창 · 위 색 띠 + 가운데 큰 글 + 버튼
  { id: 104, name: '굵은 색 테두리 창', 묶음: '가운데 정렬', usage: 1, source: 'shots/2df9bf6bd539/p0_s03.jpg', 조사: [RP(6, 4578)],
    html: (c) => popShell(104, `<div class="py104-win"><div class="py104-bar">${popX('py104-x')}</div><div class="py104-body">${pLabel(c, 'py104-lab')}<h3>${lines(c.props.제목)}</h3>${opt(c.props.글, `<p>${lines(c.props.글)}</p>`)}${popPic(c) ? `<div class="py104-pic">${popPic(c)}</div>` : ''}${popBtnA(c, 'py104-btn', '')}</div></div>`) },
  // 105 (군집 7): 둥근 카드 · 위 그림 머리(작은 칩) + 제목·글 + 연한 안내 줄 + 큰 알약 버튼 + 오늘 안 보기
  { id: 105, name: '그림 머리 둥근 카드', 묶음: '사진 강조', usage: 1, source: 'shots/b126d76d6119/p0_s00.jpg', 조사: [RP(7, 5112)],
    html: (c) => {
      const pic = popPic(c);
      return popShell(105, `<div class="py105-card"><div class="py105-top${pic ? '' : ' no-pic'}">${pic}${pLabel(c, 'py105-chip')}${popX('py105-x')}</div><div class="py105-body"><h3>${lines(c.props.제목)}</h3>${opt(c.props.글, `<p>${lines(c.props.글)}</p>`)}${popBtnA(c, 'py105-btn')}${popToday('py-today py105-today')}</div></div>`);
    } },
  // 106 (군집 9): 흰 창 · 머리 제목 + × / 가운데 그림(또는 글) / 아래 오늘 안 보기 + 작은 닫기 단추
  { id: 106, name: '제목 머리 창 + 닫기 단추', 묶음: '사진 강조', usage: 1, source: 'shots/1bc100e91a35/p0_s05.jpg', 조사: [RP(9, 5531)],
    html: (c) => {
      const pic = popPic(c);
      return popShell(106, `<div class="py106-win"><div class="py106-head"><h3>${esc(c.props.제목)}</h3>${popX('py106-x')}</div><div class="py106-body">${pic ? `<div class="py106-pic">${pic}</div>` : ''}${opt(c.props.글, `<p>${lines(c.props.글)}</p>`)}${popBtnA(c, 'py106-link', ' ›')}</div><div class="py106-foot">${popToday()}<label for="pop-close" class="py106-close">닫기</label></div></div>`);
    } },
  // 107 (군집 11): 영상 창 · 위 '오늘 하루 보지 않기 ×' + 16:9 어두운 화면(재생 단추)
  { id: 107, name: '영상 창 + 위 닫기 글', 묶음: '어두운 바탕', usage: 1, source: 'shots/79f61c2443b7/p0_s00.jpg', 조사: [RP(11, 8503)],
    html: (c) => {
      const pic = popPic(c);
      const face = `${pic}<span class="py107-shade" aria-hidden="true"></span><span class="py107-t"><b>${esc(c.props.제목)}</b>${opt(c.props.글, `<small>${esc(c.props.글)}</small>`)}</span><span class="py107-play">${ICON.play}</span>`;
      const screen = isBlank(c.props.버튼링크) ? `<div class="py107-screen">${face}</div>` : `<a class="py107-screen" href="${href(c.props.버튼링크)}" aria-label="${esc(c.props.버튼글자 || c.props.제목)}">${face}</a>`;
      return popShell(107, `<div class="py107-box"><div class="py107-top">${popToday('py107-today')}${popX('py107-x')}</div>${screen}</div>`);
    } },
];

const POPUP_CSS = `/* 팝업 101~107 공통 (T-137) */
.sec-popup:is(.v101,.v102,.v103,.v104,.v105,.v106,.v107) .pop-wrap { inset: 0; background: rgba(0,0,0,.55); display: flex; align-items: center; justify-content: center; padding: 16px; overflow-y: auto; }
.sec-popup:is(.v101,.v102,.v103,.v104,.v105,.v106,.v107) h3 { margin: 0; font-family: var(--font-head); line-height: 1.3; word-break: keep-all; }
.sec-popup .py-x { position: absolute; top: 10px; right: 14px; cursor: pointer; font-size: 1.5rem; line-height: 1; color: var(--muted); }
.sec-popup .py-today { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; font-size: .82rem; }
.sec-popup .py-box { width: 14px; height: 14px; border: 1px solid currentColor; border-radius: 2px; flex: none; opacity: .8; }
.sec-popup .py-close { cursor: pointer; font-size: .85rem; font-weight: 700; }
.sec-popup .py-foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.sec-popup .py-frame { width: 100%; max-height: calc(100vh - 32px); overflow-y: auto; }
/* 101 */
.sec-popup.v101 .py-frame { max-width: 900px; }
.sec-popup .py101-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 12px; }
.sec-popup .py101-card { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 26px 18px 20px; background: color-mix(in srgb, var(--brand) 8%, #ffffff); border-radius: var(--radius); text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,.25); }
.sec-popup .py101-lab { color: var(--brand-text); font-size: .85rem; font-weight: 700; }
.sec-popup .py101-card h3 { font-size: 1.35rem; color: var(--text); }
.sec-popup .py101-card p { margin: 0; color: var(--muted); font-size: .9rem; flex: 1; }
.sec-popup .py101-btn { align-self: stretch; display: flex; align-items: center; justify-content: center; min-height: 44px; border-radius: calc(var(--radius) / 2); background: var(--brand); color: var(--brand-contrast); font-weight: 800; text-decoration: none; }
.sec-popup .py101-foot { margin-top: 10px; color: #ffffff; padding: 0 4px; }
/* 102 */
.sec-popup .py102-frame { max-width: 760px; padding: 14px 14px 0; background: #ffffff; border-radius: var(--radius); overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,.35); }
.sec-popup .py102-two { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); gap: 10px; }
.sec-popup .py102-card { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 22px 16px 0; border: 2px solid var(--brand); border-radius: calc(var(--radius) / 2); text-align: center; overflow: hidden; min-height: 220px; }
.sec-popup .py102-lab { padding: 3px 12px; border: 1px solid var(--brand); border-radius: 999px; color: var(--brand-text); font-size: .78rem; font-weight: 700; }
.sec-popup .py102-card h3 { font-size: 1.4rem; color: var(--brand-text); }
.sec-popup .py102-card p { margin: 0; color: var(--muted); font-size: .9rem; flex: 1; }
.sec-popup .py102-btn { align-self: stretch; margin: 14px -16px 0; padding: 12px; background: var(--brand); color: var(--brand-contrast); font-weight: 800; text-decoration: none; }
.sec-popup .py102-wide { margin-top: 10px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 20px; padding: 16px 18px; border-radius: calc(var(--radius) / 2); background: color-mix(in srgb, var(--accent) 10%, #ffffff); }
.sec-popup .py102-wide h3 { font-size: 1.15rem; color: var(--text); }
.sec-popup .py102-wide p { margin: 4px 0 0; color: var(--muted); font-size: .88rem; }
.sec-popup .py102-btn2 { padding: 10px 18px; border-radius: calc(var(--radius) / 2); background: var(--accent); color: #ffffff; font-weight: 800; text-decoration: none; }
.sec-popup .py102-foot { margin: 14px -14px 0; padding: 10px 16px; background: #1d1f24; color: #ffffff; }
/* 103 */
.sec-popup .py103-win { width: 100%; max-width: 560px; max-height: calc(100vh - 32px); overflow-y: auto; background: var(--dark-bg); color: var(--dark-text); border-radius: var(--radius); box-shadow: 0 12px 40px rgba(0,0,0,.4); }
.sec-popup .py103-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 16px 20px; background: linear-gradient(90deg, var(--dark-surface), var(--dark-bg)); }
.sec-popup .py103-head h3 { font-size: 1.05rem; color: var(--dark-text); }
.sec-popup .py103-x { cursor: pointer; display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: var(--dark-text); color: var(--dark-bg); font-size: 1.1rem; line-height: 1; }
.sec-popup .py103-body { padding: 18px 20px; }
.sec-popup .py103-txt { margin: 0 0 14px; color: var(--dark-muted); font-size: .9rem; }
.sec-popup .py103-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 12px; }
.sec-popup .py103-grid article { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding: 16px; border-radius: calc(var(--radius) / 2); background: var(--dark-surface); }
.sec-popup .py103-chip { padding: 2px 8px; border-radius: 4px; background: var(--dark-ink); color: var(--dark-ink-contrast); font-size: .7rem; font-weight: 700; }
.sec-popup .py103-grid h4 { margin: 0; color: var(--dark-text); font-size: 1rem; }
.sec-popup .py103-grid p { margin: 0; color: var(--dark-muted); font-size: .82rem; flex: 1; }
.sec-popup .py103-btn { align-self: stretch; display: flex; justify-content: center; padding: 9px 12px; border-radius: calc(var(--radius) / 2); background: var(--dark-btn); color: var(--dark-btn-text); font-size: .85rem; font-weight: 800; text-decoration: none; }
.sec-popup .py103-foot { padding: 12px 20px; border-top: 1px solid rgba(255,255,255,.12); color: var(--dark-muted); }
/* 104 */
.sec-popup .py104-win { position: relative; width: 100%; max-width: 400px; max-height: calc(100vh - 32px); overflow-y: auto; background: #ffffff; border: 6px solid var(--accent); outline: 2px solid color-mix(in srgb, var(--accent) 50%, #ffffff); outline-offset: -12px; box-shadow: 0 10px 40px rgba(0,0,0,.35); }
.sec-popup .py104-bar { height: 44px; background: var(--accent); position: relative; }
.sec-popup .py104-x { position: absolute; right: 12px; top: 8px; cursor: pointer; color: #ffffff; font-size: 1.5rem; line-height: 1; }
.sec-popup .py104-body { display: grid; justify-items: center; gap: 12px; padding: 26px 24px 30px; text-align: center; color: #1c2330; }
.sec-popup .py104-lab { color: var(--accent-text); font-weight: 800; font-size: .9rem; }
.sec-popup .py104-body h3 { font-size: 1.6rem; font-weight: 500; color: #1c2330; }
.sec-popup .py104-body p { margin: 0; color: #4a5260; line-height: 1.7; }
.sec-popup .py104-pic img { width: 100%; display: block; border-radius: 4px; }
.sec-popup .py104-btn { display: inline-flex; align-items: center; gap: 6px; padding: 10px 22px; background: var(--accent); color: #ffffff; font-weight: 700; text-decoration: none; border-radius: 4px; }
.sec-popup .py104-btn::before { content: "▶"; font-size: .7em; }
/* 105 */
.sec-popup .py105-card { width: 100%; max-width: 360px; max-height: calc(100vh - 32px); overflow-y: auto; background: #fffdf8; border-radius: 24px; box-shadow: 0 16px 40px rgba(0,0,0,.3); }
.sec-popup .py105-top { position: relative; height: 170px; background: linear-gradient(160deg, color-mix(in srgb, var(--brand) 70%, #1c2330), var(--brand)); overflow: hidden; }
.sec-popup .py105-top img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sec-popup .py105-top.no-pic::after { content: ""; position: absolute; width: 140px; height: 140px; right: -30px; bottom: -50px; border-radius: 50%; background: rgba(255,255,255,.18); }
.sec-popup .py105-chip { position: absolute; left: 14px; top: 14px; padding: 4px 10px; border-radius: 999px; background: #ffffff; color: #1c2330; font-size: .72rem; font-weight: 800; }
.sec-popup .py105-x { position: absolute; right: 12px; top: 12px; cursor: pointer; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: #ffffff; color: #1c2330; font-size: 1.1rem; }
.sec-popup .py105-body { display: grid; gap: 12px; padding: 22px 22px 18px; color: #1c2330; }
.sec-popup .py105-body h3 { font-size: 1.3rem; color: #1c2330; }
.sec-popup .py105-body p { margin: 0; color: #5d6675; font-size: .9rem; line-height: 1.6; }
.sec-popup .py105-btn { display: flex; align-items: center; justify-content: center; min-height: 48px; margin-top: 6px; border-radius: 999px; background: linear-gradient(90deg, var(--accent), var(--brand)); color: #ffffff; font-weight: 800; text-decoration: none; box-shadow: 0 6px 16px color-mix(in srgb, var(--brand) 35%, transparent); }
.sec-popup .py105-today { color: #5d6675; }
/* 106 */
.sec-popup .py106-win { width: 100%; max-width: 420px; max-height: calc(100vh - 32px); overflow-y: auto; background: #ffffff; border-radius: calc(var(--radius) / 2); box-shadow: 0 12px 40px rgba(0,0,0,.35); color: #1c2330; }
.sec-popup .py106-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 16px 18px 12px; }
.sec-popup .py106-head h3 { font-size: 1.05rem; color: var(--brand-text); }
.sec-popup .py106-x { cursor: pointer; color: #8a919c; font-size: 1.4rem; line-height: 1; }
.sec-popup .py106-body { padding: 0 18px 16px; display: grid; gap: 10px; }
.sec-popup .py106-pic img { width: 100%; display: block; border: 1px solid #e3e6ec; }
.sec-popup .py106-body p { margin: 0; padding: 22px 16px; background: #f4f5f7; color: #4a5260; text-align: center; line-height: 1.6; }
.sec-popup .py106-link { justify-self: center; color: var(--brand-text); font-weight: 700; text-decoration: none; }
.sec-popup .py106-foot { display: flex; justify-content: space-between; align-items: center; padding: 10px 18px; border-top: 1px solid #e3e6ec; color: #5d6675; }
.sec-popup .py106-close { cursor: pointer; padding: 6px 16px; border-radius: 6px; background: var(--brand-soft); color: var(--brand-text); font-size: .85rem; font-weight: 700; }
/* 107 */
.sec-popup .py107-box { width: 100%; max-width: 720px; }
.sec-popup .py107-top { display: flex; justify-content: flex-end; align-items: center; gap: 10px; margin-bottom: 8px; color: #ffffff; }
.sec-popup .py107-today { display: inline-flex; align-items: center; cursor: pointer; font-size: .85rem; }
.sec-popup .py107-x { cursor: pointer; font-size: 1.6rem; line-height: 1; color: #ffffff; }
.sec-popup .py107-screen { position: relative; display: block; aspect-ratio: 16 / 9; background: linear-gradient(135deg, #1c2330, color-mix(in srgb, var(--brand) 45%, #1c2330)); overflow: hidden; color: #ffffff; text-decoration: none; box-shadow: 0 12px 40px rgba(0,0,0,.4); }
.sec-popup .py107-screen img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sec-popup .py107-shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,.55), rgba(0,0,0,0) 40%, rgba(0,0,0,.35)); }
.sec-popup .py107-t { position: absolute; left: 16px; top: 14px; right: 16px; display: grid; gap: 2px; }
.sec-popup .py107-t b { font-size: 1.05rem; }
.sec-popup .py107-t small { opacity: .85; }
.sec-popup .py107-play { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); display: grid; place-items: center; width: 68px; height: 68px; border-radius: 50%; background: rgba(0,0,0,.55); border: 2px solid rgba(255,255,255,.8); }
.sec-popup .py107-play .q-ic { width: 30px; height: 30px; }
@media (max-width: 720px) {
  .sec-popup .py101-card { padding: 18px 14px 14px; }
  .sec-popup .py102-card { min-height: 0; }
  .sec-popup .py105-top { height: 130px; }
  .sec-popup .py107-play { width: 52px; height: 52px; }
}`;

// ═════════════════════════════════════════════════════════
// 같은 모양 · 제외 (covered)
// ═════════════════════════════════════════════════════════
const sd = (kind, i) => SD[kind][i];
// 군집별 center_sd_id · brands (variants_r0.12.json 에서 옮겨 적음)
const SD = {
  상담신청: [6429, 6201, 4408, 5053, 1773, 6332, 1682, 4788, 5168, 1168, 565, 2246, 6476, 562, 6030, 222, 1838, 6785, 1647, 2474, 2621, 540, 560, 564, 1763, 1766, 1774, 2062, 2308, 2765, 2803, 4704, 4928, 4885, 4972, 5114, 5156, 5536, 5544, 5736, 5819, 6107, 6168, 6229, 6982, 7019, 7575, 7732, 8531, 8563, 8656, 8663, 8737, 8798, 8845],
  팝업: [6912, 345, 2092, 5580, 1127, 4346, 4578, 5112, 5258, 5531, 5894, 8503],
};
const BR = { 상담신청: [31, 13, 11, 7, 6, 5, 4, 4, 4, 3, 3, 2, 2, 2, 2], 팝업: [3, 2] };
const brandsOf = (kind, i) => BR[kind][i] ?? 1;
const cv = (kind, i, by) => (kind === K ? C : kind === KP ? CP : (cl, s, b, y) => ({ kind, cluster: cl, sd: s, brands: b, by: y }))(i, sd(kind, i), brandsOf(kind, i), by);
const 안내 = (cluster, sdId, brands, by) => ({ kind: '안내문·규정', cluster, sd: sdId, brands, by });

const covered = [
  // 상담신청 · 같은 모양 (0~14 는 T-114 가 이미 만든 모양)
  ...[[0, 5], [1, 12], [2, 8], [3, 3], [4, 17], [5, 13], [6, 15], [7, 12], [8, 17], [9, 16], [10, 14], [11, 6], [12, 18], [13, 10], [14, 3], [42, 16], [48, 5]]
    .map(([i, n]) => cv(K, i, `상담신청#${n}`)),
  // 상담신청 · 제외
  ...[[31, '팝업에 가림'], [41, '팝업에 가림'], [32, '빈 캡처'], [46, '빈 캡처'], [35, '다른 영역(팝업)'], [38, '다른 영역(팝업)'], [44, '다른 영역(팝업)'],
    [37, '다른 영역(갤러리)'], [45, '다른 영역(메인배너)'], [47, '다른 영역(강사소개)'], [49, '다른 영역(띠배너)'], [50, '다른 영역(상단메뉴)'], [51, '다른 영역(상단메뉴)']]
    .map(([i, why]) => cv(K, i, `제외:${why}`)),
  // 팝업
  cv(KP, 0, '팝업#11'), cv(KP, 1, '팝업#12'), cv(KP, 8, '팝업#12'),
  cv(KP, 4, '제외:다른 영역(영상)'), cv(KP, 10, '제외:빈 캡처'),
  // 안내문·규정 (세 군집 모두 T-104 1단계 안내문 1~3 과 같음)
  안내(0, 909, 2, '안내문#1'), 안내(1, 1777, 1, '안내문#2'), 안내(2, 8619, 1, '안내문#3'),
];

export default {
  blocks: [],
  shapes: [
    { type: '상담신청', variants: CONSULT, css: CONSULT_CSS },
    { type: '팝업', variants: POPUP, css: POPUP_CSS },
  ],
  covered,
};
