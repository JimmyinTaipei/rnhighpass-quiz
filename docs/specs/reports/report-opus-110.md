# 第 110 節回報：章節頁小字、知識庫列表標籤（Opus，2026-12-22）

分支 `opus-small-text-110`（從 main `3ae46b76` 開），未合併、未部署、未 push

## 要使用者決定

1. **選了較窄的年度範圍時，範圍列下方的題數行要不要也拿掉**：目前保留原文字
   - 讀本章：`本章題目 17 題 · 指定梯次`；看考題：`範圍內 17 題／歷年 62 題（本章題目）・跨章收錄 0／8 題`
   - 拿掉後，讀本章只剩「本章考題 17 題」，會被看成整章只有 17 題；看考題則完全沒有總題數
   - 建議保留。看全部歷年時（沒有選範圍）已照規格刪除

已決定（12-22 使用者）：「主要:呼吸」小字也改成右側灰色標籤，只寫「呼吸」，讀螢幕軟體唸「主要系統：」；感染頁與同樣依器官分組的速查頁、小兒頁一起套用。使用者表示不用再開 dev server，這一項只跑靜態檢查，沒有截圖，`after/` 的感染頁截圖是改之前的

## 改了什麼

- `ChapterTrendBar.tsx`：刪除「本章題目共 N 題，不含跨章收錄」
- `SittingFilterBar.tsx`：`label` 改成可不傳，沒傳就不畫；疾病頁照常傳，顯示不變
- `chapters/[chapterId]/page.tsx`：只有範圍較窄時才傳 `label`
- `ArticleRow.tsx`、`ArticleRowLabel.tsx`：一般列的標籤移到右側，順序為類型 → 主分類 → 解剖／生理／生化 → 小兒 → 題數；主分類畫面只寫名稱，讀螢幕軟體唸「主分類：」
- `system/[id]/page.tsx`、`type/[type]/page.tsx`、`OrganGroups.tsx`、`grouping.ts`：主分類改用 `systemLabel` 傳遞
- `scripts/e3-guest-check.mjs` 1.3：原本找被刪掉的題數行，改找各節題數（只改程式，沒有重跑這支）
- 文件：考頻與趨勢、章節頁、知識頁、題數口徑、跨章收錄、元件橫向比較、question-sources、feature-backlog（原第 2、3 項已併成第一節第 1 項）、checklist

## ArticleRow、ArticleRowLabel 用在哪

| 位置 | 結果 |
|---|---|
| 系統頁、護理專業、跨系統頁（直接用或經 `OrganGroups`） | 標籤移到右側 |
| 檢驗頁 | 標籤移到右側 |
| 藥理、病原體等速查頁、小兒頁（經 `OrganGroups`） | 同一篇列在多個器官組時，主要系統改成右側標籤，其餘外觀相同；手機標題太長時題數會換到下一行 |
| 知識頁「延伸學習」（`ReferenceArticles`、`CitingReferenceRow`） | 維持原樣，解剖／生理標籤仍在標題旁 |

## 驗收

| 項目 | 結果 |
|---|---|
| `next typegen`、`tsc --noEmit`、`eslint src`、`check-ui.mjs` | 通過 |
| `test-chapter-reading*.mjs` | 76 項過 75 項 |
| 沒過的 `test-chapter-reading-http.mjs` | **未驗證**：它要先有正式建置並自己開 3500，這次撞到正在跑的 dev server。硬碟只剩約 6 GB，低於規定的 10 GB，沒有做正式建置；部署前建置時要補跑 |
| 390、1440 寬，淺色與深色 | 20 個畫面都看過橫向溢出、標題截斷的量測，全部為 0；截圖以人眼抽看 |
| 768 寬（淺色，3 頁） | 溢出、截斷為 0 |

- 章節：390（跨章 8 題）、329（跨章 101 題）、446（沒有跨章題），各看讀本章與看考題，另加 390 選 113-1 至 115-2 與舊考點總覽
- 只看了未登入狀態
- 手機上標籤和標題同一行時，英文名可用寬度變小，較長的會以「…」截斷（例：疼痛護理）

## 截圖

`/Users/jimmy/Projects/多保命測驗/rnhighpass-quiz-x/.review/opus-110-shots/`，`before/` 與 `after/` 檔名相同（`頁面-寬度-主題.png`），不進 git
