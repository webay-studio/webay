# Supabase 설정 순서 (webay)

기록 데이터(학원 편집 내용, 공지, 상담 신청, 주소 기록)를 Supabase Postgres에 저장하고, 구글 로그인을 쓰기 위한 설정입니다.
순서대로 하나씩 따라 하면 됩니다.

- 프로젝트 이름(ref): `wzmyymwsshcfgdvepomp`
- 프로젝트 주소(URL): `https://wzmyymwsshcfgdvepomp.supabase.co`
- 키 값은 이 문서에 적지 않습니다. 대시보드에서 직접 복사하세요.

> **중요**: `secret key`는 서버만 아는 비밀 키입니다. 채팅, 문서, 깃 저장소, 화면 캡처에 절대 붙여 넣지 마세요.
> `NEXT_PUBLIC_` 으로 시작하는 이름에 넣으면 브라우저에 그대로 노출되니 쓰지 마세요.

---

## ① Supabase 대시보드에서 키 확인

1. https://supabase.com/dashboard 에 들어가 `webay` 프로젝트를 엽니다.
2. 왼쪽 메뉴 **Project Settings(프로젝트 설정)** 에서 **API** (화면에 따라 **API Keys**) 메뉴로 갑니다.
3. 아래 세 가지를 메모장에 따로 둡니다 (메모장은 저장하지 말고 바로 Vercel에 옮기세요).
   - **Project URL**: `https://wzmyymwsshcfgdvepomp.supabase.co` (이 주소가 맞는지 확인)
   - **Publishable key** (새 이름, 공개해도 되는 키). 옛 이름은 `anon` 키입니다.
   - **Secret key** (새 이름, 서버 전용). 옛 이름은 `service_role` 키입니다.

> Secret key는 한 번 노출되면 바로 **Rotate(재발급)** 하세요. 재발급하면 예전 키는 못 씁니다.

---

## ② Google Cloud에서 OAuth 클라이언트 만들기

구글 로그인 버튼이 구글 계정을 확인하도록 구글 쪽에 "이 앱을 믿는다"고 등록하는 단계입니다.

1. https://console.cloud.google.com 에 들어가 프로젝트를 고릅니다 (없으면 새로 만듭니다).
2. **APIs & Services > OAuth consent screen(OAuth 동의 화면)** 에서 앱 이름·지원 이메일을 채웁니다. 처음이면 **External**을 고릅니다.
3. **APIs & Services > Credentials(사용자 인증 정보) > Create credentials > OAuth client ID** 를 누릅니다.
4. Application type은 **Web application** 을 고릅니다.
5. **Authorized redirect URIs(승인된 리디렉션 URI)** 에 아래 한 줄을 정확히 넣습니다.

   ```
   https://wzmyymwsshcfgdvepomp.supabase.co/auth/v1/callback
   ```

   > 이 주소는 **Supabase의 주소**입니다. webay 사이트 주소가 아닙니다.
6. 만들면 **Client ID** 와 **Client secret** 이 나옵니다. 두 값을 ③에서 씁니다.

---

## ③ Supabase에서 구글 로그인 켜기

1. Supabase 대시보드 왼쪽 메뉴 **Authentication > Sign In / Providers(로그인 방법)** 로 갑니다.
2. **Google** 을 찾아 엽니다.
3. **Enable Sign in with Google** 을 켭니다.
4. ②에서 받은 **Client ID** 와 **Client secret** 을 그대로 붙여 넣고 **Save** 합니다.

---

## ④ URL 설정 (로그인 후 돌아올 주소)

1. Supabase 대시보드 **Authentication > URL Configuration** 으로 갑니다.
2. **Site URL** 에 아래를 넣습니다.

   ```
   https://www.webay.art
   ```

3. **Redirect URLs(추가 리디렉션 주소)** 에 아래 네 줄을 각각 넣고 저장합니다. 끝의 `/**` 는 뒤에 오는 모든 경로(예: `/auth/callback`)를 허용한다는 뜻입니다.

   ```
   https://webay.art/**
   https://www.webay.art/**
   https://*.webay.art/**
   http://localhost:3000/**
   ```

   - 세 번째 줄의 `*` 는 학원 주소(예: `saebom.webay.art`)를 모두 허용한다는 뜻입니다. 학원 주소로 로그인해도 돌아올 수 있도록 서브도메인을 포함합니다.
   - 네 번째 줄은 내 컴퓨터에서 개발할 때 씁니다.

---

## ⑤ SQL 실행해서 표 만들기

표(테이블)와 권한 규칙(RLS)은 저장소의 SQL 파일 하나에 들어 있습니다.

- 파일 위치: `supabase/migrations/20261210000000_init.sql` (저장소 루트 기준)

방법 A. 대시보드에서 실행 (가장 쉬움)

1. Supabase 대시보드 왼쪽 메뉴 **SQL Editor** 를 엽니다.
2. **New query** 를 누릅니다.
3. 위 파일을 열어 **전체 내용**을 복사해 붙여 넣습니다.
4. **Run** 을 누릅니다. 오류 없이 끝나면 성공입니다.
5. **Table Editor** 에서 `profiles`, `slugs`, `sites`, `notices`, `inquiries` 가 보이는지 확인합니다.

방법 B. supabase CLI 사용 (개발자용)

```bash
# 저장소 루트에서
supabase link --project-ref wzmyymwsshcfgdvepomp
supabase db push
```

> 같은 SQL을 두 번 실행하면 오류가 날 수 있습니다. 표가 이미 있다는 뜻이니 한 번만 실행하세요.

---

## ⑥ Vercel에 환경 변수 넣고 다시 배포

Vercel 프로젝트(apps/web)의 **Settings > Environment Variables** 에 아래 세 가지를 넣습니다.

| 이름 | 값 | 비고 |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://wzmyymwsshcfgdvepomp.supabase.co` | 공개 값 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | ① 에서 복사한 Publishable key | 공개 키 |
| `SUPABASE_SECRET_KEY` | ① 에서 복사한 Secret key | **Sensitive** 로 체크 |

- 세 가지 모두 **Production**(그리고 필요하면 Preview)에 넣습니다.
- 넣은 뒤에는 **Deployments** 탭에서 최신 배포를 **Redeploy** 해야 적용됩니다. 환경 변수는 배포할 때 읽히기 때문입니다.
- 옛 이름(`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`)도 읽히지만, 새 이름으로 넣는 것을 권장합니다.

확인: 재배포 후 학원 편집 화면에서 글을 저장하고, Supabase **Table Editor > sites** 에 줄이 생기면 성공입니다.

---

## ⑦ 내 컴퓨터(.env.local)에서 쓰는 법

1. `apps/web` 폴더에서 `.env.example` 을 복사해 `.env.local` 이라는 이름으로 만듭니다.

   ```bash
   cp .env.example .env.local
   ```

2. `.env.local` 을 열어 ①의 값을 넣습니다. 따옴표 없이 `이름=값` 형식입니다.
3. `SUPABASE_SECRET_KEY` 를 **넣지 않으면** 기록은 이 컴퓨터의 파일(`apps/web/.data`)에 저장됩니다. 개발할 때는 이렇게 해도 됩니다.
4. 서버를 다시 켭니다.

   ```bash
   pnpm dev:web
   ```

- `.env.local` 은 깃에 올라가지 않도록 이미 막혀 있습니다. 파일을 공유 폴더·메신저에 올리지 마세요.
- 키를 바꾸면 서버를 다시 켜야 합니다.

---

## ⑧ 파일 저장 칸(Storage 버킷) 만들기

사진·미리보기·공개된 홈페이지 파일·편집 초안은 Supabase Storage 의 **비공개** 버킷 `webay-files` 에 저장합니다. Vercel 에서는 서버 폴더에 파일을 쓸 수 없어서, **이 버킷이 없으면 `/my` 가 열리지 않습니다.** 배포하기 전에 한 번 만듭니다.

```bash
# apps/web 폴더에서. SUPABASE_SECRET_KEY 는 화면과 명령 기록에 남지 않게 입력합니다.
export NEXT_PUBLIC_SUPABASE_URL=https://wzmyymwsshcfgdvepomp.supabase.co
read -rs SUPABASE_SECRET_KEY && export SUPABASE_SECRET_KEY
node scripts/create-storage-bucket.mjs
unset SUPABASE_SECRET_KEY
```

- 버킷이 이미 있으면 바꾸지 않고 비공개인지와 파일 크기 한도(25MB 이상)만 확인합니다.
- 대시보드에서 만들어도 됩니다: **Storage > New bucket**, 이름 `webay-files`, **Public bucket 끔**.
- Storage 규칙(RLS 정책)은 추가하지 않습니다. 서버의 secret key 만 접근합니다.
- Vercel 운영에서는 `STORE` 를 적지 않아도 ⑥ 의 값이 있으면 이 저장소를 씁니다. 자동 선택은 Vercel 이 시스템 환경 변수(`VERCEL`, `VERCEL_ENV`)를 넘겨줄 때만 됩니다(프로젝트 설정의 **Automatically expose System Environment Variables**). 꺼져 있거나, 배포 뒤 로그에 "Vercel 에서는 파일 저장소에 쓸 수 없어요" 또는 `ENOENT … .data` 가 남으면 `STORE=supabase` 를 넣고 Redeploy 합니다.

---

## 문제가 생기면

| 증상 | 확인할 곳 |
| --- | --- |
| 구글 로그인 후 "redirect_uri_mismatch" | ② 의 승인된 리디렉션 URI 가 `https://wzmyymwsshcfgdvepomp.supabase.co/auth/v1/callback` 과 한 글자도 다르지 않은지 |
| 로그인은 되는데 돌아오지 않음 | ④ 의 Redirect URLs 에 `https://www.webay.art/**` 이 있는지 |
| `/my` 에서 "처리 중 문제가 생겼어요" | Vercel 로그 확인. "Bucket not found" 면 ⑧, "파일 저장소에 쓸 수 없어요" 나 `ENOENT … .data` 면 `STORE=supabase` 와 ⑥ 의 값 |
| 저장할 때 "기록을 저장하지 못했어요" | ⑤ 의 SQL 을 실행했는지, ⑥ 의 `SUPABASE_SECRET_KEY` 가 맞는지, Redeploy 했는지 |
| 주소를 공개하면 "이미 다른 사람이 쓰는 주소예요" | 정상입니다. 같은 주소는 한 사람만 가질 수 있어요. 다른 주소를 고르세요. |
