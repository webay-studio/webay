#!/usr/bin/env bash
# 개발 서버(psedu@124.63.118.168) docker 에서 소개 화면 썸네일·모아 보기 그림을 만든다. 맥에서는 실행하지 않는다.
# 사용: tools/editor-e2e/run-thumb-dev.sh <결과를 받을 맥 폴더> [webay 작업 폴더] [모드: all|thumbs|cards|sheets|names]
#  - 웹 작업 폴더(기본 이 저장소)의 HEAD 에 있는 packages/site-builder 를 그대로 보낸다(작업 중인 파일이 아니라 커밋된 내용).
#  - 컨테이너: t236-thumb-<시각> (--memory 3g --cpus 2). 끝나면 컨테이너와 서버 임시 폴더를 지운다. 다른 컨테이너는 건드리지 않는다.
set -euo pipefail
DEST="${1:?결과 받을 맥 폴더를 적어 주세요}"
HERE="$(cd "$(dirname "$0")" && pwd)"
WEBAY="${2:-$(cd "$HERE/../.." && pwd)}"
MODE="${3:-all}"
HOST="psedu@124.63.118.168"
RUN="t236-thumb-$(date +%H%M%S)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# 커밋본(HEAD)을 보낸다. 작업 폴더를 tar 로 그대로 보내면 macOS 의 한글 폴더 이름(NFD)이 달라져 예시를 못 찾는다(빈 미리보기). 그래서 먼저 commit 한다.
git -C "$WEBAY" archive HEAD packages/site-builder apps/web/public/figcraft/fonts | tar -x -C "$TMP"
mkdir -p "$TMP/harness" && cp "$HERE/thumb-render.mjs" "$TMP/harness/"
tar -C "$TMP" -cf - packages apps harness | ssh "$HOST" "rm -rf /home/psedu/$RUN && mkdir -p /home/psedu/$RUN && tar -C /home/psedu/$RUN -xf -"
ssh "$HOST" "docker create --name $RUN --memory=3g --cpus=2 node:24-bookworm sh -c '
  set -e
  apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends chromium webp fonts-noto-cjk ca-certificates >/dev/null
  mkdir -p /work/pw && cd /work/pw && npm i --silent playwright-core >/dev/null 2>&1
  cd /work && WEBP_Q=${WEBP_Q:-60} PW_DIR=/work/pw CHROME=/usr/bin/chromium node harness/thumb-render.mjs --sb /work/packages/site-builder --out /work/out --mode $MODE
  echo HARNESS_EXIT=\$?' >/dev/null"
ssh "$HOST" "docker cp /home/psedu/$RUN/. $RUN:/work/ && docker start -a $RUN" || true
ssh "$HOST" "docker logs $RUN 2>&1 | tail -40" || true
mkdir -p "$DEST"
ssh "$HOST" "docker cp $RUN:/work/out /home/psedu/$RUN/out && tar -C /home/psedu/$RUN -cf - out" | tar -C "$DEST" -xf - --strip-components=1
ssh "$HOST" "docker rm -f $RUN >/dev/null; rm -rf /home/psedu/$RUN; echo 정리 끝"
echo "결과: $DEST"
