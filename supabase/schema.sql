-- Starry Pets 가족 격리형 클라우드 백업 스키마 및 마이그레이션 SQL
-- Supabase Dashboard > Authentication > Providers > Anonymous Sign-Ins 활성화 후
-- SQL Editor에서 실행하세요.

-- 1) 구버전 공용 테이블(record_key 단일 키)이 존재하는 경우 데이터 보존용으로 백업 이름 변경
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'starry_pets_backups'
      and column_name = 'record_key'
  ) and not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'starry_pets_backups'
      and column_name = 'family_id'
  ) then
    alter table public.starry_pets_backups rename to starry_pets_backups_legacy;
  end if;
end $$;

-- 2) Anonymous Auth(auth.uid() = family_id) 기반 가족·자녀별 격리 백업 테이블 생성
create table if not exists public.starry_pets_backups (
  family_id uuid not null,
  profile_id text not null,
  state_json jsonb not null,
  previous_state_json jsonb,
  updated_at timestamptz not null default now(),
  primary key (family_id, profile_id)
);

-- 기존 테이블에 previous_state_json 컬럼이 누락된 경우 안전 추가
alter table public.starry_pets_backups
  add column if not exists previous_state_json jsonb;

comment on table public.starry_pets_backups is 'Starry Pets 가족(family_id=auth.uid()) 및 프로필(profile_id)별 격리 자동 백업 저장소';
comment on column public.starry_pets_backups.family_id is 'Supabase Anonymous Auth 사용자 UUID (auth.uid())';
comment on column public.starry_pets_backups.profile_id is '자녀 프로필 ID (theo, eden, child-...) 또는 공용 설정(shared)';
comment on column public.starry_pets_backups.state_json is '최신 순수 게임 상태 JSON 스냅샷';
comment on column public.starry_pets_backups.previous_state_json is '직전 덮어쓰기 이전 상태 스냅샷 (복원 지점 1건 보관)';
comment on column public.starry_pets_backups.updated_at is '마지막 백업 갱신 시각 (UTC)';

create index if not exists idx_starry_pets_backups_family_updated
  on public.starry_pets_backups (family_id, updated_at desc);

-- 3) RLS(Row Level Security) 활성화 및 본인 가족(auth.uid() = family_id) 전용 정책
alter table public.starry_pets_backups enable row level security;

-- 구버전 익명 공용 정책 제거
drop policy if exists "Allow anon read starry_pets_backups" on public.starry_pets_backups;
drop policy if exists "Allow anon insert starry_pets_backups" on public.starry_pets_backups;
drop policy if exists "Allow anon update starry_pets_backups" on public.starry_pets_backups;

-- 가족 격리 정책 4종 (select / insert / update / delete)
drop policy if exists "Family select own starry_pets_backups" on public.starry_pets_backups;
create policy "Family select own starry_pets_backups"
  on public.starry_pets_backups
  for select
  to authenticated
  using (auth.uid() = family_id);

drop policy if exists "Family insert own starry_pets_backups" on public.starry_pets_backups;
create policy "Family insert own starry_pets_backups"
  on public.starry_pets_backups
  for insert
  to authenticated
  with check (auth.uid() = family_id);

drop policy if exists "Family update own starry_pets_backups" on public.starry_pets_backups;
create policy "Family update own starry_pets_backups"
  on public.starry_pets_backups
  for update
  to authenticated
  using (auth.uid() = family_id)
  with check (auth.uid() = family_id);

drop policy if exists "Family delete own starry_pets_backups" on public.starry_pets_backups;
create policy "Family delete own starry_pets_backups"
  on public.starry_pets_backups
  for delete
  to authenticated
  using (auth.uid() = family_id);

-- 4) 명시적 스키마·테이블 권한 부여 (Anonymous Auth 사용자는 authenticated 역할로 동작)
revoke all on table public.starry_pets_backups from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.starry_pets_backups to authenticated;
