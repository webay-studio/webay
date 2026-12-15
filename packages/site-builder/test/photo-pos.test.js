// 사진 보이는 위치 (사이트.json › 사진위치). 칸이 없으면 출력이 예전과 같아야 하고, 칸이 있으면 img·인라인 배경에 위치가 들어가야 한다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { applyPhotoPos, normalizePos, posTable } from '../src/photo-pos.js';
import { renderSite } from '../src/render.js';
import { validateSite } from '../src/validate.js';

const SAMPLE = fileURLToPath(new URL('../samples/예시학원/', import.meta.url));
const site = JSON.parse(readFileSync(SAMPLE + '사이트.json', 'utf8'));
const academy = JSON.parse(readFileSync(SAMPLE + '학원.json', 'utf8'));

/** 렌더 결과에서 사진 경로(src="…")를 하나 찾는다 */
function firstPhoto(html) {
  for (const m of html.matchAll(/<img\b[^>]*\ssrc="([^"]+)"/g)) if (!m[1].startsWith('data:') && m[1] !== '#') return m[1];
  return null;
}

test('칸이 없거나 비어 있으면 출력이 예전과 완전히 같다', () => {
  const plain = renderSite(site, academy).files;
  assert.deepEqual(renderSite({ ...site, 사진위치: {} }, academy).files, plain);
  assert.deepEqual(renderSite({ ...site, 사진위치: { '/없는사진.jpg': '10% 10%' } }, academy).files, plain);
  assert.equal(applyPhotoPos('<img src="a.jpg">', null), '<img src="a.jpg">');
});

test('칸이 있으면 그 사진의 img 에 object-position 이 들어간다 (다른 사진은 그대로)', () => {
  const plain = renderSite(site, academy).files['index.html'];
  const src = firstPhoto(plain);
  assert.ok(src, '예시 사이트에 사진 경로가 있어야 한다');
  const out = renderSite({ ...site, 사진위치: { [src]: '30% 70%' } }, academy).files['index.html'];
  assert.ok(out.includes(`object-position:30% 70%`), '위치가 들어가야 한다');
  assert.notEqual(out, plain);
  // 위치를 넣은 자리 말고는 바뀌지 않는다
  assert.equal(out.replaceAll(' style="object-position:30% 70%"', '').replaceAll(';object-position:30% 70%', ''), plain.replaceAll(' style="object-position:30% 70%"', ''));
});

test('배경 사진(인라인 background-image)에는 background-position 이 들어간다', () => {
  const html = `<section style="background-image:url('/images/a.jpg')"></section><section style="background-image:url('/images/b.jpg')"></section>`;
  const out = applyPhotoPos(html, posTable({ '/images/a.jpg': '0% 100%' }));
  assert.match(out, /url\('\/images\/a\.jpg'\);background-position:0% 100%/);
  assert.doesNotMatch(out, /b\.jpg'\);background-position/);
});

test('이상한 값은 무시한다 (숫자 % 두 개만 받는다)', () => {
  assert.equal(normalizePos('10% 20%'), '10% 20%');
  assert.equal(normalizePos('150% 20%'), '100% 20%', '범위 밖은 0~100 으로 자른다');
  for (const bad of ['10px 20px', '50%; color:red', '"><script>', 'url(x) 1% 1%', '50%', 12, null, '']) {
    assert.equal(normalizePos(bad), null, JSON.stringify(bad));
  }
  const html = '<img src="/a.jpg">';
  assert.equal(applyPhotoPos(html, posTable({ '/a.jpg': '50%; color:red' })), html);
  assert.equal(applyPhotoPos(html, posTable({ '/a.jpg': '"><script>' })), html);
});

test('사이트.json 검사: 사진위치는 객체만 받는다', () => {
  const base = { 페이지: site.페이지 };
  assert.deepEqual(validateSite({ ...base, 사진위치: { '/a.jpg': '10% 90%' } }, academy), []);
  assert.equal(validateSite({ ...base, 사진위치: ['10% 90%'] }, academy).length, 1);
});
