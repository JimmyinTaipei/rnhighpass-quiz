-- 刪除 D1 之前的舊作答表 user_answers（docs/launch-plan.md 第三節）
--
-- 背景：
--   0016 起作答改寫 user_paper_state／user_activity，user_answers 重播進新表後只當備份、不再寫入。
--   0016 已把 5 支站長統計函式（admin_site_totals、admin_usage_daily、admin_content_heat、
--   admin_user_summary、admin_hardest_questions）改讀新表。
--   2026-12-05 查正式庫：沒有任何函式（prosrc）、view 讀 user_answers，也沒有外鍵指向它，
--   所以這支只刪表，函式不用改寫，回傳格式不變。
--   表內 43 列、1 位使用者（使用者本人），12-05 使用者同意直接刪。
--
-- 網站程式：src/lib/actions.ts 的 deleteMyData 已不再刪 user_answers（和這支一起部署）。
-- 退回：0002 的 create table＋0003 的 grant 可重建空表；舊資料要從套用前的 R2 備份或 Supabase 匯出取回
-- （每日備份不含 user_answers，套用前另外匯出一份 CSV）。

begin;

-- 保險：如果之後有人加了讀它的函式或 view，這裡會因相依而失敗，不用 cascade
drop table if exists user_answers;

commit;
