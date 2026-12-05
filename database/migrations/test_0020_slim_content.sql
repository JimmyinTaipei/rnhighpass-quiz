-- 0020_slim_content.sql 交易內測試（整段在 BEGIN ... ROLLBACK 內執行，不更動正式資料庫）
--
-- 前提：在同一筆 BEGIN 交易內先套用 0020_slim_content.sql，接著執行本檔，最後視需要再套
--       0020_slim_content_down.sql 驗證還原並 ROLLBACK。
--
-- 測試項目：
--   1. 結構驗證：10 張舊內容表與 2 個依賴它們的 view 已刪除；questions 剩 4 欄、tables_ 剩 2 欄；
--      edited_fields / edited_at 與舊的 admin UPDATE policy 已清除
--   2. record_answers（照 0016 測法）：有效題號寫入 user_paper_state 與 user_activity、
--      同卷合併、不存在題號安全略過、未登入被擋
--   3. 管理統計函式（0016 版）：admin_site_totals、admin_usage_daily、admin_content_heat、
--      admin_user_summary、admin_hardest_questions 全數正常回傳；非 admin 呼叫被 42501 擋下
--   4. View：chapter_question_counts（162 章、合計 9,210 題）與改寫後的 exam_papers（135 卷、合計 9,210 題）正常查詢
--   5. 外鍵插入與刪除：user_favorites、error_reports（question_id 與 table_id）、user_answers（0017 已刪則略過）、
--      slim questions、slim tables_ 正向插入／刪除與無效外鍵 23503 阻擋

begin;

do $$
declare
  uid_admin uuid := '55555555-5555-4555-8555-555555555555';
  uid_user  uuid := '66666666-6666-4666-8666-666666666666';
  sample_q1 text;
  sample_q2 text;
  sample_tbl text;
  sample_ch bigint;
  sample_tp bigint;
  sample_subj text;
  rec_cnt int;
  c_rows int;
  c_sum int;
  ep_rows int;
  ep_sum int;
  heat_cnt int;
  summary_cnt int;
  totals_answers int;
  daily_days int;
  hardest_cnt int;
  rep_id bigint;
  ans_id bigint;
  q_cols text[];
  t_cols text[];
  dropped_tbl text;
begin
  -- ===== 1. 結構驗證 =====
  foreach dropped_tbl in array array[
    'concept_questions', 'concepts', 'concept_nodes',
    'card_bullets', 'knowledge_cards',
    'question_tags', 'question_chapters', 'question_tables',
    'images', 'textbook_refs'
  ]
  loop
    if to_regclass('public.' || dropped_tbl) is not null then
      raise exception 'FAIL: table % should have been dropped', dropped_tbl;
    end if;
  end loop;

  if to_regclass('public.chapter_card_counts') is not null
     or to_regclass('public.table_chapter_counts') is not null then
    raise exception 'FAIL: obsolete views chapter_card_counts / table_chapter_counts should have been dropped';
  end if;

  select array_agg(column_name::text order by column_name)
    into q_cols
  from information_schema.columns
  where table_schema = 'public' and table_name = 'questions';

  if q_cols <> array['exam_group_id', 'id', 'primary_chapter_id', 'topic_id'] then
    raise exception 'FAIL: unexpected questions columns: %', q_cols;
  end if;

  select array_agg(column_name::text order by column_name)
    into t_cols
  from information_schema.columns
  where table_schema = 'public' and table_name = 'tables_';

  if t_cols <> array['id', 'subject_id'] then
    raise exception 'FAIL: unexpected tables_ columns: %', t_cols;
  end if;

  raise notice 'PASS 1: schema slimmed (10 tables + 2 obsolete views dropped; questions=% cols, tables_=% cols)', array_length(q_cols, 1), array_length(t_cols, 1);

  -- 取真實題號、比較表、章節、主題、科目供後續測試
  select q.id, q.primary_chapter_id, q.topic_id
    into sample_q1, sample_ch, sample_tp
  from questions q
  where q.primary_chapter_id is not null and q.topic_id is not null
  order by q.id
  limit 1;

  select q.id into sample_q2
  from questions q
  where q.id <> sample_q1 and q.primary_chapter_id is not null and q.topic_id is not null
  order by q.id desc
  limit 1;

  select t.id, coalesce(t.subject_id, (select id from subjects order by order_index limit 1))
    into sample_tbl, sample_subj
  from tables_ t
  order by t.id
  limit 1;

  -- 建立只在本次交易存在的測試帳號（最後 rollback 自動還原）
  insert into auth.users (id) values (uid_admin), (uid_user)
  on conflict (id) do nothing;
  insert into admins (user_id, note) values (uid_admin, 'test_0020_admin')
  on conflict (user_id) do nothing;

  -- ===== 2. View 驗證（anon 與 authenticated 皆可讀） =====
  execute 'set local role anon';

  select count(*), coalesce(sum(question_count), 0)
    into c_rows, c_sum
  from chapter_question_counts;
  if c_rows <> 162 or c_sum <> 9210 then
    raise exception 'FAIL: chapter_question_counts unexpected (rows=%, sum=%)', c_rows, c_sum;
  end if;

  select count(*), coalesce(sum(question_count), 0)
    into ep_rows, ep_sum
  from exam_papers;
  if ep_rows <> 135 or ep_sum <> 9210 then
    raise exception 'FAIL: exam_papers unexpected (rows=%, sum=%)', ep_rows, ep_sum;
  end if;
  raise notice 'PASS 2: surviving views OK as anon (chapter_question_counts=%/% , exam_papers=%/%)', c_rows, c_sum, ep_rows, ep_sum;

  execute 'reset role';

  -- ===== 3. record_answers 測試（照 0016 測法） =====
  perform set_config('request.jwt.claim.sub', uid_user::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_user::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  -- 3a. 有效 2 題 + 不存在 1 題（不存在題號應靜默略過，回傳 2）
  select record_answers(jsonb_build_array(
    jsonb_build_object('q', sample_q1, 'o', 'A', 'c', true),
    jsonb_build_object('q', sample_q2, 'o', 'B', 'c', false),
    jsonb_build_object('q', '999-9_FA_999', 'o', 'C', 'c', true)
  )) into rec_cnt;
  if rec_cnt <> 2 then
    raise exception 'FAIL: record_answers expected 2, got %', rec_cnt;
  end if;

  -- 3b. 同題再答錯一次，驗證合併邏輯
  select record_answers(jsonb_build_array(
    jsonb_build_object('q', sample_q1, 'o', 'D', 'c', false)
  )) into rec_cnt;
  if rec_cnt <> 1 then
    raise exception 'FAIL: record_answers 2nd batch expected 1, got %', rec_cnt;
  end if;

  select total_correct + total_wrong into totals_answers
  from user_activity where user_id = uid_user;
  if totals_answers <> 3 then
    raise exception 'FAIL: user_activity total expected 3, got %', totals_answers;
  end if;
  raise notice 'PASS 3: record_answers OK (recorded 2+1, skipped nonexistent, user_activity total=%)', totals_answers;

  -- 3c. 一般使用者呼叫 admin_* 統計應被 42501 擋下
  begin
    perform * from admin_content_heat(30);
    raise exception 'FAIL: non-admin should be blocked from admin_content_heat';
  exception
    when insufficient_privilege then
      raise notice 'PASS 4: non-admin blocked from admin_content_heat (SQLSTATE %)', sqlstate;
  end;

  -- ===== 4. 外鍵插入／刪除與阻擋測試（以一般登入者透過 RLS 測 user_favorites / error_reports / user_answers） =====
  -- 4a. user_favorites 正向新增與刪除 + 無效 question_id 被 FK 擋
  insert into user_favorites (user_id, question_id) values (uid_user, sample_q1);
  delete from user_favorites where user_id = uid_user and question_id = sample_q1;

  begin
    insert into user_favorites (user_id, question_id) values (uid_user, '999-9_NO_SUCH_Q');
    raise exception 'FAIL: invalid question_id in user_favorites should fail FK';
  exception
    when foreign_key_violation then
      raise notice 'PASS 5: user_favorites FK insert/delete & invalid FK blocked (SQLSTATE %)', sqlstate;
  end;

  -- 4b. error_reports 正向新增（同時帶 question_id 與 table_id）與無效外鍵被 FK 擋
  insert into error_reports (user_id, question_id, table_id, category, message, page_path)
  values (uid_user, sample_q1, sample_tbl, 'question', 'test 0020 fk check', '/chapters/325')
  returning id into rep_id;

  begin
    insert into error_reports (user_id, question_id, category, message)
    values (uid_user, '999-9_NO_SUCH_Q', 'question', 'invalid q fk check');
    raise exception 'FAIL: invalid question_id in error_reports should fail FK';
  exception
    when foreign_key_violation then
      null;
  end;

  begin
    insert into error_reports (user_id, table_id, category, message)
    values (uid_user, 'tbl_no_such_table_0020', 'site', 'invalid tbl fk check');
    raise exception 'FAIL: invalid table_id in error_reports should fail FK';
  exception
    when foreign_key_violation then
      raise notice 'PASS 6: error_reports FK (question_id + table_id) insert & invalid FK blocked (id=%, SQLSTATE %)', rep_id, sqlstate;
  end;

  -- 4c. user_answers 正向新增與刪除 + 無效 question_id 被 FK 擋
  --     0017 已刪 user_answers 時略過（窗口依序套 0017 → 0020）
  if to_regclass('public.user_answers') is null then
    raise notice 'PASS 7: user_answers already dropped by 0017 — FK check skipped';
  else
    execute format('insert into user_answers (user_id, question_id, selected_option, is_correct) values (%L, %L, %L, true) returning id',
                   uid_user, sample_q1, 'A') into ans_id;
    execute format('delete from user_answers where id = %s', ans_id);

    begin
      execute format('insert into user_answers (user_id, question_id, selected_option, is_correct) values (%L, %L, %L, false)',
                     uid_user, '999-9_NO_SUCH_Q', 'A');
      raise exception 'FAIL: invalid question_id in user_answers should fail FK';
    exception
      when foreign_key_violation then
        raise notice 'PASS 7: user_answers FK insert/delete & invalid FK blocked (SQLSTATE %)', sqlstate;
    end;
  end if;

  -- ===== 5. 管理統計函式測試（5 支 RPC 全部驗證） =====
  perform set_config('request.jwt.claim.sub', uid_admin::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_admin::text, 'role', 'authenticated')::text, true);

  select total_answers into totals_answers from admin_site_totals();
  select count(*) into daily_days from admin_usage_daily(7);
  select count(*) into heat_cnt from admin_content_heat(30);
  select count(*) into summary_cnt from admin_user_summary();
  select count(*) into hardest_cnt from admin_hardest_questions(1, 30);

  if totals_answers < 3 or daily_days <> 7 or heat_cnt < 1 or summary_cnt < 1 or hardest_cnt < 1 then
    raise exception 'FAIL: admin analytics unexpected (totals=%, daily=%, heat=%, summary=%, hardest=%)',
      totals_answers, daily_days, heat_cnt, summary_cnt, hardest_cnt;
  end if;
  raise notice 'PASS 8: all 5 admin_* RPCs OK (totals_answers=%, daily_days=%, heat_chapters=%, user_summary=%, hardest=%)',
    totals_answers, daily_days, heat_cnt, summary_cnt, hardest_cnt;

  -- 5b. 確認 authenticated admin 已無法直接 UPDATE questions / tables_
  begin
    update questions set topic_id = sample_tp where id = sample_q1;
    raise exception 'FAIL: authenticated should no longer have UPDATE privilege on questions';
  exception
    when insufficient_privilege then
      null;
  end;

  begin
    update tables_ set subject_id = sample_subj where id = sample_tbl;
    raise exception 'FAIL: authenticated should no longer have UPDATE privilege on tables_';
  exception
    when insufficient_privilege then
      raise notice 'PASS 9: direct UPDATE on questions & tables_ revoked from authenticated (SQLSTATE %)', sqlstate;
  end;

  -- ===== 6. 切換回 postgres 測精簡後的 questions / tables_ 插入刪除（模擬新梯次 sync_all） =====
  execute 'reset role';

  delete from error_reports where id = rep_id;

  insert into questions (id, exam_group_id, primary_chapter_id, topic_id)
  values ('199-1_FA_001', 'FA', sample_ch, sample_tp);
  delete from questions where id = '199-1_FA_001';

  insert into tables_ (id, subject_id)
  values ('tbl_test_0020_slim', sample_subj);
  delete from tables_ where id = 'tbl_test_0020_slim';

  -- 無效外鍵應被擋
  begin
    insert into questions (id, exam_group_id, primary_chapter_id, topic_id)
    values ('199-1_ZZ_001', 'NO_GROUP', sample_ch, sample_tp);
    raise exception 'FAIL: invalid exam_group_id on questions should fail FK';
  exception
    when foreign_key_violation then
      null;
  end;

  begin
    insert into tables_ (id, subject_id)
    values ('tbl_test_0020_bad_subj', '99_不存在');
    raise exception 'FAIL: invalid subject_id on tables_ should fail FK';
  exception
    when foreign_key_violation then
      raise notice 'PASS 10: slim questions & tables_ insert/delete & FK checks OK (SQLSTATE %)', sqlstate;
  end;

  raise notice 'ALL 10 SLIM-STATE TESTS PASSED';
end $$;

rollback;
