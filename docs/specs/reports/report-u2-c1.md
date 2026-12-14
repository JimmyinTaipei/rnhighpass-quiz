# U2-c1 知識段落 AI 與轉存權限

2026-12-14 Codex，分支 `phase5-u2-c1`，程式 `7e6b4fac`，待 A 審查

## 異動

- `src/lib/ai/config.ts` 依 12-14 決議公開題目 AI、強制 CSP，kb 和 table 仍為 false
- `src/lib/notes/access.ts` 依 AI 來源驗權，轉存時同時驗自由筆記權限
- `src/lib/notes/actions.ts` 驗證來源、目標、帳號，拒絕整篇 AI，從伺服器確認的目標產生連結
- `src/components/notes/AnswerTransfer.tsx` 共用同目標追加和自由筆記新建／追加
- `src/lib/notes/format.ts` 僅辨認本站限定路徑的來源行
- `src/components/notes/NoteBody.tsx` 顯示相應來源連結
- `src/lib/notes/export.ts` 匯出來源連結與類型
- `src/components/notes/highlight-dom.ts` 沿用正文排除規則只索引當前段落
- `src/components/notes/TargetNotesDrawer.tsx` 依權限從本篇文章取得該段資料
- `src/components/notes/QuestionNotes.tsx` 沿用收合入口、帳號檢查和 AI 新增流程
- `src/components/notes/AskAI.tsx` 將 kb_section 交給 kbPrompt、askPrompt 和 AiAskPanel
- `scripts/test-notes-targets.mjs` 補來源驗權、轉存、追加、帳號及匯出測試
- `scripts/test-notes-access.ts` 驗證實際開關組合、管理員 DEV 及考場

## 驗收

- 以記憶體 SQLite 跑 `node scripts/test-notes-targets.mjs`，19/19 通過。非 DEV 的 kb、table 存檔、追加、轉存、查自由筆記選項及 AI 復原回 not_allowed。管理員 DEV 新建及追加均標 ai_generated = 1，跨帳號拒絕
- `scripts/shot.mjs --out docs/specs/reports`，產科護理概論 #history，先驗預設收合再展開。截圖 `u2-c1-{section,student-section}-{light,dark}-{1440,390}.png`，student 為非 DEV 登入者，保留新增筆記
- `npx tsc --noEmit` 和 `node scripts/check-ui.mjs` 通過。初次 lint 的 ref 規則已改用 useId 並通過單檔複查。整批 lint、稽核、文件及模擬方式見 [總回報](report-batch-phase5-2.md)
- 3,000 人提問新增本站、D1、Supabase 請求均為 0。三種情境合計每日 900 次存檔約寫 1,800 列，沿用原抽屜讀取和 1 MiB 限額

## 範圍與交接

無可提問正文、整篇及段落總覽均不顯示段落 AI。另補來源連結的顯示與匯出，避免新來源變成純文字。無待決設計，請 A 獨立審權限與公開設定，預覽站 CSP 留給 A 驗收
