#!/usr/bin/env bash
# 개발 서버(psedu@124.63.118.168)의 figcraft 웹 빌드를 apps/web/public/figcraft/ 로 가져온다.
# 빌드(wasm 약 28MB)와 fonts/ 는 git 에 넣지 않는다 (.gitignore 의 apps/web/public/figcraft/).
#
# 사용법:
#   apps/web/scripts/fetch-figcraft.sh [서버의 빌드 폴더]
#   기본값: ~/t266/merge/dist/web
#   시험용 사본: apps/web/scripts/fetch-figcraft.sh ~/t264/figcraft/dist/web
#
# 환경변수 FIGCRAFT_HOST 로 서버 주소를 바꿀 수 있다 (기본 psedu@124.63.118.168).
set -euo pipefail

HOST="${FIGCRAFT_HOST:-psedu@124.63.118.168}"
REMOTE_DIR="${1:-~/t266/merge/dist/web}"
HERE="$(cd "$(dirname "$0")" && pwd)"
DEST="$HERE/../public/figcraft"

mkdir -p "$DEST"
# index.html 이 있어야 제대로 가져온 것이다 (빈 폴더를 받아 두지 않도록 확인)
ssh -o BatchMode=yes "$HOST" "test -f $REMOTE_DIR/index.html" || {
  echo "서버에 $REMOTE_DIR/index.html 이 없어요. 빌드 폴더 경로를 확인해 주세요." >&2
  exit 1
}
rsync -az --delete "$HOST:$REMOTE_DIR/" "$DEST/"
echo "가져왔어요: $DEST ($(du -sh "$DEST" | cut -f1))"
