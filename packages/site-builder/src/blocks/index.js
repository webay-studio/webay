import { ATOMS } from './atoms.js';
import { SECTIONS } from './sections.js';
import { TRUST } from './trust.js';
import { INFO } from './info.js';
import { EXTRA } from './extra.js';
import { buildRegistry } from './extend.js';
// TOP 10 작업 묶음 (docs/plans/top10-designs-spec.md 3장 W1~W9). 작업자는 자기 파일만 고친다. 파일을 새로 만들면 여기에 한 줄 더한다.
import w1 from './top10/w1-menu-hero-a.js';
import w2 from './top10/w2-hero-b.js';
import w3 from './top10/w3-features.js';
import w4 from './top10/w4-bands.js';
import w5 from './top10/w5-guide.js';
import w6 from './top10/w6-inquiry.js';
import w7 from './top10/w7-course.js';
import w8 from './top10/w8-trust.js';
import w9 from './top10/w9-footer.js';
// T-104 모양 늘리기 묶음 (src/blocks/more). 영역별 작업자가 자기 파일만 고친다.
import ma from './more/a-menu.js';
import mb1 from './more/b1-hero.js';
import mb2 from './more/b2-hero.js';
import mc from './more/c-bands.js';
import md from './more/d-people.js';
import me from './more/e-course.js';
import mf from './more/f-trust.js';
import mg from './more/g-news.js';
import mh from './more/h-features.js';
import mi from './more/i-contact.js';
import mj from './more/j-media.js';
// T-104 2단계 묶음 (src/blocks/more2): 한 학원에서만 나온 모양까지. 작업자가 자기 파일만 고친다.
import np01 from './more2/p01-hero.js';
import np02 from './more2/p02-hero.js';
import np03 from './more2/p03-hero-band.js';
import np04 from './more2/p04-menu.js';
import np05 from './more2/p05-menu.js';
import np06 from './more2/p06-footer.js';
import np07 from './more2/p07-result.js';
import np08 from './more2/p08-result.js';
import np09 from './more2/p09-teacher.js';
import np10 from './more2/p10-teacher.js';
import np11 from './more2/p11-course.js';
import np12 from './more2/p12-course.js';
import np13 from './more2/p13-news.js';
import np14 from './more2/p14-about-bands.js';
import np15 from './more2/p15-forms.js';
import np16 from './more2/p16-contact.js';
import np17 from './more2/p17-review.js';
import np18 from './more2/p18-tables.js';
import np19 from './more2/p19-features.js';
import np20 from './more2/p20-video.js';
import np21 from './more2/p21-gallery-map.js';
import np22 from './more2/p22-hero3.js';
import np23 from './more2/p23-news2.js';
import np24 from './more2/p24-features2.js';
import np25 from './more2/p25-contact2.js';
import np26 from './more2/p26-menu-footer-result.js';
import np27 from './more2/p27-course-teacher-gallery.js';
import np29 from './more2/p29-new1500.js';
import np28 from './more2/p28-video-tables.js';

/** [이름, 묶음] 목록. 이름은 에러 글에 나온다. */
export const PACKS = Object.entries({ w1, w2, w3, w4, w5, w6, w7, w8, w9 }).map(([k, p]) => [`top10/${k}`, p]);
/** T-104 모양 늘리기 묶음 목록 */
export const MORE_PACKS = Object.entries({ ma, mb1, mb2, mc, md, me, mf, mg, mh, mi, mj }).map(([k, p]) => [`more/${k}`, p]);
/** T-104 2단계 묶음 목록 */
export const MORE2_PACKS = Object.entries({ np01, np02, np03, np04, np05, np06, np07, np08, np09, np10, np11, np12, np13, np14, np15, np16, np17, np18, np19, np20, np21, np22, np23, np24, np25, np26, np27, np28, np29 }).map(([k, p]) => [`more2/${k}`, p]);
/** 새 블록을 더하는 모든 묶음 (top10 + more + more2) */
export const ALL_PACKS = [...PACKS, ...MORE_PACKS, ...MORE2_PACKS];

// 새 블록을 추가하려면: 블록 정의 한 개를 만들고 top10/ 묶음 파일(또는 아래 목록)에 넣으면 끝.
export const REGISTRY = buildRegistry([...ATOMS, ...SECTIONS, ...TRUST, ...INFO, ...EXTRA], ALL_PACKS);
export const blockTypes = (kind) => [...REGISTRY.values()].filter((b) => !kind || b.kind === kind).map((b) => b.type);
