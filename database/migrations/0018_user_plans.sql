-- D-2 國考目標(docs/archive/specs-2026-12/d-line-plan.md、docs/specs/study-modes.md 第四節)
--
-- user_plans：每位使用者的考試目標（國考 national、學校考試 school）。
-- 這次（D-2）只寫 national；kind 的 check 保留 'school' 供後續期中期末模式沿用。
--
-- 規則：
--   - 進行中（status = 'active'）的國考目標每人最多 1 筆：
--     server action 先檢查，資料庫加 partial unique index 再保險一次。
--   - RLS 只允許本人讀寫；anon 完全無權限。
--   - updated_at 由 BEFORE UPDATE 觸發自動更新。

begin;

create table if not exists user_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('national', 'school')),
  title text not null,
  exam_date date,
  scope jsonb not null,
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 進行中的國考目標每人只能有一筆
create unique index if not exists idx_user_plans_one_active_national
  on user_plans (user_id)
  where kind = 'national' and status = 'active';

create index if not exists idx_user_plans_user_status
  on user_plans (user_id, status, kind);

-- updated_at 自動更新觸發
create or replace function user_plans_set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function user_plans_set_updated_at() from public, anon, authenticated;

drop trigger if exists trg_user_plans_updated_at on user_plans;
create trigger trg_user_plans_updated_at
  before update on user_plans
  for each row execute function user_plans_set_updated_at();

alter table user_plans enable row level security;

drop policy if exists "user can read own plans" on user_plans;
create policy "user can read own plans" on user_plans
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "user can insert own plans" on user_plans;
create policy "user can insert own plans" on user_plans
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "user can update own plans" on user_plans;
create policy "user can update own plans" on user_plans
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "user can delete own plans" on user_plans;
create policy "user can delete own plans" on user_plans
  for delete to authenticated using (auth.uid() = user_id);

-- anon 用不到這張表（0003 的 default privileges 會自動給 select，這裡收回）
revoke all on user_plans from anon;
grant select, insert, update, delete on user_plans to authenticated;

commit;
