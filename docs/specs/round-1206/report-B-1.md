# B-1 回報：歷年考題頁 `/exams` 與單卷瀏覽 `/exams/[paper]/[group]`

> 日期：2026-12-06｜分支：`b-exams`（自 `main` `cf48e30` 開出）｜工作目錄：`../rnhighpass-quiz-s1`

---

## 一、改了哪些檔

- `src/lib/subject-groups.ts`：新增五考科正式全稱常數 `EXAM_GROUP_FULL_NAMES`（用於 `/exams/[paper]/[group]` 標題與 `<title>`）
- `src/lib/plans.ts`：新增 `examPaperBrowseHref`、`resolveSittingKeyParam`（相容 `106-2m` 與 `106-2-makeup`）與 `buildPaperGridData`（從 `meta.json` 考卷清單與已作答題號組出 `PaperGrid` 梯次與格資料）
- `src/lib/content/types.ts`：新增 `PaperBrowseQuestion` 型別與 `ContentSource.getExamPaperQuestions` 介面
- `src/lib/content/static-source.ts`：實作 `getExamPaperQuestions`，直接讀 `public/content-data/papers/<考卷>.json` 並依 `question_no` 排序，同時取出題幹掃描附圖清單（`scanned_exam` 且 `option_letter === null`）
- `src/lib/content/content-edits.ts`：在管理者 dev mode 疊加層補上 `getExamPaperQuestions`，讓網頁未套用修改也能即時反映於單卷瀏覽頁
- `src/lib/content/index.ts`：匯出 `PaperBrowseQuestion` 型別
- `src/lib/data.ts`：對外提供 `getExamPapers()` 與 `getExamPaperQuestions(paperKey)`（全部走 S1 靜態檔，不查 Supabase 題目表）
- `src/lib/nav-items.ts`：在側欄「學習」群組尾端新增「歷年考題」（`/exams`，不重排既有一列）並補上 `parentOf` 對 `/exams/[paper]/[group]` 的返回層級
- `src/components/plan/PaperGrid.tsx`：新增 `mode="browse"`、`getBrowseHref`、`showProgress` 參數支援 `/exams` 直接點擊進卷瀏覽（不開選單；未登入顯示題數、登入後顯示題數＋完成比例與三種狀態色），保留 `mode="plan"` 預設行為與介面完全不變
- `src/components/quiz/QuestionCard.tsx`：新增選填 `images?: string[]` 渲染考卷掃描附圖、開放 `mode="exam"` 支援「看這一題的答案與詳解」與題號錨點 `id="question-..."`，並於無選項文字的純圖片題（如 `115-1_OP_013`）揭曉詳解時補顯示 `正解` 標記
- `src/components/exams/ExamsGridView.tsx`：新增 `/exams` client 主檢視，吃全域題目範圍（server cookie＋`prefs:v1` 同步）、套用共用 `<PaperGrid mode="browse" />`，附「調整範圍」連至 `/me#scope`
- `src/app/(site)/exams/page.tsx`：新增 `/exams` server 頁，讀靜態 `getExamPapers()` 與 `getGlobalScope()`，登入後讀一次 `getAnswerData()`（未登入 0 次個人資料表查詢），並附僅限 `NODE_ENV === "development"` 的 `?demo-exams=active` 預覽參數
- `src/app/(site)/exams/loading.tsx`：新增 `/exams` 載入骨架頁
- `src/app/(site)/exams/[paper]/[group]/page.tsx`：新增單卷瀏覽 server 頁與 `generateMetadata`（分頁標題如 `115-3 精神科與社區衛生護理學｜歷年考題｜多保命護理測驗`），頁首提供「整卷模擬」與「只做還沒做的題」，下接「直接顯示答案」切換與依題號排序之 `QuestionCard` 清單
- `src/app/(site)/exams/[paper]/[group]/loading.tsx`：新增單卷瀏覽載入骨架頁

---

## 二、驗收逐項結果

實測環境：本機 `pnpm dev -p 3300` ＋ Headless Chrome（CDP，1440×900 電腦版），全程 Console 錯誤數 **0**、Uncaught Exception **0**。

| 驗收項 | 實測方式與摘要 | 結果 | 截圖（1440 寬，同資料夾） |
|---|---|---|---|
| 1. 方格與 `/plan` 同一元件、兩頁都正常 | 開 `/plan?demo-plan=active` 確認仍為選單模式（14 個範圍內梯次、`115-3_BM` `50/50` done、`115-3_FA` `28/50` partial、「展開範圍外的 13 個梯次」），點 `115-3_FA` 正常彈出「整卷模擬」（`/mock-exam/115-3/FA`）與「只做還沒做的題」（`/quiz/paper/115-3/FA`）、Esc 正常關閉；開 `/exams` 確認為瀏覽模式（135 格全為直接連結、0 顆選單鈕、27 梯次由 `115-3` 排至 `105-1` 含 `106-2 補`），開 `/exams?demo-exams=active` 確認登入後格內同時顯示題數與完成比例（`50 題 / ✓ 50/50`、`50 題 / 28/50`、`50 題 / 0/50`） | 通過 | `b1-plan-intact.png`、`b1-exams-grid.png`、`b1-exams-grid-logged-in.png` |
| 2. 點 115-3 PC 看到整卷、題號順序對、承上題正常、圖片正常 | 自 `/exams` 點 `115-3_PC` 直接導向 `/exams/115-3/PC`（無選單），整卷 50 題依 `115-3_PC_001`～`115-3_PC_050` 順序排列；頁首按鈕「整卷模擬」（`/mock-exam/115-3/PC`）與「只做還沒做的題」（`/quiz/paper/115-3/PC`）正確；`115-3_PC_018` 排於 `115-3_PC_017` 正下方，題幹正確顯示 `承上題（115-3-精社-17），照顧何先生的過程中...`（無殘留 Markdown 語法）。另實測掃描題幹附圖卷 `/exams/115-1/OP?reveal=1`（`115-1_OP_013.png` 載入成功 1288×1577，顯示 `正解 A` 與詳解）、選項內嵌圖卷 `/exams/108-2/PC?reveal=1`（`108-2_PC_051_A..D.png` 4 張全部載入成功）、補考卷 `/exams/106-2m/BM`（80 題，模擬考連結 `/mock-exam/106-2-makeup/BM`、未作答連結 `/quiz/paper/106-2m/BM`） | 通過 | `b1-exam-paper-115-3-pc.png`、`b1-exam-paper-115-3-pc-reveal.png`、`b1-exam-paper-images.png` |
| 3. 切「直接顯示答案」且看答案不算作答（Q4） | 預設載入 0 題展開詳解；點「直接顯示答案」後網址改為 `/exams/115-3/PC?reveal=1`、`aria-pressed="true"`、全部 50 題展開正解與詳解，期間發送至伺服器之 POST 請求數為 **0** | 通過 | `b1-exam-paper-115-3-pc-reveal.png` |
| 4. 全域範圍改成近 3 年後方格跟著變 | 至 `/me` 點「最近 3 年」後回 `/exams`，畫面立即改為只顯示範圍內 9 梯次（`115-3` 至 `113-1`、共 45 卷），按鈕顯示「展開範圍外的 18 個梯次」；點開後顯示全部 27 梯次 | 通過 | `b1-exams-scope-3y.png` |
| 5. 未登入可看 | 上述 `/exams`、`/exams/115-3/PC`、`/exams/115-1/OP`、`/exams/108-2/PC`、`/exams/106-2m/BM` 全程皆於未登入狀態完成驗證，無導向登入頁、無錯誤 | 通過 | `b1-exams-grid.png`、`b1-exam-paper-115-3-pc.png` |
| 6. 具體分頁標題 | `/exams`：`歷年考題｜多保命護理測驗`；`/exams/115-3/PC`：`115-3 精神科與社區衛生護理學｜歷年考題｜多保命護理測驗`；`/exams/115-1/OP`：`115-1 產兒科護理學｜歷年考題｜多保命護理測驗`；`/exams/106-2m/BM`：`106-2 補 基礎醫學｜歷年考題｜多保命護理測驗` | 通過 | — |

---

## 三、靜態檢查結果

執行指令：

```bash
npx next typegen && npx tsc --noEmit
node scripts/check-ui.mjs
node scripts/supabase-usage-audit.mjs --strict
pnpm lint
```

- `npx next typegen && npx tsc --noEmit`：通過（**0 錯誤**）
- `node scripts/check-ui.mjs`：通過（**沒有增加**，全數持平基準）
  ```text
  UI system 護欄(目前／基準)
       21 / 21    .tsx 內的色碼
        7 / 7     任意字級 text-[…]
       94 / 94    Tailwind 預設字級(text-xs／sm／lg／xl…)
        6 / 6     預設或任意圓角(rounded、rounded-md、rounded-[…]…)
        1 / 1     shadow-*(不含 shadow-pop、shadow-none)
       27 / 27    Tailwind 預設色盤(含 white、black)
        3 / 3     引用 src/lib/ui.ts 的按鈕字串
        0 / 0     <div onClick>、<span onClick>
  ```
- `node scripts/supabase-usage-audit.mjs --strict`：通過（總計 **48 處**｜內容表 **0**｜個人資料 36｜管理 12，**B-1 新增 0 處 Supabase 查詢**）
- `pnpm lint`：新增與修改的檔案皆 **0 錯誤、0 警告**（僅餘既有 `scripts/table-merge.mjs` 1 warning）

---

## 四、3,000 人時的讀寫量估算

靜態檔實測大小：`public/content-data/meta.json` 671 KB；`public/content-data/papers/*.json` 共 135 檔，平均 **165 KB**、最大 **215 KB**。

假設考季 3,000 位活躍使用者，平均每人每月開 `/exams` 10 次、開單卷瀏覽 `/exams/[paper]/[group]` 15 次（其中 70% 已登入，30% 未登入；約 20% 的單卷瀏覽會順手點選項作答約 10 題，其餘 80% 為看答案／瀏覽不作答）：

| 項目 | 單次請求讀寫 | 3,000 人／月估算 | 影響與評估 |
|---|---|---|---|
| **Supabase 內容表** | **0 次讀、0 次寫**（全部走 S1 靜態檔 `ASSETS` binding） | **0 次**（0 B） | 零資料庫內容負擔 |
| **Supabase 個人資料讀取** | 未登入：0 次資料表查詢（僅 `auth.getUser`）；已登入：每次開 `/exams` 或 `/exams/[paper]/[group]` 呼叫既有 `getAnswerData()` 1 次（讀 `user_paper_state` ≤135 列＋`user_activity` 1 列，約 6–12 KB） | 已登入約 `3,000 × 0.7 × (10 + 15) = 52,500` 次／月；Egress 約 **0.4–0.6 GB／月** | 完全共用既有 `getAnswerData()` 與 `React.cache()`，無新增表、無新增查詢，佔免費 5 GB 額度約 8%–12% |
| **Supabase 個人資料寫入** | 「直接顯示答案」與「看這一題的答案與詳解」皆 **0 次寫入**（Q4）；點選項作答時走既有 `record_answers()` RPC（每題 1 次 jsonb upsert，寫入量極小） | 約 `3,000 × 0.7 × 15 × 0.2 × 10 = 63,000` 次／月（皆屬單列 jsonb 合併，不增列數） | 與章節頁題目瀏覽完全同等級；`user_paper_state` 每人最多 135 列不膨脹 |
| **Cloudflare Workers CPU** | `/exams` 解析 `meta.json` 約 5–8 ms；`/exams/[paper]/[group]` 解析單卷 165 KB JSON＋`tables.json`/`tags.json` 約 10–15 ms | `3,000 × (10 × 7ms + 15 × 13ms) ≈ 80 萬 ms／月` | Workers Paid 每月含 3,000 萬 ms，僅佔 **2.7%**，寬裕 |

---

## 五、跟規格文件不同的地方與原因

1. **`/exams` 直接在 server 端用 `meta.json` 的 `getExamPapers()` 產生方格資料，不於瀏覽器端抓 216 KB `quiz-index.json`**：核對 `meta.json` 全部 135 卷題數與 `quiz-index.json` 完全一致（0 差異），改由 server 一次組出 `sittingsDesc` 與 `cells` 後直接 SSR 輸出，頁面無骨架閃爍、少一次 216 KB 瀏覽器下載，且與 `/plan` 共用同一份 `PaperGrid` 元件與完成比例算法（依 `parseQuestionIdMeta` 對每卷不重複已作答題數計算）。
2. **單卷瀏覽頁 `QuestionCard` 固定 `shuffleOptions={false}`**：歷年考題頁定位是「像翻考古題本」照原始考卷題號瀏覽，保留原考卷 A–D 選項順序可避免 50–80 張題卡在 hydration 時因打亂順序造成畫面閃動，也與詳解中的原始選項字母一致。
3. **補上題幹掃描附圖渲染（`QuestionCard` `images` prop）**：盤點靜態考卷檔發現全庫 10 題（如 `115-1_OP_013`、`112-2_PC_063`）的題幹附圖存在 `images` 欄位（`source_kind = 'scanned_exam'`、`option_letter = null`）而非內嵌於題幹 Markdown，且選項文字為空；在 `QuestionCard` 補上掃描附圖渲染與純圖題 `正解` 標記，確保驗收的圖片顯示正常。
4. **`/exams` 開發預覽參數 `?demo-exams=active`**：沿用 `/plan?demo-plan=active` 做法（僅 `NODE_ENV === "development"` 生效），讓本機無 OAuth 登入態時也能驗證並截圖登入後的格內完成比例；正式環境完全無效。
5. **分頁標題使用五考科正式全稱**：PC 考科正式全稱為「精神科與社區衛生護理學」，因此 `/exams/115-3/PC` 標題為 `115-3 精神科與社區衛生護理學｜歷年考題`（經根版面模板組合成 `115-3 精神科與社區衛生護理學｜歷年考題｜多保命護理測驗`）。

---

## 六、需要 Opus 或使用者決定的事

1. **「調整範圍」連結目前指到 `/me#scope`**：C-1 完成並合併後，C-1（或後續調整）可一併把 `src/components/exams/ExamsGridView.tsx` 的 `/me#scope` 改為 `/settings#scope`（即使暫不改，C-1 也會在 `/me#scope` 自動轉址到 `/settings#scope`）。
2. **已登入且該卷全部作答完時，單卷頁首「只做還沒做的題」按鈕行為**：目前維持可點（導向 `/quiz/paper/[paper]/[group]` 後會顯示既有的「這一卷都做完了」空狀態與「整卷模擬」按鈕）；若希望單卷頁首在全部完成時改顯示「已全部完成」標籤或次要樣式，可再調整。
3. **登入後端到端實測**：本機無正式 OAuth 登入態，登入後 `/exams` 格內完成比例與 `/exams/[paper]/[group]` 頁首完成數係以純函式＋`?demo-exams=active` 驗證，部署前或合併後可請使用者以真實帳號登入順手確認一次。
