# 33b-1 返回時保留畫面

- 製作者 Codex（B），程式 commit `e210a57a`，分支 `codex-33b-1` 接 `codex-33b-2`

## 改動檔案

- `src/lib/use-restore-on-back.ts` 共用 hook，由分頁的 `sessionStorage` 儲存最近五個網址，辨別歷史導覽後依序恢復段落、題卡和捲動位置
- `src/components/reading/RestoreOnBack.tsx` 把 hook 限定在閱讀頁的內容區，將還原資料交給題卡
- `src/components/shell/NavHistoryTracker.tsx` 在站內外框辨別 `popstate`，來源頁已卸載時仍能辨認歷史導覽
- `src/app/(site)/chapters/[chapterId]/page.tsx` 接上考點總覽、題目瀏覽與本章比較表區塊
- `src/app/(site)/diseases/[tag]/page.tsx` 接上疾病題目頁並保留現有題組網址
- `src/components/quiz/QuestionCard.tsx` 還原選項、展開詳解和選項順序，沿用原本的作答處理
- `src/components/reading/TopicSection.tsx` 補跨章收錄和相關知識區塊的穩定 ID
- `src/components/reading/ChapterMap.tsx` 為各考點的知識連結區提供穩定 ID
- `src/components/reading/SectionLinks.tsx` 把 ID 套到「還有 N 段」的原生收合區
- `docs/網站/導覽/返回規則.md` 增列支援頁面、還原條件與分頁儲存上限
- `docs/網站/閱讀/章節頁.md` 補章節兩種檢視的返回行為
- `docs/網站/閱讀/疾病索引.md` 補疾病頁的返回行為

## 檢查結果

- `npx next typegen && npx tsc --noEmit` 通過
- `pnpm lint` 通過，保留 `scripts/table-merge.mjs` 的既有未使用變數警告
- `node scripts/check-ui.mjs` 通過，違規數沒有增加，深色模式宣告一致
- `node scripts/supabase-usage-audit.mjs --strict` 通過，靜態內容表查詢 0 處
- `node scripts/docs-sync-check.mjs` 檢查 67 頁、0 項需修正。已更新返回規則、章節頁及疾病索引，並核對腳本列出的其他關聯頁
- 開工時磁碟可用 2.6 GiB，依規格跳過 build。Turbopack 曾因磁碟空間不足停用持久快取，後續本機頁面和瀏覽器驗收完成

## 其他有同類問題的頁面

- 歷年考題瀏覽 `/exams/[paper]/[group]` 的題組已在網址，重新掛載仍會重建逐題選答與單題詳解
- 知識頁 `/learn/[slug]` 的段落考題及頁尾考題由原生區塊與題卡控制，離開後重新掛載會回到預設
- 錯題管理 `/mistakes` 與收藏本 `/favorites` 題目分頁的展開題卡由清單元件管理，重新掛載後回到收合
- 搜尋 `/search` 已有結果展開和捲動位置還原，預覽內的逐題選答和詳解仍是題卡當次畫面狀態

## 用量與交接

- 3,000 人返回頁面，Supabase 新增讀取 0 次、寫入 0 次。還原取瀏覽器分頁資料，正常點選答案的流程照常執行
- 與規格一致，無待決定事項

## 審查

自審，Codex（B），2026-12-12。以未登入的獨立 Headless Chrome 操作本機 3500，390px 為 Chrome 模擬手機寬度

| 規格 | 結果 |
| --- | --- |
| 章節題目瀏覽展開小節、作答，從詳解開表格完整頁再返回 | 通過。皮膚系統 `105-1_BM_001` 的兩層小節、原選項及詳解復原，先收合的本章比較表維持收合，捲動位置為 460 → 460 px |
| 考點總覽的展開與位置 | 通過。從本章比較表完整頁返回後，區塊維持展開，捲動位置為 841 → 841 px |
| 疾病頁的詳解、選項與位置 | 通過。390px 氣喘頁 `105-1_BM_056` 從比較表完整頁返回後還原原選項與詳解，捲動位置為 781 → 781 px |
| 只在歷史返回至同一網址還原 | 通過。Next 站內返回與整頁 `back_forward` 都還原，一般連結再次開同一網址時維持收合且未作答 |
| 只用 `sessionStorage`，最多五個網址 | 通過。依序儲存六個同路徑、不同參數的網址，只保留最近五個 |
| 恢復畫面不重送作答 | 通過。自審確認還原僅使用題卡顯示值，提交作答與方格回報維持在原本的選答事件 |

- 章節題目瀏覽 1440px [離開前](screens-33/33b-1-chapter-before-1440.png)、[返回後](screens-33/33b-1-chapter-after-1440.png)
- 章節考點總覽 1440px [離開前](screens-33/33b-1-chapter-map-before-1440.png)、[返回後](screens-33/33b-1-chapter-map-after-1440.png)
- 氣喘題目頁 390px [離開前](screens-33/33b-1-disease-before-390.png)、[返回後](screens-33/33b-1-disease-after-390.png)
