# 새 편집 화면(/my) data-testid 목록 (작업자 공유용)

화면 코드는 `apps/web/app/_area/SiteEditor.area.tsx` 하나예요. `/editor3` 은 `/my` 로 보내요. 예전 편집 화면은 `/my/classic`.

e2e(`apps/web/e2e/editor3-full.mjs`, `my-switch.mjs`)는 아래 testid 를 먼저 찾고, 없으면 지금 화면의 `aria-label` 로 찾는다.
새 UI(큰 카드·검색·칩)를 만드는 작업자는 아래 testid 를 달아 주면 e2e 가 그대로 통과한다.

| testid | 어디 | 필요한 속성 | 쓰는 곳 |
|---|---|---|---|
| `editor3-draft-status` | 머리글 저장 상태 글 (저장 중/저장됨/저장 실패 등) | 글 내용 그대로 | 저장 상태 확인 |
| `editor3-slug` | **공개 창** 안의 주소 이름 입력칸 (주소가 아직 없을 때만) | `input` | 처음 공개할 때 주소 입력 |
| `editor3-upload` | 맨 위 줄 '공개하기' 단추 (복원·로그인 확인이 끝나야 눌림) | `button` | 공개 창 열기 |
| `publish-submit` | 공개 창의 공개하기·다시 공개하기 단추 | `button` | 공개 |
| `publish-progress` | 공개 창의 진행 글 (사진 올리는 중 …) | `role="status"` | 진행 확인 |
| `publish-link` | 공개 뒤 '새 창으로 열기' | `a[href]` | 올린 주소 |
| `publish-overwrite` | 예전 디자인 공개가 막혔을 때 창 내용 (관리 화면·예전 편집 화면) | — | 덮어쓰기 확인 |
| `publish-go-new`, `publish-overwrite-confirm` | 새 편집 화면에서 공개하기 / 그래도 바꾸기 | — | 덮어쓰기 확인 |
| `my-more` | 맨 위 줄 '더보기' | `button` | 메뉴 열기 |
| `my-manage`, `my-url`, `my-classic`, `my-logout` | 내 학원 관리, 내 주소 보기(새 창, 주소가 없으면 눌리지 않음), 예전 편집 화면, 로그아웃 | — | 메뉴 |
| `editor3-panel-note` | 옆 패널(템플릿·부품) 아래 상태 글 | 글 내용 그대로 | "바꿨어요"·"넣었어요" 확인 |
| `editor3-template-card` | 템플릿 카드 하나 | `data-design="<디자인 id>"` (예: `c18`) | 템플릿 바꾸기 |
| `editor3-parts-search` | 부품 검색 입력칸 | `input` (비우면 전체) | 부품 찾기 (1,000개 넘는 목록) |
| `editor3-part-card` | 부품 카드 하나 (눌러서 넣기, 끌어서 놓기 둘 다) | `data-kind="<종류 글>"` (예: `머리글`, `첫 화면`, `기본 요소`) | 부품 넣기·끌어 놓기 |
| `editor3-drop-line` | 끌 때 놓일 자리 선 (부품 패널이 끄는 동안에만 그린다) | — | 끌어 놓기 확인 |
| `editor3-template-search` | 템플릿 검색 입력칸 (선택) | `input` | 나중에 검색 시험을 넣을 때 |
| `editor3-canvas` | 컴퓨터 편집 화면 (figcraft iframe) | — | 나란히 보임 확인 (왼쪽 칸) |
| `editor3-phone-toggle` | 단추 줄 오른쪽 끝 '휴대폰' 켬/끔 (늘 보임) | `role="switch"`, `aria-checked` | 휴대폰 칸 켜고 끄기 |
| `editor3-zoom` | 단추 줄의 배율 (편집기 속성 칸에서 옮김) | `select` (값은 `view.*` 명령, 보이는 글은 지금 배율) | 배율 보기·바꾸기 |
| `editor3-phone-preview` | 옆 휴대폰 미리보기 칸 (390 폭, 처음 값 끔, 끄면 없음) | — | 나란히 보임 확인 (오른쪽 칸) |
| `editor3-phone-frame` | 휴대폰 미리보기 iframe (srcdoc, 390 폭) | — | 편집 뒤 휴대폰 쪽 내용 바뀜 확인 |
| `editor3-parts-panel` | 부품 패널 전체 (선택) | — | 부품 버튼 범위 좁히기 |

## 규칙
- testid 는 바꾸지 말고 추가만 한다. 이름을 바꾸면 이 표와 e2e 를 같이 고친다.
- `data-kind`·`data-design` 은 사람이 아니라 데이터 값(종류 글, 디자인 id)을 그대로 쓴다.
- 상태 글(`editor3-draft-status`, `editor3-panel-note`)은 `role="status"` 를 유지한다 (스크린 리더용).
- 현재 상태: 편집 화면(SiteEditor.area.tsx)에 `editor3-draft-status`, `editor3-upload`, `editor3-panel-note`, `editor3-empty`, `editor3-preview` 를 달았다. 기존 `panel-note`·`drop-line` 과 aria-label 은 그대로 둬서 e2e 가 둘 다 찾는다.
- `editor3-empty`: 빈 문서(처음 들어옴) 가운데 안내. `editor3-preview`: 미리보기 창.
- 휴대폰 칸(`editor3-phone-preview`)은 처음에는 꺼져 있고, 켜면 컴퓨터(`editor3-canvas`) 옆에 나란히 보인다. `editor3-phone-toggle` 로 켜고 끄며 `localStorage` `webay:editor:phone`(`on`/`off`)에 기억한다. 휴대폰 쪽은 편집기 내용이 바뀌면 약 1.5초 안에 다시 그린다 (`PhonePreview.tsx`). 맨 위 줄의 컴퓨터/휴대폰 전환 단추는 없다 (미리보기 창 안에서만 고른다).
- 현재 상태: 템플릿·부품 패널의 `editor3-*` testid 는 달려 있다 (`TemplatePanel.tsx`, `PartsPanel.tsx`). e2e 는 testid 를 먼저 찾고, 없으면 aria-label 로 찾는다. aria-label(`템플릿 고르기`, `<종류> 부품`, `부품 검색`)은 지우지 않는다.
- 패널 전용 규칙은 `apps/web/app/editor3/editor3-panels.css`(`e3p-` 접두어)에 둔다. 색·모서리·그림자는 `editor3.css` 의 변수를 쓴다.
