#!/usr/bin/env bash
# 개발 서버(psedu@124.63.118.168) docker 에서 부품 미리보기 그림(섹션마다 webp)을 만든다. 맥에서는 돌리지 않는다.
# 사용: packages/site-builder/parts/run-previews-dev.sh <결과를 받을 맥 폴더> [webay 작업 폴더]
#  - 커밋된 내용(HEAD 의 packages/site-builder)을 보낸다: 샘플 폴더 이름이 한글 NFD 로 바뀌면 빈 그림이 나오므로 먼저 commit 한다.
#  - 컨테이너 t274-previews-<시각> (--memory 3g --cpus 2). 끝나면 컨테이너와 서버 임시 폴더를 지운다.
set -euo pipefail
DEST="${1:?결과 받을 맥 폴더를 적어 주세요}"
HERE="$(cd "$(dirname "$0")" && pwd)"
WEBAY="${2:-$(cd "$HERE/../../.." && pwd)}"
HOST="psedu@124.63.118.168"
RUN="t274-previews-$(date +%H%M%S)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

git -C "$WEBAY" archive HEAD packages/site-builder apps/web/public/figcraft/fonts | tar -x -C "$TMP"
tar -C "$TMP" -cf - packages apps | ssh "$HOST" "rm -rf /home/psedu/$RUN && mkdir -p /home/psedu/$RUN/work && tar -C /home/psedu/$RUN/work -xf -"
ssh "$HOST" "docker create --name $RUN --memory=3g --cpus=2 node:24-bookworm sh -c '
  set -e
  apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends chromium webp fonts-noto-cjk ca-certificates >/dev/null
  mkdir -p /work/pw && cd /work/pw && npm i --silent playwright-core >/dev/null 2>&1
  cd /work && PLAYWRIGHT_CORE=/work/pw/node_modules/playwright-core/index.js CHROME=/usr/bin/chromium CWEBP=cwebp WEBP_Q=\${WEBP_Q:-60} node packages/site-builder/parts/make-previews.mjs --out /work/out
  echo PREVIEW_EXIT=\$?' >/dev/null"
ssh "$HOST" "docker cp /home/psedu/$RUN/work $RUN:/ && docker start -a $RUN" || true
mkdir -p "$DEST"
ssh "$HOST" "docker cp $RUN:/work/out /home/psedu/$RUN/out && tar -C /home/psedu/$RUN -cf - out" | tar -C "$DEST" -xf -
ssh "$HOST" "docker rm -f $RUN >/dev/null; rm -rf /home/psedu/$RUN; echo 정리 끝"
