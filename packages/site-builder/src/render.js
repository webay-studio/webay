import { REGISTRY } from './blocks/index.js';
import { BASE_CSS, styleCss, fontLinksHtml } from './style.js';
import { esc, interpolate, isBlank } from './util.js';
import { PARAM_CSS } from './blocks/variants.js';

const pageFile = (page, index) => (index === 0 ? 'index.html' : `${page.id}.html`);

/** 기본값 + 직접 쓴 props → {학원.xxx} 치환 → (있으면) prepare 로 보정 */
export function resolveProps(def, rawProps, academy) {
  const defaults = Object.fromEntries(Object.entries(def.inputs).filter(([, d]) => 'default' in d).map(([k, d]) => [k, d.default]));
  const props = interpolate({ ...defaults, ...(rawProps ?? {}) }, { 학원: academy });
  return def.prepare ? def.prepare(props, academy) : props;
}

/** 블록 하나를 그린다: 기본값 + 직접 쓴 props → {학원.xxx} 치환 → 변형 HTML */
export function renderBlock(type, variantId, rawProps, env) {
  const def = REGISTRY.get(type);
  const props = resolveProps(def, rawProps, env.academy);
  const variant = def.variants.find((v) => v.id === variantId) ?? def.variants[0];
  const ctx = {
    props, academy: env.academy, pages: env.pages, page: env.page,
    atom: (t, v, p) => renderBlock(t, v, p, { ...env, inner: true }),
    wrap: (inner, extra = '', attr = '', id = '') =>
      `<section${id ? ` id="${id}"` : ''} class="sec sec-${def.slug} v${variant.id}${env.alt ? ' alt' : ''}${extra ? ' ' + extra : ''}"${attr}><div class="sec-inner">${inner}</div></section>`,
  };
  const wrapped = def.kind === 'atom' && !env.inner;
  const html = variant.html(ctx);
  return wrapped ? ctx.wrap(html) : html;
}

/** 사이트 전체를 파일 목록 { 파일이름: 내용 } 으로 만든다. */
export function renderSite(site, academy, opts = {}) {
  const warnings = [];
  const pages = site.페이지.map((p, i) => ({ id: p.id, 제목: p.제목, file: pageFile(p, i) }));
  const usedTypes = new Set();
  const files = {};
  const styleObj = site.스타일 ?? {};

  site.페이지.forEach((page, pi) => {
    const menu = pages.map((pg) => ({ 글자: pg.제목, 링크: pg.file, 현재: pg.id === page.id }));
    let alt = false;
    const parts = [];
    page.섹션.forEach((sec, si) => {
      const where = `${page.제목}(${page.id}) 섹션[${si + 1}] ${sec.type}`;
      const def0 = REGISTRY.get(sec.type);
      if ((sec.show ?? def0.defaultShow ?? true) === false) return;
      const def = REGISTRY.get(sec.type);
      const props = { ...(sec.props ?? {}) };
      if (sec.type === '상단메뉴' && isBlank(props.메뉴)) props.메뉴 = menu;
      const env = { academy, pages, page, alt, inner: false };
      const probe = resolveProps(def, props, academy);
      if (def.emptyWhen?.(probe, sec.variant ?? 1, academy)) {
        if (opts.mark) parts.push(`<div data-sec="${si}" data-hole="1" style="display:contents"><section class="sec ed-hole" style="padding:36px 20px;text-align:center;color:#888;background:#f4f4f6;border:2px dashed #c8c8d0;margin:8px"><b>${esc(sec.type)}</b><br>아직 비어 있어요. 눌러서 내용을 채워 보세요.</section></div>`);
        warnings.push(`${where}: ${def.emptyReason}. 내보낼 때 이 섹션은 빠집니다.`); return;
      }
      const warn = def.warn?.(probe);
      if (warn) warnings.push(`${where}: ${warn}`);
      usedTypes.add(sec.type);
      const html = renderBlock(sec.type, sec.variant ?? 1, props, env);
      parts.push(opts.mark ? `<div data-sec="${si}" style="display:contents">${html}</div>` : html);
      if (def.kind === 'section' && !def.bare && styleObj.섹션배경번갈아) alt = !alt;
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
</body>
</html>
`;
  });

  const blockCss = [...REGISTRY.values()].filter((d) => d.kind === 'atom' || usedTypes.has(d.type)).map((d) => `/* ${d.type} */\n${d.css}`).join('\n');
  files['style.css'] = `${styleCss(styleObj)}\n${BASE_CSS}\n${PARAM_CSS}\n${blockCss}\n`;
  return { files, warnings };
}
