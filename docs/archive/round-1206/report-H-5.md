# H-5 回報：首頁「繼續」主按鈕（N2）

> 日期：2026-12-06｜分支：`h-5-continue`（起自 `main` `0ec196f`）｜工作目錄：`../rnhighpass-quiz-h`
> 資料庫：不改資料庫結構、**0 新增 Supabase 查詢**

---

## 一、改了哪些檔

- `src/lib/reading-position.ts`：`ReadingPosition` 新增 `updatedAt?: number`，`writePosition()` 寫入 `Date.now()`（相容舊版無時間戳的本機閱讀位置），供首頁與測驗活動比較先後
- `src/lib/recent-quiz.ts`：新增本機最近測驗記錄（`quiz:last-chapter:v1` 與 `quiz:last-paper:v1`），以 `useSyncExternalStore` 讀取並維持零 hydration mismatch
- `src/components/quiz/ChapterQuizRunner.tsx`：新增選填 `recentActivity` 屬性，進入作答或作答數更新時將最近一次章節測驗／單卷練習寫入本機 `localStorage`
- `src/app/(site)/chapters/[chapterId]/quiz/page.tsx`：傳入 `recentActivity`（`kind: "chapter"`，含章節名稱與目前 query 參數網址）
- `src/app/(site)/quiz/[subjectId]/run/page.tsx`：傳入 `recentActivity`（`kind: "chapter"`，例如「內外 3 章刷題」）
- `src/app/(site)/quiz/paper/[paper]/[group]/page.tsx`：傳入 `recentActivity`（`kind: "paper"`，記錄單卷練習毫秒時間，避免同日活動只靠 `last_day` 精度輸給本機閱讀）
- `src/components/home/HomeHeroActionsView.tsx`：新增首頁 hero 按鈕列 client 元件；依最近時間比較「知識頁／章節閱讀（`ContinueReading`）」「做到一半的考卷（國考目標卡 `pickContinuePaper`）」「章節測驗」，有則顯示「繼續：〈名稱〉」為唯一 `primary` 按鈕、「開始讀書」改為 `gray」；三者皆無則維持「開始讀書」為 `primary`
- `src/components/home/HomeHeroActions.tsx`：新增已登入首頁 hero 按鈕列 server 包裝，共用首頁 `HomePlanCard` 同請求的 `getUserPlans()` 與 `getAnswerData()`（`React.cache()`），不新增任何查詢
- `src/app/(site)/page.tsx`：hero 按鈕列改掛 `<HomeHeroActions>`／`<HomeHeroActionsView>`（被導回登入 `wasRedirected` 時維持登入為主、不顯示「繼續」；`?demo-plan=active|mixed|empty` 可預覽對應狀態）；目標卡內原本的「繼續」與底部 `ContinueReading` 皆保留；首次進站三選一卡片（A-2）位置不變、不互相遮擋
- `docs/specs/round-1206/h5-none-light.png`、`h5-reading-light.png`、`h5-paper-light.png`、`h5-paper-dark.png`、`h5-chapter-quiz-light.png`：1440×900 電腦版驗收截圖
- `docs/specs/round-1206/report-H-5.md`：本回報文件

---

## 二、驗收逐項結果

實測環境：Node 22.19.0 ＋本機 `pnpm dev -p 3400` ＋ 1440×900 Headless Chrome（CDP），全程 Console 錯誤 **0**、Uncaught 例外 **0**。

| 驗收項 | 實測方式 | 結果 | 輸出摘要與截圖 |
|---|---|---|---|
| 1. 三者都沒有時不顯示「繼續」 | Chrome CDP（`localStorage.clear()` → `/`） | 通過 | hero 僅顯示「開始讀書」（`primary`，`bg-blue-deep text-on-deep`）與「使用 Google 登入」（`secondary`），無「繼續：」按鈕；A-2 三選一卡片於最上方正常顯示不互擋。截圖：`h5-none-light.png` |
| 2. 最近一次：閱讀（`ContinueReading`） | Chrome CDP（造訪 `/chapters/412` → 回 `/`） | 通過 | `reading:position` 寫入 `updatedAt`；回 `/` 後 hero 主按鈕為 `繼續：內外 Ch02 免疫系統疾病`（`primary`，連 `/chapters/412`），「開始讀書」改為 `gray`（`bg-fill text-ink`），且 A-2 三選一卡片並存不重疊。截圖：`h5-reading-light.png` |
| 3. 最近一次：做到一半的考卷（國考目標卡算法） | Chrome CDP（清 `localStorage` → `/?demo-plan=active`，淺色與深色） | 通過 | hero 主按鈕為 `繼續：115-3 基礎醫學`（`primary`，連 `/quiz/paper/115-3/BM`），「開始讀書」為 `gray`，下方目標卡原本的「繼續」按鈕仍保留；淺色／深色皆正常。截圖：`h5-paper-light.png`、`h5-paper-dark.png` |
| 4. 最近一次：章節測驗（優先序勝過閱讀與考卷） | Chrome CDP（寫入較新的 `quiz:last-chapter:v1` → `/?demo-plan=active`） | 通過 | hero 主按鈕切換為 `繼續：內外 Ch02 體液與電解質平衡`（`primary`，連 `/chapters/412/quiz?unanswered=1`），「開始讀書」為 `gray`。截圖：`h5-chapter-quiz-light.png` |

### 截圖清單（電腦版 1440 寬，位於 `docs/specs/round-1206/`）

- `h5-none-light.png`：三者皆無時（僅顯示「開始讀書」主按鈕＋「使用 Google 登入」＋A-2 三選一卡片）
- `h5-reading-light.png`：最近一次為閱讀（「繼續：內外 Ch02 免疫系統疾病」為主按鈕、「開始讀書」為 gray，與 A-2 卡片並存）
- `h5-paper-light.png`：最近一次為做到一半的考卷・淺色（「繼續：115-3 基礎醫學」為主按鈕、目標卡內「繼續」保留）
- `h5-paper-dark.png`：最近一次為做到一半的考卷・深色
- `h5-chapter-quiz-light.png`：最近一次為章節測驗（「繼續：內外 Ch02 體液與電解質平衡」為主按鈕）

---

## 三、靜態檢查結果

```bash
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
npx next typegen && npx tsc --noEmit && pnpm lint && node scripts/check-ui.mjs && node scripts/supabase-usage-audit.mjs --strict
```

1. **`npx next typegen && npx tsc --noEmit`**：通過（**0 錯誤**）
2. **`pnpm lint`**：通過（**0 錯誤、0 新增警告**；僅剩既有 `scripts/table-merge.mjs` 第 34 行 1 warning）
3. **`node scripts/check-ui.mjs`**：通過（**全部項目 0 增加**，深色模式兩組宣告一致）
   ```text
   UI system 護欄(目前／基準)
         0 / 0     .tsx 內的色碼
         5 / 5     任意字級 text-[…]
        92 / 92    Tailwind 預設字級(text-xs／sm／lg／xl…)
         6 / 6     預設或任意圓角(rounded、rounded-md、rounded-[…]…)
         1 / 1     shadow-*(不含 shadow-pop、shadow-none)
         0 / 0     Tailwind 預設色盤(含 white、black)
         0 / 0     寫死白底／黑字(bg-white、text-black)
         3 / 3     引用 src/lib/ui.ts 的按鈕字串
         0 / 0     <div onClick>、<span onClick>
   沒有增加
   深色模式兩組宣告一致（[data-theme="dark"] === @media (prefers-color-scheme: dark)）
   ```
4. **`node scripts/supabase-usage-audit.mjs --strict`**：通過（exit 0；內容表 **0**、未分類 **0**；總計 56 處呼叫無新增）
5. **環境收尾**：已關閉 port 3400 開發伺服器、刪除 `rnhighpass-quiz-h/.next`

---

## 四、3,000 位使用者時的讀寫量

| 項目 | 單次／每人量 | 3,000 人估算 | 說明 |
|---|---|---|---|
| **Supabase 讀取** | **淨新增 0 次** | **0 次／日** | 未登入不呼叫任何資料庫查詢；已登入的 `HomeHeroActions` 共用首頁 `HomePlanCard` 同請求內的 `getUserPlans()` 與 `getAnswerData()`（`React.cache()`），不新增任何資料庫查詢 |
| **Supabase 寫入** | **0 次** | **0 次／日** | 閱讀位置與最近章節／單卷測驗時間皆存於本機 `localStorage`（約 150 bytes），不寫資料庫 |
| **額外流量（Egress）** | **0 KB** | **0 MB／月** | 僅沿用既有國考目標範圍內的精簡作答狀態陣列 |

---

## 五、跟本文件不同的地方與原因

- 無偏離規格。實作細節補充兩點：
  1. **只取「做到一半」的考卷（`reason === "recent_incomplete"`）**：若使用者剛建立國考目標、尚未在任何考卷作答過（`pickContinuePaper` 回傳 `newest_lowest`），不列入「做到一半的考卷」候選，確保未開始作答與無閱讀／章節測驗紀錄時符合「三者都沒有就不顯示」。
  2. **單卷練習補寫本機時間戳（`quiz:last-paper:v1`）**：因資料庫 `user_paper_state` 僅記錄台北日序號（`last_day`，精度為日），同日內先閱讀再練考卷時會無法比過閱讀的毫秒時間戳；在 `/quiz/paper/[paper]/[group]` 同步記錄本機 `updatedAt` 後，同日內順序可正確反映，跨裝置則仍退回 `last_day`。

---

## 六、需要 Opus 或使用者決定的事

1. **上線後以真實 Google 帳號補驗**：
   - 登入後於 `/chapters/412/quiz` 實際作答幾題後回首頁，確認英雄區「繼續：內外 Ch02 …」可直接帶回該章測驗。
   - 已有進行中國考目標且有未完成考卷時，比較「先讀章節 → 後做單卷」與「先做單卷 → 後讀章節」兩種順序，確認首頁「繼續」隨最後一次動作切換。

---

## 七、12-06 審後追加：至少答 1 題才記為最近測驗

- **程式修改**：
  - `src/components/quiz/ChapterQuizRunner.tsx`：`recentActivity` 的 `useEffect` 加入 `answeredCount < 1` 提早返回（章節測驗與單卷練習同規則；答滿交卷或重新開始不清除）。
  - `src/app/(site)/dev/quiz/page.tsx`：開發預覽頁補傳 `recentActivity`，供免登入直接實測開頁未作答／作答 1 題兩種情境。
- **實測結果**（Chrome CDP，`1440×900` 淺色）：
  1. 清除 `localStorage` → 開啟 `/dev/quiz?chapter=412` 不作答 → 檢查 `quiz:last-chapter:v1` 為 `null` → 回 `/` 不顯示「繼續」按鈕（截圖：`h5-quiz-unanswered-light.png`）。
  2. 開啟 `/dev/quiz?chapter=412` 點選第 1 題選項（`answeredCount = 1`）→ `quiz:last-chapter:v1` 立即寫入 → 回 `/` 顯示「繼續：內外 Ch02 免疫系統疾病」（`primary`）（截圖：`h5-quiz-answered-light.png`）。
