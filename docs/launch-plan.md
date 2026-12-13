# 發布前總規劃（2026-12 底發布）

> 建立：2026-11-13；**2026-12-13 Opus 精簡重整**：舊的進度表、部署版本串、Supabase 窗口紀錄、已完成表搬到 [archive/launch-plan-2026-12-05-to-12-13](archive/launch-plan-2026-12-05-to-12-13.md)（更早的在 [archive/launch-plan-2026-11-to-12-05](archive/launch-plan-2026-11-to-12-05.md)）
> 用途：發布前後的唯一入口——現在在哪、接下來依序做什麼、發布當天怎麼做。**進行中的細項看 [specs/checklist](specs/checklist.md)**，長期功能順序看 [feature-backlog](feature-backlog.md)，交辦流程看 [agent-workflow](agent-workflow.md)
> 原則與已定案的決定在 [decisions](decisions.md)
> 誰更新：A（Opus）每次部署後改第一節「線上版本」與第二節狀態

## 一、現在在哪（2026-12-13）

| 項目 | 狀態 |
|---|---|
| 發布日 | **目標 2027-01-01**；保留既有 **12/20 功能凍結**（12/20 後使用者或測試者提出的新功能與改善由 A 另行確認安排） |
| 線上版本 | **577fa546**（12-13：U2a AI 問答存進筆記（dev mode）、F-3b 科目色、39-B2）；前一版 6c5b0f77（G-1b 訪客臨時測驗）。更早的版本串見封存檔 |
| main 已合併、未部署 | U2a-2（問 AI 提示詞修正）、筆記與 AI 第一階段（`L-1`, `N-2a`～`N-2d`，所有公開開關維持 `false`）、Duet 修正（`UT-0`～`UT-2`）、C-2 知識頁（95 篇 310 條）、TM-1～3 表格合併（+26 對）、國考趨勢頁 `/exams/trends` |
| 等 A 審、合併 | 無（Neon 三條已於 12-13 合併 `main`；C-2 64 條清單留週二 Opus 複核） |
| 硬碟空間 | 目前剩約 **4.5 GB**（部署需 ≥ 9 GB）；**暫緩部署**，待 12-15 審併並移除 `-c`／`-d`／`-s1` 三個 worktree 釋出空間後再部署 |
| 製作中 | 無進行中分支；下一步依序為 12-15 審併 Neon 三條（釋出空間＋部署）→ 筆記第二階段（`U1-b0`～`U1-b5`） |
| 正式網址 | `quiz.rnhighpass.com`；封測期間 noindex（第四節發布當天拿掉） |
| 資料庫 | Supabase 18 MB（上限 500 MB），migration 到 0028；筆記在 D1、AI 不經伺服器，都不增加 Supabase 用量（[capacity-tiers](specs/capacity-tiers.md)） |
| 已上線的大項 | S1 題目靜態化、D 線國考模式、R1–R3 總檢查與修正、W1 錯題標記、作答事件化（0028）、U1 個人筆記與 U2a AI 問答（dev mode）、G-1 訪客臨時測驗、39 疾病索引、F-1 整卷作答方式 |
| 交辦方式 | Opus 規劃審核；內容交 Neon high；Duet 修正規劃交 Neon，其餘程式交 Codex Astra（最高 high）；提示詞在 [交辦提示詞](specs/交辦提示詞.md) |

## 二、接下來（依序）

| # | 什麼時候 | 誰 | 做什麼 | 狀態 |
|---|---|---|---|---|
| 1 | 12-13 完成 | Astra high → A 審 | **筆記與 AI 第一階段**（`L-1`～`N-2d`）→ A 獨立審查通過 → 已合併 `main`（待部署） | ✅ |
| 2 | 12-13 合併／12-15 Opus 複核 | A → Opus | **Neon 三條合併**（`neon-c2` → `neon-tm` → `neon-trends`）＋4 條 2026 法規查證＋靜態匯出＋移除三座 worktree（12-13 已合併 `main`；C-2 64 條清單週二 Opus 複核） | ✅ |
| 3 | 12-13 完成 | Neon high／medium → A 審 | **[Duet 使用者測試修正](specs/duet-ut-2026-12-13.md)**（`UT-0` → `UT-1` → `UT-2`）→ A 獨立審查通過 → 已合併 `main`（待部署） | ✅ |
| 4 | 1 部署後盡早 | 使用者＋A | **第一階段 `L-2` 驗收**：使用者真金鑰實測 U2a、正式站 CSP Console 驗證（決定 `CSP_ENFORCE`）、18 歲與條款拍板 | ⬜ |
| 5 | 2（`neon-c2`/`tm`）與 1 合併後 | Astra／Neon | **筆記第二階段**（`U1-b0`～`U1-b5` 知識庫與表格筆記，[規格](specs/notes-phase-2.md)）→ A 審合併 → 單獨驗收 | ⬜ |
| 6 | 5 之後（視 12/20 進度） | Astra／Neon | **筆記第三階段**（`U1-d1`～`U1-e`, `K3-a`, `U2-d1`～`d2` 自由筆記與背景色，[規格](specs/notes-phase-3.md)；`0002` 已核准）→ A 審合併 → 單獨驗收 | ⬜ |
| 7 | 3、5（及 6）完成部署後 | A → Astra high → Neon medium | **發布前程式檢測**（只記錄，[交辦提示詞](specs/交辦提示詞.md) 第 3 節）→ 修 → **E-3 操作走查**（含全新帳號與 UT 回歸）→ 修 | ⬜ |
| 8 | 12/20 | A | **功能凍結**（保留原規定；12/20 後新需求／改善與第四、五階段 DEV 製作由 A 另行確認安排） | ⬜ |
| 9 | 凍結後／不擋發布 | 待派（DEV 驗收） | **筆記第四階段**（`K3-b0`～`b4` 知識庫螢光筆，待拍板 `0003`）與 **第五階段**（`U2-c0`～`c4` 知識庫與表格 AI，提前 DEV 製作驗收、可延後公開） | ⬜ |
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
2. **開放筆記與 AI 問答**（依各階段驗收結果決定開啟哪些來源；發布前喊暫停就不開）：
   - 題目筆記：`src/lib/notes/config.ts` 的 `NOTES_PUBLIC = true`、`NOTES_SCOPE_PUBLIC.question = true`（若第二／三階段亦驗收完成，一併開啟 `kb`、`table`、`free`）
   - 題目 AI（須先過 `L-2` 驗收）：`src/lib/ai/config.ts` 的 `AI_PUBLIC = true`、`AI_SCOPE_PUBLIC.question = true`；`CSP_ENFORCE` 依正式站 Console 實測結果切換為 `true`
   - 知識庫／表格 AI 與螢光筆未驗收前維持 `false`
3. **拿掉 noindex**：`next.config.ts` 的 `X-Robots-Tag` 那一行，並刪除 `public/_headers`（ab3467a 加的）
4. 部署（主站 `pnpm cf:deploy`；如有變動再部署考場站 `pnpm cf:deploy:exam`）→ 確認：
   - `curl -sI https://quiz.rnhighpass.com` **沒有** `x-robots-tag`
   - `curl -sI https://rnhighpass-quiz.jimmyni312.workers.dev` 與 `curl -sI https://exam.rnhighpass.com` **仍維持** `x-robots-tag: noindex, nofollow`（由 `src/proxy.ts` 動態加上），且 `https://exam.rnhighpass.com/robots.txt` 回傳 `Disallow: /`
5. Search Console 送出網站地圖 `https://quiz.rnhighpass.com/sitemap.xml`（rnhighpass.com 網域已驗證）
6. 多保命網站加連結、貼文公開

**發布後第 1、3、7 天**：Supabase Database size 與 Egress、D1 用量、Cloudflare CPU 與錯誤

## 四、紀錄在哪

12-13 以前的部署版本串、批次 3～30、Supabase 窗口（0013–0028）與容量追查都在 [封存檔](archive/launch-plan-2026-12-05-to-12-13.md) 與 git 歷史；功能摘要見 [feature-backlog](feature-backlog.md) 第五節
