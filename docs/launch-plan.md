# 發布前總規劃（2026-12 底發布）

> 建立：2026-11-13；2026-12-05 夜重新整理（舊版全文：[archive/launch-plan-2026-11-to-12-05](archive/launch-plan-2026-11-to-12-05.md)）；12-06 晚併入 round-2026-12-06-plan 的進度與決定（該檔已刪）
> 用途：發布前後功能調整的唯一入口。接手的模型先讀這份，再讀對應規格；交辦與審核流程見 [agent-workflow](agent-workflow.md)（R1～R3 總檢查 prompt `specs/launch-review.md` 已跑完刪除，見 git 歷史）
> 狀態標記同 [feature-backlog.md](feature-backlog.md)

## 一、現在在哪（2026-12-07）

| 項目 | 狀態 |
|---|---|
| 發布日 | **最早 12/23–12/25（12/25 當聖誕禮物），最晚 2027-01-01 00:00**；不訂中間的固定日期：一件做完、還有額度就接下一件 |
| 正式網址 | `quiz.rnhighpass.com` 已綁定（workers.dev 與預覽網址照常可用）；線上版本 **577fa546**（12-13：U2a AI 問答存進筆記（dev mode、學生自己的 Gemini 金鑰、CSP 只記錄）、F-3b 弱點章節與各科錯題科目色、39-B2 疾病頁同梯次先分科，main 77293794）；之前 **6c5b0f77**（12-12 深夜：G-1b 訪客臨時測驗——章節、疾病、知識頁未登入可作答不保存，main de6b75a7）；之前 **414ae1ca**（12-12 晚：N-1 筆記 Markdown／自訂色／收藏本標題、贊助頁綠界連結、F-3a 比較表／統計科目選法與搜尋梯次連動、G-1a 訪客原地登入說明與回報帶題號，main dc8476da）；之前 **70c1cade**（12-12：33b-1／33b-2、36-3 盤點、F-2、作答事件化＋36-2＋D-7（0028）、39 疾病索引、F-1＋38-1、F-3、39-A／39-B、U1 個人筆記（dev mode，D1 rnhighpass-notes 已建），main 42463cbe）；之前 **40d20cc6**（12-11 晚：Sonnet 批次 E——趨勢刻度可點、國考過期可刪除、資料存在哪裡、小錯 D-3／D-6／D-8～D-12）；之前 **5388eb4e**（12-11 晚：D-1 章節匯出跟梯次範圍、D-2 錯題複習頁籤、D-5 趨勢卡註明主章題，main 1adf0430）；之前 **4069e613**（12-11：Sonnet 批次 A–D、返回繞圈修正、Opus 36-1／37-1／知識面板／章節頁圖示、/admin/ui）；之前 **4d1105e0**（12-10 批次 31＋32a–c）、**4e0c4f0a**（12-09 批次 29 表格複核＋批次 30 UI 檢查第 1 輪）、**b20bab04**（批次 28）、**2271ac22**（W1 錯題標記，0027 已套用）、 **61bdcf91**（長條數字貼底）、 **de59e9e8**（批次 25–27）、**fbb95392**（批次 22–24）、**d96cd59f**（批次 21）、**2adc8b5a**（批次 19＋20）、**e4410c3d**（批次 18）、**ae7d2a82**（12-07：批次 14 Google 選帳號／模擬考回首頁左上角／更新橫條／科目進度開關／搜尋細選欄位，main 44ea7b4；考場站 `exam.rnhighpass.com` 版本 **123a0ca0**） |
| 搜尋收錄 | 封測期間 **noindex**（見第四節，發布當天拿掉） |
| Google 登入 | 品牌已驗證並發布（登入畫面顯示「多保命護理測驗」）、目標對象已改正式版 |
| 網頁 App 名稱 | 「多保命護理測驗」（短名）／「多保命護理測驗網」；下載檔案的網站維持「多保命」 |
| S1 題目靜態化 | P0–P4 全部上線：題目、章節、比較表改讀靜態檔；**改題只要跑 `database/scripts/export_all_static.sh` 再部署**，不用 sync_all |
| D 線 | 全域題目範圍（D-1）、國考模式（D-2～D-4）、既有功能總檢查（QA-1、QA-2）全部上線 |
| 每日備份 | 備份 Worker 每天台北 02:00 寫 R2（保留 30 天），還原 dry-run 驗過 |
| Supabase | **窗口完成（12-05）**：0013、0017–0020 已套，Database size 121 MB → 17 MB；國考目標、上次閱讀、後台改題（content_edits）都已上線 |
| 12-06 工作包 | A-1～A-6、B-1～B-4、C-1、C-2、S-1、S-2、H-1～H-9 全部上線（第八節）；批次 3～7 也已上線（12-06～07）；R1～R3 總檢查與批次 8～14 修正全部上線 |
| 交辦方式 | Opus 規劃審核、Antigravity（Neon／hydrogen）製作，**整批做完才審一次**（[agent-workflow](agent-workflow.md)） |

## 二、接下來（依序）

| # | 什麼時候 | 誰 | 做什麼 |
|---|---|---|---|
| 1 | 現在 | 使用者 | 封測：[test-walkthrough](test-walkthrough.md) 第七節（12-06 新功能在 T12）；問題走站內「問題回報」 |
| 2 | ✅ 12-06 | Neon medium | 批次 3 小修（H-10 側欄、H-11 登入提示、H-12 隱私頁本機資料、H-13 目錄抽屜）＋N8 更新紀錄頁，部署 3132cacd |
| 3 | ✅ 12-06 | hydrogen high | 批次 4 全站檢測（E-2 截圖巡檢、E-3 連結與效能），只記錄 |
| 4 | 使用者說了才跑 | Antigravity 電腦版 | E-1 網頁操作檢測（[external-review](external-review.md) 第三節 B、C） |
| 5 | ✅ 12-07 | Neon medium | 批次 5：批次 4 找到的 13 項修正（F-1～F-13），部署 d174ff64 |
| 5b | ✅ 12-07 | Neon medium | 批次 6：H-14 iPad 主畫面霧化帶、G-1 使用說明區、F-14 知識頁效能（JS 少約 37%），部署 d174ff64 |
| 5c | ✅ 12-07 | hydrogen medium | 批次 7：批次 5、6 審核留下的 4 個小修（F-15～F-18），部署 1e7b0ccf |
| 6 | ✅ 12-07 | Neon extra high | **R1 安全、個人資料、資料正確性**檢查完成（`report-R1-2026-12-07.md`）；**批次 8**（8a 升級 Next 16.4.6＋0 弱點、8b 安全標頭＋cookie Secure）部署 d52c966d／exam 1daae7b2 |
| 6a | ✅ 12-07 | Neon extra high | **批次 9**（9a 作答不丟／跨分頁鎖、9b 刪除紀錄／換帳號清場／收藏即時同步、9c 隱私頁）部署 b0a2d309 |
| 6b | ✅ 12-07 | Neon high／Opus | **資料庫小遷移**（`0022_r1_hardening.sql` 已套用）＋**批次 10**（10a 網址解碼／轉址編碼、10b `/api/tables` 快取與純資料快取、10c 驗證腳本全綠＋`/dev` 404）部署 93e7a282；**R1 發布前必修全數完成** |
| 6' | ✅ C-1 完成；C-2 分批 | Neon high | **C-1 題目答案與詳解一致性**已完成 19 題修正與匯出（隨批次 11 部署 5ca92421）；**C-2 知識頁高風險內容**（每批 10 篇，等批次 12～13 後再依額度分批跑） |
| 7 | ✅ R2／R3＋批次 11 完成 | Neon high | **R2＋R3 總檢查**完成（`report-R2`/`R3`）；**批次 11**（錯誤邊界、逾時降級、科目進度同步、未登入零多餘請求、鍵盤／浮層／手機）部署 5ca92421 |
| 7a | ✅ 批次 12～14 部署 | Neon high／medium | **批次 12**（SEO、sitemap、workers.dev／exam noindex、OG 圖、404、搜尋 CLS、Cloudflare log、rollback）部署 1db6c745；**批次 13**（`115-3` 考點題槽＋主站模擬考未登入作答）部署 bb24549c；**批次 14**（Google 選帳號、模擬考回首頁左上角、更新橫條、科目進度開關、搜尋細選欄位）部署主站 **ae7d2a82**／考場站 **123a0ca0** |
| 7b | ✅ 12-08 | Neon high | **批次 15**（部署 **ec8f182d**，main 3700694）（[規格](archive/specs-2026-12/batch-15.md)）：15a 未登入模擬考成績改成確認後才存進帳號（共用電腦防誤存）、15b 更新橫條不對新訪客顯示；C-1 複核 3 題詳解改寫（12-08 Opus，已匯出 575d380）跟這批一起部署 |
| 7c | ✅ 12-08 第 1 輪 | Codex（本機） | 看 code 第 1 輪（資料安全＋資料庫）完成：18 條（`report-codex-1-2026-12-08.md`）；第 2 輪（網站安全＋作答正確性）待跑 |
| 7d | ✅ 12-08 | Neon extra high | **批次 16**（部署 **e98b1dcd**，main 4c72303；**0023 已套用**，8/8 測試通過）（[規格](archive/specs-2026-12/batch-16.md)）：16a 換帳號核對、16b 訪客目標承接改確認、16c 刪除與補送收尾、16d migration 0023（只寫不套，Opus 套用） |
| 7e | ✅ 12-08 | Opus medium（新對話） | **批次 17**（[規格](archive/specs-2026-12/batch-17.md)）：固定 build ID、部署拆成 `cf:upload`／`cf:publish`；只改一題詳解時上傳 14 檔、45 秒（原 2,300 檔、161 秒）；已合併 main 91bdaf4，金鑰已寫入主工作區與 deploy 的 `.env.local` |
| 7f | ✅ 12-08 部署 **e4410c3d**（main b8743ef，第一次用 cf:upload → cf:publish） | Neon high | **批次 18**（[規格](archive/specs-2026-12/batch-18.md)，依 Codex 第二輪）：18a 作答待送不掉資料、18b 畫面提示照實說、18c 安全與輸入小修；做完由 Opus 審核，**第一次用 cf:upload → cf:publish 部署** |
| 7g | ✅ 12-08 合併 41332ab，與 20 一起部署 2adc8b5a | Sonnet high | **批次 19**（[規格](archive/specs-2026-12/batch-19.md)）：19a 首頁未登入按鈕、側欄改名「做題統計」「更多＆設定」；19b 回上頁統一（目錄上方、「← 返回」）；19c 疾病索引搜尋全部 1,155 個標籤 |
| 7h | ✅ 12-08 合併 ad992f6，與 19 一起部署 2adc8b5a | Sonnet high | **批次 20**（[規格](archive/specs-2026-12/batch-20.md)）：20a 批次 19 收尾（刪「繼續上次」卡、疾病題數上限 200、PageHeader 返回移到標題上方）；20b 使用者手寫修改（科目頁題數右上、目標標記改名與顏色、歷年考題考科色、刷題還原 bug、模擬考確定靠右、知識庫首頁）；20c 搜尋更多篩選三欄、比較表膠囊與知識庫表格系統＋類型篩選與搜尋 |
| 7i | ✅ 12-08 部署 **d96cd59f**（main de0c16f）；**0024 已套用**，6/6 測試通過 | Neon high／xhigh（21a 21b 盤點＋製作）＋Sonnet high（21c 21d） | **批次 21**（[規格](archive/specs-2026-12/batch-21.md)）：21a 全站按鈕位置（主要動作在右）、科目膠囊套到錯題／收藏／統計；21b 搜尋三種統一（送出／篩選／圖示）、/search 返回、知識庫表格改系統下拉；21c 章節頁、疾病頁、歷年考題圖例、結果頁、作答設定可切換；21d 撤回回報（migration 只寫不套）、收藏本依主分類分組 |
| 7j | ✅ 部署 fbb95392（12-09） | Sonnet high | **批次 22**（[規格](archive/specs-2026-12/batch-22.md)）：22a 批次 21 盤點待決 6 項；22b 長頁面 |
| 7k | ✅ 部署 fbb95392（12-09），0025 已套用 5/5 | Sonnet high | **批次 23**（[規格](archive/specs-2026-12/batch-23.md)）：管理員統計（目標人數、註冊、留存與最後活躍、回報、容量），migration 0025 |
| 7l | ✅ 部署 fbb95392（12-09，含批次 22–24），0026 已套用 5/5 | Sonnet high | **批次 24**（[規格](archive/specs-2026-12/batch-24.md)）：首頁 Dashboard、背景固定、時段天空、改名；0026 |
| 7m | ✅ 部署 de59e9e8（12-09） | Sonnet high | **批次 25**（[規格](archive/specs-2026-12/batch-25.md)）：承上題預覽與跳轉、舊名收尾 |
| 7n | ✅ 部署 de59e9e8（12-09） | Sonnet high | **批次 26**（[規格](archive/specs-2026-12/batch-26.md)）：未登入權限收斂，模擬考例外 |
| 7o | ✅ 部署 de59e9e8（12-09） | Sonnet high | **批次 27**（[規格](archive/specs-2026-12/batch-27.md)）：iPhone 首頁拿掉數字卡與重複標題、全站手機重複標題；電腦版數字卡改「這週」對照卡 |
| 7p | ✅ 部署 2271ac22（12-09，main 39e0fc65），**0027 已套用** 8/8 | Neon high 製作＋Opus 審核小修 | **W1 錯題標記**（[計畫](archive/specs-2026-12/w1-error-marking-plan.md)）：錯在哪、不確定、不會看答案、作答秒數 |
| 7q | ✅ 部署 b20bab04（12-09，main f95ea3c2） | Sonnet high＋Opus 收尾 | **批次 28**：做題統計加「錯在哪」卡與作答秒數；錯題本 `reason` 網址參數 |
| 7r | ✅ 部署 4e0c4f0a（12-09，main f2624235） | Neon high＋Opus 驗收 | **批次 29**：表格 review 178 筆複核（維持 91、改表 87）；靜態內容已重新匯出。**待辦**：既有 100 筆 `table-merge check` 不一致（12-06 括號全形化造成，見 report-29 第 3 節） |
| 7s | ✅ 部署 4e0c4f0a（12-09，main 37fe3398） | Sonnet high＋Opus 收尾 | **批次 30**：UI 檢查第 1 輪 17 項（首頁卡實心、作答頁只留離開、不確定小標移左、錯題本兩行、長條圖可滑、手機我的頁重排、錯題管理移到我的、統計只放做題狀況） |
| 8 | 使用者決定後 | Neon high | C-2 內容修正 → 匯出 → 部署 |
| 9 | 12/20 | Opus | 功能凍結：之後只修錯；檢測與封測回報分類修 |
| 10 | 12/23–1/1 | 使用者＋Opus | **發布**（第四節） |
| 11 | 凍結後在 dev mode 做，發布後開 | Neon extra high | **U1 個人筆記**（[personal-notes-plan](specs/personal-notes-plan.md)）；開放前再做一次安全檢查 |

使用者隨時可以做：電腦版走一遍正式站、手機自己看一下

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

**12-11 容量追查（42-9，Opus 唯讀查詢）**

整個資料庫 **18 MB**（免費版上限 500 MB），最大兩張就是 topics 2.2 MB、questions 1.2 MB，其餘都在 0.3 MB 以下

| 表 | 列數 | 資料本體 | 索引 | 結論 |
|---|---|---|---|---|
| questions | 9,210 | 624 kB（每列約 68 bytes，只剩 4 欄） | 584 kB（主鍵 304＋三個外鍵索引） | **已是最小**：0020 刪掉的 18 欄已用 CLUSTER 重寫釋放，現在的大小是 9,210 個題號本身 |
| topics | 2,847 | 792 kB（實際列資料約 370 kB） | 1,424 kB（`chapter_id, natural_key` 唯一索引 1.1 MB，鍵本身只約 130 kB） | **膨脹約 2–4 倍**：0020 沒有重寫 topics，`sync_all.py` 每次 upsert 留下的空間沒有還回去 |

還被誰用到（不能刪表，只能縮）：

1. questions：`user_favorites`／`error_reports` 等表的外鍵、`record_answers`／`apply_answers_for` 驗題號、`exam_papers` view（`route-validation.ts` 靠 meta.json，不讀它）、`admin_content_heat`、`admin_user_summary`
2. topics：`questions.topic_id` 外鍵、`chapter_question_counts` view、`admin_content_heat`（管理頁熱門章節）、`sync_all.py` 用 natural_key 對照 topic id（新梯次加題時）
3. 網站前台讀題目內容都走靜態檔，這兩張表只剩「題號存在」與「章節歸屬」的用途

建議：**現在不用處理**（省下約 1.5 MB，占上限 0.3%）。下次有 migration 的維護窗口順手加一行 `cluster topics using topics_pkey; reindex table topics;`（約可縮到 0.6 MB）；每次跑完 `sync_all.py` 不必另外做。之後資料庫成長主要看使用者資料表（作答、收藏），不是這兩張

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

1. **清空更新紀錄**：`src/data/changelog.ts` 的舊項目全部刪掉，只留一筆「正式上線」（使用者 12-08 決定；更新橫條會對回訪的人顯示這一筆）
1. **開放筆記與 AI 問答**（使用者 12-13 決定照開放規劃，發布前沒喊暫停就做）：`src/lib/notes/config.ts` 的 `NOTES_PUBLIC`、`src/lib/ai/config.ts` 的 `AI_PUBLIC` 改 true（L-1 做完後才有 AI_PUBLIC）；CSP_ENFORCE 依使用者 U2a 實測結果
1. **拿掉 noindex**：`next.config.ts` 的 `X-Robots-Tag` 那一行，並刪除 `public/_headers`（ab3467a 加的）
2. 部署（主站 `pnpm cf:deploy`；如有變動再部署考場站 `pnpm cf:deploy:exam`）→ 確認：
   - `curl -sI https://quiz.rnhighpass.com` **沒有** `x-robots-tag`
   - `curl -sI https://rnhighpass-quiz.jimmyni312.workers.dev` 與 `curl -sI https://exam.rnhighpass.com` **仍維持** `x-robots-tag: noindex, nofollow`（由 `src/proxy.ts` 動態加上），且 `https://exam.rnhighpass.com/robots.txt` 回傳 `Disallow: /`
3. Search Console 送出網站地圖 `https://quiz.rnhighpass.com/sitemap.xml`（rnhighpass.com 網域已驗證）
4. 多保命網站加連結、貼文公開

**發布後第 1、3、7 天**：Supabase Database size 與 Egress、Cloudflare CPU 與錯誤

## 五、功能清單

**發布前**：R1～R3 總檢查與修正（批次 8～12，原 `specs/launch-review.md` 已刪）；批次 3～7 都已上線（第八節）

**不硬性分發布前後（使用者 12-08）**：下面各項沒有「一定要發布後才能改」，發布前有時間做完就先做；動資料庫的盡量趕在公開前

**Neon 額度重置前**：批次 18 大概是最後一批大改；之後的小改動照常做，夠小、夠明確的可以交給 Sonnet

**Neon 額度重置後，先決定這兩個哪個先做**（Opus 屆時提建議）

1. **作答事件化（Codex 第一輪 #11、#8 跨裝置、#10 根治；第二輪 #1 重送多算、#2 離線同題做兩次、#4 模擬考兩分頁互蓋）**：record_answers 改成帶作答時間與事件 ID，離線舊答案不覆蓋新答案、刪除後舊裝置不寫回、重送去重；另拿掉 `deleteMyData` 的 7 表退路（0023 已套用，只剩一行改程式）；**同一份規格一起設計 N6 不確定標記、錯在哪、作答秒數**（feature-backlog 備忘錄 8），只改一次資料結構。要動資料庫，能在公開前做完最好
2. **個人筆記 U1**（含額度用「還能存 N 則」顯示），見 [personal-notes-plan](specs/personal-notes-plan.md)；之後 AI 自備金鑰 U2 → 螢光筆 → 留言（審核後公開）

**其他**（大致依序，同樣有時間就先做）

1. **下次資料庫維護**：（`sync_runs` RLS、`admins` revoke anon 已在 0022 完成）P3 的 `--from-supabase` 選項在發布一週後移除
2. 保留卷：可能動資料庫，先評估
3. B-3 章節段落對照有 6 節待使用者確認（`docs/specs/c1/unmapped.md` 第四節，不擋上線）
4. N11 管理者用量頁
5. H-5 小地方：已登入首頁先閃「開始讀書」再換「繼續」；跨裝置考卷時間只精確到日
6. C2 的 139 筆 `review` 複核
7. N6–N10（不確定標記、考前衝刺清單、勘誤頁、字級切換、離線閱讀），見舊版第六節
8. 個人筆記與後續（見上方；做好先 dev mode 測、使用者說可以才開）
9. 23a 知識頁題數標示、N7 考前衝刺清單；內容審查 C-3 指引新版、C-4（＝8b③ 表格 review 複核）
10. [feature-backlog](feature-backlog.md) 第二節其他

新功能交付時，一律寫清楚預覽版、測試版、正式版各自的網址與步驟

## 六、原則

1. 每個功能只有一個存在理由，不和別的功能重複
2. 同一個東西在每個地方長一樣：題目來源寫法、題數、表格、按鈕與卡片
3. 開銷不變：Workers Paid US$5／月＋Supabase 免費方案
4. 每個功能都要算 **3,000 位使用者**時的資料量與流量；考季付費功能要能安全收回（[capacity-tiers](specs/capacity-tiers.md)、[supabase-budget](網站/基本運作/額度與容量.md)）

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
| 12-06 | C1 改成章節小節連知識頁段落，網頁考點筆記直接刪、PDF 不動（之後 X7 改用知識頁重點）；L5、N1 不改資料庫所以提前到發布前；深色模式（P1）移回發布前 |
| 12-06 | 「我的題本」拆成錯題管理 `/mistakes`＋收藏本 `/favorites`；「今天該複習」只排錯題，收藏不再排入（要恢復就傳回 `favoriteIds`） |
| 12-06 | 國考目標可封存、重新啟用（沒有進行中的才可）、刪除（只刪目標，作答紀錄與收藏保留）；國考不加「依章節」，依章節只給學校考試，章節弱點兩種都有（作答 ≥ 5 題且有錯題） |
| 12-06 | 比較表一張只有一個正式頁：已合併 294 對以 `/tables/<tbl_…>` 為準、知識頁表格網址 307 轉過去、收藏共用 `kb-…`；只有 PDF 的 90 張不放星號 |
| 12-06 | 知識頁刪課本頁碼、留書名章節（指引期刊頁碼不動）；題庫詳解標點比照後醫（括號全形；句尾「。」只在一行只有一個時刪，多句行保留） |
| 12-06 | 國考趨勢放考點地圖頁首、各章統計放科目頁，以主章題計；趨勢不用紅綠表示增減 |
| 12-06 | 登入提示只在結果頁與第一次答錯、各最多 3 次；首頁「繼續」至少答 1 題才記；Dev mode 改成側欄區塊 |
| 12-06 | 交辦改整批審核（agent-workflow）；不用 Colab／開源模型檢查詳解 |
| 12-07 | 發布前順序：R1 安全與個人資料（同時跑內容審查 C-1、C-2）→ 修正 → R2＋R3 → 修正 → 凍結；個人筆記排在凍結後的 dev mode，不在檢查期間加新的資料寫入路徑 |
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
| A-1 期中期末、B-1 歷年考題頁、C-1 設定頁 | 12-06 | c77bbdf5 |
| B-2 刪考點筆記、H-1～H-3 小修 | 12-06 | a919bd22 |
| C-2 深色模式、S-1 外部檢測修補 | 12-06 | 20c54723 |
| A-2 首次進站三選一、B-3 章節段落對照、S-2 作答寫入暫存、H-8 導覽改名 | 12-06 | eea47125 |
| H-9 Dev mode 側欄、H-4 登入提示時機、H-5 首頁「繼續」、截圖腳本 shot.mjs | 12-06 | 798f5f7a |
| H-6 刪課本頁碼、H-7 題庫標點、A-5 錯題管理／收藏本、A-6 國考目標封存刪除、B-4 比較表正式頁 | 12-06 | 8a5b693c |
| A-3 章節弱點、A-4 國考趨勢與章節統計 | 12-06 | 85d70df9 |
| 批次 3：側欄捲動、登入提示等登入狀態、隱私頁本機資料、目錄抽屜改 Sheet、更新紀錄頁 | 12-06 | 3132cacd |
| 批次 5（F-1～F-13 手機跑版、低對比、meta description）＋批次 6（H-14 iPad 霧化帶、G-1 使用說明、F-14 效能） | 12-07 | d174ff64 |
| 批次 7（F-15 切回分頁少打 /api/me、F-16 比較表 meta description、F-17 手機回到頂端鈕位置、F-18 全形逗號） | 12-07 | 1e7b0ccf |

規格：[s1-static-content](archive/specs-2026-12/s1-static-content.md)、[d-line-plan](archive/specs-2026-12/d-line-plan.md)、[database-guide](網站/基本運作/架構.md)；Neon 回報在 `docs/archive/specs-2026-12/s1-baseline/`、`docs/archive/specs-2026-12/d-line/`、`docs/archive/round-1206/`（12-06 各包）、`docs/specs/reports/`（進行中；批次 3～15 已移到 `docs/archive/specs-2026-12/reports/`）

## 九、之後再做的概念：知識頁細分（backlog K16）

一篇「凝血功能檢驗」底下用段落帶過 INR、aPTT；之後希望能展開成各自的完整子條目。展開時要回答：獨立頁還是可展開段落、母頁與子條目怎麼分工、題目與收藏跟著子條目走、適用哪些類型

現在寫新內容時先守兩條：一個 H3 只講一個可獨立成條目的東西、`{#id}` 發布後不改；縮寫與別名寫進 frontmatter
