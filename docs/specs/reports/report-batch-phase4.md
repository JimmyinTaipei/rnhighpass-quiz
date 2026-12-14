# 第四階段知識庫螢光筆交接

2026-12-14　Codex D 製作，待 A 審查。基底 `main a7ca692d`，末端分支 `phase4-k3-b4`。各分支先提交程式，再提交回報，順序相接。下列短碼指程式提交。

| 包 | 分支 | 提交 | 審查與驗收重點 |
| --- | --- | --- | --- |
| [K3-b0](report-k3-b0.md) | phase4-k3-b0 | c363a21e | **A 獨立審查**。未改段落核對雜湊、位移、原文及上下文。改稿時拒絕近分候選，改名時限同篇完整上下文。八組通過 |
| [K3-b1](report-k3-b1.md) | phase4-k3-b1 | a1d3c32a | 選字與渲染共用排除規則。強調字色、四色、44／48px 色鈕與 U2-c3 插槽。最低對比淺 11.99、深 6.84 |
| [K3-b2](report-k3-b2.md) | phase4-k3-b2 | d5b331fd | **A 獨立審查**。核對 0003、本人守衛、單一 INSERT SELECT、顏色長度差與 deleteMyData 四表 batch。五組通過 |
| [K3-b3](report-k3-b3.md) | phase4-k3-b3 | a9fdcada | 換色、清除、限時重建與本頁隱藏。失效資料保留，刪除另經確認 |
| [K3-b4](report-k3-b4.md) | phase4-k3-b4 | 947e758a | 以既有抽屜新增引用草稿，保留原文符號與捨棄保護。同步文件、抽屜用量及窄版工具列 |

## 驗收紀錄

- Node 22.19.0，獨立 pnpm 安裝。新工作樹先執行 `node scripts/build-knowledge.mjs` 與 `pnpm exec next typegen` 取得靜態知識索引及 PageProps 等路由型別。重驗前需再產生已清除的 Next 型別
- `npx tsc --noEmit` 成功。`pnpm lint` 0 errors，僅原有 `scripts/table-merge.mjs:34` 的 normalizeCell 未使用警告
- `node scripts/check-ui.mjs` 無新增，手動與跟隨系統深色一致。`node scripts/supabase-usage-audit.mjs --strict` 通過，8 檔 64 處既有呼叫，內容表 0，無新增 Supabase 查詢
- `node scripts/docs-sync-check.mjs` 顯示「文件對應：共 82 頁，0 項需修正」。`git diff --check main` 通過
- `scripts/test-*` 共 35 支。32 支可獨立執行的測試全過，使用 `node --experimental-strip-types`，其中 ai、notes-access、notes-book、highlights-anchor 依既有方式用鎖檔 esbuild 打包再 `node --test`。定位含 2,000 次增刪，權限矩陣含 10,240 組，`node scripts/test-highlights-d1.mjs` 使用記憶體 SQLite、測試登入與 RPC，執行真實 actions，兩個獨立客戶端讀回同一筆，檢查一篇一查、滿額、衝突、跨帳號、mock 與本人四表清除
- `pnpm exec wrangler d1 migrations apply NOTES_DB --local` 只在新 D 工作樹套用 0001、0002、0003。另以暫存測試程式呼叫 Wrangler 本機 binding（remoteBindings=false），執行 `test-notes-d1.ts`、`test-notes-collection.ts` 的匯出測試函式，含 300 則資料及模擬未綁定和清除失敗。另驗螢光讀回、換色用量、競爭最後空間只成功一筆、刪除與清空。測試帳號為隨機 ID，結尾清除
- `scripts/test-fix-core-1.mjs` 在暫存副本將 3400 改至 3200，五項瀏覽器回歸通過。沒有更改測驗功能
- 截圖用 `node scripts/shot.mjs --out docs/specs/reports --base http://127.0.0.1:3200 --shots <批次 JSON>`。獨立 headless Chrome 用 evalOnLoad 模擬 DEV 的 /api/me 和 action 回應，在實際 /learn/abg 展開摘要、選字、點按。28 張都只有 1 次螢光載入，無 console error 或 exception。額外測試換色後清除與復原，畫面筆數 4 → 3 → 4。引用檢查抽屜目標 abg#summary、blockquote 和選取文字一致
- 排除測試實際開啟段落練習與「看答案」，題幹、選項、詳解、正文表格、獨立比較表、嵌入區塊、考題頁與一般帳號均無工具列。另插入測試 figure 和排除區驗證，跨段只顯示提示。模擬考透過權限矩陣、伺服器拒絕與頁面掛載條件核對
- 限制與取捨：未使用真實管理員登入或兩台實機。390 是 Chrome 窄版模擬。瀏覽器需要 CSS Custom Highlight API。只在完整知識頁啟用。跨裝置同步於開頁或重整讀回。失效原文可先帶入筆記，手動刪除須確認且無復原，五秒復原適用於已畫螢光的「清除」。不提供集中管理或螢光匯出

## 截圖

| 場景 | 桌機淺 | 桌機深 | 手機淺 | 手機深 |
| --- | --- | --- | --- | --- |
| 四色對比 | [1440 淺](k3-colors-light-1440.png) | [1440 深](k3-colors-dark-1440.png) | [390 淺](k3-colors-light-390.png) | [390 深](k3-colors-dark-390.png) |
| 選字工具列 | [1440 淺](k3-tools-light-1440.png) | [1440 深](k3-tools-dark-1440.png) | [390 淺](k3-tools-light-390.png) | [390 深](k3-tools-dark-390.png) |
| 換色與清除 | [1440 淺](k3-edit-light-1440.png) | [1440 深](k3-edit-dark-1440.png) | [390 淺](k3-edit-light-390.png) | [390 深](k3-edit-dark-390.png) |
| 復原通知 | [1440 淺](k3-undo-light-1440.png) | [1440 深](k3-undo-dark-1440.png) | [390 淺](k3-undo-light-390.png) | [390 深](k3-undo-dark-390.png) |
| 暫時隱藏 | [1440 淺](k3-hide-light-1440.png) | [1440 深](k3-hide-dark-1440.png) | [390 淺](k3-hide-light-390.png) | [390 深](k3-hide-dark-390.png) |
| 失效清單 | [1440 淺](k3-orphan-light-1440.png) | [1440 深](k3-orphan-dark-1440.png) | [390 淺](k3-orphan-light-390.png) | [390 深](k3-orphan-dark-390.png) |
| 段落引用 | [1440 淺](k3-note-light-1440.png) | [1440 深](k3-note-dark-1440.png) | [390 淺](k3-note-light-390.png) | [390 深](k3-note-dark-390.png) |

## 文件變更

- `docs/網站/收藏/個人筆記.md`　支援頁面、選字與失效處理
- `docs/網站/閱讀/知識頁.md`　操作和查詢次數
- `docs/網站/閱讀/知識面板.md`　面板排除
- `docs/網站/UI/設計規範.md`　螢光獨立色票
- `docs/網站/UI/深色模式.md`　文字對比
- `docs/網站/基本運作/額度與容量.md`　1 MiB 共用計量
- `docs/網站/基本運作/刪除我的資料.md`　清除含失效標記
- `docs/網站/同步/跟帳號走的資料.md`　開頁讀回
- `docs/網站/同步/只存這台裝置的資料.md`　暫時隱藏
- `docs/網站/管理/DEV模式.md`　管理員 DEV 及公開開關
- `docs/網站/提示/操作結果通知.md`　5 秒復原
- 額外修正獨立提交 `e18c64a5`。14 份既有 C-2 報告只補 `content/knowledge/` 對應欄。依導覽文件及批次 30 現況更新過期的錯題管理導覽測試，未改知識原文及導覽行為

## 用量與交接

以 3,000 人每日各閱讀 10 篇、異動 10 筆、每篇 0～30 列估，螢光每日約 3 萬次查詢、最多 90 萬列讀、6 萬列寫（含 trigger，未計索引）。100 筆／人約 150 MB，500 筆／人約 750 MB，受既有共用 1 MiB 限制。選字轉筆記沿用既有讀寫。

`NOTES_SCOPE_PUBLIC.highlight = false`，K3-b5 未製作。A 請先獨立審查 b0 與 b2，包含 b4 的定位結果傳遞及抽屜用量變動。部署窗口若採用此版，須由 A 在啟用新版清除邏輯前確認 0003 已就緒，否則四表 batch 會失敗。無其他待決事項。

D 的 3200 已關閉、.next 已清除，保留工作樹及本機 D1 供審查。未合併、未部署、未套遠端 migration。

## 審查（A 獨立審查通過）

- 審查人：A（2026-12-14 獨立審查 `K3-b0` 定位演算法、`K3-b2` D1 `0003_highlights.sql`／`highlights-repo.ts`／`highlights-actions.ts`／`deleteMyData` 與四色淺深色截圖全數通過並合併 `main`）
- 審查重點：`highlights-anchor.ts` 嚴格不摺疊數字／單位／醫學符號、原段存在絕不跨段猜測、無法確定必回 orphan；`highlights-repo.ts` 完整白名單驗證＋色名長度差亦計入原子額度檢查＋`updated_at` 樂觀鎖；`NOTES_SCOPE_PUBLIC.highlight = false`；**提醒：下次部署前務必先對遠端 D1 套用 `0003_highlights.sql`**。
