# 製作回報：`audit-2-quiz-safety`（作答防誤答、防丟成績與快取／身分安全）

> 日期：2026-12-14
> 製作者：Antigravity Neon（B 製作）
> 分支：`audit-2-quiz-safety`（從 `main` `92089eda` 開出，worktree `../rnhighpass-quiz-c`）
> 審查要求：本包牽涉作答、錯題移出、身分驗證與收藏快取管理，**必由 A 獨立審查**；**0 migration**、**未更動 `src/lib/ai/config.ts`**（AI 問答維持關閉）、未 build、未 deploy

---

## 一、改了哪些檔

### 程式與測試修改（32 檔）
- `src/lib/exam-inline-images.ts`（新增）：抽出 C01 行內掃描圖網址（`examImageSrc`、`buildExamImageSrc`）與選項破圖重試狀態純函式（`updateFailedInlineImages`、`retryOptionInlineImages`），供元件與單元測試共用
- `src/components/ui/ExamImage.tsx`：支援 `externalRetry`／`retryAttempt`／`onFailedChange`；`externalRetry` 為 true 時僅顯示純狀態標示（不於選項 radio 內巢狀放 `<button>`）；非選項行內重試鈕補齊 `preventDefault` 與 `stopPropagation`（含 Enter／Space）；新增 `imgRef` 補偵測 SSR 預載即失敗的破圖
- `src/components/mock-exam/RichText.tsx`：新增 `inlineImages` 控制參數透傳 `externalRetry`、`retryAttempts` 與 `onImageFailedChange` 給 `<ExamImage inline />`
- `src/components/ui/primitives.tsx`：`OptionRow` 新增按鈕外同列 `aside` 插槽（不加 `"use client"`，維持 Server Component 相容）
- `src/components/quiz/QuestionCard.tsx`：C01 將選項行內破圖「重試圖片」移至 `OptionRow` 的 `aside`（radio `<button>` 外同列）並阻斷點擊／Enter／Space 冒泡；B02 透傳 `onNotesDirtyChange` 給 `Explanation`；A06 支援 `discarded` 寫入狀態顯示；A07／B18 新增 `onAnswerPersistResult` 於寫入或補送結算後精確區分 `saved`／`saved_late`／`queued`／`failed`／`account_changed`／`discarded`
- `src/components/mock-exam/QuestionView.tsx`：模擬考選項行內圖比照 C01 啟用 `externalRetry`，將「重試圖片」移出 `<label>` 外同列並阻斷冒泡
- `src/components/chain/ChainLink.tsx`：承上題預覽選項列啟用 `externalRetry: true`，消除鎖定按鈕內的巢狀按鈕
- `src/components/notes/NotesProvider.tsx`：`Explanation` 與 `Panels` 支援 `onDirtyChange` 並傳遞給 `QuestionNotes`，讓作答頁同步感知題目筆記未儲存草稿（同題切換詳解／筆記仍保留草稿）
- `src/components/quiz/ChapterQuizRunner.tsx`：B02 全域 `keydown` 排除 `e.defaultPrevented` 與 `[role='tab']`／`[role='tablist']`／`[role='menu']` 內的左右鍵事件，且點擊上一題／下一題、橫滑手勢、原生題號選單、作答情形題號格、承上題跳轉與交卷前共用 `DiscardDraftDialog` 檢查筆記草稿（離開確認框與瀏覽器返回亦納入未儲存草稿保護）；A07／B18 移除 `submitPicked` 提早發出的移出 toast，改於 `flush` 與 `ANSWER_OUTBOX_FLUSHED_EVENT` 確認寫入且非 `late` 後才顯示移出 toast 並標記 `saved`（`late` 記為 `saved_late` 不計入移出數）；A06 處理 `discarded` 狀態且不再重試
- `src/components/notebook/NotebookList.tsx`：A07／B18 錯題管理原地作答改以 `QuestionCard` 的 `onAnswerPersistResult` 顯示確認回饋，離線先提示待同步，確認寫入且非 `late` 才顯示「答對了，這題已移出錯題」
- `src/lib/quiz-resume.ts`：`SavedAnswerSaveStatus` 與 `VALID_SAVE_STATUS` 新增 `"saved_late"`，確保續答快照還原後不把 `late` 舊事件誤當成已移出錯題
- `src/lib/quiz-utils.ts`：`MistakeRemovalCandidate` 納入 `"saved_late"`，確認 `computeRemovedMistakeCount` 只計入 `saveStatus === "saved"`
- `src/lib/answer-outbox.ts`：A06 新增 `"discarded"` 狀態與文案；`submitAnswersChunked` 區分空待送（`status: "idle"`）、全批過期／重置拒收 0 題入帳（`ok: false`、`status: "discarded"`、`retryable: false`）與確認入帳／混合批次（顯示實際成功與略過筆數）；修正 `flushOutbox` 呼叫 `maybeWriteRecordedFlags` 改傳 `accepted`（排除 `ignored` 重置拒收）；`ANSWER_OUTBOX_FLUSHED_EVENT` 補附 `accepted` 與 `applied`（排除 `late`）供前端確認移出
- `src/lib/mock-exam/session.ts`：B05 新增 `isSameFinishedSnapshotWithAnswers` 與 `persistAndVerifyFinishedSession`，重寫交卷快照並回讀核對場次、交卷時間與各題答案
- `src/lib/mock-exam/leave-guard.ts`：`LeaveGuard` 新增選填 `persistBeforeKeep?: () => boolean`
- `src/components/ui/GoogleLoginButton.tsx`：`onBeforeLogin` 支援回傳 `false` 以中止 OAuth 導頁
- `src/components/mock-exam/HomeLink.tsx`：B05 按「保留」離開前先呼叫 `guard.persistBeforeKeep()`；寫入驗證失敗時留在成績頁並切換為「無法寫入本機存檔」對話框，提供「留在成績頁／放棄並離開／重試儲存」
- `src/components/mock-exam/MockExamSession.tsx`：B05 交卷、登入承接與「保留」皆以 `persistAndVerifyFinishedSession` 寫入並回讀驗證；B20 抽出 `submitFinishedSession`（以 `submittingFlagRef` 防重按、`acceptedIdsByFlagRef` 保留已接受題目與原場次時間）並傳遞 `onRetrySave`／`onRetryLocalSave`／`onAbandonAndLeave` 給 `ResultView`；A06 過期／全批拒收回 `discarded` 時停止重送且不寫 `mock-exam:recorded:*` 旗標、不顯示已記錄
- `src/components/mock-exam/ResultView.tsx`：B05 本機存檔失敗時改顯示存檔失敗警訊卡片（「重試儲存」與「放棄並離開」），不再誤導前往登入承接；B20 於 `saveStatus === "failed"` 補上「重試儲存這次成績」按鈕；A06 支援 `discarded` 警示呈現
- `src/lib/viewer-auth.ts`（新增）：A08 純函式 `classifyAuthUserResponse`、`shouldReconcileAiKeyForStatus`、`classifyApiMeHttpResponse`，明確區分 `authenticated`／`unauthenticated`／`unavailable`
- `src/lib/data.ts`：A08 新增 `getCurrentUserStatus()`（以 React `cache` 包裝 `supabase.auth.getUser()` 並捕捉暫時性錯誤）；A09／B16 將 `getFavorites`、`getKnowledgeFavorites`、`getTableFavorites` 改為回傳 `{ ok, items }`，區分空陣列與查詢失敗
- `src/app/(site)/api/me/route.ts`：A08 改用 `getCurrentUserStatus()`，回傳 `authStatus`，遇 `unavailable` 回 HTTP 503（`private, no-store`）
- `src/components/viewer/ViewerProvider.tsx`：A08 `Viewer` 新增 `authStatus`；`/api/me` 回 503／`unavailable`／網路失敗時不呼叫 `reconcileKey(null)` 保留有效 AI 金鑰，並暫停個人操作待恢復後重試
- `src/lib/favorites-state.ts`（新增）：A09／B16 純函式 `mergeFavoriteSets` 與 `hasAnySuccessfulCategory`，僅覆蓋查詢成功類別、失敗類別保留既有同帳號快取並維持 `pending` 樂觀狀態
- `src/lib/actions.ts`：A09 `listFavoriteIds` 改用 `getCurrentUserStatus()` 並逐類回傳 `{ ok, ids }` 與三態 `status`（0 新增查詢）
- `src/lib/notebook-data.ts`：B16 `loadNotebookIndex` 記錄 `favoritesFailed` 旗標
- `src/components/favorites/FavoritesProvider.tsx`：A08／A09／B16 `viewer.authStatus === "unavailable"`、action 回傳 `unavailable` 或例外拋錯時均保留同帳號快取不切訪客；單類失敗僅覆蓋成功類別、保留失敗類別原快取並記錄 `failedKinds`
- `src/components/favorites/FavoritesSnapshotSync.tsx`：B16 支援部分快照（失敗類別傳 `undefined`），不覆蓋失敗類別快取
- `src/components/favorites/FavoriteCount.tsx`：B16 支援 `initialCount: number | null`，失敗且無快取時顯示 `—` 而非假 `0`
- `src/components/favorites/FavoriteLoadError.tsx`（新增）：B16 收藏讀取失敗／驗證暫時失敗原地錯誤卡與 `PartialFavoritesWarning`（提供「重新讀取」同時重刷 client 快取與 RSC）
- `src/app/(site)/favorites/page.tsx`：A09／B16 檢查 `getCurrentUserStatus()` 與三類查詢各自 `ok` 狀態，失敗類別顯示 `FavoriteLoadError` 與重試鈕，不顯示「還沒有收藏」，且僅同步成功類別至 `FavoritesSnapshotSync`
- `scripts/test-audit-2-quiz-safety.ts`（新增）：補齊 A06、A07、A08、A09／B16、B05、C01 共 13 項單元測試

### 文件與截圖
- `docs/網站/作答/國考模擬.md`：同步 B05、B20、A06、C01 行為與對應程式
- `docs/網站/作答/離開與存檔.md`：同步 C01、B02、A06、A07／B18 行為與對應程式
- `docs/網站/複習/錯題管理.md`：同步 A07／B18 錯題移出寫入確認規則與對應程式
- `docs/網站/收藏/收藏本.md`：同步 A09／B16 逐類成功／失敗與保留同帳號快取規則與對應程式
- `docs/網站/基本運作/登入.md`：同步 A08 三態驗證與暫時失敗保留 AI 金鑰規則與對應程式
- `docs/網站/收藏/個人筆記.md`：同步 B02 作答頁左右鍵切詳解／筆記與換題防丟稿規則
- `docs/specs/checklist.md`：第九節第 2 包補寫待審狀態行（不打勾）
- `docs/specs/reports/audit2-c01-1440.png`、`audit2-c01-500.png`、`audit2-b02-1440.png`、`audit2-b02-500.png`、`audit2-b05-1440.png`、`audit2-b05-500.png`：6 張 500／1440 關鍵互動截圖

---

## 二、驗收逐項結果

| 項目 | 驗收方式與結果 |
| --- | --- |
| **C01（選項破圖重試不誤觸作答）** | Headless Chrome 於 `/dev/quiz?chapter=477&q=3`（`105-2_PC_011`）封鎖 `105-2_PC_011_A.png` 實測：`nestedButtonsInRadios: 0`、`retryInsideRadio: false`、`ariaLabel: "重試載入選項 A 圖片（105-2_PC_011_A）"`；點擊、Enter、Space 重試後四個選項 `aria-checked` 均維持 `"false"`（絕不觸發選答），`test-audit-2-quiz-safety.ts`（C01-1／C01-2）通過。截圖：`audit2-c01-1440.png`、`audit2-c01-500.png`（0 溢出） |
| **B02（左右鍵切詳解／筆記不換題＋筆記草稿防丟）** | Headless Chrome 於 `/dev/quiz?chapter=477&q=3&notes=1` 實測：焦點於「詳解」按 `ArrowRight` 切換至「筆記」且停在第 3 題不換題；輸入草稿後切回「詳解」再回「筆記」草稿保留；按「下一題」跳出 `DiscardDraftDialog`（`title: "尚未儲存筆記"`、預設聚焦「繼續編輯」、仍停第 3 題），按「捨棄草稿」後才前往第 4 題。截圖：`audit2-b02-1440.png`、`audit2-b02-500.png`（0 溢出） |
| **B05＋B20（模擬考存檔失敗保護＋成績頁重試）** | Headless Chrome 於 `/mock-exam/114-3/FA` 作答後模擬 `localStorage.setItem` 拋 `QuotaExceededError` 交卷實測：成績頁改顯示「無法寫入本機存檔，暫時不能前往登入承接」與「重試儲存／放棄並離開」（不顯示誤導的 Google 登入鈕）；按頁首「返回」選「保留」會回讀驗證失敗並留在成績頁彈出「無法寫入本機存檔」對話框；`test-audit-2-quiz-safety.ts`（B05-1）通過；B20 `ResultView` 於 `saveStatus === "failed"` 提供「重試儲存這次成績」鈕並以 `submittingFlagRef` 防重按、保留已接受題目。截圖：`audit2-b05-1440.png`、`audit2-b05-500.png`（0 溢出、0 console error） |
| **A06（過期／拒收模擬考 0 題入帳不顯示已記錄）** | `test-audit-2-quiz-safety.ts`（A06-1～A06-4）通過：空陣列回 `idle`；31 天過期 0 呼叫 `submitFn` 且回 `ok: false, status: "discarded", retryable: false`；全批 `rejected_reset` 回 `discarded` 且 `submitAnswersChunked` 與 `flushOutbox` 皆不寫入 `mock-exam:recorded:*` 旗標；混合批次顯示實際筆數，`duplicate` 視為確認入帳 |
| **A07＋B18（錯題移出寫入確認回饋）** | `test-audit-2-quiz-safety.ts`（A07-1～A07-2）與 `test-quiz-utils`、`test-quiz-resume` 通過：`computeRemovedMistakeCount` 僅計入 `saveStatus === "saved"`，排除 `saved_late`／`queued`／`failed`／`discarded`；`NotebookList` 與 `ChapterQuizRunner` 僅在寫入／補送確認且非 `late` 後顯示「這題已移出錯題」，離線與失敗分別提示 |
| **A08（暫時查不到身分不誤清 AI 金鑰）** | `test-audit-2-quiz-safety.ts`（A08-1～A08-2）通過：`classifyAuthUserResponse` 與 `/api/me` 區分 `authenticated`／`unauthenticated`／`unavailable`（503）；`unavailable` 不呼叫 `reconcileKey(null)` 保留有效 AI 金鑰，僅確認登出或換帳號時清除；`FavoritesProvider` 亦不將 `unavailable` 誤判為登出清除快取 |
| **A09＋B16（收藏部分失敗保留快取與重試）** | `test-audit-2-quiz-safety.ts`（A09-1～A09-2）通過：單類失敗僅更新成功類別、完整保留失敗類別的同帳號快取與 `pending` 樂觀狀態；三類全失敗不重寫 `sessionStorage`；全新帳號三類成功回 `[]` 正常顯示空態；`/favorites` 失敗類別顯示 `FavoriteLoadError` 與「重新讀取」而非「還沒有收藏」 |

### 關聯測試腳本結果（全數通過）
- `scripts/test-answer-outbox.ts`：29/29 通過
- `scripts/test-quiz-utils.ts`：18/18 通過
- `scripts/test-quiz-resume.ts`：10/10 通過
- `scripts/test-mock-exam-guest.ts`：15/15 通過
- `scripts/test-mock-exam-ut1.ts`：5/5 通過
- `scripts/test-account-favorites.ts`：3/3 通過
- `scripts/test-account-guard.ts`：6/6 通過
- `scripts/test-w1-error-marking.ts`：9/9 通過
- `scripts/test-audit-2-quiz-safety.ts`（新增）：13/13 通過

---

## 三、靜態檢查結果

- **`npx next typegen && npx tsc --noEmit`**：通過（0 錯誤）
- **`npx eslint <32 個修改與新增檔>`**：通過（0 error、0 warning）
- **`node scripts/check-ui.mjs`**：通過（所有指標與基準一致，0 新增違規；深色模式兩組宣告一致）
- **`node scripts/supabase-usage-audit.mjs --strict`**：通過（總計 64 處呼叫，內容表 0、個人資料 42、管理 22，白名單外 0，**0 新增查詢**）
- **限制核對**：`git diff --name-only -- src/lib/ai/config.ts database/migrations/ database/d1-notes/migrations/` 輸出為空（0 migration、未觸碰 `src/lib/ai/config.ts`）

---

## 四、3,000 人時的讀寫量

- **Supabase 資料表查詢**：**0 新增查詢**（`supabase-usage-audit --strict` 維持 64 處）。
  - `getCurrentUserStatus()` 以 React `cache()` 包裝，單一伺服器請求內多處呼叫只執行 1 次 `supabase.auth.getUser()`，實際上減少 `/favorites` 等頁重複驗證 Auth 的次數。
  - 收藏失敗重試僅由使用者主動點擊「重新讀取」觸發（3 個既有 ID 查詢），不自動輪詢重試，不會在服務異常時放大流量。
  - A06 過期模擬考（> 30 天）在前端直接攔截並標記 `discarded`，反而省下無效重試請求。
- **Cloudflare D1**：0 變更。

---

## 五、跟規格不同的地方與原因

- 無偏離規格處。
- 額外補強：
  1. **C01 同步涵蓋模擬考作答頁與承上題預覽**：`QuestionView.tsx` 與 `ChainLink.tsx` 一併套用 `externalRetry: true`，確保模擬考 `<label>` 與預覽 `<OptionRow locked>` 也不出現巢狀互動按鈕；`ExamImage.tsx` 補上 `imgRef` 偵測 SSR 預載即失敗的破圖（避免 React hydration 前已觸發原生 `error` 事件導致漏顯破圖重試鈕）。
  2. **A08 連動保護收藏快取**：`FavoritesProvider.tsx` 與 `favorites/page.tsx` 同步辨識 `authStatus === "unavailable"`，避免 Auth 暫時異常時把使用者誤判為訪客並清空 `sessionStorage` 收藏快取。
  3. **A06 補齊 `flushOutbox` 路徑**：修正 `runFlushOutbox` 呼叫 `maybeWriteRecordedFlags` 改傳 `accepted`（原本傳入含 `rejected_reset` 的 `settled`），徹底阻斷過期／重置拒收寫入 `mock-exam:recorded:*` 旗標。

---

## 六、需要 Opus 或使用者決定的事

- 無阻塞決策項。本包牽涉作答狀態、錯題移出、身分驗證與收藏快取管理，請 **A 獨立審查**後決定合併。

---

## 七、`docs-sync-check` 輸出與已更新的說明頁

- 執行 `node scripts/docs-sync-check.mjs`：退出碼 0（既有 14 份知識庫 C2 文件缺少對應程式，本批無新增）。
- 已同步更新說明頁（於 `docs-sync-check` 皆標示「已更新」）：
  - `docs/網站/作答/國考模擬.md`
  - `docs/網站/作答/離開與存檔.md`
  - `docs/網站/複習/錯題管理.md`
  - `docs/網站/收藏/收藏本.md`
  - `docs/網站/基本運作/登入.md`
  - `docs/網站/收藏/個人筆記.md`
- 跨頁面功能未增減支援頁面，各說明頁的「支援的頁面」表無須增刪。

---

## 審查

- **審查人**：A（2026-12-14，獨立審查）
- **結論**：**通過，已合併 `main`（`4a81ef70`）**
- **逐項結果**：
  1. **C01（選項破圖重試不誤答）**：通過。`OptionRow.aside` 移出 radio 外同列並阻斷冒泡，`audit2-c01-1440.png` 驗證零巢狀按鈕、零誤答。
  2. **B02（左右鍵切詳解／筆記不換題＋換題防丟稿）**：通過。`audit2-b02-1440.png` 確認換題前跳共用 `DiscardDraftDialog`。
  3. **B05＋B20（模擬考存檔失敗保護＋重試）**：通過。`persistAndVerifyFinishedSession` 寫入回讀驗證，`audit2-b05-1440.png` 確認失敗時不誤導去登入並提供重試／放棄。
  4. **A06／A07＋B18／A08／A09＋B16**：通過。三態驗證（503 `unavailable`）、逐類收藏快取合併、過期模擬考 `discarded` 與錯題移出寫入確認皆具 13 項單元測試覆蓋；確認 `src/lib/ai/` 0 異動。
