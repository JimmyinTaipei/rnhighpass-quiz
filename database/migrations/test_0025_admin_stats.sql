-- 0025_admin_stats.sql 交易內測試（整段在 BEGIN ... ROLLBACK 內執行，不更動正式資料庫）
-- 前置：已套用 0025（含 0011、0013、0016、0018 的表與 0012 的 assert_admin）。
-- 這支測試在批次 23 只寫檔；套用 0025 前後由 Opus 在使用者同意後於正式庫跑。
--
-- 測試項目（正式庫已有真實資料，所以數字一律用「放入測試資料前後的差」判斷）：
--   1. 非管理員（已登入）呼叫 8 支 function 全部回 42501
--   2. 管理員：目標統計、考試日期分組、每日註冊、月留存、最後活躍分布、回報統計、容量
--      的數字都對（含 days 夾在 1–730）
--   3. 8 支 function 的回傳欄位沒有 uuid、email、user_id、message、title
--   4. anon 沒有 execute 權限（has_function_privilege 與實際呼叫）；authenticated 有
--   5. 全部以唯讀交易呼叫也能成功（確認沒有寫任何表）
--
-- 做法：測試使用者與資料在這個交易內建立，最後 rollback。

begin;

do $$
declare
  uid_admin uuid := '88888888-8888-4888-8888-888888888880';
  uid_a uuid := '88888888-8888-4888-8888-888888888881';  -- 有作答（今天、40 天前開始）、國考 +10 天、學校目標
  uid_b uuid := '88888888-8888-4888-8888-888888888882';  -- 什麼都沒有、國考未設日期
  uid_c uuid := '88888888-8888-4888-8888-888888888883';  -- 10 天前註冊、5 年前登入、封存目標
  uid_d uuid := '88888888-8888-4888-8888-888888888884';  -- 作答昨天（第一次也是昨天）、國考 +60 天
  uid_e uuid := '88888888-8888-4888-8888-888888888885';  -- 100 天前登入、國考已過期 5 天
  uid_f uuid := '88888888-8888-4888-8888-888888888886';  -- 1.5 年前看過知識頁、國考 +200 天
  uid_x uuid := '88888888-8888-4888-8888-888888888887';  -- 一般使用者（非管理員）
  today date := (now() at time zone 'Asia/Taipei')::date;
  tday  int  := taipei_day(now());
  fn    text;
  fns   text[] := array[
    'admin_plan_stats()', 'admin_plan_exam_dates()', 'admin_signup_daily(30)',
    'admin_retention_monthly()', 'admin_inactivity_buckets()', 'admin_report_stats()',
    'admin_report_pending_by_category()', 'admin_capacity()'
  ];
  sigs  text[] := array[
    'admin_plan_stats()', 'admin_plan_exam_dates()', 'admin_signup_daily(integer)',
    'admin_retention_monthly()', 'admin_inactivity_buckets()', 'admin_report_stats()',
    'admin_report_pending_by_category()', 'admin_capacity()'
  ];
  s0 record;  s1 record;
  n0 int;  n1 int;
  b0 int;  b1 int;
  i int;
  bad text;
  total_users int;
  sum_buckets int;
begin
  insert into auth.users (id) values (uid_admin), (uid_x) on conflict (id) do nothing;
  insert into admins (user_id) values (uid_admin) on conflict (user_id) do nothing;

  -- ===== 1. 非管理員 =====
  perform set_config('request.jwt.claim.sub', uid_x::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_x::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  foreach fn in array fns loop
    begin
      execute 'select * from ' || fn;
      raise exception 'FAIL 1: non-admin could call %', fn;
    exception when insufficient_privilege then
      if sqlerrm <> 'forbidden' then raise exception 'FAIL 1: % raised unexpected message %', fn, sqlerrm; end if;
    end;
  end loop;
  execute 'reset role';
  raise notice 'PASS 1: non-admin gets 42501 (forbidden) from all 8 functions';

  -- ===== 2. 管理員：先取基準，再放資料，用差判斷 =====
  perform set_config('request.jwt.claim.sub', uid_admin::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_admin::text, 'role', 'authenticated')::text, true);
  -- 這一段不切角色：function 是 security definer，只看 auth.uid()（身分由 jwt claim 決定）

  create temp table t_plan0 on commit drop as select * from admin_plan_stats();
  create temp table t_date0 on commit drop as select * from admin_plan_exam_dates();
  create temp table t_sign0 on commit drop as select * from admin_signup_daily(30);
  create temp table t_ret0 on commit drop as select * from admin_retention_monthly();
  create temp table t_inact0 on commit drop as select * from admin_inactivity_buckets();
  create temp table t_rep0 on commit drop as select * from admin_report_stats();
  create temp table t_cat0 on commit drop as select * from admin_report_pending_by_category();

  -- 測試資料
  insert into auth.users (id, created_at, last_sign_in_at) values
    (uid_a, now(), null),
    (uid_b, now(), null),
    (uid_c, now() - interval '10 days', now() - interval '5 years'),
    (uid_d, now(), null),
    (uid_e, now(), now() - interval '100 days'),
    (uid_f, now(), null);

  insert into user_activity (user_id, first_day, last_day, active_days) values
    (uid_a, tday - 40, tday, 5),
    (uid_d, tday - 1, tday - 1, 1);
  insert into user_last_visit (user_id, slug, visited_at) values
    (uid_f, 'test-0025', now() - interval '1.5 years');

  insert into user_plans (user_id, kind, title, exam_date, scope, status) values
    (uid_a, 'national', 'test_0025 secret title', today + 10, '{}'::jsonb, 'active'),
    (uid_a, 'school', 'test_0025 school', today + 20, '{}'::jsonb, 'active'),
    (uid_b, 'national', 'test_0025 nodate', null, '{}'::jsonb, 'active'),
    (uid_c, 'national', 'test_0025 archived', today + 5, '{}'::jsonb, 'archived'),
    (uid_d, 'national', 'test_0025 d', today + 60, '{}'::jsonb, 'active'),
    (uid_e, 'national', 'test_0025 e', today - 5, '{}'::jsonb, 'active'),
    (uid_f, 'national', 'test_0025 f', today + 200, '{}'::jsonb, 'active');

  insert into error_reports (user_id, category, message, page_path, status, resolved_at, created_at) values
    (uid_a, 'site', 'test_0025 new site', '/t', 'new', null, now()),
    (uid_a, 'question', 'test_0025 new old question', '/t', 'new', null, now() - interval '7 days 1 hour'),
    (uid_a, 'site', 'test_0025 resolved', '/t', 'resolved', now() - interval '3 days', now() - interval '5 days'),
    (uid_a, 'site', 'test_0025 wontfix', '/t', 'wontfix', now() - interval '2 days', now() - interval '4 days'),
    (uid_a, 'site', 'test_0025 withdrawn', '/t', 'withdrawn', now() - interval '1 day', now() - interval '2 days');

  -- 2a. 目標統計
  select * into s0 from t_plan0;
  select * into s1 from admin_plan_stats();
  if s1.national_users - s0.national_users <> 5 then raise exception 'FAIL 2a: national_users delta % (want 5)', s1.national_users - s0.national_users; end if;
  if s1.school_users - s0.school_users <> 1 then raise exception 'FAIL 2a: school_users delta'; end if;
  if s1.school_plans - s0.school_plans <> 1 then raise exception 'FAIL 2a: school_plans delta'; end if;
  if s1.both_users - s0.both_users <> 1 then raise exception 'FAIL 2a: both_users delta'; end if;
  if s1.national_le30 - s0.national_le30 <> 1 then raise exception 'FAIL 2a: national_le30 delta'; end if;
  if s1.national_31_90 - s0.national_31_90 <> 1 then raise exception 'FAIL 2a: national_31_90 delta'; end if;
  if s1.national_gt90 - s0.national_gt90 <> 1 then raise exception 'FAIL 2a: national_gt90 delta'; end if;
  if s1.national_expired - s0.national_expired <> 1 then raise exception 'FAIL 2a: national_expired delta'; end if;
  if s1.national_no_date - s0.national_no_date <> 1 then raise exception 'FAIL 2a: national_no_date delta'; end if;
  if s1.archived_plans - s0.archived_plans <> 1 then raise exception 'FAIL 2a: archived_plans delta'; end if;
  raise notice 'PASS 2a: admin_plan_stats counts users, school plans, countdown buckets, archived';

  -- 2b. 考試日期分組
  select coalesce(sum(users), 0)::int into n0 from t_date0 where exam_date = today + 10;
  select coalesce(sum(users), 0)::int into n1 from admin_plan_exam_dates() where exam_date = today + 10;
  if n1 - n0 <> 1 then raise exception 'FAIL 2b: exam_date group delta % (want 1)', n1 - n0; end if;
  if exists (select 1 from admin_plan_exam_dates() where exam_date = today + 5) and
     (select coalesce(sum(users), 0) from admin_plan_exam_dates() where exam_date = today + 5)
     <> (select coalesce(sum(users), 0) from t_date0 where exam_date = today + 5) then
    raise exception 'FAIL 2b: archived plan leaked into exam_date groups';
  end if;
  raise notice 'PASS 2b: admin_plan_exam_dates groups active national plans only';

  -- 2c. 每日註冊
  select coalesce(sum(signups), 0)::int, coalesce(sum(signups_answered), 0)::int into n0, b0 from t_sign0 where day = today;
  select coalesce(sum(signups), 0)::int, coalesce(sum(signups_answered), 0)::int into n1, b1 from admin_signup_daily(30) where day = today;
  if n1 - n0 <> 5 then raise exception 'FAIL 2c: today signups delta % (want 5)', n1 - n0; end if;
  if b1 - b0 <> 2 then raise exception 'FAIL 2c: today signups_answered delta % (want 2)', b1 - b0; end if;
  select coalesce(sum(signups), 0)::int into n0 from t_sign0 where day = today - 10;
  select coalesce(sum(signups), 0)::int into n1 from admin_signup_daily(30) where day = today - 10;
  if n1 - n0 <> 1 then raise exception 'FAIL 2c: 10-days-ago signups delta'; end if;
  select count(*)::int into n0 from admin_signup_daily(0);
  if n0 <> 1 then raise exception 'FAIL 2c: days=0 should clamp to 1 row, got %', n0; end if;
  select count(*)::int into n0 from admin_signup_daily(100000);
  if n0 <> 730 then raise exception 'FAIL 2c: days=100000 should clamp to 730 rows, got %', n0; end if;
  raise notice 'PASS 2c: admin_signup_daily counts per Taipei day, signups_answered, days clamped to 1–730';

  -- 2d. 月留存（對全部月份加總取差）
  select coalesce(sum(registered), 0), coalesce(sum(answered), 0) into n0, b0 from t_ret0;
  select coalesce(sum(registered), 0), coalesce(sum(answered), 0) into n1, b1 from admin_retention_monthly();
  if n1 - n0 <> 6 then raise exception 'FAIL 2d: registered delta % (want 6)', n1 - n0; end if;
  if b1 - b0 <> 2 then raise exception 'FAIL 2d: answered delta % (want 2)', b1 - b0; end if;
  select coalesce(sum(returned_7d), 0), coalesce(sum(returned_28d), 0) into n0, b0 from t_ret0;
  select coalesce(sum(returned_7d), 0), coalesce(sum(returned_28d), 0) into n1, b1 from admin_retention_monthly();
  if n1 - n0 <> 1 then raise exception 'FAIL 2d: returned_7d delta % (want 1)', n1 - n0; end if;
  if b1 - b0 <> 1 then raise exception 'FAIL 2d: returned_28d delta % (want 1)', b1 - b0; end if;
  raise notice 'PASS 2d: admin_retention_monthly registered / answered / returned_7d / returned_28d';

  -- 2e. 最後活躍距今
  if (select count(*) from admin_inactivity_buckets()) <> 8 then raise exception 'FAIL 2e: expect 8 buckets'; end if;
  select
    (select users from admin_inactivity_buckets() where bucket = '7 天內') - (select users from t_inact0 where bucket = '7 天內'),
    (select users from admin_inactivity_buckets() where bucket = '4.5 年以上') - (select users from t_inact0 where bucket = '4.5 年以上')
    into n1, b1;
  if n1 <> 2 then raise exception 'FAIL 2e: "7 天內" delta % (want 2: a today, d yesterday)', n1; end if;
  if b1 <> 1 then raise exception 'FAIL 2e: "4.5 年以上" delta % (want 1: c)', b1; end if;
  if (select users from admin_inactivity_buckets() where bucket = '91 天–1 年') - (select users from t_inact0 where bucket = '91 天–1 年') <> 1 then
    raise exception 'FAIL 2e: "91 天–1 年" delta (want 1: e, last sign-in 100 days ago)';
  end if;
  if (select users from admin_inactivity_buckets() where bucket = '1–2 年') - (select users from t_inact0 where bucket = '1–2 年') <> 1 then
    raise exception 'FAIL 2e: "1–2 年" delta (want 1: f, last visit 1.5 years ago)';
  end if;
  if (select users from admin_inactivity_buckets() where bucket = '從沒用過') - (select users from t_inact0 where bucket = '從沒用過') <> 1 then
    raise exception 'FAIL 2e: "從沒用過" delta (want 1: b)';
  end if;
  select count(*)::int into total_users from auth.users;
  select coalesce(sum(users), 0)::int into sum_buckets from admin_inactivity_buckets();
  if sum_buckets <> total_users then raise exception 'FAIL 2e: buckets sum % <> auth.users count %', sum_buckets, total_users; end if;
  raise notice 'PASS 2e: admin_inactivity_buckets takes the latest of activity / last visit / last sign-in; buckets add up to all users';

  -- 2f. 回報統計
  select * into s0 from t_rep0;
  select * into s1 from admin_report_stats();
  if s1.new_count - s0.new_count <> 2 then raise exception 'FAIL 2f: new_count delta'; end if;
  if s1.resolved_count - s0.resolved_count <> 1 then raise exception 'FAIL 2f: resolved_count delta'; end if;
  if s1.wontfix_count - s0.wontfix_count <> 1 then raise exception 'FAIL 2f: wontfix_count delta'; end if;
  if s1.withdrawn_count - s0.withdrawn_count <> 1 then raise exception 'FAIL 2f: withdrawn_count delta'; end if;
  if s1.oldest_pending_days is null or s1.oldest_pending_days < 7 then raise exception 'FAIL 2f: oldest_pending_days % (want >= 7)', s1.oldest_pending_days; end if;
  if s1.avg_handle_days is null or s1.median_handle_days is null then raise exception 'FAIL 2f: avg / median should not be null'; end if;
  select coalesce(sum(pending), 0)::int into n0 from t_cat0 where category = 'site';
  select coalesce(sum(pending), 0)::int into n1 from admin_report_pending_by_category() where category = 'site';
  if n1 - n0 <> 1 then raise exception 'FAIL 2f: pending site delta'; end if;
  select coalesce(sum(pending), 0)::int into n0 from t_cat0 where category = 'question';
  select coalesce(sum(pending), 0)::int into n1 from admin_report_pending_by_category() where category = 'question';
  if n1 - n0 <> 1 then raise exception 'FAIL 2f: pending question delta'; end if;
  raise notice 'PASS 2f: admin_report_stats and pending-by-category (withdrawn excluded from pending and handled)';

  -- 2g. 容量
  if (select count(*) from admin_capacity() where kind = 'database' and bytes > 0) <> 1 then raise exception 'FAIL 2g: database row'; end if;
  if (select count(*) from admin_capacity() where kind = 'auth_users' and bytes > 0) <> 1 then raise exception 'FAIL 2g: auth_users row'; end if;
  if (select est_rows from admin_capacity() where kind = 'auth_users') <> total_users then raise exception 'FAIL 2g: auth_users est_rows should be the real count'; end if;
  if (select count(*) from admin_capacity() where kind = 'public_user_data' and bytes > 0 and user_data) <> 1 then raise exception 'FAIL 2g: public_user_data row'; end if;
  if (select count(*) from admin_capacity() where kind = 'public_content') <> 1 then raise exception 'FAIL 2g: public_content row'; end if;
  n0 := (select count(*) from admin_capacity() where kind = 'table');
  if n0 < 1 or n0 > 15 then raise exception 'FAIL 2g: table rows % (want 1–15)', n0; end if;
  raise notice 'PASS 2g: admin_capacity returns database / auth / user-data / content totals and at most 15 tables';

  -- ===== 3. 回傳欄位沒有身分欄位 =====
  select string_agg(p.proname || ' → ' || pg_get_function_result(p.oid), '; ') into bad
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace and n.nspname = 'public'
  where p.proname in ('admin_plan_stats', 'admin_plan_exam_dates', 'admin_signup_daily', 'admin_retention_monthly',
                      'admin_inactivity_buckets', 'admin_report_stats', 'admin_report_pending_by_category', 'admin_capacity')
    and (pg_get_function_result(p.oid) ~* '(uuid|email|user_id|message|title)');
  if bad is not null then raise exception 'FAIL 3: identifying column in result: %', bad; end if;
  raise notice 'PASS 3: no uuid / email / user_id / message / title in any return type';

  -- ===== 4. anon 沒有 execute，authenticated 有 =====
  for i in 1..array_length(sigs, 1) loop
    if has_function_privilege('anon', 'public.' || sigs[i], 'execute') then
      raise exception 'FAIL 4: anon has EXECUTE on %', sigs[i];
    end if;
    if not has_function_privilege('authenticated', 'public.' || sigs[i], 'execute') then
      raise exception 'FAIL 4: authenticated lacks EXECUTE on %', sigs[i];
    end if;
  end loop;
  execute 'set local role anon';
  foreach fn in array fns loop
    begin
      execute 'select * from ' || fn;
      raise exception 'FAIL 4: anon could call %', fn;
    exception when insufficient_privilege then
      null;
    end;
  end loop;
  execute 'reset role';
  raise notice 'PASS 4: anon has no EXECUTE (privilege check and real call), authenticated has it';

  -- ===== 5. 唯讀交易也能呼叫（沒有寫任何表）；這段必須放最後 =====
  perform set_config('request.jwt.claim.sub', uid_admin::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_admin::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  execute 'set local transaction_read_only = on';
  foreach fn in array fns loop
    execute 'select count(*) from ' || fn;
  end loop;
  execute 'reset role';
  raise notice 'PASS 5: all 8 functions run in a read-only transaction';

  raise notice 'ALL 5 TESTS PASSED — rolling back transaction';
end $$;

rollback;
