-- S1 P2：後台改題／改比較表改寫「待套用修改」表（docs/specs/s1-static-content.md 第五節 P2）
--
-- 背景：
--   P1 起題目與比較表改讀靜態檔（public/content-data/），P3 將瘦身 questions 與 tables_。
--   管理者在 dev mode 改題或改比較表時，不再直接 UPDATE questions / tables_，
--   改寫入 content_edits 暫存未套用的欄位修改：
--     - 管理者開著 dev mode 瀏覽時，資料層讀靜態檔後疊加 applied_at is null 的修改
--     - pull_web_edits.py 讀 content_edits 寫回分章題本／表格 JSON，驗證一致後填 applied_at
--     - 同一 target（kind + target_id）最多留一筆未套用修改，重複編輯直接合併 fields
--
-- 權限：
--   - admin（admins 表內）：可 select、insert、update、delete
--   - 一般登入使用者（非 admin）：RLS 擋下全部讀寫
--   - anon：完全無權限（revoke all）

begin;

create table if not exists content_edits (
  id bigserial primary key,
  kind text not null check (kind in ('question', 'table')),
  target_id text not null,
  fields jsonb not null check (jsonb_typeof(fields) = 'object'),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  applied_at timestamptz
);

create index if not exists idx_content_edits_pending_target
  on content_edits (target_id)
  where applied_at is null;

-- 同一 (kind, target_id) 最多只能有一筆尚未套用的修改，防止併發編輯產生重複列
create unique index if not exists idx_content_edits_one_pending_per_target
  on content_edits (kind, target_id)
  where applied_at is null;

alter table content_edits enable row level security;

drop policy if exists "admin can read content edits" on content_edits;
create policy "admin can read content edits" on content_edits
  for select to authenticated
  using (exists (select 1 from admins where user_id = auth.uid()));

drop policy if exists "admin can insert content edits" on content_edits;
create policy "admin can insert content edits" on content_edits
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (select 1 from admins where user_id = auth.uid())
  );

drop policy if exists "admin can update content edits" on content_edits;
create policy "admin can update content edits" on content_edits
  for update to authenticated
  using (exists (select 1 from admins where user_id = auth.uid()))
  with check (
    auth.uid() = user_id
    and exists (select 1 from admins where user_id = auth.uid())
  );

drop policy if exists "admin can delete content edits" on content_edits;
create policy "admin can delete content edits" on content_edits
  for delete to authenticated
  using (exists (select 1 from admins where user_id = auth.uid()));

-- 0003 的 default privileges 會自動給 anon/authenticated select；
-- anon 完全用不到這張表，收回全部權限。
revoke all on content_edits from anon;
revoke all on sequence content_edits_id_seq from anon;
grant select, insert, update, delete on content_edits to authenticated;
grant usage on sequence content_edits_id_seq to authenticated;

commit;
