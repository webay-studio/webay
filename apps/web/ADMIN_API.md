# 내 학원 관리 API 계약 (`/api/admin/*`, `/api/consult/*`)

원장님용 '내 학원 관리' 화면이 붙일 API 를 정리한 문서예요. 화면 작업자는 이 문서만 보고 붙일 수 있게 썼어요.
코드는 `lib/service/academy/` (자료·로직), `app/api/admin/*`, `app/api/consult/[slug]` (경로) 에 있어요.

## 공통 규칙

- **로그인**: 모든 `/api/admin/*` 는 로그인 쿠키(`webay_session`, `/api/auth/login` 이 넣어 줌)가 필요해요. 같은 주소에서 `fetch` 하면 쿠키가 자동으로 붙어요.
- **본인 것만**: 서버는 쿠키의 사용자 id 로만 자료를 찾아요. 남의 공지·사진·상담 id 를 보내면 **404** (없는 것과 똑같이 보임).
- **오류 모양**: 항상 `{ "error": "사용자에게 그대로 보여 줘도 되는 한국어 문장" }` + 상태 코드.

| 코드 | 뜻 | 화면에서 할 일 |
| --- | --- | --- |
| 400 | 보낸 값이 틀림 (빈 칸, 형식, 검사 실패) | `error` 문장을 칸 옆에 보여 주기 |
| 401 | 로그인 안 됨 / 만료 | `/login` 으로 보내기 |
| 403 | 다른 주소(사이트)에서 보낸 바꾸는 요청 | 보통 생기지 않음. 화면은 같은 주소에서 부르기 |
| 404 | 없는 것 (또는 남의 것) | 목록 새로고침 |
| 405 | 지원하지 않는 방식 | — |
| 409 | 지금 상태에서 안 됨 (예: 쓰이는 사진 지우기) | `error` 문장 보여 주기 |
| 413 | 사진이 25MB 넘음 | `error` 문장 보여 주기 |
| 500 | 서버 문제 | "잠시 뒤 다시" 안내 |

- **바꾸는 요청(POST/PUT/PATCH/DELETE)** 에 `Origin` 머리가 붙어 오면 요청 받은 주소와 같아야 해요(아니면 403). 브라우저에서 같은 주소로 `fetch` 하면 신경 쓸 필요 없어요.
- JSON 요청은 `content-type: application/json`. 사진 올리기·바꾸기는 **본문에 파일 그대로**(`fetch(url, { method, body: file })`) 보내고 파일 이름은 `?name=` 에 넣어요.
- **바로 저장, 공개는 따로**: 아래 API 로 바꾼 내용은 바로 저장되고 편집기(`/my`)에도 같은 내용이 보여요. **공개 사이트(예: `saebom.localhost:3000`)에는 `POST /api/publish` 를 눌러야** 반영돼요 (기본정보·문구·사진·공지 모두).
- 사진 id = 사진 모음 안의 파일 이름 (예: `main.jpg`). 화면에서 보여 줄 때는 응답의 `url` 을 `<img src>` 로 쓰면 돼요(로그인한 본인만 열림).

---

## 1. 기본 정보

### `GET /api/admin/profile`

```json
{ "profile": { "이름": "새봄학원", "전화": "02-123-4567", "주소": "서울시 …", "운영시간": "월~금 14:00~22:00", "로고": "logo.svg" } }
```

`로고` 는 사진 id 또는 `null`.

### `PUT /api/admin/profile`

보낸 항목만 바꿔요. 모두 글자.

```json
{ "이름": "새봄학원", "전화": "02-123-4567", "주소": "…", "운영시간": "…", "로고": "logo.svg" }
```

- `이름`(60자)·`전화`(30자)·`주소`(200자): 비울 수 없음 → 400
- `운영시간`(200자): 빈 글이면 지움
- `로고`: 사진 모음에 있는 사진 id. `null` 또는 `""` 이면 로고 지움. 없는 사진이면 400

응답: `GET` 과 같은 `{ "profile": … }`.

## 2. 문구 관리

### `GET /api/admin/texts`

편집 내용의 페이지·영역(블록)별 글 칸 목록. 페이지 순서 → 블록 순서대로 와요.

```json
{
  "fields": [
    { "id": "home/제목", "pageId": "home", "pageTitle": "홈", "section": null, "block": null, "blockLabel": null,
      "key": "제목", "label": "페이지 이름(메뉴에 보이는 이름)", "type": "text",
      "value": "홈", "default": null, "shown": "홈", "hidden": false },
    { "id": "home/1/제목", "pageId": "home", "pageTitle": "홈", "section": 1, "block": "메인배너", "blockLabel": "메인 배너",
      "key": "제목", "label": "큰 제목", "type": "text",
      "value": "스스로 공부하는 힘,\n새봄에서 시작해요", "default": "{학원.이름}", "shown": "스스로 공부하는 힘,\n새봄에서 시작해요", "hidden": false },
    { "id": "home/1/본문", "…": "…", "type": "longtext", "value": null, "default": "{학원.소개}", "shown": "한 명 한 명의 속도에 맞춰, …" }
  ]
}
```

| 필드 | 뜻 |
| --- | --- |
| `id` | 고칠 때 돌려보낼 값. `<페이지id>/<블록순서>/<칸>` 또는 페이지 이름은 `<페이지id>/제목` |
| `section` | 페이지 안 블록 순서(0부터). 페이지 이름 칸이면 `null` |
| `type` | `text`(한 줄) / `longtext`(여러 줄, `\n` 줄바꿈) |
| `value` | 직접 적은 글. `null` 이면 블록 기본값을 쓰는 중 |
| `default` | 블록 기본값. `{학원.이름}` 처럼 학원 정보를 가져다 쓰기도 함 |
| `shown` | 지금 사이트에 보이는 글 (기본값의 `{학원.xxx}` 를 채운 값). 입력칸 placeholder 로 쓰기 좋음 |
| `hidden` | 꺼 둔 블록이면 `true` (공개 사이트에 안 보임). 화면에서 흐리게 |

### `PUT /api/admin/texts`

```json
{ "changes": [ { "id": "home/1/제목", "value": "새 제목" }, { "id": "home/1/본문", "value": null } ] }
```

- `value` 가 `null` 또는 빈 글 → 블록 기본값으로 되돌림 (페이지 이름은 비울 수 없음 → 400)
- 글은 5000자까지(페이지 이름 40자). 한 번에 500개까지.
- 없는 `id`(또는 사진·목록처럼 글이 아닌 칸) → 404. 하나라도 틀리면 아무것도 저장 안 됨.

응답: 바뀐 뒤의 `{ "fields": [...] }` (GET 과 같은 모양).

> 화면 구조(페이지·블록 순서)가 편집기에서 바뀌면 `id` 도 바뀌어요. 저장 전에 `GET` 으로 받은 목록 기준으로 보내 주세요.

## 3. 사진 모음

### `GET /api/admin/photos`

```json
{
  "photos": [
    { "id": "main.jpg", "path": "images/main.jpg", "url": "/api/editor/preview/images/main.jpg", "bytes": 182345,
      "usage": [
        { "pageId": "home", "pageTitle": "홈", "section": 1, "block": "메인배너", "label": "홈 › 메인 배너 › 배너 사진" }
      ] },
    { "id": "room1.jpg", "…": "…",
      "usage": [
        { "pageId": null, "pageTitle": null, "section": null, "block": null, "label": "학원 정보 › 시설·수업 사진" },
        { "pageId": "home", "pageTitle": "홈", "section": 5, "block": "갤러리", "label": "홈 › 갤러리·시설 › 사진 목록", "via": "학원.사진" }
      ] },
    { "id": "campus.jpg", "…": "…", "usage": [] }
  ]
}
```

- `usage` 가 빈 목록이면 어디에도 안 쓰이는 사진 (지울 수 있음).
- `via` 가 있으면 블록이 학원 정보(예: 시설 사진 목록)를 가져다 쓰는 경우예요.

### `POST /api/admin/photos?name=<파일이름>`

본문 = 사진 파일 그대로. png·jpg·jpeg·webp·gif·svg, 25MB 이하.

- png·jpg·webp 는 **긴 변 1600px** 를 넘으면 줄여서 저장하고, 휴대폰 사진의 회전도 바로잡아요. gif·svg 는 그대로.
- 이름이 겹치면 `이름-2.jpg` 처럼 번호가 붙어요. 이름의 특수문자는 `-` 로 바뀌어요.

```json
{ "photo": { "id": "교실-사진.jpg", "path": "images/교실-사진.jpg", "url": "…", "bytes": 210000, "usage": [] }, "resized": true }
```

오류: 사진이 아니거나 깨짐 400, 25MB 넘음 413.

### `PUT /api/admin/photos/<id>?name=<새 파일이름>`

같은 id 자리에 새 사진을 넣어요 → 그 사진을 쓰던 곳이 모두 새 사진으로 바뀌어요. 응답은 올리기와 같은 모양.

- png·jpg·webp 끼리는 형식이 달라도 원래 id 의 형식으로 바꿔 저장해요 (예: `main.jpg` 자리에 png 를 올려도 jpg 로).
- svg·gif 자리는 같은 종류 파일만 → 아니면 400. 없는 id 404.

### `DELETE /api/admin/photos/<id>`

`{ "ok": true }`. 어딘가 쓰이고 있으면 **409** (`error` 에 쓰인 곳이 적혀 있음) → 다른 사진으로 바꾼 뒤 지우게 안내. 없는 id 404.

## 4. 공지·소식

공지는 공개 사이트의 '공지·소식' 블록에 목록으로 나와요. 사이트에 그 블록이 하나도 없으면, 공지가 있을 때 공개하면서 첫 페이지 푸터 앞에 자동으로 붙여요(저장된 화면 정의는 그대로).

공지 한 개 모양:

```json
{ "id": "a1b2c3d4-e5f", "날짜": "2026.12.08", "제목": "겨울방학 특강 접수 안내", "글": "…", "고정": true,
  "createdAt": "2026-12-08T06:00:00.000Z", "updatedAt": "2026-12-08T06:00:00.000Z" }
```

정렬: `고정` 먼저 → `날짜` 최신순.

| 경로 | 요청 | 응답 |
| --- | --- | --- |
| `GET /api/admin/notices` | — | `{ "notices": [공지…] }` |
| `POST /api/admin/notices` | `{ "제목": "…", "글": "…", "날짜": "2026.12.08", "고정": false }` | `{ "notice": 공지 }` |
| `PUT /api/admin/notices/<id>` | 바꿀 항목만 (위와 같은 이름) | `{ "notice": 공지 }` |
| `DELETE /api/admin/notices/<id>` | — | `{ "ok": true }` |

- `제목` 필수(100자), `글` 선택(5000자), `날짜` 선택(`YYYY.MM.DD`, 없으면 오늘), `고정` 선택(true/false).
- 없는(또는 남의) id 는 404.
- 처음 열면 편집 내용에 이미 있던 공지를 가져와 목록을 만들어요. 이후 공지는 이 API 로 관리해 주세요(편집기의 공지 칸을 직접 고치면 다음 공지 저장 때 이 목록 기준으로 덮어써요).

## 5. 상담 신청

### 공개 사이트가 보내는 곳: `POST /api/consult/<slug>` (로그인 필요 없음)

공개하기를 하면 사이트의 '상담 신청 폼' 블록이 자동으로 이 주소로 보내도록 채워지고 보이게 돼요(접수 주소를 따로 적어 둔 폼은 그대로).
공개 사이트 주소(`saebom.localhost:3000/api/consult/saebom`)로 보내도 되고, 서비스 주소로 보내도 돼요.

- 폼 전송(`application/x-www-form-urlencoded`): 접수되면 "상담 신청이 접수됐어요" 안내 페이지(200), 문제가 있으면 안내 페이지 + 400/404.
- JSON 전송: `{ "ok": true, "id": "…" }` 또는 `{ "error": … }`.

| 칸 | 폼 이름 | 규칙 |
| --- | --- | --- |
| 이름 | `name` (또는 `이름`) | 필수, 50자 |
| 연락처 | `phone` (또는 `전화`) | 필수, 숫자·`-`·`+`·괄호·공백 7자 이상, 30자 |
| 학년 | `grade` (또는 `학년`) | 선택, 20자 |
| 문의 | `message` (또는 `문의`) | 선택, 2000자 |
| (함정 칸) | `website` | 사람 눈에 숨긴 칸. 값이 있으면 저장하지 않고 성공처럼 응답 |

공개되지 않은 주소면 404.

### `GET /api/admin/inquiries`

```json
{
  "inquiries": [
    { "id": "mf3k2a-1a2b3c4d", "slug": "saebom", "이름": "홍길동", "전화": "010-0000-0000", "학년": "중2", "문의": "…",
      "createdAt": "2026-12-08T06:00:00.000Z", "read": false, "readAt": null }
  ],
  "unread": 1
}
```

새것부터. `unread` = 안 읽은 수 (메뉴 배지에 쓰기).

### `PATCH /api/admin/inquiries/<id>`

`{ "read": true }` (또는 `false` 로 되돌리기) → `{ "inquiry": 상담 }`. 없는(남의) id 404.

> 지금은 서버에 저장만 해요. 나중에 팀시스템으로 보내려면 `lib/service/academy/inquiries.ts` 의 `InquirySink` 를 구현해 `setInquirySink` 로 끼우면 돼요(화면 API 는 그대로).

## 6. 계정

### `POST /api/admin/password`

```json
{ "current": "지금 비밀번호", "next": "새 비밀번호(8자 이상)" }
```

`{ "ok": true }`. 지금 비밀번호가 틀리거나, 새 비밀번호가 8자 미만이거나 지금과 같으면 400. 로그인은 그대로 유지돼요.

### 로그아웃

기존 `POST /api/auth/logout` 를 써요 (`{ "ok": true }`, 쿠키 지움). 내 정보·공개 주소는 기존 `GET /api/auth/me`.

### 공개하기

기존 `POST /api/publish` (`{ "slug": "saebom" }`, 두 번째부터는 같은 slug) / `GET /api/publish/check?slug=` 를 그대로 써요. 위에서 바꾼 기본정보·문구·사진·공지가 이때 공개 사이트에 반영돼요.

---

## 저장 구조 (뒷단 참고)

자료 접근은 모두 `lib/service/academy/repository.ts` 의 `AcademyRepo` 한 곳을 거쳐요. 지금 구현(`StoreAcademyRepo`)은 기존 저장소(`STORE=file` 기본 / `blob`) 위의 json 이고, Neon(Postgres)으로 옮길 때는 이 인터페이스를 구현한 것 하나만 바꾸면 돼요.

| 자료 | 저장 위치 (file/blob 키) |
| --- | --- |
| 기본 정보·공지(공개용) | `sites/<사용자>/academy.json` (편집기와 같은 학원 자료) |
| 문구 | `sites/<사용자>/site.json` (편집기와 같은 화면 정의의 `props`) |
| 사진 | `sites/<사용자>/images/<id>` |
| 공지 원본(id·시각) | `sites/<사용자>/notices.json` |
| 상담 신청 | `inquiries/<사용자>/<id>.json` |
| 계정 | `users/<사용자>.json` |
