-- 批次 16d：發布前資料庫硬化小遷移（docs/specs/batch-16.md，Codex #7、#12、#14、#17、#18）
--
-- 變更內容（整支可重複安全執行）：
--   1. #7 ：新增 delete_my_data()（security definer、auth.uid()），在單一交易內刪除本人的
--           7 張學習資料表並回傳實際刪除的 UID；僅授權 authenticated 呼叫。
--   2. #12：enforce_report_rate_limit() 開頭加使用者層級交易 advisory lock 序列化併發寫入，
--           保留 0022 的 new.created_at := now() 與 24 小時 20 筆限額。
--   3. #14：user_plans 加 BEFORE INSERT OR UPDATE 觸發器 enforce_school_plans_limit()，
--           以使用者層級交易 advisory lock 序列化，限制每人「未到期、未封存的學校考試」
--           最多 12 場（條件與應用程式 isExamDatePast + todayTaipeiIso 一致），超過報 school_plans_limit。
--   4. #17：明列授權 service_role 讀取 user_plans、content_edits，確保依編號重建環境時
--           與歷史部署順序擁有一致的備份讀取權限（補齊 0021）。
--   5. #18：user_favorites、user_knowledge_favorites、user_table_favorites 加 BEFORE INSERT
--           觸發器 enforce_favorites_limit()，以使用者層級交易 advisory lock 序列化，
--           限制每人跨三張收藏表合計最多 2,000 筆（保留 ON CONFLICT DO NOTHING 冪等性），
--           超過報 favorites_limit。

begin;

-- ========== 1. #7：單一交易刪除本人 7 張學習資料表 ==========

create or replace function delete_my_data()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_logged_in' using errcode = '42501';
  end if;

  -- 刪除順序與 apply_answers_for() 鎖表順序一致（先 user_paper_state 再 user_activity），
  -- 並保留 error_reports（錯誤回報屬給站長的訊息，依 0011 不在刪除範圍內）。
  delete from user_paper_state where user_id = uid;
  delete from user_activity where user_id = uid;
  delete from user_favorites where user_id = uid;
  delete from user_knowledge_favorites where user_id = uid;
  delete from user_table_favorites where user_id = uid;
  delete from user_last_visit where user_id = uid;
  delete from user_plans where user_id = uid;

  return uid;
end;
$$;

revoke all on function delete_my_data() from public, anon;
grant execute on function delete_my_data() to authenticated;

-- ========== 2. #12：error_reports 限流序列化（保留 0022 規則） ==========

create or replace function enforce_report_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- 以使用者為單位在交易內序列化，防止雙分頁併發回報繞過 24 小時 20 筆限額
  if new.user_id is not null then
    perform pg_advisory_xact_lock(hashtextextended('report:' || new.user_id::text, 0));
  end if;

  -- 一律以伺服器當下時間為準，防止呼叫端傳入過去的 created_at 繞過 24 小時限流（延續 0022）
  new.created_at := now();

  if (
    select count(*) from error_reports
    where user_id = new.user_id and created_at > now() - interval '1 day'
  ) >= 20 then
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

-- ========== 3. #14：user_plans 學校考試 12 場上限（資料庫層把關） ==========

create or replace function enforce_school_plans_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  today_taipei date := (now() at time zone 'Asia/Taipei')::date;
  exclude_id uuid := null;
  active_count bigint;
begin
  -- 只限制「未到期、未封存（status = active 且 exam_date 未早於台北今日）」的學校考試；
  -- 國考目標、已封存或考試日已過的不佔名額（與 src/lib/plans.ts 的 isExamDatePast 一致，當天仍算進行中）
  if new.kind <> 'school'
     or new.status <> 'active'
     or (new.exam_date is not null and new.exam_date < today_taipei) then
    return new;
  end if;

  -- 同一使用者的學校考試配額檢查序列化，避免雙分頁併發突破 12 場上限
  if new.user_id is not null then
    perform pg_advisory_xact_lock(hashtextextended('school_plans:' || new.user_id::text, 0));
  end if;

  if tg_op = 'UPDATE' then
    exclude_id := old.id;
  end if;

  select count(*) into active_count
  from user_plans
  where user_id = new.user_id
    and kind = 'school'
    and status = 'active'
    and (exam_date is null or exam_date >= today_taipei)
    and (exclude_id is null or id <> exclude_id);

  if active_count >= 12 then
    raise exception 'school_plans_limit' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function enforce_school_plans_limit() from public, anon, authenticated;

drop trigger if exists trg_user_plans_school_limit on user_plans;
create trigger trg_user_plans_school_limit
  before insert or update on user_plans
  for each row execute function enforce_school_plans_limit();

-- ========== 4. #17：補齊 service_role 對 user_plans、content_edits 的備份讀權 ==========

grant usage on schema public to service_role;
grant select on user_plans, content_edits to service_role;

-- ========== 5. #18：三張收藏表合計每人上限 2,000 筆 ==========

create or replace function enforce_favorites_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  row_json jsonb;
  total_count bigint;
begin
  if new.user_id is null then
    return new;
  end if;

  -- 同一使用者跨三張收藏表的寫入序列化，防止併發突破 2,000 筆總上限
  perform pg_advisory_xact_lock(hashtextextended('favorites:' || new.user_id::text, 0));

  -- 若同一主鍵已存在則放行，保留前端 upsert（ON CONFLICT DO NOTHING）的冪等行為，
  -- 達 2,000 筆時重送已收藏項目不誤報上限（純 INSERT 重複鍵仍會由主鍵報 23505）
  row_json := to_jsonb(new);
  if tg_table_name = 'user_favorites' then
    if exists (
      select 1 from user_favorites
      where user_id = new.user_id and question_id = row_json->>'question_id'
    ) then
      return new;
    end if;
  elsif tg_table_name = 'user_knowledge_favorites' then
    if exists (
      select 1 from user_knowledge_favorites
      where user_id = new.user_id and target = row_json->>'target'
    ) then
      return new;
    end if;
  elsif tg_table_name = 'user_table_favorites' then
    if exists (
      select 1 from user_table_favorites
      where user_id = new.user_id and table_id = row_json->>'table_id'
    ) then
      return new;
    end if;
  end if;

  total_count :=
    (select count(*) from user_favorites where user_id = new.user_id)
    + (select count(*) from user_knowledge_favorites where user_id = new.user_id)
    + (select count(*) from user_table_favorites where user_id = new.user_id);

  if total_count >= 2000 then
    raise exception 'favorites_limit' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function enforce_favorites_limit() from public, anon, authenticated;

drop trigger if exists trg_user_favorites_limit on user_favorites;
create trigger trg_user_favorites_limit
  before insert on user_favorites
  for each row execute function enforce_favorites_limit();

drop trigger if exists trg_user_knowledge_favorites_limit on user_knowledge_favorites;
create trigger trg_user_knowledge_favorites_limit
  before insert on user_knowledge_favorites
  for each row execute function enforce_favorites_limit();

drop trigger if exists trg_user_table_favorites_limit on user_table_favorites;
create trigger trg_user_table_favorites_limit
  before insert on user_table_favorites
  for each row execute function enforce_favorites_limit();

commit;
