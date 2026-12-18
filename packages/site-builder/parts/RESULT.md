# 부품 변환기·넣기 패널 결과 (T-270)

작업: 디자인 59개 섹션을 1440 폭 브라우저에서 재서 figcraft 부품(auto layout)으로 바꾸고, 시험용 figcraft 웹 빌드에 실제로 넣어 본 결과.

## 한 줄 결과
**일부만 됐어요.** 59개 디자인 부품 생성은 전부 성공(실패 0). 넣기 시험은 3개 디자인(charcoal·c01·black)·23개 섹션에서 명령 실패 0. 1440 폭은 확인했고, 390 폭 자연스러운 쌓임은 안 됐다(아래).

## 59개 부품 생성
- 명령: `node packages/site-builder/parts/make-parts.mjs` (빌드 때 1회). 결과: `apps/web/public/builder/parts/<디자인>.json`, `index.json`, `images/`.
- 실패 목록: `apps/web/public/builder/parts/_failures.json` → **빈 목록(0건)**.
- 디자인 목록 화면에는 이름·개수를 쓰지 않는다 (대표색·보조색 견본만).

## 글·사진·링크 비교 (원본 DOM / 부품 / figcraft에 넣은 결과)
원본 셈: 글 덩이(글이 있는 가장 안쪽 블록), 사진(img), 링크(a[href]). 부품·넣은 결과는 변환기가 만든 노드 수.

| 디자인 | 섹션 | 글 원본 | 글 부품 | 글 넣음 | 사진 원본 | 사진 부품 | 사진 넣음 | 링크 원본 | 링크 부품 | 링크 넣음 | 실패 |
|---|---|---|---|---|---|---|---|---|---|---|---|

| **합계** | | **188** | **201** | **201** | **10** | **10** | **10** | **38** | **38** | **38** | **0** |

- 사진·링크는 원본과 맞는다. 글은 부품이 원본보다 조금 많은 곳이 있다(예: c01 상단메뉴 10→13, 공지소식 6→9): 글과 블록 자식이 섞인 칸에서 글 조각을 따로 세기 때문. 글 내용이 빠진 곳은 없다.
- 넣기 명령은 figcraft 웹 빌드(개발 서버 `~/t264/figcraft/dist/web` 사본, `?control`)에 `frame.create`·`text.create`·`file.import`·`proto.interaction.add`(openUrl)·`text.style`(hyperlink)로 넣었다.

## 캡처
- `shots/charcoal-1440.png`, `shots/c01-1440.png`, `shots/black-1440.png`: 1440 폭으로 넣은 결과(글꼴 Pretendard, 사진 실제 파일).
- `shots/*-390.png`: 틀을 390으로 줄인 것. **잘 안 됐다** — 가로 줄 안 칸과 절대 배치 칸이 고정 폭이라 넘친다.

## 남은 일 (다음 작업자용)
1. 390 쌓임: 가로 줄 안의 글·사진을 줄 폭에 맞춰 fill/wrap 하거나, 390 기준으로 세로 쌓임 부품을 따로 만들기.
2. 글 세기 차이(위 표): 글과 블록 자식이 섞인 칸을 한 덩이로 묶는 규칙.
3. 글 정렬(가운데 맞춤)·글자 간격은 넣었지만 원본과 나란히 비교한 화면은 아직 없다.
4. 끌어 놓기는 하지 않았다(카드 범위 밖).

---

# 레거시 모양 부품 변환 + 통합 목록 (T-286)

작업: 예전 블록 조립기의 모양 **1,115개**(블록 종류 42개, `src/blocks/` 레지스트리 기준)를 모양마다 1440 폭으로 그려 figcraft 부품(auto layout)과 미리보기 그림으로 바꾸고, 디자인 59개 섹션 377개와 함께 **한 목록**(`parts/library.json`)으로 묶었다.

## 한 줄 결과
**됐어요.** 레거시 1,115개 중 **1,114개 변환 성공, 1개 실패**(하위메뉴탭-415). 디자인 섹션 377개는 전부 kind·미리보기가 붙었다(목록 1,491개, 그림 1,491개 모두 있음). 변환은 개발 서버(docker)에서 했다.

## 어디서 보나
- 통합 목록: `apps/web/public/builder/parts/library.json` ← 패널은 이 파일 하나만 읽으면 된다.
- 레거시 부품: `apps/web/public/builder/parts/legacy/<종류>-<모양번호>.json` (1,114개)
- 레거시 색인: `apps/web/public/builder/parts/legacy-index.json` (1,114개)
- 레거시 실패 목록: `apps/web/public/builder/parts/legacy/_failures.json` (1건: 하위메뉴탭-415, 이유 아래)
- 디자인 부품: `apps/web/public/builder/parts/<디자인>.json` (기존 그대로, 59개), 디자인 색인 `parts/index.json` (기존 그대로)
- 미리보기: `apps/web/public/builder/previews/<디자인>/<섹션 번호>.webp` (디자인 377장), `previews/legacy/<종류>-<모양번호>.webp` (레거시 1,114장). 폭 360, webp.
- 아이콘 그림: `parts/images/icon-lg*.png` (레거시 부품이 가리킨다), 사진 `parts/images/` 기존 그대로.

## 통합 목록 형식 (`parts/library.json`)
```json
{
  "format": "figcraft-parts-library/1",
  "base": "apps/web/public/builder/ 기준 상대 경로 (part, preview)",
  "kinds": [{ "kind": "header", "label": "머리글" }, ...],
  "counts": { "total": 1491, "design": 377, "legacy": 1114, "withPreview": 1491 },
  "items": [
    { "id": "charcoal-0", "source": "design", "design": "charcoal", "si": 0,
      "type": "상단메뉴", "kind": "header", "kindLabel": "머리글",
      "part": "parts/charcoal.json", "partIndex": 0, "preview": "previews/charcoal/0.webp" },
    { "id": "메인배너-42", "source": "legacy", "design": null, "variant": 42,
      "type": "메인배너", "kind": "hero", "kindLabel": "첫 화면",
      "part": "parts/legacy/메인배너-42.json", "partIndex": 0, "preview": "previews/legacy/메인배너-42.webp" }
  ]
}
```
- `part` 의 파일을 열어 `sections[partIndex]` 가 그 부품이다. (디자인 부품 파일은 섹션 여러 개를 담고, 레거시 부품 파일은 섹션 1개를 담는다. 둘 다 `root` 가 figcraft 부품 트리.)
- `preview` 가 `null` 이면 그림이 없는 것 (지금은 없음).
- `kind` 종류: header 머리글 · hero 첫 화면 · intro 소개 · features 특장점 · curriculum 과정·안내 · results 합격 실적 · reviews 후기 · gallery 갤러리·영상 · resources 자료실 · notice 공지 · contact 문의 · location 찾아오기 · faq 자주 묻는 질문 · steps 절차 · band 띠 · shortcut 바로가기 · footer 바닥글 · basic 기본 요소(제목·본문·사진·버튼·전화·주소·로고) · etc 기타. 블록 종류 → kind 표는 `parts/kinds.js`.
- 종류 이름(`type`)은 블록 종류 그대로 둔다 (패널에 보일 글은 화면 쪽이 `block-info.js` 같은 표로 고른다).

## 변환 방법 (T-270과 같은 방법)
- 레거시: `parts/make-legacy.mjs` — 모양 하나를 한 섹션짜리 사이트로 만들어(첫화면 샘플의 색·글꼴) 1440 폭에서 재고, `extract.js` + `layout.js` 로 부품을 만든다. 원자 블록(제목·본문·버튼·전화·로고·사진)은 글·그림을 넣어 그린다. 기본으로 숨는 블록(상담 폼·채용 폼)은 보이게 한다.
- 디자인 미리보기: `parts/make-previews.mjs` (그대로, 377장).
- 목록: `parts/build-library.mjs` (JSON 만 합치므로 맥에서 돌려도 된다).
- 실행: `packages/site-builder/parts/run-legacy-dev.sh <받을 맥 폴더>` — 개발 서버 docker 에서 미리보기·레거시를 만들고 결과를 받는다. 종류 하나만 다시 만들 때는 `LEGACY_ONLY=사진 run-legacy-dev.sh <폴더>`.
- 실행 순서: 커밋 → `run-legacy-dev.sh` → 결과를 `apps/web/public/builder/` 에 넣기 → `node packages/site-builder/parts/build-library.mjs`.

## 실패와 이유
- `하위메뉴탭-415`: 이 모양은 페이지 목록에서 탭을 만든다. 한 페이지짜리 견본에서는 탭이 없어 내용이 빈 칸으로 나온다. 실패 목록에 그대로 남겼다. (여러 페이지 견본에서 다시 만들면 될 것으로 보이나 확인하지 않았다.)
- 처음 돌린 결과에서 있던 실패(상담폼·채용폼 38+6개: 기본 숨김이라 빈 섹션, 원자 블록 9개: 글·그림 없어 빈 칸)는 `show: true` 와 보기 글·그림을 넣어 고쳤다. 원자 중 사진은 그림이 없어 빈 그림이 나와서 보기 그림을 넣고 다시 만들었다.

## 확인한 것 / 확인 안 한 것
- 확인: 1,114개 모두 부품 파일·미리보기 파일이 있고, 통합 목록의 `partIndex` 가 부품 파일의 `si` 와 맞는다(377개 검사, 어긋남 0). 디자인 미리보기 377장 실패 0.
- 확인 안 함: 레거시 부품을 실제 figcraft 에 넣어 본 것 (넣기 시험 안 함), 390 폭, 색 바꾼 디자인별 레거시 모양 (레거시는 첫화면 샘플의 색 하나로 그렸다).
- 미리보기 주의: 원자 블록(제목·본문·버튼·전화 등)은 글 한 줄 높이의 얇은 띠로 나온다. 크기가 작은 모양이 여럿 있다(본문·버튼 등).

## 남은 일
1. 하위메뉴탭-415: 여러 페이지 견본에서 다시 만들기.
2. 레거시 부품을 figcraft 에 넣어 보고 원본과 나란히 비교 (T-270 의 넣기 시험처럼).
3. 390 폭 쌓임 (T-270 남은 일 1번과 같음).
