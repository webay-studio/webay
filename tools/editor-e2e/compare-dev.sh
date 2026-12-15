#!/usr/bin/env bash
# 개발 서버(psedu@124.63.118.168) docker 에서 아임웹 대비 비교 그림을 만든다. 맥에서는 실행하지 않는다.
# 사용: tools/editor-e2e/compare-dev.sh <그림 폴더(compare-in)> <결과를 받을 맥 폴더>
# 컨테이너: t233-cmp-<시각>. 끝나면 컨테이너와 서버 임시 폴더를 지운다.
set -euo pipefail
IN="${1:?그림 폴더를 적어 주세요}"; DEST="${2:?결과 받을 맥 폴더를 적어 주세요}"
HERE="$(cd "$(dirname "$0")" && pwd)"
HOST="psedu@124.63.118.168"
RUN="t233-cmp-$(date +%H%M%S)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$TMP/in" && cp "$IN"/* "$TMP/in/" && cp "$HERE/compare.mjs" "$TMP/"
tar -C "$TMP" -cf - in compare.mjs | ssh "$HOST" "rm -rf /home/psedu/$RUN && mkdir -p /home/psedu/$RUN && tar -C /home/psedu/$RUN -xf -"
ssh "$HOST" "docker create --name $RUN --memory=2g --cpus=2 node:24-bookworm sh -c '
  set -e
  apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends chromium fonts-noto-cjk ca-certificates >/dev/null
  mkdir -p /work/pw && cd /work/pw && npm i --silent playwright-core >/dev/null 2>&1
  cd /work && PW_DIR=/work/pw CHROME=/usr/bin/chromium node compare.mjs --in /work/in --out /work/out
  echo CMP_EXIT=\$?' >/dev/null"
ssh "$HOST" "docker cp /home/psedu/$RUN/. $RUN:/work/ && docker start -a $RUN" || true
ssh "$HOST" "docker logs $RUN 2>&1 | tail -20" || true
mkdir -p "$DEST"
ssh "$HOST" "docker cp $RUN:/work/out /home/psedu/$RUN/out && tar -C /home/psedu/$RUN -cf - out" | tar -C "$DEST" -xf - --strip-components=1
ssh "$HOST" "docker rm -f $RUN >/dev/null; rm -rf /home/psedu/$RUN; echo 정리 끝"
rm -rf "$DEST/.work"
echo "결과: $DEST"
