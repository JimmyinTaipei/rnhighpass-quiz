# 第 105 批交接

12-22 Astra 交 Neon／A 審核。依 `git show e972cd1a:docs/specs/交辦提示詞.md` 第 105 節執行。**本次只需審核 105b**。105a 已於 12-21 由主線合併，請保留主線後續章稿、知識索引和放行狀態。

| 順序 | 分支與基底 | 目前狀態 |
|---|---|---|
| 前置 | astra-reading-hints，259f740b | 讀本白底、既有提示精簡，已隨 105a 併入 |
| [105a 閱讀介面與焦點](report-astra-105a.md) | astra-reader-105a 從 259f740b 建立，提交 a86effe8 | 開工時 main e972cd1a 缺前置，後由 0a7a0374 整合。原報告保留交付當時狀態 |
| [105b 歷年考題與作答提示](report-astra-105b.md) | astra-exams-105b 從 a86effe8 建立，提交見該分支 HEAD | 待審。可用 `git diff a86effe8..astra-exams-105b` 檢視 |

## 105a

桌機精細指標的常駐目錄縮短，知識摘要免編號，公開章節的標題可分節回報、筆記與收藏。沿用章節節點鍵，原篇操作仍用原篇鍵。看考題改用讀本連結和單列操作，修正觸控選單的殘留焦點框並保留鍵盤。1440、1024 寬的長目錄控制列 92 → 34 px，完整列 16 → 22，正文各欄圖示中心橫向偏差 0 px。111 項測試通過。完整測量、筆記隔離與跨章返回證據見單包報告。

## 105b

總覽去掉指定副標，單卷瀏覽在答案開關右邊 8 px 提醒「不計入作答紀錄」。整卷練習與仿真國考依舊分流，保留訪客登入限制與重寫警告。一般刷題移除設定常駐說明，保留計時、打亂及操作說明，整卷固定原卷順序且隱藏計時。390 寬一般設定縮短 42 px。測得作答後確認、單向切換、已答與未答統計及跳題，鍵盤與無障礙名稱正確。未改答題、閱卷、保存或同步。未展開第二批全站盤點。

| 代表畫面 | 修改前 | 修改後 |
|---|---|---|
| 長目錄 1024 | [前](astra-105a-long-1024-before.png) | [後](astra-105a-long-1024-after.png) |
| Bevis 表格 1440 | [前](astra-105a-bevis-1440-before.png) | [後](astra-105a-bevis-1440-after.png) |
| 護理的範圍 390 | [前](astra-105a-scope-390-before.png) | [後](astra-105a-scope-390-after.png) |
| 看考題 390 | [前](astra-105a-quiz-390-before.png) | [後](astra-105a-quiz-390-after.png) |
| 單卷瀏覽 1440 | [前](astra-105b-browse-1440-before.png) | [後](astra-105b-browse-1440-after.png) |
| 已有紀錄寫整卷 390 | [前](astra-105b-choice-390-before.png) | [後](astra-105b-choice-390-after.png) |
| 一般刷題設定 390 | [前](astra-105b-settings-390-before.png) | [後](astra-105b-settings-390-after.png) |
| 深色整卷設定 390 | [前](astra-105b-dark-390-before.png) | [後](astra-105b-dark-390-after.png) |
| 作答情形 390 | [前](astra-105b-progress-390-before.png) | [後](astra-105b-progress-390-after.png) |

## 檢查、風險與審核重點

- 105b 收尾共 192 項通過，含重跑的 105a 相關 111 項。兩包的 lint、型別、UI、Supabase strict 及文件同步均退出 0。既有 13 個 lint 警告、3 頁文件缺程式對應。續答測試需本機補 JSON 載入屬性，詳見單包報告。
- 3,000 人瀏覽兩包新增自動讀寫皆 0。105a 主動開筆記、儲存及收藏仍使用原有對應讀寫，105b 不增加查詢。沒有寫正式資料、遷移資料庫或更改放行。
- 僅用 Chrome 與本機模擬帳號。D1 缺 comments 表，留言數未驗。未測真機、正式帳號寫入、完整 PDF、真實送卷與跨裝置同步。一般點擊未重現的藍框情境見 105a 報告。
- 無待使用者決定事項。請 Neon／A 抽查訪客與會員的分流、原卷限制以及作答後切換提醒。本工作樹未自行合併、推送或部署。
