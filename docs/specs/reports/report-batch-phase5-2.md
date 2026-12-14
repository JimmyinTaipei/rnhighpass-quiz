# 第五階段第 2 批 · 待 A 審查

2026-12-14 Codex 在 D 工作樹從 `main@bfd8dbcf` 依序製作三包。最終分支 `phase5-u2-c3` 含全部程式、說明與截圖。沒有合併、部署、migration、資料庫異動或新增 API。3200 開發站已關閉，已移除 D 工作樹的 `.next`

## 分包與審查重點

| 工作包 | 分支與程式 commit | 變更與驗收 | 範圍及待決事項 |
| --- | --- | --- | --- |
| [U2-c1](report-u2-c1.md) | phase5-u2-c1 · 7e6b4fac | 段落抽屜與新增並列，僅送本段原文最多 3,000 字、篇名、段落標題和問題。伺服器分來源驗權，追加及轉存保留 AI 標記和來源連結 | 依 12-14 決議一併開題目 AI 與 CSP。請 A 獨立審查權限與設定 |
| [U2-c2](report-u2-c2.md) | phase5-u2-c2 · d85fa9e3 | 比較表、內嵌表及放大閱讀用相同正規化目標，三次模擬均產生 5 行 Markdown（表頭、分隔線及 3 列）與相同暫存鍵 | 獨立頁從共用版面接入，僅問整表，超過 3,500 字標註截斷。無待決事項 |
| [U2-c3](report-u2-c3.md) | phase5-u2-c3 · e54d3c87 | 選字後直接開所屬段落並預覽 400 字以內原文，最多 1,500 字上下文包含選取處，未自動送出 | 導言沒有段落目標，無 AI。補引用和多來源說明。無待決事項 |

`AI_PUBLIC`、`AI_SCOPE_PUBLIC.question`、`CSP_ENFORCE` 為 true。`AI_SCOPE_PUBLIC.kb`、`AI_SCOPE_PUBLIC.table` 與螢光開關維持 false。主站管理員須開 DEV 才能使用本批閱讀提問。整篇、自由筆記、已存回答及考場沒有新增提問入口。瀏覽器沿用原有金鑰與 Google 直連，提示不含私人筆記。新建、同目標追加和自由筆記新建／追加均標記 `ai_generated = 1`，轉存另驗 free 和原始 AI 來源

## 檢查結果

| 指令 | 結果 |
| --- | --- |
| `npx tsc --noEmit` | 通過 |
| `pnpm lint` | 0 errors，僅既有 scripts/table-merge.mjs:34 normalizeCell 未使用警告 |
| `node scripts/check-ui.mjs` | 無新增違規，深色模式兩組宣告一致 |
| `node scripts/supabase-usage-audit.mjs --strict` | 64 處既有呼叫，內容表 0，新增查詢 0 |
| `node scripts/docs-sync-check.mjs` | 82 頁，0 項需修正。已更新 8 份說明，見 U2-c3。對應清單另命中的收藏、提示、知識庫編寫及建表規則沒有行為變動 |
| `git diff --check` | 通過 |

Node 22 使用鎖檔內 esbuild 打包 test-ai、test-kb-prompt、test-notes-access、test-notes-book、test-highlights-anchor 的 TypeScript 測試後執行 `node --test`，51/51 通過。另以 `node --experimental-strip-types --test` 執行 test-notes-contrast、test-notes-format、test-notes-titles、test-notes-targets、test-highlights-d1 的 mjs 測試，27/27 通過。合計 78/78。含 10,240 組權限矩陣、實際開關、記憶體 SQLite 驗權、跨帳號拒絕、目標正規化、轉存、超額與匯出

## 截圖與限制

使用 `node scripts/shot.mjs --base http://127.0.0.1:3200 --out docs/specs/reports --shots <清單>`，網址加 `?aimock=1`。獨立 Chrome profile 以 evalOnLoad 模擬 /api/me 與筆記等 Server Action 回應，使用假金鑰。瀏覽器驗證真實頁面、DOM 選取、面板、提示組裝及本機暫存。伺服器寫入另以記憶體 SQLite 測試，沒有用真實登入帳號、正式 D1 或付費金鑰。開發站出現 Supabase 套件的 Node 版本提醒。預覽站實際 CSP 及正式金鑰驗收留給 A

共 50 張，Chrome 回報 consoleErrors、exceptions 均為 0。下列每組主畫面都有 1440、390 淺深色，完整檔名規則見各包回報

- [段落](u2-c1-section-light-1440.png) · [非 DEV](u2-c1-student-section-dark-390.png) · [段落模擬回答](u2-c1-section-reply-dark-390.png)
- [獨立表](u2-c2-standalone-dark-390.png) · [內嵌表](u2-c2-inline-light-1440.png) · [放大閱讀](u2-c2-reader-light-1440.png) · [非 DEV](u2-c2-student-reader-dark-390.png)
- [獨立表回答](u2-c2-standalone-reply-dark-390.png) · [內嵌表回答](u2-c2-inline-reply-dark-390.png) · [放大閱讀回答](u2-c2-reader-reply-dark-390.png)
- [選字工具列](u2-c3-toolbar-dark-390.png) · [預帶原文](u2-c3-selection-light-390.png) · [選字回答](u2-c3-selection-reply-dark-390.png) · [非 DEV](u2-c3-student-selection-light-1440.png) · [整篇抽屜](u2-c3-section-article-light-1440.png)

## 3,000 人用量與交接

提問本身新增本站請求、D1 讀寫和 Supabase 查詢均為 0。抽屜沿用頁面摘要與目標快取，選擇追加至自由筆記時才查本人清單。若 300 人每天各存 3 則，約 900 次既有儲存操作、1,800 列 D1 寫入（含用量，不含索引），共用每人 1 MiB

請 A 審查三包及公開設定。開始後 main 的 4346cc54 另更新 checklist 第六節，這批只改第五階段三項狀態，未帶入或覆蓋該變更
