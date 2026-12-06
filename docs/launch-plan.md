# 發布前總規劃（2026-12 底發布）

> 建立：2026-11-13；2026-12-05 夜重新整理（舊版全文：[archive/launch-plan-2026-11-to-12-05](archive/launch-plan-2026-11-to-12-05.md)）
> 用途：發布前後功能調整的唯一入口。接手的模型先讀這份，再讀對應規格
> 狀態標記同 [feature-backlog.md](feature-backlog.md)

## 一、現在在哪（2026-12-05 夜，窗口完成）

| 項目 | 狀態 |
|---|---|
| 發布日 | **最早 12/23–12/25（12/25 當聖誕禮物），最晚 2027-01-01 00:00**；不訂中間的固定日期：一件做完、還有額度就接下一件 |
| 正式網址 | `quiz.rnhighpass.com` 已綁定（workers.dev 與預覽網址照常可用）；線上版本 **c77bbdf5**（12-06：A-1 期中期末模式、B-1 歷年考題頁 /exams、C-1 設定頁與外觀切換；之前 82e025d7） |
| 搜尋收錄 | 封測期間 **noindex**（見第四節，發布當天拿掉） |
| Google 登入 | 品牌已驗證並發布（登入畫面顯示「多保命護理測驗」）、目標對象已改正式版 |
| 網頁 App 名稱 | 「多保命護理測驗」（短名）／「多保命護理測驗網」；下載檔案的網站維持「多保命」 |
| S1 題目靜態化 | P0–P4 全部上線：題目、章節、比較表改讀靜態檔；**改題只要跑 `database/scripts/export_all_static.sh` 再部署**，不用 sync_all |
| D 線 | 全域題目範圍（D-1）、國考模式（D-2～D-4）、既有功能總檢查（QA-1、QA-2）全部上線 |
| 每日備份 | 備份 Worker 每天台北 02:00 寫 R2（保留 30 天），還原 dry-run 驗過 |
| Supabase | **窗口完成（12-05）**：0013、0017–0020 已套，Database size 121 MB → 17 MB；國考目標、上次閱讀、後台改題（content_edits）都已上線 |
| 兩條 Neon 線 | 收工，之後只接修錯；新功能開新對話規劃 |

## 二、接下來（依序）

| # | 什麼時候 | 誰 | 做什麼 |
|---|---|---|---|
| 1 | ✅ 12-05 | Opus | 窗口準備＋套用＋部署 0f7366e4（第三節） |
| 2 | ✅ 12-06 | Opus | 統計「自訂期間」＋返回鍵改成後醫樣式，部署 82e025d7。**之後的修改一律寫規格交其他 AI 做**；發布前可直接切正式（使用者用正式站測） |
| 3 | 窗口後 | 使用者 | **封測**（路徑表見 [test-walkthrough](test-walkthrough.md) 第七節）：邀大學學弟妹（12 月底考試）用正式網址；問題走站內「回報問題」；封測期間只修錯 |
| 4 | 封測期間 | Opus／Neon | 修錯；有額度時做第五節「發布前可加」 |
| 5 | 12/23–1/1 | 使用者＋Opus | **發布**（第四節） |

使用者隨時可以做：電腦版走一遍正式站（[test-walkthrough.md](test-walkthrough.md)）、測試帳號登入、手機自己看一下

## 三、Supabase 窗口（M9）

所有動到正式資料庫結構的變更集中一次做，前後各備份一次、一起驗證。之後盡量不再有改資料庫的功能；真的要有，排在公開前做完

| migration | 內容 | 前提 | 狀態 |
|---|---|---|---|
| `0013_user_last_visit.sql` | 「上次看到哪裡」的表 | 已補 delete policy、grant delete、service_role 讀取 | ✅ 12-05 |
| `0017_drop_user_answers.sql` | 刪 D1 之前的舊作答表 | 使用者已同意刪（12-05）；正式庫沒有函式讀它 | ✅ 12-05 |
| `0018_user_plans.sql` | 國考目標表 | D-2 審過 ✅ | ✅ 12-05 |
| `0019_content_edits.sql` | 後台改題的「待套用修改」 | P2 審過 ✅ | ✅ 12-05 |
| `0020_slim_content.sql` | 刪題目全文等內容表與欄（約 108 MB → 4 MB） | 不必等一週（P3 已無 Supabase 退路，有 down） | ✅ 12-05 |

**12-05 執行紀錄**

1. 交易疊加測試：`database/scripts/test_window_migrations.py`（一個交易依序套 0013→0020＋各自測試，最後 rollback）；套用用 `database/scripts/apply_migration.py <migration> <test>`
2. 套用前備份：R2 `backup/pre-window-2026-12-05.ndjson.gz`（當天 18:30 排程檔的複本）＋本機直連匯出 `/Users/jimmy/Projects/多保命測驗/backups/2026-12-05-pre-window/`（含 user_answers 43 列）；套用後 `backups/2026-12-05-post-window/`
3. **手動觸發備份 Worker 沒做成**：`database/.env` 的 `SUPABASE_SERVICE_ROLE_KEY` 其實是 publishable key（sb_publishable_），secret 只在 Worker 上。之後要本機觸發，使用者要把 secret key 貼進 `workers/backup/.dev.vars`（不進 git）
4. 每支套完的測試全過（0013 6、0017 6、0018 11、0019 13、0020 10），`supabase-usage-audit --strict` 通過
5. 部署 0f7366e4：「我的」頁與側邊欄加「國考目標」、修改目標返回 /plan、統計每日作答跟著期間切換、網頁改題 106-1_BM_042／107-1_BM_033 拉回並匯出；Cloudflare 0 錯誤

**準備（Opus）**

1. 寫 0017：先查 0012／0016 之後的 admin 函式（`admin_site_totals` 等）是否還讀 `user_answers`，有就一起改寫；`src/lib/actions.ts` 刪除資料那行改成表不存在也不報錯，窗口後拿掉
2. 0013 補 delete policy 與 grant delete
3. 0018／0019／0020 在正式庫用交易各跑一次測試檔（ROLLBACK）
4. **國考目標入口**：「我的」頁加一列「國考目標」連 `/plan`（目前只有首頁目標卡，登入後在 0018 前不顯示，所以找不到）；跟窗口後的部署一起上

**窗口當天**

1. 手動觸發備份 Worker 並確認前一天的備份檔
2. 依編號順序套用；每支套完跑該支的驗收與 `node scripts/supabase-usage-audit.mjs --strict`
3. 0020 套完後才能跑瘦身版 `sync_all.py`（新梯次加題目 ID 時才需要）
4. 部署（含國考目標入口）→ 走 D-2～D-4 登入流程、P2 網頁改題 → `pull_web_edits.py` → 匯出
5. 再備份一次；看 Database size 與 Cloudflare 錯誤

沒準備好的那一支延到發布後，其他照做

## 四、發布（M8／F）

**發布前檢查**

1. 窗口已完成、封測回報的錯已修
2. Supabase Auth 的 Redirect URL 含 `https://quiz.rnhighpass.com/**`、workers.dev、預覽網址
3. 隱私頁和實際收集的資料一致（目標、進度、上次位置）
4. 手機實機：iOS Safari、Android Chrome 各走一次「做題 → 錯題本 → 知識頁 → 表格 → 國考目標」（使用者自己測）
5. 每日備份有在跑（R2 有前一天的檔）

**發布當天**

1. **拿掉 noindex**：`next.config.ts` 的 `X-Robots-Tag` 那一行，並刪除 `public/_headers`（ab3467a 加的）
2. 部署 → 確認 `curl -I https://quiz.rnhighpass.com` 沒有 `x-robots-tag`
3. Search Console 送出網址（rnhighpass.com 網域已驗證）
4. 多保命網站加連結、貼文公開

**發布後第 1、3、7 天**：Supabase Database size 與 Egress、Cloudflare CPU 與錯誤

## 五、功能清單

**發布前可加**（都不改資料庫；封測期間有額度才做，12/20 前做完，做不完就移到發布後）

> 2026-12-06 起改照 [round-2026-12-06-plan](specs/round-2026-12-06-plan.md)：三條線（A 期中期末與上手、B 歷年考題頁與 C1、H 小修），L5、N1、C1 從發布後提前（都不改資料庫）

1. 上手流程：N2 首頁「繼續」主按鈕、N3 登入提示改在做完一組題或第一次答錯時出現
2. 歷年考題頁 `/exams`（重用 D-3 的考卷方格）
3. 作答頁操作小提示（備忘錄 1）
4. 分頁標題補完：`/k/…` 知識卡、科目頁寫出具體名稱（QA-2 留下）

**發布後**（大致依序）

1. 窗口沒趕上的那幾支 migration；P3 的 `--from-supabase` 選項在發布一週後移除
2. N1 首次進站三選一
3. 期中期末模式（L5）、保留卷：可能動資料庫，先評估
4. C1 考點筆記下架
5. 知識頁題數標示（Q3）、N11 管理者用量頁
6. C2 的 139 筆 `review` 複核
7. N6–N10（不確定標記、考前衝刺清單、勘誤頁、字級切換、離線閱讀），見舊版第六節
8. [feature-backlog](feature-backlog.md) 第二節、使用者個人化構想（螢光筆、備註等，D1 不用 Supabase）

新功能交付時，一律寫清楚預覽版、測試版、正式版各自的網址與步驟

## 六、原則

1. 每個功能只有一個存在理由，不和別的功能重複
2. 同一個東西在每個地方長一樣：題目來源寫法、題數、表格、按鈕與卡片
3. 開銷不變：Workers Paid US$5／月＋Supabase 免費方案
4. 每個功能都要算 **3,000 位使用者**時的資料量與流量；考季付費功能要能安全收回（[capacity-tiers](specs/capacity-tiers.md)、[supabase-budget](supabase-budget.md)）

資料放哪裡：

1. 設定、題目範圍、上次位置 → 裝置（localStorage＋cookie）
2. 個人資料 → Supabase，每人固定幾列、不隨作答次數成長
3. 內容（題目、知識頁、表格）→ Cloudflare 靜態檔
4. 畫線、筆記等會隨使用成長的 → 發布後評估，優先 Cloudflare D1

使用者規模：

| 項目 | 數字 |
|---|---|
| 設計容量 | 3,000 位使用者 |
| 實際預期 | 平時 200–300 人；考季約 1,000 人；剛發文時短暫更高 |
| 舊資料 | 不刪舊使用者資料（隔兩三年回來的人很多）；個人資料超過約 250 MB 時，把一年以上沒登入的作答狀態搬到 Cloudflare，本人登入時搬回 |

## 七、已定案的決定

| 日期 | 決定 |
|---|---|
| 11-13 | Q1 題目來源寫法全站一致；Q2 題數寫「主章＋跨章收錄」，進度只算主章；Q4 作答就記、看答案不記 |
| 12-03 | PDF 優先於測驗網；題目範圍＝今年＋前 10 年（移出年度出封存本）；測驗網預設範圍＝PDF 範圍、學生可調；每年考前 3 個月訂 Supabase Pro；FSRS 不急 |
| 12-04 | 正式網址 `quiz.rnhighpass.com`；Opus 規劃審核、Neon 製作、Codex 有額度時接外包；S1 題目靜態化 |
| 12-05 | 發布 12/23–1/1；D-3 採新入口 `/quiz/paper/[paper]/[group]`；章節與知識頁練習跟著全域範圍；不訂固定日期；封測用正式網址、發布當天才公開；封測期間 noindex；PWA 名稱「多保命護理測驗」 |
| 未回覆（照建議） | Q3 知識頁題數只做標示；Q5 國考模式不顯示每日題數；Q6 疾病索引先留在導覽 |

## 八、已完成紀錄

| 項目 | 完成 | 版本／commit |
|---|---|---|
| A 題目來源與數字口徑、B1 UI system、B2 逐頁套用 | 12-04 | 318bb30 |
| D1 作答紀錄瘦身 | 12-04 | 70068ba6 |
| C2 表格合併 12 科 | 12-04 | 59f894b0 |
| 115-3 OP、PC 詳解 | 12-03 | — |
| S1 P0、P1（靜態檔）、P4（每日備份＋0021）、P2（網頁改題走 content_edits）、P3（離線匯出＋0020 檔） | 12-05 | 1ef4aaf2 |
| D-1 全域範圍、D-2～D-4 國考模式 | 12-04～05 | 519b5b86 |
| QA-1、QA-2 既有功能總檢查 | 12-05 | fa473708、2b27fbeb |
| 綁網域、PWA 改名、noindex、Google 品牌 | 12-05 | 0caa668e |

規格：[s1-static-content](specs/s1-static-content.md)、[d-line-plan](specs/d-line-plan.md)、[database-guide](database-guide.md)；Neon 回報在 `docs/specs/s1-baseline/`、`docs/specs/d-line/`

## 九、之後再做的概念：知識頁細分（backlog K16）

一篇「凝血功能檢驗」底下用段落帶過 INR、aPTT；之後希望能展開成各自的完整子條目。展開時要回答：獨立頁還是可展開段落、母頁與子條目怎麼分工、題目與收藏跟著子條目走、適用哪些類型

現在寫新內容時先守兩條：一個 H3 只講一個可獨立成條目的東西、`{#id}` 發布後不改；縮寫與別名寫進 frontmatter
