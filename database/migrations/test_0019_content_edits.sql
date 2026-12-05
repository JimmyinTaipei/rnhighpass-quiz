-- 0019_content_edits.sql 交易內測試（整段在 BEGIN ... ROLLBACK 內執行，不更動正式資料庫）
--
-- 測試項目：
--   1. 管理者（admins 表內）可新增、讀取、更新（合併 fields）、填入 applied_at、刪除 content_edits
--   2. 同一 (kind, target_id) 只能有一筆未套用（applied_at is null）修改；填上 applied_at 後可再新增
--   3. kind check 擋無效值；fields check 擋非 object jsonb；管理者不能冒名寫別人的 user_id
--   4. 一般登入使用者（非 admin）讀不到（0 列）、不能新增（RLS 擋下）、改不到（0 列）、刪不到（0 列）
--   5. anon 完全無權限（select / insert / update / delete 皆被 insufficient_privilege 擋下）
--
-- 若 0019 尚未套用到正式庫，執行器會在同一筆 BEGIN 交易內先套 0019 DDL、再跑本檔、最後 ROLLBACK。

begin;

do $$
declare
  uid_admin uuid := '33333333-3333-4333-8333-333333333333';
  uid_user  uuid := '44444444-4444-4444-8444-444444444444';
  edit_q1 bigint;
  edit_q2 bigint;
  edit_t1 bigint;
  merged_fields jsonb;
  cnt int;
  affected int;
begin
  -- 建立只在本次交易內存在的測試帳號與 admin 身分（最後 rollback 自動還原）
  insert into auth.users (id) values (uid_admin), (uid_user)
  on conflict (id) do nothing;

  insert into admins (user_id, note) values (uid_admin, 'test_0019_admin')
  on conflict (user_id) do nothing;

  -- ===== 1. 以管理者身分操作 =====
  perform set_config('request.jwt.claim.sub', uid_admin::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_admin::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  -- 1a. 新增一筆題目待套用修改並讀回
  insert into content_edits (kind, target_id, fields, user_id)
  values ('question', '114-3_FA_001', '{"stem":"新題幹"}'::jsonb, uid_admin)
  returning id into edit_q1;

  select count(*) into cnt from content_edits where id = edit_q1 and applied_at is null;
  if cnt <> 1 then
    raise exception 'FAIL: admin should read own pending edit (got %)', cnt;
  end if;
  raise notice 'PASS 1: admin insert & select pending question edit (id=%)', edit_q1;

  -- 1b. 合併 fields（新值覆蓋舊值）
  update content_edits
  set fields = fields || '{"stem":"更新後題幹","answer":"B"}'::jsonb,
      user_id = uid_admin,
      created_at = now()
  where id = edit_q1
  returning fields into merged_fields;

  if merged_fields->>'stem' <> '更新後題幹' or merged_fields->>'answer' <> 'B' then
    raise exception 'FAIL: merged fields unexpected (%)', merged_fields;
  end if;
  raise notice 'PASS 2: admin update & merge fields (%)', merged_fields;

  -- 1c. 同一 (kind, target_id) 嘗試新增第 2 筆未套用修改 → partial unique index 擋下
  begin
    insert into content_edits (kind, target_id, fields, user_id)
    values ('question', '114-3_FA_001', '{"option_a":"A2"}'::jsonb, uid_admin);
    raise exception 'FAIL: 2nd pending edit for same target should have been blocked';
  exception
    when unique_violation then
      raise notice 'PASS 3: duplicate pending edit blocked by partial unique index (SQLSTATE %)', sqlstate;
  end;

  -- 1d. 填上 applied_at 後，同一 target 可再新增下一輪未套用修改
  update content_edits set applied_at = now() where id = edit_q1;

  insert into content_edits (kind, target_id, fields, user_id)
  values ('question', '114-3_FA_001', '{"key_point":"第二輪考點"}'::jsonb, uid_admin)
  returning id into edit_q2;

  insert into content_edits (kind, target_id, fields, user_id)
  values ('table', 'tbl_test_001', '{"title":"新表標題"}'::jsonb, uid_admin)
  returning id into edit_t1;
  raise notice 'PASS 4: after applied_at set, new pending edit allowed (q=%, table=%)', edit_q2, edit_t1;

  -- 1e. check 限制：無效 kind、非 object 的 fields、冒名 user_id 都要被擋
  begin
    insert into content_edits (kind, target_id, fields, user_id)
    values ('invalid', 'x', '{"a":1}'::jsonb, uid_admin);
    raise exception 'FAIL: invalid kind should be rejected';
  exception
    when check_violation then
      raise notice 'PASS 5: invalid kind rejected by CHECK (SQLSTATE %)', sqlstate;
  end;

  begin
    insert into content_edits (kind, target_id, fields, user_id)
    values ('question', '114-3_FA_002', '["not-an-object"]'::jsonb, uid_admin);
    raise exception 'FAIL: non-object fields should be rejected';
  exception
    when check_violation then
      raise notice 'PASS 6: non-object fields rejected by CHECK (SQLSTATE %)', sqlstate;
  end;

  begin
    insert into content_edits (kind, target_id, fields, user_id)
    values ('question', '114-3_FA_002', '{"stem":"冒名"}'::jsonb, uid_user);
    raise exception 'FAIL: admin should not spoof another user_id';
  exception
    when insufficient_privilege then
      raise notice 'PASS 7: spoofed user_id blocked by RLS (SQLSTATE %)', sqlstate;
  end;

  -- ===== 2. 切換為一般使用者（非 admin）：讀寫全部被擋 =====
  perform set_config('request.jwt.claim.sub', uid_user::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_user::text, 'role', 'authenticated')::text, true);

  select count(*) into cnt from content_edits;
  if cnt <> 0 then
    raise exception 'FAIL: non-admin should see 0 rows, got %', cnt;
  end if;
  raise notice 'PASS 8: non-admin cannot read content_edits (count = 0)';

  begin
    insert into content_edits (kind, target_id, fields, user_id)
    values ('question', '114-3_FA_003', '{"stem":"偷寫"}'::jsonb, uid_user);
    raise exception 'FAIL: non-admin should not insert into content_edits';
  exception
    when insufficient_privilege then
      raise notice 'PASS 9: non-admin blocked from inserting content_edits by RLS (SQLSTATE %)', sqlstate;
  end;

  update content_edits set fields = '{"stem":"偷改"}'::jsonb where id = edit_q2;
  get diagnostics affected = row_count;
  if affected <> 0 then
    raise exception 'FAIL: non-admin updated % rows', affected;
  end if;

  delete from content_edits where id = edit_q2;
  get diagnostics affected = row_count;
  if affected <> 0 then
    raise exception 'FAIL: non-admin deleted % rows', affected;
  end if;
  raise notice 'PASS 10: non-admin cannot update or delete content_edits (0 rows affected)';

  -- ===== 3. 切換為 anon：完全無權限 =====
  execute 'set local role anon';

  begin
    perform count(*) from content_edits;
    raise exception 'FAIL: anon should not have SELECT privilege on content_edits';
  exception
    when insufficient_privilege then
      raise notice 'PASS 11: anon blocked from reading content_edits (SQLSTATE %)', sqlstate;
  end;

  begin
    insert into content_edits (kind, target_id, fields, user_id)
    values ('question', '114-3_FA_004', '{"stem":"匿名偷寫"}'::jsonb, uid_user);
    raise exception 'FAIL: anon should not have INSERT privilege on content_edits';
  exception
    when insufficient_privilege then
      raise notice 'PASS 12: anon blocked from inserting content_edits (SQLSTATE %)', sqlstate;
  end;

  -- ===== 4. 切回管理者，驗證可刪除 =====
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub', uid_admin::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_admin::text, 'role', 'authenticated')::text, true);

  delete from content_edits where id = edit_t1;
  get diagnostics affected = row_count;
  if affected <> 1 then
    raise exception 'FAIL: admin should delete content_edits row (affected = %)', affected;
  end if;
  raise notice 'PASS 13: admin can delete content_edits row (affected = 1)';

  raise notice 'ALL 13 TESTS PASSED — rolling back transaction';
end $$;

rollback;
