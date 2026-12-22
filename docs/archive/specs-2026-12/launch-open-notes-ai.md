# L-1 筆記與 AI 問答開放準備（交 Codex Astra high）

> 建立：2026-12-13 Opus；**2026-12-13 依新版總規劃 [notes-roadmap-v2](../../specs/notes-roadmap-v2.md) 更新**
> 定位：第一階段第 1 包（詳見 [notes-phase-1](notes-phase-1.md)）。這包只把「開放與分來源權限控制」準備好，**所有公開開關 commit 時一律維持 `false`**；正式開放時由 A 改開關再部署
> 前情：[personal-notes-u1](personal-notes-u1.md)、[notes-u2](notes-u2.md)、[report-u2a](reports/report-u2a.md)、[U2a 決策筆記](U2a-AI問答決策筆記.md)

## 一、要做

### 1. 雙總開關＋按來源獨立公開控制

保留既有的兩個總開關，並新增按來源獨立控制的結構，確保後續第二至第五階段功能不會在未核准時意外出現在正式站：

- `src/lib/notes/config.ts`：
  ```ts
  export const NOTES_PUBLIC = false;
  export const NOTES_SCOPE_PUBLIC = {
    question: false,
    kb: false,
    table: false,
    free: false,
    highlight: false,
  } as const;
  export type NoteScope = keyof typeof NOTES_SCOPE_PUBLIC;
  ```
- `src/lib/ai/config.ts`：
  ```ts
  export const AI_PUBLIC = false;
  export const AI_SCOPE_PUBLIC = {
    question: false,
    kb: false,
    table: false,
  } as const;
  export type AiScope = keyof typeof AI_SCOPE_PUBLIC;
  ```
- **權限判斷函式**（統一收斂在 `src/lib/notes/access.ts` 與純前端共用判斷 helper，避免各元件重複寫條件）：
  1. `SITE_MODE === "mock"`（`isMockOnly()`）→ 全部一律 `false`。
  2. 管理員 DEV 模式（`getDevMode() === true` / `viewer.admin && viewer.devMode`）→ 全部已實作來源與 AI 一律允許，供站長驗收尚未公開的功能。
  3. 一般登入使用者：
     - 筆記／螢光來源 `scope`：`NOTES_PUBLIC && NOTES_SCOPE_PUBLIC[scope]`
     - AI 來源 `scope`：`NOTES_PUBLIC && AI_PUBLIC && NOTES_SCOPE_PUBLIC[scope] && AI_SCOPE_PUBLIC[scope]`（AI 必須同時滿足筆記總開關、AI 總開關，且該來源的筆記與 AI 均已開放）
     - 「任何筆記來源已開放」（用於判斷收藏本筆記分頁、設定頁筆記額度是否對一般登入者顯示）：`NOTES_PUBLIC && Object.values(NOTES_SCOPE_PUBLIC).some(Boolean)`
     - 「任何 AI 來源已開放」（用於判斷設定頁 AI 問答區是否對一般登入者顯示）：`NOTES_PUBLIC && AI_PUBLIC && (Object.keys(AI_SCOPE_PUBLIC) as AiScope[]).some((s) => NOTES_SCOPE_PUBLIC[s] && AI_SCOPE_PUBLIC[s])`
  4. 未登入訪客：不讀寫 D1；僅當該來源已公開（例如 `NOTES_PUBLIC && NOTES_SCOPE_PUBLIC.question`）時顯示既有「登入後可以寫筆記」提示；未公開時完全隱藏 UI。
- **伺服器端強制驗證（不只藏 UI）**：
  - `src/lib/notes/access.ts` 的 `withNotes(scope, run)` 與 `canUseNotesScope(scope)` 依 `scope` 檢查；每一個既有 notes server action 明確傳入 `"question"`（或集合類操作檢查 `canUseAnyNotes`＋依已開放來源篩選）。
  - **功能關閉時的已存資料權利（2026-12-13 已定案）**：
    - `deleteMyData`（`src/lib/actions.ts`）不受任何開關影響，一律刪光該帳號在 D1 的所有資料。
    - 對於「曾有已存資料但該來源目前關閉」的登入者：內容頁隱藏入口，伺服器端禁止該來源的新增／修改／AI（回 `not_allowed`），但保留在收藏本／設定頁的**唯讀查閱、Markdown 匯出與刪除**權利（`canReadClosedData` 規則寫清並加單元測試）。
- **會動到**：`src/lib/notes/config.ts`、`src/lib/notes/access.ts`、`src/lib/notes/actions.ts`、`src/lib/ai/config.ts`、`src/components/notes/AISettings.tsx`、`src/components/notes/AskAI.tsx`、`src/components/notes/NotesProvider.tsx`、`src/components/notes/SettingsQuota.tsx`、`src/components/ui/DeleteMyData.tsx`、`src/app/(site)/favorites/page.tsx`。
- **驗收**：dev 環境暫時將 `NOTES_PUBLIC`、`NOTES_SCOPE_PUBLIC.question`、`AI_PUBLIC`、`AI_SCOPE_PUBLIC.question` 改 true 截圖（**不可 commit true**），確認一般帳號（非管理員、dev mode 關）看得到題目筆記與 AI；再測「只開 `NOTES_PUBLIC` 與 `NOTES_SCOPE_PUBLIC.question`、關 `AI_PUBLIC`」時看得到筆記但看不到 AI；最後測「全部改回 false」時一般帳號完全看不到、server action 回 `not_allowed`；並驗證 `kb`/`table`/`free`/`highlight` 為 false 時不會在正式站露出。

### 2. U2b 金鑰教學頁

- 路由 `/guide/ai-key`；設定頁 AI 區、使用須知視窗各放一個「怎麼申請金鑰」連結。
- 內容（依 Google 官方文件當下寫法，來源網址與查詢日期寫在頁尾，不憑印象）：
  1. 到 Google AI Studio 建立金鑰（逐步說明，圖示或自截圖可選）。
  2. **把金鑰限制在本站網址**（HTTP referrer：`https://quiz.rnhighpass.com/*`）與只開 Generative Language API；放最前面的提醒框。
  3. 免費方案與付費方案差別：免費內容可能被 Google 用於改善產品與人工審閱；付費才有隱私保障，費用以 Google 帳單為準。
  4. 在 Google Cloud 設預算提醒（站內月預算只是估價）。
  5. 金鑰外流怎麼辦：到 AI Studio 刪除重建，再回本站設定頁換新的。
  6. 常見錯誤：400／401 金鑰錯、403 網址限制或沒開付費、429 額度。
- 用語給護理系學生看得懂，不寫程式名詞；樣式照設計規範，全用 token。

### 3. 隱私頁

- `src/app/(site)/privacy/page.tsx` 新增兩段：
  - **個人筆記**：存在哪（Cloudflare D1）、誰看得到（只有自己）、額度可能調整（30 天前公告、不刪舊資料、超過變唯讀）、刪除我的資料會一起刪、備份 30 天（D1 Time Travel）。
  - **AI 問答**：以 `report-u2a.md` 第二節第 6 點草稿為基礎，對照最終行為修正（金鑰只存本機、登出清除、直連 Google、不輸入病人資料、費用以 Google 帳單為準）。
- 這兩段**跟著開關顯示**：`anyNotesPublic` 為 false 時不顯示筆記段；`anyAiPublic` 為 false 時不顯示 AI 段（管理員開 DEV 時可預覽並註明僅 DEV 預覽，避免對外暴露未開放功能）。

### 4. 文件與更新紀錄

- 同步說明頁：`docs/網站/收藏/個人筆記.md`、`docs/網站/同步/只存這台裝置的資料.md`、`docs/網站/基本運作/刪除我的資料.md`、`docs/網站/基本運作/未登入能做什麼.md`（「支援的頁面」表照實改）。
- `src/data/changelog.ts` **不加**（發布當天整份清空只留「正式上線」）。

## 二、不做

- 不改 `CSP_ENFORCE`（等使用者真金鑰實測，於 L-2 由 A 決定）。
- 不改 AI 提示詞（U2a-2 已處理）、不改 D1 schema、不加新 Supabase 查詢。
- 不做年齡查驗（維持使用須知的 18 歲聲明）。
- 不在本包實作 `N-2a`～`N-2d` 的 UI 改版（由第一階段後續分包接續）。

## 三、3,000 人用量

- 權限檢查全為記憶體常數判斷＋既有 `getCurrentUser()`，新增 Supabase 查詢 **0**、新增 D1 查詢 **0**。
- 教學頁 `/guide/ai-key` 為靜態頁，0 資料庫請求。
- 開放後題目筆記＋AI 儲存的 D1 讀寫量沿用 U1＋U2a 估算（約 2,030 萬讀／日、3.3 萬寫／日，遠低於 Cloudflare D1 Paid 每月 250 億讀／5,000 萬寫額度），report 需列出實際核對表。

## 四、驗收

- `pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`、`scripts/test-ai.ts`、`node scripts/docs-sync-check.mjs` 全過。
- 新增權限矩陣單元測試（`scripts/test-notes-access.ts`）：涵蓋 `mock` 站、DEV 管理員、一般登入者、未登入訪客 × 總開關／來源開關各種組合（含 AI 須同時滿足筆記＋AI＋來源開關）。
- 截圖 1440＋390（`--out docs/specs/reports`）：教學頁、隱私頁（開關 true 時）、一般帳號的設定頁 AI 區與筆記分頁、開關全 false 時一般帳號看不到。

## 五、熱點檔與環境

- worktree：`../rnhighpass-quiz-h`、分支 `codex-l1`（從 `main` 開）、port `3400`。
- 熱點檔：`src/lib/notes/config.ts`、`src/lib/notes/access.ts`、`src/lib/notes/actions.ts`、`src/lib/ai/config.ts`、`src/components/notes/*`、`src/components/ui/DeleteMyData.tsx`、`src/app/(site)/privacy/page.tsx`、`src/app/(site)/favorites/page.tsx`。
- 與 Duet UT-0 的 `DeleteMyData.tsx` 有交集：**L-1 優先**。
- **獨立審查**：牽涉登入與權限，**必須由 A（非製作者）審查**，不可自審。
