# ai-ux-polish 製作回報

- 日期：2026-12-14
- 分支：`neon-ai-ux-polish`（從 `main` 開出）
- 範圍：12-14 使用者 L-2 實測新增 10 項改善（不改資料庫、不開 `AI_PUBLIC`、不改 `CSP_ENFORCE`）

## 1. 改了哪些檔

- `src/components/ui/overlays.tsx`：為 `Dialog` 新增 `size?: "sm" | "lg"` 選項（`"lg"` 在 `md` 以上放寬至 `max-w-xl`，預設 `"sm"` 不動既有小彈窗）
- `src/components/ui/primitives.tsx`：為 `ProgressBar` 補上 `"warning" | "incorrect"` 語意色 `tone`，供預算進度條使用
- `src/lib/ai/config.ts`：於 `AI_MODELS` 補上預估耗時 `estimatedSeconds`（快速 5 秒、仔細 10 秒）與前端安全字數上限 `maxAnswerChars`（快速 1,200 字、仔細 3,000 字），並放寬 `maxOutputTokens`（快速 3,072、仔細 6,144，維持 `thinkingLevel: "HIGH"`）
- `src/lib/ai/prompt.ts`：新增 `systemFor(mode)` 依模式區分字數原則（快速約 300～500 字；仔細不設固定字數上限、要求結構清楚重點完整），`prompt()` 接受 `mode` 參數；保留 `system` 匯出相容既有引用；**未加入**禁句號「。」規則（見第 5 節註記）
- `src/lib/ai/gemini.ts`：`parseReply` 改依 `AI_MODELS[mode].maxAnswerChars` 截斷，`ask()` 傳遞 `mode` 給 `prompt()`
- `src/lib/ai/draft-cache.ts`（新增）：AI 回答本機自動暫存工具（`localStorage` 鍵名 `ai:reply-cache:v1:<uid>`，每帳號保留最近 10 題、超過自動淘汰最舊一筆，支援單題讀寫／清除與全部清除）
- `src/lib/ai/key-store.ts`：`clearKey()` 連同呼叫 `clearAllReplyCaches()`，確保登出、換帳號或手動清除金鑰時一併清除本機暫存回答
- `src/components/notes/AISettings.tsx`：重整為三區清楚層級（1. 金鑰狀態與操作、2. 預設回答模式與單價／預估秒數、3. 本月估價與提醒預算 `NT$X.XX / NT$Y`＋百分比＋語意色進度條即時連動）；AI 進階功能使用須知彈窗改用 `<Dialog size="lg">` 與全裝置條列點 `<ul><li>`（完整保留 18 歲／計費／隱私／醫療免責語意）
- `src/components/notes/AskAI.tsx`：提問列顯示預估耗時；回答完成自動寫入本機暫存、重新開啟自動還原並在上方顯示「系統自動暫存 · 尚未存入帳號筆記」與「清除暫存」；「再問一次」改為「重新提問」回到輸入與模式選擇畫面並保留原提問文字防誤送；回答下方按鈕分為「操作這則回答」與「存到筆記」兩區；存成筆記成功／關閉／清除暫存時清除本機暫存
- `src/components/notes/NotesProvider.tsx`：新增 `AskAIActionContext` 與 `ExplanationAskAIButton`，提供詳解區直達展開同一組 `QuestionNotes`／`AskAI` 的動作（僅已登入＋具 `canUseAiScope("question")`＋本機有金鑰時顯示）
- `src/components/notes/QuestionNotes.tsx`：支援 `openAiSignal` 訊號直接展開既有 `AskAI` 面板並收起編輯態，與筆記分頁完全共用元件與狀態
- `src/components/quiz/QuestionCard.tsx`：於已展開的詳解標題列右側放置 `<ExplanationAskAIButton />`
- `src/components/notes/DemoNotes.tsx`：補上開發模式專用預覽狀態 `ai-settings`、`ai-ask`（僅 `/dev/notes` 開發環境使用，正式環境 404）
- `src/app/(site)/mistakes/page.tsx`：未登入改用 `getCurrentUser()` 回傳 `<LoginRequiredPage>`（「登入後使用錯題管理」，附「回首頁」與「使用 Google 登入」並保留原 `/mistakes?...` 導回路徑）
- `src/proxy.ts`：移除未登入訪問 `/mistakes` 的強制 307 導回首頁，讓頁面自行顯示登入說明卡片（舊版 `/mistakes?tab=favorites|...` 轉址維持保留）
- `src/components/reading/ChapterMap.tsx`：外層加 `data-chapter-map` 標記，考點區塊加 `data-map-topic` 與 `scroll-mt-[calc(4rem+var(--chrome-top))]`
- `src/components/reading/TopicTree.tsx`：在考點總覽模式下，點大標題（H2）平滑捲動至右側 `#map-<id>`；點小節（H3）或考點總覽未收錄的大標題時，自動切換至 `?view=quiz#topic-<id>` 並定位展開
- `src/components/reading/ReadingSidebar.tsx`：scroll-spy 在考點總覽模式改追蹤 `section[data-map-topic]` 讓左側目錄同步反白
- `src/components/reading/ReadingControls.tsx`：`TopicHashOpener` 補 `requestAnimationFrame` 確保切換至 `?view=quiz#topic-<id>` 後可靠展開並捲動到目標小節
- `scripts/test-ai.ts`：更新字數截斷（1,200／3,000 字）與 `maxOutputTokens`（6,144）斷言，新增預估秒數、依模式 prompt 與 `draft-cache`（最近 10 題淘汰、帳號隔離、登出清除）單元測試
- `docs/網站/同步/只存這台裝置的資料.md`、`docs/網站/收藏/個人筆記.md`：同步記錄本機暫存鍵名 `ai:reply-cache:v1:<uid>` 與本次 AI 介面／上限更新

## 2. 驗收逐項結果

- 單元測試 `scripts/test-ai.ts`（esbuild bundle + `node --test`）：**17/17 通過**（含 1,200／3,000 字截斷、6,144 tokens、預估秒數、本機暫存 10 題 LRU 淘汰、帳號隔離與登出清除）
- Headless Chrome 截圖與互動驗證（`node scripts/shot.mjs --base http://localhost:3200 --out docs/specs/reports`，0 console errors、0 exceptions）：
  1. **設定頁 AI 區塊（淺色 1440）**：`ai-ux-settings-1440-light.png`（顯示金鑰狀態 `已設定 · ••••1234`、模式預估時間 `約 5 秒`／`約 10 秒`、本月估價 `NT$4.24 / NT$300 (1%)` 與藍色進度條）
  2. **設定頁 AI 區塊（深色 1440＋85% 警示色）**：`ai-ux-settings-1440-dark.png`（預算 NT$5 時顯示 `NT$4.24 / NT$5 (85%)` 與橘色警示進度條）
  3. **設定頁 AI 區塊（手機 390）**：`ai-ux-settings-390-light.png`（`overflowX: false`）
  4. **AI 進階功能使用須知彈窗（電腦 1440＋手機 390）**：`ai-ux-notice-dialog-1440.png`（寬度 `576px`、`4` 個列點）、`ai-ux-notice-dialog-390.png`（寬度 `358px`、`4` 個列點）
  5. **詳解頁直達「問 AI」入口（1440）**：`ai-ux-explanation-ask-1440.png`（`/chapters/325?view=quiz&reveal=1&aimock=1`，詳解展開後標題列右側顯示「問 AI」按鈕）
  6. **`?aimock=1` 回答下方按鈕分區＋本機自動暫存提示（1440）**：`ai-ux-answer-cache-1440.png`（上方顯示「系統自動暫存 · 尚未存入帳號筆記」與「清除暫存」，下方清楚分「操作這則回答」與「存到筆記」兩區，`localStorage` 確認寫入 1 筆）
  7. **本機暫存自動還原＋「重新提問」防誤送（1440）**：`ai-ux-reask-1440.png`（重開自動還原暫存回答，點「重新提問」回到輸入框、保留原問法「請比較四個選項的機轉差異」且維持仔細模式 `約 10 秒`、未自動送出）
  8. **未登入 `/mistakes` 頁面（1440＋390）**：`ai-ux-mistakes-guest-1440.png`（停留在 `/mistakes?tab=unsure`，顯示「登入後使用錯題管理」、「回首頁」與「使用 Google 登入」）、`ai-ux-mistakes-guest-390.png`（`overflowX: false`）
  9. **章節頁「考點總覽」左側目錄點擊驗證（1440）**：`ai-ux-chapter-map-toc-1440.png`（於 `/chapters/325?view=map` 點 H2 留在考點總覽並捲至 `#map-5696`、`scrollY: 619`；點 H3 自動切至 `/chapters/325?view=quiz#topic-6462`，展開並定位至該 `<details>`）

## 3. 靜態檢查結果

- `npx tsc --noEmit`：通過（0 errors）
- `pnpm lint`：通過（0 errors，僅既有 `scripts/table-merge.mjs` 1 warning）
- `node scripts/check-ui.mjs`：通過（所有指標 0 增加；深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：通過（總計 64 處、0 新增查詢）

## 4. 3,000 人時的讀寫量

- **Supabase 讀寫**：**0 新增查詢**（未登入 `/mistakes` 改用既有 `getCurrentUser()`，與原 `requireUser()` 相同）
- **Cloudflare D1 讀寫**：**0 新增讀寫**（AI 回答自動暫存純寫入裝置端 `localStorage`，不寫入 D1、不占 1 MiB 筆記配額）

## 5. 跟規格不同的地方與原因

- **第 5 項「AI 回答句尾不加『。』」評估**：依指示未於 system prompt 加入禁止句號規則，避免限制自然語句標點而降低醫學解釋品質；待日後如有明確需求再另案 A/B 測試。
- **第 9 項連帶修正 `src/proxy.ts`**：原規格僅列 `src/app/(site)/mistakes/page.tsx`，實測發現 `src/proxy.ts` 亦有未登入攔截 `/mistakes` 307 轉址，因此一併移除該攔截，使未登入訪客能實際看到 `/mistakes` 登入說明頁。

## 6. 需要 Opus 或使用者決定的事

- 無阻塞決策項；`AI_PUBLIC` 維持 `false`、`CSP_ENFORCE` 維持 `false`，待 A 審核合併後於 L-2 獨立切換。

## 7. `docs-sync-check` 輸出與已更新的說明頁

- 已同步更新：
  - `docs/網站/同步/只存這台裝置的資料.md`（新增 `ai:reply-cache:v1:<uid>` 本機鍵說明與登出清除規則）
  - `docs/網站/收藏/個人筆記.md`（同步更新 AI 須知列點、預估秒數、快速／仔細字數與 token 上限、重新提問防誤送、按鈕分區、本機暫存、詳解區直達「問 AI」入口）
- `node scripts/docs-sync-check.mjs` 已執行確認，其餘標示「待檢查」的跨頁說明頁（`架構.md`、`元件.md` 等）本次未變更核心架構與跨頁支援表，無須更動。

## 審查

- 審查人：Neon（自審）＋ **A（2026-12-14 獨立抽查關鍵 diff 與截圖通過並合併 `main`）**
- 備註：已確認 `src/proxy.ts` 與 `mistakes/page.tsx` 未影響登入安全與舊網址轉址、`draft-cache.ts` 與 `key-store.ts` 登出清除完整且不寫入 D1、`AI_PUBLIC` 與 `CSP_ENFORCE` 維持 `false`。
- 日期：2026-12-14
- 結果：
  1. AI 須知彈窗加寬與全裝置列點：**通過**（1440px 寬 576px、390px 寬 358px，4 項法律／18 歲／隱私／免責列點完整）
  2. 設定頁 AI 區塊重整與預算進度條：**通過**（三區分層清楚，淺／深色對比與 80%/100% 語意進度條即時連動）
  3. 模型預估花費時間：**通過**（設定頁與 `AskAI` 提問列皆顯示約 5 秒／約 10 秒）
  4. 「再問一次」防誤送：**通過**（改名「重新提問」，回到輸入與模式選擇畫面並保留原問法，不自動送出）
  5. 快速／仔細字數與上限放寬：**通過**（快速 1,200 字／3,072 tokens、仔細 3,000 字／6,144 tokens，17/17 單測通過）
  6. AI 回答下方按鈕分區：**通過**（「操作這則回答」與「存到筆記」兩區，主鈕放右）
  7. 本機自動暫存（方案 A）：**通過**（含 `uid`、10 題淘汰、還原提示與清除暫存、登出連同 `clearKey` 清除、不寫 D1）
  8. 詳解頁直達「問 AI」入口：**通過**（已登入＋具權限＋有金鑰時顯示，共用同一組 `QuestionNotes`/`AskAI` 狀態）
  9. 未登入進 `/mistakes` 顯示登入說明頁：**通過**（連同移除 `src/proxy.ts` 舊攔截，停留在 `/mistakes` 並保留 `next` 參數）
  10. 章節頁「考點總覽」左側目錄導航：**通過**（H2 平滑捲至 `#map-<id>`、H3 自動切換 `?view=quiz#topic-<id>` 並展開）
