-- 0027_answer_marks.sql 交易內測試（整段在 BEGIN ... ROLLBACK 內執行，不更動正式資料庫）
-- 前置：已套用 0001..0027。
--
-- 測試項目：
--   1. 舊資料相容：5 格 state 與 2 格 days 讀寫不壞；舊前端不帶 s/u 照常寫入
--   2. record_answers：秒數封頂 300、0 秒不計入有計時題數、days 4 格累計
--   3. 猜對（u=true, c=true）：marks=1、不加不減連對天數、累計答錯不變；隔天答對清標記並恢復連對
--   4. 「不會，看答案」（o=''）：c=false 正常記錄且最後選項為 ''；c=true 被拒；壞 s/u 被拒
--   5. set_answer_marks 權限與隔離：未登入 42501、anon 無權、改別人或未作答題 P0002
--   6. set_answer_marks 位元檢查：拒絕保留位元 32/64/負數、拒絕手滑+錯因共存；答對題只許改位元 1
--   7. set_answer_marks 語意：只改標記位元，不動對錯、連對、累計答錯、日期、選項、秒數；重做會清掉舊錯因／手滑
--   8. 每日 2,000 次上限：達 2,000 後報 marks_rate_limited（P0001）、隔日重置、不影響其他使用者

begin;

do $$
declare
  uid_a uuid := '99999999-9999-4999-8999-999999990027';
  uid_b uuid := '99999999-9999-4999-8999-999999990028';
  today int := taipei_day(now());
  event_second int := floor(extract(epoch from (now() - timestamptz '2026-01-01 00:00:00+08')))::int;
  q1 text;
  q2 text;
  q3 text;
  p1 text;
  k1 text;
  p2 text;
  k2 text;
  p3 text;
  k3 text;
  e jsonb;
  d_arr jsonb;
  ret int;
begin
  insert into auth.users (id) values (uid_a), (uid_b) on conflict (id) do nothing;

  -- 取 3 題真實存在的題號（若在空白測試庫則先塞 3 題）
  select id into q1 from questions order by id limit 1 offset 0;
  select id into q2 from questions order by id limit 1 offset 1;
  select id into q3 from questions order by id limit 1 offset 2;
  if q1 is null or q2 is null or q3 is null then
    insert into subjects (id, name, order_index) values ('01_測試', '測試科', 1) on conflict do nothing;
    insert into exam_groups (id, name) values ('BM', '基礎醫學') on conflict do nothing;
    insert into chapters (id, subject_id, chapter_no, title, full_title, order_index)
      values (999901, '01_測試', 'Ch01', '測試章', 'Ch01 測試章', 1) on conflict do nothing;
    insert into topics (id, chapter_id, heading_text, order_index, natural_key)
      values (999901, 999901, '測試節', 1, 'test_0027_topic') on conflict do nothing;
    insert into questions (id, exam_group_id, primary_chapter_id, topic_id) values
      ('114-1_BM_001', 'BM', 999901, 999901),
      ('114-1_BM_002', 'BM', 999901, 999901),
      ('114-2_BM_003', 'BM', 999901, 999901)
    on conflict do nothing;
    q1 := '114-1_BM_001';
    q2 := '114-1_BM_002';
    q3 := '114-2_BM_003';
  end if;

  p1 := regexp_replace(q1, '_\d{1,3}$', '');
  k1 := substring(q1 from '_(\d{1,3})$');
  p2 := regexp_replace(q2, '_\d{1,3}$', '');
  k2 := substring(q2 from '_(\d{1,3})$');
  p3 := regexp_replace(q3, '_\d{1,3}$', '');
  k3 := substring(q3 from '_(\d{1,3})$');

  -- ===== 1. 舊資料（5 格 state、2 格 days）相容 =====
  insert into user_paper_state (user_id, paper, state)
  values (uid_a, p1, jsonb_build_object(k1, jsonb_build_array(0, 0, 1, today - 3, 'B')));
  insert into user_activity (user_id, first_day, last_day, active_days, total_correct, total_wrong, days)
  values (uid_a, today - 3, today, 2, 5, 3, jsonb_build_object(
    (today - 3)::text, jsonb_build_array(2, 1),
    today::text, jsonb_build_array(3, 2)
  ));

  -- 1a. set_answer_marks 在舊 5 格上運作並保留前 5 格
  perform set_config('request.jwt.claim.sub', uid_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_a::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  select set_answer_marks(p1, k1, 6) into ret; -- 2|4
  if ret <> 6 then raise exception 'FAIL 1a: expected 6, got %', ret; end if;

  select state->k1 into e from user_paper_state where user_id = uid_a and paper = p1;
  if e <> jsonb_build_array(0, 0, 1, today - 3, 'B', 0, 6, 0) then
    raise exception 'FAIL 1a: legacy 5-elem upgrade mismatch: %', e;
  end if;

  -- 1b. 舊前端不帶 s/u 呼叫 record_answers，合併舊 2 格 days
  select record_answers(jsonb_build_array(
    jsonb_build_object('q', q2, 'o', 'A', 'c', true)
  )) into ret;
  if ret <> 1 then raise exception 'FAIL 1b: expected 1, got %', ret; end if;

  select state->k2 into e from user_paper_state where user_id = uid_a and paper = p2;
  if e <> jsonb_build_array(1, 1, 0, today, 'A', 0, 64, event_second) then
    raise exception 'FAIL 1b: old frontend record mismatch: %', e;
  end if;

  select days->(today::text) into d_arr from user_activity where user_id = uid_a;
  if d_arr <> jsonb_build_array(4, 2, 0, 0) then
    raise exception 'FAIL 1b: legacy 2-elem days merge mismatch: %', d_arr;
  end if;
  -- 舊日期仍保持原樣（2 格）不被洗掉
  select days->((today - 3)::text) into d_arr from user_activity where user_id = uid_a;
  if d_arr <> jsonb_build_array(2, 1) then
    raise exception 'FAIL 1b: older legacy day altered: %', d_arr;
  end if;
  raise notice 'PASS 1: legacy 5-elem state & 2-elem days compatibility OK';

  -- ===== 2. record_answers 秒數封頂 300、0 秒不計入有計時題數 =====
  select record_answers(jsonb_build_array(
    jsonb_build_object('q', q1, 'o', 'C', 'c', false, 's', 45),
    jsonb_build_object('q', q2, 'o', 'B', 'c', false, 's', 999),
    jsonb_build_object('q', q3, 'o', 'D', 'c', true, 's', 0)
  )) into ret;
  if ret <> 3 then raise exception 'FAIL 2: expected 3, got %', ret; end if;

  select state->k1 into e from user_paper_state where user_id = uid_a and paper = p1;
  -- q1 重做答錯：wrong 1->2, marks 6->0（舊錯因清掉）, secs=45
  if e <> jsonb_build_array(0, 0, 2, today, 'C', 45, 0, event_second) then
    raise exception 'FAIL 2: q1 re-answer mismatch: %', e;
  end if;

  select state->k2 into e from user_paper_state where user_id = uid_a and paper = p2;
  if (e->>5)::int <> 300 then
    raise exception 'FAIL 2: seconds > 300 not clamped: %', e;
  end if;

  select days->(today::text) into d_arr from user_activity where user_id = uid_a;
  -- 原本 [4,2,0,0] + (1對 2錯, 45+300=345秒, 2題有計時，s=0不計入分母) => [5, 4, 345, 2]
  if d_arr <> jsonb_build_array(5, 4, 345, 2) then
    raise exception 'FAIL 2: days 4-elem mismatch: %', d_arr;
  end if;
  raise notice 'PASS 2: seconds clamp 300 & timed_count denominator OK';

  -- ===== 3. 猜對（u=true, c=true）與隔天恢復 =====
  execute 'reset role';
  -- uid_b 先答錯 q1（day = today - 5），再於 today - 4、today - 3 連對 2 天 => streak=2, wrong=1
  perform apply_answers_for(uid_b, today - 5, jsonb_build_array(jsonb_build_object('q', q1, 'o', 'B', 'c', false, 's', 10)));
  perform apply_answers_for(uid_b, today - 4, jsonb_build_array(jsonb_build_object('q', q1, 'o', 'A', 'c', true, 's', 12)));
  perform apply_answers_for(uid_b, today - 3, jsonb_build_array(jsonb_build_object('q', q1, 'o', 'A', 'c', true, 's', 14)));

  -- today - 2：答對但標記不確定（u=true）=> streak 保持 2、wrong 保持 1、marks=1
  perform apply_answers_for(uid_b, today - 2, jsonb_build_array(jsonb_build_object('q', q1, 'o', 'A', 'c', true, 's', 20, 'u', true)));
  select state->k1 into e from user_paper_state where user_id = uid_b and paper = p1;
  if e <> jsonb_build_array(1, 2, 1, today - 2, 'A', 20, 1, event_second) then
    raise exception 'FAIL 3a: unsure+correct should keep streak=2 & set marks=1: %', e;
  end if;

  -- today - 1：隔天答對且沒按不確定 => streak 變 3、marks 歸 0
  perform apply_answers_for(uid_b, today - 1, jsonb_build_array(jsonb_build_object('q', q1, 'o', 'A', 'c', true, 's', 11, 'u', false)));
  select state->k1 into e from user_paper_state where user_id = uid_b and paper = p1;
  if e <> jsonb_build_array(1, 3, 1, today - 1, 'A', 11, 64, event_second) then
    raise exception 'FAIL 3b: next-day confident correct should resume streak=3 & clear marks: %', e;
  end if;

  -- 從沒做過的題（q3）第一次就猜對 => streak=0, wrong=0, marks=1
  perform apply_answers_for(uid_b, today, jsonb_build_array(jsonb_build_object('q', q3, 'o', 'C', 'c', true, 's', 30, 'u', true)));
  select state->k3 into e from user_paper_state where user_id = uid_b and paper = p3;
  if e <> jsonb_build_array(1, 0, 0, today, 'C', 30, 1, event_second) then
    raise exception 'FAIL 3c: first-time unsure+correct mismatch: %', e;
  end if;
  raise notice 'PASS 3: unsure+correct keeps streak & next-day clears mark OK';

  -- ===== 4. 「不會，看答案」（o=''）與壞參數驗證 =====
  perform set_config('request.jwt.claim.sub', uid_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_a::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  select record_answers(jsonb_build_array(
    jsonb_build_object('q', q3, 'o', '', 'c', false, 's', 18)
  )) into ret;
  if ret <> 1 then raise exception 'FAIL 4a: dont-know expected 1, got %', ret; end if;

  select state->k3 into e from user_paper_state where user_id = uid_a and paper = p3;
  if e <> jsonb_build_array(0, 0, 1, today, '', 18, 0, event_second) then
    raise exception 'FAIL 4a: dont-know state mismatch: %', e;
  end if;

  -- o='' 且 c=true 必須拒絕
  begin
    perform record_answers(jsonb_build_array(jsonb_build_object('q', q3, 'o', '', 'c', true)));
    raise exception 'FAIL 4b: empty opt with c=true should fail';
  exception when invalid_parameter_value then null;
  end;

  -- 負秒數必須拒絕
  begin
    perform record_answers(jsonb_build_array(jsonb_build_object('q', q3, 'o', 'A', 'c', true, 's', -1)));
    raise exception 'FAIL 4c: negative seconds should fail';
  exception when invalid_parameter_value then null;
  end;

  -- 非 boolean 的 u 必須拒絕
  begin
    perform record_answers(jsonb_build_array(jsonb_build_object('q', q3, 'o', 'A', 'c', true, 'u', 'yes')));
    raise exception 'FAIL 4d: non-boolean u should fail';
  exception when invalid_parameter_value then null;
  end;

  -- 「不會，看答案」的題不可標手滑（128），錯因（2）可以
  begin
    perform set_answer_marks(p3, k3, 128);
    raise exception 'FAIL 4e: slip on dont-know should fail';
  exception when invalid_parameter_value then null;
  end;
  if set_answer_marks(p3, k3, 2) <> 2 then raise exception 'FAIL 4e: reason on dont-know should pass'; end if;
  select state->k3 into e from user_paper_state where user_id = uid_a and paper = p3;
  if e <> jsonb_build_array(0, 0, 1, today, '', 18, 2, event_second) then
    raise exception 'FAIL 4e: dont-know marks mismatch: %', e;
  end if;
  raise notice 'PASS 4: dont-know empty option, no slip & invalid s/u validation OK';

  -- ===== 5. set_answer_marks 權限與隔離 =====
  -- 5a. 未作答的題（uid_b 沒做過 q2）
  execute 'reset role';
  perform set_config('request.jwt.claim.sub', uid_b::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_b::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    perform set_answer_marks(p2, k2, 2);
    raise exception 'FAIL 5a: unanswered question should fail';
  exception when no_data_found then
    if sqlerrm <> 'question_not_answered' then raise exception 'FAIL 5a: unexpected %', sqlerrm; end if;
  end;

  -- 5b. 未登入
  execute 'reset role';
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', json_build_object('role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    perform set_answer_marks(p1, k1, 2);
    raise exception 'FAIL 5b: missing sub should raise not_logged_in';
  exception when insufficient_privilege then
    if sqlerrm <> 'not_logged_in' then raise exception 'FAIL 5b: unexpected %', sqlerrm; end if;
  end;

  -- 5c. anon 無執行權
  execute 'reset role';
  execute 'set local role anon';
  begin
    perform set_answer_marks(p1, k1, 2);
    raise exception 'FAIL 5c: anon should not execute set_answer_marks';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';
  raise notice 'PASS 5: set_answer_marks auth & isolation OK';

  -- ===== 6 & 7. 位元檢查、答對題限制、只改標記不動其他欄 =====
  perform set_config('request.jwt.claim.sub', uid_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_a::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  -- 6a. 保留位元 32、64、負數、溢位、手滑+錯因共存 → 全拒
  for ret in select unnest(array[-1, 32, 64, 256, 130, 132, 136, 144, 158]) loop
    begin
      perform set_answer_marks(p1, k1, ret);
      raise exception 'FAIL 6a: invalid marks % should be rejected', ret;
    exception when invalid_parameter_value then
      if sqlerrm <> 'bad_marks' then raise exception 'FAIL 6a: unexpected % for %', sqlerrm, ret; end if;
    end;
  end loop;

  -- 6b. 錯題（q1，uid_a 狀態 [0,0,2,today,'C',45,0]）設多選錯因 2|8|16=26，再改手滑 128，再復原 0
  if set_answer_marks(p1, k1, 26) <> 26 then raise exception 'FAIL 7a: expected 26'; end if;
  select state->k1 into e from user_paper_state where user_id = uid_a and paper = p1;
  if e <> jsonb_build_array(0, 0, 2, today, 'C', 45, 26, event_second) then
    raise exception 'FAIL 7a: other fields mutated: %', e;
  end if;

  if set_answer_marks(p1, k1, 128) <> 128 then raise exception 'FAIL 7b: expected 128'; end if;
  select state->k1 into e from user_paper_state where user_id = uid_a and paper = p1;
  if e <> jsonb_build_array(0, 0, 2, today, 'C', 45, 128, event_second) then
    raise exception 'FAIL 7b: slip state mismatch: %', e;
  end if;

  if set_answer_marks(p1, k1, 0) <> 0 then raise exception 'FAIL 7c: expected 0'; end if;

  -- 6c. 答對的題（uid_b 的 q1 最後是答對）：只能改位元 1（0 或 1），寫錯因或手滑必拒
  execute 'reset role';
  perform set_config('request.jwt.claim.sub', uid_b::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_b::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  if set_answer_marks(p1, k1, 1) <> 1 then raise exception 'FAIL 6c: correct question should allow marks=1'; end if;
  if set_answer_marks(p1, k1, 0) <> 0 then raise exception 'FAIL 6c: correct question should allow marks=0'; end if;

  for ret in select unnest(array[2, 4, 8, 16, 128, 3]) loop
    begin
      perform set_answer_marks(p1, k1, ret);
      raise exception 'FAIL 6c: correct question should reject marks=%', ret;
    exception when invalid_parameter_value then
      if sqlerrm <> 'invalid_marks_for_correct' then raise exception 'FAIL 6c: unexpected %', sqlerrm; end if;
    end;
  end loop;
  raise notice 'PASS 6 & 7: bitmask validation, correct-question restriction & field preservation OK';

  -- ===== 8. 每日 2,000 次上限 =====
  execute 'reset role';
  update user_activity set mark_calls_day = today, mark_calls_count = 1999 where user_id = uid_a;

  perform set_config('request.jwt.claim.sub', uid_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_a::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  -- 第 2,000 次成功
  if set_answer_marks(p1, k1, 4) <> 4 then raise exception 'FAIL 8a: 2000th call should succeed'; end if;

  -- 第 2,001 次被擋
  begin
    perform set_answer_marks(p1, k1, 8);
    raise exception 'FAIL 8b: 2001st call should raise marks_rate_limited';
  exception when raise_exception then
    if sqlerrm <> 'marks_rate_limited' then raise exception 'FAIL 8b: unexpected %', sqlerrm; end if;
  end;

  -- 其他使用者不受影響
  execute 'reset role';
  perform set_config('request.jwt.claim.sub', uid_b::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_b::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  if set_answer_marks(p1, k1, 1) <> 1 then raise exception 'FAIL 8c: uid_b should not be rate limited'; end if;

  -- 跨日自動重置
  execute 'reset role';
  update user_activity set mark_calls_day = today - 1, mark_calls_count = 2000 where user_id = uid_a;
  perform set_config('request.jwt.claim.sub', uid_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid_a::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  if set_answer_marks(p1, k1, 8) <> 8 then raise exception 'FAIL 8d: next day should reset count'; end if;
  execute 'reset role';
  select mark_calls_count into ret from user_activity where user_id = uid_a;
  if ret <> 1 then raise exception 'FAIL 8d: expected count=1 after reset, got %', ret; end if;

  raise notice 'PASS 8: daily 2,000 rate limit, isolation & day reset OK';
  raise notice 'ALL 8 TESTS PASSED — rolling back transaction';
end $$;

rollback;
