# D-1 回報：全域題目範圍（M5）

> 日期：2026-12-04｜分支：`d-exam-mode`｜工作目錄：`../rnhighpass-quiz-d`

## 1. 改了哪些檔

- `src/lib/sitting-filter.ts`：新增 `isValidSittingKey`、`sittingKeyFromId`、`matchesSittingKey`、`matchesSittingId`，支援直接由題目 ID 抽出梯次鍵並比對範圍
- `src/lib/global-scope.ts`：新增全域題目範圍共用邏輯（cookie 名稱 `qscope`、序列／解析、最近 N 年固定起訖梯次換算、優先順序「網址 `from`/`to` ＞ 全域範圍 ＞ 全部」解析與顯示文字）
- `src/lib/global-scope-server.ts`：新增 server 端 `getGlobalScope()`，透過 `cookies()` 讀取 `qscope` cookie（無設定或損毀時退回全部）
- `src/lib/preferences.ts`：在 `Preferences`（`prefs:v1`）新增 `scope` 欄位，設定時同步寫入／清除 `qscope` cookie
- `src/lib/question-sets.ts`：新增 `scopeCountText`（「範圍內 X 題／歷年 Y 題」）與 `scopeChapterCountText`（章節頁主章＋跨章收錄雙數字格式）
- `src/components/reading/SittingScopePicker.tsx`：新增可共用之範圍選擇器元件（全部／最近 3 年／5 年／10 年／自訂＋沿用 L7 `SittingRangeSelect`），供設定頁與 D-2 國考目標表單共用
- `src/components/settings/GlobalScopeSetting.tsx`：新增「我的 › 設定」全域題目範圍設定卡（寫入 `prefs:v1`＋同步 cookie＋`router.refresh()`）
- `src/app/(site)/me/page.tsx`：在「我的」頁面加入「設定」區塊與 `#scope` 錨點，掛載 `GlobalScopeSetting`
- `src/components/reading/SittingFilterBar.tsx`：支援顯示實際生效範圍、新增「改範圍」「看全部」「套用我的範圍」動作，並改用 UI system token（移除舊 `text-sm` 與 `bg-(--surface-inset)`）
- `src/app/(site)/chapters/[chapterId]/page.tsx`：套用「網址 ＞ 全域範圍 ＞ 全部」，篩選題目瀏覽並顯示範圍內／歷年兩個數字；考點地圖維持歷年不套用
- `src/app/(site)/diseases/[tag]/page.tsx`：套用「網址 ＞ 全域範圍 ＞ 全部」，顯示「範圍內 X 題／歷年 Y 題」與「改範圍」「看全部」
- `src/app/(site)/quiz/page.tsx`：解析網址 `from`/`to` 傳入 `PracticeSetup`
- `src/app/(site)/dev/practice/page.tsx`：開發預覽頁同步傳入 `initialFilter`，方便免登入驗證與截圖
- `src/components/quiz/PracticeSetup.tsx`：梯次範圍預設改依「網址 `from`/`to` ＞ 全域範圍 ＞ 全部」，保留網址 `from`/`to`，展開考試範圍與右側摘要皆顯示「範圍內 X 題／歷年 Y 題」與「改範圍」「看全部」
- `src/components/learn/ArticleShell.tsx`：在 `ArticleContext` 維護知識頁考題區的生效範圍（以 `<Suspense>` 同步網址 `from`/`to`，再退回 `prefs.scope`，不破壞 `force-static`）與「看全部／套用我的範圍」切換
- `src/components/learn/ExamPresenceHeader.tsx`：新增知識頁頁首考題區的 client 標題與範圍列（以梯次計數表即時計算範圍內題數，顯示「範圍內 X 題／歷年 Y 題」「改範圍」「看全部」）
- `src/components/learn/ExamPresence.tsx`：從 `stats.ids` 預先彙整 `sittingCounts` 傳給 `ExamPresenceHeader`，並改用 `bg-inset` 與 `LinkButton`
- `src/components/learn/ScopedQuestionBlock.tsx`：新增知識頁段落「本段練習」與頁尾「綜合考題」的範圍篩選包裝元件（依題目 ID 直接篩選，顯示範圍內／歷年與「改範圍」「看全部」）
- `src/components/learn/ArticleRenderer.tsx`：段落與頁尾考題改用 `ScopedQuestionBlock`，並傳遞 `questionIds` 給 `CollapsibleSection`
- `src/components/learn/CollapsibleSection.tsx`：套用範圍時段落標題旁的題數膠囊同步顯示 `X／Y 題 ↓`
- `src/components/search/SearchApp.tsx`：搜尋維持不自動套用全域範圍；在「更多篩選」梯次下拉旁新增「用我的範圍」按鈕

## 2. 驗收逐項結果

以 `pnpm dev -p 3200` 啟動本機開發伺服器，使用 1440×900 電腦版 headless Chrome（CDP）實測所有驗收條件，全程 Console／Runtime 錯誤數為 **0**。

| 驗收項 | 結果 | 實測摘要 |
|---|---|---|
| 1a. 設定卡設 111-1 至 115-3 | 通過 | `/me` 點「自訂」出現 2 個原生梯次下拉選單；點「最近 5 年」顯示 `目前範圍：111-1 至 115-3（共 14 梯次）`，`localStorage["prefs:v1"]` 存固定 `{"from":"111-1","to":"115-3"}`，同步寫入 cookie `qscope=111-1..115-3` |
| 1b. 章節頁套用與「看全部」 | 通過 | `/chapters/359?view=quiz` 顯示 `111-1` 至 `115-3`、`範圍內 15 題／歷年 48 題（主章）・跨章收錄 51／104 題`、「改範圍」「看全部」；按「看全部」後顯示 `主章 48 題・跨章收錄 104 題`（`105-1` 至 `115-3`）；切 `?view=map` 考點地圖仍為歷年（無範圍提示） |
| 1c. 疾病索引套用與「看全部」 | 通過 | `/diseases/便秘` 顯示 `111-1` 至 `115-3`、`範圍內 17 題／歷年 55 題`、「改範圍」「看全部」；按「看全部」後回到 `標籤 55 題` |
| 1d. 出題設定套用與「看全部」 | 通過 | `/dev/practice` 考試範圍預設展開，顯示 `111-1` 至 `115-3`、`範圍內 289 題／歷年 704 題`、「改範圍」「看全部」，右側摘要亦顯示 `符合 289 題`／`範圍內 289 題／歷年 704 題`；按「看全部」後回到 `符合 704 題` |
| 1e. 知識頁考題區套用與「看全部」 | 通過 | `/learn/diabetes` 頁首考題區顯示 `相關考題 59 題`、`範圍內 59 題／歷年 144 題`、「改範圍」「看全部」，段落「本段練習」同步顯示 `本段練習・範圍內 5 題／歷年 6 題` 等；按「看全部」後頁首回到 `相關考題 144 題`、段落回到 `本段練習・6 題` |
| 1f. 搜尋頁不自動套用＋「用我的範圍」 | 通過 | `/search` 展開「更多篩選」時梯次從／到均為空（不限），旁有「用我的範圍」按鈕；點擊後填入 `111-1` 與 `115-3` |
| 2. 網址帶 `from`、`to` 以網址為準 | 通過 | 在全域範圍 `111-1..115-3` 生效時，分別開啟 `?from=113-1&to=114-3`：章節頁為 `範圍內 5 題／歷年 48 題（主章）・跨章收錄 18／104 題`、疾病頁為 `範圍內 5 題／歷年 55 題`、出題設定為 `範圍內 120 題／歷年 704 題`、知識頁為 `範圍內 21 題／歷年 144 題` |
| 3. 清掉 localStorage 與 cookie 回到全部 | 通過 | 清除 `localStorage` 與 `qscope` cookie 後重訪 `/me`（`全部歷年（105-1 至 115-3，共 27 梯次）`）、`/chapters/359?view=quiz`（`主章 48 題・跨章收錄 104 題`）、`/dev/practice`（`符合 704 題`）、`/learn/diabetes`（`相關考題 144 題`），全數正常且無錯誤 |

### 截圖（1440×900 電腦版，放於同資料夾）

- 設定卡：`d1-settings.png`
- 章節頁：`d1-chapter.png`
- 出題設定：`d1-practice.png`
- 知識頁考題區：`d1-knowledge.png`

## 3. 靜態檢查結果

- `npx next typegen && npx tsc --noEmit`：通過（0 錯誤）
- `node scripts/check-ui.mjs`：通過（無新增違規；`defaultText` 99→97、`pill` 4→3）
  ```
  UI system 護欄(目前／基準)
       21 / 21    .tsx 內的色碼
        7 / 7     任意字級 text-[…]
       97 / 99    Tailwind 預設字級(text-xs／sm／lg／xl…) ↓ 減少
        6 / 6     預設或任意圓角(rounded、rounded-md、rounded-[…]…)
        1 / 1     shadow-*(不含 shadow-pop、shadow-none)
       27 / 27    Tailwind 預設色盤(含 white、black)
        3 / 4     引用 src/lib/ui.ts 的按鈕字串 ↓ 減少
        0 / 0     <div onClick>、<span onClick>
  ```
- `pnpm lint`：新增與修改的檔案皆 **0 錯誤、0 警告**（僅剩既有 `src/components/viewer/ViewerProvider.tsx` 1 error 與 `scripts/table-merge.mjs` 1 warning）

## 4. 跟交辦規格或 study-modes 不同的地方與原因

1. **章節頁篩選後的題數格式**：`docs/specs/question-sources.md` 第〇節原記錄章節頁篩梯次後不附歷年數字（`範圍內：主章 8 題・跨章收錄 23 題`）；但 D-1 交辦規格與 `study-modes.md` 第五節明確要求「每個套用處都顯示『範圍內 X 題／歷年 Y 題』」，避免開啟全域範圍後誤以為題目消失。因此新增 `scopeChapterCountText` 顯示為 `範圍內 X 題／歷年 Y 題（主章）・跨章收錄 A／B 題`（無跨章時為 `範圍內 X 題／歷年 Y 題`），兼顧雙數字與主章／跨章不混加的口徑。
2. **疾病索引篩選後的題數格式**：為與四個套用處統一格式，篩選時改用 `scopeCountText` 顯示 `範圍內 X 題／歷年 Y 題`（未篩選維持 `標籤 Y 題`）；既有 `rangeCountText`／`rangeChapterCountText` 保留於 `src/lib/question-sets.ts`。
3. **「看全部」在 server 頁的實作**：當全域範圍生效時，於章節頁與疾病索引點「看全部」會將網址寫成該頁完整區間（例 `?from=105-1&to=115-3`），讓網址參數依優先順序覆蓋全域預設，而不清除使用者在 `/me` 設好的全域範圍；並於同列提供「套用我的範圍」一鍵切回。
4. **知識頁靜態化相容**：`/learn/[slug]` 宣告 `force-static`，不可在 server 端讀 cookie，因此由 `ArticleShell` 在瀏覽器端讀取網址 `from`/`to`（包在 `<Suspense>` 內）與 `prefs.scope`；`ExamPresence` 於建置／server 端彙整輕量 `sittingCounts` 傳入 client，不額外查資料庫也不把整包題目 ID 塞進靜態 HTML。
5. **未更新 `scripts/ui-baseline.json`**：雖然本次減少 2 處 `defaultText` 與 1 處 `pill`，但先不執行 `--update`，避免與主線或 S1 線產生基準檔衝突。

## 5. 需要 Opus 或使用者決定的事

1. **作答入口頁是否跟隨全域範圍**：依規範本次不改作答頁與作答流程。目前刷題頁 `/quiz` 進入 `/quiz/[subjectId]/run` 時本來就會帶 `from`/`to`，已自然套用範圍；但章節頁「開始測驗」（`/chapters/[chapterId]/quiz`）與知識頁「練本篇相關考題」（`/learn/[slug]/quiz`）尚未支援 `from`/`to` 篩選。請決定是否要在後續讓這兩個測驗入口也套用目前生效的梯次範圍。
2. **章節頁兩段題數文案**：目前有跨章收錄時顯示 `範圍內 15 題／歷年 48 題（主章）・跨章收錄 51／104 題`，請確認此寫法是否定案，或希望微調。
3. **知識頁「出現在」各章節膠囊題數**：頁首 `ExamPresence` 下方「出現在」清單目前維持顯示各章節對照的歷年題數（與考點出題分佈一致）；若希望隨範圍連動，需於建置腳本在 `article-questions.json` 補存各段落的梯次分佈。
