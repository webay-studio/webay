// T-104 2단계(한 학원 모양까지 전부) 묶음 (p10-teacher). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-131): 조사 영역 '강사소개'(variants_r0.12.json) 군집 41~80 (40개, 모두 brands=1) → 강사소개 모양 201~213.
// 배치·비율·여백만 참고했다. 실제 강사 사진·이름·문구는 쓰지 않는다. 내용은 props(학원.강사)에서 오고 빈 값이면 그 조각을 뺀다.
// 강사 사진이 없으면 이름 첫 글자를 대표색 칸에 그린다.
// 군집 → 처리
//   새 모양: 41→201 46→202 44·45·70→203 57→204 58→205 59→206 64→207 73→208 74→209 75→210 76→211 77→212 80→213
//   같은 모양(covered): 52→강사소개#16(과목 줄 + 사진 카드) 63→강사소개#2(격자)
//   제외(covered): 팝업에 가림 42·43·47·48·51·53·54·65·71·72 / 다른 영역 — 후기 49·68·69, 이벤트 상세 50, 메인배너 55·56,
//                  슬로건띠 60, 특장점 62, 영상 66, 글 본문 67, 포털 메인 78, 갤러리 79 / 거의 빈 캡처 61
import { esc, safeUrl, isBlank } from '../../util.js';
import { list, str, initial } from '../parts.js';

const K = '강사소개';
const R = (cluster, sd, brands = 1) => ({ kind: K, cluster, sd, brands });
const SAME = (cluster, sd, id) => ({ kind: K, cluster, sd, brands: 1, by: `${K}#${id}` });
const X = (cluster, sd, why) => ({ kind: K, cluster, sd, brands: 1, by: `제외:${why}` });
const S = (p) => `shots/${p}.jpg`;

// ───────── 작은 도우미 ─────────
const opt = (v, html) => (isBlank(v) ? '' : html);
const teachers = (c) => list(c.props.항목).filter((t) => t && !isBlank(t.이름));
const tPic = (t) => { const p = typeof t.사진 === 'string' ? t.사진 : t.사진?.그림; return isBlank(p) ? '' : p; };
const subj = (t) => list(t.과목).filter((s) => !isBlank(s)).map(str);
const bio = (t) => list(t.약력).filter((s) => !isBlank(s)).map(str);
const say = (t) => [t.한마디, t.소개, bio(t)[0]].find((v) => !isBlank(v)) ?? '';
const subjects = (ts) => [...new Set(ts.flatMap(subj))];
/** 강사 사진, 없으면 첫 글자 칸 */
const pic = (t, cls = '') => {
  const p = tPic(t);
  return p
    ? `<img class="t10-pic ${cls}" src="${esc(safeUrl(p))}" alt="${esc(str(t.이름))} 강사" loading="lazy">`
    : `<div class="t10-pic t10-ini ${cls}" aria-hidden="true"><span>${initial(t.이름)}</span></div>`;
};
/** 학원 사진 첫 장 (없으면 빈 값) */
const academyPhoto = (c) => { const v = c.academy?.사진; const f = (Array.isArray(v) ? v : isBlank(v) ? [] : [v])[0]; return !f ? '' : typeof f === 'string' ? f : str(f.그림); };
const title = (c) => c.atom('제목', 2, { 글: c.props.제목 });
const intro = (c) => opt(c.props.소개, c.atom('본문', 1, { 글: c.props.소개 }));
const headC = (c, cls = '') => `<div class="sec-head t10-hc ${cls}">${title(c)}${intro(c)}</div>`;
const bioUl = (t, cls = 't10-bio') => (bio(t).length ? `<ul class="${cls}">${bio(t).map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : '');
/** 보기용 과목 탭 (전체 + 과목들). 과목이 2개 이상일 때만 */
const tabs = (ts, cls) => { const all = subjects(ts); return all.length > 1 ? `<ul class="${cls}" aria-label="담당 과목"><li class="on">전체</li>${all.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''; };

// 201 (군집 41) 대표색 바탕: 왼쪽 큰 제목 + 과목 알약 / 오른쪽 숫자 카드 2×2
const s201 = (c) => {
  const ts = teachers(c);
  const chips = subjects(ts);
  const cards = [
    { big: `${ts.length}명`, k: '함께하는 선생님', s: chips.length ? `${chips.length}개 과목 담당` : '' },
    ...ts.slice(0, 3).map((t) => ({ big: t.이름, k: subj(t).join(' · '), s: say(t) })),
  ].map((x) => `<div class="t10-201-card"><b>${esc(x.big)}</b>${opt(x.k, `<strong>${esc(x.k)}</strong>`)}${opt(x.s, `<span>${esc(x.s)}</span>`)}</div>`).join('');
  return c.wrap(`<div class="t10-201-wrap"><div class="t10-201-left">${title(c)}${intro(c)}${chips.length ? `<ul class="t10-201-chips">${chips.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}</div><div class="t10-201-grid">${cards}</div></div>`, 't10-201-sec');
};

// 202 (군집 46) 넓은 알약 탭 + "총 N명" + 동그란 사진 2칸 카드 (과목 회색 상자)
const s202 = (c) => {
  const ts = teachers(c);
  const cards = ts.map((t) => `<article class="t10-202-card">${pic(t, 't10-202-pic')}<div class="t10-202-txt"><h4>${esc(t.이름)} <small>선생님</small></h4>${opt(say(t), `<p>${esc(say(t))}</p>`)}${subj(t).length ? `<div class="t10-202-boxes">${subj(t).map((s) => `<span>${esc(s)}</span>`).join('')}</div>` : ''}</div></article>`).join('');
  return c.wrap(`${headC(c)}${tabs(ts, 't10-202-tabs')}<p class="t10-202-count">총 <b>${ts.length}</b>명의 선생님</p><div class="t10-202-grid">${cards}</div>`);
};

// 203 (군집 44·45·70) 제목 옆 과목 탭 + 회색 카드 4칸: 과목·이름·한마디, 사진은 오른쪽 아래
const s203 = (c) => {
  const ts = teachers(c);
  const cards = ts.map((t) => `<article class="t10-203-card"><div class="t10-203-txt">${subj(t).length ? `<p class="t10-203-sub">${esc(subj(t).join(' · '))}</p>` : ''}<h4>${esc(t.이름)}</h4>${opt(say(t), `<p class="t10-203-say">${esc(say(t))}</p>`)}<span class="t10-203-sir">선생님</span></div>${pic(t, 't10-203-pic')}</article>`).join('');
  return c.wrap(`<div class="t10-203-head">${title(c)}${tabs(ts, 't10-203-tabs')}</div>${intro(c)}<div class="t10-203-grid">${cards}</div>`);
};

// 204 (군집 57) 대표색 판 위 사진 + 동그라미 장식, 아래 이름(대표색)·과목·약력 — 옆으로 넘김
const s204 = (c) => {
  const cards = teachers(c).map((t) => `<article class="t10-204-card"><div class="t10-204-top"><i class="t10-204-ring" aria-hidden="true"></i>${pic(t, 't10-204-pic')}</div><div class="t10-204-body"><h4>${esc(t.이름)} 선생님</h4>${subj(t).length ? `<p class="t10-204-sub">${esc(subj(t).join(' · '))}</p>` : ''}${bio(t).length ? `<p class="t10-204-bio">${bio(t).map(esc).join('<br>')}</p>` : ''}</div></article>`).join('');
  return c.wrap(`${headC(c)}<div class="t10-204-track" tabindex="0" aria-label="선생님 넘겨 보기">${cards}</div>`);
};

// 205 (군집 58) 사진 띠 위 가운데 제목 + 아래 간단한 격자
const s205 = (c) => {
  const src = academyPhoto(c);
  const cards = teachers(c).map((t) => `<article class="t10-205-card">${pic(t, 't10-205-pic')}<h4>${esc(t.이름)}</h4>${subj(t).length ? `<p>${esc(subj(t).join(' · '))}</p>` : ''}</article>`).join('');
  return c.wrap(`<div class="t10-205-band${src ? ' has-img' : ''}">${opt(src, `<img class="t10-205-bg" src="${esc(safeUrl(src))}" alt="" loading="lazy">`)}<div class="t10-205-in">${title(c)}${intro(c)}</div></div><div class="t10-205-grid">${cards}</div>`);
};

// 206 (군집 59) 대표 강사 큰 세로 사진 왼쪽 + 오른쪽 인사 편지 + 서명 / 나머지는 아래 작은 줄
const s206 = (c) => {
  const ts = teachers(c);
  const lead = ts.find((t) => t.대표) ?? ts[0];
  const rest = ts.filter((t) => t !== lead);
  const paras = [say(lead) !== bio(lead)[0] ? say(lead) : '', ...bio(lead)].filter((x) => !isBlank(x));
  const main = lead ? `<div class="t10-206-main">${pic(lead, 't10-206-pic')}<div class="t10-206-letter">${title(c)}${intro(c)}${paras.map((p) => `<p>${esc(p)}</p>`).join('')}<p class="t10-206-sign">${subj(lead).length ? `${esc(subj(lead).join(' · '))} ` : ''}<b>${esc(lead.이름)}</b></p></div></div>` : '';
  const others = rest.length ? `<ul class="t10-206-rest">${rest.map((t) => `<li>${pic(t, 't10-206-mini')}<span><b>${esc(t.이름)}</b>${subj(t).length ? ` <small>${esc(subj(t).join(' · '))}</small>` : ''}</span></li>`).join('')}</ul>` : '';
  return c.wrap(`${main}${others}`);
};

// 207 (군집 64) 연한 바탕 · 제목 옆 소개 한 줄 + 과목 칩 판(6칸) + 아래 글 카드
const s207 = (c) => {
  const ts = teachers(c);
  const all = subjects(ts);
  const chips = all.length ? `<ul class="t10-207-chips" aria-label="담당 과목"><li class="on">전체</li>${all.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : '';
  const cards = ts.map((t) => `<article class="t10-207-card">${pic(t, 't10-207-pic')}<div><h4>${esc(t.이름)}</h4>${subj(t).length ? `<p class="t10-207-sub">${esc(subj(t).join(' · '))}</p>` : ''}${opt(say(t), `<p class="t10-207-say">${esc(say(t))}</p>`)}</div></article>`).join('');
  return c.wrap(`<div class="t10-207-head">${title(c)}${opt(c.props.소개, `<p class="t10-207-intro">${esc(c.props.소개)}</p>`)}</div>${chips}<div class="t10-207-grid">${cards}</div>`, 't10-soft');
};

// 208 (군집 73) 글만: 선생님마다 [과목]·이름 머리말 + 약력 두 단 목록
const s208 = (c) => {
  const rows = teachers(c).map((t) => `<article class="t10-208-item"><p class="t10-208-tag">[${esc(subj(t).join(' · ') || '선생님')}]</p><h4>■ ${esc(t.이름)}</h4>${bioUl(t, 't10-208-list')}</article>`).join('');
  return c.wrap(`${headC(c, 't10-left')}<div class="t10-208-wrap">${rows}</div>`);
};

// 209 (군집 74) 선생님마다: 왼쪽 사진 + 그 아래 오른쪽 맞춤 이름 / 오른쪽 ■ 긴 약력 목록
const s209 = (c) => {
  const rows = teachers(c).map((t) => `<article class="t10-209-row"><div class="t10-209-side">${pic(t, 't10-209-pic')}${subj(t).length ? `<p class="t10-209-sub">${esc(subj(t).join(' · '))}</p>` : ''}<p class="t10-209-nm"><small>강사</small> ${esc(t.이름)}</p></div>${bio(t).length ? `<ul class="t10-209-bio">${bio(t).map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : '<div></div>'}</article>`).join('');
  return c.wrap(`${headC(c)}<div class="t10-209-list">${rows}</div>`);
};

// 210 (군집 75) 제목·소개 한 줄 + 위치 표시 / 상자 탭 줄 / 큰 포스터 2칸(이름 크게) / 쪽 번호
const s210 = (c) => {
  const ts = teachers(c);
  const all = subjects(ts);
  const boxTabs = all.length > 1 ? `<ul class="t10-210-tabs" aria-label="담당 과목">${all.map((s, i) => `<li${i === 0 ? ' class="on"' : ''}>${esc(s)}</li>`).join('')}</ul>` : '';
  const posters = ts.map((t) => `<article class="t10-210-poster">${pic(t, 't10-210-pic')}<div class="t10-210-cap">${subj(t).length ? `<p>${esc(subj(t).join(' · '))} 강사</p>` : ''}<h4>${esc([...str(t.이름)].join('.'))}</h4>${bio(t).length ? `<ul>${bio(t).slice(0, 3).map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}</div></article>`).join('');
  return c.wrap(`<div class="t10-210-head"><div class="t10-210-t">${title(c)}${opt(c.props.소개, `<p>${esc(c.props.소개)}</p>`)}</div><p class="t10-210-crumb" aria-hidden="true">HOME › ${esc(c.props.제목 || '선생님')}</p></div>${boxTabs}<div class="t10-210-grid">${posters}</div>${ts.length > 2 ? '<p class="t10-210-page" aria-hidden="true"><span>1</span></p>' : ''}`);
};

// 211 (군집 76) 가운데 밑줄 탭 + 오른쪽 인원 상자 / 세로 사진 카드: "과목 | 이름" + 학력·경력 줄
const s211 = (c) => {
  const ts = teachers(c);
  const cards = ts.map((t) => {
    const [a, b] = bio(t);
    const rows = [['학력', a], ['경력', b]].filter(([, v]) => !isBlank(v)).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
    return `<article class="t10-211-card">${pic(t, 't10-211-pic')}<p class="t10-211-who">${subj(t).length ? `<span>${esc(subj(t)[0])}</span>` : ''}<b>${esc(t.이름)}</b></p>${opt(rows, `<dl>${rows}</dl>`)}</article>`;
  }).join('');
  return c.wrap(`${headC(c)}${tabs(ts, 't10-211-tabs')}<div class="t10-211-bar"><span>선생님 <b>${ts.length}</b>명</span></div><div class="t10-211-grid">${cards}</div>`);
};

// 212 (군집 77) 어두운 둥근 판: 작은 머리글 + 큰 제목 + 글 + 선생님 알약 / 오른쪽 큰 사진(학원 사진, 없으면 선생님 모음)
const s212 = (c) => {
  const ts = teachers(c);
  const src = academyPhoto(c);
  const right = src
    ? `<img class="t10-212-img" src="${esc(safeUrl(src))}" alt="" loading="lazy">`
    : `<div class="t10-212-mosaic">${ts.slice(0, 4).map((t) => pic(t, 't10-212-m')).join('')}</div>`;
  const names = ts.length ? `<ul class="t10-212-names">${ts.map((t) => `<li>${esc(t.이름)}${subj(t).length ? ` <small>${esc(subj(t)[0])}</small>` : ''}</li>`).join('')}</ul>` : '';
  return c.wrap(`<div class="t10-212-panel"><div class="t10-212-txt"><p class="t10-212-eye">${ts.length}명의 선생님</p>${title(c)}${intro(c)}${names}</div>${right}</div>`, 'dark');
};

// 213 (군집 80) 한 명씩 넘김: 왼쪽 큰 사진 / 오른쪽 제목 + 회색 판(이름·과목·약력) + 아래 화살표
const s213 = (c) => {
  const ts = teachers(c);
  const slides = ts.map((t, i) => `<article class="t10-213-slide">${pic(t, 't10-213-pic')}<div class="t10-213-right">${i === 0 ? `<div class="t10-213-t">${title(c)}${intro(c)}</div>` : ''}<div class="t10-213-panel"><h4>${esc(t.이름)}${subj(t).length ? ` <small>${esc(subj(t).join(' · '))}</small>` : ''}</h4>${bioUl(t, 't10-213-bio')}${ts.length > 1 ? `<p class="t10-213-n" aria-hidden="true">${i + 1} / ${ts.length} <span>‹</span><span>›</span></p>` : ''}</div></div></article>`).join('');
  return c.wrap(`<div class="t10-213-track" tabindex="0" aria-label="선생님 넘겨 보기">${slides}</div>`);
};

// ───────── CSS ─────────
const P = '.sec-teachers';
const V = (id) => `.sec-teachers.v${id}`;
const CSS = `${P} .t10-pic { display: block; width: 100%; aspect-ratio: 1 / 1; object-fit: cover; background: var(--brand-soft); }
${P} .t10-ini { display: flex; align-items: center; justify-content: center; color: var(--brand-text); font-weight: 800; font-size: clamp(1.4rem, 4vw, 3rem); background: linear-gradient(135deg, var(--brand-soft), color-mix(in srgb, var(--brand) 22%, var(--surface))); }
${P} .t10-hc { text-align: center; }
${P} .t10-left { text-align: left; }
${P} h4 { margin: 0; }
${P}.t10-soft { background: var(--brand-soft); }
${V(201)} .t10-201-wrap { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 40px; align-items: center; }
${V(201)} .t10-201-left .a-title { margin: 0 0 16px; font-size: clamp(30px, 4vw, 48px); }
${V(201)} .t10-201-left .a-text { opacity: .92; }
${V(201)} .t10-201-chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 22px 0 0; padding: 0; list-style: none; }
${V(201)} .t10-201-chips li { padding: 6px 14px; border: 1px solid color-mix(in srgb, currentColor 35%, transparent); border-radius: 99px; background: color-mix(in srgb, currentColor 10%, transparent); font-size: 13px; font-weight: 600; }
${V(201)} .t10-201-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
${V(201)} .t10-201-card { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 24px 22px; border-radius: calc(var(--radius) * 1.4); background: var(--surface); color: var(--text); box-shadow: var(--shadow); }
${V(201)} .t10-201-card b { font-size: clamp(26px, 3vw, 38px); line-height: 1.1; color: var(--brand-text); overflow-wrap: anywhere; }
${V(201)} .t10-201-card strong { font-size: 15px; }
${V(201)} .t10-201-card span { color: var(--muted); font-size: 13px; }
${V(201)}.t10-201-sec { background: var(--brand); color: var(--brand-contrast); }
${V(201)} .t10-201-left .a-title, ${V(201)} .t10-201-left .a-text { color: inherit; }
${V(202)} .t10-202-tabs { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 10px; margin: 0 0 18px; padding: 0 0 18px; list-style: none; border-bottom: 1px solid var(--line); }
${V(202)} .t10-202-tabs li { padding: 12px; border-radius: 99px; background: var(--bg-alt); text-align: center; font-weight: 600; }
${V(202)} .t10-202-tabs li.on { background: var(--brand); color: var(--brand-contrast); }
${V(202)} .t10-202-count { margin: 0 0 14px; color: var(--muted); font-size: 14px; }
${V(202)} .t10-202-count b { color: var(--text); }
${V(202)} .t10-202-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
${V(202)} .t10-202-card { display: flex; align-items: center; gap: 24px; padding: 26px 28px; border: 1px solid var(--line); border-radius: calc(var(--radius) * 1.2); background: var(--surface); }
${V(202)} .t10-202-pic { flex: none; width: 104px; border-radius: 50%; }
${V(202)} .t10-202-txt { min-width: 0; flex: 1; }
${V(202)} .t10-202-txt h4 { font-size: 22px; }
${V(202)} .t10-202-txt h4 small { font-size: .8em; font-weight: 700; }
${V(202)} .t10-202-txt p { margin: 6px 0 0; color: var(--muted); font-size: 14px; }
${V(202)} .t10-202-boxes { display: grid; grid-template-columns: repeat(auto-fill, minmax(90px, 1fr)); gap: 6px; margin-top: 14px; }
${V(202)} .t10-202-boxes span { padding: 8px; border-radius: 8px; background: var(--bg-alt); text-align: center; font-size: 13px; }
${V(203)} .t10-203-head { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 28px; margin-bottom: 20px; }
${V(203)} .t10-203-head .a-title { margin: 0; }
${V(203)} .t10-203-tabs { display: flex; flex-wrap: wrap; gap: 4px 18px; margin: 0; padding: 0; list-style: none; color: var(--muted); font-weight: 600; }
${V(203)} .t10-203-tabs li.on { color: var(--brand-text); border-bottom: 2px solid var(--brand); }
${V(203)} .t10-203-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-top: 18px; }
${V(203)} .t10-203-card { position: relative; display: flex; min-height: 240px; overflow: hidden; border-radius: var(--radius); background: var(--bg-alt); }
${V(203)} .t10-203-txt { position: relative; z-index: 1; display: flex; flex-direction: column; gap: 4px; width: 62%; padding: 22px 0 22px 20px; }
${V(203)} .t10-203-sub { margin: 0; color: var(--brand-text); font-size: 13px; font-weight: 700; }
${V(203)} .t10-203-txt h4 { font-size: 22px; line-height: 1.25; }
${V(203)} .t10-203-say { margin: 4px 0 0; color: var(--muted); font-size: 13px; line-height: 1.5; }
${V(203)} .t10-203-sir { margin-top: auto; color: var(--muted); font-size: 13px; }
${V(203)} .t10-203-pic { position: absolute; right: 0; bottom: 0; width: 50%; aspect-ratio: 3 / 4; border-radius: 50% 50% 0 0; }
${V(204)} .t10-204-track { display: flex; gap: 24px; overflow-x: auto; padding: 4px 2px 16px; scroll-snap-type: x mandatory; }
${V(204)} .t10-204-card { flex: 0 0 min(340px, 82%); scroll-snap-align: start; overflow: hidden; border-radius: calc(var(--radius) * 2); background: var(--surface); box-shadow: var(--shadow); }
${V(204)} .t10-204-top { position: relative; display: flex; align-items: flex-end; justify-content: center; height: 280px; overflow: hidden; background: var(--brand); }
${V(204)} .t10-204-ring { position: absolute; left: 50%; bottom: -30%; width: 120%; aspect-ratio: 1; border-radius: 50%; background: color-mix(in srgb, var(--brand-contrast) 12%, transparent); transform: translateX(-50%); }
${V(204)} .t10-204-pic { position: relative; width: 70%; aspect-ratio: 4 / 5; border-radius: 50% 50% 0 0; }
${V(204)} .t10-204-body { padding: 24px 26px 30px; }
${V(204)} .t10-204-body h4 { color: var(--brand-text); font-size: 26px; }
${V(204)} .t10-204-sub { margin: 10px 0 0; font-size: 19px; font-weight: 800; }
${V(204)} .t10-204-bio { margin: 10px 0 0; font-size: 15px; line-height: 1.7; }
${V(205)} .t10-205-band { position: relative; display: flex; align-items: center; justify-content: center; min-height: 200px; margin-bottom: 32px; padding: 36px 24px; overflow: hidden; border-radius: var(--radius); background: var(--brand); color: var(--brand-contrast); text-align: center; }
${V(205)} .t10-205-band.has-img { color: #fff; }
${V(205)} .t10-205-band.has-img::after { content: ''; position: absolute; inset: 0; background: rgba(0, 0, 0, .55); }
${V(205)} .t10-205-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
${V(205)} .t10-205-in { position: relative; z-index: 1; }
${V(205)} .t10-205-in .a-title { margin: 0 0 8px; color: inherit; }
${V(205)} .t10-205-in .a-text { margin: 0; color: inherit; opacity: .9; }
${V(205)} .t10-205-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 22px; }
${V(205)} .t10-205-pic { border-radius: var(--radius); }
${V(205)} .t10-205-card h4 { margin-top: 12px; font-size: 17px; }
${V(205)} .t10-205-card p { margin: 2px 0 0; color: var(--muted); font-size: 14px; }
${V(206)} .t10-206-main { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 48px; align-items: start; }
${V(206)} .t10-206-pic { aspect-ratio: 3 / 4; border-radius: 4px; }
${V(206)} .t10-206-letter { padding-top: 24px; }
${V(206)} .t10-206-letter .a-title { margin: 0 0 24px; }
${V(206)} .t10-206-letter p { margin: 0 0 18px; color: var(--text); font-size: 15px; line-height: 1.8; }
${V(206)} .t10-206-sign { margin-top: 32px !important; text-align: right; color: var(--muted) !important; }
${V(206)} .t10-206-sign b { color: var(--text); font-size: 17px; }
${V(206)} .t10-206-rest { display: flex; flex-wrap: wrap; gap: 14px 28px; margin: 36px 0 0; padding: 24px 0 0; list-style: none; border-top: 1px solid var(--line); }
${V(206)} .t10-206-rest li { display: flex; align-items: center; gap: 10px; }
${V(206)} .t10-206-mini { width: 44px; border-radius: 50%; font-size: 18px; }
${V(206)} .t10-206-rest small { color: var(--muted); }
${V(207)} .t10-207-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 22px; margin-bottom: 26px; }
${V(207)} .t10-207-head .a-title { margin: 0; color: var(--brand-text); }
${V(207)} .t10-207-intro { margin: 0; color: var(--muted); font-size: 14px; }
${V(207)} .t10-207-chips { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; margin: 0 0 28px; padding: 0; list-style: none; }
${V(207)} .t10-207-chips li { padding: 12px 16px; border-radius: 10px; background: var(--surface); box-shadow: var(--shadow); font-size: 14px; }
${V(207)} .t10-207-chips li.on { background: var(--brand); color: var(--brand-contrast); }
${V(207)} .t10-207-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px; }
${V(207)} .t10-207-card { display: flex; gap: 16px; padding: 18px; border-radius: 12px; background: var(--surface); }
${V(207)} .t10-207-pic { flex: none; width: 72px; border-radius: 10px; font-size: 26px; }
${V(207)} .t10-207-card h4 { font-size: 17px; }
${V(207)} .t10-207-sub { margin: 2px 0 0; color: var(--brand-text); font-size: 13px; font-weight: 700; }
${V(207)} .t10-207-say { margin: 6px 0 0; color: var(--muted); font-size: 13px; }
${V(208)} .t10-208-wrap { display: grid; gap: 28px; max-width: 880px; }
${V(208)} .t10-208-tag { margin: 0 0 4px; color: var(--muted); font-size: 13px; font-weight: 700; }
${V(208)} .t10-208-item h4 { padding-bottom: 8px; border-bottom: 1px solid var(--line); font-size: 16px; }
${V(208)} .t10-208-list { columns: 2; column-gap: 40px; margin: 10px 0 0; padding: 0; list-style: none; font-size: 14px; color: var(--muted); }
${V(208)} .t10-208-list li { break-inside: avoid; padding: 3px 0; }
${V(208)} .t10-208-list li::before { content: '· '; }
${V(209)} .t10-209-list { display: grid; gap: 48px; }
${V(209)} .t10-209-row { display: grid; grid-template-columns: minmax(0, 300px) minmax(0, 1fr); gap: 28px; align-items: start; }
${V(209)} .t10-209-side { text-align: right; }
${V(209)} .t10-209-pic { aspect-ratio: 1 / 1; }
${V(209)} .t10-209-sub { margin: 18px 0 0; font-size: 17px; font-weight: 800; letter-spacing: .02em; }
${V(209)} .t10-209-nm { margin: 6px 0 0; font-size: 24px; font-weight: 600; }
${V(209)} .t10-209-nm small { color: var(--muted); font-size: 14px; font-weight: 400; }
${V(209)} .t10-209-bio { display: grid; gap: 18px; margin: 0; padding: 0; list-style: none; font-size: 15px; line-height: 1.7; }
${V(209)} .t10-209-bio li::before { content: '■ '; font-size: 11px; vertical-align: 1px; }
${V(210)} .t10-210-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px 24px; padding-bottom: 18px; margin-bottom: 28px; border-bottom: 1px solid var(--line); }
${V(210)} .t10-210-t { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 16px; }
${V(210)} .t10-210-t .a-title { margin: 0; }
${V(210)} .t10-210-t p, ${V(210)} .t10-210-crumb { margin: 0; color: var(--muted); font-size: 14px; }
${V(210)} .t10-210-tabs { display: grid; grid-template-columns: repeat(auto-fit, minmax(100px, 1fr)); margin: 0 0 36px; padding: 0; list-style: none; border-bottom: 1px solid var(--text); }
${V(210)} .t10-210-tabs li { padding: 12px 6px; border: 1px solid var(--line); border-bottom: 0; background: var(--bg-alt); text-align: center; font-size: 14px; }
${V(210)} .t10-210-tabs li.on { border-color: var(--text); background: var(--surface); color: var(--brand-text); font-weight: 700; }
${V(210)} .t10-210-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px; }
${V(210)} .t10-210-poster { position: relative; overflow: hidden; aspect-ratio: 1 / 1; background: var(--brand); }
${V(210)} .t10-210-pic { position: absolute; inset: 0; height: 100%; aspect-ratio: auto; font-size: clamp(5rem, 14vw, 12rem); }
${V(210)} .t10-210-cap { position: absolute; left: 0; right: 0; bottom: 0; padding: 60px 28px 26px; background: linear-gradient(transparent, rgba(0, 0, 0, .58) 40px, rgba(0, 0, 0, .82)); color: #fff; }
${V(210)} .t10-210-cap p { margin: 0 0 4px; font-size: 14px; font-weight: 700; color: #fff; }
${V(210)} .t10-210-cap h4 { color: #fff; font-size: clamp(28px, 4vw, 46px); letter-spacing: .02em; }
${V(210)} .t10-210-cap ul { margin: 10px 0 0; padding: 0; list-style: none; font-size: 13px; color: #eef0f3; }
${V(210)} .t10-210-cap li::before { content: '· '; }
${V(210)} .t10-210-page { margin: 36px 0 0; text-align: center; }
${V(210)} .t10-210-page span { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; border: 1px solid var(--brand); color: var(--brand-text); font-size: 13px; }
${V(211)} .t10-211-tabs { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 30px; margin: 0 0 10px; padding: 0; list-style: none; color: var(--muted); font-size: 17px; }
${V(211)} .t10-211-tabs li { padding-bottom: 6px; }
${V(211)} .t10-211-tabs li.on { color: var(--text); font-weight: 700; border-bottom: 2px solid var(--text); }
${V(211)} .t10-211-bar { display: flex; justify-content: flex-end; margin: 0 0 18px; }
${V(211)} .t10-211-bar span { min-width: 200px; padding: 10px 14px; border: 1px solid var(--line); color: var(--muted); font-size: 14px; }
${V(211)} .t10-211-bar b { color: var(--text); }
${V(211)} .t10-211-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 26px 20px; }
${V(211)} .t10-211-pic { aspect-ratio: 4 / 5; }
${V(211)} .t10-211-who { display: flex; align-items: center; gap: 12px; margin: 0; padding: 12px 0; border-bottom: 1px solid var(--line); }
${V(211)} .t10-211-who span { padding-right: 12px; border-right: 1px solid var(--line); color: var(--brand-text); font-size: 14px; }
${V(211)} .t10-211-who b { font-weight: 600; }
${V(211)} .t10-211-card dl { display: grid; gap: 4px; margin: 10px 0 0; font-size: 13px; }
${V(211)} .t10-211-card dl div { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 8px; }
${V(211)} .t10-211-card dt { font-weight: 700; }
${V(211)} .t10-211-card dd { margin: 0; overflow: hidden; color: var(--muted); text-overflow: ellipsis; white-space: nowrap; }
${V(212)} .t10-212-panel { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 40px; align-items: center; padding: 48px 44px; border-radius: calc(var(--radius) * 2); background: var(--surface); }
${V(212)} .t10-212-eye { margin: 0 0 12px; color: var(--brand-text); font-size: 13px; font-weight: 700; }
${V(212)} .t10-212-txt .a-title { margin: 0 0 18px; }
${V(212)} .t10-212-names { display: flex; flex-wrap: wrap; gap: 8px; margin: 22px 0 0; padding: 0; list-style: none; }
${V(212)} .t10-212-names li { padding: 8px 16px; border-radius: 99px; background: var(--brand); color: var(--brand-contrast); font-size: 14px; font-weight: 700; }
${V(212)} .t10-212-names small { font-weight: 500; }
${V(212)} .t10-212-img { display: block; width: 100%; aspect-ratio: 3 / 2; object-fit: cover; border-radius: var(--radius); }
${V(212)} .t10-212-mosaic { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
${V(212)} .t10-212-m { border-radius: var(--radius); }
${V(213)} .t10-213-track { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; }
${V(213)} .t10-213-slide { flex: 0 0 100%; display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); gap: 36px; align-items: end; scroll-snap-align: start; }
${V(213)} .t10-213-pic { aspect-ratio: 4 / 5; }
${V(213)} .t10-213-t .a-title { margin: 0 0 18px; }
${V(213)} .t10-213-panel { position: relative; padding: 36px 40px 48px; background: var(--bg-alt); }
${V(213)} .t10-213-panel h4 { font-size: 24px; }
${V(213)} .t10-213-panel h4 small { margin-left: 8px; color: var(--brand-text); font-size: 16px; font-weight: 600; }
${V(213)} .t10-213-bio { margin: 22px 0 0; padding: 0; list-style: none; font-size: 14px; line-height: 2; }
${V(213)} .t10-213-bio li::before { content: '· '; }
${V(213)} .t10-213-n { position: absolute; right: 22px; bottom: 14px; margin: 0; color: var(--muted); font-size: 13px; }
${V(213)} .t10-213-n span { margin-left: 10px; font-size: 22px; color: var(--text); }
@media (max-width: 900px) {
  ${V(203)} .t10-203-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  ${V(207)} .t10-207-chips { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 720px) {
  ${V(201)} .t10-201-wrap { grid-template-columns: minmax(0, 1fr); gap: 24px; }
  ${V(201)} .t10-201-grid { gap: 10px; }
  ${V(201)} .t10-201-card { padding: 16px 14px; }
  ${V(201)} .t10-201-card b { font-size: 24px; }
  ${V(202)} .t10-202-tabs { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
  ${V(202)} .t10-202-tabs li { padding: 10px 4px; font-size: 14px; }
  ${V(202)} .t10-202-grid { grid-template-columns: minmax(0, 1fr); }
  ${V(202)} .t10-202-card { gap: 16px; padding: 18px; }
  ${V(202)} .t10-202-pic { width: 76px; }
  ${V(202)} .t10-202-txt h4 { font-size: 19px; }
  ${V(203)} .t10-203-grid { gap: 10px; }
  ${V(203)} .t10-203-card { min-height: 200px; }
  ${V(203)} .t10-203-txt { width: 100%; padding: 16px 14px 90px; }
  ${V(203)} .t10-203-txt h4 { font-size: 19px; }
  ${V(203)} .t10-203-pic { width: 46%; }
  ${V(203)} .t10-203-say { display: none; }
  ${V(204)} .t10-204-top { height: 220px; }
  ${V(204)} .t10-204-body h4 { font-size: 22px; }
  ${V(205)} .t10-205-band { min-height: 150px; }
  ${V(205)} .t10-205-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
  ${V(206)} .t10-206-main { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  ${V(206)} .t10-206-pic { max-height: 420px; }
  ${V(206)} .t10-206-letter { padding-top: 0; }
  ${V(207)} .t10-207-chips { gap: 8px; }
  ${V(207)} .t10-207-chips li { padding: 10px; font-size: 13px; }
  ${V(208)} .t10-208-list { columns: 1; }
  ${V(209)} .t10-209-row { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  ${V(209)} .t10-209-pic { max-width: 260px; margin-left: auto; }
  ${V(209)} .t10-209-bio { gap: 10px; }
  ${V(210)} .t10-210-crumb { display: none; }
  ${V(210)} .t10-210-tabs { grid-template-columns: repeat(3, minmax(0, 1fr)); margin-bottom: 22px; }
  ${V(210)} .t10-210-grid { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  ${V(210)} .t10-210-cap { padding: 50px 18px 18px; }
  ${V(211)} .t10-211-bar span { min-width: 0; width: 100%; }
  ${V(211)} .t10-211-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 12px; }
  ${V(211)} .t10-211-who { flex-wrap: wrap; gap: 6px; }
  ${V(211)} .t10-211-who span { padding-right: 6px; font-size: 13px; }
  ${V(211)} .t10-211-card dl div { grid-template-columns: 32px minmax(0, 1fr); gap: 4px; }
  ${V(212)} .t10-212-panel { grid-template-columns: minmax(0, 1fr); gap: 24px; padding: 28px 20px; }
  ${V(213)} .t10-213-slide { grid-template-columns: minmax(0, 1fr); gap: 0; }
  ${V(213)} .t10-213-pic { width: 70%; margin: 0 auto; }
  ${V(213)} .t10-213-t { order: -1; }
  ${V(213)} .t10-213-panel { padding: 24px 20px 44px; }
}`;

export default {
  blocks: [],
  shapes: [
    {
      type: K,
      variants: [
        { id: 201, name: '대표색 바탕 + 숫자 카드 4', 묶음: '좌우 나눔', usage: 1, source: S('4ef278ba3beb/p2_s01'), 조사: [R(41, 1178)], html: s201 },
        { id: 202, name: '알약 탭 + 동그란 사진 2칸', 묶음: '카드 격자', usage: 1, source: S('17ca8381d880/p2_s01'), 조사: [R(46, 2290)], html: s202 },
        { id: 203, name: '이름 카드 + 오른쪽 아래 사진', 묶음: '카드 격자', usage: 3, source: S('3d326374554e/p0_s04'), 조사: [R(44, 2056), R(45, 2296), R(70, 6960)], html: s203 },
        { id: 204, name: '색 판 사진 카드 넘김', 묶음: '사진 강조', usage: 1, source: S('b6e612f4546f/p0_s03'), 조사: [R(57, 2792)], html: s204 },
        { id: 205, name: '사진 띠 제목 + 격자', 묶음: '사진 강조', usage: 1, source: S('28f50a79ef41/p0_s05'), 조사: [R(58, 4336)], html: s205 },
        { id: 206, name: '큰 사진 + 인사 편지', 묶음: '좌우 나눔', usage: 1, source: S('4f441c5aab01/p1_s02'), 조사: [R(59, 4810)], html: s206 },
        { id: 207, name: '과목 칩 판 + 글 카드', 묶음: '탭·검색', usage: 1, source: S('1bc100e91a35/p2_s01'), 조사: [R(64, 5540)], html: s207 },
        { id: 208, name: '머리말별 약력 두 단', 묶음: '글 위주', usage: 1, source: S('734d6a9db7a8/p2_s04'), 조사: [R(73, 7446)], html: s208 },
        { id: 209, name: '왼쪽 사진·이름 + 긴 약력', 묶음: '좌우 나눔', usage: 1, source: S('734d6a9db7a8/p2_s16'), 조사: [R(74, 7458)], html: s209 },
        { id: 210, name: '상자 탭 + 큰 포스터 2칸', 묶음: '사진 강조', usage: 1, source: S('85844e4375b1/p2_s00'), 조사: [R(75, 7537)], html: s210 },
        { id: 211, name: '밑줄 탭 + 학력·경력 카드', 묶음: '탭·검색', usage: 1, source: S('ce928075a507/p2_s02'), 조사: [R(76, 7724)], html: s211 },
        { id: 212, name: '어두운 둥근 판 + 사진', 묶음: '어두운 바탕', usage: 1, source: S('eca59f796ac9/p1_s05'), 조사: [R(77, 7796)], html: s212 },
        { id: 213, name: '큰 사진 + 회색 약력 판 넘김', 묶음: '좌우 나눔', usage: 1, source: S('50e5aa8a20cf/p0_s06'), 조사: [R(80, 8735)], html: s213 },
      ],
      css: CSS,
    },
  ],
  covered: [
    // 같은 모양
    SAME(52, 2563, 16), SAME(63, 5432, 2),
    // 제외: 팝업에 가림
    X(42, 735, '팝업에 가림'), X(43, 1186, '팝업에 가림'), X(47, 2318, '팝업에 가림'), X(48, 2452, '팝업에 가림'), X(51, 2530, '팝업에 가림'),
    X(53, 2679, '팝업에 가림'), X(54, 2681, '팝업에 가림'), X(65, 5583, '팝업에 가림'), X(71, 7040, '팝업에 가림'), X(72, 7102, '팝업에 가림'),
    // 제외: 다른 영역
    X(49, 2502, '다른 영역(후기)'), X(68, 6649, '다른 영역(후기)'), X(69, 6650, '다른 영역(후기)'),
    X(50, 2508, '다른 영역(이벤트 상세)'), X(55, 2746, '다른 영역(메인배너)'), X(56, 2747, '다른 영역(메인배너)'),
    X(60, 4998, '다른 영역(슬로건띠)'), X(62, 5264, '다른 영역(특장점)·팝업에 가림'), X(66, 5790, '다른 영역(영상)'),
    X(67, 5879, '다른 영역(글 본문)'), X(78, 8564, '다른 영역(포털 메인 여러 칸)'), X(79, 8607, '다른 영역(갤러리)'),
    // 제외: 캡처로 모양을 알 수 없음
    X(61, 5130, '거의 빈 캡처(흐림)'),
  ],
};
