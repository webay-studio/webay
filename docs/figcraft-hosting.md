# figcraft 편집기 파일을 실서비스에 싣는 방법 (T-284)

**결정:** 빌드 결과(`apps/web/public/figcraft/`, 약 34MB: wasm 28MB·fonts 6.5MB)를 저장소에 함께 커밋하고 Vercel 이 그대로 정적 파일로 서빙한다.
**이유:** /editor3 는 같은 출처의 `/figcraft/index.html` 을 iframe 으로 띄워 `contentWindow.figcraft` 로 직접 조작하므로 별도 도메인 호스팅은 쓸 수 없고, 빌드 때 개발 서버에 ssh 접속하는 방식은 Vercel 에 서버 키를 넣어야 해서 피했다.

갱신 방법: 개발 서버에서 새 빌드를 받아 `apps/web/scripts/fetch-figcraft.sh '~/t266/export/dist/web'` 를 실행하고 결과를 커밋한다. 편집기를 바꾸지 않았다면 다시 받을 필요가 없다.
주의: 빌드를 갱신할 때마다 wasm 이 저장소 이력에 쌓이므로(압축 후 수 MB) 자주 갱신하지 않는다.
