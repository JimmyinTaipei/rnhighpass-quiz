# 章節閱讀 R2

12-20 Astra，從 `astra-cr-r1` 開 `astra-cr-r2`，程式 `bd2c9e4e`，待審，未合併或部署

## 查看與範圍

主站以管理者帳號在桌機側欄帳號區、手機「我的」的管理區按扳手 DEV，再直接開 [基護 Ch06](/chapters/390) 或 [行政 Ch01](/chapters/403)。需使用含這個分支的版本。非管理員、訪客、未開 DEV 或無稿的普通章節網址仍走舊版。預覽頁點「舊考點」「看考題」、題組連結或原篇即離開預覽，正常頁面恢復原有紀錄行為

- 基護評估可展開 2 題，另有本節 18 題與跨章 3 題。表單跨章直接開題庫節 7302
- 行政順序為 1、3、2、4、5、6，三時期比較表只出現一次，綜合跨章題只在章末
- 選答即顯示正誤，可開詳解、重練或直接看答案。預覽不記錄，收合再開保留當頁選答，離開後丟棄。從題組可用瀏覽器上一頁或「回到」原節連結

## 改檔

- `content/chapter-reading/admin/403.json` 為原文「見下節」加集權與分權的原篇連結
- `src/lib/chapter-reading/config.ts` 新增 DEV 專用 renderer 開關，公開開關仍關
- `src/lib/chapter-reading/policy.ts` 有私稿的 DEV 管理員可直達，保留舊版與空稿判定
- `src/lib/chapter-reading/access.ts` 限伺服器讀取兩套索引並驗證唯讀身分
- `src/lib/chapter-reading/preview.ts` 依有效梯次篩題號，驗分段版本與摘要
- `src/lib/chapter-reading/types.ts` 定義索引、段落與分段契約
- `src/proxy.ts` 保守套用私有回應標頭與略過預覽登入刷新
- `src/app/api/chapter-reading/[chapterId]/[sectionKey]/route.ts` 每次重驗、按需開大節或取精選題
- `src/app/(site)/chapters/[chapterId]/page.tsx` 在整章題庫和個人資料讀取前分流，原題組提供驗證過的原節返回
- `src/app/(site)/chapters/@tree/[chapterId]/page.tsx` 用同份有效範圍與閱讀順序
- `src/app/(site)/chapters/layout.tsx` 外框只取靜態章科索引
- `src/app/(site)/layout.tsx` 預覽停用補送、提醒、導覽紀錄與偏好同步
- `src/components/reading/ChapterBoundary.tsx` 由一般章頁的伺服器標記恢復背景任務，判定前暫停
- `src/components/viewer/ViewerProvider.tsx` 暫停期間不啟動一般帳號與登入背景請求
- `src/components/reading/ChapterReader.tsx` 目錄、條列重點、分段定位及題組入口
- `src/components/reading/ChapterPassage.tsx` 原篇與共讀連結、表格單份放大、嵌入段
- `src/components/reading/ChapterPractice.tsx` 共用選項與判分，隔離試答與靜態詳解
- `src/components/learn/HastRenderer.tsx` 共用 HAST 轉 JSX 核心
- `src/components/learn/ArticleRenderer.tsx` 原篇沿用原有工具和外框
- `src/components/reading/ReadingSidebar.tsx` 移除自主續讀寫入，閱讀目錄支援反白
- `src/components/reading/RestoreOnBack.tsx` 一般章頁掛載才寫章級位置
- `src/components/reading/ReadingControls.tsx` 兼容壞 hash，跨章題組展開祖先
- `src/components/reading/ViewControls.tsx` 切換答案保留錨點
- `src/components/shell/AppSidebar.tsx` 預覽不更新側欄偏好
- `src/components/shell/StandaloneSimSync.tsx` 避免開發模擬參數寫入
- `src/components/ui/UserStatus.tsx` 預覽不留載入中的帳號骨架
- `src/components/learn/ExamPresence.tsx` 有 topic 的知識頁入口明確進題目瀏覽
- `src/lib/reading-position.ts` 有 topic 的舊續讀位置直達考題
- `src/app/(site)/chapters/[chapterId]/quiz/page.tsx` 章刷題回原節保留梯次及跨章
- `src/app/(site)/dev/quiz/page.tsx` 兩個開發測驗返回明確進題目瀏覽
- `src/app/dev/chapter-sample/[chapterId]/page.tsx` 舊管理者書籤驗權後轉正式路徑
- `src/app/dev/chapter-sample/sample.ts` 移除原先獨立編排
- `scripts/test-chapter-reading.mjs` 加只改原文會改 build ID 的測試
- `scripts/test-chapter-reading-access.mjs` 加有稿直達及撤權測例
- `scripts/test-chapter-reading-http.mjs` 本機 Auth 與 admins 替身、正式建置 HTTP 驗收
- `scripts/lib/chapter-reading-d1-fixture.mjs` 在本機測試子程序為舊題組留言查詢回空集合
- `scripts/lib/chapter-reading-shots.mjs` 淺深色、雙寬度、作答及往返操作
- `scripts/shot.mjs` 加跨文件往返的可選步驟，獨立 Chrome profile

## 使用量與資料邊界

- 未改 migration，未接正式帳號、Supabase 或 D1。3,000 人各讀十章是 30,000 次，新增內容查詢、個資寫入、作答 RPC 及 outbox 都是零。一般使用者沒有 devmode cookie 時不為閱讀驗管理者
- 管理員頁面共用一次唯讀身分與 admins 查驗。每次大節、精選和切回分頁的驗權另計。若 3,000 次管理者直達且讀完整章、各開一組精選，基護共有 3,000 ×（1＋2＋1）＝12,000 次驗權，行政為 3,000 ×（1＋6＋1）＝24,000 次，每次各讀一次 Auth 與 admins。重新切回分頁或失敗重試另計。內容與詳解走靜態資料
- DB-3 預覽純讀、展開與揭答都不掛個人工具，留言計數、已讀和筆記摘要為零。離開進一般考題後，原計數每批最多 100 個相異題號，3,000 人各開 30 個單批題區約 90,000 次。若有權限者各在 10 個新頁首次揭答，筆記摘要至多另 30,000 次，假設各 100 題約 300 萬個回傳 id。正式題卡與個人功能歸下一包

## 取捨及待審

- 依第 34 節，DEV 有稿時直接進章節，不需手填預覽參數。另設 DEV 專用就緒值，公開的兩個開關維持 false。兩章仍為草稿，不需開庫或先行公開
- 預覽只共用判分、選項與 HAST 核心。試答卡、表格不掛原單篇的個人工具。放大時將表格切到對話框，不保留第二份表格 DOM。章外連結在預覽循 /k 的完整頁退路，避免開可寫個人工具面板。一般單篇與章節題目瀏覽維持原工具
- 首屏為第一大節，點後方目錄依序載入到目標，再定位。先以兩章驗收，尚未對未交辦的 397、400 做長章效能量測。完整題庫指定題補卡、作答共用及正式存檔留第 35 節。跨章入口可展開對應題組，正式刷題／PDF 的全頁跨章勾選同步仍待 R3
- 請 A 複核權限、回應與背景停寫，站長看過兩章後再定稿。行政「護理行政管理現況與未來趨勢」沿用形象段的護理改革條目，仍待補強確認

## 同步的網站說明

- `docs/網站/同步/只存這台裝置的資料.md` 說明試答與續讀不寫入
- `docs/網站/基本運作/架構.md` 說明私稿產生流程與伺服器驗權
- `docs/網站/基本運作/登入.md` 說明背景同步暫停範圍
- `docs/網站/導覽/目錄.md` 記錄零題小節和跨章題數
- `docs/網站/導覽/返回規則.md` 記錄題組回原節
- `docs/網站/管理/DEV模式.md` 更新入口與舊書籤轉址
- `docs/網站/閱讀/章節頁.md` 說明讀取、練習和舊版退路
- `docs/網站/題目/題數口徑.md` 說明精選不重算

## 驗收

- `node scripts/check-chapter-reading.mjs --baseline` 26 章 1,860＋543 次、聯集 2,182 題、316 引用、CBC 三錨七表通過，放行 0 章，無警告
- `node scripts/test-chapter-reading.mjs` 36/36，`node scripts/test-chapter-reading-access.mjs` 12/12
- `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:3581 NEXT_PUBLIC_SUPABASE_ANON_KEY=local-test NODE_OPTIONS=--max-old-space-size=6144 pnpm build` 通過 2,243/2,243 頁，有既有 ::highlight 樣式警告
- 上述建置後跑 `node scripts/test-chapter-reading-http.mjs --shots`。兩章 HTML、RSC、分段摘要、30 題題號與詳解、梯次篩選、題組定位、舊入口和空稿均通過。訪客、僅有 DEV cookie、一般會員和未開 DEV 的管理員看舊版，私稿 API 拒絕未授權請求。預覽回應 private, no-store 且無 Set-Cookie。未在瀏覽器靜態檔或搜尋索引找到受測私稿識別值
- 本機使用 Auth、admins 與題組 D1 替身，未驗正式帳號登入或遠端 Worker。一般頁預取遇到測試用非 JWT 憑證會記錄 getClaims 警告並降為匿名。預覽依 getUser 與 admins 替身做權限測試。替身只收到 GET，舊版另讀 content_edits
- 透過 `scripts/shot.mjs --out docs/specs/reports` 驗 21 個 Chrome 畫面。兩章載完整後分別 10、11 張表格，放大時無重複 ID，章內錨點均有目標，選答、展開詳解、收合重開和題組上一頁定位通過。預覽監測無 Storage 寫入、非 GET fetch、重複 ID、水平溢出、瀏覽器錯誤或例外。手機為 390 寬模擬，尚未驗實機
- `pnpm lint` 0 錯誤，既有 e3-zero-check 四則及 table-merge 一則警告。`npx tsc --noEmit` 通過。`node scripts/check-ui.mjs` 無增加，兩組深色宣告一致
- `node scripts/supabase-usage-audit.mjs --strict` 通過，9 檔 65 處既有呼叫，個人 43、管理 22、內容 0，沒有新增查詢位置
- `node scripts/docs-sync-check.mjs` 85 頁，3 項舊文件缺對應程式，為 docs/知識庫 下的 c3-30-gemini、c3-community-gemini、c3-gemini-技能。已同步上列八頁

## 截圖

電腦 1440 寬，手機 390 寬。另附 [391 空稿](cr-r2-empty.png)

|章|主題|電腦全章|作答詳解|題組返回|手機首屏|手機作答|
|---|---|---|---|---|---|---|
|390|淺色|[全章](cr-r2-390-light-full.png)|[詳解](cr-r2-390-light-answer.png)|[返回](cr-r2-390-light-return.png)|[首屏](cr-r2-390-light-mobile.png)|[作答](cr-r2-390-light-mobile-answer.png)|
|390|深色|[全章](cr-r2-390-dark-full.png)|[詳解](cr-r2-390-dark-answer.png)|[返回](cr-r2-390-dark-return.png)|[首屏](cr-r2-390-dark-mobile.png)|[作答](cr-r2-390-dark-mobile-answer.png)|
|403|淺色|[全章](cr-r2-403-light-full.png)|[詳解](cr-r2-403-light-answer.png)|[返回](cr-r2-403-light-return.png)|[首屏](cr-r2-403-light-mobile.png)|[作答](cr-r2-403-light-mobile-answer.png)|
|403|深色|[全章](cr-r2-403-dark-full.png)|[詳解](cr-r2-403-dark-answer.png)|[返回](cr-r2-403-dark-return.png)|[首屏](cr-r2-403-dark-mobile.png)|[作答](cr-r2-403-dark-mobile-answer.png)|
