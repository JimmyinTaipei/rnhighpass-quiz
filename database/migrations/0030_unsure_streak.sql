-- P5 A05 草稿，待 A 審查。前置 0028，僅替換下列兩個既有函式，沿用原權限。
-- 第 7 格的內部位元 64 表示本次已加分，256 表示本次不確定即使當日取消也不能加分。
-- 256 只隨不確定存在，取消或重新作答時清除或重算。128 仍為手滑。
-- 舊資料若已標不確定且無 256，無法追溯是否重做，維持 0028 的當日取消規則。

begin;

-- 缺少 0028 的既有函式就中止，避免以預設執行權限新建函式。
do $$
begin
  perform 'public.apply_answer(jsonb,boolean,text,int,int,boolean,int)'::regprocedure;
  perform 'public.set_answer_marks(text,text,int)'::regprocedure;
end;
$$;

create or replace function public.apply_answer(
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
  elsif marks = 1 and d <= last_day then
    -- 送出前已標不確定，若沒標也不符合加分條件。包括同日先錯後對。
    marks := marks | 256;
  end if;

  return jsonb_build_array(
    case when correct then 1 else 0 end, streak, wrong, greatest(d, last_day), opt,
    least(greatest(coalesce(secs, 0), 0), 300), marks, event_second
  );
end;
$$;

create or replace function public.set_answer_marks(paper text, q text, marks int)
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

  if (v_marks & 1) <> 0 then
    if (v_old_marks & 1) <> 0 then
      -- 重送相同狀態時保留原有資格，不從當下的 64 重新推算。
      v_stored_marks := v_stored_marks | (v_old_marks & 256);
    elsif (v_old_marks & 64) <> 0 then
      v_streak := v_streak - 1;
      v_stored_marks := v_stored_marks & ~64;
    elsif v_correct then
      -- 本次答對沒加分，打開不確定也沒扣分，取消時不能補分。
      v_stored_marks := v_stored_marks | 256;
    end if;
  elsif (v_old_marks & 1) <> 0 and (v_old_marks & (64 | 256)) = 0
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

commit;
