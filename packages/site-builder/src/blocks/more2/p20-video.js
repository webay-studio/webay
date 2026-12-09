// T-104 2단계(한 학원 모양까지 전부) 묶음 (p20-video). 이 파일은 이 몫 작업자만 고친다. 규칙은 docs/plans/t104-shapes.md (2단계 절).
// 새 블록은 blocks 에, 기존 블록에 더하는 모양은 shapes 에, 기존 모양과 똑같아 새로 만들지 않은 군집은 covered 에 적는다.
//
// 맡은 것(T-142): variants_r0.12.json 의 '영상' 군집 0~59(60개) → 영상 101~127(27개).
// 영상 자리는 기존 블록과 같다(유튜브 넣기 = 썸네일·재생 버튼, 아니면 ▶ 바로가기 상자). 작은 썸네일은 색면 + 재생 버튼으로만 그린다.
// 배치·비율·여백만 참고했다. 학원 실제 영상·썸네일·로고·문구는 쓰지 않는다. 내용은 props·학원 정보에서 오고 빈 값이면 그 조각을 뺀다.
// 군집 → 처리
//   새 모양: 2→101 5→102 8→103 12→104 13→105 19→106 20→107 21→108 50·22→109 24→110 31→111 34→112 35→113
//           40→114 41→115 42→116 43→117 44→118 45→119 47→120 48→121 49→122 53→123 54→124 57→125 58→126 59→127
//   같은 모양: 0→#1 1→#15 3→#7 4→#4 6→#3 7→#14 9→#13 10→#15 11→#4 23→#16 (T-115 판단) · 32→#16 51→#1 56→#9
//   제외: 14·27·28·29·33·38 다른 영역(팝업), 30·52 팝업에 가림, 15 갤러리, 16·17·55 메인배너, 18·26·36 커리큘럼,
//         25 학원소개, 39 강사소개, 37·46 빈 캡처
import { esc, safeUrl, isBlank } from '../../util.js';
import { list, str, photos, img, youtubeId } from '../parts.js';
import { 영상 } from '../extra.js';

const RAW = {
  0: [7258, 16, 'shots/b1841245c090/p0_s07.jpg'],
  1: [1194, 6, 'shots2/0624fab02b3a/pg163_n11.jpg'],
  2: [6533, 4, 'shots/c78ba7ea37b3/p0_s28.jpg'],
  3: [5992, 4, 'shots/7bc8e6c2e75c/p0_s08.jpg'],
  4: [175, 3, 'shots/480bfcbf494c/p1_s14.jpg'],
  5: [5674, 3, 'shots/493c44088989/p2_s07.jpg'],
  6: [7505, 3, 'shots/e98ef5902445/p0_s02.jpg'],
  7: [2354, 2, 'shots/63777222a374/p0_s00.jpg'],
  8: [4219, 2, 'shots/0bb492ba2330/p0_s05.jpg'],
  9: [4787, 2, 'shots/fdc523231f16/p0_s03.jpg'],
  10: [6382, 2, 'shots/74109f29a4a3/p1_s01.jpg'],
  11: [6520, 2, 'shots/c78ba7ea37b3/p0_s15.jpg'],
  12: [7349, 1, 'shots/86c123b83087/p0_s18.jpg'],
  13: [1842, 1, 'shots/07f0f0b0ea1f/p1_s06.jpg'],
  14: [5587, 1, 'shots/97cf8a1b287c/p0_s09.jpg'],
  15: [6320, 1, 'shots/88a5974c225c/p0_s08.jpg'],
  16: [1069, 1, 'shots/bedd3b8ed04c/p0_s05.jpg'],
  17: [1103, 1, 'shots/ff505a6c1ec8/p0_s03.jpg'],
  18: [1113, 1, 'shots/ff505a6c1ec8/p0_s13.jpg'],
  19: [1165, 1, 'shots/4ef278ba3beb/p0_s08.jpg'],
  20: [680, 1, 'shots/19bf8d45a02d/p0_s13.jpg'],
  21: [850, 1, 'shots/38e38dcd1788/p0_s03.jpg'],
  22: [1209, 1, 'shots/0624fab02b3a/p1_s09.jpg'],
  23: [1578, 1, 'shots/e64398f54173/p0_s03.jpg'],
  24: [1681, 1, 'shots/b2f30bf8d675/p0_s16.jpg'],
  25: [1768, 1, 'shots/0ba92a5ae0c6/p1_s07.jpg'],
  26: [2086, 1, 'shots/229bfc782b0f/p2_s06.jpg'],
  27: [2636, 1, 'shots/7ffa4771eb57/p0_s08.jpg'],
  28: [2682, 1, 'shots/1c31197abb27/p0_s06.jpg'],
  29: [4344, 1, 'shots/f32251fefbf6/p0_s02.jpg'],
  30: [4349, 1, 'shots/f32251fefbf6/p0_s05.jpg'],
  31: [4427, 1, 'shots/9f0334180f9e/p0_s01.jpg'],
  32: [4681, 1, 'shots/1ba8e740475c/p0_s03.jpg'],
  33: [4707, 1, 'shots/16d5e63b1b62/p0_s04.jpg'],
  34: [4713, 1, 'shots/16d5e63b1b62/p0_s10.jpg'],
  35: [4771, 1, 'shots/d73b6aead39a/p0_s06.jpg'],
  36: [5102, 1, 'shots/45deeb9fefc1/p2_s03.jpg'],
  37: [5330, 1, ''],
  38: [5530, 1, 'shots/1bc100e91a35/p0_s04.jpg'],
  39: [5649, 1, 'shots/e02032b500f4/p2_s00.jpg'],
  40: [6512, 1, 'shots/c78ba7ea37b3/p0_s07.jpg'],
  41: [6521, 1, 'shots/c78ba7ea37b3/p0_s16.jpg'],
  42: [6530, 1, 'shots/c78ba7ea37b3/p0_s25.jpg'],
  43: [6468, 1, 'shots/81781560e6d7/p2_s22.jpg'],
  44: [6556, 1, 'shots/311fca87eb6a/p0_s05.jpg'],
  45: [6648, 1, 'shots/dabe3a722467/p2_s03.jpg'],
  46: [6664, 1, 'shots/28a4c8a9e294/p0_s07.jpg'],
  47: [6861, 1, 'shots/7da95d50d853/p0_s05.jpg'],
  48: [6862, 1, 'shots/7da95d50d853/p0_s06.jpg'],
  49: [6844, 1, 'shots/3de57b517619/p0_s03.jpg'],
  50: [6901, 1, 'shots/37c191b19491/p0_s05.jpg'],
  51: [7265, 1, 'shots/b1841245c090/p1_s04.jpg'],
  52: [7332, 1, 'shots/86c123b83087/p0_s01.jpg'],
  53: [7302, 1, 'shots/3cbbfb9c146c/p1_s08.jpg'],
  54: [7304, 1, 'shots/3cbbfb9c146c/p1_s10.jpg'],
  55: [7388, 1, 'shots/1815d7a76d9a/p0_s02.jpg'],
  56: [7429, 1, 'shots/734d6a9db7a8/p0_s03.jpg'],
  57: [8501, 1, 'shots/e212ddb22e47/p1_s01.jpg'],
  58: [8605, 1, 'shots/9885c1df4976/p0_s03.jpg'],
  59: [8849, 1, 'shots/6ead4f6e4ff2/p0_s09.jpg'],
};

const 영 = (n) => ({ kind: '영상', cluster: n, sd: RAW[n][0], brands: RAW[n][1] });
/** 모양 하나의 공통 필드: 조사 군집 번호들 → 조사·usage·source */
const from = (...ns) => ({ 조사: ns.map(영), usage: ns.reduce((s, n) => s + RAW[n][1], 0), source: RAW[ns[0]][2] });

// ───────── 새 입력 항목 (기본값 없음: 기존 모양은 그대로) ─────────
const addInputs = (def, more) => { if (def) for (const [k, v] of Object.entries(more)) if (!(k in def.inputs)) def.inputs[k] = v; };
addInputs(영상, {
  라벨: { label: '제목 위 작은 글자(선택)', type: 'text' },
  더보기링크: { label: '"영상 더보기" 링크(선택, 비우면 학원 유튜브 주소)', type: 'link' },
});

// ───────── 공용 조각 ─────────
const ext = (href) => (/^https?:/i.test(str(href)) ? ' target="_blank" rel="noopener"' : '');
const intro = (c) => (isBlank(c.props.소개) ? c.academy?.소개 : c.props.소개);
const label = (c, cls = '') => (isBlank(c.props.라벨) ? '' : `<p class="p20-label ${cls}">${esc(c.props.라벨)}</p>`);
/** 라벨 + 제목 + 소개 */
const head = (c, cls = '') => `<div class="sec-head ${cls}">${label(c)}${c.atom('제목', 2, { 글: c.props.제목 })}${isBlank(intro(c)) ? '' : c.atom('본문', 1, { 글: intro(c) })}</div>`;
const headOnly = (c, cls = '') => `<div class="sec-head ${cls}">${label(c)}${c.atom('제목', 2, { 글: c.props.제목 })}</div>`;
const videos = (p) => list(p.항목).map((v) => (typeof v === 'string' ? { 주소: v, 제목: '' } : v ?? {})).filter((v) => !isBlank(v.주소));
const vTitle = (v) => str(v.제목).trim() || '수업 영상';
const vDesc = (v) => (isBlank(v.설명) ? '' : `<p class="p20-desc">${esc(v.설명)}</p>`);
/** 기존 영상 블록과 같은 방식: 유튜브면 넣기(썸네일·재생 버튼), 아니면 ▶ 바로가기 상자 */
const vBox = (v, cls = '') => {
  const id = youtubeId(v.주소);
  return id
    ? `<div class="vd ${cls}"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(vTitle(v))}" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`
    : `<a class="vd vd-link ${cls}" href="${esc(safeUrl(v.주소))}"${ext(v.주소)}>▶ ${esc(vTitle(v))}</a>`;
};
/** 작은 썸네일 자리: 색면 + 재생 버튼 (실제 영상 그림 없이) */
const vPoster = (v, i = 0, cls = '') => `<a class="p20-poster t${i % 4} ${cls}" href="${esc(safeUrl(v.주소))}"${ext(v.주소)} aria-label="${esc(vTitle(v))} 보기"><span class="p20-pl" aria-hidden="true"></span></a>`;
const vLink = (v, text = '유튜브에서 보기 ↗') => `<a class="p20-go" href="${esc(safeUrl(v.주소))}"${ext(v.주소)}>${esc(text)}</a>`;
const snsList = (c) => list(c.academy?.SNS).map((s) => (typeof s === 'string' ? { 이름: '', 링크: s } : s ?? {})).filter((s) => !isBlank(s.링크));
const snsName = (s) => str(s.이름).trim() || (/youtu/i.test(s.링크) ? '유튜브' : /instagram/i.test(s.링크) ? '인스타그램' : /blog\.naver/i.test(s.링크) ? '블로그' : /facebook/i.test(s.링크) ? '페이스북' : '바로가기');
const moreHref = (c) => (isBlank(c.props.더보기링크) ? snsList(c).find((s) => /youtu/i.test(s.링크))?.링크 ?? '' : c.props.더보기링크);
const more = (c, text = '영상 더보기 →') => (isBlank(moreHref(c)) ? '' : `<a class="p20-more" href="${esc(safeUrl(moreHref(c)))}"${ext(moreHref(c))}>${esc(text)}</a>`);
const reviews = (c) => list(c.academy?.후기).filter((r) => r && !isBlank(r.글));
const feats = (c) => list(c.academy?.특징).filter((f) => f && !isBlank(f.제목));
const teacher = (c) => { const ts = list(c.academy?.강사).filter((t) => t && !isBlank(t.이름)); return ts.find((t) => t.대표) ?? ts[0]; };
const pics = (c) => photos(c.academy?.사진);
const quote = (r) => `<blockquote class="p20-quote"><p>“${esc(r.글)}”</p>${isBlank(r.이름) ? '' : `<cite>${esc(r.이름)}</cite>`}</blockquote>`;
const headRow = (c, cls = '') => `<div class="p20-headrow ${cls}">${headOnly(c)}${more(c)}</div>`;

// ───────── 모양 ─────────
const shapes = [
  // 군집 2: 인터뷰 영상 카드 3칸 (번호 배지 + 영상 + 유튜브 바로가기)
  { id: 101, name: '번호 카드 + 바로가기', 묶음: '카드 격자', ...from(2),
    html: (c) => c.wrap(`${headRow(c)}${isBlank(intro(c)) ? '' : `<p class="p20-sub">${esc(intro(c))}</p>`}<div class="p20-g3">${videos(c.props).map((v, i) => `<article class="p20-card"><span class="p20-badge">영상 ${i + 1}</span>${vBox(v)}<div class="p20-cbody"><h3>${esc(vTitle(v))}</h3>${vDesc(v)}${vLink(v)}</div></article>`).join('')}</div>`) },
  // 군집 5: 후기 말풍선 두 장 위 + 큰 영상
  { id: 102, name: '후기 두 장 + 큰 영상', 묶음: '가운데 정렬', ...from(5),
    html: (c) => c.wrap(`${head(c, 'p20-center')}${reviews(c).length ? `<div class="p20-revs">${reviews(c).slice(0, 2).map(quote).join('')}</div>` : ''}<div class="p20-wide">${vBox(videos(c.props)[0])}</div>`, 'p20-soft') },
  // 군집 8: 어두운 판 왼쪽 큰 글 + 오른쪽 영상
  { id: 103, name: '큰 글 얹은 영상 판', 묶음: '어두운 바탕', ...from(8),
    html: (c) => { const v = videos(c.props)[0]; return c.wrap(`<div class="p20-stage"><div class="p20-stxt">${label(c, 'p20-pill')}<h2>${esc(c.props.제목)}</h2>${isBlank(intro(c)) ? '' : `<p>${esc(intro(c))}</p>`}</div>${vBox(v)}</div>`); } },
  // 군집 12: 얇은 썸네일 한 줄 (글자 얹은 띠)
  { id: 104, name: '얇은 썸네일 띠', 묶음: '카드 격자', ...from(12),
    html: (c) => c.wrap(`${headOnly(c)}<div class="p20-strip">${videos(c.props).map((v, i) => `<figure>${vPoster(v, i)}<figcaption>${esc(vTitle(v))}</figcaption></figure>`).join('')}</div>`) },
  // 군집 13: 강사 카드 + 강의 미리보기 영상
  { id: 105, name: '강사 카드 + 미리보기', 묶음: '색 바탕', ...from(13),
    html: (c) => { const t = teacher(c); const v = videos(c.props)[0];
      return c.wrap(`<div class="p20-tcard">${t ? `<div class="p20-tinfo"><span class="p20-ava" aria-hidden="true">${esc(str(t.이름).slice(0, 1))}</span><div><h3>${esc(t.이름)} <small>${esc(list(t.과목).join('·'))}</small></h3>${list(t.약력).length ? `<ul>${list(t.약력).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div></div>` : ''}<div class="p20-tvid">${headOnly(c)}${vBox(v)}</div></div>`); } },
  // 군집 19: 진한 색 바탕 가운데 제목 + 흰 카드 영상 넘김
  { id: 106, name: '색 바탕 영상 후기 넘김', 묶음: '색 바탕', ...from(19),
    html: (c) => c.wrap(`${head(c, 'p20-center')}<div class="p20-slide">${videos(c.props).map((v) => `<figure class="p20-wcard">${vBox(v)}<figcaption>${esc(vTitle(v))}</figcaption></figure>`).join('')}</div>`, 'p20-brand') },
  // 군집 20: 위쪽 탭 줄 + 가운데 큰 영상
  { id: 107, name: '위 탭 줄 + 큰 영상', 묶음: '가운데 정렬', ...from(20),
    html: (c) => { const vs = videos(c.props);
      return c.wrap(`${headOnly(c, 'p20-center')}<nav class="p20-tabs" aria-label="영상 고르기">${vs.map((v, i) => (i === 0 ? `<span aria-current="true">${esc(vTitle(v))}</span>` : `<a href="${esc(safeUrl(v.주소))}"${ext(v.주소)}>${esc(vTitle(v))}</a>`)).join('')}</nav>${isBlank(intro(c)) ? '' : `<p class="p20-sub p20-center">${esc(intro(c))}</p>`}<div class="p20-wide">${vBox(vs[0])}</div>`); } },
  // 군집 21: 남색 띠 가운데 글귀 + 재생 버튼 + 넘김 화살표
  { id: 108, name: '남색 글귀 띠 + 재생', 묶음: '어두운 바탕', ...from(21),
    html: (c) => { const vs = videos(c.props); const v = vs[0];
      return c.wrap(`<div class="p20-qband"><div>${label(c)}<p class="p20-qtext">‘${esc(vTitle(v))}’</p><h2>${esc(c.props.제목)}</h2></div><a class="p20-bigplay" href="${esc(safeUrl(v.주소))}"${ext(v.주소)} aria-label="${esc(vTitle(v))} 보기"><span class="p20-pl" aria-hidden="true"></span></a>${vs.length > 1 ? `<a class="p20-next" href="${esc(safeUrl(vs[1].주소))}"${ext(vs[1].주소)} aria-label="다음 영상">›</a>` : ''}</div>`); } },
  // 군집 22·50: 큰 영상 + 옆 썸네일 목록(제목·설명)
  { id: 109, name: '큰 영상 + 옆 썸네일 목록', 묶음: '좌우 나눔', ...from(50, 22),
    html: (c) => { const vs = videos(c.props);
      return c.wrap(`${headRow(c)}${isBlank(intro(c)) ? '' : `<p class="p20-sub">${esc(intro(c))}</p>`}<div class="p20-feat">${vBox(vs[0])}<ul class="p20-tlist">${vs.map((v, i) => `<li${i === 0 ? ' class="on"' : ''}>${vPoster(v, i)}<div><a href="${esc(safeUrl(v.주소))}"${ext(v.주소)}>${esc(vTitle(v))}</a>${isBlank(v.설명) ? '' : `<span>${esc(v.설명)}</span>`}</div></li>`).join('')}</ul></div>`); } },
  // 군집 24: 연한 색 카드 세로 목록 (왼쪽 영상 + 오른쪽 단계·제목·설명)
  { id: 110, name: '영상 + 설명 가로 카드', 묶음: '목록형', ...from(24),
    html: (c) => c.wrap(`${head(c)}<div class="p20-rows">${videos(c.props).map((v, i) => `<article class="p20-row r${i % 2}">${vBox(v)}<div><span class="p20-badge">${String(i + 1).padStart(2, '0')}</span><h3>${esc(vTitle(v))}</h3>${vDesc(v)}</div></article>`).join('')}</div>`) },
  // 군집 31: 어두운 띠, 왼쪽 영상 + 오른쪽 소식 글
  { id: 111, name: '어두운 띠 영상 + 소식', 묶음: '어두운 바탕', ...from(31),
    html: (c) => { const v = videos(c.props)[0];
      return c.wrap(`<div class="p20-news">${vBox(v)}<div>${label(c)}<h2>${esc(c.props.제목)}</h2><h3>${esc(vTitle(v))}</h3>${isBlank(v.설명) ? (isBlank(intro(c)) ? '' : `<p>${esc(intro(c))}</p>`) : `<p>${esc(v.설명)}</p>`}${more(c)}</div></div>`, 'p20-dark'); } },
  // 군집 34: 어두운 바탕 4칸 + 오른쪽 위 '더보기'
  { id: 112, name: '어두운 4칸 + 더보기', 묶음: '어두운 바탕', ...from(34),
    html: (c) => c.wrap(`${headRow(c)}<div class="p20-g4">${videos(c.props).map((v) => `<figure>${vBox(v)}<figcaption>${esc(vTitle(v))}</figcaption></figure>`).join('')}</div>`, 'p20-dark') },
  // 군집 35: 채널 이름 + 구독 버튼 + 작은 썸네일 5칸
  { id: 113, name: '채널 이름 + 구독 버튼', 묶음: '어두운 바탕', ...from(35),
    html: (c) => c.wrap(`<div class="p20-chan"><div class="p20-chead"><span class="p20-ava" aria-hidden="true">▶</span><h2>${esc(c.props.제목)}</h2>${isBlank(moreHref(c)) ? '' : `<a class="p20-sub-btn" href="${esc(safeUrl(moreHref(c)))}"${ext(moreHref(c))}>구독</a>`}</div><div class="p20-g5">${videos(c.props).map((v, i) => `<figure>${vPoster(v, i)}<figcaption>${esc(vTitle(v))}</figcaption></figure>`).join('')}</div></div>`, 'p20-dark') },
  // 군집 40: 어두운 바탕 큰 영상 + 옆 설명 + 아래 썸네일 줄
  { id: 114, name: '큰 화면 + 옆 글 + 썸네일', 묶음: '어두운 바탕', ...from(40),
    html: (c) => { const vs = videos(c.props); const v = vs[0];
      return c.wrap(`${head(c, 'p20-center')}<div class="p20-big">${vBox(v)}<div>${label(c)}<h3>${esc(vTitle(v))}</h3>${vDesc(v)}</div></div>${vs.length > 1 ? `<div class="p20-g4 p20-thumbs">${vs.map((x, i) => vPoster(x, i)).join('')}</div>` : ''}`, 'p20-dark'); } },
  // 군집 41: 세로(쇼츠) 영상 + 오른쪽 한마디 목록
  { id: 115, name: '세로 영상 + 한마디 목록', 묶음: '어두운 바탕', ...from(41),
    html: (c) => { const vs = videos(c.props); const rs = reviews(c);
      const items = rs.length ? rs.slice(0, 4).map((r) => `<li><strong>“${esc(r.글)}”</strong>${isBlank(r.이름) ? '' : `<span>${esc(r.이름)}</span>`}</li>`) : vs.map((v) => `<li><strong>${esc(vTitle(v))}</strong></li>`);
      return c.wrap(`${headOnly(c, 'p20-center')}<div class="p20-short">${vBox(vs[0], 'p20-tall')}<div><ul>${items.join('')}</ul>${more(c, '인터뷰 영상 더 보기')}</div></div>`, 'p20-dark'); } },
  // 군집 42: 가운데 제목 + 수업 장면 넘김(이름·설명)
  { id: 116, name: '수업 장면 넘김 + 이름', 묶음: '넘기기', ...from(42),
    html: (c) => c.wrap(`${head(c, 'p20-center')}<div class="p20-slide p20-scenes">${videos(c.props).map((v) => `<figure>${vBox(v)}<figcaption><strong>${esc(str(v.이름).trim() || vTitle(v))}</strong>${isBlank(v.설명) ? '' : `<span>${esc(v.설명)}</span>`}</figcaption></figure>`).join('')}</div>`) },
  // 군집 43: 큰 영상 + 아래 썸네일 줄(재생목록)
  { id: 117, name: '큰 영상 + 아래 재생목록', 묶음: '넘기기', ...from(43),
    html: (c) => { const vs = videos(c.props);
      return c.wrap(`${headOnly(c)}<div class="p20-wide p20-full">${vBox(vs[0])}</div>${vs.length > 1 ? `<div class="p20-plist">${vs.map((v, i) => `<figure${i === 0 ? ' class="on"' : ''}>${vPoster(v, i)}<figcaption>${esc(vTitle(v))}</figcaption></figure>`).join('')}</div>` : ''}`); } },
  // 군집 44: 연한 상자 안 'TV' 제목 + 배지 카드 4
  { id: 118, name: '연한 상자 + 배지 카드', 묶음: '색 바탕', ...from(44),
    html: (c) => c.wrap(`<div class="p20-tvbox">${headRow(c)}<div class="p20-g4">${videos(c.props).map((v, i) => `<figure>${vBox(v)}<div class="p20-chips">${isBlank(v.라벨) ? '' : `<span>${esc(v.라벨)}</span>`}${i === 0 ? '<span class="new">NEW</span>' : ''}</div><figcaption>${esc(vTitle(v))}</figcaption></figure>`).join('')}</div></div>`) },
  // 군집 45: 밝은 색 바탕 + 알약 두 개 문구 + 큰 영상 두 편
  { id: 119, name: '알약 문구 + 두 영상', 묶음: '색 바탕', ...from(45),
    html: (c) => c.wrap(`${headOnly(c, 'p20-center')}${isBlank(c.academy?.이름) && isBlank(c.props.라벨) ? '' : `<p class="p20-pills">${isBlank(c.academy?.이름) ? '' : `<span>${esc(c.academy.이름)}</span>`}${isBlank(intro(c)) ? '' : `<b>${esc(intro(c))}</b>`}</p>`}<div class="p20-g2">${videos(c.props).slice(0, 2).map((v) => vBox(v)).join('')}</div>`, 'p20-soft') },
  // 군집 47: 왼쪽 썸네일 소식 목록 + 오른쪽 영상 카드(제목·설명·버튼)
  { id: 120, name: '소식 목록 + 영상 카드', 묶음: '좌우 나눔', ...from(47),
    html: (c) => { const vs = videos(c.props); const v = vs[0];
      return c.wrap(`<div class="p20-board"><div>${headOnly(c)}<ul class="p20-tlist">${vs.map((x, i) => `<li>${vPoster(x, i)}<div><a href="${esc(safeUrl(x.주소))}"${ext(x.주소)}>${esc(vTitle(x))}</a>${isBlank(x.설명) ? '' : `<span>${esc(x.설명)}</span>`}</div></li>`).join('')}</ul></div><article class="p20-vcard">${vBox(v)}<h3>${esc(vTitle(v))}</h3>${vDesc(v)}${vLink(v, '영상 보기')}</article></div>`); } },
  // 군집 48: 왼쪽 채널 바로가기 칸 + 오른쪽 제목·영상·후기 상자
  { id: 121, name: '채널 칸 + 영상 + 후기', 묶음: '좌우 나눔', ...from(48),
    html: (c) => { const v = videos(c.props)[0]; const ss = snsList(c); const r = reviews(c)[0];
      return c.wrap(`<div class="p20-snsv${ss.length ? '' : ' solo'}">${ss.length ? `<ul class="p20-sns">${ss.map((s) => `<li><a href="${esc(safeUrl(s.링크))}"${ext(s.링크)}>${esc(snsName(s))}</a></li>`).join('')}</ul>` : ''}<div>${headOnly(c)}${vBox(v)}${r ? quote(r) : ''}</div></div>`); } },
  // 군집 49: 자간 넓은 제목 + 색 칸 둘 + 영상 한 줄
  { id: 122, name: '색 칸 둘 + 영상 한 줄', 묶음: '카드 격자', ...from(49),
    html: (c) => { const fs = feats(c).slice(0, 2);
      return c.wrap(`${headOnly(c, 'p20-center p20-spaced')}<div class="p20-tiles n${fs.length}">${fs.map((f, i) => `<div class="p20-tile k${i}"><h3>${esc(f.제목)}</h3>${isBlank(f.글) ? '' : `<p>${esc(f.글)}</p>`}</div>`).join('')}${vBox(videos(c.props)[0])}</div>`, 'p20-grey'); } },
  // 군집 53: 넓은 사진 배경 + 가운데 문구 + 재생 버튼
  { id: 123, name: '배경 사진 + 가운데 재생', 묶음: '어두운 바탕', ...from(53),
    html: (c) => { const v = videos(c.props)[0]; const p = pics(c)[0];
      return c.wrap(`<div class="p20-cover">${p ? img(p) : ''}<div class="p20-cin">${label(c)}<h2>${esc(c.props.제목)}</h2><a class="p20-bigplay" href="${esc(safeUrl(v.주소))}"${ext(v.주소)} aria-label="${esc(vTitle(v))} 보기"><span class="p20-pl" aria-hidden="true"></span></a><p>${esc(vTitle(v))}</p></div></div>`); } },
  // 군집 54: 남색 바탕 영상 + 오른쪽 번호 문구 + 아래 가운데 글
  { id: 124, name: '영상 + 번호 문구 + 아래 글', 묶음: '어두운 바탕', ...from(54),
    html: (c) => { const fs = feats(c).slice(0, 3);
      return c.wrap(`${headOnly(c)}<div class="p20-numv${fs.length ? '' : ' solo'}">${vBox(videos(c.props)[0])}${fs.length ? `<ol>${fs.map((f, i) => `<li><span>${String(i + 1).padStart(2, '0')}</span><strong>${esc(f.제목)}</strong></li>`).join('')}</ol>` : ''}</div>${isBlank(intro(c)) ? '' : `<p class="p20-foot">${esc(intro(c))}</p>`}`, 'p20-dark'); } },
  // 군집 57: 안내 띠 + 질문·답 + 굵은 테두리 영상
  { id: 125, name: '질문·답 + 테두리 영상', 묶음: '목록형', ...from(57),
    html: (c) => { const v = videos(c.props)[0];
      return c.wrap(`${isBlank(intro(c)) ? '' : `<p class="p20-note">${esc(intro(c))}</p>`}<div class="p20-qa"><h2><span>Q.</span> ${esc(c.props.제목)}</h2><p><b>A.</b> ${esc(isBlank(v.설명) ? vTitle(v) : v.설명)}</p></div><div class="p20-frame">${vBox(v)}</div>`); } },
  // 군집 58: 왼쪽 소개·버튼·작은 영상 + 오른쪽 칸 격자
  { id: 126, name: '왼쪽 소개 + 작은 영상 + 칸', 묶음: '좌우 나눔', ...from(58),
    html: (c) => { const vs = videos(c.props);
      return c.wrap(`<div class="p20-lib"><div class="p20-lside">${head(c)}${more(c, '+ 영상 더 보기')}${vBox(vs[0])}</div><div class="p20-lgrid">${vs.map((v, i) => `<figure>${vPoster(v, i, 'p20-sq')}<figcaption>${esc(vTitle(v))}</figcaption></figure>`).join('')}</div></div>`, 'p20-grey'); } },
  // 군집 59: 어두운 바탕 두 카드 (영상 + 작은 출처 글 + 제목 + 설명)
  { id: 127, name: '어두운 두 카드 + 설명', 묶음: '어두운 바탕', ...from(59),
    html: (c) => c.wrap(`${headOnly(c)}<div class="p20-g2">${videos(c.props).map((v) => `<article class="p20-dcard">${vBox(v)}<div><span class="p20-src">${esc(isBlank(v.라벨) ? 'YOUTUBE' : v.라벨)}</span><h3>${esc(vTitle(v))}</h3>${vDesc(v)}</div></article>`).join('')}</div>`, 'p20-dark') },
];

const S = '.sec-video';
const css = `${S} .p20-label { margin: 0 0 .5em; color: var(--brand); font-size: var(--label-size, .85rem); font-weight: 700; letter-spacing: var(--label-tracking, .04em); }
${S} .p20-center { text-align: center; }
${S} .p20-sub { margin: -.4em 0 1.2em; color: var(--muted); }
${S} .p20-desc { margin: .3em 0 0; color: var(--muted); font-size: .9rem; }
${S} .p20-headrow { display: flex; gap: 12px 20px; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; margin-bottom: 1rem; }
${S} .p20-headrow .sec-head { margin-bottom: 0; }
${S} .p20-more { color: var(--muted); font-size: .88rem; font-weight: 600; text-decoration: none; white-space: nowrap; }
${S} .p20-more:hover { color: var(--brand); }
${S} .p20-go { display: inline-block; margin-top: .5em; color: var(--brand); font-size: .85rem; font-weight: 700; text-decoration: none; }
${S} figure { margin: 0; }
${S} figcaption { margin-top: 8px; font-size: .9rem; font-weight: 600; }
${S} .p20-badge { display: inline-block; padding: 2px 10px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-size: .75rem; font-weight: 700; }
${S} .p20-poster { position: relative; display: block; aspect-ratio: 16 / 9; border-radius: var(--radius); overflow: hidden; background: linear-gradient(135deg, var(--brand), var(--brand-soft)); }
${S} .p20-poster.t1 { background: linear-gradient(135deg, var(--dark-bg), var(--brand)); }
${S} .p20-poster.t2 { background: linear-gradient(135deg, var(--brand-soft), var(--line)); }
${S} .p20-poster.t3 { background: linear-gradient(135deg, var(--dark-surface), var(--dark-bg)); }
${S} .p20-pl { position: absolute; left: 50%; top: 50%; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%; background: rgba(0, 0, 0, .55); }
${S} .p20-pl::after { content: ''; position: absolute; left: 18px; top: 14px; border-style: solid; border-width: 9px 0 9px 15px; border-color: transparent transparent transparent #fff; }
${S} .p20-quote { margin: 0; padding: 18px 20px; background: var(--surface, #fff); border: 1px solid var(--line); border-radius: var(--radius); }
${S} .p20-quote p { margin: 0; font-size: .95rem; }
${S} .p20-quote cite { display: block; margin-top: 8px; color: var(--muted); font-size: .82rem; font-style: normal; }
${S} .p20-wide { max-width: 880px; margin: 0 auto; }
${S} .p20-g2, ${S} .p20-g3, ${S} .p20-g4, ${S} .p20-g5 { display: grid; gap: 20px; }
${S} .p20-g2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
${S} .p20-g3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
${S} .p20-g4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
${S} .p20-g5 { grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 14px; }
${S} .p20-slide { display: flex; gap: 18px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 8px; }
${S} .p20-slide > figure { flex: 0 0 min(400px, 80%); scroll-snap-align: start; }
${S}.p20-soft { background: var(--brand-soft); }
${S}.p20-grey { background: var(--bg-alt); }
${S}.p20-brand { background: var(--brand); color: var(--brand-contrast); }
${S}.p20-brand h2, ${S}.p20-brand .sec-head p, ${S}.p20-brand .p20-label { color: var(--brand-contrast); }
${S}.p20-dark { background: var(--dark-bg); color: var(--dark-text); }
${S}.p20-dark h2, ${S}.p20-dark h3 { color: var(--dark-text); }
${S}.p20-dark .sec-head p, ${S}.p20-dark .p20-desc, ${S}.p20-dark .p20-more { color: var(--dark-muted); }
${S}.p20-dark .p20-label { color: var(--dark-accent, var(--brand)); }
/* 101 */
${S}.v101 .p20-card { position: relative; background: var(--surface, #fff); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; }
${S}.v101 .p20-card .vd { border-radius: 0; }
${S}.v101 .p20-card > .p20-badge { position: absolute; left: 10px; top: 10px; z-index: 1; }
${S}.v101 .p20-cbody { padding: 14px 16px 16px; }
${S}.v101 h3:not(.a-title) { margin: 0; font-size: 1rem; }
/* 102 */
${S}.v102 .p20-revs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; max-width: 760px; margin: 0 auto 28px; text-align: center; }
/* 103 */
${S}.v103 .p20-stage { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); gap: 32px; align-items: center; padding: 36px; border-radius: var(--radius); background: linear-gradient(120deg, var(--dark-bg), var(--dark-surface)); color: var(--dark-text); }
${S}.v103 .p20-stxt h2 { margin: 0 0 .4em; color: var(--dark-text); font-size: clamp(1.6rem, 3.2vw, 2.4rem); line-height: 1.25; }
${S}.v103 .p20-stxt p { margin: 0; color: var(--dark-muted); }
${S}.v103 .p20-pill { display: inline-block; padding: 4px 14px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); }
/* 104 */
${S}.v104 .p20-strip { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(220px, 1fr); gap: 10px; overflow-x: auto; }
${S}.v104 .p20-strip figure { position: relative; }
${S}.v104 .p20-poster { aspect-ratio: 16 / 7; }
${S}.v104 figcaption { position: absolute; left: 0; right: 0; bottom: 0; margin: 0; padding: 18px 12px 8px; background: linear-gradient(transparent, rgba(0, 0, 0, .65)); color: #fff; border-radius: 0 0 var(--radius) var(--radius); pointer-events: none; }
/* 105 */
${S}.v105 .p20-tcard { max-width: 760px; margin: 0 auto; border-radius: var(--radius); overflow: hidden; background: var(--brand-soft); }
${S}.v105 .p20-tinfo { display: flex; gap: 18px; align-items: center; padding: 24px; background: var(--surface, #fff); }
${S}.v105 .p20-tinfo h3 { margin: 0 0 6px; }
${S}.v105 .p20-tinfo small { color: var(--brand); font-size: .85rem; }
${S}.v105 .p20-tinfo ul { margin: 0; padding-left: 1.1em; color: var(--muted); font-size: .9rem; }
${S} .p20-ava { flex: none; display: grid; place-items: center; width: 64px; height: 64px; border-radius: 50%; background: var(--brand); color: var(--brand-contrast); font-size: 1.4rem; font-weight: 700; }
${S}.v105 .p20-tvid { padding: 22px 24px 26px; text-align: center; }
${S}.v105 .p20-tvid .sec-head { margin-bottom: 12px; }
/* 106 */
${S}.v106 .p20-slide { justify-content: safe center; }
${S}.v106 .p20-wcard { flex-basis: min(340px, 80%); padding: 10px; border-radius: var(--radius); background: var(--surface, #fff); color: var(--text); }
${S}.v106 .p20-wcard figcaption { margin: 10px 4px 4px; text-align: center; }
/* 107 */
${S}.v107 .p20-tabs { display: flex; flex-wrap: wrap; justify-content: center; margin: 0 auto 14px; max-width: 880px; background: var(--dark-bg); border-radius: var(--radius); overflow: hidden; }
${S}.v107 .p20-tabs > * { flex: 1 1 160px; padding: 12px 14px; color: var(--dark-text); text-align: center; font-size: .9rem; font-weight: 600; text-decoration: none; }
${S}.v107 .p20-tabs [aria-current] { background: var(--brand); color: var(--brand-contrast); }
/* 108 */
${S}.v108 .p20-qband { position: relative; display: flex; gap: 24px; align-items: center; justify-content: center; padding: 56px 64px; border-radius: var(--radius); background: var(--dark-bg); color: var(--dark-text); text-align: center; }
${S}.v108 .p20-qtext { margin: 0 0 .3em; color: var(--dark-muted); font-size: 1.2rem; }
${S}.v108 h2 { margin: 0; color: var(--dark-text); }
${S} .p20-bigplay { position: relative; flex: none; display: block; width: 72px; height: 72px; border-radius: 50%; background: var(--brand); }
${S} .p20-bigplay .p20-pl { background: none; }
${S}.v108 .p20-next { position: absolute; right: 18px; top: 50%; transform: translateY(-50%); display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; background: rgba(255, 255, 255, .15); color: var(--dark-text); font-size: 1.5rem; text-decoration: none; }
/* 109 · 120 */
${S}.v109 .p20-feat { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 20px; align-items: start; }
${S} .p20-tlist { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
${S} .p20-tlist li { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: 12px; align-items: center; padding: 6px; border-radius: var(--radius); }
${S} .p20-tlist li.on { background: var(--brand-soft); }
${S} .p20-tlist .p20-pl { transform: scale(.7); }
${S} .p20-tlist a { color: inherit; font-weight: 600; font-size: .92rem; text-decoration: none; }
${S} .p20-tlist div > span { display: block; margin-top: 2px; color: var(--muted); font-size: .8rem; }
/* 110 */
${S}.v110 .p20-rows { display: grid; gap: 16px; }
${S}.v110 .p20-row { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); gap: 28px; align-items: center; padding: 16px; border-radius: var(--radius); background: var(--brand-soft); }
${S}.v110 .p20-row.r1 { background: var(--bg-alt); }
${S}.v110 h3:not(.a-title) { margin: .4em 0 0; font-size: 1.35rem; }
/* 111 */
${S}.v111 .p20-news { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 36px; align-items: center; }
${S}.v111 h2 { margin: 0 0 .2em; font-size: 1.2rem; font-weight: 500; }
${S}.v111 h3:not(.a-title) { margin: 0 0 .6em; font-size: 1.6rem; }
${S}.v111 p { margin: 0 0 1em; color: var(--dark-muted); }
/* 112 */
${S}.v112 figcaption { color: var(--dark-text); font-weight: 500; }
/* 113 */
${S}.v113 .p20-chan { padding: 26px; border-radius: var(--radius); background: var(--dark-surface); }
${S}.v113 .p20-chead { display: flex; gap: 14px; align-items: center; margin-bottom: 20px; }
${S}.v113 .p20-chead h2 { margin: 0; flex: 1; font-size: 1.3rem; }
${S}.v113 .p20-ava { width: 44px; height: 44px; font-size: 1rem; }
${S}.v113 .p20-sub-btn { padding: 6px 16px; border: 1px solid var(--dark-muted); border-radius: 999px; color: var(--dark-text); font-size: .85rem; text-decoration: none; }
${S}.v113 figcaption { color: var(--dark-text); font-size: .8rem; font-weight: 500; }
/* 114 */
${S}.v114 .p20-big { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 32px; align-items: center; }
${S}.v114 .p20-big h3 { margin: 0 0 .4em; font-size: 1.5rem; }
${S}.v114 .p20-thumbs { margin-top: 16px; gap: 12px; }
/* 115 */
${S}.v115 .p20-short { display: grid; grid-template-columns: minmax(0, 300px) minmax(0, 1fr); gap: 48px; align-items: center; max-width: 920px; margin: 0 auto; }
${S} .vd.p20-tall { aspect-ratio: 9 / 16; }
${S}.v115 ul { list-style: none; margin: 0 0 16px; padding: 0; }
${S}.v115 li { padding: 14px 0; border-bottom: 1px solid var(--dark-surface); }
${S}.v115 li strong { display: block; font-size: 1.02rem; }
${S}.v115 li span { display: block; margin-top: 4px; color: var(--dark-muted); font-size: .82rem; }
/* 116 */
${S}.v116 .p20-scenes > figure { flex-basis: min(360px, 78%); }
${S}.v116 figcaption strong { display: block; }
${S}.v116 figcaption span { display: block; color: var(--muted); font-weight: 400; font-size: .82rem; }
/* 117 */
${S}.v117 .p20-full { max-width: none; }
${S}.v117 .p20-plist { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 12px; margin-top: 12px; }
${S}.v117 .p20-plist figure.on .p20-poster { outline: 3px solid var(--brand); outline-offset: -3px; }
${S}.v117 .p20-plist figcaption { font-size: .82rem; }
/* 118 */
${S}.v118 .p20-tvbox { padding: 26px; border-left: 4px solid var(--brand); border-radius: var(--radius); background: var(--brand-soft); }
${S}.v118 .p20-chips { display: flex; gap: 6px; margin-top: 10px; }
${S}.v118 .p20-chips span { padding: 1px 8px; border-radius: 999px; background: var(--brand); color: var(--brand-contrast); font-size: .72rem; font-weight: 700; }
${S}.v118 .p20-chips .new { background: var(--text); color: var(--bg); }
${S}.v118 .p20-chips:empty { display: none; }
${S}.v118 figcaption { margin-top: 6px; font-size: .85rem; }
/* 119 */
${S}.v119 .p20-pills { display: flex; flex-wrap: wrap; justify-content: center; max-width: 640px; margin: 0 auto 28px; border-radius: 999px; background: var(--surface, #fff); box-shadow: var(--shadow); overflow: hidden; }
${S}.v119 .p20-pills span, ${S}.v119 .p20-pills b { padding: 12px 26px; font-size: 1.05rem; }
${S}.v119 .p20-pills b { flex: 1; background: var(--brand); color: var(--brand-contrast); border-radius: 999px; text-align: center; }
${S}.v119 .p20-g2 { gap: 28px; max-width: 980px; margin: 0 auto; }
${S}.v119 .vd { border: 4px solid var(--surface, #fff); box-shadow: var(--shadow); }
/* 120 */
${S}.v120 .p20-board { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 32px; align-items: start; }
${S}.v120 .p20-vcard { padding: 14px; border: 1px solid var(--line); border-radius: var(--radius); text-align: center; }
${S}.v120 .p20-vcard h3 { margin: 12px 0 0; font-size: 1.05rem; }
${S}.v120 .p20-vcard .p20-go { padding: 6px 16px; border-radius: var(--btn-radius, 999px); background: var(--brand); color: var(--brand-contrast); }
/* 121 */
${S}.v121 .p20-snsv { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: 36px; align-items: start; }
${S}.v121 .p20-snsv.solo { grid-template-columns: minmax(0, 1fr); max-width: 760px; margin: 0 auto; }
${S}.v121 .p20-sns { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); border-top: 1px solid var(--line); border-left: 1px solid var(--line); }
${S}.v121 .p20-sns a { display: grid; place-items: center; min-height: 86px; padding: 8px; border-right: 1px solid var(--line); border-bottom: 1px solid var(--line); color: var(--text); font-weight: 700; text-decoration: none; }
${S}.v121 .p20-sns a:hover { color: var(--brand); }
${S}.v121 .p20-quote { margin-top: 16px; }
/* 122 */
${S}.v122 .p20-spaced h2 { letter-spacing: .2em; font-weight: 500; }
${S}.v122 .p20-tiles { display: grid; grid-template-columns: 1fr 1fr 2fr; max-width: 1040px; margin: 0 auto; }
${S}.v122 .p20-tiles.n1 { grid-template-columns: 1fr 2fr; }
${S}.v122 .p20-tiles.n0 { grid-template-columns: 1fr; max-width: 760px; }
${S}.v122 .p20-tile { padding: 22px; background: var(--dark-bg); color: var(--dark-text); }
${S}.v122 .p20-tile.k1 { background: var(--brand); color: var(--brand-contrast); }
${S}.v122 .p20-tile h3 { margin: 0 0 .5em; font-size: 1rem; color: inherit; }
${S}.v122 .p20-tile p { margin: 0; font-size: .85rem; opacity: .85; }
${S}.v122 .p20-tiles .vd { border-radius: 0; }
/* 123 */
${S}.v123 .p20-cover { position: relative; min-height: 420px; display: grid; place-items: center; border-radius: var(--radius); overflow: hidden; background: var(--dark-bg); }
${S}.v123 .p20-cover > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
${S}.v123 .p20-cover::after { content: ''; position: absolute; inset: 0; background: rgba(0, 0, 0, .5); }
${S}.v123 .p20-cin { position: relative; z-index: 1; display: grid; justify-items: center; gap: 14px; padding: 40px 24px; color: #fff; text-align: center; }
${S}.v123 .p20-cin h2 { margin: 0; color: #fff; }
${S}.v123 .p20-cin p { margin: 0; color: #fff; opacity: .85; font-size: .9rem; }
/* 124 */
${S}.v124 .p20-numv { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 36px; align-items: center; }
${S}.v124 .p20-numv.solo { grid-template-columns: minmax(0, 1fr); max-width: 880px; margin: 0 auto; }
${S}.v124 ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 22px; }
${S}.v124 ol span { display: block; color: var(--dark-muted); font-size: .8rem; }
${S}.v124 ol strong { font-size: 1.2rem; }
${S}.v124 .p20-foot { margin: 32px auto 0; max-width: 720px; text-align: center; color: var(--dark-muted); font-size: 1.05rem; }
/* 125 */
${S}.v125 .p20-note { margin: 0 auto 28px; max-width: 880px; padding: 14px 20px; background: var(--brand-soft); font-style: italic; }
${S}.v125 .p20-qa { max-width: 880px; margin: 0 auto 22px; }
${S}.v125 .p20-qa h2 { margin: 0 0 .4em; color: var(--brand); }
${S}.v125 .p20-qa p { margin: 0; }
${S}.v125 .p20-frame { max-width: 880px; margin: 0 auto; padding: 10px; background: var(--brand); border-radius: var(--radius); }
/* 126 */
${S}.v126 .p20-lib { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 3fr); gap: 32px; align-items: start; }
${S}.v126 .p20-lside .p20-more { display: inline-block; margin: 0 0 16px; padding: 6px 14px; border: 1px solid var(--line); border-radius: 999px; }
${S}.v126 .p20-lgrid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; }
${S}.v126 .p20-sq { aspect-ratio: 1; box-shadow: var(--shadow); }
${S}.v126 .p20-lgrid figcaption { text-align: center; }
/* 127 */
${S}.v127 .p20-dcard { border: 1px solid var(--dark-surface); background: var(--dark-surface); border-radius: var(--radius); overflow: hidden; }
${S}.v127 .p20-dcard .vd { border-radius: 0; }
${S}.v127 .p20-dcard > div { padding: 16px 18px 20px; }
${S}.v127 .p20-src { color: var(--dark-accent-text, var(--brand)); font-size: .72rem; letter-spacing: .14em; }
${S}.v127 h3:not(.a-title) { margin: .4em 0 0; font-size: 1.05rem; }
@media (max-width: 720px) {
  ${S} .p20-g3, ${S} .p20-g4 { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  ${S} .p20-g5 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  ${S} .p20-g2, ${S}.v101 .p20-g3, ${S}.v102 .p20-revs { grid-template-columns: minmax(0, 1fr); }
  ${S}.v103 .p20-stage, ${S}.v109 .p20-feat, ${S}.v110 .p20-row, ${S}.v111 .p20-news, ${S}.v114 .p20-big, ${S}.v115 .p20-short, ${S}.v120 .p20-board, ${S}.v121 .p20-snsv, ${S}.v124 .p20-numv, ${S}.v126 .p20-lib { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  ${S}.v103 .p20-stage { padding: 20px; }
  ${S}.v108 .p20-qband { flex-direction: column; padding: 36px 48px; }
  ${S}.v108 .p20-next { right: 8px; }
  ${S}.v115 .p20-short .vd { max-width: 260px; width: 100%; margin: 0 auto; }
  ${S}.v122 .p20-tiles, ${S}.v122 .p20-tiles.n1 { grid-template-columns: 1fr 1fr; }
  ${S}.v122 .p20-tiles .vd { grid-column: 1 / -1; }
  ${S}.v122 .p20-tiles.n1 .p20-tile { grid-column: 1 / -1; }
  ${S}.v123 .p20-cover { min-height: 300px; }
  ${S}.v126 .p20-lgrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  ${S}.v113 .p20-chan, ${S}.v118 .p20-tvbox { padding: 18px; }
  ${S} .p20-tlist li { grid-template-columns: 96px minmax(0, 1fr); }
  ${S}.v119 .p20-pills { border-radius: var(--radius); }
}`;

// ───────── 새로 만들지 않은 군집 ─────────
const same = (n, by) => ({ ...영(n), by: `영상#${by}` });
const skip = (n, why) => ({ ...영(n), by: `제외:${why}` });
const covered = [
  // T-115(more/j-media.js) 판단 그대로
  same(0, 1), same(1, 15), same(3, 7), same(4, 4), same(6, 3), same(7, 14), same(9, 13), same(10, 15), same(11, 4), same(23, 16),
  same(32, 16), // 왼쪽 글 목록 + 오른쪽 영상
  same(51, 1), // 큰 영상 한 편(아래 지도는 지도 블록 몫)
  same(56, 9), // 검은 바탕 두 칸
  skip(14, '다른 영역(팝업)'), skip(15, '다른 영역(갤러리)'), skip(16, '다른 영역(메인배너)'), skip(17, '다른 영역(메인배너)'),
  skip(18, '다른 영역(커리큘럼)'), skip(25, '다른 영역(학원소개)'), skip(26, '다른 영역(커리큘럼)'), skip(27, '다른 영역(팝업)'),
  skip(28, '다른 영역(팝업)'), skip(29, '다른 영역(팝업)'), skip(30, '팝업에 가림'), skip(33, '다른 영역(팝업)'),
  skip(36, '다른 영역(커리큘럼)'), skip(37, '빈 캡처'), skip(38, '다른 영역(팝업)'), skip(39, '다른 영역(강사소개)'),
  skip(46, '빈 캡처'), skip(52, '팝업에 가림'), skip(55, '다른 영역(메인배너)'),
];

export default {
  blocks: [],
  shapes: [{ type: '영상', variants: shapes, css }],
  covered,
};
