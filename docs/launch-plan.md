# 發布前總規劃（2026-12 底發布）

> 建立：2026-11-13；**2026-12-13 Opus 精簡重整**：舊的進度表、部署版本串、Supabase 窗口紀錄、已完成表搬到 [archive/launch-plan-2026-12-05-to-12-13](archive/launch-plan-2026-12-05-to-12-13.md)（更早的在 [archive/launch-plan-2026-11-to-12-05](archive/launch-plan-2026-11-to-12-05.md)）
> 用途：發布前後的唯一入口——現在在哪、接下來依序做什麼、發布當天怎麼做。**進行中的細項看 [specs/checklist](specs/checklist.md)**，長期功能順序看 [feature-backlog](feature-backlog.md)，交辦流程看 [agent-workflow](agent-workflow.md)
> 原則與已定案的決定在 [decisions](decisions.md)
> 誰更新：A（Opus）每次部署後改第一節「線上版本」與第二節狀態

## 一、現在在哪（2026-12-16）

| 項目 | 狀態 |
|---|---|
| 發布日 | **目標 2027-01-01**；保留既有 **12/20 功能凍結**（12/20 後使用者或測試者提出的新功能與改善由 A 另行確認安排） |
| 線上版本 | **edfdc807**（12-16：第 13 節 E3 修正——離線登出保留登入、關知識面板保留作答、收藏離線重試、sys 篩選保留、離開對話框平板同列、模擬考承接時間固定臺灣時區、回報後清單更新；連同段落筆記按鈕、系統頁、隱私頁與設定頁文字小改；合併 `833872dd`）；考場站 **457f242f**；前一版 dc06933b（12-15 深夜：AI 用量跟帳號走、螢光 bad_target、NoteBody 渲染、E3-2／3／5／8 修正）。更早的版本串見 git 歷史與封存檔 |
| main 已合併、未部署 | 12-16 知識頁刪 12 處國內課本頁碼（9 篇，已重建知識庫資料）；changelog 12-16 兩筆；**交辦第 16 節 E3-14 修正 6 項**（`611a134d`：科目頁登出不畫空條、搜尋包走快取、題號框、深色錯題數、範圍外方格、設定與回報連結） |
| 等 A 審、合併 | 無 |
| 發布前檢查 | [checklist](specs/checklist.md) 第一節（發布前要做完）、第二節（發布前檢查）；發布後項目在第四節。4B 必修、B04 流量限制 12-15 已完成 |
| 硬碟空間 | 約 **9.3 GiB**（12-16 下午；部署前要 ≥ 9 GB，先刪 `.next`、`.open-next`） |
| 製作中 | Astra：**E3-0 重測**（12-16 進行中，正式站；跑完才部署 main）；E3-6 已完成（B09 → 交辦第 18 節）；第 16 節已合併待部署；之後 B09、E3-13；C-3 Gemini 30 包已跑完（12-16），待 A 判讀後交製作者改；E3 進度見 [e3-分階段測試](specs/e3-分階段測試.md) 第四節 |
| 正式網址 | `quiz.rnhighpass.com`；封測期間 noindex（第四節發布當天拿掉） |
| 資料庫 | Supabase 18 MB（上限 500 MB），migration 到 0030；D1 notes 到 0004；筆記在 D1、AI 不經伺服器，都不增加 Supabase 用量（[capacity-tiers](specs/capacity-tiers.md)） |
| 已上線的大項 | S1 題目靜態化、D 線國考模式、R1–R3 總檢查與修正、W1 錯題標記、作答事件化（0028）、U1 個人筆記（四種來源）與題目 AI 問答、G-1 訪客臨時測驗、39 疾病索引、F-1 整卷作答方式 |
| 交辦方式 | Opus（A）規劃審核，可小改文案／文件／單行設定；程式與測試主力交 Codex Astra（最高 high，每 session 1～2 任務）；Neon 只派可等額度重置的任務；Duet／Muse 輪流（共用一個測試帳號）；提示詞在 [交辦提示詞](specs/交辦提示詞.md) |

## 二、接下來（依序）

已完成（12-13～12-14，明細見 [封存清單](archive/docs-2026-12/checklist-2026-12-14.md)）：筆記第一～三階段、題目 AI 正式公開（`decd8b08`，`CSP_ENFORCE = true`）、Neon 三條合併（C-2／TM／趨勢）、Duet UT-0～2、TM-22、F-3c 與 UI 一致性

| # | 什麼時候 | 誰 | 做什麼 | 狀態 |
|---|---|---|---|---|
| 7 | 進行中 | A → Astra／Duet／Muse | **E-3 分階段測試**：剩 E3-6（進行中）、E3-0 重測、E3-13、E3-14 回歸、E3-10 實機（[e3-分階段測試](specs/e3-分階段測試.md)）→ 修；**C-3** Gemini 結果判讀 → 改知識頁 | 🔄 |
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

**發布當天**

1. **清空更新紀錄**：`src/data/changelog.ts` 的舊項目全部刪掉，只留一筆「正式上線」（使用者 12-08 決定；更新橫條會對回訪的人顯示這一筆）
2. **確認筆記與 AI 公開狀態**：
   - 個人筆記四種來源（`question`、`kb`、`table`、`free`）已於 `7dcd4065` 正式公開；題目 AI（`AI_PUBLIC`、`AI_SCOPE_PUBLIC.question`）與 `CSP_ENFORCE = true` 已核准於下一個版本提前開啟
   - 知識庫／表格 AI 與螢光筆未驗收前維持 `false`（12-15 使用者拍板：發布時先不開，修好並由 Astra 重測後再開）
3. **拿掉 noindex**：`next.config.ts` 的 `X-Robots-Tag` 那一行，並刪除 `public/_headers`（ab3467a 加的）
4. 部署（主站 `pnpm cf:deploy`；如有變動再部署考場站 `pnpm cf:deploy:exam`）→ 確認：
   - `curl -sI https://quiz.rnhighpass.com` **沒有** `x-robots-tag`
   - `curl -sI https://rnhighpass-quiz.jimmyni312.workers.dev` 與 `curl -sI https://exam.rnhighpass.com` **仍維持** `x-robots-tag: noindex, nofollow`（由 `src/proxy.ts` 動態加上），且 `https://exam.rnhighpass.com/robots.txt` 回傳 `Disallow: /`
5. Search Console 送出網站地圖 `https://quiz.rnhighpass.com/sitemap.xml`（rnhighpass.com 網域已驗證）
6. 多保命網站加連結、貼文公開

**發布後第 1、3、7 天**：Supabase Database size 與 Egress、D1 用量、Cloudflare CPU 與錯誤

## 四、紀錄在哪

12-13 以前的部署版本串、批次 3～30、Supabase 窗口（0013–0028）與容量追查都在 [封存檔](archive/launch-plan-2026-12-05-to-12-13.md) 與 git 歷史；功能摘要見 [feature-backlog](feature-backlog.md) 第五節
