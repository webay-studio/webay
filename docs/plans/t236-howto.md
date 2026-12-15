# T-236 · 디자인별 예시 채우기 작업 요령

디자인 하나마다 **가상 학원 예시 한 벌**(학원 정보·페이지·사진)을 만듭니다. 편집 화면에서 디자인을 고르면 그 예시가 미리보기와 적용에 들어갑니다. 이 문서만 보고 한 디자인을 끝낼 수 있게 썼습니다.

- 분류표(어떤 종류·몇 개 메뉴·홈 영역 순서로 할지): `docs/plans/t236-menus.md` (먼저 보고 그 행대로 만들기)
- 형식 설명: `packages/site-builder/samples/디자인/README.md`
- 파일럿 예시(모범 답안): `charcoal`(수학·종합, 큰), `sky`(영어, 작은), `c36`(발레, 작은)

## 0. 준비 (한 번만)

- 작업 위치: `webay-t236` 저장소의 작업 브랜치에서만 합니다.
- 맥에서 무거운 일(사진 받기·webp 줄이기·캡처) 금지. 사진은 **개발서버**(`ssh psedu@124.63.118.168`)에서 받습니다. 개발서버 node 는 PATH 에 없으니 `export PATH=/home/psedu/.nvm/versions/node/v22.23.5/bin:$PATH` 를 먼저 씁니다.
- 검사는 맥에서 해도 됩니다(가벼움): `cd packages/site-builder && node --test test/examples.test.js`

## 1. 순서 (디자인 하나)

1. **분류표 행 확인**: `docs/plans/t236-menus.md` 에서 디자인 id 행을 찾습니다. 학원 종류·규모·메뉴 이름·홈 영역 순서를 그대로 따릅니다.
2. **폴더 만들기**: `packages/site-builder/samples/디자인/<id>/` 를 만들고, 메타.json 부터 씁니다.
   ```json
   { "종류": "영어", "규모": "작은", "상태": "작업중" }
   ```
   `종류`는 분류표 글과 같게, `규모`는 `작은`(메뉴 4~5) 또는 `큰`(메뉴 6~7).
3. **학원.json**: 가상 학원 한 곳. 이름은 다른 디자인과 겹치지 않게(검사함), 전화는 `0x-555-xxxx` 형식만(예: `02-555-0142`), 주소 끝에 `(예시 주소)`. 강사·후기·공지·실적 등 목록 항목 형식은 `samples/디자인/README.md` 의 표를 보세요.
4. **사이트.json**: `페이지`만 씁니다(`스타일`은 쓰지 않음 — 스타일은 `editor/designs/<id>.js` 것을 씁니다). 페이지 수 = 메뉴 수(분류표 행). 첫 페이지가 홈이고 홈 섹션 순서가 편집 화면에 그대로 들어갑니다.
   - 상단메뉴 섹션에 `"props": {"버튼글자": "상담 신청", "버튼링크": "<상담 페이지>.html"}` 를 꼭 넣습니다(기본값 `#consult` 는 상담 섹션이 없는 쪽에서 깨진 링크가 됨).
   - 입학절차 같은 섹션의 기본 버튼 링크도 실제 페이지로 바꿉니다(`#...` 앵커는 그 쪽에 같은 이름 요소가 있을 때만 쓰임).
5. **사진**: 아래 2장대로 받아서 `images/` 에 둡니다. 사진 이름은 용도를 나타내는 영문(`hero-desk.webp`, `class-stretch.webp`).
6. **그려 보기**: 검사 명령을 돌립니다(7장). 빈 영역 경고(`warnings`)가 0이어야 합니다.
7. **메타 상태**를 `완료`로 바꿉니다. 그 뒤 `node --test test/examples.test.js` 가 통과해야 합니다.

## 2. 사진 받기

### 2-1. 사진 찾기 (검색 API 키 없이)

Unsplash 검색 페이지와 사진 페이지는 맥·개발서버의 일반 `curl` 에서는 401/403(봇 차단)으로 막힙니다. 되는 방법:

1. **WebSearch** 로 `unsplash free photo <키워드>` 를 검색합니다(예: `unsplash free photo ballet barre studio`). 결과에 `unsplash.com/photos/<슬러그>-<11자리 id>` 페이지가 나옵니다.
2. 그 **사진 페이지를 웹 가져오기 에이전트**(`web-fetch`)에게 읽혀서 **메인 사진 주소**(`https://images.unsplash.com/photo-…`), **작성자 이름**, `Unsplash+` 표시 여부를 받습니다. 한 번에 10장 안팎으로 묶어 부릅니다.
3. `plus.unsplash.com` 주소(유료 Unsplash+)는 쓰지 않습니다.
4. 검색 결과 목록 페이지(`unsplash.com/s/photos/...`)를 직접 긁지 않습니다(차단·라이선스 확인 어려움). 목록은 후보 찾기용으로만 씁니다.

Pexels: 직접 `curl` 로 사진 페이지를 읽으면 403 이라 이 방법은 확인하지 못했습니다. 지금은 **Unsplash 만** 씁니다(사진-출처.md 라이선스 칸 검사도 Unsplash License 로 맞춰 둠).

### 2-2. 받기 (개발서버)

스크립트 `packages/site-builder/scripts/fetch-photo.mjs` 를 개발서버에서 돌립니다. 이미지 주소는 `images.unsplash.com` 만, 출처 주소는 `unsplash.com` 사진 페이지만 받습니다.

```bash
# 개발서버, 임시 폴더에서 (스크립트 3개를 /tmp/pj/scripts/ 로 복사해 둠)
export PATH=/home/psedu/.nvm/versions/node/v22.23.5/bin:$PATH
node /tmp/pj/scripts/fetch-photo.mjs --root /tmp/pj/samples/디자인 \
  --design sky --name reading-hall.webp \
  --url "https://images.unsplash.com/photo-1749671232817-1f224147f0c9?w=2400&q=90&auto=format" \
  --source "https://unsplash.com/photos/a-grand-library-filled-with-books-and-tables-7JT9sSBsW_Y" \
  --author "Thomas Bormans"
```
- 결과: `<root>/<id>/images/<이름>.webp` (긴 변 1600px 이하, 품질 80), `<root>/사진-출처.md` 에 한 줄 추가, sha256 기록.
- `--dry` 를 붙이면 파일을 쓰지 않고 크기·라이선스만 봅니다.
- 같은 사진(해시)이 다른 디자인에 있으면 멈춥니다(겹침 금지). 같은 이름이면 `--force` 가 필요합니다.
- 다 받은 뒤에는 폴더를 맥으로 옮깁니다(`scp -r`). 맥의 `samples/디자인/` 과 파일 목록이 같은지 확인합니다.
- 받은 뒤 **사진을 직접 한 번 봅니다**(얼굴 규칙, 7장 2).

### 2-3. 사진 개수

디자인 블록이 쓰는 사진 자리(메인배너 사진, 갤러리 사진 목록, 학원 사진 목록)를 채울 만큼. 검사 최소는 4장, 파일럿은 5~7장입니다. 사진이 부족하면 같은 종류의 사진을 여러 장 찾아 받으세요(디자인 안에서도 같은 사진을 두 번 쓰지 않습니다).

## 3. 사진 얼굴 규칙

- **얼굴이 크게 나오는 사진은 쓰지 않습니다.** 얼굴이 사진 높이의 약 1/4 보다 크게, 또렷하게 보이면 제외합니다.
- 사람이 나와도 되는 경우: 뒷모습, 옆얼굴 작게, 손·발·신발·칠판·책상만 보이는 장면.
- **강사 프로필**은 얼굴 사진이 없으므로 `카드: 3`(글 카드, 사진 없음)을 쓰거나 손·칠판 사진으로 대신합니다. 가짜 얼굴을 만들거나 실제 사람 사진을 쓰지 않습니다.
- 받은 뒤 확인: 큰 사진 몇 장을 `contact sheet` 로 묶어 한 번에 봅니다(개발서버에서 Pillow 로 만든 뒤 맥으로 가져와 보기).

## 4. 라이선스·출처

- 쓰는 사진은 **Unsplash License**(상업 사용 가능, 출처 표기 의무 없음)만. 출처는 `사진-출처.md` 한 줄(디자인·파일·원본 주소·작성자·라이선스·크기·sha256)에 적습니다. `fetch-photo.mjs` 가 자동으로 적습니다.
- 원본 주소는 `unsplash.com` 사진 페이지 주소여야 합니다(검사함).
- 라이선스가 헷갈리는 사진(Unsplash+ 유료, 퍼블릭 도메인과 섞인 것, Getty·Shopify·Burst 등 다른 사이트)은 쓰지 않습니다.

## 5. 겹침 금지

- 디자인 59개 전체에서 **같은 사진 한 장도 두 번 쓰지 않습니다**(검사: sha256). 첫 화면 예시(`samples/첫화면`)의 사진과도 겹치지 않습니다.
- 받은 뒤 `fetch-photo.mjs` 가 겹침을 막지만, 손으로 옮긴 파일은 검사 명령으로 확인하세요.

## 6. 가상 정보 주의

- 학원 이름: 실제 학원 이름과 같지 않게 조합해 씁니다(예: 셈결수학학원, 하늘말터 영어학원). 다른 디자인과도 겹치지 않아야 합니다(검사).
- 전화: `0x-555-xxxx` 형식만. 주소: 끝에 `(예시 주소)` 를 붙입니다. 교통 안내도 `(예시 위치)`.
- 후기 이름: `중2 학부모 ○○○님`처럼 가림. 실제 사람 이름·실제 후기 문구를 쓰지 않습니다.
- 실적 숫자·수강료는 예시 값입니다. 실제 기관 수치를 옮기지 않습니다.
- 영상 링크는 넣지 않습니다(실제 영상이 연결될 수 있음).

## 7. 검사 명령

```bash
cd packages/site-builder
node --test test/examples.test.js                 # 지금 완료된 것만 엄격하게, 나머지는 '미완료 목록'으로만
EXAMPLES_STRICT=1 node --test test/examples.test.js   # 59개 전부 완료됐는지 (마지막 정리 때 켜기)
node --test                                        # 패키지 전체 (1289개 이상 통과해야 함)
```
검사하는 것: 메타 형식과 메뉴 수(규모), 입력 검사·그리기(빈 영역 경고 0), 전화·주소 형식, 학원 이름·메인배너 제목 겹침, 메뉴 링크가 실제 페이지/앵커로 이어짐, 사진 자리 비어 있음, images/ 파일과 쓰는 곳이 같음(빠짐·남음 없음), webp·긴 변 1600px 이하, 사진 겹침(sha256), 출처 표 형식·해시.

편집 화면을 직접 열어 보려면 `cd packages/site-builder && node src/cli.js edit` (127.0.0.1:4174). 디자인 썸네일을 누르면 예시가 미리보기로 나오고, ‘이 디자인 쓰기’로 적용됩니다.

## 8. 편집 화면 연결 (이미 되어 있음, 바꿀 때만 읽기)

- 미리보기·적용 로직: `packages/site-builder/editor/core.js` 의 `designPreviews`, `designApply`, `exampleApplied`. 예시 읽기: `editor/examples.js`.
- 예시가 있는 디자인은 **학원 정보·페이지·사진까지 통째로** 바뀝니다. 스타일과 모양 번호는 디자인 것을 씁니다. 디자인의 `영역순서`(샘플 글이 든 props)는 예시가 있으면 쓰지 않습니다.
- 직접 고친 내용이 있으면 바꾸기 전에 확인을 받습니다(LayoutWarning 과 같은 흐름). 기본값 그대로면 확인 없이 바뀝니다.
- 예시 사진은 미리보기에서 `/api/editor/design-sample?id=…&name=images/…` 로 나오고, 적용하면 사용자의 사진 자리(`images/`)에 복사됩니다.
- 예시 폴더를 바꾼 뒤에는 **편집 서버를 다시 켜야** 반영됩니다(예시 파일을 메모리에 한 번 읽어 둡니다).

**두 editor 폴더 동기화**: 화면 파일(`editor/public/`)을 고치면 반드시 같은 내용을 `apps/web/public/editor/` 에도 옮깁니다.
```bash
cp packages/site-builder/editor/public/* apps/web/public/editor/   # 하위 폴더 없음
diff -rq packages/site-builder/editor/public apps/web/public/editor   # 아무것도 안 나와야 함
```

## 9. 커밋 전 확인

1. `cd packages/site-builder && node --test` (전체)
2. `diff -rq packages/site-builder/editor/public apps/web/public/editor` (같음)
3. `apps/web` 의 `tsc --noEmit` (패키지 설치가 필요하면 개발서버에서)
4. 커밋 메시지에 디자인 id 와 작업 내용을 적습니다. 예: `T-236: sky 예시 완성 (영어, 작은 5메뉴, 사진 7장)`
