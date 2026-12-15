# 凍結前修正（12-15 起，Astra 製作）

> 建立：2026-12-15 Opus（A）
> 來源：4A～4C 檢測報告（`docs/specs/reports/report-audit-A-code-security.md`、`report-audit-B-ux-flows.md`、`report-audit-C-ui-perf.md`，每項都有「位置／影響／修法」，**這三份就是細部規格**）＋ checklist 第十節 Duet R7 核實清單
> 目標：12/20 功能凍結前全部合併部署，之後跑 E-3 走查
> 已排除（不要做）：C01、C02、A01、A02、A06～A09、A11、A14、B01～B05、B16、B18 的「重做」路徑、B20（第一梯次與 `notes-table-ui-polish` #8 已修）；C10、C12、C13、C16、A10、D-4（延後到發布後）

## 一、線與包

| 線 | 對話等級 | worktree／port | 包（依序，分支接分支） |
|---|---|---|---|
| 線 1 | Astra **high** | `../rnhighpass-quiz-d`／3200 | P1 `astra-f1-ai-notes` → P2 `astra-f1-quiz-flow` |
| 線 2 | Astra **medium** | `../rnhighpass-quiz-s1`／3300 | P3 `astra-f2-login-plan` → P4 `astra-f2-rwd-a11y` → P6 `astra-f2-latex` |
| 線 3 | Astra **high** | `../rnhighpass-quiz-c`／不開 dev server | P5 `astra-db-a03-a05`（只出方案與 migration 草稿，**不套用**） |

**三條線可以同時寫程式，但 dev server 全機同時只能一個**（8 GB Mac）：要截圖前先 `pgrep -fl "next dev"`，有別人的就等；截完立刻關。lint／tsc 不受限

## 二、各包範圍

### P1 `astra-f1-ai-notes`：AI 逾時與筆記收尾（必 A 審：動到 AI 請求與筆記寫入）

| 項目 | 要做的事 |
|---|---|
| **A13（優先，題目 AI 已公開）** | `src/lib/ai/gemini.ts` 的模組層 `pending` 在請求懸置時會擋住同分頁所有提問。合併「手動取消」與「逾時」兩種 abort 訊號，依模式設上限（建議快速 60 秒、深入 180 秒，用 `?aimock=1` 加延遲驗證後可調），**任何結束路徑都要在 `finally` 釋放 `pending`**。`AiAskPanel.tsx` 區分「已取消／逾時／連線中斷」三種訊息，逾時文案要提醒「原請求可能已計費」，**不自動重送** |
| R7-01 | 筆記編輯器有未存內容時，SPA 站內換頁（底部導覽、頂欄返回、側欄）也要跳防丟稿確認。沿用 `DraftGuards.tsx` 既有機制，0 次額外查詢 |
| R7-03 前半 | `NoteBody` 渲染 `---` 分隔線；Markdown 表格最後一欄不被擠壓（最小欄寬或水平捲動）；收藏本預覽文字去掉 Markdown 符號（`#`、`**`、`|`、`-` 等） |
| R7 筆記載入 | 筆記清單讀取中不要顯示「0 組」，改骨架或「讀取中」 |
| A12 | 摘要分「讀取中／成功／失敗」，失敗時段落總覽提供一次重試，不把有筆記的段落當成未標記 |
| B19 | 離線取消「不確定」或補標錯因：伺服器沒接受、本機也沒寫進去時，恢復原標記並提供原地重試 |
| B24～B27 | 收藏本：鎖定時保留「⋯」節點或依筆記 id 回焦；置頂／換色後若跨頁，通知寫明並給「查看這則」；摘要失敗給「重新讀取」；空間管理匯出失敗在抽屜內顯示可朗讀的錯誤與重試 |

熱點：`src/lib/ai/gemini.ts`、`src/components/notes/*`、`src/components/notebook/NotebookList.tsx` 的 156～260 行（標記補送）

### P2 `astra-f1-quiz-flow`：作答流程與返回（必 A 審：動到作答寫入後的刷新）

| 項目 | 要做的事 |
|---|---|
| **R7-10／R7-17／R3 P1** | ① 錯題原地作答（`NotebookList.tsx` 723～737）與重做的「已移出錯題」toast，只在確認寫入且真的移出後出現（重做路徑第一梯次已修，**先確認原地作答與今日複習路徑**）② 返回 `/plan`、`/mistakes`、`/quiz` 時，**只有本分頁在離開後確實有新答題寫入**才刷新一次（dirty flag，寫入成功時設、刷新後清）。**紅線：嚴禁無條件每次切頁重查 Supabase**；`node scripts/supabase-usage-audit.mjs --strict` 必須 0 新增 |
| B07 | 建立返回攔截紀錄時記住是否真有站內來源，不用 `history.length` 推算；沒有來源就 replace 到 `reviewHref` |
| B08 | 結果頁內容區「返回」用 `lg` 斷點（`ChapterQuizRunner.tsx` 1746 行現在是 `md:block`，和 768 頂欄重複）；有歷史時共用能略過作答攔截的歷史返回，沒有時用白名單保留來源分頁、科目、錯因、次數篩選並 replace |
| B10 | 快照保存本輪實際顯示的選項排列或打亂開關；續答、題號格、結果、快捷鍵字母都用快照的，不讀全站當下偏好 |
| B23 | 作答情形 Sheet：「取消」恢復舊捲動位置；「跳題」後保留新位置並把焦點移到新題題幹（Sheet 捲動還原在 `overlays.tsx` 33～109 行） |
| C06 作答列部分 | `ChapterQuizRunner.tsx` 1993、2084～2086 行作答列在 `md` 以上仍保留底部安全距，橫向補左右 inset |

熱點：`src/components/quiz/ChapterQuizRunner.tsx`、`QuestionCard.tsx`、`lib/nav-history.ts`、`lib/use-back-link.ts`

### P3 `astra-f2-login-plan`：登入承接、目標、模擬考成績（必 A 審：登入與轉址）

| 項目 | 要做的事 |
|---|---|
| B06 | 空帳號在 `/plan/new` 的返回備援與「取消」指向「我的」或首頁，不要再進 `/plan` 被導回；保留明確選擇的 `kind` |
| B11 | 帳號已有同卷存檔時，維持本人存檔優先，但要顯示「剛考的那場沒有承接」的原因、場次時間；未確認前不覆蓋原存檔 |
| B12 | `/auth/callback` 失敗時保留已驗證的站內 `next`，首頁錯誤提示的重試按鈕帶回原目的地（`next` 必須照現有白名單驗證，防 open redirect） |
| B13 | 登入說明卡保留合法的 `edit` id；回站後以本人目標清單核對，找不到時回目標頁，不默默改成新增 |
| B14 | 學校／國考兩種草稿保留在父層（或有修改時切換前確認）；學校表單捕捉 fetch 本身拋出的錯誤，保留欄位並顯示錯誤摘要 |
| B15 | 段落／題目筆記抽屜的登入按鈕帶 hash；同分頁短暫記錄來源類型與目標 id（`sessionStorage`），登入後驗證、定位並重開筆記，失效回原文；**不保存訪客筆記內容** |
| B21 | `lib/plan-data.ts` 區分「讀取失敗／功能未啟用／確認無資料」；讀取失敗保留網址並給重試，不引導建立、不說已刪除 |
| R7-02 標示 | 模擬考成績頁：送分題的題號格標「送分」，分數旁加註「含送分 N 題」。計分規則不改（比照考選部一律給分） |

熱點：`src/components/plan/*`、`src/app/(site)/plan/**`、`src/app/(site)/auth/callback/route.ts`、`src/components/auth/CurrentPageLogin.tsx`、`src/components/mock-exam/ResultView.tsx`、`src/lib/mock-exam/session.ts`

### P4 `astra-f2-rwd-a11y`：浮動欄、對比、焦點與 RWD（可自審，A 抽查）

| 項目 | 要做的事 |
|---|---|
| C03＋C04 | 回頂鈕、答案表、返回膠囊、作答儲存失敗提示共用一個浮動欄（統一 `lg` 切換、可見項目垂直排列），驗收時失敗提示與目錄要能同時顯示不重疊 |
| C05 | 章節操作列內層 `flex-wrap`、窄寬切短標籤；長題組翻頁窄版只留「上一組／下一組」，題號範圍放第二行或 aria-label（用「思覺失調症」第 13 組驗收） |
| C06 其餘 | Sheet 無 footer 時可捲內容尾端取 `max(既有內距, env(safe-area-inset-bottom))`；底部導覽補左右 inset（作答列那段在 P2） |
| C07／C08／R6-05 | 檢討頁題號與「答案表」改 `text-blue-deep` 或 `text-ink-strong`；章節選中列改 `text-subj-ink`；模擬考「放棄本次」；三者淺、深色都 ≥ 4.5:1，並把這些配對加進對比測試（UiGallery 門檻改 4.5） |
| **C09＋B22** | 知識面板、模擬考 `ConfirmDialog`、`GuestLoginPrompt`：改用共用原生 Dialog（`showModal`）或背景 `inert`＋焦點循環；Esc 只關一層、關閉後回到開啟者、放棄確認仍先聚焦「取消」。只改焦點管理，不動 `KnowledgePanel` 的歷史紀錄邏輯（那段是 P2 的 B07） |
| C11 | 題組窄版改成「分頁」語意（區域標題＝第幾組／題號範圍），寬版 tab 與 panel 互相關聯 |
| C14 | 章節切換接回共用 `Segmented`；疾病標籤、疾病頁知識連結熱區 ≥ 44px |
| C15 | 移除過期的開始列偏移（`globals.css` 16 行 5rem）與計數器；刪除 1024 以下不可達的側欄浮層分支與 `wide` 樣式、未引用的 `pillTint`／`pillSubject`／`buttonLarge`（先 grep 確認沒有引用） |
| R7 視覺小項 | 1024 側欄不出捲軸、768 背景不露空框、404 頁跟隨深色、首頁手機章名不截斷、DEV 開關切換後畫面即時更新、設定頁補「刪除紀錄」連結 |
| R7-04／R7-05 | 500px 手機比較表彈窗水平捲動＋最小欄寬；出處欄的 `*斜體*` 轉成斜體 |

熱點：`src/components/ui/overlays.tsx`（Dialog 與 Sheet 安全距，**捲動還原段落留給 P2**）、`src/components/shell/*`、`src/components/learn/KnowledgePanel.tsx`（只動焦點）、`src/components/mock-exam/ConfirmDialog.tsx`、`GuestLoginPrompt.tsx`、`src/components/reading/*`、`src/app/globals.css`

### P6 `astra-f2-latex`：筆記與 AI 回答支援 `$...$`（12-15 使用者要求，可自審，A 抽查）

使用者偏好用 LaTeX，不要求 AI 改用 Unicode。目標：`$TXA_2$`、`$PGI_2$`、`$Ca^{2+}$`、`$PaCO_2$`、`$\frac{a}{b}$` 在筆記與 AI 回答裡正確顯示

| 項目 | 要做的事 |
|---|---|
| 渲染 | 用 **KaTeX**（`katex` 套件，**自帶 CSS 與字型，放在站內，不用 CDN**，`CSP_ENFORCE = true` 下 Console 0 違規）。接在 `src/lib/notes/format.ts`／`NoteBody.tsx` 的行內解析：`$...$` 行內、`$$...$$` 獨立一行；AI 回答面板（`AiAskPanel`）與所有顯示 `NoteBody` 的地方（題目、知識頁、表格、收藏本、自由筆記）一起生效 |
| 不誤判 | 開頭 `$` 後面與結尾 `$` 前面不能是空白；`NT$300`、`$300`、單獨一個 `$` 不轉；反引號程式碼內不轉；`\$` 跳脫成普通 `$`；KaTeX 解析失敗時顯示原文（`throwOnError: false`），不讓整則筆記壞掉 |
| 效能 | KaTeX 只在內容含 `$` 時才動態載入（`import()`），沒有公式的頁面不多載；記錄載入後 JS／CSS 增加多少 KB |
| 編輯器 | 編輯時保留原文 `$...$`（不做所見即所得）；預覽／存檔後顯示渲染結果 |
| 其他出口 | 匯出 Markdown 保留原文 `$...$`；收藏本預覽文字（去 Markdown 符號那段）把 `$TXA_2$` 顯示成 `TXA_2` 這類可讀文字，不出現 `$` |
| 提示詞 | `src/lib/ai/prompt.ts` 與 `kb-prompt.ts` 改成：化學式、離子、下標上標一律用 `$...$`（例：`$TXA_2$`、`$Ca^{2+}$`、`$PaCO_2$`），不要用 Unicode 上下標；刪掉 `kb-prompt.ts` 第 145 行的「優先 Unicode、不使用 LaTeX」 |
| 深色模式 | 公式顏色跟著文字色，淺深色都看得清楚 |

**驗收**：做一張樣本清單（寫進 `scripts/test-note-latex.ts`）逐條比對：`$TXA_2$`、`$PGI_2$`、`$Ca^{2+}$`、`$HCO_3^-$`、`$PaCO_2$`、`$\frac{1}{2}$`、`$$K^+ > 5.5$$`、`NT$300`、`價格 $5 和 $10`、`` `$x$` ``、`\$`、錯誤語法 `$\frac{1$`；再截圖：題目筆記（**實測題 `110-1_OP_013`，110-1 產兒第 13 題，換氣過度與 $CO_2$、$O_2$**）、AI 回答（`?aimock=1` 改用含公式的假回答）、收藏本預覽、深色模式；CSP 強制下 Console 0 違規
熱點：`src/lib/notes/format.ts`、`src/components/notes/NoteBody.tsx`、`src/components/notes/AiAskPanel.tsx`、`src/lib/ai/prompt.ts`、`src/lib/ai/kb-prompt.ts`、`package.json`（新增 `katex`，`pnpm install` 後一起 commit lockfile）

### P5 `astra-db-a03-a05`：資料庫方案（只寫方案，不套用）

1. 讀 A03、A04、A05 原文、`database/migrations/0028_answer_events.sql`、`test_0028_answer_events.sql`、`src/lib/notes/db.ts`、D1 的 `database/d1-notes/migrations/0001`～`0003`
2. 每項寫：根因、最小修法、要不要改表結構（`ALTER`）還是只要 `CREATE OR REPLACE FUNCTION`、前端要不要一起改、上線順序（先 DB 還是先前端、舊前端相容嗎）、3,000 人用量變化、回復方法
3. **A05 優先**：如果能用 `0028` 現有欄位的新位元（例如 128＝「當日已計分」）解決、不改表結構，就直接寫出 `database/migrations/0029_*.sql` 草稿，並在 `test_0028` 旁加 `test_0029` 覆蓋：同日第二次答對後切不確定再取消、送出前已標不確定、跨日取消
4. A04、A03 只寫方案和預估工作量，標出「發布前修」或「發布後窗口」的建議與理由
5. 產出 `docs/specs/reports/report-db-a03-a05.md`＋migration 草稿檔；**不連正式 Supabase／D1 執行任何寫入**，不改前端程式

## 三、共同驗收（每包都要）

1. `pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs` 無新錯誤
2. `node scripts/supabase-usage-audit.mjs --strict` 0 新增查詢
3. `node scripts/docs-sync-check.mjs`，有提到的說明頁一起更新
4. 截圖用 `scripts/shot.mjs --out docs/specs/reports`，電腦版 1440 為主；RWD 項目補 390／768／1024；深淺色各一
5. 每一項在 report 寫「原問題怎麼重現 → 修後怎麼驗證」
6. 有 `〔待實測〕` 標記的 B09、B17 不在這批，留給 E-3

## 四、3,000 人用量

除 P2 的「有新答題才刷新一次」外，本批都不應新增任何 Supabase／D1 讀寫。P2 的刷新只在「離開作答且有成功寫入」時觸發，上限＝原本每次作答結束後回清單的次數，report 要寫出估算
