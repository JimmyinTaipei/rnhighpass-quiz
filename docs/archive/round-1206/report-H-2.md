# H-2 回報：作答頁操作小提示

- 分支：`h-small`（worktree：`../rnhighpass-quiz-h`，基於 H-1b）

---

## 一、改了哪些檔

- `src/components/quiz/ChapterQuizRunner.tsx`：
  1. 第一次進作答頁時於作答區上方顯示可關閉的提示 `Card`（`QUIZ_TIP_STORAGE_KEY = "quiz:tip-dismissed:v1"` 記在 `localStorage`，使用 `useIsClient()` 避免 hydration mismatch）；桌面版顯示 `1–4／A–D 作答・← → 換題・Backspace 取消・Enter 下一題・點「第 N 題」可跳題`，手機版僅顯示 `點「第 N 題」可跳題`；點 `IconButton`（關閉操作提示）即寫入 `localStorage` 不再出現。
  2. 作答設定面板（`⋯`）內新增「操作說明」列與「查看」按鈕，可重新開啟快捷鍵表。
  3. 鍵盤監聽新增 `?`（含 `Shift + /`）快捷鍵，於無其他浮層開啟時打開「操作說明」`Dialog`（沿用 B1 `Dialog`：原生 `<dialog>.showModal()` 支援 Esc 關閉與關閉後焦點回到原觸發元素）。
  4. 所有新增元件與樣式僅使用 UI system token（`Card`、`IconButton`、`Button`、`Dialog`、`text-meta`、`text-ui`、`text-ink*`、`bg-inset`、`border-line`、`rounded-chip`）。

---

## 二、驗收逐項結果

以下於本機 `http://localhost:3400/dev/quiz` 驗證編譯與靜態檢查（註：本環境 Chrome 遠端偵錯 `DevToolsActivePort` 未開啟且沙盒內無法啟動無頭 Chrome，因此未進行互動截圖）：

| 驗收項目 | 結果 | 輸出摘要 |
|---|---|---|
| `/dev/quiz` 編譯與回應 | 通過 | `curl -s -o /dev/null -w "%{http_code}" http://localhost:3400/dev/quiz` → `200` |
| 第一次進作答頁小卡與 localStorage | 程式碼已實作 | `useIsClient()` + `quiz:tip-dismissed:v1`；`md:hidden` 僅顯示跳題提示 |
| ⋯ 作答設定新增「操作說明」 | 程式碼已實作 | `SettingRow` + `<Button size="md" onClick={() => setDialog("shortcuts")}>查看</Button>` |
| `?` 開快捷鍵表（B1 `Dialog`） | 程式碼已實作 | `e.key === "?" \|\| (e.key === "/" && e.shiftKey)` → `setDialog("shortcuts")`；`Dialog` 由 `useNativeDialog` 處理 Esc 關閉與焦點復原 |

---

## 三、指令檢查

```bash
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
npx tsc --noEmit
pnpm lint
node scripts/check-ui.mjs
```

- `npx tsc --noEmit`：通過（0 errors）
- `pnpm lint`：通過（0 errors；僅既有 `scripts/table-merge.mjs` line 34 warning）
- `node scripts/check-ui.mjs`：通過（無任何指標增加）

---

## 四、3,000 人時的讀寫量

- **Supabase 讀寫：0 次／人**（提示關閉狀態僅存於使用者瀏覽器 `localStorage`，不進資料庫）。

---

## 五、跟本文件不同的地方與原因

- 無（僅因無法連線 Chrome 遠端偵錯，未附三張互動截圖）。

---

## 六、需要 Opus 或使用者決定的事

- 無。
