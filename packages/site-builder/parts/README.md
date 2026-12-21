# 부품 변환·점검 도구 (packages/site-builder/parts)

무거운 일(chromium·캡처)은 맥에서 하지 않고 개발 서버(psedu@124.63.118.168) docker 에서 돌린다 (메모리 3g·cpu 2).

## 깨짐 점검 (audit-legacy.mjs, T-312)

레거시 모양 1,114개(+1)를 빈 페이지에 한 섹션으로 그려 **1440·390 폭**에서 자동 검사하고 캡처한다.
그리는 기준: 편집기가 쓰는 렌더(`src/render.js`)로 만든 한 섹션짜리 사이트 — 레거시 부품은 이 DOM 에서 만들어지므로 여기서 깨진 것은 부품에서도 깨진다.

검사 항목(문제 종류 이름): 글 겹침 `overlap`, 글 잘림 `clip`, 가로 넘침 `overflow-x`, 틀 밖으로 나감 `out-of-frame`, 깨진·빈 사진 `empty-photo`, 사진 자리 빈 칸 `no-photo`, 깨진 글자(□·�) `broken-glyph`, 높이 0 `zero-height`, 보이는 칸 없음 `no-visible`, 빈 섹션 `empty-section`.

사용 (개발 서버 안에서 바로 — 맥이면 아래 run-audit-dev.sh 를 쓴다):
- 전체: `SSH="sh -c" packages/site-builder/parts/run-audit-dev.sh ~/t305-tool/shots/audit`
- 종류만: `AUDIT_ARGS="--only header" SSH="sh -c" packages/site-builder/parts/run-audit-dev.sh <폴더>` (종류 이름 또는 블록 종류 이름 `사진`, 쉼표로 여러 개)
- 부품 캡처까지 받기: `PULL_SHOTS=1 …` (기본은 shots/<폭>/*.png 를 받지 않음)
- 맥에서: `packages/site-builder/parts/run-audit-dev.sh <맥 폴더>` (ssh 로 개발 서버에 보냄)

결과 (`<폴더>/`):
- `result.json` — 부품×폭 한 줄씩 `{ id, kind, type, variant, width, problems:[…], memo:{…}, shot }`
- `summary.json` — 종류별 집계 · `summary.md` — 종류별 깨짐 건수표 (깨짐 부품 수/전체)
- `shots/<폭>/<id>.png` — 부품 캡처 · `contact/<종류>-<폭>-<순번>.png` — 종류별 모아 보기 (칸마다 id·문제)

직접 실행 (컨테이너 안, 작업 폴더 = packages/site-builder 의 상위):
`node packages/site-builder/parts/audit-legacy.mjs --out <폴더> [--only 사진,header] [--widths 1440,390] [--per-sheet 24] [--no-contact]`

## 썸네일 크게 다시 찍기 (make-legacy.mjs 옵션)

부품 카드 썸네일(`previews/legacy/<id>.webp`)은 기본 폭 360이라 작게 뭉개진다. 크게 다시 찍는다.
- 종류 하나만, 부품 JSON·library.json 은 건드리지 않음:
  `THUMBS_ONLY=1 THUMB_W=720 THUMB_MAX_H=1080 LEGACY_ONLY=사진 packages/site-builder/parts/run-legacy-dev.sh <폴더>`
- `THUMB_W`: 썸네일 폭(기본 360) · `THUMB_MAX_H`: 1440 폭 기준 세로 자르기(긴 부품은 위쪽만, 0 = 자르지 않음)
- 직접 실행: `node packages/site-builder/parts/make-legacy.mjs --thumbs-only --thumb-width 720 --thumb-max-h 1080 --only header --previews <폴더>`
- `--only` 는 블록 종류 이름(사진)과 종류 이름(header) 둘 다 받는다.

## 한 번 변환 (make-legacy.mjs / run-legacy-dev.sh) — 기존 그대로

- 전체: `packages/site-builder/parts/run-legacy-dev.sh <맥 폴더>` (커밋 후)
- 종류만: `LEGACY_ONLY=사진 packages/site-builder/parts/run-legacy-dev.sh <맥 폴더>`

## 알려진 것

- 하위메뉴탭-415 (보이는 칸이 없음): 415 모양은 탭 목록이 아니라 `props.항목` 을 읽는데, 변환 때 넣는 보기 값이 `탭` 뿐이라 항목이 비어 칸이 빈다. 보기 값에 `항목` 을 넣도록 고쳤다 (`make-legacy.mjs` 의 `sampleProps`).
