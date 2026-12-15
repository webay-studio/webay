// 꾸민 글(굵게·기울임·링크) 도우미. 저장 형식: 꾸밈이 없으면 예전처럼 평문, 꾸밈이 있으면 허용 태그만 남긴 HTML.
// 허용: <b> <i> <a href> <br>. 그 밖의 태그·속성은 태그만 지우고 글은 살린다. href는 http(s)·tel·mailto만.
// 이 파일은 편집 화면(editor/public/rich.js)과 같은 내용이어야 한다. 바꾸면 두 곳 다 바꾼다.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const ENTITY = /^&(#\d+|#x[0-9a-fA-F]+|[a-zA-Z]+);/;
const SAFE_HREF = /^(https?:\/\/|tel:|mailto:)[^\s"'<>]+$/i;

/** 글 한 덩어리를 HTML 글자로 (따옴표까지 모두) */
export const encText = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
/** 속성 값용: 따옴표·꺾쇠 안전, 이미 든 & 엔티티는 살린다 */
const encAttr = (s) => String(s).replace(/&(?!(#\d+|#x[0-9a-fA-F]+|[a-zA-Z]+);)/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const safeHref = (u) => (SAFE_HREF.test(String(u ?? '').trim()) ? String(u).trim() : '');

const TAG = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s[^<>]*?)?)\s*(\/?)>/y;
const HREF = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+))/i;

/** 저장된 글(HTML 일 수도, 예전 평문일 수도 있음)을 안전한 HTML 로 */
export function sanitizeRich(s) {
  const src = String(s ?? '');
  let out = '', i = 0;
  const aStack = []; // 열린 <a> 가 실제로 붙었는지 (안 붙은 것의 닫는 태그도 지우려고)
  while (i < src.length) {
    const c = src[i];
    if (c === '<') {
      TAG.lastIndex = i;
      const m = TAG.exec(src);
      if (!m) { out += '&lt;'; i++; continue; }
      i = TAG.lastIndex;
      const close = m[1] === '/', name = m[2].toLowerCase(), attrs = m[3] || '';
      if (name === 'b' || name === 'strong') out += close ? '</b>' : '<b>';
      else if (name === 'i' || name === 'em') out += close ? '</i>' : '<i>';
      else if (name === 'br') out += '<br>';
      else if (name === 'a') {
        if (close) { if (aStack.pop()) out += '</a>'; }
        else {
          const h = HREF.exec(attrs), url = h ? safeHref(h[1] ?? h[2] ?? h[3]) : '';
          const inside = aStack.includes(true);
          if (url && !inside) { out += `<a href="${encAttr(url)}">`; aStack.push(true); }
          else aStack.push(false);
        }
      }
      // 그 밖의 태그(span·div·script…)는 태그만 버린다. 안의 글은 그대로 남는다.
      continue;
    }
    if (c === '&') {
      const e = ENTITY.exec(src.slice(i, i + 12));
      if (e) { out += e[0]; i += e[0].length; continue; }
      out += '&amp;'; i++; continue;
    }
    out += ESC[c] ?? c; i++;
  }
  return out;
}

/** 꾸밈 태그가 하나라도 있는가 (있으면 HTML 로 저장) */
export const hasRichTags = (s) => /<(b|i|a)[\s>\/]/i.test(String(s ?? ''));

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ' };
/** 화면에 보이는 글자만 (태그를 떼고 엔티티를 풀어서). 평문은 그대로 둔다 */
export function plainOf(s) {
  const v = String(s ?? '');
  if (!v.includes('<')) return v;
  return v.replace(/<br\s*\/?>/gi, '\n').replace(/<[^<>]*>/g, '')
    .replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (m, g) => {
      if (g[0] === '#') return String.fromCodePoint(g[1] === 'x' || g[1] === 'X' ? parseInt(g.slice(2), 16) : Number(g.slice(1)));
      return NAMED[g] ?? m;
    });
}
