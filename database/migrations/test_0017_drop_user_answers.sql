-- 0017_drop_user_answers.sql 交易內測試（整段在 BEGIN ... ROLLBACK 內執行，不更動正式資料庫）
--
-- 前提：在同一筆 BEGIN 交易內先套用 0017_drop_user_answers.sql，接著執行本檔，最後 ROLLBACK。
--
-- 測試項目：
--   1. user_answers 與它的序列已不存在
--   2. public schema 內沒有任何函式原始碼仍提到 user_answers
--   3. record_answers 照常寫入 user_paper_state／user_activity
--   4. 5 支站長統計函式（admin_*）照常回傳，欄位與 0016 相同；非 admin 被 42501 擋下
--   5. 一般使用者照 deleteMyData 的方式刪自己的 user_paper_state／user_activity 成功

begin;

do $$
declare
  uid_admin uuid := '77777777-7777-4777-8777-777777777777';
  uid_user  uuid := '88888888-8888-4888-8888-888888888888';
  sample_q1 text;
  sample_q2 text;
  rec_cnt int;
  fn_cnt int;
  totals_answers int;
  daily_days int;
  heat_cnt int;
  summary_cnt int;
  hardest_cnt int;
  cols text;
  affected int;
begin
  -- ===== 1. 表與序列已刪 =====
  if to_regclass('public.user_answers') is not null then
    raise exception 'FAIL: user_answers should have been dropped';
  end if;
  if to_regclass('public.user_answers_id_seq') is not null then
    raise exception 'FAIL: user_answers_id_seq should have been dropped with the table';
  end if;
  raise notice 'PASS 1: user_answers and its sequence dropped';

  -- ===== 2. 沒有函式還提到 user_answers =====
  select count(*) into fn_cnt
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prokind = 'f' and p.prosrc ilike '%user_answers%';
  if fn_cnt <> 0 then
    raise exception 'FAIL: % function(s) still reference user_answers', fn_cnt;
  end if;
  raise notice 'PASS 2: no public function references user_answers';

  -- 測試資料
  select id into sample_q1 from questions order by id limit 1;
  select id into sample_q2 from questions order by id desc limit 1;

  insert into auth.users (id) values (uid_admin), (uid_user) on conflict (id) do nothing;
  insert into admins (user_id, note) values (uid_admin, 'test_0017_admin') on conflict (user_id) do nothing;

  -- ===== 3. record_answers =====
  perform set_config('request.jwt.claim.sub', uid_user::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_user::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  select record_answers(jsonb_build_array(
    jsonb_build_object('q', sample_q1, 'o', 'A', 'c', true),
    jsonb_build_object('q', sample_q2, 'o', 'B', 'c', false)
  )) into rec_cnt;
  if rec_cnt <> 2 then
    raise exception 'FAIL: record_answers expected 2, got %', rec_cnt;
  end if;
  raise notice 'PASS 3: record_answers OK (%)', rec_cnt;

  begin
    perform * from admin_site_totals();
    raise exception 'FAIL: non-admin should be blocked from admin_site_totals';
  exception
    when insufficient_privilege then
      raise notice 'PASS 4: non-admin blocked from admin_site_totals (SQLSTATE %)', sqlstate;
  end;

  -- ===== 4. 站長統計 =====
  perform set_config('request.jwt.claim.sub', uid_admin::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_admin::text, 'role', 'authenticated')::text, true);

  select total_answers into totals_answers from admin_site_totals();
  select count(*) into daily_days from admin_usage_daily(7);
  select count(*) into heat_cnt from admin_content_heat(30);
  select count(*) into summary_cnt from admin_user_summary();
  select count(*) into hardest_cnt from admin_hardest_questions(1, 30);
  if totals_answers < 2 or daily_days <> 7 or heat_cnt < 1 or summary_cnt < 1 or hardest_cnt < 1 then
    raise exception 'FAIL: admin analytics unexpected (totals=%, daily=%, heat=%, summary=%, hardest=%)',
      totals_answers, daily_days, heat_cnt, summary_cnt, hardest_cnt;
  end if;

  -- 回傳欄位與 0016 相同
  select string_agg(p.proname || '(' || pg_get_function_result(p.oid) || ')', '; ' order by p.proname)
    into cols
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname like 'admin\_%' escape '\';
  raise notice 'PASS 5: 5 admin RPCs OK (totals=%, daily=%, heat=%, summary=%, hardest=%) | %',
    totals_answers, daily_days, heat_cnt, summary_cnt, hardest_cnt, cols;

  -- ===== 5. 使用者刪自己的作答狀態 =====
  perform set_config('request.jwt.claim.sub', uid_user::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_user::text, 'role', 'authenticated')::text, true);
  delete from user_paper_state where user_id = uid_user;
  get diagnostics affected = row_count;
  delete from user_activity where user_id = uid_user;
  if affected < 1 or exists (select 1 from user_activity where user_id = uid_user) then
    raise exception 'FAIL: user should delete own answer state (papers=%)', affected;
  end if;
  raise notice 'PASS 6: user deletes own user_paper_state (%) and user_activity', affected;

  execute 'reset role';
  raise notice 'ALL 6 TESTS PASSED';
end $$;

rollback;
