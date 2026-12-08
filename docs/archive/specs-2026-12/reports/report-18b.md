# 18b 回報：畫面提示照實說（#8、#9、#10）

- **日期**：2026-12-08
- **分支**：`b18b-ui-honest`（自 `b18a-outbox-robust` `1b16130` 開出）
- **Worktree**：`../rnhighpass-quiz-d`（port 3200）

## Codex 條目處理狀態

| 條目 | 狀態 | 說明 |
|---|---|---|
| #8 登入狀態未確認就作答，沒有紀錄 | 已修 | 所有會呼叫 `submitAnswers` 的非受控 `QuestionCard`（搜尋頁、知識頁、疾病頁、章節瀏覽、考卷瀏覽等），在未由伺服器傳入 `userId` 且 `ViewerProvider` 仍在等 `/api/me` 時，選項以 `locked={locked || waitingAuth}` 鎖定為不可點（`aria-disabled="true"`）且不揭曉；不加會閃的載入動畫，僅在確認超過 3 秒才顯示「正在確認登入狀態…」；`/api/me` 完成後立即開放（已登入送出紀錄、未登入照現行訪客行為） |
| #9 模擬考存檔失敗仍說重新整理不會遺失 | 已修 | `mock-exam/session.ts` 的 `saveSession` 改回傳 `boolean` 並新增 `canPersistSessionStorage` 探測；`MockExamSession` 追蹤 `sessionSaveFailed`，考場內存檔失敗時固定顯示「瀏覽器無法儲存進度，重新整理或關閉頁面會遺失作答」，待後續存檔恢復成功立即收起；確認頁「重新整理不會遺失」與未登入成績頁「目前成績暫存在這台裝置」只在最近一次存檔／探測成功時顯示 |
| #10 管理者預覽：畫面分數與個人統計相反 | 已修 | `content-edits.ts` 的 `applyQuestionEdit` 與 `applyMockQuestionEdit` 實際套用待發布修訂時標記 `preview_edit: true`；`MockExamSession`、`ChapterQuizRunner`、`QuestionCard` 偵測到 `previewMode || preview_edit` 時畫面仍依預覽答案批改，但**不呼叫 `submitAnswers`、不進 outbox**，並於交卷頁／題卡顯示「預覽模式：這次作答不計入個人統計」；一般使用者走 `staticSource` 完全不受影響 |

---

## 1. 改了哪些檔

- `src/lib/types.ts`、`src/lib/mock-exam/data.ts`、`src/lib/content/types.ts`：`Question` 與 `MockQuestion` 新增可選欄位 `preview_edit?: boolean`
- `src/lib/content/content-edits.ts`：`applyQuestionEdit` 與 `applyMockQuestionEdit` 在實際套用待發布修訂時標記 `preview_edit: true`（未修改時不加旗標，一般使用者與空 overlay 不受影響）
- `src/lib/answer-outbox.ts`：新增共用常數 `PREVIEW_MODE_NO_RECORD_COPY = "預覽模式：這次作答不計入個人統計"`（保持 client 端不引入 server-only `content-edits.ts`）
- `src/lib/mock-exam/session.ts`：`saveSession` 改回傳 `boolean`（不再靜默吞錯），並新增 `canPersistSessionStorage` 供考前確認頁探測瀏覽器儲存是否可用
- `src/components/quiz/QuestionCard.tsx`：新增 `waitingAuth` 保護（`!controlled && !showAll && revealAnswer === undefined && !isPreviewMode && !userIdProp && viewer.loading`），鎖定選項直到 `/api/me` 確認完成，超過 3 秒顯示「正在確認登入狀態…」；支援 `previewMode`／`question.preview_edit` 跳過 `submitAnswers` 與 outbox 並顯示預覽不入帳提示
- `src/components/quiz/ChapterQuizRunner.tsx`：支援 `previewMode`／`questions.some(q => q.preview_edit)`，交卷與換帳號重載前均不呼叫 `submitAnswers` 或 `enqueueOutbox`，結果頁顯示「預覽模式：這次作答不計入個人統計」
- `src/components/mock-exam/MockExamSession.tsx`、`src/components/mock-exam/ResultView.tsx`：追蹤 `sessionSaveFailed` 並於考場內顯示固定警告「瀏覽器無法儲存進度，重新整理或關閉頁面會遺失作答」（恢復存檔成功即收起）；確認頁與成績頁僅在儲存正常時顯示「重新整理不會遺失／暫存在這台裝置」；支援 `previewMode`／`preview_edit` 不入帳、不寫 outbox、隱藏未登入承接卡並顯示「預覽模式：這次作答不計入個人統計」
- `src/app/(exam)/mock-exam/(authed)/[paper]/[group]/page.tsx`、`src/app/(site)/dev/quiz/page.tsx`：僅於 `NODE_ENV === "development"` 支援 `?preview=1` 預覽參數，方便本機不碰 Supabase 實測與截圖（正式環境無效）
- `scripts/test-mock-exam-guest.ts`：新增 18b 單元測試，驗證 `saveSession` 與 `canPersistSessionStorage` 在正常、無 storage、`QuotaExceededError` 時正確回傳 `true`／`false`
- 截圖（`docs/specs/reports/screens-18/`）：`18b-mock-save-failed-1440.png`、`18b-preview-mode-result-1440.png`

---

## 2. 驗收逐項結果

### 2.1 單元測試

- `node --experimental-strip-types scripts/test-mock-exam-guest.ts`：**14 / 14 通過**（含 18b 新增 1 項）
- `node --experimental-strip-types scripts/test-answer-outbox.ts`：**27 / 27 通過**

### 2.2 本機 dev server 實測與截圖（port 3200，1440 寬，0 console exceptions）

1. **#8 搜尋頁題卡等待 `/api/me`**：攔截 `/api/me` 延遲 3.2 秒，於 `/search?q=胰島素&scope=questions` 展開第 1 題題卡，實測：
   - `/api/me` 未回應前：4 個選項皆為 `aria-disabled="true"`，點擊第 1 選項後 `checkedCount === 0`（不揭曉、不鎖定答案）。
   - 等待超過 3 秒後：畫面顯示「正在確認登入狀態…」。
   - 放行 `/api/me` 後：`disabledCount === 0`、提示文字消失，再點選項正常作答（`checkedAfterAuth === 1`）。
2. **#9 模擬考存檔失敗提示與恢復**：於 `/mock-exam/115-3/BM` 進入考場後，攔截 `Storage.prototype.setItem` 拋出 `QuotaExceededError` 並作答，考場頂端立刻出現「瀏覽器無法儲存進度，重新整理或關閉頁面會遺失作答」固定提示；還原 `setItem` 後再點選選項，提示立刻收起。
   - 截圖：[18b-mock-save-failed-1440.png](screens-18/18b-mock-save-failed-1440.png)
3. **#10 管理者預覽模式不入帳**：於 `/mock-exam/115-3/BM?preview=1` 進入考場作答並提前交卷，成績頁依預覽題目批改並顯示「預覽模式：這次作答不計入個人統計」，不顯示登入儲存卡，且 `localStorage` 內無任何 `outbox` 鍵。
   - 截圖：[18b-preview-mode-result-1440.png](screens-18/18b-preview-mode-result-1440.png)

---

## 3. 靜態檢查

- `pnpm lint`：**0 錯誤**（僅既有的 `scripts/table-merge.mjs` warning 1 則）
- `npx tsc --noEmit`：**0 錯誤**
- `node scripts/check-ui.mjs`：**通過**（無新增違規）
- `node scripts/supabase-usage-audit.mjs --strict`：**通過**（內容表 0 處，全站共 60 處，**0 新增查詢**）

---

## 4. 3,000 人時的讀寫量

- **0 新增資料庫讀寫**：
  - #8 僅複用既有 `ViewerProvider` 的 `/api/me` 狀態，不增加任何請求。
  - #9 僅讀取 `localStorage.setItem` 成功與否。
  - #10 僅在管理者開啟 dev mode 且實際套用待發布 `content_edits` 時跳過 `submitAnswers`，反而減少無效寫入；一般學生完全不受影響。

---

## 5. 跟規格不同的地方與原因

- 無偏離；另在 `NODE_ENV === "development"` 下允許 `/mock-exam/[paper]/[group]?preview=1` 與 `/dev/quiz?preview=1` 模擬預覽旗標，讓本機驗收與截圖不需寫入正式 Supabase 的 `content_edits` 表（正式環境 `NODE_ENV === "production"` 下此參數無效，僅由 `content_edits` 實際疊加觸發）。

---

## 6. 需要 Opus 或使用者決定的事

- 無阻斷項目。
