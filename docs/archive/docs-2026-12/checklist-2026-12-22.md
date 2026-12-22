# 進行中清單（12-15 深夜精簡）

> 唯一的「進行中」清單：只放還沒做完的事。做完打勾、寫 commit 或部署版本；**全部打勾的節，下次整理時搬到 `docs/archive/`**
> 12-15 之前的完整紀錄（4A～4C、Muse 三輪、Duet 第 6／7 輪、凍結前五包、筆記第一～五階段、E3 修正）封存在 [checklist-2026-12-15](checklist-2026-12-15.md)；凍結前修正規格 `pre-freeze-fixes.md` 已全部完成並刪除（git 有）
> 順序與時程看 [launch-plan](../../launch-plan.md)；提示詞在 [交辦提示詞](../../specs/交辦提示詞.md)；E3 測試進度在 [e3-分階段測試](../../specs/e3-分階段測試.md) 第四節
> **目前 A：Opus**｜正式站 `5d53e509`（12-20 晚，main `1d48812c`）、考場站 `7ff1ffef`｜Supabase 0030、D1 notes 0008

**給製作者**：狀態行寫在該列下面，不打勾

## 一、發布前要做完

- [x] 1. **E3-0 重測（Astra）**：12-16 完成 31 ✅／1 ❌：螢光 26/26 無 bad_target、知識與表格 AI 11 次 0 逾時（快速 7～12 秒、仔細 18～31 秒）、分界寬度 ✅；❌ AI 公式被反引號包住（中）併入第 18 節。12-16 使用者決定：**`highlight` 開**（已部署 `e5fb4a1e`）；`kb`／`table` 等第 18 節修好再說（12-16 已修並部署 `e5fb4a1e`，**待使用者決定開不開**）；逾時不改；母標題問 AI、考選部答案提示（只在有落差時提）併入第 18 節。原文：螢光、知識段落 AI、表格 AI；過了才決定發布時開 `highlight`／`kb`／`table`（12-15 使用者決定先不開）。`kb` 開放前另需：知識 AI 逾時（90 秒或降思考量）、提示詞補「以考選部公布答案為準」、有子段落的母標題沒有「問 AI」入口
- [x] 2. **E3-6（Astra）**：12-16 完成 10 ✅／1 ❌／1 🟡；AI 5 次（快速 8～9 秒、仔細 10～13 秒）、兩個 Chrome 用量一致、登出清金鑰 ✅；🟡 即時回答沒有「AI 產生」是設計（存成筆記才標），不修
- [x] 7. **交辦第 18 節（Astra medium）：B09 收藏本筆記「看原文」返回位置偏移**（E3-6 第 12 步 ❌ 中，兩次重現）＋**AI 公式被反引號包住**（E3-0 3c，中）＋母標題「問 AI」入口＋/plan 範圍外格子讀屏文字＋提示詞「以考選部公布答案為準」（只在國考答案與現行不同時提）
- [x] 8. **交辦第 19 節（Astra medium）：舊分頁 chunk 404 出口**（E3-13 第 3 步 ❌ 中：錯誤畫面只有 `reset()`，解除 404 後仍救不回；改成偵測 chunk 錯誤時顯示「網站已更新」＋整頁重新整理）＋E3-14 A1～A3。E3-13 其餘 6 ✅、🟡 跨午夜併入 E3-10
  （12-16 深夜 Opus：已部署主站 `1ffdc434`、考場站 `7ff1ffef`；A1 🟡 錯題複習時底欄隱藏是設計、A2 ✅、A3 詳解半形括號 9 題 10 處列入第四節；同版開放 `kb`／`table` 問 AI，使用者決定）
- [x] 3. **使用者確認**：一般帳號開 `/settings#ai` 看得到「AI 問答」區塊（12-16 使用者確認金鑰設定可用）
- [x] 4. **分享縮圖改名**：重做 `src/app/opengraph-image.png`，主標題「多保命 護理國考題庫」→「多保命 護理測驗網」（隱私頁舊稱 12-15 已改）（12-16 深夜 Opus：`scripts/generate-og-image.mjs` 改標題後重產）
- [ ] 5. **全站匯出定案**（目標 2027-01-01 前）：方向在 [export-plan](../../specs/export-plan.md)（章節頁下載多保命 PDF＋5 年版，上傳 R2、本機不留；個人組合維持列印），使用者認可方向、先維持規劃
- [x] 6. **交辦第 16 節（Astra medium）：E3-14 Duet 回報修正**：科目頁登出空灰條、搜尋包整頁重載後重下載（中）＋4 項低優先；部署後 Duet／Muse 走 e3 文件 E3-14 的回歸 7 步
  （12-16 Opus：已部署 `ce7a9d56`，Duet 回歸 7 步全 ✅；報告已刪，git 有）

- [x] 9. **交辦第 20 節 U3 題目留言（Astra high）**：1/1 前上 DEV（使用者 12-16 決定，不受凍結限制），規格 [comments-u3](../specs-2026-12/comments-u3.md)；有 D1 migration 0005
  （12-16 深夜 Opus：審過合併 `718e8a0f`、D1 0005 已套、部署 `28741f54`，DEV 驗收 9/9；12-17 已公開，見第 12 項）
- [x] 10. **交辦第 21 節 後醫題庫檢查與提案（Astra high，只看）**（12-16 已交到後醫資料夾執行，之後在 postmed-qbank 追蹤）：編輯體驗（一行一區塊）優先、AI 多面向、UI 可借護理站但按鈕不大改

- [x] 11. **交辦第 22 節 U3b 留言第二版（Astra high，DEV）**：留言改成第三個分頁、取消管理首頁（留言管理放側欄回報管理下方）、側欄待處理數字、有幫助、檢舉、回覆通知、類型標籤、站長精選、只看尚未回覆；D1 0006。規格 [comments-u3b](../specs-2026-12/comments-u3b.md)
  （12-16 深夜 Opus：審過合併 `deb62284`、D1 0006 已套、部署 `2d9b680a`（DEV）；Astra 驗收 9/9；12-17 已公開，見第 12 項）
- [x] 12. **U3c 留言先公開＋E3-15 正式站實測（Astra）**：預設匿名可選 Google 名稱、則數、自動防線（D1 0007，`d3f56500`）→ 甲 12/12＋3 項修正（後台「已刪除」「處理紀錄」分頁、總數分現有／累計、待審提示、側欄即時；D1 0008，`8d241700`）→ 甲重測 17/17 → **12-17 `COMMENTS_PUBLIC = true` 部署 `9927627d`** → 乙 10/10。規格 [comments-u3c](../specs-2026-12/comments-u3c.md)
- [x] 13. **交辦第 24 節 12-17 走站回饋（Astra medium）**：知識頁頁首（隱藏螢光、旗子、筆記、星星同列，筆記只留灰色圖示）、手機表格星星去框、目錄回到回頂端下方（`bf0089e4` 調上去的）、小測驗單題看答案、範圍選單變矮、比較表張數靠右、章節頁刷本章同列＋含跨章併展開列、繼續讀／前往刷題並排、歷年考題年份 Chip。規格 [ui-mobile-2026-12-17](../specs-2026-12/ui-mobile-2026-12-17.md)；13/13，合併 `099b0ed0`、部署 `7e69937f`
- [x] 14. **章節閱讀開關骨架（12/23 必上）**（12-20 部署 `27fb8839`）：規格 [chapter-reading-foundation](../../specs/chapter-reading-foundation.md)、Neon 審查 [review](../../specs/reports/review-chapter-reading-foundation-neon.md)；資料庫零 migration
  - [x] F0 兩庫核對（12-20 Opus，[report-F0](../../specs/reports/report-F0.md)：Supabase 0028／0030、D1 0001～0008 都已套）
  - [x] F1 最小契約與空清單（交辦第 27 節，Astra medium）：測試 27/27、空清單通過；12-20 Opus 審過合併 main，未部署
  - [x] F2 入口與伺服器開關骨架（交辦第 28 節，Neon high）：存取測試 11/11、build 通過；12-20 Opus 審過合併 main，未部署。`cacheControl`／`disablePersonalWrites` 尚未接到頁面，R2 放預覽稿時要接（已列交辦第 29 節）
  - [x] 規格修訂補 Neon 5 項高嚴重度（交辦第 29 節，Astra high）：18 項全收，[report-spec-rev](../../specs/reports/report-spec-rev.md)；修訂後規格誤併在 `626656e5`（部署紀錄 commit）

- [ ] 15. **章節閱讀 DEV 樣章**　基護 Ch06、行政 Ch01，詳見[樣章報告](../../specs/reports/report-chapter-sample-preview.md)
  （12-20 Astra：待審，分支 astra-chapter-sample-preview，commit 10fe0471，無阻礙。請 A 複核唯讀驗權與讀序，未合併、未部署）
  （12-20 Opus：審過合併 main，解 3 處與 C-2 修正的衝突；A 另刪 LibreTexts 連結、4 處「留產兒輪／17b」編輯備忘、OpenStax 改「有的教材」；未部署）
  （12-20 Astra：待審，分支 astra-cr-r1，commit 0b2ada3e，兩章私稿，行政現況與趨勢待確認，[回報](../../specs/reports/report-astra-cr-r1.md)）
- [x] 17. **知識頁頁首工具列靠右對齊**　詳見[報告](../../specs/reports/report-helium-kb-header-right.md)
  （12-20 Helium：待審，分支 helium-kb-header-right，自審通過，無阻礙；未合併、未部署）

- [ ] 16. **章節閱讀正式頁（交辦第 33～35 節，Astra high）**：使用者 12-20 要正式章節頁上可互動的頁面，不要示範品。R1＋C1 → R2（DEV 先在 `/chapters/390`、`403` 看、嵌入題可作答不存檔）→ R3（存檔、題數）→ R4 科目頁章節卡（左讀本章、右看考題、空白處＝讀本章，第 38 節）→ 使用者定稿 → approved.json 按章開放（12/25 後走預覽流程）
  （12-21 Astra：待審，分支 astra-reader-94b，commit 46c95a11，第 94 節 [報告](../reports-2026-12/report-astra-94b.md)，待 A 與使用者審核，未合併、未部署）
  （12-21 Astra：待審，分支 astra-reader-94a，commit 6f08dc89，第 94 節 [報告](../reports-2026-12/report-astra-94a.md)，待 A 與使用者審核，未合併、未部署）
  - 12-21 Astra 第 63 節待 A 審，分支 `astra-cr-open-links`，本節重點連章、公開頁首、整科放行工具及獨立開關提交，正式清單仍空，未合併、未部署（[回報](../../specs/reports/report-astra-cr-open-links.md)）
  - 12-20 Astra 第 53 節待 A 審，行政 404 待審、405～410 骨架、4 節待補，整科尚未開放（[製作流程](../../specs/chapter-production.md)／[試跑報告](../../specs/reports/report-astra-chapter-pipeline.md)）
  （12-20 Opus：R1＋C1、R2 審過合併 main；待上預覽站給使用者看 /chapters/390、403（DEV），一般帳號舊章節頁要實測背景同步正常）
  （12-20 Astra：待審，分支 astra-cr-r2，commit bd2c9e4e，[R2 回報](../../specs/reports/report-astra-cr-r2.md)、[整批回報](../../specs/reports/report-batch-cr-1.md)。請 A 複核唯讀驗權、站長試看兩章並確認行政現況與趨勢是否補強，未合併、未部署）
  （12-20 Astra：待審，分支 astra-cr-r3，commit 36c85ad4，[R3 回報](../../specs/reports/report-astra-cr-r3.md)，待非製作者複核作答及補送，未開放）
  （12-20 Neon extra high：待審，分支 neon-cr-r5，commit 9d49b276，[R5 回報](../../specs/reports/report-neon-cr-r5.md)，零 migration，18 張截圖＋正式模式跨頁同步通過，待 A 複核整章／段落收藏與筆記讀寫，未合併、未部署）
  （12-20 Neon high：待審，分支 neon-admin-trends，[回報](../../specs/reports/report-neon-admin-trends.md)，補齊行政 Ch01 `nursing-administration-overview#trends` 六大主題並接上 `403.json` `trends` 節為 primary、0 待核對、build／check-chapter-reading／source-scan 與 2 張 1440px 截圖通過，自審通過，未合併、未部署）
  （12-20 Neon high：待審，分支 neon-cr-r6，[R6 回報](../../specs/reports/report-neon-cr-r6.md)，章節頁 9 項全照知識頁統一＋科目頁 48px 進度圈章節卡，零 migration、0 新增 Supabase 查詢、70／70 測試與 15 張截圖＋跨頁筆記／星星同步實測通過，未合併、未部署）
  （12-20 Neon high：待審，分支 neon-cr-r7，[R7 回報](../reports-2026-12/report-neon-cr-r7.md)，修正本機正式建置 `test-chapter-reading-http.mjs` 失敗（第 0 項）＋科目頁雙淺色按鈕靠左／64px 大進度圈／期中期末標記併按鈕列＋章節頁子節與表頭科目色／灰箭頭／本章考題框／範圍列降高併跨章／目錄支援搜尋與切章＋附目錄差異清單，零 migration、0 新增查詢、76／76 測試＋正式建置 HTTP 測試＋21 張截圖全通過，未合併、未部署）
  （12-20 Opus：R7 已合併。小修：「舊考點」改名「考點總覽」並移到星星下方、章名與旗子筆記星星同行、考點總覽／看考題切換用科目色、科目卡兩鈕間距 gap-2。**之後**：①考題瀏覽頁「本節重點」改成優先連章節頁，章節頁沒內容才連知識頁 ②章節頁內容公開時拿掉頁首「考點總覽」連結）
  （12-20 Helium high：待審，分支 helium-admin-405-406，[報告](../../specs/reports/report-helium-admin-405-406.md)，行政 405／406 review v1（精選 27＋44 題、0 pending、5 行導讀），build／skeleton 7/7／baseline 0 警告／lint／tsc 通過，未合併、未部署；續做第 56 節 409＋410）
  （12-20 Helium high：待審，分支 helium-admin-409-410，[報告](../../specs/reports/report-helium-admin-409-410.md)，行政 409 review v1／410 draft v1（精選 30＋30 題、5 行導讀；410 `t-7533` 依第 56 節維持 pending，待第 57 節接 `dispute-categories`），build／skeleton 7/7／baseline 0 警告／lint／tsc 通過，未合併、未部署）
  （12-20 Helium high：待審，分支 helium-admin-407-408，[報告](../../specs/reports/report-helium-admin-407-408.md)，行政 408／410 review v1、407 draft v1（精選 36＋16 題、5 行導讀；`t-7495`→`manager-qualifications-traits`、`t-7507`→`control-techniques`、`t-7533`→`dispute-categories`；`t-7496` 保留 pending）及 403 導讀縮至 5 行，build／skeleton 7/7／baseline 0 警告／lint／tsc 通過，未合併、未部署）
  （12-20 Helium high：待審，分支 helium-admin-403-407，[報告](../../specs/reports/report-helium-admin-407-408.md)，407 `t-7496` 移接 `leadership-power-styles#roles` 改 primary、403／407 凍結為 review v1（行政 8 章全部 review、0 pending），build／skeleton 7/7／baseline 0 警告／lint／tsc 通過，未合併、未部署）
  （12-21 Helium high：待審，分支 helium-fa-385-390，[報告](../../specs/reports/report-helium-fa-385-390.md)，基護 Ch01～Ch06（385～390，含 390 重做）全部 review v1、0 pending、精選 132 題、5 行導讀、補 4 篇知識頁（`admin/403～410` 來源異動 0）、1 行核源單交 Neon，build／skeleton 7/7／baseline 0 警告／source-scan／標點 0 變動／lint／tsc 全通過，未合併、未部署）
  （12-21 Helium high：待審，分支 helium-fa-391-396，[報告](../../specs/reports/report-helium-fa-391-396.md)，基護 Ch07～Ch12（391～396）全部 review v1、0 pending、精選 135 題、5 行導讀、補 5 篇知識頁純概念類段落（0 新增核源行，`來源異動 []`），build／skeleton 7/7／baseline 0 警告／source-scan／標點 0 變動／lint／tsc 全通過，未合併、未部署）
  （12-21 Helium high：待審，分支 helium-fa-397-402，[報告](../../specs/reports/report-helium-fa-397-402.md)，基護 Ch13～Ch18（397～402）全部 review v1、0 pending、精選 132 題、5 行導讀、補 4 篇知識頁純概念類段落（`388`／`410` 來源異動 0）、401 `#law` 設 `includeChildren: true`、6 行高風險既有條文列逐行核源單，build／skeleton 7/7／baseline 0 警告／source-scan／標點 0 變動／lint／tsc 全通過，未合併、未部署）
  （12-21 Helium high：待審，分支 helium-psy-459-465，[報告](../../specs/reports/report-helium-psy-459-465.md)，精神 Ch01～Ch07（459～465）全部 review v1、0 pending、精選 208 題、4～5 行導讀、建 `10_精神` 全科骨架與缺口清單、補 6 篇知識頁（`admin/403～410` 與基護 `385～402` 來源異動 0）、8 行核源單交 Neon，build／skeleton 7/7／baseline 0 警告／source-scan／標點新增行 0 變動／lint／tsc 全通過，未合併、未部署）
  （12-21 Helium high：待審，分支 helium-psy-466-471，[報告](../../specs/reports/report-helium-psy-466-471.md)，精神 Ch08～Ch13（466～471）全部 review v1、0 pending、精選 176 題、5 行導讀、補 2 篇知識頁 4 新段（`admin/403～410`、`fundamentals/385～402` 與 `10_精神/459～465` 來源異動 0）、1 行核源單交 Neon（2026-09-23 醫療法修正），build／skeleton 7/7／baseline 0 警告／source-scan／標點新增行 0 變動／lint／tsc 全通過，未合併、未部署）
  （12-21 Opus：58 第二審、63 開放前條件審過合併；58 退件 5 項與捷徑／OpenStax 由 A 修，行政 8 章 v2 放行（41105f63），待上預覽給使用者看後 cf:publish）

- [ ] 105a 閱讀介面與焦點
  （12-21 Astra：已合併，分支 astra-reader-105a，commit a86effe8，main 以 0a7a0374 併入，含前置 259f740b。[報告](../reports-2026-12/report-astra-105a.md)）
- [x] 105b 歷年考題、整卷練習與作答提示精簡
  （12-22 A 審過並合併 main，尚未部署。[報告](../reports-2026-12/report-astra-105b.md)／[整批](../reports-2026-12/report-batch-105.md)）

## 二、發布前檢查（launch-plan 第三節）
  （12-20 深夜 Opus：預覽 `983b5f50` 使用者看過、已切正式；R3 審過合併 main 未部署；42 章節頁調整、38 科目頁章節卡改派 Neon）

  （12-20 晚 Opus：42 neon-cr-r5 審過合併 main 未部署（收藏 chapter-<id> 沿用現有表、筆記掛 kb 原段落，零 migration）；整章星星只在章節頁開放的章顯示，舊考點頁不加；38 可送）
  （12-20 Neon high：待審，分支 neon-cr-r4，commit ea84dc46，[R4 回報](../../specs/reports/report-neon-cr-r4.md)，科目頁三行章節卡延伸連結＋LOC-5／LOC-6 補完、62／62 測試與 8 張截圖通過、0 新增 Supabase 查詢，自審通過；12-20 Opus 審過合併 main 4aa455b6，未部署。R1～R5 程式全部到位，下一步上預覽站給使用者定稿）
- [x] 1. Supabase Auth Redirect URL 含 `https://quiz.rnhighpass.com/**`、workers.dev、預覽網址（A 或使用者到後台看）
- [x] 2. R2 每日備份有前一天的檔（12-16 A 查：12-15、12-16 都在，meta 筆數與資料庫一致；Redirect URL 也已含正式網址、workers.dev、預覽 `*-rnhighpass-quiz`）
- [ ] 3. 手機實機 iOS Safari、Android Chrome 各走一次（使用者，E3-10）
- [x] 4. **Google 登入對所有人開放**：Google Cloud Console → OAuth 同意畫面（Google Auth Platform → 目標對象）是「正式版／In production」，不是「測試中」（使用者看）（12-16 使用者確認：發布狀態「實際運作中」、使用者類型「外部」）
- [ ] 5. **12-31 晚上**拿掉 noindex、changelog 只留「正式上線」、多保命網站加連結（見 launch-plan；1-01 公開宣布）

## 三、內容（C-2、C-3）

- [x] 1. **C-2 待使用者確認 4 條**（12-20 使用者：待確認檔 10 條全照 A 建議；A 直接改 6 頁，合併 main 未部署）（頁面已標「待核對」）：#40 2025 AHA 過敏性休克 VA-ECMO 建議等級（貼建議表）、#63 凍傷水溫原文（貼原文）、#59 腫瘤護理學會 2020 指引「48 小時」（提供該頁或維持待核對）、#62 瘻管熱敷 40–45 ℃（保留待核對或刪掉只留課本「不超過 50 ℃」）。`normalize-punctuation.py` 遇網址括號會改壞連結，schizophrenia 第 387 行勿用 `--write`
  - 12-20：C-2 這 4 條與 C-3 要人工判斷的 6 條合併成一份，給使用者確認：repo 外 `工作文件/C-2與C-3待確認-2026-12-20.md`
- [x] 2. **C-3 網頁版 Gemini 審查**（12-20 結案：人工判斷 6 條照 A 建議處理，0 條的 13 包不抽查）（C-2 沒查過的 309 篇，30 包）：12-16 下午 **30 包＋重跑 4 包（03、07、08、15）全部跑完**，結果在 repo 外 `../c3-審查結果/`（每包 `c3-XX-審查結果.md`、重跑版 `-重跑.md`、`總彙整.md`），有效 30 條。12-16 A：可直接改的 20 條＋c3-30 的 6 條＋c3-03 舊版 2 條（使用者決定一起改）共 28 條寫成交辦第 17 節，交 Neon high、等額度重置；舊考點保留並標注新制
  - 12-20：c3-審查包、c3-審查結果、e3／ui 截圖已移到垃圾桶（使用者決定）；0 條 13 包不抽查；剩下的人工判斷併入上面的待確認檔
  - 12-20：28 條 Neon 改完（`content/c3-fix`，另比照改 nutrition-assessment-diets、chronic-kidney-disease 的肝昏迷低蛋白），A 審過、刪一處重複說明，合併 main 未部署；剩人工複核與抽查
  - 可直接改（引用已逐字核對）：`修復prompt-A批.md` 12 條＋c3-15 重跑、24、25 第 1 條、26、27、28 兩條共 7 條；c3-08 重跑 1 條（實際句子在 viral-hepatitis.md，改前先定位）
  - c3-30 用 repo 的 `docs/知識庫/c3-30-gemini.md`（使用者跑的版本，6 條 A 已核對），不用資料夾裡那份（2 條、無來源低把握）
  - 要人工複核：c3-18 兩條、c3-21 五條、c3-25 第 2 條
  - 0 條的 13 包未逐頁驗證，抽 2～3 包人工抽查再決定要不要重跑
- [x] 3. **C-3 修正做完後拿掉知識頁「草稿」標記**（使用者 12-17 定）：站長看到的「草稿・待審閱」／「・草稿」（`ArticleView.tsx`、`ArticleCard.tsx`、`ArticleRowLabel.tsx`，依文章 `reviewed` 判斷）全部拿掉，可以把全部文章標成已審或直接移除顯示；之後抽查還有零星待檢查也不影響，待檢查改記在需確認清單
  （12-20 Opus：拿掉三處顯示，`showDraft` 參數留著之後再清；合併 main 未部署）
- [x] 4. **知識頁拿掉課本來源（同書、表號）**：規格 [knowledge-remove-textbook-sources](../../specs/knowledge-remove-textbook-sources.md)；回報 [report-helium-textbook-sources](../../specs/reports/report-helium-textbook-sources.md)
  （12-20 Helium：待審，分支 helium-textbook-sources，已改 116 檔 +427/-679 行、附 121 筆疑似照課本表格編排清單與 5 張截圖，未合併、未部署）

- [ ] 4. **檢驗頁擴充**：第 37 節 Neon medium 統籌（plan、Muse 提示詞、第一關檢查）→ 第 36 節 Muse＋網頁 Gemini 寫稿 → Neon high 核醫學內容 → Helium 放進 content/knowledge/lab/
  （12-20 Neon medium：第 1 輪四份成品已存 `工作文件/檢驗擴充/`、第一關審查 `review-r1.md` 完成；已備妥第 40 節 Neon high 第 1 輪醫學核對提示詞，並將第 36 節原地更新為第 2 輪 4 篇新詳頁 Muse 提示詞；告一段落待 A 確認後派工）
  （12-20 Helium：第 1 輪落地待審，分支 `helium-lab-r1`，[回報](../../specs/reports/report-helium-lab-r1.md)；新頁 `wbc`、`imaging-overview`、`chest-xray`，已精簡 `complete-blood-count`（保留全部 `{#id}` 與 7 個 `kb-` 表 ID、套用 `medical-review-r1` 第 4／5 項）及 `respiratory-assessment#imaging`；build／source-scan／5 張 1440px 截圖通過，未合併、未部署）
  （12-20 晚 Opus：第 1 輪（wbc、imaging-overview、chest-xray＋CBC、呼吸評估精簡）審過合併 main，未部署；第 2 輪 Muse 製作中）
  （12-20 Neon medium：第 3 輪 4 篇影像詳頁與第 4～8 輪跨夜包 21 篇皆已完成醫學查核與全量機械覆核（`muse-inbox/lab/review-r4-r8.md`）；全數 8 輪寫稿與查核已達陣，除 R6–R8 有 7 處站內 `[[slug]]` 須由 Helium 落地時依表修正外，格式／錨點／原表 ID／無課本出處全數通過，待交 A 分批派 Helium high 落地整合並拍板新增 `diagnostic-imaging` 群組）
  （12-20 Helium high：第 2 輪落地待審，分支 `helium-lab-r2`，[回報](../../specs/reports/report-helium-lab-r2.md)；新增 `anc`、`platelet`、`hemoglobin-rbc`、`creatinine-egfr`，同步精簡 `complete-blood-count`（保留全部 `{#id}` 與 7 個 `kb-` 表 ID）、`renal-function-tests`、`wbc` 與改嵌 `cancer-treatment-toxicities`（`![[anc#grading]]`），並落實三項 12-20 拍板；build／baseline（CBC 三錨七表）／source-scan／7 張 1440px 截圖通過；12-20 Opus 審過合併 main 0210a7c6（表格 ID 全保留，只改標題成摘要），未部署）
  （12-20 晚 Opus：第 3 輪 helium-lab-r3 合併 main 3698b890（影像 4 頁＋diagnostic-imaging 群組）；第 4＋5 輪 2eafb708、第 6～8 輪 a996e098 合併，檢驗 8 輪全部落地 434 篇，未部署；summary 改寫交第 52 節）
  （12-20 Helium high：第 3 輪落地待審，分支 `helium-lab-r3`，[回報](../../specs/reports/report-helium-lab-r3.md)；`taxonomy.yml` 新增群組 `diagnostic-imaging`，新增 `ct-scan`、`mri`、`ultrasound`、`xray-common-sites`（Mettler 2008 改引完畢但 RSNA 原文頁遭 Cloudflare 阻擋暫留待核對），互連並精簡 `imaging-overview`、`neuro-assessment`、`urologic-diagnostic-procedures`（原 `{#id}`／`::questions`／表 ID 0 遺失）；build／baseline／source-scan／標點／6 張 1440px 截圖通過，未合併、未部署）
  （12-20 Helium high：第 4＋5 輪落地待審，分支 `helium-lab-r4r5`，[回報](../../specs/reports/report-helium-lab-r4r5.md)；新增 R4 `blood-culture`、`lumbar-puncture-csf`、`stool-analysis`、`urine-culture`（修表格跳脫直線 `\|`）與 R5 `eeg`、`nuclear-medicine`（加 `group: diagnostic-imaging`）、`pulmonary-function-test`，互連並精簡 13 篇既有頁（原 `{#id}`／`::questions`／表 ID 0 遺失）；build／baseline／source-scan／標點／20 張 1440px 截圖通過，剩 205 處待核對依 A 12-20 拍板保留，未合併、未部署）
  （12-20 Helium high：第 6 輪落地，分支 `helium-lab-r6`，[回報](../../specs/reports/report-helium-lab-r6.md)；新增 `bone-marrow-exam`（融合版）、`bronchoscopy`、`colonoscopy`、`egd`、`thoracentesis`，互連並精簡 5 篇既有頁（原 `{#id}`／`::questions`／表 ID 0 遺失）；build／baseline／source-scan／標點通過，剩 79 處待核對；依指示本包不截圖、直接接第 51 節一次截完，未合併、未部署）
  （12-20 Helium high：第 7＋8 輪落地待審，分支 `helium-lab-r7r8`（含 R6），[回報](../../specs/reports/report-helium-lab-r7r8.md)；R7 新增 `bilirubin`、`pt-inr-aptt` 並補強覆蓋 `liver-function`、`thyroid-function-tests`（保留全部原 `{#id}`／表 ID／`::questions`／`aliases`），精簡 `coagulation-tests`；R8 新增 `electrolytes-overview`、`liver-biopsy`、`pancreatic-enzymes`、`renal-biopsy`、`sodium`，精簡 `fluid-electrolytes`、`gi-diagnostic-procedures#liver-biopsy`、`urologic-diagnostic-procedures#renal-biopsy` 並補接 R6 `[[pt-inr-aptt]]`；build／baseline／source-scan／標點（僅 1 行網址括號誤判）／22 張 1440px 截圖（含 R6）通過，剩 37 處待核對，未合併、未部署）

## 四、發布後

- [ ] **疑似照課本表格編排 121 筆**（Helium 12-20 清單在 `docs/specs/reports/report-helium-textbook-sources.md` 第 8 節）：交 Neon high 改成自己的分類與順序，不急、發布後做

- [ ] A03 刪除後筆記復活（D1 版本表＋Worker＋前端，2–3 人日）；A04 舊標記套到重做的題（3–4 人日）；方案在 `docs/specs/reports/report-db-a03-a05.md`
- [ ] B05 收藏本分頁先讀當頁再解壓、B06 公式整頁排版總量上限；B17〔待實測〕有重現再排（B09 已重現，移到第一節第 7 項）
- [ ] C10（後台編輯 label，僅站長）、C12（題圖寬高 CLS，要改匯出流程）、C13（1440 對齊）、C16（字型預載）、A10（舊表配對別名）
- [ ] E3 低優先：搜尋頁重新整理時「準備搜尋資料（1 / 13 包）」閃約 1 秒、搜尋返回後側欄「科目」也有焦點底、/settings→/guide 返回到 /me 而不是設定頁、淺色歷年考題圖例「答錯」點太淡；知識頁心電圖未載入時「點擊放大」標籤擠壓、浮動目錄與回頂鈕蓋到心電圖標籤、709 寬作答頁回頂鈕被底欄半蓋、Ch14 範圍起點下拉只列有題梯次、考場站成績頁無送分標示、系統頁沒有建議閱讀順序、比較表彈窗不顯示出處
- [ ] 詳解括號：E3-14 A3 掃到 9 題 10 處含中文卻用半形 `()`（105-1_MS_065、106-1_FA_028、106-2_makeup_BM_030、106-2_makeup_FA_071、109-2_FA_029、111-1_FA_022、111-2_BM_021、114-2_MS_049、115-2_MS_050），改題後跑 export_all_static.sh；低優先
- [ ] **考卷健檢**：A 已用腳本掃 135 卷 9,210 題，只有 10 題缺選項（已修 `c40fc51e`）。之後把檢查寫成 `scripts/check-papers`，加「匯出 vs 原始題本選項逐字比對」，每次 export 後跑；看圖、看語意的抽查再交 Muse 或低階模型
- [ ] `K3-b5` 螢光集中管理（評估）；筆記表格所見即所得建表（第二階段）
- [ ] `/guide/ai-key`「怎麼申請金鑰」補教學圖片（使用者用電腦螢幕截圖，Full HD 以上、裁要看的區塊）；AI 回答句尾「。」（不降品質才做）
- [ ] Workers Rate Limiting binding 精準限 POST（要改程式；目前靠 Cloudflare WAF 路徑規則）
- [ ] 留言：3 個帳號檢舉自動隱藏、頻率限制（1 小時 20 則、同題 1 分鐘 1 則）只在本機測過，正式站第一次發生時到後台「處理紀錄」確認；留言後台 AI 起草回覆見 feature-backlog 第二節
- [ ] D-4 後台改題同時存會互蓋、修改紀錄與待套用修改不在同一交易（只有站長，低優先）
