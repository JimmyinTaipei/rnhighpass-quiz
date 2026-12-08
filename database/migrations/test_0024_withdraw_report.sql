-- 0024_withdraw_report.sql 交易內測試（整段在 BEGIN ... ROLLBACK 內執行，不更動正式資料庫）
-- 前置：已套用 0024。尚未在任何資料庫執行過（批次 21 只寫檔）。
--
-- 測試項目：
--   1. 狀態檢查約束接受 withdrawn、拒絕未知值
--   2. 本人撤回自己的 new 回報：回 true，status = withdrawn、resolved_at 有值，列仍在
--   3. 重複撤回（已不是 new）回 false；別人撤回我的回報回 false 且不變；不存在的 id 回 false
--   4. 未登入（無 sub）報 not_logged_in；anon 沒有執行權
--   5. 一般使用者不能直接 UPDATE 或 DELETE 回報（0 列受影響，狀態不變）
--   6. 限流：已撤回的不計入 20 筆；含撤回的 24 小時總量 60 筆後再寫入報 report_rate_limited

begin;

do $$
declare
  uid_a uuid := '99999999-9999-4999-8999-999999999991';
  uid_b uuid := '99999999-9999-4999-8999-999999999992';
  uid_c uuid := '99999999-9999-4999-8999-999999999993';
  uid_d uuid := '99999999-9999-4999-8999-999999999994';
  rid   bigint;
  rid_b bigint;
  ok    boolean;
  st    text;
  rs    timestamptz;
  n     integer;
  i     integer;
  r     integer;
begin
  insert into auth.users (id) values (uid_a), (uid_b), (uid_c), (uid_d) on conflict (id) do nothing;

  insert into error_reports (user_id, category, message, page_path)
  values (uid_a, 'site', 'test_0024 a pending', '/report') returning id into rid;
  insert into error_reports (user_id, category, message, page_path)
  values (uid_b, 'site', 'test_0024 b pending', '/report') returning id into rid_b;

  -- 1. 約束
  update error_reports set status = 'withdrawn' where id = rid;
  update error_reports set status = 'new' where id = rid;
  begin
    update error_reports set status = 'bogus' where id = rid;
    raise exception 'FAIL: status bogus should violate check constraint';
  exception when check_violation then
    raise notice 'PASS 1: status check accepts withdrawn, rejects unknown';
  end;

  -- 2. 本人撤回
  perform set_config('request.jwt.claim.sub', uid_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_a::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  select withdraw_report(rid) into ok;
  if ok is not true then raise exception 'FAIL: owner withdraw should return true'; end if;
  select status, resolved_at into st, rs from error_reports where id = rid;
  if st <> 'withdrawn' or rs is null then raise exception 'FAIL: row not marked withdrawn (status=%, resolved_at=%)', st, rs; end if;
  raise notice 'PASS 2: owner withdraw returns true and marks the row, row is kept';

  -- 3. 重複、別人的、不存在的
  select withdraw_report(rid) into ok;
  if ok is not false then raise exception 'FAIL: second withdraw should return false'; end if;
  select withdraw_report(rid_b) into ok;
  if ok is not false then raise exception 'FAIL: withdrawing someone else''s report should return false'; end if;
  select withdraw_report(-1) into ok;
  if ok is not false then raise exception 'FAIL: unknown id should return false'; end if;
  execute 'reset role';
  select status into st from error_reports where id = rid_b;
  if st <> 'new' then raise exception 'FAIL: other user''s report changed to %', st; end if;
  raise notice 'PASS 3: repeat / other user / unknown id all return false without changes';

  -- 4. 未登入、anon
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', json_build_object('role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    perform withdraw_report(rid_b);
    raise exception 'FAIL: no sub claim should raise not_logged_in';
  exception when insufficient_privilege then
    if sqlerrm <> 'not_logged_in' then raise exception 'FAIL: unexpected message %', sqlerrm; end if;
  end;
  execute 'reset role';
  execute 'set local role anon';
  begin
    perform withdraw_report(rid_b);
    raise exception 'FAIL: anon should not execute withdraw_report';
  exception when insufficient_privilege then
    null;
  end;
  execute 'reset role';
  raise notice 'PASS 4: not_logged_in for missing sub, anon has no EXECUTE';

  -- 5. 不能直接改、刪
  perform set_config('request.jwt.claim.sub', uid_b::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_b::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  update error_reports set status = 'withdrawn' where id = rid_b;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: user UPDATE should affect 0 rows (RLS), got %', n; end if;
  begin
    delete from error_reports where id = rid_b;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL: user DELETE should not affect rows'; end if;
  exception when insufficient_privilege then
    null; -- 沒有 DELETE 權限也算通過
  end;
  execute 'reset role';
  select status into st from error_reports where id = rid_b;
  if st <> 'new' then raise exception 'FAIL: direct write changed status to %', st; end if;
  raise notice 'PASS 5: users cannot update or delete reports directly';

  -- 6. 限流
  perform set_config('request.jwt.claim.sub', uid_c::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_c::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  for i in 1..20 loop
    insert into error_reports (user_id, category, message, page_path) values (uid_c, 'site', 'test_0024 rate #' || i, '/t');
  end loop;
  begin
    insert into error_reports (user_id, category, message, page_path) values (uid_c, 'site', 'test_0024 21st', '/t');
    raise exception 'FAIL: 21st active report should be blocked';
  exception when raise_exception then
    if sqlerrm <> 'report_rate_limited' then raise exception 'FAIL: unexpected %', sqlerrm; end if;
  end;
  perform withdraw_report(id) from error_reports where user_id = uid_c and status = 'new' order by id limit 5;
  for i in 1..5 loop
    insert into error_reports (user_id, category, message, page_path) values (uid_c, 'site', 'test_0024 after withdraw #' || i, '/t');
  end loop;
  execute 'reset role';
  raise notice 'PASS 6a: withdrawn reports no longer count toward the 20-per-day limit';

  perform set_config('request.jwt.claim.sub', uid_d::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_d::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  for r in 1..3 loop
    for i in 1..20 loop
      insert into error_reports (user_id, category, message, page_path) values (uid_d, 'site', 'test_0024 cycle ' || r || ' #' || i, '/t');
    end loop;
    perform withdraw_report(id) from error_reports where user_id = uid_d and status = 'new';
  end loop;
  begin
    insert into error_reports (user_id, category, message, page_path) values (uid_d, 'site', 'test_0024 61st incl. withdrawn', '/t');
    raise exception 'FAIL: 61st report within 24h (incl. withdrawn) should be blocked';
  exception when raise_exception then
    if sqlerrm <> 'report_rate_limited' then raise exception 'FAIL: unexpected %', sqlerrm; end if;
  end;
  execute 'reset role';
  raise notice 'PASS 6b: total cap of 60 per 24h (incl. withdrawn) blocks the withdraw-and-resend loop';

  raise notice 'ALL 6 TESTS PASSED — rolling back transaction';
end $$;

rollback;
