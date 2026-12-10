# 報告：Sonnet 批次 A（sA-1、sA-2）

- 製作：Sonnet high｜日期：2026-12-10／11｜分支：`bsA-fixes`（從 main 開），worktree `../rnhighpass-quiz-h`，port 3400
- commit：`d1cbc3da` sA-1、`a9835a28` sA-2；本報告與截圖另一個 commit
- 沒有碰 Supabase、沒有合併、沒有部署。**沒有跑 `next build`**（硬碟開工時只剩 2.9 GB，中途回到 6–7 GB 仍照規格不 build）
- 截圖：`docs/specs/reports/screens-sA/`（電腦 1440、iPad 1024 一張、手機 390）

## 一、改了哪些檔

### sA-1（33a 七項）

- `src/components/reading/ReadingSidebar.tsx`：「放大鏡＋章名選單」那一列移到 `<nav>` 外面（電腦版在返回鍵下、nav 上；手機放在抽屜的固定列），nav 只放目錄並加 `overscroll-contain`
- `src/components/reading/ChapterPicker.tsx`：選單高度改 `max-h-[min(60vh,calc(100dvh-var(--desk-bar)-8rem))]`，加 `overscroll-contain`
- `src/components/ui/overlays.tsx`：`Sheet` 新增 `subheader` 欄位（固定在標題列下方、不跟內容捲動）
- `src/components/shell/TocDrawer.tsx`：新增 `header` prop，傳給 `Sheet` 的 `subheader`（知識頁共用這個元件，沒傳就跟以前一樣）
- `src/app/(site)/chapters/[chapterId]/page.tsx`：「本章相關比較表」`<details>` 加 `open`
- `src/components/quiz/QuestionCard.tsx`：表格改成【表格】一段（在【延伸提醒】後、相關知識頁前，舊題 fallback 也接在全文後）；標題「相關知識點」→「相關知識頁」；三種膠囊共用 `LINK_PILL`
- `src/lib/ui.ts`：新增 `LINK_PILL`（`rounded-full`、`min-h-8`、`px-3 py-1`、`text-meta font-medium`、`gap-1.5`、觸控延伸 `after:-inset-y-1.5`、焦點框）。放在 `ui.ts` 而不是 QuestionCard 內，因為 `TableModalLink` 也要用，從 QuestionCard 匯入會循環引用
- `src/components/tables/TableModalLink.tsx`：inline 外觀改用 `LINK_PILL`（去掉多餘的 `mt-2`）；底部「看完整頁面」那列加 `flex justify-end`
- `src/components/tables/ComparisonTableView.tsx`：拿掉 `border-r … last:border-r-0`，只留橫線；儲存格 `px-3`→`px-4`；第一欄 `font-medium text-ink-strong`（其餘欄改 `text-ink`，不然第一欄跟別欄沒有差別）；第一欄表頭加 `whitespace-nowrap`（5 欄表的「型別」不會被擠成直排）
- `src/components/reading/TopicSection.tsx`、`src/lib/knowledge/exam.ts`：註解裡的「相關知識點」跟著改成「相關知識頁」

### sA-2（作答頁與模擬考四項）

- `src/lib/mock-exam/labels.ts`：移除寫死的 `DEFAULT_SITTING = "115-2"`，新增 `latestPaper()`（從題目資料挑最新的正式梯次，不含補考；數字排序）
- `src/app/(exam)/mock-exam/(browse)/select/page.tsx`：沒指定梯次時用 `latestPaper(sittings)`
- `src/components/quiz/ChapterQuizRunner.tsx`：換題捲動（`scrollToQuestion`）；頂列改實底並包進進度條；順手把 `shadow-sm` 換成 `shadow-pop`（見第三節）
- `src/lib/mock-exam/leave-guard.ts`（新）：成績頁登記「離開前要問」的小型 module store
- `src/components/mock-exam/HomeLink.tsx`（新）：外框「回首頁」連結＋全站 `Dialog`
- `src/app/(exam)/mock-exam/layout.tsx`：兩個「回首頁／多保命首頁」連結改用 `HomeLink`
- `src/components/mock-exam/MockExamSession.tsx`：成績頁登記 leave guard
- `src/components/mock-exam/ResultView.tsx`：答對、答錯等數字放大；手機改兩欄

## 二、驗收逐項

### sA-1

| # | 驗收 | 結果 | 截圖 |
|---|---|---|---|
| 1 | 1440、1024 打開章節選單只有選單自己一條捲軸 | ✅ 量測：選單 scrollHeight 803／clientHeight 540，兩者 `overscroll-behavior: contain`，頁面 scrollY 不動。目錄（nav）本來就長，它自己的捲軸在選單下方露出一小段，是目錄的，不是選單撐出來的 | `a1-picker-1440.png`、`a1-picker-1024.png` |
| 1 | **手機**抽屜裡選單；捲到底不帶動外面 | ✅ 選單列固定在抽屜標題下方（`subheader`），選單展開蓋在目錄上，只有選單自己一條捲軸；選單與抽屜捲動區都 `overscroll-contain`，不會再連動 | `a1-drawer-picker-390.png`、`a1-drawer-picker-open-390.png` |
| 2 | 進章節頁不用點就看得到比較表 | ✅ `details.open === true`，19 張卡片直接展開 | `a2-map-tables-1440.png` |
| 3 | 詳解【表格】一段 | ✅ 位置在【延伸提醒】之後、相關知識頁之前；沒有表格的題不出現 | `a3-pills-1440.png` |
| 4 | 「相關知識頁」 | ✅ 標題與註解已改；全站 grep「相關知識點」只剩 `ArticleShell`、`SeeAlso` 兩處註解，講的是「已拿掉的舊右欄」，不是同一個東西，沒改 | 同上 |
| 5 | 三種膠囊同大小 | ✅ 量測四個膠囊高度都是 32px；同一題同時有表格、知識頁、其他章節 | `a3-pills-1440.png` |
| 6 | 看完整頁面在右下 | ✅ | `a5-modal-1440.png` |
| 7 | 表格拿掉直線 | ✅ 比較表彈窗、`/tables/<id>` 完整頁（5 欄）只剩橫線；知識頁 `.kb-table-wrap` 本來就只有橫線 | `a5-modal-1440.png`、`tables-page-light-1440.png`、`a7-kb-table-1440.png` |

### sA-2

| # | 驗收 | 結果 | 截圖 |
|---|---|---|---|
| 1 | 國考模擬預設最新梯次 | ✅ `/mock-exam/select` 不帶參數顯示「115 年第三次・請選擇科目」；從資料算，沒有寫死 | `c1-select-1440.png` |
| 2 | 換題後停在題幹 | ✅ 見下方「換題捲動」說明；手機（390、模擬 standalone 的 44px 頂端安全區）從捲到 727px 的長詳解切到另一題，卡片上緣落在頂列正下方 8px；電腦版同樣，沒有跳動 | `b2-prev-align-390.png`、`b2-prev-align-1440.png`、`b2-next-after-scroll-390.png`、`b2-next-from-top-390.png` |
| 3 | 頂列透出 | ✅ 見下方說明；詳解捲到 500px，頂列（含頂端安全區）全不透明，進度條固定在頂列裡 | `b3-scroll-390.png` |
| 4 | 成績頁字放大、回首頁問保留 | ✅ 見下方說明 | `c4-result-guest-1440.png`、`c4-result-guest-390.png`、`c4-leave-dialog-1440.png`、`c4-leave-dialog-390.png` |

**換題捲動（#2）跟規格描述不同的地方**：規格說 702、867 行的 `window.scrollTo(0, 0)` 是造成「捲回最上面」的原因，實際查到：
- 702 行是「承上題」跳題，867 行是「交卷後看成績」，**一般按「下一題／上一題」（`goTo`）根本沒有任何捲動**，所以捲到詳解深處再換題時，位置會停在原地
- 做法：`goTo` 之後（`index` 變了，`useLayoutEffect`）若題目卡上緣被頂列蓋住，就捲到「卡片上緣＝頂列下緣＋8px」；卡片已經在頂列下方（例如還在頁面最上面、上面還有提示卡）就不動，所以從頁首按下一題不會跳（量測 scrollY 0→0）
- 承上題（702）改成同一個對齊函式（`requestAnimationFrame` 後呼叫）
- **867 行（交卷看成績）沒改**：那一頁沒有題目卡，回到最上面看成績才對。要是想改請告訴我

**頂列透出（#3）原因與做法**：原本工具列是 `sticky top-(--chrome-top)`＋`bg-page`，工具列上方 0～`--chrome-top`（iPhone 狀態列／iPad 霧化帶）那一段沒有底色，詳解捲上去就從那裡透出；進度條也不在 sticky 裡，會被捲走。改成 `sticky top-0 pt-(--chrome-top)`＋`bg-page`，工具列與進度條包在同一個實底容器裡。在一般瀏覽器 `--chrome-top` 是 0，外觀沒變

**成績頁（#4）**：
- 標籤 `text-ui`、答對／答錯／未作答／作答時間的數字 `text-display`（24px，原本都是 14px），顏色改 `*-ink` token；手機改兩欄（四欄會讓「作答時間」「50 分」斷行）
- **交卷時有沒有全部存好？查到的情況**：
  1. 已登入（`canSaveToAccount`）：交卷就送出，成功才標已記錄（`saved`）；失敗或斷線寫進 outbox（`queued`），之後補送。本機的存檔另外保留到「重新考這份」才清
  2. 未登入的歷年考題模擬（`simplified && !userId`）：**只存在這台裝置的 localStorage（`mock-exam:v1:guest:…`）**，成績頁本來就顯示「登入後可把這次作答存進帳號」。這是「還沒存」的情況
  3. 模擬考站（`isMockOnly`，沒有帳號）、管理者預覽：不用問
- 所以只在這兩種情況按「回首頁」才跳 `Dialog`：**① 未登入且有作答；② 已登入但儲存失敗（`failed`）**。「已存好」「排 outbox 等待重送」「模擬考站」「預覽」都不問，直接走
- 「保留」＝什麼都不動，直接去首頁（這台裝置的存檔留著，登入後可承接）；「不保留」＝清掉這台裝置上這次作答的存檔（`clearSession`，承接來的另外清 `clearMatchingGuestSession`、`clearAdoptIntent`）再去首頁。Esc 或點背景＝留在成績頁。「不保留」用 `danger`、「保留」用 `primary` 並預設焦點（ui-system 第十三節）
- 實測（headless Chrome）：注入一份已交卷的訪客存檔 → 點「回首頁」跳出對話框、存檔仍在 → 按「不保留」瞬間 `localStorage` 該 key 被清掉；按「保留」該 key 還在
- 只攔外框的「回首頁」連結；成績頁底下的「選擇其他考卷」「重新考這份」、瀏覽器返回鍵與關分頁不在這次範圍（關分頁本來就不會丟存檔）

## 三、檢查

- `npx next typegen && npx tsc --noEmit`：通過（無輸出）
- `pnpm lint`（`eslint src`）：無錯誤、無新 warning
- `node scripts/check-ui.mjs`：**沒有增加**。注意：開工時 main 上就已經超標（shadow 2／1，出處 `LabeledFigure.tsx` 與 `ChapterQuizRunner.tsx` 的 `shadow-sm`）。我在 sA-2 動到 `ChapterQuizRunner`，順手把「先選一個答案」小提示的 `shadow-sm` 換成 `shadow-pop`，現在 1／1。`LabeledFigure.tsx:163` 那一處是別人的檔，沒動，**基準檔沒有改**
- `node scripts/supabase-usage-audit.mjs --strict`：通過
- **沒有跑 `next build`**

## 四、3,000 人用量

- 全部是前端樣式與捲動，**0 新增 Supabase 查詢**；「回首頁」詢問只讀記憶體裡的狀態與 localStorage
- 章節頁表格彈窗仍是按需抓 `/api/tables/<id>`，沒有改

## 五、跟規格不同的地方

1. 換題捲動：`goTo` 本來就沒有捲動，不是改 `scrollTo(0,0)` 而是新增對齊（見上）；867 行（成績）保留回頂端
2. 章節選單：除了規格寫的「移出 nav」，另外給 `Sheet` 加了 `subheader` 欄位，才能讓手機抽屜的選單列也固定在捲動區外面。`Sheet` 沒傳 `subheader` 時跟以前完全一樣
3. 表格非第一欄文字色從 `text-ink-strong` 改 `text-ink`（不然第一欄加粗後跟其他欄沒有層次）
4. 表頭第一欄加 `whitespace-nowrap`（規格沒寫，5 欄表會把「型別」擠成直排）
5. `LINK_PILL` 放在 `src/lib/ui.ts`，不在 QuestionCard 內（循環引用）
6. 成績頁手機版把四個數字改成兩欄（規格只說放大）

## 六、需要 Opus 或使用者決定的事

1. **「回首頁」只問兩種情況**（未登入有作答、已登入但儲存失敗）。若想連「已登入、正在儲存中（saving）」也問，或連模擬考站也問，說一聲再加
2. **867 行交卷後回頂端**沒改，理由見上
3. **`LabeledFigure.tsx:163` 的 `shadow`** 是 main 上本來就有的 check-ui 超標（歸別的批次），要不要順手處理
4. Opus 的 36-1 會動 `QuestionCard.tsx`、`ChapterQuizRunner.tsx`：這兩個檔這批改了頂列、換題捲動、膠囊、【表格】，等這批合併後再開 36-1 比較不會衝突
5. 已知沒處理：`ChapterPicker` 的下拉選單在電腦版會蓋住目錄上方；目錄自己的捲軸在選單下方會露出一小段（同一個 x 位置、不同元素）。若覺得像兩條，可以在選單打開時暫時隱藏目錄捲軸，要的話告訴我

## 七、收工狀態

- dev server（port 3400）已關、`.next` 已刪；沒有其他 `next dev`
- 硬碟目前可用約 7 GB
