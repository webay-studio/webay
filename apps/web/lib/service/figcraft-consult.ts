// 새 편집 화면으로 공개한 홈페이지에 상담 신청 길을 넣는다 (스크립트 없이). 접수는 기존 /api/consult/<slug>.
// finishUpload 가 prepareHtml 다음에 부른다.
//  1) 덮는 상담 창(id="consult", :target 으로 열고 닫기)을 </body> 앞에 넣는다. 페이지 모양은 안 바뀐다.
//  2) 갈 곳 없는 상담·체험·설명회 '신청' 링크, 그려 놓기만 한 신청 단추·상담 폼의 칸을 그 창으로 잇는다.
//  3) 1440·휴대폰 어느 한쪽에서 창으로 갈 길이 없으면 화면 아래에 '상담 신청' 단추를 띄운다.
// 내보낸 HTML(figcraft file.exportSiteHtml)은 div·a·p·img·details 와 <style> 클래스 규칙뿐이라 작은 태그 훑기로 충분하다.

// ───────── HTML 훑기 ─────────

export interface El {
  tag: string;
  attrs: Record<string, string>;
  classes: string[];
  /** '<' 의 자리, 여는 태그 바로 뒤 */
  start: number;
  openEnd: number;
  parent: El | null;
  kids: El[];
  /** 글(자식 요소 글 포함, 순서대로) */
  parts: Array<string | El>;
}

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const TOKEN = /<!--[\s\S]*?-->|<(style|script|textarea|title)\b(?:"[^"]*"|'[^']*'|[^'">])*>[\s\S]*?<\/\1\s*>|<!?\/?[a-zA-Z][^\s/>]*(?:"[^"]*"|'[^']*'|[^'">])*>/g;
const ATTR = /([^\s=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;

/** 문서의 요소 목록 (문서 순서). <style>·<script> 안은 보지 않는다. */
export function scan(html: string): El[] {
  const els: El[] = [];
  const stack: El[] = [];
  let last = 0;
  const text = (to: number) => {
    const t = html.slice(last, to);
    if (t && stack.length) stack[stack.length - 1].parts.push(t);
  };
  for (const m of html.matchAll(TOKEN)) {
    const raw = m[0];
    text(m.index);
    last = m.index + raw.length;
    if (m[1] || raw.startsWith('<!')) continue;
    const name = /^<\/?([^\s/>]+)/.exec(raw)![1].toLowerCase();
    if (raw.startsWith('</')) {
      const at = stack.map((e) => e.tag).lastIndexOf(name);
      if (at >= 0) stack.length = at;
      continue;
    }
    const attrs: Record<string, string> = {};
    for (const a of raw.slice(name.length + 1, -1).matchAll(ATTR)) attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? '';
    const parent = stack[stack.length - 1] ?? null;
    const el: El = { tag: name, attrs, classes: (attrs.class ?? '').split(/\s+/).filter(Boolean), start: m.index, openEnd: last, parent, kids: [], parts: [] };
    els.push(el);
    if (parent) {
      parent.kids.push(el);
      parent.parts.push(el);
    }
    if (!VOID.has(name) && !raw.endsWith('/>')) stack.push(el);
  }
  text(html.length);
  return els;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ' };
const decode = (s: string) => s.replace(/&(amp|lt|gt|quot|nbsp);/g, (_, k: string) => ENTITIES[k]);

/** 요소 안의 글 (공백 정리) */
export function textOf(el: El): string {
  const raw = (e: El): string => (e.tag === 'br' ? ' ' : e.parts.map((p) => (typeof p === 'string' ? p : ` ${raw(p)} `)).join(''));
  return decode(raw(el)).replace(/\s+/g, ' ').trim();
}

const subtree = (el: El): El[] => [el, ...el.kids.flatMap(subtree)];
const ancestors = (el: El): El[] => (el.parent ? [el.parent, ...ancestors(el.parent)] : []);
const ownText = (el: El) => el.parts.some((p) => typeof p === 'string' && p.trim());
/** 글을 직접 가진 요소들 */
const leaves = (el: El) => subtree(el).filter(ownText);
const inside = (el: El, tags: string[]) => [el, ...ancestors(el)].some((e) => tags.includes(e.tag));

// ───────── CSS 규칙 (클래스만 본다) ─────────

export interface Css {
  /** 클래스 → 기본 규칙 선언 */
  base: Map<string, string>;
  /** 클래스 → @media (max-width) 규칙 선언 (휴대폰) */
  narrow: Map<string, string>;
  /** 휴대폰 경계 px (내보내기는 600, 자유 배치 페이지는 1199) */
  breakpoint: number;
  fixed: boolean;
}

export function readCss(html: string): Css {
  const css: Css = { base: new Map(), narrow: new Map(), breakpoint: 600, fixed: false };
  const sheet = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)].map((m) => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  css.fixed = /position\s*:\s*(fixed|sticky)/i.test(sheet);
  /** 열려 있는 @ 규칙: 'narrow'(max-width) 또는 'other' */
  const open: Array<'narrow' | 'other'> = [];
  let head: string | null = null;
  for (const [, chunk, brace] of sheet.matchAll(/([^{}]*)([{}])/g)) {
    if (brace === '{') {
      const sel = chunk.slice(chunk.lastIndexOf(';') + 1).trim();
      if (sel.startsWith('@')) {
        const w = /^@media[^{]*max-width\s*:\s*(\d+)px/i.exec(sel);
        if (w) css.breakpoint = Number(w[1]);
        open.push(w ? 'narrow' : 'other');
      } else head = sel;
      continue;
    }
    if (head === null) {
      open.pop();
      continue;
    }
    if (!open.includes('other')) {
      const into = open.includes('narrow') ? css.narrow : css.base;
      for (const s of head.split(',')) {
        const c = /^\s*\.([A-Za-z0-9_-]+)\s*$/.exec(s);
        if (c) into.set(c[1], `${into.get(c[1]) ?? ''}${chunk};`);
      }
    }
    head = null;
  }
  return css;
}

const declOf = (decls: string, prop: string): string | null => {
  const all = [...decls.matchAll(new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+)`, 'gi'))];
  return all.length ? all[all.length - 1][1].replace('!important', '').trim().toLowerCase() : null;
};

/** 바탕색이나 테두리가 있는 상자 (단추 모양) */
const hasBox = (el: El, css: Css): boolean =>
  el.classes.some((c) => {
    const d = css.base.get(c) ?? '';
    const bg = declOf(d, 'background') ?? declOf(d, 'background-color') ?? declOf(d, 'background-image');
    const border = declOf(d, 'border') ?? declOf(d, 'border-width');
    return (!!bg && bg !== 'none' && bg !== 'transparent') || (!!border && !/^(0|none)/.test(border));
  });

const positioned = (el: El, css: Css) => el.classes.some((c) => /^(absolute|relative|fixed|sticky)$/.test(declOf(css.base.get(c) ?? '', 'position') ?? ''));

const hidden = (el: El, css: Css, phone: boolean) =>
  el.classes.some((c) => {
    const base = declOf(css.base.get(c) ?? '', 'display');
    return (phone ? (declOf(css.narrow.get(c) ?? '', 'display') ?? base) : base) === 'none';
  });

/** 접힌 메뉴를 열지 않아도 보이는 자리인가 */
const visible = (el: El, css: Css, phone: boolean) => [el, ...ancestors(el)].every((e) => e.tag !== 'details' && !hidden(e, css, phone));

// ───────── 신청 단추 가려내기 ─────────

/** 화살표·그림 문자 같은 장식을 뗀 단추 글 */
const clean = (s: string) => s.replace(/[\u2190-\u21ff\u2300-\u27bf\u2b00-\u2bff›»‹«<>\ufe0f]|\p{Extended_Pictographic}/gu, ' ').replace(/\s+/g, ' ').trim();

const NOT_APPLY = /변경|취소|확인|마감|안내|후기|이야기|결과|수강료|시간표|지원|채용|전화|카카오|카톡|톡톡/;
const APPLY = [
  /(상담|체험|설명회|테스트|진단|방문|입학)[^.?!,]{0,10}?(신청|예약|접수|문의)( ?하기| ?하러 가기)?$/,
  /(상담|체험)[^.?!,]{0,6}?(하기|받기|받아 ?보기|시작하기)$/,
  /^무료 ?(진단 |수업 |체험 |입학 )?(상담|체험)$/,
  /^(지금 ?|바로 ?)?(신청|예약)( ?하기)?$/,
];

/** '상담 신청'처럼 눌러서 신청하는 말인가 (메뉴 이름·제목·안내 문장은 아니다) */
export function isApplyLabel(text: string): boolean {
  const t = clean(text);
  return t.length > 0 && t.length <= 20 && !NOT_APPLY.test(t) && APPLY.some((re) => re.test(t));
}

/** 상자 모양 링크(단추)는 '체험 수업'처럼 신청이라는 말이 없어도 상담 창으로 보낸다 */
const isConsultButton = (text: string) => {
  const t = clean(text);
  return t.length <= 14 && /상담|체험|설명회|진단/.test(t) && !NOT_APPLY.test(t);
};

/** 글이 하나뿐인 가장 가까운 상자 (두 겹까지) */
function boxAround(leaf: El, css: Css): El | null {
  for (const box of ancestors(leaf).slice(0, 2)) {
    if (leaves(box).length !== 1) return null;
    if (box.tag === 'div' && hasBox(box, css)) return box;
  }
  return null;
}

// ───────── 그려 놓은 상담 폼 ─────────

const NAME_LABEL = /^(이름|성함|(학생|학부모|보호자) ?(이름|성함))( ?\*| ?\(필수\))?$/;
const PHONE_LABEL = /^((학생|학부모|보호자) ?)?(연락처|전화번호|전화|휴대폰( ?번호)?)( ?\*| ?\(필수\))?$/;
const FIELD_LABEL = /^(학년( 선택)?|문의( ?(내용|사항))?|남기실 말씀)( ?\*)?$/;

/** 이름·연락처 칸과 상담 신청 단추를 함께 가진 묶음에서, 눌러서 창을 열 칸들 */
function drawnFields(els: El[], submits: El[], css: Css): El[] {
  const labels = (re: RegExp) => els.filter((e) => e.tag === 'p' && re.test(textOf(e)));
  const names = labels(NAME_LABEL);
  const phones = labels(PHONE_LABEL);
  const fields = [...names, ...phones, ...labels(FIELD_LABEL)];
  const out = new Set<El>();
  for (const submit of submits) {
    for (const form of ancestors(submit).slice(0, 4)) {
      if (form.tag === 'body' || form.parent?.tag === 'body') break; // 페이지 틀까지 올라가면 다른 구역(채용 지원 폼 등)이 섞인다
      const within = new Set(subtree(form));
      if (!names.some((e) => within.has(e)) || !phones.some((e) => within.has(e))) continue;
      for (const f of fields.filter((e) => within.has(e))) {
        const host = f.parent;
        const box = host?.tag === 'div' && leaves(host).length === 1 ? host : boxAround(f, css);
        if (box && !inside(box, ['a'])) out.add(box);
      }
      break;
    }
  }
  return [...out];
}

// ───────── 넣기 ─────────

const MARK = 'data-webay-consult';
const attr = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const GRADES = ['초등', '중1', '중2', '중3', '고1', '고2', '고3', '성인'];

/** 상담 창. 칸 이름은 접수(/api/consult)와 같고, 글자 수 제한도 서버와 같다. */
function panel(slug: string): string {
  return `<div id="consult" class="wbc" ${MARK} role="dialog" aria-modal="true" aria-labelledby="wbc-title"><a class="wbc-dim" href="#consult-closed" tabindex="-1" aria-hidden="true"></a><div class="wbc-box"><a class="wbc-x" href="#consult-closed" aria-label="닫기">×</a><h2 id="wbc-title">상담 신청</h2><p class="wbc-sub">남겨 주시면 학원에서 확인 후 연락드릴게요.</p><form method="post" action="${attr(`/api/consult/${encodeURIComponent(slug)}`)}" accept-charset="utf-8"><label class="wbc-f"><span>이름 *</span><input type="text" name="name" required maxlength="50" pattern=".*\\S.*" title="이름을 적어 주세요." autocomplete="name"><em>이름을 적어 주세요.</em></label><label class="wbc-f"><span>연락처 *</span><input type="tel" name="phone" required maxlength="30" pattern="[0-9+\\-\\(\\) ]{7,}" title="연락처를 숫자로 적어 주세요 (예: 010-1234-5678)." placeholder="010-1234-5678" autocomplete="tel"><em>연락처를 숫자로 적어 주세요 (예: 010-1234-5678).</em></label><label class="wbc-f"><span>학년</span><select name="grade"><option value="">학년 선택</option>${GRADES.map((g) => `<option>${g}</option>`).join('')}</select></label><label class="wbc-f"><span>문의 내용</span><textarea name="message" rows="3" maxlength="2000"></textarea></label><input class="wbc-trap" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><label class="wbc-agree"><input type="checkbox" name="agree" required><span>개인정보 수집·이용에 동의합니다 <small>(상담 연락에만 씁니다)</small></span></label><button type="submit">상담 신청하기</button></form></div></div>`;
}

const PANEL_CSS = `:where(.wbc-host){position:relative}
.wbc-hit{position:absolute;inset:0;z-index:2;border-radius:inherit;cursor:pointer}
.wbc-hit:focus-visible{outline:3px solid #2563eb;outline-offset:2px}
.wbc{display:none;position:fixed;inset:0;z-index:2147483000;align-items:center;justify-content:center;padding:16px;font-family:'Pretendard',-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;line-height:1.5;text-align:left;word-break:keep-all;color:#1c2330;letter-spacing:0}
.wbc:target{display:flex}
.wbc-dim{position:absolute;inset:0;background:rgba(10,15,25,.62)}
.wbc-box{position:relative;width:min(440px,100%);max-height:100%;overflow:auto;overscroll-behavior:contain;background:#fff;border-radius:16px;padding:24px 20px 20px;box-shadow:0 20px 60px rgba(0,0,0,.3)}
.wbc h2{margin:0 0 4px;font-size:22px;line-height:1.35;color:#1c2330;padding-right:40px}
.wbc .wbc-sub{margin:0 0 16px;font-size:15px;color:#5d6675}
.wbc-x{position:absolute;top:10px;right:10px;width:44px;height:44px;display:flex;align-items:center;justify-content:center;font-size:28px;line-height:1;color:#5d6675;border-radius:10px}
.wbc form{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;margin:0}
.wbc-f{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;font-size:14px;font-weight:600}
.wbc-f input,.wbc-f select,.wbc-f textarea{box-sizing:border-box;font:inherit;font-size:16px;font-weight:400;width:100%;min-width:0;min-height:48px;margin:0;padding:11px 12px;border:1px solid #c5cad3;border-radius:10px;background:#fff;color:#1c2330}
.wbc-f textarea{resize:vertical}
.wbc-f em{display:none;font-style:normal;font-weight:400;font-size:13px;color:#c62828}
.wbc-f input:user-invalid{border-color:#c62828}
.wbc-f input:user-invalid+em{display:block}
.wbc-trap{display:none!important}
.wbc-agree{display:flex;align-items:center;gap:10px;min-height:44px;font-size:14px}
.wbc-agree input{flex:0 0 auto;width:22px;height:22px;margin:0}
.wbc-agree small{font-size:13px;color:#5d6675}
.wbc button{font:inherit;font-size:17px;font-weight:700;min-height:52px;border:0;border-radius:10px;background:#1c2330;color:#fff;cursor:pointer}
.wbc a:focus-visible,.wbc input:focus-visible,.wbc select:focus-visible,.wbc textarea:focus-visible,.wbc button:focus-visible{outline:3px solid #2563eb;outline-offset:2px}`;

/** 떠 있는 단추. 폰·큰 화면 중 길이 없는 쪽에서만 보이고, 그때는 맨 아래 내용이 가리지 않게 여백을 준다. */
function fabCss(css: Css, phoneLacks: boolean, desktopLacks: boolean): string {
  // 디자인에 이미 떠 있는(fixed·sticky) 것이 있으면 그 위로 올린다
  const bottom = css.fixed ? 88 : 16;
  const style = `.wbc-fab{display:none;position:fixed;right:16px;bottom:calc(${bottom}px + env(safe-area-inset-bottom,0px));z-index:2147482000;align-items:center;justify-content:center;min-height:52px;padding:0 24px;border-radius:999px;background:#1c2330;color:#fff;border:2px solid #fff;box-shadow:0 6px 20px rgba(0,0,0,.3);font:700 16px/1 'Pretendard',-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif}`;
  const shown = `.wbc-fab{display:flex}body{padding-bottom:${bottom + 68}px}`;
  if (phoneLacks && desktopLacks) return `${style}\n${shown}`;
  return `${style}\n@media (${phoneLacks ? `max-width:${css.breakpoint}px` : `min-width:${css.breakpoint + 1}px`}){${shown}}`;
}

export interface ConsultPlan {
  html: string;
  /** 상담 창으로 이은 것 (점검용): 단추·칸의 글과 원래 링크 */
  linked: Array<{ kind: 'link' | 'button' | 'field'; text: string; from?: string }>;
  /** 떠 있는 단추가 필요한 화면 */
  floating: { phone: boolean; desktop: boolean };
}

export function planConsult(html: string, slug: string): ConsultPlan {
  if (html.includes(`class="wbc" ${MARK}`)) return { html, linked: [], floating: { phone: false, desktop: false } };
  const els = scan(html);
  const css = readCss(html);
  const ids = new Set(els.map((e) => e.attrs.id).filter(Boolean));
  const linked: ConsultPlan['linked'] = [];
  const edits: Array<{ from: number; to: number; with: string }> = [];
  /** 상담 창으로 가는 요소 */
  const ways: El[] = [];

  // 1) 링크: 이미 #consult 인 것, 그리고 갈 곳 없는 신청 링크
  for (const a of els.filter((e) => e.tag === 'a')) {
    const href = a.attrs.href ?? '';
    if (href === '#consult') {
      ways.push(a);
      continue;
    }
    if (href !== '' && !href.startsWith('#')) continue; // 전화·카카오톡·다른 주소는 그대로
    if (href.length > 1 && ids.has(href.slice(1))) continue; // 실제로 갈 곳이 있다
    const text = textOf(a);
    const button = /^#(trial|briefing|experience|counsel|test)$/.test(href) && hasBox(a, css) && isConsultButton(text);
    if (href !== '#consult-form' && !button && !isApplyLabel(text)) continue;
    const raw = html.slice(a.start, a.openEnd);
    const next = /\shref\s*=/i.test(raw) ? raw.replace(/(\shref\s*=\s*)("[^"]*"|'[^']*'|[^\s>]+)/i, '$1"#consult"') : raw.replace(/^<a/i, '<a href="#consult"');
    edits.push({ from: a.start, to: a.openEnd, with: next });
    linked.push({ kind: 'link', text, from: href });
    ways.push(a);
  }

  // 2) 링크가 아닌 그려 놓은 신청 단추와 폼의 칸: 상자 위에 투명한 링크를 덮는다 (상자 모양·자리는 그대로)
  const hit = (host: El, tab: boolean, label: string) => {
    const raw = html.slice(host.start, host.openEnd);
    const marked = positioned(host, css) ? raw : raw.replace(/(\sclass\s*=\s*")/i, '$1wbc-host ');
    edits.push({ from: host.start, to: host.openEnd, with: `${marked}<a class="wbc-hit" href="#consult"${tab ? '' : ' tabindex="-1" aria-hidden="true"'} aria-label="${attr(label)}"></a>` });
    ways.push(host);
  };
  const buttons = new Set<El>();
  for (const p of els.filter((e) => e.tag === 'p')) {
    if (!isApplyLabel(textOf(p)) || inside(p, ['a', 'summary']) || subtree(p).some((e) => e.tag === 'a')) continue;
    const box = boxAround(p, css);
    if (box && !subtree(box).some((e) => e.tag === 'a' || e.tag === 'details') && !inside(box, ['a', 'summary'])) buttons.add(box);
  }
  for (const box of buttons) {
    const text = textOf(box);
    linked.push({ kind: 'button', text });
    hit(box, true, clean(text));
  }
  // 폼의 보내기 단추: 방금 이은 단추이거나 이미 상담 링크인 단추
  const submits = [...buttons, ...ways.filter((e) => e.tag === 'a' && hasBox(e, css) && isApplyLabel(textOf(e)))];
  for (const field of drawnFields(els, submits, css)) {
    if (buttons.has(field)) continue;
    const text = textOf(field);
    linked.push({ kind: 'field', text });
    hit(field, false, `${text} (상담 신청)`);
  }

  // 3) 길이 없는 화면에는 떠 있는 단추
  const phone = !ways.some((e) => visible(e, css, true));
  const desktop = !ways.some((e) => visible(e, css, false));
  const fab = phone || desktop;
  const block = `<style ${MARK}>\n${PANEL_CSS}\n${fab ? `${fabCss(css, phone, desktop)}\n` : ''}</style>${fab ? '<a class="wbc-fab" href="#consult">상담 신청</a>' : ''}${panel(slug)}`;

  let out = '';
  let at = 0;
  for (const e of edits.sort((a, b) => a.from - b.from)) {
    out += html.slice(at, e.from) + e.with;
    at = e.to;
  }
  out += html.slice(at);
  const end = out.toLowerCase().lastIndexOf('</body>');
  return { html: end < 0 ? out + block : out.slice(0, end) + block + out.slice(end), linked, floating: { phone, desktop } };
}

export function addConsult(html: string, slug: string): string {
  return planConsult(html, slug).html;
}
