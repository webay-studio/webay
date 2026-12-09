import { esc, safeUrl, telHref, isBlank } from '../util.js';

// 블록 정의 = 입력 항목(inputs) + 변형별 HTML 조각(variants) + CSS.
// inputs의 default 에 '{학원.xxx}'를 쓰면 학원.json 값을 자동으로 끌어온다.

export const 제목 = {
  type: '제목', kind: 'atom', slug: 'title', label: '제목',
  inputs: { 글: { label: '제목 글', type: 'text', required: true }, 단계: { label: '제목 크기(1~3)', type: 'number', default: 2 } },
  variants: [
    { id: 1, name: '크게', html: ({ props }) => `<h2 class="a-title t1">${hl(props.글)}</h2>` },
    { id: 2, name: '중간', html: ({ props }) => `<h3 class="a-title t2">${hl(props.글)}</h3>` },
    { id: 3, name: '밑줄 강조', html: ({ props }) => `<h3 class="a-title t3"><span>${hl(props.글)}</span></h3>` },
  ],
  // 크기·굵기·자간·줄간격은 공통 수치(style.js TOKENS) 변수를 쓴다: 메인배너 56~72 / 영역 40~48 (좁은 화면은 clamp 로 줄어듦)
  css: `.a-title { margin: 0 0 .5em; font-family: var(--font-head); font-weight: var(--h-weight); letter-spacing: var(--h-tracking); line-height: var(--h-leading); }
.a-title.t1 { font-size: var(--h-hero); }
.a-title.t2 { font-size: var(--h-sec); }
.a-title.t3 { font-size: var(--h-sec); }
.a-title.t3 span { background: linear-gradient(transparent 62%, color-mix(in srgb, var(--brand) 30%, transparent) 62%); }`,
};
/** 제목 글: *낱말* 은 강조색 글자(<em>)로 보여 준다. 나머지는 그대로 이스케이프. */
const hl = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>');

export const 본문 = {
  type: '본문', kind: 'atom', slug: 'text', label: '본문 글',
  inputs: { 글: { label: '본문(여러 줄 가능)', type: 'longtext', required: true } },
  variants: [
    { id: 1, name: '기본', html: ({ props }) => `<p class="a-text">${lines(props.글)}</p>` },
    { id: 2, name: '인용', html: ({ props }) => `<blockquote class="a-text q">${lines(props.글)}</blockquote>` },
    { id: 3, name: '강조 박스', html: ({ props }) => `<div class="a-text box">${lines(props.글)}</div>` },
  ],
  css: `.a-text { margin: 0 0 1em; color: var(--text); }
.a-text.q { border-left: 4px solid var(--brand); padding: .2em 0 .2em 1em; margin-left: 0; color: var(--muted); font-size: 1.1em; }
.a-text.box { background: var(--brand-soft); border-radius: var(--radius); padding: 1em 1.2em; }`,
};
const lines = (s) => esc(s).replace(/\r?\n/g, '<br>');

export const 사진 = {
  type: '사진', kind: 'atom', slug: 'photo', label: '사진',
  inputs: { 그림: { label: '그림 파일', type: 'image' }, 설명: { label: '설명글', type: 'text' } },
  variants: [1, 2, 3].map((id, i) => ({
    id, name: ['네모', '둥근 모서리', '동그라미'][i],
    html: ({ props }) => photo(props, ['sq', 'rd', 'ci'][i]),
  })),
  css: `.a-photo { margin: 0; }
.a-photo img, .a-photo .ph { width: 100%; aspect-ratio: 4/3; object-fit: cover; background: var(--brand-soft); display: flex; align-items: center; justify-content: center; color: var(--muted); font-size: .9rem; text-align: center; padding: 8px; }
.a-photo.rd img, .a-photo.rd .ph { border-radius: var(--radius); }
.a-photo.ci img, .a-photo.ci .ph { border-radius: 50%; aspect-ratio: 1/1; max-width: 280px; margin: 0 auto; }`,
};
function photo(props, cls) {
  const inner = isBlank(props.그림)
    ? `<div class="ph">${esc(props.설명 || '사진')}</div>`
    : `<img src="${esc(safeUrl(props.그림))}" alt="${esc(props.설명)}" loading="lazy">`;
  return `<figure class="a-photo ${cls}">${inner}</figure>`;
}

export const 버튼 = {
  type: '버튼', kind: 'atom', slug: 'button', label: '버튼',
  inputs: { 글자: { label: '버튼 글자', type: 'text', required: true }, 링크: { label: '이동할 곳', type: 'link', default: '#' } },
  variants: [
    { id: 1, name: '채움', html: ({ props }) => btn(props, 'fill') },
    { id: 2, name: '테두리', html: ({ props }) => btn(props, 'line') },
    { id: 3, name: '글자만', html: ({ props }) => btn(props, 'text') },
  ],
  // 버튼 공통 수치: 높이 48~56, radius 8 (모서리 '각지게'면 0). 주색 채운 버튼 + 테두리 버튼
  css: `.a-btn { display: inline-flex; align-items: center; justify-content: center; gap: .4em; min-height: var(--btn-h); padding: 0 1.6em; border-radius: var(--btn-radius); font-weight: 700; line-height: 1.2; text-decoration: none; border: 1.5px solid var(--brand); transition: filter .15s; }
.a-btn:hover { filter: brightness(.93); }
.a-btn.fill { background: var(--brand); color: var(--brand-contrast); }
.a-btn.line { background: transparent; color: var(--brand-text); border-color: var(--brand-text); }
.a-btn.text { min-height: 0; border-color: transparent; color: var(--brand-text); padding-left: 0; padding-right: 0; text-decoration: underline; }
@media (max-width: 600px) { .a-btn { min-height: 48px; } }`,
};
const btn = (props, cls) => `<a class="a-btn ${cls}" href="${esc(safeUrl(props.링크))}">${esc(props.글자)}</a>`;

export const 전화 = {
  type: '전화', kind: 'atom', slug: 'phone', label: '전화번호',
  inputs: { 번호: { label: '전화번호', type: 'text', default: '{학원.전화}' } },
  variants: [
    { id: 1, name: '글자', html: ({ props }) => `<span class="a-phone p1">${esc(props.번호)}</span>` },
    { id: 2, name: '눌러서 걸기 버튼', html: ({ props }) => `<a class="a-phone p2 a-btn fill" href="${esc(telHref(props.번호))}">전화 ${esc(props.번호)}</a>` },
    { id: 3, name: '큰 번호판', html: ({ props }) => `<a class="a-phone p3" href="${esc(telHref(props.번호))}">${esc(props.번호)}</a>` },
  ],
  css: `.a-phone.p3 { display: inline-block; font-size: 2rem; font-weight: 800; color: var(--brand); text-decoration: none; letter-spacing: .02em; }
@media (max-width: 600px) { .a-phone.p3 { font-size: 1.6rem; } }`,
};

export const 주소 = {
  type: '주소', kind: 'atom', slug: 'address', label: '주소',
  inputs: { 글: { label: '주소', type: 'text', default: '{학원.주소}' } },
  variants: [
    { id: 1, name: '한 줄', html: ({ props }) => `<address class="a-addr">${esc(props.글)}</address>` },
    {
      id: 2, name: '복사 버튼 포함',
      html: ({ props }) => `<address class="a-addr">${esc(props.글)} <button type="button" class="a-copy" data-copy="${esc(props.글)}" onclick="navigator.clipboard&&navigator.clipboard.writeText(this.dataset.copy);this.textContent='복사됨'">복사</button></address>`,
    },
  ],
  css: `.a-addr { font-style: normal; }
.a-copy { margin-left: .5em; font: inherit; font-size: .85em; padding: .15em .7em; border: 1px solid var(--line); background: #fff; border-radius: var(--radius); cursor: pointer; }`,
};

export const 로고 = {
  type: '로고', kind: 'atom', slug: 'logo', label: '로고',
  inputs: { 그림: { label: '로고 그림', type: 'image', default: '{학원.로고}' }, 글자: { label: '학원 이름', type: 'text', default: '{학원.이름}' } },
  variants: [
    { id: 1, name: '글자만', html: ({ props }) => `<span class="a-logo"><b>${esc(props.글자)}</b></span>` },
    { id: 2, name: '그림만', html: ({ props }) => `<span class="a-logo">${logoImg(props) || `<b>${esc(props.글자)}</b>`}</span>` },
    { id: 3, name: '그림+글자', html: ({ props }) => `<span class="a-logo">${logoImg(props)}<b>${esc(props.글자)}</b></span>` },
  ],
  css: `.a-logo { display: inline-flex; align-items: center; gap: .5em; font-size: 1.2rem; color: var(--text); }
.a-logo img { height: 36px; width: auto; }
.a-logo b { font-weight: 800; }`,
};
const logoImg = (props) => (isBlank(props.그림) ? '' : `<img src="${esc(safeUrl(props.그림))}" alt="${esc(props.글자)} 로고">`);

export const ATOMS = [제목, 본문, 사진, 버튼, 전화, 주소, 로고];
