# P6　astra-f2-latex（888ba639）

## 變更

- `docs/網站/UI/深色模式.md`　同步操作說明
- `docs/網站/同步/只存這台裝置的資料.md`　同步操作說明
- `docs/網站/收藏/個人筆記.md`　同步操作說明
- `docs/網站/收藏/收藏本.md`　同步操作說明
- `docs/網站/閱讀/比較表.md`　同步操作說明
- `docs/網站/閱讀/知識面板.md`　同步操作說明
- `package.json`　安裝 KaTeX
- `pnpm-lock.yaml`　固定依賴版本
- `scripts/test-note-latex.ts`　逐條比對公式與純文字
- `src/app/(site)/dev/notes/page.tsx`　讀取指定靜態實測題
- `src/components/notes/DemoNotes.tsx`　展示題目筆記與表格公式
- `src/components/notes/Editor.tsx`　原文旁提供預覽
- `src/components/notes/Formula.tsx`　僅命中公式時動態載入
- `src/components/notes/NoteBody.tsx`　共用內文及表格排版
- `src/components/notes/render-formula.ts`　站內字型及安全失敗回退
- `src/components/notes/sample.ts`　提供示範公式與誤判對照
- `src/lib/ai/gemini.ts`　假回答加入公式
- `src/lib/ai/kb-prompt.ts`　統一化學式與上下標格式
- `src/lib/ai/prompt.ts`　統一化學式與上下標格式
- `src/lib/notes/export.ts`　Markdown 不跳脫安全公式
- `src/lib/notes/format.ts`　分辨公式、跳脫與摘要

## 共通驗收

- `pnpm lint` 0 錯誤，僅 table-merge.mjs 既有警告。產生路由型別後 `npx tsc --noEmit` 通過
- `node scripts/check-ui.mjs` 無新增違規，`node scripts/supabase-usage-audit.mjs --strict` 通過
- `node scripts/docs-sync-check.mjs` 83 頁、0 項需修正。相關說明更新見上列，支援頁面範圍不變
- 3,000 人新增 Supabase／D1 查詢與寫入各 0，未連正式帳號寫入。手動重試與開啟筆記沿用原操作用量
- 圖片使用 `node scripts/shot.mjs --base http://localhost:3300 --out docs/specs/reports`，獨立 Chrome

## 實測與載入量

- `node --experimental-strip-types scripts/test-note-latex.ts` 16 筆通過，另驗表格、粗體、程式碼區塊、摘要與 HTML 跳脫。舊的 `scripts/test-notes-format.mjs` 通過
- 鎖檔內 esbuild 將 scripts/test-ai.ts 打包至暫存檔後用 node --test 執行，19/19 通過。另以相同方式打包 export.ts 呼叫 markdownBody，`$TXA_2$`、`$Ca^{2+}$`、`$\frac{1}{2}$`、`$$K^+ > 5.5$$` 和表格裡 `$PGI_2$` 維持原文，HTML 維持跳脫
- Next dev 的 Chrome Resource Timing 冷載入，以 1 KB＝1,000 bytes 計。KaTeX 與渲染器 JS 壓縮共 158.58 KB（解壓 824.00 KB），CSS 4.40 KB（28.99 KB）。本例另載入 KaTeX_Main 與 KaTeX_Math 兩個本站 woff2 共 42.71 KB。/dev/notes?state=empty 沒有 KaTeX JS、CSS、字型請求
- CSP_ENFORCE=true，各頁 HEAD 可見 Content-Security-Policy。新文件建立時監聽 securitypolicyviolation，皆 0，shot.mjs 的 consoleErrors 與 exceptions 皆空。沒有新增 CSP 例外或外部字型來源

## 差異與待決

套件自帶型別與字型，沿用 AiAskPanel 現有 NoteBody。實測用獨立 Chrome、展示用身分與假金鑰，不連正式 Gemini 或寫入帳號。量測為開發環境，未跑正式 build。額外依 main 749e38f4 補指定題測試，未合併 main。無須使用者決定

## 審查　自審

2026-12-15 製作者 C，以下檔名各有淺深色，空筆記基準為淺色

- 通過。原題目筆記顯示錢號 → p6-110-1-OP-013 用 /dev/notes?state=latex 讀正式題庫靜態題目，展示筆記含 CO₂、O₂ 及表格，未記作答
- 通過。原行內式與獨立式無排版 → p6-notes 顯示 10 個公式（1 個獨立式），錯誤 `$\frac{1$` 保持原文，金額和反引號不轉
- 通過。編輯及匯出需保留原文 → p6-preview 上方編輯、下方預覽，匯出測試見上
- 通過。原摘要含分隔符 → p6-book 的 /dev/favorites?tab=notes 顯示 TXA_2 和 Ca^{2+}
- 通過。兩組提示詞統一行內 LaTeX → p6-ai 的 /dev/notes?state=ai-ask&aimock=1 按「問 AI」後顯示 6 個公式（1 個獨立式），兩種外觀都繼承正文顏色
- 通過。無公式不載入 → p6-empty 與 p6-notes 的資源量比較見上

- [p6-110-1-OP-013-dark-1440](p6-110-1-OP-013-dark-1440.png)
- [p6-110-1-OP-013-light-1440](p6-110-1-OP-013-light-1440.png)
- [p6-ai-dark-1440](p6-ai-dark-1440.png)
- [p6-ai-light-1440](p6-ai-light-1440.png)
- [p6-book-dark-1440](p6-book-dark-1440.png)
- [p6-book-light-1440](p6-book-light-1440.png)
- [p6-empty-light-1440](p6-empty-light-1440.png)
- [p6-notes-dark-1440](p6-notes-dark-1440.png)
- [p6-notes-light-1440](p6-notes-light-1440.png)
- [p6-preview-dark-1440](p6-preview-dark-1440.png)
- [p6-preview-light-1440](p6-preview-light-1440.png)
