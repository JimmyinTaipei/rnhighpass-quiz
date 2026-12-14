# U2-c4：抽離共用 AI 回答管理與儲存元件 `AiAskPanel.tsx`（`aee24112`）

- 分支：`phase5-u2-c4`（基底 `phase5-u2-c0 e760f524`）
- 狀態：待 A 獨立審查（未合併、未部署；不改資料庫、不改 `AI_PUBLIC`／`AI_SCOPE_PUBLIC`／`CSP_ENFORCE`）

## 1. 改了哪些檔

- `src/components/notes/AiAskPanel.tsx`：新增共用 AI 提問、回答管理與儲存面板元件，支援 `scope`（`"question" | "kb" | "table"`）權限驗證與擁有者核對、C 方案快速／仔細模式切換與單價／預估秒數顯示、仔細模式首次付費確認對話框、本機最近 10 筆自動暫存、請求取消與不自動重送、重新提問回輸入畫面、兩區分層操作列（`操作這則回答`／`存到筆記`）、額度滿提示與可選上下文預覽插槽，供第 2 批知識段落／選取原文／整張表格直接掛載。
- `src/components/notes/AskAI.tsx`：重構為呼叫 `AiAskPanel` 的薄包裝（`scope="question"`、`cacheKey={replyCacheKey("question", question.id)}`、`unitLabel="題"`），完整保留原有外部 props 與題目頁全部行為（含 `QuestionNotes` 與 `DemoNotes` 無須改動）。
- `src/lib/ai/draft-cache.ts`：新增 `replyCacheKey(kind, targetId, detail?)`（支援 `"question" | "kb_section" | "kb_selection" | "table"`，選字片段採穩定 FNV-1a 32-bit 短雜湊防過長與撞鍵），同時對既有未加前綴的舊題目鍵提供向後相容讀取、去重寫入與清除；登出仍由 `clearKey` → `clearAllReplyCaches` 一次全清、不寫入 D1。
- `scripts/test-ai.ts`：新增多來源 `replyCacheKey` 隔離、舊題目鍵向後相容與 `clearKey` 全清測試（原有 17 項斷言 100% 未修改且全過）。
- `docs/網站/同步/只存這台裝置的資料.md`：同步更新 `ai:reply-cache:v1:<帳號>` 說明為支援區分題目／段落／選字／表格之最近 10 題／項目本機暫存。

## 2. 驗收逐項結果

- 單元測試（全數通過）：
  - `scripts/test-ai.ts`（18/18 通過，含既有 17 項零回歸＋新增多來源暫存鍵測試）
  - `scripts/test-kb-prompt.ts`（8/8 通過）
  - `scripts/test-notes-access.ts`（10/10 通過，含 10,240 組權限矩陣）
  - `scripts/test-notes-book.ts`（5/5 通過）
  - `scripts/test-highlights-anchor.ts`（8/8 通過）
  - `scripts/test-notes-contrast.mjs`、`scripts/test-notes-format.mjs`、`scripts/test-notes-titles.mjs`、`scripts/test-notes-targets.mjs`、`scripts/test-highlights-d1.mjs`（23/23 通過）
- 瀏覽器 `?aimock=1` 回歸驗收（`scripts/shot.mjs --base http://localhost:3200 --out docs/specs/reports`，**0 consoleErrors、0 exceptions**）：
  - 輸入畫面（快速／仔細切換、快捷膠囊、`Hydrogen · 約 NT$0.49／題 · 約 5 秒`）：`u2-c4-ai-input-light-1440.png`、`u2-c4-ai-input-dark-1440.png`
  - 送出提問取得 `?aimock=1` 模擬回答、自動寫入 `ai:reply-cache:v1:demo-uid`（鍵值 `question:113-2_MS_012`）、顯示 `系統自動暫存 · 尚未存入帳號筆記`、完整兩區分層按鈕（關閉／重新提問／複製全文；儲存選取／編輯後儲存／追加到已有筆記／加入自由筆記／存成新筆記）：`u2-c4-ai-reply-light-1440.png`、`u2-c4-ai-reply-dark-1440.png`（重整後自動自暫存還原）、`u2-c4-ai-reply-light-390.png`、`u2-c4-ai-reply-dark-390.png`
  - 點「重新提問」帶回原問題並回到輸入與模式選擇（`notAutoSent: true`）：`u2-c4-ai-reask-light-390.png`
  - 實際題目頁 `/exams/113-2/MS?aimock=1` 作答揭曉後，詳解區直達「問 AI」入口正常顯示：`u2-c4-exam-entry-light-1440.png`、`u2-c4-exam-entry-light-390.png`

## 3. 靜態與護欄檢查

- `npx tsc --noEmit`：通過（0 errors）
- `pnpm lint`：0 errors（僅原有 `scripts/table-merge.mjs:34` `normalizeCell` 未使用警告）
- `node scripts/check-ui.mjs`：通過（無新增違規，深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：通過（64 處既有呼叫、內容表 0、0 新增 Supabase 查詢）

## 4. 3,000 人時的讀寫量

- 本包為既有題目 AI 元件抽離與本機暫存鍵擴充：**新增本站請求 0、D1 新增讀寫 0、Supabase 新增查詢 0**（存筆記仍沿用既有 `saveNote`／`appendAnswerToNote`／`transferQuestionAnswer` 並維持 `ai_generated = 1`）。

## 5. 跟規格不同的地方與原因

- **未提前放寬伺服器端 `kb`／`table` AI 寫入守衛（刻意保留至第 2 批）**：既有 `src/lib/notes/access.ts:45` 仍將 `requireAi === true` 限於 `scope === "question"`（且 `scripts/test-notes-targets.mjs` 第 2 項測試明文驗證尚未開放的 `kb` 來源 AI 寫入應被拒絕），`AnswerTransfer.tsx` 的「加入自由筆記」目前亦僅於 `type === "question"` 顯示（對應 `transferQuestionAnswer`）。本包專注於抽離共用 UI 元件與本機多來源暫存鍵，不提前打開尚未掛載入口的伺服器端寫入通道；待第 2 批（`U2-c1`～`U2-c3`）實裝知識庫／表格 AI 入口與跨來源轉存時，再一併開放 `access.ts`／`actions.ts` 並補齊對應 D1 權限測試。

## 6. 需要 Opus／A 或使用者決定的事

- 請 A 獨立審查 `U2-c4`（權限檢查 `canUseAiScope(scope)`、`viewer.userId === uid` 擁有者核對、金鑰不外洩、`draft-cache.ts` 多來源隔離與登出清除、題目頁無回歸）。
- 第 2 批（`U2-c1`～`U2-c3`）開工時，將配合解除 `src/lib/notes/access.ts:45` 的 `scope !== "question"` 限制並補 `kb`／`table` 轉存自由筆記的伺服器動作與測試。

## 7. `docs-sync-check` 輸出與說明頁更新

- `node scripts/docs-sync-check.mjs`：`文件對應：共 82 頁，0 項需修正`。
- 已更新：`docs/網站/同步/只存這台裝置的資料.md`（同步 `ai:reply-cache:v1:<帳號>` 支援多來源暫存鍵）。
- 未更動：`docs/網站/收藏/個人筆記.md` 的「支援的頁面」與行為說明（因第 1 批尚未掛載知識庫與表格 AI 入口，使用者可見行為無變更，將於第 2 批掛載入口時一併更新）。
