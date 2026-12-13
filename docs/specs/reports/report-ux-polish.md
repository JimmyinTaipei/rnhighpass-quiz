# 回報：neon-ux-polish（導覽、設定頁、更新紀錄與頂端橫幅體驗優化）

- 日期：2026-12-13
- 製作者：Antigravity Neon medium
- 分支：`neon-ux-polish`（從 `main` `efcc6c85` 開出）
- 範圍：五項已定案 UX 調整（不碰資料庫、不改筆記／AI 程式、不 build、不 deploy）

## 1. 改了哪些檔

- `src/app/(site)/guide/page.tsx`：將「哪些資料會跟著帳號」整合為 `/guide` 的正式章節（保留 `#data-location` 錨點），並於頁首補上目錄導覽（「裝置與環境」`#device`、「哪些資料會跟著帳號」`#data-location`）
- `src/components/shell/AppSidebar.tsx`：於 `DEV_ITEMS` 補上 `{ href: "/admin/ui", label: "UI 對照庫", icon: Palette }`，僅在 `devMode` 開啟時顯示，與手機 `/me` 頁一致
- `src/app/(site)/settings/page.tsx`：於 `md` 以上（iPad／電腦版）頂部加入精簡雙欄「協助與資源」捷徑卡（使用說明、問題回報、隱私與資料、贊助我們，附「其他網站」一行說明），移除底部重複長清單與獨立的「哪些資料會跟著帳號？」重複入口；下方緊接外觀、筆記額度／AI、題目範圍、學習進度、閱讀；手機版（`< md`）維持原簡潔設定排法不重複
- `src/app/(site)/changelog/page.tsx`：更新紀錄互動改為做法 2——無 `detail` 補充說明但有 `href` 的項目取消兩段式展開，直接於右側顯示「前往 →」按鈕；僅含 `detail` 的項目保留 `<details>` 展開箭頭，展開後在說明下方顯示「前往 →」
- `src/data/changelog.ts`：預留 `SiteAnnouncement` 介面與 `SITE_ANNOUNCEMENT: SiteAnnouncement | null = null`（帶獨立 `id`）供重要全站公告使用，並更新 `ChangelogItem.href` 註解
- `src/components/shell/ChangelogBanner.tsx`：
  - 一般版本更新改為**僅在首頁（`/`）顯示**；使用者於首頁看過後切到站內任何其他頁面時，其他頁面不顯示且自動標記該版本已看過（再切回首頁即自動消失），仍保留右側 `×` 可手動立刻關閉，進入 `/changelog` 亦自動標記已讀
  - 支援重要全站公告 `SITE_ANNOUNCEMENT`：跨頁顯示（優先於一般更新橫幅），按「知道了」將該公告 ID 寫入 `rnhighpass:announcement-dismissed` 標記已讀，新公告 ID 才會再出現
- `docs/網站/提示/更新紀錄與通知.md`、`docs/網站/導覽/側欄與底部頁籤.md`、`docs/網站/同步/只存這台裝置的資料.md`：同步更新規則、DEV 側欄項目與本機 localStorage 鍵名

## 2. 驗收逐項結果

1. **合併「哪些資料會跟著帳號」進「使用說明」**：`/guide` 已提供頁首目錄與 `#device`、`#data-location` 錨點；`/settings` 已移除重複獨立入口，`/privacy` 原連往 `/guide#data-location` 持續有效（無既有獨立路由需轉址）
2. **補上 iPad／電腦版「UI 對照庫」入口**：`AppSidebar.tsx` 於 `devMode` 區塊新增 `/admin/ui`（UI 對照庫）
3. **調整 `/settings`（更多＆設定）資訊層級**：實測 1440×900 與 1024×768（iPad）截圖，首屏可同時看見頂部 2×2「協助與資源」捷徑卡、外觀深淺模式與全域題目範圍；390px 手機版維持簡潔設定不重複
4. **更新紀錄 `/changelog` 互動改為「做法 2」**：無 `detail` 項目直接於右側顯示「前往 →」，無多餘兩段式展開；含 `detail` 項目保留展開並在展開後顯示「前往 →」
5. **頂端更新／全站通知橫幅規則**：
   - 以 `--ls '{"rnhighpass:changelog-dismissed":"2026-12-01"}'` 驗證：首頁 `/` 顯示更新橫幅，`/settings`、`/changelog`、`/guide` 均不顯示一般更新橫幅
   - 切離首頁後透過 `sawOnHomeRef` 自動標記該版本已讀，再回首頁自動消失；保留 `×` 立即關閉
   - 已於 `changelog.ts` 與 `ChangelogBanner.tsx` 預留 `SITE_ANNOUNCEMENT` 跨頁公告與「知道了」ID 已讀機制

### 自動化檢查

- `npx next typegen && npx tsc --noEmit`：0 錯誤
- `npx eslint`（本次修改的 6 個程式檔）：0 錯誤、0 警告
- `node scripts/check-ui.mjs`：0 新增違規，深色模式兩組宣告一致
- `node scripts/supabase-usage-audit.mjs --strict`：通過（0 新增查詢）

### 截圖（1440／1024／390 × 淺／深色，共 24 張，0 console error、0 exception）

- 首頁更新橫幅：`ux-polish-home-{1440,1024,390}-{light,dark}-{1440,1024,390}.png`
- 更多＆設定：`ux-polish-settings-{1440,1024,390}-{light,dark}-{1440,1024,390}.png`
- 更新紀錄：`ux-polish-changelog-{1440,1024,390}-{light,dark}-{1440,1024,390}.png`
- 使用說明：`ux-polish-guide-{1440,1024,390}-{light,dark}-{1440,1024,390}.png`

## 3. 檢查指令彙總

- `npx eslint`（修改檔）：通過
- `npx tsc --noEmit`：通過
- `node scripts/check-ui.mjs`：沒有增加

## 4. 3,000 人時的讀寫量

- Supabase 讀寫：0 新增查詢（`supabase-usage-audit --strict` 通過）
- 本機儲存：預留 `rnhighpass:announcement-dismissed`（僅於有重要公告且按「知道了」時寫入單一短字串）

## 5. 跟規格不同的地方與原因

- 無；五項皆依定案規格實作。註：「哪些資料會跟著帳號」原本並無獨立路由（僅在 `/settings` 有一列重複連結指向 `/guide#data-location`），故不需新增轉址頁。

## 6. 需要 Opus 或使用者決定的事

- 無（五項皆為 12-13 定案調整，未碰資料庫與筆記／AI 程式）。

## 7. `docs-sync-check` 輸出與文件更新

- `node scripts/docs-sync-check.mjs`：原有 14 筆 `docs/知識庫/c2-*.md`（既有未對應檔）；本次改動對應之 `docs/網站/提示/更新紀錄與通知.md`、`docs/網站/導覽/側欄與底部頁籤.md`、`docs/網站/同步/只存這台裝置的資料.md` 均已同步更新。

## 審查

- 審查人：自審（Antigravity Neon medium，2026-12-13）—— 本包屬導覽、頁面排版、互動與本機通知橫幅規則調整，不碰資料庫、權限或筆記／AI 程式。
- 逐項核對：
  1. 「哪些資料會跟著帳號」併入 `/guide` 並提供目錄與錨點、移除 `/settings` 重複入口：通過
  2. `AppSidebar` DEV 區補 `/admin/ui`（UI 對照庫）：通過
  3. `/settings` `md` 以上頂部雙欄「協助與資源」捷徑卡＋常用設定首屏可見、手機版不重複：通過
  4. `/changelog` 做法 2（無 `detail` 直接顯示「前往 →」，有 `detail` 才展開）：通過
  5. 頂端橫幅：一般更新僅首頁顯示且切離他頁自動標記已看過、預留重要全站公告 ID 機制：通過
