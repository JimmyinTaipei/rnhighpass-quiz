# F-3c 全站操作一致性

2026-12-14，Codex B，分支 `astra-f3c-ui`，基底 `6120cab3`。程式提交 `983d2205`、`11f854ab`。待 A 抽查，未合併、未部署。

## 修改檔案

- `src/app/(site)/admin/reports/page.tsx`　回報狀態篩選改成連結 Chip，保留原網址
- `src/app/(site)/tables/[tableId]/page.tsx`　各章分佈依該章科目套色
- `src/components/admin/ReportAdminRow.tsx`　狀態編輯欄使用 NativeSelect，仍按儲存才生效
- `src/components/dashboard/ChapterAccuracyList.tsx`　章名旁加科目細線，保留低正確率色
- `src/components/dashboard/Dashboard.tsx`　疾病弱點用箭頭連結，靜態弱點用 Badge
- `src/components/exams/ExamTrendsView.tsx`　雙數字選科連動熱度圖與四象限，頁內錨點用 buttonClass
- `src/components/notebook/KnowledgeFavoriteList.tsx`　依收藏文章的系統還原篩選
- `src/components/notebook/NotebookList.tsx`　首章預設開、全開全收與中性章名側線
- `src/components/notebook/TableFavoriteList.tsx`　依收藏表格的系統還原篩選
- `src/components/notebook/useFavoriteSystem.ts`　共用 sys 讀取、替換及無效值清理
- `src/components/notes/NotesBook.tsx`　短來源用換行 Chip，保留原篩選函式與編輯鎖
- `src/components/plan/SchoolPlanForm.tsx`　五考科 optgroup 保留題數及表單值
- `src/components/quiz/PracticeSetup.tsx`　選科和章節同卡，章號點綴科目色
- `src/components/quiz/QuestionCard.tsx`　來源 Badge 與跨章連結逐筆掛考科
- `src/components/reading/ChapterPicker.tsx`　Tab 離開關閉，Esc 回焦並保留外層抽屜
- `src/components/reading/DiseaseSidebar.tsx`　SearchField 保留組字、延遲載入與筆數
- `src/components/reading/SittingControls.tsx`　起訖共用 NativeSelect，終點倒序
- `src/components/search/SearchApp.tsx`　科目 Chip、種類 Tabs、結果面板與進階下拉
- `src/components/search/SearchBox.tsx`　送出型搜尋沿用相同外框與焦點
- `src/components/subjects/SubjectPicker.tsx`　分組連結與本地 radio 共用版型，支援章數與題數
- `src/components/subjects/SubjectSelectNav.tsx`　手機選項支援本地變更與連結導覽
- `src/components/tables/KnowledgeTablesBrowser.tsx`　任一條件篩選自開，換條件才重設手動開合
- `src/components/tables/SystemDropdown.tsx`　方向鍵、首尾鍵、Tab、Esc 與選定回焦
- `src/components/ui/NativeSelect.tsx`　統一箭頭與緊湊欄位字級
- `src/components/ui/overlays.tsx`　Menu 回焦後續行 Tab，Esc 不穿透
- `src/components/ui/primitives.tsx`　Select 沿用 FieldFrame 並委派 NativeSelect
- `src/lib/content/static-source.ts`　從已載入靜態章節與科目建立跨章分組
- `src/lib/content/types.ts`　ChapterRef 提供考科欄位
- `src/lib/ui.ts`　共用原生下拉與送出型搜尋樣式

- `scripts/ui-baseline.json`　預設字級違規由 69 降至 65，收緊基準
- `docs/網站/UI/元件橫向比較.md`　更新八類元件與適用頁面
- `docs/網站/UI/設計規範.md`　記錄選科、開合、色彩及鍵盤規則
- `docs/網站/作答/刷題設定.md`　說明寬窄版選科
- `docs/網站/收藏/收藏本.md`　說明 sys、題目展開與來源
- `docs/網站/複習/錯題管理.md`　補首章與批次開合
- `docs/網站/閱讀/比較表.md`　補篩選與自動展開
- `docs/specs/checklist.md`　第七節只寫待審狀態
- `docs/specs/reports/report-f3c-ui.md`　驗收與交接，附下列 28 張截圖

## 驗收

- `pnpm exec next typegen` 產生乾淨工作區缺少的 PageProps 後，`pnpm exec tsc --noEmit` 通過。以 `git diff 6120cab3 --name-only -z -- src | xargs -0 pnpm exec eslint` 檢查 29 個修改檔，零錯誤與警告
- `node scripts/check-ui.mjs --update` 後重跑 `node scripts/check-ui.mjs` 無增加，深色兩組宣告一致
- `node scripts/supabase-usage-audit.mjs --strict` 通過，內容表 0、個人 42、管理 22 處。3,000 人每人各操作一次，新增 Supabase 讀寫均 0 次。筆記來源仍走既有載入流程，未改 D1 查詢或儲存
- `node scripts/docs-sync-check.mjs` 輸出「文件對應：共 68 頁，14 項需修正」。六份更新如上。與主工作區比對，均為既有 `docs/知識庫/c2-*.md` 缺少「對應程式」，本批未新增
- 使用 `node --experimental-strip-types scripts/test-名稱.ts` 跑 trends 12、chapter-trends 3、quiz-utils 18、stats-marks 8、weak-chapters 5、w1-error-marking 9 項，全部通過。test-notes-book.ts 用本機 esbuild 打包至暫存檔再跑 `node --test`，5 項通過。未執行會建測試資料的 D1 腳本
- **原版 test-table-canonical.ts 未通過**。第 44 行預期 294 對，基底 TM-22 已有 338 對。靜態檔共 395 張，338 張有配對，57 張僅 PDF。暫存副本依實際筆數將 294／90 改為 338／57，五項通過。未修改原測試或配對資料

## 截圖與實機操作

`node scripts/shot.mjs --base http://localhost:3200 --out docs/specs/reports --shots <清單>`，獨立 Chrome，1440×900 與 390×844。28 張無頁面橫向溢出，無主控台錯誤或例外。另用工具暫存副本透過 CDP 送鍵驗證。預覽頁使用內建範例，題目頁籤總數與示例題數可能不同。

| 畫面與路徑 | 1440 淺 | 1440 深 | 390 淺 | 390 深 |
| --- | --- | --- | --- | --- |
| 刷題 /dev/practice | [查看](f3c-quiz-1440-light.png) | [查看](f3c-quiz-1440-dark.png) | [查看](f3c-quiz-390-light.png) | [查看](f3c-quiz-390-dark.png) |
| 趨勢 /exams/trends | [查看](f3c-trends-1440-light.png) | [查看](f3c-trends-1440-dark.png) | [查看](f3c-trends-390-light.png) | [查看](f3c-trends-390-dark.png) |
| 錯題 /dev/mistakes | [查看](f3c-mistakes-1440-light.png) | [查看](f3c-mistakes-1440-dark.png) | [查看](f3c-mistakes-390-light.png) | [查看](f3c-mistakes-390-dark.png) |
| 搜尋 /search?q=肺炎&subject=07_內外 | [查看](f3c-search-1440-light.png) | [查看](f3c-search-1440-dark.png) | [查看](f3c-search-390-light.png) | [查看](f3c-search-390-dark.png) |
| 收藏題 /dev/favorites | [查看](f3c-favorites-1440-light.png) | [查看](f3c-favorites-1440-dark.png) | [查看](f3c-favorites-390-light.png) | [查看](f3c-favorites-390-dark.png) |
| 筆記 /dev/favorites?tab=notes | [查看](f3c-notes-1440-light.png) | [查看](f3c-notes-1440-dark.png) | [查看](f3c-notes-390-light.png) | [查看](f3c-notes-390-dark.png) |
| 比較表 /tables?source=kb 選疾病 | [查看](f3c-tables-1440-light.png) | [查看](f3c-tables-1440-dark.png) | [查看](f3c-tables-390-light.png) | [查看](f3c-tables-390-dark.png) |

## 差異與交接

- 指定 d 工作區由 neon-stats-toc 使用，已有進行中改動。改從 main 新開同層 `rnhighpass-quiz-f3c`，連結兩份環境檔，依鎖檔安裝獨立依賴。另一線也改 Dashboard.tsx，A 合併時請保留目錄與弱點標籤兩處修改
- 刷題、錯題及收藏使用專案既有開發預覽，同一套元件。未用真實登入資料，未碰資料庫、開關、正式建置或部署。筆記預覽只有題目來源，其他來源與編輯鎖以程式核對。未實測後台儲存或學校目標送出
- 無待使用者決策。建議 A 另追蹤比較表測試筆數與 14 份舊文件對應。收尾關閉本線 3200、刪本線 .next，保留分支與工作區供抽查

## 審查

2026-12-14 Codex B 自審。以下按 UI 需求核對，既有測試差異見驗收。

| 項目 | 結果與證據 |
| --- | --- |
| P2、趨勢、搜尋 | 通過。手機 5 組、章節同卡。趨勢右鍵由內外切產科，網址、13 章 409 題和四象限同步，Tab 離開單選組。搜尋保留全部、命中數、單排與捲入 |
| E1 | 通過。錯題及收藏題預設第一章開，兩章全開、全關及單獨重開均符合，不確定沿用同一清單 |
| R2 | 通過。刷題兩端選項完全反序，390 同列，交錯後兩端依序同步至 105-1、106-2、105-2。搜尋保留不限 |
| B、F | 通過。來源點選更新 noteSource。無效 sys 清除，知識頁 cardiovascular、表格 administration 重載還原。比較表單選神經後自開，手動收合成功，單選疾病見截圖 |
| C1、C2 | 通過。核對靜態科目映射、表格每列與題卡目的章，知識頁出處未改。題本、正確率側線與刷題章號維持中性章名 |
| S1、S2、D2、D4、巡檢 C | 通過。程式核對共用篩選框、送出框、五組學校選項與下拉底層。保留載入、組字與表單時機 |
| D3、H | 通過。系統選單方向鍵、Home、End、Esc、Enter 與回焦。390 的 /chapters/412 抽屜 Tab 到內外總覽，首次 Esc 回切章鈕且抽屜仍在，再按才關。UI 對照庫 Menu 的 Esc 回焦、Tab 離開正常 |
| P3、P5、T1、I | 通過。程式核對弱點疾病連結、靜態 Badge、後台狀態 Chip、題卡來源與趨勢錨點。搜尋右鍵切知識庫後 panel 標記和網址同步 |
