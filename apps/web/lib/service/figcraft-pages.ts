// 새 편집 화면은 첫 화면 한 장만 내보낸다. 예전에 공개해 둔 하위 페이지(<id>.html)는 남겨 두므로,
// 새 첫 화면에서 그 페이지로 갈 수 있게 (1) 안 이어지는 #링크를 잇고 (2) 페이지 끝에 링크 묶음을 넣는다.
// 모두 글자만 다루는 순수 함수다 (스크립트 없음).

export interface SubPage {
  /** 파일 이름 (예: teachers.html) */
  file: string;
  /** 화면에 보일 페이지 이름 */
  title: string;
}

/** 다른 담당(상담 신청)이 쓰는 링크는 건드리지 않는다. */
const KEEP = new Set(['', 'consult', 'top']);

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const unescapeHtml = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (all, e: string) => {
    if (e[0] !== '#') return NAMED[e.toLowerCase()];
    const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
    return n <= 0x10ffff ? String.fromCodePoint(n) : all;
  });

/** 이름 비교용: 띄어쓰기·대소문자를 무시한다. */
const norm = (s: string) => s.replace(/\s+/g, '').toLowerCase().normalize('NFC');

function anchorName(raw: string): string {
  const s = unescapeHtml(raw);
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/** 공개해 둔 파일 목록에서 하위 페이지 파일만 고른다 (맨 위의 *.html 중 index.html 제외). */
export const subPageFiles = (files: Iterable<string>): string[] =>
  [...files].filter((f) => /^[^/]+\.html$/i.test(f) && f !== 'index.html').sort();

/** 예전 방식 페이지의 <title>("페이지 이름 · 학원 이름")에서 페이지 이름. 없으면 null. */
export function titleOfPage(html: string): string | null {
  const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  if (!m) return null;
  const full = unescapeHtml(m[1]).trim();
  const cut = full.lastIndexOf(' · ');
  return (cut > 0 ? full.slice(0, cut) : full).trim() || null;
}

const NAV_CSS =
  '.wb-pages{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:0;padding:24px 16px;' +
  'border-top:1px solid #e5e7eb;background:#fff;color:#374151;font:14px/1.4 Pretendard,system-ui,sans-serif}' +
  '.wb-pages a{display:block;max-width:100%;padding:9px 16px;border:1px solid #d1d5db;border-radius:999px;' +
  'color:inherit;text-decoration:none;overflow-wrap:anywhere}' +
  '.wb-pages a:hover{background:#f3f4f6}';

/** 같은 쪽에 가리킬 곳이 없는 #링크를 같은 이름의 하위 페이지로 바꾸고, 끝에 하위 페이지 링크 묶음을 넣는다. */
export function linkSubPages(html: string, pages: readonly SubPage[]): string {
  if (!pages.length) return html;

  const ids = new Set<string>();
  for (const m of html.matchAll(/<[a-z][^<>]*?\s(?:id|name)\s*=\s*(["'])(.*?)\1/gi)) ids.add(anchorName(m[2]));

  const byName = new Map<string, string>();
  for (const p of pages) byName.set(norm(p.title), p.file);
  // 파일 이름이 페이지 이름보다 앞선다
  for (const p of pages) byName.set(norm(p.file.replace(/\.html$/i, '')), p.file);

  const linked = html.replace(/<a\b[^>]*>/gi, (tag) =>
    tag.replace(/(\shref\s*=\s*)(["'])#(.*?)\2/i, (all, head: string, q: string, raw: string) => {
      const name = anchorName(raw);
      const file = byName.get(norm(name));
      if (!file || ids.has(name) || KEEP.has(name.toLowerCase())) return all;
      return `${head}${q}${esc(encodeURI(file))}${q}`;
    }),
  );

  const links = pages.map((p) => `<a href="${esc(encodeURI(p.file))}">${esc(p.title)}</a>`).join('');
  const nav = `<style>${NAV_CSS}</style><nav class="wb-pages" aria-label="다른 페이지">${links}</nav>\n`;
  const end = linked.toLowerCase().lastIndexOf('</body>');
  return end < 0 ? linked + nav : linked.slice(0, end) + nav + linked.slice(end);
}
