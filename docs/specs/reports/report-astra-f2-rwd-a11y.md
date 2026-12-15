# P4　astra-f2-rwd-a11y（bf0089e4）

## 變更

- `docs/網站/UI/元件.md`　同步操作說明
- `docs/網站/UI/動態效果.md`　同步操作說明
- `docs/網站/UI/深色模式.md`　同步操作說明
- `docs/網站/UI/設計規範.md`　同步操作說明
- `docs/網站/作答/刷題設定.md`　同步操作說明
- `docs/網站/作答/國考模擬.md`　同步操作說明
- `docs/網站/基本運作/刪除我的資料.md`　同步操作說明
- `docs/網站/導覽/側欄與底部頁籤.md`　同步操作說明
- `docs/網站/導覽/目錄.md`　同步操作說明
- `docs/網站/提示/操作結果通知.md`　同步操作說明
- `docs/網站/管理/後台改題.md`　同步操作說明
- `docs/網站/複習/今天做這些.md`　同步操作說明
- `docs/網站/複習/錯題管理.md`　同步操作說明
- `docs/網站/閱讀/歷年考題瀏覽.md`　同步操作說明
- `docs/網站/閱讀/比較表.md`　同步操作說明
- `docs/網站/閱讀/疾病索引.md`　同步操作說明
- `docs/網站/閱讀/知識面板.md`　同步操作說明
- `docs/網站/閱讀/章節頁.md`　同步操作說明
- `scripts/ui-baseline.json`　更新舊按鈕引用基準
- `src/app/(site)/diseases/[tag]/page.tsx`　放大知識連結熱區
- `src/app/(site)/layout.tsx`　共用浮動欄與背景區
- `src/app/(site)/privacy/page.tsx`　加入刪除說明錨點
- `src/app/(site)/settings/page.tsx`　連結刪除紀錄
- `src/app/globals.css`　移除廢棄位移，補平板背景
- `src/app/not-found.tsx`　主站外觀
- `src/components/chain/ChainReturnPill.tsx`　移入共用欄
- `src/components/dev/UiGallery.tsx`　量測新配對
- `src/components/home/HomeTodayCard.tsx`　章名換行
- `src/components/learn/KnowledgePanel.tsx`　背景 inert 與焦點循環
- `src/components/mock-exam/ConfirmDialog.tsx`　原生確認框取消優先
- `src/components/mock-exam/GuestLoginPrompt.tsx`　原生對話框回焦
- `src/components/mock-exam/MockExamSession.tsx`　放棄文字對比
- `src/components/quiz/DiseaseTagPopover.tsx`　擴大觸控範圍
- `src/components/quiz/PagedQuestionList.tsx`　窄版分頁與寬版關聯
- `src/components/quiz/PracticeSetup.tsx`　清除黏性列計數器
- `src/components/quiz/QuestionCard.tsx`　採用最新 DEV 狀態
- `src/components/quiz/WrongQuestionList.tsx`　答案表同欄及題號對比
- `src/components/reading/ChapterActions.tsx`　共用匯出按鈕
- `src/components/reading/ChapterPicker.tsx`　選中章號對比
- `src/components/reading/ReadingControls.tsx`　依容器縮短標籤
- `src/components/reading/TopicTree.tsx`　選中列使用考科墨色
- `src/components/reading/ViewControls.tsx`　共用分段與換行
- `src/components/shell/AnswerOutboxSync.tsx`　提示置頂
- `src/components/shell/AppSidebar.tsx`　刪除不可達浮層與寬度
- `src/components/shell/FloatingItem.tsx`　保留來源容器斷點
- `src/components/shell/MobileTabBar.tsx`　左右安全距
- `src/components/shell/ScrollTopButton.tsx`　量測最寬浮鈕
- `src/components/shell/TocDrawer.tsx`　目錄同欄
- `src/components/tables/ComparisonTableView.tsx`　最小欄寬與斜體
- `src/components/tables/TableModalLink.tsx`　限制表格容器寬度
- `src/components/ui/controls.tsx`　Tabs 反向關聯
- `src/components/ui/overlays.tsx`　無頁尾安全距
- `src/lib/ui.ts`　刪除未引用樣式

## 共通驗收

- `pnpm lint` 0 錯誤，僅 table-merge.mjs 既有警告。產生路由型別後 `npx tsc --noEmit` 通過
- `node scripts/check-ui.mjs` 無新增違規，`node scripts/supabase-usage-audit.mjs --strict` 通過
- `node scripts/docs-sync-check.mjs` 83 頁、0 項需修正。相關說明更新見上列，支援頁面範圍不變
- 3,000 人新增 Supabase／D1 查詢與寫入各 0，未連正式帳號寫入。手動重試與開啟筆記沿用原操作用量
- 圖片使用 `node scripts/shot.mjs --base http://localhost:3300 --out docs/specs/reports`，獨立 Chrome

## 瀏覽器實測

UiGallery 計算前景與實底對比，門檻 4.5:1。數字依淺色／深色排列

| 配對 | 淺 | 深 |
|---|---:|---:|
| 檢討題號、答案表、展示頁放棄本次 | 17.01 | 15.35 |
| 答案表 hover | 14.78 | 12.41 |
| 考場放棄本次實測 | 15.06 | 15.06 |
| BM 選中 | 11.12 | 13.79 |
| FA 選中 | 10.17 | 13.66 |
| MS 選中 | 9.76 | 13.69 |
| OP 選中 | 12.06 | 13.29 |
| PC 選中 | 11.03 | 13.68 |

考場沿用仿真淺色，兩種偏好下實際皆為 rgb(38,38,43) 對白底。所有截圖 document.scrollWidth 均未超過視窗。UI 基準舊按鈕字串從 3 降至 0

## 差異與待決

無需新增權限或資料。未使用正式管理員開關、真實裝置安全區或真實失敗佇列。重測時 Chrome 冷啟動等待暫延至 45 秒，未納入程式提交。請 A 抽查未實測部分

## 審查　自審

2026-12-15 製作者 C。下列圖名對應本節末尾的淺深色成對截圖

- C03／04 通過。原 768px 控制項重疊 → p4-chapter 390、768 用模擬 /api/me 及本機失敗項，提示高 50、目錄從 58 開始，間隔 8px。p4-scroll 768 實測回頂與目錄相隔 8px。返回膠囊與答案表經同一欄排列，未以實際答題觸發
- C05／11 通過。原 13 組長按鈕溢出 → p4-group 思覺失調症 390px，區域名稱「第 13 組，第 121–130 題」。p4-wide 1440px 第三組回指 qgroup-3，tab 控制 qgroup-panel
- C06 附條件。原頁尾不足 → p4-sheet 390 核對無 footer 抽屜，底部導覽和抽屜用 env。非零 inset 待實機
- C07／08／R6-05 通過。原配對低於門檻 → p4-aa、p4-confirm、p4-chapter 1024，數字見上表
- C09／B22 通過已測項。原 Tab 可離開 → p4-panel 兩種外觀各三區 inert，反向再正向 Tab 皆留面板。p4-guest 首焦先不登入，p4-confirm 首焦取消，requestClose 後回放棄按鈕。內層 Esc 以程式核對
- C14／15 通過。原手刻切換與過期偏移 → p4-chapter 390／768／1024／1440、p4-wide 核對 Segmented、短標籤及熱區。grep 查無舊匯出引用，移除設定列偏移與側欄浮層
- R7 視覺附條件。原側欄捲軸、背景露框、404 固定外觀 → p4-home 1024×768 側欄溢出量 0、768 背景連續，p4-404 隨主站主題，p4-settings 提供刪除紀錄入口。手機章名換行與 DEV 關閉後不沿用舊值經程式核對
- R7-04／05 附條件。原窄欄難讀 → p4-table 500px 實測 720px 表格在 432px 容器內橫捲，單星號轉 em 經程式核對，本表無斜體樣本

- [p4-404-dark-1440](p4-404-dark-1440.png)
- [p4-404-light-1440](p4-404-light-1440.png)
- [p4-aa-dark-1440](p4-aa-dark-1440.png)
- [p4-aa-light-1440](p4-aa-light-1440.png)
- [p4-chapter-dark-1024](p4-chapter-dark-1024.png)
- [p4-chapter-dark-1440](p4-chapter-dark-1440.png)
- [p4-chapter-dark-390](p4-chapter-dark-390.png)
- [p4-chapter-dark-768](p4-chapter-dark-768.png)
- [p4-chapter-light-1024](p4-chapter-light-1024.png)
- [p4-chapter-light-1440](p4-chapter-light-1440.png)
- [p4-chapter-light-390](p4-chapter-light-390.png)
- [p4-chapter-light-768](p4-chapter-light-768.png)
- [p4-confirm-dark-1440](p4-confirm-dark-1440.png)
- [p4-confirm-light-1440](p4-confirm-light-1440.png)
- [p4-group-dark-390](p4-group-dark-390.png)
- [p4-group-light-390](p4-group-light-390.png)
- [p4-guest-dark-1440](p4-guest-dark-1440.png)
- [p4-guest-light-1440](p4-guest-light-1440.png)
- [p4-home-dark-1024](p4-home-dark-1024.png)
- [p4-home-dark-768](p4-home-dark-768.png)
- [p4-home-light-1024](p4-home-light-1024.png)
- [p4-home-light-768](p4-home-light-768.png)
- [p4-panel-dark-1440](p4-panel-dark-1440.png)
- [p4-panel-light-1440](p4-panel-light-1440.png)
- [p4-scroll-dark-768](p4-scroll-dark-768.png)
- [p4-scroll-light-768](p4-scroll-light-768.png)
- [p4-settings-dark-390](p4-settings-dark-390.png)
- [p4-settings-light-390](p4-settings-light-390.png)
- [p4-sheet-dark-390](p4-sheet-dark-390.png)
- [p4-sheet-light-390](p4-sheet-light-390.png)
- [p4-table-dark-500](p4-table-dark-500.png)
- [p4-table-light-500](p4-table-light-500.png)
- [p4-wide-dark-1440](p4-wide-dark-1440.png)
- [p4-wide-light-1440](p4-wide-light-1440.png)
