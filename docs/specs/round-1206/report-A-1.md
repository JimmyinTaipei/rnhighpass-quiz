# A-1 回報：期中期末模式（L5）

> 日期：2026-12-06｜分支：`a-school-plan`（起自 `main` `cf48e30`）｜工作目錄：`../rnhighpass-quiz-d`
> 資料庫：不寫 migration、不改正式庫結構；開發與驗收全程未寫入正式 Supabase

---

## 一、改了哪些檔

- `src/lib/plans.ts`：新增 `SchoolPlan`／`SchoolPlanScope` 型別、上限常數（`MAX_ACTIVE_SCHOOL_PLANS = 12`）、預設名稱、範圍正規化、跟隨全域／全部梯次解析、`partitionSchoolPlans`（日期排序與過期自動歸類已結束）、`computeSchoolPlanAnalytics`（以 `public/quiz-index.json` 主章欄計算各章完成數與正確率）、章節做題連結產生器 `schoolChapterQuizHref` 與未登入 payload 解析
- `src/lib/guest-plan.ts`：新增未登入本機學校考試儲存（`guest-school-plans:v1`，`useSyncExternalStore` 跨分頁同步），含建立／修改／刪除、12 場進行中上限檢查與過期靜默歸類已結束
- `src/lib/plan-data.ts`：改以單次 `React.cache()` 查詢 `getUserPlans()` 同時讀取國考與學校考試（進行中與已結束），`getActiveNationalPlan()` 改委派共用同一次查詢；純讀取不寫資料庫，過期進行中學校考試在記憶體內先歸類為已結束
- `src/lib/plan-actions.ts`：新增學校考試 server actions：`saveSchoolPlan`（以靜態檔校驗科目與章節、歸檔已過期場次後檢查 12 場上限、過去日期直接存為 `archived`）、`deleteSchoolPlan`、`archiveExpiredSchoolPlans`（靜默批次更新 `status = 'archived'`）與 `syncGuestSchoolPlans`（登入同步未登入本機學校考試並去重）
- `src/components/viewer/ViewerProvider.tsx`：`Viewer` 型別新增 `activeSchoolPlans` 摘要陣列與 `hasExpiredSchoolPlans` 旗標，供科目頁與章節側欄零新增查詢標記目標章節
- `src/app/(site)/api/me/route.ts`：改呼叫 `getUserPlans()`（與原先同樣單次查詢），一併回傳進行中學校考試章節摘要與是否有過期未歸檔場次
- `src/components/plan/PlanLifecycle.tsx`：登入時自動同步未登入本機學校考試並清除暫存；偵測到過期進行中學校考試時靜默呼叫 `archiveExpiredSchoolPlans()`（未登入同步靜默更新 `localStorage`），絕不詢問；「考完了嗎？」提示維持僅套用於國考目標
- `src/components/ui/DeleteMyData.tsx`：「刪除我的所有紀錄」成功後一併清除本機暫存學校考試（`clearGuestSchoolPlans()`）；server 端 `deleteMyData` 原有 `user_plans` 依 `user_id` 刪除已涵蓋 `kind = 'school'` 與 `kind = 'national'`
- `src/components/plan/SchoolPlanForm.tsx`：新增學校考試建立／修改表單（11 科選擇、預設「科目名＋期中考」名稱、沿用刷題頁樣式的章節多選與主章題數、必填考試日期、梯次範圍「跟隨全域範圍／全部歷年」、即時總題數、12 場上限警示、刪除確認對話框）
- `src/components/plan/PlanNewView.tsx`：新增 `/plan/new` 頁首與 `Segmented` 類型切換（護理師國考／學校考試），支援 `?kind=national|school` 與 `?edit=<id>` 修改單場學校考試
- `src/app/(site)/plan/new/page.tsx`：改讀 `getUserPlans()`、`getSubjects()`、`getAllChapters()`（後兩者讀靜態 `meta.json`，零資料庫查詢）並渲染 `PlanNewView`
- `src/app/(site)/chapters/[chapterId]/quiz/page.tsx`：比照 `/quiz/paper/[paper]/[group]` 新增 `?unanswered=1`（只出還沒做過的題；全部做完顯示「這一章都做完了」＋「重做本章全部題目」／「回目標頁」）與 `?return=plan`，`requireUser` 保留所有參數，未帶 `unanswered=1` 時不查作答紀錄
- `src/components/plan/SchoolPlanSection.tsx`：新增 `/plan` 的學校考試分頁內容（進行中卡片依日期近到遠、整體進度與正確率、所選章節各一列附「讀重點」與「做題／重做」、下方「已結束的學校考試」收合區、刪除確認對話框，同時支援登入與未登入）
- `src/components/plan/PlanDashboardView.tsx`：新增 `embedded` 屬性，嵌於 `/plan` 分頁內時改用 `h2` 避免頁面出現兩個 `h1`，修改連結帶 `?kind=national`
- `src/components/plan/PlanHubView.tsx`：新增 `/plan` 統一容器，以 `Tabs` 並列「護理師國考」與「學校考試（N）」，共用單次 `loadIndex()` 並支援 `?tab=` 與 `#school-plan-<id>` 直達
- `src/components/plan/GuestPlanPageView.tsx`：未登入 `/plan` 改同時讀取國考與學校考試本機目標並共用 `PlanHubView`
- `src/app/(site)/plan/page.tsx`：改呼叫 `getUserPlans()` 搭配靜態科目／章節與既有 `getAnswerData()` 渲染 `PlanHubView`；開發環境保留 `?demo-plan=active|unavailable` 並新增 `?demo-plan=mixed`（正式環境無效）
- `src/components/plan/HomePlanCard.tsx`：改呼叫 `getUserPlans()`（取代 `getActiveNationalPlan()`，查詢數不增），依國考與進行中學校考試對應考科篩選 `answerData.states` 傳入 `HomePlanCardView`
- `src/components/plan/HomePlanCardView.tsx`：首頁目標卡支援國考列＋進行中學校考試每場一列「內外 期中考・還有 9 天・已完成 120／310 題」，依日期近到遠最多 3 列、其餘收合；未登入亦同步支援學校考試與統一登入條；空狀態文案改為「設定考試目標，追蹤進度」
- `src/app/(site)/page.tsx`：開發模式預覽新增 `?demo-plan=mixed`（國考＋4 場學校考試含收合列，正式環境無效）
- `src/components/plan/SchoolPlanMarkers.tsx`：新增 `useActiveSchoolChapterMap` 與 `SchoolPlanChapterBadge`（共用 `ViewerProvider`／`localStorage`，零新增查詢）
- `src/components/subjects/ChapterGrid.tsx`：科目總覽頁目標內的章節卡片加「目標」小標記，不改排序、不隱藏
- `src/components/reading/ChapterPicker.tsx`：章節頁側欄目錄目前章節與下拉章節清單為目標內章節加小標記，不改排序、不隱藏

---

## 二、驗收逐項結果

實測環境：Node 22.19.0（`tsx` 純函式對照真實 `public/quiz-index.json` 與 `public/content-data/meta.json`）＋本機 `pnpm dev -p 3200` ＋ 1440×900 Headless Chrome（CDP），全程 Console 錯誤 **0**、Uncaught 錯誤 **0**。

| 驗收項 | 實測方式與指令 | 結果 | 輸出摘要與截圖 |
|---|---|---|---|
| 1. 建 2 場不同科目（內外、藥理）→ 首頁兩列、依日期由近到遠排序 | Chrome CDP（`/plan/new?kind=school` → `/`） | 通過 | 選「內外」自動帶入「內外 期中考」、勾 Ch02＋Ch03 即時顯示 `共 208 題・2 章`（日期 `2026-12-20`）；再建「藥理 期中考」（日期較近 `2026-12-12`、全部歷年）。回首頁顯示兩列且日期近的在前：`藥理 期中考・還有 6 天・共 49 題` → `內外 期中考・還有 14 天・共 208 題`；重整仍保留。截圖：`a1-plan-new-school.png`、`a1-home-guest-schools.png` |
| 2. 做該章幾題 → 數字更新（完成數、正確率、未作答題數） | `npx tsx test_a1_school_plans.mts`（對照真實 `quiz-index.json`）＋ Chrome CDP（`/?demo-plan=mixed`、`/plan?demo-plan=mixed&tab=school`）；真實 OAuth 作答**待線上實測覆驗** | 純函式與畫面通過；登入端到端**待 Opus／使用者實測** | 真實 `07_內外` Ch02（id=412，總 95 題／近 5 年 48 題）與 Ch03（id=413，總 113 題／近 5 年 49 題）：0 作答 → `0/208`；作答 Ch02 近 5 年 3 題（含 1 題重做不重複計）＋舊梯次 1 題＋他科 1 題 → 跟隨全域近 5 年算得 `3/97（100%）`、切全部歷年算得 `4/208（75%）`、固定「全部」場次在近 5 年全域範圍下仍算 `4/208（75%）`。`/chapters/412/quiz?unanswered=1&return=plan` 未登入正確保留參數導回首頁。截圖：`a1-home-mixed.png`、`a1-plan-school-tab.png`、`a1-plan-national-tab.png` |
| 3. 首頁超過 3 場自動收合 | Chrome CDP（12 場進行中＋`/?demo-plan=mixed` 4 場） | 通過 | 12 場時首頁預設只顯示日期最近 3 列＋「顯示其餘 9 場學校考試」鈕，點擊展開 12 列、按鈕改為「收合」；混合預覽 4 場時顯示 3 列＋「顯示其餘 1 場學校考試」。截圖：`a1-home-mixed.png` |
| 4. 改日期為昨天 → 自動移到「已結束」、不詢問 | Chrome CDP（修改「藥理 期中考」日期為 `2026-12-05`） | 通過 | 表單即時提示「這個日期已經過去，儲存後會自動歸類到『已結束』」；儲存後進行中減為 `1／12 場`、該場移入「已結束的學校考試（1 場）」、首頁不再顯示該場，且 `/` 與 `/plan` 皆**未出現**國考「考完了嗎？」詢問條。純函式亦驗 `partitionSchoolPlans` 過期 `active` 自動轉 `archived` 並產出 `expiredActiveIds`，當天日期維持 `active` |
| 5. 建第 13 場被擋＆刪除功能 | Chrome CDP（已滿 12 場進行中再送第 13 場；於 `/plan` 刪除 1 場） | 通過 | 滿 12 場時表單頂端顯示上限警示，強行送出第 13 場停留在 `/plan/new` 並顯示錯誤 `進行中的學校考試最多 12 場，請先刪除不需要的場次再新增`，筆數維持 12；點「刪除」開確認對話框刪除後降為 11 場。server action `saveSchoolPlan` 具完全相同檢查邏輯（先歸檔過期場次再檢查 `< 12`） |
| 6. 科目頁與側欄目標章節小標記 | Chrome CDP（`/subjects/07_內外`、`/chapters/412`） | 通過 | `/subjects/07_內外` 17 章全數維持原順序，僅 Ch02、Ch03 顯示「目標」標記；`/chapters/412` 側欄目錄目前章節顯示「目標」，展開章節下拉清單 17 章原順序保留、Ch02 與 Ch03 顯示目標圖示且維持單行。截圖：`a1-subject-markers.png`、`a1-sidebar-markers.png` |
| 7. 未登入流程完整走一次 | Chrome CDP（無登入態全程操作） | 通過 | 建立 2 場 → 重整仍在 → 首頁與 `/plan` 顯示倒數、題數與「登入後開始記錄進度」→ 科目頁與側欄有標記 → 讀重點開 `/chapters/412?view=map` 正常 → 改日期移至已結束 → 滿 12 場擋第 13 場 → 刪除正常 |
| 8. 「刪除我的資料」確認涵蓋學校考試 | 程式碼檢核 `src/lib/actions.ts:591` 與 `DeleteMyData.tsx` | 通過 | `deleteMyData` 執行 `supabase.from("user_plans").delete().eq("user_id", userId)`（無 `kind` 篩選），會同時刪光 `kind = 'national'` 與所有 `kind = 'school'`（進行中與已結束）；前端同步補呼叫 `clearGuestSchoolPlans()` |

### 截圖清單（電腦版 1440 寬，皆位於 `docs/specs/round-1206/`）

- `a1-plan-new-school.png`：`/plan/new?kind=school` 學校考試建立表單（科目、名稱、章節主章題數、日期、梯次範圍、即時題數）
- `a1-home-guest-schools.png`：未登入首頁目標卡（2 場不同科目學校考試依日期排序＋登入引導）
- `a1-home-mixed.png`：首頁目標卡混合預覽（國考列＋3 列學校考試進度條＋「顯示其餘 1 場學校考試」收合鈕）
- `a1-plan-school-tab.png`：`/plan`「學校考試」分頁（整體進度、各章完成數／正確率、「讀重點」「做題／重做」、已結束收合區）
- `a1-plan-national-tab.png`：`/plan`「護理師國考」分頁（確認既有國考進度與考卷方格無回歸）
- `a1-subject-markers.png`：`/subjects/07_內外` 科目頁（Ch02、Ch03「目標」標記，原順序未變、無隱藏）
- `a1-sidebar-markers.png`：`/chapters/412` 閱讀側欄與展開章節下拉選單（目標章節小標記，原順序未變）

---

## 三、靜態檢查結果

1. **`npx next typegen && npx tsc --noEmit`**：通過（**0 錯誤**）
2. **`pnpm lint`**：通過（**0 錯誤、0 新增警告**；僅剩既有 `scripts/table-merge.mjs` 1 warning）
3. **`node scripts/check-ui.mjs`**：通過（**全部項目 0 增加**）
   ```text
   UI system 護欄(目前／基準)
        21 / 21    .tsx 內的色碼
         7 / 7     任意字級 text-[…]
        94 / 94    Tailwind 預設字級(text-xs／sm／lg／xl…)
         6 / 6     預設或任意圓角(rounded、rounded-md、rounded-[…]…)
         1 / 1     shadow-*(不含 shadow-pop、shadow-none)
        27 / 27    Tailwind 預設色盤(含 white、black)
         3 / 3     引用 src/lib/ui.ts 的按鈕字串
         0 / 0     <div onClick>、<span onClick>
   沒有增加
   ```
4. **`node scripts/supabase-usage-audit.mjs --strict`**：通過（exit 0；內容表 **0**、未分類 **0**；`user_plans` 共 17 處全數歸類為個人資料表；`src/lib/data.ts` 0 行變動）
5. **環境收尾**：已關閉 port 3200 開發伺服器、刪除 `rnhighpass-quiz-d/.next`

---

## 四、3,000 位使用者時的讀寫量估算

假設 3,000 位活躍註冊使用者，每人平均同時維護 3–4 場進行中學校考試、每學期累計約 8–10 場（上限進行中 12 場），每日開啟網站／主要頁面約 10 次：

| 項目 | 單次／每人量 | 3,000 人估算 | 說明 |
|---|---|---|---|
| **資料儲存（`user_plans`）** | 約 0.5 KB／列（含索引），每人 10 列 ≈ 5 KB | 約 **15 MB**（即使每人 20 列仍約 30 MB） | 遠低於 Supabase 免費方案 500 MB 上限（目前全庫 17 MB） |
| **讀取次數（請求數）** | `/`, `/plan`, `/plan/new`, `/api/me`, `/subjects/[id]`, `/chapters/[id]`：**淨新增 0 次**；`/chapters/[id]/quiz?unanswered=1`：1 次既有 `getAnswerData()` | 每日約 **0 次新增頁面查詢**＋約 3,000–6,000 次進章節未做題查詢 | `getUserPlans()` 取代原先 `getActiveNationalPlan()`（同為單次 `user_plans` 索引查詢）；科目頁與側欄直接讀 `ViewerProvider` 的既有 `/api/me`，不新增任何 DB 查詢；題數與章節歸屬全讀靜態 `quiz-index.json` 與 `meta.json` |
| **額外讀取流量（Egress）** | `user_plans` 多回傳 3–12 筆學校考試列 ≈ **1–2 KB**／次 | 3,000 人 × 10 次／日 × 1.5 KB ≈ **45 MB／日**（約 **1.35 GB／月**） | `/api/me` 僅於整頁載入抓一次（SPA 換頁不重抓）；章節做題進度沿用既有 `getAnswerData()` 不重複讀題目表，在免費方案 5 GB／月安全範圍內 |
| **寫入次數** | 建立／修改／刪除每學期約 10–15 次／人；過期自動歸檔每場考試僅觸發 **1 次**批次 `UPDATE` | 3,000 人 × ~18 次／學期 ≈ **54,000 次／學期**（日均約 **300 次**） | GET 渲染全程純讀取不寫資料庫；過期歸檔只在 `/api/me` 偵測到 `expiredActiveSchoolIds.length > 0` 時由 `PlanLifecycle` 執行一次，之後即為 `archived` 不再寫入 |

---

## 五、跟本文件或規格不同的地方與原因

1. **`/plan` 採用「分頁（`Tabs`）」而非上下區塊並列**（規格第五節要求二選一並回報理由）：
   - 國考目標頁內含「整體進度＋5 考科進度條＋14～27 列考卷方格」，實測高度已超過 1,700px；學校考試最多可有 12 場，每場含數個章節列。若採上下區塊堆疊，同時準備國考與期中考的學生每次都得捲過超過一整個畫面才能找到另一邊。
   - 改採 UI system 現成 `<Tabs>` 並列「護理師國考」與「學校考試（N）」，並保留預設智慧落點（只建學校考試時自動停在學校考試分頁；從首頁點單場學校考試帶 `?tab=school#school-plan-<id>` 直達該張卡片），維持一頁只有一個 `h1` 與一顆主按鈕。
2. **過期學校考試的自動歸檔拆成「讀取即時歸類＋生命週期靜默寫入」**：
   - `getUserPlans()` 保持純讀取，不於 SSR GET 期間寫資料庫，但立即將 `examDate < todayTaipeiIso()` 的學校考試歸入 `archivedSchool` 讓畫面當下正確；再由 `PlanLifecycle` 偵測 `viewer.hasExpiredSchoolPlans` 後靜默執行一次 `archiveExpiredSchoolPlans()` 將 DB `status` 改為 `'archived'`（修改表單把日期改成昨天則於 `saveSchoolPlan` 當下直接存成 `archived`）。這樣兼顧零閃爍、無詢問與乾淨的讀寫邊界。
3. **章節全部做完時的「做題」按鈕行為**：
   - `/chapters/[chapterId]/quiz?unanswered=1` 照 `/quiz/paper/[paper]/[group]` 寫法只出未作答題，全做完時顯示「這一章都做完了」＋「重做本章全部題目」／「回目標頁」。
   - 在 `/plan` 上若該章已 100% 完成，按鈕字樣改為「重做」並直接連往不帶 `unanswered=1` 的該章測驗（符合「只出還沒做的優先」，全做完時不必多點一次空狀態）；未做完時為「做題」連 `?unanswered=1`。
4. **側欄目標章節標記的寬度取捨**：
   - 科目頁（`ChapterGrid`）與章節側欄目前章節標題使用「目標」膠囊標記；章節側欄展開後的 240px 寬下拉清單（`ChapterPicker`）改用 14px 目標圖示（附 `title` 與 `aria-label`），避免在窄清單裡把短章名擠成兩行。
5. **未改動 `src/lib/nav-items.ts` 與 `src/app/(site)/me/page.tsx` 的「國考目標」名稱**：
   - 遵守工作環境規則 3（側欄 B、C 兩線都會動），避免跨線合併衝突；是否改名交由下方第六節決定。

---

## 六、需要 Opus 或使用者決定的事

1. **側欄與「我的」頁入口名稱**：目前側欄（`src/lib/nav-items.ts`）與「我的」頁（`src/app/(site)/me/page.tsx`）連結 `/plan` 的文字仍是「國考目標」，而 `/plan` 頁內標題已改為「考試目標」。待 B、C 線合併完畢後，是否要統一改名為「考試目標」或「我的目標」？
2. **上線後以真實 Google 帳號補驗的端到端清單**（因開發期不寫入正式 Supabase）：
   - 登入後新建 2 場學校考試（不同科目、一跟隨全域、一全部歷年）→ 驗證寫入 `user_plans`（`kind = 'school'`）與首頁排序
   - 點「做題」實際答完該章幾題 → 回到首頁與 `/plan` 驗證完成數、正確率與未作答數即時更新，做完該章後顯示「已完成」
   - 改其中一場日期為昨天 → 驗證 DB `status` 變 `archived`、移到「已結束」且不彈「考完了嗎？」
   - 未登入先建 1 場學校考試再登入 → 驗證自動同步進帳號並清除 `localStorage`
   - 執行「刪除我的所有紀錄」→ 驗證國考與學校考試皆清空
