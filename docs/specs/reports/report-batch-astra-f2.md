# 凍結前線 2 交接　2026-12-15

製作者 C，三包依序開分支，停在 astra-f2-latex。基底 14124eb9，main 後續 749e38f4 補充的指定實測題已驗收。未合併、未部署、未改資料庫或套 migration

## [P3 登入、目標、成績](report-astra-f2-login-plan.md)　a87e922b

登入失敗重試保留通過檢查的目的地，回站核對本人目標，空帳號可退出，表單切換與斷線保留草稿。筆記只存 15 分鐘的定位資訊，不保存訪客內容或作答。模擬考本人同卷優先，增加未承接說明及送分標示。回跳、登入卡、讀取失敗各有淺深色截圖。額外跑 scripts/test-account-guard.ts 6 項、test-mock-exam-guest.ts 15 項及 archived-plan、legacy-guest-plan、login-hints 皆通過。必須 A 獨立審查，請複核真實 OAuth、兩種筆記回站、空帳號返回、斷線和同卷承接。無需修改計分或資料表

## [P4 浮動欄、RWD、焦點及對比](report-astra-f2-rwd-a11y.md)　bf0089e4

共用右下欄、調整題組語意和章節控制、原生對話框與知識面板焦點、觸控安全距、比較表及視覺收尾。390／500／768／1024／1440 皆有淺深色實拍，最低對比 9.76:1。另以 esbuild 打包 ComparisonTableView，用 React renderToStaticMarkup 確認 reason 與出處欄兩個單星號樣本各產生 em。失敗項使用隔離的本機假資料，管理員切換、實機非零安全區與內層 Esc 請 A 抽查。未改 ChapterQuizRunner、面板歷史、Sheet 捲動還原

## [P6 筆記與 AI 公式](report-astra-f2-latex.md)　6f5576fa、888ba639

KaTeX 動態載入與本站字型、編輯預覽、匯出與摘要、兩種提示詞及模擬回答。16 個樣本、既有筆記格式測試及 AI 19 項通過。110-1_OP_013 題卡、編輯預覽、AI、收藏本淺深色皆已拍攝，CSP 強制下 0 違規。使用真實題庫與本機展示筆記，未寫入正式帳號，無需真實金鑰。開發環境數字見分包報告，請 A 抽查

## 檢查與交接

三包 lint 只有 table-merge 舊警告，tsc、check-ui、usage-audit --strict、docs-sync-check 皆通過。3,000 人增加 Supabase、D1 固定讀寫各 0。重試及主動開啟筆記仍有既有操作成本。第九節只寫待審，無勾選。3300 已關、.next 已移除，交接檔與截圖一併提交。無待使用者選擇事項
