// 5단계 보조 블록: 카카오·톡톡 상담 · 영상 · 자료실 · 팝업 · 상담 폼
import { esc, safeUrl, isBlank } from '../util.js';
import { list, titleInputs, head, youtubeId, pinFirst } from './parts.js';
import { paramVariant, paramClasses } from './variants.js';

// ───────── 새 변형 도우미 (T-47) ─────────
// 분석 자료(variants.json)의 묶음을 변형으로 옮길 때 쓴다. usage = 그 묶음의 사이트 수, source = 자료 위치.
// 실제 사진·문구·로고는 쓰지 않는다: 사진 칸은 연한 자리표시(ph)만 쓴다.
export const ph = (cls = '', text = '') => `<div class="ph ${cls}" aria-hidden="true">${text}</div>`;
export const bgStyle = (url) => (isBlank(url) ? '' : ` style="background-image:url('${esc(safeUrl(url))}')"`);
// 상담 신청 폼 변형: 항목은 기존 field()로 그리고, 안내 앵커(#consult-form)를 맞춘다.
const newForm = (c, cls, labelled = false) => {
  const action = isBlank(c.props.보낼주소) ? '#' : safeUrl(c.props.보낼주소);
  const guard = isBlank(c.props.보낼주소) ? ` onsubmit="alert('상담 접수처가 아직 정해지지 않았습니다. 전화로 문의해 주세요.');return false"` : '';
  return `<form class="fm ${cls}" method="post" action="${esc(action)}"${guard}>${list(c.props.항목).map((k) => field(k, k, labelled ? 2 : 1)).join('')}<button class="a-btn fill" type="submit">${esc(c.props.버튼글자)}</button></form>`;
};
const formVariant = ({ id, name, usage, source, params = {}, body }) => ({
  ...paramVariant({ id, name, usage, source, params, body }),
  html: (c) => c.wrap(body(c), paramClasses(params), '', 'consult-form'),
});

// ───────── 카카오·톡톡 상담 ─────────
const kakaoBtn = (c) => `<a class="kk-btn" href="${esc(safeUrl(c.academy.카카오채널))}" rel="noopener"><span class="kk-ic">💬</span>${esc(c.props.버튼글자)}</a>`;
export const 카카오상담 = {
  type: '카카오상담', kind: 'section', slug: 'kakao', label: '카카오·톡톡 상담',
  inputs: {
    제목: { label: '제목', type: 'text', default: '카카오톡으로 편하게 상담하세요' },
    글: { label: '안내 글', type: 'longtext', default: '채널을 추가하고 궁금한 점을 바로 물어보세요.' },
    버튼글자: { label: '버튼 글자', type: 'text', default: '카카오톡 상담' },
  },
  emptyWhen: (p, v, academy) => isBlank(academy?.카카오채널), emptyReason: '카카오채널 주소가 없습니다 (학원.json의 "카카오채널")',
  variants: [
    { id: 1, name: '노란 띠', html: (c) => c.wrap(`<div class="kk-in"><div><strong>${esc(c.props.제목)}</strong><span>${esc(c.props.글)}</span></div>${kakaoBtn(c)}</div>`) },
    { id: 2, name: '떠 있는 버튼', html: (c) => `<aside class="sec-kakao v2">${kakaoBtn(c)}</aside>` },
    { id: 3, name: '카드', html: (c) => c.wrap(`<div class="kk-card"><h3>${esc(c.props.제목)}</h3><p>${esc(c.props.글)}</p>${kakaoBtn(c)}</div>`) },
    paramVariant({ id: 4, name: '어두운 바탕 가운데', usage: 2, source: 'variants.json kakao-01',
      params: { align: 'center' }, body: (c) => `<div class="kk-dark"><strong>${esc(c.props.제목)}</strong><span>${esc(c.props.글)}</span>${kakaoBtn(c)}</div>` }),
    paramVariant({ id: 5, name: '카드 없는 한 줄', usage: 1, source: 'variants.json kakao-05',
      params: { card: 'plain', align: 'left', bg: 'plain' }, body: (c) => `<div class="kk-line"><div><strong>${esc(c.props.제목)}</strong><span>${esc(c.props.글)}</span></div>${kakaoBtn(c)}</div>` }),
    paramVariant({ id: 6, name: '왼쪽 평평한 카드', usage: 6, source: 'variants.json kakao-02·03·04',
      params: { card: 'plain', align: 'left', bg: 'plain' }, body: (c) => `<div class="kk-flat"><h3>${esc(c.props.제목)}</h3><p>${esc(c.props.글)}</p>${kakaoBtn(c)}</div>` }),
    paramVariant({ id: 7, name: '연한 띠 (배경 사진 자리)', usage: 2, source: 'variants.json kakao-08·09',
      params: { card: 'plain', align: 'left', bg: 'tint' }, body: (c) => `<div class="kk-band"><div><strong>${esc(c.props.제목)}</strong><span>${esc(c.props.글)}</span></div>${kakaoBtn(c)}</div>` }),
  ],
  css: `.kk-btn { display: inline-flex; align-items: center; gap: .5em; background: #fee500; color: #191919; font-weight: 700; padding: .7em 1.4em; border-radius: var(--radius); text-decoration: none; white-space: nowrap; }
.sec-kakao.v1 { background: #fee500; color: #191919; padding-top: 24px; padding-bottom: 24px; }
.sec-kakao.v1 .kk-in { display: flex; flex-wrap: wrap; gap: 14px 28px; align-items: center; justify-content: space-between; }
.sec-kakao.v1 strong { display: block; font-size: 1.25rem; }
.sec-kakao.v1 .kk-btn { background: #191919; color: #fee500; }
.sec-kakao.v2 { position: fixed; left: 16px; bottom: 16px; z-index: 30; }
.sec-kakao.v2 .kk-btn { box-shadow: 0 4px 14px rgba(0,0,0,.25); }
.sec-kakao.v3 .kk-card { max-width: 560px; margin: 0 auto; text-align: center; border: 2px solid #fee500; border-radius: var(--radius); padding: 32px 24px; box-shadow: var(--shadow); }
.sec-kakao.v3 h3 { margin: 0 0 .4em; }
.sec-kakao.v4 { background: #222; color: #fff; text-align: center; padding-top: 40px; padding-bottom: 40px; }
.sec-kakao.v4 .kk-dark { display: grid; gap: 10px; justify-items: center; }
.sec-kakao.v4 strong { font-size: 1.3rem; }
.sec-kakao.v4 span { color: #cfcfcf; }
.sec-kakao.v5 .kk-line { display: flex; flex-wrap: wrap; gap: 14px 24px; align-items: center; justify-content: space-between; padding: 16px 0; border-bottom: 1px solid var(--line); }
.sec-kakao.v5 strong { display: block; }
.sec-kakao.v5 span { color: var(--muted); }
.sec-kakao.v6 .kk-flat { max-width: 640px; margin: 0 auto; text-align: left; border: 1px solid var(--line); border-radius: var(--radius); padding: 24px; }
.sec-kakao.v6 h3 { margin: 0 0 .3em; }
.sec-kakao.v6 p { margin: 0 0 1em; color: var(--muted); }
.sec-kakao.v7 .kk-band { display: flex; flex-wrap: wrap; gap: 14px 24px; align-items: center; justify-content: space-between; background: linear-gradient(120deg, var(--brand-soft), #fff); border-radius: var(--radius); padding: 22px 26px; }
.sec-kakao.v7 strong { display: block; font-size: 1.15rem; }
.sec-kakao.v7 span { color: var(--muted); }`,
};

// ───────── 영상 ─────────
// 항목: 유튜브 주소 문자열 또는 {주소, 제목}
const videos = (p) => list(p.항목).map((v) => (typeof v === 'string' ? { 주소: v, 제목: '' } : v)).filter((v) => !isBlank(v.주소));
const videoBox = (v) => {
  const id = youtubeId(v.주소);
  const title = esc(v.제목 || '수업 영상');
  return id
    ? `<div class="vd"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${title}" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`
    : `<a class="vd vd-link" href="${esc(safeUrl(v.주소))}" rel="noopener">▶ ${title}</a>`;
};
export const 영상 = {
  type: '영상', kind: 'section', slug: 'video', label: '영상',
  inputs: { ...titleInputs('영상으로 보는 수업'), 항목: { label: '영상 목록 [유튜브 주소 또는 {주소, 제목}]', type: 'list', default: '{학원.영상}' } },
  emptyWhen: (p) => videos(p).length === 0, emptyReason: '영상이 하나도 없습니다 (학원.json의 "영상"이 비어 있음)',
  variants: [
    { id: 1, name: '하나 크게', html: (c) => c.wrap(`${head(c)}<div class="vd-one">${videoBox(videos(c.props)[0])}</div>`) },
    { id: 2, name: '여러 개', html: (c) => c.wrap(`${head(c)}<div class="vd-grid">${videos(c.props).map((v) => `<figure>${videoBox(v)}${v.제목 ? `<figcaption>${esc(v.제목)}</figcaption>` : ''}</figure>`).join('')}</div>`) },
    paramVariant({ id: 3, name: '다섯 칸 썸네일', usage: 4, source: 'variants.json video-03',
      body: (c) => `${head(c)}<div class="vd-five">${videos(c.props).map((v) => `<figure>${videoBox(v)}</figure>`).join('')}</div>` }),
    paramVariant({ id: 4, name: '배경 띠 한 편', usage: 4, source: 'variants.json video-02',
      params: { card: 'plain', align: 'left' }, body: (c) => `<div class="vd-band">${head(c)}${videos(c.props).slice(0, 1).map(videoBox).join('')}</div>` }),
    paramVariant({ id: 5, name: '두 칸 격자', usage: 3, source: 'variants.json video-05',
      params: { cols: 2, card: 'plain', align: 'left', bg: 'plain' }, body: (c) => `${head(c)}<div class="vd-grid2">${videos(c.props).map((v) => `<figure>${videoBox(v)}${v.제목 ? `<figcaption>${esc(v.제목)}</figcaption>` : ''}</figure>`).join('')}</div>` }),
    paramVariant({ id: 6, name: '사진 옆 한 편', usage: 3, source: 'variants.json video-06',
      params: { photo: 'side', card: 'plain', align: 'left', bg: 'plain' }, body: (c) => `${head(c)}<div class="tc vd-side">${videos(c.props).slice(0, 1).map(videoBox).join('')}<div>${videos(c.props).slice(0, 1).map((v) => `<h3>${esc(v.제목 || '수업 영상')}</h3>`).join('')}</div></div>` }),
    paramVariant({ id: 7, name: '제목만 목록', usage: 3, source: 'variants.json video-04',
      params: { card: 'plain', align: 'left' }, body: (c) => `${head(c)}<ul class="vd-titles">${videos(c.props).map((v) => `<li><a href="${esc(safeUrl(v.주소))}" rel="noopener">▶ ${esc(v.제목 || '수업 영상')}</a></li>`).join('')}</ul>` }),
    paramVariant({ id: 8, name: '연한 바탕 가운데', usage: 2, source: 'variants.json video-08',
      params: { align: 'center', bg: 'tint' }, body: (c) => `${head(c)}<div class="vd-one">${videos(c.props).slice(0, 1).map(videoBox).join('')}</div>` }),
    paramVariant({ id: 9, name: '어두운 두 칸', usage: 2, source: 'variants.json video-09',
      params: { cols: 2, card: 'plain', align: 'left' }, body: (c) => `${head(c)}<div class="vd-grid2">${videos(c.props).map(videoBox).join('')}</div>` }),
    paramVariant({ id: 10, name: '어두운 제목 목록', usage: 2, source: 'variants.json video-10',
      params: { card: 'plain', align: 'left' }, body: (c) => `${head(c)}<ul class="vd-titles">${videos(c.props).map((v) => `<li><a href="${esc(safeUrl(v.주소))}" rel="noopener">▶ ${esc(v.제목 || '수업 영상')}</a></li>`).join('')}</ul>` }),
    paramVariant({ id: 11, name: '네 칸 격자', usage: 2, source: 'variants.json video-11',
      params: { cols: 4, card: 'plain', align: 'left' }, body: (c) => `${head(c)}<div class="vd-grid4">${videos(c.props).map((v) => `<figure>${videoBox(v)}${v.제목 ? `<figcaption>${esc(v.제목)}</figcaption>` : ''}</figure>`).join('')}</div>` }),
    paramVariant({ id: 12, name: '세 칸 격자', usage: 2, source: 'variants.json video-12',
      params: { cols: 3, card: 'plain', align: 'left', bg: 'plain' }, body: (c) => `${head(c)}<div class="vd-grid3">${videos(c.props).map((v) => `<figure>${videoBox(v)}${v.제목 ? `<figcaption>${esc(v.제목)}</figcaption>` : ''}</figure>`).join('')}</div>` }),
  ],
  css: `.sec-video .vd { position: relative; aspect-ratio: 16/9; border-radius: var(--radius); overflow: hidden; background: #000; }
.sec-video .vd iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.sec-video .vd-link { display: flex; align-items: center; justify-content: center; color: #fff; text-decoration: none; font-weight: 700; }
.sec-video .vd-one { max-width: 860px; margin: 0 auto; }
.sec-video .vd-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px; }
.sec-video figure { margin: 0; }
.sec-video figcaption { margin-top: 6px; color: var(--muted); font-size: .9rem; }
.sec-video .vd-five { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }
.sec-video.v3 figure { margin: 0; }
.sec-video.v4 .vd-band { background: linear-gradient(120deg, var(--brand-soft), #f4f4f4); border-radius: var(--radius); padding: 32px; }
.sec-video.v4 .vd-band .sec-head { margin-bottom: 1rem; }
.sec-video.v4 .vd-band .vd { max-width: 860px; margin: 0 auto; }
.sec-video .vd-grid2, .sec-video .vd-grid3, .sec-video .vd-grid4 { display: grid; gap: 20px; }
.sec-video .vd-grid2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.sec-video .vd-grid3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.sec-video .vd-grid4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.sec-video.v6 .vd-side { display: flex; gap: 24px; align-items: center; }
.sec-video.v6 .vd-side .vd { width: 60%; flex: none; }
.sec-video.v6 h3 { margin: 0; }
.sec-video .vd-titles { list-style: none; margin: 0; padding: 0; border-top: 2px solid var(--text); }
.sec-video .vd-titles li { padding: 12px 4px; border-bottom: 1px solid var(--line); }
.sec-video .vd-titles a { color: inherit; text-decoration: none; font-weight: 600; }
.sec-video.v8 .vd-one { max-width: 860px; margin: 0 auto; }
.sec-video.v8 { background: var(--brand-soft); }
.sec-video.v9 { background: #161616; color: #fff; }
.sec-video.v9 figcaption, .sec-video.v9 .sec-head p { color: #bbb; }
.sec-video.v10 { background: #161616; color: #fff; }
.sec-video.v10 .vd-titles { border-top-color: #fff; }
.sec-video.v10 .vd-titles li { border-bottom-color: #333; }
.sec-video.v10 .vd-titles a { color: #fff; }`,
};

// ───────── 자료실·커뮤니티 ─────────
// 항목: {제목, 날짜, 글, 링크, 첨부, 고정}
const posts = (p) => pinFirst(list(p.항목).map((n) => (typeof n === 'string' ? { 제목: n } : n))).slice(0, Number(p.개수) || 10);
const postLink = (n, inner) => (isBlank(n.링크) ? inner : `<a href="${esc(safeUrl(n.링크))}">${inner}</a>`);
export const 자료실 = {
  type: '자료실', kind: 'section', slug: 'board', label: '자료실·커뮤니티',
  inputs: {
    ...titleInputs('자료실'),
    항목: { label: '게시글 목록 [{제목, 날짜, 글, 링크, 첨부, 고정}]', type: 'list', default: '{학원.자료}' },
    개수: { label: '보여줄 개수', type: 'number', default: 10 },
  },
  emptyWhen: (p) => list(p.항목).length === 0, emptyReason: '게시글이 하나도 없습니다 (학원.json의 "자료"가 비어 있음)',
  variants: [
    { id: 1, name: '목록', html: (c) => c.wrap(`${head(c)}<ul class="bd-list">${posts(c.props).map((n) => `<li>${postLink(n, `<span>${n.고정 ? '<span class="pin-tag">고정</span>' : ''}${esc(n.제목)}${isBlank(n.첨부) ? '' : ` <span class="clip" title="첨부 있음">📎 ${esc(n.첨부)}</span>`}</span>`)}<time>${esc(n.날짜 ?? '')}</time></li>`).join('')}</ul>`) },
    { id: 2, name: '카드', html: (c) => c.wrap(`${head(c)}<div class="bd-cards">${posts(c.props).map((n) => `<article>${postLink(n, `<time>${esc(n.날짜 ?? '')}</time><h4>${esc(n.제목)}</h4>${isBlank(n.글) ? '' : `<p>${esc(n.글)}</p>`}${isBlank(n.첨부) ? '' : `<span class="clip">📎 ${esc(n.첨부)}</span>`}`)}</article>`).join('')}</div>`) },
    paramVariant({ id: 3, name: '날짜 먼저 목록', usage: 16, source: 'variants.json board-01',
      params: { card: 'plain', align: 'left' }, body: (c) => `${head(c)}<ul class="bd-date">${posts(c.props).map((n) => `<li>${postLink(n, `<time>${esc(n.날짜 ?? '')}</time><span>${n.고정 ? '<span class="pin-tag">고정</span>' : ''}${esc(n.제목)}</span>`)}</li>`).join('')}</ul>` }),
    paramVariant({ id: 4, name: '연한 띠 목록', usage: 15, source: 'variants.json board-02·08',
      params: { card: 'plain', align: 'left' }, body: (c) => `${head(c)}<ul class="bd-band">${posts(c.props).map((n) => `<li>${postLink(n, `<span>${n.고정 ? '<span class="pin-tag">고정</span>' : ''}${esc(n.제목)}${isBlank(n.첨부) ? '' : ` <span class="clip">📎 ${esc(n.첨부)}</span>`}</span><time>${esc(n.날짜 ?? '')}</time>`)}</li>`).join('')}</ul>` }),
    paramVariant({ id: 5, name: '흰 바탕 번호 목록', usage: 7, source: 'variants.json board-03',
      params: { card: 'plain', align: 'left', bg: 'plain' }, body: (c) => `${head(c)}<ol class="bd-num">${posts(c.props).map((n) => `<li>${postLink(n, `<span>${esc(n.제목)}</span><time>${esc(n.날짜 ?? '')}</time>`)}</li>`).join('')}</ol>` }),
    paramVariant({ id: 6, name: '사진 옆 카드 목록', usage: 6, source: 'variants.json board-04',
      params: { photo: 'side', card: 'plain', align: 'left', bg: 'plain' }, body: (c) => `${head(c)}<div class="bd-side">${posts(c.props).map((n) => `<article class="tc">${ph('', '')}<div>${postLink(n, `<h4>${esc(n.제목)}</h4>`)}<time>${esc(n.날짜 ?? '')}</time></div></article>`).join('')}</div>` }),
    paramVariant({ id: 7, name: '두 칸 연한 띠', usage: 5, source: 'variants.json board-05',
      params: { cols: 2, card: 'plain', align: 'left' }, body: (c) => `${head(c)}<div class="bd-grid">${posts(c.props).map((n) => `<article class="tc bd-tint">${postLink(n, `<time>${esc(n.날짜 ?? '')}</time><h4>${esc(n.제목)}</h4>`)}</article>`).join('')}</div>` }),
    paramVariant({ id: 8, name: '네 칸 격자', usage: 5, source: 'variants.json board-06',
      params: { cols: 4, card: 'plain', align: 'left', bg: 'plain' }, body: (c) => `${head(c)}<div class="bd-grid">${posts(c.props).map((n) => `<article class="tc">${postLink(n, `<time>${esc(n.날짜 ?? '')}</time><h4>${esc(n.제목)}</h4>`)}</article>`).join('')}</div>` }),
    paramVariant({ id: 9, name: '그림자 카드 줄', usage: 3, source: 'variants.json board-07',
      params: { card: 'card', align: 'left', bg: 'plain' }, body: (c) => `${head(c)}<div class="bd-stack">${posts(c.props).map((n) => `<article class="tc bd-shadow">${postLink(n, `<time>${esc(n.날짜 ?? '')}</time><h4>${esc(n.제목)}</h4>${isBlank(n.글) ? '' : `<p>${esc(n.글)}</p>`}`)}</article>`).join('')}</div>` }),
    paramVariant({ id: 10, name: '두 칸 가운데 연한 바탕', usage: 2, source: 'variants.json board-09',
      params: { cols: 2, align: 'center', bg: 'tint' }, body: (c) => `${head(c)}<div class="bd-grid">${posts(c.props).map((n) => `<article class="tc">${postLink(n, `<h4>${esc(n.제목)}</h4><time>${esc(n.날짜 ?? '')}</time>`)}</article>`).join('')}</div>` }),
    paramVariant({ id: 11, name: '세 칸 격자', usage: 2, source: 'variants.json board-10',
      params: { cols: 3, card: 'plain', align: 'left', bg: 'plain' }, body: (c) => `${head(c)}<div class="bd-grid">${posts(c.props).map((n) => `<article class="tc">${postLink(n, `<time>${esc(n.날짜 ?? '')}</time><h4>${esc(n.제목)}</h4>`)}</article>`).join('')}</div>` }),
  ],
  css: `.sec-board time { color: var(--muted); font-size: .88rem; white-space: nowrap; }
.sec-board .pin-tag { display: inline-block; vertical-align: middle; }
@media (max-width: 760px) { .sec-board .pin-tag, .sec-board .clip { display: inline-block; vertical-align: middle; white-space: nowrap; } .sec-board .clip { margin-left: 6px; } }
.sec-board .bd-list { list-style: none; margin: 0; padding: 0; border-top: 2px solid var(--text); }
.sec-board .bd-list li { display: flex; justify-content: space-between; gap: 16px; padding: 14px 4px; border-bottom: 1px solid var(--line); }
.sec-board .bd-list a, .sec-board .bd-cards a { text-decoration: none; display: contents; }
.sec-board .pin-tag { background: var(--brand); color: var(--brand-contrast); font-size: .75rem; padding: 2px 8px; border-radius: 99px; margin-right: 8px; }
.sec-board .clip { color: var(--muted); font-size: .85rem; }
.sec-board .bd-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 20px; }
.sec-board .bd-cards article { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 20px; }
.sec-board .bd-cards a { display: block; }
.sec-board .bd-cards h4 { margin: .3em 0; }
.sec-board .bd-cards p { margin: 0 0 .5em; color: var(--muted); }
.sec-board .bd-date a, .sec-board .bd-band a, .sec-board .bd-num a, .sec-board .bd-side a, .sec-board .bd-grid a, .sec-board .bd-stack a { color: inherit; text-decoration: none; }
.sec-board .bd-date { list-style: none; margin: 0; padding: 0; }
.sec-board .bd-date li { display: grid; grid-template-columns: 7em 1fr; gap: 12px; padding: 12px 4px; border-bottom: 1px dashed var(--line); }
.sec-board .bd-date time { color: var(--brand); font-weight: 700; }
.sec-board .bd-band { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.sec-board .bd-band li { display: flex; justify-content: space-between; gap: 16px; background: var(--brand-soft); border-radius: calc(var(--radius) / 2); padding: 12px 16px; }
.sec-board .bd-num { margin: 0; padding-left: 1.6em; border-top: 2px solid var(--text); }
.sec-board .bd-num li { padding: 12px 6px; border-bottom: 1px solid var(--line); }
.sec-board .bd-num li::marker { color: var(--brand); font-weight: 800; }
.sec-board .bd-side { display: grid; gap: 14px; }
.sec-board .bd-side .tc { display: flex; gap: 16px; align-items: center; border-bottom: 1px solid var(--line); padding-bottom: 14px; }
.sec-board .bd-side h4 { margin: .2em 0; }
.sec-board .bd-side .ph { background: linear-gradient(135deg, var(--brand-soft), #eef1f5); border-radius: var(--radius); }
.sec-board .bd-grid { display: grid; gap: 16px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.sec-board .bd-grid .tc { padding: 14px 4px; border-top: 2px solid var(--text); }
.sec-board .bd-grid h4 { margin: .3em 0 0; }
.sec-board .bd-tint { background: linear-gradient(120deg, var(--brand-soft), #fff); border-radius: var(--radius); padding: 18px; border-top: 0; }
.sec-board .bd-stack { display: grid; gap: 14px; }
.sec-board .bd-shadow { background: var(--surface); border-radius: var(--radius); box-shadow: var(--shadow); padding: 18px 22px; }
.sec-board .bd-shadow h4 { margin: .2em 0; }
.sec-board .bd-shadow p { margin: 0; color: var(--muted); }`,
};

// ───────── 팝업 ─────────
export const 팝업 = {
  type: '팝업', kind: 'section', slug: 'popup', label: '팝업',
  inputs: {
    제목: { label: '제목', type: 'text', default: '겨울방학 특강 접수 중' },
    글: { label: '내용', type: 'longtext' },
    사진: { label: '사진(선택)', type: 'image' },
    버튼글자: { label: '버튼 글자(비우면 버튼 없음)', type: 'text', default: '자세히 보기' },
    버튼링크: { label: '버튼 이동할 곳', type: 'link', default: '#consult' },
  },
  variants: [
    { id: 1, name: '가운데', html: (c) => popup(c, 'center'), usage: 36, source: '수집 515곳 중 36곳 배치 참고(가운데 사진 위 팝업)' },
    { id: 2, name: '아래 띠', html: (c) => popup(c, 'bar') },
    { id: 3, name: '사진 옆 어두운 바탕', usage: 12, source: 'variants.json popup-02', html: (c) => popNew(c, 3, 'pn-side', { fig: `<div class="pn-fig">${photoOrPh(c)}</div>` }) },
    { id: 4, name: '배경 사진 카드', usage: 10, source: 'variants.json popup-03·04·10', html: (c) => popNew(c, 4, 'pn-bg', { cardAttr: bgStyle(popPhoto(c)), fig: '' }) },
    { id: 5, name: '어두운 아래 띠(글자만)', usage: 3, source: 'variants.json popup-05', html: (c) => popNew(c, 5, 'pn-bar', { fig: '' }) },
    { id: 6, name: '사진 옆 흰 카드', usage: 2, source: 'variants.json popup-08', html: (c) => popNew(c, 6, 'pn-side-w', { fig: `<div class="pn-fig">${photoOrPh(c)}</div>` }) },
    { id: 7, name: '오른쪽 아래 작은 창', usage: 2, source: 'variants.json popup-12', html: (c) => popNew(c, 7, 'pn-corner') },
    { id: 8, name: '왼쪽 아래 작은 창', usage: 3, source: 'variants.json popup-06', html: (c) => popNew(c, 8, 'pn-left') },
    { id: 9, name: '사진 배경 카드 (왼쪽)', usage: 4, source: 'variants.json popup-07·09', html: (c) => popNew(c, 9, 'pn-bg-left', { cardAttr: bgStyle(popPhoto(c)), fig: '' }) },
    { id: 10, name: '가운데 작은 카드', usage: 2, source: 'variants.json popup-11', html: (c) => popNew(c, 10, 'pn-mini') },
  ],
  css: `.sec-popup .pop-chk { position: absolute; opacity: 0; pointer-events: none; }
.sec-popup .pop-chk:checked ~ .pop-wrap { display: none; }
.sec-popup .pop-wrap { position: fixed; z-index: 50; }
.sec-popup.v1 .pop-wrap { inset: 0; background: rgba(0,0,0,.5); display: flex; align-items: center; justify-content: center; padding: 20px; }
.sec-popup .pop-card { background: #fff; border-radius: var(--radius); box-shadow: 0 10px 40px rgba(0,0,0,.3); max-width: 420px; width: 100%; padding: 24px; position: relative; }
.sec-popup .pop-card img { width: 100%; border-radius: calc(var(--radius) / 2); margin-bottom: 12px; }
.sec-popup .pop-card h3 { margin: 0 0 .3em; }
.sec-popup .pop-card p { margin: 0 0 1em; color: var(--muted); }
.sec-popup .pop-x { position: absolute; top: 8px; right: 12px; cursor: pointer; font-size: 1.4rem; line-height: 1; color: var(--muted); }
.sec-popup.v2 .pop-wrap { left: 0; right: 0; bottom: 0; }
.sec-popup.v2 .pop-card { max-width: none; border-radius: 0; display: flex; flex-wrap: wrap; gap: 8px 20px; align-items: center; padding: 14px 52px 14px 20px; }
.sec-popup.v2 .pop-card img { display: none; }
.sec-popup.v2 .pop-card h3, .sec-popup.v2 .pop-card p { margin: 0; }
.sec-popup .pn-ph { background: linear-gradient(135deg, var(--brand-soft), #eef1f5); border-radius: calc(var(--radius) / 2); margin-bottom: 12px; aspect-ratio: 4/3; }
.sec-popup.v3 .pop-wrap, .sec-popup.v6 .pop-wrap { inset: 0; background: rgba(0,0,0,.6); display: flex; align-items: center; justify-content: center; padding: 20px; }
.sec-popup.v3 .pop-card { display: flex; flex-wrap: wrap; gap: 14px 20px; align-items: center; max-width: 720px; }
.sec-popup.v3 .pn-fig { width: 42%; flex: none; }
.sec-popup.v3 .pn-fig img, .sec-popup.v3 .pn-ph { width: 100%; aspect-ratio: 1/1; object-fit: cover; margin: 0; border-radius: calc(var(--radius) / 2); }
.sec-popup.v3 .pop-card > :not(.pn-fig):not(.pop-x) { flex: 1 1 45%; min-width: 0; }
.sec-popup.v4 .pop-wrap { inset: 0; background: rgba(0,0,0,.55); display: flex; align-items: center; justify-content: center; padding: 20px; }
.sec-popup.v4 .pop-card { background-color: #1f232b; background-size: cover; background-position: center; color: #fff; max-width: 520px; min-height: 280px; display: flex; flex-direction: column; justify-content: flex-end; }
.sec-popup.v4 .pop-card h3, .sec-popup.v4 .pop-card p { color: #fff; }
.sec-popup.v4 .pop-card p { color: #ddd; }
.sec-popup.v4 .pop-x { color: #fff; }
.sec-popup.v5 .pop-wrap { left: 0; right: 0; bottom: 0; }
.sec-popup.v5 .pop-card { max-width: none; border-radius: 0; background: #1d1f24; color: #fff; box-shadow: none; display: flex; flex-wrap: wrap; gap: 6px 20px; align-items: center; padding: 16px 52px 16px 20px; }
.sec-popup.v5 .pop-card h3, .sec-popup.v5 .pop-card p { margin: 0; color: #fff; }
.sec-popup.v5 .pop-card p { color: #bbb; }
.sec-popup.v5 .pop-x { color: #fff; }
.sec-popup.v6 .pop-wrap { left: 50%; right: auto; top: auto; bottom: 16px; transform: translateX(-50%); width: calc(100% - 32px); max-width: 560px; }
.sec-popup.v6 .pop-card { max-width: none; display: flex; flex-wrap: wrap; gap: 12px 16px; align-items: center; box-shadow: 0 8px 28px rgba(0,0,0,.25); }
.sec-popup.v6 .pn-fig { width: 36%; flex: none; }
.sec-popup.v6 .pn-fig img, .sec-popup.v6 .pn-ph { width: 100%; aspect-ratio: 3/4; object-fit: cover; margin: 0; }
.sec-popup.v6 .pop-card > :not(.pn-fig):not(.pop-x) { flex: 1 1 45%; min-width: 0; }
.sec-popup.v6 .pop-card h3, .sec-popup.v6 .pop-card p { margin: 0 0 .4em; }
.sec-popup.v7 .pop-wrap { left: auto; top: auto; right: 16px; bottom: 16px; }
.sec-popup.v7 .pop-card { max-width: 300px; box-shadow: 0 8px 28px rgba(0,0,0,.25); }
.sec-popup.v8 .pop-wrap { left: 16px; right: auto; top: auto; bottom: 16px; }
.sec-popup.v8 .pop-card { max-width: 300px; text-align: left; box-shadow: 0 8px 28px rgba(0,0,0,.25); }
.sec-popup.v9 .pop-wrap { inset: 0; background: rgba(0,0,0,.5); display: flex; align-items: center; justify-content: center; padding: 20px; }
.sec-popup.v9 .pop-card { background-color: #1f232b; background-size: cover; background-position: center; color: #fff; max-width: 480px; min-height: 240px; display: flex; flex-direction: column; justify-content: flex-end; }
.sec-popup.v9 .pop-card h3, .sec-popup.v9 .pop-card p { color: #fff; }
.sec-popup.v9 .pop-x { color: #fff; }
.sec-popup.v10 .pop-wrap { left: 50%; top: 50%; transform: translate(-50%, -50%); }
.sec-popup.v10 .pop-card { max-width: 300px; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,.25); }`,
};
// 새 팝업 모양(T-47): 기존 팝업과 같은 닫기 방식(체크박스)을 쓰고, 모양 클래스(mod)로 자리·바탕만 바꾼다.
const popPhoto = (c) => (isBlank(c.props.사진) ? '' : c.props.사진);
const photoOrPh = (c) => (isBlank(c.props.사진) ? ph('pn-ph') : `<img src="${esc(safeUrl(c.props.사진))}" alt="">`);
function popNew(c, id, mod, { cardAttr = '', fig = '' } = {}) {
  const p = c.props;
  return `<aside class="sec-popup v${id} ${mod}"><input type="checkbox" id="pop-close" class="pop-chk" aria-label="팝업 닫기"><div class="pop-wrap"><div class="pop-card"${cardAttr}><label for="pop-close" class="pop-x" aria-label="닫기">×</label>${fig}<h3>${esc(p.제목)}</h3>${isBlank(p.글) ? '' : `<p>${esc(p.글)}</p>`}${isBlank(p.버튼글자) ? '' : c.atom('버튼', 1, { 글: p.버튼글자, 링크: p.버튼링크 })}</div></div></aside>`;
}
function popup(c, kind) {
  const p = c.props;
  return `<aside class="sec-popup v${kind === 'center' ? 1 : 2}"><input type="checkbox" id="pop-close" class="pop-chk" aria-label="팝업 닫기"><div class="pop-wrap"><div class="pop-card"><label for="pop-close" class="pop-x" aria-label="닫기">×</label>${isBlank(p.사진) ? '' : `<img src="${esc(safeUrl(p.사진))}" alt="">`}<h3>${esc(p.제목)}</h3>${isBlank(p.글) ? '' : `<p>${esc(p.글)}</p>`}${isBlank(p.버튼글자) ? '' : c.atom('버튼', 1, { 글자: p.버튼글자, 링크: p.버튼링크 })}</div></div></aside>`;
}

// ───────── 상담 신청 폼 ─────────
// 접수처가 정해지지 않았으므로 기본은 꺼짐(defaultShow:false). '보낼주소'가 정해지면 채운다.
const FIELDS = { 이름: ['text', '이름', 'name'], 전화: ['tel', '연락처', 'phone'], 학년: ['grade', '학년', 'grade'], 문의: ['area', '문의 내용', 'message'] };
function field(kind, label, v) {
  const [type, ph, name] = FIELDS[kind] ?? ['text', kind, kind];
  const lab = v === 2 ? `<span>${esc(ph)}</span>` : '';
  let ctl;
  if (type === 'area') ctl = `<textarea name="${esc(name)}" rows="3" placeholder="${esc(ph)}"></textarea>`;
  else if (type === 'grade') ctl = `<select name="${esc(name)}"><option value="">${esc(ph)} 선택</option>${['초등', '중1', '중2', '중3', '고1', '고2', '고3', '성인'].map((g) => `<option>${g}</option>`).join('')}</select>`;
  else ctl = `<input type="${type}" name="${esc(name)}" placeholder="${esc(ph)}"${kind === '이름' || kind === '전화' ? ' required' : ''}>`;
  void label;
  return `<label class="fm-f fm-${type}">${lab}${ctl}</label>`;
}
const formHtml = (c, v) => {
  const action = isBlank(c.props.보낼주소) ? '#' : safeUrl(c.props.보낼주소);
  const guard = isBlank(c.props.보낼주소) ? ` onsubmit="alert('상담 접수처가 아직 정해지지 않았습니다. 전화로 문의해 주세요.');return false"` : '';
  return `<form class="fm fm${v}" method="post" action="${esc(action)}"${guard}>${list(c.props.항목).map((k) => field(k, k, v)).join('')}<button class="a-btn fill" type="submit">${esc(c.props.버튼글자)}</button></form>`;
};
export const 상담폼 = {
  type: '상담폼', kind: 'section', slug: 'form', label: '상담 신청 폼',
  defaultShow: false,
  inputs: {
    ...titleInputs('상담 신청'),
    보낼주소: { label: '접수 주소(폼이 보낼 곳). 접수처가 정해지면 채운다', type: 'link', default: '' },
    항목: { label: '입력칸 목록 (이름 / 전화 / 학년 / 문의)', type: 'list', default: ['이름', '전화', '학년', '문의'] },
    버튼글자: { label: '보내기 버튼 글자', type: 'text', default: '상담 신청하기' },
  },
  warn: (p) => (isBlank(p.보낼주소) ? '"보낼주소"가 비어 있어 보내기를 눌러도 접수되지 않습니다 (접수처 확정 후 props.보낼주소를 채우세요)' : ''),
  variants: [
    { id: 1, name: '한 줄형', html: (c) => c.wrap(`${head(c)}${formHtml(c, 1)}`, '', '', 'consult-form') },
    { id: 2, name: '카드', html: (c) => c.wrap(`<div class="fm-card">${head(c)}${formHtml(c, 2)}</div>`, '', '', 'consult-form') },
    { id: 3, name: '두 칸', html: (c) => c.wrap(`<div class="fm-two"><div>${head(c)}${isBlank(c.academy.전화) ? '' : `<p>전화로도 상담할 수 있어요.</p><p>${c.atom('전화', 3, {})}</p>`}</div>${formHtml(c, 3)}</div>`, '', '', 'consult-form') },
    formVariant({ id: 4, name: '가운데 한 줄', usage: 34, source: 'variants.json form-02', params: { align: 'center', card: 'plain' },
      body: (c) => `${head(c)}${newForm(c, 'fm-row')}` }),
    formVariant({ id: 5, name: '흰 바탕 · 라벨 위', usage: 28, source: 'variants.json form-03', params: { card: 'plain', align: 'left', bg: 'plain' },
      body: (c) => `${head(c)}${newForm(c, 'fm-row fm-label', true)}` }),
    formVariant({ id: 6, name: '배경 사진 띠', usage: 14, source: 'variants.json form-04', params: { card: 'plain', align: 'left', bg: 'plain' },
      body: (c) => `<div class="fm-band">${head(c)}${newForm(c, 'fm-panel')}</div>` }),
    formVariant({ id: 7, name: '두 칸 카드 가운데', usage: 10, source: 'variants.json form-05', params: { cols: 2, card: 'card', align: 'center' },
      body: (c) => `<div class="fm-box">${head(c)}${newForm(c, 'fm-grid2')}</div>` }),
    formVariant({ id: 8, name: '사진 옆 폼', usage: 8, source: 'variants.json form-06', params: { photo: 'side', card: 'plain', align: 'left', bg: 'plain' },
      body: (c) => `<div class="tc fm-side">${ph('', '')}<div>${head(c)}${newForm(c, 'fm-col')}</div></div>` }),
    formVariant({ id: 9, name: '가운데 연한 바탕', usage: 6, source: 'variants.json form-07', params: { align: 'center', card: 'plain', bg: 'tint' },
      body: (c) => `${head(c)}${newForm(c, 'fm-row')}` }),
    formVariant({ id: 10, name: '사진 위 가운데', usage: 4, source: 'variants.json form-11', params: { photo: 'top', card: 'plain', align: 'center' },
      body: (c) => `${ph('fm-top', '')}${head(c)}${newForm(c, 'fm-row')}` }),
    formVariant({ id: 11, name: '세 칸 격자', usage: 3, source: 'variants.json form-13', params: { cols: 3, card: 'plain', align: 'left', bg: 'plain' },
      body: (c) => `${head(c)}${newForm(c, 'fm-grid3')}` }),
    formVariant({ id: 12, name: '어두운 바탕', usage: 2, source: 'variants.json form-26', params: { card: 'plain', align: 'left' },
      body: (c) => `${head(c)}${newForm(c, 'fm-dark')}` }),
  ],
  css: `.sec-form .fm { display: grid; gap: 12px; }
.sec-form .fm1 { grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); align-items: end; }
.sec-form .fm-f { display: grid; gap: 4px; }
.sec-form .fm-f span { font-size: .88rem; color: var(--muted); }
.sec-form input, .sec-form select, .sec-form textarea { font: inherit; padding: .7em .9em; border: 1px solid var(--line); border-radius: var(--radius); background: #fff; width: 100%; }
.sec-form button { font: inherit; cursor: pointer; }
.sec-form .fm-card { max-width: 560px; margin: 0 auto; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 28px; }
.sec-form .fm-two { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; align-items: start; }
@media (max-width: 700px) { .sec-form .fm-two { grid-template-columns: 1fr; } }
.sec-form .fm-row { grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); align-items: end; }
.sec-form .fm-label .fm-f span { font-size: .88rem; color: var(--text); font-weight: 600; }
.sec-form .fm-label { align-items: start; }
.sec-form .fm-band { background: linear-gradient(120deg, var(--brand-soft), #eef1f5); border-radius: var(--radius); padding: 32px 28px; }
.sec-form .fm-panel { background: var(--surface); border-radius: var(--radius); box-shadow: var(--shadow); padding: 20px; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); align-items: end; }
.sec-form .fm-box { max-width: 640px; margin: 0 auto; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 28px; }
.sec-form .fm-grid2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.sec-form .fm-grid3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.sec-form .fm-side { display: flex; gap: 24px; align-items: center; }
.sec-form .fm-side > div { flex: 1; min-width: 0; }
.sec-form .fm-col { grid-template-columns: 1fr; }
.sec-form .fm-side .ph { background: linear-gradient(135deg, var(--brand-soft), #eef1f5); border-radius: var(--radius); aspect-ratio: 4/5; }
.sec-form .fm-top { aspect-ratio: 16/7; max-width: 560px; margin: 0 auto 1.2rem; background: linear-gradient(135deg, var(--brand-soft), #eef1f5); border-radius: var(--radius); }
.sec-form .fm-dark { background: transparent; }
.sec-form.v12 { background: #1b1d22; color: #fff; }
.sec-form.v12 .sec-head h2, .sec-form.v12 .sec-head h3, .sec-form.v12 .sec-head p { color: #fff; }
.sec-form.v12 input, .sec-form.v12 select, .sec-form.v12 textarea { background: #2a2e36; color: #fff; border-color: #3a3f49; }
.sec-form.v12 .fm-f span { color: #bbb; }
.sec-form.v12 .fm-dark { grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); align-items: end; }`,
};

export const EXTRA = [카카오상담, 영상, 자료실, 팝업, 상담폼];
