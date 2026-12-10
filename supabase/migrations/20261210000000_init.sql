-- webay 기록 데이터 → Supabase Postgres (첫 마이그레이션)
--
-- 무엇을 넣나: 계정 한 줄(profiles), 주소 이름(slugs), 학원 사이트 편집 내용(sites),
--              공지(notices), 상담 신청(inquiries).
-- 무엇을 안 넣나: 사진·미리보기·공개 HTML 같은 '파일'은 지금처럼 Store(Vercel Blob 또는 로컬 폴더)에 둔다.
--
-- 접근 규칙
--   · 모든 표는 RLS 를 켠다. 로그인한 주인(auth.uid() = owner)만 자기 줄을 읽고 쓴다.
--   · 서버는 SUPABASE_SECRET_KEY(secret key)로 접근해 RLS 를 우회한다.
--     공개 사이트의 상담 접수, 공개 주소 확인, 주소 차지도 서버가 secret key 로 한다.
--   · anon(로그인 안 한 브라우저)에게는 아무 권한도 주지 않는다.
--
-- 실행: Supabase 대시보드 SQL Editor 에 이 파일 전체를 붙여 넣고 Run,
--       또는 supabase CLI 로 `supabase db push`. 자세한 순서는 apps/web/SUPABASE_SETUP.md.

-- ───────── 1) 계정 한 줄 ─────────
-- id = auth.users.id (구글 로그인 후의 사용자 uuid). 학원 기본 정보(이름·전화·주소·운영시간·로고)는 sites.academy 에 둔다.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

-- 새 사용자가 생기면 profiles 한 줄을 자동으로 만든다 (앱 코드가 따로 만들 필요 없음).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 이 마이그레이션 전에 가입한 사용자도 한 줄씩 만든다.
insert into public.profiles (id, display_name)
select id, coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name')
from auth.users
on conflict (id) do nothing;

-- ───────── 2) 주소 이름 (slug) ─────────
-- 기본키 = 유일 제약. 같은 주소를 두 사람이 차지하려 하면 두 번째 insert 가 23505 오류로 막힌다(앱은 409 로 바꾼다).
-- 형식: 소문자·숫자·하이픈, 3~30자, 양 끝은 하이픈 금지. 금지어(www, admin …)는 앱의 slug.ts 가 막는다.
create table public.slugs (
  slug text primary key check (slug ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$'),
  owner uuid not null references public.profiles (id) on delete cascade,
  published boolean not null default false,
  claimed_at timestamptz not null default now()
);

-- ───────── 3) 학원 사이트 편집 내용 (사람당 한 줄) ─────────
-- site = 사이트 json, academy = 학원 기본 정보·공지 등 json. slug/published_at 은 공개 기록.
create table public.sites (
  owner uuid primary key references public.profiles (id) on delete cascade,
  site jsonb not null,
  academy jsonb not null,
  slug text unique references public.slugs (slug) on delete set null,
  published_at timestamptz,
  updated_at timestamptz not null default now()
);

-- ───────── 4) 공지 (원본: 고정·날짜 포함) ─────────
create table public.notices (
  owner uuid not null references public.profiles (id) on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,64}$'),
  date text not null check (date ~ '^[0-9]{4}\.[0-9]{2}\.[0-9]{2}$'),
  title text not null,
  body text not null default '',
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner, id)
);

-- ───────── 5) 상담 신청 (공개 사이트 폼 → 서버가 넣는다) ─────────
create table public.inquiries (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{1,80}$'),
  owner uuid not null references public.profiles (id) on delete cascade,
  slug text not null references public.slugs (slug) on delete cascade,
  name text not null,
  phone text not null,
  grade text not null default '',
  message text not null default '',
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index inquiries_owner_created_idx on public.inquiries (owner, created_at desc);

-- ───────── RLS: 켜기 + 주인만 ─────────
alter table public.profiles enable row level security;
alter table public.slugs enable row level security;
alter table public.sites enable row level security;
alter table public.notices enable row level security;
alter table public.inquiries enable row level security;

-- anon 은 표에 손대지 못하게 권한부터 뺀다 (RLS 가 있어도 한 겹 더).
revoke all on public.profiles, public.slugs, public.sites, public.notices, public.inquiries from anon;

-- profiles: 본인 줄만 읽고 고친다. 만들기·지우기는 트리거·계정 삭제가 한다.
create policy "profiles: 주인만 읽기" on public.profiles
  for select to authenticated using (auth.uid() = id);
create policy "profiles: 주인만 고치기" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- slugs: 주인은 자기 주소만 본다. 차지·공개 표시는 서버(secret key)만 한다.
create policy "slugs: 주인만 읽기" on public.slugs
  for select to authenticated using (auth.uid() = owner);

-- sites: 주인만 읽고 쓰고 지운다.
create policy "sites: 주인만 전부" on public.sites
  for all to authenticated using (auth.uid() = owner) with check (auth.uid() = owner);

-- notices: 주인만 읽고 쓰고 지운다.
create policy "notices: 주인만 전부" on public.notices
  for all to authenticated using (auth.uid() = owner) with check (auth.uid() = owner);

-- inquiries: 주인은 자기 상담만 읽고 '읽음' 표시를 바꾼다. 만들기는 서버(secret key)만 한다.
create policy "inquiries: 주인만 읽기" on public.inquiries
  for select to authenticated using (auth.uid() = owner);
create policy "inquiries: 주인만 읽음 표시" on public.inquiries
  for update to authenticated using (auth.uid() = owner) with check (auth.uid() = owner);
