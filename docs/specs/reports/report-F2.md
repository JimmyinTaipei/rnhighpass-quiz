# F-2 科目選擇統一

## 變更

| 檔案 | 用途 |
| --- | --- |
| `src/lib/logout-cleanup.ts` | 在登出與跨分頁換帳號共用的 sessionStorage 清單加上 `reading:back-views:v1` |
| [未登入能做什麼](../../網站/基本運作/未登入能做什麼.md) | 說明公開題卡可試答、刷題與專用測驗頁須登入，以及國考模擬的訪客入口 |
| `src/components/subjects/SubjectPicker.tsx` | 新增既有元件的 `responsive` 模式，手機用原生分組下拉，`sm` 起用分組膠囊 |
| `src/app/(site)/mistakes/page.tsx` | 錯題管理與不確定但答對分頁共用響應式科目選擇 |
| `src/components/notebook/FavoritesQuestionSection.tsx` | 收藏本的題目分頁使用相同科目選擇 |
| `src/app/(site)/dev/mistakes/page.tsx` | 錯題管理靜態預覽套用相同模式 |
| `src/app/(site)/dev/favorites/page.tsx` | 收藏本靜態預覽套用相同模式 |
| `docs/specs/checklist-2026-12-10.md` | F-2 登記待審 |
| `docs/specs/reports/F2-*.png` | 兩頁的 1440 與 390 寬前後畫面 |

## 驗收

### 33b-1 返回快照清理

- 確認 `LogoutButton` 呼叫 `clearLocalActivityOnLogout`，跨分頁通知由 `ViewerProvider` 呼叫 `clearTabActivityOnAccountChange`，兩者遍歷同一份 sessionStorage 鍵清單
- 在 Node 22 用模擬 `window.localStorage`、`window.sessionStorage` 與事件派送執行兩支函式的無參數分支。每次先放入一份含選答的 `reading:back-views:v1` 快照、兩個搜尋返回鍵、側欄偏好和 `prefs:v1`。兩支函式都移除了快照與搜尋鍵、保留偏好，並派送 `rnhighpass:local-activity-cleared`
- `node --experimental-strip-types scripts/test-account-favorites.ts` 通過 3 項原有測試。登出及跨分頁換帳號的清理以函式驗證，實際登入兩個帳號後切換及按返回尚未走查

### 36-3 訪客說明

- 使用無登入 cookie 的本機 HTTP 請求，`/quiz`、`/chapters/412/quiz`、`/learn/heart-failure/quiz`、`/quiz/paper/114-3/FA` 都回傳 307 導回首頁並帶 `next`，`/diseases/糖尿病/quiz` 則透過串流回應內的 meta refresh 導向同一類入口
- 公開的 `/chapters/412` 回傳 200。另核對 `QuestionCard` 的選答只在有登入者 ID 時入帳，訪客可當場試答，答錯時可顯示登入提示

### F-2 科目選擇

- 1440 寬兩頁都顯示分類分排的膠囊與各科題數，當前科目以科目色與 `aria-current` 標示
- 390 寬兩頁都只顯示標為「科目」的原生下拉，驗證五組及 11 個選項，選中值與桌面相同，頁面沒有水平溢出
- 瀏覽器驗證可見的科目控制可取得焦點，另一個控制在該寬度無法取得焦點。正式頁的科目連結、分頁參數與切換時的捲動行為沿用原有路徑。畫面以現有的靜態 `/dev` 預覽驗證，正式頁登入後切科尚未走查
- 既有 `SubjectPicker` 和 `SubjectSelectNav` 共用同一份分組、選中科目、計數與連結。這次擴充既有元件，展示沿用兩個完整頁面預覽

| 預覽 | 寬度 | 修改前 | 修改後 |
| --- | --- | --- | --- |
| 錯題管理 | 1440 | [下拉](F2-mistakes-1440-before.png) | [分組膠囊](F2-mistakes-1440-after.png) |
| 錯題管理 | 390 | [分組下拉](F2-mistakes-390-before.png) | [分組下拉](F2-mistakes-390-after.png) |
| 收藏本・題目 | 1440 | [分組膠囊](F2-favorites-1440-before.png) | [分組膠囊](F2-favorites-1440-after.png) |
| 收藏本・題目 | 390 | [多排膠囊](F2-favorites-390-before.png) | [分組下拉](F2-favorites-390-after.png) |

### 指令結果

- `npx next typegen && npx tsc --noEmit` 通過
- `npx eslint` 通過，0 errors，`scripts/table-merge.mjs:34` 有 1 則既有未使用變數 warning
- `node scripts/check-ui.mjs` 通過，護欄計數未增加，深色宣告一致
- 磁碟空間低於 10 GB，依規格略過 build

## 其他頁面盤點

| 頁面 | 目前 | 對照建議規則 |
| --- | --- | --- |
| 考試目標・學校考試 `/plan` | 表單用未分組的原生下拉 | 表單應改用分組下拉 |
| 做題統計 `/stats` | 桌機與手機都用分組膠囊 | 個人檢視應在手機換成分組下拉 |
| 比較表・考題表 `/tables` | 桌機與手機都用分組下拉 | 清單檢視應在桌機換成分組膠囊 |
| 刷題 `/quiz` | 科目膠囊會換行，依梯次更新題數 | 篩選結果應使用單排橫捲膠囊 |
| 搜尋 `/search` | 已有單排橫捲，含全部科目與命中數 | 符合顯示規則，科目膠囊仍是頁內實作 |

## 3,000 人時的讀寫量

本批新增的資料庫讀取與寫入各 0 次。F-2 由使用者切科時走原路徑，響應式模式的科目膠囊停用路由預抓。33b-1 每次清理在目前分頁多移除一個 sessionStorage 鍵

## 文件同步與交接

`node scripts/docs-sync-check.mjs --base main` 掃描 67 頁、0 項對應格式或路徑需要修正。更新的網站說明是《未登入能做什麼》。工具另列出 DEV 模式、錯題管理、收藏本、元件橫向比較、只存這台裝置的資料、刪除我的資料、登入及其連帶頁面待檢查。本批依交辦範圍將其他頁面的盤點寫在本報告

規格差異為無。本次無待使用者決定事項，F-2 交 A 抽看。分支 `codex-F2`，UI 提交 `195eb009`，清理 `9f8a5408`，訪客說明 `d68b9b3e`

## 審查

自審｜2026-12-12｜Codex B

- 33b-1 通過函式驗證。登出與跨分頁清理都移除同一個返回快照鍵
- 36-3 通過路由及程式核對。說明區分公開題卡與需登入的專用測驗
- F-2 通過靜態預覽、鍵盤焦點與靜態檢查。原本較明顯的使用落差是桌機錯題管理需打開下拉才看得到各科題數，以及手機收藏本的多排膠囊把清單往下推。兩頁採用相同的響應式科目選擇，前後差異見上表
