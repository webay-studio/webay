# 학원 홈페이지 서비스 (로컬에서 띄워 보기)

가입 → 편집 → 공개 → 주소에서 보기, 까지 한 흐름으로 돌아가는 서비스예요. 이 문서는 **내 컴퓨터에서 띄워 보는 방법**과 **구조·테스트**를 설명해요.

## 1. 로컬에서 띄워 보기

처음 한 번만:

```bash
# 저장소 루트(webay)에서
pnpm install
pnpm build:web
```

서버 띄우기:

```bash
pnpm --filter @webay/web start
```

접속 주소:

| 무엇 | 주소 |
| --- | --- |
| 로그인 (구글 계정, 시험용 가짜 로그인은 아래 참고) | http://localhost:3000/login |
| 내 홈페이지 편집 (로그인 후) | http://localhost:3000/my |
| 내 학원 관리 (로그인 후, 기본정보·문구·사진·공지·상담·계정) | http://localhost:3000/my/manage |
| 공개된 학원 홈페이지 | http://saebom.localhost:3000 |

**`saebom.localhost` 설명**: 공개할 때 정한 주소 이름(여기서는 `saebom`)이 앞에 붙은 주소예요. 운영에서는 `saebom.webay.art` 가 되고, 내 컴퓨터에서는 `saebom.localhost:3000` 이 돼요. `.localhost` 는 따로 설정하지 않아도 Chrome 같은 브라우저가 내 컴퓨터(127.0.0.1)로 연결해 줘요.

저장되는 자료는 기본으로 `apps/web/.data/` 에 쌓여요(git 에는 올라가지 않아요). 지우고 처음부터 해 보고 싶으면 그 폴더를 지우면 돼요. 저장 위치를 바꾸려면 `WEBAY_DATA_DIR` 환경변수를 쓰세요.

개발 중에 고치면서 보려면 `pnpm --filter @webay/web dev` 를 쓰세요(주소는 같아요).

## 2. 구조 요약

- `app/` — 화면과 API
  - `login`, `my` — 로그인(구글)·내 홈페이지 편집 화면 (`/signup` 은 `/login` 으로 보냄)
  - `my/manage` — 내 학원 관리 화면 (`_area/Manage.area.tsx`, 메뉴별 `_area/manage/*`, 호출은 `_api/admin.api.ts`). 컴퓨터는 왼쪽 메뉴, 휴대폰은 아래 탭
  - `api/auth/*` — 로그아웃·내 정보·시험용 가짜 로그인(`fake-login`). `auth/callback` 은 구글 로그인 돌아오는 곳
  - `api/editor/[action]` — 편집기 뒷단 (화면 정의, 저장, 디자인 바꾸기, 미리보기 그리기, 사진 올리기)
  - `api/editor/preview/...` — 미리보기 파일과 사진 (로그인한 본인 것만)
  - `api/publish`, `api/publish/check` — 공개와 주소 확인
  - `api/admin/*` — 내 학원 관리 (기본정보·문구·사진·공지·상담). 계약은 [`ADMIN_API.md`](./ADMIN_API.md)
  - `api/consult/[slug]` — 공개 사이트의 상담 폼이 보내는 곳 (로그인 없음)
  - `sites/[slug]/...` — 공개된 홈페이지 파일 보내기 (서브도메인이 여기로 연결됨)
- `middleware.ts` — `saebom.localhost` / `saebom.webay.art` 주소를 `/sites/saebom/...` 으로 바꿔 줘요.
- `lib/service/` — 서비스 로직
  - `supabase/` — Supabase 로그인 클라이언트(브라우저·서버·미들웨어), `auth-fake.ts` — 시험용 가짜 로그인, `auth-paths.ts` — 로그인 필요 화면·돌아갈 주소
  - `sites.ts` — 사용자별 편집 내용·사진·미리보기 (다른 사람 자료에 닿을 길이 없게 사용자 id 로만 접근)
  - `publish.ts` — 주소 확인·공개 (주소는 처음 공개할 때 한 번 차지하고, 이후에는 같은 주소에 덮어써요)
  - `slug.ts` — 주소 규칙과 금지어 (`www`, `admin` 등)
  - `serve.ts`, `host.ts` — 공개 파일 찾기, 주소에서 이름 뽑기
  - `academy/` — 내 학원 관리 자료·로직. 자료 접근은 `repository.ts`(AcademyRepo) 한 곳, 상담 전달은 `InquirySink`
  - `store/` — 파일 저장소 (사진·미리보기·공개 파일·편집 초안). 고르는 법은 아래
- `public/editor/` — 편집 화면 (정적 파일). `/my` 안의 iframe 으로 열려요. 뒷단은 `/api/editor/*` 로 불러요.
- `../../packages/site-builder/` — 블록을 조립해 정적 HTML 을 만드는 곳. 편집 화면의 디자인·블록 정의도 여기서 와요.

### 파일 저장소 고르기

| 종류 | 언제 |
| --- | --- |
| `file` | 로컬·테스트 기본 (`apps/web/.data/`) |
| `supabase` | Vercel 운영(`VERCEL_ENV=production`)에 Supabase 설정이 있으면 자동. 비공개 버킷 `webay-files` |
| `blob` | `STORE=blob` 을 적었을 때만 (Vercel Blob. 무료 한도가 작아 지금은 쓰지 않아요) |

`STORE` 환경변수를 적으면 그 값을 따라요. `supabase` 는 버킷을 먼저 만들어야 해요 ([SUPABASE_SETUP.md](./SUPABASE_SETUP.md) ⑧).

## 3. 테스트

```bash
# 저장소 루트(webay)에서
pnpm --filter @webay/web test          # 단위 테스트 (vitest)
cd packages/site-builder && node --test  # 블록·디자인·렌더 테스트
pnpm lint                              # 전체 린트
pnpm build:web                         # 웹 빌드
```

시연(브라우저) 테스트는 빌드 후에 돌려요. Chrome 이 필요해요(기본 경로는 맥 Chrome, 다르면 `CHROME_PATH` 로 지정).

```bash
pnpm build:web
pnpm --filter @webay/web test:e2e
```

이 스크립트(`apps/web/e2e/service-walkthrough.mjs`)는 서버를 임시 저장소로 띄우고 아래 흐름을 실제 화면에서 끝까지 해요.

1. 원장 A 가입 → `/my` 에 새봄학원 예시가 뜸
2. 디자인 하나 바꾸기 → 메인 배너 제목 고치기
3. 공개하기에서 `saebom` 입력 → `http://saebom.localhost:<포트>` 에서 고친 글 확인
4. 로그아웃 → 다시 로그인 → 글 또 고치기 → 이름 입력 없이 다시 공개 → 같은 주소에 새 글 반영
5. 원장 B 가입 → `saebom` 은 '이미 쓰는 주소', `www` 는 '쓸 수 없는 이름'
6. B 는 A 의 사이트를 고칠 수 없음 (로그인 없이 호출하면 401, A 주소로 공개하면 409, 금지어는 400, B 의 저장은 A 의 공개 사이트에 나타나지 않음)

각 단계 캡처는 `docs/screens/service-flow-01-…` ~ `12-…` 로 저장돼요.

## 4. 실제 공개와 비용

실제 서버 공개 단계와 비용은 myTeam 저장소의 `docs/plans/academy-service-deploy.md` 를 보세요.
