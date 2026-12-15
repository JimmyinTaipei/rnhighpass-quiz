# P3　astra-f2-login-plan（a87e922b）

## 變更

- `docs/網站/作答/國考模擬.md`　同步操作說明
- `docs/網站/作答/離開與存檔.md`　同步操作說明
- `docs/網站/同步/只存這台裝置的資料.md`　同步操作說明
- `docs/網站/同步/跟帳號走的資料.md`　同步操作說明
- `docs/網站/基本運作/未登入能做什麼.md`　同步操作說明
- `docs/網站/基本運作/登入.md`　同步操作說明
- `docs/網站/提示/登入提示.md`　同步操作說明
- `docs/網站/收藏/個人筆記.md`　同步操作說明
- `docs/網站/目標/國考目標.md`　同步操作說明
- `docs/網站/目標/學校考試.md`　同步操作說明
- `src/app/(site)/auth/callback/route.ts`　失敗保留站內路徑
- `src/app/(site)/page.tsx`　提供登入重試
- `src/app/(site)/plan/new/page.tsx`　驗證編輯 ID 和本人清單
- `src/app/(site)/plan/page.tsx`　空帳號保留類型，失敗可重試
- `src/components/mock-exam/AnswerSheet.tsx`　標示送分
- `src/components/mock-exam/MockExamSession.tsx`　顯示未承接場次
- `src/components/mock-exam/ResultView.tsx`　統計送分並提示承接條件
- `src/components/notes/NotesProvider.tsx`　重開題目筆記
- `src/components/notes/QuestionNotes.tsx`　登入帶錨點
- `src/components/notes/TargetNotesDrawer.tsx`　核對段落後定位
- `src/components/notes/login-return.ts`　短暫記住目標
- `src/components/plan/PlanNewView.tsx`　切換時保留草稿與返回備援
- `src/components/plan/PlanReadError.tsx`　原網址重試
- `src/components/plan/SchoolPlanForm.tsx`　斷線保留欄位與取消出口
- `src/components/quiz/QuestionCard.tsx`　未作答可重開原筆記
- `src/lib/mock-exam/session.ts`　辨識衝突與失效
- `src/lib/plan-data.ts`　區分查詢錯誤和未啟用

## 共通驗收

- `pnpm lint` 0 錯誤，僅 table-merge.mjs 既有警告。產生路由型別後 `npx tsc --noEmit` 通過
- `node scripts/check-ui.mjs` 無新增違規，`node scripts/supabase-usage-audit.mjs --strict` 通過
- `node scripts/docs-sync-check.mjs` 83 頁、0 項需修正。相關說明更新見上列，支援頁面範圍不變
- 3,000 人新增 Supabase／D1 查詢與寫入各 0，未連正式帳號寫入。手動重試與開啟筆記沿用原操作用量
- 圖片使用 `node scripts/shot.mjs --base http://localhost:3300 --out docs/specs/reports`，獨立 Chrome

## 重現與核對

- B06 空帳號返回循環 → 檢查無現役和封存時登記 /me，取消同向，轉入設定帶 kind。未以真帳號連按五次
- B11 同卷登入換場 → `node --experimental-strip-types scripts/test-mock-exam-guest.ts` 15 項通過。本人優先，額外顯示未承接原因，匹配意圖才顯示訪客交卷時間
- B12 取消登入遺失目的地 → 無 code 的 callback 回傳 307，首頁保留 /plan/new?kind=school。沿用 safeNextPath、redirectWithinSite，拒絕雙斜線、反斜線及控制字元
- B13 編輯登入變新增 → 用 UUID 編輯網址開登入卡，回站僅查本人清單。未命中保留回目標頁提示
- B14 切換丟欄位或斷線整頁錯誤 → 檢查父層保留兩表單，傳輸例外聚焦摘要，可另開目標核對
- B15 段落和題號遺失 → 檢查 hash、路徑、來源、目錄或題卡 ID、權限及 15 分鐘的單次記錄。QuestionCard 僅改筆記掛載條件，不揭曉答案、不補送
- B21 查詢失敗誤判空帳號 → /plan?demo-plan=error 顯示重試，編輯頁優先返回相同錯誤元件
- R7-02 送分無標示 → 檢查 isBonusAnswer 供格子與總數共用，計分函式無變更
- 實拍（淺深色各一）`p3-retry-{light,dark}-1440.png`、`p3-edit-{light,dark}-1440.png`、`p3-plan-{light,dark}-1440.png`，consoleErrors、exceptions 皆空

## 差異與待決

未執行真實 OAuth、登入帳號送出與斷線、實際送分卷交卷及跨登入筆記重開，以上以程式核對及既有測試為限。請 A 審轉址、登入及上述流程，無資料庫變更
