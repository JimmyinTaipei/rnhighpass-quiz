# 發布前總規劃（2026-12 底發布）

> 建立：2026-11-13；**2026-12-13 Opus 精簡重整**：舊的進度表、部署版本串、Supabase 窗口紀錄、已完成表搬到 [archive/launch-plan-2026-12-05-to-12-13](archive/launch-plan-2026-12-05-to-12-13.md)（更早的在 [archive/launch-plan-2026-11-to-12-05](archive/launch-plan-2026-11-to-12-05.md)）
> 用途：發布前後的唯一入口——現在在哪、接下來依序做什麼、發布當天怎麼做。**進行中的細項看 [specs/checklist](specs/checklist.md)**，長期功能順序看 [feature-backlog](feature-backlog.md)，交辦流程看 [agent-workflow](agent-workflow.md)
> 原則與已定案的決定在 [decisions](decisions.md)
> 誰更新：A（Opus）每次部署後改第一節「線上版本」與第二節狀態

## 一、現在在哪（2026-12-22）

| 項目 | 狀態 |
|---|---|
| 發布日 | **12-25 私下分享**（當天發聖誕貼文，留言的人私訊給網址，網址不公開貼）→ **12-31 晚上做發布當天的切換**（noindex、changelog、多保命網站連結，不必卡在 1-01 零點）→ **2027-01-01 公開宣布**（使用者 12-16 決定）；**到 12-25 為止審過就可以直接切正式；12-26 起每次更新都先上預覽站，AI 與使用者都看過才切正式**（12-22 使用者改，見 [decisions](decisions.md)）；保留既有 **12/20 功能凍結**（12/20 後使用者或測試者提出的新功能與改善由 A 另行確認安排） |
| 線上版本 | **f41a7744**（12-24 下午，main `981e391f`：章節頁直接下載多保命 PDF；多保命網站同日 47e792ee 換新兩套 PDF 827 份，晚上 0bea67f6 改預設 110–115 年、加下載次數）；前一版 dbc83818（12-23 晚，main `afb602a4`：134，考題頁返回、刷題設定底部列、出題載入畫面、作答列固定）；前一版 0a0e418b（12-23 晚，main `22382111`：131，11 個知識頁補現行做法＋8 題詳解補正）；前一版 ffd61f4e（12-23 下午，main `a23cd27f`：詳解修正三批 719 題（128～130），其中 6 題還原題幹或選項）；前一版 a60c7c13（12-23 上午，main `b006999b`：詳解修正 340 題、知識頁與比較表最新規定、登入後頁面修正 8 項、登入後回到原段、首頁背景）；前一版 6daebec0（12-22 晚，main `0dab5df9`：114 怎麼開始、117 詳解修正 392 題、國考章節趨勢間距）；前一版 d125a56c（12-22 下午，main `a430769a`：110 列表標籤、112 詳解修正 504 題、115 標題精簡 213 筆、116 全站小字精簡）；前一版 173a66eb（12-22 中午，main `d4ba099b`：章節頁 11 科 162 章全部開放、94／105 閱讀與作答介面、題庫詳解修正 130 題、健檢修正 17 項）；前一版 5d53e509（12-20 晚，main `1d48812c`：章節頁 R6＋R7、科目卡第二版、檢驗頁 1～8 輪、摘要重寫、「舊考點」改名「考點總覽」）；前一版 983b5f50（12-20 深夜：章節頁 R1＋R2（DEV 才看得到 `/chapters/390`、`403`）、知識頁拿掉課本出處 116 檔、C-2／C-3 待確認 10 條、知識頁頁首工具列靠右；main `f18cdd7e`；使用者看過預覽後切正式，可當 12/23 那次）；前一版 8616c25b（12-20 晚：章節閱讀樣章 DEV 預覽頁 `/dev/chapter-sample/390`、`403`，只有管理者＋DEV 看得到；main `038b2915`）；前一版 27fb8839（12-20：C-3 知識頁修正 28 條、拿掉草稿標記、螢光筆暫停、章節閱讀開關骨架 F1＋F2（入口關著）；main `eb737fee`；資料庫不變）；前一版 7e69937f（12-17：交辦第 24 節走站回饋 13 項——知識頁頁首四個同列、小測驗單題看答案、手機章節頁／科目頁／歷年考題排版；合併 `099b0ed0`）；前一版 9927627d（12-17：**題目留言公開**（`COMMENTS_PUBLIC = true`，E3-15 甲重測 17/17 後使用者決定）、更新紀錄一筆；commit `37019432`）；前一版 8d241700（12-17：E3-15 甲回報修正——留言後台「已刪除」「處理紀錄」分頁、總數分現有／累計；D1 notes **0008**）；更早 d3f56500（U3c，D1 0007）、2d9b680a（U3b，D1 0006）、28741f54（U3，D1 0005）、1ffdc434（知識頁與比較表問 AI 公開）、e5fb4a1e（知識頁螢光筆公開）；考場站 **7ff1ffef**。更早見 git 歷史與封存檔 |
| main 已合併、未部署 | 沒有；考場站（7ff1ffef）還沒更新，使用者 12-22 定 12/25 後再做 |
| 等 A 審、合併 | 無 |
| 發布前檢查 | [checklist](specs/checklist.md) 第一節（發布前要做完）、第二節（發布前檢查）；發布後項目在第四節。4B 必修、B04 流量限制 12-15 已完成 |
| 硬碟空間 | 約 **17 GB**（12-24 下午，已刪建置檔；部署前要 ≥ 9 GB，先刪 `.next`、`.open-next`，各約 1.6 GB） |
| 製作中 | 無詳解修正在做；E3 只剩 E3-10 實機（使用者） |
| 正式網址 | `quiz.rnhighpass.com`；封測期間 noindex（第四節發布當天拿掉） |
| 資料庫 | Supabase 18 MB（上限 500 MB），migration 到 0030；D1 notes 到 0008；筆記在 D1、AI 不經伺服器，都不增加 Supabase 用量（[capacity-tiers](specs/capacity-tiers.md)） |
| 已上線的大項 | S1 題目靜態化、D 線國考模式、R1–R3 總檢查與修正、W1 錯題標記、作答事件化（0028）、U1 個人筆記（四種來源）與題目 AI 問答、G-1 訪客臨時測驗、39 疾病索引、F-1 整卷作答方式、知識／表格 AI（12-16；螢光筆 12-16 公開、12-19 暫停，知識庫大調整完再開）、題目留言 U3～U3c（12-17 公開） |
| 交辦方式 | Opus 5.6（A）規劃審核，日常 medium、收尾與碰資料的審查 high；程式與測試主力交 Codex Astra（最高 high，每 session 1～2 任務），額度不夠時另開 Opus 5.6 medium 製作對話；醫學內容交 Neon high（只派可等額度重置的任務）；各檔位見 [agent-workflow 第一節](agent-workflow.md)；Duet／Muse 輪流（共用一個測試帳號）；提示詞在 [交辦提示詞](specs/交辦提示詞.md) |

## 二、接下來（依序）

已完成（12-13～12-14，明細見 [封存清單](archive/docs-2026-12/checklist-2026-12-14.md)）：筆記第一～三階段、題目 AI 正式公開（`decd8b08`，`CSP_ENFORCE = true`）、Neon 三條合併（C-2／TM／趨勢）、Duet UT-0～2、TM-22、F-3c 與 UI 一致性

| # | 什麼時候 | 誰 | 做什麼 | 狀態 |
|---|---|---|---|---|
| 7 | 進行中 | A → Astra／Duet／Muse | **E-3 分階段測試**：E3 只剩 E3-10 實機（使用者）；E3-15 留言甲、乙 12-17 都通過（[e3-分階段測試](specs/e3-分階段測試.md)）→ 修；**C-3** Gemini 結果判讀 → 改知識頁 | 🔄 |
| 8 | 12/20 | A | **功能凍結**（保留原規定；12/20 後新需求／改善與第四、五階段 DEV 製作由 A 另行確認安排） | ⬜ |
| 9 | 12-16～12-17 | Astra | **筆記第四、五階段**（知識庫螢光筆、知識庫與表格 AI）12-16 公開；**題目留言**（U3～U3c）12-17 公開 | ✅ |
| 10 | 2027-01-01 目標 | 使用者＋A | **正式發布**（依第三節清單；筆記、AI、留言已公開；螢光筆暫停到知識庫大調整完） | ⬜ |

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
   - 螢光筆 12-16 已公開（`e5fb4a1e`），**12-19 使用者決定暫停**（`highlight: false`）：發布前關，知識庫大調整（章節閱讀、Muse＋Gemini 擴充檢驗頁等）完成後才開；知識庫／表格 AI 12-16 深夜公開（`1ffdc434`）；題目留言 12-17 公開（`9927627d`，`COMMENTS_PUBLIC = true`）
3. **正式站開放收錄**：分支 `opus-launch-0101` 已備好（12-30）。`next.config.ts` 與 `public/_headers` 改成只對 workers.dev（含預覽網址）與 `exam.rnhighpass.com` 加 noindex。**不可以整行、整檔刪掉**：`/learn/<slug>`、sitemap 與靜態檔不經過 `src/proxy.ts`，刪掉後 workers.dev 的知識頁會被收錄
4. 部署（主站 `pnpm cf:deploy`；如有變動再部署考場站 `pnpm cf:deploy:exam`）→ 確認：
   - `curl -sI https://quiz.rnhighpass.com` **沒有** `x-robots-tag`
   - `curl -sI https://rnhighpass-quiz.jimmyni312.workers.dev` 與 `curl -sI https://exam.rnhighpass.com` **仍維持** `x-robots-tag: noindex, nofollow`，知識頁 `/learn/accreditation-evaluation` 也要各查一次，且 `https://exam.rnhighpass.com/robots.txt` 回傳 `Disallow: /`
5. Search Console 送出網站地圖 `https://quiz.rnhighpass.com/sitemap.xml`（rnhighpass.com 網域已驗證）
6. 多保命網站加連結、貼文公開；同時上線換好前言的兩套 PDF 清單（交辦第 133 節，12/29～30 先把檔案傳上 R2，當晚只切清單）

**發布後第 1、3、7 天**：Supabase Database size 與 Egress、D1 用量、Cloudflare CPU 與錯誤

## 四、紀錄在哪

12-13 以前的部署版本串、批次 3～30、Supabase 窗口（0013–0028）與容量追查都在 [封存檔](archive/launch-plan-2026-12-05-to-12-13.md) 與 git 歷史；功能摘要見 [feature-backlog](feature-backlog.md) 第五節
