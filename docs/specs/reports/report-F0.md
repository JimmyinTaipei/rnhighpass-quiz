# F0 兩庫凍結核對（2026-12-20，Opus A）

規格：[chapter-reading-foundation](../chapter-reading-foundation.md) 第一節、第六節 F0；審查：[Neon 審查](review-chapter-reading-foundation-neon.md) 總結第 1 點（b）

結論：**正式與預覽共用的兩個資料庫都已在預期版本，章節閱讀首版新增 migration 0 支，12/23 前不需要套用任何結構改動**

| 資料庫 | 核對方式 | 結果 |
|---|---|---|
| Supabase（`rnhighpass-quiz`） | 查 `pg_proc`：`record_answer_events(rows jsonb)` 存在 | ✅ 0028 已套 |
| Supabase | `apply_answer`（7 參數版）與 `set_answer_marks` 函式內容含 0030 才加的 256 位元 | ✅ 0030 已套（另兩個 `apply_answer` 舊多載不含，屬正常） |
| D1 `rnhighpass-notes` | `wrangler d1 migrations list rnhighpass-notes --remote`：No migrations to apply | ✅ 0001～0008 全部已套（含 0003 `highlights`） |

只讀查詢，沒有寫入任何資料
