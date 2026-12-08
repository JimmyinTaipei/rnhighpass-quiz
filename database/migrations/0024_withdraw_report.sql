-- 批次 21d：使用者撤回自己「待處理」的回報（docs/specs/batch-21.md 21d）
--
-- 只寫檔、尚未套用。前端在 withdraw_report() 不存在時會隱藏「撤回」鈕（getMyReports 旁的探測），
-- 所以沒套這支也能部署；套用時機照發布後的資料庫維護窗口。
--
-- 變更內容（整支可重複安全執行）：
--   1. error_reports.status 的檢查約束加入 'withdrawn'（已撤回）
--   2. 新增 RPC withdraw_report(report_id bigint) returns boolean
--      - security definer、固定 search_path、auth.uid()；只撤回「自己的、狀態為 new」的回報
--      - 成功回 true；不是自己的、已處理、不存在一律回 false（不洩漏別人的回報是否存在）
--      - 未登入報 not_logged_in（42501）；只授權 authenticated，不給 anon
--   3. enforce_report_rate_limit()：已撤回的回報不計入「24 小時 20 筆」，避免撤回再送被擋；
--      另加總量保險「24 小時內含已撤回最多 60 筆」，否則可以靠撤回繞過 20 筆上限（保留 0022、0023 的
--      new.created_at := now() 與使用者層級 advisory lock）
--
-- 不給使用者任何 DELETE／UPDATE 權限（0011 的欄位級 UPDATE 授權只有 admin 的 RLS policy 放行），
-- 撤回後列仍保留，方便事後看限流與濫用。delete_my_data() 依 0011、0023 仍不刪 error_reports。

begin;

-- ========== 1. 狀態加入 withdrawn ==========

do $$
declare
  c text;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.error_reports'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%status%'
  loop
    execute format('alter table public.error_reports drop constraint %I', c);
  end loop;
end $$;

alter table error_reports
  add constraint error_reports_status_check
  check (status in ('new', 'resolved', 'wontfix', 'withdrawn'));

-- ========== 2. withdraw_report ==========

create or replace function withdraw_report(report_id bigint)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  affected integer;
begin
  if uid is null then
    raise exception 'not_logged_in' using errcode = '42501';
  end if;

  update error_reports
     set status = 'withdrawn',
         resolved_at = now()
   where id = report_id
     and user_id = uid
     and status = 'new';
  get diagnostics affected = row_count;

  return affected > 0;
end;
$$;

revoke all on function withdraw_report(bigint) from public, anon;
grant execute on function withdraw_report(bigint) to authenticated;

-- ========== 3. 限流：撤回的不計入，另加含撤回的總量保險 ==========

create or replace function enforce_report_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- 以使用者為單位在交易內序列化，防止雙分頁併發回報繞過限額（0023）
  if new.user_id is not null then
    perform pg_advisory_xact_lock(hashtextextended('report:' || new.user_id::text, 0));
  end if;

  -- 一律以伺服器當下時間為準，防止呼叫端傳入過去的 created_at 繞過限流（0022）
  new.created_at := now();

  -- 24 小時 20 筆：已撤回的不算
  if (
    select count(*) from error_reports
    where user_id = new.user_id
      and status <> 'withdrawn'
      and created_at > now() - interval '1 day'
  ) >= 20 then
    raise exception 'report_rate_limited' using errcode = 'P0001';
  end if;

  -- 總量保險：含已撤回，24 小時最多 60 筆，避免「送 20 筆、全撤回、再送 20 筆」無限循環
  if (
    select count(*) from error_reports
    where user_id = new.user_id
      and created_at > now() - interval '1 day'
  ) >= 60 then
    raise exception 'report_rate_limited' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function enforce_report_rate_limit() from public, anon, authenticated;

drop trigger if exists trg_report_rate_limit on error_reports;
create trigger trg_report_rate_limit
  before insert on error_reports
  for each row execute function enforce_report_rate_limit();

commit;
