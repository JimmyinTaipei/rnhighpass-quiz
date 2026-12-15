# E3-0 螢光儲存與 NoteBody 修正

2026-12-15 · 製作者 C（Codex Astra medium）· 分支 `astra-hl-target` · 程式 `8bb67bca` · 待 A 審查

## 異動

- `src/lib/notes/highlights-repo.ts` 保留 32 字切片外緣的單一空格，拒絕連續空格與其他空白字元。選字本身仍須完全符合正規化結果。
- `src/components/notes/HighlightLayer.tsx` 沿用共用 toast，為選取無效、額度已滿與連線失敗提供 5 秒提示。
- `src/lib/notes/format.ts` 限縮行內標籤匹配，讓數值比較之間的公式可解析。三格縮排的星號子項視為一層，原始前綴保留。
- `scripts/test-highlights-d1.mjs` 從段落建立錨點，通過儲存、跨裝置讀回和定位驗證，另測不合法空白在查詢前即被擋下。
- `scripts/test-notes-format.mjs` 用 E3-0 原句驗證公式，檢查子項粗體、無斜體與殘星、原文往返及 HTML 屬性保留。
- `docs/網站/收藏/個人筆記.md` 說明螢光失敗提示及 AI 回答格式。
- `docs/specs/checklist.md` 第五節第四階段登記待審，未勾選。
- `docs/specs/reports/report-astra-hl-target.md` 記錄驗收與交接。

## 驗收

- 修正前已重現切片被拒及公式未解析。修正後 `node scripts/test-highlights-d1.mjs` 9/9 通過，含 prefix 開頭空格、suffix 結尾空格、段首與段尾選取。使用記憶體 SQLite 與模擬認證，缺綁定訊息來自負向案例。
- esbuild 打包 `scripts/test-highlights-anchor.ts` 後交給 Node 執行，8/8 通過。已核對 createAnchor 和 locateAnchor 都保留原切片，定位演算法未改。
- `node scripts/test-notes-format.mjs` 通過，`node scripts/test-note-latex.ts` 16/16 通過。
- 本機抽出 write 函式模擬 bad_target、quota 和請求拋錯，三者各發出一次 5 秒錯誤 toast 並解除忙碌。原版已有通用提示，未確認 Neon 當時看不到的原因。未開 dev server，無瀏覽器截圖。
- 新 worktree 首次缺 PageProps 與 LayoutProps，執行 `pnpm exec next typegen` 後 `pnpm exec tsc --noEmit` 通過，無錯誤。
- `pnpm lint` 0 錯誤，只有 scripts/table-merge.mjs 第 34 行既有未使用變數警告。
- `node scripts/check-ui.mjs` 護欄無增加，深色宣告一致。
- `node scripts/supabase-usage-audit.mjs --strict` 通過，白名單外沒有內容表或未分類呼叫。
- `node scripts/docs-sync-check.mjs --base main` 文件對應共 83 頁，0 項需修正。已更新個人筆記。已核對收藏本、跟帳號走的資料、刪除我的資料、額度與容量，相關行為與支援頁面均未變。

## 3,000 人用量

每人每日讀 10 篇、操作 10 筆，沿用每日約 3 萬次文章讀取、3 萬次寫入操作（含用量約 6 萬列）。每次操作新增 D1 查詢 0，新增 Supabase 查詢 0。先前誤拒的合法操作會正常寫入，沒有自動重試或額外讀回。

## 差異與交接

無規格差異，無需使用者決定。未連正式 D1 或 Supabase，未改 migration、合併或部署。請 A 審查並在 DEV 的 /learn/abg 複驗實際提示，公開開關維持原狀。
