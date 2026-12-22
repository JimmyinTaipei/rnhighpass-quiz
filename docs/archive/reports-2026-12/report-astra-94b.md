# 94b　章首、考題與分科入口

12-21 Astra，從 astra-reader-94a 的 5e15065e 接續，程式提交 46c95a11，待 A 與使用者審核。未合併、推送或部署。

## 01、04、08、09、11、13　頁面操作

- 讀本與考題共用章名、可點科名和知識頁工具列。390 寬時科名下一行靠右，依序為旗子、本章筆記、星星。舊考點共用同一章首。用訪客身分點回報和筆記都見登入提示，題卡保留原操作。整章筆記用既有 kb 類別，和收藏都用 `chapter-390`。在讀本內仍可從本章筆記進段落總覽。記憶體 SQLite 測試涵蓋存取、科目、無效章號與跨帳號隔離。
- 看考題移除第二條返回列。從 `/chapters/390?view=quiz&readFrom=6006&xchap=1#topic-6006` 觸控共同返回，實到 `/chapters/390?xchap=1#cr-390-section-t-6006-questions`，原節考題框 top 475.52px，在畫面內。來源取自章節資料，保留題卡出處。
- 390 讀本的本章考題框列主章 62 題，另註跨章 8 題。右側依序看考題、實色刷本章，兩個按鈕同高 32px，上下各擴 8px。兩個模式都將含跨章緊接梯次，匯出 PDF 在手機範圍列下方靠右，桌機在右端。題數、趨勢與作答計算沿用原邏輯。
- 實際勾含跨章、變更起始梯次，再開頂欄目錄切章，落在 `/chapters/391?from=110-1&xchap=1&view=quiz`。另以 390 看考題帶入舊參數 legacy=1 與 reveal=1，點讀本章後為 `/chapters/390?from=110-1&to=115-1&xchap=1`。主章 39 題、跨章 5 題。實取連結如下。

|動作|href|
|---|---|
|看考題|`?view=quiz&xchap=1&from=110-1&to=115-1`|
|刷本章|`/chapters/390/quiz?xchap=1&from=110-1&to=115-1`|
|匯出 PDF|`/print/questions?source=chapter&chapter=390&xchap=1&from=110-1&to=115-1`|

- 摘要與目錄使用「重點摘要」，後續第一大節仍為「一、」。章節「本節練習」實際展開並切換「看答案」。知識維持原編號與「本段練習」，兩邊共用「小測驗／看答案」。未修改題庫與答題紀錄。

## 10　公開狀態與實際目的地

以伺服器既有公開可讀結果逐章決定。科目頁先讀所有章卡的名稱與 href，再點頁首、回到科目檢查續讀。社區、產科、兒科再從考題頁操作檢視切換、用瀏覽器返回考題。以下是未登入結果。

|狀態與樣本|首章、章卡與實際 href|點入、返回後續讀|看考題模式切換與返回|
|---|---|---|---|
|全公開 11_社區 15 章|從 Ch01 開始讀，15 張讀本章，首章 `/chapters/472`|正式讀本，繼續讀 Ch01 緒論與衛生行政體系 `/chapters/472#cr-intro`|讀本章 `/chapters/472` → 正式讀本 → 返回看考題|
|全公開 08_產科 13 章|從 Ch01 開始讀，13 張讀本章，首章 `/chapters/428`|正式讀本，繼續讀 Ch01 緒論 `/chapters/428#cr-intro`|讀本章 `/chapters/428` → 正式讀本 → 返回看考題|
|全公開 05_基護 18 章|從 Ch01 開始讀，18 張讀本章，首章 `/chapters/385`|正式讀本，繼續讀 Ch01 緒論 `/chapters/385#cr-intro`|另測 390 的模式、來源與範圍|
|全公開 06_行政 8 章|從 Ch01 開始讀，8 張讀本章，首章 `/chapters/403`|正式讀本，繼續讀 Ch01 緒論與管理理論 `/chapters/403#cr-intro`|另測 403 桌機讀本|
|未放行 09_兒科 18 章|看 Ch01 考點，18 張看考點，首章 `/chapters/441?view=map&legacy=1`|考點總覽，續看考點 Ch01 緒論，網址相同|手機「考點」、完整「考點總覽」，同一 href → 舊考點 → 返回看考題|
|部分放行測試資料，章 1 公開|讀本章 `/chapters/1?from=110-1&to=114-1&xchap=1#cr-intro`|路由 public_reading，正式讀本|與公開組共用判斷|
|同組章 2 未放行|看考點 `/chapters/2?view=map&legacy=1&from=110-1&to=114-1&xchap=1`|路由 legacy，考點總覽|與未放行組共用判斷|

目前無混合科實例，最後兩列用記憶體測資直接檢驗文字、href、解析後的渲染模式，未偽造正式頁面。另驗私稿存在但無預覽權時維持舊入口，管理員預覽維持停寫。保留舊網址與其他頁面的考點用語。

## 測試與讀寫

- `node scripts/test-reader-header.mjs --base http://localhost:3500 --out docs/specs/reports` 使用 shot.mjs 的獨立 Chrome、390×844 CDP 觸控、1440×900 桌機、深淺色、1024 側欄開合與 700 容器。25 個情境通過，未見水平溢出、主控台錯誤或例外。截圖左下可能有 Next 開發標記。
- `node --test scripts/test-chapter-reading{,-r4,-r6,-r7,-access}.mjs scripts/test-notes-targets.mjs scripts/test-reader-entry.mjs` 共 99 項通過。舊 U2-c1 的限制測試固定在測試環境關閉 AI，避免隨正式開關變動，未更動產品設定。Node 提示 TS 模組類型與 SQLite 實驗功能。
- `pnpm lint` 0 錯誤、既有 13 警告（.review/shot-run 8、e3-zero-check 4、table-merge 1）。`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict` 通過。Supabase 稽核維持 9 檔 64 處，內容表 0。
- `node scripts/docs-sync-check.mjs --base main` 結束碼 0，85 頁，既有 c3-30-gemini、c3-community-gemini、c3-gemini-技能缺對應程式。同步章節頁、匯出 PDF、個人筆記支援頁、返回規則。
- 3,000 人只瀏覽、切模式或切章，相對既有頁面新增 Supabase、D1 自動查詢與寫入均為 0。章號驗證取靜態資料。讀本沿用原本筆記摘要，看考題延後到主動開筆記才讀。若 3,000 位有權限者各在考題頁首次開本章筆記一次，按原服務的摘要與內容各一查，約 6,000 次 D1 查詢，開啟不寫入，後續編輯依原操作計。沒有新增 SQL、資料表或 migration。

在 46c95a11 另以 test-reader-navigation.mjs 重測四個手機情境，保留 94a 原截圖。390 讀本第三列 Y 1211、top 65.05，半頁 Esc 前後 Y 都是 1541。考題第三列 Y 2353、top 64.88，半頁 Esc 前後 Y 都是 1270。題卡星號命中 48px。知識與舊考點同樣通過，四個情境無瀏覽器例外。

## 差異、風險與待審

- 本機 D1 缺少 comments 表，伺服器記錄 commentCounts 讀取錯誤，未驗證留言計數，依交辦未建表或執行 migration。調試時曾見一次非預期伺服器回應及章首 React key 警告，修正章首插槽鍵後，最終 25 個情境與 4 個回歸案例的 Chrome 主控台皆未再出現。

- 沿用章首元件也涵蓋舊考點。整章筆記沿用 kb 權限，考題頁初次開筆記前不預取數量。請 A 複核此互動與舊網址相容性。未動第 12、14、15 項，沒有其他待定規格。
- 登入僅模擬本機 /api/me 並攔截非 GET，未取得真實帳號收藏快照，星號可能顯示載入中。未實測正式登入、管理員私稿畫面、真機、PDF 產出、刷題交卷與帳號寫入。刷題及 PDF 核對實際 href，未送出任何回報。

## 變更清單

- `docs/網站/導覽/返回規則.md`　同步操作說明
- `docs/網站/收藏/個人筆記.md`　同步操作說明
- `docs/網站/閱讀/匯出PDF.md`　同步操作說明
- `docs/網站/閱讀/章節頁.md`　同步操作說明
- `scripts/test-chapter-reading-r7.mjs`　檢查新共用章首的筆記與收藏
- `scripts/test-notes-targets.mjs`　測整章筆記和帳號隔離，固定既有權限測資
- `scripts/test-reader-entry.mjs`　三態及範圍回歸
- `scripts/test-reader-header.mjs`　Chrome 觸控與截圖
- `src/app/(site)/chapters/[chapterId]/page.tsx`　共用章首與調整範圍、來源及模式
- `src/components/learn/QuestionList.tsx`　統一看答案
- `src/components/notes/NotesProvider.tsx`　共用既有快取與按需載入
- `src/components/reading/ChapterActions.tsx`　調整實色刷題與匯出按鈕
- `src/components/reading/ChapterPicker.tsx`　保留範圍、模式與跨章
- `src/components/reading/ChapterPractice.tsx`　統一本節練習模式
- `src/components/reading/ChapterReader.tsx`　標題、摘要與考題框
- `src/components/reading/ChapterTools.tsx`　共用章首與筆記入口
- `src/components/reading/SittingFilterBar.tsx`　範圍與匯出位置
- `src/components/reading/ViewControls.tsx`　依可讀狀態切換目的地
- `src/components/shell/BackOverride.tsx`　在章節註冊及清除來源連結
- `src/components/subjects/ChapterGrid.tsx`　依章節權限決定章卡與續讀
- `src/components/subjects/ContinueSubject.tsx`　文案、目標與來源一致
- `src/lib/chapter-reading/policy.ts`　科目與考題頁共用逐章分流與範圍白名單
- `src/lib/notes/origins.ts`　章節筆記出處
- `src/lib/notes/targets.ts`　檢查章節筆記靜態目標
- `src/lib/use-back-link.ts`　來源優先時回原節並保留位置

## 截圖

- [astra-94b-change](astra-94b-change.png)
- [astra-94b-closed](astra-94b-closed.png)
- [astra-94b-dark](astra-94b-dark.png)
- [astra-94b-flag](astra-94b-flag.png)
- [astra-94b-login](astra-94b-login.png)
- [astra-94b-narrow](astra-94b-narrow.png)
- [astra-94b-open](astra-94b-open.png)
- [astra-94b-practice](astra-94b-practice.png)
- [astra-94b-quiz-428](astra-94b-quiz-428.png)
- [astra-94b-quiz-441](astra-94b-quiz-441.png)
- [astra-94b-quiz-472](astra-94b-quiz-472.png)
- [astra-94b-quiz](astra-94b-quiz.png)
- [astra-94b-range](astra-94b-range.png)
- [astra-94b-read-428](astra-94b-read-428.png)
- [astra-94b-read-441](astra-94b-read-441.png)
- [astra-94b-read-472](astra-94b-read-472.png)
- [astra-94b-reader](astra-94b-reader.png)
- [astra-94b-source](astra-94b-source.png)
- [astra-94b-subject-385](astra-94b-subject-385.png)
- [astra-94b-subject-403](astra-94b-subject-403.png)
- [astra-94b-subject-428](astra-94b-subject-428.png)
- [astra-94b-subject-441](astra-94b-subject-441.png)
- [astra-94b-subject-472](astra-94b-subject-472.png)
- [astra-94b-tools](astra-94b-tools.png)
- [astra-94b-wide](astra-94b-wide.png)
