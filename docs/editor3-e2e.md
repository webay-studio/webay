# /editor3 e2e 실행 방법 (팀장용)

대상: `apps/web/e2e/editor3-full.mjs` — 템플릿 바꾸기 → 부품 넣기(누르기·끌어 놓기) → 올리기 → 올린 주소 열기.
1440·1280 두 화면에서 돈다. 1440 에서는 원본 디자인과도 비교한다.
셀렉터 목록은 `docs/editor3-testids.md` 를 본다.

## 어디서 돌리나
- **개발서버에서만** 돌린다: `psedu@124.63.118.168`. 맥·sv5(운영)에서는 돌리지 않는다.
- Supabase·Vercel·Blob 환경 변수는 스크립트가 자식 프로세스에서 지운다 (가짜 로그인 + 파일 저장소로만 돈다).

## 실행 순서 (개발서버)
```bash
ssh psedu@124.63.118.168
cd <webay 저장소 체크아웃 경로>        # 합쳐진 갈래(예: prism/9479/t-290-…)로 맞춘다
git fetch && git checkout <합친 갈래>
cd apps/web
pnpm install --frozen-lockfile
./scripts/fetch-figcraft.sh '<figcraft 웹 빌드 경로>'   # public/figcraft 에 빌드가 있어야 한다 (file.exportSiteHtml 포함)
SHOTS_DIR=$PWD/../../shots/<이번 번호> VIEWS=1440,1280 node e2e/editor3-full.mjs
```
- `DESIGN=c18` 이 기본. 여러 개는 `DESIGN=c18,black`.
- 크롬이 있으면 `CHROME_PATH=/path/to/chrome` 을 준다. 없으면 playwright 번들 브라우저를 쓴다.
- 끝나면 `next dev` 는 스크립트가 스스로 끈다.

## 결과물 (SHOTS_DIR)
- `editor3-before-<디자인>-<화면>.png` / `editor3-template-…` / `editor3-inserted-…` / `editor3-after-…` / `editor3-uploaded-…` : 전후 캡처
- `result-<디자인>-<화면>-summary.json` : 올린 주소, 저장 상태, 부품 수(library), 페이지 오류
- `result-<디자인>-1440.json`, `original-…`, `published-…` : 원본과 비교 (1440 만)
- `next.log` : 개발 서버 로그

## 통과 기준
- 템플릿 바꾸기: "바꿨어요" 가 나온다. 취소하면 바뀌지 않는다.
- 부품 넣기: 머리글·바닥글·첫 화면(끌어 놓기)·기본 요소가 "넣었어요".
- 올리기: 주소가 나오고, 올린 주소가 200 으로 열리며 레거시 부품 글이 들어 있다.
- 저장 상태: 마지막 상태에 "저장 실패" 나 "새로고침" 이 없다.
- 부품 목록: 라이브러리가 1,000개를 넘어야 한다 (`LIBRARY_MIN`). 템플릿은 현재 59개다.

## 자주 나는 문제
- `figcraft 빌드에 file.exportSiteHtml 명령이 없어요` → `fetch-figcraft.sh` 를 최신 빌드로 다시 가져온다.
- 셀렉터를 못 찾음 → 새 UI 에 `docs/editor3-testids.md` 의 testid 가 있는지 본다.
- 올리기 실패 → `result-…` 의 브라우저 오류와 `next.log` 를 본다.
