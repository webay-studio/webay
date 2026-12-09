// T-99: 소식·지점 카드(orange) 주황 글자 대비 4.5:1
import test from 'node:test';
import assert from 'node:assert/strict';
import orange from '../editor/designs/orange.js';
import { contrastRatio, resolveColors, styleCss } from '../src/style.js';

test('orange: 주황(보조색)이 흰·회색·미색 바탕 글자와 주황 위 흰 글자 모두 4.5:1 이상', () => {
  const s = orange.스타일;
  const orangeHex = s.보조색;
  // 흰 바탕·회색 교차 바탕·미색 영역 위 주황 글자
  for (const bg of ['#ffffff', '#f4f5f7', '#f7f3ea']) {
    assert.ok(contrastRatio(orangeHex, bg) >= 4.5, `주황 ${orangeHex} / ${bg}: ${contrastRatio(orangeHex, bg).toFixed(2)}`);
  }
  // 주황 채움 버튼·배지 위 흰 글자
  assert.ok(contrastRatio('#ffffff', orangeHex) >= 4.5);
  // 실제 CSS 변수: 제목 강조(--accent)와 작은 글자(--accent-text) 모두 주황 그대로 (차콜로 대신 칠하지 않음)
  const c = resolveColors(s);
  assert.equal(c.accent, orangeHex);
  assert.equal(c.accentText, orangeHex);
  const css = styleCss(s);
  assert.match(css, new RegExp(`--accent: ${orangeHex};`));
  assert.match(css, new RegExp(`--accent-text: ${orangeHex};`));
  // 여전히 '주황': 빨강이 가장 크고, 초록이 파랑보다 큼
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(orangeHex.slice(i, i + 2), 16));
  assert.ok(r > g && g > b && r >= 0xb0, `주황으로 보이는 색: ${orangeHex}`);
});
