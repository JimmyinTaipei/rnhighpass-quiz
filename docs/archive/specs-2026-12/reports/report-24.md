# 批次 24 回報（Sonnet high）

分支：`b24a-0025-fix`（從 main）→ `b24b-home-dashboard`（從 24a）。兩包各自 commit，**未合併、未部署、未碰 Supabase**。

## 要先知道的三件事

1. **已登入版首頁沒有用真帳號跑過**（我不能登入）。已登入的資料串接（`HomeLoggedIn`）只過 tsc／eslint／audit；畫面是用 `?demo-dashboard=1` 假資料驗證。合併後請用真帳號看一次首頁（今天做這些的三列、數字卡、弱點章節）。
2. **0026 還沒套用**：`test_0026` 只在 PGlite 跑過（5 組全過、變異測試會失敗），正式庫要套用前後各跑一次，由 Opus 在使用者同意後做。0026 未套用時，管理頁「使用」分頁隱藏新數字卡（不報錯）。
3. 卡片底色用 **`bg-card/94`，不是規格範例的 `/80`**：我算過夜晚天空（`#121E3A`）上 `text-ink-muted` 在 85% 只有 3.9:1、92% 是 4.52:1、94% 約 4.7:1，要過 WCAG AA 只能這麼不透明。模糊仍在，材質感還在。

## 24a　0025 小修

### 改了哪些檔

- `database/migrations/0026_admin_login_only.sql`：新 function `admin_login_only_users()`，回一個整數＝`user_activity` 與 `user_last_visit` 都沒有列的帳號數；規則同 0025（先 `assert_admin()`、只回彙總、`security definer`、固定 `search_path`、revoke public／anon、grant authenticated、只讀）；**沒有動** `admin_inactivity_buckets()`
- `database/migrations/test_0026_admin_login_only.sql`：5 組測試（非管理員 42501、數字用前後差判斷、回傳型別只有 integer、anon 無 execute＋實際呼叫被擋、唯讀交易能呼叫）
- `src/lib/data.ts`：`getAdminUsage` 多叫一次 `admin_login_only_users`；出錯（沒套用）或不是數字就回 `null`，**不併進 `firstError`**
- `src/lib/admin-stats.ts`：新常數 `NEVER_USED_BUCKET`
- `src/components/admin/AdminAnalyticsView.tsx`：「最後活躍距今」長條圖濾掉「從沒用過」，下方多一張 `StatTile`「只登入、沒用過 N 人」；`loginOnly === null` 時不畫
- `src/app/(site)/admin/analytics/page.tsx`、`src/app/(site)/dev/admin-analytics/page.tsx`：傳 `loginOnly`（dev 頁預設 23，`?loginonly=0` 看隱藏的樣子）
- `docs/archive/docs-2026-12/database-migrations.md`：加 0026 一列（未套用 ⬜）

「回報處理完」維持 `resolved`＋`wontfix`，沒有改。

### 驗收

PGlite（假 `auth` schema＋真的 `assert_admin`／`taipei_day`）：

```
PASS 1: non-admin gets 42501 (forbidden)
PASS 2: counts accounts with no user_activity and no user_last_visit row only
PASS 3: returns a single integer
PASS 4: anon has no EXECUTE (privilege check and real call), authenticated has it
PASS 5: runs in a read-only transaction
ALL 5 TESTS PASSED — rolling back transaction
```

把測試的預期值改錯（差 2 改成 3）會失敗，確認測試有效。截圖：`screens-24/24a-admin-usage-light-1440.png`（1440×1300，看得到長條圖少一條、下方有數字卡）。

## 24b　首頁 Dashboard

### 改了哪些檔

新增：

- `src/components/ui/dash-card.tsx`：`DashCard`（`bg-card/94`＋`backdrop-blur-md`）、`DashCardTitle`（`href` 時標題旁有 ›、連結用 `::after` 撐滿整張卡，`action` 是右上獨立按鈕）
- `src/components/home/HomeDashboardView.tsx`：`HomeFrame`（標題列＋內容＋頁尾）、`HomeDashboardView`（已登入格子）、`HomeGuestView`（未登入）、`HomeHeader`（左網站名、右日期）、`HomeFooterLinks`
- `src/components/home/HomeLoggedIn.tsx`：已登入資料組裝（`getUserPlans`／`getAnswerData`／`loadDashboard`／`loadReviewSchedule`，全是原本首頁各卡已經在用的）＋載入骨架
- `src/components/home/HomeTodayCard.tsx`：「今天做這些」（① 今天該複習 ② 繼續上次 ③ 弱點加強，沒有的列不顯示；三列都沒有只留「開始讀書」）；未登入版標題改「開始讀書」，底部是 Google 登入＋開始讀書
- `src/components/home/use-continue-candidate.ts`：從舊 `HomeHeroActionsView` 搬出來的「繼續上次」判斷（邏輯沒改）
- `src/components/home/HomeStats.tsx`（數字小卡、近 7 天迷你長條圖）、`HomeWeakCard.tsx`（前 3 章，點了去 `/chapters/{id}/quiz`）、`HomeQuickLinks.tsx`（科目、歷年考題、知識庫、錯題本；未登入第 4 個換比較表）、`ProgressRing.tsx`（目標卡的進度環）

修改：

- `src/components/home/HomeBackdrop.tsx`：改 client component；`data-sky`、星點、只留手機的兩本探頭封面；`?demo-sky=` 只在 `next dev`
- `src/app/globals.css`：`.home-stage`（`clip-path` 把 fixed 背景剪回內容欄，否則會蓋到側邊欄）、`.home-backdrop` 改 `position: fixed`、`--chrome-bottom`（手機底部頁籤）、四個時段的色值、`@property` 讓天空顏色 600ms 漸變、深色模式兩組都加「不套時段、星點隱藏、標題字色回主題色」（check-ui 的深色一致檢查通過）、`prefers-reduced-motion` 加 `transition: none`、手機雲位置調整
- `src/components/plan/HomePlanCardView.tsx`：濃縮成倒數＋進度環；學校考試最多 2 筆，其餘「還有 N 個學校考試」；整張卡可點去 `/plan`；拿掉展開／收合與「繼續」鈕（繼續移到今天做這些）
- `src/lib/plans.ts`：`MAX_HOME_SCHOOL_PLANS_VISIBLE` 3 → 2
- `src/app/(site)/page.tsx`：整頁重排；`?demo-dashboard=1`（與 `?demo-plan=` 併用）；metadata title 改 `{ absolute: "多保命護理測驗" }`（layout 的 template 會再加「｜多保命護理測驗」，不用 absolute 會重複）
- `src/app/layout.tsx` 第 26 行舊名改「多保命護理測驗」
- `src/components/plan/HomePlanCard.tsx`、`src/components/home/FirstVisitCard.tsx`：拿掉 `max-w-md`
- `src/components/dev/UiGallery.tsx`（`/dev/ui` 加 DashCard 展示）、`docs/archive/docs-2026-12/ui-system.md`（新增第十六節「Dashboard 卡片」；第十三節「首頁 Hero 主要動作放左」的例外取消，因為 Hero 已經沒有了）

刪除（已無人引用）：`HomeHeroActions.tsx`、`HomeHeroActionsView.tsx`、`HomeReviewCard.tsx`、`HomeDashboardCard.tsx`

### 規格逐項

| 規格 | 結果 |
|---|---|
| 背景固定、海浪貼畫面底 | ✅ `position: fixed`＋`.home-stage` `clip-path`；沒用 `background-attachment: fixed`。證據：`scroll-mobile-390-top／bottom.png`（捲 0 與 283px）、`scroll-ipad-1180x820-top／bottom.png`（捲 0 與 72px），海浪都在畫面最底、背景沒有跟著動 |
| 手機海浪在底部頁籤上方 | ✅ 新增 `--chrome-bottom`（<md 是 3.5rem＋安全區，md 以上 0） |
| 內容底部留 `--hb-wave-h` | ✅ `HomeFrame` 的 `pb` |
| 卡片材質底、深色對比 | ✅ 見上方第 3 點；深色模式截圖 `home-*-dark.png` |
| 模糊 ≤ 8 張 | ✅ 已登入版剛好 8 張；頁尾用實心底 |
| 漂浮封面不壓在卡片後面 | ✅ 電腦、平板整組拿掉，手機只留從海裡探頭的兩本 |
| 天空四段（台灣時間、伺服器先給 day、600ms 漸變、10 分鐘檢查） | ✅ `useSyncExternalStore`（伺服器快照 `day`）；深色模式不套；reduced-motion 照換不漸變。截圖 `sky-morning／day／dusk／night-1440x900-light.png` |
| 夜晚 10–20 個星點 | ✅ 16 個，位置寫死（不隨機，避免伺服器與瀏覽器不一致） |
| 傍晚、夜晚字色過 AA | ✅ 標題列用 `--hb-ink`：夜晚自動改淺色（`#F4F7FF` 對 `#121E3A` 15.4:1；日期 12.0:1）；傍晚上緣我調淺到 `#C9D7F0`（深藍標題 4.8:1） |
| 大標題縮小靠左、右邊日期 | ✅ |
| 「今天做這些」是主角 | ✅ 一個畫面一顆 primary（第一列），其餘 `soft` |
| 我的目標濃縮、學校考試最多 2 筆 | ✅ |
| 數字小卡沿用已有數字、不新增查詢 | ✅ 作答、正確率、答錯題次；迷你長條圖用 `dashboard.daily`（7 天），一天都沒作答就隱藏 |
| 快速前往 | ✅ |
| 整張卡可點、›、按鈕獨立 | ✅ 見 `DashCardTitle` |
| 未登入版面 | ✅ 左開始讀書大卡（主要鈕右下＋Google 登入、「登入後才會記錄作答與錯題」在旁邊）、右目標（沒有目標就是 `FirstVisitCard`）、下快速前往；被導回登入時提示卡在標題列下方，沒有目標卡，開始讀書卡佔滿一列 |
| 手機單欄順序 | ✅ 今天做這些 → 目標 → 數字（三格一列）→ 快速前往 |
| 不新增 Supabase 查詢 | ✅ `supabase-usage-audit --strict` 通過 |
| 預覽 `?demo-dashboard=1`、`?demo-plan=` | ✅ |

### 頁高（捲動高度，單位 px）

「改前」是**未登入**＋`?demo-plan=mixed`（我不能登入，改前已登入版量不到；已登入版比這個更長，因為多了今天該複習、近 7 天概況兩張卡）。「改後」是 `?demo-dashboard=1&demo-plan=mixed`（已登入）。

| 視窗 | 改前 | 改後 | 結果 |
|---|---|---|---|
| 電腦 1440×900 | 961（捲 61） | **900** | 不用捲 ✅ |
| iPad 直向 820×1180 | 1180 | **1180** | 不用捲 ✅ |
| iPad 橫向 1180×820 | 961（捲 141） | **892** | 捲 72（規格：最多一小段）✅ |
| 手機 390×844 | — | 1127 | 沒有橫向捲動（scrollWidth 390）✅ |
| 未登入 1440×900 | 961 | **900** | ✅ |

截圖對照：`before-home-1440x900-light.png` ↔ `home-1440x900-light.png`；iPad、深色、手機、未登入都在 `screens-24/`。

### 驗收指令

- `npx tsc --noEmit`（含 `next typegen`）：無錯誤
- `pnpm lint`：0 error，1 個舊的 warning（`scripts/table-merge.mjs`）
- `node scripts/check-ui.mjs`：沒有增加（中途有一個 `rounded-t-sm` 增加，已改成 `rounded-t-chip`）；深色兩組一致
- `node scripts/supabase-usage-audit.mjs --strict`：通過
- `scripts/test-*.ts`（Node 22，`--experimental-strip-types`）：全過
- `node --test scripts/lib/*.test.mjs`：52 pass／0 fail
- 4 個時段、3 種視窗的截圖都沒有 console error／exception

### 3,000 人用量

- 首頁：**0 新查詢**。原本四張卡（目標、今天該複習、近 7 天概況、繼續）讀的資料，現在由 `HomeLoggedIn` 一次讀（`getUserPlans`／`getAnswerData` 是 React.cache，同一請求只查一次）；沒有作答紀錄的人還是不會多查。弱點標籤那段（`weakTags`）從首頁拿掉，不再為它算東西
- 管理頁「使用」分頁：多 1 次 `admin_login_only_users` RPC，只有管理員開那個分頁才跑，掃兩張表的主鍵，3,000 人也是毫秒級
- 背景改 fixed 不增加請求；星點、時段純前端

### 跟規格不同的地方

1. 卡片 `bg-card/94`（規格範例 `/80`），原因見上
2. 迷你長條圖與「弱點章節」卡在手機不顯示（規格手機順序只列了今天做這些、目標、數字、快速前往；弱點已在「今天做這些」第 ③ 列）
3. 弱點章節的「去練習」連到 `/chapters/{id}/quiz`（章節測驗），不是章節閱讀頁
4. 沒有錄影，用兩組不同捲動位置的截圖（規格允許）
5. 首頁 metadata title 用 `absolute`，不然變成「多保命護理測驗｜多保命護理測驗」
6. 還有舊名「多保命 護理國考題庫」的地方**我沒改**（規格只點名首頁與 `layout.tsx`）：`src/app/opengraph-image.alt.txt`、兩支列印頁頁尾（`print/tables`、`print/questions`）。要不要一起改請決定
7. 預設的社群預覽、`ScrollTopButton` 等沒動；`ScrollTopButton` 在手機底部可能壓到頁尾膠囊，要真機看

### 需要決定或複核

- 已登入首頁用真帳號看一次（見上方第 1 點）
- 0026 套用時機與步驟（Opus）
- 舊名其餘三處要不要改（第 6 點）
- 電腦版近 7 天長條圖若連續幾天都是 0，只剩藍色小條，要不要加「今天」標記
