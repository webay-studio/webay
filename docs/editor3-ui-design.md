# 편집 화면(/editor3) 디자인 방향

작업 카드 T-291 (T-290 전체: 새 편집 화면을 "사용감 있고 고급지게").

## 참고한 것

- Framer 비교·리뷰: 자유 캔버스 편집기, 왼쪽에 페이지·레이어·자산 패널, 위쪽 막대에 공개 단추 한 개가 두드러짐. ([framer.com/compare](https://framer.com/compare/), [리뷰](https://dev.to/jangwook_kim_e31e7291ad98/framer-review-2026-the-ai-website-builder-designers-actually-want-complete-guide-33gn))
- Webflow: 구조화된 스타일·구성요소 체계, 세부 속성 패널이 오른쪽에 붙는 구조. ([비교](https://www.elegantthemes.com/blog/business/framer-vs-webflow))
- Wix·Squarespace: 끌어 놓기 편집, 템플릿 중심. 쉽지만 세부 조정은 약함. ([Framer 대안 비교](https://www.wix.com/blog/framer-alternatives))
- Dribbble: 밝은 바탕의 빌더 편집 화면 사례(사이드바 + 속성 패널, 라이트 버전)를 훑었다. 개별 작품은 열어 보지 못해 세부 색은 확인하지 못했다. ([Website builder 모음](https://dribbble.com/designify101/collections/7022051-Website-builder))
- Canva: 이번 조사에서 편집 화면 자료를 찾지 못했다. 방향은 위 참고만으로 정했다.

## 고른 방향

1. **밝은 종이 바탕 + 잉크색 글자.** 캔버스(고객이 보는 페이지)가 돋보이도록 편집 바깥 틀은 아주 옅은 따뜻한 회색(`--e3-bg`)으로 둔다. 어두운 틀은 쓰지 않는다.
2. **강조색은 한 가지 (파란 잉크).** 올리기 같은 "지금 할 일" 하나에만 채운 색을 쓴다. 나머지는 선과 회색.
3. **맨 위 줄은 얇고 한 줄.** 로고 · 사이트 이름 · 저장 상태 · 미리보기/휴대폰 · 올리기 순서. 높이 56px.
4. **왼쪽 패널은 탭 두 개(템플릿·부품).** 탭은 밑줄 한 줄로 표시하고, 고른 것은 진한 잉크색.
5. **선은 얇게, 그림자는 떠 있는 것에만.** 카드·단추 기본은 1px 선, 호버 때 그림자와 살짝 올라감.
6. **움직임은 짧게(160ms).** 움직임 줄이기 설정을 따른다.
7. **숫자·개수 문구 금지.** 소개 문구는 "많은 디자인 · 무료 · 호스팅 무료"처럼 심플하게.

## 토큰 (apps/web/app/editor3/editor3.css)

모든 값은 `:root` 의 `--e3-*` 변수다. 새 값을 직접 적지 말고 변수를 추가한다.

| 분류 | 변수 예 | 값 |
|---|---|---|
| 바탕 | `--e3-bg`, `--e3-surface` | `#f4f3ef`, `#ffffff` |
| 선 | `--e3-line`, `--e3-line-strong` | `#e6e3dc`, `#d4cfc4` |
| 글자 | `--e3-ink`, `--e3-ink-2`, `--e3-ink-3` | `#1d1b18`, `#55514a`, `#8a857b` |
| 강조 | `--e3-accent`, `--e3-accent-hover`, `--e3-accent-soft` | `#2f4fd6`, `#2741bd`, `#e9edfb` |
| 초점 | `--e3-focus` | `rgba(47,79,214,.45)` |
| 여백 | `--e3-s1`…`--e3-s6` | 4·8·12·16·20·24px |
| 글꼴 | `--e3-font`, `--e3-fs-xs`…`--e3-fs-lg` | 시스템 한글 글꼴, 12·13·14·16px |
| 모서리 | `--e3-r-sm`, `--e3-r-md`, `--e3-r-lg`, `--e3-r-pill` | 6·10·14·999px |
| 그림자 | `--e3-shadow-1`, `--e3-shadow-2`, `--e3-shadow-accent` | 얕은 선, 떠 있는 그림자, 강조 단추 그림자 |
| 움직임 | `--e3-ease`, `--e3-dur` | `cubic-bezier(.2,.7,.2,1)`, 160ms |

공용 클래스: `.e3-root`, `.e3-topbar`, `.e3-brand`, `.e3-input`, `.e3-input--site`, `.e3-btn`, `.e3-btn--outline`, `.e3-btn--primary`, `.e3-btn--icon`, `.e3-btn[aria-pressed=true]`, `.e3-segment`, `.e3-link`, `.e3-body`, `.e3-side`, `.e3-tabs`, `.e3-tab`, `.e3-side-body`, `.e3-side-note`, `.e3-hint`, `.e3-canvas`, `.e3-card`, `.e3-card-name`, `.e3-status`.

## figcraft 쪽에 넘길 값 (C 담당: 오른쪽 속성 패널·아래 도구 막대)

figcraft 편집기는 iframe 안이라 이 CSS 를 직접 받지 않는다. 아래 값을 그쪽 스타일에 같은 값으로 맞춘다.

- 바탕: 패널 `#ffffff`, 틀 바깥 `#f4f3ef`
- 선: `#e6e3dc` (1px), 입력 칸 테두리 `#d4cfc4`
- 글자: 기본 `#1d1b18`, 보조 `#55514a`, 흐린 글자 `#8a857b`
- 강조(선택·활성): `#2f4fd6`, 연한 강조 배경 `#e9edfb`
- 초점 링: `rgba(47,79,214,.45)` 3px
- 모서리: 입력·단추 6px, 카드 10px
- 글꼴: 시스템 한글 글꼴 스택, 본문 13–14px
- 움직임: 160ms, `cubic-bezier(.2,.7,.2,1)`

## 이번 작업 범위 밖

- 템플릿·부품 목록 안(TemplatePanel·PartsPanel)은 B 담당. 공용 카드 클래스 `.e3-card` 만 제공한다.
- 오른쪽 속성 패널·아래 도구 막대는 figcraft 안이라 C 담당.

## 추가 (T-296)
- **미리보기 창:** 위쪽 줄의 '미리보기'를 누르면 큰 창에 편집 내용을 보여 준다. 컴퓨터 폭과 휴대폰(390 폭)을 바꿔 볼 수 있고 Esc 로 닫는다. 서버에 올리지 않고, 사진은 브라우저 안 임시 주소로만 바꾼다(창을 닫으면 버린다).
- **빈 화면 안내:** 처음 들어와 문서가 비어 있을 때만 캔버스 가운데에 '템플릿을 골라 시작하세요' 카드를 얹는다. 카드 글은 클릭을 막지 않고 단추만 누를 수 있다. 템플릿을 고르거나 저장된 내용이 복원되면 사라진다.
