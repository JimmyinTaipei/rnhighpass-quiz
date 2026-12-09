-- 批次 23：站長統計擴充（/admin/analytics 的目標、註冊、留存、回報、容量分頁）。
-- 規格：docs/specs/batch-23.md 23a。承接 0012／0016 的做法：
--   1. 每個 function 第一行 perform assert_admin()（不是 admin 就丟 42501）
--   2. 只回傳彙總數字：不回傳 user_id、email、名稱、目標標題、回報內文
--   3. security definer、search_path 固定為 public；revoke public／anon 的 execute，只開給 authenticated
--   4. 日期一律以台北時區切日（taipei_day() 或 Asia/Taipei）
--   5. 只讀，不寫任何表
-- 用量：只有管理員打開頁面時才跑，3,000 人規模也只是掃幾千列，不需要索引或快取。
--
-- 只用現有資料：auth.users、user_activity、user_last_visit、user_plans、error_reports。
-- 退回：drop function 本檔建立的 9 支即可（沒有改任何表、policy 或既有函式）。

begin;

-- ===== A1 目標統計（一列） =====
-- 倒數天數以台北日期計：exam_date − 今天。0 天（考試當天）算 ≤30 天；負數算「已過期仍進行中」。
create or replace function admin_plan_stats()
returns table (
  national_users int,        -- 有進行中國考目標的人數
  school_users int,          -- 有進行中學校考試目標的人數
  school_plans int,          -- 進行中學校考試目標的筆數
  both_users int,            -- 兩種都有的人數
  national_le30 int,         -- 國考目標倒數 ≤30 天
  national_31_90 int,        -- 31–90 天
  national_gt90 int,         -- >90 天
  national_expired int,      -- 已過期仍進行中
  national_no_date int,      -- 未設日期
  archived_plans int         -- 已封存目標筆數（兩種合計）
)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  today date := (now() at time zone 'Asia/Taipei')::date;
begin
  perform assert_admin();
  return query
  with nat as (
    select user_id, exam_date from user_plans where kind = 'national' and status = 'active'
  ),
  sch as (
    select user_id from user_plans where kind = 'school' and status = 'active'
  )
  select
    (select count(distinct user_id)::int from nat),
    (select count(distinct user_id)::int from sch),
    (select count(*)::int from sch),
    (select count(distinct n.user_id)::int from nat n where n.user_id in (select user_id from sch)),
    (select count(*)::int from nat where exam_date is not null and exam_date - today between 0 and 30),
    (select count(*)::int from nat where exam_date is not null and exam_date - today between 31 and 90),
    (select count(*)::int from nat where exam_date is not null and exam_date - today > 90),
    (select count(*)::int from nat where exam_date is not null and exam_date - today < 0),
    (select count(*)::int from nat where exam_date is null),
    (select count(*)::int from user_plans where status = 'archived');
end;
$$;

-- ===== A1 國考目標的考試日期分組（多列，只回日期與人數） =====
create or replace function admin_plan_exam_dates()
returns table (exam_date date, users int)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  perform assert_admin();
  return query
  select p.exam_date, count(distinct p.user_id)::int
  from user_plans p
  where p.kind = 'national' and p.status = 'active' and p.exam_date is not null
  group by p.exam_date
  order by p.exam_date;
end;
$$;

-- ===== A2 每日註冊 =====
-- signups_answered = 當天註冊、之後有作答過（user_activity 有列）的人數
create or replace function admin_signup_daily(days int default 90)
returns table (day date, signups int, signups_answered int)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  n int := least(greatest(days, 1), 730);
  today date := (now() at time zone 'Asia/Taipei')::date;
begin
  perform assert_admin();
  return query
  with d as (
    select g::date as day from generate_series(today - (n - 1), today, interval '1 day') as g
  ),
  u as (
    select (au.created_at at time zone 'Asia/Taipei')::date as day,
           exists (select 1 from user_activity ua where ua.user_id = au.id) as answered
    from auth.users au
    where au.created_at >= (today - (n - 1))::timestamp at time zone 'Asia/Taipei'
  )
  select
    d.day,
    (select count(*)::int from u where u.day = d.day),
    (select count(*)::int from u where u.day = d.day and u.answered)
  from d
  order by d.day;
end;
$$;

-- ===== A3 依註冊月份的留存 =====
-- answered     = 有作答過
-- returned_7d  = 第一次作答後 7 天以上還有作答（last_day − first_day >= 7）
-- returned_28d = 同上，28 天以上
-- user_activity 的 first_day／last_day 是累計值（不受 days 只留 400 天的限制）
create or replace function admin_retention_monthly()
returns table (month date, registered int, answered int, returned_7d int, returned_28d int)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  perform assert_admin();
  return query
  select
    date_trunc('month', au.created_at at time zone 'Asia/Taipei')::date,
    count(*)::int,
    (count(*) filter (where ua.user_id is not null))::int,
    (count(*) filter (where ua.last_day - ua.first_day >= 7))::int,
    (count(*) filter (where ua.last_day - ua.first_day >= 28))::int
  from auth.users au
  left join user_activity ua on ua.user_id = au.id
  group by 1
  order by 1;
end;
$$;

-- ===== A3 最後活躍距今的分布 =====
-- 最後活躍 = 三者取最大：user_activity.last_day、user_last_visit.visited_at、auth.users.last_sign_in_at
-- 三者皆無算「從沒用過」。user_activity.last_day 是台北日序號，換成當日 00:00（台北）比較。
-- 各桶的上界含右端：7 天內 = ≤7 天；8–30 = >7 且 ≤30；以此類推。
create or replace function admin_inactivity_buckets()
returns table (bucket text, users int)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  -- 4.5 年 ≈ 4.5 × 365.25 = 1643 天；日後清理「4.5 年以上沒使用」的帳號用這個常數
  c_4_5y constant interval := make_interval(days => 1643);
begin
  perform assert_admin();
  return query
  with last_seen as (
    select
      greatest(
        ((date '1970-01-01' + ua.last_day)::timestamp at time zone 'Asia/Taipei'),
        ulv.visited_at,
        au.last_sign_in_at
      ) as at
    from auth.users au
    left join user_activity ua on ua.user_id = au.id
    left join user_last_visit ulv on ulv.user_id = au.id
  ),
  b as (
    select
      case
        when at is null then 8
        when now() - at <= interval '7 days' then 1
        when now() - at <= interval '30 days' then 2
        when now() - at <= interval '90 days' then 3
        when now() - at <= interval '365 days' then 4
        when now() - at <= interval '730 days' then 5
        when now() - at <= c_4_5y then 6
        else 7
      end as ord
    from last_seen
  )
  select v.label, (select count(*)::int from b where b.ord = v.ord)
  from (values
    (1, '7 天內'), (2, '8–30 天'), (3, '31–90 天'), (4, '91 天–1 年'),
    (5, '1–2 年'), (6, '2–4.5 年'), (7, '4.5 年以上'), (8, '從沒用過')
  ) as v(ord, label)
  order by v.ord;
end;
$$;

-- ===== A5 回報處理狀況 =====
-- 一列：各狀態筆數、最舊待處理已幾天、近 90 天處理完的平均／中位天數
-- 「處理完」= status 為 resolved 或 wontfix 且 resolved_at 在近 90 天內（撤回不算）
create or replace function admin_report_stats()
returns table (
  new_count int,
  resolved_count int,
  wontfix_count int,
  withdrawn_count int,
  oldest_pending_days int,        -- 沒有待處理時為 null
  avg_handle_days numeric,        -- 近 90 天沒有處理完的回報時為 null
  median_handle_days numeric
)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  perform assert_admin();
  return query
  with handled as (
    select extract(epoch from (r.resolved_at - r.created_at)) / 86400.0 as days
    from error_reports r
    where r.status in ('resolved', 'wontfix')
      and r.resolved_at is not null
      and r.resolved_at > now() - interval '90 days'
  )
  select
    (select count(*)::int from error_reports where status = 'new'),
    (select count(*)::int from error_reports where status = 'resolved'),
    (select count(*)::int from error_reports where status = 'wontfix'),
    (select count(*)::int from error_reports where status = 'withdrawn'),
    (select floor(extract(epoch from (now() - min(created_at))) / 86400)::int
       from error_reports where status = 'new'),
    (select round(avg(days)::numeric, 1) from handled),
    (select round((percentile_cont(0.5) within group (order by days))::numeric, 1) from handled);
end;
$$;

-- 待處理回報的分類筆數（只有分類名稱與數字，不含內文）
create or replace function admin_report_pending_by_category()
returns table (category text, pending int)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  perform assert_admin();
  return query
  select r.category, count(*)::int
  from error_reports r
  where r.status = 'new'
  group by r.category
  order by 2 desc, 1;
end;
$$;

-- ===== A6 容量 =====
-- kind：
--   database          整個資料庫（pg_database_size），name = 資料庫名
--   auth_users        auth.users 的總大小，est_rows = 實際註冊人數
--   public_user_data  public 裡「有 user_id 欄位」的表合計（使用者資料會隨人數成長）
--   public_content    public 其餘的表合計（題庫、知識庫等內容，不隨人數成長）
--   table             public 各表的前 15 大，user_data 標示是否有 user_id 欄位
-- 網站端用這些換算 3,000 人的預估：(auth_users + public_user_data) ÷ 註冊人數 × 3,000 + public_content + 系統其他
create or replace function admin_capacity()
returns table (kind text, name text, bytes bigint, est_rows bigint, user_data boolean)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  perform assert_admin();
  return query
  with t as (
    select
      c.relname::text as name,
      pg_total_relation_size(c.oid)::bigint as bytes,
      greatest(c.reltuples, 0)::bigint as est_rows,
      exists (
        select 1 from pg_attribute a
        where a.attrelid = c.oid and a.attname = 'user_id' and a.attnum > 0 and not a.attisdropped
      ) as user_data
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p')
  )
  select 'database'::text, current_database()::text, pg_database_size(current_database())::bigint, 0::bigint, false
  union all
  select 'auth_users', 'auth.users', pg_total_relation_size('auth.users'::regclass)::bigint,
         (select count(*) from auth.users)::bigint, true
  union all
  select 'public_user_data', 'public（有 user_id 的表）', coalesce(sum(t.bytes), 0)::bigint,
         coalesce(sum(t.est_rows), 0)::bigint, true
    from t where t.user_data
  union all
  select 'public_content', 'public（其餘的表）', coalesce(sum(t.bytes), 0)::bigint,
         coalesce(sum(t.est_rows), 0)::bigint, false
    from t where not t.user_data
  union all
  (select 'table', t.name, t.bytes, t.est_rows, t.user_data from t order by t.bytes desc, t.name limit 15);
end;
$$;

-- ===== 權限 =====
-- Postgres 預設會把新 function 的 execute 給 public；Supabase 另外會明給 anon，一起收回
revoke all on function admin_plan_stats() from public, anon;
revoke all on function admin_plan_exam_dates() from public, anon;
revoke all on function admin_signup_daily(int) from public, anon;
revoke all on function admin_retention_monthly() from public, anon;
revoke all on function admin_inactivity_buckets() from public, anon;
revoke all on function admin_report_stats() from public, anon;
revoke all on function admin_report_pending_by_category() from public, anon;
revoke all on function admin_capacity() from public, anon;

grant execute on function admin_plan_stats() to authenticated;
grant execute on function admin_plan_exam_dates() to authenticated;
grant execute on function admin_signup_daily(int) to authenticated;
grant execute on function admin_retention_monthly() to authenticated;
grant execute on function admin_inactivity_buckets() to authenticated;
grant execute on function admin_report_stats() to authenticated;
grant execute on function admin_report_pending_by_category() to authenticated;
grant execute on function admin_capacity() to authenticated;

commit;
