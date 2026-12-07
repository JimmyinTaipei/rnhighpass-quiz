-- R1 發布前資料庫安全與併發硬化（report-R1-2026-12-07.md：A-3、A-4、A-9、C-3，
-- 以及 docs/external-review.md 第四節第 8 項）。
--
-- 變更內容（整支可重複安全執行）：
--   1. A-3：enforce_report_rate_limit() 開頭強制 new.created_at := now()，
--           並將 authenticated 對 error_reports 的 INSERT 收斂為欄位級授權
--           （保留 SELECT 與既有 UPDATE(status, admin_note, resolved_at)）。
--   2. A-9 + external-review #8：收回 anon 對所有 public sequence 的權限
--           （含 admin_edit_log_id_seq、error_reports_id_seq、sync_runs_id_seq 等）
--           與 default privileges；sync_runs 啟用 RLS 並對 anon/authenticated 收回權限；
--           admins 對 anon 收回全部權限（保留 authenticated 依 RLS 讀自己、service_role 備份）。
--   3. A-4：為 user_plans（title 長度、scope 物件型別與 pg_column_size）、
--           user_last_visit.slug、user_knowledge_favorites.target、
--           user_table_favorites.table_id 加上防撐爆 CHECK 約束。
--   4. C-3：apply_answers_for() 先驗證整批資料，再依 (paper, 原順序) 排序寫入
--           user_paper_state，消除雙分頁多卷亂序交卷死鎖，且語意與錯誤碼完全不變。

begin;

-- ========== 1. A-3：error_reports 限流防繞過與欄位級 INSERT ==========

create or replace function enforce_report_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- 一律以伺服器當下時間為準，防止呼叫端傳入過去的 created_at 繞過 24 小時限流
  new.created_at := now();

  if (
    select count(*) from error_reports
    where user_id = new.user_id and created_at > now() - interval '1 day'
  ) >= 20 then
    raise exception 'report_rate_limited' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke all on function enforce_report_rate_limit() from public, anon, authenticated;

-- 先收回整表 INSERT，再重授前端 submitReport() 實際寫入的 6 個欄位；
-- SELECT 與既有 UPDATE (status, admin_note, resolved_at) 及 sequence USAGE 均不受影響。
revoke insert on error_reports from authenticated;
grant insert (user_id, question_id, table_id, category, message, page_path)
  on error_reports to authenticated;

-- ========== 2. A-9 與 external-review.md 第四節第 8 項：收斂 anon 權限 ==========

-- 收回 anon 對所有 public sequence 的權限（含 0003 default privileges 遺留的 SELECT）
revoke all on sequence
  admin_edit_log_id_seq,
  error_reports_id_seq,
  content_edits_id_seq,
  sync_runs_id_seq,
  chapters_id_seq,
  topics_id_seq
from anon;

-- sync_runs 僅由 sync_all.py 以 postgres 直連寫入，前端與登入使用者皆不需要存取
revoke all on sequence sync_runs_id_seq from authenticated;
alter table sync_runs enable row level security;
revoke all on sync_runs from anon, authenticated;

-- admins 僅供已登入使用者（RLS 限本人）與備份 service_role 讀取，anon 完全用不到
revoke all on admins from anon;

-- 撤銷 0003 對 anon 的 sequence 預設 SELECT 授權，避免未來新建序列再次外露
alter default privileges in schema public revoke select on sequences from anon;

-- ========== 3. A-4：個人資料表欄位長度與 JSONB 大小 CHECK 約束 ==========

-- user_plans：現有 title 最大 6 字元（UI 上限 60）、scope 最大 164 bytes（全 162 章約 2 KB）
alter table user_plans drop constraint if exists user_plans_title_len_check;
alter table user_plans add constraint user_plans_title_len_check
  check (char_length(title) between 1 and 200);

alter table user_plans drop constraint if exists user_plans_scope_size_check;
alter table user_plans add constraint user_plans_scope_size_check
  check (jsonb_typeof(scope) = 'object' and pg_column_size(scope) <= 8192);

-- user_last_visit：現有 slug 最大 8 字元（靜態知識庫 404 篇最長 39 字元）
alter table user_last_visit drop constraint if exists user_last_visit_slug_len_check;
alter table user_last_visit add constraint user_last_visit_slug_len_check
  check (char_length(slug) between 1 and 200);

-- user_knowledge_favorites：確保 0014 的 target 長度約束一致存在（應用層最長 191 字元）
alter table user_knowledge_favorites drop constraint if exists user_knowledge_favorites_target_check;
alter table user_knowledge_favorites add constraint user_knowledge_favorites_target_check
  check (char_length(target) between 1 and 200);

-- user_table_favorites：保留 0015 既有的格式約束 user_table_favorites_table_id_check（上限 119 字元），
-- 另外補上明確長度約束作為防撐爆底線（靜態表最長 77 字元）
alter table user_table_favorites drop constraint if exists user_table_favorites_table_id_len_check;
alter table user_table_favorites add constraint user_table_favorites_table_id_len_check
  check (char_length(table_id) between 1 and 200);

-- ========== 4. C-3：apply_answers_for 依 paper 排序寫入防死鎖 ==========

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
  item record;
  nc int := 0;
  nw int := 0;
begin
  if uid is null then
    raise exception 'not_logged_in' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 500 then
    raise exception 'bad_rows' using errcode = '22023';
  end if;

  -- 先按原陣列順序驗證每一列格式，在取得任何列鎖前拒絕壞資料（維持既有錯誤碼與訊息）
  for r in select value from jsonb_array_elements(p_rows) loop
    qid := r->>'q';
    opt := r->>'o';
    ok := (r->>'c')::boolean;
    if qid is null or qid !~ '^\d{3}-\d(_makeup)?_[A-Z]{2}_\d{1,3}$' or ok is null
       or opt is null or length(opt) > 4 then
      raise exception 'bad_row %', r using errcode = '22023';
    end if;
  end loop;

  -- 依 (paper, ord) 排序再寫入 user_paper_state：
  --   1. 所有併發交易對 user_paper_state 皆以相同 paper 順序取列鎖，避免雙分頁亂序交卷死鎖
  --   2. 同卷（與同題）保留原陣列先後順序 ord，狀態合併結果與原本完全一致
  for item in
    with parsed as (
      select
        e.ord,
        e.val->>'q' as qid,
        regexp_replace(e.val->>'q', '_\d{1,3}$', '') as paper,
        substring(e.val->>'q' from '_(\d{1,3})$') as qkey,
        e.val->>'o' as opt,
        (e.val->>'c')::boolean as ok
      from jsonb_array_elements(p_rows) with ordinality as e(val, ord)
    )
    select p.paper, p.qkey, p.opt, p.ok
    from parsed p
    where exists (select 1 from questions q where q.id = p.qid)
    order by p.paper, p.ord
  loop
    insert into user_paper_state as s (user_id, paper, state)
    values (uid, item.paper, jsonb_build_object(item.qkey, apply_answer(null, item.ok, item.opt, d)))
    on conflict (user_id, paper) do update
      set state = s.state || jsonb_build_object(item.qkey, apply_answer(s.state->item.qkey, item.ok, item.opt, d)),
          updated_at = now();

    if item.ok then nc := nc + 1; else nw := nw + 1; end if;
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

revoke all on function apply_answers_for(uuid, int, jsonb) from public, anon, authenticated;

commit;
