import { describe, expect, it } from 'vitest';
import { addConsult, isApplyLabel, planConsult } from '../figcraft-consult';

/** 내보낸 페이지 모양 (div·a·p, 클래스 규칙) */
const page = (body: string, css = '') =>
  `<!doctype html><html><head><style>\n.btn {\nbackground: #111;\nwidth: 100px;\n}\n.a-btn {\nbackground: #111;\nposition: relative;\n}\n.menu {\ndisplay: flex;\n}\n.fold-drawer {\ndisplay: none;\n}\n@media (max-width: 600px) {\n.menu {\ndisplay: none !important;\n}\n}\n@media (max-width: 600px) {\n.fold-drawer {\ndisplay: block;\n}\n}\n${css}</style></head><body>\n<div class="peiji">${body}</div>\n</body></html>`;
const kinds = (html: string) => planConsult(html, 'haesol').linked.map((l) => `${l.kind}:${l.text}`);
const a = (href: string, text: string, cls = 'a') => `<a class="${cls}" href="${href}">\n<p class="t">${text}</p>\n</a>`;

describe('상담 신청 창 넣기', () => {
  const html = addConsult(page(a('#consult', '상담 신청')), 'haesol');

  it('접수 주소·칸 이름·함정 칸을 갖춘 폼을 </body> 앞에 한 벌만 넣는다', () => {
    expect(html).toContain('<div id="consult" class="wbc"');
    expect(html).toContain('method="post" action="/api/consult/haesol"');
    for (const name of ['name', 'phone', 'grade', 'message', 'website', 'agree']) expect(html).toContain(`name="${name}"`);
    expect(html).toContain('pattern="[0-9+\\-\\(\\) ]{7,}"');
    expect(html.indexOf('id="consult"')).toBeLessThan(html.indexOf('</body>'));
    expect(html.indexOf('class="peiji"')).toBeLessThan(html.indexOf('id="consult"'));
    expect(addConsult(html, 'haesol')).toBe(html);
    expect(html.match(/id="consult"/g)).toHaveLength(1);
    expect(html).not.toContain('<script');
  });

  it('주소 이름은 이스케이프한다', () => {
    expect(addConsult(page(''), 'a"><script>')).not.toContain('<script>');
  });

  it('신청 말을 가려낸다', () => {
    for (const t of ['상담 신청', '무료 상담 신청', '상담 신청하기', '체험 수업 신청 →', '레벨 테스트 신청 ↗', '방문 상담 예약', '☎ 상담 신청', '무료 진단 상담', '상담 문의 상담 접수 →', '예약하기']) expect(isApplyLabel(t), t).toBe(true);
    for (const t of ['상담', '설명회', '설명회·상담', '체험 수업', '상담 이야기', '상담 안내', '수강료', '전화 상담', '카카오톡 상담', '상담 예약 시간 변경', '지원서 보내기', '학원에 들러 직접 상담받으세요', '공부 고민, 지금 바로 상담해 보세요']) expect(isApplyLabel(t), t).toBe(false);
  });
});

describe('갈 곳 없는 신청 링크', () => {
  it('#trial·#briefing·# 신청 링크를 상담 창으로 바꾸고, 전화·카카오·다른 링크는 그대로 둔다', () => {
    const body = [
      a('#trial', '체험 신청'),
      a('#', '상담 신청하기'),
      a('#briefing', '설명회', 'btn'),
      a('#briefing', '설명회·상담'),
      a('tel:021234567', '상담 신청'),
      a('https://pf.kakao.com/_x', '상담 신청'),
      a('/s/haesol/about', '상담 신청'),
      a('#fees', '수강료'),
    ].join('');
    const out = addConsult(page(body), 'haesol');
    expect(kinds(page(body))).toEqual(['link:체험 신청', 'link:상담 신청하기', 'link:설명회']);
    for (const href of ['tel:021234567', 'https://pf.kakao.com/_x', '/s/haesol/about', '#fees', '#briefing']) expect(out).toContain(`href="${href}"`);
    expect(out).not.toContain('href="#trial"');
  });

  it('그 자리(id)가 실제로 있으면 바꾸지 않는다', () => {
    expect(kinds(page(`${a('#trial', '체험 신청')}<div id="trial"></div>`))).toEqual([]);
  });
});

describe('그려 놓은 단추·폼', () => {
  const field = (label: string) => `<div class="fm-f">\n<p class="l">${label}</p>\n</div>`;
  const submit = (label: string) => `<div class="a-btn">\n<p class="s">${label}</p>\n</div>`;

  it('상자 모양 신청 단추 위에 링크를 덮고, 제목·안내 글은 그대로 둔다', () => {
    const body = `<div class="head"><p class="h">상담 신청</p><p>전화로 편하게 문의하세요.</p></div>${submit('상담 신청하기')}`;
    const out = addConsult(page(body), 'haesol');
    expect(kinds(page(body))).toEqual(['button:상담 신청하기']);
    expect(out).toMatch(/<div class="a-btn"><a class="wbc-hit" href="#consult" aria-label="상담 신청하기"><\/a>/);
    expect(out).not.toContain('class="wbc-fab"');
  });

  it('자리 규칙이 없는 상자에만 wbc-host 를 붙인다', () => {
    const out = addConsult(page(`<div class="btn"><p>상담 신청</p></div>`), 'haesol');
    expect(out).toContain('class="wbc-host btn"');
  });

  it('이름·연락처 칸이 있는 상담 폼은 칸도 창으로 잇는다 (탭 순서에는 단추만)', () => {
    const body = `<div class="fm">${field('이름*')}${field('연락처*')}${field('학년')}${field('문의 내용')}${submit('상담 신청하기')}</div>`;
    expect(kinds(page(body))).toEqual(['button:상담 신청하기', 'field:이름*', 'field:연락처*', 'field:학년', 'field:문의 내용']);
    expect(addConsult(page(body), 'haesol').match(/class="wbc-hit" href="#consult" tabindex="-1"/g)).toHaveLength(4);
  });

  it('상담 폼에 칸이 없어도, 같은 페이지의 채용 지원 폼 칸은 잇지 않는다', () => {
    const consult = `<div class="sec"><div class="sec-inner"><div class="fm">${submit('상담 신청하기')}</div></div></div>`;
    const job = `<div class="sec"><div class="sec-inner"><div class="fm">${field('이름*')}${field('연락처*')}${submit('지원서 보내기')}</div></div></div>`;
    expect(kinds(page(consult + job))).toEqual(['button:상담 신청하기']);
  });

  it('채용 지원 폼은 건드리지 않는다', () => {
    const body = `<div class="fm">${field('이름*')}${field('연락처*')}${submit('지원서 보내기')}</div>`;
    expect(kinds(page(body))).toEqual([]);
  });
});

describe('떠 있는 상담 단추', () => {
  it('길이 하나도 없으면 두 화면 모두', () => {
    const plan = planConsult(page('<p>안녕하세요</p>'), 'haesol');
    expect(plan.floating).toEqual({ phone: true, desktop: true });
    expect(plan.html).toContain('<a class="wbc-fab" href="#consult">상담 신청</a>');
    expect(plan.html).not.toContain('@media (max-width:600px){.wbc-fab');
  });

  it('휴대폰에서 접힌 메뉴에만 있으면 휴대폰에서만 (자유 배치는 1199px)', () => {
    const body = `<div class="menu">${a('#consult', '상담')}</div><details class="fold-drawer"><summary>☰</summary>${a('#consult', '상담')}</details>`;
    const plan = planConsult(page(body), 'haesol');
    expect(plan.floating).toEqual({ phone: true, desktop: false });
    expect(plan.html).toContain('@media (max-width:600px){.wbc-fab{display:flex}');
    expect(planConsult(page(body).replaceAll('max-width: 600px', 'max-width: 1199px'), 'haesol').html).toContain('@media (max-width:1199px){.wbc-fab');
  });

  it('본문에 상담 단추가 보이면 넣지 않고, 이미 떠 있는 것이 있으면 그 위로', () => {
    expect(planConsult(page(a('#consult', '상담 신청')), 'haesol').floating).toEqual({ phone: false, desktop: false });
    const fixed = addConsult(page('<div class="q"></div>', '.q {\nposition: fixed;\n}\n'), 'haesol');
    expect(fixed).toContain('bottom:calc(88px');
  });
});
