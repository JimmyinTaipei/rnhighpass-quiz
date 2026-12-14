# U2-c3 選取知識原文 AI

2026-12-14 Codex，分支 `phase5-u2-c3`，程式 `e54d3c87`，待 A 審查

## 異動

- `src/components/notes/HighlightLayer.tsx` 在選字工具列插槽依 kb AI 權限顯示按鈕，載入螢光另驗權限
- `src/components/notes/TargetNotesDrawer.tsx` 沿用段落目標與未存切換確認，合併的常考點歸 summary
- `src/components/notes/QuestionNotes.tsx` 選字時自動展開，先顯示提問面板再列出已存筆記
- `src/components/notes/AskAI.tsx` 預覽原文，依片段及上下文區分暫存，預設儲存引用與問題，補閱讀情境模擬回答
- `src/lib/ai/kb-prompt.ts` 以選取位置擷取同段最多 1,500 字，沿用 400 字選取上限與原提示詞
- `scripts/test-kb-prompt.ts` 驗證段首、段中、段尾、短段落及 Unicode 碼點
- `docs/網站/README.md` 更正公開範圍
- `docs/網站/收藏/個人筆記.md` 更新支援頁面、操作、傳送資料、公開與容量規則
- `docs/網站/收藏/收藏本.md` 同步題目 AI 和轉存限制
- `docs/網站/閱讀/知識頁.md` 說明段落、選字及表格提問
- `docs/網站/閱讀/知識面板.md` 區分段落抽屜與完整知識頁選字
- `docs/網站/閱讀/比較表.md` 說明整表單位和共用筆記
- `docs/網站/同步/只存這台裝置的資料.md` 更新本機暫存支援頁面
- `docs/網站/同步/跟帳號走的資料.md` 補充回答存檔後的同步範圍

## 驗收

- 於完整知識頁 #history 選字，按「問 AI」即開啟該段的 kb_selection 面板，顯示選字及快捷問題。主動送出後才產生一份提示資料，所屬段落上下文含選取句，與同一段落提問的暫存分開
- 選取導言、表格儲存格及 data-hl-exclude 測試區塊均無選字 AI，整篇抽屜保留一般筆記。非 DEV 選同段原文沒有問 AI。共用權限矩陣驗證考場全面停用
- `scripts/shot.mjs --out docs/specs/reports` 截圖 `u2-c3-{toolbar,selection,student-selection}-{light,dark}-{1440,390}.png`、`u2-c3-selection-reply-dark-390.png`、`u2-c3-section-article-light-1440.png`
- `npx tsc --noEmit`、`pnpm lint`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`、`node scripts/docs-sync-check.mjs` 均通過，82 頁、0 項需修正。單元測試及既有警告見 [總回報](report-batch-phase5-2.md)
- 3,000 人選字和提問本身新增本站、Supabase、D1 請求均為 0。開啟筆記沿用既有目標讀取。儲存納入整批每日 900 次估算

## 範圍與交接

沒有段落目標的導言只保留原本的螢光與引用，不退回整篇提問。沿用 K3-b1 超長選字提示，超過 400 字要縮短再問。無待決設計
