-- W1 錯題標記：錯在哪＋不確定＋作答秒數（docs/specs/w1-error-marking-plan.md）
--
-- 只寫檔、尚未套用到正式庫（PGlite 驗證完後，正式庫由 Opus 經使用者同意套用）。
--
-- 變更內容（整支可重複安全執行）：
--   1. user_paper_state.state 每題陣列由 5 格擴充為 7 格（舊資料長度 5 照常可讀寫）：
--      [最近一次對錯 0/1, 連對天數, 累計答錯, 最後作答日, 最後選項, 最後秒數, 標記]
--      - 最後選項：'A'–'D' 或 ''（空字串代表「不會，看答案」，必為答錯）
--      - 最後秒數：整數 0–300（超過 300 記 300；沒計時記 0）
--      - 標記 bitmask：
--          1 = 不確定
--          2 = 還沒讀到／待複習、4 = 背不熟／忘了、8 = 觀念不熟、16 = 題目看錯
--          32、64 保留（目前拒絕）
--          128 = 手滑點錯（與 2–16 互斥）
--      - 每次重新作答：錯因與手滑位元清掉，只保留這次的「不確定」；
--        「不確定＋答對」不加不減連對天數、累計答錯不變。
--   2. user_activity.days 每天陣列由 2 格擴充為 4 格（舊資料長度 2 照常可讀寫）：
--      [對, 錯, 秒數總和, 有計時題數]（秒數 > 0 才計入有計時題數）。
--   3. user_activity 新增 mark_calls_day、mark_calls_count（每人每日 2,000 次標記上限）。
--   4. record_answers / apply_answers_for：rows 支援選填 "s"（秒數）、"u"（不確定 boolean）；
--      維持 0022 的先驗證整批、再依 (paper, ord) 排序寫入防死鎖；舊前端不帶 s/u 照常運作。
--   5. 新增 RPC set_answer_marks(paper text, q text, marks int) returns int：
--      - security definer、固定 search_path、auth.uid()，只改本人已作答過的題
--      - 只改標記位元（舊 5 格自動補齊為 7 格、秒數補 0），不動對錯、連對天數、累計答錯
--      - 檢查合法位元（1|2|4|8|16|128 = 159）、拒絕手滑(128)與錯因(2–16)共存、
--        最後一次答對的題只允許改位元 1（不確定）、「不會，看答案」的題不可標手滑
--      - 每日 2,000 次上限（依 user_paper_state -> user_activity 鎖序防死鎖）
--      - 只授權 authenticated，不給 anon

begin;

-- ========== 1. user_activity 每日標記上限欄位 ==========

alter table user_activity
  add column if not exists mark_calls_day int not null default 0,
  add column if not exists mark_calls_count int not null default 0;

-- ========== 2. apply_answer 擴充為 7 格 ==========

create or replace function apply_answer(
  old jsonb,
  correct boolean,
  opt text,
  d int,
  secs int,
  unsure boolean
)
returns jsonb
language plpgsql
immutable
as $$
declare
  streak int;
  wrong int;
  last_day int;
  v_secs int := least(greatest(coalesce(secs, 0), 0), 300);
  v_unsure boolean := coalesce(unsure, false);
  v_marks int := case when coalesce(unsure, false) then 1 else 0 end;
begin
  if old is null or jsonb_typeof(old) <> 'array' then
    return jsonb_build_array(
      case when correct then 1 else 0 end,
      case when correct and not v_unsure then 1 else 0 end,
      case when correct then 0 else 1 end,
      d,
      opt,
      v_secs,
      v_marks
    );
  end if;

  streak := coalesce((old->>1)::int, 0);
  wrong := coalesce((old->>2)::int, 0);
  last_day := coalesce((old->>3)::int, 0);

  if not correct then
    streak := 0;
    wrong := wrong + 1;
  elsif not v_unsure and d > last_day then
    -- 猜對（不確定＋答對）：不加不減連對天數，隔天答對且沒按不確定時回到原本進度
    streak := streak + 1;
  end if;

  return jsonb_build_array(
    case when correct then 1 else 0 end,
    streak,
    wrong,
    greatest(d, last_day),
    opt,
    v_secs,
    v_marks
  );
end;
$$;

-- 保留 4 參數版本相容既有呼叫端，委派給 6 參數版本
create or replace function apply_answer(old jsonb, correct boolean, opt text, d int)
returns jsonb
language sql
immutable
as $$
  select apply_answer(old, correct, opt, d, 0, false)
$$;

revoke all on function apply_answer(jsonb, boolean, text, int) from public, anon, authenticated;
revoke all on function apply_answer(jsonb, boolean, text, int, int, boolean) from public, anon, authenticated;

-- ========== 3. apply_answers_for：支援 s/u、空選項、days 4 格 ==========

create or replace function apply_answers_for(uid uuid, d int, p_rows jsonb)
returns int
language plpgsql
security definer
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
  nc int := 0;
  nw int := 0;
  ns int := 0;
  nt int := 0;
begin
  if uid is null then
    raise exception 'not_logged_in' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 500 then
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

  -- 依 (paper, ord) 排序再寫入 user_paper_state，防雙分頁死鎖且保留同題順序
  for item in
    with parsed as (
      select
        e.ord,
        e.val->>'q' as qid,
        regexp_replace(e.val->>'q', '_\d{1,3}$', '') as paper,
        substring(e.val->>'q' from '_(\d{1,3})$') as qkey,
        e.val->>'o' as opt,
        (e.val->>'c')::boolean as ok,
        case
          when e.val ? 's' and jsonb_typeof(e.val->'s') = 'number'
            then least(greatest(round((e.val->>'s')::numeric)::int, 0), 300)
          else 0
        end as secs,
        case
          when e.val ? 'u' and jsonb_typeof(e.val->'u') = 'boolean'
            then (e.val->>'u')::boolean
          else false
        end as unsure
      from jsonb_array_elements(p_rows) with ordinality as e(val, ord)
    )
    select p.paper, p.qkey, p.opt, p.ok, p.secs, p.unsure
    from parsed p
    where exists (select 1 from questions q where q.id = p.qid)
    order by p.paper, p.ord
  loop
    insert into user_paper_state as s (user_id, paper, state)
    values (
      uid,
      item.paper,
      jsonb_build_object(item.qkey, apply_answer(null, item.ok, item.opt, d, item.secs, item.unsure))
    )
    on conflict (user_id, paper) do update
      set state = s.state || jsonb_build_object(
            item.qkey,
            apply_answer(s.state->item.qkey, item.ok, item.opt, d, item.secs, item.unsure)
          ),
          updated_at = now();

    if item.ok then nc := nc + 1; else nw := nw + 1; end if;
    if item.secs > 0 then
      ns := ns + item.secs;
      nt := nt + 1;
    end if;
  end loop;

  if nc + nw = 0 then
    return 0;
  end if;

  insert into user_activity as a (user_id, first_day, last_day, active_days, total_correct, total_wrong, days)
  values (uid, d, d, 1, nc, nw, jsonb_build_object(d::text, jsonb_build_array(nc, nw, ns, nt)))
  on conflict (user_id) do update
    set active_days = a.active_days + case when d > a.last_day then 1 else 0 end,
        first_day = least(a.first_day, d),
        last_day = greatest(a.last_day, d),
        total_correct = a.total_correct + nc,
        total_wrong = a.total_wrong + nw,
        -- 加上今天（舊 2 格陣列自動補上秒數總和與有計時題數），並只留最近 400 天
        days = (
          select coalesce(jsonb_object_agg(k, v), '{}'::jsonb)
          from jsonb_each(
            a.days || jsonb_build_object(d::text, jsonb_build_array(
              coalesce((a.days->d::text->>0)::int, 0) + nc,
              coalesce((a.days->d::text->>1)::int, 0) + nw,
              coalesce((a.days->d::text->>2)::int, 0) + ns,
              coalesce((a.days->d::text->>3)::int, 0) + nt
            ))
          ) as e(k, v)
          where k::int > d - 400
        ),
        updated_at = now();

  return nc + nw;
end;
$$;

revoke all on function apply_answers_for(uuid, int, jsonb) from public, anon, authenticated;

-- ========== 4. set_answer_marks(paper, q, marks) ==========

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

  -- 只改標記位元，不動對錯、連對天數、累計答錯、最後作答日、最後選項、最後秒數
  v_new_entry := jsonb_build_array(
    coalesce((v_entry->>0)::int, 0),
    coalesce((v_entry->>1)::int, 0),
    coalesce((v_entry->>2)::int, 0),
    coalesce((v_entry->>3)::int, 0),
    coalesce(v_entry->>4, ''),
    coalesce((v_entry->>5)::int, 0),
    v_marks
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
