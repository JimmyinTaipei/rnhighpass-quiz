-- 0026_admin_login_only.sql 交易內測試（整段在 BEGIN ... ROLLBACK 內執行，不更動正式資料庫）
-- 前置：已套用 0026（含 0013 的 user_last_visit、0011 的 user_activity 與 0012 的 assert_admin）。
-- 正式庫已有真實資料，所以數字一律用「放入測試資料前後的差」判斷。
--
-- 測試項目：
--   1. 非管理員（已登入）呼叫回 42501（forbidden）
--   2. 管理員：只登入（有 last_sign_in_at、沒作答、沒開知識頁）算 1；有作答的、只開過知識頁的不算
--   3. 回傳型別是 integer（沒有 uuid、email 等身分欄位）
--   4. anon 沒有 execute 權限（has_function_privilege 與實際呼叫）；authenticated 有
--   5. 唯讀交易也能呼叫（沒有寫任何表）；這段放最後

begin;

do $$
declare
  uid_admin uuid := '88888888-8888-4888-8888-888888888890';
  uid_x uuid := '88888888-8888-4888-8888-888888888891';  -- 一般使用者（非管理員）
  uid_a uuid := '88888888-8888-4888-8888-888888888892';  -- 只登入：算
  uid_b uuid := '88888888-8888-4888-8888-888888888893';  -- 有作答：不算
  uid_c uuid := '88888888-8888-4888-8888-888888888894';  -- 只開過知識頁：不算
  uid_d uuid := '88888888-8888-4888-8888-888888888895';  -- 完全沒登入過也沒用過：算
  tday  int  := taipei_day(now());
  n0 int;
  n1 int;
  res text;
begin
  insert into auth.users (id) values (uid_admin), (uid_x) on conflict (id) do nothing;
  insert into admins (user_id) values (uid_admin) on conflict (user_id) do nothing;

  -- ===== 1. 非管理員 =====
  perform set_config('request.jwt.claim.sub', uid_x::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_x::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    perform admin_login_only_users();
    raise exception 'FAIL 1: non-admin could call admin_login_only_users';
  exception when insufficient_privilege then
    if sqlerrm <> 'forbidden' then raise exception 'FAIL 1: unexpected message %', sqlerrm; end if;
  end;
  execute 'reset role';
  raise notice 'PASS 1: non-admin gets 42501 (forbidden)';

  -- ===== 2. 管理員 =====
  perform set_config('request.jwt.claim.sub', uid_admin::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_admin::text, 'role', 'authenticated')::text, true);
  n0 := admin_login_only_users();

  insert into auth.users (id, last_sign_in_at) values
    (uid_a, now()), (uid_b, now()), (uid_c, now()), (uid_d, null);
  insert into user_activity (user_id, first_day, last_day, active_days) values (uid_b, tday, tday, 1);
  insert into user_last_visit (user_id, slug, visited_at) values (uid_c, 'test-0026', now());

  n1 := admin_login_only_users();
  if n1 - n0 <> 2 then raise exception 'FAIL 2: delta % (want 2: a login-only, d never signed in)', n1 - n0; end if;
  raise notice 'PASS 2: counts accounts with no user_activity and no user_last_visit row only';

  -- ===== 3. 回傳型別 =====
  select pg_get_function_result(p.oid) into res
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace and n.nspname = 'public'
  where p.proname = 'admin_login_only_users';
  if res <> 'integer' then raise exception 'FAIL 3: return type is %, want integer', res; end if;
  raise notice 'PASS 3: returns a single integer';

  -- ===== 4. 權限 =====
  if has_function_privilege('anon', 'public.admin_login_only_users()', 'execute') then
    raise exception 'FAIL 4: anon has EXECUTE';
  end if;
  if not has_function_privilege('authenticated', 'public.admin_login_only_users()', 'execute') then
    raise exception 'FAIL 4: authenticated lacks EXECUTE';
  end if;
  execute 'set local role anon';
  begin
    perform admin_login_only_users();
    raise exception 'FAIL 4: anon could call';
  exception when insufficient_privilege then
    null;
  end;
  execute 'reset role';
  raise notice 'PASS 4: anon has no EXECUTE (privilege check and real call), authenticated has it';

  -- ===== 5. 唯讀交易 =====
  perform set_config('request.jwt.claim.sub', uid_admin::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_admin::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  execute 'set local transaction_read_only = on';
  perform admin_login_only_users();
  execute 'reset role';
  raise notice 'PASS 5: runs in a read-only transaction';

  raise notice 'ALL 5 TESTS PASSED — rolling back transaction';
end $$;

rollback;
