-- 0018_user_plans.sql 交易內測試（整段在 BEGIN ... ROLLBACK 內執行，不更動正式資料庫）
--
-- 測試項目：
--   1. 本人可新增、讀取、更新（含 updated_at 觸發）、刪除自己的目標
--   2. 進行中（status = 'active'）的 national 目標每人只能有一筆（partial unique index 擋第 2 筆）
--   3. 封存（status = 'archived'）後可再建立新的 active national 目標
--   4. kind 的 check 保留 'school'、擋無效值
--   5. 別人（User B）讀不到、改不到、刪不到 User A 的資料，也寫不進 user_id = User A
--   6. anon 完全無權限讀取
--
-- 若 0018 尚未套用到正式庫，測試執行器會在同一筆 BEGIN 交易內先套 0018 DDL、再跑本檔、最後 ROLLBACK。

begin;

do $$
declare
  uid_a uuid := '11111111-1111-4111-8111-111111111111';
  uid_b uuid := '22222222-2222-4222-8222-222222222222';
  plan_a1 uuid;
  plan_a2 uuid;
  plan_school uuid;
  old_updated timestamptz;
  new_updated timestamptz;
  cnt int;
  affected int;
begin
  -- 建立兩筆只在本次交易內存在的測試使用者（最後 rollback 自動還原）
  insert into auth.users (id) values (uid_a), (uid_b)
  on conflict (id) do nothing;

  -- ===== 1. 以 User A 身分操作 =====
  perform set_config('request.jwt.claim.sub', uid_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_a::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  -- 1a. 新增第 1 筆 active national 目標（刻意把 updated_at 設在昨天，驗證 UPDATE 觸發器會刷新）
  insert into user_plans (user_id, kind, title, exam_date, scope, updated_at)
  values (
    uid_a,
    'national',
    '護理師國考',
    date '2027-02-20',
    '{"from":"111-1","to":"115-3","groups":["BM","FA","MS","OP","PC"]}'::jsonb,
    now() - interval '1 day'
  )
  returning id, updated_at into plan_a1, old_updated;

  select count(*) into cnt from user_plans where id = plan_a1;
  if cnt <> 1 then
    raise exception 'FAIL: User A should read own plan (got %)', cnt;
  end if;
  raise notice 'PASS 1: User A insert & select own national plan (%)', plan_a1;

  -- 1b. 更新自己的目標並驗證 updated_at 觸發器
  update user_plans
  set title = '116-1 護理師國考'
  where id = plan_a1
  returning updated_at into new_updated;

  if new_updated <= old_updated then
    raise exception 'FAIL: updated_at trigger did not advance updated_at (% <= %)', new_updated, old_updated;
  end if;
  raise notice 'PASS 2: User A update & updated_at trigger (% -> %)', old_updated, new_updated;

  -- 1c. 嘗試新增第 2 筆進行中 national 目標 → 必須被 partial unique index 擋下
  begin
    insert into user_plans (user_id, kind, title, exam_date, scope)
    values (
      uid_a,
      'national',
      '第二筆進行中國考',
      date '2027-07-31',
      '{"from":"111-1","to":"115-3","groups":["BM","FA","MS","OP","PC"]}'::jsonb
    );
    raise exception 'FAIL: 2nd active national plan should have been blocked';
  exception
    when unique_violation then
      raise notice 'PASS 3: 2nd active national plan blocked by partial unique index (SQLSTATE %)', sqlstate;
  end;

  -- 1d. 封存第 1 筆後，可再新增新的 active national 目標
  update user_plans set status = 'archived' where id = plan_a1;
  insert into user_plans (user_id, kind, title, exam_date, scope)
  values (
    uid_a,
    'national',
    '護理師國考（新一輪）',
    date '2027-07-31',
    '{"from":"111-1","to":"115-3","groups":["BM","FA","MS","OP","PC"]}'::jsonb
  )
  returning id into plan_a2;
  raise notice 'PASS 4: After archiving 1st plan, new active national plan allowed (%)', plan_a2;

  -- 1e. kind 保留 'school'，無效 kind 被 check 擋下
  insert into user_plans (user_id, kind, title, exam_date, scope)
  values (
    uid_a,
    'school',
    '內外 期中考',
    date '2027-04-15',
    '{"subjectId":"07_內外","chapterIds":[101,102],"from":null,"to":null}'::jsonb
  )
  returning id into plan_school;

  begin
    insert into user_plans (user_id, kind, title, exam_date, scope)
    values (uid_a, 'invalid_kind', '壞資料', null, '{}'::jsonb);
    raise exception 'FAIL: invalid kind should have been rejected';
  exception
    when check_violation then
      raise notice 'PASS 5: kind allows school (%) and rejects invalid kind (SQLSTATE %)', plan_school, sqlstate;
  end;

  -- 1f. User A 嘗試冒充寫入 User B 的目標 → 必須被 RLS 擋下
  begin
    insert into user_plans (user_id, kind, title, exam_date, scope)
    values (uid_b, 'national', '冒充寫入', date '2027-02-20', '{"from":null,"to":null,"groups":["BM"]}'::jsonb);
    raise exception 'FAIL: User A should not insert for User B';
  exception
    when insufficient_privilege then
      raise notice 'PASS 6: User A blocked from inserting User B plan by RLS (SQLSTATE %)', sqlstate;
  end;

  -- ===== 2. 切換為 User B，驗證隔離 =====
  perform set_config('request.jwt.claim.sub', uid_b::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_b::text, 'role', 'authenticated')::text, true);

  select count(*) into cnt from user_plans;
  if cnt <> 0 then
    raise exception 'FAIL: User B should see 0 rows of User A, got %', cnt;
  end if;
  raise notice 'PASS 7: User B cannot read User A plans (count = 0)';

  update user_plans set title = '被偷改' where id = plan_a2;
  get diagnostics affected = row_count;
  if affected <> 0 then
    raise exception 'FAIL: User B updated % rows of User A', affected;
  end if;

  delete from user_plans where id = plan_a2;
  get diagnostics affected = row_count;
  if affected <> 0 then
    raise exception 'FAIL: User B deleted % rows of User A', affected;
  end if;
  raise notice 'PASS 8: User B cannot update or delete User A plans (0 rows affected)';

  begin
    insert into user_plans (user_id, kind, title, exam_date, scope)
    values (uid_a, 'school', '偷塞給 A', date '2027-05-01', '{}'::jsonb);
    raise exception 'FAIL: User B should not insert for User A';
  exception
    when insufficient_privilege then
      raise notice 'PASS 9: User B blocked from inserting for User A by RLS (SQLSTATE %)', sqlstate;
  end;

  -- ===== 3. 切換為 anon，驗證完全無權限 =====
  execute 'set local role anon';
  begin
    perform count(*) from user_plans;
    raise exception 'FAIL: anon should not have SELECT privilege on user_plans';
  exception
    when insufficient_privilege then
      raise notice 'PASS 10: anon blocked from reading user_plans (SQLSTATE %)', sqlstate;
  end;

  -- ===== 4. 切回 User A，驗證本人可刪除 =====
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub', uid_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_a::text, 'role', 'authenticated')::text, true);

  delete from user_plans where id = plan_a2;
  get diagnostics affected = row_count;
  if affected <> 1 then
    raise exception 'FAIL: User A should delete own plan (affected = %)', affected;
  end if;
  raise notice 'PASS 11: User A can delete own plan (affected = 1)';

  raise notice 'ALL 11 TESTS PASSED — rolling back transaction';
end $$;

rollback;
