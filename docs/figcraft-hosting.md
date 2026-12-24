# figcraft 편집기 파일을 실서비스에 싣는 방법 (T-284)

**결정:** 빌드 결과(`apps/web/public/figcraft/`, 약 34MB: wasm 28MB·fonts 6.5MB)를 저장소에 함께 커밋하고 Vercel 이 그대로 정적 파일로 서빙한다.
**이유:** /editor3 는 같은 출처의 `/figcraft/index.html` 을 iframe 으로 띄워 `contentWindow.figcraft` 로 직접 조작하므로 별도 도메인 호스팅은 쓸 수 없고, 빌드 때 개발 서버에 ssh 접속하는 방식은 Vercel 에 서버 키를 넣어야 해서 피했다.

갱신 방법: 개발 서버에서 새 빌드를 받아 `apps/web/scripts/fetch-figcraft.sh '~/t266/export/dist/web'` 를 실행하고 결과를 커밋한다. 편집기를 바꾸지 않았다면 다시 받을 필요가 없다.
주의: 빌드를 갱신할 때마다 wasm 이 저장소 이력에 쌓이므로(압축 후 수 MB) 자주 갱신하지 않는다.

## 지금 실린 빌드 (T-357, 2026-12-24)

- figcraft 소스: 개발 서버 `~/t357/figcraft` 의 `prism/9479/t-357-figcraft` 갈래. 앞 빌드(T-350, `6def3cd`)에 `figcraft-patches/t357-simple-no-labels-zoom.patch` 를 얹은 것.
- 바뀐 것 (둘 다 `?simple` 일 때만): 캔버스의 틀 이름표("페이지")를 그리지 않는다. 오른쪽 속성 칸의 탭·배율 줄을 그리지 않는다 — 배율은 /my 단추 줄이 `view.get` 으로 읽어 보여 준다.
- 빌드: `~/t357/build.sh` (simple 시험 + `apps/figcraft-web` 에서 `trunk build --release`, rust flags `-Ctarget-feature=+simd128`, `dist/web/fonts/` 에 `PretendardVariable.ttf` 복사).
- 가져오기: `apps/web/scripts/fetch-figcraft.sh '~/t357/figcraft/dist/web'` (`--delete` 라서 옛 해시 파일은 남지 않는다).

## 앞 빌드 (T-350, 2026-12-23)

- figcraft 소스: 개발 서버 `~/t264/figcraft` 의 `prism/9479/t-350-figcraft` 갈래 (`6def3cd`). 시작점 `d703337` 에 자유 배치·맞춤선·글 바로 고치기(T-352)와 페이지 밖 못 나감·시야 고정(T-351)을 합친 것.
- 소스에 입힌 패치 순서: `figcraft-patches/` 의 `t293` → `t295` → `t300`(=`d703337`) → `t350-free-place-bounds.patch`(`d703337` 위에 `git apply`).
- 빌드: `apps/figcraft-web` 에서 `trunk build --release` (rust flags `-Ctarget-feature=+simd128`), `dist/web/fonts/` 에 `PretendardVariable.ttf` 복사.
- 가져오기: `apps/web/scripts/fetch-figcraft.sh '~/t350-b/figcraft/dist/web'` (`--delete` 라서 옛 해시 파일은 남지 않는다).
- 자유 배치한 화면의 공개본: 풀린 상자는 줄 안에서 편집 화면의 폭 제한을 지킨다(밖으로 나간 내용 때문에 넓어지지 않는다). 자동 정렬이 풀린 상자가 있는 페이지는 폭 1199px 이하에서 위→아래로 쌓는다. 풀지 않은 페이지의 공개본은 이전과 같다.
