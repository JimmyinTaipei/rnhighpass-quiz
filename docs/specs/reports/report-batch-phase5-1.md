# 第五階段第 1 批交接回報（`U2-c0` ＋ `U2-c4`）

- 日期：2026-12-14（DEV 製作完成，停下等 A 獨立審查，**未合併、未部署**）
- 工作樹：`../rnhighpass-quiz-d`（基底 `main e961100f`，末端分支 `phase5-u2-c4`）
- 紅線核對：不改資料庫、不改 `AI_PUBLIC`（維持 `false`）、不改 `AI_SCOPE_PUBLIC`（全維持 `false`）、不改 `CSP_ENFORCE`（維持 `false`）。

| 包 | 分支 | 程式 Commit | 回報 | 審查與重點 |
| --- | --- | --- | --- | --- |
| `U2-c0` | `phase5-u2-c0` | `2ba55b1e` | [report-u2-c0.md](report-u2-c0.md) | **必 A 獨立審查（含醫學面複核）**。新增 `src/lib/ai/kb-prompt.ts`（知識段落／選取原文／整張表格三情境提示詞、快捷膠囊、字元安全截斷與 Markdown 表格序列化）、`src/lib/ai/gemini.ts` 通用 `askPrompt`（100% 相容既有 `ask`）、`scripts/test-kb-prompt.ts` 8 組測試與醫學面自審紀錄 |
| `U2-c4` | `phase5-u2-c4` | `aee24112` | [report-u2-c4.md](report-u2-c4.md) | **必 A 獨立審查**。抽離 `src/components/notes/AiAskPanel.tsx`，`AskAI.tsx` 改為薄包裝；擴充 `draft-cache.ts` 以 `replyCacheKey` 區分題目／段落／選字／表格並向後相容舊題目鍵；完整保留題目 AI 全部已驗收體驗與詳解直達入口 |

## 一、各包摘要

### 1. `U2-c0`（專用提示詞組裝＋醫學面自審）
- **改了什麼**：新增 `src/lib/ai/kb-prompt.ts`、`scripts/test-kb-prompt.ts`，並更新 `src/lib/ai/gemini.ts` 提供 `askPrompt(...)`（既有 `ask(...)` 委派呼叫，保留全部安全標頭與 `parseReply`）。
- **對齊 12-14 最新線上標準**：覆蓋 `notes-phase-5.md` 舊版 300/600 字與禁用表格限制，改與 `src/lib/ai/prompt.ts` 一致（快速 300～500 字原則／前端 1,200 字截斷；仔細不設固定字數上限／前端 3,000 字截斷；允許簡潔 Markdown 表格，仍禁用程式碼框與圖片；繁體中文台灣用語、優先 Unicode 上下標、不強求禁句號）。
- **醫學面自審**：詳見 [report-u2-c0.md](report-u2-c0.md) 第六節（台灣教材與法規口徑、高風險數值與條文零編造、指引時間差處理、個人醫療與臨床照護婉拒＋119 緊急提醒、截斷防臆測、JSON 資料封裝防注入）。

### 2. `U2-c4`（抽離共用 `AiAskPanel.tsx`）
- **改了什麼**：抽離 `src/components/notes/AiAskPanel.tsx`，讓 `src/components/notes/AskAI.tsx` 成為呼叫 `AiAskPanel` 的薄包裝；在 `src/lib/ai/draft-cache.ts` 新增 `replyCacheKey("question" | "kb_section" | "kb_selection" | "table", ...)` 與舊題目鍵向後相容；擴充 `scripts/test-ai.ts` 測試並同步 `docs/網站/同步/只存這台裝置的資料.md`。
- **完整保留題目 AI 體驗**：`canUseAiScope(scope)` 與 `viewer.userId === uid` 檢查、快速／仔細切換與單價／秒數、仔細模式首次確認對話框、台灣月份預算累計、本機最近 10 筆自動暫存與登出全清、重新提問回輸入不自動重送、請求中可取消、兩區分層操作列（`操作這則回答`／`存到筆記`）與 `ai_generated = 1` 標記，題目頁詳解區直達「問 AI」入口零回歸。
- **與第 2 批銜接提醒**：`src/lib/notes/access.ts:45` 目前仍鎖定伺服器端 `requireAi === true` 僅允許 `scope === "question"`（配合既有 `test-notes-targets.mjs` 安全測試），`AnswerTransfer.tsx` 轉存自由筆記目前亦僅支援 `question`，留待第 2 批掛載知識庫／表格入口時一併開放與測試。

## 二、整批驗收結果

- **單元測試（72/72 全過）**：
  - esbuild 打包執行：`test-ai.ts`（18）、`test-kb-prompt.ts`（8）、`test-notes-access.ts`（10）、`test-notes-book.ts`（5）、`test-highlights-anchor.ts`（8）→ 共 **49/49 通過**
  - Node 直接執行：`test-notes-contrast.mjs`、`test-notes-format.mjs`、`test-notes-titles.mjs`、`test-notes-targets.mjs`、`test-highlights-d1.mjs` → 共 **23/23 通過**
- **靜態與護欄檢查（全數通過）**：
  - `npx tsc --noEmit`：0 errors
  - `pnpm lint`：0 errors（僅既有 `scripts/table-merge.mjs:34` 未使用警告）
  - `node scripts/check-ui.mjs`：0 新增違規，深色模式兩組宣告一致
  - `node scripts/supabase-usage-audit.mjs --strict`：通過（64 處既有呼叫、內容表 0、0 新增 Supabase 查詢）
  - `node scripts/docs-sync-check.mjs`：共 82 頁，0 項需修正
- **截圖回歸（`scripts/shot.mjs --out docs/specs/reports`，0 console errors / 0 exceptions）**：

| 場景 | 1440 淺 | 1440 深 | 390 淺 | 390 深 |
| --- | --- | --- | --- | --- |
| AI 輸入面板（快速／仔細＋快捷＋估價） | [1440 淺](u2-c4-ai-input-light-1440.png) | [1440 深](u2-c4-ai-input-dark-1440.png) | — | — |
| `?aimock=1` 回答＋暫存條＋兩區操作列 | [1440 淺](u2-c4-ai-reply-light-1440.png) | [1440 深](u2-c4-ai-reply-dark-1440.png) | [390 淺](u2-c4-ai-reply-light-390.png) | [390 深](u2-c4-ai-reply-dark-390.png) |
| 點「重新提問」回輸入畫面（防誤送） | — | — | [390 淺](u2-c4-ai-reask-light-390.png) | — |
| 題目頁詳解區直達「問 AI」入口 | [1440 淺](u2-c4-exam-entry-light-1440.png) | — | [390 淺](u2-c4-exam-entry-light-390.png) | — |

## 三、收尾與交接狀態

- 已在 `docs/specs/checklist.md` 補上 `U2-c0`、`U2-c4` 狀態行（未打勾）。
- 已關閉 3200 dev server（`pgrep -fl "next dev"` 無殘留），已刪除 `../rnhighpass-quiz-d/.next`。
- **下一步**：請 A 獨立審查 `phase5-u2-c0`（`U2-c0`，含醫學面）與 `phase5-u2-c4`（`U2-c4`），審查通過後再決定合併與展開第 2 批（`U2-c1`～`U2-c3`）。

## 審查（A 獨立審查通過）

- 審查人：A（2026-12-14 獨立審查 `kb-prompt.ts`、`gemini.ts`、`draft-cache.ts`、`AiAskPanel.tsx`、`AskAI.tsx` 全數通過並合併 `main`）
- 審查重點：三情境截斷與防注入封裝完整、已對齊快速／仔細最新字數與 Markdown 表格標準、`gemini.ts` `askPrompt` 保留全部安全標頭、`draft-cache.ts` 向後相容舊題目鍵且登出全清；已將 `access.ts:45` 與 `AnswerTransfer.tsx` 放寬事項補進第 2 批交辦提示詞。
