# 21c 回報：章節頁、疾病頁、歷年考題、結果頁、作答設定

- 分支：`b21c-pages`（從 main 9a9ac52 開）｜做的人：Sonnet｜2026-12-08
- 截圖在 `docs/specs/reports/screens-21/`（電腦版淺色 1440 寬，檔名 `c-*`）

## 一、改了哪些檔

| 檔案 | 為什麼 |
|---|---|
| `src/app/(site)/chapters/[chapterId]/page.tsx` | 標題下改「科目・生理解剖」：全名取自 `SUBJECT_DISPLAY_NAMES[subject.id]`（沒有再退回 `subject.name`），容器寬 ≥ `@4xl`（56rem）寫全名，不夠才用縮寫「生解」 |
| `src/components/reading/ChapterTrendBar.tsx` | 10 根小長條每根上方標數字；滑過顯示「114 年　3 題」；長條區加高、加寬（w-44→w-52）放數字 |
| `src/components/reading/SectionLinks.tsx` | 「讀這幾段　4」→「讀這 4 段」 |
| `src/components/tables/TableModalLink.tsx` | 「本章相關比較表」的卡片加 `border border-line`（卡片 variant 只有章節頁用） |
| `src/components/shell/ScrollTopButton.tsx` | 回到頂端：拿掉「往下捲就收起」，捲過一個畫面高度（`innerHeight`）就一直顯示 |
| `src/components/reading/DiseaseSidebar.tsx` | 刪「科目瀏覽」連結，連帶刪掉只給它用的 `useReadingStore`／`backHref` |
| `src/app/(site)/diseases/[tag]/page.tsx` | 右上「前往刷題」（科目深色鈕，帶目前範圍 from/to）；「另有 N 篇相關知識頁」改成列名稱可點，超過 3 篇顯示前 3 篇＋「等 N 篇」（連到知識庫搜尋） |
| `src/app/(site)/diseases/[tag]/quiz/page.tsx`（新） | 疾病刷題：照知識頁的 `/learn/[slug]/quiz` 寫，沿用 `ChapterQuizRunner`、全域範圍篩選、題目打亂，需要登入 |
| `src/components/plan/PaperGrid.tsx` | 圖例改色塊（空白／淺色＝部分完成／深色＝已完成／虛線框＝範圍外），圖例容器掛 `data-group="BM"` 用基礎醫學色當示範 |
| `src/components/quiz/ChapterQuizRunner.tsx` | 結果頁加「← 返回」；答案顯示可切換（確認框）；`recordedChoice` 改成逐題判斷（見下） |
| `src/components/quiz/WrongQuestionList.tsx`（新） | 結果頁的答案方格＋答錯題收合清單、全部展開／收合、回到答案表、浮動「答案表」鈕 |

## 二、驗收逐項

### 章節頁
1. 科目小字：`c-chapter-map-light-1440.png`（「科目・生理解剖」）。窄版（目錄展開）時縮寫是依 `@4xl` 容器查詢，沒另外截
2. 長條數字與提示：`c-chapter-map-light-1440.png`；提示用原生 `title`
3. 「讀這 4 段」：同圖
4. 比較表分界：`c-chapter-tables-light-1440.png`（每張卡有邊框）
5. 回到頂端：用腳本量，捲 300px 時 `aria-hidden=true`，捲到 1400px（頁高 2322、還沒到底）時 `false`；`c-scrolltop-light-1440.png`

### 疾病頁
1. 「科目瀏覽」已刪、「前往刷題」在右上、相關知識頁直接列名：`c-disease-light-1440.png`
2. `/diseases/便秘/quiz` 本機沒登入，回應走登入轉址（跟章節測驗同樣機制），**登入後的作答畫面沒有截圖**，用程式碼確認：題目 `getQuestionsByDiseaseTag` → 範圍篩選 → `shuffled` → `ChapterQuizRunner`；`ReadingFrame` 對路徑結尾 `/quiz` 本來就不畫側欄，所以是全版作答介面

### 歷年考題 `/exams`
- 圖例只在顯示個人進度時才出現（沒登入顯示「登入後會在格內顯示各卷完成比例」，原本就是這樣）。用 `/exams?demo-exams=active` 加 localStorage `overallProgress=show` 截圖：`c-exams-demo-light-1440.png`
- 範圍外梯次的虛線框圖例沿用原本的條件（有範圍外梯次才出現），這張圖沒有套範圍所以看不到

### 測驗結束頁（`/dev/quiz?chapter=325` 作答到交卷）
- `c-result-light-1440.png`：「← 返回」、答案方格、「答錯的題目（28 題）」每題一行（題號、題幹前 30 字、你的答案 → 正解）、「全部展開／全部收合」
- `c-result-expanded-light-1440.png`：全部展開後，每題右上「回到答案表 ↑」，捲離方格後右下浮「答案表」（疊在回到頂端上方，不重疊）
- `c-result-jump-light-1440.png`：點方格上錯題的格子，自動展開該題並捲過去
- 方格點到答對或未答的題：沒有詳解卡可跳，維持原本不動作

### 作答設定
- `c-feedback-confirm-light-1440.png`：作答 3 題後在設定側欄按「立即顯示」→ 確認框「切換後，已作答的 3 題會馬上顯示對錯，這一輪不能再改回「交卷後顯示」的計分方式。確定切換？」，取消在左、確定切換在右
- `c-feedback-after-light-1440.png`：確定後兩顆都 disabled，說明改成「這一輪已改成立即顯示，不能再改回交卷後顯示」
- 立即 → 交卷後的另一方向文案照規格；沒有開始作答前（還沒答任何題）切換不跳確認、照舊直接改偏好

## 三、切換「答案顯示」的做法（需要 Opus 看一下）

- 狀態只放在這一輪的前端（`lockedFeedback`、`seenIds`），**不寫偏好、不碰資料庫**；開始作答前切換仍是原本的行為（改 `prefs:v1`）
- 「立即 → 交卷後」：切換當下已作答的題目放進 `seenIds`，這些題「維持已揭曉、以第一次作答為準」（對應規格「已看過答案的題目不受影響」），之後的題目才是交卷後顯示。為了做到這點，`recordedChoice` 從 `(a)` 改成 `(a, questionId)` 逐題判斷，連帶改了 4 個呼叫處
- 「交卷後 → 立即」：已作答的題目的「第一次」對齊目前答案（避免交卷前改過答案的題目紀錄突然跳回舊答案），之後不能再改回
- 模擬考（`/mock-exam`）是獨立元件、答案顯示本來就固定交卷後，沒有這個切換，所以沒有「維持鎖住」要處理

## 四、指令驗收

- `pnpm lint`：0 error，1 warning（`scripts/table-merge.mjs` 舊的）
- `npx tsc --noEmit`：過（先跑過 `next typegen`）
- `node scripts/check-ui.mjs`：過；Tailwind 預設字級 88 / 基準 90（減少 2），**沒有更新 `ui-baseline.json`**，避免和 Neon 線改同一個檔案衝突，合併後再 `--update`
- `node scripts/supabase-usage-audit.mjs --strict`：通過
- `scripts/test-*.ts` 14 支、`scripts/lib/*.test.mjs` 5 支：全過
- 瀏覽器 console 錯誤、exceptions：0

## 五、3,000 人用量

- 章節頁、疾病頁、/exams、結果頁都是前端或靜態資料，沒有新增 Supabase 查詢
- 疾病刷題的作答寫入走現有 `submitAnswers` 與 outbox，量和章節測驗相同，沒有新的表或 RPC

## 六、跟規格不同的地方

1. 長條提示寫「114 年　3 題」而不是「115-1　3 題」：`ChapterTrend.yearly` 只有逐年資料，沒有逐梯次，要逐梯次得改靜態匯出，這包不動資料
2. 回到頂端直接拿掉「往下捲收起」：它原本是為了不擋字，這次依使用者要求改成捲過一個畫面就一直在；`TocDrawer` 仍用同一個 hook，沒動
3. `PaperGrid` 是 `/plan`（考試目標頁）與 `/exams` 共用的元件，圖例改色塊兩邊都會變；`/plan` 是 Neon 21a 的頁面，但圖例是 21c 規格明列的，所以照做
4. `DiseaseSidebar.tsx` 我只刪了「科目瀏覽」連結；21b 第 3 點（疾病索引側欄改漏斗＋「篩選疾病」）是 Neon 改同一個檔案，合併時可能要手動處理
5. 「前往刷題」的疾病頁沒有 `data-group`，所以「科目深色」是品牌藍深色；規格沒指定顏色

## 七、沒做到的事

- **手機 390 寬橫向捲動檢查沒做**：截圖工具兩次被自動權限檢查擋下（我沒有繞過），電腦版都正常。請合併前手動滑過章節頁、疾病頁、/exams、結果頁
- 改前截圖沒有留：這條線不是改既有畫面的小調整，改前狀態看 main 即可

## 八、需要 Opus 或使用者決定

- 無必須決定的事。第三節的切換細節若想改（例如「交卷後 → 立即」要不要保留第一次作答），告訴我即可
