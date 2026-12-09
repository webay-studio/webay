// T-104 2단계(한 학원 모양까지 전부) 묶음 (p21-gallery-map). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-143): 조사 영역 '갤러리'(0~48) → 갤러리 101~113, '지도'(0~41) → 지도 101~114.
// 모양(배치·칸 수·비율)만 참고했다. 학원 실제 사진·문구는 쓰지 않는다(샘플 사진·색면만). 빈 값은 그 조각을 빼고 그린다.
// 지도는 외부 지도를 넣지 않는다: 약도 그림이 있으면 그림, 없으면 주소 상자 + 지도 바로가기 링크(기존 방식).
// 넘김 모양은 스크립트 없이 가로 스크롤(scroll-snap)로 넘긴다. 화살표·막대는 꾸밈(aria-hidden).
//
// 갤러리 군집 → 처리 (49개: 새 13, 같은 모양 16, 제외 19, 지도 모양으로 1)
//   새 모양: 13→101 20→102 22→103 26→104 29→105 32→106 33→107 35→108 38→109 42→110 43→111 46→112 47→113
//   같은 모양: 0→#1 1·14→#7 2·4→#6 3·9→#2 5·25→#14 6→#13 7→#10 8→#3 10→#16 11→#11 15→#15 41→#4
//   지도 모양: 19(지도 위 + 아래 아이콘 원 안내) → 지도 101 의 조사에 넣음
//   제외: 27·31·34 팝업 / 17·48 빈 캡처 / 12 FAQ / 16 강좌목록 / 18 채용글 / 21 수업사례 / 23 자료목록 / 24 커리큘럼
//         / 28 분야소개 / 30 홍보포스터 / 36 카카오상담 / 37 수업과정 / 39·40 특장점 / 44 띠배너 / 45 강사소개
// 지도 군집 → 처리 (42개: 새 14, 같은 모양 14, 제외 14)
//   새 모양: 15→101 17→102 18→103 19→104 22→105 23→106 24→107 26→108 31→109 36→110 37→111 39→112 40→113 41→114
//   같은 모양: 0→#3 1→#4 2→#1 3→#13 4→#2 5→#15 6→#7 7·8→#11 9→#10 10→#6 12·14→#12 13→#14
//   제외: 25·28·33 팝업 / 30·32 빈 캡처 / 11 강좌목록 / 16·35 지점 / 20·38 갤러리 / 21 서브제목띠 / 27 등록절차 / 29 학원소개 / 34 푸터
import { esc, safeUrl, telHref, isBlank } from '../../util.js';
import { list, str, head, photos, img, mapLink } from '../parts.js';
import { 갤러리, 지도 } from '../trust.js';

// ───────── 새 입력 항목 (기존 모양은 그대로) ─────────
const addInputs = (def, more) => { if (def) for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(갤러리, {
  버튼글자: { label: '더보기 버튼 글자 (모양 101·106·112·113, 링크가 있을 때만 보임)', type: 'text', default: '사진 더보기' },
  버튼링크: { label: '더보기 버튼 링크 (비우면 버튼 없음)', type: 'link' },
});
addInputs(지도, {
  관목록: { label: '관·지점 목록 [{이름, 주소, 전화, 지도링크}] (모양 105·113, 비우면 학원 정보 하나)', type: 'list' },
});

const S = (p) => `shots/${p}.jpg`;
const 조 = (kind) => (cluster, sd, brands = 1) => ({ kind, cluster, sd, brands });
const GL = 조('갤러리');
const MP = 조('지도');

// ───────── 공용 조각 ─────────
const pad2 = (n) => String(n).padStart(2, '0');
const ext = (h) => (/^https?:/i.test(str(h)) ? ' rel="noopener"' : '');
const p_ = (s, cls) => (isBlank(s) ? '' : `<p${cls ? ` class="${cls}"` : ''}>${esc(s)}</p>`);
const brs = (s) => esc(s).replace(/\r?\n/g, '<br>');

// ═════════════════ 갤러리 101~113 ═════════════════
const G = '.sec-gallery';
const ps = (c) => photos(c.props.항목);
const titleOf = (p) => str(isBlank(p.제목) ? p.설명 : p.제목);
const cap = (p, cls = '') => (isBlank(p.설명) ? '' : `<figcaption${cls ? ` class="${cls}"` : ''}>${esc(p.설명)}</figcaption>`);
const fig = (p, cls = '', extra = '') => `<figure${cls ? ` class="${cls}"` : ''}>${img(p)}${extra}</figure>`;
/** 더보기 버튼: 링크가 있을 때만 */
const more = (c, cls) => {
  if (isBlank(c.props.버튼글자) || isBlank(c.props.버튼링크)) return '';
  const h = safeUrl(c.props.버튼링크);
  return `<a class="${cls}" href="${esc(h)}"${ext(h)}>${esc(c.props.버튼글자)} <span aria-hidden="true">›</span></a>`;
};
const deco = (cls, a = '‹', b = '›') => `<span class="${cls}" aria-hidden="true"><i>${a}</i><i>${b}</i></span>`;

// 101: 큰 사진 + 옆 안내 (군집 13)
const gl101 = (c) => {
  const [first, ...rest] = ps(c);
  return c.wrap(`<div class="p21-g101">${fig(first, 'big', cap(first))}<div class="p21-g101-side">${head(c)}${rest.length ? `<ol>${rest.map((p, i) => `<li><span>${pad2(i + 2)}</span>${esc(titleOf(p) || '학원 모습')}</li>`).join('')}</ol>` : ''}${more(c, 'p21-gbtn')}</div></div>`);
};

// 102: 3칸 게시판 카드 · 사진 + 제목 + 날짜 (군집 20)
const gl102 = (c) => c.wrap(`${head(c)}<div class="p21-g102">${ps(c).map((p) => `<article>${img(p)}<div><h4>${esc(titleOf(p) || '학원 모습')}</h4>${p_(p.날짜, 'p21-gdate')}</div></article>`).join('')}</div>`);

// 103: 큰 사진(글 겹침) + 오른쪽 2×2 설명 (군집 22)
const gl103 = (c) => {
  const [first, ...rest] = ps(c);
  const side = rest.slice(0, 4);
  return c.wrap(`${head(c)}<div class="p21-g103${side.length ? '' : ' solo'}">${fig(first, 'big', cap(first))}${side.length ? `<div class="p21-g103-grid">${side.map((p) => fig(p, '', cap(p))).join('')}</div>` : ''}</div>`);
};

// 104: 왼쪽 글 + 큰 사진(설명 카드 겹침) + 아래 썸네일 줄 (군집 26)
const gl104 = (c) => {
  const all = ps(c);
  const [first] = all;
  const card = isBlank(titleOf(first)) ? '' : `<div class="p21-g104-card"><span>${pad2(1)} / ${pad2(all.length)}</span><b>${esc(titleOf(first))}</b></div>`;
  return c.wrap(`<div class="p21-g104">${head(c)}<div class="p21-g104-main">${fig(first)}${card}</div></div>${all.length > 1 ? `<ul class="p21-g104-thumbs">${all.map((p, i) => `<li${i === 0 ? ' class="on"' : ''}>${img(p)}</li>`).join('')}</ul>` : ''}`);
};

// 105: 왼쪽 글 + 작은 칸 3×2 / 오른쪽 큰 사진 넘김 (군집 29)
const gl105 = (c) => {
  const all = ps(c);
  return c.wrap(`<div class="p21-g105"><div>${head(c)}<div class="p21-g105-mini">${all.slice(0, 6).map((p) => fig(p)).join('')}</div></div><div class="p21-g105-track" tabindex="0" aria-label="사진 넘겨 보기">${all.map((p, i) => fig(p, '', `<span class="p21-gcount">${i + 1} / ${all.length}</span>${cap(p)}`)).join('')}</div></div>`);
};

// 106: 두 칸 테두리 카드 · 제목이 사진 위 (군집 32)
const gl106 = (c) => {
  const b = more(c, 'p21-gbtn');
  return c.wrap(`${head(c)}<div class="p21-g106">${ps(c).map((p) => `<article><h4>${esc(titleOf(p) || '학원 모습')}</h4>${img(p)}${isBlank(p.제목) ? '' : p_(p.설명)}</article>`).join('')}</div>${b ? `<p class="p21-grow">${b}</p>` : ''}`);
};

// 107: 분류 탭 + 작품 넘김 + 아래 진행 막대 (군집 33)
const gl107 = (c) => {
  const all = ps(c);
  const tabs = [...new Set(all.map((p) => str(p.분류).trim()).filter(Boolean))];
  return c.wrap(`${head(c)}${tabs.length > 1 ? `<p class="p21-g107-tabs">${tabs.map((t, i) => `<span${i === 0 ? ' class="on"' : ''}>${esc(t)}</span>`).join('')}</p>` : ''}<div class="p21-g107-track" tabindex="0" aria-label="사진 넘겨 보기">${all.map((p) => fig(p, '', cap(p))).join('')}</div><p class="p21-g107-bar" aria-hidden="true">${all.map((_, i) => `<i${i === 0 ? ' class="on"' : ''}></i>`).join('')}</p>`);
};

// 108: 번호 붙은 세로 사진 3장 · 빈틈 없이, 글 겹침 (군집 35)
const gl108 = (c) => c.wrap(`${head(c)}<div class="p21-g108">${ps(c).slice(0, 3).map((p, i) => fig(p, '', `<div class="p21-g108-ov"><span>${pad2(i + 1)}</span>${isBlank(titleOf(p)) ? '' : `<b>${esc(titleOf(p))}</b>`}</div>`)).join('')}</div>`);

// 109: 어두운 바탕 · 왼쪽 글 + 오른쪽 겹친 사진 묶음 (군집 38)
const gl109 = (c) => {
  const all = ps(c);
  const caps = all.filter((p) => !isBlank(p.설명)).slice(0, 4);
  return c.wrap(`<div class="p21-g109"><div>${head(c)}${caps.length ? `<ul>${caps.map((p) => `<li>${esc(p.설명)}</li>`).join('')}</ul>` : ''}</div><div class="p21-g109-pile n${Math.min(all.length, 3)}">${all.slice(0, 3).map((p) => fig(p)).join('')}</div></div>`, 'dark');
};

// 110: 어두운 바탕 포트폴리오 넘김 · 제목 옆 화살표 (군집 42)
const gl110 = (c) => c.wrap(`<div class="p21-g110-top">${head(c)}${deco('p21-garrows', '←', '→')}</div><div class="p21-g110-track" tabindex="0" aria-label="사진 넘겨 보기">${ps(c).map((p, i) => fig(p, '', `<figcaption><span>${pad2(i + 1)}</span>${esc(titleOf(p))}</figcaption>`)).join('')}</div>`, 'dark');

// 111: 큰 사진 + 아래 썸네일 줄 (군집 43)
const gl111 = (c) => {
  const all = ps(c);
  const [first] = all;
  return c.wrap(`${head(c)}<div class="p21-g111">${fig(first, 'big', cap(first))}${all.length > 1 ? `<ul style="--n:${Math.min(all.length, 6)}">${all.slice(0, 6).map((p, i) => `<li${i === 0 ? ' class="on"' : ''}>${img(p)}</li>`).join('')}</ul>` : ''}</div>`);
};

// 112: 반쪽 색 띠 위 사진 넘김 · PREV/NEXT · 전체 보기 (군집 46)
const gl112 = (c) => c.wrap(`<div class="p21-g112"><div class="p21-g112-top">${head(c)}<div class="p21-g112-ctl">${deco('p21-gpn', 'PREV', 'NEXT')}${more(c, 'p21-g112-all')}</div></div><div class="p21-g112-track" tabindex="0" aria-label="사진 넘겨 보기">${ps(c).map((p) => fig(p, '', cap(p))).join('')}</div></div>`);

// 113: 4칸 벽돌 쌓기 + 더보기 (군집 47)
const gl113 = (c) => {
  const b = more(c, 'p21-gbtn');
  return c.wrap(`${head(c)}<div class="p21-g113">${ps(c).map((p, i) => fig(p, `r${i % 3}`, cap(p))).join('')}</div>${b ? `<p class="p21-grow">${b}</p>` : ''}`);
};

const GL_CSS = `/* 갤러리 101~113 (T-143) */
${G} :is(.p21-g101, .p21-g102, .p21-g103, .p21-g104, .p21-g105, .p21-g106, .p21-g107-track, .p21-g108, .p21-g109, .p21-g110-track, .p21-g111, .p21-g112, .p21-g113) img { display: block; width: 100%; object-fit: cover; background: var(--brand-soft); }
${G} .p21-gbtn { display: inline-flex; align-items: center; gap: 6px; min-height: 46px; padding: 0 26px; border-radius: var(--btn-radius, 999px); border: 1px solid var(--text); color: var(--text); font-weight: 700; text-decoration: none; }
${G} .p21-grow { margin: 28px 0 0; text-align: center; }
${G} .p21-gcount { position: absolute; right: 12px; top: 12px; padding: 2px 10px; border-radius: 999px; background: var(--surface); color: var(--text); font-size: .78rem; font-weight: 700; }
${G} :is(.p21-g105-track, .p21-g107-track, .p21-g110-track, .p21-g112-track) { display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 6px; }
${G} :is(.p21-g105-track, .p21-g107-track, .p21-g110-track, .p21-g112-track) figure { scroll-snap-align: start; min-width: 0; }
${G} .p21-garrows, ${G} .p21-gpn { display: inline-flex; gap: 8px; }
${G} .p21-garrows i, ${G} .p21-gpn i { font-style: normal; display: grid; place-items: center; }
${G}.v101 .p21-g101 { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 40px; align-items: center; }
${G}.v101 .big img { aspect-ratio: 4 / 3; border-radius: var(--radius); }
${G}.v101 .big figcaption { margin-top: 8px; }
${G}.v101 ol { list-style: none; margin: 18px 0 0; padding: 0; display: grid; gap: 4px; }
${G}.v101 li { display: flex; gap: 12px; align-items: baseline; padding: 10px 0; border-bottom: 1px solid var(--line); }
${G}.v101 li span { color: var(--brand-text); font-weight: 800; font-variant-numeric: tabular-nums; }
${G}.v101 .p21-gbtn { margin-top: 22px; }
${G}.v102 .p21-g102 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
${G}.v102 article { min-width: 0; overflow: hidden; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); }
${G}.v102 article img { aspect-ratio: 16 / 10; }
${G}.v102 article div { padding: 14px 16px 16px; }
${G}.v102 h4 { margin: 0; font-size: 1rem; overflow-wrap: anywhere; }
${G}.v102 .p21-gdate { margin: 6px 0 0; font-size: .8rem; color: var(--muted); font-variant-numeric: tabular-nums; }
${G}.v103 .p21-g103 { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 16px; }
${G}.v103 .p21-g103.solo { grid-template-columns: 1fr; }
${G}.v103 .big { position: relative; overflow: hidden; border-radius: var(--radius); }
${G}.v103 .big img { height: 100%; min-height: 320px; aspect-ratio: auto; }
${G}.v103 .big figcaption { position: absolute; left: 0; right: 0; bottom: 0; margin: 0; padding: 40px 20px 18px; background: linear-gradient(transparent, rgba(0, 0, 0, .7)); color: #fff; font-size: 1.05rem; font-weight: 700; }
${G}.v103 .p21-g103-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
${G}.v103 .p21-g103-grid img { aspect-ratio: 4 / 3; border-radius: var(--radius); }
${G}.v103 .p21-g103-grid figcaption { margin-top: 6px; font-size: .86rem; }
${G}.v104 .p21-g104 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.7fr); gap: 40px; align-items: center; }
${G}.v104 .p21-g104-main { position: relative; padding-bottom: 36px; }
${G}.v104 .p21-g104-main img { aspect-ratio: 16 / 10; border-radius: var(--radius); }
${G}.v104 .p21-g104-card { position: absolute; left: 24px; bottom: 0; display: grid; gap: 4px; max-width: min(80%, 340px); padding: 16px 20px; background: var(--surface); border-radius: var(--radius); box-shadow: var(--shadow); }
${G}.v104 .p21-g104-card span { font-size: .75rem; font-weight: 700; color: var(--brand-text); font-variant-numeric: tabular-nums; }
${G}.v104 .p21-g104-card b { overflow-wrap: anywhere; }
${G}.v104 .p21-g104-thumbs { list-style: none; margin: 24px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 10px; }
${G}.v104 .p21-g104-thumbs img { aspect-ratio: 4 / 3; border-radius: calc(var(--radius) / 2); opacity: .55; }
${G}.v104 .p21-g104-thumbs li.on img { opacity: 1; outline: 3px solid var(--brand); outline-offset: -3px; }
${G}.v105 .p21-g105 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr); gap: 40px; align-items: center; }
${G}.v105 .p21-g105-mini { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: 20px; }
${G}.v105 .p21-g105-mini img { aspect-ratio: 1 / 1; border-radius: calc(var(--radius) / 2); }
${G}.v105 .p21-g105-track figure { position: relative; flex: 0 0 100%; }
${G}.v105 .p21-g105-track img { aspect-ratio: 4 / 5; border-radius: var(--radius); }
${G}.v105 .p21-g105-track figcaption { margin-top: 8px; }
${G}.v106 .p21-g106 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; }
${G}.v106 article { min-width: 0; padding: 20px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
${G}.v106 h4 { margin: 0 0 14px; font-size: 1.1rem; overflow-wrap: anywhere; }
${G}.v106 article img { aspect-ratio: 16 / 10; border-radius: calc(var(--radius) / 2); }
${G}.v106 article p { margin: 12px 0 0; font-size: .9rem; color: var(--muted); }
${G}.v107 .p21-g107-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 22px; }
${G}.v107 .p21-g107-tabs span { padding: 8px 18px; border-radius: 999px; border: 1px solid var(--line); font-size: .9rem; }
${G}.v107 .p21-g107-tabs .on { background: var(--brand); border-color: var(--brand); color: var(--brand-contrast); font-weight: 700; }
${G}.v107 .p21-g107-track figure { flex: 0 0 calc((100% - 32px) / 3); }
${G}.v107 .p21-g107-track img { aspect-ratio: 1 / 1; border-radius: var(--radius); }
${G}.v107 .p21-g107-track figcaption { margin-top: 10px; font-weight: 600; color: var(--text); }
${G}.v107 .p21-g107-bar { display: flex; gap: 4px; margin: 22px 0 0; }
${G}.v107 .p21-g107-bar i { flex: 1; height: 3px; background: var(--line); }
${G}.v107 .p21-g107-bar i.on { background: var(--text); }
${G}.v108 .p21-g108 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0; }
${G}.v108 .p21-g108 figure { position: relative; overflow: hidden; }
${G}.v108 .p21-g108 img { aspect-ratio: 3 / 4; border-radius: 0; }
${G}.v108 .p21-g108-ov { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: space-between; padding: 20px; background: linear-gradient(rgba(0, 0, 0, .35), transparent 35%, transparent 55%, rgba(0, 0, 0, .7)); color: #fff; }
${G}.v108 .p21-g108-ov span { font-size: clamp(1.6rem, 3.4vw, 2.6rem); font-weight: 900; line-height: 1; font-variant-numeric: tabular-nums; }
${G}.v108 .p21-g108-ov b { font-size: 1.05rem; overflow-wrap: anywhere; }
${G}.v109 .p21-g109 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 48px; align-items: center; }
${G}.v109 ul { list-style: none; margin: 20px 0 0; padding: 0; display: grid; gap: 10px; }
${G}.v109 li { padding-left: 16px; border-left: 2px solid var(--brand); color: var(--muted); }
${G}.v109 .p21-g109-pile { position: relative; min-height: 400px; }
${G}.v109 .p21-g109-pile figure { position: absolute; width: 62%; box-shadow: 0 18px 40px rgba(0, 0, 0, .45); border-radius: var(--radius); overflow: hidden; }
${G}.v109 .p21-g109-pile img { aspect-ratio: 4 / 3; border-radius: 0; }
${G}.v109 .p21-g109-pile figure:nth-child(1) { left: 0; top: 0; z-index: 1; }
${G}.v109 .p21-g109-pile figure:nth-child(2) { right: 0; top: 18%; z-index: 2; }
${G}.v109 .p21-g109-pile figure:nth-child(3) { left: 16%; bottom: 0; z-index: 3; }
${G}.v109 .p21-g109-pile.n1 { min-height: 0; }
${G}.v109 .p21-g109-pile.n1 figure { position: relative; width: 100%; }
${G}.v109 .p21-g109-pile.n2 { min-height: 320px; }
${G}.v110 .p21-g110-top { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; }
${G}.v110 .p21-garrows i { width: 46px; height: 46px; border-radius: 50%; border: 1px solid var(--line); }
${G}.v110 .p21-g110-track figure { flex: 0 0 calc((100% - 32px) / 3.2); }
${G}.v110 .p21-g110-track img { aspect-ratio: 3 / 4; border-radius: var(--radius); }
${G}.v110 .p21-g110-track figcaption { display: flex; gap: 10px; margin-top: 12px; color: var(--text); font-weight: 600; }
${G}.v110 .p21-g110-track figcaption span { color: var(--muted); font-variant-numeric: tabular-nums; }
${G}.v111 .big img { aspect-ratio: 16 / 8; border-radius: var(--radius); }
${G}.v111 .big figcaption { margin-top: 8px; }
${G}.v111 ul { list-style: none; margin: 12px 0 0; padding: 0; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 10px; }
${G}.v111 li img { aspect-ratio: 4 / 3; border-radius: calc(var(--radius) / 2); opacity: .6; }
${G}.v111 li.on img { opacity: 1; outline: 3px solid var(--brand); outline-offset: -3px; }
${G}.v112 .p21-g112 { position: relative; }
${G}.v112 .p21-g112::before { content: ''; position: absolute; z-index: 0; left: calc(50% - 50vw); right: calc(50% - 50vw); top: calc(-1 * clamp(32px, 6vw, 72px)); height: calc(55% + clamp(32px, 6vw, 72px)); background: var(--brand-soft); }
${G}.v112 .p21-g112 > * { position: relative; z-index: 1; }
${G}.v112 { overflow: hidden; }
${G}.v112 .p21-g112-top { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; flex-wrap: wrap; }
${G}.v112 .p21-g112-ctl { display: flex; align-items: center; gap: 18px; margin-bottom: 18px; }
${G}.v112 .p21-gpn { gap: 14px; font-size: .8rem; font-weight: 700; letter-spacing: .08em; color: var(--muted); }
${G}.v112 .p21-g112-all { font-size: .85rem; font-weight: 700; color: var(--text); text-decoration: none; border-bottom: 1px solid currentColor; }
${G}.v112 .p21-g112-track figure { flex: 0 0 calc((100% - 32px) / 3); }
${G}.v112 .p21-g112-track img { aspect-ratio: 4 / 3; border-radius: var(--radius); }
${G}.v112 .p21-g112-track figcaption { margin-top: 10px; }
${G}.v113 .p21-g113 { columns: 4 200px; column-gap: 14px; }
${G}.v113 .p21-g113 figure { break-inside: avoid; margin: 0 0 14px; }
${G}.v113 .p21-g113 img { border-radius: var(--radius); aspect-ratio: 3 / 4; }
${G}.v113 .p21-g113 .r1 img { aspect-ratio: 4 / 3; }
${G}.v113 .p21-g113 .r2 img { aspect-ratio: 1 / 1; }
${G}.v113 .p21-g113 figcaption { margin-top: 6px; font-size: .85rem; }
@media (max-width: 720px) {
  ${G}:is(.v101, .v104, .v105, .v109) :is(.p21-g101, .p21-g104, .p21-g105, .p21-g109) { grid-template-columns: 1fr; gap: 22px; }
  ${G}.v102 .p21-g102, ${G}.v106 .p21-g106 { grid-template-columns: 1fr; gap: 14px; }
  ${G}.v103 .p21-g103 { grid-template-columns: 1fr; }
  ${G}.v103 .big img { min-height: 0; aspect-ratio: 4 / 3; }
  ${G}.v104 .p21-g104-card { left: 12px; max-width: calc(100% - 24px); }
  ${G}.v104 .p21-g104-thumbs { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
  ${G}.v105 .p21-g105-track img { aspect-ratio: 4 / 3; }
  ${G}:is(.v107, .v110, .v112) :is(.p21-g107-track, .p21-g110-track, .p21-g112-track) figure { flex-basis: 78%; }
  ${G}.v108 .p21-g108 { grid-template-columns: 1fr; }
  ${G}.v108 .p21-g108 img { aspect-ratio: 16 / 10; }
  ${G}.v109 .p21-g109-pile { min-height: 300px; }
  ${G}.v109 .p21-g109-pile figure { width: 70%; }
  ${G}.v110 .p21-garrows { display: none; }
  ${G}.v111 .big img { aspect-ratio: 4 / 3; }
  ${G}.v111 ul { grid-template-columns: repeat(min(var(--n), 4), minmax(0, 1fr)); gap: 6px; }
  ${G}.v111 li:nth-child(n+5) { display: none; }
  ${G}.v112 .p21-g112-ctl { margin-bottom: 14px; }
  ${G}.v113 .p21-g113 { columns: 2; column-gap: 10px; }
  ${G}.v113 .p21-g113 figure { margin-bottom: 10px; }
}`;

// ═════════════════ 지도 101~114 ═════════════════
const M = '.sec-map';
const mapHref = (c) => esc(safeUrl(c.props.지도링크));
/** 약도 그림이 있으면 그림, 없으면 주소 상자 (외부 지도 삽입 없음) */
const mapBox = (c, cls = '') => (isBlank(c.props.지도그림)
  ? `<a class="mp-box ${cls}" href="${mapHref(c)}" rel="noopener"><span>📍 ${esc(c.academy?.주소)}</span><em>지도 열기 ›</em></a>`
  : `<a class="mp-box ${cls}" href="${mapHref(c)}" rel="noopener">${img({ 그림: c.props.지도그림, 설명: '약도' })}</a>`);
const facts = (c, keys = ['주소', '전화', '운영시간', '교통']) => keys
  .map((k) => [k, k === '교통' ? c.props.교통 : c.academy?.[k]]).filter(([, v]) => !isBlank(v));
const ICON = { 주소: '📍', 전화: '📞', 운영시간: '🕒', 교통: '🚌' };
const LABEL = { 주소: '주소', 전화: '대표 전화', 운영시간: '운영 시간', 교통: '교통편' };
const val = (k, v) => (k === '전화' ? `<a href="${esc(telHref(v))}">${esc(v)}</a>` : brs(v));
const tel = (c) => (isBlank(c.academy?.전화) ? '' : esc(telHref(c.academy.전화)));
/** 길찾기(채움) + 전화(선) 버튼 */
const mBtns = (c, cls = 'p21-mbtns', a = '길찾기', b = '전화하기') => `<div class="${cls}"><a class="a-btn fill" href="${mapHref(c)}" rel="noopener">${a}</a>${tel(c) ? `<a class="a-btn line" href="${tel(c)}">${b}</a>` : ''}</div>`;
/** 교통 글: 줄마다 한 칸. "버스: …" 처럼 쓰면 앞말이 꼬리표 */
const ways = (c) => str(c.props.교통).split(/\r?\n/).map((s) => s.trim()).filter(Boolean).map((s) => {
  const m = /^([^:：]{1,12})[:：]\s*(.+)$/.exec(s);
  return m ? { 제목: m[1], 글: m[2] } : { 제목: '', 글: s };
});
/** 관·지점 목록. 비면 학원 정보 하나 */
const branches = (c) => {
  const bs = list(c.props.관목록).filter((b) => b && typeof b === 'object' && (!isBlank(b.이름) || !isBlank(b.주소)));
  if (bs.length) return bs.map((b) => ({ ...b, 링크: isBlank(b.지도링크) ? (isBlank(b.주소) ? '' : mapLink(b.주소)) : safeUrl(b.지도링크) }));
  return [{ 이름: c.academy?.이름, 주소: c.academy?.주소, 전화: c.academy?.전화, 링크: safeUrl(c.props.지도링크) }];
};
const dl = (c, cls, keys) => `<dl class="${cls}">${facts(c, keys).map(([k, v]) => `<div><dt>${LABEL[k]}</dt><dd>${val(k, v)}</dd></div>`).join('')}</dl>`;
const center = (c) => `<div class="sec-head p21-mcenter">${c.atom('제목', 2, { 글: c.props.제목 })}${isBlank(c.props.소개) ? '' : c.atom('본문', 1, { 글: c.props.소개 })}</div>`;

// 101: 가운데 주소 + 큰 지도 + 아래 아이콘 원 안내 (지도 군집 15, 갤러리 군집 19)
const mp101 = (c) => {
  const fs = facts(c, ['전화', '운영시간', '교통']);
  return c.wrap(`${center(c)}${p_(c.academy?.주소, 'p21-m101-addr')}${mapBox(c, 'p21-mwide')}${fs.length ? `<ul class="p21-m101-icons">${fs.map(([k, v]) => `<li><span class="p21-mic" aria-hidden="true">${ICON[k]}</span><b>${LABEL[k]}</b><span>${val(k, v)}</span></li>`).join('')}</ul>` : ''}`);
};

// 102: 큰 지도 + 교통편 색 꼬리표 줄 (군집 17)
const mp102 = (c) => {
  const ws = ways(c);
  const rows = ws.length ? ws : facts(c, ['주소', '전화', '운영시간']).map(([k, v]) => ({ 제목: LABEL[k], 글: v }));
  return c.wrap(`${head(c)}${mapBox(c, 'p21-mwide')}<ul class="p21-m102">${rows.map((w, i) => `<li>${isBlank(w.제목) ? '' : `<span class="t${i % 3}">${esc(w.제목)}</span>`}<p>${esc(w.글)}</p></li>`).join('')}</ul>`);
};

// 103: 연한 바탕 아이콘 줄 + 오른쪽 지도 (군집 18)
const mp103 = (c) => c.wrap(`${head(c)}<div class="p21-m103"><ul>${facts(c).map(([k, v]) => `<li><span class="p21-mic" aria-hidden="true">${ICON[k]}</span><div><b>${LABEL[k]}</b><p>${val(k, v)}</p></div></li>`).join('')}</ul>${mapBox(c)}</div>`);

// 104: 테두리 상자 안 지도 + 항목 줄 + 큰 버튼 (군집 19)
const mp104 = (c) => c.wrap(`${head(c)}<div class="p21-m104">${mapBox(c)}${dl(c, 'p21-m104-dl')}<a class="p21-m104-btn" href="${mapHref(c)}" rel="noopener">지도에서 길찾기 <span aria-hidden="true">›</span></a></div>`);

// 105: 지도 + 관별 목록(핀 단추) (군집 22)
const mp105 = (c) => c.wrap(`${head(c)}<div class="p21-m105">${mapBox(c)}<ul>${branches(c).map((b, i) => `<li${i === 0 ? ' class="on"' : ''}>${b.링크 ? `<a class="p21-m105-pin" href="${esc(b.링크)}" rel="noopener" aria-label="${esc(str(b.이름) || '지점')} 지도 보기">📍</a>` : '<span class="p21-m105-pin" aria-hidden="true">📍</span>'}<div>${isBlank(b.이름) ? '' : `<h4>${esc(b.이름)}</h4>`}${p_(b.주소)}${isBlank(b.전화) ? '' : `<p><a href="${esc(telHref(b.전화))}">${esc(b.전화)}</a></p>`}</div></li>`).join('')}</ul></div>`);

// 106: 굵은 선 아래 항목 + 버튼 두 개 (군집 23)
const mp106 = (c) => c.wrap(`${head(c)}<div class="p21-m106">${dl(c, 'p21-m106-dl')}${mBtns(c)}</div>`);

// 107: 한 줄 주소 띠 + 오른쪽 단추 (군집 24)
const mp107 = (c) => c.wrap(`${head(c)}<div class="p21-m107"><p><span aria-hidden="true">📍</span><b>${esc(c.academy?.주소)}</b>${isBlank(c.academy?.운영시간) ? '' : `<small>${esc(c.academy.운영시간)}</small>`}</p>${mBtns(c, 'p21-mbtns', '지도 보기', '전화')}</div>`);

// 108: 정보 카드 + 오른쪽 지도 (군집 26)
const mp108 = (c) => c.wrap(`${head(c)}<div class="p21-m108"><div class="p21-m108-card">${isBlank(c.academy?.이름) ? '' : `<h3>${esc(c.academy.이름)}</h3>`}${dl(c, 'p21-m108-dl')}${mBtns(c)}</div>${mapBox(c)}</div>`);

// 109: 표 카드 + 버튼 / 오른쪽 큰 지도 (군집 31)
const mp109 = (c) => c.wrap(`<div class="p21-m109"><div>${head(c)}<table class="p21-m109-tbl"><tbody>${facts(c).map(([k, v]) => `<tr><th scope="row">${LABEL[k]}</th><td>${val(k, v)}</td></tr>`).join('')}</tbody></table>${mBtns(c)}</div>${mapBox(c)}</div>`);

// 110: 연한 바탕 · 작은 제목 + 큰 주소 + 버튼 두 개 (군집 36)
const mp110 = (c) => {
  const sub = [c.academy?.운영시간, isBlank(c.academy?.전화) ? '' : `대표 전화 ${c.academy.전화}`].filter((x) => !isBlank(x));
  return c.wrap(`<div class="p21-m110">${isBlank(c.props.제목) ? '' : `<p class="p21-m110-lab">${esc(c.props.제목)}</p>`}<h3>${esc(c.academy?.주소)}</h3>${sub.map((s) => p_(s, 'p21-m110-sub')).join('')}${mBtns(c, 'p21-mbtns', '지도 열기', '전화 상담')}</div>`);
};

// 111: 소개 글 + 사진 넘김 / 옆 작은 지도·정보 (군집 37)
const mp111 = (c) => {
  const pics = photos(c.academy?.사진);
  return c.wrap(`${center(c)}<div class="p21-m111${pics.length ? '' : ' solo'}">${pics.length ? `<div class="p21-m111-track" tabindex="0" aria-label="학원 사진 넘겨 보기">${pics.map((p) => `<figure>${img(p)}</figure>`).join('')}</div>` : ''}<div class="p21-m111-side">${mapBox(c)}${isBlank(c.academy?.이름) ? '' : `<p class="p21-m111-name">${esc(c.academy.이름)}</p>`}${facts(c).map(([k, v]) => `<p>${k === '주소' ? '' : `${LABEL[k]} : `}${val(k, v)}</p>`).join('')}</div></div>`);
};

// 112: 왼쪽 이름·주소·바로가기 / 오른쪽 연락 칸 (군집 39)
const mp112 = (c) => {
  const cells = facts(c, ['전화', '운영시간', '교통']);
  return c.wrap(`<div class="p21-m112"><div>${isBlank(c.props.제목) ? '' : `<p class="p21-m112-lab">${esc(c.props.제목)}</p>`}<h3>${esc(str(c.academy?.이름) || c.props.제목)}</h3>${p_(c.academy?.주소, 'p21-m112-addr')}<a class="p21-m112-btn" href="${mapHref(c)}" rel="noopener">지도에서 확인하기 <span aria-hidden="true">↗</span></a></div>${cells.length ? `<div class="p21-m112-cells">${cells.map(([k, v]) => `<div><small><span aria-hidden="true">${ICON[k]}</span> ${LABEL[k]}</small><strong>${val(k, v)}</strong></div>`).join('')}</div>` : ''}</div>`);
};

// 113: 관 탭 + 가운데 제목·주소·핀 선 + 큰 지도 (군집 40)
const mp113 = (c) => {
  const bs = branches(c);
  return c.wrap(`${bs.length > 1 ? `<p class="p21-m113-tabs">${bs.map((b, i) => `<span${i === 0 ? ' class="on"' : ''}>${esc(str(b.이름) || `${i + 1}관`)}</span>`).join('')}</p>` : ''}<div class="p21-m113">${center(c)}${p_(bs[0].주소, 'p21-m113-addr')}<span class="p21-m113-pin" aria-hidden="true"></span></div>${mapBox(c, 'p21-mwide')}`);
};

// 114: 어두운 바탕 · 왼쪽 큰 제목 + 오른쪽 표 줄 + 테두리 버튼 둘 (군집 41)
const mp114 = (c) => c.wrap(`<div class="p21-m114"><div class="sec-head">${c.atom('제목', 2, { 글: c.props.제목 })}</div><div>${dl(c, 'p21-m114-dl')}<div class="p21-m114-btns"><a href="${mapHref(c)}" rel="noopener"><span aria-hidden="true">📍</span> 찾아오시는 길</a>${tel(c) ? `<a href="${tel(c)}"><span aria-hidden="true">📞</span> 전화 문의</a>` : ''}</div></div></div>`, 'dark');

const MP_CSS = `/* 지도 101~114 (T-143) */
${M} .p21-mbtns { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 20px; }
${M} .p21-mwide { min-height: 420px; }
${M} .p21-mic { flex: none; display: grid; place-items: center; width: 52px; height: 52px; border-radius: 50%; background: var(--brand-soft); font-size: 1.2rem; }
${M} .p21-mcenter { text-align: center; }
${M} dd { margin: 0; overflow-wrap: anywhere; }
${M}.v101 .p21-m101-addr { margin: -6px 0 22px; text-align: center; font-size: 1.1rem; font-weight: 700; overflow-wrap: anywhere; }
${M}.v101 .p21-m101-icons { list-style: none; margin: 28px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 20px; text-align: center; }
${M}.v101 .p21-m101-icons li { display: grid; justify-items: center; gap: 6px; min-width: 0; overflow-wrap: anywhere; }
${M}.v101 .p21-mic { width: 64px; height: 64px; margin-bottom: 4px; background: var(--surface); border: 1px solid var(--line); }
${M}.v101 .p21-m101-icons li > span:last-child { color: var(--muted); font-size: .92rem; }
${M}.v102 .p21-m102 { list-style: none; margin: 20px 0 0; padding: 0; display: grid; gap: 12px; }
${M}.v102 .p21-m102 li { display: flex; gap: 14px; align-items: baseline; min-width: 0; }
${M}.v102 .p21-m102 li > span { flex: none; padding: 3px 12px; border-radius: 4px; font-size: .8rem; font-weight: 700; }
${M}.v102 .p21-m102 .t0 { background: var(--brand); color: var(--brand-contrast); }
${M}.v102 .p21-m102 .t1 { background: var(--text); color: var(--bg); }
${M}.v102 .p21-m102 .t2 { background: var(--brand-soft); color: var(--brand-text); }
${M}.v102 .p21-m102 p { margin: 0; overflow-wrap: anywhere; }
${M}.v103 .p21-m103 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: 0; overflow: hidden; border-radius: var(--radius); background: var(--brand-soft); }
${M}.v103 .p21-m103 ul { list-style: none; margin: 0; padding: 32px; display: grid; gap: 22px; align-content: center; }
${M}.v103 .p21-m103 li { display: flex; gap: 16px; align-items: center; min-width: 0; }
${M}.v103 .p21-mic { background: var(--surface); }
${M}.v103 .p21-m103 li div { min-width: 0; }
${M}.v103 .p21-m103 b { font-size: .82rem; color: var(--brand-text); }
${M}.v103 .p21-m103 li p { margin: 2px 0 0; overflow-wrap: anywhere; }
${M}.v103 .p21-m103 .mp-box { min-height: 380px; border-radius: 0 var(--radius) var(--radius) 0; background: var(--surface); border: 1px solid var(--line); border-left: 0; }
${M}.v104 .p21-m104 { padding: clamp(16px, 3vw, 28px); border: 2px solid var(--line); border-radius: calc(var(--radius) + 6px); }
${M}.v104 .mp-box { min-height: 320px; }
${M}.v104 .p21-m104-dl { margin: 18px 0 0; display: grid; }
${M}.v104 .p21-m104-dl div { display: grid; grid-template-columns: 110px minmax(0, 1fr); gap: 12px; padding: 12px 4px; border-bottom: 1px solid var(--line); }
${M}.v104 dt { font-weight: 700; color: var(--brand-text); }
${M}.v104 .p21-m104-btn { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 56px; margin-top: 20px; border-radius: var(--btn-radius, var(--radius)); background: var(--brand); color: var(--brand-contrast); font-weight: 800; font-size: 1.05rem; text-decoration: none; }
${M}.v105 .p21-m105 { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 24px; align-items: stretch; }
${M}.v105 .mp-box { min-height: 400px; height: 100%; }
${M}.v105 .p21-m105 ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; align-content: start; }
${M}.v105 .p21-m105 li { display: flex; gap: 14px; align-items: flex-start; padding: 16px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
${M}.v105 .p21-m105 li.on { border-color: var(--brand); box-shadow: inset 4px 0 0 var(--brand); }
${M}.v105 .p21-m105-pin { flex: none; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; background: var(--brand-soft); text-decoration: none; }
${M}.v105 .p21-m105 li div { min-width: 0; }
${M}.v105 h4 { margin: 0 0 4px; }
${M}.v105 .p21-m105 li p { margin: 2px 0 0; font-size: .9rem; color: var(--muted); overflow-wrap: anywhere; }
${M}.v106 .p21-m106 { border-top: 3px solid var(--text); }
${M}.v106 .p21-m106-dl { margin: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 40px; }
${M}.v106 .p21-m106-dl div { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: 12px; padding: 18px 0; border-bottom: 1px solid var(--line); }
${M}.v106 dt { font-weight: 700; }
${M}.v106 dd { color: var(--muted); }
${M}.v107 .p21-m107 { display: flex; justify-content: space-between; align-items: center; gap: 16px 28px; flex-wrap: wrap; padding: 22px 28px; border-radius: var(--radius); background: var(--bg-alt, var(--brand-soft)); border: 1px solid var(--line); }
${M}.v107 .p21-m107 p { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 12px; margin: 0; min-width: 0; }
${M}.v107 .p21-m107 b { font-size: 1.15rem; overflow-wrap: anywhere; }
${M}.v107 .p21-m107 small { color: var(--muted); }
${M}.v107 .p21-mbtns { margin: 0; }
${M}.v108 .p21-m108 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr); gap: 24px; align-items: stretch; }
${M}.v108 .p21-m108-card { padding: 28px; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--line); box-shadow: var(--shadow); }
${M}.v108 .p21-m108-card h3 { margin: 0 0 16px; font-size: 1.25rem; }
${M}.v108 .p21-m108-dl { margin: 0; display: grid; gap: 14px; }
${M}.v108 dt { font-size: .78rem; font-weight: 700; color: var(--brand-text); }
${M}.v108 dd { margin-top: 2px; }
${M}.v108 .mp-box { min-height: 360px; height: 100%; }
${M}.v109 .p21-m109 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr); gap: 36px; align-items: stretch; }
${M}.v109 .p21-m109-tbl { width: 100%; border-collapse: collapse; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; font-size: .93rem; }
${M}.v109 .p21-m109-tbl :is(th, td) { padding: 13px 16px; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; overflow-wrap: anywhere; }
${M}.v109 .p21-m109-tbl th { width: 34%; background: var(--brand-soft); color: var(--brand-text); font-weight: 700; }
${M}.v109 .p21-m109-tbl tr:last-child :is(th, td) { border-bottom: 0; }
${M}.v109 .mp-box { min-height: 440px; height: 100%; }
${M}.v110 .p21-m110 { padding: clamp(36px, 7vw, 88px) clamp(20px, 6vw, 72px); border-radius: var(--radius); background: linear-gradient(135deg, var(--brand-soft), var(--bg-alt, var(--surface))); }
${M}.v110 .p21-m110-lab { margin: 0 0 10px; font-size: .85rem; font-weight: 700; color: var(--muted); }
${M}.v110 .p21-m110 > h3 { margin: 0 0 14px; font-size: clamp(1.5rem, 3.6vw, 2.4rem); line-height: 1.25; overflow-wrap: anywhere; }
${M}.v110 .p21-m110-sub { margin: 4px 0 0; color: var(--muted); }
${M}.v110 .p21-mbtns { margin-top: 26px; }
${M}.v111 .p21-m111 { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr); gap: 28px; align-items: start; }
${M}.v111 .p21-m111.solo { grid-template-columns: 1fr; }
${M}.v111 .p21-m111-track { display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; min-width: 0; }
${M}.v111 .p21-m111-track figure { flex: 0 0 100%; margin: 0; scroll-snap-align: start; }
${M}.v111 .p21-m111-track img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius); background: var(--brand-soft); }
${M}.v111 .p21-m111-side .mp-box { min-height: 260px; margin-bottom: 18px; }
${M}.v111 .p21-m111-side p { margin: 4px 0 0; overflow-wrap: anywhere; }
${M}.v111 .p21-m111-name { font-weight: 800; letter-spacing: .02em; }
${M}.v112 .p21-m112 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 40px; align-items: start; }
${M}.v112 .p21-m112-lab { margin: 0 0 10px; font-size: .78rem; font-weight: 700; letter-spacing: .25em; color: var(--brand-text); }
${M}.v112 .p21-m112 h3 { margin: 0; font-size: clamp(1.5rem, 3vw, 2rem); overflow-wrap: anywhere; }
${M}.v112 .p21-m112-addr { margin: 22px 0 0; font-weight: 700; overflow-wrap: anywhere; }
${M}.v112 .p21-m112-btn { display: inline-flex; align-items: center; gap: 10px; min-height: 56px; margin-top: 28px; padding: 0 26px; border: 1px solid var(--brand); border-radius: var(--btn-radius, 6px); color: var(--brand-text); font-weight: 700; text-decoration: none; }
${M}.v112 .p21-m112-cells { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 0 20px; }
${M}.v112 .p21-m112-cells div { display: grid; gap: 8px; padding: 22px 6px; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); min-width: 0; }
${M}.v112 .p21-m112-cells small { color: var(--muted); font-size: .85rem; }
${M}.v112 .p21-m112-cells strong { font-size: 1.1rem; overflow-wrap: anywhere; }
${M}.v112 .p21-m112-cells strong a { color: inherit; text-decoration: none; }
${M}.v113 .p21-m113-tabs { display: flex; flex-wrap: wrap; margin: 0 0 40px; border-bottom: 1px solid var(--line); }
${M}.v113 .p21-m113-tabs span { padding: 14px 28px; background: var(--bg-alt, var(--brand-soft)); font-weight: 600; }
${M}.v113 .p21-m113-tabs .on { background: var(--surface); box-shadow: inset 0 3px 0 var(--brand); }
${M}.v113 .p21-m113 { display: grid; justify-items: center; text-align: center; }
${M}.v113 .p21-m113 .sec-head::before { content: ''; display: block; width: 120px; height: 3px; margin: 0 auto 26px; background: var(--brand); }
${M}.v113 .p21-m113-addr { margin: 0; font-size: 1.15rem; overflow-wrap: anywhere; }
${M}.v113 .p21-m113-pin { position: relative; display: block; width: 1px; height: 32px; margin: 18px 0 28px; background: var(--text); }
${M}.v113 .p21-m113-pin::after { content: ''; position: absolute; left: -3px; bottom: -3px; width: 7px; height: 7px; border-radius: 50%; background: var(--text); }
${M}.v114 .p21-m114 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.8fr); gap: 40px; align-items: start; }
${M}.v114 .p21-m114 .sec-head h2 { font-size: clamp(1.8rem, 3.6vw, 2.6rem); }
${M}.v114 .p21-m114-dl { margin: 0; border-top: 1px solid var(--line); }
${M}.v114 .p21-m114-dl div { display: grid; grid-template-columns: 130px minmax(0, 1fr); gap: 16px; padding: 12px 8px; border-bottom: 1px solid var(--line); }
${M}.v114 dt { font-weight: 700; }
${M}.v114 dd a { color: inherit; }
${M}.v114 .p21-m114-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 36px; }
${M}.v114 .p21-m114-btns a { display: inline-flex; align-items: center; gap: 8px; min-height: 48px; padding: 0 22px; border: 1px solid var(--text); border-radius: 999px; color: var(--text); font-size: .92rem; font-weight: 700; text-decoration: none; }
@media (max-width: 720px) {
  ${M} .p21-mwide { min-height: 260px; }
  ${M}:is(.v103, .v105, .v108, .v109, .v111, .v112, .v114) :is(.p21-m103, .p21-m105, .p21-m108, .p21-m109, .p21-m111, .p21-m112, .p21-m114) { grid-template-columns: 1fr; gap: 20px; }
  ${M}.v103 .p21-m103 { gap: 0; }
  ${M}.v103 .p21-m103 ul { padding: 22px; }
  ${M}.v103 .p21-m103 .mp-box { border-radius: 0 0 var(--radius) var(--radius); border-left: 1px solid var(--line); border-top: 0; }
  ${M}:is(.v103, .v104, .v105, .v108, .v109) .mp-box { min-height: 240px; }
  ${M}:is(.v104, .v106, .v114) :is(.p21-m104-dl, .p21-m106-dl, .p21-m114-dl) div { grid-template-columns: 84px minmax(0, 1fr); gap: 10px; }
  ${M}.v106 .p21-m106-dl { grid-template-columns: 1fr; }
  ${M}.v107 .p21-m107 { padding: 18px; }
  ${M}.v113 .p21-m113-tabs span { flex: 1 1 auto; padding: 12px 14px; text-align: center; }
}`;

// ═════════════════ 모양 목록 ═════════════════
const GALLERY = [
  { id: 101, name: '큰 사진 + 옆 번호 안내', 묶음: '좌우 나눔', usage: 1, source: S('9d58f4f253d3/p0_s08'), 조사: [GL(13, 6582)], html: gl101 },
  { id: 102, name: '3칸 게시판 카드', 묶음: '카드 격자', usage: 1, source: S('cfc8ef43a25a/p2_s03'), 조사: [GL(20, 4755)], html: gl102 },
  { id: 103, name: '큰 사진 + 오른쪽 2×2', 묶음: '큰+작은', usage: 1, source: S('d40cdebb1365/p0_s32'), 조사: [GL(22, 4922)], html: gl103 },
  { id: 104, name: '왼쪽 글 + 큰 사진 + 썸네일 줄', 묶음: '좌우 나눔', usage: 1, source: S('bfcdbfbd76c3/p1_s01'), 조사: [GL(26, 5252)], html: gl104 },
  { id: 105, name: '작은 칸 3×2 + 큰 사진 넘김', 묶음: '넘기기', usage: 1, source: S('7d58f5b626e0/p0_s08'), 조사: [GL(29, 5413)], html: gl105 },
  { id: 106, name: '두 칸 테두리 카드 · 제목 위', 묶음: '카드 격자', usage: 1, source: S('8cd0f9c1862b/p0_s08'), 조사: [GL(32, 5973)], html: gl106 },
  { id: 107, name: '분류 탭 + 넘김 + 진행 막대', 묶음: '넘기기', usage: 1, source: S('32539bd47ce6/p0_s05'), 조사: [GL(33, 6079)], html: gl107 },
  { id: 108, name: '번호 세로 사진 3장 · 빈틈 없이', 묶음: '사진 격자', usage: 1, source: S('00bd00c06784/p0_s02'), 조사: [GL(35, 6139)], html: gl108 },
  { id: 109, name: '어두운 바탕 · 겹친 사진 묶음', 묶음: '어두운 바탕', usage: 1, source: S('5d459705398c/p2_s01'), 조사: [GL(38, 6241)], html: gl109 },
  { id: 110, name: '어두운 포트폴리오 넘김 · 화살표', 묶음: '어두운 바탕', usage: 1, source: S('9d58f4f253d3/p0_s07'), 조사: [GL(42, 6581)], html: gl110 },
  { id: 111, name: '큰 사진 + 아래 썸네일 줄', 묶음: '큰+작은', usage: 1, source: S('3cbbfb9c146c/p1_s15'), 조사: [GL(43, 7309)], html: gl111 },
  { id: 112, name: '반쪽 색 띠 위 사진 넘김', 묶음: '넘기기', usage: 1, source: S('37b69503db57/p0_s04'), 조사: [GL(46, 7730)], html: gl112 },
  { id: 113, name: '4칸 벽돌 쌓기 + 더보기', 묶음: '사진 격자', usage: 1, source: S('63c5bb4dc148/p0_s05'), 조사: [GL(47, 8683)], html: gl113 },
];
const MAP = [
  { id: 101, name: '가운데 주소 + 큰 지도 + 아이콘 원', 묶음: '지도 크게', usage: 2, source: S('e8cfa6923ac6/p2_s02'), 조사: [MP(15, 294), GL(19, 4684)], html: mp101 },
  { id: 102, name: '큰 지도 + 교통 색 꼬리표', 묶음: '지도 크게', usage: 1, source: S('0a5d7cb0f43a/p0_s08'), 조사: [MP(17, 588)], html: mp102 },
  { id: 103, name: '연한 바탕 아이콘 줄 + 오른쪽 지도', 묶음: '좌우 나눔', usage: 1, source: S('ba57207af294/p0_s03'), 조사: [MP(18, 615)], html: mp103 },
  { id: 104, name: '테두리 상자 · 지도 + 항목 + 큰 버튼', 묶음: '상자', usage: 1, source: S('b2f30bf8d675/p0_s21'), 조사: [MP(19, 1686)], html: mp104 },
  { id: 105, name: '지도 + 관별 목록(핀)', 묶음: '좌우 나눔', usage: 1, source: S('4f441c5aab01/p2_s02'), 조사: [MP(22, 4814)], html: mp105 },
  { id: 106, name: '굵은 선 아래 항목 + 버튼 둘', 묶음: '글만', usage: 1, source: S('f27dbfb041ad/p0_s12'), 조사: [MP(23, 4844)], html: mp106 },
  { id: 107, name: '한 줄 주소 띠 + 단추', 묶음: '글만', usage: 1, source: S('0ff95c6591c0/p2_s04'), 조사: [MP(24, 5032)], html: mp107 },
  { id: 108, name: '정보 카드 + 오른쪽 지도', 묶음: '좌우 나눔', usage: 1, source: S('b126d76d6119/p2_s02'), 조사: [MP(26, 5135)], html: mp108 },
  { id: 109, name: '표 카드 + 버튼 / 큰 지도', 묶음: '좌우 나눔', usage: 1, source: S('1bc100e91a35/p1_s04'), 조사: [MP(31, 5537)], html: mp109 },
  { id: 110, name: '큰 주소 + 버튼 둘 (연한 바탕)', 묶음: '글만', usage: 1, source: S('c78ba7ea37b3/p0_s30'), 조사: [MP(36, 6535)], html: mp110 },
  { id: 111, name: '사진 넘김 + 옆 작은 지도·정보', 묶음: '사진 강조', usage: 1, source: S('482051e4fcb0/p2_s03'), 조사: [MP(37, 6894)], html: mp111 },
  { id: 112, name: '이름·주소·바로가기 + 연락 칸', 묶음: '글만', usage: 1, source: S('886b38c0aaa8/p0_s05'), 조사: [MP(39, 7059)], html: mp112 },
  { id: 113, name: '관 탭 + 가운데 주소·핀 선 + 큰 지도', 묶음: '지도 크게', usage: 1, source: S('03810a03ada2/p1_s02'), 조사: [MP(40, 7521)], html: mp113 },
  { id: 114, name: '어두운 바탕 · 제목 + 표 줄 + 버튼 둘', 묶음: '어두운 바탕', usage: 1, source: S('0f6a1a1cd4da/p0_s09'), 조사: [MP(41, 8717)], html: mp114 },
];

// ═════════════════ 같은 모양 · 제외 ═════════════════
const cov = (mk) => (cluster, sd, brands, by) => ({ ...mk(cluster, sd, brands), by });
const gl = cov(GL); const mp = cov(MP);
const covered = [
  // 갤러리 · 같은 모양
  gl(0, 690, 11, '갤러리#1'), gl(1, 4923, 8, '갤러리#7'), gl(14, 7048, 1, '갤러리#7'),
  gl(2, 5418, 8, '갤러리#6'), gl(4, 5828, 6, '갤러리#6'), gl(3, 4534, 6, '갤러리#2'), gl(9, 6902, 3, '갤러리#2'),
  gl(5, 5385, 5, '갤러리#14'), gl(25, 5223, 1, '갤러리#14'), gl(6, 4393, 4, '갤러리#13'), gl(7, 6531, 4, '갤러리#10'),
  gl(8, 7157, 3, '갤러리#3'), gl(10, 6288, 3, '갤러리#16'), gl(11, 5933, 2, '갤러리#11'), gl(15, 1730, 1, '갤러리#15'), gl(41, 6414, 1, '갤러리#4'),
  // 갤러리 · 제외
  gl(27, 5331, 1, '제외:팝업에 가림'), gl(31, 5586, 1, '제외:팝업에 가림'), gl(34, 6105, 1, '제외:팝업에 가림'),
  gl(17, 155, 1, '제외:빈 캡처'), gl(48, 8853, 1, '제외:빈 캡처'),
  gl(12, 677, 1, '제외:다른 영역(FAQ)'), gl(16, 5349, 1, '제외:다른 영역(강좌 목록)'), gl(18, 4618, 1, '제외:다른 영역(채용 글)'),
  gl(21, 4896, 1, '제외:다른 영역(수업 사례)'), gl(23, 4935, 1, '제외:다른 영역(자료 목록)'), gl(24, 4954, 1, '제외:다른 영역(커리큘럼)'),
  gl(28, 5409, 1, '제외:다른 영역(분야 소개)'), gl(30, 5433, 1, '제외:다른 영역(홍보 포스터)'), gl(36, 6214, 1, '제외:다른 영역(카카오상담)'),
  gl(37, 6228, 1, '제외:다른 영역(수업 과정)'), gl(39, 6242, 1, '제외:다른 영역(특장점)'), gl(40, 6248, 1, '제외:다른 영역(특장점)'),
  gl(44, 7389, 1, '제외:다른 영역(띠배너)'), gl(45, 7810, 1, '제외:다른 영역(강사소개)'),
  // 지도 · 같은 모양
  mp(0, 4884, 21, '지도#3'), mp(1, 142, 11, '지도#4'), mp(2, 537, 4, '지도#1'), mp(3, 5213, 3, '지도#13'), mp(4, 5434, 2, '지도#2'),
  mp(5, 8511, 2, '지도#15'), mp(6, 22, 2, '지도#7'), mp(7, 563, 2, '지도#11'), mp(8, 4232, 2, '지도#11'), mp(9, 4926, 2, '지도#10'),
  mp(10, 6440, 2, '지도#6'), mp(12, 4463, 1, '지도#12'), mp(14, 185, 1, '지도#12'), mp(13, 6331, 1, '지도#14'),
  // 지도 · 제외
  mp(25, 5081, 1, '제외:팝업에 가림'), mp(28, 5334, 1, '제외:팝업에 가림'), mp(33, 5564, 1, '제외:팝업에 가림'),
  mp(30, 5392, 1, '제외:빈 캡처'), mp(32, 5501, 1, '제외:빈 캡처'),
  mp(11, 1868, 1, '제외:다른 영역(강좌 목록)'), mp(16, 343, 1, '제외:다른 영역(지점)'), mp(35, 6015, 1, '제외:다른 영역(지점 사진 넘김)'),
  mp(20, 4363, 1, '제외:다른 영역(갤러리)'), mp(38, 6943, 1, '제외:다른 영역(갤러리)'), mp(21, 4683, 1, '제외:다른 영역(서브 제목 띠)'),
  mp(27, 5136, 1, '제외:다른 영역(등록 절차)'), mp(29, 5338, 1, '제외:다른 영역(학원소개)'), mp(34, 5791, 1, '제외:다른 영역(푸터)'),
];

export default {
  blocks: [],
  shapes: [
    { type: '갤러리', variants: GALLERY, css: GL_CSS },
    { type: '지도', variants: MAP, css: MP_CSS },
  ],
  covered,
};
