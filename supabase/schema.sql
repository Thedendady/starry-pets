-- Starry Pets 오프라인 우선 자동 백업 테이블 스키마
-- Supabase SQL Editor에서 1회 실행하세요.

create table if not exists public.starry_pets_backups (
  record_key text primary key,
  state_json jsonb not null,
  updated_at timestamptz not null default now()
);

comment on table public.starry_pets_backups is 'Starry Pets 프로필별(theo, eden) 및 공용(shared) 자동 백업 저장소';
comment on column public.starry_pets_backups.record_key is '백업 레코드 키 (theo, eden, shared)';
comment on column public.starry_pets_backups.state_json is '순수 게임 상태 JSON 스냅샷';
comment on column public.starry_pets_backups.updated_at is '마지막 백업 갱신 시각 (UTC)';

create index if not exists idx_starry_pets_backups_updated_at
  on public.starry_pets_backups (updated_at desc);

-- RLS(Row Level Security) 활성화 및 허용 키(theo, eden, shared) 읽기/쓰기 정책
alter table public.starry_pets_backups enable row level security;

drop policy if exists "Allow anon read starry_pets_backups" on public.starry_pets_backups;
create policy "Allow anon read starry_pets_backups"
  on public.starry_pets_backups
  for select
  to anon, authenticated
  using (record_key in ('theo', 'eden', 'shared'));

drop policy if exists "Allow anon insert starry_pets_backups" on public.starry_pets_backups;
create policy "Allow anon insert starry_pets_backups"
  on public.starry_pets_backups
  for insert
  to anon, authenticated
  with check (record_key in ('theo', 'eden', 'shared'));

drop policy if exists "Allow anon update starry_pets_backups" on public.starry_pets_backups;
create policy "Allow anon update starry_pets_backups"
  on public.starry_pets_backups
  for update
  to anon, authenticated
  using (record_key in ('theo', 'eden', 'shared'))
  with check (record_key in ('theo', 'eden', 'shared'));
