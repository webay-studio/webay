// 목록 그림 · 부품 · 부품 미리보기가 같은 '디자인별 예시 홈'에서 나왔는지 (T-358).
// 어긋나면 템플릿을 눌렀을 때 목록 그림과 다른 사진·문구가 들어간다.
// 실패하면: 부품·미리보기·목록 그림을 함께 다시 만든다 (make-parts · make-previews · shot-designs --mode thumb → build-library).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { designHome, registeredDesigns } from '../parts/design-home.mjs';

const BUILDER = fileURLToPath(new URL('../../../apps/web/public/builder/', import.meta.url));
const read = (rel) => JSON.parse(readFileSync(join(BUILDER, rel), 'utf8'));

const AGAIN = '부품·미리보기·목록 그림을 함께 다시 만들어 주세요';
const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
/** 글 비교: 띄어쓰기·줄바꿈·대소문자 무시 */
const squash = (s) => s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, k) => ENTITY[k]).replace(/\s+/g, '').toLowerCase();
const nodes = (n, out = []) => {
  out.push(n);
  (n.kids ?? []).forEach((k) => nodes(k, out));
  return out;
};

const designs = registeredDesigns();
const previewHashes = read('previews/_hashes.json');
const thumbHashes = read('designs/_hashes.json');

test('59개 디자인: 부품·미리보기·목록 그림이 같은 예시로 만들어졌다', () => {
  assert.equal(designs.length, 59);
  const stale = [];
  for (const d of designs) {
    const { inputHash, sample } = designHome(d);
    const part = read(`parts/${d.id}.json`);
    if (part.inputHash !== inputHash) stale.push(`${d.id}: 부품`);
    if (previewHashes[d.id] !== inputHash) stale.push(`${d.id}: 부품 미리보기`);
    if (thumbHashes[d.id] !== inputHash) stale.push(`${d.id}: 목록 그림`);
    assert.deepEqual(part.sample, sample, `${d.id}: 부품의 예시 값이 예시와 달라요. ${AGAIN}`);
    if (!existsSync(join(BUILDER, `designs/${d.id}.webp`))) stale.push(`${d.id}: 목록 그림 파일 없음`);
    for (const s of part.sections) if (!existsSync(join(BUILDER, `previews/${d.id}/${s.si}.webp`))) stale.push(`${d.id}: ${s.si}번 미리보기 파일 없음`);
  }
  assert.deepEqual(stale, [], AGAIN);
});

test('59개 디자인: 부품 첫 화면의 글·사진이 예시 홈과 같다', () => {
  const wrong = [];
  for (const d of designs) {
    const home = designHome(d, { mark: true });
    const part = read(`parts/${d.id}.json`);
    const page = home.site.페이지[0];
    const body = home.html.slice(home.html.indexOf('<body')).replace(/<script\b[\s\S]*?<\/script>/g, ' ');
    const rendered = squash(body.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, ''));

    // 섹션 구성과 순서가 예시 홈에 그려지는 것과 같다 (그릴 것이 없는 섹션은 그림에도 부품에도 없다)
    const want = [...body.matchAll(/data-sec="(\d+)"/g)].map((m) => page.섹션[Number(m[1])].type);
    const got = part.sections.map((s) => s.type);
    if (JSON.stringify(want) !== JSON.stringify(got)) wrong.push(`${d.id}: 섹션 ${got.join(',')} ≠ ${want.join(',')}`);

    const all = part.sections.flatMap((s) => nodes(s.root));
    // 부품의 모든 글이 예시 홈에 있다 (다른 예시의 글이 섞이지 않았다)
    for (const n of all) if (n.k === 'text' && !rendered.includes(squash(n.text))) wrong.push(`${d.id}: 예시 홈에 없는 글 '${n.text.slice(0, 30)}'`);
    // 예시에 적은 첫 화면의 제목·본문·버튼 글과 메뉴가 부품에 있다
    const texts = squash(all.filter((n) => n.k === 'text').map((n) => n.text).join(''));
    const hero = page.섹션.find((s) => s.type === '메인배너')?.props ?? {};
    for (const key of ['제목', '본문', '버튼글자']) {
      const v = typeof hero[key] === 'string' ? hero[key].replace(/\{\{|\}\}|\*\*/g, '') : '';
      // 첫 화면 모양에 따라 그려지지 않는 값(배너 없는 디자인의 제목 등)은 그림에도 없다
      if (v && !v.includes('{') && rendered.includes(squash(v)) && !texts.includes(squash(v))) wrong.push(`${d.id}: 첫 화면 ${key} 빠짐 '${v.slice(0, 30)}'`);
    }
    for (const p of home.site.페이지) if (!texts.includes(squash(p.제목))) wrong.push(`${d.id}: 메뉴 '${p.제목}' 빠짐`);
    // 사진: 디자인별 자리의 예시 사진이고, 내용이 예시 파일과 같다
    const used = new Set(all.filter((n) => n.k === 'image' && !n.src.startsWith('images/icon-')).map((n) => n.src));
    for (const src of used) {
      const name = src.split('/').pop();
      if (src !== `images/${d.id}/${name}` || !home.example.images.includes(name)) wrong.push(`${d.id}: 예시 것이 아닌 사진 ${src}`);
      else if (!readFileSync(join(BUILDER, 'parts', src)).equals(readFileSync(join(home.example.dir, 'images', name)))) wrong.push(`${d.id}: 사진 내용이 달라요 ${src}`);
    }
    if (typeof hero.사진 === 'string' && home.photos.includes(hero.사진) && !used.has(`images/${d.id}/${hero.사진.slice('images/'.length)}`)) wrong.push(`${d.id}: 첫 화면 사진 빠짐 ${hero.사진}`);
    // 다른 쪽 파일로 가는 링크는 한 쪽짜리 화면에서 깨진다
    for (const n of all) {
      for (const href of [n.href, ...(n.links ?? []).map((l) => l.href)]) if (/^[a-z0-9-]+\.html/.test(href ?? '')) wrong.push(`${d.id}: 깨진 링크 ${href}`);
    }
  }
  assert.deepEqual(wrong, [], AGAIN);
});

test('59개 디자인: 여러 줄 제목은 줄바꿈을 그대로 갖고, 덮개는 사진 위·글 아래에 있다', () => {
  const wrong = [];
  for (const d of designs) {
    for (const s of read(`parts/${d.id}.json`).sections) {
      for (const n of nodes(s.root)) {
        // 줄바꿈이 없으면 편집기가 한 줄로 펴거나 낱말 중간에서 꺾는다 → 목록 그림과 달라진다
        if (n.k === 'text' && n.font.size >= 40 && n.h >= n.font.lh * 1.8 && !n.text.includes('\n')) wrong.push(`${d.id}: 줄바꿈 없는 큰 제목 '${n.text.slice(0, 30)}'`);
        const kids = n.kids ?? [];
        kids.forEach((k, i) => {
          if (k.name !== '덮개') return;
          if (!k.locked) wrong.push(`${d.id}: 덮개가 잠겨 있지 않아요`);
          if (!kids.slice(0, i).some((b) => nodes(b).some((x) => x.k === 'image'))) wrong.push(`${d.id}: 덮개 아래에 사진이 없어요`);
          if (kids.slice(0, i).some((b) => nodes(b).some((x) => x.k === 'text'))) wrong.push(`${d.id}: 덮개가 글을 가려요`);
        });
      }
    }
  }
  assert.deepEqual(wrong, [], AGAIN);
});
