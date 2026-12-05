-- S1 P3：縮小 Supabase 內容表，只保留統計、外鍵與 ID 關聯所需欄位
-- （docs/specs/s1-static-content.md 第五節 P3）
--
-- 上線前提（嚴格遵守順序）：
--   1. 先部署 P3 網站程式（已移除 supabase-source.ts 與 CONTENT_SOURCE，不再讀任何內容表／被刪欄）
--   2. 在維護窗口套用本檔（0020_slim_content.sql）
--   3. 執行瘦身後的 database/scripts/sync_all.py 與 ./database/scripts/export_all_static.sh
--   4. 確認無誤後重新部署網站
--
-- 保留的表與欄位（依 0001–0021 完整盤點）：
--   - subjects(id, name, order_index)              ：chapters / tables_ 外鍵、admin_user_summary 用 name
--   - exam_groups(id, name)                        ：questions.exam_group_id 外鍵
--   - chapters(id, subject_id, chapter_no, title, full_title, order_index)
--                                                  ：topics / questions 外鍵、admin_user_summary、sync_all upsert
--   - topics(id, chapter_id, parent_topic_id, level, heading_text, is_empty, order_index, natural_key)
--                                                  ：questions.topic_id 外鍵、admin_content_heat、chapter_question_counts、sync_all upsert
--   - questions(id, exam_group_id, primary_chapter_id, topic_id)
--                                                  ：record_answers / apply_answers_for、admin_content_heat、
--                                                    admin_user_summary、chapter_question_counts、exam_papers、
--                                                    user_favorites / user_answers / error_reports 外鍵
--   - tables_(id, subject_id)                      ：error_reports.table_id 外鍵、subjects 外鍵
--
-- 刪除的 10 張內容表（網站已全面改讀 public/content-data/ 靜態檔）：
--   concept_questions, concepts, concept_nodes, card_bullets, knowledge_cards,
--   question_tags, question_chapters, question_tables, images, textbook_refs
--
-- View 處理：
--   - chapter_question_counts：照原樣保留（只依賴 topics 與 questions.id / topic_id）
--   - exam_papers            ：改寫為由 questions.id 與 exam_group_id 計算，與原本 135 筆結果完全相同，
--                              讓 questions 可安全移除 exam_sitting / is_makeup
--   - chapter_card_counts    ：依賴 knowledge_cards，隨表一併刪除（網站不再查詢，down migration 會重建）
--   - table_chapter_counts   ：依賴 question_tables，隨表一併刪除（網站不再查詢，down migration 會重建）
--
-- 退回方式：套用 0020_slim_content_down.sql 後執行 sync_all.py --full 即可完整還原所有表與欄位。

begin;

-- ========== 1. 處理相依 view（明確宣告，不使用無條件 CASCADE） ==========

-- exam_papers 改寫為從 questions.id（如 '114-3_FA_032'、'106-2_makeup_BM_001'）推導梯次與補考，
-- 讓 questions 可安全刪除 exam_sitting / is_makeup，且 view 結果與原本完全一致。
create or replace view exam_papers
with (security_invoker = true) as
select
  split_part(id, '_', 1) as exam_sitting,
  exam_group_id,
  (id like '%\_makeup\_%' escape '\') as is_makeup,
  count(*)::int as question_count
from questions
group by split_part(id, '_', 1), exam_group_id, (id like '%\_makeup\_%' escape '\');

grant select on exam_papers to anon, authenticated;

-- 這兩個 view 分別依賴待刪的 knowledge_cards 與 question_tables；
-- 網站已改讀 public/content-data/meta.json，不再查詢它們。
drop view if exists chapter_card_counts;
drop view if exists table_chapter_counts;

-- ========== 2. 刪除 10 張舊內容表（依外鍵相依順序由子到父） ==========

drop table if exists concept_questions;
drop table if exists concepts;
drop table if exists concept_nodes;
drop table if exists card_bullets;
drop table if exists knowledge_cards;
drop table if exists question_tags;
drop table if exists question_chapters;
drop table if exists question_tables;
drop table if exists images;
drop table if exists textbook_refs;

-- ========== 3. 瘦身 questions（只留 id、exam_group_id、primary_chapter_id、topic_id） ==========

-- P2 起改題改寫 content_edits，questions 不再開放 authenticated UPDATE
drop policy if exists "admin can update questions" on questions;
revoke update on questions from authenticated;

-- 刪除全文搜尋 trigram 索引（0006）
drop index if exists idx_questions_stem_trgm;
drop index if exists idx_questions_key_point_trgm;

alter table questions
  drop column if exists source_text,
  drop column if exists exam_sitting,
  drop column if exists is_makeup,
  drop column if exists question_no,
  drop column if exists stem,
  drop column if exists option_a,
  drop column if exists option_b,
  drop column if exists option_c,
  drop column if exists option_d,
  drop column if exists answer,
  drop column if exists explanation_text,
  drop column if exists ref,
  drop column if exists key_point,
  drop column if exists correct_reason,
  drop column if exists wrong_options_reason,
  drop column if exists extra_notes,
  drop column if exists edited_fields,
  drop column if exists edited_at;

-- ========== 4. 瘦身 tables_（只留 id、subject_id） ==========

-- P2 起改比較表改寫 content_edits，tables_ 不再開放 authenticated UPDATE
drop policy if exists "admin can update tables" on tables_;
revoke update on tables_ from authenticated;

alter table tables_
  drop column if exists title,
  drop column if exists reason,
  drop column if exists scope,
  drop column if exists headers,
  drop column if exists rows,
  drop column if exists edited_fields,
  drop column if exists edited_at;

-- ========== 5. 重寫精簡後的表以立即釋放磁碟與 TOAST 空間 ==========
-- Postgres 的 DROP COLUMN 只會標記 attisdropped，不會自動縮減 heap 與 TOAST；
-- CLUSTER 可在交易內安全重寫資料表與索引，立即把 questions（約 40 MB）與 tables_（約 1.3 MB）縮至最小。
cluster questions using questions_pkey;
cluster tables_ using tables__pkey;

analyze questions;
analyze tables_;

commit;
