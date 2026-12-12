# G-1a 訪客一致性 · 2026-12-12 · Codex B

## 改動
- src/proxy.ts 只保留錯題管理原登入轉址與既有舊網址轉換，其他指定頁在伺服器元件擋訪客
- src/components/auth/LoginRequired.tsx 共用目標頁版型與各頁說明
- src/components/auth/CurrentPageLogin.tsx 登入當下用 safeNextPath 帶回站內路徑、查詢與錨點
- src/components/plan/PlanLoginRequired.tsx 共用同一版型，保留原有目標類型及分頁回跳
- src/app/(site)/quiz/page.tsx 驗身分後才載入刷題設定
- src/app/(site)/quiz/[subjectId]/run/page.tsx 保留作答網址
- src/app/(site)/quiz/review/page.tsx 到期複習、錯題或收藏重做先驗身分
- src/app/(site)/quiz/paper/[paper]/[group]/page.tsx 整卷及未作答練習保留原頁
- src/app/(site)/chapters/[chapterId]/quiz/page.tsx 訪客不進章節作答
- src/app/(site)/diseases/[tag]/quiz/page.tsx 訪客不進疾病作答
- src/app/(site)/learn/[slug]/quiz/page.tsx 訪客不進知識測驗
- src/app/(site)/favorites/page.tsx 驗身分後才載入筆記權限、收藏與個人資料
- src/app/(site)/stats/page.tsx 驗身分後才載入統計
- src/app/(site)/exams/[paper]/[group]/page.tsx 未做題練習先標明「登入後可用」
- src/components/favorites/FavoriteButton.tsx 確認中加 title 和 aria-label，訪客與登入失效改開對話框
- src/components/report/ReportForm.tsx 回報中心、題卡、表格及文章面板都能登入或開外部表單
- src/lib/report-fields.ts 只以內容識別值組出公開網址，通用入口帶 /report
- scripts/test-report-validation.ts 補預填與私密參數排除測試

## 驗收與取捨
- 選 PlanLoginRequired 的說明與登入按鈕，因這批功能必須登入，模擬考 GuestLoginPrompt 的繼續訪客選項不適用。星號用共用 Dialog，回報在原面板用 EmptyState
- 原有未登入說明已區分試答與刷題。本次改正刷題設定、原頁登入與星號等舊敘述。G-1b 不在本包，未開放臨時測驗、未改作答或存檔
- Google 表單「預先填寫表單」以範例題號核對「題目 ID 或題目編號」為 entry.245569202。只填這一欄。未傳站內查詢參數或使用者輸入，未修改表單、未送出回覆。Google 未登入請求回 401，站上已提醒可能需另登入 Google
- 身分判斷沿用 requireUser 內的 getCurrentUser，未登入立即返回說明，未新增個人資料查詢。GoogleLoginButton 既有回呼加站內路徑檢查，未以真帳號完成 OAuth
- 3,000 人新增資料庫讀／寫均 0，表單只在點連結時才開啟。未改 migration、server action 或權限政策
- 截圖用 node scripts/shot.mjs --out docs/specs/reports，G1a-{quiz,chapter,disease,learn,run,review,paper,favorites,stats,plan,newplan,report,exam,star,flag,table,article}-{1440,390}.png，未登入共 34 張
- node --experimental-strip-types scripts/test-report-validation.ts 通過 7 項。核對靜態 9,210 題與全部比較表 ID 均符合格式
- 額外跑 scripts/test-spaced-review.ts 第 123 行失敗，批次 30 已將錯題管理移到「我的」，測試仍期待「刷題」。與 codex-n1b 比對，該測試及直接引用的導覽、路由與複習模組無差異，未擴改

## 說明頁
- docs/網站/作答/刷題設定.md 改正刷題要登入、公開題卡可試答
- docs/網站/作答/國考模擬.md 區分模擬考與個人未作答篩選
- docs/網站/基本運作/未登入能做什麼.md 說明原頁門檻與訪客回報
- docs/網站/提示/操作結果通知.md 移除舊的星號短提示說明
- docs/網站/提示/登入提示.md 同步支援入口、回跳及載入中說明
- docs/網站/管理/問題回報處理.md 說明外部表單預填範圍
- docs/網站/複習/做題統計.md 改為原頁驗身分
- docs/網站/閱讀/歷年考題瀏覽.md 補未做題按鈕標示

## 檢查與交接
- codex-g1a，a7f43d1a。pnpm lint 0 錯誤，僅 table-merge 舊警告。npx tsc --noEmit、node scripts/check-ui.mjs、node scripts/supabase-usage-audit.mjs --strict 均通過。node scripts/docs-sync-check.mjs 共 68 頁，0 項需修正
- 首輪收藏按鈕伺服器和瀏覽器的提示屬性不一致。清除 .next 後重啟，重拍考卷、星號、各回報面板及目標，無 console error 或例外。兩寬度都核對到 113-1_BM_001 及公開考卷網址，未帶測試查詢參數
- 無需新增預填欄位，無待決規格。登入門檻改動交 A 審查
