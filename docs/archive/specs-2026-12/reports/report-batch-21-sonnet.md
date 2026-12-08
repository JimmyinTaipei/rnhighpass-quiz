# 批次 21（Sonnet 線）總回報：21c＋21d

- 規格：[batch-21.md](../batch-21.md)｜worktree：`../rnhighpass-quiz-h`（port 3400）｜2026-12-08
- 分支：`b21c-pages`（b56adc2，從 main 9a9ac52）→ `b21d-report`（e763a83，從 b21c）
- 不合併、不部署、沒碰 Supabase（21d 的 migration 只寫檔，沒套用、SQL 測試沒跑）
- 各包細節：[report-21c.md](report-21c.md)、[report-21d.md](report-21d.md)；截圖在 `screens-21/`（電腦版淺色 1440 寬）

## 21c：章節頁、疾病頁、歷年考題、結果頁、作答設定

| 項目 | 結果 |
|---|---|
| 章節頁：標題下「科目・生理解剖」 | 做了；全名取自 `SUBJECT_DISPLAY_NAMES`，內容區寬度 < 56rem 時縮寫「生解」 |
| 國考趨勢長條標數字、滑過提示 | 做了；提示寫「114 年　3 題」（資料只有逐年，沒有逐梯次） |
| 「讀這 4 段」 | 做了 |
| 本章相關比較表加邊框 | 做了 |
| 回到頂端捲過一屏就出現 | 做了；原因是它原本往下捲就收起，改成不收 |
| 疾病頁：刪「科目瀏覽」 | 做了 |
| 疾病頁：相關知識頁直接列名（超過 3 篇「等 N 篇」） | 做了 |
| 疾病頁：右上「前往刷題」 | 做了；新路由 `/diseases/[tag]/quiz`，沿用 `ChapterQuizRunner` 與範圍篩選；登入後畫面沒截到 |
| `/exams` 圖例改色塊 | 做了；共用元件 `PaperGrid`，`/plan` 的圖例也跟著變 |
| 結束頁：← 返回 | 做了 |
| 結束頁：回到答案表、浮動「答案表」 | 做了 |
| 結束頁：答錯題預設收合、全部展開／收合、方格點題自動展開 | 做了，不分頁 |
| 作答設定：答案顯示可切換＋確認視窗 | 做了；只改這一輪的前端狀態，細節見 report-21c 第三節 |

## 21d：撤回回報

| 項目 | 結果 |
|---|---|
| 待處理回報右邊「撤回」紅色文字鈕、確認視窗 | 做了；取消在左（預設焦點）、撤回（danger）在右 |
| migration 0024 | 寫了不套用：狀態 `withdrawn`、`withdraw_report()` RPC（security definer、固定 search_path）、不給使用者 delete 權限、撤回不計限流 |
| RPC 不存在時隱藏撤回鈕 | 做了；有待處理回報時才探測一次，Worker 內快取 |
| 回報管理頁顯示「已撤回」並預設篩掉 | 做了 |
| usage-audit 紀錄、3,000 人用量估計 | 做了（`withdraw_report` 登記為個人資料 RPC；用量見 report-21d 第五節） |

## 按鈕位置（照 21a 規則）

- 我的頁面裡兩顆以上並排的按鈕，主要動作都在右、次要在左：作答設定切換確認（取消｜確定切換）、撤回確認（取消｜撤回，紅色）、疾病刷題「這個範圍沒有題目」（回到疾病頁｜看全部）、結束頁底部（重測一次｜回到本章）
- 疾病頁「前往刷題」放標題同一行右上角，和科目頁、章節頁的「刷題在右上」一致
- 結束頁「← 返回」放左上角
- 沒有動章節頁左側目錄頂端與「考點總覽／題目瀏覽」那一列（Neon 的）

## 驗收

| 指令 | 結果 |
|---|---|
| `pnpm lint` | 0 error，1 個舊 warning（`scripts/table-merge.mjs`） |
| `npx tsc --noEmit` | 過（先 `next typegen`） |
| `node scripts/check-ui.mjs` | 過；預設字級 89／90（比基準少 1），**沒更新 `ui-baseline.json`**，避免與 Neon 線衝突，合併後再 `--update` |
| `node scripts/supabase-usage-audit.mjs --strict` | 通過 |
| `scripts/test-*.ts`（14 支）、`scripts/lib/*.test.mjs`（5 支） | 全過 |

## 沒做到、沒驗證的事

1. **手機 390 寬橫向捲動沒查**：截圖工具兩次被自動權限檢查擋下，我沒有繞過。電腦版都正常，請合併前手動滑過章節頁、疾病頁、/exams、結果頁、/report
2. **本機登入不了的畫面只用程式碼確認，沒截圖**：疾病刷題登入後的作答畫面、`/report` 真實的撤回流程、回報管理頁的「已撤回」
3. **0024 與 test_0024 都沒有對資料庫執行**；套用後請先跑 `test_0024_withdraw_report.sql`，預期 `ALL 6 TESTS PASSED`
4. 沒有留「改前」截圖：這批是多處小改，改前看 main 即可

## 合併時要注意

- `src/components/reading/DiseaseSidebar.tsx`：我只刪了「科目瀏覽」連結；Neon 的 21b 會改同一個檔案的搜尋框，可能要手動合
- `src/components/plan/PaperGrid.tsx`：我改了圖例（21c 規格指定）；Neon 21a 若也動這個檔案的按鈕，請留意
- `src/components/quiz/ChapterQuizRunner.tsx`：`recordedChoice` 簽章改成 `(answer, questionId)`；若 Neon 也改這個檔案（例如 21a 的按鈕位置），要用新簽章
- `scripts/test-report-validation.ts`、`ui-baseline.json`：只有我這條線會動前者；後者合併後更新一次

## 需要 Opus 或使用者決定

1. **0024 的總量保險**：我加了「24 小時含已撤回最多 60 筆」，防止「送 20 筆、全撤回、再送」無限循環（規格沒有）。建議留；要拿掉只要刪 0024 第 3 節第二個 `if` 區塊
2. 其餘沒有必須決定的事
