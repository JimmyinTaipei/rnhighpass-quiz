# 批次 28 回報：做題統計加「錯在哪」與「作答秒數」

分支 `b28-stats-marks`（從 main 70e786a6 開），worktree `../rnhighpass-quiz-h`。沒有合併、沒有部署、沒有碰 Supabase。

## 一、改了哪些檔

- `src/lib/stats-marks.ts`（新）：`computeMistakeReasons`（錯因計數）、`computeAnswerSeconds`（期間平均與答對／答錯對照）、`formatSeconds`
- `src/lib/answer-marks.ts`：加 `parseMistakeReasonFilter`、`mistakeReasonParam`（`reason` 網址參數的解析與還原）
- `src/lib/dashboard.ts`：`DashboardData` 多一欄 `seconds`，由 `computeDashboard` 呼叫 `computeAnswerSeconds`
- `src/components/dashboard/MistakeReasonsCard.tsx`（新）：28a「錯在哪」卡
- `src/components/dashboard/Dashboard.tsx`：28b 作答秒數；`secondsLayout` 參數有兩案（見第四節）；`Tile` 加 `className`
- `src/app/(site)/stats/page.tsx`：在主卡與弱點文章卡之間放「錯在哪」卡
- `src/components/notebook/NotebookList.tsx`：新增 `initialReason`，切換原因篩選時用 `history.replaceState` 更新網址
- `src/app/(site)/mistakes/page.tsx`：讀 `reason` 參數傳給 `NotebookList`，登入轉址也保留 `reason`
- `src/app/(site)/dev/stats/page.tsx`、`dev/mistakes/page.tsx`：預覽頁加假資料與 `reason` 參數（只在 `next dev`，上線 404）
- `scripts/test-stats-marks.ts`（新）：單元測試

## 二、驗收逐項

1. `/dev/stats` 假資料：各原因都有、含未標記 26、手滑 2、期間內前 20 天沒秒數、後 10 天有。截圖在 `screens-28/`
   - `?case=no-seconds`：期間內沒有計時；`?case=unmarked`：錯題都沒標；`?case=empty`：沒有錯題（卡片不顯示）；`?seconds=section`：B 案
2. 單元測試 `node --experimental-strip-types scripts/test-stats-marks.ts`：7 項全過（錯因複選／排除手滑／未標記／手滑題數；`timedCount` 為 0；跨期間與「全部」；答對答錯分組；秒數格式；`reason` 參數合法與不合法值）
3. `reason` 網址參數（用 `/dev/mistakes` 實測，正式頁走同一個元件）：
   - `?reason=8` 打開 → 「觀念不熟」被選取
   - `?reason=999` → 「全部」
   - 依序按「背不熟」「未標記」「全部」：網址變成 `?reason=4`、`?reason=unmarked`、（無參數）；`history.length` 前後都是 5，不新增瀏覽紀錄
   - 正式 `/mistakes?reason=…` 需要登入，我沒有登入實測
4. `pnpm lint`：0 error（只有舊的 `table-merge.mjs` warning）；`tsc --noEmit` 過（先跑 `next typegen`）；`check-ui` 過；`supabase-usage-audit --strict` 通過；既有 `scripts/test-*.ts` 全部沒有失敗，`test-w1-error-marking.ts` 9 項全過

## 三、版面（28c）

- 電腦 1440：「錯在哪」卡高 278 px（目標 280 內）；「各章正確率與涵蓋率」標題被往下推 302 px（卡 278 ＋ 間距 24）。28b 的小字說明與兩行對照另外多推約 45 px
- 手機 390：卡高 281 px，文件寬度 390、沒有橫向捲動，原因名稱與數字沒有換行或溢出
- 長條用 `ProgressBar`（單一藍色、數字放右側固定寬度），和「各科目前錯題」一致。批次 27c 的規則是直向長條的數字位置，橫向長條沒有對應規則，所以沿用站上現有橫條做法

## 四、要使用者選的事：28b 版面兩案

- **A 案（目前預設）**：平均每題秒數放進數字區第 5 格（電腦 5 欄、手機獨佔一排），格內第二行起是「答對 38 秒／答錯 1 分 2 秒」，下方一行小字註明是每題最後一次作答。截圖 `desktop-A-tile-*`、`mobile-A-tile-*`
- **B 案**：數字區維持 4 格，下面多一張「近 30 天作答秒數」小卡，三個大數字（平均、答對題、答錯題，附題數）。截圖 `desktop-B-section-*`、`mobile-B-section-*`
- 選定後要刪掉另一案與 `secondsLayout` 參數（我先不刪，等決定）

## 五、跟規格不同、或規格沒講到的地方

1. **錯題本的科目範圍**：「錯在哪」數字是全部科目加總，但 `/mistakes` 一次只顯示一個科目（沒給 `subject` 時是錯題最多的那科），所以點 `?reason=8` 看到的題數會小於卡片上的數字。要不要讓連結帶科目、或預設選「該原因題數最多的科」，請決定；我沒擅自改錯題本的科目邏輯
2. 「手滑點錯」題數只算「最近一次答錯且標了手滑」的題
3. 錯題都沒標時：只顯示「未標記　N 題　去補標 ›」一行；有標過時，「去補標 ›」放在未標記那一列的最右邊
4. 平均秒數的格式：60 秒（含）以下寫「60 秒」，超過才寫「1 分 2 秒」；整分鐘寫「2 分 0 秒」
5. `timedCount` 為 0 時，A 案格子顯示「—」加「從 12/9 開始記錄作答秒數」；B 案卡片只顯示那句話
6. 有計時但答對或答錯某一組沒有題目時，那組不列；兩組都沒有時 A 案格內寫「N 題次有計時」

## 六、3,000 人用量

沒有新增任何 Supabase 查詢。`/stats` 已載入的 `states` 與 `activity` 在伺服器端直接算；`/mistakes` 的 `reason` 只影響畫面篩選，且切換用 `replaceState`，不重跑伺服器頁面，也就不會重讀。

## 七、收工

dev server 已關、`.next` 已刪。

## 八、Opus 收尾（2026-12-09，使用者決定後直接修）

1. 作答秒數採 **B（獨立小卡）**：刪掉 A 案、`secondsLayout` 參數與 A 案截圖；沒有秒數時的提示改 `text-ink`
2. 錯題本科目：「錯在哪」每列連結帶 `subject`＝該原因題數最多的科（同數取科目順序前面，和錯題本 `busiestSubject` 一致），名稱下加小字「最多：生解 8」，點進去的數字對得上；錯題本邏輯不動
3. 新增單元測試 1c（8/8 通過）；lint、tsc 通過；截圖 `screens-28/desktop-final-1440.png`
