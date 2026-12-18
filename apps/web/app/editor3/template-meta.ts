// 템플릿 분류 칩: 디자인 메타(이름·설명·대표색)에 있는 값만 쓴다.
// 업종은 설명 글의 낱말로, 색 계열은 대표색의 색상(hue)·채도로 나눈다. 한 디자인이 여러 업종에 걸릴 수 있다.
import type { Design } from '../_area/designs.data';

export type TradeKey = 'kids' | 'exam' | 'english' | 'stem' | 'arts' | 'reading';
export type HueKey = 'blue' | 'red' | 'warm' | 'green' | 'purple' | 'mono';

export const TRADE_CHIPS: { key: TradeKey; label: string; words: RegExp }[] = [
  { key: 'kids', label: '초등·유아', words: /유아|초등|초·중등|보습|공부방|아이|어린/ },
  { key: 'exam', label: '중·고등·입시', words: /입시|고등|중·고등|중등|재수|합격|자습|수능/ },
  { key: 'english', label: '영어·어학', words: /영어|어학/ },
  { key: 'stem', label: '수학·과학', words: /수학|과학|코딩|로봇|컴퓨터|실험/ },
  { key: 'arts', label: '예체능', words: /음악|악기|예체능|미술|공예|공방|디자인|발레|무용|댄스|연기|보컬|공연|체육|태권도|운동|체험|사진|영상|실기/ },
  { key: 'reading', label: '독서·국어', words: /독서|논술|국어/ },
];

export const HUE_CHIPS: { key: HueKey; label: string }[] = [
  { key: 'blue', label: '파랑' },
  { key: 'red', label: '빨강·분홍' },
  { key: 'warm', label: '노랑·주황' },
  { key: 'green', label: '초록' },
  { key: 'purple', label: '보라' },
  { key: 'mono', label: '검정·회색' },
];

/** 대표색(#RRGGBB)의 색 계열. 채도가 낮으면 검정·회색. */
export function hueOf(hex: string): HueKey {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return 'mono';
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (max === 0 || d / max < 0.2) return 'mono';
  let h: number;
  if (max === r) h = 60 * (((g - b) / d) % 6);
  else if (max === g) h = 60 * ((b - r) / d + 2);
  else h = 60 * ((r - g) / d + 4);
  if (h < 0) h += 360;
  if (h < 20 || h >= 330) return 'red';
  if (h < 60) return 'warm';
  if (h < 190) return 'green';
  if (h < 250) return 'blue';
  return 'purple';
}

export type TemplateFilter = { trade: TradeKey | null; hue: HueKey | null; query: string };

/** 칩과 검색어로 디자인을 거른다. 검색은 이름·설명에서 대소문자 없이 본다. */
export function filterDesigns(list: Design[], f: TemplateFilter): Design[] {
  const q = f.query.trim().toLowerCase();
  return list.filter((d) => {
    if (f.hue && hueOf(d.color) !== f.hue) return false;
    if (f.trade) {
      const chip = TRADE_CHIPS.find((t) => t.key === f.trade);
      if (!chip || !chip.words.test(d.desc)) return false;
    }
    if (!q) return true;
    return d.name.toLowerCase().includes(q) || d.desc.toLowerCase().includes(q);
  });
}
