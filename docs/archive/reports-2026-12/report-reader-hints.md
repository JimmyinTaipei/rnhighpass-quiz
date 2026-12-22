# 讀本章白底與常駐提示精簡

從 main fc02fef9 建立 astra-reading-hints。只調整指定範圍，不改全站字級、操作名稱或計數邏輯。未部署。

| 畫面 | 調整及驗收 | 截圖 |
|---|---|---|
| 讀本章 | ReadingFrame 只在手機有讀本內容時套用卡片底色。ChapterReader 用白底內嵌樣式，本章和本節考題改淡底。ChapterTrendBar 合併為「本章題目共 62 題，不含跨章收錄」，數字依每章歷年總數產生。保留範圍、含跨章與動態篩選結果。 | [手機](reader-hints-read-390.png) · [深色](reader-hints-read-390-dark.png) · [桌機](reader-hints-read-1440.png) |
| 看考題 | 保留原頁底與範圍列 | [手機](reader-hints-exam-390.png) |
| 知識庫搜尋 | SearchBox 只在 knowledge 範圍隱藏可見標籤，保留讀屏標籤，輸入框提示「知識庫・疾病、藥物、檢驗…」。搜尋參數與其他頁不變。 | [首頁](reader-hints-learn-390.png) · [分類](reader-hints-cat-390.png) · [桌機](reader-hints-learn-1440.png) |
| 知識文章 | ExamPresenceHeader 移除段落練習說明，保留出處、題數與依章節對照 | [手機](reader-hints-kb-390.png) · [桌機](reader-hints-kb-1440.png) |
| 科目 | ChapterGrid 直接移除跨章說明，沒有新增首次提示或偏好記錄 | [手機](reader-hints-sub-390.png) · [桌機](reader-hints-sub-1440.png) |

question-sets.ts 刪除兩個廢棄文案常數。scripts/test-ut2.ts 改驗實際主章與跨章題數文字。同步設計規範、元件橫向比較、搜尋、章節頁、考頻與趨勢及題數口徑文件。

獨立 Chrome，scripts/shot.mjs --base http://localhost:3500 --out docs/specs/reports。390×844 與 1440×900 未登入首屏共 11 張，無 Chrome 例外或 console error。部分截圖有本機編譯標記，帳號相關按鈕可能尚在載入，未測登入及真機。

node scripts/test-ut2.ts、修改檔 ESLint、npx tsc --noEmit --incremental false 通過。check-ui 無增加，Supabase strict 通過，docs-sync-check 直接對應文件均已同步。無新增查詢或儲存，3,000 人新增讀寫為 0。已關閉 dev server 並移除 .next。
