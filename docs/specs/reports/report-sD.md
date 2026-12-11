# 報告：Sonnet 批次 D（其他頁、收藏小修、學校考試、贊助頁）

> 2026-12-11｜分支 `bsD-misc`（從 `bsC-stats` 開）｜Sonnet high｜截圖：`screens-sBCD/d-*.png`（手機 390 為主，贊助頁加電腦 1440）

## 一、改了哪些檔

| 項目 | 檔案 | 做了什麼 |
|---|---|---|
| 42-1 | `app/(site)/changelog/page.tsx`、`data/changelog.ts` | 有「前往」連結的項目改成可展開（原生 details，右邊 › 轉 90°），展開後裡面才放「前往 ›」按鈕；沒有連結的項目維持純文字列。`ChangelogItem` 多一個選填 `detail`（展開後的說明），目前沒有項目用到 |
| 42-2 | `report/ReportForm.tsx` | 送出提示改「處理進度可以在「問題回報」頁查看」（頁面標題實際叫「問題回報」，側欄、頂欄也是） |
| 42-3 | `report/RefreshReportsButton.tsx`（新）、`report/page.tsx` | 「我的回報」標題右側加重新整理圖示鈕（`router.refresh()`，轉圈到完成；`prefers-reduced-motion` 不轉） |
| 42-4 | `privacy/page.tsx` | 25 處句尾「。」刪除（行中分隔兩句的「。」保留） |
| 42-5 | `reading/SittingScopePicker.tsx` | 手機的「全部／最近 3 年／5 年／10 年／自訂」排成 3＋2 整齊兩行，sm 以上一行放完；設定頁與國考目標表單共用 |
| 42-6 | `learn/BasicsBox.tsx` | 「想打好基礎」收合時，標題下方多顯示內容前 90 字（`line-clamp-2`），展開後收起。預覽文字用 effect 從展開區 DOM 取，段落引用與整頁引用都適用，不改資料 |
| 42-7 | `me/page.tsx` | 手機的 DEV 開關移到「管理」標題右側，不再獨立一張卡；電腦版不變 |
| 42-8 | `dashboard/UsageChart.tsx` | 手機版每筆固定 16px 寬、圖可左右滑、載入停在最右、提示「‹ 往左滑看更早」；電腦版照舊縮放 |
| 42-8 | `dashboard/CustomPeriodForm.tsx`（新）、`Dashboard.tsx` | 把做題統計的自訂期間日期表單抽成共用元件 |
| 42-8 | `admin/AdminAnalyticsView.tsx`、`admin/analytics/page.tsx` | 總覽、使用分頁多「自訂」膠囊＋同一個日期表單（`?custom=1&from=&to=`）。資料庫函式只收「最近 N 天」，所以抓到起始日再依結束日截掉後面，**沒有動資料庫**；最長 365 天。內容分頁不提供（`admin_content_heat` 是整段彙總，無法截取） |
| 37-2 | `favorites/FavoritesProvider.tsx`、`FavoriteButton.tsx` | 取消收藏後跳全站 toast「已取消收藏這一題」＋「復原」（`ToastProvider` 預設 6 秒）。復原呼叫同一個 `toggle`，多一個參數 `to` 指定要變成「已收藏」；用 provider 的 toggle（按鈕此時可能已被清單移除而卸載）。沒有新增任何資料庫查詢種類（同一個 `setFavorite`） |
| 37-4 | `notebook/NotebookList.tsx` | 收藏本的日期寫「12/8 收藏」（只有收藏本；錯題本、不確定本仍是純日期） |
| 37-5 | 同上 | 每列最左加 `ChevronRight`，展開時轉 90°（錯題本、不確定本共用同一處，所以一起有） |
| 38-2 | `plan/SchoolPlanForm.tsx` | 科目改下拉選單（單選、11 項），選項帶題數 |
| 33c | `lib/support.ts`（新）、`app/(site)/support/page.tsx`（新）、`support/SupportAmountPicker.tsx`（新）、`lib/nav-items.ts`、`settings/page.tsx`、`me/page.tsx` | 贊助頁 `/support`（未登入可看）：金額選項 NT$100／300／500／1,000／自訂、永遠免費、上岸後回來贊助、貢獻知識口訣、花費表、Email／Threads／Instagram／站長 Threads。**按鈕停用並寫「贊助連結申請中」，連結只有一個常數 `SUPPORT_URL`（`lib/support.ts`），拿到綠界連結改這一處就啟用**。入口：設定頁「說明與支援」加「贊助我們」、手機「我的」的「協助」群組加「贊助我們」；`nav-items.ts` 補返回目標、頂欄標題、所屬分區 |
| 35-14 補充 | `globals.css` | （B 批次已做）日期框不超出 |

## 二、驗收

- 截圖：`d-support-m-light-390`、`d-support-d-light-1440`、`d-changelog-m-light-390`、`d-settings-m-light-390`（兩行排法）、`d-admin-m-light-390`（使用統計）、`d-me-m-light-390`
- tsc、lint（0 error）、check-ui（沒有增加）、usage-audit（--strict 通過）都過
- 沒有登入／管理者帳號，以下無法實際操作、只做了程式與型別檢查：取消收藏的復原 toast、收藏本的箭頭與日期、「我的回報」重新整理、使用統計自訂期間與手機圖表滑動、`/me` 的 DEV 位置、新增學校考試下拉

## 三、3,000 人用量

- 復原收藏：每次復原多 1 次 `setFavorite`（跟收藏同一個 server action），不新增查詢種類
- 使用統計自訂期間：只有站長會用，仍是同一組 RPC（天數放大到最多 365）
- 重新整理回報：一次 `getMyReports`（本來就有）
- 贊助頁是靜態頁，沒有查詢

## 四、跟規格不同的地方

1. **37-2** toast 時間用現有元件的 6 秒（規格寫約 5 秒）；不想動全站 `ToastProvider`
2. **42-8** 自訂期間做在總覽與使用分頁；內容分頁沒有（原因見上）
3. **42-1** 規格沒有給展開後的內容，目前只放「前往」按鈕；沒有連結的項目不展開（展開了也沒東西）。若要每一項都有說明，要請 Opus 補文案（資料欄位 `detail` 已就緒）
4. **33c** 贊助頁的「為什麼免費、誰在維護」寫成：「網站由站長個人維護，沒有廣告」，沒有加其他個人資訊；花費數字照 batch-33 草稿（約數，標「約」）
5. **38-2** 規格說「報告列出全站其他單選卻用膠囊的地方（只列，不改）」，列在下面第五節

## 五、全站「單選卻用膠囊」清單（只列、未改）

| 位置 | 檔案 | 說明 |
|---|---|---|
| 刷題頁「科目」11 個膠囊 | `quiz/PracticeSetup.tsx` | 單選、選項多、帶題數。是刷題頁主軸，改下拉會多一次點擊，建議保留或手機才改 |
| 做題統計「各章正確率」的科目 | `stats/page.tsx`（`SubjectPicker pill`） | 單選 11 科。已有 `asSelect` 可直接換 |
| 收藏本題目分頁的科目 | `notebook/FavoritesQuestionSection.tsx`（`SubjectPicker pill`） | 同上，同一行 `asSelect` |
| 做題統計期間 7／14／30／全部／自訂 | `Dashboard.tsx` | 5 個、常用 → 膠囊合適，不用改 |
| 回報類型 | `report/ReportForm.tsx` | 單選 4～5 個 → 膠囊合適 |
| 知識庫系統頁「類型篩選」、檢驗頁「檢查方式」 | `learn/(browse)/system/[id]`、`type/[type]` | 單選膠囊（URL 切換），選項視系統而定，多的系統（約 8 個）可考慮下拉 |
| 列印工具列選項 | `print/PrintToolbar.tsx` | 每組 2～4 個，合適 |
| 國考目標「考選部公告梯次」 | `plan/NationalPlanForm.tsx` | 單選、通常 1～3 個，合適 |
| 多選卻用下拉 | 沒有找到 | |

## 六、需要 Opus 或使用者決定的事

1. 綠界贊助連結拿到後改 `src/lib/support.ts` 的 `SUPPORT_URL`；`/support` 要不要放進 sitemap
2. `/me` 的「協助」群組多了「贊助我們」，手機「我的」頁會有 5 列；是否要放這裡（規格只說設定頁）
3. `SupportAmountPicker` 的金額選項只是「先想好」，實際金額到綠界輸入（照舊站做法）；連結啟用後是否要把選的金額帶進網址（要看綠界參數）
