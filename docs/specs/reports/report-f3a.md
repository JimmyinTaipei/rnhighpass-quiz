# F-3a 待審 · 2026-12-12 · Codex B · a5757f1f

## 改動
- src/app/(site)/tables/page.tsx 沿用 F-2 responsive，保留張數與 subject
- src/app/(site)/stats/page.tsx 沿用同款，保留題數及日期參數
- src/app/(site)/dev/stats/page.tsx 同步示範頁
- src/components/search/SearchApp.tsx 兩端各以最後操作為準，任一端不限不連動
- docs/網站/UI/元件橫向比較.md 標出 D1、P1、R1
- docs/網站/閱讀/比較表.md 補科目切換
- docs/網站/閱讀/搜尋.md 補反向處理
- docs/網站/複習/做題統計.md 補作答數與期間

## 驗收
- node scripts/shot.mjs --out docs/specs/reports，3200，F3a-{tables,stats,before,after}-{1440,390}.png 共八張，無瀏覽器例外。內外 63 張、42 題，統計使用 /dev/stats 範例，未動正式帳號
- 反向網址 114-2 → 113-1 進頁成 113-1 → 114-2，沿用 parseSittingFilter 和 replaceState。手選起點 115-1，兩端及網址皆為 115-1
- pnpm lint 僅 table-merge 舊警告，npx tsc --noEmit、node scripts/check-ui.mjs、node scripts/supabase-usage-audit.mjs --strict 通過。3,000 人新增讀寫皆 0
- node scripts/docs-sync-check.mjs 共 68 頁，0 項需修正。已同步上述說明，支援頁面不變
- 無規格偏差或待決事項，P2、E1、C1、D4 未改

## 批次補測
- F3a-reverse-1440.png 深色版。先把起點切換為不限，終點仍為 114-2。再從 113-1 至 114-2 手選終點 112-1，兩端及網址同步為 112-1
