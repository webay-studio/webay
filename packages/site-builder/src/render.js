import { REGISTRY } from './blocks/index.js';
import { BASE_CSS, styleCss, fontLinksHtml, BG_CYCLES, labelEn } from './style.js';
import { esc, interpolate, isBlank } from './util.js';
import { PARAM_CSS } from './blocks/variants.js';
import { TONE_CLASS, headClass, moreLink } from './blocks/common.js';
import { foldMenu, FOLD_CSS, FOLD_JS } from './fold.js';
import { applyPhotoPos, posTable } from './photo-pos.js';

const NO_LABEL = ['메인배너', '팝업'];
const pageFile = (page, index) => (index === 0 ? 'index.html' : `${page.id}.html`);

/** 기본값 + 직접 쓴 props → {학원.xxx} 치환 → (있으면) prepare 로 보정 */
export function resolveProps(def, rawProps, academy) {
  const defaults = Object.fromEntries(Object.entries(def.inputs).filter(([, d]) => 'default' in d).map(([k, d]) => [k, d.default]));
  const props = interpolate({ ...defaults, ...(rawProps ?? {}) }, { 학원: academy });
  return def.prepare ? def.prepare(props, academy) : props;
}

// 상단메뉴의 같은 쪽 링크(#map·#about·#curriculum)가 가리킬 수 있게, 이 종류 섹션은 기본으로 이 id 를 단다.
const SECTION_ANCHOR = { 지도: 'map', 학원소개: 'about', 커리큘럼: 'curriculum' };

/** 블록 하나를 그린다: 기본값 + 직접 쓴 props → {학원.xxx} 치환 → 변형 HTML */
export function renderBlock(type, variantId, rawProps, env) {
  const def = REGISTRY.get(type);
  const props = resolveProps(def, rawProps, env.academy);
  const variant = def.variants.find((v) => v.id === variantId) ?? def.variants[0];
  const ctx = {
    props, academy: env.academy, pages: env.pages, page: env.page,
    atom: (t, v, p) => renderBlock(t, v, p, { ...env, inner: true }),
    wrap: (inner, extra = '', attr = '', id = (def.kind === 'section' ? SECTION_ANCHOR[def.type] ?? '' : '')) =>
      `<section${id ? ` id="${id}"` : ''} class="sec sec-${def.slug} v${variant.id}${env.alt ? ' alt' : ''}${env.secClass ? ' ' + env.secClass : ''}${extra ? ' ' + extra : ''}"${mergeStyle(attr, env.secStyle)}><div class="sec-inner">${inner}${def.kind === 'section' ? moreLink(props.더보기) : ''}</div></section>`,
  };
  const wrapped = def.kind === 'atom' && !env.inner;
  const html = variant.html(ctx);
  // 상단메뉴는 모든 모양에 휴대폰 접기(☰)를 한 번에 입힌다 (fold.js)
  const out = def.type === '상단메뉴' ? foldMenu(html, `${env.page?.id ?? 'page'}-${variant.id}`) : html;
  return wrapped ? ctx.wrap(out) : out;
}

/** 섹션 속성에 style 을 더한다. 블록이 이미 style="…" 을 주면 그 안에 합친다(속성이 두 번 생기지 않게). */
function mergeStyle(attr, style) {
  if (!style) return attr;
  return attr.includes(' style="') ? attr.replace(' style="', ` style="${style};`) : ` style="${style}"${attr}`;
}

/** 사이트 전체를 파일 목록 { 파일이름: 내용 } 으로 만든다. */
export function renderSite(site, academy, opts = {}) {
  const warnings = [];
  const pages = site.페이지.map((p, i) => ({ id: p.id, 제목: p.제목, file: pageFile(p, i) }));
  const usedTypes = new Set();
  const files = {};
  const styleObj = site.스타일 ?? {};
  const photoPos = posTable(site.사진위치); // 사진 보이는 위치 (칸이 없으면 아무것도 안 바뀜)

  site.페이지.forEach((page, pi) => {
    const menu = pages.map((pg) => ({ 글자: pg.제목, 링크: pg.file, 현재: pg.id === page.id }));
    let alt = false;
    let order = 0; // 상단메뉴·푸터를 뺀 영역 순번 (바탕 교차에 쓴다)
    let labelNo = 0; // 영역 라벨 번호 (메인배너·팝업은 라벨을 달지 않는다)
    const cycle = BG_CYCLES[styleObj.바탕교차] ?? [];
    const darkTypes = Array.isArray(styleObj.다크영역) ? styleObj.다크영역 : [];
    const parts = [];
    page.섹션.forEach((sec, si) => {
      const where = `${page.제목}(${page.id}) 섹션[${si + 1}] ${sec.type}`;
      const def0 = REGISTRY.get(sec.type);
      if ((sec.show ?? def0.defaultShow ?? true) === false) return;
      const def = REGISTRY.get(sec.type);
      // 디자인값(디자인 영역순서가 정한 값) 위에 사용자 props 를 덮는다 — 사용자가 고친 값이 이긴다
      const props = { ...(sec.디자인값 ?? {}), ...(sec.props ?? {}) };
      if (sec.type === '상단메뉴' && isBlank(props.메뉴)) props.메뉴 = menu;
      const counted = !def.bare;
      const cls = [];
      // 바탕 규칙 하나: 섹션 props.바탕 > 스타일 다크영역 > 스타일 바탕교차·섹션배경번갈아. 바탕을 고른 영역도 교차 순번은 센다.
      const tone = def.kind === 'section' ? TONE_CLASS[props.바탕] : undefined;
      if (tone) cls.push(tone);
      else if (darkTypes.includes(sec.type)) cls.push('dark');
      else if (counted && cycle.length > 1) { const k = order % cycle.length; if (k > 0) cls.push(`bg${k + 1}`); }
      const hc = def.kind === 'section' ? headClass(props) : '';
      if (hc) cls.push(hc);
      const labeled = counted && styleObj.영역라벨 && !NO_LABEL.includes(sec.type);
      const label = labeled ? `${String(labelNo + 1).padStart(2, '0')} / ${labelEn(sec.type, def.slug)}` : '';
      const env = { academy, pages, page, alt: alt && !tone, inner: false, secClass: cls.join(' '), secStyle: label ? `--sec-label:'${label}'` : '' };
      const probe = resolveProps(def, props, academy);
      if (def.emptyWhen?.(probe, sec.variant ?? 1, academy)) {
        if (opts.mark) parts.push(`<div data-sec="${si}" data-hole="1" style="display:contents"><section class="sec ed-hole" style="padding:36px 20px;text-align:center;color:#888;background:#f4f4f6;border:2px dashed #c8c8d0;margin:8px"><b>${esc(sec.type)}</b><br>아직 비어 있어요. 눌러서 내용을 채워 보세요.</section></div>`);
        warnings.push(`${where}: ${def.emptyReason}. 내보낼 때 이 섹션은 빠집니다.`); return;
      }
      const warn = def.warn?.(probe);
      if (warn) warnings.push(`${where}: ${warn}`);
      usedTypes.add(sec.type);
      const html = applyPhotoPos(renderBlock(sec.type, sec.variant ?? 1, props, env), photoPos);
      parts.push(opts.mark ? `<div data-sec="${si}" style="display:contents">${html}</div>` : html);
      if (def.kind === 'section' && !def.bare && styleObj.섹션배경번갈아) alt = !alt;
      if (counted) order += 1;
      if (labeled) labelNo += 1;
    });
    // atom 들이 쓰는 CSS도 섹션 안에서 쓰이므로, 쓴 섹션이 있으면 원자 CSS 전체를 포함한다(작아서 단순하게).
    const title = `${page.제목} · ${academy.이름}`;
    files[pages[pi].file] = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${fontLinksHtml(styleObj)}
<link rel="stylesheet" href="style.css">
</head>
<body${styleObj.섹션배경번갈아 ? ' class="alt-bg"' : ''}>
${parts.join('\n')}
${parts.some((x) => x.includes('fold-btn')) ? `<script>${FOLD_JS}</script>\n` : ''}</body>
</html>
`;
  });

  const blockCss = [...REGISTRY.values()].filter((d) => d.kind === 'atom' || usedTypes.has(d.type)).map((d) => `/* ${d.type} */\n${d.css}`).join('\n');
  files['style.css'] = `${styleCss(styleObj)}\n${BASE_CSS}\n${PARAM_CSS}\n${blockCss}\n${FOLD_CSS}\n`;
  return { files, warnings };
}
