# fix-core-1 製作回報

2026-12-14 · Codex B · 分支 `fix-core-1` · 基準 `0de17ffc` · 程式 `4b87313d` · **待 A 獨立審查作答寫入**。未改 schema、公開開關、模擬考前端批改架構，未 build、合併或部署。已關閉 3400 並移除本 worktree 的 `.next`。

## 根因與處理

1. **返回後重複計次**。在 Chrome 的 `/dev/quiz?chapter=435&demo-login=1` 重現。作答後只有最上層的歷史紀錄帶 `?resume=`。重整再返回時，Next 先收到 `popstate`，依下層舊網址還原路由，卸載剛開啟確認框的練習元件。重答產生新時間戳，原有事件去重無法辨識。現在先註冊返回處理，只攔截練習中回到同路徑底層紀錄的事件，恢復含場次的網址再顯示確認。承上題、知識面板與已確認離開另走原流程。
   - 作答進入本機待送佇列後立即保存已記錄標記 `rec`。同一使用者、練習範圍及場次的快照保留原事件和時間，避免過期畫面覆寫。作答更新及交卷另擋連點。請 A 核對重返、取消離開、交卷重試、新場次可再計次。這層保護依賴本機場次資料，沒有新增跨裝置資料庫唯一限制。
2. **數字刷新**。排程刷新時過早清掉待更新標記，快取畫面可能沿用舊值。改在刷新完成後才確認對應時間戳，涵蓋分頁通知及返回前景。等待時顯示骨架。首頁依目標範圍內不重複題數，統計含跨章及重答次數，錯題按每題最新狀態並排除手滑。真實非零且未滿 1% 顯示 `<1%`。
3. **掃描題**。10 題都有附圖但匯出選項皆空。練習、快捷鍵及列印補純字母，模擬考移除誤導的略過提示。**依使用者決定，解析器另交 A**。分章原檔的四個選項在圖片行後，`database/scripts/lib/parse_chapters.py` 的 `parse_question_block` 遇圖片行清掉 `current`，漏掉後續選項。`115-1_OP_013` 附圖只有照片，現可選字母，仍看不到選項原文。
4. **計時**。練習及模擬考每秒更新限於時鐘子元件。模擬考由持有作答鎖的分頁按期限設一次逾時計時，切換可見性時校時，交卷後停止。只有置頂倒數保留即時播報。鍵盤監聽穩定綁定，題號格按依賴快取。
5. **匯出**。資料庫與離線兩條匯出路徑都移除未使用的 `storage_path`。逐檔和基準比對，215 份內容 JSON 只少了 496 個欄位，涵蓋 17 個不同本機路徑。版本索引只更新雜湊與時間。

## 驗收

- `node scripts/test-fix-core-1.mjs` 通過。以 `scripts/shot.mjs` 獨立 Chrome 測試答錯、標錯因、模擬待送佇列已清空、重整、返回、取消、再按 D、再次返回。確認框保留，答案、錯因、時間未變，作答 POST 合計 1 次。交卷後對答模式連點交卷也僅 1 次、1 筆事件。另測選項打亂下點選及 `1234ABCD`、10 題列印、首頁同頁與模擬跨分頁通知及延遲刷新骨架。
- 另以 Chrome 逐題核對 10 題練習選項。模擬考 115-1 OP 第 13 題能作答、無略過提示、倒數只播報一次，觀察 59:59 到 59:58。模擬快轉一小時及觸發 `visibilitychange`，自動交卷紀錄 3,600,000 毫秒。使用開發假帳號和訪客，未寫正式資料庫，未驗證正式收藏與伺服器端今日計數。390 為瀏覽器視窗，列印驗 DOM，未測實機或實體列印。
- `node --experimental-strip-types scripts/test-<名稱>.ts` 通過 quiz-utils 18、quiz-resume 10、answer-outbox 29、ut2 5、mock-exam-guest 15、mock-exam-ut1 5、stats-marks 8、w1-error-marking 9、account-guard 6。額外 `test-spaced-review.ts:123` 在基準亦失敗，舊斷言要求「錯題管理」在「刷題」，目前在「我的」。
- `npx next typegen && npx tsc --noEmit` 與修改檔 ESLint 通過。`pnpm lint` 零錯誤，僅既有 `scripts/table-merge.mjs:34` 的 `normalizeCell` 未使用警告。`node scripts/check-ui.mjs` 無新增違規。
- `bash database/scripts/export_all_static.sh` 離線匯出成功。`grep -rn "/Users/" public/content-data/` 無結果，`storage_path` 亦為零。
- `node scripts/supabase-usage-audit.mjs --strict` 通過，64 處，內容 0、個人 42、管理 22。`node scripts/docs-sync-check.mjs` 顯示「文件對應：共 68 頁，14 項需修正」，與基準相同，均為 `docs/知識庫/c2-*.md` 缺少對應程式。已更新下列九頁。

## 3,000 人用量

每人立即作答一題約 3,000 次既有寫入 RPC，取消返回或重複點擊不另送。假設每人刷新一次首頁，核心讀取 `user_plans`、`user_paper_state`、`user_activity` 合計約 9,000 次。統計或錯題每頁各兩次讀取，每人各看一次則每頁約 6,000 次。未含驗證、重試及其他分頁各自刷新。未新增查詢或定時輪詢。

## 截圖

| 畫面 | 1440 淺 | 1440 深 | 390 淺 | 390 深 |
| --- | --- | --- | --- | --- |
| 掃描題 115-1_OP_013 | [查看](fix-core-1-scan-1440-light.png) | [查看](fix-core-1-scan-1440-dark.png) | [查看](fix-core-1-scan-390-light.png) | [查看](fix-core-1-scan-390-dark.png) |
| 首頁 | [查看](fix-core-1-home-1440-light.png) | [查看](fix-core-1-home-1440-dark.png) | [查看](fix-core-1-home-390-light.png) | [查看](fix-core-1-home-390-dark.png) |
| 統計 | [查看](fix-core-1-stats-1440-light.png) | [查看](fix-core-1-stats-1440-dark.png) | [查看](fix-core-1-stats-390-light.png) | [查看](fix-core-1-stats-390-dark.png) |

[修前](fix-core-1-before.png) · [返回確認](fix-core-1-back.png) · [連點交卷](fix-core-1-submit.png) · [快捷鍵](fix-core-1-key.png) · [列印](fix-core-1-print.png) · [模擬考](fix-core-1-mock.png) · [到期](fix-core-1-expiry.png) · [刷新](fix-core-1-refresh.png)

## 檔案與用途

- `database/scripts/export_static_content.py`，兩種匯出來源都去除本機路徑欄位。
- [docs/網站/作答/國考模擬.md](../../網站/作答/國考模擬.md)，同步倒數與到期交卷規則。
- [docs/網站/作答/立即對答與交卷後對答.md](../../網站/作答/立即對答與交卷後對答.md)，說明連點作答與交卷保護。
- [docs/網站/作答/離開與存檔.md](../../網站/作答/離開與存檔.md)，記錄返回與場次還原流程。
- [docs/網站/同步/跨裝置數字更新.md](../../網站/同步/跨裝置數字更新.md)，說明通知與快取刷新時機。
- [docs/網站/目標/國考目標.md](../../網站/目標/國考目標.md)，說明已練的計算範圍。
- [docs/網站/複習/做題統計.md](../../網站/複習/做題統計.md)，補充統計口徑。
- [docs/網站/複習/錯題管理.md](../../網站/複習/錯題管理.md)，補充錯題篩選口徑。
- [docs/網站/閱讀/匯出PDF.md](../../網站/閱讀/匯出PDF.md)，記錄附圖與選項列印規則。
- [docs/網站/題目/題目來源.md](../../網站/題目/題目來源.md)，說明掃描題及匯出欄位。
- `scripts/test-fix-core-1.mjs`，新增瀏覽器回歸測試。
- `src/app/(site)/mistakes/page.tsx`，標明錯題口徑並在刷新時遮住舊值。
- `src/app/(site)/page.tsx`，統一首頁刷新範圍。
- `src/app/(site)/stats/page.tsx`，統計刷新期間顯示骨架。
- `src/components/dashboard/Dashboard.tsx`，補統計次數說明。
- `src/components/home/HomeDashboardView.tsx`，統一首頁載入骨架及刷新。
- `src/components/home/HomeLoggedIn.tsx`，移除重複骨架。
- `src/components/home/HomeStats.tsx`，補首頁數字口徑。
- `src/components/home/ProgressRing.tsx`，支援載入狀態。
- `src/components/mock-exam/MockExamSession.tsx`，分離倒數及到期交卷，隱藏重複播報。
- `src/components/mock-exam/QuestionView.tsx`，有圖題免顯示略過提示。
- `src/components/plan/AnswersRefreshOnMount.tsx`，等刷新完成才確認更新。
- `src/components/plan/HomePlanCardView.tsx`，顯示目標範圍、載入狀態與不足百分之一進度。
- `src/components/print/PrintQuestion.tsx`，限制圖片高度並補印字母。
- `src/components/quiz/ChapterQuizRunner.tsx`，保留場次及已送事件，防連點，隔離計時與鍵盤監聽。
- `src/components/quiz/QuestionCard.tsx`，有圖無文字時提供可選字母。
- `src/instrumentation-client.ts`，在路由監聽前註冊返回處理。
- `src/lib/answer-refresh.ts`，保存待刷新時間戳與通知。
- `src/lib/quiz-history.ts`，限定作用中的練習接收返回事件。
- `src/lib/types.ts`，移除未使用的圖片路徑型別欄位。
- `public/content-data/chapters/325.json` 重匯並移除 storage_path
- `public/content-data/chapters/326.json` 重匯並移除 storage_path
- `public/content-data/chapters/327.json` 重匯並移除 storage_path
- `public/content-data/chapters/328.json` 重匯並移除 storage_path
- `public/content-data/chapters/329.json` 重匯並移除 storage_path
- `public/content-data/chapters/330.json` 重匯並移除 storage_path
- `public/content-data/chapters/331.json` 重匯並移除 storage_path
- `public/content-data/chapters/332.json` 重匯並移除 storage_path
- `public/content-data/chapters/333.json` 重匯並移除 storage_path
- `public/content-data/chapters/334.json` 重匯並移除 storage_path
- `public/content-data/chapters/335.json` 重匯並移除 storage_path
- `public/content-data/chapters/336.json` 重匯並移除 storage_path
- `public/content-data/chapters/337.json` 重匯並移除 storage_path
- `public/content-data/chapters/338.json` 重匯並移除 storage_path
- `public/content-data/chapters/339.json` 重匯並移除 storage_path
- `public/content-data/chapters/340.json` 重匯並移除 storage_path
- `public/content-data/chapters/341.json` 重匯並移除 storage_path
- `public/content-data/chapters/342.json` 重匯並移除 storage_path
- `public/content-data/chapters/343.json` 重匯並移除 storage_path
- `public/content-data/chapters/344.json` 重匯並移除 storage_path
- `public/content-data/chapters/346.json` 重匯並移除 storage_path
- `public/content-data/chapters/347.json` 重匯並移除 storage_path
- `public/content-data/chapters/348.json` 重匯並移除 storage_path
- `public/content-data/chapters/349.json` 重匯並移除 storage_path
- `public/content-data/chapters/350.json` 重匯並移除 storage_path
- `public/content-data/chapters/351.json` 重匯並移除 storage_path
- `public/content-data/chapters/352.json` 重匯並移除 storage_path
- `public/content-data/chapters/353.json` 重匯並移除 storage_path
- `public/content-data/chapters/354.json` 重匯並移除 storage_path
- `public/content-data/chapters/355.json` 重匯並移除 storage_path
- `public/content-data/chapters/356.json` 重匯並移除 storage_path
- `public/content-data/chapters/357.json` 重匯並移除 storage_path
- `public/content-data/chapters/358.json` 重匯並移除 storage_path
- `public/content-data/chapters/359.json` 重匯並移除 storage_path
- `public/content-data/chapters/360.json` 重匯並移除 storage_path
- `public/content-data/chapters/361.json` 重匯並移除 storage_path
- `public/content-data/chapters/362.json` 重匯並移除 storage_path
- `public/content-data/chapters/363.json` 重匯並移除 storage_path
- `public/content-data/chapters/364.json` 重匯並移除 storage_path
- `public/content-data/chapters/365.json` 重匯並移除 storage_path
- `public/content-data/chapters/366.json` 重匯並移除 storage_path
- `public/content-data/chapters/367.json` 重匯並移除 storage_path
- `public/content-data/chapters/368.json` 重匯並移除 storage_path
- `public/content-data/chapters/369.json` 重匯並移除 storage_path
- `public/content-data/chapters/370.json` 重匯並移除 storage_path
- `public/content-data/chapters/371.json` 重匯並移除 storage_path
- `public/content-data/chapters/372.json` 重匯並移除 storage_path
- `public/content-data/chapters/373.json` 重匯並移除 storage_path
- `public/content-data/chapters/374.json` 重匯並移除 storage_path
- `public/content-data/chapters/375.json` 重匯並移除 storage_path
- `public/content-data/chapters/378.json` 重匯並移除 storage_path
- `public/content-data/chapters/379.json` 重匯並移除 storage_path
- `public/content-data/chapters/380.json` 重匯並移除 storage_path
- `public/content-data/chapters/381.json` 重匯並移除 storage_path
- `public/content-data/chapters/382.json` 重匯並移除 storage_path
- `public/content-data/chapters/383.json` 重匯並移除 storage_path
- `public/content-data/chapters/384.json` 重匯並移除 storage_path
- `public/content-data/chapters/385.json` 重匯並移除 storage_path
- `public/content-data/chapters/386.json` 重匯並移除 storage_path
- `public/content-data/chapters/387.json` 重匯並移除 storage_path
- `public/content-data/chapters/389.json` 重匯並移除 storage_path
- `public/content-data/chapters/390.json` 重匯並移除 storage_path
- `public/content-data/chapters/391.json` 重匯並移除 storage_path
- `public/content-data/chapters/392.json` 重匯並移除 storage_path
- `public/content-data/chapters/393.json` 重匯並移除 storage_path
- `public/content-data/chapters/394.json` 重匯並移除 storage_path
- `public/content-data/chapters/395.json` 重匯並移除 storage_path
- `public/content-data/chapters/396.json` 重匯並移除 storage_path
- `public/content-data/chapters/397.json` 重匯並移除 storage_path
- `public/content-data/chapters/398.json` 重匯並移除 storage_path
- `public/content-data/chapters/399.json` 重匯並移除 storage_path
- `public/content-data/chapters/400.json` 重匯並移除 storage_path
- `public/content-data/chapters/401.json` 重匯並移除 storage_path
- `public/content-data/chapters/402.json` 重匯並移除 storage_path
- `public/content-data/chapters/404.json` 重匯並移除 storage_path
- `public/content-data/chapters/408.json` 重匯並移除 storage_path
- `public/content-data/chapters/412.json` 重匯並移除 storage_path
- `public/content-data/chapters/413.json` 重匯並移除 storage_path
- `public/content-data/chapters/414.json` 重匯並移除 storage_path
- `public/content-data/chapters/416.json` 重匯並移除 storage_path
- `public/content-data/chapters/417.json` 重匯並移除 storage_path
- `public/content-data/chapters/418.json` 重匯並移除 storage_path
- `public/content-data/chapters/419.json` 重匯並移除 storage_path
- `public/content-data/chapters/420.json` 重匯並移除 storage_path
- `public/content-data/chapters/421.json` 重匯並移除 storage_path
- `public/content-data/chapters/422.json` 重匯並移除 storage_path
- `public/content-data/chapters/423.json` 重匯並移除 storage_path
- `public/content-data/chapters/424.json` 重匯並移除 storage_path
- `public/content-data/chapters/425.json` 重匯並移除 storage_path
- `public/content-data/chapters/426.json` 重匯並移除 storage_path
- `public/content-data/chapters/427.json` 重匯並移除 storage_path
- `public/content-data/chapters/428.json` 重匯並移除 storage_path
- `public/content-data/chapters/429.json` 重匯並移除 storage_path
- `public/content-data/chapters/430.json` 重匯並移除 storage_path
- `public/content-data/chapters/431.json` 重匯並移除 storage_path
- `public/content-data/chapters/432.json` 重匯並移除 storage_path
- `public/content-data/chapters/433.json` 重匯並移除 storage_path
- `public/content-data/chapters/434.json` 重匯並移除 storage_path
- `public/content-data/chapters/435.json` 重匯並移除 storage_path
- `public/content-data/chapters/436.json` 重匯並移除 storage_path
- `public/content-data/chapters/437.json` 重匯並移除 storage_path
- `public/content-data/chapters/438.json` 重匯並移除 storage_path
- `public/content-data/chapters/439.json` 重匯並移除 storage_path
- `public/content-data/chapters/440.json` 重匯並移除 storage_path
- `public/content-data/chapters/442.json` 重匯並移除 storage_path
- `public/content-data/chapters/443.json` 重匯並移除 storage_path
- `public/content-data/chapters/444.json` 重匯並移除 storage_path
- `public/content-data/chapters/445.json` 重匯並移除 storage_path
- `public/content-data/chapters/447.json` 重匯並移除 storage_path
- `public/content-data/chapters/448.json` 重匯並移除 storage_path
- `public/content-data/chapters/449.json` 重匯並移除 storage_path
- `public/content-data/chapters/451.json` 重匯並移除 storage_path
- `public/content-data/chapters/452.json` 重匯並移除 storage_path
- `public/content-data/chapters/453.json` 重匯並移除 storage_path
- `public/content-data/chapters/454.json` 重匯並移除 storage_path
- `public/content-data/chapters/455.json` 重匯並移除 storage_path
- `public/content-data/chapters/456.json` 重匯並移除 storage_path
- `public/content-data/chapters/458.json` 重匯並移除 storage_path
- `public/content-data/chapters/461.json` 重匯並移除 storage_path
- `public/content-data/chapters/462.json` 重匯並移除 storage_path
- `public/content-data/chapters/465.json` 重匯並移除 storage_path
- `public/content-data/chapters/466.json` 重匯並移除 storage_path
- `public/content-data/chapters/467.json` 重匯並移除 storage_path
- `public/content-data/chapters/470.json` 重匯並移除 storage_path
- `public/content-data/chapters/473.json` 重匯並移除 storage_path
- `public/content-data/chapters/474.json` 重匯並移除 storage_path
- `public/content-data/chapters/475.json` 重匯並移除 storage_path
- `public/content-data/chapters/476.json` 重匯並移除 storage_path
- `public/content-data/chapters/477.json` 重匯並移除 storage_path
- `public/content-data/papers/105-1_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/105-1_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/105-2_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/105-2_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/105-2_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/105-2_PC.json` 重匯並移除 storage_path
- `public/content-data/papers/106-1_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/106-1_FA.json` 重匯並移除 storage_path
- `public/content-data/papers/106-1_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/106-1_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/106-2_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/106-2_makeup_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/106-2_makeup_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/107-1_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/107-1_FA.json` 重匯並移除 storage_path
- `public/content-data/papers/107-1_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/107-2_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/107-2_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/107-2_PC.json` 重匯並移除 storage_path
- `public/content-data/papers/108-1_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/108-1_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/108-1_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/108-2_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/108-2_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/108-2_PC.json` 重匯並移除 storage_path
- `public/content-data/papers/109-1_FA.json` 重匯並移除 storage_path
- `public/content-data/papers/109-1_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/109-2_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/109-2_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/109-2_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/110-1_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/110-1_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/110-1_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/110-2_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/110-2_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/110-2_PC.json` 重匯並移除 storage_path
- `public/content-data/papers/111-1_FA.json` 重匯並移除 storage_path
- `public/content-data/papers/111-1_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/111-1_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/111-1_PC.json` 重匯並移除 storage_path
- `public/content-data/papers/111-2_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/111-2_FA.json` 重匯並移除 storage_path
- `public/content-data/papers/111-2_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/111-2_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/112-1_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/112-1_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/112-1_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/112-1_PC.json` 重匯並移除 storage_path
- `public/content-data/papers/112-2_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/112-2_PC.json` 重匯並移除 storage_path
- `public/content-data/papers/112-3_FA.json` 重匯並移除 storage_path
- `public/content-data/papers/112-3_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/112-3_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/113-1_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/113-1_FA.json` 重匯並移除 storage_path
- `public/content-data/papers/113-1_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/113-1_PC.json` 重匯並移除 storage_path
- `public/content-data/papers/113-2_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/113-2_FA.json` 重匯並移除 storage_path
- `public/content-data/papers/113-2_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/113-2_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/113-3_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/113-3_FA.json` 重匯並移除 storage_path
- `public/content-data/papers/113-3_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/113-3_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/114-1_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/114-1_FA.json` 重匯並移除 storage_path
- `public/content-data/papers/114-1_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/114-1_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/114-1_PC.json` 重匯並移除 storage_path
- `public/content-data/papers/114-2_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/114-2_FA.json` 重匯並移除 storage_path
- `public/content-data/papers/114-2_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/114-2_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/114-3_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/114-3_FA.json` 重匯並移除 storage_path
- `public/content-data/papers/114-3_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/114-3_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/115-1_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/115-1_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/115-1_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/115-2_BM.json` 重匯並移除 storage_path
- `public/content-data/papers/115-2_FA.json` 重匯並移除 storage_path
- `public/content-data/papers/115-2_MS.json` 重匯並移除 storage_path
- `public/content-data/papers/115-2_OP.json` 重匯並移除 storage_path
- `public/content-data/papers/115-2_PC.json` 重匯並移除 storage_path
- `public/content-data/version.json` 更新匯出雜湊與時間

## 審查

- **審查人**：A（2026-12-14，獨立審查）
- **結論**：**通過，准予合併 `main`**

### 逐項審查結果
1. **Muse #1（上一頁洗掉答案、確認框消失、重答重複計次）**：**通過**。
   - 根因定位正確（App Router 早於元件註冊 `popstate` 導致退回無 `?resume=` 舊紀錄並卸載確認框）。
   - `instrumentation-client.ts` + `quiz-history.ts` 僅在練習頁掛載且退回同路徑底層紀錄時攔截，承上題、知識面板與已確認離開（`leavingRef`）皆正常放行。
   - 寫入與冪等保護到位：outbox 落盤立即同步保存 `rec`、`persistResume` 保留已送出事件不讓舊畫面覆寫、`select`/`markDontKnow` 擋已送出題目、`submit` 用 `submittedRef` 擋連點且 `retry` 正確重設。
2. **Muse #2（數字刷新、口徑標示、載入骨架）**：**通過**。
   - `AnswersRefreshOnMount` 改為 `useTransition` 刷新完成後才 `markAnswersSeen`，涵蓋本分頁、跨分頁、`pageshow` 與 `visibilitychange`；等待期間顯示骨架；首頁／統計／錯題口徑標示清楚；`ProgressRing` 補 `<1%` 顯示。
3. **10 題掃描附圖題（靜態 P0-1／P0-3／P1-6）**：**通過**。
   - `QuestionCard`、`ChapterQuizRunner` 快捷鍵、`PrintQuestion`、`QuestionView` 與 `MockExamSession` 雙重 `aria-live` 均依規格修正；截圖確認 1440／390 淺深色正常顯示 `(A)`～`(D)`。
   - 另將 `database/scripts/lib/parse_chapters.py` 圖片行後漏抓選項文字一案列入 `checklist.md` 待排小項，後續另行處理。
4. **計時器與鍵盤效能（靜態 P1-1）**：**通過**。
   - `<ElapsedClock />` 與 `<CountdownClock />` 成功隔離每秒重繪；模擬考到期交卷改單次 `setTimeout` + `visibilitychange` 校時並限持鎖分頁；`keydown` 改 ref 穩定綁定、`sheetCells` 加 `useMemo`。
5. **清除靜態 JSON 本機路徑（靜態 P1-5 前半）**：**通過**。
   - 資料庫與離線兩條匯出路徑均移除 `storage_path`，`public/content-data/` 零 `/Users/` 殘留。
