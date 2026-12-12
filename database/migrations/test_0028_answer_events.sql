-- 0028：交易內測試，需套用 0001..0028，最後 rollback。
begin;

do $$
declare
  uid uuid := '99999999-9999-4999-8999-999999990029';
  today int := taipei_day(now());
  server_ms bigint := floor(extract(epoch from now()) * 1000);
  old_ms bigint := (server_ms / 1000 - 86400) * 1000;
  new_ms bigint := (server_ms / 1000 - 1) * 1000;
  server_second int := answer_event_second(now());
  q1 text := '928-1_BM_001';
  q2 text := '928-1_BM_002';
  q3 text := '928-2_BM_003';
  q4 text := '928-2_BM_004';
  p1 text := '928-1_BM';
  p2 text := '928-2_BM';
  old_row jsonb;
  new_row jsonb;
  a jsonb;
  b jsonb;
  c jsonb;
  replies jsonb;
  entry jsonb;
  daily jsonb;
  big_rows jsonb;
  written_papers text[];
begin
  insert into auth.users (id) values (uid);
  insert into exam_groups (id, name) values ('BM', '基礎醫學') on conflict do nothing;
  insert into questions (id, exam_group_id) values
    (q1, 'BM'), (q2, 'BM'), (q3, 'BM'), (q4, 'BM');

  -- 混合舊格式：只有被寫到的題升級。
  insert into user_paper_state (user_id, paper, state) values (uid, p1, jsonb_build_object(
    '001', jsonb_build_array(0, 0, 2, today - 2, 'B'),
    '002', jsonb_build_array(1, 1, 0, today - 2, 'D', 17, 0)
  ));

  if not (select relrowsecurity from pg_class where oid = 'user_data_resets'::regclass)
     or has_table_privilege('anon', 'user_data_resets', 'SELECT,INSERT,UPDATE,DELETE')
     or has_table_privilege('authenticated', 'user_data_resets', 'SELECT,INSERT,UPDATE,DELETE')
     or has_function_privilege('anon', 'record_answer_events(jsonb)', 'EXECUTE')
     or has_function_privilege('authenticated', 'apply_answer_batch(uuid,int,jsonb,boolean)', 'EXECUTE') then
    raise exception 'FAIL: answer event privileges';
  end if;

  perform set_config('request.jwt.claim.sub', uid::text, true);
  execute 'set local role authenticated';

  if record_answers(jsonb_build_array(jsonb_build_object('q', q2, 'o', 'A', 'c', true))) <> 1 then
    raise exception 'FAIL: legacy RPC integer result';
  end if;
  select state->'002' into entry from user_paper_state where user_id = uid and paper = p1;
  if entry is distinct from jsonb_build_array(1, 2, 0, today, 'A', 0, 64, server_second) then
    raise exception 'FAIL: legacy RPC with no t and 7-slot upgrade: %', entry;
  end if;
  raise notice 'PASS 1: legacy RPC with no t and 7-slot upgrade';

  old_row := jsonb_build_object('q', q1, 'o', 'B', 'c', false, 's', 18, 'k', 'old', 't', old_ms);
  new_row := jsonb_build_object('q', q1, 'o', 'A', 'c', true, 's', 20, 'k', 'new', 't', new_ms);
  replies := record_answer_events(jsonb_build_array(new_row, old_row));
  if replies is distinct from '[{"k":"new","status":"ok"},{"k":"old","status":"late"}]'::jsonb then
    raise exception 'FAIL: newer then late: %', replies;
  end if;
  select state->'001' into entry from user_paper_state where user_id = uid and paper = p1;
  if entry is distinct from jsonb_build_array(1, 1, 3, taipei_day(to_timestamp(new_ms / 1000)), 'A', 20, 64, server_second - 1) then
    raise exception 'FAIL: late event or 5-slot upgrade: %', entry;
  end if;
  select days->((today - 1)::text) into daily from user_activity where user_id = uid;
  if daily is distinct from (case when taipei_day(to_timestamp(new_ms / 1000)) = today
      then '[0,1,18,1]'::jsonb else '[1,1,38,2]'::jsonb end)
     or (select active_days from user_activity where user_id = uid) <> 2 then
    raise exception 'FAIL: late event is not booked on the Taipei day: %', daily;
  end if;
  replies := record_answer_events(jsonb_build_array(
    new_row, new_row || jsonb_build_object('k', 'same-second', 't', new_ms + 100)
  ));
  if replies is distinct from '[{"k":"new","status":"duplicate"},{"k":"same-second","status":"duplicate"}]'::jsonb
     or (select total_correct + total_wrong from user_activity where user_id = uid) <> 3 then
    raise exception 'FAIL: replay or same-second event: %', replies;
  end if;
  raise notice 'PASS 2: late event, Taipei day, duplicate, same-second event and 5-slot upgrade';

  -- 題 002 是今天答對並加分的狀態。重複設置同一標記不得重複加減。
  if set_answer_marks(p1, '002', 1) <> 1 or set_answer_marks(p1, '002', 1) <> 1 then
    raise exception 'FAIL: public marks result';
  end if;
  select state->'002' into entry from user_paper_state where user_id = uid and paper = p1;
  if entry is distinct from jsonb_build_array(1, 1, 0, today, 'A', 0, 1, server_second) then
    raise exception 'FAIL: adding unsure did not reverse the point: %', entry;
  end if;
  if set_answer_marks(p1, '002', 0) <> 0 or set_answer_marks(p1, '002', 0) <> 0 then
    raise exception 'FAIL: public marks result on unmark';
  end if;
  select state->'002' into entry from user_paper_state where user_id = uid and paper = p1;
  if entry is distinct from jsonb_build_array(1, 2, 0, today, 'A', 0, 64, server_second) then
    raise exception 'FAIL: clearing unsure did not restore the point: %', entry;
  end if;
  begin
    perform set_answer_marks(p1, '002', 64);
    raise exception 'FAIL: client must not set bit 64';
  exception when invalid_parameter_value then null;
  end;
  raise notice 'PASS 3: unsure adjusts streak once per transition and client cannot set bit 64';

  a := jsonb_build_object('q', q3, 'o', 'A', 'c', true, 'k', 'too-old', 't', server_ms - 2678400000);
  b := jsonb_build_object('q', q4, 'o', 'A', 'c', true, 'k', 'future', 't', server_ms + 301000);
  replies := record_answer_events(jsonb_build_array(a, b));
  if replies is distinct from '[{"k":"too-old","status":"clamped"},{"k":"future","status":"clamped"}]'::jsonb
     or (select state->'003' from user_paper_state where user_id = uid and paper = p2)
        is distinct from jsonb_build_array(1, 1, 0, today, 'A', 0, 64, server_second) then
    raise exception 'FAIL: time outside accepted range: %', replies;
  end if;
  if delete_my_data() is distinct from uid then raise exception 'FAIL: wrong reset UID'; end if;
  replies := record_answer_events(jsonb_build_array(old_row, new_row));
  if replies is distinct from '[{"k":"old","status":"rejected_reset"},{"k":"new","status":"rejected_reset"}]'::jsonb
     or exists (select 1 from user_paper_state where user_id = uid)
     or exists (select 1 from user_activity where user_id = uid) then
    raise exception 'FAIL: reset replay should leave state empty: %', replies;
  end if;
  execute 'reset role';
  if (select reset_at from user_data_resets where user_id = uid) is distinct from now() then
    raise exception 'FAIL: reset timestamp';
  end if;
  execute 'set local role authenticated';
  replies := record_answer_events(jsonb_build_array(a));
  if replies is distinct from '[{"k":"too-old","status":"clamped"}]'::jsonb then
    raise exception 'FAIL: events must clamp before applying reset cutoff: %', replies;
  end if;
  if record_answers(jsonb_build_array(old_row, old_row)) <> 2 then
    raise exception 'FAIL: legacy RPC must ignore t, reset and deduplication';
  end if;
  raise notice 'PASS 4: clamp in both directions, delete/reset, clamp order and legacy bypass';

  select jsonb_agg(old_row || jsonb_build_object('k', i::text)) into big_rows from generate_series(1, 501) i;
  begin
    perform record_answer_events(big_rows);
    raise exception 'FAIL: event RPC must reject 501 rows';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform record_answers(big_rows);
    raise exception 'FAIL: legacy RPC must reject 501 rows';
  exception when invalid_parameter_value then null;
  end;

  -- 真正量到新舊 RPC 跨卷的寫入順序，而非只檢查最後 JSON。
  execute 'reset role';
  create temp table ae_paper_writes (seq bigint generated always as identity, paper text);
  create function pg_temp.capture_ae_paper_write() returns trigger language plpgsql as $capture$
  begin
    insert into pg_temp.ae_paper_writes(paper) values (new.paper);
    return new;
  end;
  $capture$;
  create trigger capture_ae_paper_write after insert or update on user_paper_state
    for each row execute function pg_temp.capture_ae_paper_write();
  perform delete_my_data();

  a := jsonb_build_object('q', q3, 'o', 'A', 'c', true, 'k', 'first-in-request', 't', server_ms + 1000);
  b := new_row || jsonb_build_object('k', 'second-in-request', 't', server_ms + 2000);
  c := old_row || jsonb_build_object('k', 'third-in-request', 't', server_ms + 3000);
  perform record_answer_events(jsonb_build_array(a, b, c));
  select array_agg(paper order by seq) into written_papers from ae_paper_writes;
  if written_papers is distinct from array[p1, p1, p2] then
    raise exception 'FAIL: event lock order: %', written_papers;
  end if;
  select state->'001' into entry from user_paper_state where user_id = uid and paper = p1;
  if entry->>4 is distinct from 'B' then raise exception 'FAIL: same-paper ordinal order'; end if;

  truncate ae_paper_writes;
  perform record_answers(jsonb_build_array(a, b, c));
  select array_agg(paper order by seq) into written_papers from ae_paper_writes;
  if written_papers is distinct from array[p1, p1, p2] then
    raise exception 'FAIL: legacy lock order: %', written_papers;
  end if;
  raise notice 'PASS 5: 500-row limit and paper/ordinal write order for both RPCs';

  perform delete_my_data();
  truncate ae_paper_writes;
  a := jsonb_build_object('q', q2, 'o', 'A', 'c', true, 'k', 'known-first', 't', server_ms + 1000);
  b := a || jsonb_build_object('q', '928-1_BM_999', 'k', 'unknown-question');
  c := a || jsonb_build_object('q', q3, 'k', 'known-last');
  replies := record_answer_events(jsonb_build_array(a, b, c));
  if replies is distinct from '[{"k":"known-first","status":"ok"},{"k":"unknown-question","status":"unknown"},{"k":"known-last","status":"ok"}]'::jsonb then
    raise exception 'FAIL: mixed known and unknown event replies: %', replies;
  end if;
  select array_agg(paper order by seq) into written_papers from ae_paper_writes;
  if written_papers is distinct from array[p1, p2]
     or not exists (select 1 from user_paper_state where user_id = uid and paper = p1 and state ? '002' and not (state ? '999'))
     or not exists (select 1 from user_paper_state where user_id = uid and paper = p2 and state ? '003')
     or (select total_correct + total_wrong from user_activity where user_id = uid) is distinct from 2 then
    raise exception 'FAIL: mixed batch must write and count only the two known events';
  end if;
  raise notice 'PASS 6: unknown question is reported and skipped within a mixed batch';
  raise notice 'ALL 6 TESTS PASSED — rolling back transaction';
end $$;

rollback;
