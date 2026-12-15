# 편집 화면 눌러 보는 시험틀 (Playwright)

편집 화면(webay `packages/site-builder/editor`)을 실제 브라우저로 띄워 **클릭·입력·탭**으로 시나리오를 돌립니다.
로그인 없이 `editor/server.js`를 임시 폴더에 띄워 쓰므로 계정이 필요 없습니다. 1440·390 두 폭을 돌립니다.

시나리오: 글 고치기 → 굵게 → 저장 → 다시 열기 / 사진 넣기 / 항목 지우기·되돌리기 / ＋ 항목 추가 / 더보기 메뉴 / 내보내기 파일에 편집 흔적 없음.
실패해도 끝까지 가며, 실패 장면은 `fail-N.png`로 남기고 `result.json`의 `checks`에 적습니다.

## 개발 서버에서 한 줄로 돌리기 (권장)

맥에서 실행하지 않습니다. 개발 서버 `psedu@124.63.118.168`의 docker 컨테이너(`t228-before-<시각>`, `--memory=2g --cpus=2`)에서 돕니다. 끝나면 컨테이너와 서버 임시 폴더를 지웁니다.

```bash
tools/editor-e2e/run-dev.sh shots/t228/before
```

- 첫 인자: 결과(`shots/`, `result.json`, 내보낸 파일)를 받을 맥 폴더.
- 둘째 인자(선택): webay 작업 폴더 (기본 `.prism/worktrees/webay-t218`). 그 폴더의 **HEAD**에 있는 `packages/site-builder`를 보냅니다(작업 중인 파일이 아니라 커밋된 내용).
- 컨테이너 안에서 `apt`로 chromium·fonts-noto-cjk를 깔고, `playwright-core`를 npm으로 받아 `run.mjs`를 돌립니다. 설치 때문에 몇 분 걸립니다.

## 서버에서 직접 돌리기 (컨테이너 안)

```bash
node tools/editor-e2e/run.mjs --sb <webay의 packages/site-builder 폴더> --out <결과 폴더> [--widths 1440,390]
```

- `PW_DIR`: `playwright-core`가 설치된 폴더 (없으면 현재 폴더에서 찾음).
- `CHROME`: 크롬 실행 파일 (기본 `/usr/bin/chromium`).
- 결과: `<out>/result.json`, `<out>/shots/<폭>-*.png`, `<out>/export-<폭>/` (내보낸 파일).

## 파일

- `run.mjs` — 시험 본체 (시나리오·검사·캡처).
- `run-dev.sh` — 개발 서버 docker로 보내 돌리고 결과를 받아 정리.
- 결과 기록: `docs/t228/before.md` (지금 상태의 문제 목록), 캡처: `shots/t228/before/` (shots는 커밋하지 않음).
