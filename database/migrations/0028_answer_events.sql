-- AE-1 作答事件化（docs/specs/answer-events-plan.md 第三、九節）。
-- 每題只保留最新狀態與秒級時間。刪除學習資料後仍保留重置時間。
-- record_answers 維持整數 ABI，record_answer_events 則以事件鍵回報每筆結果。

begin;

create table if not exists user_data_resets (
  user_id uuid primary key,
  reset_at timestamptz not null
);

alter table user_data_resets enable row level security;
revoke all on table user_data_resets from public, anon, authenticated, service_role;

create or replace function answer_event_second(at_time timestamptz)
returns int
language sql
immutable
as $$
  select floor(extract(epoch from (at_time - timestamptz '2026-01-01 00:00:00+08')))::int
$$;

create or replace function apply_answer(
  old jsonb, correct boolean, opt text, d int, secs int, unsure boolean, event_second int
)
returns jsonb
language plpgsql
immutable
as $$
declare
  streak int := coalesce((old->>1)::int, 0);
  wrong int := coalesce((old->>2)::int, 0);
  last_day int := coalesce((old->>3)::int, 0);
  marks int := case when unsure then 1 else 0 end;
begin
  if not correct then
    streak := 0;
    wrong := wrong + 1;
  elsif marks = 0 and d > last_day then
    streak := streak + 1;
    marks := 64;
  end if;

  return jsonb_build_array(
    case when correct then 1 else 0 end, streak, wrong, greatest(d, last_day), opt,
    least(greatest(coalesce(secs, 0), 0), 300), marks, event_second
  );
end;
$$;

create or replace function apply_answer(old jsonb, correct boolean, opt text, d int, secs int, unsure boolean)
returns jsonb
language sql
stable
as $$
  select apply_answer(old, correct, opt, d, secs, unsure, answer_event_second(now()))
$$;

create or replace function apply_answer(old jsonb, correct boolean, opt text, d int)
returns jsonb
language sql
stable
as $$
  select apply_answer(old, correct, opt, d, 0, false)
$$;

revoke all on function answer_event_second(timestamptz) from public, anon, authenticated;
revoke all on function apply_answer(jsonb, boolean, text, int, int, boolean, int) from public, anon, authenticated;

-- 共用驗證與鎖序。舊入口略過事件判斷，日期由呼叫端傳入（正式 RPC 固定為今天）。
create or replace function apply_answer_batch(uid uuid, d int, p_rows jsonb, events boolean)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  r jsonb;
  qid text;
  opt text;
  ok boolean;
  s_type text;
  s_num numeric;
  u_type text;
  item record;
  server_at timestamptz := now();
  server_ms numeric := extract(epoch from server_at) * 1000;
  reset_at_time timestamptz;
  event_at timestamptz;
  event_second int;
  event_day int;
  status text;
  old_entry jsonb;
  next_entry jsonb;
  previous_second int;
  replies jsonb := '[]'::jsonb;
  delta_days jsonb := '{}'::jsonb;
  day_delta jsonb;
  nc int := 0;
  nw int := 0;
  first_d int;
  last_d int;
begin
  if uid is null then
    raise exception 'not_logged_in' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) > 500 then
    raise exception 'bad_rows' using errcode = '22023';
  end if;

  -- 先按原陣列順序驗證每一列格式，在取得任何列鎖前拒絕壞資料（維持 0022 C-3 規則）
  for r in select value from jsonb_array_elements(p_rows) loop
    if jsonb_typeof(r) <> 'object' then
      raise exception 'bad_row %', r using errcode = '22023';
    end if;
    qid := r->>'q';
    opt := r->>'o';
    if jsonb_typeof(r->'c') <> 'boolean' then
      raise exception 'bad_row %', r using errcode = '22023';
    end if;
    ok := (r->>'c')::boolean;

    if qid is null or qid !~ '^\d{3}-\d(_makeup)?_[A-Z]{2}_\d{1,3}$' or ok is null
       or opt is null or length(opt) > 4
       or (opt = '' and ok is true) then
      raise exception 'bad_row %', r using errcode = '22023';
    end if;

    if events and (
      jsonb_typeof(r->'t') is distinct from 'number'
      or jsonb_typeof(r->'k') is distinct from 'string'
      or length(r->>'k') not between 1 and 256
    ) then
      raise exception 'bad_row %', r using errcode = '22023';
    end if;

    -- 選填欄位 s（作答秒數）：須為非負數字（超過 300 寫入時封頂為 300）
    if r ? 's' and jsonb_typeof(r->'s') <> 'null' then
      s_type := jsonb_typeof(r->'s');
      if s_type <> 'number' then
        raise exception 'bad_row %', r using errcode = '22023';
      end if;
      s_num := (r->>'s')::numeric;
      if s_num < 0 then
        raise exception 'bad_row %', r using errcode = '22023';
      end if;
    end if;

    -- 選填欄位 u（不確定）：須為 boolean
    if r ? 'u' and jsonb_typeof(r->'u') <> 'null' then
      u_type := jsonb_typeof(r->'u');
      if u_type <> 'boolean' then
        raise exception 'bad_row %', r using errcode = '22023';
      end if;
    end if;
  end loop;

  if jsonb_array_length(p_rows) = 0 then
    return case when events then replies else to_jsonb(0) end;
  end if;

  -- 與 delete_my_data 共用使用者鎖，重置時間只查一次。
  perform pg_advisory_xact_lock(hashtextextended('answer_state:' || uid::text, 0));
  if events then
    select reset_at into reset_at_time from user_data_resets where user_id = uid;
  end if;

  -- 依考卷排序取列鎖，保留同卷輸入順序。
  for item in
    with parsed as (
      select
        e.ord,
        e.val->>'k' as event_key,
        case when events then (e.val->>'t')::numeric end as event_ms,
        e.val->>'q' as qid,
        regexp_replace(e.val->>'q', '_\d{1,3}$', '') as paper,
        substring(e.val->>'q' from '_(\d{1,3})$') as qkey,
        e.val->>'o' as opt,
        (e.val->>'c')::boolean as ok,
        case
          when e.val ? 's' and jsonb_typeof(e.val->'s') = 'number'
            then least(round((e.val->>'s')::numeric), 300)::int
          else 0
        end as secs,
        case
          when e.val ? 'u' and jsonb_typeof(e.val->'u') = 'boolean'
            then (e.val->>'u')::boolean
          else false
        end as unsure
      from jsonb_array_elements(p_rows) with ordinality as e(val, ord)
    )
    select p.*, exists (select 1 from questions q where q.id = p.qid) as known_question
    from parsed p
    order by p.paper, p.ord
  loop
    if not item.known_question then
      if events then
        replies := replies || jsonb_build_object('k', item.event_key, 'status', 'unknown');
      end if;
      continue;
    end if;

    status := 'ok';
    event_at := server_at;
    event_day := d;
    if events then
      if item.event_ms < server_ms - 2592000000 or item.event_ms > server_ms + 300000 then
        status := 'clamped';
      else
        event_at := to_timestamp((item.event_ms / 1000)::double precision);
      end if;

      if event_at < reset_at_time then
        replies := replies || jsonb_build_object('k', item.event_key, 'status', 'rejected_reset');
        continue;
      end if;
      event_day := taipei_day(event_at);
    end if;

    event_second := answer_event_second(event_at);
    select s.state->item.qkey into old_entry
    from user_paper_state s
    where s.user_id = uid and s.paper = item.paper
    for update;

    previous_second := (old_entry->>7)::int;
    if events and previous_second = event_second then
      replies := replies || jsonb_build_object('k', item.event_key, 'status', 'duplicate');
      continue;
    end if;

    if events and event_second < previous_second then
      status := 'late';
      next_entry := case when item.ok then old_entry else
        jsonb_set(old_entry, '{2}', to_jsonb(coalesce((old_entry->>2)::int, 0) + 1))
      end;
    else
      next_entry := apply_answer(old_entry, item.ok, item.opt, event_day, item.secs, item.unsure, event_second);
    end if;

    if not events or next_entry is distinct from old_entry then
      insert into user_paper_state as s (user_id, paper, state)
      values (uid, item.paper, jsonb_build_object(item.qkey, next_entry))
      on conflict (user_id, paper) do update
        set state = s.state || excluded.state, updated_at = now();
    end if;

    if item.ok then nc := nc + 1; else nw := nw + 1; end if;
    first_d := least(first_d, event_day);
    last_d := greatest(last_d, event_day);
    day_delta := delta_days->event_day::text;
    delta_days := delta_days || jsonb_build_object(event_day::text, jsonb_build_array(
      coalesce((day_delta->>0)::int, 0) + case when item.ok then 1 else 0 end,
      coalesce((day_delta->>1)::int, 0) + case when item.ok then 0 else 1 end,
      coalesce((day_delta->>2)::int, 0) + item.secs,
      coalesce((day_delta->>3)::int, 0) + case when item.secs > 0 then 1 else 0 end
    ));

    if events then
      replies := replies || jsonb_build_object('k', item.event_key, 'status', status);
    end if;
  end loop;

  if nc + nw > 0 then
    insert into user_activity as a (user_id, first_day, last_day, active_days, total_correct, total_wrong, days)
    values (uid, first_d, last_d, (select count(*) from jsonb_object_keys(delta_days)), nc, nw, delta_days)
    on conflict (user_id) do update
      set active_days = a.active_days + case when events then (
            select count(*) from jsonb_object_keys(excluded.days) as day
            where not (a.days ? day)
          ) else case when d > a.last_day then 1 else 0 end end,
          first_day = least(a.first_day, excluded.first_day),
          last_day = greatest(a.last_day, excluded.last_day),
          total_correct = a.total_correct + excluded.total_correct,
          total_wrong = a.total_wrong + excluded.total_wrong,
          days = (
            select coalesce(jsonb_object_agg(coalesce(prev.day, delta.day),
              case when delta.day is null then prev.counts else jsonb_build_array(
                coalesce((prev.counts->>0)::int, 0) + (delta.counts->>0)::int,
                coalesce((prev.counts->>1)::int, 0) + (delta.counts->>1)::int,
                coalesce((prev.counts->>2)::int, 0) + (delta.counts->>2)::int,
                coalesce((prev.counts->>3)::int, 0) + (delta.counts->>3)::int
              ) end), '{}'::jsonb)
            from jsonb_each(a.days) as prev(day, counts)
            full join jsonb_each(excluded.days) as delta(day, counts) using (day)
            where coalesce(prev.day, delta.day)::int > greatest(a.last_day, excluded.last_day) - 400
          ),
          updated_at = now();
  end if;

  return case when events then replies else to_jsonb(nc + nw) end;
end;
$$;

revoke all on function apply_answer_batch(uuid, int, jsonb, boolean) from public, anon, authenticated;

create or replace function apply_answers_for(uid uuid, d int, p_rows jsonb)
returns int
language sql
security definer
set search_path = public
as $$
  select apply_answer_batch(uid, d, p_rows, false)::int
$$;

create or replace function record_answer_events(rows jsonb)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select apply_answer_batch(auth.uid(), taipei_day(now()), rows, true)
$$;

revoke all on function record_answer_events(jsonb) from public, anon;
grant execute on function record_answer_events(jsonb) to authenticated;

create or replace function delete_my_data()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_logged_in' using errcode = '42501';
  end if;

  -- 與作答交易共用使用者鎖，避免刪完資料後仍有先前已通過重置判斷的寫入。
  perform pg_advisory_xact_lock(hashtextextended('answer_state:' || uid::text, 0));
  insert into user_data_resets (user_id, reset_at)
  values (uid, now())
  on conflict (user_id) do update set reset_at = excluded.reset_at;

  -- 刪除順序與 apply_answers_for() 鎖表順序一致（先 user_paper_state 再 user_activity），
  -- 並保留 error_reports（錯誤回報屬給站長的訊息，依 0011 不在刪除範圍內）。
  delete from user_paper_state where user_id = uid;
  delete from user_activity where user_id = uid;
  delete from user_favorites where user_id = uid;
  delete from user_knowledge_favorites where user_id = uid;
  delete from user_table_favorites where user_id = uid;
  delete from user_last_visit where user_id = uid;
  delete from user_plans where user_id = uid;

  return uid;
end;
$$;

revoke all on function delete_my_data() from public, anon;
grant execute on function delete_my_data() to authenticated;

create or replace function set_answer_marks(paper text, q text, marks int)
returns int
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  uid uuid := auth.uid();
  today int := taipei_day(now());
  v_paper text := set_answer_marks.paper;
  v_q text := set_answer_marks.q;
  v_marks int := set_answer_marks.marks;
  v_state jsonb;
  v_entry jsonb;
  v_correct boolean;
  v_day int;
  v_cnt int;
  v_old_marks int;
  v_stored_marks int;
  v_streak int;
  v_new_entry jsonb;
begin
  if uid is null then
    raise exception 'not_logged_in' using errcode = '42501';
  end if;

  -- 格式與位元旗標檢查：只允許 1|2|4|8|16|128 (=159)，且手滑(128)不可與錯因(2|4|8|16=30)並存
  if v_paper is null or v_q is null or v_marks is null
     or v_q !~ '^\d{1,3}$'
     or (v_paper || '_' || v_q) !~ '^\d{3}-\d(_makeup)?_[A-Z]{2}_\d{1,3}$'
     or v_marks < 0
     or (v_marks & 159) <> v_marks
     or ((v_marks & 128) <> 0 and (v_marks & 30) <> 0) then
    raise exception 'bad_marks' using errcode = '22023';
  end if;

  -- 先鎖 user_paper_state（與 apply_answers_for、delete_my_data 維持相同鎖表順序防死鎖）
  select s.state into v_state
  from user_paper_state s
  where s.user_id = uid and s.paper = v_paper
  for update;

  if not found then
    raise exception 'question_not_answered' using errcode = 'P0002';
  end if;

  v_entry := v_state -> v_q;
  if v_entry is null or jsonb_typeof(v_entry) <> 'array' then
    raise exception 'question_not_answered' using errcode = 'P0002';
  end if;

  -- 最後一次答對的題：只能改位元 1（不確定），不能寫錯因或手滑
  v_correct := coalesce((v_entry->>0)::int, 0) = 1;
  if v_correct and (v_marks & 1) <> v_marks then
    raise exception 'invalid_marks_for_correct' using errcode = '22023';
  end if;

  -- 「不會，看答案」（最後選項為空字串）沒有點選項，不可能手滑：拒絕手滑位元
  if coalesce(v_entry->>4, '') = '' and (v_marks & 128) <> 0 then
    raise exception 'bad_marks' using errcode = '22023';
  end if;

  -- 防灌：每人每日上限 2,000 次（台北日），鎖定 user_activity 該使用者列
  select a.mark_calls_day, a.mark_calls_count into v_day, v_cnt
  from user_activity a
  where a.user_id = uid
  for update;

  if found then
    if v_day = today and v_cnt >= 2000 then
      raise exception 'marks_rate_limited' using errcode = 'P0001';
    end if;
    update user_activity a
       set mark_calls_day = today,
           mark_calls_count = case when a.mark_calls_day = today then a.mark_calls_count + 1 else 1 end
     where a.user_id = uid;
  else
    insert into user_activity (
      user_id, first_day, last_day, active_days, total_correct, total_wrong, days,
      mark_calls_day, mark_calls_count
    )
    values (uid, today, today, 0, 0, 0, '{}'::jsonb, today, 1);
  end if;

  v_old_marks := coalesce((v_entry->>6)::int, 0);
  v_stored_marks := v_marks | (v_old_marks & 64);
  v_streak := coalesce((v_entry->>1)::int, 0);

  if (v_marks & 1) <> 0 and (v_old_marks & 1) = 0 and (v_old_marks & 64) <> 0 then
    v_streak := v_streak - 1;
    v_stored_marks := v_stored_marks & ~64;
  elsif (v_marks & 1) = 0 and (v_old_marks & 1) <> 0 and (v_old_marks & 64) = 0
        and v_correct and (v_entry->>3)::int = today then
    v_streak := v_streak + 1;
    v_stored_marks := v_stored_marks | 64;
  end if;
  v_new_entry := jsonb_build_array(
    coalesce((v_entry->>0)::int, 0),
    v_streak,
    coalesce((v_entry->>2)::int, 0),
    coalesce((v_entry->>3)::int, 0),
    coalesce(v_entry->>4, ''),
    coalesce((v_entry->>5)::int, 0),
    v_stored_marks,
    coalesce((v_entry->>7)::int, 0)
  );

  update user_paper_state s
     set state = s.state || jsonb_build_object(v_q, v_new_entry),
         updated_at = now()
   where s.user_id = uid and s.paper = v_paper;

  return v_marks;
end;
$$;

revoke all on function set_answer_marks(text, text, int) from public, anon;
grant execute on function set_answer_marks(text, text, int) to authenticated;

commit;
