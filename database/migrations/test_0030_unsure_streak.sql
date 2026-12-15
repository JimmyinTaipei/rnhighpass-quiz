-- P5 A05 草稿。僅供隔離測試庫（0001 至 0028 加本包草稿），交易結尾回滾。
begin;

do $$
declare
  uid uuid := '99999999-9999-4999-8999-999999990030';
  p text := '929-1_BM';
  today int := taipei_day(now());
  -- 固定台北日界兩側，避免午夜附近用 now() - 幾秒意外跨日或撞上同秒去重。
  midnight timestamptz := date_trunc('day', now() at time zone 'Asia/Taipei') at time zone 'Asia/Taipei';
  t bigint := extract(epoch from midnight)::bigint * 1000;
  sec int := answer_event_second(midnight);
  server_second int := answer_event_second(now());
  first_row jsonb := jsonb_build_object('q', p || '_001', 'o', 'A', 'c', true, 's', 8, 't', t, 'k', 'first');
  redo jsonb := first_row || jsonb_build_object('t', t + 2000, 'k', 'redo', 's', 13);
  replies jsonb;
  marked jsonb;
  entry jsonb;
  bad int;
begin
  insert into auth.users (id) values (uid);
  insert into exam_groups (id, name) values ('BM', '基礎醫學') on conflict do nothing;
  insert into questions (id, exam_group_id) values
    (p || '_001', 'BM'), (p || '_002', 'BM'), (p || '_003', 'BM'), (p || '_004', 'BM');

  if has_function_privilege('anon', 'set_answer_marks(text,text,int)', 'execute')
     or has_function_privilege('authenticated', 'apply_answer(jsonb,boolean,text,int,int,boolean,int)', 'execute') then
    raise exception 'FAIL: function privileges';
  end if;
  perform set_config('request.jwt.claim.sub', uid::text, true);
  execute 'set local role authenticated';

  -- 1. 同日兩輪都答對。第二輪沒有加分，重複開關也不得扣掉第一輪或另加一天。
  replies := record_answer_events(jsonb_build_array(first_row, redo));
  if replies is distinct from '[{"k":"first","status":"ok"},{"k":"redo","status":"ok"}]'::jsonb then
    raise exception 'FAIL: expected two distinct events, got %', replies;
  end if;
  select state->'001' into entry from user_paper_state where user_id = uid and paper = p;
  if entry is distinct from jsonb_build_array(1, 1, 0, today, 'A', 13, 0, sec + 2) then
    raise exception 'FAIL: second correct answer %', entry;
  end if;
  if set_answer_marks(p, '001', 1) is distinct from 1 then raise exception 'FAIL: public mark'; end if;
  perform set_answer_marks(p, '001', 1);
  select state->'001' into marked from user_paper_state where user_id = uid and paper = p;
  if set_answer_marks(p, '001', 0) is distinct from 0 then raise exception 'FAIL: public unmark'; end if;
  perform set_answer_marks(p, '001', 0);
  select state->'001' into entry from user_paper_state where user_id = uid and paper = p;
  if entry is distinct from jsonb_build_array(1, 1, 0, today, 'A', 13, 0, sec + 2)
     or marked is distinct from jsonb_build_array(1, 1, 0, today, 'A', 13, 257, sec + 2) then
    raise exception 'FAIL: same-day redo, marked %, cleared %', marked, entry;
  end if;
  raise notice 'PASS 1: same-day redo and repeated toggles';

  -- 2. 送出前已標不確定。首次答對可在當天補回一次，同日重做不可補。
  perform record_answer_events(jsonb_build_array(first_row || jsonb_build_object('q', p || '_002', 'u', true)));
  select state->'002' into entry from user_paper_state where user_id = uid and paper = p;
  if entry is distinct from jsonb_build_array(1, 0, 0, today, 'A', 8, 1, sec) then
    raise exception 'FAIL: first unsure %', entry;
  end if;
  perform set_answer_marks(p, '002', 1);
  perform set_answer_marks(p, '002', 0);
  perform set_answer_marks(p, '002', 0);
  select state->'002' into entry from user_paper_state where user_id = uid and paper = p;
  if entry is distinct from jsonb_build_array(1, 1, 0, today, 'A', 8, 64, sec) then
    raise exception 'FAIL: eligible unmark %', entry;
  end if;
  perform record_answer_events(jsonb_build_array(redo || jsonb_build_object('q', p || '_002', 'u', true)));
  select state->'002' into marked from user_paper_state where user_id = uid and paper = p;
  perform set_answer_marks(p, '002', 0);
  select state->'002' into entry from user_paper_state where user_id = uid and paper = p;
  if marked is distinct from jsonb_build_array(1, 1, 0, today, 'A', 13, 257, sec + 2)
     or entry is distinct from jsonb_build_array(1, 1, 0, today, 'A', 13, 0, sec + 2) then
    raise exception 'FAIL: premarked redo %, cleared %', marked, entry;
  end if;
  raise notice 'PASS 2: premarked first answer versus premarked redo';

  -- 3. 昨天 23:59:59 猜對，今天取消不追補。今天再答仍可得分。
  perform record_answer_events(jsonb_build_array(first_row ||
    jsonb_build_object('q', p || '_003', 'u', true, 't', t - 1000)));
  perform set_answer_marks(p, '003', 0);
  select state->'003' into entry from user_paper_state where user_id = uid and paper = p;
  if entry is distinct from jsonb_build_array(1, 0, 0, today - 1, 'A', 8, 0, sec - 1) then
    raise exception 'FAIL: cross-day unmark %', entry;
  end if;
  perform record_answer_events(jsonb_build_array(first_row || jsonb_build_object('q', p || '_003')));
  select state->'003' into entry from user_paper_state where user_id = uid and paper = p;
  if entry is distinct from jsonb_build_array(1, 1, 0, today, 'A', 8, 64, sec) then
    raise exception 'FAIL: new Taipei day %', entry;
  end if;
  raise notice 'PASS 3: cross-day unmark and new day credit';

  -- 4. 舊入口同日先錯後對，手滑仍是 128，客戶端不得送內部位元。
  if record_answers(jsonb_build_array(jsonb_build_object('q', p || '_004', 'o', 'B', 'c', false))) is distinct from 1
    then raise exception 'FAIL: legacy wrong'; end if;
  if set_answer_marks(p, '004', 128) is distinct from 128 then raise exception 'FAIL: slip'; end if;
  foreach bad in array array[64, 256, 257] loop
    begin
      perform set_answer_marks(p, '004', bad);
      raise exception 'FAIL: accepted internal mark %', bad;
    exception when invalid_parameter_value then
      if sqlerrm <> 'bad_marks' then raise; end if;
    end;
  end loop;
  perform record_answers(jsonb_build_array(jsonb_build_object('q', p || '_004', 'o', 'A', 'c', true)));
  perform set_answer_marks(p, '004', 1);
  perform set_answer_marks(p, '004', 0);
  select state->'004' into entry from user_paper_state where user_id = uid and paper = p;
  if entry is distinct from jsonb_build_array(1, 0, 1, today, 'A', 0, 0, server_second)
     or (select total_correct from user_activity where user_id = uid) is distinct from 7
     or (select total_wrong from user_activity where user_id = uid) is distinct from 1 then
    raise exception 'FAIL: wrong then correct or activity totals %', entry;
  end if;
  raise notice 'PASS 4: legacy same-day wrong then correct, marks and totals';
end $$;

rollback;
