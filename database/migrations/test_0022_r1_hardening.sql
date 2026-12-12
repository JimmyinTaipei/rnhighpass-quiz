-- 0022_r1_hardening.sql 交易內測試（整段在 BEGIN ... ROLLBACK 內執行，不更動正式資料庫）
--
-- 測試項目：
--   1. A-3（欄位級 INSERT）：authenticated 帶 created_at / status / admin_note / resolved_at 寫入 error_reports 均被 42501 擋下
--   2. A-3（觸發器縱深防禦）：即使由特權身分帶過去 created_at（2000-01-01）寫入，觸發器仍強制改為 now()
--   3. A-3（20 筆限流與保留權限）：authenticated 正常寫入達 20 筆成功、可 SELECT 自己回報，第 21 筆觸發 report_rate_limited（P0001）；
--      admin 仍可 UPDATE (status, admin_note, resolved_at)；service_role 仍可 SELECT
--   4. A-9：anon 對所有 public sequence 不再具 SELECT / USAGE / UPDATE 權限（直接查詢 error_reports_id_seq、admin_edit_log_id_seq 皆回 42501）
--   5. external-review #8：sync_runs 已開 RLS 且 anon / authenticated 無權存取；admins 對 anon 無權存取，admin 本人與 service_role 仍可讀
--   6. A-4：user_plans（title 長度、scope 型別與 > 8192 bytes）、user_last_visit.slug、
--           user_knowledge_favorites.target、user_table_favorites.table_id 超過上限會被 CHECK（23514）擋下，正常資料可寫入
--   7. C-3：apply_answers_for 亂序傳入跨 3 卷且含同題重複作答與不存在題號時，結果與逐筆依原順序套用 100% 一致；
--           驗證所有錯誤碼（42501、22023）、空陣列／全無效題回 0，以及 authenticated 權限隔離與 record_answers 正常運作

begin;

do $$
declare
  uid_a     uuid := '77777777-7777-4777-8777-777777777771';
  uid_b     uuid := '77777777-7777-4777-8777-777777777772';
  uid_admin uuid := '77777777-7777-4777-8777-777777777773';
  rep_id    bigint;
  rep_ts    timestamptz;
  cnt       int;
  affected  int;
  i         int;
  leaked    text;
  rls_on    boolean;

  -- C-3 測試用真實題號（跨 3 份不同考卷，且中間卷取 2 題）
  p1        text;
  p2        text;
  p3        text;
  q1        text;
  q2a       text;
  q2b       text;
  q3        text;
  k2a       text;
  k3        text;
  test_day  int := 20000;
  event_second int := floor(extract(epoch from (now() - timestamptz '2026-01-01 00:00:00+08')))::int;
  shuffled  jsonb;
  elem      jsonb;
  ret_a     int;
  ret_b     int := 0;
  diff_cnt  int;
  act_a     record;
  act_b     record;
  st_q2a    jsonb;
  st_q3     jsonb;
  big_rows  jsonb;
begin
  -- 建立僅在本次交易內存在的測試帳號與 admin（最後 rollback 自動還原）
  insert into auth.users (id) values (uid_a), (uid_b), (uid_admin)
  on conflict (id) do nothing;

  insert into admins (user_id, note) values (uid_admin, 'test_0022_admin')
  on conflict (user_id) do nothing;

  -- =====================================================================
  -- 1. A-3：error_reports 欄位級 INSERT + created_at 覆寫 + 20 筆限流
  -- =====================================================================

  -- 1a. authenticated 嘗試指定 created_at / status / admin_note / resolved_at → 必須被欄位權限 42501 擋下
  perform set_config('request.jwt.claim.sub', uid_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_a::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  begin
    insert into error_reports (user_id, category, message, created_at)
    values (uid_a, 'site', 'spoof past created_at', timestamptz '2000-01-01 00:00:00+00');
    raise exception 'FAIL: authenticated should not be able to specify created_at on insert';
  exception
    when insufficient_privilege then
      null;
  end;

  begin
    insert into error_reports (user_id, category, message, status)
    values (uid_a, 'site', 'spoof status on insert', 'new');
    raise exception 'FAIL: authenticated should not be able to specify status on insert';
  exception
    when insufficient_privilege then
      null;
  end;

  begin
    insert into error_reports (user_id, category, message, admin_note, resolved_at)
    values (uid_a, 'site', 'spoof admin columns', null, null);
    raise exception 'FAIL: authenticated should not be able to specify admin_note/resolved_at on insert';
  exception
    when insufficient_privilege then
      raise notice 'PASS 1: A-3 column-level INSERT blocks created_at/status/admin_note/resolved_at (SQLSTATE %)', sqlstate;
  end;

  -- 1b. 切回 postgres 刻意帶過去的 created_at（2000-01-01）寫入，驗證觸發器強制改為 now()
  execute 'reset role';

  insert into error_reports (user_id, category, message, created_at)
  values (uid_a, 'site', 'trigger override past created_at', timestamptz '2000-01-01 00:00:00+00')
  returning id, created_at into rep_id, rep_ts;

  if rep_ts <> now() then
    raise exception 'FAIL: enforce_report_rate_limit did not override created_at to now() (got %, expected %)', rep_ts, now();
  end if;
  raise notice 'PASS 2: A-3 trigger forced past created_at -> now() (id=%, created_at=%)', rep_id, rep_ts;

  -- 1c. 切回 authenticated（uid_a）：再寫入 19 筆（累計 20 筆）皆應成功，第 21 筆必須觸發 report_rate_limited
  perform set_config('request.jwt.claim.sub', uid_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_a::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  for i in 2..20 loop
    insert into error_reports (user_id, question_id, table_id, category, message, page_path)
    values (uid_a, null, null, 'site', 'rate limit test #' || i, '/test-0022');
  end loop;

  select count(*) into cnt from error_reports where user_id = uid_a;
  if cnt <> 20 then
    raise exception 'FAIL: uid_a should read own 20 reports, got %', cnt;
  end if;

  begin
    insert into error_reports (user_id, category, message, page_path)
    values (uid_a, 'site', '21st report should be blocked', '/test-0022');
    raise exception 'FAIL: 21st report within 24h should have raised report_rate_limited';
  exception
    when raise_exception then
      if sqlerrm <> 'report_rate_limited' then
        raise exception 'FAIL: unexpected error message on 21st report: %', sqlerrm;
      end if;
      raise notice 'PASS 3: A-3 20 normal inserts + SELECT OK, 21st blocked by report_rate_limited (SQLSTATE %)', sqlstate;
  end;

  -- 1d. 確認 admin 仍保留 UPDATE (status, admin_note, resolved_at) 權限，且 service_role 仍可 SELECT
  perform set_config('request.jwt.claim.sub', uid_admin::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_admin::text, 'role', 'authenticated')::text, true);

  update error_reports
  set status = 'resolved', admin_note = 'verified by test_0022', resolved_at = now()
  where id = rep_id;
  get diagnostics affected = row_count;
  if affected <> 1 then
    raise exception 'FAIL: admin should update error_reports status/admin_note/resolved_at (affected=%)', affected;
  end if;

  execute 'reset role';
  if not has_table_privilege('service_role', 'public.error_reports', 'select') then
    raise exception 'FAIL: service_role lost SELECT on error_reports';
  end if;
  raise notice 'PASS 4: A-3 admin UPDATE(status, admin_note, resolved_at) & service_role SELECT preserved';

  -- =====================================================================
  -- 2. A-9 與 external-review #8：sequence 與 admins / sync_runs 權限
  -- =====================================================================

  -- 2a. 檢查 public 下所有 sequence 對 anon 均無 SELECT / USAGE / UPDATE 權限
  select string_agg(c.relname, ', ' order by c.relname)
    into leaked
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind = 'S'
    and (
      has_sequence_privilege('anon', c.oid, 'SELECT')
      or has_sequence_privilege('anon', c.oid, 'USAGE')
      or has_sequence_privilege('anon', c.oid, 'UPDATE')
    );

  if leaked is not null then
    raise exception 'FAIL: anon still has privilege on sequences: %', leaked;
  end if;

  execute 'set local role anon';
  begin
    perform last_value from error_reports_id_seq;
    raise exception 'FAIL: anon should not SELECT error_reports_id_seq';
  exception
    when insufficient_privilege then
      null;
  end;

  begin
    perform last_value from admin_edit_log_id_seq;
    raise exception 'FAIL: anon should not SELECT admin_edit_log_id_seq';
  exception
    when insufficient_privilege then
      raise notice 'PASS 5: A-9 anon has zero privilege on all public sequences (SQLSTATE %)', sqlstate;
  end;

  -- 2b. external-review #8：sync_runs 與 admins 權限驗證
  begin
    perform count(*) from admins;
    raise exception 'FAIL: anon should not SELECT admins';
  exception
    when insufficient_privilege then
      null;
  end;

  begin
    perform count(*) from sync_runs;
    raise exception 'FAIL: anon should not SELECT sync_runs';
  exception
    when insufficient_privilege then
      null;
  end;

  execute 'reset role';
  select c.relrowsecurity into rls_on
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname = 'sync_runs';
  if not rls_on then
    raise exception 'FAIL: sync_runs RLS should be enabled';
  end if;

  if has_table_privilege('authenticated', 'public.sync_runs', 'select')
     or has_sequence_privilege('authenticated', 'public.sync_runs_id_seq', 'select') then
    raise exception 'FAIL: authenticated should not have privilege on sync_runs or sync_runs_id_seq';
  end if;

  -- admin 本人仍可透過 RLS 讀 admins 自己那一列，service_role 仍可讀 admins
  perform set_config('request.jwt.claim.sub', uid_admin::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_admin::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into cnt from admins where user_id = uid_admin;
  if cnt <> 1 then
    raise exception 'FAIL: admin should still read own row in admins (got %)', cnt;
  end if;

  execute 'reset role';
  if not has_table_privilege('service_role', 'public.admins', 'select') then
    raise exception 'FAIL: service_role lost SELECT on admins';
  end if;
  raise notice 'PASS 6: external-review #8 sync_runs (RLS + revoked) & admins (anon revoked, admin/service_role OK)';

  -- =====================================================================
  -- 3. A-4：個人資料表長度與 JSONB 大小 CHECK 約束
  -- =====================================================================

  perform set_config('request.jwt.claim.sub', uid_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_a::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  -- 3a. user_plans：正常資料可寫入；空標題、超長標題、非 object scope、巨型 scope 均被 23514 擋下
  insert into user_plans (user_id, kind, title, exam_date, scope)
  values (
    uid_a,
    'school',
    '內外 期中考',
    date '2027-04-15',
    '{"subjectId":"07_內外","chapterIds":[325,326],"from":"111-1","to":"115-3"}'::jsonb
  );

  begin
    insert into user_plans (user_id, kind, title, exam_date, scope)
    values (uid_a, 'school', '', date '2027-04-15', '{}'::jsonb);
    raise exception 'FAIL: empty user_plans.title should be rejected';
  exception
    when check_violation then
      null;
  end;

  begin
    insert into user_plans (user_id, kind, title, exam_date, scope)
    values (uid_a, 'school', repeat('護', 201), date '2027-04-15', '{}'::jsonb);
    raise exception 'FAIL: >200 char user_plans.title should be rejected';
  exception
    when check_violation then
      null;
  end;

  begin
    insert into user_plans (user_id, kind, title, exam_date, scope)
    values (uid_a, 'school', '非物件 scope', date '2027-04-15', '["bad"]'::jsonb);
    raise exception 'FAIL: non-object user_plans.scope should be rejected';
  exception
    when check_violation then
      null;
  end;

  begin
    insert into user_plans (user_id, kind, title, exam_date, scope)
    values (uid_a, 'school', '巨型 scope', date '2027-04-15', jsonb_build_object('pad', repeat('x', 9000)));
    raise exception 'FAIL: oversized user_plans.scope (>8192 bytes) should be rejected';
  exception
    when check_violation then
      raise notice 'PASS 7: A-4 user_plans normal insert OK; empty/overlong title & non-object/huge scope rejected (SQLSTATE %)', sqlstate;
  end;

  -- 3b. user_last_visit.slug：正常可寫入；空字串與 >200 字元被 23514 擋下
  insert into user_last_visit (user_id, slug) values (uid_a, 'heart-failure');

  begin
    update user_last_visit set slug = '' where user_id = uid_a;
    raise exception 'FAIL: empty user_last_visit.slug should be rejected';
  exception
    when check_violation then
      null;
  end;

  begin
    update user_last_visit set slug = repeat('a', 201) where user_id = uid_a;
    raise exception 'FAIL: >200 char user_last_visit.slug should be rejected';
  exception
    when check_violation then
      raise notice 'PASS 8: A-4 user_last_visit normal insert OK; empty & >200 slug rejected (SQLSTATE %)', sqlstate;
  end;

  -- 3c. user_knowledge_favorites.target：正常可寫入；空字串與 >200 字元被 23514 擋下
  insert into user_knowledge_favorites (user_id, target) values (uid_a, 'heart-failure#treatment');

  begin
    insert into user_knowledge_favorites (user_id, target) values (uid_a, '');
    raise exception 'FAIL: empty user_knowledge_favorites.target should be rejected';
  exception
    when check_violation then
      null;
  end;

  begin
    insert into user_knowledge_favorites (user_id, target) values (uid_a, repeat('a', 201));
    raise exception 'FAIL: >200 char user_knowledge_favorites.target should be rejected';
  exception
    when check_violation then
      raise notice 'PASS 9: A-4 user_knowledge_favorites normal insert OK; empty & >200 target rejected (SQLSTATE %)', sqlstate;
  end;

  -- 3d. user_table_favorites.table_id：正常可寫入；空字串與超長字串被 23514 擋下
  insert into user_table_favorites (user_id, table_id) values (uid_a, 'kb-heart-failure-0022');

  begin
    insert into user_table_favorites (user_id, table_id) values (uid_a, '');
    raise exception 'FAIL: empty user_table_favorites.table_id should be rejected';
  exception
    when check_violation then
      null;
  end;

  begin
    insert into user_table_favorites (user_id, table_id) values (uid_a, 'kb-' || repeat('a', 200));
    raise exception 'FAIL: overlong user_table_favorites.table_id should be rejected';
  exception
    when check_violation then
      raise notice 'PASS 10: A-4 user_table_favorites normal insert OK; empty & overlong table_id rejected (SQLSTATE %)', sqlstate;
  end;

  -- =====================================================================
  -- 4. C-3：apply_answers_for 亂序多卷結果一致性與全部錯誤碼驗證
  -- =====================================================================
  execute 'reset role';

  -- 從正式題庫挑出 3 份不同考卷（p1 < p2 < p3），其中 p2 取 2 題以驗證同卷多題＋同題重複順序
  with papers as (
    select regexp_replace(id, '_\d{1,3}$', '') as paper, array_agg(id order by id) as qids
    from questions
    where id ~ '^\d{3}-\d(_makeup)?_[A-Z]{2}_\d{1,3}$'
    group by 1
    having count(*) >= 2
    order by 1
    limit 3
  ),
  numbered as (
    select row_number() over (order by paper) as rn, paper, qids
    from papers
  )
  select
    max(paper) filter (where rn = 1),
    max(paper) filter (where rn = 2),
    max(paper) filter (where rn = 3),
    max(qids[1]) filter (where rn = 1),
    max(qids[1]) filter (where rn = 2),
    max(qids[2]) filter (where rn = 2),
    max(qids[1]) filter (where rn = 3)
  into p1, p2, p3, q1, q2a, q2b, q3
  from numbered;

  if p1 is null or p2 is null or p3 is null or not (p1 < p2 and p2 < p3) then
    raise exception 'FAIL: could not pick 3 ordered distinct papers from questions';
  end if;

  k2a := substring(q2a from '_(\d{1,3})$');
  k3  := substring(q3  from '_(\d{1,3})$');

  -- 刻意亂序（p3 -> p1 -> p2(q2a錯) -> 不存在題 -> p3(q3錯) -> p2(q2b對) -> p2(q2a對)）
  shuffled := jsonb_build_array(
    jsonb_build_object('q', q3,            'o', 'B', 'c', true),
    jsonb_build_object('q', q1,            'o', 'A', 'c', true),
    jsonb_build_object('q', q2a,           'o', 'A', 'c', false),
    jsonb_build_object('q', '999-9_FA_999','o', 'C', 'c', true),
    jsonb_build_object('q', q3,            'o', 'D', 'c', false),
    jsonb_build_object('q', q2b,           'o', 'C', 'c', true),
    jsonb_build_object('q', q2a,           'o', 'C', 'c', true)
  );

  -- uid_a：一次以亂序陣列呼叫新版 apply_answers_for
  ret_a := apply_answers_for(uid_a, test_day, shuffled);

  -- uid_b：逐筆依原陣列順序單題呼叫（單題不受跨卷排序影響，為原版精確基準）
  for elem in select value from jsonb_array_elements(shuffled) loop
    ret_b := ret_b + apply_answers_for(uid_b, test_day, jsonb_build_array(elem));
  end loop;

  if ret_a <> 6 or ret_b <> 6 then
    raise exception 'FAIL: apply_answers_for return count mismatch (uid_a=%, uid_b=%, expected 6)', ret_a, ret_b;
  end if;

  -- 比對 3 份考卷的 user_paper_state 必須逐筆完全一致
  select count(*) into diff_cnt
  from (
    select paper, state from user_paper_state where user_id = uid_a
    except
    select paper, state from user_paper_state where user_id = uid_b
  ) d1
  full outer join (
    select paper, state from user_paper_state where user_id = uid_b
    except
    select paper, state from user_paper_state where user_id = uid_a
  ) d2 on false;

  if diff_cnt <> 0 then
    raise exception 'FAIL: user_paper_state mismatch between shuffled batch and sequential baseline';
  end if;

  -- 顯式驗證同題先後套用順序：
  --   q2a 先錯(A)後對(C) → [1, 0, 1, test_day, "C"]（streak=0 因同日未跨天、wrong=1）
  --   q3  先對(B)後錯(D) → [0, 0, 1, test_day, "D"]（streak 歸 0、wrong=1）
  select state->k2a into st_q2a from user_paper_state where user_id = uid_a and paper = p2;
  select state->k3  into st_q3  from user_paper_state where user_id = uid_a and paper = p3;

  if st_q2a <> jsonb_build_array(1, 0, 1, test_day, 'C', 0, 0, event_second) then
    raise exception 'FAIL: q2a same-question order broken (got %)', st_q2a;
  end if;
  if st_q3 <> jsonb_build_array(0, 0, 1, test_day, 'D', 0, 0, event_second) then
    raise exception 'FAIL: q3 same-question order broken (got %)', st_q3;
  end if;

  -- 再補隔日作答（test_day + 1）確認跨日連對 streak 正確累計
  if apply_answers_for(uid_a, test_day + 1, jsonb_build_array(jsonb_build_object('q', q2a, 'o', 'C', 'c', true))) <> 1 then
    raise exception 'FAIL: next-day apply_answers_for expected 1';
  end if;
  if apply_answers_for(uid_b, test_day + 1, jsonb_build_array(jsonb_build_object('q', q2a, 'o', 'C', 'c', true))) <> 1 then
    raise exception 'FAIL: next-day baseline expected 1';
  end if;

  select first_day, last_day, active_days, total_correct, total_wrong, days
    into act_a from user_activity where user_id = uid_a;
  select first_day, last_day, active_days, total_correct, total_wrong, days
    into act_b from user_activity where user_id = uid_b;

  if act_a is distinct from act_b then
    raise exception 'FAIL: user_activity mismatch (uid_a=%, uid_b=%)', act_a, act_b;
  end if;
  raise notice 'PASS 11: C-3 shuffled multi-paper (% < % < %) + duplicate-question order & user_activity 100%% match baseline', p1, p2, p3;

  -- 4b. 驗證所有錯誤碼、邊界條件與權限隔離
  begin
    perform apply_answers_for(null, test_day, '[]'::jsonb);
    raise exception 'FAIL: null uid should raise 42501';
  exception
    when insufficient_privilege then
      if sqlerrm <> 'not_logged_in' then
        raise exception 'FAIL: unexpected message for null uid: %', sqlerrm;
      end if;
  end;

  begin
    perform apply_answers_for(uid_a, test_day, '{}'::jsonb);
    raise exception 'FAIL: non-array p_rows should raise 22023';
  exception
    when invalid_parameter_value then
      if sqlerrm <> 'bad_rows' then
        raise exception 'FAIL: unexpected message for non-array: %', sqlerrm;
      end if;
  end;

  select jsonb_agg(jsonb_build_object('q', q1, 'o', 'A', 'c', true))
    into big_rows
  from generate_series(1, 501);

  begin
    perform apply_answers_for(uid_a, test_day, big_rows);
    raise exception 'FAIL: >500 rows should raise 22023';
  exception
    when invalid_parameter_value then
      if sqlerrm <> 'bad_rows' then
        raise exception 'FAIL: unexpected message for >500 rows: %', sqlerrm;
      end if;
  end;

  begin
    perform apply_answers_for(uid_a, test_day, jsonb_build_array(
      jsonb_build_object('q', q1, 'o', 'A', 'c', true),
      jsonb_build_object('q', 'bad-qid', 'o', 'A', 'c', true)
    ));
    raise exception 'FAIL: bad row should raise 22023';
  exception
    when invalid_parameter_value then
      if sqlerrm not like 'bad_row %' then
        raise exception 'FAIL: unexpected message for bad row: %', sqlerrm;
      end if;
  end;

  if apply_answers_for(uid_a, test_day, '[]'::jsonb) <> 0 then
    raise exception 'FAIL: empty array should return 0';
  end if;

  if apply_answers_for(uid_a, test_day, jsonb_build_array(jsonb_build_object('q', '999-9_FA_999', 'o', 'A', 'c', true))) <> 0 then
    raise exception 'FAIL: all-nonexistent array should return 0';
  end if;

  -- authenticated 不能直接呼叫 apply_answers_for，但可透過 record_answers 正常寫入
  perform set_config('request.jwt.claim.sub', uid_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_a::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  begin
    perform apply_answers_for(uid_a, test_day, '[]'::jsonb);
    raise exception 'FAIL: authenticated should not execute apply_answers_for directly';
  exception
    when insufficient_privilege then
      null;
  end;

  if record_answers(jsonb_build_array(
    jsonb_build_object('q', q3, 'o', 'A', 'c', true),
    jsonb_build_object('q', q1, 'o', 'B', 'c', false)
  )) <> 2 then
    raise exception 'FAIL: record_answers as authenticated expected 2';
  end if;

  execute 'reset role';
  raise notice 'PASS 12: C-3 all error codes (42501/22023), empty/nonexistent returns 0, privilege boundary & record_answers OK';

  raise notice 'ALL 12 TESTS PASSED — rolling back transaction';
end $$;

rollback;
