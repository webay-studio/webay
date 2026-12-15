// T-190 3단계(1,125곳 조사 '새 모양 필요' 군집) 묶음 (p28-video-tables). 이 파일은 이 몫 작업자만 고친다.
// 맡은 것(T-198 · T-203): 영상 7 · 수강료 6 · 후기 4 · 지도 2 · 시간표 2 · 비교표·표 안내 2 = 23개 군집 (1000곳 variants_r0.12.json).
// 군집 번호 = clusters 배열 순서(0부터), sd = center_sd_id. 새 모양 번호는 401~499.
// T-203 재검토: 제외 6개는 전부 처리(새 모양 또는 기존 모양 연결), 같은 모양 13개는 대표 캡처와 기존 모양 캡처를 나란히 보고 확인.
//   영상: 15→영상#11 · 16→새 401 · 22→영상#16 · 23→영상#14 · 24→영상#15
//         25→영상#5(두 칸 격자, 제외였던 것: 팝업 밑 두 영상 카드) · 26→새 407(가로 넘김 + 사진 옆 제목)
//   수강료: 3→새 408(단계 목록 + 옆 상담 카드, 제외였던 것) · 5→수강료#4 · 6→새 409(테두리 아이콘 카드 4칸, 수강료#5는 평평한 줄이라 다름)
//           10→새 402 · 11→수강료#2 · 12→새 403
//   후기: 10→새 404 · 11→새 410(밝은 펼침 목록; 후기#13은 어두운 판이라 다름) · 20→새 411(긴 글 후기 + 강조 상자; 후기#109는 가운데 짧은 글이라 다름)
//         21→후기#15
//   지도: 24→새 406(지점 지도 두 장 나란히, 제외였던 것) · 25→지도#108
//   시간표: 1→시간표#1 · 7→시간표#9
//   비교표·표 안내: 4→비교표#1(줄 표, 제외였던 것: 수강료 가격 표 캡처) · 5→새 405(어두운 판 2×2 글 카드, 제외였던 것)
// 학원 실제 영상·사진·로고·문구는 쓰지 않는다. 내용은 props 에서 오고, 빈 값이면 그 조각을 뺀다.
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { list, str, head, youtubeId } from '../parts.js';

// ───────── 공용 조각 ─────────
const ext = (href) => (/^https?:/i.test(str(href)) ? ' target="_blank" rel="noopener"' : '');
const vList = (c) => list(c.props.항목).map((v) => (typeof v === 'string' ? { 주소: v, 제목: '' } : v ?? {})).filter((v) => !isBlank(v.주소));
const vTitle = (v) => str(v.제목).trim() || '수업 영상';
/** 유튜브면 넣기, 아니면 ▶ 바로가기 상자 (영상 블록과 같은 방식) */
const vBox = (v) => {
  const id = youtubeId(v.주소);
  return id
    ? `<div class="vd"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(vTitle(v))}" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`
    : `<a class="vd vd-link" href="${esc(safeUrl(v.주소))}"${ext(v.주소)}>▶ ${esc(vTitle(v))}</a>`;
};
/** 작은 썸네일 자리: 색면 + 재생 버튼 (실제 영상 그림 없이) */
const vPoster = (v, i = 0) => `<a class="p28-poster t${i % 4}" href="${esc(safeUrl(v.주소))}"${ext(v.주소)} aria-label="${esc(vTitle(v))} 보기"><span class="p28-pl" aria-hidden="true"></span></a>`;
/** 수강료 항목: 과정이 있는 것만. 글은 배열이어도 한 줄로 */
const fees = (c) => list(c.props.항목).filter((f) => f && !isBlank(f.과정));
const txt = (v) => (Array.isArray(v) ? v.filter((x) => !isBlank(x)).join(' · ') : str(v));
/** 후기 항목: 글이 있는 것만 */
const revs = (c) => list(c.props.항목).filter((r) => r && !isBlank(r.글));
/** 버튼: 링크가 있으면 링크, 없으면 학원 전화 */
const ctaBtn = (c, cls) => {
  const href = !isBlank(c.props.링크) ? safeUrl(c.props.링크) : isBlank(c.academy?.전화) ? '' : telHref(c.academy.전화);
  return isBlank(c.props.버튼글자) || !href ? '' : `<a class="${cls}" href="${esc(href)}"${ext(href)}>${esc(c.props.버튼글자)}</a>`;
};

// ───────── 새 모양 ─────────
// 영상 401: 군집 16 — 큰 영상 한 편 + 옆 작은 썸네일 2×2
const v401 = { id: 401, name: '큰 영상 + 옆 2×2 썸네일', 묶음: '좌우 나눔', usage: 3, source: 'shots/fdc258e77a92/p0_s03.jpg',
  조사: [{ kind: '영상', cluster: 16, sd: 14530, brands: 3 }],
  html: (c) => {
    const vs = vList(c);
    return c.wrap(`${head(c)}<div class="p28-side">${vBox(vs[0])}<div class="p28-mini">${vs.slice(1, 5).map((v, i) => `<figure>${vPoster(v, i)}<figcaption>${esc(vTitle(v))}</figcaption></figure>`).join('')}</div></div>`);
  } };

// 영상 407: 군집 26 — 가로로 넘기는 카드, 카드마다 썸네일 옆에 제목
const v407 = { id: 407, name: '가로 넘김 · 사진 옆 제목', 묶음: '넘기기', usage: 2, source: 'shots/5096162459ea/p0_s26.jpg',
  조사: [{ kind: '영상', cluster: 26, sd: 17851, brands: 2 }],
  html: (c) => {
    const vs = vList(c);
    return c.wrap(`${head(c)}<div class="p28-hs" role="list">${vs.map((v, i) => `<article class="p28-hc" role="listitem">${vPoster(v, i)}<div><h3>${esc(vTitle(v))}</h3>${isBlank(v.설명) ? '' : `<p>${esc(str(v.설명))}</p>`}</div></article>`).join('')}</div>`);
  } };

// 수강료 402: 군집 10 — 번호 원 + 과정·금액·설명 단계 목록
const v402 = { id: 402, name: '번호 원 + 과정 설명 목록', 묶음: '목록형', usage: 2, source: 'shots/0b486abef8ba/p2_s06.jpg',
  조사: [{ kind: '수강료', cluster: 10, sd: 9052, brands: 2 }],
  html: (c) => c.wrap(`${head(c)}<ol class="p28-steps">${fees(c).map((f, i) => `<li><span class="p28-no" aria-hidden="true">${i + 1}</span><div><h3>${esc(str(f.과정))}${isBlank(f.금액) ? '' : `<em class="p28-amt">${esc(str(f.금액))}</em>`}</h3>${isBlank(txt(f.글)) ? '' : `<p>${esc(txt(f.글))}</p>`}</div></li>`).join('')}</ol>`) };

// 수강료 403: 군집 12 — 연한 색 띠 + 제목 + 가운데 버튼 (버튼은 링크 → 없으면 전화)
const v403 = { id: 403, name: '연한 띠 + 가운데 버튼', 묶음: '색 강조', usage: 2, source: 'shots/9a267f84d918/p0_s02.jpg',
  조사: [{ kind: '수강료', cluster: 12, sd: 18242, brands: 2 }],
  html: (c) => c.wrap(`<div class="p28-band">${head(c)}${ctaBtn(c, 'p28-cta')}</div>`) };

// 수강료 408: 군집 3 — 단계 목록 + 옆 상담 카드 (제외였던 군집: 캡처 두 장 다 '단계 + 상담 카드' 배치)
const v408 = { id: 408, name: '단계 목록 + 옆 상담 카드', 묶음: '좌우 나눔', usage: 4, source: 'shots/dbaf7f99a7bc/p0_s05.jpg',
  조사: [{ kind: '수강료', cluster: 3, sd: 10359, brands: 4 }],
  html: (c) => c.wrap(`${head(c)}<div class="p28-two"><ol class="p28-steps p28-steps-l">${fees(c).map((f, i) => `<li><span class="p28-no" aria-hidden="true">${i + 1}</span><div><h3>${esc(str(f.과정))}${isBlank(f.금액) ? '' : `<em class="p28-amt">${esc(str(f.금액))}</em>`}</h3>${isBlank(txt(f.글)) ? '' : `<p>${esc(txt(f.글))}</p>`}</div></li>`).join('')}</ol><aside class="p28-aside"><h3>${esc(isBlank(c.props.안내글) ? '수강 상담' : str(c.props.안내글).slice(0, 40))}</h3>${ctaBtn(c, 'p28-aside-btn')}</aside></div>`) };

// 수강료 409: 군집 6 — 테두리 아이콘 카드 4칸 (과정·금액·설명)
const v409 = { id: 409, name: '테두리 아이콘 카드 4칸', 묶음: '카드 격자', usage: 3, source: 'shots/9a267f84d918/p0_s08.jpg',
  조사: [{ kind: '수강료', cluster: 6, sd: 18248, brands: 3 }],
  html: (c) => c.wrap(`${head(c)}<div class="p28-icons">${fees(c).map((f) => `<article><span class="p28-ico" aria-hidden="true">✓</span><h3>${esc(str(f.과정))}</h3>${isBlank(f.금액) ? '' : `<strong class="p28-price">${esc(str(f.금액))}</strong>`}${isBlank(txt(f.글)) ? '' : `<p>${esc(txt(f.글))}</p>`}</article>`).join('')}</div>`) };

// 후기 404: 군집 10 — 왼쪽 밝은 인용 카드 + 오른쪽 어두운 체크 카드
const v404 = { id: 404, name: '전후 비교 두 카드', 묶음: '카드 격자', usage: 3, source: 'shots/04fcd0be8092/p0_s02.jpg',
  조사: [{ kind: '후기', cluster: 10, sd: 8937, brands: 3 }],
  html: (c) => {
    const rv = revs(c);
    if (!rv.length) return c.wrap(head(c));
    const [a, ...rest] = rv;
    return c.wrap(`${head(c)}<div class="p28-pair"><blockquote class="p28-lite"><p>“${esc(str(a.글))}”</p>${isBlank(a.이름) ? '' : `<cite>${esc(str(a.이름))}</cite>`}</blockquote>${rest.length ? `<ul class="p28-dark">${rest.slice(0, 3).map((r) => `<li><span aria-hidden="true">✓</span>${esc(txt(r.글))}</li>`).join('')}</ul>` : ''}</div>`);
  } };

// 후기 410: 군집 11 — 밝은 펼침 목록 (항목 이름을 줄로, 누르면 글)
const v410 = { id: 410, name: '밝은 펼침 목록', 묶음: '목록형', usage: 3, source: 'shots/b48524d52df2/p1_s04.jpg',
  조사: [{ kind: '후기', cluster: 11, sd: 17909, brands: 3 }],
  html: (c) => {
    const rv = revs(c);
    if (!rv.length) return c.wrap(head(c));
    return c.wrap(`${head(c)}<div class="p28-acc">${rv.map((r, i) => `<details${i === 0 ? ' open' : ''}><summary><span>${esc(str(r.이름) || `후기 ${i + 1}`)}</span><span class="p28-plus" aria-hidden="true">+</span></summary><p>${esc(txt(r.글))}</p></details>`).join('')}</div>`);
  } };

// 후기 411: 군집 20 — 긴 글 후기 한 편 + 강조 상자 (뒤 항목 두 개는 상자 안 짧은 글)
const v411 = { id: 411, name: '긴 글 후기 + 강조 상자', 묶음: '가운데 정렬', usage: 2, source: 'shots/8727ecb2fc27/p0_s04.jpg',
  조사: [{ kind: '후기', cluster: 20, sd: 12709, brands: 2 }],
  html: (c) => {
    const rv = revs(c);
    if (!rv.length) return c.wrap(head(c));
    const [a, ...rest] = rv;
    const paras = txt(a.글).split(/\n+/).filter((p) => !isBlank(p));
    return c.wrap(`${head(c)}<article class="p28-long">${paras.map((p) => `<p>${esc(p)}</p>`).join('')}${isBlank(a.이름) ? '' : `<p class="p28-by">${esc(str(a.이름))}</p>`}${rest.length ? `<ul class="p28-hl">${rest.slice(0, 2).map((x) => `<li>${esc(txt(x.글))}</li>`).join('')}</ul>` : ''}</article>`);
  } };

// 지도 406: 군집 24 — 지점 지도 두 장 나란히 + 아래 주소 카드 (지점 목록이 없으면 학원 주소 한 장)
const v406 = { id: 406, name: '지점 지도 두 장 나란히', 묶음: '좌우 나눔', usage: 2, source: 'shots/579a9f4c2f7f/p0_s12.jpg',
  조사: [{ kind: '지도', cluster: 24, sd: 10119, brands: 2 }],
  html: (c) => {
    const spots = list(c.academy?.지점).filter((s) => s && !isBlank(s.주소));
    const items = spots.length ? spots.slice(0, 2) : [{ 이름: c.academy?.이름, 주소: c.academy?.주소, 전화: c.academy?.전화, 운영시간: c.academy?.운영시간 }];
    return c.wrap(`${head(c)}<div class="p28-maps">${items.map((s) => `<article><div class="p28-mapbox"><span>📍 ${esc(str(s.주소))}</span></div><div class="p28-info">${isBlank(s.이름) ? '' : `<h3>${esc(str(s.이름))}</h3>`}${isBlank(s.전화) ? '' : `<p>${esc(str(s.전화))}</p>`}${isBlank(s.운영시간) ? '' : `<p>${esc(str(s.운영시간))}</p>`}</div></article>`).join('')}</div>`);
  } };

// 비교표 405: 군집 5 — 어두운 판 2×2 글 카드 (행 목록을 카드로, 아래 작은 안내)
const v405 = { id: 405, name: '어두운 판 2×2 글 카드', 묶음: '어두운 바탕', usage: 2, source: 'shots/3d98cc87edff/p2_s23.jpg',
  조사: [{ kind: '비교표·표 안내', cluster: 5, sd: 12806, brands: 2 }],
  html: (c) => {
    const rows = list(c.props.행).filter((r) => Array.isArray(r) && !isBlank(r[0])).slice(0, 4);
    return c.wrap(`${head(c)}${rows.length ? `<div class="p28-dk">${rows.map((r) => { const rest = r.slice(1).filter((x) => !isBlank(x)).map(str); return `<article><h3>${esc(str(r[0]))}</h3>${rest.length ? `<p>${esc(rest.join(' · '))}</p>` : ''}</article>`; }).join('')}</div>` : ''}${isBlank(c.props.아래글) ? '' : `<p class="p28-note">${esc(str(c.props.아래글))}</p>`}`);
  } };

// ───────── CSS (색은 CSS 변수만, 360px 대응) ─────────
const VIDEO_CSS = `/* 영상 401·407 (T-198·T-203) */
.sec-video.v401 .p28-side { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 20px; align-items: start; }
.sec-video.v401 .p28-mini { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.sec-video.v401 .p28-mini:empty { display: none; }
.sec-video.v401 figcaption { margin-top: 6px; font-size: .85rem; line-height: 1.4; color: var(--text); }
.sec-video.v407 .p28-hs { display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 8px; }
.sec-video.v407 .p28-hc { flex: 0 0 min(440px, 84%); scroll-snap-align: start; display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 14px; align-items: center; }
.sec-video.v407 .p28-hc h3 { margin: 0; font-size: 1rem; overflow-wrap: anywhere; }
.sec-video.v407 .p28-hc p { margin: 6px 0 0; color: var(--muted); line-height: 1.5; overflow-wrap: anywhere; }
.sec-video .p28-poster { position: relative; display: block; aspect-ratio: 16 / 9; border-radius: var(--radius); background: var(--brand-soft); }
.sec-video .p28-poster.t1 { background: var(--line); }
.sec-video .p28-poster.t2 { background: var(--brand); }
.sec-video .p28-poster.t3 { background: var(--muted); }
.sec-video .p28-pl { position: absolute; left: 50%; top: 50%; width: 38px; height: 38px; transform: translate(-50%, -50%); border-radius: 50%; background: var(--bg); }
.sec-video .p28-pl::after { content: ""; position: absolute; left: 14px; top: 10px; border-left: 12px solid var(--brand); border-top: 9px solid transparent; border-bottom: 9px solid transparent; }
@media (max-width: 720px) {
  .sec-video.v401 .p28-side { grid-template-columns: minmax(0, 1fr); }
}`;

const FEE_CSS = `/* 수강료 402·403·408·409 (T-198·T-203) */
.sec-fees.v402 .p28-steps, .sec-fees.v408 .p28-steps { list-style: none; margin: 0 auto; padding: 0; max-width: 760px; }
.sec-fees.v402 .p28-steps li, .sec-fees.v408 .p28-steps li { display: grid; grid-template-columns: 36px minmax(0, 1fr); gap: 14px; padding: 16px 0; border-bottom: 1px solid var(--line); }
.sec-fees.v402 .p28-no, .sec-fees.v408 .p28-no { display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); font-weight: 800; }
.sec-fees.v402 h3, .sec-fees.v408 h3 { margin: 0; font-size: 1.05rem; }
.sec-fees.v402 p, .sec-fees.v408 p { margin: 6px 0 0; color: var(--muted); line-height: 1.6; overflow-wrap: anywhere; }
.sec-fees.v402 .p28-amt, .sec-fees.v408 .p28-amt { margin-left: 10px; font-style: normal; font-weight: 800; color: var(--brand); }
.sec-fees.v403 .p28-band { padding: 30px 24px; border-radius: var(--radius); background: var(--brand-soft); text-align: center; }
.sec-fees.v403 .p28-cta { display: inline-block; margin-top: 18px; padding: 12px 26px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-weight: 800; text-decoration: none; }
.sec-fees.v408 .p28-two { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 24px; align-items: start; }
.sec-fees.v408 .p28-aside { padding: 24px; border-radius: var(--radius); background: var(--dark-surface); color: var(--dark-text); }
.sec-fees.v408 .p28-aside h3 { margin: 0 0 14px; font-size: 1.05rem; color: var(--dark-text); }
.sec-fees.v408 .p28-aside-btn { display: inline-block; padding: 11px 22px; border-radius: 999px; background: var(--bg); color: var(--text); font-weight: 800; text-decoration: none; }
.sec-fees.v409 .p28-icons { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.sec-fees.v409 .p28-icons article { padding: 20px 16px; border: 1px solid var(--line); border-radius: var(--radius); text-align: center; }
.sec-fees.v409 .p28-ico { display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 10px; background: var(--brand-soft); color: var(--text); font-weight: 800; }
.sec-fees.v409 h3 { margin: 10px 0 0; font-size: 1rem; overflow-wrap: anywhere; }
.sec-fees.v409 .p28-price { display: block; margin-top: 6px; color: var(--text); font-weight: 800; }
.sec-fees.v409 p { margin: 6px 0 0; color: var(--muted); font-size: .9rem; line-height: 1.5; overflow-wrap: anywhere; }
@media (max-width: 720px) {
  .sec-fees.v403 .p28-band { padding: 22px 16px; }
  .sec-fees.v408 .p28-two { grid-template-columns: minmax(0, 1fr); }
  .sec-fees.v409 .p28-icons { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}`;

const REVIEW_CSS = `/* 후기 404·410·411 (T-198·T-203) */
.sec-reviews.v404 .p28-pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; max-width: 920px; margin: 0 auto; }
.sec-reviews.v404 .p28-lite { margin: 0; padding: 26px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--brand-soft); }
.sec-reviews.v404 .p28-lite p { margin: 0; font-size: 1.05rem; line-height: 1.7; overflow-wrap: anywhere; }
.sec-reviews.v404 .p28-lite cite { display: block; margin-top: 12px; font-style: normal; font-weight: 700; color: var(--text); }
.sec-reviews.v404 .p28-dark { list-style: none; margin: 0; padding: 26px; border-radius: var(--radius); background: var(--dark-surface); color: var(--dark-text); }
.sec-reviews.v404 .p28-dark li { display: flex; gap: 10px; padding: 8px 0; line-height: 1.6; overflow-wrap: anywhere; }
.sec-reviews.v404 .p28-dark li span { color: var(--dark-text); font-weight: 800; }
.sec-reviews.v410 .p28-acc { max-width: 760px; margin: 0 auto; }
.sec-reviews.v410 details { border-bottom: 1px solid var(--line); padding: 14px 0; }
.sec-reviews.v410 summary { display: flex; justify-content: space-between; gap: 12px; cursor: pointer; font-weight: 700; list-style: none; }
.sec-reviews.v410 summary::-webkit-details-marker { display: none; }
.sec-reviews.v410 .p28-plus { color: var(--text); font-size: 1.2rem; }
.sec-reviews.v410 details p { margin: 10px 0 0; color: var(--muted); line-height: 1.7; overflow-wrap: anywhere; }
.sec-reviews.v411 .p28-long { max-width: 760px; margin: 0 auto; }
.sec-reviews.v411 .p28-long p { margin: 0 0 12px; font-size: 1.05rem; line-height: 1.8; overflow-wrap: anywhere; }
.sec-reviews.v411 .p28-by { text-align: right; font-weight: 800; }
.sec-reviews.v411 .p28-hl { list-style: none; margin: 18px 0 0; padding: 16px 20px; border-left: 4px solid var(--brand); border-radius: var(--radius); background: var(--brand-soft); }
.sec-reviews.v411 .p28-hl li { padding: 4px 0; color: var(--text); line-height: 1.6; overflow-wrap: anywhere; }
@media (max-width: 720px) {
  .sec-reviews.v404 .p28-pair { grid-template-columns: minmax(0, 1fr); }
}`;

const MAP_CSS = `/* 지도 406 (T-203) */
.sec-map.v406 .p28-maps { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
.sec-map.v406 .p28-mapbox { aspect-ratio: 16 / 9; display: flex; align-items: center; justify-content: center; padding: 12px; border-radius: var(--radius); background: var(--brand-soft); text-align: center; overflow-wrap: anywhere; }
.sec-map.v406 .p28-info { padding: 12px 4px 0; }
.sec-map.v406 .p28-info h3 { margin: 0 0 4px; font-size: 1rem; }
.sec-map.v406 .p28-info p { margin: 4px 0 0; color: var(--muted); }
@media (max-width: 720px) {
  .sec-map.v406 .p28-maps { grid-template-columns: minmax(0, 1fr); }
}`;

const CMP_CSS = `/* 비교표 405 (T-203) */
.sec-compare.v405 .p28-dk { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.sec-compare.v405 .p28-dk article { padding: 22px; border-radius: var(--radius); background: var(--dark-surface); color: var(--dark-text); }
.sec-compare.v405 .p28-dk h3 { margin: 0; font-size: 1.05rem; color: var(--dark-text); overflow-wrap: anywhere; }
.sec-compare.v405 .p28-dk p { margin: 8px 0 0; color: var(--dark-muted); line-height: 1.6; overflow-wrap: anywhere; }
.sec-compare.v405 .p28-note { margin: 14px 0 0; color: var(--muted); font-size: .85rem; }
@media (max-width: 720px) {
  .sec-compare.v405 .p28-dk { grid-template-columns: minmax(0, 1fr); }
}`;

// ───────── 새로 만들지 않은 군집 ─────────
const cov = (kind, cluster, sd, brands, by) => ({ kind, cluster, sd, brands, by });
const covered = [
  // 영상
  cov('영상', 15, 11926, 3, '영상#11'), cov('영상', 22, 9930, 2, '영상#16'), cov('영상', 23, 10756, 2, '영상#14'), cov('영상', 24, 13994, 2, '영상#15'),
  cov('영상', 25, 17089, 2, '영상#5'),
  // 수강료
  cov('수강료', 5, 11976, 3, '수강료#4'), cov('수강료', 11, 14027, 2, '수강료#2'),
  // 후기
  cov('후기', 21, 16238, 2, '후기#15'),
  // 지도
  cov('지도', 25, 13035, 2, '지도#108'),
  // 시간표
  cov('시간표', 1, 12723, 7, '시간표#1'), cov('시간표', 7, 10798, 3, '시간표#9'),
  // 비교표·표 안내
  cov('비교표·표 안내', 4, 12258, 2, '비교표#1'),
];

export default {
  blocks: [],
  shapes: [
    { type: '영상', variants: [v401, v407], css: VIDEO_CSS },
    { type: '수강료', variants: [v402, v403, v408, v409], css: FEE_CSS },
    { type: '후기', variants: [v404, v410, v411], css: REVIEW_CSS },
    { type: '지도', variants: [v406], css: MAP_CSS },
    { type: '비교표', variants: [v405], css: CMP_CSS },
  ],
  covered,
};
