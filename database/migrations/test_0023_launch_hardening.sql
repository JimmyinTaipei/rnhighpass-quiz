-- 0023_launch_hardening.sql 交易內測試（整段在 BEGIN ... ROLLBACK 內執行，不更動正式資料庫）
--
-- 測試項目：
--   1. #7 （delete_my_data 權限與未登入）：anon 不可呼叫（42501）；無 sub claim 時回 not_logged_in（42501）
--   2. #7 （delete_my_data 原子性回滾）：以暫時 BEFORE DELETE 觸發器模擬第 7 張表（user_plans）失敗，
--      驗證前 6 張表（user_paper_state、user_activity、三張收藏表、user_last_visit）全數回滾保留
--   3. #7 （delete_my_data 正常範圍）：成功刪除 uid_a 的全部 7 張表並回傳 uid_a，
--      同時保留 uid_a 的 error_reports 與 uid_b 的全部 7 張表
--   4. #12（回報限流與鎖定義）：authenticated 正常寫入 20 筆成功，第 21 筆報 report_rate_limited（P0001）；
--      確認 enforce_report_rate_limit() 含 pg_advisory_xact_lock 且對一般角色無執行權
--   5. #13（備份還原 replica 模式）：postgres 在交易內 set local session_replication_role = 'replica'
--      可還原跨多日 25 筆歷史 error_reports 並完整保留 created_at，切回 origin 後觸發器立即恢復生效
--   6. #14（學校考試 12 場上限）：未到期進行中（含今天）寫入 12 場成功、修改既有進行中場次成功；
--      第 13 場主動新增報 school_plans_limit（P0001）；已封存／已過期／國考目標仍可寫入；
--      重新啟用已封存或把已過期日期改到未來撞上限時報 school_plans_limit；
--      封存 1 場後可再新增 1 場進行中考試；不同帳號互不影響
--   7. #18（收藏總數 2,000 上限）：跨三張收藏表合計達 2,000 筆（1 題目 + 1 表格 + 1,998 知識）；
--      達上限時 ON CONFLICT DO NOTHING 重送已存在收藏仍成功；三張表新增第 2,001 筆皆報 favorites_limit（P0001）；
--      刪除 1 筆後可再新增 1 筆；不同帳號互不影響
--   8. #17（備份角色讀權）：service_role 對 user_plans、content_edits 具 SELECT 權限且實際 SELECT 成功；
--      確認三支新觸發函式對 public / anon / authenticated 皆無 EXECUTE 權限

begin;

do $$
declare
  uid_a            uuid := '88888888-8888-4888-8888-888888888881';
  uid_b            uuid := '88888888-8888-4888-8888-888888888882';
  uid_c            uuid := '88888888-8888-4888-8888-888888888883';
  q1               text;
  q2               text;
  deleted_uid      uuid;
  today_taipei     date := (now() at time zone 'Asia/Taipei')::date;
  plan_id          uuid;
  archived_plan_id uuid;
  expired_plan_id  uuid;
  cnt              bigint;
  cnt2             bigint;
  min_ts           timestamptz;
  max_ts           timestamptz;
  rep_ts           timestamptz;
  fn_def           text;
  i                int;
begin
  -- 建立僅在本次交易內存在的測試帳號（最後 rollback 自動還原）
  insert into auth.users (id) values (uid_a), (uid_b), (uid_c)
  on conflict (id) do nothing;

  -- 從正式題庫挑出 2 筆真實題號（滿足 user_favorites.question_id 外鍵）
  select id into q1 from questions order by id limit 1;
  select id into q2 from questions where id <> q1 order by id limit 1;
  if q1 is null or q2 is null then
    raise exception 'FAIL: need at least 2 questions in public.questions for test_0023';
  end if;

  -- =====================================================================
  -- 1. #7：delete_my_data() 權限、未登入、失敗回滾、範圍隔離
  -- =====================================================================

  -- 1a. anon 不可呼叫 delete_my_data()
  execute 'set local role anon';
  begin
    perform delete_my_data();
    raise exception 'FAIL: anon should not execute delete_my_data()';
  exception
    when insufficient_privilege then
      null;
  end;

  -- 1b. authenticated 但無 JWT sub（auth.uid() 為 null）→ 報 not_logged_in（42501）
  execute 'reset role';
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '{}', true);
  execute 'set local role authenticated';
  begin
    perform delete_my_data();
    raise exception 'FAIL: delete_my_data() without auth.uid() should raise not_logged_in';
  exception
    when insufficient_privilege then
      if sqlerrm <> 'not_logged_in' then
        raise exception 'FAIL: unexpected message for null auth.uid(): %', sqlerrm;
      end if;
      raise notice 'PASS 1: #7 anon denied & null auth.uid() raises not_logged_in (SQLSTATE %)', sqlstate;
  end;

  -- 1c. 為 uid_a 與 uid_b 在全部 7 張表＋error_reports 鋪入資料
  execute 'reset role';

  insert into user_paper_state (user_id, paper, state) values
    (uid_a, '115-3_BM', '{"001":[1,1,0,20000,"A"]}'::jsonb),
    (uid_b, '115-3_BM', '{"001":[1,1,0,20000,"B"]}'::jsonb);

  insert into user_activity (user_id, first_day, last_day, active_days, total_correct, total_wrong, days) values
    (uid_a, 20000, 20000, 1, 1, 0, '{"20000":[1,0]}'::jsonb),
    (uid_b, 20000, 20000, 1, 1, 0, '{"20000":[1,0]}'::jsonb);

  insert into user_favorites (user_id, question_id) values
    (uid_a, q1),
    (uid_b, q1);

  insert into user_knowledge_favorites (user_id, target) values
    (uid_a, 'test-0023-del-a'),
    (uid_b, 'test-0023-del-b');

  insert into user_table_favorites (user_id, table_id) values
    (uid_a, 'kb-test0023-del-a'),
    (uid_b, 'kb-test0023-del-b');

  insert into user_last_visit (user_id, slug) values
    (uid_a, 'test-0023-slug-a'),
    (uid_b, 'test-0023-slug-b');

  insert into user_plans (user_id, kind, title, exam_date, scope, status) values
    (uid_a, 'school', 'A 期中考', today_taipei + 7, '{"subjectId":"07_內外","chapterIds":[1],"from":null,"to":null}'::jsonb, 'active'),
    (uid_b, 'school', 'B 期中考', today_taipei + 7, '{"subjectId":"07_內外","chapterIds":[1],"from":null,"to":null}'::jsonb, 'active');

  insert into error_reports (user_id, category, message, page_path) values
    (uid_a, 'site', 'test_0023 preserve report after delete_my_data', '/privacy');

  -- 1d. 模擬第 7 張表（user_plans）刪除失敗 → 前 6 張表必須整批回滾
  create function public._test_0023_fail_delete()
  returns trigger
  language plpgsql
  as $fn$
  begin
    raise exception 'simulated_delete_failure' using errcode = 'P0002';
  end;
  $fn$;

  create trigger _trg_test_0023_fail_delete
    before delete on public.user_plans
    for each row execute function public._test_0023_fail_delete();

  perform set_config('request.jwt.claim.sub', uid_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_a::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  begin
    perform delete_my_data();
    raise exception 'FAIL: simulated trigger failure on user_plans should have aborted delete_my_data()';
  exception
    when sqlstate 'P0002' then
      null;
  end;

  execute 'reset role';
  drop trigger _trg_test_0023_fail_delete on public.user_plans;
  drop function public._test_0023_fail_delete();

  if (select count(*) from user_paper_state where user_id = uid_a) <> 1
     or (select count(*) from user_activity where user_id = uid_a) <> 1
     or (select count(*) from user_favorites where user_id = uid_a) <> 1
     or (select count(*) from user_knowledge_favorites where user_id = uid_a) <> 1
     or (select count(*) from user_table_favorites where user_id = uid_a) <> 1
     or (select count(*) from user_last_visit where user_id = uid_a) <> 1
     or (select count(*) from user_plans where user_id = uid_a) <> 1 then
    raise exception 'FAIL: delete_my_data() did not roll back all 7 tables atomically on failure';
  end if;
  raise notice 'PASS 2: #7 simulated failure on user_plans rolled back all 7 tables atomically';

  -- 1e. 正常呼叫 delete_my_data()：回傳 uid_a、清空 uid_a 7 張表、保留 error_reports 與 uid_b 全部資料
  perform set_config('request.jwt.claim.sub', uid_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_a::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  deleted_uid := delete_my_data();
  if deleted_uid is distinct from uid_a then
    raise exception 'FAIL: delete_my_data() returned %, expected %', deleted_uid, uid_a;
  end if;

  execute 'reset role';
  if (select count(*) from user_paper_state where user_id = uid_a) <> 0
     or (select count(*) from user_activity where user_id = uid_a) <> 0
     or (select count(*) from user_favorites where user_id = uid_a) <> 0
     or (select count(*) from user_knowledge_favorites where user_id = uid_a) <> 0
     or (select count(*) from user_table_favorites where user_id = uid_a) <> 0
     or (select count(*) from user_last_visit where user_id = uid_a) <> 0
     or (select count(*) from user_plans where user_id = uid_a) <> 0 then
    raise exception 'FAIL: delete_my_data() left rows behind in uid_a tables';
  end if;

  if (select count(*) from error_reports where user_id = uid_a) <> 1 then
    raise exception 'FAIL: delete_my_data() must not delete error_reports';
  end if;

  if (select count(*) from user_paper_state where user_id = uid_b) <> 1
     or (select count(*) from user_activity where user_id = uid_b) <> 1
     or (select count(*) from user_favorites where user_id = uid_b) <> 1
     or (select count(*) from user_knowledge_favorites where user_id = uid_b) <> 1
     or (select count(*) from user_table_favorites where user_id = uid_b) <> 1
     or (select count(*) from user_last_visit where user_id = uid_b) <> 1
     or (select count(*) from user_plans where user_id = uid_b) <> 1 then
    raise exception 'FAIL: delete_my_data() affected uid_b data';
  end if;
  raise notice 'PASS 3: #7 delete_my_data() deleted all 7 tables for uid_a only, preserved error_reports & uid_b';

  -- =====================================================================
  -- 2. #12：error_reports 限流序列化與第 21 筆阻擋
  -- =====================================================================

  select pg_get_functiondef('public.enforce_report_rate_limit()'::regprocedure) into fn_def;
  if position('pg_advisory_xact_lock' in fn_def) = 0 then
    raise exception 'FAIL: enforce_report_rate_limit() missing pg_advisory_xact_lock';
  end if;

  perform set_config('request.jwt.claim.sub', uid_b::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_b::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  for i in 1..20 loop
    insert into error_reports (user_id, category, message, page_path)
    values (uid_b, 'site', 'test_0023 rate limit #' || i, '/test-0023');
  end loop;

  begin
    insert into error_reports (user_id, category, message, page_path)
    values (uid_b, 'site', 'test_0023 21st report should fail', '/test-0023');
    raise exception 'FAIL: 21st report should have raised report_rate_limited';
  exception
    when raise_exception then
      if sqlerrm <> 'report_rate_limited' then
        raise exception 'FAIL: unexpected message on 21st report: %', sqlerrm;
      end if;
      raise notice 'PASS 4: #12 20 reports OK, 21st blocked by report_rate_limited with advisory lock in place';
  end;

  -- =====================================================================
  -- 3. #13：restore_user_backup.py 以 replica 模式還原跨日歷史 error_reports
  -- =====================================================================
  execute 'reset role';

  execute $sql$set local session_replication_role = 'replica'$sql$;
  for i in 1..25 loop
    insert into error_reports (user_id, category, message, page_path, created_at)
    values (
      uid_c,
      'site',
      'test_0023 restored historical report #' || i,
      '/restore-test',
      timestamptz '2026-01-01 00:00:00+00' + (i || ' days')::interval
    );
  end loop;
  execute $sql$set local session_replication_role = 'origin'$sql$;

  select count(*), min(created_at), max(created_at)
    into cnt, min_ts, max_ts
  from error_reports
  where user_id = uid_c;

  if cnt <> 25
     or min_ts <> timestamptz '2026-01-02 00:00:00+00'
     or max_ts <> timestamptz '2026-01-26 00:00:00+00' then
    raise exception 'FAIL: replica restore altered error_reports count or timestamps (cnt=%, min=%, max=%)', cnt, min_ts, max_ts;
  end if;

  -- 切回 origin 後，一般寫入刻意帶過去時間必須立即被觸發器改回 now()
  insert into error_reports (user_id, category, message, page_path, created_at)
  values (uid_c, 'site', 'test_0023 post-restore normal insert', '/restore-test', timestamptz '2000-01-01 00:00:00+00')
  returning created_at into rep_ts;

  if rep_ts <> now() then
    raise exception 'FAIL: after restoring origin mode, trigger did not override created_at to now() (got %)', rep_ts;
  end if;
  raise notice 'PASS 5: #13 replica mode restored 25 multi-day error_reports preserving timestamps; origin mode re-enabled trigger';

  -- =====================================================================
  -- 4. #14：user_plans 學校考試 12 場上限（新增、更新、封存、過期、重新啟用）
  -- =====================================================================

  select pg_get_functiondef('public.enforce_school_plans_limit()'::regprocedure) into fn_def;
  if position('pg_advisory_xact_lock' in fn_def) = 0 then
    raise exception 'FAIL: enforce_school_plans_limit() missing pg_advisory_xact_lock';
  end if;

  perform set_config('request.jwt.claim.sub', uid_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_a::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  -- 寫入 12 場未到期進行中的學校考試（i=0 為台北今日，確認今日計入進行中）
  for i in 0..11 loop
    insert into user_plans (user_id, kind, title, exam_date, scope, status)
    values (
      uid_a,
      'school',
      '學校考試 #' || (i + 1),
      today_taipei + i,
      '{"subjectId":"07_內外","chapterIds":[1],"from":null,"to":null}'::jsonb,
      'active'
    )
    returning id into plan_id;
  end loop;

  -- 修改既有進行中場次（不增加進行中場次總數）應允許
  update user_plans
  set title = '學校考試 #12（已改名）'
  where id = plan_id;

  -- 第 13 場未到期進行中學校考試必須被擋下
  begin
    insert into user_plans (user_id, kind, title, exam_date, scope, status)
    values (
      uid_a,
      'school',
      '學校考試 #13（應被擋）',
      today_taipei + 30,
      '{"subjectId":"07_內外","chapterIds":[1],"from":null,"to":null}'::jsonb,
      'active'
    );
    raise exception 'FAIL: 13th active school plan should raise school_plans_limit';
  exception
    when raise_exception then
      if sqlerrm <> 'school_plans_limit' then
        raise exception 'FAIL: unexpected error on 13th active school plan: %', sqlerrm;
      end if;
  end;

  -- 已封存、考試日已過、以及國考目標都不佔 12 場名額，應可順利新增
  insert into user_plans (user_id, kind, title, exam_date, scope, status)
  values (
    uid_a,
    'school',
    '已封存學校考試',
    today_taipei + 20,
    '{"subjectId":"07_內外","chapterIds":[1],"from":null,"to":null}'::jsonb,
    'archived'
  )
  returning id into archived_plan_id;

  insert into user_plans (user_id, kind, title, exam_date, scope, status)
  values (
    uid_a,
    'school',
    '已到期學校考試',
    today_taipei - 1,
    '{"subjectId":"07_內外","chapterIds":[1],"from":null,"to":null}'::jsonb,
    'active'
  )
  returning id into expired_plan_id;

  insert into user_plans (user_id, kind, title, exam_date, scope, status)
  values (
    uid_a,
    'national',
    '護理師國考',
    today_taipei + 60,
    '{"from":null,"to":null,"groups":["BM","FA","MS","OP","PC"]}'::jsonb,
    'active'
  );

  -- 滿 12 場時，重新啟用已封存場次或將已到期場次改回未來日皆須被擋下
  begin
    update user_plans set status = 'active' where id = archived_plan_id;
    raise exception 'FAIL: reactivating archived school plan at 12 should raise school_plans_limit';
  exception
    when raise_exception then
      if sqlerrm <> 'school_plans_limit' then
        raise exception 'FAIL: unexpected error on reactivating school plan: %', sqlerrm;
      end if;
  end;

  begin
    update user_plans set exam_date = today_taipei + 15 where id = expired_plan_id;
    raise exception 'FAIL: moving expired active school plan to future date at 12 should raise school_plans_limit';
  exception
    when raise_exception then
      if sqlerrm <> 'school_plans_limit' then
        raise exception 'FAIL: unexpected error on un-expiring school plan: %', sqlerrm;
      end if;
  end;

  -- 封存其中 1 場進行中考試後，即可再新增 1 場新的進行中學校考試
  update user_plans set status = 'archived' where id = plan_id;

  insert into user_plans (user_id, kind, title, exam_date, scope, status)
  values (
    uid_a,
    'school',
    '補位學校考試 #12',
    today_taipei + 45,
    '{"subjectId":"07_內外","chapterIds":[1],"from":null,"to":null}'::jsonb,
    'active'
  );

  -- uid_b 不受 uid_a 滿額影響
  execute 'reset role';
  perform set_config('request.jwt.claim.sub', uid_b::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_b::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  insert into user_plans (user_id, kind, title, exam_date, scope, status)
  values (
    uid_b,
    'school',
    'B 第二場考試',
    today_taipei + 10,
    '{"subjectId":"07_內外","chapterIds":[1],"from":null,"to":null}'::jsonb,
    'active'
  );
  raise notice 'PASS 6: #14 school plans limit (12 active OK, edit OK, 13th/reactivate blocked, archive frees slot, per-user isolated)';

  -- =====================================================================
  -- 5. #18：三張收藏表合計 2,000 筆上限
  -- =====================================================================
  execute 'reset role';

  select pg_get_functiondef('public.enforce_favorites_limit()'::regprocedure) into fn_def;
  if position('pg_advisory_xact_lock' in fn_def) = 0 then
    raise exception 'FAIL: enforce_favorites_limit() missing pg_advisory_xact_lock';
  end if;

  perform set_config('request.jwt.claim.sub', uid_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_a::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  -- uid_a 跨三表鋪滿 2,000 筆（1 題目 + 1 表格 + 1,998 知識）
  insert into user_favorites (user_id, question_id) values (uid_a, q1);
  insert into user_table_favorites (user_id, table_id) values (uid_a, 'kb-test0023-0001');
  insert into user_knowledge_favorites (user_id, target)
  select uid_a, 'test-0023-fav-' || g
  from generate_series(1, 1998) as g;

  -- 達 2,000 筆時，重送既有收藏（ON CONFLICT DO NOTHING）必須維持冪等成功
  insert into user_favorites (user_id, question_id)
  values (uid_a, q1)
  on conflict (user_id, question_id) do nothing;

  insert into user_knowledge_favorites (user_id, target)
  values (uid_a, 'test-0023-fav-1')
  on conflict (user_id, target) do nothing;

  insert into user_table_favorites (user_id, table_id)
  values (uid_a, 'kb-test0023-0001')
  on conflict (user_id, table_id) do nothing;

  -- 第 2,001 筆（無論寫進哪一張收藏表）皆須報 favorites_limit（P0001）
  begin
    insert into user_favorites (user_id, question_id) values (uid_a, q2);
    raise exception 'FAIL: 2001st favorite via user_favorites should raise favorites_limit';
  exception
    when raise_exception then
      if sqlerrm <> 'favorites_limit' then
        raise exception 'FAIL: unexpected message on user_favorites 2001st: %', sqlerrm;
      end if;
  end;

  begin
    insert into user_knowledge_favorites (user_id, target) values (uid_a, 'test-0023-fav-2001');
    raise exception 'FAIL: 2001st favorite via user_knowledge_favorites should raise favorites_limit';
  exception
    when raise_exception then
      if sqlerrm <> 'favorites_limit' then
        raise exception 'FAIL: unexpected message on user_knowledge_favorites 2001st: %', sqlerrm;
      end if;
  end;

  begin
    insert into user_table_favorites (user_id, table_id) values (uid_a, 'kb-test0023-2001');
    raise exception 'FAIL: 2001st favorite via user_table_favorites should raise favorites_limit';
  exception
    when raise_exception then
      if sqlerrm <> 'favorites_limit' then
        raise exception 'FAIL: unexpected message on user_table_favorites 2001st: %', sqlerrm;
      end if;
  end;

  -- 刪除 1 筆後可再新增 1 筆（跨表釋出名額）
  delete from user_knowledge_favorites where user_id = uid_a and target = 'test-0023-fav-1';
  insert into user_table_favorites (user_id, table_id) values (uid_a, 'kb-test0023-2001');

  -- uid_b 不受 uid_a 滿額影響
  execute 'reset role';
  perform set_config('request.jwt.claim.sub', uid_b::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_b::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  insert into user_knowledge_favorites (user_id, target) values (uid_b, 'test-0023-b-extra');
  raise notice 'PASS 7: #18 favorites 2000 combined limit OK (idempotent upsert OK, 2001st blocked on all 3 tables, delete frees slot, per-user isolated)';

  -- =====================================================================
  -- 6. #17：service_role 備份讀權與函式執行權限邊界
  -- =====================================================================
  execute 'reset role';

  if not has_table_privilege('service_role', 'public.user_plans', 'select') then
    raise exception 'FAIL: service_role missing SELECT privilege on public.user_plans';
  end if;
  if not has_table_privilege('service_role', 'public.content_edits', 'select') then
    raise exception 'FAIL: service_role missing SELECT privilege on public.content_edits';
  end if;

  execute 'set local role service_role';
  select count(*) into cnt from public.user_plans where user_id in (uid_a, uid_b);
  select count(*) into cnt2 from public.content_edits;
  if cnt < 1 then
    raise exception 'FAIL: service_role SELECT on public.user_plans returned unexpected count %', cnt;
  end if;
  if cnt2 < 0 then
    raise exception 'FAIL: service_role SELECT on public.content_edits failed';
  end if;

  execute 'reset role';

  -- 確認函式權限邊界：delete_my_data 僅 authenticated；三支觸發函式對 anon / authenticated 均無執行權
  if has_function_privilege('anon', 'public.delete_my_data()', 'execute')
     or not has_function_privilege('authenticated', 'public.delete_my_data()', 'execute') then
    raise exception 'FAIL: delete_my_data() execute privileges incorrect';
  end if;

  if has_function_privilege('anon', 'public.enforce_report_rate_limit()', 'execute')
     or has_function_privilege('authenticated', 'public.enforce_report_rate_limit()', 'execute')
     or has_function_privilege('anon', 'public.enforce_school_plans_limit()', 'execute')
     or has_function_privilege('authenticated', 'public.enforce_school_plans_limit()', 'execute')
     or has_function_privilege('anon', 'public.enforce_favorites_limit()', 'execute')
     or has_function_privilege('authenticated', 'public.enforce_favorites_limit()', 'execute') then
    raise exception 'FAIL: trigger functions should not grant EXECUTE to anon or authenticated';
  end if;

  raise notice 'PASS 8: #17 service_role SELECT on user_plans & content_edits verified, function EXECUTE boundaries OK';
  raise notice 'ALL 8 TESTS PASSED — rolling back transaction';
end $$;

rollback;
