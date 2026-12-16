#!/usr/bin/env bash
# 개발 서버(psedu@124.63.118.168)의 figcraft 웹 빌드를 apps/web/public/figcraft/ 로 가져온다.
# 결과물은 git 에 함께 넣는다 (실서비스 /editor3 가 같은 출처의 /figcraft/index.html 을 iframe 으로 띄우므로
# Vercel 빌드 때 서버에 접속할 필요가 없게 한다). 편집기를 새로 빌드했을 때만 이 스크립트로 갱신하고 커밋한다.
# 이유 기록: docs/figcraft-hosting.md
#
# 사용법 (경로는 작은따옴표로 감싸야 로컬 셸이 ~ 를 풀지 않는다):
#   apps/web/scripts/fetch-figcraft.sh '[서버의 빌드 폴더]'
#   기본값: ~/t266/export/dist/web
#
# 환경변수 FIGCRAFT_HOST 로 서버 주소를 바꿀 수 있다 (기본 psedu@124.63.118.168).
set -euo pipefail

HOST="${FIGCRAFT_HOST:-psedu@124.63.118.168}"
REMOTE_DIR="${1:-~/t266/export/dist/web}"
HERE="$(cd "$(dirname "$0")" && pwd)"
DEST="$HERE/../public/figcraft"

mkdir -p "$DEST"
# index.html 이 있어야 제대로 가져온 것이다 (빈 폴더를 받아 두지 않도록 확인)
ssh -o BatchMode=yes "$HOST" "test -f $REMOTE_DIR/index.html" || {
  echo "서버에 $REMOTE_DIR/index.html 이 없어요. 빌드 폴더 경로를 확인해 주세요." >&2
  exit 1
}
rsync -az --delete --exclude '.trunk-lock' "$HOST:$REMOTE_DIR/" "$DEST/"
echo "가져왔어요: $DEST ($(du -sh "$DEST" | cut -f1))"
