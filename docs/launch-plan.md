# 發布前總規劃（2026-12 底發布）

> 建立：2026-11-13；**2026-12-13 Opus 精簡重整**：舊的進度表、部署版本串、Supabase 窗口紀錄、已完成表搬到 [archive/launch-plan-2026-12-05-to-12-13](archive/launch-plan-2026-12-05-to-12-13.md)（更早的在 [archive/launch-plan-2026-11-to-12-05](archive/launch-plan-2026-11-to-12-05.md)）
> 用途：發布前後的唯一入口——現在在哪、接下來依序做什麼、發布當天怎麼做。**進行中的細項看 [specs/checklist](specs/checklist.md)**，長期功能順序看 [feature-backlog](feature-backlog.md)，交辦流程看 [agent-workflow](agent-workflow.md)
> 原則與已定案的決定在 [decisions](decisions.md)
> 誰更新：A（Opus）每次部署後改第一節「線上版本」與第二節狀態

## 一、現在在哪（2026-12-16）

| 項目 | 狀態 |
|---|---|
| 發布日 | **12-25 私下分享**（聖誕禮物：朋友私訊才給網址，不公開貼文；已有身邊朋友在用）→ **12-31 晚上做發布當天的切換**（noindex、changelog、多保命網站連結，不必卡在 1-01 零點）→ **2027-01-01 公開宣布**（使用者 12-16 決定）；保留既有 **12/20 功能凍結**（12/20 後使用者或測試者提出的新功能與改善由 A 另行確認安排） |
| 線上版本 | **9927627d**（12-17：**題目留言公開**（`COMMENTS_PUBLIC = true`，E3-15 甲重測 17/17 後使用者決定）、更新紀錄一筆；commit `37019432`）；前一版 8d241700（12-17：E3-15 甲回報修正——留言後台加「已刪除」「處理紀錄」分頁、總數分現有／累計、待審不再顯示「已發布」、側欄數字即時更新；仍 DEV；D1 notes **0008** 已套；commit `b40cc055`）；前一版 d3f56500（U3c 留言先公開，DEV，D1 0007）；更早 **2d9b680a**（12-16 深夜：U3b 留言第二版（分頁、有幫助、檢舉、回覆通知、類型、置頂）、側欄留言管理與待處理數字，仍 DEV；D1 notes **0006** 已套；合併 `deb62284`）；前一版 28741f54（U3 題目留言上 DEV（`COMMENTS_PUBLIC = false`）、`/admin` 管理首頁與 `/admin/comments` 批次審核；D1 notes **0005** 已套；合併 `718e8a0f`）；前一版 0ee3ded1（分享縮圖）；更早 1ffdc434（12-16 深夜：**知識頁與比較表問 AI 公開**（`AI_SCOPE_PUBLIC.kb／table = true`，使用者決定）；交辦第 19 節舊分頁 chunk 404 改顯示「網站已更新」＋重新整理；合併 `4ac1239f`）；考場站 **7ff1ffef**（同一修正）；前一版 e5fb4a1e（12-16 晚：**知識頁螢光筆公開**（`highlight = true`）；交辦第 18 節——B09 收藏本返回位置、AI 公式反引號、母標題問 AI（DEV）、考選部答案只在有落差時提、/plan 範圍外讀屏；合併 `21b6cdfe`）；更早 ce7a9d56（12-16：E3-14 修正 6 項、知識頁課本頁碼）。更早見 git 歷史與封存檔 |
| main 已合併、未部署 | 無 |
| 等 A 審、合併 | 無 |
| 發布前檢查 | [checklist](specs/checklist.md) 第一節（發布前要做完）、第二節（發布前檢查）；發布後項目在第四節。4B 必修、B04 流量限制 12-15 已完成 |
| 硬碟空間 | 約 **9 GB**（12-16 晚部署後刪 `.next`；部署前要 ≥ 9 GB，先刪 `.next`、`.open-next`） |
| 製作中 | E3-0、E3-6、E3-14 回歸 12-16 都完成；第 18 節已部署；E3-13、交辦第 19 節（chunk 404 出口＋E3-14 A1～A3）12-16 都完成並部署；Neon high：交辦第 17 節 C-3 修正 28 條（等額度重置）；`kb`／`table` 問 AI 12-16 深夜已公開 |
| 正式網址 | `quiz.rnhighpass.com`；封測期間 noindex（第四節發布當天拿掉） |
| 資料庫 | Supabase 18 MB（上限 500 MB），migration 到 0030；D1 notes 到 0006；筆記在 D1、AI 不經伺服器，都不增加 Supabase 用量（[capacity-tiers](specs/capacity-tiers.md)） |
| 已上線的大項 | S1 題目靜態化、D 線國考模式、R1–R3 總檢查與修正、W1 錯題標記、作答事件化（0028）、U1 個人筆記（四種來源）與題目 AI 問答、G-1 訪客臨時測驗、39 疾病索引、F-1 整卷作答方式 |
| 交辦方式 | Opus（A）規劃審核，可小改文案／文件／單行設定；程式與測試主力交 Codex Astra（最高 high，每 session 1～2 任務）；Neon 只派可等額度重置的任務；Duet／Muse 輪流（共用一個測試帳號）；提示詞在 [交辦提示詞](specs/交辦提示詞.md) |

## 二、接下來（依序）

已完成（12-13～12-14，明細見 [封存清單](archive/docs-2026-12/checklist-2026-12-14.md)）：筆記第一～三階段、題目 AI 正式公開（`decd8b08`，`CSP_ENFORCE = true`）、Neon 三條合併（C-2／TM／趨勢）、Duet UT-0～2、TM-22、F-3c 與 UI 一致性

| # | 什麼時候 | 誰 | 做什麼 | 狀態 |
|---|---|---|---|---|
| 7 | 進行中 | A → Astra／Duet／Muse | **E-3 分階段測試**：E3 只剩 E3-10 實機（使用者）；E3-15 留言甲、乙 12-17 都通過（[e3-分階段測試](specs/e3-分階段測試.md)）→ 修；**C-3** Gemini 結果判讀 → 改知識頁 | 🔄 |
| 8 | 12/20 | A | **功能凍結**（保留原規定；12/20 後新需求／改善與第四、五階段 DEV 製作由 A 另行確認安排） | ⬜ |
| 9 | 凍結後／不擋發布 | Astra（E3-0 重測） | **筆記第四階段**（`K3-b0`～`b4` 知識庫螢光筆）與 **第五階段**（`U2-c0`～`c4` 知識庫與表格 AI）都已部署 DEV；E3-0 重測過了才決定開 `highlight`／`kb`／`table` | ⬜ |
| 10 | 2027-01-01 目標 | 使用者＋A | **正式發布**（依第三節清單；依各階段驗收結果開啟對應 `NOTES_SCOPE_PUBLIC`／`AI_SCOPE_PUBLIC`） | ⬜ |

使用者隨時可以做：電腦版走一遍正式站、手機自己看一下；問題走站內「問題回報」或 [test-walkthrough](test-walkthrough.md)

**不擋發布的小尾巴**（有空再做）：B-3 章節段落對照 6 節待確認（`specs/c1/unmapped.md` 第四節）；D-4 後台改題同時存會互蓋（只有站長一人）；topics 表下次有 migration 時順手 `cluster`＋`reindex`（約省 1.5 MB）；P3 的 `--from-supabase` 選項發布一週後移除

## 三、發布

**發布前檢查**

1. 封測與 Duet 測試回報的錯已修
2. Supabase Auth 的 Redirect URL 含 `https://quiz.rnhighpass.com/**`、workers.dev、預覽網址
3. 隱私頁和實際收集的資料一致（目標、進度、上次位置）
4. 手機實機：iOS Safari、Android Chrome 各走一次「做題 → 錯題本 → 知識頁 → 表格 → 國考目標」（使用者自己測）
5. 每日備份有在跑（R2 有前一天的檔）

**發布當天**（12-31 晚上做，1-01 公開宣布）

1. **清空更新紀錄**：`src/data/changelog.ts` 的舊項目全部刪掉，只留一筆「正式上線」（使用者 12-08 決定；更新橫條會對回訪的人顯示這一筆）
2. **確認筆記與 AI 公開狀態**：
   - 個人筆記四種來源（`question`、`kb`、`table`、`free`）已於 `7dcd4065` 正式公開；題目 AI（`AI_PUBLIC`、`AI_SCOPE_PUBLIC.question`）與 `CSP_ENFORCE = true` 已核准於下一個版本提前開啟
   - 螢光筆 12-16 已公開（`e5fb4a1e`）；知識庫／表格 AI 12-16 深夜公開（`1ffdc434`）
3. **拿掉 noindex**：`next.config.ts` 的 `X-Robots-Tag` 那一行，並刪除 `public/_headers`（ab3467a 加的）
4. 部署（主站 `pnpm cf:deploy`；如有變動再部署考場站 `pnpm cf:deploy:exam`）→ 確認：
   - `curl -sI https://quiz.rnhighpass.com` **沒有** `x-robots-tag`
   - `curl -sI https://rnhighpass-quiz.jimmyni312.workers.dev` 與 `curl -sI https://exam.rnhighpass.com` **仍維持** `x-robots-tag: noindex, nofollow`（由 `src/proxy.ts` 動態加上），且 `https://exam.rnhighpass.com/robots.txt` 回傳 `Disallow: /`
5. Search Console 送出網站地圖 `https://quiz.rnhighpass.com/sitemap.xml`（rnhighpass.com 網域已驗證）
6. 多保命網站加連結、貼文公開

**發布後第 1、3、7 天**：Supabase Database size 與 Egress、D1 用量、Cloudflare CPU 與錯誤

## 四、紀錄在哪

12-13 以前的部署版本串、批次 3～30、Supabase 窗口（0013–0028）與容量追查都在 [封存檔](archive/launch-plan-2026-12-05-to-12-13.md) 與 git 歷史；功能摘要見 [feature-backlog](feature-backlog.md) 第五節
