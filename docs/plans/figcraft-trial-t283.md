# 시험 올리기 실패 고치기와 머리글 로고 자리 확인 (T-283)

작성일 2026-12-16

## 결론
- 올리기 실패의 원인: 시험에 쓰던 figcraft 빌드 사본(`apps/web/public/figcraft`, T-282 작업 폴더에서 가져온 옛 것)에 `file.exportSiteHtml` 명령이 없어서, 편집 화면의 '올리기'가 서버에 닿기 전에 `unknown command` 로 실패했다 (서버 요청 자체가 없었다). 콘솔에는 `[editor3] 올리기 실패 Error: unknown command`가 남는다.
- 고침(환경): 빌드를 개발 서버 `~/t266/export/dist/web` 에서 다시 받았다 (`scripts/fetch-figcraft.sh '~/t266/export/dist/web'`). 시험 스크립트는 빌드에 이 명령이 없으면 올리기 전에 멈추고 받는 법을 알린다.
- 시험 스크립트의 상태 글 찾기는 `header [role="status"]` 의 마지막 것(올리기 상태)을 보도록 고쳤다 (저장 상태와 두 개가 잡혀 strict mode 로 터지던 문제).
- 고침(머리글 로고, mint): 1440 은 T-282 에서 이미 맞았다. 휴대폰(390)에서는 로고가 원본보다 20px 들어갔다. 원인: 올린 페이지는 머리글 여백을 휴대폰 규칙으로 바꾸면서(여백이 있으면 20px 씩) 안쪽 여백과 겹쳐 두 번 들어갔다. 고침: 머리글 가로 한 줄의 좌우 여백을 0 으로 두고(안쪽 줄이 여백을 가짐), 세로 머리글의 로고 줄도 여백 대신 가운데 맞춤으로 둔다 (`packages/site-builder/parts/layout.js` `sectionPart`, `zeroLogoRowPad`). 데스크톱 자리는 그대로다 (가운데 맞춤 = 같은 여백).

## 검사 (끝에서 끝)
`DESIGN=c18,c01,c05,c12,mint,black node e2e/editor3-full.mjs` (SHOTS_DIR=shots/t283)
- 여섯 디자인 모두 올리기 통과, 주소 열림.
- 머리글 로고 x (원본 / 올린 결과, px):

| 디자인 | 1440 원본 / 올림 | 390 원본 / 올림 |
|---|---|---|
| c18 | 205.6 / 204 | 65.6 / 66 |
| c01 | 205.6 / 206 | 65 / 66 |
| c05 | 205.6 / 206 | 65.6 / 66 |
| c12 | 205.6 / 206 | 65.6 / 66 |
| mint | 707.8 / 709.5 | 65.6 / 66 |
| black | 205.6 / 204 | 65.6 / 66 |

- 여섯 디자인 모두 1440·390 에서 로고 x 가 원본과 2px 안.
- 1440·390 가로 넘침 없음 (scrollWidth = clientWidth).
- `packages/site-builder` `node --test` 1316 통과 (새 테스트 1개: 머리글 가로 한 줄 여백, 머리글 로고 줄 여백 0 과 가운데 맞춤 확인).
- `apps/web` `tsc --noEmit` 통과, vitest 112 통과.
- 두 editor 폴더 (`packages/site-builder/editor/public`, `apps/web/public/editor`) 같음 (이번에 화면 파일은 안 건드렸다).
- 부품 JSON 은 `make-parts.mjs` 로 59개 다시 만들었다 (실패 0). 바뀐 것은 머리글(상단메뉴) 줄의 여백뿐이다.

## 확인하지 못한 것
- 휴대폰 ☰ 메뉴는 건드리지 않았다 (T-282 와 같음).
- 시험 중 `fakeacademy…` 주소를 브라우저에서 읽는 CORS 경고가 콘솔에 뜬다. 시험 스크립트가 올린 페이지를 가져오는 단계이며 실패하면 바로 대체 경로로 받으므로 결과에는 영향이 없다.
- 머리글 밖의 로고(푸터 등)는 바꾸지 않았다.
