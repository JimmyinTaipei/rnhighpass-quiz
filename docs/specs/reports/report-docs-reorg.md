# 文件整理交件

- 工作分支為 `docs-reorg`，功能依 `4e2e5253` 核對，整理後有 59 頁網站功能與 7 頁知識庫製作說明
- 工作目錄是 `../rnhighpass-quiz-c`，基準是開始時乾淨的 `main`
- 本次只新增文件與兩支本機腳本，更新套件的腳本入口與程式註解中的文件路徑
- 交件停在此分支供 Opus 審查

## 最終目錄樹

```text
docs/
├── README.md — 轉到文件總覽
├── 總覽.md — 兩大入口、名詞表與流程索引
├── 網站/
│   ├── README.md — 網站分區索引
│   ├── 總覽.md — 網站功能地圖
│   ├── 基本運作/
│   │   ├── README.md — 基本運作的說明頁索引
│   │   ├── 架構.md — 網站分開提供公開內容、登入和個人資料
│   │   ├── 額度與容量.md — 查看免費方案護欄、資料庫容量與考季規劃
│   │   ├── 部署與回復.md — 先上傳預覽、驗收後切換正式流量
│   │   ├── 備份.md — 每天將個人資料匯出到私有備份空間
│   │   ├── 登入.md — 用 Google 登入，讓個人紀錄跟帳號走
│   │   ├── 未登入能做什麼.md — 公開內容與一般試答可直接使用，帳號功能會提示登入
│   │   ├── 加入主畫面.md — 在手機主畫面放一個固定網站入口
│   │   └── 刪除我的資料.md — 從隱私頁清除目前帳號的個人資料
│   ├── 題目/
│   │   ├── README.md — 題目的說明頁索引
│   │   ├── 題目來源.md — 從歷屆考題與分章來源整理出網站題庫
│   │   ├── 題數口徑.md — 對照每種題數的範圍與計算來源
│   │   ├── 題目範圍.md — 用考試梯次限制預設顯示與出題
│   │   ├── 考頻與趨勢.md — 從歷年出題位置看章節和考點分布
│   │   ├── 跨章收錄.md — 同一題也可放在其他相關章節
│   │   └── 新梯次匯入.md — 把整理完成的新考卷放進主站及考場題庫
│   ├── 作答/
│   │   ├── README.md — 作答的說明頁索引
│   │   ├── 立即對答與交卷後對答.md — 選擇每題立刻看解析，或全部交卷再看
│   │   ├── 不會看答案.md — 卡住時直接看解析並把這題記為答錯
│   │   ├── 不確定.md — 把猜對或交卷前拿不準的題標出來
│   │   ├── 錯在哪.md — 為答錯的題做錯因或手滑標記
│   │   ├── 作答秒數.md — 記錄在各題停留並作答的時間
│   │   ├── 離開與存檔.md — 交卷或離開時處理已答題，暫時送不出去的先留在這台
│   │   ├── 國考模擬.md — 練習國考電腦化應試流程與計時交卷
│   │   └── 刷題設定.md — 按科目、章節與條件出一組練習題
│   ├── 複習/
│   │   ├── README.md — 複習的說明頁索引
│   │   ├── 錯題管理.md — 整理目前答錯的題與猜對的題
│   │   ├── 間隔複習.md — 在快忘記前，把該重做的題排回來
│   │   ├── 做題統計.md — 看近期做題量、正確率、弱章與錯因
│   │   └── 今天做這些.md — 從首頁找到可繼續的進度、到期複習與弱章
│   ├── 收藏/
│   │   ├── README.md — 收藏的說明頁索引
│   │   ├── 收藏題目.md — 用星號把題目放進收藏本
│   │   ├── 收藏知識頁.md — 收藏整篇知識頁或支援的段落
│   │   ├── 收藏表格.md — 把常用比較表或知識庫表格收在同一處
│   │   └── 收藏本.md — 集中找已收藏的題目、知識頁與表格
│   ├── 同步/
│   │   ├── README.md — 同步的說明頁索引
│   │   ├── 跟帳號走的資料.md — 登入同一帳號可取回已成功保存的個人資料
│   │   ├── 只存這台裝置的資料.md — 整理會留在瀏覽器或目前分頁的資料
│   │   └── 跨裝置數字更新.md — 說明同一帳號在不同裝置何時看到新數字
│   ├── 目標/
│   │   ├── README.md — 目標的說明頁索引
│   │   ├── 國考目標.md — 以預定考試梯次整理作答進度與弱章
│   │   └── 學校考試.md — 選出這次期中或期末要讀的章節
│   ├── 閱讀/
│   │   ├── README.md — 閱讀的說明頁索引
│   │   ├── 章節頁.md — 依科目和章節讀考點、題目及知識連結
│   │   ├── 知識面板.md — 在目前閱讀頁打開知識內容並回到原閱讀位置
│   │   ├── 比較表.md — 按考題表格或知識庫表格找對照資料
│   │   ├── 疾病索引.md — 按疾病標籤找題與相關知識
│   │   ├── 歷年考題瀏覽.md — 按梯次與科目閱讀考卷
│   │   ├── 搜尋.md — 跨考古題、知識頁與表格查關鍵字或題號
│   │   ├── 匯出PDF.md — 將試題或比較表整理成可列印的版面
│   │   └── 知識頁.md — 看完整主題、相關考題、圖表及參考資料
│   ├── 導覽/
│   │   ├── README.md — 導覽的說明頁索引
│   │   ├── 側欄與底部頁籤.md — 從全站選單切換到常用分區
│   │   ├── 返回規則.md — 返回站內上一頁，沒有時才回該功能的上一層
│   │   └── 目錄.md — 在長頁內跳到指定小節
│   ├── 提示/
│   │   ├── README.md — 提示的說明頁索引
│   │   ├── 操作提示與小卡.md — 在控制項旁解釋操作，或用小卡提示首次操作
│   │   ├── 登入提示.md — 在訪客要留個人紀錄或作答到特定時機時告知能登入
│   │   ├── 操作結果通知.md — 用短暫訊息回報成功、失敗或本機待同步
│   │   └── 更新紀錄與通知.md — 向學生顯示新版本的改動與已讀狀態
│   ├── UI/
│   │   ├── README.md — UI的說明頁索引
│   │   ├── 設計規範.md — 用一致的文字、色彩、元件和操作位置
│   │   ├── 元件.md — 查按鈕、卡片、清單、表單、提示和對話框的共用作法
│   │   ├── 深色模式.md — 用外觀設定切換淺色、深色或跟隨系統
│   │   └── 動態效果.md — 在換題、開合及回饋時讓變化易於辨認
│   └── 管理/
│       ├── README.md — 管理的說明頁索引
│       ├── 後台改題.md — 從題目或表格登記待套用的內容修訂
│       ├── 問題回報處理.md — 學生回報問題，管理者檢視與處理
│       ├── 使用統計.md — 管理者查看有登入使用者的網站使用摘要
│       ├── DEV模式.md — 讓授權管理者看到內容維護操作，也提供本機介面預覽
│       └── 贊助頁.md — 公開顯示單筆贊助、網站花費與聯絡方式
├── 知識庫/
│   ├── README.md — 編製索引
│   ├── 總覽.md — 文章、圖片、表格與考題對照統計
│   ├── 分類與頁型.md — 依領域、系統與內容類型找到知識頁
│   ├── 寫作規範.md — 按原有範本寫成能單獨閱讀、互相連結的知識頁
│   ├── 來源與授權.md — 記錄事實來源、引用與圖片授權
│   ├── 圖片.md — 管理知識頁插圖、疊加標籤和審核進度
│   ├── 表格.md — 在知識內文製作可閱讀、可定位的比較資料
│   ├── 與題目對照.md — 分清整篇相關考題、段落練習與頁尾綜合考題
│   └── 新指引追蹤.md — 定期找出需要重新核對來源的知識頁
├── agent-workflow.md — 交辦、回報、驗收與部署流程
├── launch-plan.md — 發布進度、容量觀測與計畫
├── feature-backlog.md — 待做與已完成的功能
├── test-walkthrough.md — 使用者實測流程
├── external-review.md — 外部審查
├── batch-usage-log.md — 批次用量與費用
├── knowledge-progress.md — 知識庫當前進度與待確認
├── knowledge-roadmap.md — 知識庫批次與跨輪移交
├── positioning.md — 知識庫定位、寫作與版型正本
├── review-checklist.md — 圖片與內容的待審清單
├── uptodate-scan.md — 來源掃描報告
├── image-license-review.md — 圖片授權盤點
├── guideline-watchlist.md — 指引版次與追蹤
├── wrap-up-plan.md — 知識庫的收尾流程
├── specs/ — 功能規格與交件報告
├── sources/ — 來源整理與圖像製作資料
├── archive/ — 歷史文件與已完成的紀錄
│   └── docs-2026-12/ — 封存的 16 份說明（見下表）
└── specs/reports/report-docs-reorg.md — 本次交件與待確認紀錄
```

## 舊檔去處

下表各舊檔已移入 `docs/archive/docs-2026-12/`，新頁以程式核對現況，舊檔保留舊決策及驗收脈絡

| 舊檔 | 現行說明 |
| --- | --- |
| [spec.md](../../archive/docs-2026-12/spec.md) | [網站/總覽](../../網站/總覽.md) |
| [database-guide.md](../../archive/docs-2026-12/database-guide.md) | [網站/基本運作/架構](../../網站/基本運作/架構.md) |
| [database-migrations.md](../../archive/docs-2026-12/database-migrations.md) | [網站/基本運作/架構](../../網站/基本運作/架構.md) |
| [supabase-budget.md](../../archive/docs-2026-12/supabase-budget.md) | [網站/基本運作/額度與容量](../../網站/基本運作/額度與容量.md) |
| [deploy-size-plan.md](../../archive/docs-2026-12/deploy-size-plan.md) | [網站/基本運作/部署與回復](../../網站/基本運作/部署與回復.md) |
| [cloudflare-anti-crawl.md](../../archive/docs-2026-12/cloudflare-anti-crawl.md) | [網站/基本運作/部署與回復](../../網站/基本運作/部署與回復.md) |
| [hint-system.md](../../archive/docs-2026-12/hint-system.md) | [網站/提示/操作提示與小卡](../../網站/提示/操作提示與小卡.md) |
| [search-audit.md](../../archive/docs-2026-12/search-audit.md) | [網站/閱讀/搜尋](../../網站/閱讀/搜尋.md) |
| [knowledge-tables.md](../../archive/docs-2026-12/knowledge-tables.md) | [知識庫/表格](../../知識庫/表格.md) |
| [knowledge-question-alignment.md](../../archive/docs-2026-12/knowledge-question-alignment.md) | [知識庫/與題目對照](../../知識庫/與題目對照.md) |
| [ui-system.md](../../archive/docs-2026-12/ui-system.md) | [網站/UI/設計規範](../../網站/UI/設計規範.md) |
| [ui-library.md](../../archive/docs-2026-12/ui-library.md) | [網站/UI/元件](../../網站/UI/元件.md) |
| [ui-audit-2026-10-28.md](../../archive/docs-2026-12/ui-audit-2026-10-28.md) | [網站/UI/設計規範](../../網站/UI/設計規範.md) |
| [motion-audit-2026-10-28.md](../../archive/docs-2026-12/motion-audit-2026-10-28.md) | [網站/UI/動態效果](../../網站/UI/動態效果.md) |
| [mobile-development-login.md](../../archive/docs-2026-12/mobile-development-login.md) | [網站/基本運作/登入](../../網站/基本運作/登入.md) |
| [new-sitting-import.md](../../archive/docs-2026-12/new-sitting-import.md) | [網站/題目/新梯次匯入](../../網站/題目/新梯次匯入.md) |

### 留原處

- [README.md](../../README.md)改為短入口
- [agent-workflow.md](../../agent-workflow.md)保留原路徑，交辦、回報、驗收與部署流程
- [launch-plan.md](../../launch-plan.md)保留原路徑，發布進度、容量觀測與計畫
- [feature-backlog.md](../../feature-backlog.md)保留原路徑，待做與已完成的功能
- [test-walkthrough.md](../../test-walkthrough.md)保留原路徑，使用者實測流程
- [external-review.md](../../external-review.md)保留原路徑，外部審查
- [batch-usage-log.md](../../batch-usage-log.md)保留原路徑，批次用量與費用
- [knowledge-progress.md](../../knowledge-progress.md)保留原路徑，知識庫當前進度與待確認
- [knowledge-roadmap.md](../../knowledge-roadmap.md)保留原路徑，知識庫批次與跨輪移交
- [positioning.md](../../positioning.md)保留原路徑，知識庫定位、寫作與版型正本
- [review-checklist.md](../../review-checklist.md)保留原路徑，圖片與內容的待審清單
- [uptodate-scan.md](../../uptodate-scan.md)保留原路徑，來源掃描報告
- [image-license-review.md](../../image-license-review.md)保留原路徑，圖片授權盤點
- [guideline-watchlist.md](../../guideline-watchlist.md)保留原路徑，指引版次與追蹤
- [wrap-up-plan.md](../../wrap-up-plan.md)保留原路徑，知識庫的收尾流程
- [specs/](../../specs/)保留原路徑，功能規格與交件報告
- [sources/](../../sources/)保留原路徑，來源整理與圖像製作資料
- [archive/](../../archive/)保留原路徑，歷史文件與已完成的紀錄

## 差異清單

| 舊文件及說法 | 目前文件、實作與依據 |
| --- | --- |
| [W1 錯題標記規格](../../archive/specs-2026-12/w1-error-marking-plan.md)「立即對答」有「送出」，作答前可標不確定 | [立即對答與交卷後對答](../../網站/作答/立即對答與交卷後對答.md)和[不確定](../../網站/作答/不確定.md)依 `src/components/quiz/ChapterQuizRunner.tsx` 的 `select`／`submitPicked` 分支與標記條件，按選項即揭曉；立即對答只有答對後能切換不確定 |
| [舊 UI 規範](../../archive/docs-2026-12/ui-system.md)第十八節寫章節頁一律返回該科，換章累積紀錄 | [返回規則](../../網站/導覽/返回規則.md)依 `src/lib/use-back-link.ts`、`src/lib/nav-history.ts` 和 `src/components/shell/BackOverride.tsx`，章節登記的科目頁只當退路，換章取代當頁，站內有上一頁先回上一頁 |
| [舊搜尋盤查](../../archive/docs-2026-12/search-audit.md)記載資料庫分頁、舊章節筆記卡與搜尋結果列預先顯示答案 | [搜尋](../../網站/閱讀/搜尋.md)依 `src/components/search/SearchApp.tsx` 與 `src/lib/local-search/`，瀏覽器讀搜尋包，結果分考古題、知識庫、表格；題目收合預覽不露答案 |
| [舊資料庫入門](../../archive/docs-2026-12/database-guide.md)以大量題目全文為起點，靜態化列為方案 | [架構](../../網站/基本運作/架構.md)依 `src/lib/content/static-source.ts`、`database/migrations/0020_slim_content.sql` 及靜態匯出，公開閱讀已用靜態內容，資料庫保留題號、考點索引及個人資料 |
| [舊容量預算](../../archive/docs-2026-12/supabase-budget.md)表內仍列 119 MB，曾寫「每日作答數每人每天 1 列、只留 90 天」 | [額度與容量](../../網站/基本運作/額度與容量.md)引用發布計畫 12 月 11 日觀測 18 MB；[做題統計](../../網站/複習/做題統計.md)依 `database/migrations/0016_answer_state.sql` 紀錄每人一列、保留 400 天每日資料 |
| [舊容量預算](../../archive/docs-2026-12/supabase-budget.md)將收藏 2,000 筆列為建議，容量估計也曾以此為假設 | 新容量頁保留假設性質，未用 2,000 筆推定現行統一上限；各類收藏由 `src/lib/actions.ts` 的對應入口讀寫，仍須區分查詢上限與實際限制 |
| [舊 UI 規範](../../archive/docs-2026-12/ui-system.md)只記本機元件展示，正式環境回 404 | [元件](../../網站/UI/元件.md)依 `src/app/(site)/admin/ui/page.tsx` 與 `src/proxy.ts`，正式站的本機開發網址仍受限，另有管理者開啟 DEV 才能看的展示 |
| [舊部署手冊](../../archive/docs-2026-12/deploy-size-plan.md)保存直接部署、歷次 CPU 問題與測試順序 | [部署與回復](../../網站/基本運作/部署與回復.md)依 `scripts/cf-deploy.mjs` 記錄上傳、預覽、指定版本切換的獨立操作，沿用發布流程的順序 |
| [舊考題對照](../../archive/docs-2026-12/knowledge-question-alignment.md)的舊內容曾容易讓人把頁首與段落的題數看成同一套 | [與題目對照](../../知識庫/與題目對照.md)依 `src/lib/knowledge/exam.ts`、`src/lib/knowledge/index.ts` 與 `src/components/learn/ArticleView.tsx` 分開描述整篇對照及題位分配，製作狀況也分別統計 |
| [舊提示草案](../../archive/docs-2026-12/hint-system.md)以小測驗與看答案的按鈕提示為主 | [操作提示與小卡](../../網站/提示/操作提示與小卡.md)、[登入提示](../../網站/提示/登入提示.md)、[操作結果通知](../../網站/提示/操作結果通知.md)另核對作答小卡與共用短訊息；`src/components/ui/overlays.tsx` 的一般通知 3.2 秒、有動作的 6 秒 |
| [舊知識庫表格](../../archive/docs-2026-12/knowledge-tables.md)把彙整成比較表入口列在後續順序 | [表格](../../知識庫/表格.md)與[比較表](../../網站/閱讀/比較表.md)依 `src/app/(site)/tables/` 與 `src/components/tables/KnowledgeTablesBrowser.tsx`，入口已有考題表與知識庫表格分流 |

## 待確認清單

- 規格點名「AI 金鑰登出清除」；主站及考場站的登入、登出、儲存鍵與畫面未找到使用者 AI 金鑰實作，請 Opus 確認是否指另一專案或尚未上線的功能
- 圖片待審核和待製作散見[需確認總表](../../review-checklist.md)、[知識庫進度](../../knowledge-progress.md)及[歷史批次](../../archive/rounds/)。同一圖片可能有多版，待製作時甚至沒有圖檔，沒有一套全庫可機讀的鍵，總覽無法給出可靠張數
- 圖片計數記法提案：已有圖檔在 credits 加 `status: draft|review|done`；尚無圖檔的項目在知識來源用 `::figure-todo` 加穩定識別。Opus／使用者先決定格式與各狀態的含義，再補建置支援及歷史資料
- 免費額度沿用 repo 的維護基線，18 MB 是 12 月 11 日發布計畫中的觀測；正式方案、現時用量、備份生命週期、Bot Fight Mode、爬蟲與頻率限制是部署端資訊，需由管理者確認
- 3,000 人的真實流量、回傳資料大小、同時登入與補送量取決於使用情形；容量頁保留可核對的一次操作模型和歷史假設，沒有足夠依據的項目填「未估」
- 題位對照的覆蓋表示至少有一題合乎盤點條件，仍需人工檢查題目和段落的貼合度；3 篇沒有產出的章節對照，是否要補由知識庫維護者判定
- 有 3 個仍顯示舊路徑的執行期字串，分別在 `scripts/cf-deploy.mjs:67`、`scripts/check-ui.mjs:105`、`src/components/dev/UiGallery.tsx:99`。這次程式變更限註解，請 Opus 決定能否另外更新 CLI 與展示文字
- 章節以網站功能稱呼分頁，額外列出加入主畫面、刪除我的資料、刷題設定、今天做這些及完整知識頁；請審查分頁粒度

## 路徑引用

- 跟現況有關的入口連到新頁；歷史文件中的舊規格與歷史段落連到封存版本
- 移動後的舊檔有調整必要的相對位置；規格 `docs/specs/docs-reorg.md` 內的舊檔名與舊路徑是此次搬移的交辦文字
- 下列為原地修改引用的檔案；搬入封存的檔案另見舊檔去處表

```text
content/knowledge/README.md
database/README.md
docs/agent-workflow.md
docs/archive/launch-plan-2026-11-to-12-05.md
docs/archive/round-1206/report-A-2.md
docs/archive/round-1206/report-A-3.md
docs/archive/round-1206/report-C-2.md
docs/archive/rounds/knowledge-progress-history.md
docs/archive/specs-2026-12/b2-plan.md
docs/archive/specs-2026-12/batch-17.md
docs/archive/specs-2026-12/d-line-plan.md
docs/archive/specs-2026-12/reports/report-13a.md
docs/archive/specs-2026-12/reports/report-17.md
docs/archive/specs-2026-12/reports/report-21-audit.md
docs/archive/specs-2026-12/reports/report-21a.md
docs/archive/specs-2026-12/reports/report-21b.md
docs/archive/specs-2026-12/reports/report-21d.md
docs/archive/specs-2026-12/reports/report-22a.md
docs/archive/specs-2026-12/reports/report-22b.md
docs/archive/specs-2026-12/reports/report-24.md
docs/archive/specs-2026-12/reports/report-26.md
docs/archive/specs-2026-12/reports/report-27.md
docs/archive/specs-2026-12/reports/report-H-14.md
docs/archive/specs-2026-12/reports/report-R2-2026-12-07.md
docs/archive/specs-2026-12/reports/report-R3-2026-12-07.md
docs/archive/specs-2026-12/reports/report-batch-13.md
docs/archive/specs-2026-12/reports/report-batch-21-neon.md
docs/archive/specs-2026-12/reports/report-batch-6.md
docs/archive/specs-2026-12/s1-baseline/report-P1.md
docs/archive/specs-2026-12/s1-baseline/report-P3.md
docs/archive/specs-2026-12/s1-static-content.md
docs/archive/specs-2026-12/search-comparison.md
docs/archive/specs-2026-12/table-merge.md
docs/archive/specs-2026-12/ui-system.md
docs/feature-backlog.md
docs/knowledge-progress.md
docs/launch-plan.md
docs/specs/batch-33.md
docs/specs/capacity-tiers.md
docs/specs/exam-trends-plan.md
docs/specs/question-sources.md
docs/test-walkthrough.md
open-next.config.ts
package.json
scripts/build-knowledge.mjs
scripts/cf-deploy.mjs
scripts/check-ui.mjs
src/app/(site)/api/me/route.ts
src/app/(site)/dev/quiz/page.tsx
src/app/(site)/dev/ui/page.tsx
src/app/(site)/layout.tsx
src/app/(site)/learn/[slug]/page.tsx
src/app/globals.css
src/components/dashboard/ChapterAccuracyList.tsx
src/components/dev/UiGallery.tsx
src/components/learn/ExpandableRows.tsx
src/components/mock-exam/ConfirmDialog.tsx
src/components/quiz/PagedQuestionList.tsx
src/components/tables/TablesBrowser.tsx
src/components/ui/bar-chart.tsx
src/components/ui/controls.tsx
src/components/ui/dash-card.tsx
src/components/ui/overlays.tsx
src/components/ui/page.tsx
src/components/ui/primitives.tsx
src/lib/bar-chart.ts
src/lib/knowledge/data-files.ts
src/lib/motion.ts
src/lib/utils.ts
```

## 腳本用法與實際輸出

### 文件同步提醒

- `node scripts/docs-sync-check.mjs` 預設比較 `main...HEAD`，加入已暫存、未暫存和未追蹤的檔案；可用 `--base <ref>` 指定比較基準
- `--files a,b` 可直接給同批路徑，資料夾對應包含底下各檔；同批文件標為「已更新」，仍須確認內容有跟上
- 額外提醒功能頁缺少對應程式、格式異常或對應路徑失效；一律以結束碼 0 結束
- 實際執行 `node scripts/docs-sync-check.mjs --base main` 共 187 行，首行為「文件對應：共 66 頁，0 項需修正」；由於本批程式差異是註解路徑，對應頁也一起出現在提醒
- 下例直接指定一個程式及同批修改的一個對應頁，展示兩種狀態

```text
$ node scripts/docs-sync-check.mjs --files src/lib/nav-history.ts,docs/網站/導覽/返回規則.md
文件對應：共 66 頁，0 項需修正
src/lib/nav-history.ts
  docs/網站/同步/只存這台裝置的資料.md（待檢查）
    連帶更新：跟帳號走的資料 → docs/網站/同步/跟帳號走的資料.md（待檢查）
    連帶更新：跨裝置數字更新 → docs/網站/同步/跨裝置數字更新.md（待檢查）
    連帶更新：登入 → docs/網站/基本運作/登入.md（待檢查）
  docs/網站/導覽/返回規則.md（已更新）
    連帶更新：側欄與底部頁籤 → docs/網站/導覽/側欄與底部頁籤.md（待檢查）
    連帶更新：搜尋 → docs/網站/閱讀/搜尋.md（待檢查）
    連帶更新：章節頁 → docs/網站/閱讀/章節頁.md（待檢查）
```

### 知識庫製作狀況

- `node scripts/knowledge-status.mjs` 或 `pnpm docs:status` 只改寫兩個標記中間；`node scripts/knowledge-status.mjs --check` 只比對，過期傳回結束碼 1
- 第一次 `--check` 列出製作狀況已過期，產生後再次檢查輸出「docs/知識庫/總覽.md：製作狀況已是最新」
- 實際產生的區塊如下

```markdown
### 文章及章節

| 項目 | 數量 |
| --- | ---: |
| 來源文章 | 404 |
| 有章節對照 | 401 |
| 未見章節對照 | 3 |
| 來源尚無已產生文章索引 | 0 |

### 依分類

| 項目 | 數量 |
| --- | ---: |
| admin | 33 |
| care | 64 |
| device | 8 |
| disease | 118 |
| drug | 68 |
| lab | 29 |
| pathogen | 17 |
| physiology | 50 |
| procedure | 17 |

### 依主領域

| 項目 | 數量 |
| --- | ---: |
| 護理行政 | 33 |
| 心臟血管 | 33 |
| 社區衛生 | 21 |
| 急重症 | 10 |
| 消化 | 11 |
| 內分泌與代謝 | 34 |
| 基本護理（概念） | 32 |
| 病理總論與遺傳 | 9 |
| 血液與免疫 | 32 |
| 感染 | 37 |
| 皮膚 | 6 |
| 骨骼肌肉 | 7 |
| 神經 | 26 |
| 產科 | 23 |
| 腫瘤 | 16 |
| 精神疾病 | 32 |
| 泌尿 | 19 |
| 生殖 | 8 |
| 呼吸 | 15 |

### 圖片及授權

| 項目 | 數量 |
| --- | ---: |
| 圖片檔案 | 154 |
| 授權清單登記 | 154 |
| 有標籤疊加資料的圖片 | 57 |
| CC BY-SA 登記 | 0 |
| CC BY-SA 待替換 | 0 |

### 授權分布（依登記）

| 項目 | 數量 |
| --- | ---: |
| 原創 | 97 |
| CC BY 2.5 | 1 |
| CC BY 3.0 | 4 |
| CC BY 4.0 | 50 |
| Public Domain | 2 |

- 待審核與待製作圖片目前以文字追蹤，清單見[需確認總表](../review-checklist.md)及[知識庫進度](../knowledge-progress.md)
- 替換狀態見[圖片授權盤點](../image-license-review.md)

### 表格與題目對照

| 項目 | 數量 |
| --- | ---: |
| 已索引的知識表格 | 2135 |
| 有表格索引的篇數 | 402 |
| 有整篇相關考題 | 398／404 篇 |
| 有段落或頁尾等題位實際含題 | 404／404 篇 |
| 有效題位 | 3176／3203 處 |
```

## 檢查

- 以下 Python 檢查掃全 repo 已追蹤的 Markdown，再加上工作區的文件；逐項解析相對路徑，列出指向已搬檔名的失效連結與新文件的失效連結

```sh
python3 - <<'PY'
# coding: UTF-8
from pathlib import Path
import posixpath
import re
import subprocess
from urllib.parse import unquote

moved = {"spec.md", "database-guide.md", "database-migrations.md", "supabase-budget.md", "deploy-size-plan.md", "cloudflare-anti-crawl.md", "hint-system.md", "search-audit.md", "knowledge-tables.md", "knowledge-question-alignment.md", "ui-system.md", "ui-library.md", "ui-audit-2026-10-28.md", "motion-audit-2026-10-28.md", "mobile-development-login.md", "new-sitting-import.md"}
paths = subprocess.check_output(["git", "-c", "core.precomposeUnicode=true", "ls-files", "-z"]).decode().split("\0")
paths += [p.as_posix() for p in Path("docs").rglob("*.md")]
new = ("docs/網站/", "docs/知識庫/", "docs/總覽.md", "docs/specs/reports/report-docs-reorg.md")
broken_moved, broken_new = [], []
for name in sorted(set(paths)):
    source = Path(name)
    if source.suffix not in {".md", ".mdx"} or not source.is_file():
        continue
    fence = None
    for n, line in enumerate(source.read_text(encoding="utf8").splitlines(), 1):
        marker = re.match(r"^ {0,3}(`{3,}|~{3,})", line)
        if marker:
            token = marker[1]
            if fence is None:
                fence = token
            elif token[0] == fence[0] and len(token) >= len(fence):
                fence = None
            continue
        if fence is not None:
            continue
        for href in re.findall(r"\]\(<?([^\s)>]+)>?\)", line):
            href = unquote(href.split("#", 1)[0])
            if not href or re.match(r"(?:[a-z]+:|/)", href):
                continue
            target = posixpath.normpath(posixpath.join(source.parent.as_posix(), href))
            if Path(target).exists():
                continue
            if Path(href).name in moved:
                broken_moved.append((name, n, href))
            if name.startswith(new):
                broken_new.append((name, n, href))
for item in sorted(set(broken_moved + broken_new)):
    print(*item, sep=":")
print(f"指向已搬文件的失效連結：{len(broken_moved)}")
print(f"新文件失效的相對連結：{len(broken_new)}")
raise SystemExit(bool(broken_moved or broken_new))
PY
```

- 上述檢查輸出

```text
指向已搬文件的失效連結：0
新文件失效的相對連結：0
```

- `git diff --check main`、兩支新腳本的 `node --check`、`node scripts/check-ui.mjs` 通過
- 在暫存的獨立 Git fixture 驗證分支差異、已暫存、未追蹤、資料夾對應、缺少對應與路徑失效；連帶頁標記與無效基準仍結束碼 0 均符合預期
- 無 build、開發伺服器、Supabase 操作或部署；無 push 或合併
