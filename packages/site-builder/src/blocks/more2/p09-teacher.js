// T-104 2단계(한 학원 모양까지 전부) 묶음 (p09-teacher). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-130): 조사 영역 '강사소개' 군집 0~40 → 강사소개 모양 101~110.
// 모양(배치·칸 수·비율)만 참고했다. 학원 실제 강사 사진·이름·문구는 쓰지 않는다.
// 사진 없는 강사는 이름 첫 글자를 대표색 칸에 그린다. 빈 값은 그 조각을 빼고 그린다.
//
// 강사소개 군집 → 처리
//   새 모양: 21→101  22→102  23→103  25→104  27→105  30→106  33→107  35→108  39→109  40→110
//   같은 모양(covered): 반복 군집 0~19 는 T-109(more/d-people.js) 가 근거로 쓴 군집
//     0→#12 1→#13 2→#14 3→#10 4→#15 5→#16 6→#17 7→#18 8→#19 9→#20 10→#21 11→#22 12→#23 13→#20
//     14→#5 15→#24 16→#14 17→#21 18→#23 19→#22
//     26→#18 (과목 위 · 이름 옆 사진 카드)  29→#6 (5칸 어두운 사진 카드, 팝업에 일부 가림)
//   제외(covered): 20·38 다른 영역(특장점) / 24 수강료 / 28 커리큘럼 / 31 한 페이지 전체(강사 칸 없음)
//                  32 숫자띠 / 34 후기 / 36 팝업에 가림 / 37 빈 캡처
import { esc, safeUrl, isBlank } from '../../util.js';
import { list, str, head, initial } from '../parts.js';
import { 강사소개 } from '../trust.js';

const addInputs = (def, more) => { if (def) for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(강사소개, {
  강조문구: { label: '아래 큰 문구 (모양 101, 비우면 없음)', type: 'text' },
  꼬리표: { label: '제목 위 작은 꼬리표 (모양 109·110, 비우면 없음)', type: 'text' },
});

// ───────── 강사 공용 조각 ─────────
const teachers = (c) => list(c.props.항목).filter((t) => t && !isBlank(t.이름));
const pic = (t) => { const p = typeof t.사진 === 'string' ? t.사진 : t.사진?.그림; return isBlank(p) ? '' : p; };
/** 강사 사진, 없으면 이름 첫 글자 칸 */
const av = (t, cls) => {
  const p = pic(t);
  return p
    ? `<img class="p9-av ${cls}" src="${esc(safeUrl(p))}" alt="${esc(str(t.이름))} 강사" loading="lazy">`
    : `<div class="p9-av p9-ini ${cls}" aria-hidden="true"><span>${initial(t.이름)}</span></div>`;
};
const subj = (t) => list(t.과목).filter((s) => !isBlank(s)).map(str);
const bio = (t) => list(t.약력).filter((s) => !isBlank(s)).map(str);
const subjTxt = (t, cls = 'p9-sub', tag = 'p') => (subj(t).length ? `<${tag} class="${cls}">${esc(subj(t).join(' · '))}</${tag}>` : '');
const bioUl = (t, cls = 'p9-bio', from = 0) => { const b = bio(t).slice(from); return b.length ? `<ul class="${cls}">${b.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''; };
/** 한마디: 따로 적은 한마디가 없으면 첫 약력 */
const say = (t) => [t.한마디, t.소개, bio(t)[0]].find((v) => !isBlank(v)) ?? '';
const sayOnly = (t) => [t.한마디].find((v) => !isBlank(v)) ?? '';
const intro = (t) => (isBlank(t.소개) ? '' : str(t.소개));
const nm = (t, tag = 'h4', cls = 'p9-nm') => `<${tag} class="${cls}">${esc(t.이름)}</${tag}>`;
const tagLine = (c) => (isBlank(c.props.꼬리표) ? '' : `<p class="p9-badge">${esc(c.props.꼬리표)}</p>`);
/** 바탕(공통 props)을 고르지 않았을 때만 기본 바탕을 붙인다 */
const defTone = (c, tone) => (isBlank(c.props.바탕) ? tone : '');
const S = (p) => `shots/${p}.jpg`;
const 조사 = (cluster, sd, brands = 1) => [{ kind: '강사소개', cluster, sd, brands }];

const SHAPES = [
  // 군집 21: 어두운 바탕, 왼쪽 대표 강사 큰 카드 + 오른쪽 사진 카드 줄, 아래 큰 문구
  { id: 101, name: '어두운 대표 크게 + 사진 줄', 묶음: '어두운 바탕', usage: 1, source: S('21180ac7cd53/p1_s13'), 조사: 조사(21, 809),
    html: (c) => {
      const ts = teachers(c);
      const lead = ts.find((t) => t.대표) ?? ts[0];
      const rest = ts.filter((t) => t !== lead);
      const card = (t, big) => `<article class="p9-ph${big ? ' p9-ph-lead' : ''}">${av(t, 'p9-ph-bg')}<div class="p9-ph-txt">${subjTxt(t)}<h4>${esc(t.이름)} <small>선생님</small></h4>${big ? bioUl(t) : ''}</div></article>`;
      const big = isBlank(c.props.강조문구) ? '' : `<p class="p9-101-big">${esc(c.props.강조문구)}</p>`;
      return c.wrap(`${head(c)}<div class="p9-101-grid">${lead ? card(lead, true) : ''}${rest.length ? `<div class="p9-101-row">${rest.map((t) => card(t, false)).join('')}</div>` : ''}</div>${big}`, defTone(c, 'dark'));
    } },
  // 군집 22: 테두리 두른 동그란 사진 · 과목 위 큰 이름 · 오른쪽 약력 · 아래 한마디와 소개글 (한 명씩 줄)
  { id: 102, name: '동그란 테 사진 + 약력·소개', 묶음: '한 명씩 줄', usage: 1, source: S('fcd51a15a2f5/p1_s16'), 조사: 조사(22, 202),
    html: (c) => c.wrap(`${head(c)}<div class="p9-102-list">${teachers(c).map((t) => `<article class="p9-102-row">${av(t, 'p9-102-av')}<div class="p9-102-main"><div class="p9-102-top"><div>${subjTxt(t)}${nm(t, 'h4')}</div>${bioUl(t)}</div>${isBlank(sayOnly(t)) ? '' : `<p class="p9-102-say">${esc(sayOnly(t))}</p>`}${intro(t) ? `<p class="p9-102-intro">${esc(intro(t))}</p>` : ''}</div></article>`).join('')}</div>`) },
  // 군집 23: 왼쪽 세로 사진 + 그 아래 오른쪽 맞춤 과목·이름, 오른쪽 약력 두 단
  { id: 103, name: '사진 아래 이름 + 약력 두 단', 묶음: '한 명씩 줄', usage: 1, source: S('734d6a9db7a8/p2_s06'), 조사: 조사(23, 7448),
    html: (c) => c.wrap(`${head(c)}<div class="p9-103-list">${teachers(c).map((t) => `<article class="p9-103-row"><div class="p9-103-side">${av(t, 'p9-103-av')}${subjTxt(t, 'p9-103-sub')}<p class="p9-103-nm"><small>강사</small> <b>${esc(t.이름)}</b></p></div>${bio(t).length ? `<ul class="p9-103-bio${bio(t).length >= 6 ? ' p9-103-cols' : ''}">${bio(t).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</article>`).join('')}</div>`) },
  // 군집 25: 회색 카드 2칸 · 세로로 긴 둥근 사진 + 이름 · 과목 · 줄 · 점 목록
  { id: 104, name: '회색 카드 2칸 · 둥근 세로 사진', 묶음: '카드 격자', usage: 1, source: S('553b36430767/p2_s05'), 조사: 조사(25, 5456),
    html: (c) => c.wrap(`${head(c)}<div class="p9-104-grid">${teachers(c).map((t) => `<article class="p9-104-card">${av(t, 'p9-104-av')}<div class="p9-104-txt">${nm(t)}${subjTxt(t, 'p9-104-sub')}${bioUl(t, 'p9-104-bio')}</div></article>`).join('')}</div>`) },
  // 군집 27: '총 N명' 줄 + 테두리 카드 2칸 · 동그란 사진 + 이름 선생님 + 한마디 + 과목 칸
  { id: 105, name: '총 인원 + 동그란 사진 가로 카드', 묶음: '카드 격자', usage: 1, source: S('c583225c5ad8/p2_s01'), 조사: 조사(27, 2253),
    html: (c) => {
      const ts = teachers(c);
      return c.wrap(`${head(c)}<p class="p9-105-count">총 <b>${ts.length}</b>명의 선생님</p><div class="p9-105-grid">${ts.map((t) => `<article class="p9-105-card">${av(t, 'p9-105-av')}<div class="p9-105-txt"><h4>${esc(t.이름)} 선생님</h4>${isBlank(say(t)) ? '' : `<p class="p9-105-say">${esc(say(t))}</p>`}${bio(t).length > 1 ? `<p class="p9-105-note">${esc(bio(t).slice(1).join(' · '))}</p>` : ''}${subj(t).length ? `<ul class="p9-105-chips">${subj(t).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}</div></article>`).join('')}</div>`);
    } },
  // 군집 30: 사진 위 카드 · 과목 | 이름 줄 · 아래 항목표(담당과목·약력)
  { id: 106, name: '사진 카드 + 항목표', 묶음: '카드 격자', usage: 1, source: S('5b32d1836bba/p2_s02'), 조사: 조사(30, 7030),
    html: (c) => c.wrap(`${head(c)}<div class="p9-106-grid">${teachers(c).map((t) => {
      const rows = [['담당과목', subj(t).join(', ')], ...bio(t).map((b, i) => [i === 0 ? '약력' : '', b])].filter(([, v]) => !isBlank(v));
      return `<article class="p9-106-card">${av(t, 'p9-106-av')}<p class="p9-106-top">${subj(t).length ? `<span>${esc(subj(t)[0])}</span>` : ''}<b>${esc(t.이름)}</b></p>${rows.length ? `<dl class="p9-106-dl">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}</article>`;
    }).join('')}</div>`) },
  // 군집 33: 인터뷰 카드 2칸 · 사진 바탕 위 과목 꼬리표 + 한마디 크게 + 이름 (영상 주소가 있으면 재생 단추)
  { id: 107, name: '인터뷰 카드 2칸 · 사진 바탕', 묶음: '사진 바탕', usage: 1, source: S('9dd0b4b3d037/p0_s10'), 조사: 조사(33, 54),
    html: (c) => c.wrap(`${head(c)}<div class="p9-107-grid">${teachers(c).map((t) => {
      const v = isBlank(t.영상) ? '' : str(t.영상);
      const inner = `${av(t, 'p9-107-bg')}${subj(t).length ? `<span class="p9-107-tag">${esc(subj(t)[0])}</span>` : ''}${v ? '<span class="p9-107-play" aria-hidden="true"></span>' : ''}<div class="p9-107-txt">${isBlank(say(t)) ? '' : `<p class="p9-107-say">${esc(say(t))}</p>`}<p class="p9-107-nm">${esc(t.이름)} 선생님</p></div>`;
      return v ? `<a class="p9-107-card" href="${esc(safeUrl(v))}" rel="noopener" aria-label="${esc(str(t.이름))} 선생님 영상 보기">${inner}</a>` : `<article class="p9-107-card">${inner}</article>`;
    }).join('')}</div>`) },
  // 군집 35: 왼쪽 큰 제목 · 오른쪽 한마디 목록 (동그란 사진 · 과목 꼬리표 · 이름 · 한마디 크게)
  { id: 108, name: '왼쪽 큰 제목 + 한마디 목록', 묶음: '좌우 나눔', usage: 1, source: S('a711b5b87b5f/p0_s01'), 조사: 조사(35, 1025),
    html: (c) => c.wrap(`<div class="p9-108-split"><div class="p9-108-side">${head(c)}</div><ul class="p9-108-list">${teachers(c).map((t) => `<li>${av(t, 'p9-108-av')}<div><p class="p9-108-who">${subj(t).length ? `<span class="p9-108-tag">${esc(subj(t)[0])}</span>` : ''}<b>${esc(t.이름)} 선생님</b></p>${isBlank(say(t)) ? '' : `<p class="p9-108-say">${esc(say(t))}</p>`}</div></li>`).join('')}</ul></div>`) },
  // 군집 39: 바탕 사진(대표색 칠) 위 꼬리표 + 가운데 제목, 흰 카드 4칸 · 동그란 사진 · 이름 · 한마디 · 밑줄 약력
  { id: 109, name: '색 바탕 · 동그란 사진 흰 카드', 묶음: '사진 바탕', usage: 1, source: S('0a5d7cb0f43a/p0_s04'), 조사: 조사(39, 584),
    html: (c) => c.wrap(`${tagLine(c)}${head(c)}<div class="p9-109-grid">${teachers(c).map((t) => {
      const b = bio(t);
      return `<article class="p9-109-card">${av(t, 'p9-109-av')}${nm(t)}${isBlank(sayOnly(t)) ? '' : `<p class="p9-109-say">“${esc(sayOnly(t))}”</p>`}${b.length ? `<p class="p9-109-key">${esc(b[0])}</p>` : ''}${bioUl(t, 'p9-109-bio', 1)}</article>`;
    }).join('')}</div>`, defTone(c, 'p9-109-tone')) },
  // 군집 40: 가운데 꼬리표 + 큰 제목, 카드 없이 서 있는 사진 6칸 가로 넘김 · 이름 · 한 줄 소개
  { id: 110, name: '카드 없는 사진 6칸 넘김', 묶음: '가로 넘김', usage: 1, source: S('4ef278ba3beb/p0_s09'), 조사: 조사(40, 1166),
    html: (c) => c.wrap(`${tagLine(c)}${head(c)}<div class="p9-110-row">${teachers(c).map((t) => `<article class="p9-110-item">${av(t, 'p9-110-av')}${nm(t)}${isBlank(say(t)) ? '' : `<p class="p9-110-say">${esc(say(t))}</p>`}</article>`).join('')}</div>`) },
];

const T = '.sec-teachers';
const CSS = `
${T} .p9-av { display: block; width: 100%; object-fit: cover; background: var(--brand-soft); }
${T} .p9-ini { display: flex; align-items: center; justify-content: center; color: var(--brand); font-weight: 800; font-size: 2.4rem; background: linear-gradient(150deg, var(--brand-soft), color-mix(in srgb, var(--brand) 22%, var(--bg))); }
${T} .p9-sub { margin: 0; color: var(--brand-text, var(--brand)); font-weight: 700; font-size: .9rem; }
${T} .p9-nm { margin: 0; }
${T} .p9-bio { margin: 0; padding-left: 1.1em; color: var(--muted); font-size: .95rem; line-height: 1.75; }
${T} .p9-badge { display: table; margin: 0 auto 12px; padding: 4px 14px; border-radius: 999px; background: var(--accent, var(--brand)); color: var(--accent-contrast, #fff); font-size: .8rem; font-weight: 700; }

/* 101 어두운 대표 크게 + 사진 줄 */
${T}.v101 .p9-101-grid { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1.85fr); gap: 18px; align-items: stretch; }
${T}.v101 .p9-101-row { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(200px, 1fr); gap: 14px; overflow-x: auto; scroll-snap-type: x proximity; padding-bottom: 6px; }
${T}.v101 .p9-ph { position: relative; overflow: hidden; border-radius: var(--radius); min-height: 340px; display: flex; flex-direction: column; justify-content: flex-end; scroll-snap-align: start; background: var(--surface); }
${T}.v101 .p9-ph-lead { min-height: 440px; }
${T}.v101 .p9-ph-bg { position: absolute; inset: 0; height: 100%; }
${T}.v101 .p9-ph-bg.p9-ini { font-size: 5rem; }
${T}.v101 .p9-ph::after { content: ''; position: absolute; inset: 0; background: linear-gradient(transparent 35%, color-mix(in srgb, var(--bg) 92%, transparent)); }
${T}.v101 .p9-ph-txt { position: relative; z-index: 1; padding: 22px; }
${T}.v101 .p9-ph h4 { margin: 4px 0 0; font-size: 1.35rem; }
${T}.v101 .p9-ph h4 small { font-weight: 500; font-size: .8em; color: var(--muted); }
${T}.v101 .p9-ph-lead h4 { font-size: clamp(1.6rem, 2.6vw, 2.2rem); }
${T}.v101 .p9-ph .p9-bio { margin-top: 10px; }
${T}.v101 .p9-101-big { margin: 40px 0 0; font-size: clamp(1.5rem, 3.4vw, 2.6rem); font-weight: 800; line-height: 1.3; letter-spacing: -.02em; }

/* 102 동그란 테 사진 + 약력·소개 */
${T}.v102 .p9-102-list { display: grid; }
${T}.v102 .p9-102-row { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 36px; align-items: center; padding: 32px 0; border-bottom: 1px solid var(--line); }
${T}.v102 .p9-102-av { width: 220px; height: 220px; border-radius: 50%; border: 5px solid var(--accent, var(--brand)); }
${T}.v102 .p9-102-top { display: flex; flex-wrap: wrap; gap: 12px 48px; align-items: flex-start; }
${T}.v102 .p9-102-top h4 { margin: 4px 0 0; font-size: clamp(1.6rem, 2.4vw, 2.1rem); }
${T}.v102 .p9-102-top .p9-bio { list-style: none; padding: 0; }
${T}.v102 .p9-102-top .p9-bio li::before { content: '- '; }
${T}.v102 .p9-102-say { margin: 20px 0 0; color: var(--accent-text, var(--brand)); font-weight: 800; font-size: 1.15rem; }
${T}.v102 .p9-102-intro { margin: 10px 0 0; color: var(--muted); line-height: 1.85; }

/* 103 사진 아래 이름 + 약력 두 단 */
/* PC 는 두 명씩 나란히 — 한 줄에 한 명이면 오른쪽 빈칸이 너무 커진다 */
${T}.v103 .p9-103-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 480px), 1fr)); column-gap: clamp(28px, 4vw, 56px); }
${T}.v103 .p9-103-row { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 28px; align-items: center; padding: 28px 0; border-bottom: 1px solid var(--line); }
${T}.v103 .p9-103-side { text-align: right; }
${T}.v103 .p9-103-av { aspect-ratio: 3 / 4; }
${T}.v103 .p9-103-sub { margin: 14px 0 0; font-weight: 800; font-size: 1.05rem; letter-spacing: .02em; text-transform: uppercase; }
${T}.v103 .p9-103-nm { margin: 4px 0 0; }
${T}.v103 .p9-103-nm small { color: var(--muted); font-size: .95rem; }
${T}.v103 .p9-103-nm b { font-size: 1.6rem; font-weight: 600; }
${T}.v103 .p9-103-bio { margin: 0; padding: 0; list-style: none; line-height: 2; }
${T}.v103 .p9-103-cols { columns: 2; column-gap: 28px; }
${T}.v103 .p9-103-bio li { break-inside: avoid; }
${T}.v103 .p9-103-bio li::before { content: ''; display: inline-block; width: 7px; height: 7px; margin-right: 8px; vertical-align: middle; background: var(--text); }

/* 104 회색 카드 2칸 · 둥근 세로 사진 */
${T}.v104 .p9-104-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px; }
${T}.v104 .p9-104-card { display: flex; gap: 36px; align-items: center; padding: 22px 28px; border-radius: var(--radius); background: var(--bg-alt, var(--brand-soft)); }
${T}.v104 .p9-104-av { flex: none; width: 200px; height: 290px; border-radius: 999px; background-color: var(--surface); }
${T}.v104 .p9-104-txt { flex: 1; min-width: 0; }
${T}.v104 .p9-104-txt h4 { font-size: 1.6rem; }
${T}.v104 .p9-104-sub { margin: 4px 0 0; color: var(--accent-text, var(--brand)); font-size: 1rem; }
${T}.v104 .p9-104-bio { margin: 18px 0 0; padding: 18px 0 0 1.1em; border-top: 1px solid var(--line); color: var(--muted); line-height: 1.8; }

/* 105 총 인원 + 동그란 사진 가로 카드 */
${T}.v105 .p9-105-count { margin: -10px 0 18px; color: var(--muted); }
${T}.v105 .p9-105-count b { color: var(--text); font-size: 1.15em; }
${T}.v105 .p9-105-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; }
${T}.v105 .p9-105-card { display: flex; gap: 32px; align-items: center; padding: 32px; border: 1px solid var(--line); border-radius: calc(var(--radius) * 1.5); background: var(--surface); }
${T}.v105 .p9-105-av { flex: none; width: 128px; height: 128px; border-radius: 50%; }
${T}.v105 .p9-105-txt { flex: 1; min-width: 0; }
${T}.v105 .p9-105-txt h4 { margin: 0 0 6px; font-size: 1.5rem; }
${T}.v105 .p9-105-say { margin: 0; line-height: 1.5; }
${T}.v105 .p9-105-note { margin: 6px 0 0; color: var(--brand-text, var(--brand)); font-size: .88rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
${T}.v105 .p9-105-chips { display: grid; grid-template-columns: repeat(auto-fit, minmax(90px, 1fr)); gap: 6px; margin: 14px 0 0; padding: 0; list-style: none; }
${T}.v105 .p9-105-chips li { padding: 10px; border-radius: var(--radius); background: var(--bg-alt, var(--brand-soft)); text-align: center; font-size: .92rem; }

/* 106 사진 카드 + 항목표 */
${T}.v106 .p9-106-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 28px 24px; }
${T}.v106 .p9-106-av { aspect-ratio: 5 / 4; border: 1px solid var(--line); }
${T}.v106 .p9-106-top { display: flex; gap: 10px; align-items: center; margin: 0; padding: 12px 10px; border-bottom: 1px solid var(--line); }
${T}.v106 .p9-106-top span { color: var(--brand-text, var(--brand)); padding-right: 10px; border-right: 1px solid var(--line); line-height: 1; }
${T}.v106 .p9-106-top b { font-size: 1.05rem; }
${T}.v106 .p9-106-dl { margin: 10px 0 0; padding: 0 10px; font-size: .88rem; }
${T}.v106 .p9-106-dl div { display: grid; grid-template-columns: 68px minmax(0, 1fr); gap: 8px; padding: 3px 0; }
${T}.v106 .p9-106-dl dt { font-weight: 700; }
${T}.v106 .p9-106-dl dd { margin: 0; color: var(--muted); }

/* 107 인터뷰 카드 2칸 · 사진 바탕 */
${T}.v107 .p9-107-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 32px; }
${T}.v107 .p9-107-card { position: relative; display: flex; flex-direction: column; justify-content: flex-end; min-height: 360px; overflow: hidden; border-radius: calc(var(--radius) * 2); color: #fff; text-decoration: none; background: var(--brand); }
${T}.v107 .p9-107-bg { position: absolute; inset: 0; height: 100%; }
${T}.v107 .p9-107-bg.p9-ini { font-size: 6rem; }
${T}.v107 .p9-107-card::after { content: ''; position: absolute; inset: 0; background: linear-gradient(transparent 40%, rgba(0, 0, 0, .7)); }
${T}.v107 .p9-107-tag { position: absolute; z-index: 1; top: 24px; left: 24px; padding: 5px 14px; border-radius: 999px; background: rgba(255, 255, 255, .9); color: var(--brand-text, var(--brand)); font-size: .85rem; font-weight: 700; }
${T}.v107 .p9-107-play { position: absolute; z-index: 1; top: 50%; left: 50%; width: 76px; height: 76px; margin: -38px 0 0 -38px; border-radius: 50%; background: rgba(255, 255, 255, .3); }
${T}.v107 .p9-107-play::after { content: ''; position: absolute; left: 31px; top: 24px; border-style: solid; border-width: 14px 0 14px 22px; border-color: transparent transparent transparent #fff; }
${T}.v107 .p9-107-txt { position: relative; z-index: 1; padding: 28px; }
${T}.v107 .p9-107-say { margin: 0; font-size: 1.3rem; font-weight: 700; line-height: 1.4; }
${T}.v107 .p9-107-nm { margin: 8px 0 0; font-size: .92rem; opacity: .85; }

/* 108 왼쪽 큰 제목 + 한마디 목록 */
${T}.v108 .p9-108-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); gap: 48px; align-items: start; }
${T}.v108 .p9-108-side .a-title { font-size: clamp(2rem, 4.2vw, 3.6rem); line-height: 1.25; }
${T}.v108 .p9-108-list { margin: 0; padding: 0; list-style: none; }
${T}.v108 .p9-108-list li { display: flex; gap: 24px; align-items: center; padding: 26px 0; border-bottom: 1px solid var(--line); }
${T}.v108 .p9-108-list li:first-child { padding-top: 0; }
${T}.v108 .p9-108-list li:last-child { border-bottom: 0; }
${T}.v108 .p9-108-av { flex: none; width: 110px; height: 110px; border-radius: 50%; }
${T}.v108 .p9-108-who { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; margin: 0; }
${T}.v108 .p9-108-tag { padding: 4px 12px; border-radius: 999px; background: var(--accent, var(--brand)); color: var(--accent-contrast, #fff); font-size: .82rem; font-weight: 700; }
${T}.v108 .p9-108-say { margin: 10px 0 0; font-size: 1.35rem; font-weight: 500; line-height: 1.45; }

/* 109 색 바탕 · 동그란 사진 흰 카드 */
${T}.v109.p9-109-tone { background: linear-gradient(160deg, var(--tone-brand-bg), color-mix(in srgb, var(--tone-brand-bg) 70%, var(--dark-bg))); color: var(--tone-brand-on); }
${T}.v109.p9-109-tone .sec-head :is(h2, h3, p) { color: var(--tone-brand-on); }
${T}.v109 .sec-head { text-align: center; }
${T}.v109 .p9-109-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 30px; }
${T}.v109 .p9-109-card { padding: 40px 24px 44px; border-radius: var(--radius); background: var(--surface); color: var(--text); text-align: center; box-shadow: var(--shadow); }
${T}.v109 .p9-109-av { width: 170px; height: 170px; margin: 0 auto 26px; border-radius: 50%; }
${T}.v109 .p9-109-card h4 { font-size: 1.35rem; }
${T}.v109 .p9-109-say { margin: 10px 0 0; color: var(--muted); }
${T}.v109 .p9-109-key { display: inline-block; margin: 20px 0 0; font-weight: 700; text-decoration: underline; text-underline-offset: 4px; }
${T}.v109 .p9-109-bio { margin: 6px 0 0; padding: 0; list-style: none; color: var(--muted); font-size: .95rem; line-height: 1.7; }

/* 110 카드 없는 사진 6칸 넘김 */
${T}.v110 .sec-head { text-align: center; }
${T}.v110 .p9-110-row { display: grid; grid-auto-flow: column; grid-auto-columns: calc((100% - 5 * 20px) / 6); gap: 20px; overflow-x: auto; scroll-snap-type: x proximity; padding-bottom: 8px; }
${T}.v110 .p9-110-item { min-width: 0; text-align: center; scroll-snap-align: start; }
${T}.v110 .p9-110-av { aspect-ratio: 4 / 5; border-radius: var(--radius); background: transparent; }
${T}.v110 .p9-110-av.p9-ini { background: linear-gradient(180deg, transparent, var(--brand-soft)); }
${T}.v110 .p9-110-item h4 { margin-top: 14px; font-size: 1.1rem; }
${T}.v110 .p9-110-say { margin: 4px 0 0; color: var(--muted); font-size: .9rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

@media (max-width: 900px) {
  ${T}.v101 .p9-101-grid, ${T}.v104 .p9-104-grid, ${T}.v105 .p9-105-grid, ${T}.v107 .p9-107-grid, ${T}.v108 .p9-108-split { grid-template-columns: minmax(0, 1fr); }
  ${T}.v110 .p9-110-row { grid-auto-columns: calc((100% - 2 * 16px) / 3); gap: 16px; }
}
@media (max-width: 720px) {
  ${T}.v101 .p9-ph-lead { min-height: 360px; }
  ${T}.v101 .p9-101-row { grid-auto-columns: 68%; }
  ${T}.v101 .p9-ph { min-height: 280px; }
  ${T}.v102 .p9-102-row { grid-template-columns: minmax(0, 1fr); gap: 20px; justify-items: center; }
  ${T}.v102 .p9-102-av { width: 160px; height: 160px; }
  ${T}.v102 .p9-102-main { width: 100%; }
  ${T}.v103 .p9-103-list { grid-template-columns: minmax(0, 1fr); }
  ${T}.v103 .p9-103-row { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  ${T}.v103 .p9-103-side { display: grid; grid-template-columns: 110px minmax(0, 1fr); column-gap: 16px; align-items: end; text-align: left; }
  ${T}.v103 .p9-103-av { grid-row: span 2; }
  ${T}.v103 .p9-103-cols { columns: 1; }
  ${T}.v104 .p9-104-card { gap: 18px; padding: 18px; }
  ${T}.v104 .p9-104-av { width: 110px; height: 160px; }
  ${T}.v104 .p9-104-txt h4 { font-size: 1.3rem; }
  ${T}.v105 .p9-105-card { gap: 16px; padding: 20px; align-items: flex-start; }
  ${T}.v105 .p9-105-av { width: 80px; height: 80px; }
  ${T}.v105 .p9-105-txt h4 { font-size: 1.2rem; }
  ${T}.v106 .p9-106-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 12px; }
  ${T}.v106 .p9-106-dl { padding: 0 4px; }
  ${T}.v106 .p9-106-dl div { grid-template-columns: minmax(0, 1fr); gap: 0; }
  ${T}.v107 .p9-107-card { min-height: 280px; }
  ${T}.v107 .p9-107-say { font-size: 1.1rem; }
  ${T}.v108 .p9-108-split { gap: 8px; }
  ${T}.v108 .p9-108-list li { gap: 14px; padding: 18px 0; }
  ${T}.v108 .p9-108-av { width: 68px; height: 68px; }
  ${T}.v108 .p9-108-say { font-size: 1.05rem; }
  ${T}.v109 .p9-109-grid { gap: 16px; }
  ${T}.v109 .p9-109-card { padding: 28px 18px 30px; }
  ${T}.v109 .p9-109-av { width: 120px; height: 120px; margin-bottom: 18px; }
  ${T}.v110 .p9-110-row { grid-auto-columns: calc((100% - 12px) / 2.3); gap: 12px; }
}
`;

// ───────── 같은 모양 · 제외 ─────────
const same = (cluster, sd, brands, by) => ({ kind: '강사소개', cluster, sd, brands, by });
const covered = [
  // 같은 모양 (T-109 more/d-people.js 가 근거로 쓴 반복 군집)
  same(0, 7783, 22, '강사소개#12'), same(1, 8728, 7, '강사소개#13'), same(2, 2004, 5, '강사소개#14'), same(3, 7045, 5, '강사소개#10'),
  same(4, 59, 5, '강사소개#15'), same(5, 6115, 4, '강사소개#16'), same(6, 2083, 4, '강사소개#17'), same(7, 6568, 3, '강사소개#18'),
  same(8, 2616, 3, '강사소개#19'), same(9, 10, 3, '강사소개#20'), same(10, 7506, 3, '강사소개#21'), same(11, 2669, 2, '강사소개#22'),
  same(12, 1180, 2, '강사소개#23'), same(13, 2531, 2, '강사소개#20'), same(14, 431, 2, '강사소개#5'), same(15, 1181, 2, '강사소개#24'),
  same(16, 1414, 2, '강사소개#14'), same(17, 1745, 2, '강사소개#21'), same(18, 5665, 2, '강사소개#23'), same(19, 5969, 2, '강사소개#22'),
  // 같은 모양 (기존 모양과 배치가 같음)
  same(26, 1378, 1, '강사소개#18'), // 과목·한마디 위, 이름 왼쪽 + 사진 오른쪽 아래 카드 4칸
  same(29, 2240, 1, '강사소개#6'), // 과목 탭 아래 어두운 사진 카드 5칸 (팝업에 일부 가림)
  // 제외
  same(20, 7149, 1, '제외:다른 영역(특장점)'), // 소개 글 + 일러스트, 아래 아이콘 4칸(강사진은 그중 한 칸)
  same(24, 2501, 1, '제외:다른 영역(수강료)'),
  same(28, 1270, 1, '제외:다른 영역(커리큘럼)'),
  same(31, 7068, 1, '제외:다른 영역(한 페이지 전체, 강사 칸 없음)'),
  same(32, 53, 1, '제외:다른 영역(숫자띠)'),
  same(34, 55, 1, '제외:다른 영역(후기)'),
  same(36, 131, 1, '제외:팝업에 가림'),
  same(37, 582, 1, '제외:빈 캡처'),
  same(38, 583, 1, '제외:다른 영역(특장점)'),
];

export default {
  blocks: [],
  shapes: [{ type: '강사소개', variants: SHAPES, css: CSS }],
  covered,
};
