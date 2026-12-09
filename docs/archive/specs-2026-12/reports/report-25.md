# 批次 25 回報：承上題預覽與跳轉（含 25-0）

- 分支：`b25-chain-preview`（從 main 7e750ea7 開），commit：`f5e7b5a0`（25-0）、`31bd7569`（25 主體）、最後一個（預覽說明文字＋本回報）
- 沒合併、沒部署、沒碰 Supabase、沒新增 migration
- 截圖在 `screens-25/`（電腦 1440；手機 390 兩張）

## 一、改了哪些檔

### 25-0

- `src/app/opengraph-image.alt.txt`、`src/app/(print)/print/tables/[tableId]/page.tsx`、`src/app/(print)/print/questions/page.tsx`：「多保命 護理國考題庫」→「多保命護理測驗」；`grep -r "多保命 護理國考題庫" src public` 排除 content-data／search-data 內文後 0 筆
- `src/components/home/HomeDashboardView.tsx`：`HomeFrame` 手機版底部留白從「海浪高度＋0.5rem」加到「＋3.5rem」，md 以上不變（頁尾連結離「回到頂端」鈕更遠）

### 25 承上題

- `src/lib/chain-store.ts`（新）：模組層級的共用狀態。登記題目、這個工作階段的作答、各頁的轉接器（`registerChainAdapter`）；跳轉 `chainJump`、返回 `handleChainPop`、預覽狀態 `chainStateFor`；目標題不在頁面時才抓 `public/content-data/papers/<考卷>.json`（整卷收進來，同卷只抓一次）
- `src/components/chain/ChainLink.tsx`（新）：題幹裡的小標籤＋預覽。電腦（hover 且 ≥768px）滑過 300ms 出浮出卡、點一下固定，Esc／點外面關；手機、平板用 `Sheet`（底部面板）。底部「關閉」「跳到這題（主要、靠右）」。沒有題目脈絡（列印、成績回顧）退回純文字
- `src/components/chain/ChainReturnPill.tsx`（新）：右下「↩ 回到第 N 題」膠囊（位置在回到頂端鈕上方，不重疊）；負責 popstate（返回／前進）、跨頁返回後捲回原題；點了、捲回原題附近、30 秒沒動作就消失
- `src/components/mock-exam/RichText.tsx`：承上題連結不再 strip，改輸出 `ChainLink`；加 `chain={false}`（預覽裡的題幹不再疊標籤）；`stripQuestionLinks` 保留給首頁／筆記列表用
- `src/components/quiz/QuestionCard.tsx`：根元素加 `data-chain-id`、提供 `ChainOriginContext`、登記題目與作答；跨頁返回時還原跳走前的選擇
- `src/components/quiz/PagedQuestionList.tsx`：登記轉接器（切到那一組再捲過去並亮框）；網址帶 `#q-題號` 進來時用清單索引找組別（不靠 `?g=` 猜）
- `src/components/quiz/ChapterQuizRunner.tsx`：登記 `quiz` 轉接器（切到那一題，不算作答、不動計時）；返回攔截 `onPop` 先問 `handleChainPop`，承上題的返回不會跳出「要離開嗎」
- `src/components/mock-exam/MockExamSession.tsx`、`QuestionView.tsx`：登記 `mock` 轉接器（用 `update` 改 index，同題號方格）；預覽用考試畫面當下的選項順序、只標你選了哪個
- `src/app/(site)/layout.tsx`、`src/app/(exam)/mock-exam/layout.tsx`：掛 `ChainReturnPill`
- `src/app/globals.css`：`[data-chain-id][data-flash]` 亮框（沿用比較表的 `target-flash`，減少動態時改靜態外框）

## 二、驗收逐項（Chrome headless，shot.mjs 驅動，localhost:3400）

| 情境 | 結果 | 截圖 |
|---|---|---|
| 歷年考題頁 106-2 補考基護行政 第 3 題標籤：沒作答 → 預覽只有題目、「還沒作答這題，所以不顯示答案」 | ✅ | `a1-popover-unanswered.png` |
| 同一頁先作答第 2 題，再看第 3 題預覽 → 標「正解」與「你的答案」 | ✅ | `c2-answered-preview.png` |
| 同頁跳過去：捲到第 2 題（卡片上緣 64px）、亮框、網址 `#q-106-2_makeup_FA_002`、膠囊「回到第 3 題」 | ✅ | `b1-after-jump.png` |
| 跳回來①：點膠囊 → 回到第 3 題、網址 hash 清掉、膠囊消失 | ✅ | — |
| 跳回來②：瀏覽器返回鍵 → 回第 3 題、hash 清掉、膠囊消失 | ✅ | `b3-back-button.png` |
| 跨組：113-1 護理 PC 第 41 題 ←第 40 題（唯一跨 20 題一組的連結）：切組、捲到、返回後回到第 41 題 | ✅ | `c1-group-cross.png` |
| 跨頁：疾病頁「腹水」的 113-1 內外 7 題，上一題不在這頁 → 開 `/exams/113-1/MS#q-113-1_MS_006`，停在那題；返回鍵回疾病頁、捲回原題、原本選的答案還在 | ✅（選項順序重新洗牌，見第五節） | `e1-cross-page.png`、`e2-cross-back.png` |
| 做題（`/dev/quiz?chapter=389`，立即對答）：沒作答不標答案；先答第 2 題再預覽第 3 題的上一題 → 標正解；跳過去切到第 2 題、膠囊返回切回第 3 題；返回鍵不會跳出離開確認 | ✅ | `f2-runner-answered-preview-open.png` |
| 模擬考（106-2 補考基護行政）：預覽用打亂後的選項順序、只標「藍框＝你選的」、文字不含「正解」；跳過去、膠囊、返回鍵都能回來 | ✅ | `f1-mock-preview-open.png` |
| 電腦滑過 300ms 才開（150ms 沒有、450ms 有）、移開關閉；Enter 固定且焦點移進卡片、Esc 關閉並把焦點還給標籤、點外面關閉 | ✅ | — |
| 手機 390：點標籤開底部面板；跳過去後膠囊在回到頂端鈕上方、不重疊；無橫向捲動（scrollWidth 390） | ✅ | `p1-mobile-sheet.png`、`p2-mobile-after-jump.png` |
| 25-0 首頁手機 390×844 | ✅ 前後各一張 | `home-mobile-bottom-before.png`、`home-mobile-bottom-after.png` |

指令：

- `pnpm lint`：0 errors（只有 `scripts/table-merge.mjs` 舊 warning）
- `npx next typegen` ＋ `npx tsc --noEmit`：通過
- `node scripts/check-ui.mjs`：沒有增加
- `node scripts/supabase-usage-audit.mjs --strict`：通過
- `scripts/test-*.ts`（16 支）全數通過；`node --test scripts/lib/*.test.mjs`：52 pass／0 fail（Node 22.19）

## 三、3,000 人用量

- 不新增任何 Supabase 查詢、API、server action
- 預覽的上一題優先用頁面上已有的題目；不在頁面才 `fetch /content-data/papers/<卷>.json`（靜態檔、CDN 快取，整卷約百餘 KB，同卷每個瀏覽器只抓一次）
- 分頁清單的「這組還沒掛載」的題目也會走這條（抓檔），不是特例

## 四、跟規格不同的地方

1. **做題與模擬考裡上一題不在這次題目時，改開新分頁**（`window.open`，原頁不動），不是在同分頁換頁。原因：做題頁會丟掉進度與計時、模擬考換頁會打斷考試，而且歷年考題頁的「看答案」會洩漏模擬考答案。新分頁看完直接關掉就是跳回來；規格「瀏覽器返回鍵回原頁」只適用章節／疾病／知識頁等瀏覽頁
2. 預覽的「跳到這題」在做題／模擬考不在這次題目時仍然可按（開新分頁），沒有另外 disabled
3. 登入使用者**之前（上一次）**作答過、但這次頁面上沒作過答的題：只知道對或錯、不知道選了哪個，預覽顯示「你之前答對／答錯這題」並標正解，不標你的答案（頁面沒有載入 `lastOption`，不新增資料）
4. `QuestionCard` 根元素的 `scroll-mt-4` 改成 `scroll-mt-[calc(4rem+var(--chrome-top))]`（跳過去時不被頂端列蓋住）
5. 跳轉用 `history.pushState` 推 `#q-題號`；`PagedQuestionList` 原本的 `select()` 在「同一組內」切換時其實不會捲動（effect 只依賴 `group`），我只在承上題的路徑補上，題號方格的行為沒動

## 五、需要 Opus 或使用者決定／已知限制

- 跨頁返回後，被還原的題卡**選項順序會重新洗牌**（每次掛載重新隨機），選的是同一個選項（原始字母）但位置不同。要固定順序需要把洗牌順序也存進 chain-store，沒做
- 知識頁底部題目、搜尋頁題目清單沒有逐頁手動驗證（走的是沒有轉接器的 DOM 預設路徑：目標題卡在頁面上就捲過去、不在就開歷年考題頁），建議使用者上線後抽查一頁
- 手機的「返回手勢」沒有實機測，只有桌機瀏覽器返回鍵（同一個 popstate 路徑）
- 模擬考預覽沒有 Source 標籤（模擬考題目資料本來就沒有 `source_text`）
- 全站 213 處承上題連結，目標題都在同一份考卷檔（掃過 `public/content-data/papers/*.json`：目標缺失 0 筆、跨 20 題一組只有 113-1 PC 第 41 題 1 處）
