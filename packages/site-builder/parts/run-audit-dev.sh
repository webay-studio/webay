#!/usr/bin/env bash
# 개발 서버(psedu@124.63.118.168) docker 에서 레거시 모양 깨짐 점검(audit-legacy.mjs)을 돌리고 결과를 받는다. 맥에서 chromium 을 돌리지 않는다.
# 사용: packages/site-builder/parts/run-audit-dev.sh <결과를 받을 폴더> [webay 작업 폴더]
#   AUDIT_ARGS="--only 사진,header" 로 범위를 준다 (생략하면 1,114개 전부, 폭 1440·390, 종류별 모아 보기 포함)
#   PULL_SHOTS=1 이면 부품별 캡처(shots/<폭>/*.png)도 받는다 (기본은 제외: 용량이 크다).
#   SSH="sh -c" 를 주면 개발 서버 안에서 바로 돈다 (ssh 를 거치지 않음). 기본은 맥에서 ssh 로 보낸다.
#  - 웹 작업 폴더의 HEAD 에 있는 packages/site-builder 를 보낸다 (먼저 commit 한다).
#  - 컨테이너 t312-audit-<시각> (--memory=3g --cpus=2). 끝나면 컨테이너와 서버 임시 폴더를 지운다.
set -euo pipefail
DEST="${1:?결과 받을 폴더를 적어 주세요}"
HERE="$(cd "$(dirname "$0")" && pwd)"
WEBAY="${2:-$(cd "$HERE/../../.." && pwd)}"
HOST="psedu@124.63.118.168"
SSH="${SSH:-ssh $HOST}"
AUDIT_ARGS="${AUDIT_ARGS:-}"
RUN="t312-audit-$(date +%H%M%S)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

git -C "$WEBAY" archive HEAD packages/site-builder | tar -x -C "$TMP"
tar -C "$TMP" -cf - packages | $SSH "rm -rf /home/psedu/$RUN && mkdir -p /home/psedu/$RUN/work /home/psedu/$RUN/out && tar -C /home/psedu/$RUN/work -xf -"
$SSH "docker run --rm --name $RUN --memory=3g --cpus=2 -v /home/psedu/$RUN/work:/work -v /home/psedu/$RUN/out:/work/out node:24-bookworm sh -c '
  set -e
  apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends chromium fonts-noto-cjk ca-certificates >/dev/null
  mkdir -p /work/pw && cd /work/pw && npm i --silent playwright-core >/dev/null 2>&1
  cd /work
  export PLAYWRIGHT_CORE=/work/pw/node_modules/playwright-core/index.js CHROME=/usr/bin/chromium
  node packages/site-builder/parts/audit-legacy.mjs --out /work/out $AUDIT_ARGS
  echo AUDIT_EXIT=\$?'"
mkdir -p "$DEST"
EXCL=""
[ -n "${PULL_SHOTS:-}" ] || EXCL="--exclude=./shots"
$SSH "tar -C /home/psedu/$RUN/out $EXCL -cf - ." | tar -C "$DEST" -xf -
# 컨테이너(root)가 만든 파일은 서버 사용자가 못 지우므로 같은 이미지로 지운다
$SSH "docker run --rm -v /home/psedu/$RUN:/w node:24-bookworm sh -c 'rm -rf /w/* /w/.[!.]* 2>/dev/null; true'; rm -rf /home/psedu/$RUN; echo 정리 끝"
