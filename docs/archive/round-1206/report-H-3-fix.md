# H-3 修正回報：旗標改時間戳＋事件，首頁與 `/plan` 各自判斷

- 分支：`h-3-fix`（worktree：`../rnhighpass-quiz-h`，基於 `main`＋cherry-pick `09561ef`）

---

## 一、改了哪些檔

- `src/lib/answer-refresh.ts`：
  - 旗標改為時間戳 `answers:dirty-at`（`Date.now()`），並於 `markAnswersDirty()` 寫入後派發 `window.dispatchEvent(new Event("answers:saved"))`。
  - 新增 `checkAnswersDirty(pathname)`，以 `answers:seen:<pathname>` 記錄各頁看過的時間；僅在 `dirty-at > seen` 時更新該頁 `seen` 並回傳 `true`，首頁與 `/plan` 各自判斷、互不清除旗標。
- `src/components/plan/AnswersRefreshOnMount.tsx`：
  - 使用 `usePathname()` 取得目前路徑（`/` 或 `/plan`），掛載時檢查 `checkAnswersDirty(pathname)`，並監聽 `"answers:saved"` 事件；任一情況為 `true` 時呼叫 `router.refresh()` 一次。

（`src/app/(site)/page.tsx`、`src/app/(site)/plan/page.tsx`、`QuestionCard.tsx`、`ChapterQuizRunner.tsx`、`MockExamSession.tsx` 沿用第一版接線，無需再改。）

---

## 二、時序說明：「在章節測驗做 3 題 → 直接點側欄首頁」為什麼會更新

1. 使用者在 `/chapters/[chapterId]/quiz` 做 3 題，答案暫存在 `ChapterQuizRunner` state（尚未送出）。
2. 點擊側欄「首頁」（`<Link href="/">`）：
   - Next.js 切換路由，原頁面卸載，觸發 `ChapterQuizRunner` 的 `useEffect` cleanup 執行 `flush()`，非同步呼叫 Server Action `submitAnswers(rows, mode)`。
   - **情況 A（送出比首頁掛載慢完成，最常見）**：首頁先掛載 `<AnswersRefreshOnMount />`，首次 `checkAnswersDirty("/")` 時 `answers:dirty-at` 尚未寫入（或仍 `<= seen`），不會多刷。接著 `submitAnswers` 回傳 `{ ok: true }`，呼叫 `markAnswersDirty()` 寫入 `answers:dirty-at = Date.now()` 並派發 `"answers:saved"` 事件；首頁上的 `AnswersRefreshOnMount` 收到事件後再跑一次 `checkAnswersDirty("/")`，看到 `dirty-at > seen`，將 `answers:seen:/` 設成 `dirty-at` 並呼叫 `router.refresh()`，首頁完成數即時更新。
   - **情況 B（送出比首頁掛載快完成）**：`submitAnswers` 先寫好 `answers:dirty-at`，首頁掛載時首次 `checkAnswersDirty("/")` 即看到 `dirty-at > seen`，立即更新 `answers:seen:/` 並呼叫 `router.refresh()`。
3. **`/plan` 先、首頁後（或首頁先、`/plan` 後）**：兩頁各自比對與寫入 `answers:seen:/plan` 與 `answers:seen:/`，且都不清除 `answers:dirty-at`，因此不論先去哪一頁，兩頁都會各自刷新一次。
4. **沒作答時進首頁**：`answers:dirty-at` 不存在（或 `dirty-at <= answers:seen:/`），`checkAnswersDirty("/")` 回傳 `false`，不會呼叫 `router.refresh()`。

---

## 三、驗收逐項結果

以下以 Node 單元斷言驗證 `src/lib/answer-refresh.ts` 邏輯，並執行型別與靜態檢查（註：本環境 Chrome 遠端偵錯 `DevToolsActivePort` 未開啟且沙盒內無法啟動無頭 Chrome，未進行瀏覽器登入互動測試與截圖）：

| 驗收項目 | 結果 | 輸出摘要 |
|---|---|---|
| `answer-refresh.ts` 單元驗證 | 通過 | 驗證：無作答時 `/` 與 `/plan` 皆不 refresh；送出後先 `/plan` 再 `/` 兩頁各 refresh 一次且不重複；掛載後才收到 `answers:saved` 事件也會觸發 refresh（`ALL ASSERTIONS PASSED`） |
| 旗標與事件規範對照 | 通過 | `answers:dirty-at`、`answers:seen:<pathname>`、`answers:saved` 事件皆依規格實作 |

---

## 四、指令檢查

```bash
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
npx next typegen && npx tsc --noEmit
pnpm lint
node scripts/check-ui.mjs
```

- `npx next typegen && npx tsc --noEmit`：通過（0 errors）
- `pnpm lint`：通過（0 errors；僅既有 `scripts/table-merge.mjs` line 34 warning）
- `node scripts/check-ui.mjs`：通過（無任何指標增加）

---

## 五、3,000 人時的讀寫量

- **Supabase 寫入：0 次／人**（不新增資料庫寫入）。
- **Supabase 讀取**：僅在實際送出過作答的使用者回到 `/` 或 `/plan` 時，兩頁各自最多觸發一次 `router.refresh()` 重讀該頁原本的 `getAnswerData()`；未作答時不觸發額外讀取，亦不使用 `revalidatePath`。

---

## 六、跟本文件不同的地方與原因

- 無（僅因無法連線 Chrome 遠端偵錯，改以 Node 單元斷言驗證 `sessionStorage` 時間戳與事件邏輯，未在瀏覽器開啟 console 實測）。

---

## 七、需要 Opus 或使用者決定的事

- 無。
