// T-104 2단계(한 학원 모양까지 전부) 묶음 (p08-result). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-129): 조사 영역 '합격실적'(variants_r0.12.json) 군집 54~106 (53개, 모두 brands=1) → 합격실적 모양 201~223.
// 배치·비율·여백만 참고했다. 실제 학생 이름·학교·사진·로고·문구는 쓰지 않는다. 내용은 props(학원.실적)에서 오고 빈 값이면 그 조각을 뺀다.
// 사람 사진 자리는 항목에 사진이 있을 때만 쓰고, 없으면 첫 글자 동그라미·색면으로 그린다.
// 군집 → 처리
//   새 모양: 54→201 55→202 60→203 63→204(뒤쪽 합격사례 화면 기준) 66→205 67→206 69→207 70→208 71→209 75→210 77→211 78→212
//            81→213 83→214 84→215 85→216 87→217 88→218 93→219 96→220 102→221 104→222 105→223
//   같은 모양(covered): 없음 (기존 1~26과 겹치는 군집 없음)
//   제외(covered): 다른 영역 — 특장점 56 / 커리큘럼 58·74 / 공지소식 59·95 / 메인배너 61 / 학원소개 62 / 후기 64·65·89 / 강좌 72 / FAQ 73
//                  영상 76·91 / 상담 안내 82·94 / 갤러리 90·92 / 안내 글 링크 106
//                  팝업에 가림 68·79·86 / 빈 캡처 80·103 / 캡처 없음 57·97·98·99·100·101
import { esc, safeUrl, isBlank } from '../../util.js';

const K = '합격실적';
const R = (cluster, sd, brands = 1) => ({ kind: K, cluster, sd, brands });
const X = (cluster, sd, why) => ({ kind: K, cluster, sd, brands: 1, by: `제외:${why}` });
const S = 'shots';

// ───────── 작은 도우미 ─────────
const list = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (v == null ? '' : String(v));
const opt = (v, html) => (isBlank(v) ? '' : html);
const items = (c) => list(c.props.항목).map((r) => (typeof r === 'string' ? { 제목: r } : r ?? {})).filter((r) => !isBlank(r.제목) || !isBlank(r.숫자));
const big = (r) => (isBlank(r.숫자) ? str(r.연도) : str(r.숫자));
/** "1,200명" → 큰 숫자 + 작은 단위 */
const numHtml = (s) => {
  const m = str(s).match(/^(\D*?)(\d[\d,.]*)(.*)$/);
  return m ? `${m[1] ? `<small>${esc(m[1])}</small>` : ''}${esc(m[2])}${m[3] ? `<small>${esc(m[3])}</small>` : ''}` : esc(s);
};
/** "1,200명" → 1200 (없으면 0) */
const numVal = (s) => { const m = str(s).match(/\d[\d,.]*/); return m ? Number(m[0].replace(/,/g, '')) || 0 : 0; };
const firstYear = (its) => its.map((r) => str(r.연도)).find((y) => !isBlank(y)) ?? '';
const title = (c) => c.atom('제목', 2, { 글: c.props.제목 });
const intro = (c) => opt(c.props.소개, c.atom('본문', 1, { 글: c.props.소개 }));
const label = (c, cls = 'r8-label') => opt(c.props.라벨, `<p class="${cls}">${esc(c.props.라벨)}</p>`);
const button = (c, v = 1, cls = 'r8-btn') => opt(c.props.버튼글자, `<div class="${cls}">${c.atom('버튼', v, { 글자: c.props.버튼글자, 링크: c.props.버튼링크 || '#' })}</div>`);
const headCenter = (c, pill = false) => `<div class="sec-head r8-hc">${label(c, pill ? 'r8-pill' : 'r8-label')}${title(c)}${intro(c)}</div>`;
const headSplit = (c) => `<div class="r8-hs"><div>${label(c)}${title(c)}</div>${opt(c.props.소개, `<div class="r8-hs-r">${intro(c)}</div>`)}</div>`;
/** 학교 로고 자리: 첫 글자 동그라미 (실제 로고 대신) */
const emblem = (r, cls = 'r8-em') => `<span class="${cls}" aria-hidden="true">${esc(str(r.제목).trim().slice(0, 1) || '★')}</span>`;
const photoOf = (c) => { const v = c.academy.사진; const f = (Array.isArray(v) ? v : isBlank(v) ? [] : [v])[0]; return !f ? '' : typeof f === 'string' ? f : str(f.그림); };
const bgImg = (src) => opt(src, `<img class="r8-bg" src="${esc(safeUrl(src))}" alt="" loading="lazy">`);
const more = (r, text = '자세히 보기') => opt(r.링크, `<a class="r8-more" href="${esc(safeUrl(r.링크))}">${text} →</a>`);
const SVG_PLAY = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
const SVG_TROPHY = (s = 28) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8M9 18h6"/></svg>`;
const SVG_STAR = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor"/></svg>';
const SVG_SEARCH = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>';
const SVG_PERSON = '<svg viewBox="0 0 60 80" aria-hidden="true"><circle cx="30" cy="26" r="13" fill="currentColor"/><path d="M6 80c0-16 11-28 24-28s24 12 24 28z" fill="currentColor"/></svg>';
const LAUREL = (flip) => `<svg class="r8-laurel${flip ? ' r' : ''}" viewBox="0 0 24 64" aria-hidden="true"><path d="M18 62C6 50 4 30 12 4" fill="none" stroke="currentColor" stroke-width="1.6"/>${[10, 20, 30, 40, 50].map((y, i) => `<ellipse cx="${7 + i * 0.4}" cy="${y}" rx="5" ry="2.4" transform="rotate(-35 ${7 + i * 0.4} ${y})" fill="currentColor"/><ellipse cx="${15 + i * 0.3}" cy="${y + 4}" rx="4.4" ry="2" transform="rotate(30 ${15 + i * 0.3} ${y + 4})" fill="currentColor"/>`).join('')}</svg>`;
const medal = (inner = '') => `<span class="r8-medal">${LAUREL(false)}<span>${inner}</span>${LAUREL(true)}</span>`;

// ═════════════════════════════════════════════════════════
// 합격실적 201~223
// ═════════════════════════════════════════════════════════

// 201 (군집 54) 합격 인터뷰 영상 썸네일 격자: 테두리 16:9 판 + 재생 단추 + 큰 문구
const s201 = (c) => {
  const cards = items(c).map((r) => `<article class="r8-201-card"><div class="r8-201-thumb">${opt(r.사진, `<img src="${esc(safeUrl(r.사진))}" alt="" loading="lazy">`)}${opt(r.연도, `<span class="r8-201-tag">${esc(r.연도)}</span>`)}<b>${esc(big(r) || r.제목)}</b><span class="r8-201-play">${SVG_PLAY}</span></div><h4>${esc(r.제목)}</h4>${opt(r.글, `<p>${esc(r.글)}</p>`)}${more(r, '영상 보기')}</article>`).join('');
  return c.wrap(`${headCenter(c)}<div class="r8-201-grid">${cards}</div>`, 'r8');
};

// 202 (군집 55) 정사각 로고 카드 한 줄 (옆으로 넘김)
const s202 = (c) => {
  const cards = items(c).map((r) => `<div class="r8-202-card">${emblem(r)}<strong>${esc(r.제목)}</strong>${opt(big(r), `<span>${esc(big(r))}</span>`)}</div>`).join('');
  return c.wrap(`${headCenter(c)}<div class="r8-202-row" tabindex="0" aria-label="실적 넘겨 보기">${cards}</div>`, 'r8');
};

// 203 (군집 60) 격자 바탕 + 큰 후기 카드 / 왼쪽선 카드 줄 + 아래 숫자 띠
const s203 = (c) => {
  const its = items(c);
  const [lead, ...rest] = its;
  const leadCard = lead ? `<article class="r8-203-lead"><div class="r8-203-who">${emblem(lead)}<div><strong>${esc(lead.제목)}</strong>${opt(lead.연도, `<span class="r8-chip">${esc(lead.연도)}</span>`)}</div></div>${opt(lead.글, `<blockquote>${esc(lead.글)}</blockquote>`)}${opt(lead.숫자, `<div class="r8-203-bar"><span style="width:${Math.max(18, Math.min(100, numVal(lead.숫자) || 70))}%"></span><b>${esc(lead.숫자)}</b></div>`)}</article>` : '';
  const side = rest.map((r) => `<li><strong>${esc(r.제목)}</strong>${opt(r.글, `<span>${esc(r.글)}</span>`)}${opt(big(r), `<b>${esc(big(r))}</b>`)}</li>`).join('');
  const band = its.filter((r) => !isBlank(r.숫자)).map((r) => `<div><b>${numHtml(r.숫자)}</b><span>${esc(r.제목)}</span></div>`).join('');
  return c.wrap(`${headCenter(c, true)}<div class="r8-203-main${side ? '' : ' one'}">${leadCard}${opt(side, `<ul class="r8-203-side">${side}</ul>`)}</div>${opt(band, `<div class="r8-203-band">${band}</div>`)}`, 'r8 r8-grid-bg');
};

// 204 (군집 63) 왼쪽 학교 목록(합격 알약) + 오른쪽 상세 판
const s204 = (c) => {
  const its = items(c);
  const [lead] = its;
  const rows = its.map((r, i) => `<li class="${i === 0 ? 'on' : ''}">${emblem(r)}<strong>${esc(r.제목)}</strong>${opt(big(r), `<span class="r8-pill-s">${esc(big(r))}</span>`)}</li>`).join('');
  const detail = lead ? `<div class="r8-204-detail">${opt(lead.연도, `<span class="r8-chip">${esc(lead.연도)}</span>`)}<h3>${esc(lead.제목)}</h3>${opt(lead.숫자, `<b class="r8-204-num">${numHtml(lead.숫자)}</b>`)}${opt(lead.글, `<p>${esc(lead.글)}</p>`)}${more(lead)}${button(c, 2)}</div>` : '';
  return c.wrap(`${headCenter(c)}<div class="r8-204-wrap"><ul class="r8-204-list">${rows}</ul>${detail}</div>`, 'r8');
};

// 205 (군집 66) 어두운 바탕 + 동그라미 아이콘 + 큰 숫자 4칸 (카드 없음)
const s205 = (c) => {
  const cells = items(c).map((r) => `<div class="r8-205-cell"><span class="r8-205-ic">${SVG_STAR}</span>${opt(big(r), `<b>${numHtml(big(r))}</b>`)}<strong>${esc(r.제목)}</strong>${opt(r.글, `<span>${esc(r.글)}</span>`)}</div>`).join('');
  return c.wrap(`${headCenter(c)}<div class="r8-205-grid">${cells}</div>`, 'r8 dark');
};

// 206 (군집 67) 어두운 축하 띠: 월계 엠블럼 + 큰 축하 제목 + 명단 펼침 단추
const s206 = (c) => {
  const its = items(c);
  const year = firstYear(its);
  const rows = its.map((r) => `<li><span>${esc(r.제목)}</span>${opt(big(r), `<b>${esc(big(r))}</b>`)}</li>`).join('');
  return c.wrap(`<div class="r8-206-band">${medal(esc(year || '★'))}<div class="r8-206-mid">${label(c, 'r8-206-label')}<div class="r8-206-title">${title(c)}</div>${opt(c.props.소개, `<p class="r8-206-sub">${esc(c.props.소개)}</p>`)}</div>${its.length ? `<details class="r8-206-more"><summary>${esc(c.props.버튼글자 || '명단 보기')}</summary><ul>${rows}</ul></details>` : ''}</div>`, 'r8 dark');
};

// 207 (군집 69) 알약 분류 줄 + 넓은 카드 한 장씩 넘김
const s207 = (c) => {
  const its = items(c);
  const keys = [...new Set(its.map((r) => str(r.분류).trim() || str(r.연도).trim()).filter(Boolean))];
  const pills = keys.length ? `<div class="r8-207-pills"><span class="on">전체</span>${keys.map((k) => `<span>${esc(k)}</span>`).join('')}</div>` : '';
  const cards = its.map((r, i) => `<article class="r8-207-card"><div class="r8-207-meta">${[r.연도, r.분류].filter((x) => !isBlank(x)).map((x) => `<span class="r8-chip">${esc(x)}</span>`).join('')}<span class="r8-207-n">${i + 1} / ${its.length}</span></div><h4>${esc(r.제목)}</h4>${opt(r.숫자, `<b>${numHtml(r.숫자)}</b>`)}${opt(r.글, `<p>${esc(r.글)}</p>`)}${more(r)}</article>`).join('');
  return c.wrap(`${headCenter(c)}${pills}<div class="r8-207-track" tabindex="0" aria-label="실적 넘겨 보기">${cards}</div>`, 'r8');
};

// 208 (군집 70) 왼쪽 초대형 합계 + 작은 숫자 / 오른쪽 줄마다 점 막대
const s208 = (c) => {
  const its = items(c);
  const [lead, ...rest] = its;
  const max = Math.max(1, ...its.map((r) => numVal(r.숫자)));
  const left = `<div class="r8-208-left">${label(c)}${title(c)}${lead ? `<p class="r8-208-big">${numHtml(big(lead))}</p><p class="r8-208-cap">${esc(lead.제목)}${opt(lead.글, ` · ${esc(lead.글)}`)}</p>` : ''}${rest.length ? `<div class="r8-208-small">${rest.slice(0, 3).map((r) => `<div><b>${numHtml(big(r))}</b><span>${esc(r.제목)}</span></div>`).join('')}</div>` : ''}</div>`;
  const rows = its.map((r) => {
    const on = isBlank(r.숫자) ? 0 : Math.max(1, Math.round((numVal(r.숫자) / max) * 20));
    return `<li><span class="r8-208-k">${esc(r.연도 || r.제목)}</span><span class="r8-208-dots" aria-hidden="true">${Array.from({ length: 20 }, (_, i) => `<i${i < on ? ' class="on"' : ''}></i>`).join('')}</span><b>${esc(big(r))}</b><span class="r8-208-t">${esc(r.제목)}</span></li>`;
  }).join('');
  return c.wrap(`<div class="r8-208-wrap">${left}<ul class="r8-208-rows">${rows}</ul></div>`, 'r8 dark');
};

// 209 (군집 71) 흰 바탕 2단 요약: 큰 숫자 2개 + 세로선 옆 목록 / 점 묶음 + 펼쳐 보기
const s209 = (c) => {
  const its = items(c);
  const half = Math.ceil(its.length / 2);
  const col = (part) => `<div class="r8-209-col"><div class="r8-209-nums">${part.slice(0, 2).map((r) => `<div><b>${numHtml(big(r))}</b><span>${esc(r.제목)}</span></div>`).join('')}</div>${part.length > 2 ? `<ul class="r8-209-list">${part.slice(2).map((r) => `<li>${esc(r.제목)}${opt(big(r), ` <b>${esc(big(r))}</b>`)}</li>`).join('')}</ul>` : ''}<div class="r8-209-dots" aria-hidden="true">${part.map((r) => `<span>${Array.from({ length: Math.min(12, Math.max(3, Math.round(Math.log10(numVal(r.숫자) + 1) * 4))) }, () => '<i></i>').join('')}</span>`).join('')}</div></div>`;
  const notes = its.filter((r) => !isBlank(r.글)).map((r) => `<li><strong>${esc(r.제목)}</strong> ${esc(r.글)}</li>`).join('');
  return c.wrap(`<div class="r8-209-head">${label(c)}${title(c)}${intro(c)}</div><div class="r8-209-cols">${col(its.slice(0, half))}${its.length > 1 ? col(its.slice(half)) : ''}</div>${opt(notes, `<details class="r8-209-more"><summary>기준 자세히 보기</summary><ul>${notes}</ul></details>`)}${button(c, 1)}`, 'r8');
};

// 210 (군집 75) 연한 바탕 + 얇은 테두리 인용 카드 넘김 + 아래 점
const s210 = (c) => {
  const its = items(c);
  const cards = its.map((r) => `<article class="r8-210-card">${emblem(r, 'r8-em lg')}<h4>${esc(r.제목)}</h4>${opt(r.글, `<p>“${esc(r.글)}”</p>`)}${opt(big(r), `<span class="r8-210-pill">${esc(big(r))}</span>`)}${more(r)}</article>`).join('');
  const dots = its.length > 1 ? `<div class="r8-210-dots" aria-hidden="true">${its.map((_, i) => `<i${i === 0 ? ' class="on"' : ''}></i>`).join('')}</div>` : '';
  return c.wrap(`<div class="r8-210-head"><div class="r8-210-t">${title(c)}${intro(c)}</div>${button(c, 2, 'r8-210-all')}</div><div class="r8-210-track" tabindex="0" aria-label="실적 넘겨 보기">${cards}</div>${dots}`, 'r8 tone-cream');
};

// 211 (군집 77) 위 절반 사진 바탕 머리 + 아래로 걸친 카드 4칸(둘째 카드 떠 있음) + 진행 막대
const s211 = (c) => {
  const its = items(c);
  const src = c.props.배경사진 || photoOf(c);
  const cards = its.map((r, i) => `<article class="r8-211-card${i === 1 || its.length === 1 ? ' up' : ''}"><h4>${esc(r.제목)}</h4>${opt(r.글, `<p>${esc(r.글)}</p>`)}${opt(r.연도, `<span class="r8-211-who">${esc(r.연도)}</span>`)}${opt(big(r), `<span class="r8-211-seal">${esc(big(r))}</span>`)}</article>`).join('');
  return c.wrap(`<div class="r8-211-top${src ? ' has-bg' : ''}">${bgImg(src)}<div class="r8-211-head"><div>${label(c)}${title(c)}</div>${opt(c.props.버튼글자, `<a class="r8-211-link" href="${esc(safeUrl(c.props.버튼링크 || '#'))}">${esc(c.props.버튼글자)} →</a>`)}</div></div><div class="r8-211-grid">${cards}</div><div class="r8-211-bar" aria-hidden="true"><span style="width:${Math.round(100 / Math.max(1, Math.ceil(its.length / 4)))}%"></span></div>`, 'r8');
};

// 212 (군집 78) 게시판형 목록: Total 건수 + 번호·제목·성과·연도 표
const s212 = (c) => {
  const its = items(c);
  const rows = its.map((r, i) => `<tr><td class="r8-212-no">${its.length - i}</td><td class="r8-212-t"><strong>${esc(r.제목)}</strong>${opt(r.글, `<span>${esc(r.글)}</span>`)}</td><td class="r8-212-n">${esc(big(r))}</td><td class="r8-212-y">${esc(r.연도)}</td></tr>`).join('');
  return c.wrap(`${title(c)}${intro(c)}<p class="r8-212-total">Total <b>${its.length}</b></p><table class="r8-212-table"><thead><tr><th class="r8-212-no">번호</th><th>제목</th><th>성과</th><th class="r8-212-y">연도</th></tr></thead><tbody>${rows}</tbody></table>`, 'r8');
};

// 213 (군집 81) 미색 바탕 + 위 좌우(연도 알약·제목 / 흰 요약 카드) + 4칸 학교 카드(첫 칸 진하게)
const s213 = (c) => {
  const its = items(c);
  const year = firstYear(its);
  const cards = its.map((r, i) => `<article class="r8-213-card${i === 0 ? ' on' : ''}">${emblem(r)}<h4>${esc(r.제목)}</h4>${opt(big(r), `<b>${numHtml(big(r))}</b>`)}${opt(r.글, `<p>${esc(r.글)}</p>`)}${opt(r.연도, `<span class="r8-213-tag">${esc(r.연도)}</span>`)}</article>`).join('');
  const sum = opt(c.props.소개, `<div class="r8-213-sum">${intro(c)}</div>`);
  return c.wrap(`<div class="r8-213-top"><div>${opt(c.props.라벨 || year, `<span class="r8-pill">${esc(c.props.라벨 || year)}</span>`)}${title(c)}</div>${sum}</div><div class="r8-213-grid">${cards}</div>${button(c, 1, 'r8-btn r8-center')}`, 'r8 tone-cream');
};

// 214 (군집 83) 큰 연도 머리 + 금색 선 문구 / 큰 카드 줄(첫 칸 강조) + 작은 카드 격자
const s214 = (c) => {
  const its = items(c);
  const year = firstYear(its);
  const nBig = its.length <= 3 ? its.length : its.length > 4 ? 4 : 2;
  const bigs = its.slice(0, nBig).map((r, i) => `<article class="r8-214-big${i === 0 ? ' on' : ''}"><b>${numHtml(big(r))}</b><span>${esc(r.제목)}</span></article>`).join('');
  const smalls = its.slice(nBig).map((r) => `<div class="r8-214-small">${opt(big(r), `<b>${esc(big(r))}</b>`)}<span>${esc(r.제목)}</span>${opt(r.글, `<em>${esc(r.글)}</em>`)}</div>`).join('');
  return c.wrap(`<div class="r8-214-panel"><div class="r8-214-head"><div>${opt(year, `<p class="r8-214-year">${esc(year)}</p>`)}${title(c)}</div>${opt(c.props.소개, `<div class="r8-214-note">${intro(c)}</div>`)}</div>${label(c, 'r8-214-bar')}<div class="r8-214-bigs">${bigs}</div>${opt(smalls, `<div class="r8-214-smalls">${smalls}</div>`)}${button(c, 1, 'r8-btn r8-center')}</div>`, 'r8 r8-alt');
};

// 215 (군집 84) 세로 포스터: 리본 제목 + 학교별 큰 '합격' 줄 + 누적 숫자 + 바둑판 칸
const s215 = (c) => {
  const its = items(c);
  // 합계는 단위가 모두 같을 때만 (예: 모두 '명')
  const units = [...new Set(its.map((r) => (str(r.숫자).match(/\d[\d,.]*(.*)$/) ?? [])[1]))];
  const total = units.length === 1 && units[0] !== undefined ? its.reduce((s, r) => s + numVal(r.숫자), 0) : 0;
  const unit = units[0] ?? '';
  const rows = its.map((r) => `<li>${emblem(r)}<strong>${esc(r.제목)}</strong>${opt(big(r), `<b>${esc(big(r))}</b>`)}</li>`).join('');
  const tiles = its.map((r, i) => `<div class="${i % 2 ? '' : 'on'}"><span>${esc(r.제목)}</span></div>`).join('');
  return c.wrap(`<div class="r8-215-poster"><div class="r8-215-ribbon">${title(c)}</div>${intro(c)}<ul class="r8-215-rows">${rows}</ul>${its.length > 1 && total > 0 ? `<p class="r8-215-total"><span>모두 합쳐</span><b>${esc(total.toLocaleString('ko-KR'))}${opt(unit, `<small>${esc(unit)}</small>`)}</b></p>` : ''}<div class="r8-215-tiles">${tiles}</div></div>`, 'r8');
};

// 216 (군집 85) 합격증 카드 2줄이 옆으로 흐름 (사선 띠 + 증서 모양)
const s216 = (c) => {
  const its = items(c);
  const card = (r) => `<li class="r8-216-card"><div class="r8-216-band">${opt(r.연도, `<span>${esc(r.연도)}</span>`)}<strong>${esc(r.제목)}</strong>${opt(big(r), `<b>${esc(big(r))}</b>`)}</div><div class="r8-216-paper" aria-hidden="true"><i class="r8-216-seal"></i><i></i><i></i><i class="s"></i></div></li>`;
  // 카드가 적어도 한 벌이 넓은 화면(약 1600px)을 채우게 되풀이해 흐름 끝 빈칸이 안 생기게 한다
  const rep = Math.max(1, Math.ceil(5 / Math.max(1, its.length)));
  const one = Array.from({ length: rep }, () => its.map(card).join('')).join('');
  const dur = Math.max(16, its.length * rep * 6);
  const track = (rev) => `<div class="r8-216-view"><ul class="r8-216-track${rev ? ' rev' : ''}" style="--r8-dur:${dur}s">${one}${one}</ul></div>`;
  return c.wrap(`${headCenter(c)}${track(false)}${its.length > 1 ? track(true) : ''}`, 'r8 tone-cream');
};

// 217 (군집 87) 머리 좌우(라벨·제목 / 오른쪽 작은 주석) + 연도 알약 탭 + 카드
const s217 = (c) => {
  const its = items(c);
  const years = [...new Set(its.map((r) => str(r.연도).trim()).filter(Boolean))];
  const tabs = years.length ? `<div class="r8-217-tabs"><span class="on">전체 ${its.length}</span>${years.map((y) => `<span>${esc(y)}</span>`).join('')}</div>` : '';
  const cards = its.map((r) => `<article class="r8-217-card">${opt(r.연도, `<span class="r8-217-y">${esc(r.연도)}</span>`)}<h4>${esc(r.제목)}</h4>${opt(r.숫자, `<b>${numHtml(r.숫자)}</b>`)}${opt(r.글, `<p>${esc(r.글)}</p>`)}</article>`).join('');
  return c.wrap(`${headSplit(c)}${tabs}<div class="r8-217-grid">${cards}</div>`, 'r8');
};

// 218 (군집 88) 둥근 판: 검색창 + 학교 칩 여러 줄 + '총 N건'
const s218 = (c) => {
  const its = items(c);
  const chips = `<span class="on">전체</span>${its.map((r) => `<span>${esc(r.제목)}</span>`).join('')}`;
  const rows = its.map((r) => `<li><strong>${esc(r.제목)}</strong>${opt(r.글, `<span>${esc(r.글)}</span>`)}${opt(big(r), `<b>${esc(big(r))}</b>`)}</li>`).join('');
  return c.wrap(`${title(c)}${intro(c)}<div class="r8-218-bar"><label class="r8-218-search">${SVG_SEARCH}<input type="search" placeholder="학교·과정 찾기" aria-label="실적 찾기"></label><div class="r8-218-chips">${chips}</div><p class="r8-218-count">총 <b>${its.length}</b>건</p></div><ul class="r8-218-list">${rows}</ul>`, 'r8');
};

// 219 (군집 93) 명단 포스터 카드 2장: 위 색 판(연도·큰 제목) + 아래 띠 제목 + 명단 표
const s219 = (c) => {
  const its = items(c);
  const half = Math.ceil(its.length / 2);
  const parts = its.length > 1 ? [its.slice(0, half), its.slice(half)] : [its];
  const cards = parts.map((part, i) => `<article class="r8-219-card"><div class="r8-219-top">${opt(firstYear(part), `<span class="r8-219-year">${esc(firstYear(part))}</span>`)}<h3>${esc(c.props.제목 || '합격 명단')}</h3>${opt(c.props.라벨, `<p>${esc(c.props.라벨)}</p>`)}</div><p class="r8-219-strip">명단 ${parts.length > 1 ? i + 1 : ''}</p><ul>${part.map((r) => `<li><strong>${esc(r.제목)}</strong>${opt(r.글, `<span>${esc(r.글)}</span>`)}${opt(big(r), `<b>${esc(big(r))}</b>`)}</li>`).join('')}</ul></article>`).join('');
  return c.wrap(`${headCenter(c)}<div class="r8-219-grid${parts.length === 1 ? ' one' : ''}">${cards}</div>`, 'r8 r8-soft');
};

// 220 (군집 96) 어두운 바탕 + 세로선으로 나눈 칸: 연도 → 월계 메달 → 큰 숫자 → 이름
const s220 = (c) => {
  const its = items(c);
  const cells = its.map((r) => `<div class="r8-220-cell">${opt(r.연도, `<span class="r8-220-y">${esc(r.연도)}</span>`)}${medal(SVG_STAR)}${opt(r.숫자, `<b>${numHtml(r.숫자)}</b>`)}<strong>${esc(r.제목)}</strong>${opt(r.글, `<span>${esc(r.글)}</span>`)}</div>`).join('');
  return c.wrap(`<div class="sec-head r8-hc">${title(c)}${opt(c.props.소개, `<p class="r8-220-q">“${esc(c.props.소개)}”</p>`)}${its.length > 1 ? `<p class="r8-220-sum">모두 <b>${its.length}</b>가지 성과</p>` : ''}</div><div class="r8-220-row">${cells}</div>`, 'r8 dark');
};

// 221 (군집 102) 사진 배경 + 왼쪽 1/3 제목·버튼 / 오른쪽 흰 로고 카드 3칸 + 아래 큰 이름·숫자
const s221 = (c) => {
  const its = items(c);
  const src = c.props.배경사진 || photoOf(c);
  const cards = its.map((r) => `<div class="r8-221-item"><div class="r8-221-card">${emblem(r, 'r8-em lg')}</div><strong>${esc(r.제목)}</strong>${opt(big(r), `<b>${numHtml(big(r))}</b>`)}</div>`).join('');
  // 사진은 섹션 배경으로 깐다(.sec-inner 에 나타남 효과가 있어 겹침 순서가 꼬이지 않게)
  const cssUrl = src ? `url("${safeUrl(src).replace(/["'()\\\s]/g, (ch) => `%${ch.charCodeAt(0).toString(16).padStart(2, '0')}`)}")` : '';
  return c.wrap(`<div class="r8-221-in"><div class="r8-221-left">${label(c)}${title(c)}${intro(c)}${button(c, 1)}</div><div class="r8-221-grid">${cards}</div></div>`, `r8 dark${src ? ' r8-221-bg' : ''}`, cssUrl ? ` style="${esc(`--r8-bg:${cssUrl}`)}"` : '');
};

// 222 (군집 104) 트로피 배너 + 사다리꼴 탭 2개 + 로고·학교·연도·제목 목록 표
const s222 = (c) => {
  const its = items(c);
  const rows = its.map((r) => `<li>${emblem(r)}<div class="r8-222-t"><strong>${esc(r.제목)}</strong>${opt(r.글, `<span>${esc(r.글)}</span>`)}</div><span class="r8-222-y">${esc(r.연도)}</span><b>${esc(r.숫자)}</b></li>`).join('');
  return c.wrap(`<div class="r8-222-banner"><span class="r8-222-trophy">${SVG_TROPHY(44)}</span><div>${label(c, 'r8-222-label')}${title(c)}${opt(c.props.소개, `<p>${esc(c.props.소개)}</p>`)}</div></div><div class="r8-222-tabs" aria-hidden="true"><span class="on">합격 실적</span><span>전체 ${its.length}건</span></div><ul class="r8-222-list">${rows}</ul>`, 'r8');
};

// 223 (군집 105) 어두운 바탕 명예의 전당: 세로 인물 칸(사진 없으면 실루엣) 넘김 + 쪽 번호
const s223 = (c) => {
  const its = items(c);
  const cards = its.map((r) => `<article class="r8-223-card"><div class="r8-223-pic">${isBlank(r.사진) ? `<span class="r8-223-sil">${SVG_PERSON}</span>` : `<img src="${esc(safeUrl(r.사진))}" alt="" loading="lazy">`}</div><div class="r8-223-body">${opt(r.글, `<span>${esc(r.글)}</span>`)}${opt(big(r), `<em>${esc(big(r))}</em>`)}<strong>${esc(r.제목)}</strong></div></article>`).join('');
  return c.wrap(`<div class="sec-head r8-hc">${label(c, 'r8-223-label')}${title(c)}${intro(c)}</div><div class="r8-223-track" tabindex="0" aria-label="실적 넘겨 보기">${cards}</div>${its.length > 1 ? `<p class="r8-223-page" aria-hidden="true">‹ 1 / ${its.length} ›</p>` : ''}`, 'r8 dark');
};

// ───────── CSS ─────────
const P = '.sec-results.r8';
const V = (id) => `.sec-results.v${id}`;
const CSS = `${P} .r8-label { margin: 0 0 10px; font-size: var(--label-size); font-weight: 700; letter-spacing: var(--label-tracking); color: var(--brand-text); }
${P} .r8-pill { display: inline-block; margin: 0 0 14px; padding: 4px 14px; border-radius: 99px; background: var(--brand-soft); color: var(--brand-text); font-size: 13px; font-weight: 700; }
${P} .r8-chip { display: inline-block; padding: 2px 10px; border-radius: 99px; background: var(--brand-soft); color: var(--brand-text); font-size: 12px; font-weight: 700; }
${P} .r8-pill-s { display: inline-block; padding: 2px 10px; border: 1px solid var(--brand); border-radius: 99px; color: var(--brand-text); font-size: 12px; font-weight: 700; white-space: nowrap; }
${P} { --r8-hi: color-mix(in srgb, var(--dark-accent) 58%, #ffffff); }
${P} .r8-hc { text-align: center; }
${P} .r8-hs { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 16px 48px; align-items: end; margin-bottom: 28px; }
${P} .r8-hs .a-title { margin: 0; }
${P} .r8-hs-r .a-text { margin: 0; color: var(--muted); font-size: 14px; }
${P} .r8-btn { margin-top: 24px; }
${P} .r8-center { text-align: center; }
${P} .r8-more { display: inline-flex; align-items: center; min-height: 40px; font-size: 14px; font-weight: 600; color: var(--brand-text); text-decoration: none; }
${P} .r8-em { display: inline-flex; flex: none; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: 50%; background: var(--brand-soft); color: var(--brand-text); font-weight: 800; font-size: 18px; }
${P} .r8-em.lg { width: 64px; height: 64px; font-size: 26px; }
${P} b small, ${P} p small { font-size: .5em; margin: 0 2px; }
${P}.r8-alt { background: var(--bg-alt); }
${P}.r8-soft { background: var(--brand-soft); }
${P} .r8-laurel { width: 14px; height: 38px; color: var(--accent); }
${P} .r8-laurel.r { transform: scaleX(-1); }
${P} .r8-medal { display: inline-flex; align-items: center; gap: 2px; color: var(--accent); }
${P} .r8-medal > span { display: inline-flex; align-items: center; justify-content: center; min-width: 40px; font-weight: 800; font-size: 14px; color: var(--brand-text); }
${P}.dark .r8-medal > span { color: var(--r8-hi); }
${P} .r8-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: 0; }
${V(201)} .r8-201-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 24px 20px; }
${V(201)} .r8-201-card h4 { margin: 12px 0 4px; font-size: 16px; }
${V(201)} .r8-201-card p { margin: 0; color: var(--muted); font-size: 14px; }
${V(201)} .r8-201-thumb { position: relative; display: flex; align-items: flex-end; aspect-ratio: 16 / 9; padding: 14px 16px; overflow: hidden; border: 3px solid var(--brand); border-radius: var(--radius); background: radial-gradient(circle at 85% 18%, color-mix(in srgb, var(--brand-contrast) 16%, transparent) 0 28%, transparent 29%), radial-gradient(circle at 8% 110%, color-mix(in srgb, var(--brand-contrast) 10%, transparent) 0 34%, transparent 35%); background-color: var(--brand); color: var(--brand-contrast); }
${V(201)} .r8-201-thumb img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
${V(201)} .r8-201-thumb b { position: relative; font-size: clamp(22px, 2.4vw, 30px); line-height: 1.1; text-shadow: 0 1px 6px rgba(0, 0, 0, .25); }
${V(201)} .r8-201-tag { position: absolute; top: 12px; left: 12px; padding: 2px 10px; border-radius: 99px; background: var(--surface); color: var(--text); font-size: 12px; font-weight: 700; }
${V(201)} .r8-201-play { position: absolute; top: 50%; left: 50%; display: flex; align-items: center; justify-content: center; width: 48px; height: 48px; border-radius: 50%; background: rgba(255, 255, 255, .92); color: var(--brand-text); transform: translate(-50%, -50%); }
${V(202)} .r8-202-row { display: flex; gap: 16px; overflow-x: auto; padding: 6px 2px 14px; scroll-snap-type: x mandatory; }
${V(202)} .r8-202-card { flex: 0 0 150px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; aspect-ratio: 1; padding: 14px; scroll-snap-align: start; border: var(--card-line); border-radius: calc(var(--radius) * 1.5); background: var(--surface); box-shadow: var(--shadow); text-align: center; }
${V(202)} .r8-202-card strong { font-size: 14px; line-height: 1.3; }
${V(202)} .r8-202-card span:last-child { color: var(--brand-text); font-weight: 700; font-size: 13px; }
${P}.r8-grid-bg { background-color: var(--bg-alt); background-image: linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px); background-size: 32px 32px; }
${V(203)} .r8-203-main { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 20px; }
${V(203)} .r8-203-main.one { grid-template-columns: minmax(0, 1fr); max-width: 720px; margin: 0 auto; }
${V(203)} .r8-203-lead { padding: 28px; border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
${V(203)} .r8-203-who { display: flex; align-items: center; gap: 12px; }
${V(203)} .r8-203-who strong { display: block; font-size: 17px; }
${V(203)} .r8-203-lead blockquote { margin: 18px 0; padding: 0; font-size: 18px; line-height: 1.6; color: var(--text); }
${V(203)} .r8-203-bar { display: flex; align-items: center; gap: 12px; }
${V(203)} .r8-203-bar span { height: 10px; border-radius: 99px; background: var(--brand); }
${V(203)} .r8-203-bar b { color: var(--brand-text); }
${V(203)} .r8-203-side { display: grid; gap: 12px; margin: 0; padding: 0; list-style: none; }
${V(203)} .r8-203-side li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 12px; padding: 16px 18px; border-left: 4px solid var(--brand); border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
${V(203)} .r8-203-side li span { grid-column: 1; color: var(--muted); font-size: 14px; }
${V(203)} .r8-203-side li b { grid-column: 2; grid-row: 1 / span 2; align-self: center; color: var(--brand-text); font-size: 20px; }
${V(203)} .r8-203-band { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; margin-top: 24px; padding: 22px; border-radius: var(--radius); background: var(--dark-bg); color: var(--dark-text); text-align: center; }
${V(203)} .r8-203-band b { display: block; font-size: clamp(24px, 3vw, 34px); color: var(--r8-hi); }
${V(203)} .r8-203-band span { font-size: 13px; color: var(--dark-muted); }
${V(204)} .r8-204-wrap { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: 24px; align-items: start; }
${V(204)} .r8-204-list { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
${V(204)} .r8-204-list li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: 12px 14px; border: var(--card-line); border-radius: var(--radius); background: var(--surface); }
${V(204)} .r8-204-list li.on { border-color: var(--brand); box-shadow: inset 4px 0 0 var(--brand); }
${V(204)} .r8-204-detail { padding: 32px; border-radius: var(--radius); background: var(--brand-soft); }
${V(204)} .r8-204-detail h3 { margin: 10px 0 6px; font-size: var(--h-card); }
${V(204)} .r8-204-num { display: block; font-size: clamp(36px, 5vw, 56px); line-height: 1.1; color: var(--brand-text); }
${V(204)} .r8-204-detail p { color: var(--muted); }
${V(205)} .r8-205-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 32px 20px; text-align: center; }
${V(205)} .r8-205-cell { display: flex; flex-direction: column; align-items: center; gap: 6px; }
${V(205)} .r8-205-ic { display: flex; align-items: center; justify-content: center; width: 60px; height: 60px; margin-bottom: 8px; border-radius: 50%; background: var(--accent); color: var(--dark-bg); }
${V(205)} .r8-205-cell b { font-size: clamp(32px, 4vw, 48px); line-height: 1.1; color: var(--text); }
${V(205)} .r8-205-cell span { color: var(--muted); font-size: 14px; }
${V(206)} .r8-206-band { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 28px; padding: 8px 0; }
${V(206)} .r8-medal .r8-laurel { width: 22px; height: 60px; }
${V(206)} .r8-medal > span { min-width: 56px; font-size: 18px; }
${V(206)} .r8-206-label { margin: 0 0 4px; color: var(--r8-hi); font-size: 13px; font-weight: 700; letter-spacing: .12em; }
${V(206)} .r8-206-title .a-title { margin: 0; color: var(--r8-hi); }
${V(206)} .r8-206-sub { margin: 6px 0 0; color: var(--muted); }
${V(206)} .r8-206-more { position: relative; }
${V(206)} .r8-206-more summary { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 22px; border: 1.5px solid var(--r8-hi); border-radius: 99px; color: var(--r8-hi); font-weight: 700; cursor: pointer; list-style: none; }
${V(206)} .r8-206-more summary::-webkit-details-marker { display: none; }
${V(206)} .r8-206-more summary::after { content: '▾'; }
${V(206)} .r8-206-more ul { position: absolute; right: 0; z-index: 3; min-width: 240px; margin: 8px 0 0; padding: 10px 16px; list-style: none; border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
${V(206)} .r8-206-more li { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; border-bottom: 1px solid var(--line); font-size: 14px; }
${V(206)} .r8-206-more li b { color: var(--r8-hi); }
${V(207)} .r8-207-pills { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-bottom: 24px; }
${V(207)} .r8-207-pills span { padding: 6px 16px; border-radius: 99px; background: var(--bg-alt); color: var(--muted); font-size: 14px; font-weight: 600; }
${V(207)} .r8-207-pills span.on { background: var(--brand); color: var(--brand-contrast); }
${V(207)} .r8-207-track { display: flex; gap: 20px; overflow-x: auto; padding: 4px 4px 16px; scroll-snap-type: x mandatory; }
${V(207)} .r8-207-card { flex: 0 0 min(100%, 860px); padding: 32px 36px; scroll-snap-align: center; border: var(--card-line); border-radius: calc(var(--radius) * 1.5); background: var(--surface); box-shadow: var(--shadow); }
${V(207)} .r8-207-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
${V(207)} .r8-207-n { margin-left: auto; color: var(--muted); font-size: 13px; }
${V(207)} .r8-207-card h4 { margin: 14px 0 6px; font-size: var(--h-card); }
${V(207)} .r8-207-card b { display: block; font-size: clamp(30px, 4vw, 44px); color: var(--brand-text); }
${V(207)} .r8-207-card p { margin: 8px 0 0; color: var(--muted); }
${V(208)} .r8-208-wrap { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.7fr); gap: 40px; align-items: center; }
${V(208)} .r8-208-left .a-title { margin: 0 0 8px; }
${V(208)} .r8-208-big { margin: 0; font-size: clamp(56px, 8vw, 104px); font-weight: 800; line-height: 1; color: var(--text); }
${V(208)} .r8-208-cap { margin: 8px 0 0; color: var(--muted); }
${V(208)} .r8-208-small { display: flex; flex-wrap: wrap; gap: 12px 28px; margin-top: 24px; padding-top: 18px; border-top: 1px solid var(--line); }
${V(208)} .r8-208-small b { display: block; font-size: 22px; color: var(--r8-hi); }
${V(208)} .r8-208-small span { font-size: 13px; color: var(--muted); }
${V(208)} .r8-208-rows { display: grid; gap: 14px; margin: 0; padding: 0; list-style: none; }
${V(208)} .r8-208-rows li { display: grid; grid-template-columns: 64px minmax(0, 1fr) auto; align-items: center; gap: 4px 14px; }
${V(208)} .r8-208-k { font-weight: 700; font-size: 14px; }
${V(208)} .r8-208-t { grid-column: 2 / span 2; color: var(--muted); font-size: 12px; }
${V(208)} .r8-208-dots { display: grid; grid-template-columns: repeat(20, minmax(0, 1fr)); gap: 4px; }
${V(208)} .r8-208-dots i { aspect-ratio: 1; border: 1.5px solid var(--line); border-radius: 50%; }
${V(208)} .r8-208-dots i.on { border-color: var(--accent); background: var(--accent); }
${V(208)} .r8-208-rows b { min-width: 64px; text-align: right; color: var(--r8-hi); }
${V(209)} .r8-209-head .a-title { margin: 0 0 6px; }
${V(209)} .r8-209-cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px 48px; margin-top: 28px; }
${V(209)} .r8-209-col { padding-top: 20px; border-top: 2px solid var(--text); }
${V(209)} .r8-209-nums { display: flex; flex-wrap: wrap; gap: 16px 0; }
${V(209)} .r8-209-nums > div { flex: 1 1 120px; padding: 0 20px; border-left: 1px solid var(--line); }
${V(209)} .r8-209-nums > div:first-child { padding-left: 0; border-left: 0; }
${V(209)} .r8-209-nums b { display: block; font-size: clamp(32px, 4vw, 46px); line-height: 1.15; color: var(--brand-text); }
${V(209)} .r8-209-nums span { color: var(--muted); font-size: 14px; }
${V(209)} .r8-209-list { margin: 16px 0 0; padding: 0; list-style: none; font-size: 14px; }
${V(209)} .r8-209-list li { padding: 6px 0; border-bottom: 1px dashed var(--line); }
${V(209)} .r8-209-dots { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 18px; }
${V(209)} .r8-209-dots span { display: flex; flex-wrap: wrap; gap: 3px; max-width: 64px; }
${V(209)} .r8-209-dots i { width: 8px; height: 8px; border-radius: 50%; background: var(--text); }
${V(209)} .r8-209-more { margin-top: 24px; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
${V(209)} .r8-209-more summary { display: flex; justify-content: space-between; min-height: 48px; align-items: center; font-weight: 700; cursor: pointer; list-style: none; }
${V(209)} .r8-209-more summary::-webkit-details-marker { display: none; }
${V(209)} .r8-209-more summary::after { content: '+'; font-size: 22px; }
${V(209)} .r8-209-more[open] summary::after { content: '−'; }
${V(209)} .r8-209-more ul { margin: 0 0 16px; padding-left: 18px; color: var(--muted); font-size: 14px; }
${V(210)} .r8-210-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: 16px; margin-bottom: 28px; }
${V(210)} .r8-210-t { text-align: center; grid-column: 1 / -1; }
${V(210)} .r8-210-t .a-title { color: var(--brand-text); }
${V(210)} .r8-210-all { grid-column: 2; }
${V(210)} .r8-210-track { display: flex; gap: 20px; overflow-x: auto; padding: 4px 2px 12px; scroll-snap-type: x mandatory; }
${V(210)} .r8-210-card { flex: 0 0 calc((100% - 40px) / 3); min-width: 240px; display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 32px 24px; scroll-snap-align: start; border: 1px solid var(--text); border-radius: var(--radius); background: var(--surface); text-align: center; }
${V(210)} .r8-210-card h4 { margin: 4px 0 0; font-size: 17px; }
${V(210)} .r8-210-card p { flex: 1; margin: 0; color: var(--muted); font-size: 14px; line-height: 1.7; }
${V(210)} .r8-210-pill { padding: 6px 18px; border-radius: 99px; background: var(--brand); color: var(--brand-contrast); font-size: 13px; font-weight: 700; }
${V(210)} .r8-210-dots { display: flex; justify-content: center; gap: 8px; margin-top: 12px; }
${V(210)} .r8-210-dots i { width: 8px; height: 8px; border-radius: 50%; background: var(--line); }
${V(210)} .r8-210-dots i.on { background: var(--accent); }
${V(211)} { padding-top: 0; }
${V(211)} .r8-211-top { position: relative; margin: 0 calc(50% - 50vw); padding: var(--gap) 20px 120px; background: var(--brand-soft); overflow: hidden; }
${V(211)} .r8-211-top.has-bg::after { content: ''; position: absolute; inset: 0; background: rgba(255, 255, 255, .82); }
${V(211)} .r8-211-head { position: relative; z-index: 1; display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 16px; max-width: var(--width); margin: 0 auto; }
${V(211)} .r8-211-head .a-title { margin: 0; color: var(--text); }
${V(211)} .r8-211-link { color: var(--text); font-weight: 700; text-decoration: none; border-bottom: 2px solid currentColor; padding-bottom: 4px; }
${V(211)} .r8-211-grid { position: relative; z-index: 2; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-top: -84px; }
${V(211)} .r8-211-card { position: relative; min-height: 220px; padding: 24px 22px 64px; border-radius: var(--radius); background: var(--bg-alt); border: var(--card-line); }
${V(211)} .r8-211-card.up { background: var(--surface); box-shadow: var(--shadow-hover); transform: translateY(-16px); }
${V(211)} .r8-211-card h4 { margin: 0 0 8px; font-size: 17px; }
${V(211)} .r8-211-card p { margin: 0; color: var(--muted); font-size: 14px; }
${V(211)} .r8-211-who { display: block; margin-top: 12px; font-size: 13px; font-weight: 700; }
${V(211)} .r8-211-seal { position: absolute; right: 16px; bottom: 16px; display: flex; align-items: center; justify-content: center; min-width: 52px; height: 52px; padding: 0 6px; border-radius: 99px; background: var(--brand); color: var(--brand-contrast); font-size: 13px; font-weight: 800; }
${V(211)} .r8-211-bar { height: 3px; margin-top: 28px; background: var(--line); }
${V(211)} .r8-211-bar span { display: block; height: 100%; background: var(--accent); }
${V(212)} .r8-212-total { margin: 16px 0 8px; font-size: 14px; color: var(--muted); }
${V(212)} .r8-212-total b { color: var(--brand-text); }
${V(212)} .r8-212-table { width: 100%; border-collapse: collapse; border-top: 2px solid var(--text); font-size: 15px; }
${V(212)} .r8-212-table th { padding: 12px 10px; border-bottom: 1px solid var(--line); color: var(--muted); font-size: 13px; font-weight: 600; }
${V(212)} .r8-212-table td { padding: 14px 10px; border-bottom: 1px solid var(--line); text-align: center; color: var(--muted); }
${V(212)} .r8-212-table td.r8-212-t { text-align: left; color: var(--text); }
${V(212)} .r8-212-t span { display: block; margin-top: 2px; color: var(--muted); font-size: 13px; }
${V(212)} td.r8-212-n { color: var(--brand-text); font-weight: 700; white-space: nowrap; }
${V(212)} .r8-212-no { width: 70px; }
${V(213)} .r8-213-top { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 20px 40px; align-items: end; margin-bottom: 28px; }
${V(213)} .r8-213-top .a-title { margin: 0; }
${V(213)} .r8-213-sum { padding: 20px 24px; border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
${V(213)} .r8-213-sum .a-text { margin: 0; }
${V(213)} .r8-213-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 16px; }
${V(213)} .r8-213-card { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 24px 22px; border-radius: calc(var(--radius) * 1.5); background: var(--surface); box-shadow: var(--shadow); }
${V(213)} .r8-213-card.on { background: var(--dark-bg); color: var(--dark-text); }
${V(213)} .r8-213-card.on .r8-em { background: var(--dark-surface); color: var(--r8-hi); }
${V(213)} .r8-213-card h4 { margin: 8px 0 0; font-size: 16px; }
${V(213)} .r8-213-card b { font-family: var(--font-head); font-size: clamp(34px, 4vw, 46px); line-height: 1.1; color: var(--brand-text); }
${V(213)} .r8-213-card.on b { color: var(--r8-hi); }
${V(213)} .r8-213-card p { margin: 0; font-size: 14px; color: var(--muted); }
${V(213)} .r8-213-card.on p { color: var(--dark-muted); }
${V(213)} .r8-213-tag { margin-top: 6px; padding: 2px 10px; border: 1px solid currentColor; border-radius: 99px; font-size: 12px; opacity: .8; }
${V(214)} .r8-214-panel { padding: clamp(24px, 4vw, 48px); border-radius: calc(var(--radius) * 1.5); background: var(--surface); box-shadow: var(--shadow); }
${V(214)} .r8-214-head { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 16px 40px; align-items: end; }
${V(214)} .r8-214-year { margin: 0; font-size: clamp(40px, 6vw, 72px); font-weight: 800; line-height: 1; color: var(--brand-text); }
${V(214)} .r8-214-head .a-title { margin: 8px 0 0; }
${V(214)} .r8-214-note { padding-top: 14px; border-top: 2px solid var(--accent); }
${V(214)} .r8-214-note .a-text { margin: 0; color: var(--muted); }
${V(214)} .r8-214-bar { margin: 24px 0 0; padding: 8px 18px; border-radius: 99px; background: var(--bg-alt); color: var(--muted); font-size: 13px; text-align: center; }
${V(214)} .r8-214-bigs { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; margin-top: 24px; }
${V(214)} .r8-214-big { padding: 24px 20px; border: var(--card-line); border-radius: var(--radius); text-align: center; }
${V(214)} .r8-214-big.on { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 6%, var(--surface)); }
${V(214)} .r8-214-big b { display: block; font-family: var(--font-head); font-size: clamp(36px, 4.4vw, 54px); line-height: 1.1; color: var(--brand-text); }
${V(214)} .r8-214-big span { color: var(--muted); }
${V(214)} .r8-214-smalls { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; margin-top: 14px; }
${V(214)} .r8-214-small { display: grid; gap: 2px; padding: 14px 16px; border-radius: var(--radius); background: var(--bg-alt); font-size: 14px; }
${V(214)} .r8-214-small b { font-size: 20px; color: var(--text); }
${V(214)} .r8-214-small em { font-style: normal; color: var(--muted); font-size: 12px; }
${V(215)} .r8-215-poster { max-width: 760px; margin: 0 auto; padding: 0 clamp(18px, 4vw, 40px) 32px; border: var(--card-line); border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); text-align: center; }
${V(215)} .r8-215-ribbon { display: inline-block; margin: -1px 0 18px; padding: 14px 44px 16px; background: var(--brand); color: var(--brand-contrast); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%); }
${V(215)} .r8-215-ribbon .a-title { margin: 0; color: inherit; font-size: clamp(22px, 3vw, 32px); }
${V(215)} .r8-215-rows { display: grid; gap: 0; margin: 18px 0 0; padding: 0; list-style: none; text-align: left; }
${V(215)} .r8-215-rows li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 14px; padding: 14px 4px; border-bottom: 1px dashed var(--line); }
${V(215)} .r8-215-rows strong { font-size: 17px; }
${V(215)} .r8-215-rows b { font-size: clamp(22px, 3vw, 32px); font-weight: 900; color: var(--accent-text); }
${V(215)} .r8-215-total { margin: 28px 0 0; }
${V(215)} .r8-215-total span { display: block; color: var(--muted); font-size: 14px; }
${V(215)} .r8-215-total b { font-size: clamp(48px, 8vw, 88px); font-weight: 900; line-height: 1; color: var(--brand-text); }
${V(215)} .r8-215-tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0; margin-top: 28px; border: 1px solid var(--brand); }
${V(215)} .r8-215-tiles div { display: flex; align-items: center; justify-content: center; min-height: 64px; padding: 8px; font-size: 13px; font-weight: 700; }
${V(215)} .r8-215-tiles div.on { background: var(--brand); color: var(--brand-contrast); }
${V(216)} .r8-216-view { overflow: hidden; max-width: 100%; padding: 8px 0; -webkit-mask-image: linear-gradient(90deg, transparent, #000 4%, #000 96%, transparent); mask-image: linear-gradient(90deg, transparent, #000 4%, #000 96%, transparent); }
${V(216)} .r8-216-view + .r8-216-view { margin-top: 12px; }
${V(216)} .r8-216-track { display: flex; gap: 0; width: max-content; margin: 0; padding: 0; list-style: none; animation: r8-216-flow var(--r8-dur, 20s) linear infinite; }
${V(216)} .r8-216-track.rev { animation-direction: reverse; }
${V(216)} .r8-216-view:hover .r8-216-track { animation-play-state: paused; }
@keyframes r8-216-flow { to { transform: translateX(-50%); } }
@media (prefers-reduced-motion: reduce) { ${V(216)} .r8-216-track { animation: none; } ${V(216)} .r8-216-view { overflow-x: auto; } }
${V(216)} .r8-216-card { flex: none; margin-right: 20px; display: grid; grid-template-columns: 170px 130px; height: 170px; overflow: hidden; border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
${V(216)} .r8-216-band { display: flex; flex-direction: column; justify-content: center; gap: 4px; padding: 16px 30px 16px 18px; background: var(--dark-bg); color: var(--dark-text); clip-path: polygon(0 0, 100% 0, 82% 100%, 0 100%); }
${V(216)} .r8-216-band span { font-size: 12px; color: var(--dark-muted); }
${V(216)} .r8-216-band strong { font-size: 15px; line-height: 1.35; }
${V(216)} .r8-216-band b { color: var(--r8-hi); font-size: 18px; }
${V(216)} .r8-216-paper { position: relative; display: flex; flex-direction: column; gap: 8px; margin: 14px 14px 14px 0; padding: 30px 14px 14px; border: 3px double var(--line); }
${V(216)} .r8-216-paper i { display: block; height: 5px; border-radius: 3px; background: var(--line); }
${V(216)} .r8-216-paper i.s { width: 60%; }
${V(216)} .r8-216-paper i.r8-216-seal { position: absolute; right: 10px; bottom: 10px; width: 26px; height: 26px; border-radius: 50%; background: color-mix(in srgb, var(--accent) 60%, transparent); }
${V(217)} .r8-217-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 24px; }
${V(217)} .r8-217-tabs span { padding: 8px 20px; border: 1px solid var(--line); border-radius: 99px; color: var(--muted); font-size: 14px; font-weight: 600; }
${V(217)} .r8-217-tabs span.on { border-color: var(--dark-bg); background: var(--dark-bg); color: var(--dark-text); }
${V(217)} .r8-217-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 16px; }
${V(217)} .r8-217-card { padding: 22px; border: var(--card-line); border-radius: var(--radius); background: var(--surface); }
${V(217)} .r8-217-y { font-size: 12px; font-weight: 700; color: var(--brand-text); }
${V(217)} .r8-217-card h4 { margin: 6px 0; font-size: 16px; }
${V(217)} .r8-217-card b { display: block; font-size: clamp(28px, 3vw, 36px); color: var(--text); }
${V(217)} .r8-217-card p { margin: 4px 0 0; color: var(--muted); font-size: 14px; }
${V(218)} .r8-218-bar { display: grid; grid-template-columns: minmax(200px, 1fr) minmax(0, 2fr) auto; align-items: center; gap: 16px 24px; margin-top: 20px; padding: 18px 22px; border-radius: calc(var(--radius) * 2); background: var(--surface); box-shadow: var(--shadow); }
${V(218)} .r8-218-search { display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 16px; border: 1px solid var(--line); border-radius: 99px; color: var(--muted); }
${V(218)} .r8-218-search input { flex: 1; min-width: 0; border: 0; background: none; font: inherit; color: var(--text); outline: none; }
${V(218)} .r8-218-chips { display: flex; flex-wrap: wrap; gap: 6px; }
${V(218)} .r8-218-chips span { padding: 5px 12px; border: 1px solid var(--line); border-radius: 99px; font-size: 13px; color: var(--muted); }
${V(218)} .r8-218-chips span.on { border-color: var(--dark-bg); background: var(--dark-bg); color: var(--dark-text); }
${V(218)} .r8-218-count { margin: 0; font-size: 14px; white-space: nowrap; }
${V(218)} .r8-218-count b { color: var(--brand-text); }
${V(218)} .r8-218-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; margin: 20px 0 0; padding: 0; list-style: none; }
${V(218)} .r8-218-list li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 12px; padding: 16px 18px; border-bottom: 1px solid var(--line); }
${V(218)} .r8-218-list li span { color: var(--muted); font-size: 13px; }
${V(218)} .r8-218-list li b { grid-column: 2; grid-row: 1 / span 2; align-self: center; color: var(--brand-text); }
${V(219)} .r8-219-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; }
${V(219)} .r8-219-grid.one { grid-template-columns: minmax(0, 560px); justify-content: center; }
${V(219)} .r8-219-card { overflow: hidden; border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
${V(219)} .r8-219-top { padding: 28px 26px; background: var(--brand); color: var(--brand-contrast); }
${V(219)} .r8-219-year { font-size: 13px; font-weight: 700; letter-spacing: .06em; }
${V(219)} .r8-219-top h3 { margin: 6px 0 0; font-size: clamp(26px, 3.4vw, 40px); line-height: 1.15; color: inherit; }
${V(219)} .r8-219-top p { margin: 6px 0 0; opacity: .85; }
${V(219)} .r8-219-strip { margin: 0; padding: 8px 26px; background: var(--dark-bg); color: var(--dark-text); font-size: 13px; font-weight: 700; }
${V(219)} .r8-219-card ul { margin: 0; padding: 8px 26px 20px; list-style: none; }
${V(219)} .r8-219-card li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 12px; padding: 10px 0; border-bottom: 1px solid var(--line); }
${V(219)} .r8-219-card li span { color: var(--muted); font-size: 13px; }
${V(219)} .r8-219-card li b { grid-column: 2; grid-row: 1 / span 2; align-self: center; color: var(--brand-text); }
${V(220)} .r8-220-q { margin: 6px 0 0; color: var(--r8-hi); }
${V(220)} .r8-220-sum { margin: 10px 0 0; color: var(--muted); }
${V(220)} .r8-220-sum b { color: var(--text); }
${V(220)} .r8-220-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); margin-top: 8px; }
${V(220)} .r8-220-cell { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 18px 12px; border-left: 1px solid var(--line); text-align: center; }
${V(220)} .r8-220-cell:first-child { border-left: 0; }
${V(220)} .r8-220-y { color: var(--r8-hi); font-weight: 700; font-size: 14px; }
${V(220)} .r8-220-cell .r8-medal { margin: 4px 0; }
${V(220)} .r8-220-cell b { font-size: clamp(24px, 2.6vw, 32px); color: var(--text); }
${V(220)} .r8-220-cell strong { font-size: 15px; }
${V(220)} .r8-220-cell span:last-child { color: var(--muted); font-size: 13px; }
${V(221)}.r8-221-bg { background: linear-gradient(90deg, rgba(0, 0, 0, .86), rgba(0, 0, 0, .66)), var(--r8-bg) center / cover no-repeat; background-color: var(--dark-bg); }
${V(221)} .r8-221-in { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 32px 48px; align-items: center; }
${V(221)} .r8-221-left .a-title { margin: 0 0 10px; }
${V(221)} .r8-221-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 20px; }
${V(221)} .r8-221-item { display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; }
${V(221)} .r8-221-card { display: flex; align-items: center; justify-content: center; width: 100%; aspect-ratio: 1; max-width: 180px; margin-bottom: 8px; border-radius: calc(var(--radius) * 2); background: var(--dark-text); }
${V(221)} .r8-221-card .r8-em { background: color-mix(in srgb, var(--dark-ink) 22%, var(--dark-text)); color: var(--dark-bg); }
${V(221)} .r8-221-item strong { font-size: 18px; color: var(--dark-text); }
${V(221)} .r8-221-item b { font-size: clamp(28px, 3.4vw, 40px); line-height: 1.1; color: var(--dark-text); }
${V(222)} .r8-222-banner { display: flex; align-items: center; gap: 24px; padding: clamp(24px, 4vw, 40px); border-radius: var(--radius) var(--radius) 0 0; background: linear-gradient(135deg, var(--dark-bg), color-mix(in srgb, var(--brand) 45%, var(--dark-bg))); background-color: var(--dark-bg); color: var(--dark-text); }
${V(222)} .r8-222-trophy { display: flex; flex: none; align-items: center; justify-content: center; width: 84px; height: 84px; border-radius: 50%; background: color-mix(in srgb, var(--dark-accent) 22%, transparent); color: var(--dark-accent); }
${V(222)} .r8-222-label { margin: 0 0 4px; color: var(--r8-hi); font-size: 13px; font-weight: 700; letter-spacing: .1em; }
${V(222)} .r8-222-banner .a-title { margin: 0; color: var(--dark-text); }
${V(222)} .r8-222-banner p { margin: 6px 0 0; color: var(--dark-muted); }
${V(222)} .r8-222-tabs { display: flex; gap: 4px; margin: 20px 0 0; border-bottom: 2px solid var(--brand); }
${V(222)} .r8-222-tabs span { padding: 10px 28px; background: var(--bg-alt); color: var(--muted); font-weight: 700; font-size: 14px; clip-path: polygon(10% 0, 90% 0, 100% 100%, 0 100%); }
${V(222)} .r8-222-tabs span.on { background: var(--brand); color: var(--brand-contrast); }
${V(222)} .r8-222-list { margin: 0; padding: 0; list-style: none; }
${V(222)} .r8-222-list li { display: grid; grid-template-columns: auto minmax(0, 1fr) 80px auto; align-items: center; gap: 16px; padding: 14px 8px; border-bottom: 1px solid var(--line); }
${V(222)} .r8-222-t strong { display: block; }
${V(222)} .r8-222-t span { color: var(--muted); font-size: 13px; }
${V(222)} .r8-222-y { color: var(--muted); font-size: 14px; text-align: center; }
${V(222)} .r8-222-list b { min-width: 60px; text-align: right; color: var(--brand-text); }
${V(223)} .r8-223-label { margin: 0 0 6px; font-family: var(--font-head); font-style: italic; color: var(--dark-muted); letter-spacing: .08em; }
${V(223)} .r8-223-track { display: flex; gap: 16px; overflow-x: auto; padding: 4px 2px 14px; scroll-snap-type: x mandatory; }
${V(223)} .r8-223-card { flex: 0 0 200px; scroll-snap-align: start; overflow: hidden; border-radius: var(--radius); background: var(--dark-text); color: var(--dark-bg); }
${V(223)} .r8-223-pic { display: flex; align-items: flex-end; justify-content: center; aspect-ratio: 3 / 4; overflow: hidden; background: linear-gradient(180deg, color-mix(in srgb, var(--brand) 35%, var(--dark-muted)), color-mix(in srgb, var(--dark-muted) 40%, var(--dark-text))); }
${V(223)} .r8-223-pic img { width: 100%; height: 100%; object-fit: cover; }
${V(223)} .r8-223-sil { width: 62%; color: rgba(255, 255, 255, .85); }
${V(223)} .r8-223-sil svg { display: block; width: 100%; height: auto; }
${V(223)} .r8-223-body { display: grid; gap: 2px; padding: 14px 16px 16px; }
${V(223)} .r8-223-body span { font-size: 13px; opacity: .7; }
${V(223)} .r8-223-body em { font-style: normal; font-weight: 800; font-size: 1.15em; color: var(--dark-bg); }
${V(223)} .r8-223-body strong { font-size: 17px; }
${V(223)} .r8-223-page { margin: 12px 0 0; text-align: center; color: var(--muted); letter-spacing: .1em; }
@media (max-width: 900px) {
  ${V(208)} .r8-208-wrap, ${V(221)} .r8-221-in { grid-template-columns: 1fr; }
  ${V(210)} .r8-210-card { flex-basis: 70%; }
}
@media (max-width: 720px) {
  ${P} .r8-hs, ${V(213)} .r8-213-top, ${V(214)} .r8-214-head, ${V(203)} .r8-203-main, ${V(204)} .r8-204-wrap, ${V(219)} .r8-219-grid { grid-template-columns: minmax(0, 1fr); }
  ${V(206)} .r8-206-band { grid-template-columns: 1fr; justify-items: center; text-align: center; gap: 16px; }
  ${V(206)} .r8-206-more ul { left: 50%; right: auto; transform: translateX(-50%); }
  ${V(207)} .r8-207-card { padding: 24px 20px; }
  ${V(208)} .r8-208-rows li { grid-template-columns: 52px minmax(0, 1fr) auto; gap: 4px 10px; }
  ${V(208)} .r8-208-dots { gap: 2px; }
  ${V(208)} .r8-208-rows b { min-width: 0; font-size: 14px; }
  ${V(210)} .r8-210-head { grid-template-columns: 1fr; justify-items: center; }
  ${V(210)} .r8-210-all { grid-column: 1; }
  ${V(210)} .r8-210-card { flex-basis: 84%; min-width: 0; }
  ${V(211)} .r8-211-card.up { transform: none; }
  ${V(212)} .r8-212-no, ${V(212)} .r8-212-y { display: none; }
  ${V(212)} .r8-212-table td, ${V(212)} .r8-212-table th { padding: 12px 6px; }
  ${V(215)} .r8-215-ribbon { padding: 12px 24px 14px; }
  ${V(215)} .r8-215-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  ${V(216)} .r8-216-card { grid-template-columns: 150px 110px; height: 150px; }
  ${V(218)} .r8-218-bar { grid-template-columns: minmax(0, 1fr); }
  ${V(220)} .r8-220-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  ${V(220)} .r8-220-cell { border-left: 0; border-top: 1px solid var(--line); }
  ${V(221)} .r8-221-grid { grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: 12px; }
  ${V(221)} .r8-221-item strong { font-size: 15px; }
  ${V(221)} .r8-em.lg { width: 48px; height: 48px; font-size: 20px; }
  ${V(222)} .r8-222-banner { flex-direction: column; align-items: flex-start; gap: 14px; }
  ${V(222)} .r8-222-trophy { width: 60px; height: 60px; }
  ${V(222)} .r8-222-tabs span { padding: 10px 16px; }
  ${V(222)} .r8-222-list li { grid-template-columns: auto minmax(0, 1fr) auto; gap: 10px; }
  ${V(222)} .r8-222-y { display: none; }
  ${V(223)} .r8-223-card { flex-basis: 160px; }
}`;

export default {
  blocks: [],
  shapes: [
    {
      type: '합격실적',
      variants: [
        { id: 201, name: '인터뷰 영상 썸네일 격자', 묶음: '사진·영상 칸', usage: 1, source: `${S}/d73b6aead39a/p0_s01.jpg`, 조사: [R(54, 4766)], html: s201 },
        { id: 202, name: '정사각 로고 카드 한 줄', 묶음: '넘김·흐름', usage: 1, source: `${S}/d73b6aead39a/p0_s02.jpg`, 조사: [R(55, 4767)], html: s202 },
        { id: 203, name: '큰 후기 카드 + 숫자 띠', 묶음: '좌우 나눔', usage: 1, source: `${S}/c03055fabb9f/p0_s04.jpg`, 조사: [R(60, 4973)], html: s203 },
        { id: 204, name: '왼쪽 학교 목록 + 상세', 묶음: '좌우 나눔', usage: 1, source: `${S}/67350e07536b/p0_s02.jpg`, 조사: [R(63, 5286)], html: s204 },
        { id: 205, name: '어두운 아이콘 큰 숫자', 묶음: '어두운 바탕', usage: 1, source: `${S}/968cfdd2cae5/p0_s10.jpg`, 조사: [R(66, 5610)], html: s205 },
        { id: 206, name: '월계 엠블럼 축하 띠', 묶음: '어두운 바탕', usage: 1, source: `${S}/97cf8a1b287c/p0_s00.jpg`, 조사: [R(67, 5578)], html: s206 },
        { id: 207, name: '알약 분류 + 넓은 카드', 묶음: '넘김·흐름', usage: 1, source: `${S}/493c44088989/p2_s03.jpg`, 조사: [R(69, 5670)], html: s207 },
        { id: 208, name: '큰 합계 + 점 막대 줄', 묶음: '어두운 바탕', usage: 1, source: `${S}/6bae6e3b5d42/p1_s00.jpg`, 조사: [R(70, 5857)], html: s208 },
        { id: 209, name: '2단 숫자 요약 + 펼침', 묶음: '목록·표', usage: 1, source: `${S}/6bae6e3b5d42/p1_s01.jpg`, 조사: [R(71, 5858)], html: s209 },
        { id: 210, name: '테두리 인용 카드 넘김', 묶음: '넘김·흐름', usage: 1, source: `${S}/8cd0f9c1862b/p0_s05.jpg`, 조사: [R(75, 5970)], html: s210 },
        { id: 211, name: '사진 머리 + 걸친 카드', 묶음: '사진·영상 칸', usage: 1, source: `${S}/7958125870b1/p0_s08.jpg`, 조사: [R(77, 6118)], html: s211 },
        { id: 212, name: '게시판형 번호 목록', 묶음: '목록·표', usage: 1, source: `${S}/00bd00c06784/p2_s01.jpg`, 조사: [R(78, 6153)], html: s212 },
        { id: 213, name: '학교 카드 4칸 첫 칸 진하게', 묶음: '카드 격자', usage: 1, source: `${S}/5d459705398c/p0_s03.jpg`, 조사: [R(81, 6227)], html: s213 },
        { id: 214, name: '큰 연도 + 큰·작은 카드', 묶음: '카드 격자', usage: 1, source: `${S}/5d459705398c/p1_s02.jpg`, 조사: [R(83, 6234)], html: s214 },
        { id: 215, name: '리본 제목 세로 포스터', 묶음: '목록·표', usage: 1, source: `${S}/74109f29a4a3/p2_s09.jpg`, 조사: [R(84, 6404)], html: s215 },
        { id: 216, name: '합격증 카드 2줄 흐름', 묶음: '넘김·흐름', usage: 1, source: `${S}/c78ba7ea37b3/p0_s27.jpg`, 조사: [R(85, 6532)], html: s216 },
        { id: 217, name: '머리 좌우 + 연도 탭', 묶음: '카드 격자', usage: 1, source: `${S}/19dbbaec856a/p1_s02.jpg`, 조사: [R(87, 6630)], html: s217 },
        { id: 218, name: '검색창 + 학교 칩 판', 묶음: '목록·표', usage: 1, source: `${S}/19dbbaec856a/p1_s04.jpg`, 조사: [R(88, 6632)], html: s218 },
        { id: 219, name: '명단 포스터 카드 2장', 묶음: '카드 격자', usage: 1, source: `${S}/bfc950bc9409/p1_s10.jpg`, 조사: [R(93, 6726)], html: s219 },
        { id: 220, name: '어두운 월계 메달 칸', 묶음: '어두운 바탕', usage: 1, source: `${S}/37c191b19491/p0_s04.jpg`, 조사: [R(96, 6900)], html: s220 },
        { id: 221, name: '사진 배경 + 로고 카드 3', 묶음: '사진·영상 칸', usage: 1, source: `${S}/4b8d01ba989b/p0_s03.jpg`, 조사: [R(102, 7404)], html: s221 },
        { id: 222, name: '트로피 배너 + 탭 목록', 묶음: '목록·표', usage: 1, source: `${S}/4f20849fafb4/p1_s01.jpg`, 조사: [R(104, 7883)], html: s222 },
        { id: 223, name: '어두운 세로 인물 칸 넘김', 묶음: '어두운 바탕', usage: 1, source: `${S}/50e5aa8a20cf/p0_s07.jpg`, 조사: [R(105, 8736)], html: s223 },
      ],
      css: CSS,
    },
  ],
  covered: [
    // 제외: 합격실적이 아닌 다른 영역
    X(56, 4737, '다른 영역(특장점)'), X(58, 4855, '다른 영역(커리큘럼·진학 로드맵)'), X(74, 5954, '다른 영역(커리큘럼)'),
    X(59, 4956, '다른 영역(공지소식)'), X(95, 6874, '다른 영역(공지소식)'), X(61, 4978, '다른 영역(메인배너)'),
    X(62, 4984, '다른 영역(학원소개)'), X(64, 5287, '다른 영역(후기)·팝업에 가림'), X(65, 5411, '다른 영역(후기)'), X(89, 6687, '다른 영역(후기)'),
    X(72, 5891, '다른 영역(강좌)·팝업에 가림'), X(73, 5934, '다른 영역(FAQ)'), X(76, 6114, '다른 영역(영상)'), X(91, 6707, '다른 영역(영상)'),
    X(82, 6230, '다른 영역(상담 안내)'), X(94, 6727, '다른 영역(상담신청)'), X(90, 6663, '다른 영역(갤러리)'), X(92, 6718, '다른 영역(갤러리)'),
    X(106, 8861, '다른 영역(안내 글 링크)'),
    // 제외: 캡처로 모양을 알 수 없음
    X(68, 5585, '팝업에 가림'), X(79, 6222, '팝업에 가림'), X(86, 6436, '팝업에 가림'),
    X(80, 6295, '빈 캡처'), X(103, 7758, '빈 캡처(장식만)'),
    X(57, 4913, '캡처 없음'), X(97, 7215, '캡처 없음'), X(98, 7232, '캡처 없음'), X(99, 7233, '캡처 없음'), X(100, 7241, '캡처 없음'), X(101, 7243, '캡처 없음'),
  ],
};
