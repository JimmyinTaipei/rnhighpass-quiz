-- D1 作答紀錄瘦身(docs/archive/specs-2026-12/d1-plan.md)
--
-- user_answers(每作答一次一列)改成：
--   user_paper_state：每人每卷一列，state 記這一卷每一題的最新狀態
--   user_activity   ：每人一列，累計數字＋最近 400 天的每日作答數
-- 每人資料有上限，不隨重做次數成長。
--
-- state 的鍵是題號最後一段(原樣，例如 "004")，值是
--   [最近一次對錯 0/1, 最後一次答錯後連續答對的天數, 累計答錯, 最後作答日, 最後選項]
-- 「日」一律是台北時間的日序號(1970-01-01 起第幾天)。
--
-- 寫入只能透過 record_answers()：security definer，身分固定用 auth.uid()，
-- 不收任何 user_id 參數。合併在 insert ... on conflict do update 裡做，
-- 兩個分頁同時交卷會依序合併，不會互相覆蓋。
--
-- user_answers 這裡不刪：重播進新表後保留一週當備份(不再寫入)，之後另開 migration 刪除。

begin;

-- ===== 表 =====

create table if not exists user_paper_state (
  user_id uuid not null references auth.users(id) on delete cascade,
  paper text not null,
  state jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (user_id, paper)
);

create table if not exists user_activity (
  user_id uuid primary key references auth.users(id) on delete cascade,
  first_day int not null,
  last_day int not null,
  active_days int not null default 0,
  total_correct int not null default 0,
  total_wrong int not null default 0,
  days jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

alter table user_paper_state enable row level security;
alter table user_activity enable row level security;

drop policy if exists "user can read own state" on user_paper_state;
create policy "user can read own state" on user_paper_state
  for select using (auth.uid() = user_id);
drop policy if exists "user can delete own state" on user_paper_state;
create policy "user can delete own state" on user_paper_state
  for delete using (auth.uid() = user_id);

drop policy if exists "user can read own activity" on user_activity;
create policy "user can read own activity" on user_activity
  for select using (auth.uid() = user_id);
drop policy if exists "user can delete own activity" on user_activity;
create policy "user can delete own activity" on user_activity
  for delete using (auth.uid() = user_id);

-- 沒有 insert / update 權限：寫入只走 record_answers()
revoke all on user_paper_state, user_activity from anon, authenticated;
grant select, delete on user_paper_state, user_activity to authenticated;

-- ===== 合併規則 =====

-- 台北時間的日序號
create or replace function taipei_day(ts timestamptz default now())
returns int
language sql
stable
as $$
  select ((ts at time zone 'Asia/Taipei')::date - date '1970-01-01')::int
$$;

-- 一題的舊狀態 + 這次作答 → 新狀態。
-- 連對天數：同一天再作答，答錯歸 0、答對不變；新的一天，答對 +1、答錯歸 0
-- (等同 src/lib/spaced-review.ts 原本「一天算一次、當天答錯過就算錯」)
create or replace function apply_answer(old jsonb, correct boolean, opt text, d int)
returns jsonb
language plpgsql
immutable
as $$
declare
  streak int;
  wrong int;
  last_day int;
begin
  if old is null or jsonb_typeof(old) <> 'array' then
    return jsonb_build_array(case when correct then 1 else 0 end, case when correct then 1 else 0 end,
                             case when correct then 0 else 1 end, d, opt);
  end if;
  streak := coalesce((old->>1)::int, 0);
  wrong := coalesce((old->>2)::int, 0);
  last_day := coalesce((old->>3)::int, 0);
  if not correct then
    streak := 0;
    wrong := wrong + 1;
  elsif d > last_day then
    streak := streak + 1;
  end if;
  return jsonb_build_array(case when correct then 1 else 0 end, streak, wrong, greatest(d, last_day), opt);
end;
$$;

-- 內部用：把一批作答套進指定使用者的狀態。不開放給前端(見最下面的 revoke)。
-- rows：[{"q":"113-1_BM_004","o":"C","c":true}, ...]，依陣列順序套用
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
  v_paper text;
  qkey text;
  nc int := 0;
  nw int := 0;
begin
  if uid is null then
    raise exception 'not_logged_in' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 500 then
    raise exception 'bad_rows' using errcode = '22023';
  end if;

  for r in select value from jsonb_array_elements(p_rows) loop
    qid := r->>'q';
    opt := r->>'o';
    ok := (r->>'c')::boolean;
    if qid is null or qid !~ '^\d{3}-\d(_makeup)?_[A-Z]{2}_\d{1,3}$' or ok is null
       or opt is null or length(opt) > 4 then
      raise exception 'bad_row %', r using errcode = '22023';
    end if;
    if not exists (select 1 from questions where id = qid) then
      continue; -- 題目已不存在(例如被下架)：略過，不讓整批失敗
    end if;
    v_paper := regexp_replace(qid, '_\d{1,3}$', '');
    qkey := substring(qid from '_(\d{1,3})$');

    insert into user_paper_state as s (user_id, paper, state)
    values (uid, v_paper, jsonb_build_object(qkey, apply_answer(null, ok, opt, d)))
    on conflict (user_id, paper) do update
      set state = s.state || jsonb_build_object(qkey, apply_answer(s.state->qkey, ok, opt, d)),
          updated_at = now();

    if ok then nc := nc + 1; else nw := nw + 1; end if;
  end loop;

  if nc + nw = 0 then
    return 0;
  end if;

  insert into user_activity as a (user_id, first_day, last_day, active_days, total_correct, total_wrong, days)
  values (uid, d, d, 1, nc, nw, jsonb_build_object(d::text, jsonb_build_array(nc, nw)))
  on conflict (user_id) do update
    set active_days = a.active_days + case when d > a.last_day then 1 else 0 end,
        first_day = least(a.first_day, d),
        last_day = greatest(a.last_day, d),
        total_correct = a.total_correct + nc,
        total_wrong = a.total_wrong + nw,
        -- 加上今天，並只留最近 400 天
        days = (
          select coalesce(jsonb_object_agg(k, v), '{}'::jsonb)
          from jsonb_each(
            a.days || jsonb_build_object(d::text, jsonb_build_array(
              coalesce((a.days->d::text->>0)::int, 0) + nc,
              coalesce((a.days->d::text->>1)::int, 0) + nw))
          ) as e(k, v)
          where k::int > d - 400
        ),
        updated_at = now();

  return nc + nw;
end;
$$;

-- 前端唯一的寫入入口：身分與日期都由資料庫決定
create or replace function record_answers(rows jsonb)
returns int
language sql
security definer
set search_path = public
as $$
  select apply_answers_for(auth.uid(), taipei_day(now()), rows)
$$;

revoke all on function apply_answer(jsonb, boolean, text, int) from public, anon, authenticated;
revoke all on function apply_answers_for(uuid, int, jsonb) from public, anon, authenticated;
revoke all on function record_answers(jsonb) from public, anon;
grant execute on function record_answers(jsonb) to authenticated;

-- ===== 把既有 user_answers 依時間順序重播進新表 =====
do $$
declare
  a record;
begin
  if exists (select 1 from user_paper_state) or exists (select 1 from user_activity) then
    raise notice 'answer state already populated, skip replay';
    return;
  end if;
  for a in select * from user_answers order by answered_at, id loop
    perform apply_answers_for(
      a.user_id,
      taipei_day(a.answered_at),
      jsonb_build_array(jsonb_build_object('q', a.question_id, 'o', a.selected_option, 'c', a.is_correct))
    );
  end loop;
end $$;

-- ===== 站長統計改讀新表(取代 0012 的同名函式，權限檢查與只回彙總數字的原則不變) =====

create or replace function admin_site_totals()
returns table (
  registered_users int,
  users_with_answers int,
  total_answers int,
  active_users_7d int,
  active_users_30d int,
  answers_7d int
)
language plpgsql
security definer
set search_path = public
as $$
declare
  today int := taipei_day(now());
begin
  perform assert_admin();
  return query
  select
    (select count(*)::int from auth.users),
    (select count(*)::int from user_activity),
    (select coalesce(sum(ua.total_correct + ua.total_wrong), 0)::int from user_activity ua),
    (select count(*)::int from user_activity ua where ua.last_day > today - 7),
    (select count(*)::int from user_activity ua where ua.last_day > today - 30),
    (select coalesce(sum((e.v->>0)::int + (e.v->>1)::int), 0)::int
       from user_activity ua, jsonb_each(ua.days) as e(k, v)
      where ua.last_day > today - 7 and e.k::int > today - 7);
end;
$$;

-- new_users = 當天第一次作答的人數
create or replace function admin_usage_daily(days int default 30)
returns table (day date, active_users int, answers int, new_users int)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  n int := least(greatest(days, 1), 365);
  today int := taipei_day(now());
begin
  perform assert_admin();
  return query
  with d as (
    select g as dn from generate_series(today - n + 1, today) as g
  ),
  e as (
    select ua.user_id, j.k::int as dn, (j.v->>0)::int + (j.v->>1)::int as cnt
    from user_activity ua, jsonb_each(ua.days) as j(k, v)
    where ua.last_day > today - n and j.k::int > today - n
  )
  select
    date '1970-01-01' + d.dn,
    (select count(*)::int from e where e.dn = d.dn),
    (select coalesce(sum(e.cnt), 0)::int from e where e.dn = d.dn),
    (select count(*)::int from user_activity ua where ua.first_day = d.dn)
  from d
  order by d.dn;
end;
$$;

-- 內容熱度：期間內做過(最後作答日在期間內)的題數、人數、以最近一次作答算的正確率
-- 原本的 answers 是作答次數，現在是題數(同一人同一題只算一次)
create or replace function admin_content_heat(days int default 30)
returns table (chapter_id bigint, answers int, users int, accuracy int)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  since int := case when days is null then null
                    else taipei_day(now()) - least(greatest(days, 1), 3650) end;
begin
  perform assert_admin();
  return query
  with x as (
    select s.user_id, s.paper || '_' || e.k as qid, (e.v->>0)::int as ok
    from user_paper_state s, jsonb_each(s.state) as e(k, v)
    where since is null or (e.v->>3)::int > since
  )
  select
    t.chapter_id,
    count(*)::int,
    count(distinct x.user_id)::int,
    round(100.0 * avg(x.ok))::int
  from x
  join questions q on q.id = x.qid
  join topics t on t.id = q.topic_id
  group by t.chapter_id
  order by 2 desc;
end;
$$;

-- 使用者分佈(匿名)：只有流水號(依第一次作答日排)，不回傳任何身分資訊
create or replace function admin_user_summary()
returns table (
  user_no int,
  answers int,
  accuracy int,
  active_days int,
  top_subject text,
  first_active date,
  last_active date
)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  perform assert_admin();
  return query
  with subj as (
    select distinct on (s.user_id) s.user_id, sb.name as top_subject
    from user_paper_state s
    cross join lateral jsonb_object_keys(s.state) as k
    join questions q on q.id = s.paper || '_' || k
    join chapters c on c.id = q.primary_chapter_id
    join subjects sb on sb.id = c.subject_id
    group by s.user_id, sb.name
    order by s.user_id, count(*) desc
  )
  select
    (row_number() over (order by ua.first_day, ua.updated_at))::int,
    (ua.total_correct + ua.total_wrong)::int,
    case when ua.total_correct + ua.total_wrong = 0 then 0
         else round(100.0 * ua.total_correct / (ua.total_correct + ua.total_wrong))::int end,
    ua.active_days,
    sj.top_subject,
    date '1970-01-01' + ua.first_day,
    date '1970-01-01' + ua.last_day
  from user_activity ua
  left join subj sj on sj.user_id = ua.user_id
  order by 2 desc;
end;
$$;

-- 全站錯最多的題目：以每人最近一次作答計算，至少 min_users 人作答才列入
create or replace function admin_hardest_questions(min_users int default 5, lim int default 30)
returns table (question_id text, users int, wrong_users int, wrong_rate int)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  perform assert_admin();
  return query
  with x as (
    select s.paper || '_' || e.k as qid, (e.v->>0)::int as ok
    from user_paper_state s, jsonb_each(s.state) as e(k, v)
  )
  select
    x.qid,
    count(*)::int,
    count(*) filter (where x.ok = 0)::int,
    round(100.0 * count(*) filter (where x.ok = 0) / count(*))::int
  from x
  group by x.qid
  having count(*) >= greatest(min_users, 1)
  order by 4 desc, 2 desc
  limit least(greatest(lim, 1), 100);
end;
$$;

commit;
