# 批次 31：UI 檢查第 2 輪修改（A–E）

- 規劃：Opus（2026-12-10），來源：[UI 檢查第 2 輪](ui-review-round-1.md)、比較頁 https://claude.ai/artifact/697QucrAtWhrFhSXDMrHnJ ，截圖 `docs/specs/reports/screens-ui-2/`
- 使用者 12-10：A–E 都改（F 是開發預覽頁，不改）
- 製作：**Sonnet high**，worktree `../rnhighpass-quiz-h`，從 main 開 `b31-ui-review-2`（舊的 b30 worktree 若還在，先 `git worktree remove`，b30 已合併）
- 不碰 Supabase、不部署；寫 `docs/specs/reports/report-31.md`，截圖放 `screens-31/`（每項改前改後各一張：電腦 1440×900、iPhone 13 390×844、iPad 直向 1024×1366）。可用 `node scripts/shot.mjs`（`--mobile`、`--width/--height`）
- 做完關 dev server、刪 `.next`，中文回報
- **硬碟可用 < 10 GB 時不跑 `next build`**，只跑 `npx next typegen && npx tsc --noEmit` 與 eslint，回報裡寫明沒 build

## 要改的 5 項

| # | 頁面 | 改什麼 | 位置 |
|---|---|---|---|
| A | 做題統計（電腦、iPad） | 「頑固題」那一個 `Section` 拿掉，改成一行放在「各科目前錯題」區塊底部，和「看錯題本 ›」同一區：`錯 2 次以上、還沒訂正：N 題　最多：生解 3 ›`（連結與 `stubbornTop` 邏輯照舊，`stubbornCount === 0` 時這行不顯示）。拿掉後左右兩欄若有一格落單，讓「弱點標籤」或落單那格 `md:col-span-2`，不要留空格。手機一欄排法不變 | `src/components/dashboard/Dashboard.tsx`（約 222 行「頑固題」、各科目前錯題區塊） |
| B | 學習分頁列（手機） | 頂部「知識庫／科目／歷年考題瀏覽／疾病索引／比較表」這排膠囊：①內容超出時右側淡出（捲到最右時淡出消失；左邊已捲過時左側也淡出）②進入頁面時把目前那顆膠囊 `scrollIntoView({ inline: "center", block: "nearest" })`（不要動到整頁的垂直捲動）③不加「左右滑動看更多」文字。其他分區（刷題、我的）若用同一元件一起套 | `src/components/shell/MobileTopBar.tsx`（有 `overflow-x-auto` 的那排）；淡出可參考 `src/components/ui/HorizontalScrollHint.tsx` 的做法，但不要它的提示文字 |
| C | iPad 直向（md–xl） | 側欄「釘住展開」的預設改成：視窗寬 **≥ 1180px** 才預設釘住；1024–1179（iPad 直向、小筆電）預設只顯示 68px 圖示列。使用者自己按展開後照現在的 `writePref` 記住，之後尊重他的選擇。`toggle()` 裡判斷用的 `min-width: 1024px` 不變（1024 以上仍是「釘住」切換，不是浮層）。注意 SSR／hydration：寬度只能在 client 判斷，第一次畫面不要閃一下展開又收起（可先用 CSS：`lg:w-60` 改成在 `min-[1180px]` 才展開的預設 class，使用者有存偏好時再用 state 蓋掉） | `src/components/shell/AppSidebar.tsx`（約 113 行 `pinned`、149 行寬度 class、`readPref`／`writePref`） |
| D | 設定頁 | 「設定只存在這台裝置」只在頁面最上面說一次（第 37 行那句保留），第 46、56、66 行說明文字結尾的「設定只存在這台裝置」刪掉 | `src/app/(site)/settings/page.tsx` |
| E | 做題統計（手機） | 正確率格子的副標「比前一段 +4 個百分點」在 < 640px 改短成「比上期 +4」（電腦版維持原字）。用兩個 span 搭 `sm:hidden`／`hidden sm:inline` 即可。首頁 `HomeStats.tsx` 的「個百分點」不動 | `src/components/dashboard/Dashboard.tsx` 約 85–100 行 `Tile` |

## 驗收

- `/dev/stats` 電腦版：左右兩欄沒有大塊空白；頑固題那行點下去到 `/mistakes?min=2&subject=…`
- 手機 `/learn`、`/tables`：分頁列右側淡出，進 `/tables` 時「比較表」那顆完整看得到
- 1024×1366：首頁、作答頁預設只有圖示列；按展開後重新整理仍展開；1440 寬預設展開
- 設定頁只出現一次「設定只存在這台裝置」
- 390 寬 `/dev/stats` 正確率格子不換行
- 深色模式各看一張
