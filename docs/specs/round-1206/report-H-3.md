# H-3 回報：作答後首頁完成數即時更新

- 分支：`h-small`（worktree：`../rnhighpass-quiz-h`，基於 H-2）

---

## 一、改了哪些檔

- `src/lib/answer-refresh.ts`（新增）：提供 `markAnswersDirty()` 與 `consumeAnswersDirty()`，以 `sessionStorage` 鍵 `answers:dirty` 記錄「剛送出過新答案」。
- `src/components/plan/AnswersRefreshOnMount.tsx`（新增）：掛在首頁與 `/plan` 的小 client 元件；載入時檢查並清掉 `answers:dirty` 旗標，若有旗標才呼叫 `router.refresh()` 一次。
- `src/app/(site)/page.tsx`：掛載 `<AnswersRefreshOnMount />`。
- `src/app/(site)/plan/page.tsx`：登入態 `<PlanHubView />` 外層掛載 `<AnswersRefreshOnMount />`。
- `src/components/quiz/QuestionCard.tsx`：`submitAnswer(...)` 回傳 `result.ok` 時呼叫 `markAnswersDirty()`。
- `src/components/quiz/ChapterQuizRunner.tsx`：`flush()` 呼叫 `submitAnswers(...)` 回傳 `result.ok` 時呼叫 `markAnswersDirty()`。
- `src/components/mock-exam/MockExamSession.tsx`：模擬考交卷呼叫 `submitAnswers(...)` 回傳 `result.ok` 時呼叫 `markAnswersDirty()`。

---

## 二、驗收逐項結果

以下於本機 `http://localhost:3400` 驗證編譯與靜態檢查（註：本環境 Chrome 遠端偵錯 `DevToolsActivePort` 未開啟且沙盒內無法啟動無頭 Chrome，無法進行登入後的瀏覽器互動測試）：

| 驗收項目 | 結果 | 輸出摘要 |
|---|---|---|
| `/` 與 `/plan` 正常編譯回應 | 通過 | `HOME:200`、`PLAN:200` |
| 送出作答成功設旗標 | 程式碼已實作 | `QuestionCard`、`ChapterQuizRunner`、`MockExamSession` 皆在 `result.ok` 時寫入 `sessionStorage.setItem("answers:dirty", "1")` |
| 回首頁與 `/plan` 僅在有旗標時 refresh 一次 | 程式碼已實作 | `AnswersRefreshOnMount` 在 `consumeAnswersDirty()` 回傳 `true` 時立即移除旗標並呼叫 `router.refresh()`；沒作答時不重整 |

---

## 三、指令檢查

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

## 四、3,000 人時的讀寫量

- **Supabase 寫入：0 次／人**（不新增資料庫寫入）。
- **Supabase 讀取**：僅在**實際送出過作答**的使用者回到 `/` 或 `/plan` 時多觸發一次 `router.refresh()`（重讀該頁原本的 `getAnswerData()`）；未作答者瀏覽首頁或 `/plan` 完全不觸發額外讀取，也不使用 `revalidatePath` 避免每次交卷都重算全站快取。

---

## 五、跟本文件不同的地方與原因

- 無（僅因無法連線 Chrome 遠端偵錯，未能實測登入後做 3 題點側欄回首頁的畫面）。

---

## 六、需要 Opus 或使用者決定的事

- 無。
