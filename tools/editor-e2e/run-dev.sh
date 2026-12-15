#!/usr/bin/env bash
# 개발 서버(psedu@124.63.118.168) docker 에서 편집 화면 시험틀을 돌린다. 맥에서는 실행하지 않는다.
# 사용: tools/editor-e2e/run-dev.sh <결과를 받을 맥 폴더> [webay 작업 폴더]
#  - 웹 작업 폴더(기본 .prism/worktrees/webay-t218)의 HEAD 에 있는 packages/site-builder 를 그대로 보낸다.
#  - 컨테이너: t228-<시각> (--memory 2g --cpus 2). 끝나면 컨테이너와 서버 임시 폴더를 지운다. 다른 컨테이너는 건드리지 않는다.
set -euo pipefail
DEST="${1:?결과 받을 맥 폴더를 적어 주세요}"
HERE="$(cd "$(dirname "$0")" && pwd)"
WEBAY="${2:-/Users/byoungyoonlee/Prism/myTeam/.prism/worktrees/webay-t218}"
HOST="psedu@124.63.118.168"
RUN="t228-before-$(date +%H%M%S)"
BROWSER="${BROWSER:-debian}"   # debian(기본: apt chromium) | bundled(Playwright 번들 chromium)
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

git -C "$WEBAY" archive HEAD packages/site-builder | tar -x -C "$TMP"
mkdir -p "$TMP/harness" && cp "$HERE/run.mjs" "$TMP/harness/"
tar -C "$TMP" -cf - packages harness | ssh "$HOST" "rm -rf /home/psedu/$RUN && mkdir -p /home/psedu/$RUN && tar -C /home/psedu/$RUN -xf -"
ssh "$HOST" "docker create -e BROWSER=$BROWSER --name $RUN --memory=2g --cpus=2 node:24-bookworm sh -c '
  set -e
  apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends chromium fonts-noto-cjk ca-certificates >/dev/null
  mkdir -p /work/pw && cd /work/pw && npm i --silent playwright-core >/dev/null 2>&1
  CH=/usr/bin/chromium
  if [ "$BROWSER" = bundled ]; then cd /work/pw && npx --yes playwright-core install --with-deps chromium >/tmp/install.log 2>&1; CH=\$(node -e \"console.log(require(\\\"playwright-core\\\").chromium.executablePath())\"); fi
  cd /work && PW_DIR=/work/pw CHROME=\$CH node harness/run.mjs --sb /work/packages/site-builder --out /work/out
  echo HARNESS_EXIT=\$?' >/dev/null"
ssh "$HOST" "docker cp /home/psedu/$RUN/. $RUN:/work/ && docker start $RUN >/dev/null"
echo "컨테이너 $RUN 실행 중 (apt·브라우저 설치 때문에 몇 분 걸려요)"
ssh "$HOST" "docker wait $RUN >/dev/null"
ssh "$HOST" "docker logs $RUN 2>&1 | tail -80" || true
mkdir -p "$DEST"
ssh "$HOST" "docker cp $RUN:/work/out /home/psedu/$RUN/out && tar -C /home/psedu/$RUN -cf - out" | tar -C "$DEST" -xf - --strip-components=1
ssh "$HOST" "docker rm -f $RUN >/dev/null; rm -rf /home/psedu/$RUN; echo 정리 끝"
echo "결과: $DEST"
