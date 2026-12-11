# 知識庫進度(接續用)

> **任何知識庫工作開始前先讀這份檔案。** 做完一步就更新「目前狀態」與「下一步」
> 第 0–17 輪的完整紀錄(每輪步驟、需確認清單原文、各組細節)封存在 [archive/rounds/knowledge-progress-history.md](archive/rounds/knowledge-progress-history.md)；docs 其他檔案見 [README.md](README.md)

## 目前狀態(2026-11-02)

- **知識庫建完**：404 篇、題目涵蓋 8960/8960(11 科 100%)、chapters 對照涵蓋 660/660 個有題目的 H2
- **收尾**：A 標點、B 補連結、C chapters 抽查、D 需確認總表、E 寫回 Supabase 與部署、F 合併 main 都完成，見 [wrap-up-plan.md](wrap-up-plan.md)
- **線上版本**：workers.dev **f7614464**（2026-11-02，表格閱讀／收藏與手機登入轉址；預覽及正式各 443 項檢查通過）；前版：workers.dev **eec4f4c9**(2026-10-29，加上間隔複習；部署後 404 篇知識頁全部 200)；再前一版 e6cbcd11(段落考題分配、知識頁收藏、搜尋合併、梯次區間等)；前一版 132f64cf(2026-10-28，含 Batch 審稿修正 262 條＋介面小修)。免費方案的 10 ms CPU 上限造成之前兩次 1102，**使用者 2026-10-28 改訂 Workers Paid(US$5/月)**；部署後 414 篇知識頁全部 200、前 8 分鐘 480 個請求 0 錯誤(CPU p50 14–26 ms)。可以之後降回免費，降之前要先把各頁 CPU 壓到 10 ms 以下(模擬考站 p90 約 230–420 ms 也要處理)
- **Supabase**：questions 8960、question_tags 16674，與來源一致
- **Batch 知識頁審稿完成**(2026-10-28)：549 個候選問題，改 262(162 頁)、誤報 282、待確認 5(4 項，已列入 review-checklist)；紀錄見 [archive/reviews/batch-knowledge-review-2026-10-28.md](archive/reviews/batch-knowledge-review-2026-10-28.md)，已上線(132f64cf)

## AI 圖片補圖（2026-11-01）

- 首批膝關節與勃克式牽引已生成 v1、v2，原圖存專案外；v1 寫實畫風被否定，v2 改為線稿淡彩教材插畫，仍有內容疑點、待修改及使用者確認，未整合／未部署
- 膝關節追加 v3／v3b：依使用者定點回饋移除上方反折組織與斷接髕韌帶；髁間窩小突起仍殘留；使用者暫定接受 v3b 現況、小部分延後處理，本輪先停，不視為全部解剖或標籤審核完成
- 完整 prompt、來源、版本、疑點與接續步驟見 [首批紀錄](sources/ai-image-pilot-2026-11-01.md)
- 下一步：使用者確認畫風 → 修正底圖 → 底圖確認 → 中文標籤審核；Servier 圖保留

## 臥位補圖（2026-11-01）

- 使用者改為非解剖圖片優先；只製作左側臥與左辛氏；v1 被指出為右側，v2 已左右翻轉，側臥視線改朝枕面；使用者確認「這兩版可以」，兩張底圖通過；皮膚與滑液關節不生成
- 原圖與版本資料存專案外，完整 prompt、來源與疑點見 [臥位審核紀錄](sources/position-images-review.md)
- 下一步：以已通過的兩張 v2 製作中文標籤與重點引線，提供預覽另行確認；未整合、未部署

- 臥位第二批：仰臥 v1 與俯臥 v2 已由使用者確認通過；俯臥 v1 額外手臂已修除，舊版保留；未加標籤／未整合。第三批半坐臥 v1、高坐臥 v2 已經使用者確認通過；高坐臥依回饋將厚墊改為柔軟枕頭，精確角度未核對，不直接按 prompt 標數字

- 第四批：一般坐臥因與半坐臥過近暫不採用，改製低坐臥 v1，已由使用者確認通過；端坐前傾位 v1 因可用於呼吸困難與胸腔穿刺擺位，依使用者條件保留中性表情、仍待審；角度與支托詳見臥位審核紀錄，未加標籤／未整合

- 第五批：屈膝仰臥 v1、膝胸臥位 v1 已生成待審，完整 prompt 與疑點見臥位審核紀錄；端坐前傾位 v1 仍待確認，未加標籤／未整合

- 膝胸頭部改向待完成：使用者要求轉向遠側、近側顯示頭髮；工具兩次輸出安全檢查擋下，未產生新版，原圖與其他圖片保留；使用者另提供 Gemini 版，已存 knee-chest-gemini-v1.jpg，回饋比原版好，但頭仍未完全轉向遠側，候選待確認

- 第六批：截石臥位 v1、整床傾斜垂頭仰臥 v1 已由使用者確認通過，腳架對稱與床面支托列為核對項目；未加標籤／未整合，前批待確認狀態未自動變更

- 追加病床抬腿式仰臥（改良式垂頭仰臥）v1 已由使用者確認通過：頭背水平、抬高腿段，與整床傾斜式分開，未加標籤／未整合

- 臥位圖片本輪收尾：使用者表示做到這裡即可，停止新增與修圖；原圖、prompt、版本與審核狀態均已保存，中文標籤／網站整合留待後續安排

## 表格閱讀與收藏（2026-11-01）

- 知識庫 2,097 張表格已補持久 ID／標題，表內文字保留；整張左右滑、有色表頭／白底內容、手機滑動／電腦放大彈窗與收藏已接入，收藏清單位於「我的題本 › 表格」
- migration 0015 已套用，RLS 啟用；舊比較表依使用者驗收回饋移除灰白交錯列，分章內容與比較表入口不合併
- 知識庫建置、型別、修改檔案 ESLint、5 項表格測試及完整正式建置通過；402 篇來源與輸出內容保留驗證通過
- 第二次手機驗收調整：手機文章與閱讀區改白底；取消表格本身點擊／Enter 開啟，手機只滑動並保留右下角提示，表頭直接顯示收藏。桌機放大／收藏移入有色表頭右側、依 hover／聚焦顯示；前版輕點手勢邏輯已移除。知識庫保留有色表頭，獨立頁收藏在標題旁
- 收藏與表頭規則更新：星號固定顯示、收藏後黃色；兩個表格控制改小型灰底，恢復表頭原始列高，僅放大按鈕 hover／聚焦顯示。手機登入另重現區網 Origin 的開發 JS 請求 403，已補精確本機私人 IP 的 allowedDevOrigins，詳見 [手機開發登入紀錄](mobile-development-login.md)
- 使用者已確認手機進站保有登入狀態；桌機表格星號依回饋改透明無框融入表頭，仍常駐且收藏後黃色，放大閱讀按鈕保留原樣
- 使用者確認本輪功能目前皆可使用，暫無其他修改；程式 commit `f0f5385` 已推送 main，2026-11-02 部署 Cloudflare `f7614464`，預覽及正式站各 443 項檢查通過。正式網址：https://rnhighpass-quiz.jimmyni312.workers.dev；既有圖片草稿未納入本輪提交

## C2 表格合併（2026-12-04）

- 04_微免完成 19 對合併、5 對保留原表。逐科狀態與審查筆數見 [C2 作業手冊](archive/specs-2026-12/table-merge-playbook.md#七科目順序與進度)

- 10_精神 完成 20 對合併、4 對保留原表

- 08_產科 完成 25 對合併、2 對保留原表

- 02_病理 完成 20 對合併、10 對保留原表

- 03_藥理 完成 19 對合併、11 對保留原表

- 11_社區 完成 24 對合併、8 對保留原表

- 05_基護 完成 27 對合併、8 對保留原表

- 07_內外 完成 26 對合併、11 對保留原表

- 09_兒科 完成 26 對合併、11 對保留原表

- 01_生解 完成 29 對合併、11 對保留原表

- 00_共用 完成 40 對合併、6 對保留原表

## 下一步

1. **收尾 A2**：題目 AI 詳解套用標點規則(使用者已同意)；詳解錯誤更正要**先給使用者看做法**
2. **Batch 全面檢查**：2026-10-29 後醫物理用掉約 NT$1300，剩 **NT$437**(額度 2026-11-10 到期)。AI 詳解全量估 NT$380–560、不夠，**不做**；圖片 156 張估 NT$20 以內，使用者要做再做。用量見 [batch-usage-log.md](batch-usage-log.md)
3. **新梯次**：照 [new-sitting-import.md](new-sitting-import.md)；115-3(電腦化)試題公布後就可以開始
4. **功能**：見 [feature-backlog.md](feature-backlog.md)；「功能備忘錄」的項目要先跟使用者討論。2026-10-29 完成、commit 並部署(e6cbcd11)：段落考題重新分配＋綜合考題(K7)、知識頁收藏(K1)與建議改進(K8)、搜尋合併(P5)、年度次別篩選(L7)、錯題連到知識頁(L1)、UI 小修(P6)。`database/migrations/0014_knowledge_favorites.sql` 已套用到 Supabase(新表 user_knowledge_favorites、回報類型加 content)
5. **指引追蹤**：見 [guideline-watchlist.md](guideline-watchlist.md)，先查「優先」6 項有沒有新版，結果列給使用者決定
6. **需確認項目**：見 [review-checklist.md](review-checklist.md)，「待核對」使用者之後再看

## 常用指令

| 用途 | 指令(在 rnhighpass-quiz/) |
|---|---|
| 建置知識庫 | `node scripts/build-knowledge.mjs` |
| 題目解析與相關題 | `database/.venv/bin/python database/scripts/resolve_knowledge_questions.py`、`export_knowledge_questions.py` |
| chapters 抽查 | `database/.venv/bin/python database/scripts/audit_chapter_refs.py` |
| 標點檢查 | `python3 scripts/normalize-punctuation.py`(加 `--write` 寫入) |
| 來源重疊與圖片授權 | `python3 scripts/source-scan.py`、`python3 scripts/image-license-review.py` |
| 指引引用掃描 | `python3 scripts/guideline-scan.py` |
| 涵蓋報告 | `python3 /Users/jimmy/Projects/多保命護理分章/scripts/knowledge_coverage.py` |
| 寫回 Supabase | `cd database && .venv/bin/python scripts/sync_all.py`(只 upsert，來源刪掉的標籤要另外刪) |
| 部署 | 見 [deploy-size-plan.md](deploy-size-plan.md)：opennextjs build → upload 預覽 → `wrangler versions deploy <id>@100` |

## 更新規則

1. 每做完一步：更新「目前狀態」與「下一步」
2. 做到一半要停：在「下一步」寫清楚做到哪裡、缺什麼
3. 動到題庫(01／02)：兩邊同步，記在 `多保命護理分章/analysis/題目修正紀錄.md`，寫回 Supabase
4. 全專案 `pnpm lint` 會記憶體不足，改用 `NODE_OPTIONS=--max-old-space-size=8192 npx eslint <檔案>`
