# R3 正式章節就地練與續讀

12-20 Astra，分支 `astra-cr-r3`，基底 main `fa7161d2`，程式 `36c85ad4`。待 A 審，未合併、未部署、無 migration。公開清單仍為空。390、403 依 DATA-2 維持 DEV 停寫，只留頁首預覽提示，移除精選題的不記錄標示。沿用 R2 原段與讀序，沒有另寫第二份正文。

## 第五節驗收

- `node scripts/check-chapter-reading.mjs --baseline` 通過 26 章，1,860＋543 次收錄，聯集 2,182 題，316 引用、CBC 三錨七表可解析。放行 0 章。390 全章 62＋8、評估 18＋3、表單 0＋1，403 為 43＋1。沿用 1、3、2、4、5、6 讀序與零題節。
- `node scripts/test-chapter-reading.mjs` 36 過，`node scripts/test-chapter-reading-access.mjs` 12 過。含撤章、版本、同名段及表格。Ch16 束帶 3 題優先連原篇 `bandaging#triangle-binders`，重跑 `node scripts/chapter-section-map.mjs` 後 801 節只變動此鍵。
- `node scripts/test-chapter-answers.mjs` 9 過。測登入等待、訪客、只看答案、跨秒連按、換帳、待送與失敗重掛、離線原鍵補送、缺 RPC、正式不會、兄弟與主跨重疊、04→06→09、學校全歷年與全域近十年。替身以 105-2_FA_012 驗 012 一格，活動及累錯各加一。已確認才可重練，同秒仍鎖。保證限章內同次操作。
- Node 22 加 `--experimental-strip-types` 跑 scripts/test-answer-outbox.ts 29 過、test-account-favorites.ts 3 過、test-archived-plan.ts 1 過。test-highlights-anchor.ts 加副檔名解析 hook 8 過。
- 本機假 Auth、D1 與事件服務，未連正式庫。`pnpm build` 2,243 頁，8 個 CSS 警告。`node scripts/test-chapter-reading-http.mjs --shots --r3` 驗 390、403 私稿及 391 空稿，HTML、RSC、分段拒絕與停寫，亮暗桌機及手機、表格放大、返回。指定題排除後補一張，切 reveal 保留 hash，關閉回原範圍，跨章關閉、非本章、重複 focus、360 放大字、390、430、鍵盤、桌機無溢位。建置及這輪截圖早於最後返回快照與文案微調。
- `node scripts/test-chapter-reading-http.mjs --r3 --fixture` 以隔離副本開正式分支，使用公開題號和節標，沒有私稿段落。390 初始 0 卡，開一題、看解答、錯答連按、收合、題組、上一頁回到 7297，1 卡、1 事件、0 待送。展開前無留言計數或筆記摘要。展開後該題一次計數，揭答一次摘要，進題組另批次取數。
- 同機 Next dev 未壓縮回應 bytes，欄位為 HTML／RSC。397 舊考點 909384／433381，題組 2388742／815343，正文測試 147970／87165。400 舊考點 182882／93805，題組 445322／160155，正文測試 125659／69808。正文不含全卷詳解。這些數字不能推算 101 段真稿成本。
- `pnpm lint` 0 錯，舊警告 e3-zero-check 4、table-merge 1。`npx tsc --noEmit`、`node scripts/check-ui.mjs` 通過。`node scripts/supabase-usage-audit.mjs --strict` 64 處，內容 0、個人 42、管理 22。docs-sync-check 85 頁，原有 c3-30-gemini、c3-community-gemini、c3-gemini-技能三頁缺對應程式。更新 13 頁見下。

## 3,000 人與放行限制

純讀新增 S／D 查寫 0，續讀各 10 次共 3 萬次裝置更新。每人實答 2 題約 6,000 次事件 RPC，卷及活動合計約 12,000 列次，錯題共用卷狀態。看答案 0 事件。每天各開 30 個單批題區約 9 萬次留言計數，每批至多 100 題。首次揭答每人 10 頁最多 3 萬次筆記摘要。各取三表收藏一次 9,000 讀，各切換一次 3,000 變更。驗權、重試及既有背景同步另計。

請 A 或非製作者複核送答與補送。未達整體放行門檻，尚缺 397／400 真稿長章比較、搜尋／錯題／收藏／歷年卷各來源全程走站、壞 hash 全矩陣、真帳號筆記留言異動、H1 暫停占用與單筆回收、跨分頁完整學校情境及 6–8 人走站。站長確認樣章後才另案開放。

最後一輪隔離站複測通過。397 直達 115-3_FA_013，舊 quiz 約 8.14 秒、正文舊書籤轉定位約 4.54 秒，兩者 240 卡，1.2 秒後位置偏移 0 px。單次量測含腳本等待，無法當成真稿效能結論。

## 截圖

- [cr-r3-cross-360.png](cr-r3-cross-360.png)
- [cr-r3-dev-390-light-answer.png](cr-r3-dev-390-light-answer.png)
- [cr-r3-dev-403-dark-mobile-answer.png](cr-r3-dev-403-dark-mobile-answer.png)
- [cr-r3-dev-empty.png](cr-r3-dev-empty.png)
- [cr-r3-focus.png](cr-r3-focus.png)
- [cr-r3-long-legacy.png](cr-r3-long-legacy.png)
- [cr-r3-long-reading.png](cr-r3-long-reading.png)
- [cr-r3-peek-390.png](cr-r3-peek-390.png)
- [cr-r3-practice.png](cr-r3-practice.png)
- [cr-r3-return-430.png](cr-r3-return-430.png)

## 異動與同步文件

- `content/knowledge/chapter-section-overrides.json`　束帶先連三角巾原段
- `docs/網站/作答/立即對答與交卷後對答.md`　說明就地選答與看答案
- `docs/網站/作答/離開與存檔.md`　說明暫存和原鍵重試
- `docs/網站/同步/只存這台裝置的資料.md`　列出續讀與分頁快照
- `docs/網站/同步/跟帳號走的資料.md`　說明帳號作答資料
- `docs/網站/基本運作/未登入能做什麼.md`　標明訪客練習限制
- `docs/網站/基本運作/架構.md`　更新正式與預覽分流
- `docs/網站/導覽/返回規則.md`　補指定題和返回
- `docs/網站/收藏/個人筆記.md`　補正式卡片筆記入口
- `docs/網站/收藏/題目留言.md`　補同題共用留言
- `docs/網站/目標/學校考試.md`　補學校連讀範圍
- `docs/網站/總覽.md`　同步入口說明
- `docs/網站/閱讀/章節頁.md`　說明正文、題組和精選
- `docs/網站/題目/題數口徑.md`　補集合口徑
- `scripts/lib/chapter-answer-shots.mjs`　驗快速連按、返回和直達
- `scripts/lib/chapter-public-fixture.mjs`　隔離公開路徑測試，不帶私稿
- `scripts/lib/chapter-reading-d1-fixture.mjs`　模擬唯讀額度查詢
- `scripts/lib/chapter-reading-shots.mjs`　更新預覽截圖與斷言
- `scripts/test-account-favorites.ts`　讓 Node 測試載入題庫索引
- `scripts/test-chapter-answers.mjs`　覆測送答、清理、聯集與連讀
- `scripts/test-chapter-reading-http.mjs`　本機事件替身和路由驗收
- `src/app/(site)/chapters/@tree/[chapterId]/page.tsx`　側欄同範圍取題號
- `src/app/(site)/chapters/[chapterId]/page.tsx`　分流正文與例外單卡
- `src/app/(site)/chapters/layout.tsx`　跨檢視保留章級狀態
- `src/app/api/chapter-reading/[chapterId]/[sectionKey]/route.ts`　按需讀精選與關聯資料
- `src/components/home/use-continue-candidate.ts`　首頁續讀依帳號
- `src/components/plan/SchoolPlanSection.tsx`　從考試建立連讀
- `src/components/quiz/QuestionCard.tsx`　受控卡保留揭答、登入與重試
- `src/components/reading/ChapterActions.tsx`　跨章選項進網址
- `src/components/reading/ChapterAnswerProvider.tsx`　章級唯一提交與返回
- `src/components/reading/ChapterMap.tsx`　舊考點保留範圍
- `src/components/reading/ChapterNext.tsx`　依考試或科目取下一章
- `src/components/reading/ChapterPassage.tsx`　追蹤原段位置
- `src/components/reading/ChapterPractice.tsx`　展開才掛一般題卡
- `src/components/reading/ChapterReader.tsx`　題組連結與換版回退
- `src/components/reading/ReadingControls.tsx`　書籤、題號與焦點
- `src/components/reading/RestoreOnBack.tsx`　節流記錄續讀
- `src/components/reading/SittingFilterBar.tsx`　切換梯次保留範圍
- `src/components/reading/TopicSection.tsx`　主跨共用受控卡
- `src/components/reading/TopicTree.tsx`　同步側欄題數
- `src/components/reading/ViewControls.tsx`　揭答保留定位
- `src/components/subjects/ContinueReading.tsx`　續讀依帳號
- `src/components/subjects/ContinueSubject.tsx`　科目入口重設考試
- `src/components/subjects/SubjectLink.tsx`　同科讀取個人位置
- `src/components/ui/DeleteMyData.tsx`　清除舊帳號畫面
- `src/data/knowledge/chapter-section-map.json`　重建單一束帶對照
- `src/lib/actions.ts`　移除舊 RPC 降級
- `src/lib/answer-grading.ts`　辨識事件服務不可用
- `src/lib/answer-outbox.ts`　缺 RPC 轉失敗待手動重試
- `src/lib/chain-store.ts`　清承上題、種子與堆疊
- `src/lib/chapter-reading/access.ts`　共用已核對清單
- `src/lib/chapter-reading/answers.ts`　同步鎖、待送與回執
- `src/lib/chapter-reading/preview.ts`　正式分段與範圍交集
- `src/lib/data.ts`　傳題號供導覽去重
- `src/lib/logout-cleanup.ts`　清分頁快照
- `src/lib/plans.ts`　組學校章節網址
- `src/lib/reading-nav.ts`　側欄共用聯集
- `src/lib/reading-position.ts`　分帳號位置和學校順序
- `src/lib/topic-tree.ts`　父子集合去重
- `src/lib/use-restore-on-back.ts`　指定錨點優先
