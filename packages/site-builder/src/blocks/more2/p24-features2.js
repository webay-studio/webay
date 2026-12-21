// T-190 3단계(1,000곳 조사 '새 모양 필요' 군집) 묶음 (p24-features2). 이 파일은 이 몫 작업자만 고친다.
// 맡은 영역: 특장점 14·학원소개 10·숫자띠 2 = 군집 26개 (docs/research/academy-shape-gaps-1000.md '새 모양 필요 목록').
// 규칙은 docs/plans/add-shapes.md, docs/plans/t104-shapes.md, 예시 more2/p21-gallery-map.js·p13-news.js.
//
// 모양 번호: 특장점 401~410 · 학원소개 411~417 · 숫자띠 418~419 (기존 최대 314와 겹치지 않음).
// 군집 → 모양 (cluster 번호는 analysis2/variants_r0.12.json 의 kinds[영역].clusters 순서, sd = center_sd_id)
//   특장점: 4→401 / 36·39→402 / 15·23→403 / 17→404 / 18·22→405 / 16→406 / 24→407 / 35→408 / 37→409 / 38·40→410
//   학원소개: 18·32→411 / 33→412 / 27→413 / 17·29→414 / 21·30→415 / 26→416 / 28→417
//   숫자띠: 5→418 / 10→419
// 같은 모양으로 묶은 군집은 한 모양의 조사 배열에 함께 적었다. 따로 '같은 모양(covered)'으로 적은 군집은 없다.
// 학원 실제 사진·로고·문구는 쓰지 않는다. 사진은 항목 사진 → 학원 사진(돌려 씀) → 색면 순으로 쓰고, 빈 값은 그 조각을 뺀다.
// 소개 문구·이름에 곳 수·개수 숫자를 쓰지 않는다. 숫자는 항목에서 받은 값만 그대로 보여 준다.
import { esc, safeUrl, telHref, isBlank, isPlainObject } from '../../util.js';
import { list, str, head, photos, img } from '../parts.js';

const R = (kind, cluster, sd, brands = 1) => ({ kind, cluster, sd, brands });
const KF = '특장점·학습시스템';
const KA = '학원소개';
const KS = '숫자 카운터 띠';

// ───────── 공용 도우미 ─────────
const two = (i) => String(i + 1).padStart(2, '0');
const br = (s) => esc(s).replace(/\r?\n/g, '<br>');
const para = (s, cls = '') => (isBlank(s) ? '' : `<p${cls ? ` class="${cls}"` : ''}>${br(s)}</p>`);
const h3 = (it, cls = '') => (isBlank(it.제목) ? '' : `<h3${cls ? ` class="${cls}"` : ''}>${esc(it.제목)}</h3>`);
const ext = (link) => (/^https?:/i.test(str(link)) ? ' rel="noopener"' : '');
const arrow = (link) => (/^https?:/i.test(str(link)) ? '↗' : '→');
const splitNum = (s) => { const m = /^\s*([+\-]?[\d][\d.,:~]*)\s*(.*)$/.exec(str(s)); return m ? [m[1], m[2].trim()] : [str(s).trim(), '']; };
/** 사진 한 장: 항목 사진 → 학원 사진(i 번째 돌려 씀) → 없음 */
const pic = (c, own, i, cls) => {
  const p = photos(own)[0] ?? photos(c.academy?.사진)[i % Math.max(1, photos(c.academy?.사진).length)];
  return p ? `<div class="${cls}">${img(p, 'f24-img')}</div>` : `<div class="${cls} f24-noimg" aria-hidden="true"></div>`;
};
/** 항목에 링크(버튼글자)가 있으면 버튼 한 줄 */
const itemBtn = (it, cls) => (isBlank(it.링크) ? '' : `<a class="${cls}" href="${esc(safeUrl(it.링크))}"${ext(it.링크)}>${esc(isBlank(it.버튼글자) ? '자세히 보기' : it.버튼글자)} <span aria-hidden="true">${arrow(it.링크)}</span></a>`);
/** 학원 정보 버튼(섹션 공통): 버튼글자가 있을 때만 */
const propBtn = (c, cls) => {
  const p = c.props;
  if (isBlank(p.버튼글자)) return '';
  const href = isBlank(p.링크) ? (isBlank(c.academy?.전화) ? '' : telHref(c.academy.전화)) : safeUrl(p.링크);
  return href ? `<a class="${cls}" href="${esc(href)}"${ext(href)}>${esc(p.버튼글자)} <span aria-hidden="true">${arrow(href)}</span></a>` : '';
};

// ═════════════════ 특장점 401~410 ═════════════════
const fItems = (c) => list(c.props.항목).filter((it) => isPlainObject(it) && !(isBlank(it.제목) && isBlank(it.글)));
const FS = '.sec-feat';
const fv = (n) => `${FS}.v${n}`;

// 401: 어두운 바탕 · 번호 달린 세로 줄 (군집 4)
const f401 = (c) => c.wrap(`<div class="f24-401">${head(c)}<ol>${fItems(c).map((it, i) => `<li><span class="f24-no">${isBlank(it.라벨) ? two(i) : esc(it.라벨)}</span><div>${h3(it)}${para(it.글)}</div></li>`).join('')}</ol>${propBtn(c, 'f24-btn')}</div>`, 'dark');

// 402: 밝은 바탕 · 아이콘·숫자 칸 한 줄 격자 (군집 36·39)
const f402 = (c) => c.wrap(`<div class="f24-402">${head(c)}<ul>${fItems(c).slice(0, 8).map((it, i) => `<li><span class="f24-402-ic">${isBlank(it.라벨) ? two(i) : esc(it.라벨)}</span><b>${esc(it.제목 ?? '')}</b>${para(it.글)}</li>`).join('')}</ul></div>`);

// 403: 배지 달린 카드 격자 (군집 15·23)
const f403 = (c) => c.wrap(`${head(c)}<div class="f24-403">${fItems(c).slice(0, 6).map((it, i) => `<article><p class="f24-badge">${isBlank(it.라벨) ? `POINT ${two(i)}` : esc(it.라벨)}</p>${h3(it)}${para(it.글)}</article>`).join('')}</div>`);

// 404: 1열 좌우 나눔 · 큰 숫자 + 제목·설명 (군집 17)
const f404 = (c) => c.wrap(`${head(c)}<ol class="f24-404">${fItems(c).slice(0, 4).map((it, i) => `<li><p class="f24-404-no">${isBlank(it.라벨) ? two(i) : esc(it.라벨)}</p><div>${h3(it)}${para(it.글)}</div></li>`).join('')}</ol>`);

// 405: 사진 카드 줄 · 사진 위, 제목·설명 아래 (군집 18·22)
const f405 = (c) => c.wrap(`${head(c)}<div class="f24-405">${fItems(c).slice(0, 4).map((it, i) => `<article>${pic(c, it.사진, i, 'f24-405-ph')}<div>${h3(it)}${para(it.글)}</div></article>`).join('')}</div>`);

// 406: 밝은 바탕 4칸 숫자 카드 (군집 16)
const f406 = (c) => c.wrap(`${head(c)}<div class="f24-406">${fItems(c).slice(0, 4).map((it, i) => `<article><p class="f24-406-no">${isBlank(it.라벨) ? two(i) : esc(it.라벨)}</p>${h3(it)}${para(it.글)}</article>`).join('')}</div>`);

// 407: 사진 2칸 · 사진 위 글 (군집 24)
const f407 = (c) => c.wrap(`${head(c)}<div class="f24-407">${fItems(c).slice(0, 2).map((it, i) => `<article>${pic(c, it.사진, i, 'f24-407-ph')}<div>${isBlank(it.라벨) ? '' : `<p class="f24-407-lab">${esc(it.라벨)}</p>`}${h3(it)}${para(it.글)}</div></article>`).join('')}</div>`);

// 408: 가로 넘김 카드 · 스크롤 스냅, 스크립트 없음 (군집 35)
const f408 = (c) => c.wrap(`${head(c)}<ol class="f24-408" tabindex="0" aria-label="옆으로 밀어 보기">${fItems(c).map((it, i) => `<li>${pic(c, it.사진, i, 'f24-408-ph')}<div>${isBlank(it.라벨) ? '' : `<p class="f24-408-lab">${esc(it.라벨)}</p>`}${h3(it)}${para(it.글)}</div></li>`).join('')}</ol>`);

// 409: 어두운 바탕 · 3칸 카드 + 항목별 버튼 (군집 37)
const f409 = (c) => c.wrap(`${head(c)}<div class="f24-409">${fItems(c).slice(0, 3).map((it, i) => `<article><p class="f24-409-no">${isBlank(it.라벨) ? two(i) : esc(it.라벨)}</p>${h3(it)}${para(it.글)}${itemBtn(it, 'f24-409-btn')}</article>`).join('')}</div>`, 'dark');

// 410: 좌우 나눔 두 줄 · 왼쪽 큰 라벨 + 오른쪽 제목·설명 (군집 38·40)
const f410 = (c) => c.wrap(`${head(c)}<ul class="f24-410">${fItems(c).slice(0, 2).map((it, i) => `<li><p class="f24-410-big">${isBlank(it.라벨) ? two(i) : esc(it.라벨)}</p><div>${h3(it)}${para(it.글)}</div></li>`).join('')}</ul>`);

// ═════════════════ 학원소개 411~417 ═════════════════
const AS = '.sec-about';
const av = (n) => `${AS}.v${n}`;
const feats = (c) => list(c.props.특징).map((f) => (typeof f === 'string' ? { 제목: f } : f ?? {})).filter((f) => !isBlank(f.제목) || !isBlank(f.글));
const pics = (c) => photos(c.props.사진);
const bodyP = (c) => para(c.props.본문, 'f24-body');
const iconOf = (f, i) => (isBlank(f.아이콘) ? two(i) : esc(f.아이콘));

// 411: 좌우 나눔 줄 · 왼쪽 글 + 오른쪽 특징 줄 (군집 18·32)
const a411 = (c) => c.wrap(`<div class="p24-a411"><div class="p24-a411-side">${head(c)}${bodyP(c)}${propBtn(c, 'f24-btn')}</div><ul>${feats(c).slice(0, 5).map((f, i) => `<li><span>${iconOf(f, i)}</span><div>${h3(f)}${para(f.글)}</div></li>`).join('')}</ul></div>`);

// 412: 어두운 바탕 · 왼쪽 제목 + 오른쪽 특징 줄 (군집 33)
const a412 = (c) => c.wrap(`<div class="p24-a412">${head(c)}<ul>${feats(c).slice(0, 4).map((f, i) => `<li><p>${iconOf(f, i)}</p><div>${h3(f)}${para(f.글)}</div></li>`).join('')}</ul>${propBtn(c, 'f24-btn')}</div>`, 'dark');

// 413: 사진 한 장 + 특징 목록 · 둥근 버튼 (군집 27)
const a413 = (c) => c.wrap(`<div class="p24-a413">${pic(c, c.props.사진, 0, 'p24-a413-ph')}<div>${head(c)}${bodyP(c)}<ol>${feats(c).slice(0, 4).map((f, i) => `<li><b>${iconOf(f, i)}</b>${esc(f.제목 ?? '')}${isBlank(f.글) ? '' : `<small>${esc(f.글)}</small>`}</li>`).join('')}</ol>${propBtn(c, 'f24-btn round')}</div></div>`);

// 414: 정사각 사진 카드 줄 · 사진·제목·설명 (군집 17·29)
const a414 = (c) => c.wrap(`${head(c)}<div class="p24-a414">${feats(c).slice(0, 3).map((f, i) => `<article>${pic(c, f.사진 ?? c.props.사진, i, 'p24-a414-ph')}${h3(f)}${para(f.글)}</article>`).join('')}</div>${propBtn(c, 'f24-btn')}`);

// 415: 여러 열 카드 격자 · 아이콘·제목·설명 (군집 21·30)
const a415 = (c) => c.wrap(`${head(c)}<div class="p24-a415">${feats(c).slice(0, 8).map((f, i) => `<article><span class="p24-a415-ic">${iconOf(f, i)}</span>${h3(f)}${para(f.글)}</article>`).join('')}</div>`);

// 416: 배지 3칸 카드 (군집 26)
const a416 = (c) => c.wrap(`${head(c)}<div class="p24-a416">${feats(c).slice(0, 3).map((f, i) => `<article>${isBlank(f.아이콘) ? '' : `<p class="p24-a416-badge">${esc(f.아이콘)}</p>`}${h3(f)}${para(f.글)}</article>`).join('')}</div>`);

// 417: 텍스트 줄 목록 · 번호와 얇은 구분선 (군집 28)
const a417 = (c) => c.wrap(`<div class="p24-a417">${head(c)}<ol>${feats(c).slice(0, 4).map((f, i) => `<li><span>${two(i)}</span><div>${h3(f)}${para(f.글)}</div></li>`).join('')}</ol>${propBtn(c, 'f24-btn')}</div>`);

// ═════════════════ 숫자띠 418~419 ═════════════════
const TS = '.sec-stats';
const tv = (n) => `${TS}.v${n}`;
const sItems = (c) => list(c.props.항목).map((r) => {
  if (r == null || typeof r !== 'object' || isBlank(str(r.숫자).trim())) return null;
  const [num, unit] = r.단위 == null ? splitNum(r.숫자) : [str(r.숫자).trim(), str(r.단위)];
  return { num, unit, label: str(r.라벨 ?? r.제목), sub: str(r.글 ?? r.설명 ?? '') };
}).filter(Boolean);

// 418: 가운데 제목 · 숫자 칸 4개 나란히 (군집 5)
const t418 = (c) => c.wrap(`${head(c)}<ul class="p24-t418">${sItems(c).slice(0, 4).map((s) => `<li><b>${esc(s.num)}</b>${s.unit ? `<span>${esc(s.unit)}</span>` : ''}${isBlank(s.label) ? '' : `<p>${esc(s.label)}</p>`}${isBlank(s.sub) ? '' : `<small>${esc(s.sub)}</small>`}</li>`).join('')}</ul>`);

// 419: 왼쪽 제목 · 오른쪽 숫자 두 칸 · 아이콘 자리 (군집 10)
const t419 = (c) => c.wrap(`<div class="p24-t419">${head(c)}<ol>${sItems(c).slice(0, 4).map((s, i) => `<li><span aria-hidden="true">${two(i)}</span><div><p><b>${esc(s.num)}</b>${s.unit ? `<em>${esc(s.unit)}</em>` : ''}</p>${isBlank(s.label) ? '' : `<small>${esc(s.label)}</small>`}</div></li>`).join('')}</ol></div>`);

// ───────── CSS ─────────
const F_CSS = `/* 특장점 401~410 (T-194) */
${fv(401)} .f24-401 ol { list-style: none; margin: 32px 0 0; padding: 0; max-width: 880px; }
${fv(401)} .f24-401 li { display: grid; grid-template-columns: minmax(72px, max-content) minmax(0, 1fr); gap: 16px; padding: 22px 0; border-bottom: 1px solid color-mix(in srgb, currentColor 18%, transparent); }
${fv(401)} .f24-no { font-weight: 800; color: var(--accent-text, var(--brand-text, var(--brand))); font-size: 1.1rem; }
${fv(401)} .f24-401 h3 { font-size: 1.15rem; }
${fv(401)} .f24-401 p { margin: 6px 0 0; opacity: .85; }
${fv(401)} .f24-btn { display: inline-flex; margin-top: 24px; font-weight: 700; color: inherit; text-decoration: none; }
${fv(402)} .f24-402 ul { list-style: none; margin: 32px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 130px), 1fr)); gap: 12px; }
${fv(402)} .f24-402 li { display: grid; justify-items: center; align-content: start; gap: 6px; padding: 20px 10px; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--line); text-align: center; min-width: 0; }
${fv(402)} .f24-402-ic { display: grid; place-items: center; min-width: 48px; height: 48px; padding: 0 10px; box-sizing: border-box; white-space: nowrap; border-radius: 999px; background: var(--brand-soft); color: var(--brand-text); font-weight: 800; }
${fv(402)} .f24-402 b { font-size: .98rem; overflow-wrap: anywhere; }
${fv(402)} .f24-402 p { margin: 0; font-size: .85rem; color: var(--muted); overflow-wrap: anywhere; }
${fv(403)} .f24-403 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 16px; margin-top: 32px; }
${fv(403)} .f24-403 article { padding: 24px; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--line); min-width: 0; }
${fv(403)} .f24-badge { display: inline-block; margin: 0 0 14px; padding: 4px 12px; border-radius: 999px; background: var(--text); color: var(--bg); font-size: .78rem; font-weight: 800; }
${fv(403)} .f24-403 .f24-badge { color: var(--bg); }
${fv(403)} .f24-403 h3 { font-size: 1.08rem; }
${fv(403)} .f24-403 p { margin: 8px 0 0; color: var(--muted); }
${fv(404)} .f24-404 { list-style: none; margin: 32px 0 0; padding: 0; display: grid; gap: 0; }
${fv(404)} .f24-404 li { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: clamp(16px, 4vw, 48px); align-items: baseline; padding: 24px 0; border-top: 1px solid var(--line); }
${fv(404)} .f24-404-no { margin: 0; font-size: clamp(1.8rem, 3.4vw, 2.6rem); font-weight: 800; line-height: 1.1; color: var(--brand-text); overflow-wrap: anywhere; }
${fv(404)} .f24-404 h3 { font-size: 1.2rem; }
${fv(404)} .f24-404 p { margin: 8px 0 0; color: var(--muted); }
@media (max-width: 720px) { ${fv(404)} .f24-404 li { grid-template-columns: 1fr; gap: 8px; } }
${fv(405)} .f24-405 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 20px; margin-top: 32px; }
${fv(405)} .f24-405 article { display: grid; border-radius: var(--radius); overflow: hidden; background: var(--surface); border: 1px solid var(--line); min-width: 0; }
${fv(405)} .f24-405-ph { aspect-ratio: 4 / 3; background: var(--brand-soft); }
${fv(405)} .f24-405 article > div { padding: 18px 20px 22px; }
${fv(405)} .f24-405 h3 { font-size: 1.05rem; }
${fv(405)} .f24-405 p { margin: 6px 0 0; color: var(--muted); font-size: .92rem; }
${fv(406)} .f24-406 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr)); gap: 16px; margin-top: 32px; }
${fv(406)} .f24-406 article { padding: 26px 22px; border-radius: var(--radius); background: var(--brand-soft); min-width: 0; }
${fv(406)} .f24-406-no { margin: 0 0 12px; font-size: clamp(2rem, 3.6vw, 2.8rem); font-weight: 800; line-height: 1; color: var(--brand-text); overflow-wrap: anywhere; }
${fv(406)} .f24-406 h3 { font-size: 1.05rem; }
${fv(406)} .f24-406 p { margin: 6px 0 0; color: var(--muted); font-size: .92rem; }
${fv(407)} .f24-407 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 24px; margin-top: 32px; }
${fv(407)} .f24-407 article { min-width: 0; }
${fv(407)} .f24-407-ph { aspect-ratio: 16 / 10; border-radius: var(--radius); overflow: hidden; background: var(--brand-soft); }
${fv(407)} .f24-407 article > div { padding-top: 16px; }
${fv(407)} .f24-407-lab { margin: 0 0 6px; font-size: .82rem; font-weight: 700; color: var(--brand-text); }
${fv(407)} .f24-407 h3 { font-size: 1.12rem; }
${fv(407)} .f24-407 p { margin: 6px 0 0; color: var(--muted); }
${fv(408)} .f24-408 { display: flex; gap: 16px; margin: 32px 0 0; padding: 4px 0 16px; list-style: none; overflow-x: auto; scroll-snap-type: x mandatory; -webkit-overflow-scrolling: touch; }
${fv(408)} .f24-408 li { flex: 0 0 min(78%, 280px); scroll-snap-align: start; display: grid; gap: 12px; padding: 18px; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--line); min-width: 0; }
${fv(408)} .f24-408-ph { aspect-ratio: 4 / 3; border-radius: calc(var(--radius) - 4px); overflow: hidden; background: var(--brand-soft); }
${fv(408)} .f24-408 h3 { font-size: 1.04rem; }
${fv(408)} .f24-408 p { margin: 4px 0 0; color: var(--muted); font-size: .92rem; }
${fv(408)} .f24-408-lab { margin: 0; font-size: .8rem; font-weight: 700; color: var(--brand-text); }
${fv(409)} .f24-409 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 16px; margin-top: 32px; }
${fv(409)} .f24-409 article { display: flex; flex-direction: column; padding: 26px; border-radius: var(--radius); border: 1px solid color-mix(in srgb, currentColor 22%, transparent); min-width: 0; }
${fv(409)} .f24-409-no { margin: 0 0 14px; font-weight: 800; color: var(--accent-text, var(--brand-text, var(--brand))); }
${fv(409)} .f24-409 h3 { font-size: 1.1rem; }
${fv(409)} .f24-409 p { margin: 8px 0 0; opacity: .85; }
${fv(409)} .f24-409-btn { margin-top: auto; padding-top: 18px; font-weight: 700; color: inherit; text-decoration: none; }
${fv(410)} .f24-410 { list-style: none; margin: 32px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 16px; }
${fv(410)} .f24-410 li { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 20px; align-items: center; padding: 24px; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--line); min-width: 0; }
${fv(410)} .f24-410-big { margin: 0; font-size: clamp(1.8rem, 3vw, 2.4rem); font-weight: 800; color: var(--brand-text); overflow-wrap: anywhere; }
${fv(410)} .f24-410 h3 { font-size: 1.05rem; }
${fv(410)} .f24-410 p { margin: 6px 0 0; color: var(--muted); font-size: .92rem; }
@media (max-width: 720px) { ${fv(410)} .f24-410 li { grid-template-columns: 1fr; } }
${[401, 402, 403, 404, 405, 406, 407, 408, 409, 410].map((n) => `${fv(n)} h3 { margin: 0; word-break: keep-all; }\n${fv(n)} p { word-break: keep-all; overflow-wrap: anywhere; }\n${fv(n)} .f24-img { display: block; width: 100%; height: 100%; object-fit: cover; }`).join('\n')}`;

const A_CSS = `/* 학원소개 411~417 (T-194) */
${av(411)} .p24-a411 { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 7fr); gap: clamp(28px, 5vw, 72px); align-items: start; }
${av(411)} .p24-a411 ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 0; }
${av(411)} .p24-a411 li { display: grid; grid-template-columns: 56px minmax(0, 1fr); gap: 16px; padding: 20px 0; border-top: 1px solid var(--line); min-width: 0; }
${av(411)} .p24-a411 li > span { font-weight: 800; color: var(--brand-text); }
${av(411)} .p24-a411 h3 { font-size: 1.1rem; }
${av(411)} .p24-a411 p { margin: 6px 0 0; color: var(--muted); }
${av(411)} .f24-btn { display: inline-flex; margin-top: 24px; padding: 12px 22px; border-radius: var(--btn-radius, var(--radius)); background: var(--brand); color: var(--brand-contrast); font-weight: 700; text-decoration: none; }
@media (max-width: 720px) { ${av(411)} .p24-a411 { grid-template-columns: 1fr; } }
${av(412)} .p24-a412 ul { list-style: none; margin: 32px 0 0; padding: 0; display: grid; gap: 0; }
${av(412)} .p24-a412 li { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 18px; padding: 22px 0; border-bottom: 1px solid color-mix(in srgb, currentColor 18%, transparent); min-width: 0; }
${av(412)} .p24-a412 li > p { margin: 0; font-weight: 800; font-size: 1.1rem; color: var(--accent-text, var(--brand-text, var(--brand))); }
${av(412)} .p24-a412 h3 { font-size: 1.15rem; }
${av(412)} .p24-a412 li p + p, ${av(412)} .p24-a412 div p { margin: 6px 0 0; opacity: .85; }
${av(412)} .f24-btn { display: inline-flex; margin-top: 28px; font-weight: 700; color: inherit; text-decoration: none; }
${av(413)} .p24-a413 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: clamp(24px, 4vw, 56px); align-items: center; }
${av(413)} .p24-a413-ph { aspect-ratio: 4 / 3; border-radius: var(--radius); overflow: hidden; background: var(--brand-soft); min-width: 0; }
${av(413)} .p24-a413 ol { list-style: none; margin: 24px 0 0; padding: 0; display: grid; gap: 14px; }
${av(413)} .p24-a413 li { display: grid; gap: 2px; padding-left: 14px; border-left: 3px solid var(--brand); min-width: 0; overflow-wrap: anywhere; }
${av(413)} .p24-a413 li b { color: var(--brand-text); font-size: .85rem; }
${av(413)} .p24-a413 small { color: var(--muted); }
${av(413)} .f24-btn.round { border-radius: 999px; padding: 12px 24px; background: var(--brand); color: var(--brand-contrast); font-weight: 700; text-decoration: none; }
${av(414)} .p24-a414 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 20px; margin-top: 32px; }
${av(414)} .p24-a414 article { display: grid; gap: 12px; min-width: 0; }
${av(414)} .p24-a414-ph { aspect-ratio: 1 / 1; border-radius: var(--radius); overflow: hidden; background: var(--brand-soft); }
${av(414)} .p24-a414 h3 { font-size: 1.05rem; }
${av(414)} .p24-a414 p { margin: 0; color: var(--muted); font-size: .92rem; }
${av(414)} .f24-img { display: block; width: 100%; height: 100%; object-fit: cover; }
${av(415)} .p24-a415 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr)); gap: 14px; margin-top: 32px; }
${av(415)} .p24-a415 article { padding: 22px 18px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); text-align: center; min-width: 0; overflow-wrap: anywhere; }
${av(415)} .p24-a415-ic { display: grid; place-items: center; width: 44px; height: 44px; margin: 0 auto 12px; border-radius: 50%; background: var(--brand-soft); color: var(--brand-text); font-weight: 800; }
${av(415)} .p24-a415 h3 { font-size: 1rem; }
${av(415)} .p24-a415 p { margin: 6px 0 0; color: var(--muted); font-size: .88rem; }
${av(416)} .p24-a416 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); gap: 18px; margin-top: 32px; }
${av(416)} .p24-a416 article { padding: 28px 24px; border-radius: var(--radius); background: var(--brand-soft); min-width: 0; }
${av(416)} .p24-a416-badge { display: inline-block; margin: 0 0 14px; padding: 4px 12px; border-radius: 4px; background: var(--text); color: var(--bg); font-size: .8rem; font-weight: 700; }
${av(416)} .p24-a416 h3 { font-size: 1.1rem; }
${av(416)} .p24-a416 p { margin: 8px 0 0; color: var(--muted); }
${av(417)} .p24-a417 ol { list-style: none; margin: 32px 0 0; padding: 0; display: grid; gap: 0; }
${av(417)} .p24-a417 li { display: grid; grid-template-columns: 48px minmax(0, 1fr); gap: 14px; padding: 20px 0; border-top: 1px solid var(--line); min-width: 0; }
${av(417)} .p24-a417 li > span { font-size: .9rem; font-weight: 800; color: var(--brand-text); padding-top: 4px; }
${av(417)} .p24-a417 h3 { font-size: 1.08rem; }
${av(417)} .p24-a417 p { margin: 6px 0 0; color: var(--muted); }
${av(417)} .f24-btn { display: inline-flex; margin-top: 24px; font-weight: 700; color: var(--brand-text); text-decoration: none; }
${av(411)} h3, ${av(412)} h3, ${av(413)} h3, ${av(414)} h3, ${av(415)} h3, ${av(416)} h3, ${av(417)} h3 { margin: 0; word-break: keep-all; }
${av(411)} p, ${av(412)} p, ${av(413)} p, ${av(414)} p, ${av(415)} p, ${av(416)} p, ${av(417)} p { word-break: keep-all; overflow-wrap: anywhere; }
`;

const T_CSS = `/* 숫자띠 418~419 (T-194) */
${tv(418)} .p24-t418 { list-style: none; margin: 36px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 0; text-align: center; }
${tv(418)} .p24-t418 li { display: grid; justify-items: center; gap: 6px; padding: 24px 16px; border-left: 1px solid var(--line); min-width: 0; overflow-wrap: anywhere; }
${tv(418)} .p24-t418 li:first-child { border-left: 0; }
${tv(418)} .p24-t418 b { font-size: clamp(2.2rem, 4vw, 3rem); font-weight: 800; line-height: 1.05; letter-spacing: -.02em; color: var(--brand-text); }
${tv(418)} .p24-t418 li > span { font-size: 1.05rem; font-weight: 700; }
${tv(418)} .p24-t418 p { margin: 0; font-weight: 700; }
${tv(418)} .p24-t418 small { color: var(--muted); }
@media (max-width: 720px) { ${tv(418)} .p24-t418 li:nth-child(odd) { border-left: 0; } }
${tv(419)} .p24-t419 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: clamp(24px, 4vw, 56px); align-items: center; }
${tv(419)} .p24-t419 ol { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 14px; }
${tv(419)} .p24-t419 li { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 12px; align-items: center; padding: 18px; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--line); min-width: 0; }
${tv(419)} .p24-t419 li > span { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; background: var(--brand-soft); color: var(--brand-text); font-size: .8rem; font-weight: 800; }
${tv(419)} .p24-t419 p { margin: 0; line-height: 1; }
${tv(419)} .p24-t419 b { font-size: clamp(1.6rem, 3vw, 2.2rem); font-weight: 800; color: var(--text); overflow-wrap: anywhere; }
${tv(419)} .p24-t419 em { margin-left: 4px; font-style: normal; font-weight: 700; color: var(--brand-text); }
${tv(419)} .p24-t419 small { display: block; margin-top: 6px; color: var(--muted); }
`;

export default {
  blocks: [],
  shapes: [
    { type: '특장점', variants: [
      { id: 401, name: '어두운 번호 세로 줄', 묶음: '세로 목록', usage: 14, source: 'shots/175090747619/p0_s01.jpg', 조사: [R(KF, 4, 11299, 14)], html: f401 },
      { id: 402, name: '아이콘 칸 한 줄 격자', 묶음: '칸 격자', usage: 4, source: 'shots/49f24c52bace/p0_s07.jpg', 조사: [R(KF, 36, 10328, 2), R(KF, 39, 14464, 2)], html: f402 },
      { id: 403, name: '배지 달린 카드 격자', 묶음: '카드 격자', usage: 8, source: 'shots/06b3c685378a/p0_s06.jpg', 조사: [R(KF, 15, 11876, 5), R(KF, 23, 14883, 3)], html: f403 },
      { id: 404, name: '왼쪽 큰 숫자 줄', 묶음: '좌우 나눔', usage: 5, source: 'shots/50d45da232e5/p0_s04.jpg', 조사: [R(KF, 17, 16277, 5)], html: f404 },
      { id: 405, name: '사진 카드 줄', 묶음: '카드 격자', usage: 7, source: 'shots/af9751138ba8/p0_s03.jpg', 조사: [R(KF, 18, 17801, 4), R(KF, 22, 11003, 3)], html: f405 },
      { id: 406, name: '연한 바탕 숫자 4칸', 묶음: '카드 격자', usage: 5, source: 'shots/a2afc6ad95df/p0_s13.jpg', 조사: [R(KF, 16, 13510, 5)], html: f406 },
      { id: 407, name: '사진 두 칸 큰 그림', 묶음: '카드 격자', usage: 2, source: 'shots/163ff0da34c5/p0_s11.jpg', 조사: [R(KF, 24, 10275, 2)], html: f407 },
      { id: 408, name: '가로 넘김 사진 카드', 묶음: '카드 넘김', usage: 2, source: 'shots/5a4205a367b2/p1_s05.jpg', 조사: [R(KF, 35, 9194, 2)], html: f408 },
      { id: 409, name: '어두운 3칸 버튼 카드', 묶음: '어두운 바탕', usage: 2, source: 'shots/366948dc8594/p0_s01.jpg', 조사: [R(KF, 37, 11267, 2)], html: f409 },
      { id: 410, name: '좌우 나눔 두 칸 큰 숫자', 묶음: '좌우 나눔', usage: 4, source: 'shots/5296490d392c/p0_s06.jpg', 조사: [R(KF, 38, 11574, 2), R(KF, 40, 16307, 2)], html: f410 },
    ], css: F_CSS },
    { type: '학원소개', variants: [
      { id: 411, name: '왼쪽 글 · 오른쪽 특징 줄', 묶음: '좌우 나눔', usage: 5, source: 'shots/12d2869ab7d7/p1_s04.jpg', 조사: [R(KA, 18, 11537, 3), R(KA, 32, 15930, 2)], html: a411 },
      { id: 412, name: '어두운 바탕 특징 줄', 묶음: '좌우 나눔', usage: 2, source: 'shots/02c6fcf6e86d/p2_s01.jpg', 조사: [R(KA, 33, 16602, 2)], html: a412 },
      { id: 413, name: '사진 한 장 · 특징 목록', 묶음: '좌우 나눔', usage: 2, source: 'shots/d62dca7e6436/p0_s06.jpg', 조사: [R(KA, 27, 10730, 2)], html: a413 },
      { id: 414, name: '정사각 사진 카드 줄', 묶음: '카드 격자', usage: 5, source: 'shots/3d98cc87edff/p1_s03.jpg', 조사: [R(KA, 17, 11336, 3), R(KA, 29, 12779, 2)], html: a414 },
      { id: 415, name: '여러 칸 아이콘 카드', 묶음: '카드 격자', usage: 4, source: 'shots/e684b1fe3556/p0_s06.jpg', 조사: [R(KA, 21, 13280, 2), R(KA, 30, 14265, 2)], html: a415 },
      { id: 416, name: '배지 3칸 카드', 묶음: '카드 격자', usage: 2, source: 'shots/d04712ee95ad/p1_s04.jpg', 조사: [R(KA, 26, 9875, 2)], html: a416 },
      { id: 417, name: '번호 텍스트 줄 목록', 묶음: '목록형', usage: 2, source: 'shots/66c63ad4bfd6/p1_s01.jpg', 조사: [R(KA, 28, 12634, 2)], html: a417 },
    ], css: A_CSS },
    { type: '숫자띠', variants: [
      { id: 418, name: '가운데 숫자 네 칸 띠', 묶음: '가운데 정렬', usage: 4, source: 'shots2/21831a55c8ab/pg449_n03.jpg', 조사: [R(KS, 5, 11960, 4)], html: t418 },
      { id: 419, name: '왼쪽 제목 · 숫자 카드 줄', 묶음: '좌우 나눔', usage: 2, source: 'shots/cca1b456872c/p0_s05.jpg', 조사: [R(KS, 10, 11699, 2)], html: t419 },
    ], css: T_CSS },
  ],
  covered: [],
};
