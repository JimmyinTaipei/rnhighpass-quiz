# H-1b 回報：考卷掃描附圖在其他頁也要顯示

- 分支：`h-small`（worktree：`../rnhighpass-quiz-h`，基於 H-1）

---

## 一、改了哪些檔

- `src/lib/types.ts`：`Question` 介面新增可選欄位 `images?: string[]`，供靜態內容載入的題目附帶題幹掃描圖檔名。
- `src/lib/content/types.ts`：`StaticQuestionEntry` 改為繼承 `Omit<Question, "images">`，保留原本的 `images: QuestionImage[]`。
- `src/lib/content/static-source.ts`：抽出 `stemImagesOf()` 共用函式，在 `toQuestion()` 中為有題幹掃描圖（`source_kind === "scanned_exam" && option_letter === null`）的題目帶入 `images`，並讓 `getExamPaperQuestions` 與 `getMockExamPaper` 共用同一份邏輯。
- `src/components/quiz/QuestionCard.tsx`：渲染題幹附圖時改讀 `images ?? question.images`，使章節題目檢視、章節測驗、刷題、錯題本、知識頁小測驗、疾病頁等所有傳入 `Question` 的入口不需逐頁另傳 `images` 即可顯示。
- `src/components/search/SearchApp.tsx`：搜尋結果資料包（`public/search-data/*.json`）不含 `images` 欄，在 `rowToQuestion()` 補上全庫 10 題題幹掃描圖的 `SCANNED_STEM_IMAGES` 對照。

---

## 二、入口清查結果（`grep -rn "<QuestionCard" src/`）

| 入口 | 檔案 | 狀態 |
|---|---|---|
| 歷年考題 | `src/app/(site)/exams/[paper]/[group]/page.tsx` | 既有已傳 `images` |
| 章節頁題目檢視 | `src/components/reading/TopicSection.tsx` | 經 `staticSource` → `question.images` 顯示 |
| 章節測驗／刷題／單卷測驗／錯題複習 | `src/components/quiz/ChapterQuizRunner.tsx` | 經 `staticSource` → `question.images` 顯示 |
| 錯題本 | `src/components/notebook/NotebookList.tsx` | 經 `staticSource` → `question.images` 顯示 |
| 知識頁小測驗 | `src/components/learn/QuestionList.tsx` | 經 `staticSource` → `question.images` 顯示 |
| 疾病頁 | `src/app/(site)/diseases/[tag]/page.tsx` | 經 `staticSource` → `question.images` 顯示 |
| 搜尋結果 | `src/components/search/SearchApp.tsx` | 由 `SCANNED_STEM_IMAGES` 補入 `question.images` 顯示 |
| 模擬考場（`(exam)`） | `src/components/mock-exam/QuestionView.tsx` | 確認既有已渲染 `question.images.map(...)` |

---

## 三、驗收逐項結果

以下於本機 `http://localhost:3400` 驗證（註：本環境 Chrome 遠端偵錯 `DevToolsActivePort` 未開啟且沙盒內無法啟動無頭 Chrome，因此未附瀏覽器截圖）：

| 驗收項目 | 結果 | 輸出摘要 |
|---|---|---|
| 章節頁題目檢視（`/chapters/435?view=quiz`） | 通過 | HTML 含 `/exam-images/115-1_OP_013.png` |
| 歷年考題（`/exams/115-1/OP`） | 通過 | HTML 含 `/exam-images/115-1_OP_013.png` |
| 知識頁（`/learn/postpartum-adaptation`） | 通過 | HTML 含 `/exam-images/115-1_OP_013.png` |
| 檔案存在確認 | 通過 | `public/exam-images/115-1_OP_013.png`、`public/exam-images/112-2_PC_063.png` 皆存在 |

---

## 四、指令檢查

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

## 五、3,000 人時的讀寫量

- **Supabase 讀寫：0 次／人**（題幹掃描圖檔名全部來自既有靜態內容 JSON 與 `public/exam-images/` 靜態圖檔，不新增資料庫查詢）。

---

## 六、跟本文件不同的地方與原因

- 規格提示查 `<QuestionCard` 各處補傳 `images`；實作改由 `staticSource.toQuestion()` 直接在 `Question.images` 帶出、`QuestionCard` 讀 `images ?? question.images`，避免每個呼叫端重複寫過濾邏輯。僅 `SearchApp` 因 `search-data/*.json` 不含 `images` 欄而在 `rowToQuestion` 補對照表。

---

## 七、需要 Opus 或使用者決定的事

- 無（若日後 `public/search-data/` 重建時把 `images` 編進 `QuestionRow`，可移除 `SearchApp.tsx` 的 `SCANNED_STEM_IMAGES` 對照表）。
