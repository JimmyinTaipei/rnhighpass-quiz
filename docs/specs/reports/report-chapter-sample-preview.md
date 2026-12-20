# 章節閱讀樣章預覽

2026-12-20　Astra　分支 `astra-chapter-sample-preview`，由本機 `main` 的 `d05ecdd4` 開出，程式 commit `10fe0471`。待審，未合併、未部署

## 查看方式

在主站以管理者身分開啟 DEV，直接進入下列網址。樣章沒有主站導覽入口，按題數才離開樣章前往原章節。正式閱讀清單仍為空

| 章節 | 路徑 | 章首重點 | 可收合段落 | 不重複表格 | 主章＋跨章 |
| --- | --- | ---: | ---: | ---: | ---: |
| 基護 Ch06 護理過程 | `/dev/chapter-sample/390` | 5 | 22 | 10 | 62＋8 |
| 行政 Ch01 緒論與管理理論 | `/dev/chapter-sample/403` | 6 | 11 | 11 | 43＋1 |

電腦整頁圖在 repo 外 `/Users/jimmy/Projects/多保命測驗/工作文件/樣章截圖-2026-12-20/`，檔名為 `390-desktop.png`、`403-desktop.png`。使用 `scripts/shot.mjs`、1440 × 900 視窗、淺色、全部展開。扣掉瀏覽器捲軸後圖片為 1425 × 9742、1425 × 8508

## 取材與題目入口

下表按顯示順序列出原知識頁 slug 和段落錨點。題目網址為 `/chapters/<章號>?view=quiz#topic-<下表尾碼>`。題數按全梯次靜態題庫與原跨章對照計算，跳至正式頁後沿用該頁原有篩選

### 基護 Ch06

章首從 `nursing-process#summary` 取五步驟、初級資料來源、護理診斷 PES、成果目標、評值

| 大段 | 原篇與段落 | 主＋跨 | 尾碼 |
| --- | --- | ---: | --- |
| 基本概念 | `nursing-process` 的 `#history` → `#vs-medical` → `#problem-solving` → `#characteristics` | 3＋2 | 6006 |
| 護理過程的步驟 | `nursing-process` 的 `#assessment` → `#diagnosis` → `#planning` → `#implementation` → `#evaluation` | 59＋5 | 6007 |
| 表單與記錄 | `nursing-process#care-plan-form` → `documentation-orders#soapier` | 0＋1 | 7302-cross |

評估帶入主客觀資料、資料來源、收集方法與注意事項、評估架構。診斷帶入 PES、三種類型、命名過程與書寫。計畫帶入優先順序、目標種類、成果目標寫法、擬訂護理措施

### 行政 Ch01

章首從 `nursing-administration-overview#summary` 取管理過程、最高衛生行政機關，再從 `management-theories#summary` 取三個時期、古典三學派、新古典、現代

| 大段 | 原篇與段落 | 主＋跨 | 尾碼 |
| --- | --- | ---: | --- |
| 護理行政緒論 | `nursing-administration-overview` 的 `#concept` → `#process` → `#roles` → `#image` | 8＋0 | 6058 |
| 醫療組織系統 | `nursing-administration-overview#health-admin` → `organization-structure#types` | 2＋0 | 6060 |
| 管理理論總論與比較 | `management-theories#periods` | 6＋0 | 6059 |
| 傳統理論時期 | `management-theories#classical` | 8＋0 | 6061 |
| 修正理論時期 | `management-theories#neoclassical` | 12＋0 | 6062 |
| 新進發展理論 | `management-theories#modern` → `leadership-theories#fiedler` | 7＋0 | 6063 |
| 章末綜合題型 | 只列跨章入口 | 0＋1 | 7449-cross |

## 讀序與編排問題

- 兩章大段順序與例一、例二一致。基護先執行後評值，行政先醫療組織再理論總論，題庫編號均未改
- 例一只點名基本概念的兩個零題段。依同份審閱單的 `#concepts` 取材範圍，在這兩段後接問題解決法、特點與功能。原篇把問題解決法放在最前，樣章把它移到比較之後
- 行政新古典的三個主題在同一張表，保留原表並替霍桑、馬斯洛、X／Y 各加列跳點。三時期比較表只放一次。原單列為補強候選的兩個題庫小節未另寫新文
- 原文有「同書」「見下節」等依賴原篇上下文的字句，抽段後可能缺少前文或指到別段。這次保留原文，不另補情境、轉場或改動原知識頁
- 依本次需求，每大段末只列一個入口，省略例一的評估段內選題。純跨章段保留「本節 0 題」，點整列直接開該小節的跨章區
- 暫時編排以原摘要的行首選條目，以原表列文字定位三個跳點。將來變更原文時須重驗

## 改檔

- `src/app/dev/chapter-sample/[chapterId]/page.tsx`　獨立伺服器頁面，驗權後以原 renderHast、唯讀表格和原生 details 顯示段落
- `src/app/dev/chapter-sample/sample.ts`　伺服器專用的兩章讀序、原文選取、表列跳點與題數計算
- `src/proxy.ts`　只讓兩個樣章進唯讀驗權，拒絕未授權請求，設定快取標頭並略過一般登入刷新
- `src/lib/dev-mode.ts`　從 DEV 判定傳遞選用的唯讀模式
- `src/lib/auth.ts`　沿用既有管理者驗證，樣章選用唯讀 client
- `src/lib/supabase-server.ts`　唯讀模式只允許 GET／HEAD，擋下過期 session 的刷新及 cookie 回寫
- `src/components/shell/StandaloneSimSync.tsx`　開發時樣章忽略模擬顯示參數，避免寫入本機偏好
- `docs/網站/管理/DEV模式.md`　補樣章入口與限制
- `docs/網站/基本運作/架構.md`　同步主站 DEV 路徑與考場例外
- `docs/specs/checklist.md`　補待審交接狀態
- `docs/specs/reports/report-chapter-sample-preview.md`　記錄取材、差異與驗收

## 讀寫與驗收

- 無資料庫變更，無新增 SQL、RPC 或寫入。兩章各讀 2、4 篇靜態知識檔，另讀章節索引和題號，未套用 DEV 的 content_edits。3,000 位一般使用者照常使用主站或未開 DEV 直接請求樣章，新增資料庫讀寫均為 0
- 有效管理者進樣章時，proxy 和頁面各驗一次登入及 admins 本人列。每次正常直達共 2 次 Auth、2 次 admins 讀取，3,000 次有效直達為各 6,000 次，D1 與個人資料寫入 0 次。過期 session 不刷新，須在主站重新取得有效登入
- 依流程先跑 `pgrep -fl "next dev"` 確認沒有其他開發伺服器，再以 3500 埠執行。使用本機唯讀 Auth／admins 替身與獨立 Chrome，不使用正式帳號或正式資料庫，未在程式加入測試身分或驗權旁路
- 開發版兩章皆可收合及重開。整頁無重複 DOM id、重複表鍵、失效的頁內跳點或溢出表格。正文按鈕 0、瀏覽器例外 0，監測到的 Storage 寫入與非 GET fetch 都是 0。未掛收藏、筆記、螢光筆、留言、AI、續讀或題卡
- 初測發現 Next 的 RSC 可用 HTTP 200 傳回 notFound，已在 proxy 先驗權保證拒絕回 HTTP 404，頁面保留第二次檢查。Next 16 的開發伺服器會把渲染頁的快取標頭覆蓋為 `no-store`，因此另以本機正式建置驗證實際回應
- `node scripts/check-ui.mjs` 無新增，深色宣告一致。`node scripts/supabase-usage-audit.mjs --strict` 通過，內容表查詢 0。`node scripts/test-chapter-reading-access.mjs` 原有 11 項全過
- `node scripts/docs-sync-check.mjs` 結束碼 0，85 頁中原有 3 份知識庫 Gemini 文件缺少對應程式（c3-30-gemini、c3-community-gemini、c3-gemini-技能）。已同步 DEV 模式與架構。一般登入、裝置儲存和部署流程無變更
- `pnpm build` 通過，2,243 頁產生完成，樣章為動態路由，正式放行 0 章。既有 CSS 的 `::highlight` 有 8 則最佳化警告
- 本機 `pnpm start` 實測 HTML 及 RSC，管理者開啟 DEV 為 200，未登入、只有 DEV cookie、未開 DEV、一般會員、登入過期、非法章號均為 404。成功及拒絕均含 `Cache-Control: private, no-store` 且沒有 `Set-Cookie`。過期測例會出現 SDK 的 Read only 訊息，替身未收到刷新請求
- 驗證兩頁 HEAD 200、POST 404，其他 DEV 路徑抽驗 quiz 與 admin-analytics 仍為 404。10 個題目入口逐一與本機建置的正式章節頁 HTML 比對，全數存在，含兩個純跨章跳點
- 確認關閉開發、建置版與替身服務，收工重跑 `pgrep -fl "next dev"` 無結果
- `pnpm exec tsc --noEmit` 通過。`pnpm lint` 通過，0 錯誤，5 則既有警告在 scripts/e3-zero-check.mjs（4）及 scripts/table-merge.mjs（1）

## 交接

請 A 複核兩層權限、唯讀限制及樣章編排。沒有需站長先決定的阻礙，未合併、未部署
