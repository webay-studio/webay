#!/usr/bin/env bash
# 개발 서버 전용: /my 시험을 묶음·화면 폭마다 팀 공용 잠금을 따로 잡아 하나씩 돌리고, 끝에 표를 모은다.
# 쓰는 법(맥에서): ssh <개발서버> 'cd <webay>/apps/web && SHOTS_DIR=$HOME/<폴더> bash e2e/my-editor-run.sh'
#   CASES, VIEWS, EDITOR_PATH 는 my-editor.mjs 와 같다. 잠금 파일은 LOCK 으로 바꿀 수 있다.
set -u
cd "$(dirname "$0")/.."
NODE_DIR=$(ls -d "$HOME"/.nvm/versions/node/v22*/bin 2>/dev/null | tail -1)
[ -n "$NODE_DIR" ] && export PATH="$NODE_DIR:$PATH"
: "${SHOTS_DIR:?SHOTS_DIR 가 필요해요}"
CASES=${CASES:-a,b1,b2,b3,c,d,e,f,switch}
VIEWS=${VIEWS:-1440,1280}
LOCK=${LOCK:-/tmp/t350-heavy.lock}
mkdir -p "$SHOTS_DIR"
first=${VIEWS%%,*}
for view in ${VIEWS//,/ }; do
  for name in ${CASES//,/ }; do
    # 전환 시험(switch)은 화면 폭을 스스로 바꿔 보므로 한 번만
    [ "$name" = switch ] && [ "$view" != "$first" ] && continue
    CASES=$name VIEWS=$view flock "$LOCK" nice -n 19 node e2e/my-editor.mjs
  done
done
MERGE=1 CASES=$CASES VIEWS=$VIEWS node e2e/my-editor.mjs
