-- 0013_user_last_visit.sql 交易內測試（整段在 BEGIN ... ROLLBACK 內執行，不更動正式資料庫）
--
-- 前提：在同一筆 BEGIN 交易內先套用 0013_user_last_visit.sql，接著執行本檔，最後 ROLLBACK。
--
-- 測試項目：
--   1. 本人可新增、讀取、upsert 更新、刪除自己的「上次看到哪裡」
--   2. 別人讀不到、改不到、刪不到，也寫不進 user_id = 別人
--   3. anon 完全無權限
--   4. service_role 可讀（每日備份）

begin;

do $$
declare
  uid_a uuid := '99999999-9999-4999-8999-999999999991';
  uid_b uuid := '99999999-9999-4999-8999-999999999992';
  cnt int;
  affected int;
  v_slug text;
begin
  insert into auth.users (id) values (uid_a), (uid_b) on conflict (id) do nothing;

  -- ===== 1. User A =====
  perform set_config('request.jwt.claim.sub', uid_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_a::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  insert into user_last_visit (user_id, slug) values (uid_a, 'heart-failure');
  insert into user_last_visit (user_id, slug) values (uid_a, 'copd')
  on conflict (user_id) do update set slug = excluded.slug, visited_at = now();
  select slug into v_slug from user_last_visit where user_id = uid_a;
  if v_slug <> 'copd' then
    raise exception 'FAIL: upsert should update slug (got %)', v_slug;
  end if;
  raise notice 'PASS 1: User A insert & upsert own last visit (slug=%)', v_slug;

  begin
    insert into user_last_visit (user_id, slug) values (uid_b, 'spoof');
    raise exception 'FAIL: User A should not insert for User B';
  exception
    when insufficient_privilege then
      raise notice 'PASS 2: User A blocked from inserting User B row (SQLSTATE %)', sqlstate;
  end;

  -- ===== 2. User B =====
  perform set_config('request.jwt.claim.sub', uid_b::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_b::text, 'role', 'authenticated')::text, true);

  select count(*) into cnt from user_last_visit;
  if cnt <> 0 then
    raise exception 'FAIL: User B should see 0 rows, got %', cnt;
  end if;
  update user_last_visit set slug = 'hacked' where user_id = uid_a;
  get diagnostics affected = row_count;
  if affected <> 0 then
    raise exception 'FAIL: User B updated % rows', affected;
  end if;
  delete from user_last_visit where user_id = uid_a;
  get diagnostics affected = row_count;
  if affected <> 0 then
    raise exception 'FAIL: User B deleted % rows', affected;
  end if;
  raise notice 'PASS 3: User B cannot read / update / delete User A row';

  -- ===== 3. anon =====
  execute 'set local role anon';
  begin
    perform count(*) from user_last_visit;
    raise exception 'FAIL: anon should not read user_last_visit';
  exception
    when insufficient_privilege then
      raise notice 'PASS 4: anon blocked (SQLSTATE %)', sqlstate;
  end;

  -- ===== 4. service_role 可讀（備份） =====
  execute 'set local role service_role';
  select count(*) into cnt from user_last_visit where user_id = uid_a;
  if cnt <> 1 then
    raise exception 'FAIL: service_role should read user_last_visit (got %)', cnt;
  end if;
  raise notice 'PASS 5: service_role can read user_last_visit';

  -- ===== 5. User A 刪自己的（deleteMyData） =====
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub', uid_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_a::text, 'role', 'authenticated')::text, true);
  delete from user_last_visit where user_id = uid_a;
  get diagnostics affected = row_count;
  if affected <> 1 then
    raise exception 'FAIL: User A should delete own row (affected = %)', affected;
  end if;
  raise notice 'PASS 6: User A deletes own last visit (affected = 1)';

  execute 'reset role';
  raise notice 'ALL 6 TESTS PASSED';
end $$;

rollback;
