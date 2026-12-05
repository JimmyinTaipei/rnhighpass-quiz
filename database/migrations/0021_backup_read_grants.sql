-- S1 P4 每日備份：讓備份 Worker（Supabase secret key → service_role）讀得到個人資料與管理表
--
-- 這個專案沒有自動套用預設 grant（見 0003），之前的個人資料表只 grant 給 authenticated，
-- 所以 service_role 讀 user_paper_state 會 42501（2026-12-05 實測）。
-- 只給 SELECT，不改表結構；收回：revoke select on ... from service_role
--
-- 編號用 0021：0017–0020 保留給 Supabase 窗口；這支只加讀取權限，可以先套

begin;

grant usage on schema public to service_role;

grant select on
  user_paper_state,
  user_activity,
  user_favorites,
  user_knowledge_favorites,
  user_table_favorites,
  error_reports,
  admins,
  admin_edit_log
to service_role;

-- 之後新建的表（user_plans 0018、content_edits 0019、user_last_visit）自動讓 service_role 能讀
alter default privileges in schema public grant select on tables to service_role;

commit;
