# 批次 31 回報：UI 檢查第 2 輪 A–E

- 分支 `b31-ui-review-2`（從 main 27be7134 開）；worktree 用 `../rnhighpass-quiz-c`（`-h` 還停在 b32b、有未 commit 的改動，沒動它）
- 沒碰 Supabase、沒部署、沒有新增查詢
- **沒跑 `next build`**：做完時硬碟可用約 5–6 GB（< 10 GB）。只跑了 `npx next typegen && npx tsc --noEmit`（0 錯誤）與 eslint（改到的資料夾 0 警告）
- 截圖：`screens-31/`，檔名 `項目-頁面-before/after-主題-寬度.png`；before 是把改動暫時還原後拍的
- dev server 已關、`.next` 已刪

## 每項做了什麼

| # | 改了什麼 | 檔案 |
|---|---|---|
| A | 拿掉「頑固題」`Section`；一行放進「各科目前錯題」底部、與「看錯題本 ›」同一排（`flex-wrap`，手機自動換行）。`stubbornCount === 0` 不顯示，連結與 `stubbornTop` 照舊。「各科目前錯題」加 `md:col-span-2`（`Section` 新增 `className`），不留空格 | `Dashboard.tsx` |
| B | 分頁列右側淡出與進頁置中**原本就有**（批次 30），只缺左側：新增 `fadeLeft`（`scrollLeft > 4` 才顯示），沒加文字提示。刷題、我的若用同一個 `MobileSegmentBar` 一併套到 | `MobileTopBar.tsx` |
| C | `Expanded` 多一個 `wide`：使用者沒選過時，非閱讀頁用 `min-[1180px]:` 才展開（純 CSS，沒有展開再收起的閃動）；選過就用 `lg` 或 `never`，1024 以上照他的選擇。`toggle()` 的 1024 判斷不變，沒選過時用 1180 判斷「現在畫面上是不是展開」來決定切換方向。閱讀頁預設仍是圖示列 | `AppSidebar.tsx` |
| D | 第 37 行保留，其餘三處結尾的「設定只存在這台裝置」刪掉 | `settings/page.tsx` |
| E | 正確率副標 < 640px 顯示「比上期 +4」，≥ 640px 維持「比前一段 +4 個百分點」。`HomeStats.tsx` 沒動 | `Dashboard.tsx` |

## 驗收結果

- A　1440 與 1024：左右沒有大塊空白；頑固題那行連到 `/mistakes?min=2&subject=生解`（`stubbornTop` 的科目）。`A-stats-*`
- B　390 `/learn`：右側淡出；`/tables`：進頁時「比較表」完整在右端、左側淡出。`B-*`
- C　（用 `evalAfter` 量側欄寬度）
  - 1440 預設 240px、1180 預設 240px、1024 預設 68px
  - 1024 按切換鈕後 240px，sessionStorage 寫入 `sidebar-pinned:normal=1`，重載仍是 240px
  - 1440 若已存「收起」則 68px
  - 圖：`C-home-ipad-*`、`C-quiz-ipad-*`（`/dev/quiz`）、`C-home-1180-*`、`C-home-*`、`C-pin-*`、`C-unpin-1440-after`
- D　設定頁只剩一句。`D-settings-*`
- E　390 正確率格子單行不換行。`E-stats-*`
- 深色：A、B、D、E 的 dark 版都拍了，看過 `A-stats-ipad`、`D-settings`、`E-stats`、`B-tables`，沒有問題
- shot.mjs 的 consoleErrors、exceptions 全空

## 要注意

1. 側欄的「使用者選擇」存在 **sessionStorage**（原本就是），關掉分頁就回到預設；規格說「照現在的 `writePref` 記住」所以沒改成 localStorage。要跨次記住要另外決定
2. C 的 1180 是用 `min-[1180px]` 任意值斷點，沒新增 token；1024–1179 的小筆電預設也變成圖示列
3. 同一個瀏覽器分頁連拍多張時，sessionStorage 會帶到下一張（量側欄寬度時踩到，已在每張前清掉）
4. A 在「弱點標籤」只有幾個時，右欄下方仍有空白（弱點章節 3 列、標籤 1 排）；這是兩欄內容本來就不等高，不是頑固題造成的，沒處理
