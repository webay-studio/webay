#!/usr/bin/env bash
# 개발 서버(psedu@124.63.118.168) docker 에서 (1) 디자인 59개 섹션 미리보기, (2) 레거시 모양 1,115개 부품·미리보기를 만든다. 맥에서는 그리지 않는다.
# 사용: packages/site-builder/parts/run-legacy-dev.sh <결과를 받을 맥 폴더> [webay 작업 폴더]
#  - 커밋된 내용(HEAD 의 packages/site-builder)을 보낸다 (한글 폴더 이름이 NFD 로 바뀌면 그림이 빈다). 먼저 commit 한다.
#  - 결과 받는 폴더 안에 out/previews (그림), out/parts (legacy/, legacy-index.json, images/, 실패 목록) 가 생긴다.
#  - LEGACY_ONLY=사진 처럼 주면 레거시 중 그 종류만 다시 만든다 (디자인 미리보기 생략, 고친 종류만 덮어쓸 때).
#  - 미리보기 그림만 크게 다시 찍기 (부품 JSON·library.json 은 건드리지 않음, 결과 폴더엔 previews/legacy 만 의미 있음):
#      THUMBS_ONLY=1 THUMB_W=720 THUMB_MAX_H=1080 LEGACY_ONLY=사진 run-legacy-dev.sh <폴더>
#    (LEGACY_ONLY 를 생략하면 전 종류를 다시 찍는다. 디자인 미리보기는 이 모드에서 만들지 않는다.)
#  - 컨테이너 t286-legacy-<시각> (--memory 3g --cpus 2). 끝나면 컨테이너와 서버 임시 폴더를 지운다.
set -euo pipefail
LEGACY_ONLY="${LEGACY_ONLY:-}"; THUMBS_ONLY="${THUMBS_ONLY:-}"; THUMB_W="${THUMB_W:-}"; THUMB_MAX_H="${THUMB_MAX_H:-}"
DEST="${1:?결과 받을 맥 폴더를 적어 주세요}"
HERE="$(cd "$(dirname "$0")" && pwd)"
WEBAY="${2:-$(cd "$HERE/../../.." && pwd)}"
HOST="psedu@124.63.118.168"
SSH="${SSH:-ssh $HOST}"   # 개발 서버 안에서 바로 돌릴 때는 SSH="sh -c"
RUN="t286-legacy-$(date +%H%M%S)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

git -C "$WEBAY" archive HEAD packages/site-builder | tar -x -C "$TMP"
tar -C "$TMP" -cf - packages | $SSH "rm -rf /home/psedu/$RUN && mkdir -p /home/psedu/$RUN/work /home/psedu/$RUN/out && tar -C /home/psedu/$RUN/work -xf -"
$SSH "docker run --rm --name $RUN --memory=3g --cpus=2 -v /home/psedu/$RUN/work:/work -v /home/psedu/$RUN/out:/work/out node:24-bookworm sh -c '
  set -e
  apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends chromium webp fonts-noto-cjk ca-certificates >/dev/null
  mkdir -p /work/pw && cd /work/pw && npm i --silent playwright-core >/dev/null 2>&1
  cd /work
  export PLAYWRIGHT_CORE=/work/pw/node_modules/playwright-core/index.js CHROME=/usr/bin/chromium CWEBP=cwebp WEBP_Q=60
  mkdir -p /work/out/previews /work/out/parts
  if [ -z \"$LEGACY_ONLY\" ] && [ -z \"$THUMBS_ONLY\" ]; then echo [1/2] 디자인 59개 미리보기; node packages/site-builder/parts/make-previews.mjs --out /work/out/previews; fi
  echo [2/2] 레거시 모양
  node packages/site-builder/parts/make-legacy.mjs --out /work/out/parts --previews /work/out/previews ${LEGACY_ONLY:+--only $LEGACY_ONLY} ${THUMB_W:+--thumb-width $THUMB_W} ${THUMB_MAX_H:+--thumb-max-h $THUMB_MAX_H} ${THUMBS_ONLY:+--thumbs-only}
  echo LEGACY_EXIT=\$?'"
mkdir -p "$DEST"
$SSH "tar -C /home/psedu/$RUN -cf - out" | tar -C "$DEST" -xf -
# 컨테이너(root)가 만든 파일은 서버 사용자가 못 지우므로 같은 이미지로 지운다
$SSH "docker run --rm -v /home/psedu/$RUN:/w node:24-bookworm sh -c 'rm -rf /w/* /w/.[!.]* 2>/dev/null; true'; rm -rf /home/psedu/$RUN; echo 정리 끝"
