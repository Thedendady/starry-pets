-- Starry Pets 가족 클라우드 실시간 동기화 스키마 (Supabase PostgreSQL)
-- 사용 방법:
-- 1) Supabase 대시보드 -> SQL Editor에서 이 스크립트 전체를 실행합니다.
-- 2) 앱 루트 .env.local (또는 배포 환경변수)에 아래 두 값을 설정합니다.
--    VITE_SUPABASE_URL=https://<your-project>.supabase.co
--    VITE_SUPABASE_ANON_KEY=<your-anon-key>
-- 3) 환경변수가 미설정된 경우 앱은 에러 없이 기존 localStorage 단독 모드로 자동 동작합니다.

create table if not exists public.family_sync_state (
  family_code text primary key default 'kwon-family',
  state_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  device_id text not null default ''
);

comment on table public.family_sync_state is 'Starry Pets 가족 단위(스마트폰·태블릿) 게임 상태 실시간 동기화 테이블';
comment on column public.family_sync_state.family_code is '가족 동기화 코드 (기본값: kwon-family)';
comment on column public.family_sync_state.state_json is 'Zustand persist 직렬화 게임 상태 JSON (별, 펫, 장비, 방, 학습, 뱃지 등)';
comment on column public.family_sync_state.updated_at is '마지막 저장 시각 (최신 우선 병합 기준)';
comment on column public.family_sync_state.device_id is '마지막 저장을 수행한 기기 고유 ID (Realtime 자기 에코 차단용)';

-- updated_at 기준 조회/모니터링 인덱스
create index if not exists idx_family_sync_state_updated_at
  on public.family_sync_state (updated_at desc);

-- RLS 활성화 및 가족 코드 기반 읽기/쓰기 정책
-- (현재는 아동용 경량 가족 코드 방식이며, 향후 Supabase Auth 도입 시 auth.uid() 기반 정책으로 강화 권장)
alter table public.family_sync_state enable row level security;

drop policy if exists "family_sync_select_anon" on public.family_sync_state;
create policy "family_sync_select_anon"
  on public.family_sync_state
  for select
  to anon, authenticated
  using (char_length(family_code) >= 3);

drop policy if exists "family_sync_insert_anon" on public.family_sync_state;
create policy "family_sync_insert_anon"
  on public.family_sync_state
  for insert
  to anon, authenticated
  with check (char_length(family_code) >= 3);

drop policy if exists "family_sync_update_anon" on public.family_sync_state;
create policy "family_sync_update_anon"
  on public.family_sync_state
  for update
  to anon, authenticated
  using (char_length(family_code) >= 3)
  with check (char_length(family_code) >= 3);

-- Supabase Realtime 구독 활성화 (이미 추가된 경우에도 안전하게 통과)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'family_sync_state'
  ) then
    alter publication supabase_realtime add table public.family_sync_state;
  end if;
end $$;
