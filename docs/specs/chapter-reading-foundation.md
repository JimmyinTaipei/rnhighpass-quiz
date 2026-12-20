# 章節閱讀與檢查檢驗擴充基礎規格

2026-12-20 · Astra high 規劃，待 Neon high 複核與站長決定 · 只定規格，未實作或套用

**建議 12/23 前鎖定現有資料格式，新增 migration 0 支。** 章節只負責編排，正文、表格、題目保持原身分。章內新寫的導讀與轉場先不掛個人工具。12/23 前必上 F0、F1、F2，正式站先關閉新版入口，內容可逐章追上。1/1 即使零章通過，原站仍能讀考點、看題、刷題。

依據為 [決策原則與 12-19 決定](../decisions.md)、[交辦流程](../agent-workflow.md)、[容量分級](capacity-tiers.md)、[章節分析](章節閱讀-分析-astra-2026-12-19.md) 的 B 案，以及專案上層「章節閱讀與檢驗擴充-製作計畫-2026-12-19.md」與「基護與行政-26章定案審閱單-2026-12-20.md」。審閱單尚待確認。下文「現況」依本機工作樹（HEAD `2caf7399`，含未提交的 12-19 設定），「新增」皆為擬議規格。

## 一、資料庫盤點與凍結

### 12/23 前必須套用（0 項）

[發布紀錄](../launch-plan.md) 記載 Supabase 至 0030、D1 notes 至 0008，和 `database/migrations/`、`database/d1-notes/migrations/` 的正向序列相符。這是文件及 SQL 核對，沒有連線驗證正式庫。`test_*`、`rollback_*`、`*_down.sql` 不在套用清單。0030 只替換作答函式，0008 補留言處理歷史，均不因新頁而重跑。

- Supabase 與 D1 均無新表、欄位、索引、約束、觸發器、權限、RPC 或回填。也不預建空表、不改題庫外鍵、不為開關建 `app_config`。容量分級文件的考季方案獨立於本案。
- F0 在 12/22 前由 A 依既有套用紀錄核對兩庫版本、0028 作答事件與 D1 0003 畫線等前提。若有落差，先列缺項與受影響功能，停止該功能放行，由 A 另審、確認授權後在截止前處理。不得把「有 SQL 檔」當成已套用或自動重跑整串。
- 預覽與正式共用兩庫，舊 Worker 必須能讀新版留下的每一筆資料。若站長改定首發要儲存新種類的帳號資料，須在凍結前重新審查本節。來不及就維持本版範圍，12/23 晚上不留結構工作。

### 確定不用改（10 項）

下表每列均為兩庫結構零變更。S 代表 Supabase，D 代表 Cloudflare D1。每列獨立試算 3,000 人，次數按明列的操作量計。讀寫為業務查詢、呼叫或邏輯列，未含驗證、索引維護、快取及補送。沿用舊功能會有原本的用量。未操作時，閱讀本身不得按原篇、段或題另查個資。

| 編號與範圍 | 現有表與欄位、舊資料相容 | 靜態檔／本機邊界 | 3,000 人用量 |
|---|---|---|---|
| N1 章節閱讀、目錄、開關、搜尋 | S、D 皆無寫入對象。沿用章 id、topic 與題庫匯出，不改 `questions`、`topics`，不恢復 0020 移除的關聯表 | 版本清單、來源、選段及反查全靜態。裝置不能自行授權 | 各讀 10 章／日為 3 萬次閱讀，內容 S/D 讀寫 0。若首批壓縮 100 KiB，約 2.86 GiB／日靜態傳輸，後續大節另計 |
| N2 檢查與檢驗 | S、D 無新欄位。保留原總覽、段與表，新詳頁採新 slug，舊個資仍回原頁 | `content/knowledge/lab/` 的 Markdown、圖源與既有索引，無本機內容副本需求 | 各看 10 頁／日為 3 萬次靜態內容讀取，S/D 內容 0。若登入且每次均更新知識頁末訪，原有 S 最多 3 萬次 upsert，圖片另計 |
| N3 重開原篇螢光筆 | D 0003 `highlights(user_id,slug,section_id,quote,prefix,suffix,start_offset,end_offset,content_hash,color,body_bytes)`，保留 id 與時間。`note_usage.bytes/count` 由觸發器共計，S 無 | 靜態段文協助定位，私有畫線留 D。開關關閉不搬不刪 | 暫停時一般章頁 0。重開各讀 10 篇／日，3 萬次按篇讀，若每次 30 列約 90 萬列。各新增 5 筆／日約 1.5 萬筆＋1.5 萬用量列異動。各存 100 筆 × 0.5 KB 約 150 MB |
| N4 原篇、段、表、題目筆記 | D 0001–02 `notes(user_id,target_type,target_id,subject,body_gz,body_bytes,ai_generated,title,pinned,bg_color)`，保留每則 id、時間及多則關係。CHECK 僅 `question/kb/table/free`。不加章節型別 | 靜態判來源，首版正文回原篇，題卡沿用筆記。未登入不另存草稿正本。`note_settings`、`note_quota_overrides` 不變 | 各開 10 次／日為 3 萬次目標讀，若 1–5 列約 3–15 萬列。各新增 5 則約 1.5 萬筆＋1.5 萬用量列異動，另讀設定。S 無新增資料表查詢 |
| N5 問 AI | D 0004 `ai_prefs(user_id,mode,budget)`、`ai_usage(user_id,month,fast,careful,micro,notified,receipts)`。沿用月累計與重送收據，主動存回答才走 N4，無問答歷程表 | 沿用裝置按帳號辨識的金鑰與瀏覽器請求。靜態只給原文，禁止輸出金鑰或私有內容 | 各開 1 次面板、問 10 次／日，約 3,000 次設定讀、3 萬次用量累加，提醒另計。全員每月 3,000 用量列，偏好至多 3,000 列。S 資料表 0 |
| N6 題目留言 | D 0005–08 最終 `comments(target_type='question',target_id,user_id,anon_no,kind,subkind,body,status,display_name)`。同題共用原串、回覆及 `comment_numbers`、投票、檢舉、停權、`comment_events`，不另編號 | 動態資料留 D，題號從靜態驗證。預設匿名，沿用審核、限流與已讀 | 各開 30 頁／日，每頁一次登記 ≤100 個不同題號，9 萬次計數。240 題同批分 3 次。點開清單每人一次另 3,000 讀，已讀另寫。各發 1 則約 3,000 新列，另計編號與事件。每人存 100 則 × 1 KB 約 300 MB |
| N7 收藏題、原篇／段、合格表格 | S 0009、0014、0015、0022–23，`user_favorites.question_id`、`user_knowledge_favorites.target`、`user_table_favorites.table_id` 各與 `user_id` 組主鍵。保留本人 RLS、三表合計 2,000 筆與失效收藏可取消 | 靜態解標題，狀態共用現有快照，裝置不取代帳號收藏 | 各取一次三表快照 9,000 查詢，各切換一項 3,000 次變更，章內再現 0 次。理論合計 600 萬列為限制乘積，不能據此保證免費容量足夠 |
| N8 作答與已答數 | S 0016、0017、0027–28、0030，`user_paper_state(user_id,paper,state)` 每卷一列，`user_activity(user_id,total_correct,total_wrong,days,…)` 每人一列。保留 `user_data_resets.reset_at` 與舊短陣列讀法。無 `user_answers` 新寫入 | 靜態題庫核答案，登入沿用 outbox，訪客即時對答不入帳 | 各實答 2 題／日逐題送約 6,000 RPC，正常套用各更新卷與活動約 1.2 萬列次。不是新增 1.2 萬列。看答案及重複展示 0 作答寫入 |
| N9 錯題、複習與標記 | S 讀 N8 的 `state`，最近錯且非手滑為目前錯題，曾錯看累計，不確定答對另列。標記走 `set_answer_marks`。不按章複製錯題 | 用靜態題號集合交集，裝置只暫存既有待送操作 | 各取一次分卷及活動共 6,000 查詢，已有結果再分章 0。各改一題標記 3,000 RPC。一般答錯已計 N8 |
| N10 續讀、學校範圍 | S 0013 `user_last_visit(user_id,slug,visited_at)` 只記真實知識頁。0018 `user_plans(id,user_id,kind,scope,status)` 沿用學校 `scope.subjectId/chapterIds/from/to`，不塞閱讀紀錄。D 無 | `reading:position` 舊格式保留，新增分帳號與範圍的本機位置，範圍取既有目標。無遠端逐段請求 | 各記 10 次／日共 3 萬次裝置更新，新增 S/D 0。若每裝置保留 20 個位置、每筆 0.5 KiB 約 10 KiB／裝置 |

容量按[站內容量基線](../網站/基本運作/額度與容量.md)管理。S 以 500 MB、每月 5 GB 規劃，18 MB 底量＋每人 60 KiB 約 194 MiB，350 MB 先處理。個資逼近 250 MB 依決策評估久未登入作答封存與復原，不刪舊資料。D 筆記每則預設未壓縮 8 KiB，壓縮後與畫線**共用**每人 1 MiB，3,000 人合計約 2.93 GiB，另算索引、列、留言與 AI。例外額度另核。重開前量測實際大小與日讀寫，不把規劃額度當剩餘空間。考季不擴永久上限，不依賴 Pro。

### 發布後才需要（5 項，均為選配評估）

首發對下列功能的額外遠端讀寫均為 0。P1–P4 有不改結構的路徑，P5 若要求帳號同步才需另案。這五項不代表已排定五次 migration。

| 項目 | 先上線方式與日後結構判斷 | 3,000 人情境與相容 |
|---|---|---|
| P1 多篇章內直接畫線 | 先回原篇，暫停期間不顯示畫線承諾。日後 D 沿用 `highlights.user_id/slug/section_id` 與 `highlights_user_slug`，按已載入的 slug 集合批查，不加 chapter 欄。靜態只供文字比對 | 各開 10 章、每章一次兩篇批讀約 3 萬次／日，若每篇 30 列約 180 萬列，寫入計 N3。長章分批且同篇不重查 |
| P2 新導讀／轉場筆記與 AI | 先關新稿工具。若日後需要，將通過的原創稿登記成有正式頁與穩定 slug 的靜態知識來源，接通索引、`kbTarget`、匯出及失效處理，沿用 D `notes(kb,target_id)` 與 N5。若堅持新 `target_type='chapter'` 就會碰 0001 CHECK，須另案重建驗證，不先放寬 | 各開一次並存一則約 3,000 目標讀＋3,000 筆與等量用量更新。無舊筆記搬移，不借 `free` 冒充 |
| P3 章／節討論串 | 首發只有題卡留言。日後 D `comments.target_type` 可另分 `chapter`，`target_id` 用獨立前綴如 `cr:390:assessment`。`comment_numbers.target_id`、匿名與限流有只看 id 的地方，故須全域不撞鍵。更新驗證、計數、回覆通知、後台與刪除後才開。靜態驗章鍵，不存本機公開留言 | 各讀一次、發一則約 3,000 清單讀、3,000 新留言，編號／互動另計。原題號不加前綴、不混串 |
| P4 帳號整章收藏 | 首版用續讀或學校範圍。日後可為正式章目錄保留不撞原篇的靜態鍵如 `chapter-reading-390`，S 沿用 `user_knowledge_favorites.target`，先改解析、清單分組、下架及取消，測舊版顯示失效項的相容性。不可拿第一篇代替 | 各收 1 章增加 3,000 列，仍受三表上限約束。若只做本機捷徑則 S/D 0，須註明不同步 |
| P5 跨裝置續讀 | 首版 N10。若一定要同步，現有單一 `user_last_visit.slug` 無法同時保留篇與多範圍位置。另案評估 S 新 `user_reading_position(user_id,scope_key,subject_id,chapter_id,section_key,item_id,version,updated_at)`，前三欄組主鍵、本人 RLS、上限、刪帳與備份同審。靜態檔不能保存私有位置 | 若限每人 20 列最多 6 萬列，按每列 256 B 約 15 MB 未計索引。各日讀一次、離章存 10 次為 3,000 讀、3 萬 upsert。舊本機位置保留，未核准例外窗口持續用本機 |

依據包括 [U1](personal-notes-u1.md)、[螢光筆](notes-phase-4.md)、[U3c](comments-u3c.md)。舊規格中的初始開關與舊表以現行程式及後續 migration 為準。核對點為 `src/lib/notes/{sources,targets,repo,access,permissions,highlights-actions,highlights-repo}.ts`、`src/lib/ai/{config,key-store,kb-prompt,usage-actions}.ts`、`src/lib/comments/{config,actions,repo}.ts`、`src/lib/{actions,answer-state,knowledge-favorites,last-visit-actions,plans,reading-position}.ts`。

## 二、錨點、個人工具與舊連結

**一個來源可以有多個閱讀入口。** 靜態索引保存「章、節、readingItemId → 來源與原題 id」和反向位置清單。章內 HTML id 只負責捲動，不得回寫個資。既有程式見 `src/components/learn/ArticleRenderer.tsx`、`src/components/notes/{TargetNotesDrawer,HighlightLayer}.tsx`、`src/components/notes/highlight-dom.ts`、`src/lib/{knowledge/index,table-pairs,notes/highlights-anchor}.ts`。

| 原身分 | 章內呈現與舊連結處理 |
|---|---|
| 原篇 `slug`、段 `slug#anchor` | 保留 `/learn/<slug>#<anchor>`、`/k/<slug>?s=<anchor>` 與原篇無 hash 入口。章內外框用 `cr-390-assess-main`，子段再附 `--<原段id>`。item 鍵限定小寫英數、單連字號，唯一且不重用。原 slug 和段 id 另存來源屬性，改寫本地 href、標題、表格、註腳、aria 關聯，兩篇同名 `summary` 不衝突。章內引用同一段只展開一次，其餘連回首次位置。缺段或跨篇不明時開原篇，不按標題猜 |
| 筆記與 AI | 文章、段筆記用 `kb`＋原 slug 或 `slug#anchor`，沿用 `kbTarget` 對已合併 `exam-points` 歸 `summary` 的特例，保留舊鍵可追溯。題目用 `question`＋完整 id，表格見下。首版正文顯示「回原篇寫筆記／問 AI」，面板關閉還原焦點。日後直接問只取當前來源題名、段名與該段或選字，表格獨立。禁止抓整章第一個 h1、相鄰原篇、私人筆記或其他題卡。個資動作重驗本人、scope 與 expected user |
| 表格 | 保留原 `data-table-id`。`tablePairKey` 將已合併 PDF 表與知識表對應至同一 `kb-…`，正式頁仍為 `/tables/<tbl_…>`。未合併知識表走 `/tables/knowledge/<kb-…>`。單獨 PDF 表沿用原頁及可解析的 `table` 筆記，不把裸 `tbl_…` 寫入僅接受知識表鍵的收藏表。共用表只畫一次，第二處保留跳點 |
| 題號與舊收藏、錯題 | 以 `Question.id`（含補考、補零）為準，顯示用題號另解析。題目搜尋 `/chapters/390?view=quiz#question-105-2_FA_012`、歷年卷 `/exams/<梯次>/<組別>#q-<id>`、原收藏本及錯題本清單、題卡、返回與篩選照舊。從清單明確轉章時帶完整指定題連結，找不到章內位置走原卷。原篇／段收藏走原網址，失效項保留原鍵、提示並可取消 |
| 舊章書籤 | `#map-<topicId>` 對照穩定節鍵，`#topic-<topicId>` 走原題區，`#topic-…-cross`、`#topic-…-knowledge`、`#map-…-knowledge` 與 `#chapter-comparison-tables` 仍有舊區塊可開。新頁無對應 DOM 時回同章舊檢視再展開。新 `#cr-…` 撤章時回舊考點相應節或章首，明示「本章暫時提供考點與考題」 |

### 拆篇與重開畫線的放行條件

1. 改原文前輸出受影響章、段、題解連結、搜尋別名、表鍵及前後文字差異。`complete-blood-count#wbc`、`#anemia`、`#platelets` 留在原總覽，保留可讀摘要、原表及「看詳頁」。新頁新鍵。舊錨點保留可尋址段或經審核的同篇別名。跨 slug 只給導讀連結，沒有自動搬移。搜尋保留原結果與別名，新增詳頁可單查，章節只索引章名、節名與反向入口，不重收原文。失效來源可從原筆記清單查看與匯出。
2. `src/lib/notes/config.ts` 的 `highlight: false` 維持。知識庫大調整結束後先由管理員 DEV 驗舊標記，通過再獨立重開原篇。`_intro`、原 `section_id` 與正規化空白後的 UTF-16 位移不變。依 `locateAnchor` 先驗 hash、原句及前後文，再限同段找唯一可信位置。原段消失才在**完整同篇**嚴格比對。數字、單位、否定詞或上下文有疑義一律待處理，不猜新篇、不改寫原筆。
3. 完整原篇確定無法定位才列出原句，供複製或本人刪除。章內未載入、漏選或只載部分段落顯示「回原篇核對」，不能報遺失。P1 需單一管理元件按來源分組，合併同色 CSS Highlights，避免多個圖層互蓋。禁止跨段、跨來源、嵌入、表格、題幹、選項及原始詳解畫線。驗收含同名段、重句、全文改版、兩篇同色、停用後重開與換帳號。

## 三、功能開關與撤章

仿照筆記常數寫法，另立 `src/lib/chapter-reading/config.ts`，避免章節公開連動個人工具。新增 `CHAPTER_READING_PUBLIC = false` 與 `CHAPTER_READING_DEV = true`。新增 `content/chapter-reading/approved.json` 初值 `{"schemaVersion":1,"chapters":{}}`。下例只示意一章已放行的格式，數字鍵是章 id 的十進位字串。

```json
{"schemaVersion":1,"chapters":{"390":{"version":3,"revision":"rev-390-3"}}}
```

`revision` 是該次審稿固定的唯一識別，另以建置輸入摘要鎖定內容（第四節）。新增伺服器端 `src/lib/chapter-reading/access.ts`，科目卡、學校目標、章頁、`@tree`、搜尋、續讀、預取及分段讀取共用同一判定。每個請求只算一次。一般公開檢查只讀靜態清單。DEV 沿用 `src/lib/auth.ts` 的 `admins.user_id` 本人查驗，沒有 devmode cookie 時不為此查表。

| 狀態 | 可見行為 |
|---|---|
| 模擬考站、章不存在 | 沿用 `isMockOnly()` 隔離與現有無效章 404，DEV 不越過 |
| 總開關開＋清單命中＋產物為 approved＋版本、revision、摘要全符 | 訪客及登入者可讀。章名、讀本章到正文，另有獨立「看考題」。目錄含零題節、題數、已收合趨勢和「舊考點」。題頁可回正文 |
| 任一條件不符或產物錯誤 | 不顯示空講義、鎖頭或未審摘要。保留「看考點／看考題」及舊章名預設。原無 map 資料則只顯示可用題目入口。直接進入新版定位時提供舊版與重試，章不存在以外不因缺稿 404 |
| 管理者在正式站預看 | DEV 開關允許且 `src/lib/dev-mode.ts` 的 `getDevMode()` 為真（`devmode=1` 加 `isAdmin()`），另顯示「預看本章」。明確選 `?view=map&previewReading=1` 才讀已打包的非公開版本，標狀態、版本與「不記錄」。未打包顯示「尚無預覽稿」。一般人偽造 cookie、查詢參數或直取分段都取不到 |

- DEV 使用伺服器私有清單和產物，按章明列准許預看的草稿／待審／已通過但未開章。不得放到 `public/`、公開搜尋、client import、公開預取或共用快取。各次取稿重驗權限，私有回應 `private, no-store`。不自動寫續讀、作答、outbox、收藏、留言或 AI。切換 DEV 後重新取頁並清掉預覽狀態。DEV 只負責顯示，不能繞過個資權限。共用資料庫的預覽站也不自動進入此模式。
- 單章出錯先從 `approved.json` 移除該 id，必要時也撤私有預覽，重建清單、索引與產物。其餘章版本不變。清單隨 Worker 版本發布，**撤章需要重新發布**。已開舊分頁可能仍顯示下載過的內容，切換或重載必須重判。分段載入失敗顯示舊考點與看考題，不循環重導。只有共用程式故障才關總開關或回上一個可用版本。
- 12/23 晚最後一次直接切正式，12/24 只修緊急錯誤。12/25 起每次變更含開章、撤章，由 A 經 `pnpm cf:upload` 取得預覽，AI 做回歸及改動頁、站長看過後才 `pnpm cf:publish <ID>` 切同一版。抽驗該章、相鄰章、舊題連結及無權限直取。回復不更動共用資料庫。

## 四、靜態資料契約與建置

### 來源與範例

新增 `content/chapter-reading/<subject>/<chapterId>.json`（UTF-8），原創 Markdown 放同層 `<chapterId>/<blockKey>.md`。每版一份編排，原文從 `public/knowledge-data/articles/<slug>.json` 解析。題目取 `public/content-data/chapters/<id>.json`，不把全文、題幹、答案或私人狀態複製進編排檔。以下為第 390 章的**單節節錄**，題號用於驗證格式，尚未選定練習。

```json
{
  "schemaVersion": 1, "subject": "05_基護", "chapterId": 390,
  "version": 3, "revision": "rev-390-3", "status": "draft",
  "intro": "390/intro.md",
  "sections": [{
    "key": "assessment", "parent": "steps", "order": 1,
    "natural_key": "護理過程的步驟>護理評估",
    "title": "護理評估", "coverage": "primary",
    "transition": "390/to-assessment.md",
    "items": [{
      "readingItemId": "assess-main", "source": "nursing-process#assessment",
      "includeChildren": true, "prerequisites": [], "sharedAt": null
    }],
    "practiceIds": ["105-2_FA_012", "107-1_FA_012"],
    "extensions": ["nursing-process#concepts"]
  }]
}
```

- `schemaVersion` 控制解析器，未知版拒絕。`subject` 為實際 subject id，`chapterId` 為正整數。`version` 按章單調遞增，`revision` 不重用。`draft → review → approved` 對應草稿、待審、通過。待審時凍結輸入摘要，通過另需 `reviewedBy/reviewedAt/sourceDigest`，僅留審核角色與日期，不公開私人審稿資料。通過仍需加入清單。改原稿、來源、表、題號或題解影響該版時退回待審，重算摘要重新核准，不靜默更新已審版。
- `sections` 列完整 H2/H3，穩定 `key`、`parent`（根為 null）、同層 `order` 與題庫排序分離。`natural_key` 精確比對題庫，建置解出數字 topicId，不依標題相似度。`coverage` 為 `primary/shared/pending/practice-only`。共讀項 `sharedAt` 指同章先前的 readingItemId，只輸出回跳。待補不能宣告完整通過。綜合題型列 `practice-only` 供章末核帳。零題節可主讀，`practiceIds` 可空。
- `items` 依陣列順序，`source` 為原 slug#anchor，`includeChildren` 必填，false 只取本段，true 展開核准子樹。`prerequisites` 為必要前導來源鍵陣列，先於主段呈現。前導亦須生成穩定跳點。`extensions` 為選讀鍵，`intro/transition` 只允許章目錄內路徑。展開後依原段、原表鍵去重，不搬文章頁首、所有題位、綜合考題或頁尾。導讀與轉場保留原創來源紀錄。
- 檢驗線沿用 `src/lib/knowledge/types.ts` 與 `scripts/build-knowledge.mjs` 的 `blood/specimen/imaging/function/invasive`。抽血必填 `bloodGroup`（`hematology/chemistry/gas/marker`），其他不用。新增靜態 `content/chapter-reading/lab-links.json` 記 `overviewSlug/detailSlug/method/anchor/aliases` 的對照，總覽保留比較表、常用情境與詳頁入口。檢驗詳頁驗檢體、方法、單位、參考區間及限制，影像改驗部位、視角、準備、安全事項、圖說授權與限制。先試 CBC＋白血球、影像總覽＋胸部 X 光。未審稿留公開建置樹外，避免 `lab/` 被既有流程直接收入。高風險數字、規範、圖權及去識別逐項核，缺證據先不公開。

### 新增建置與檢查

1. `scripts/build-chapter-reading.mjs` 排在 `scripts/build-knowledge.mjs` 後、Next 建置前。接入 `package.json` 與實際 Cloudflare 建置路徑。輸出公開小索引 `src/data/chapter-reading/index.json`、`public/chapter-reading/<id>/<revision>/manifest.json` 與按大節的 `<sectionKey>.json`（選中內容、來源、表鍵、題號引用、版本）。私有預覽只生成在 `src/lib/chapter-reading/generated/`，限 server-only 按章載入，限制樣稿數量。無公開章時索引可空。私稿只從新增的 `content/chapter-reading/preview.json` 按 id 與 revision 選取，預設空。公開與私有索引分開生成，不把私稿路徑或內容編進公開 manifest。清理舊產物，不能靠猜不到 URL 隱藏草稿。
2. `scripts/check-chapter-reading.mjs` 讀 `public/content-data/meta.json`、完整 topics、`src/data/knowledge/chapter-outline.json` 和 `src/data/cross-placement.json`，驗章科一致、父子完整、同層序與鍵唯一、無孤節或循環、零題節未裁、跨章 placement 可解析。練習每節 0–3 題，題號存在且屬該節範圍，重複引用只建一個題目實體。核第五節計數。拒絕未知欄位、非法路徑及未允許的 HTML。
3. 檢查 slug、段、子樹、必要背景、表格配對、圖片、舊錨與內連結，展開後無重複 DOM id、共讀循環、失效回跳。輸出「來源／表／題號 → 受影響章版」與前版差異。摘要涵蓋編排、Markdown、選段內容與依賴、題目版本，排除審核欄以免循環。`scripts/build-id.mjs` 目前排除一般 content/public 輸入，須讓匯入的 src 索引包含 revision 與摘要，驗內容單改也能更新，不能混用兩版分段。
4. 公開清單缺檔、狀態不符、摘要漂移或驗證不過要擋建置，撤出該章後其餘可發。非公開草稿只出錯誤報告，未過結構檢查不打包。測匿名抓靜態檔、頁面 payload、搜尋索引及 client bundle 都不含 DEV 專有文字。腳本不得連資料庫或依賴正式帳號。

## 五、題目入口、計數與作答

### 路由優先序

現況核對 `src/app/(site)/chapters/[chapterId]/page.tsx`、`@tree/[chapterId]/page.tsx`、`[chapterId]/quiz/page.tsx`，及 `src/components/reading/{ViewControls,ChapterMap,TopicTree,TopicSection,ReadingControls,ChapterActions,ReadingSidebar}.tsx`。目前 `parseViewMode` 只接受 map、quiz，無參數依 `fullyCovered` 決定。`ChapterActionsProvider` 的跨章勾選預設 false，影響刷題與 PDF，題目瀏覽另有折疊跨章區，不能假定現況已用網址同步。

| 入口 | 新規格 |
|---|---|
| `/chapters/<id>/quiz`、`/quiz`、歷年卷或原收藏／錯題頁 | 維持獨立流程，不導向正文。章刷題保留 `topic/xchap/from/to/unanswered/wrong/return/q/resume` 等，`q` 是該流程的數字位置，不能當完整題號。`/print/questions?source=chapter&chapter=390` 仍匯出題目，講義 PDF 後排 |
| `#question-<id>`、舊題區 `#topic-<id>` | 題目優先，切 `?view=quiz`，展開目標及所有祖先、跨章 details，載入後定位。若指定題屬範圍外，只臨時顯示該題並註明，可回原範圍，不更動全域或把例外算進範圍題數。指定節無題則顯示該節、看全部梯次／跨章或回正文，不偷換別題。不存在的題給原卷或搜尋 |
| `/chapters/390?view=quiz` | 直接看題卡。無定位才展開首個有題區與祖先。`reveal=1` 直接看答案。節入口如 `?view=quiz#topic-7297`。開觀念用原篇面板，Esc 或返回仍在原題。新增「回到護理評估」用已驗證的本章 item，不接受任意外部返回網址 |
| `/chapters/390`、`?view=map`、`#map-…` | 已放行進正文／目錄，舊 map 錨點到對應節。新增 `?view=map&legacy=1` 強制舊考點。未放行回原預設或明確指定的舊檢視。無指定 view 但有 `reveal=1` 視為看題。科目卡章名與兩動作為同容器獨立連結，保留題數、已答及考試標記 |
| 續讀、返回、考試範圍 | 明確指定位置優先於瀏覽器復原，再來才是主動續讀。一般章名從正文開始。只考 04、06、09 時，06 後到 09，末章回該考試。一般連讀 06 後到 07。考試失效提示並回科目，不推測另一個考試 |

hash 不送到伺服器。章容器在首次掛載、hashchange、返回及切 view 後安全解碼，比對白名單及章索引。若伺服器先送 map，客戶端用 replace 保留查詢與原 hash 切正確檢視，對齊後才允許寫續讀。無效編碼或缺錨要能停止重試。一般返回應恢復題號、展開狀態、位置及焦點，新指定題不能被還原位置蓋過。核對 `SearchApp.tsx` 的 `#question-`、`src/lib/chain-store.ts` 與 `PagedQuestionList.tsx` 的 `#q-`、`src/lib/question-ref.ts` 兩種題號寫法。

續讀另設 `reading:chapter:v1:<uid或guest>`，內按 subject＋本機範圍識別分組，記 `chapterId/sectionKey/readingItemId/version/updatedAt`。只記穩定可見項，節流、離頁補存，最多 20 個範圍。考試 id 與私有範圍放本機，不塞分享網址。舊 `reading:position` 仍供 `bySubject/last/topicId` 讀取，無新紀錄才退回舊入口。`ReadingSidebar` 的章級寫入不得蓋掉細位置。換版按 item → 原節 → 章首回退並提示。裝置拒存仍能讀。`src/lib/logout-cleanup.ts` 納入登出、換帳號、清資料及跨分頁清理，不混用訪客資料。

### 同一份題數

- 共用 `src/lib/{cross-placement,topic-tree,question-sets,global-scope}.ts`。H2 含自身及子節的題號聯集。M 為章內主題號集合，X 為按 full_title 與 natural_key 解析出的跨章聯集扣掉全章 M。先去重再按有效梯次篩選，網址有效的 `from/to` 優先，其次既有全域範圍，最後全歷年。從考試進入帶該次範圍。全科、跨章統計再取題號聯集，不加總父子或各章小計。
- 新入口把 `xchap=1` 明確傳給瀏覽、目錄、練題、刷題與題目 PDF，切換時不丟梯次。未勾時有效題集為範圍內 M，X 另標可追加數、舊折疊入口保留，展開跨章同步開關。純跨章顯示「看跨章 1 題」帶 `xchap=1`。零題照讀，隱藏空的練習按鈕。`practiceIds` 與有效集合取交集，顯示「就地練 N 題」和「看本節 M 題」，前者絕不另加到後者。舊歷年趨勢標清口徑。
- `@tree` 與正文使用同一個範圍結果，閱讀目錄依編排顯示，題樹維持原序和原編號。`ScopedQuestionBlock.tsx` 現有動態載入只延後掛載 `QuestionList`，已接收整批 questions。新正文路徑在整章查題與表格前分流，先送輕量題號索引與目標大節，展開才按需取精選題，避免把 240 題與多篇全文一起傳送。

### 一次選答只產生一個事件

1. 章內同題多處出現，共用一個以「帳號或訪客＋本次章節瀏覽＋完整題號」為鍵的狀態。第一處掛唯一可作答卡，其他位置顯示同步結果或「到這題」。可切換所在位置但先卸舊卡。以跨 view 保留的章級狀態管理，瀏覽歷史恢復只讀顯示結果。進出正文／題目檢視、收合、換答案模式、返回後不重送。`src/components/learn/QuestionList.tsx` 目前切換 browse 會換 key 重掛，章內必須將選答及提交鎖移到卡片以上。`QuestionCard.tsx` 受控時走 onSelect，選定單一寫入者，不能讓卡片及父層各送一遍。
2. 無作答時「看這一題的答案」、整組看答案、`reveal=1`、讀詳解、展開、程式恢復與題數計算都不呼叫提交、不進 outbox。正式測驗明確交「不會」保留既有錯答規則。訪客只在本次練習顯示結果，不在登入後補寫。登入狀態未定先鎖，預覽稿及待發布題目不入帳。管理員正常作答與預覽必須可區別。
3. 登入者第一次有效點選先同步鎖題，固定 `questionId/selectedOption/at`，沿用 `submitAnswersChunked → submitAnswers → record_answer_events`（`src/lib/answer-outbox.ts`、`actions.ts`、`answer-grading.ts`）。伺服器驗帳號、依靜態答案重判，沿用 `answerEventKey(userId,{questionId,at})`。補送沿用原 at，錯誤回報、排隊、成功、過期及重設拒絕沿用原流程。相同事件只能有一個待送來源，待送或結果不明時不允許另起重練。只有明確「再練一次」或新正式測驗才開始新作答。已答題數仍依 distinct 題號。
4. 例 `105-2_FA_012` 對應 `paper=105-2_FA`、`state["012"]`。0028 比較該題最後事件秒，同秒 duplicate，較早可能 late 且仍計活動、錯答可增加累錯。事件鍵用於回覆對照，資料庫沒有永久去重清單。舊 `record_answers` 備援也不能提供此保證。故不能靠兩次發送後讓 DB 消重。本案保證同一章內操作只產生一筆，跨裝置任意亂序重放不宣稱全域恰一次。N8 的正常 RPC 必須可用才放行就地提交，否則只給原有看題連結。

### 回歸樣本與放行門檻

| 樣本 | 必須通過 |
|---|---|
| 基護 Ch06（390） | `nursing-process` 的 concepts、assessment、diagnosis、planning 四組，再接 implementation、evaluation、care-plan-form 與 `documentation-orders#soapier`。保留零題 history、vs-medical。全歷年 62＋8，評估 topic 7297 為 18＋3，表單 0＋1 直達 `105-1_FA_011`。篩梯次或關跨章後各處一致 |
| 行政 Ch01（403） | 讀序 1、3、2、4、5、6，題庫勿重編。`management-theories#periods` 表只一次，零題子節照讀，43＋1，綜合跨章題只放章末 |
| 基護 Ch16（400）與 Ch13（397） | 束帶 3 題優先 `bandaging#triangle-binders`。長章 159＋81，原候選 101 段。用同裝置比對新舊首屏傳輸量、RSC、題卡掛載數與直達時間。正文首屏沒有全卷題幹或未選全文，目標題不被晚載內容推走 |
| 兩科與舊入口 | 本機靜態檔重算範圍 385–410，26 章逐章題數與審閱單皆符，1,860＋543 次收錄，聯集 2,182 題。審閱單 316 次原篇段落引用皆能解析，僅證實鍵存在。另測 CBC 舊三錨、表格配對、同名段、搜尋、錯題、收藏、歷年卷、指定題、撤章與返回 |
| 作答測試 | 同題兩處快速連按、收合再開、切答案再返回、離線補送、換帳號及 DEV。用測試替身核對請求、outbox、卷狀態、活動、錯題。看答案全 0，實答錯一次只有 1 個事件、累錯＋1、已答新增至多 1，重試不另造事件。手機 360／390／430、桌機、鍵盤、放大字、深色及 04→06→09 都要過 |

試版建議找 6–8 人，至少半數用手機，無提示完成直達指定題、讀後練兩題、看答案返回、接下一個指定章。每項至少 5/6 或 7/8 成功，找題中位時間不劣於現況。作答出錯一律不放行。以上是後續驗收，尚未執行走站。

## 六、實作拆包與交接

以下是後續交辦建議，工時為單人估算，未含等審與額度重置。**12/23 前必上 F0 → F1 → F2**。目標 12/22 前完成與複核，12/23 晚只切已通過版本。F0 是必過的資料庫審查，無空 migration 可交付。F1、F2 要能在沒有任何樣章的情況下獨立上正式。新增檔以下以「新」標示。元件簡寫皆位於 `src/components/`，章頁及 slot 均在 `src/app/(site)/chapters/`。

| 包、負責人 | effort／估時 | 預計改檔、相依 | 驗收與 12/23 前可行性 |
|---|---|---|---|
| **F0 必上・兩庫凍結與全部 migration 清單**，Astra high | high／1–2 小時 | 新 `docs/specs/reports/report-F0.md`。核對兩個 migrations 目錄及發布紀錄，預計 SQL 改檔 0 | 可。Neon high 複核 10＋5 項及版本，A 確認既有套用證據、無未處理必要 DDL。若有必要落差，補具上下版相容、回復、容量與獨立審核，限 A 獲准後截止前處理 |
| **F1 必上・最小契約與空清單**，Astra medium | medium／2–3 小時 | 新 `content/chapter-reading/approved.json`、`src/lib/chapter-reading/config.ts`、`scripts/check-chapter-reading.mjs` 及新 `scripts/test-chapter-reading.mjs`，依 F0 | 可。總開關關、空清單通過。測重複章鍵、壞版、未通過、缺稿及偽造清單均不放行。先用測試資料，不放真稿 |
| **F2 必上・入口與伺服器開關骨架**，Neon high | high／4–6 小時 | 新 `src/lib/chapter-reading/access.ts`、`[chapterId]/page.tsx`、`@tree/[chapterId]/page.tsx`、`subjects/ChapterGrid.tsx`，依 F1 | 可，須預留獨立審核。正式預設保持舊版，測管理員開關、偽造 cookie、非管理者、模擬考站、移除單章及無預覽稿。清單命中仍須有有效產物及 renderer 才能開。舊 map、quiz、hash、PDF、範圍均不變。無新增一般使用者 S/D 查詢 |
| R1 完整編譯與來源差異，Astra high | high／1–2 日 | 新 `scripts/build-chapter-reading.mjs`、擴 F1 檢查與測試、`package.json`、`scripts/build-id.mjs`，依 F1 | 不承諾。第四節全部驗證、26 章核帳、私稿隔離、舊產物清理、單章撤回可重建 |
| R2 正文、目錄、DEV 樣章與返回，Neon high | high／2–3 日 | F2 章頁與 slot、`reading/{ReadingSidebar,TopicTree,ViewControls,ChapterMap}.tsx`、`learn/ArticleRenderer.tsx`、新 `reading/ChapterReader.tsx` 與新私有分段讀取模組，依 F2、R1 | 否。驗第二至四節、兩篇同名段、首屏及長章、DEV 完整試讀、私稿直取失敗，公開清單仍空 |
| R3 找題與就地練，Neon high | high／2–3 日 | 章頁、`reading/{ReadingControls,ChapterActions,TopicSection}.tsx`、`learn/{ScopedQuestionBlock,QuestionList}.tsx`、`quiz/QuestionCard.tsx`、新 `reading/ChapterPractice.tsx`，依 R2 | 否。第五節全套，舊頁不退化，試算 N6、N8、N9 不倍增。由非製作者審作答與補送 |
| R4 科目、學校範圍與續讀，Astra high | high／1 日 | `subjects/ChapterGrid.tsx`、`plan/SchoolPlanSection.tsx`、`reading/ReadingSidebar.tsx`、`src/lib/{reading-position,logout-cleanup}.ts`，依 R2、R3 | 否。無巢狀連結，04→06→09、換版、換帳號、裝置拒存、目標刪除及舊紀錄均過。無新增進度查詢 |
| C1 兩份樣章與擴批，本機 Antigravity | medium／樣章 1–2 日 | 新 `content/chapter-reading/<subject>/{390,403}.json` 與同章 Markdown，依 F1 起稿、R1 驗稿 | 可先起稿，不承諾通過。Astra high 抽基護、Neon high 抽行政。站長看過才做 400、397，長章與錯連過關後再擴其餘 22 章 |
| L1 檢查與檢驗接入，本機 Antigravity | high／首組 1–2 日 | `content/knowledge/lab/complete-blood-count.md`、新詳頁及影像總覽 Markdown、新 `content/chapter-reading/lab-links.json`、R1 檢查，獨立接收 Muse＋Gemini 已查證稿 | 可先整理，公開不承諾。兩種模板各自過關，CBC 舊定位、別名、表、來源與圖片授權無缺，無新表。原段異動先過反查 |
| Q1 上線前回歸，Astra medium | medium／每批 0.5–1 日 | 新 `docs/specs/reports/report-Q1.md`、`scripts/test-chapter-reading.mjs`、經核准的 `approved.json` 與 `config.ts`，依對應 R、C 或 L 包 | 首章否。重跑第五節，對照開、關、再開與鄰章。每次只列已通過版，留 AI 與站長看過的版本紀錄 |
| H1 原篇螢光筆重開，Neon high | high／1 日起 | `src/lib/notes/config.ts`、新定位回歸測試，必要時 `src/lib/notes/highlights-anchor.ts` 與 `notes/HighlightLayer.tsx` | 否。知識庫調整完、第二節驗收與容量確認、站長同意後才開。P1 多篇直接畫線另案，不能跟著開 |

同一熱點檔依序交接，F2 完再動章頁，R2 完再交 R3、R4。R1 檢查腳本只有一條線修改。P1–P5 沒列入首發承諾。每包交 report、讀寫試算及對應說明頁變更。後續製作跑 lint、型別、UI、`node scripts/supabase-usage-audit.mjs --strict`、`node scripts/docs-sync-check.mjs` 及該包測試。strict 是內容查詢白名單檢查，另比對網路請求與 D1 讀寫，不能以它證明零額外流量。A 統一審查及發布，權限、資料異動、作答、收藏與部署由非製作者審。預覽驗收用測試替身或指定測試帳號，不向共用庫灌測試資料。

## 七、需要站長決定的事

| 時點與問題 | 建議 |
|---|---|
| 1．凍結前，是否接受首版不做跨裝置續讀、章級筆記／收藏與整章留言？ | 接受。鎖定 0 支 migration，續讀存裝置，工具回原篇或原題。若跨裝置是首發必要條件，12/22 前重審 P5，逾時保留本機版 |
| 2．科目卡是否直接提供「讀本章／看考題」，已開章的章名與 map 進正文目錄？ | 採用。趨勢收合，舊考點可回，未開章保留看考點與看考題。正式刷題維持獨立 |
| 3．章號固定，是否允許正文另排小節、保留零題與共讀？ | 允許。固定題庫鍵與外部網址，共用表和原段只展開一次。以行政 01 的 1、3、2、4、5、6 驗收 |
| 4．兩份樣章的篇幅、段末練習與擴批順序是否可接受？ | 先看基護 06、行政 01 手機試版。每節選 1–3 題或不放，先驗基護 16、13 再擴。這次規格不等於同意擴寫或公開 |
| 5．是否接受每次開章、撤章都要重新發布，1/1 只開通過的章？ | 接受。正式先空清單，管理者 DEV 預看。12/25 起依第三節雙方看過再切，無須共用庫開關。螢光筆仍依原決定等調整完成另驗 |
