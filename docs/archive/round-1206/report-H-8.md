# H-8：導覽改名與排序 回報

> 分支：`h-8-nav`（基於 `main`）｜工作目錄：`../rnhighpass-quiz-h`

## 1. 改了哪些檔

1. `src/lib/nav-items.ts`：調整 `NAV_SECTIONS` 分區順序（首頁 → 搜尋 → 學習 → 刷題 → 我的）、調整「學習」與「刷題」子項目順序、「學習」手機頁籤落點改為 `/learn`、將「歷年考題」改「歷年考題瀏覽」、「歷年考題模擬」改「國考模擬」、「回報問題」改「問題回報」，並修正 `parentOf()` 中 `/plan` 子頁返回標籤為「考試目標」。
2. `src/app/(site)/exams/page.tsx`：將頁面 `metadata.title` 由「歷年考題」改為「歷年考題瀏覽」。
3. `src/app/(site)/exams/[paper]/[group]/page.tsx`：將 `generateMetadata` 標題與頁首副標題連結由「歷年考題」改為「歷年考題瀏覽」。
4. `src/components/exams/ExamsGridView.tsx`：將 `PageHeader` 標題由「歷年考題」改為「歷年考題瀏覽」。
5. `src/app/(exam)/mock-exam/layout.tsx`：將 `generateMetadata`（主站回傳「國考模擬」，`isMockOnly()` 維持「多保命 護理師線上模擬考」）與頁首副標由「歷年考題模擬」改為「國考模擬」。
6. `src/app/(exam)/mock-exam/(browse)/select/page.tsx`：將主站模式頁首 `<h1>` 由「歷年考題模擬」改為「國考模擬」。
7. `src/app/(site)/settings/page.tsx`：將題目範圍說明文字中的「歷年考題模擬」改為「國考模擬」。
8. `src/app/(site)/report/page.tsx`：將頁面 `metadata.title` 與 `PageHeader` 標題由「回報問題」改為「問題回報」。
9. `src/app/(site)/me/page.tsx`：將協助列表中的「回報問題」改為「問題回報」。

（備註：未改任何網址，`/exams`、`/mock-exam`、`/report` 維持原路徑；「我的題本」名稱依規格維持不變；`src/app/(site)/mistakes/page.tsx` 與 `src/app/(site)/dev/mistakes/page.tsx` 上的按鈕文字為「我的回報進度」，非「回報問題」，故未更動。）

## 2. 驗收逐項結果

### 頁面標題與內容確認（`curl http://localhost:3400`）

- `/exams`：`<title>歷年考題瀏覽｜多保命護理測驗</title>`、`<h1>歷年考題瀏覽</h1>`
- `/exams/115-3/PC`：`<title>115-3 精神科與社區衛生護理學｜歷年考題瀏覽｜多保命護理測驗</title>`
- `/report`：`<title>問題回報｜多保命護理測驗</title>`、`<h1>問題回報</h1>`

### 截圖（存於 `docs/specs/round-1206/`）

- 電腦版側欄（淺色，1440×900）：`h8-sidebar-light.png` — 確認分區順序為 首頁 → 搜尋 → 學習（知識庫 → 科目 → 歷年考題瀏覽 → 疾病索引 → 比較表）→ 刷題（刷題 → 國考模擬 → 我的題本）→ 我的（考試目標 → 統計 → 問題回報 → 設定 → 隱私與資料）。
- 電腦版側欄（深色，1440×900）：`h8-sidebar-dark.png` — 同上，深色模式顯示正常。
- 手機版底部頁籤（寬 500×844，註：macOS headless Chrome 視窗寬度下限為 500px）：`h8-mobile-tabs.png` — 確認底部頁籤順序為 首頁 → 搜尋 → 學習 → 刷題 → 我的，且 `/learn` 分段切換列顯示 知識庫｜科目｜歷年考題瀏覽｜疾病索引｜比較表。

### 舊名稱 `grep` 檢查與保留說明

1. **`歷年考題模擬`（`grep -rn "歷年考題模擬" src`）**：
   - `src/app/(site)/quiz/page.tsx:11`：檔案註解，說明歷史調整，保留。
   - `src/app/(exam)/mock-exam/(authed)/[paper]/[group]/page.tsx:19`、`layout.tsx:5,15`、`page.tsx:7`：程式碼註解，保留。
   - `src/components/mock-exam/MockExamSession.tsx:54,210,387`：程式碼註解，保留。
   - `src/lib/mock-exam/data.ts:14`：程式碼註解，保留。
   - 畫面上與 `<title>` 已全部無「歷年考題模擬」。

2. **`回報問題`（`grep -rn "回報問題" src`）**：
   - 0 筆殘留。

3. **`歷年考題`（排除 `歷年考題瀏覽` 後）**：
   - `src/app/(site)/exams/[paper]/[group]/page.tsx:42`：meta description「護理師國考歷年考題完整題目與詳解瀏覽」（敘述語句，非導覽名稱），保留。
   - `src/components/exams/ExamsGridView.tsx:101`：空狀態標題「目前沒有歷年考題資料」（資料語意，非頁面標題），保留。
   - `src/lib/question-sets.ts:6`：`S1: { name: "全題庫", word: "歷年考題" }`（題庫範圍名詞，非頁面導覽），保留。
   - 其餘均為程式碼註解（`quiz/page.tsx:11`、`QuestionCard.tsx:122`、`ExamsGridView.tsx:37`、`subject-groups.ts:15`、`mock-exam/*`）。

## 3. 靜態檢查

- `pnpm lint`：0 error（僅既有 `scripts/table-merge.mjs` 1 個 warning）。
- `npx tsc --noEmit`：0 error（通過）。
- `node scripts/check-ui.mjs`：通過（護欄數字無增加，深色模式兩組宣告一致）。

## 4. 3,000 人時的讀寫量

本包僅調整靜態導覽設定、頁面標題與文案，**不新增任何 Supabase 查詢或寫入**，讀寫量變化為 0。

## 5. 跟本文件不同的地方與原因

- `src/app/(site)/mistakes/page.tsx` 與 `src/app/(site)/dev/mistakes/page.tsx` 連結 `/report` 的按鈕原文為「我的回報進度」（並非「回報問題」），故保留未改。
- Chrome DevTools 遠端偵錯埠未開啟，改以本機 Google Chrome headless 模式擷取截圖；因 macOS Chrome 視窗寬度最小限制為 500px，手機截圖以 500×844 擷取（仍屬 `md:hidden` 手機版型），其餘驗收項目皆完整執行。

## 6. 需要 Opus 或使用者決定的事

- 無。
