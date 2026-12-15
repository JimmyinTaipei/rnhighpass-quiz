# 4B 安全修正交接

2026-12-15，製作者 C（Codex Astra），分支 `astra-4b-fixes`，基準 `89a05af4`，修正 `79ba9914`。依[稽核報告](report-audit-B-security.md)處理 B01、B02、B03、B07、B08，待 A 審查

## 逐項結果

- B01　核對帳號後、呼叫刪除 RPC 前檢查 NOTES_DB。缺綁定、綁定無效或取不到 context 就中止。RPC 成功後再次取得綁定，四項結果都成功才回報完成。後段失敗說明已刪除的資料，保留原視窗供重試，不清本機。僅 development 容許無綁定
- B02　分開回傳金鑰與快取清理結果。登出成功後若任一項無法確認，在重新整理前用瀏覽器警告提示清除此網站資料。刪除紀錄後遇到相同情況，頁面只顯示雲端完成與本機警告。未記錄金鑰、內容或儲存值
- B03　目標頁及回報頁沿用伺服器已取得的 UID，彈出回報沿用 viewer。欄位建立時固定 UID，送出時比對既有 getUser 結果。缺值或不符即拒絕並提示切回原帳號。SQL 保持使用伺服器身分。國考只涵蓋新建，學校涵蓋新增與修改
- B07　確認框固定明列「若有儲存的知識頁螢光」，不查詢或讀取功能開關
- B08　保留請求與內容斷言，直接驗證 fetch 收到取消、快速模式逾時中止及下一次提問成功

## 程式與測試檔案

- `src/lib/notes/db.ts` 檢查綁定並確認四表清除結果
- `src/lib/actions.ts` 在 RPC 前預檢、區分兩階段失敗，並核對回報原帳號
- `src/components/ui/DeleteMyData.tsx` 明列螢光，區分雲端成功與本機清理警告
- `src/lib/ai/draft-cache.ts` 回報列舉和逐筆清除結果
- `src/lib/ai/key-store.ts` 獨立嘗試兩項清理，保留手動清除的布林介面
- `src/lib/logout-cleanup.ts` 將兩項結果傳回登出按鈕
- `src/components/ui/LogoutButton.tsx` 身分刷新前提示裝置殘留風險
- `src/lib/account-guard.ts` 共用原筆記核對邏輯及表單提示
- `src/lib/plan-actions.ts` 查表前核對學校目標及新建國考目標
- `src/app/(site)/plan/new/page.tsx` 傳入頁面已取得的 UID
- `src/components/plan/PlanNewView.tsx` 將 UID 交給兩個目標表單
- `src/components/plan/NationalPlanForm.tsx` 固定國考表單原帳號
- `src/components/plan/SchoolPlanForm.tsx` 固定學校表單原帳號
- `src/app/(site)/report/page.tsx` 傳入回報頁已取得的 UID
- `src/components/report/ReportButton.tsx` 彈出表單沿用 viewer 的 UID
- `src/components/report/ReportForm.tsx` 等待身分載入，固定填寫時的帳號
- `scripts/test-highlights-d1.mjs` 驗證缺綁定不執行 RPC、後段失敗與重試、開發模式和三種表單拒絕跨帳號
- `scripts/test-ai.ts` 驗證清理結果互不遮蔽與無法列舉的情境
- `scripts/test-kb-prompt.ts` 驗證實際請求取消和逾時後重問
- `docs/specs/checklist.md` 第三節第 5 項只加待審狀態

## 驗收

- `pnpm install --frozen-lockfile`、`pnpm exec next typegen`、`pnpm exec tsc --noEmit` 通過
- `pnpm lint` 0 錯誤，僅原有 `scripts/table-merge.mjs:34` 的 normalizeCell 未使用警告
- `node scripts/check-ui.mjs` 無新增，深色兩組宣告一致
- `node scripts/supabase-usage-audit.mjs --strict` 通過，共 64 處，內容 0、個人 42、管理 22，新增 0
- `node --test scripts/test-highlights-d1.mjs` 7/7。以記憶體 SQLite 執行本機 migration，替換 Auth、RPC 和 D1 綁定
- 以鎖檔內 esbuild 的 `--bundle --platform=node` 打包，再用 `node --test` 執行。原檔 `scripts/test-kb-prompt.ts` 9/9、`scripts/test-ai.ts` 20/20、`scripts/test-notes-access.ts` 11/11
- `node --experimental-strip-types scripts/test-名稱.ts` 分別執行 account-guard 6/6、report-validation 7/7、audit-2-quiz-safety 13/13
- 另以暫存測試程式呼叫 `scripts/test-notes-d1.ts` 的 testNotes，記憶體 SQLite 與本機題目、身分替身通過跨帳號隔離、配額、清除、無綁定及異常案例
- Chrome 本機掛載 LogoutButton，替換 Auth 並攔截 alert。金鑰移除失敗、快取移除失敗皆登出、警告並刷新，正常清理則無警告

### 1440 × 900 截圖

以實際元件及 globals.css 在無頭 Chrome 掛載，外框簡化，伺服器結果與帳號為本機替身。登出原生警告以呼叫驗證，清理警告截圖為刪除紀錄後的站內提示

| 狀態 | 淺色 | 深色 |
| --- | --- | --- |
| 刪除確認 | [4b-delete-light.png](4b-delete-light.png) | [4b-delete-dark.png](4b-delete-dark.png) |
| 後段失敗可重試 | [4b-partial-light.png](4b-partial-light.png) | [4b-partial-dark.png](4b-partial-dark.png) |
| 本機無法確認清除 | [4b-cleanup-light.png](4b-cleanup-light.png) | [4b-cleanup-dark.png](4b-cleanup-dark.png) |
| 回報原帳號不符 | [4b-report-light.png](4b-report-light.png) | [4b-report-dark.png](4b-report-dark.png) |

## 說明頁同步

`node scripts/docs-sync-check.mjs --base 89a05af4` 與預設檢查均回報「文件對應：共 83 頁，0 項需修正」。連帶列出的待檢查頁未變更支援範圍。已更新以下 docs/網站 說明

- `基本運作/刪除我的資料.md` 補上預檢、重試、螢光與警告
- `基本運作/登入.md` 說明清理失敗仍登出
- `同步/只存這台裝置的資料.md` 補充金鑰與問答殘留提示
- `同步/跟帳號走的資料.md` 說明表單身分核對範圍
- `目標/國考目標.md` 說明新建時核對
- `目標/學校考試.md` 說明新增與修改時核對
- `管理/問題回報處理.md` 說明兩個回報入口的核對

## 3,000 人用量與交接

3,000 人各操作一次，成功路徑相較原版新增 Supabase 查詢 0、寫入 0、Auth 呼叫 0，D1 讀取 0、寫入 0。綁定檢查只取環境物件，使用既有 getUser，裝置清理只操作瀏覽器。兩庫仍各自交易，後段失敗手動重試會重跑既有刪除流程

未擴大規格，無需使用者決定。未做真人雙分頁或正式服務驗證，未連正式資料庫、未改 migration、未合併或部署。未開 dev server。下一步由 A 審查

## 審查

2026-12-15 A（Opus）獨立審查：**通過**

- B01 通過：RPC 前先 `canClearMyNotes()`，缺綁定不動 Supabase；後段失敗回 ok:false 並說明已刪部分；只有 development 免綁定
- B02 通過：金鑰與問答快取各自回報，登出不被擋；`reconcileKey` 在帳號不符時不清（回 undefined）會顯示警告，屬保守，可接受
- B03 通過：三張表單以 `useState` 固定首次 UID，伺服器 `getUser` 比對，SQL 仍用伺服器 UID；國考只核對新建（修改走既有 user_id 條件），符合規格
- B07、B08 通過
- 另查：`ReportButton` 改用 `useViewer`，所有使用處（QuestionCard、知識頁、表格頁）都在 `(site)` 的 ViewerProvider 內，`(exam)`、`(print)` 沒有使用，不會卡在「確認登入狀態中」
- A 重跑：tsc 0 錯、test-highlights-d1 7/7、usage-audit --strict 通過（0 新增）、check-ui 無新增、account-guard 通過
