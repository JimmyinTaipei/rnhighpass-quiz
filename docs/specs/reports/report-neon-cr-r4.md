# 科目頁章節卡、學校範圍與續讀（R4）

2026-12-20 · Antigravity Neon（high）· 分支 `neon-cr-r4`（基底 `main` `1746cc04`）· 程式 commit `ea84dc46` · 待審，未合併、未部署，**零 migration**

## 1. 改了哪些檔

- `src/components/subjects/ChapterGrid.tsx`：重做科目頁章節卡三行版型（第一行章號＋章名左、學校考試標記右；第二行本章題數左、已答題數右；第三行固定左「讀本章」／未放行改「看考點」、右「看考題」，手機與電腦同順序）；以左鈕作為整張卡延伸連結（`static after:inset-0 after:rounded-card`）搭配右鈕 `relative z-10`，無巢狀 `<a>`，鍵盤 Tab 順序為「讀本章（或看考點）→ 看考題」，讀屏以 `<h2>`＋`aria-describedby` 只念一次章名；已放行與管理者 DEV 有預覽稿皆生效（DEV 預覽以 `<a>` 避開 Router Cache／prefetch），未放行不顯示鎖頭或空講義
- `src/components/subjects/ProgressMeter.tsx`：新增 `ChapterAnsweredCount`，沿用既有的 `useViewer`、`useShowOverallProgress`、`useAnswerProgress` 顯示「已答 N 題」（未登入、關閉進度、載入中或 0 題時不顯示），不新增 Supabase 查詢
- `src/lib/question-sets.ts`：新增 `chapterCardCountText`（「本章 N 題」）與 `answeredCountText`（「已答 M 題」）統一題數字樣
- `src/app/(site)/subjects/[subjectId]/page.tsx`：移除科目頁不再傳入章節卡的未用 `getChapterTrendsByIds`／`chapterTrends` 屬性
- `src/lib/plans.ts`：`schoolChapterReadingHref` 明確支援 `isSchoolScopeFollowGlobal`（兩端 null 省略）、指定端點照帶與 `explicitAll`（`allSittingsRange()` 明帶頭尾）（LOC-5）
- `src/lib/reading-position.ts`：新增純函式 `mergeReadingStores`（比較 `updatedAt` 合併新舊續讀，載入中 `owner === null` 回空不閃舊資料）、`subscribeSchoolSequence`（`startSchoolSequence`／`clearReadingPositions` 立即通知同分頁訂閱者並清 `reading:school:v1`）、修補 `schoolSequence` 未知章節 `indexOf === -1` 防呆（LOC-5／LOC-6）
- `src/lib/logout-cleanup.ts`：`clearLocalActivityOnLogout(options)` 補齊清除 `reading:chapter:v1:*` 前綴鍵（含測試替身 storage）
- `src/components/subjects/ContinueSubject.tsx`：補 `pageshow`（bfcache 返回）與點擊重設學校連讀上下文（LOC-5）
- `src/components/subjects/ContinueReading.tsx`：點擊「繼續上次」同步重設學校連讀上下文（LOC-5）
- `src/components/reading/ChapterNext.tsx`：訂閱 `subscribeSchoolSequence` 與 `LOCAL_ACTIVITY_CLEARED_EVENT`，登出或重設時即時同步下一章入口（LOC-5）
- `src/components/reading/TopicTree.tsx`、`src/components/reading/ReadingSidebar.tsx`、`src/components/reading/ChapterReader.tsx`：`TopicNavContext` 與側欄 scroll spy 分模式（正文追蹤 `[data-cr-section]`／`[data-cr-item]` 字串鍵，舊版保留數字 `topicId`），`ReadingContents` 改依 `activeSectionKey` 反白以正確支援零題節（LOC-6）
- `scripts/test-chapter-reading-r4.mjs`（新增）：覆蓋 R4 題數字樣、LOC-5 學校範圍與 04→06→09／雙考試／科目分頁隔離／目標刪除失效、LOC-6 續讀上限 20／帳號隔離／新舊合併／網址不外洩私有資訊／裝置拒存／登出清理與 `ChapterGrid` 無巢狀連結靜態護欄
- `docs/網站/閱讀/章節頁.md`、`docs/網站/導覽/目錄.md`、`docs/網站/題目/題數口徑.md`、`docs/網站/目標/學校考試.md`、`docs/網站/同步/只存這台裝置的資料.md`：同步科目頁章節卡版型、側欄分模式追蹤與學校範圍／續讀規則

## 2. 驗收逐項結果

### 單元與靜態檢查

- `node --test scripts/test-chapter-reading.mjs scripts/test-chapter-reading-access.mjs scripts/test-chapter-answers.mjs scripts/test-chapter-reading-r4.mjs`：62／62 通過（含新增 R4 的 5 組完整驗收）
- `node scripts/check-chapter-reading.mjs --baseline`（沿用既有契約）：無變動

### 瀏覽器與截圖驗收（`next dev -p 3300`＋本機模擬只讀 Supabase Auth，經 `scripts/shot.mjs --out docs/specs/reports` 與 CDP 鍵盤實測）

- **DOM、點擊命中與鍵盤 Tab 實測（`/subjects/05_基護`）**：
  - 全頁巢狀連結 `a a`：`0`；水平溢位：`false`（1440 與 390）；主控台錯誤與未捕捉例外：`[]`
  - **已放行／DEV 預覽章（Ch06 護理過程，`390`）**：顯示「`Ch06 護理過程`」「`期中考`」「`本章 62 題`」「`已答 8 題`」、左「`讀本章`」（`/chapters/390?view=map&previewReading=1`）右「`看考題`」（`/chapters/390?view=quiz`）；1440 與 390 左右座標皆 `left < right`；以 `elementFromPoint` 實測卡片中央空白處與章名標題皆命中左鈕「讀本章」，右鈕獨立命中「看考題」
  - **未放行章（Ch07 舒適的需要，`391`）**：顯示「`Ch07 舒適的需要`」「`本章 129 題`」（無作答資料不顯示右側文字）、左「`看考點`」（`/chapters/391`）右「`看考題`」（`/chapters/391?view=quiz`）；空白處命中「看考點」、右鈕命中「看考題」；無鎖頭或空講義標示
  - **一般訪客（無 DEV cookie）**：18 張卡全數為「`看考點`」＋「`看考題`」（`readyCount: 0`、`hasReadLabel: false`），不外洩預覽入口
  - **真實鍵盤 Tab 順序與 `:focus-visible`**：由 Ch05 右鈕按 Tab → Ch06「`讀本章`」（`focusVisible: true`、`outline: solid 2px`）→ 按 Tab → Ch06「`看考題`」（`focusVisible: true`、`outline: solid 2px`）→ 按 Tab → Ch07「`看考點`」（`focusVisible: true`）；兩顆按鈕皆以 `aria-describedby="chapter-card-title-<id>"` 關聯單一 `<h2>`，讀屏只念一次章名

### 截圖清單（皆在 `docs/specs/reports/`）

| 項目 | 淺色 | 深色 |
| --- | --- | --- |
| 科目頁 1440（含已放行 Ch06＋期中考＋已答 8 題，與未放行 Ch07） | [1440 淺色](neon-cr-r4-subject-light-1440.png) | [1440 深色](neon-cr-r4-subject-dark-1440.png) |
| 科目頁 390 手機（Ch06 讀本章／看考題＋Ch07 看考點／看考題） | [390 淺色](neon-cr-r4-subject-light-390.png) | [390 深色](neon-cr-r4-subject-dark-390.png) |
| 科目頁 1440 訪客（未放行舊預設，全為看考點／看考題） | [1440 訪客淺色](neon-cr-r4-subject-guest-light-1440.png) | — |
| 鍵盤 Tab 焦點：左鈕「讀本章」`:focus-visible` | [焦點左鈕淺色](neon-cr-r4-focus-read-light-1440.png) | [焦點左鈕深色](neon-cr-r4-focus-read-dark-1440.png) |
| 鍵盤 Tab 焦點：右鈕「看考題」`:focus-visible` | [焦點右鈕淺色](neon-cr-r4-focus-quiz-light-1440.png) | — |

## 3. Lint、TypeScript、UI 護欄與 Supabase 盤點

- `pnpm lint`：0 錯誤，5 個既有警告（`scripts/e3-zero-check.mjs` 4 則、`scripts/table-merge.mjs` 1 則）
- `npx next typegen && npx tsc --noEmit`：0 錯誤
- `node scripts/check-ui.mjs`：全部 9 項均無增加（0／0、5／5、65／65、6／6、1／1、0／0、0／0、0／0、0／0），深色模式兩組宣告一致
- `node scripts/supabase-usage-audit.mjs --strict`：通過，總計 64 處（9 檔｜內容表 0｜個人資料 42｜管理 22），**0 新增查詢**

## 4. 3,000 人時的讀寫量

- **科目頁章節卡（題數、章節閱讀存取判定、已答題數、考試標記）**：
  - 本章題數來自靜態 `meta.json`（Supabase 0、D1 0）
  - 存取判定沿用伺服器單請求快取 `getChapterReadingAccessMap`（靜態 `index.json`，一般使用者無 `devmode=1` cookie 不查 `admins` 表，Supabase 0）
  - 已答題數與考試標記完全重用既有的 `useAnswerProgress`（`listAnswerStatus`＋靜態 `quiz-index.json` 快取）與 `ViewerProvider`（`/api/me` 單次請求），**新增查詢 0 次**
- **學校範圍連讀與續讀（LOC-5／LOC-6）**：全存於本機 `localStorage`（`reading:chapter:v1:<uid或guest>` 上限 20 筆）與分頁 `sessionStorage`（`reading:school:v1`），3,000 人各操作 10 次／日＝3 萬次本機更新，**Supabase 0、D1 0**

## 5. 跟規格不同的地方與原因

- **無偏離**。DEV 預覽有稿章在科目頁的「讀本章」採原生 `<a href="/chapters/<id>?view=map&previewReading=1">`（不經 Next.js `<Link>` prefetch／Router Cache），符合規格 DATA-2「禁止共用快取、公開預取與私稿混版」，公開放行章與「看考題」皆使用 `<Link>`。

## 6. 需要 Opus 或使用者決定的事

- 無阻礙與新增待決事項；依交辦停下來等 A（Opus）審核，未合併、未部署。

## 7. `docs-sync-check` 輸出與已更新的說明頁

執行 `node scripts/docs-sync-check.mjs`：85 頁中僅餘既有 3 項舊檔缺對應程式（`docs/知識庫/c3-30-gemini.md`、`c3-community-gemini.md`、`c3-gemini-技能.md`），本包無新增缺漏。已同步更新 5 頁說明文件：
- `docs/網站/閱讀/章節頁.md`
- `docs/網站/導覽/目錄.md`
- `docs/網站/題目/題數口徑.md`
- `docs/網站/目標/學校考試.md`
- `docs/網站/同步/只存這台裝置的資料.md`

## 審查

- **自審（2026-12-20，Antigravity Neon high）**：本包不涉及資料庫結構、登入權限或個人資料寫入，僅改 UI 元件、本機續讀／學校連讀分頁狀態、單元測試與說明文件；逐項對照交辦第 38 節與規格第五節 LOC-5／LOC-6、第六節 R4 皆通過（62／62 測試、8 張截圖與鍵盤／命中實測、`lint`/`tsc`/`check-ui`/`usage-audit --strict`/`docs-sync-check` 全過，已關閉 dev server 並刪除 `.next`），請 A 抽看後合併。
