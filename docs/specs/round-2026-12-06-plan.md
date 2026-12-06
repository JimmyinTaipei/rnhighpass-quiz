# 12-06 起的程式工作：發布前可加（三條線）

> 建立：2026-12-06（Opus 規劃）｜總規劃見 [launch-plan.md](../launch-plan.md)、清單見 [feature-backlog.md](../feature-backlog.md)
> 分工：Opus 只規劃、審核、部署；程式一律交 Antigravity（Neon 或 hydrogen）
> 全部**不改資料庫結構**（期中期末用現有 `user_plans` 的 `kind = 'school'`，0018 已預留）
> 發布前可直接切正式（使用者用正式站測），見 launch-plan 第二節

## 一、順序與分工

| 線 | 順序 | 工作包 | 模型 | effort | 預估 | 前提 |
|---|---|---|---|---|---|---|
| A | A-1 | 期中期末模式（L5） | Neon | extra high | 1.5 天 | — |
| A | A-2 | 首次進站三選一（N1） | Neon | high | 0.5 天 | A-1 合併 |
| A | A-3 | 目標加「依章節」範圍＋章節弱點（備忘錄 3） | Neon | high | 1 天 | A-1 合併 |
| A | A-4 | 國考趨勢與各章節統計（備忘錄 4） | Neon | high | 1 天 | — |
| B | B-1 | 歷年考題頁 `/exams`（備忘錄 2） | Neon | high | 1 天 | — |
| B | B-2 | 刪除網頁考點筆記與考點精華（C1 前半） | Neon | medium | 0.5 天 | — |
| B | B-3 | 章節小節 → 知識頁段落對照（C1 後半，含知識判斷） | Neon | high | 1 天 | B-2 合併 |
| C | C-1 | 設定頁 `/settings`＋外觀切換 | Neon | high | 0.5 天 | — |
| C | C-2 | 深色模式（P1） | Neon | extra high | 1.5 天 | C-1 合併 |
| H | H-1 | 分頁標題補完（QA-2 留下） | hydrogen | low | 1 小時 | — |
| H | H-2 | 作答頁操作小提示（備忘錄 1） | hydrogen | medium | 0.5 天 | — |
| H | H-3 | 作答後首頁完成數即時更新（備忘錄 5） | hydrogen | medium | 1 小時 | — |
| H | H-4 | 登入提示時機（N3） | hydrogen | high | 0.5 天 | — |
| H | H-5 | 首頁「繼續」主按鈕（N2） | hydrogen | high | 0.5 天 | A-1 合併（都改首頁） |

1. 四條線可以同時跑（各自一個 worktree，見第三節）；Antigravity 一次只能跑一條時，順序是 **B-1 → A-1 → C-1 → B-2 → H-1～H-3 → C-2 → A-2 → B-3 → H-4、H-5 → A-3 → A-4**
2. 每包做完停下來等 Opus 審；審過 Opus 合併 main、部署（發布前直接切正式）
3. 12/20 前沒做完的移到發布後；A-3、A-4 最可能移

## 二、Neon 還是 hydrogen

| 用 hydrogen | 用 Neon |
|---|---|
| 規格已寫死做法、改 5 個檔以內、不新增資料流程 | 新路由、新的資料讀取或寫入、牽涉登入與個人資料 |
| 文案、標題、樣式、單一元件的行為 | 多個頁面共用的元件、會影響既有頁面的重構 |
| 驗收靠截圖與 lint 就夠 | 要判斷醫學內容（知識頁對照、內容缺漏） |

effort：**low** 只改文字或設定；**medium** 照規格做、有現成範例可抄；**high** 要自己找現成元件與資料、需要取捨；**extra high** 跨很多頁、含個人資料與邊界情況（未登入、過期、刪除資料）

## 三、工作環境

```bash
cd /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz
# 線 A（沿用舊的 D 線資料夾）
cd ../rnhighpass-quiz-d && git status --short   # 必須是空的
git checkout -B a-school-plan main               # 線 A 的分支
# 線 B（沿用舊的 S1 資料夾）
cd ../rnhighpass-quiz-s1 && git status --short
git checkout -B b-exams main
# 線 C（新開）
cd ../rnhighpass-quiz && git worktree add ../rnhighpass-quiz-c -b c-dark-mode main
# 線 H（新開）
cd ../rnhighpass-quiz && git worktree add ../rnhighpass-quiz-h -b h-small main
cd ../rnhighpass-quiz-h
ln -s /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/.env.local .env.local
ln -s /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/database/.env database/.env

export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
pnpm install --frozen-lockfile
pnpm dev -p 3200   # 線 A；線 B 用 3300、線 H 用 3400、線 C 用 3500；3000 留給使用者
# 新開的 worktree（C、H）都要照 H 的做法建 .env.local、database/.env 的連結
```

1. 每包開始前 `git rebase main`
2. 正式 Supabase 只能讀；不寫 migration。真的覺得需要改資料庫，停下來回報
3. 側欄（導覽）B、C 兩條線都會動：只加自己那一列，不重排
4. 首頁 `src/app/(site)/page.tsx`：A-1、H-4、H-5 會動，所以 H-5 排在 A-1 合併後
5. 每個功能要算 3,000 位使用者時的讀寫量（寫在回報裡）
6. C-2 會改很多元件的顏色寫法：其他線新寫的元件一律只用 token（`docs/ui-system.md`），不要寫死 `bg-white`、十六進位色

## 四、決定：C1 改成「連到知識頁段落」，不做「就地展開重點摘要」

使用者 12-06：現有考點筆記網頁上**直接刪**；章節頁改由知識頁提供重點。Opus 建議（取代 [chapter-notes-merge](chapter-notes-merge.md) 第三節的「展開重點」）：

**考點地圖與題目檢視都改成連到知識頁的「段落」，點了開知識面板並捲到那一段；不在章節頁展開重點摘要**

1. 重點摘要是整篇的摘要；章節的一個小節通常只對到那篇的一段（例：「心衰竭的藥物護理」對到心衰竭頁的藥物段）。連段落比整篇摘要準
2. 知識面板 `/k/[slug]` 已經能在章節頁旁邊開，不用離開；再做就地展開等於第二個閱讀器，違反「一個功能一個存在理由」
3. 不用新增 `summaries/*.json` 建置輸出，重點只在知識頁維護一處
4. 段落對照大多可以機械算：`src/data/knowledge/question-slots.json` 已有 3,158 個段落各自的題目（K7），一個小節的題目落在哪些段落，就連哪些段落；只有對不到或明顯不對的小節要 Neon 判斷

**使用者 12-06 同意**。網頁刪除考點筆記不影響 PDF 題本（分章專案 `05_knowledge_cards/*_cards.json` 不動）；PDF 這次不動。之後（不急、發布後）希望 PDF 的重點也改用知識頁重點摘要、蓋掉現有卡片，做到單一來源，記在 backlog X7

## 五、工作包

### A-1　期中期末模式（L5）　Neon extra high

規格以 [study-modes](study-modes.md) 第三節為準；國考模式（D-2～D-4，報告在 `docs/specs/d-line/`）的資料與元件全部沿用

1. 資料：`user_plans` 寫 `kind = 'school'`，`scope = {"subjectId":"07_內外","chapterIds":[101,102],"from":null,"to":null}`（`from`／`to` 為 null 表示跟隨全域範圍；選「全部」時寫最早、最新梯次）。進行中最多 12 筆，在 server action 檢查。不加 migration（0018 的 RLS、check 已允許）
2. 設定：`/plan/new` 加「學校考試」，欄位：名稱（預設「科目名＋期中考」）、科目（11 個分章科目）、章節多選（沿用出題設定的章節勾選清單，顯示主章題數）、考試日期（必填）、梯次範圍（跟隨全域／全部）。可修改、可刪除
3. 完成的定義同國考：範圍內的主章題，已作答的不重複題數；章節用 `public/quiz-index.json` 每題的章節欄算，不新增查詢（沿用首頁與 `/plan` 已有的那一次 `getAnswerData()`）
4. 首頁：目標卡內國考一列＋學校考試每場一列「內外 期中考・還有 9 天・已完成 120／310 題」，依日期近到遠，最多 3 列，其餘收合
5. `/plan`：國考與各場學校考試並列（分頁或區塊，選一種，回報理由）。學校考試：所選章節各一列（完成／題數、正確率），每列兩個入口「讀重點」（`/chapters/[id]?view=map`）、「做題」（該章，只出還沒做的優先；章節測驗沒有這個選項就照 `/quiz/paper/.../[group]` 的「只做還沒做的題」寫法加）
6. 科目頁與側欄：目標內的章節加小標記，不改排序、不隱藏
7. 考試日過後自動移到「已結束」（status 改 archived），不詢問；國考的「考試結束提示」不套到學校考試
8. 未登入：存 localStorage，同國考的做法
9. 「刪除我的資料」已刪 `user_plans`，確認學校考試也被刪
10. 驗收：建 2 場（不同科目）→ 首頁兩列、日期排序 → 做該章幾題 → 數字更新 → 改日期為昨天 → 移到已結束；建第 13 場被擋；未登入流程一次；`pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`；電腦版截圖

### A-2　首次進站三選一（N1）　Neon high

1. 第一次進首頁（這台裝置沒選過）在首頁最上面顯示一張可關閉的卡：「準備國考」「準備學校考試」「先逛逛」
2. 國考 → `/plan/new?kind=national`；學校考試 → `/plan/new?kind=school`；先逛逛 → 卡片消失
3. 選過或關掉就記在 localStorage，不再出現；已有目標的人不出現
4. 不用彈窗，不擋住首頁其他內容

### A-3　目標加「依章節」範圍與章節弱點（備忘錄 3）　Neon high

使用者 12-06 定案：

1. 國考目標**不加**「依章節」，依章節只給學校考試（A-1 已有）；章節弱點兩種目標都顯示
2. 章節與梯次範圍可以同時選（學校考試本來就是「章節＋梯次範圍」）

做法：目標頁加「章節弱點」區塊，算法沿用統計頁的「弱點章節」，只算目標範圍內、至少作答 5 題的章節，正確率低到高列前 5 名，每列「做錯題」「讀重點」

### A-4　國考趨勢與各章節統計（備忘錄 4）　Neon high

使用者 12-06：先照建議做，看到實際畫面再調。**趨勢放考點地圖頁首**（「近 5 年 N 題，前 5 年 M 題」＋小長條）、**各章節統計放科目頁的章節列**（歷年題數、近 5 年題數、我的作答數與正確率）；趨勢在 `export_all_static.sh` 匯出時一起算進靜態檔，不查資料庫

### B-1　歷年考題頁 `/exams`（備忘錄 2）　Neon high

1. 側欄「學習」底下加「歷年考題」，網址 `/exams`
2. 頁面：重用 `src/components/plan/PaperGrid.tsx`（列＝梯次新到舊、欄＝5 考科；範圍外梯次預設收起）。這頁的格子是**瀏覽**：點了直接進 `/exams/[paper]/[group]`（不開選單）；格內寫題數，登入後加自己的完成比例（同 `/plan` 的算法）。PaperGrid 要加「瀏覽模式」的參數，不能改壞 `/plan`
3. 一卷的頁面：題目清單照考卷題號排，沿用章節頁題目檢視的題卡與「直接顯示答案」切換；頁首兩個按鈕「整卷模擬」（既有歷年考題模擬的網址）、「只做還沒做的題」（`/quiz/paper/[paper]/[group]`）
4. 資料讀 `public/content-data/papers/<梯次>_<考科>.json`（S1 靜態檔），不查 Supabase 題目；吃全域題目範圍（D-3 的 `src/lib/plans.ts` 轉換函式）
5. 不計時、不交卷；在這頁看答案不算作答（Q4）
6. 驗收：方格與 `/plan` 同一元件、兩頁都正常；點 115-3 PC 看到整卷、題號順序對、承上題正常、圖片正常；切「直接顯示答案」；全域範圍改成近 3 年後方格跟著變；未登入可看；分頁標題「115-3 精神科護理學｜歷年考題」這種具體名稱

### B-2　刪除網頁考點筆記與考點精華（C1 前半）　Neon medium

1. 章節頁：移除 `NoteCard`、頁尾「其他筆記」、小節標題與側欄節點樹的「N 筆記」（只留題數）
2. 考點地圖：移除考點精華條列與「考點精華整理中」；知識頁照現在的膠囊先保留（B-3 再改）
3. 搜尋：移除「章節筆記」結果類型、查詢與篩選
4. 資料：`export_static_content.py` 不再輸出 `cards`；`sync_all.py` 不再處理 knowledge_cards（表 0020 已刪）；刪 `NoteCard.tsx`、`card-topic-match.ts`、`getCardsByChapter` 等只給筆記用的函式與型別、`chapter-points.json` 與 `content/chapter-points/`、`build-knowledge.mjs` 對應檢查。`database/scripts/lib/parse_cards.py` 若 PDF 流程還在用就留著（先查，回報）
5. 不動：migration 檔（包括 0020 down）、分章專案的 `_cards.json`
6. 驗收：`export_all_static.sh` 後章節 JSON 變小（回報前後大小）；任一章兩個檢視都沒有筆記與「整理中」；搜尋沒有筆記類型；`pnpm build` 成功

### B-3　章節小節 → 知識頁段落對照（C1 後半）　Neon high

1. 寫 `scripts/chapter-section-map.mjs`：對每個章節小節（`chapter-outline.json` 的 H2／獨立 H3），把該小節的題目對到 `question-slots.json` 的段落（`slug#anchor`），依題數排序，輸出 `src/data/knowledge/chapter-section-map.json`：`{ "<章節全名 > H2>": [{ slug, anchor, title, count }] }`
2. 對不到段落（0 題落在任何段落）或只對到 1 題的小節，列成 `docs/specs/c1/unmapped.md`；Neon 逐一判斷該連哪一段（看小節標題、題目、知識頁內容），判斷結果寫進 `content/knowledge/chapter-section-overrides.json`（人工覆寫，腳本合併）。不確定的列在檔尾等使用者看，不擋上線
3. 畫面：考點地圖每小節列「讀這幾段：〈知識頁名 › 段落名〉相關 N 題」，最多 5 段、其餘收進「還有 N 段」；題目檢視的小節標題下一列「本節重點：…」同樣的連結。點了開知識面板並捲到那段（面板不支援 `#anchor` 就加上）
4. 段落連不到時退回整篇（現在的膠囊）
5. 驗收：抽 5 章（各科至少一章）截圖；回報對不到的小節數、人工覆寫數、待使用者確認數

### C-1　設定頁 `/settings`＋外觀切換　Neon high

現況：沒有獨立設定頁，設定散在「我的」頁的「設定」（題目範圍）、「閱讀」（基礎知識收合）兩區，側欄「我的」底下也沒有設定。使用者 12-06：之後調深淺等設定都要去同一個地方

1. 新增 `/settings`「設定」頁，分三區：**外觀**（跟隨系統／淺色／深色，三選一的分段按鈕）、**題目範圍**（搬 `GlobalScopeSetting`，錨點 `#scope`）、**閱讀**（搬 `BasicsModeSetting`）
2. 「我的」頁拿掉這兩區，改在「學習紀錄」前加一列「設定」連 `/settings`；側欄 `src/lib/nav-items.ts` 的「我的」群組加「設定」（放在「隱私與資料」前）
3. 全站 `/me#scope` 的連結（`SittingFilterBar`、`ExamPresenceHeader`、`ScopedQuestionBlock`、`PracticeSetup` 等，grep 確認）改成 `/settings#scope`；`/me#scope` 舊連結仍要能用（`/me` 看到 `#scope` 就轉到 `/settings#scope`，用 client 判斷即可）
4. 外觀設定：存 localStorage＋cookie（同題目範圍的做法）。`<html>` 上設 `data-theme="light|dark"`，跟隨系統時不設；要在第一次繪製前生效（`layout.tsx` 讀 cookie 設屬性，或 `<head>` 內一小段 inline script），不能閃白。這一包只做切換與屬性，顏色在 C-2
5. 未登入也能用；不存 Supabase
6. 驗收：三個入口都到得了設定頁；改題目範圍後各頁照舊生效；`/me#scope` 會轉過去；切外觀後重新整理 `<html>` 屬性正確且沒有閃爍

### C-2　深色模式（P1）　Neon extra high

使用者 12-06：發布前做。心電圖等白底圖**這次不處理**

1. 在 `src/app/globals.css` 為所有色彩 token 加深色值：`[data-theme="dark"]` 一組，`@media (prefers-color-scheme: dark)` 搭配 `:root:not([data-theme="light"])` 再一組（同一份值）。五考科色、正確／錯誤／警告色都要有深色版，對比至少 WCAG AA（內文 4.5:1、大字與圖示 3:1）
2. 找出寫死的顏色（`grep -rnE 'bg-white|text-black|#[0-9a-fA-F]{3,6}' src --include='*.tsx'`，現在約 23 處，另查 `style=`、`.css`、知識頁建置輸出的 class），改用 token；`scripts/check-ui.mjs` 加一條規則擋 `bg-white`、`text-black`
3. 知識頁內容：表格、提示方塊、嵌入卡、考點地圖、程式碼塊、引用都要看；圖片外面加淺色底的圓角框（白底圖在深色頁上不突兀即可，不改圖）
4. 不做深色：`(print)` 的 PDF 與列印頁、`(exam)` 模擬考場頁（仿考場，維持淺色；回報理由若你覺得該做）
5. `<meta name="theme-color">` 跟著淺色／深色；手機頂部狀態列顏色要對
6. `/dev/ui` 加淺色／深色並排預覽
7. 驗收：淺色、深色各截一套（首頁、科目、章節考點地圖、題目檢視、作答中、作答結果、知識頁含表格與提示方塊、比較表、統計、國考目標、設定、我的題本），電腦版 1440 寬；淺色模式截圖和改動前比對沒有變化

### C-2 修正（12-06 審後）　hydrogen medium

在 `c-2-dark` 分支（`../rnhighpass-quiz-c`，第一版 commit e93ca32）上接著改，commit 訊息 `C-2 修正：…`

審核結論：token、對比、白底圖框、列印與考場隔離、淺色零變化都通過；深色主按鈕「淺藍底＋深字」（`--color-on-accent: #0B111C`）同意，理由成立；`/dev/stats`、`/dev/mistakes` 保留。只有下面兩件要改：

1. **換頁時狀態列顏色沒跟著換**：`syncThemeColorMeta()` 只在 `ScopeCookieSync` 掛載與設定頁切換時呼叫。側欄「歷年考題模擬」是 `<Link>`（client 換頁），深色使用者點進 `/mock-exam` 時頁面是淺色、`<meta name="theme-color">` 還是 `#101217`；反過來從 `/mock-exam` 直接開再點回主站，狀態列停在淺色。改法：寫一個小 client 元件（例 `ThemeColorSync`）放在 **root** `src/app/layout.tsx`（三個 route group 都會經過），用 `usePathname()`，pathname 變了就 `syncThemeColorMeta(readPreferences().theme)`；跟隨系統時另外監聽 `matchMedia("(prefers-color-scheme: dark)")` 的 change 也同步一次。不新增任何請求
2. **兩組深色值防走鐘**：`globals.css` 的 `[data-theme="dark"]` 與 `@media (prefers-color-scheme: dark)` 兩組是手抄同一份值，之後改一邊忘另一邊就會「手動深色」和「跟隨系統」顏色不同。在 `scripts/check-ui.mjs` 加一條：抽出兩組裡每個選擇器（去掉前綴 `[data-theme="dark"]`／`:root:not([data-theme="light"])` 後）的宣告，比對完全一致，不一致就列出差異並 exit 1
3. 驗收：深色模式下 `/` → 點側欄「歷年考題模擬」→ 讀 `meta[name="theme-color"]` 是 `#F7F8FB`；按返回 → 變回 `#101217`；直接開 `/mock-exam` 再點回主站同理（`/mock-exam` 要登入的話，用 `/print/questions?source=chapter&chapter=412` 的 client 換頁或在 console 用 `next/router` 等價方式驗證，寫清楚怎麼驗的）。故意改 globals.css 一組裡的一個值，`check-ui.mjs` 要報錯，改回後通過。`pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`；寫 `report-C-2-fix.md`，停下來等審核

上線後使用者自己確認（不擋合併，加進 test-walkthrough）：真實登入的 `/stats`、`/mistakes` 深色；`/mock-exam/select` 維持淺色；iPhone／iPad Safari 深色狀態列與頂欄銜接

### S-1　外部檢測修補（12-06）　Neon high

來源：使用者請網頁版 Neon 檢查 GitHub 上的 repo。**注意 GitHub `origin/main` 停在 11-03（690108d），之後都沒 push**，所以回報有幾條已過時。Opus 逐條對過現在的 main（748b2f3）：

| 回報 | 判斷 | 處理 |
|---|---|---|
| `submitAnswer(s)` 信任前端 `isCorrect` | 屬實，但只能改**自己的**紀錄（`record_answers` 用 `auth.uid()`，沒有排行榜）；資料庫已擋 500 筆上限、題號格式、題目存在、選項長度 ≤ 4 | 修（第 1 點）。使用者直接打 RPC 仍可偽造自己的紀錄，接受，不寫 migration |
| `SITE_MODE=mock` 隔離 | 實測 exam.rnhighpass.com：`/learn/*`、`/k/*` 404（`(site)/layout` 有擋），`/chapters`、`/content-data` 導回 `/mock-exam`；只有 `/knowledge-data/*.json` 回 200，但那是主站本來就公開的內容 | 不修 |
| proxy 缺環境變數時放行 | 屬實；正式環境缺變數時各頁 `requireUser()` 也會失敗，不會真的漏資料，但會靜默壞掉 | 修（第 3 點，小） |
| 答案解析（`quiz-utils.ts`） | 對過全部靜態題庫：只有單一字母、`送分`、`X or Y`、`X(原為Y)`／`X(原給Y)`，**現有資料不會誤判**；屬預防 | 修（第 2 點） |
| 模擬考 `loadSession` 驗證 | 屬實，只會被自己的舊／壞存檔觸發 | 修（第 4 點） |
| 搜尋高亮 `src/lib/search.ts` `highlightParts` | **已過時**：12-04 搜尋整合後改用 `src/lib/local-search/match.ts`，用位置對照表切回原文，沒有這個問題 | 不修 |
| `/quiz` 預告頁、deploy-size-plan、search-audit 待驗收 | 文件舊；上線排程以 launch-plan 為準 | 不修 |

要做的：

1. **伺服器重算對錯**：`src/lib/actions.ts` 的 `submitAnswers` 不再信任 `rows[].isCorrect`，改用靜態題庫的答案欄位＋`isAnswerCorrect()` 重算（走 `staticSource` 或已有的題目答案讀取方式，**不新增 Supabase 查詢**；同一個 Worker 執行個體內快取答案表）。`selectedOption` 只收 `A`–`D`（正規化 `trim().toUpperCase()`），`questionId` 用資料庫同一個格式 `^\d{3}-\d(_makeup)?_[A-Z]{2}_\d{1,3}$`，不合的那一列丟掉、不讓整批失敗；找不到題目的列也丟掉。`quizMode` 只收現有的幾個值。呼叫端（`QuestionCard`、`ChapterQuizRunner`、`MockExamSession`）介面能不改就不改；`isCorrect` 欄位可保留但不再使用（加註解），畫面上的對錯照舊由前端算
2. **答案解析加固**（`src/lib/quiz-utils.ts`）：先判斷 `送分`／`一律給分` 關鍵字（回傳「全對」）；更正題正則容許空白與全／半形括號 `^([A-D])\s*[(（]原`；`X or Y` 大小寫不分（現有 `B OR D`）；空字串或解析不出任何字母且不是送分 → `false`（並在開發模式 `console.warn`）；`selected` 先 `trim().toUpperCase()`。沒有測試框架，寫 `scripts/test-quiz-utils.ts` 用 `node --experimental-strip-types` 跑，涵蓋：單一字母、`送分`、`送分(原為C)`、`B or D`、`B OR D`、`A(原為C)`、`A (原為C)`、`A（原為C）`、`C(原給D)`、空字串、小寫與含空白的 selected；另外掃一遍 `public/content-data` 所有題目的 answer，確認新舊兩版判斷結果**完全一致**（輸出不一致的題號，應為 0）
3. **proxy 缺變數**（`src/proxy.ts`）：`NODE_ENV === "production"` 且缺 Supabase 變數時 `console.error` 並回 500（純文字即可）；開發模式照舊放行
4. **模擬考存檔驗證**（`src/lib/mock-exam/session.ts` `loadSession`）：`index` 不是整數就丟棄、超出範圍就 clamp 到 `[0, questions.length-1]`；`orders[q.id]` 必須是只含 `A`–`D` 的陣列；`answers`、`marks` 必須是物件且值的型別對（照 `ExamSession` 型別）；任何一項不合就回 `null`（等於重新開始，現有行為）
5. **只讀檢查並回報（能小修就修，不能就列出）**：
   1. 所有個人資料表（`user_paper_state`、`user_activity`、`user_plans`、收藏、回報、`admins`、`content_edits` 等，查 `database/migrations/` 最新定義）的 RLS：使用者只能讀刪自己的、不能直接寫走函式的表、不能改題庫與 `admins`。用表格列出每張表的 select／insert／update／delete 政策
   2. `ChapterQuizRunner`：交卷或離開時會不會送兩次（`submitAnswers` 重複呼叫）；`MockExamSession`：計時歸零自動交卷和手動交卷同時發生會不會送兩次；換章或重做時狀態有沒有清乾淨；空題庫的畫面
6. 驗收：`node --experimental-strip-types scripts/test-quiz-utils.ts` 全過且「新舊判斷不一致 0 題」；在 `/dev/quiz?chapter=412` 用 console 呼叫 server action 傳 `isCorrect: true` 但選錯答案，說明寫進去的是錯（本機沒登入的話，寫一段說明＋用單元測試覆蓋重算函式即可）；`pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`（0 新增查詢）；寫 `report-S-1.md`
7. 3,000 人用量：每次交卷多一次讀靜態答案（Worker 記憶體快取），Supabase 0 新增

### S-2　外部檢測第 2 次修補（作答寫入失敗、Workers 快取）　Neon high

來源：網頁版 AI 看 code（commit 0dd2924，重點區域「作答狀態」），8 條。Opus 12-06 對過 main：1～5 屬實（1、4 是 S-1 新引入），6～8 屬實但影響小、改法簡單，一起做

1. **拿掉跨請求共用的讀取中 Promise**（`src/lib/answer-grading.ts` 的 `inFlight`）：模組層級 Map 讓 B 請求 await A 請求的 `ASSETS.fetch`，Workers 不允許跨請求共用 I/O（會警告或卡住）。原本 `static-source.ts` 刻意用 React `cache()` 只在單次請求內快取。改法：刪掉 `inFlight`；`paperCache` 只存解析完的純資料（Map）可以保留；同一次呼叫內的重複考卷用區域變數去重
2. **作答送不出去時不能當成已記錄**（`ChapterQuizRunner` `flush()`、`MockExamSession` 交卷 effect；這是 S-1 之前就有的問題）：
   1. 現在先把題號放進 `recordedRef`／寫 localStorage 旗標，再送出；送出失敗（`!result.ok` 或例外）就再也不補送，結果頁還寫「作答已記錄」
   2. 改法：加一個「待送出」暫存（localStorage `answers:outbox:v1`，存 `{questionId, selectedOption, at}` 陣列，同題只留最新，上限 2,000 筆）。送出失敗或例外 → 放進 outbox，並把題號從 `recordedRef` 拿掉；成功才寫模擬考的「已記錄」旗標
   3. 主站 layout 掛一個小 client 元件：已登入且 outbox 不是空的才送（頁面載入時、`online` 事件時各一次），成功就清掉；未登入不送、不清
   4. 章節測驗結果頁文案依實際狀態：「儲存中…」→「作答已記錄…」／「網路不穩，作答先存在這台裝置，連上網路後會自動補送」；模擬考成績頁同樣一行
   5. 3,000 人用量：只有失敗時才多送，正常路徑不變
3. **`submitAnswers` 加上限**：單次 `rows` 最多 1,000 筆（超過回 `{ ok: false, reason: "too_many_rows" }`）；考卷代號先用 `meta.json` 的考卷清單過濾（不存在的不去讀檔），單次最多 60 份不同考卷
4. **送分判斷統一**：`QuestionCard`（169、245 行附近）、`mock-exam/ResultView`（15、99 行附近）改用 `isBonusAnswer()`；解析不出且不是送分時，畫面顯示原始答案字串、不要四個選項全綠。管理員 `updateQuestion` 存檔時驗證 `answer` 必須是送分或解析得出字母
5. **模擬考計時**：確認頁（有未交卷存檔）也要倒數；按「繼續作答」前先檢查剩餘時間 ≤ 0 就直接交卷；計時 effect 啟動時先同步 tick 一次；`restore()` 逾時自動交卷時依 `simplified` 決定進 `result` 還是 `ended`
6. **localStorage 髒資料與共用電腦**：`PracticeSetup` `readSaved()` 補純物件檢查；`validateSession()` 濾掉不在本卷的 `answers`／`marks` 鍵、`zoom` 夾在 70–200；主站模擬考（`simplified`）的 storage key 加上使用者 id（未登入用 `guest`），避免 A 帳號的存檔被 B 帳號交卷
7. **計時負數**：`formatClock` 與結果頁 `spent` 都 `Math.max(0, …)`
8. 驗收：
   1. 單元測試（沿用 `scripts/test-quiz-utils.ts` 的跑法，另開 `scripts/test-answer-outbox.ts`）：outbox 加入、同題覆蓋、上限、成功清除；`prepareGradedRows` 不存在考卷不讀檔、超過上限回錯
   2. 本機：DevTools 切離線 → 章節測驗交卷 → 結果頁顯示「先存在這台裝置」→ 恢復連線 → outbox 清空（未登入的話用 mock 的 `submitAnswers` 失敗路徑，說明怎麼驗的）
   3. 模擬考：剩 5 秒時離開、等 10 秒再進，確認頁時間有在走、按繼續直接交卷
   4. `pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`（0 新增查詢）；寫 `report-S-2.md`

### S-2 修正（12-06 審後）　Neon medium

在 `s-2-answer-outbox` 分支（`../rnhighpass-quiz-c`，第一版 7233e7d）接著改，commit 訊息 `S-2 修正：…`。審核結論：快取、上限、送分判斷、模擬考計時、髒資料都通過；新加的 outbox 有三個邊界要補

1. **共用電腦換帳號**：outbox 現在不分帳號，A 帳號送失敗暫存，B 帳號登入同一台會把 A 的作答補送進 B。改成 key 帶使用者 id（`answers:outbox:v1:<userId>`），只補送自己的；舊的無 id key 直接清掉（還沒上線，不用遷移）
2. **送不進去的資料會一直重試**：`runFlushOutbox` 遇到 `!result.ok` 就停，下次載入再試；如果原因是永久性的（`too_many_rows`、`too_many_papers`、`invalid_quiz_mode`、資料庫 `bad_row`），那批永遠卡住、每次開頁都多一次請求。改法：每筆記 `tries`，補送失敗 +1，超過 5 次或 `at` 超過 30 天就丟掉；`not_logged_in` 與網路例外不算次數
3. **舊答案蓋掉新答案**：同一題之後又成功送出時，outbox 裡那題舊的要拿掉（`submitAnswers` 成功後呼叫 `removeOutboxEntries(該批題號)`），避免之後補送把較新的狀態蓋回舊的
4. 文案「答錯的題目已收進我的題本」先不改（A-5 會統一改名）
5. 驗收：`scripts/test-answer-outbox.ts` 補這三種情況的測試；`pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`；寫 `report-S-2-fix.md`

### H-9　Dev mode 改成側欄區塊　hydrogen medium

使用者 12-06：不要頁面最上方的橫條（`src/components/admin/DevBanner.tsx`），改成側欄「我的」下面多一個區塊

1. Dev mode 開啟時（`useViewer().devMode`），電腦版側欄在「我的」區塊下方多一組，標題「Dev mode」用警示色（`text-warning-ink` 或 `text-incorrect-ink`，選對比夠的那個，淺深色都要過 WCAG AA），底下兩列：**使用統計**（`/admin/analytics`）、**回報管理**（`/admin/reports`）；目前在那兩頁時照一般規則亮起來
2. 關掉 dev mode 時整組不出現；開關照舊在 `/me` 的 `DevToggle`
3. 拿掉 `DevBanner`（`(site)/layout.tsx` 不再掛）。橫條上的「編輯會直接寫入正式資料庫」提醒改放進側欄區塊標題的 `title`／說明一行（小字）
4. 手機（沒有側欄）：頂部標題列右側放一個小的「DEV」警示色標記，點了到 `/me`；`/me` 的管理入口照舊
5. 不改 `NAV_SECTIONS` 的公開分區（這組只給管理員，條件渲染在 `AppSidebar`）
6. 驗收：dev mode 開／關各一張電腦版側欄截圖（淺、深）；手機寬 390 一張；`pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`

### B-4　比較表收藏與「開啟獨立頁面」　Neon high

使用者 12-06 封測發現：(1) 比較表頁（`/tables/<tbl_…>`）的表格不能收藏；(2) 知識頁表格的「開啟獨立頁面」希望連到比較表頁，不要另一個獨立頁

現況（Opus 查過）：

| | PDF 比較表 | 知識頁表格 |
|---|---|---|
| ID | `tbl_…`（384 張） | `kb-…`（2,097 張） |
| 詳細頁 | `/tables/<tbl_…>` | `/tables/knowledge/<kb-…>`（「開啟獨立頁面」連這裡） |
| 收藏 | 沒有按鈕；資料庫 `user_table_favorites.table_id` 只收 `^kb-` | 有 |
| 合併（C2） | 294 張已和知識頁表格合併成同一份內容（`merge-ledger.json` `merged`）；87 張不合併、3 張保留 | 294 張有對應 PDF 表，其餘 1,800 多張只在知識頁 |

使用者 12-06 決定：

1. **一張表只有一個正式頁面**（同意）：已合併的 294 對 → 正式頁 `/tables/<tbl_…>`（比較表頁）；知識頁表格的「開啟獨立頁面」改連這裡，`/tables/knowledge/<kb-…>` 307 轉址過去（對照用 `merge-ledger.json` 的 `merged`，建置時產生一份 `kb → tbl` 對照 JSON，不在執行時讀題庫 repo）。只有知識頁有的表 → 維持 `/tables/knowledge/<kb-…>`，版面改成和比較表頁同一個元件
2. **收藏用同一個 ID**：已合併的表，比較表頁的星號收藏它對應的 `kb-…`，兩邊星號同步、不重複
3. **只有 PDF 有的 90 張不放收藏星號**（使用者決定；不寫 migration、不改資料庫）
4. 搜尋結果、比較表列表、題目旁的表格連結：已合併的都連正式頁
5. 收藏本（A-5）的「表格」分頁：標題與連結用正式頁
6. 驗收：抽 3 對已合併的表（知識頁 →「開啟獨立頁面」→ 落在 `/tables/tbl_…`；兩頁星號同步）、1 張只有知識頁的表（版面和比較表頁一致）、1 張只有 PDF 的表（沒有星號）；淺深色截圖；`pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`（0 新增查詢）
7. 順序：A-5 之後

### H-1　分頁標題補完　hydrogen low

`/k/[slug]` 知識卡、科目頁的 `<title>` 寫出具體名稱（例「心衰竭｜多保命護理測驗」「內外科護理學｜多保命護理測驗」），照其他頁現有的 `generateMetadata` 寫法。驗收：瀏覽器分頁標題截圖

12-06 審 A-1、B-1 後追加（同一包）：

1. 「國考目標」改名「考試目標」：`src/lib/nav-items.ts` 側欄、`src/app/(site)/me/page.tsx` 的列（`/plan` 頁內標題 A-1 已改）。C-1 若已把「我的」頁改版，就改在新版上
2. `src/components/plan/SchoolPlanForm.tsx`、`src/components/exams/ExamsGridView.tsx` 的 `/me#scope` 改成 `/settings#scope`（C-1 合併後剩下的兩處）
3. 首頁 hero 說明「分章筆記＋線上測驗…」：考點筆記 B-2 會刪，改成「分章考題＋知識庫＋線上測驗，答錯自動收錄到我的題本，可依章節查看正確率」

### H-1b　考卷掃描附圖在其他頁也要顯示　hydrogen medium

B-1 發現全庫 10 題（例 `115-1_OP_013`、`112-2_PC_063`）的題幹圖在靜態檔的 `images` 欄位、不在題幹內文，B-1 只在 `/exams` 傳了 `QuestionCard` 的 `images`。查章節頁題目檢視、章節測驗、刷題、錯題本、知識頁小測驗、搜尋結果是否也要傳（`grep -rn "<QuestionCard" src`），有漏的都補上；模擬考場（`(exam)`）另有 RichText 圖片處理，確認有沒有顯示即可。驗收：`115-1_OP_013` 在每個入口截一張

### H-2　作答頁操作小提示（備忘錄 1）　hydrogen medium

照備忘錄 1 的建議（使用者 12-06 同意）：

1. 第一次進作答頁時，作答區上方一張可關閉的小卡，列出 1–4／A–D 作答、← → 換題、Backspace 取消、Enter 下一題、點「第 N 題」可跳題；關掉記在 localStorage，只出現一次。手機版只寫「點第 N 題可跳題」
2. ⋯ 選單（或作答設定）加「操作說明」可再打開
3. 電腦版按 `?` 開快捷鍵表（用 B1 的 `Dialog`）
4. 驗收：電腦版截圖三張（小卡、⋯ 打開、`?` 打開）；Esc 關閉、焦點回原處

### H-3　作答後首頁完成數即時更新（備忘錄 5）　hydrogen medium

不用 `revalidatePath`（每次交卷都重算頁面）。做法：作答送出成功後在 sessionStorage 設一個旗標；首頁與 `/plan` 掛一個小 client 元件，載入時看到旗標就 `router.refresh()` 一次並清掉旗標。驗收：做 3 題 → 點側欄回首頁 → 數字已更新；沒作答時回首頁不會多重新整理

### H-3 修正（12-06 審後）　hydrogen medium

第一版（commit 09561ef）的問題：章節測驗在**離開做題頁時**才送出，送出成功才設旗標，這時首頁多半已經載入、檢查過旗標，所以最主要的情況不會更新；另外首頁與 `/plan` 共用一個旗標，先進一頁就清掉，另一頁收不到

改法：

1. 旗標改成時間戳：`answers:dirty-at` = 送出成功的時間（`Date.now()`）
2. 每頁記自己看過的時間：`answers:seen:<pathname>`；載入時 `dirty-at > seen` 才 `router.refresh()`，然後把 seen 設成 dirty-at。首頁、`/plan` 各自判斷，不互相清掉
3. `markAnswersDirty()` 設完時間戳後 `window.dispatchEvent(new Event("answers:saved"))`；`AnswersRefreshOnMount` 除了載入時檢查，也監聽這個事件，收到就照第 2 點判斷一次。這樣送出比換頁晚完成時，首頁還是會更新
4. 其他不變（只在送出成功時標記、不用 revalidatePath）
5. 驗收：寫一個說明「在章節測驗做 3 題 → 直接點側欄首頁」的時序，說明為什麼會更新；`/plan` 先、首頁後兩種順序都要更新；沒作答時進首頁不會 refresh（在 `AnswersRefreshOnMount` 暫時加 console.log 驗證後移除）

### H-4　登入提示時機（N3）　hydrogen high

未登入時，現在的登入提示改成只在兩個時機出現：做完一組題（結果頁）、第一次答錯（解析下方一行）。文案講好處：「登入後會記住這題，之後可以在錯題管理複習」（A-5 之後「我的題本」改名錯題管理，現在先寫這個名稱）。同一台裝置每種提示最多出現 3 次（localStorage 計數）。首頁那行「登入後才會記錄作答與錯題」保留

### H-5　首頁「繼續」主按鈕（N2）　hydrogen high

首頁最上面一顆主按鈕「繼續：〈名稱〉」，取最近一次的：知識頁閱讀（現有 `ContinueReading`）、做到一半的考卷（國考目標卡的「繼續」算法）、章節測驗。三者都沒有就不顯示。目標卡裡原本的「繼續」保留。A-1 合併後才做

12-06 補（A-2 已上線後）：「繼續」放在 hero 的按鈕列（現在「開始讀書」那一列），有「繼續」時它是唯一的 primary 按鈕、「開始讀書」改成 gray；首次進站三選一卡片（A-2）照舊在最上面，兩者同時出現時不要互相擋。未登入只用本機紀錄（知識頁閱讀、本機目標）；已登入沿用首頁現有的那次 `getAnswerData()`，**不新增查詢**。驗收：三種「最近一次」各造一次截圖（淺深色各一張即可）、三者都沒有時不顯示

12-06 審 H-5（`h-5-continue` 370eb4f）後追加，使用者同意：

1. 章節測驗要**至少答 1 題**才寫進「最近一次」（`ChapterQuizRunner` 的 `recentActivity` effect 加 `answeredCount >= 1` 條件；單卷練習 `quiz:last-paper:v1` 同樣規則）。只打開不作答不算；整組做完後仍指向它（點了重新開始），不另外清除
2. 驗收：打開章節測驗不作答 → 回首頁不出現「繼續」；答 1 題 → 回首頁出現。電腦版淺色各一張
3. commit 在同一分支 `h-5-continue`，訊息 `H-5：至少答 1 題才記為最近測驗`

### H-9、H-4 截圖補拍　hydrogen medium

H-9、H-4 兩包程式已審過通過，只缺截圖（當時連不上 Chrome）。H-5 用的 headless 腳本可行（自己開 Chrome 執行檔、獨立 `--user-data-dir`、自訂 `--remote-debugging-port`，不接使用者正在用的 Chrome）

1. 把那支腳本整理成 repo 內共用的 `scripts/shot.mjs`（參數：網址清單、輸出資料夾、淺／深色、寬度；用 localStorage 預設值造狀態），之後每包截圖都用它。commit 在 `h-5-continue`
2. H-9（切到 `h-9-dev-sidebar`）：電腦版 1440 寬，側欄 dev mode 開／關 × 淺／深，共 4 張，檔名 `h9-*.png`；手機 390 寬一張（頂欄 DEV 標記）。dev mode 要登入才開得了的話，用 `/dev/ui` 或 mock 狀態；做不到就說明，不要硬改程式
3. H-4（切到 `h-4-login-hint`）：未登入，立即對答答錯一題的提示、做完一組的結果頁提示、localStorage `login_hints:v1` 設成 `{"result":3,"wrong":3}` 後兩處都不出現，電腦版淺色各一張，檔名 `h4-*.png`
4. 截圖 commit 回各自分支、補進各自的 report；一次只開一個 dev server（port 3400），換分支前先關、刪 `.next`

### H-6　知識頁刪除課本頁碼（備忘錄 29）　hydrogen medium

使用者 12-06 確定交給 hydrogen。範圍只在 `content/knowledge/`（103 篇）；題目詳解、比較表、章節頁沒有課本頁碼（Opus 已查）

Opus 決定：**刪頁碼，保留書名與章節**（書名是參考來源標注，版權規則要留）

1. 參考資料（frontmatter `references`）：`title` 刪掉「(書頁 959–968)」這類括號；`note` 刪掉頁碼數字（「紅血球過多症 959–960、貧血 961–968」→ 整段頁碼清單刪掉，只留「僅作為撰寫參考…」那句）
2. 內文：
   1. 「（《內外科護理學》上冊 p.949 仍列席林氏測驗）」→「（《內外科護理學》仍列席林氏測驗）」：刪「上冊／下冊＋p.xxx」
   2. 「（課本上冊 415）」這種只有頁碼的括號整個刪掉；「（課本：床頭不超過 45 度）」沒有頁碼，不動
   3. 指引、期刊的頁碼（例「ESC 心衰竭指引 p.37」、期刊卷期頁）**不動**，只刪課本的
3. 先寫腳本 `scripts/strip-textbook-pages.py`（預設 dry-run 列出每處改前改後，`--write` 才寫入），規則照上面；腳本處理不了的列出來手改。參考數量（Opus 12-06 粗算）：「書頁 N」391 處、「上／下冊 p.N」107 處、「》p.N」35 處、「課本上／下冊 N」7 處
4. 改完跑 `python3 scripts/normalize-punctuation.py`（確認沒有新的括號、空白問題）、`node scripts/build-knowledge.mjs`
5. 驗收：`grep -rnE "書頁|(上|下)冊 ?p\.|》 ?p\.? ?[0-9]|課本(上|下)冊 ?[0-9]" content/knowledge` 應為 0 筆（剩下的逐條說明為什麼保留）；dry-run 輸出存 `docs/specs/round-1206/h6-dryrun.txt`；抽 3 篇（`anemias`、`chronic-kidney-disease`、`fractures`）知識頁電腦版截圖，參考資料區與內文都看得到改後的樣子；`pnpm lint`、`npx tsc --noEmit`
6. 不改 PDF 題本（分章專案）；不改知識頁其他內容

### H-7　題庫詳解與比較表標點：括號全形、句尾句號刪除（比照後醫）　hydrogen medium

使用者 12-06：題庫比照後醫題庫，大多括號用全形「（」、句尾句號刪除；**只交 hydrogen**。知識頁已經是這個規則（`scripts/normalize-punctuation.py`），這包處理題庫

**改哪裡**：題庫 repo `/Users/jimmy/Projects/多保命護理分章/`（本地檔案是唯一真實來源），不是網站資料庫

1. 範圍（比照後醫 `BANK_FIELDS` 只改詳解、不改考題原文）：
   1. `01_exam_papers/*/*.md` 的 `sol:` 欄位（含續行）
   2. `tables/` 比較表內文（表頭、欄位名稱照改；表格語法 `|` 不動）
   3. **不改**：`ques:`、選項 `（A）…`、`ans:`、`ID`、`source`、`chap`、`tag`、`ref`（考選部原文與資料欄位）；`02_chaptered/` 不直接改，用 `scripts/02_sync_01_to_02.py` 同步
2. 規則照後醫 `/Users/jimmy/Projects/postmed-qbank/tools/pmq/pmq/punctuation.py`（讀它的規則與保護條件，移植成 `scripts/_tools/normalize_bank_punct.py`，不要 import 後醫的程式）：
   1. 括號：中文語境（括號內或緊鄰有中文）半形 `()` → 全形 `（）`；括號內只有英文、縮寫、數字維持半形（例 `(SLE)`、`(n=12)`）；保護算式、單位、數字組、化學標記（`(E)-`、`(R)-`、`(+)-`）、網址、Markdown 連結
   2. 冒號：中文旁的半形 `:` → `：`（`ID:`、`sol:` 這類欄位名稱不動）
   3. 句尾句號：**一行一行判斷**，行尾「。」刪掉；行內兩句以上時句間「。」保留
3. 腳本預設 dry-run：輸出每類改動數與隨機 50 處改前改後到 `docs/specs/round-1206/h7-dryrun.txt`（存在網站 repo），`--write` 才寫入
4. 寫入後：`02_sync_01_to_02.py` 同步；題庫 repo 照它的習慣 commit（各科分開 commit，訊息「標點：括號全形、句尾句號（比照後醫）」）；網站 repo 跑 `database/scripts/export_all_static.sh` 重出靜態檔（**不用 sync_all**），commit 靜態檔
5. 驗收：
   1. 每題 `ID` 數量、`ans` 前後完全一致（寫一段比對，0 差異）
   2. 抽 10 題（各科 2 題）改前改後對照表
   3. 網站 `node --experimental-strip-types scripts/test-quiz-utils.ts` 仍全過；`/chapters/412?view=quiz` 電腦版截圖 1 張看詳解
   4. Word／PDF 這次不重出
6. **開工前**：(1) 題庫 repo `git status --short` 必須是空的；(2) 再跑 `database/.venv/bin/python database/scripts/pull_web_edits.py`（預覽）→ `--write`，把網頁 dev mode 改過的題目寫回題庫（12-06 使用者封測改過 `115-3_BM_001` 刪一個句號），單獨 commit，之後才開始標點。12-06 Opus 看到有使用者未 commit 的改動（`106-1`、`107-1` basic_med、病理 Ch02、`analysis/題目修正紀錄.md`、`考畢題答-2/`），不是你的，**不要動也不要 commit**，停下來回報等使用者處理

### H-8　導覽改名與排序　hydrogen medium

使用者 12-06。主要改 `src/lib/nav-items.ts`（側欄、手機頁籤、手機頂部標題、返回鍵都讀這一份）

1. 分區順序：首頁 → **搜尋**（從刷題與我的之間，移到首頁正下方，仍是獨立一列）→ 學習 → 刷題 → 我的。手機底部頁籤順序跟著變
2. 學習（上到下）：**知識庫 → 科目 → 歷年考題瀏覽 → 疾病索引 → 比較表**
   1. 「歷年考題」改「歷年考題瀏覽」（側欄、頁首標題、`parentOf` 返回鍵 label、`<title>`）
   2. 手機「學習」頁籤落點改成第一項 `/learn`（Opus 決定：頁籤落點 = 分區第一項；使用者要維持 `/subjects` 就改回）
3. 刷題（上到下）：**刷題 → 國考模擬 → 我的題本**（「我的題本」之後會拆成「錯題管理」，見下方 A-5，**這包先不改名**）
4. 「歷年考題模擬」改「**國考模擬**」：側欄、`/mock-exam` 頁首與 `<title>`、主站其他寫到這個功能的按鈕或說明文字（`grep -rn "歷年考題模擬" src`）；exam.rnhighpass.com 共用同一份程式，一起改
5. 「回報問題」改「**問題回報**」：側欄、`/report` 頁首與 `<title>`、我的題本頁上的連結按鈕、`/me` 列表（`grep -rn "回報問題" src`）
6. 順手修：`parentOf()` 裡 `/plan` 子頁的返回 label 還是「國考目標」，改「考試目標」
7. 不改網址（`/exams`、`/mock-exam`、`/report` 照舊）
8. 驗收：電腦版側欄截圖（淺、深各一）、手機寬 390 底部頁籤截圖 1 張；`grep` 上面三個舊名稱，剩下的逐條說明為什麼保留；`pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`

### A-5　「我的題本」拆成「錯題管理」與「收藏本」　Neon high

使用者 12-06 提議並確認做法（「今天該複習」只差最後一點，見 4）

- 現況：`/mistakes`「我的題本」一頁四個分頁（錯題／收藏題目／知識頁／表格），上方「今天該複習」把錯題與收藏題目一起排程（`src/lib/spaced-review.ts`：收藏但沒做過的題目當天就排進來）
- 資料本來就分開（錯題從 `user_paper_state` 算、收藏在三張 `user_*_favorites` 表），拆開是純畫面與路由，**不改資料庫、不加查詢**

1. 「錯題管理」`/mistakes`：側欄放「刷題」最下方（取代「我的題本」那一列）；只有錯題（科目篩選、匯出 PDF、重做錯題）＋「今天該複習」
2. 「收藏本」`/favorites`（新路由）：側欄放「我的」（考試目標下面）；分頁「題目／知識頁／表格」，之後加「留言回覆」等分類只要再加一個分頁；「題目」分頁保留「重做收藏題」（沿用 `/quiz/review?source=favorites`）
3. 舊網址 `/mistakes?tab=favorites|knowledge|tables` 轉到 `/favorites?tab=…`；站內連到 `/mistakes` 的地方逐一判斷該去哪一頁；所有「我的題本」文字改成「錯題管理」或「收藏本」（例：作答結果頁「答錯的題目已收進錯題管理」）
4. 「今天該複習」只放錯題管理，**排程只算錯題，收藏題目不再排進去**（`reviewSchedule()` 不再收 `favoriteIds`；收藏的題目答錯時本來就會進錯題）。使用者若要「收藏也排進錯題管理的複習」，改回傳 `favoriteIds` 即可
5. 手機：「我的」頁籤多一列「收藏本」；刷題分段切換「刷題／國考模擬／錯題管理」三格
6. `/me` 列表、`parentOf()` 返回鍵、`<title>`、`/dev/mistakes` 預覽頁一起改
7. 驗收：兩頁電腦版淺深色截圖；舊網址三種轉址；錯題答對 5 次畢業後不在複習；收藏一題沒做過的題目，錯題管理的「今天該複習」不會多 1；`pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`（0 新增查詢）

### A-6　目標：看得到已封存的國考目標、可以刪除　Neon medium

使用者 12-06 發現：國考目標封存後找不到；也沒有刪除

- 現況（Opus 查過）：`getUserPlans()` 讀了全部 `user_plans`，但國考只留 `status='active'` 那筆，封存的直接丟掉 → 畫面上哪裡都看不到。學校考試有「已結束」區塊與刪除（`deleteSchoolPlan`），國考兩個都沒有。RLS 已允許刪自己的（0018），**不寫 migration、不加查詢**（同一次讀取裡把封存的國考也留下）

1. `/plan` 的「已結束」區塊把封存的國考目標也列進去（名稱、考試日期、封存時的完成數／正確率若算得出來就顯示，算不出來只列名稱日期），和已結束的學校考試一起依考試日期新到舊
2. 每筆已封存的國考：「重新啟用」（只有在沒有進行中國考目標時顯示；有的話提示先封存目前的）、「刪除」
3. 進行中的國考目標：「封存目標」旁加「刪除目標」（`Dialog` 確認：「刪除後無法復原，作答紀錄、錯題與收藏都會保留」）
4. 未登入（localStorage）同樣做法：封存的留在本機清單、可刪除
5. 「刪除我的資料」本來就會刪 `user_plans`，不用改
6. 驗收：建國考 → 封存 → `/plan` 已結束看得到 → 重新啟用 → 刪除；有進行中時重新啟用被擋；未登入流程一次；截圖；`pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`

### E-1　網頁操作檢測（使用者說要跑才跑）　Antigravity 電腦版

不是每次部署都跑：等使用者確定想要的功能都做完、而且有額度時，使用者說了才跑。網頁版 AI 不能操作瀏覽器（12-06 確認），網頁操作改由電腦版 Antigravity 做；網頁版只看 code。prompt 見 [external-review](../external-review.md) 第三節 B、C（C 用使用者另一個 Google 帳號，當全新使用者）。回報寫 `docs/specs/round-1206/report-E-1-<日期>.md`，只記錄不改程式；Opus 分類成工作包。和使用者自己的實測（test-walkthrough）分開，可重疊

## 五之二、進度（12-06 收工）

| 包 | 狀態 |
|---|---|
| A-1、B-1、C-1 | ✅ 部署 c77bbdf5 |
| B-2、H-1、H-1b、H-2、H-3（含修正） | ✅ 合併 main，12-06 部署（版本見 launch-plan 第一節） |
| C-2 深色模式（含修正） | ✅ 12-06 審過、合併 main 748b2f3，部署 20c54723 |
| S-1 外部檢測修補 | ✅ 12-06 審過、合併 main 414ec59，部署 20c54723 |
| S-2 外部檢測第 2 次（含修正） | ✅ 12-06 審過、合併 main fe86df2，部署 eea47125 |
| 待下次資料庫維護 | `sync_runs` 開 RLS＋revoke anon／authenticated；`admins` revoke anon（S-1 回報第六節） |
| A-2 首次進站三選一 | ✅ 合併 67780e0，部署 eea47125 |
| B-3 章節段落對照 | ✅ 12-06 審過、合併 main 6f60d1f，部署 eea47125；6 節待使用者確認見 `docs/specs/c1/unmapped.md` 第四節（不擋上線） |
| H-8 導覽 | ✅ 合併 4548507，部署 eea47125 |
| H-9、H-4、H-5（含 shot.mjs） | ✅ 12-06 審過、合併 main d73b0af，部署 798f5f7a |
| H-6 課本頁碼 | ✅ 12-06 審過、合併 main（和 H-7 一起部署） |
| H-7 題庫標點 | ✅ 12-06 審過、合併 main 51d4a91（句尾句號照後醫：一行只有一個「。」才刪，多句行保留，約 4,100 欄）；H-6＋H-7 待部署 |
| 批次 1：A-5、A-6、B-4 | ✅ 12-06 整批審過、合併 main 0750fcd；待部署（連同 H-6、H-7）。上線後真人登入走一次：收藏本三分頁、國考目標封存→重新啟用→刪除、知識頁↔比較表↔收藏本星號同步 |
| A-3 → A-4 | ⬜ 單線順序（12-06 加入：S-2 外部檢測第 2 次、H-6 課本頁碼、H-7 題庫標點、H-8 導覽、A-5 題本拆分、A-6 國考目標封存與刪除、H-9 Dev mode 側欄、B-4 比較表收藏與正式頁；S-2 要在 H-4 前，兩包都改章節測驗結果頁）；E-1 網頁操作檢測等使用者說才跑 |

執行守則（12-06 Mac 當機後）：**一次只跑一條線**；Antigravity 不跑 build／deploy；部署前確認沒有 `next dev`、硬碟 ≥ 9 GB、`NODE_OPTIONS=--max-old-space-size=6144`

## 六、回報與審核

每包做完寫 `docs/specs/round-1206/report-<包>.md`（中文）：

1. 改了哪些檔（一行一個，附一句為什麼）
2. 驗收逐項結果（指令、輸出摘要、截圖檔名；截圖放同一資料夾，電腦版 1440 寬）
3. `pnpm lint`（`ViewerProvider.tsx`、`scripts/table-merge.mjs` 是舊的，不算）、`npx tsc --noEmit`、`node scripts/check-ui.mjs`
4. 3,000 人時的讀寫量
5. 跟本文件不同的地方與原因
6. 需要 Opus 或使用者決定的事

commit 到自己的分支（訊息 `<包>：…`，例 `A-1：期中期末模式`），**停下來等審核，不要合併、不要部署**

## 七、交辦 prompt（貼給 Antigravity）

### 線 A（Neon，extra high）

```
你是 rnhighpass-quiz（護理國考測驗網站，Next.js＋Cloudflare Workers＋Supabase）的開發者。
先讀：
1. /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/specs/round-2026-12-06-plan.md（第一、三、五節 A-1、第六節）
2. 同資料夾 study-modes.md 第三節、d-line/report-D2.md～report-D4.md
3. docs/ui-system.md
照第三節在 ../rnhighpass-quiz-d 開 a-school-plan 分支，用 port 3200。
這次只做 A-1 期中期末模式。不寫 migration、不改正式資料庫；正式 Supabase 只能讀。
做完照第六節寫 docs/specs/round-1206/report-A-1.md 並 commit，停下來等審核。
```

### 線 B（Neon，high）

```
你是 rnhighpass-quiz（護理國考測驗網站，Next.js＋Cloudflare Workers＋Supabase）的開發者。
先讀：
1. /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/specs/round-2026-12-06-plan.md（第一、三、五節 B-1、第六節）
2. 同資料夾 d-line/report-D3.md（PaperGrid 與梯次轉換函式）、s1-static-content.md（靜態檔格式）
3. docs/ui-system.md
照第三節在 ../rnhighpass-quiz-s1 開 b-exams 分支，用 port 3300。
這次只做 B-1 歷年考題頁 /exams。PaperGrid 改成能共用時，/plan 不能壞（驗收要附 /plan 截圖）。
做完照第六節寫 docs/specs/round-1206/report-B-1.md 並 commit，停下來等審核。
```

### 線 C（Neon，C-1 用 high；C-2 另開一次，用 extra high）

```
你是 rnhighpass-quiz（護理國考測驗網站，Next.js＋Cloudflare Workers）的開發者。
先讀：
1. /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/specs/round-2026-12-06-plan.md（第一、三、五節 C-1、第六節）
2. docs/ui-system.md、src/app/globals.css、src/app/(site)/me/page.tsx、src/lib/nav-items.ts
照第三節開 ../rnhighpass-quiz-c worktree（分支 c-dark-mode），用 port 3500。
這次只做 C-1 設定頁與外觀切換（只設 data-theme 屬性，深色的顏色值留給 C-2）。
做完照第六節寫 docs/specs/round-1206/report-C-1.md 並 commit，停下來等審核。
```

### 線 H（hydrogen，H-1 用 low，H-2、H-3 用 medium）

```
你是 rnhighpass-quiz（護理國考測驗網站，Next.js）的開發者。
先讀 /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/specs/round-2026-12-06-plan.md 第三節、第五節 H-1、H-2、H-3、第六節，以及 docs/ui-system.md。
照第三節開 ../rnhighpass-quiz-h worktree（分支 h-small），用 port 3400。
依序做 H-1、H-2、H-3，每包各一個 commit（訊息 H-1：…），各寫一份 docs/specs/round-1206/report-H-<n>.md。
只照規格做，規格沒寫的做法不要自己擴充；遇到要改資料庫、要改作答流程或規格寫不清楚，停下來回報。
三包做完停下來等審核。
```

### 12-06 下午之後的批次（單線，依序貼，一包審過再貼下一包）

共同規則：一次只跑一條線、只開一個 dev server；Antigravity 不跑 build／deploy；截圖用 `scripts/shot.mjs`（H-5 起，headless Chrome，不接使用者的 Chrome）；做完照第六節寫 report、commit 到自己的分支，**停下來等審核，不要合併、不要部署**

#### 1. H-6 課本頁碼（hydrogen，medium）

```
你是 rnhighpass-quiz（護理國考測驗網站，Next.js）的開發者。
先讀 /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/specs/round-2026-12-06-plan.md 第三節、第五節 H-6、第六節、第七節「12-06 下午之後的批次」共同規則，以及 AGENTS.md 的知識庫寫作格式。
在 ../rnhighpass-quiz-h：git status --short 必須是空的，然後 git checkout -B h-6-textbook-pages main，port 3400。
只做 H-6：先寫 scripts/strip-textbook-pages.py 跑 dry-run，存 docs/specs/round-1206/h6-dryrun.txt，再 --write。
只刪課本頁碼，指引與期刊頁碼不動，書名與章節保留，知識頁其他內容不動。腳本處理不了的列出來手改，判斷不了的列進 report 不要猜。
截圖用 scripts/shot.mjs。做完寫 report-H-6.md 並 commit，停下來等審核。
```

#### 2. H-7 題庫標點（hydrogen，medium）

開工條件：題庫 repo（多保命護理分章）`git status --short` 是空的。12-06 Opus 已處理：12-05 網頁編輯寫回 commit 2191e6f、`考畢題答*/` 加進 .gitignore（70e9411），**可以直接貼**

```
你是 rnhighpass-quiz（護理國考測驗網站）與題庫 repo 的開發者。
先讀 /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/specs/round-2026-12-06-plan.md 第五節 H-7、第六節、第七節「12-06 下午之後的批次」共同規則。
題庫 repo：/Users/jimmy/Projects/多保命護理分章（本地檔案是唯一真實來源）。網站 repo 工作目錄 ../rnhighpass-quiz-h，分支 git checkout -B h-7-bank-punct main。
開工前照 H-7 第 6 點：題庫 repo git status --short 不是空的就停下來回報，不要動也不要 commit 別人的改動；是空的才先跑 pull_web_edits.py（先預覽再 --write），單獨 commit。
規則從後醫 punctuation.py 移植成 scripts/_tools/normalize_bank_punct.py，不要 import 後醫的程式。只改 sol: 與 tables/，不改 ques、選項、ans、ID 等欄位。
先 dry-run 存 docs/specs/round-1206/h7-dryrun.txt，再 --write → 02_sync_01_to_02.py → 題庫各科分開 commit → 網站跑 database/scripts/export_all_static.sh（不用 sync_all）並 commit 靜態檔。
驗收照 H-7 第 5 點，ID 與 ans 前後必須 0 差異。做完寫 report-H-7.md，停下來等審核。
```

#### 3. A-5 錯題管理與收藏本（Neon，high）

```
你是 rnhighpass-quiz（護理國考測驗網站，Next.js＋Cloudflare Workers＋Supabase）的開發者。
先讀：
1. /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/specs/round-2026-12-06-plan.md（第三節、第五節 A-5、第六節、第七節「12-06 下午之後的批次」共同規則）
2. docs/ui-system.md、src/lib/nav-items.ts、src/lib/spaced-review.ts、src/app/(site)/mistakes/
在 ../rnhighpass-quiz-d：git status --short 必須是空的，然後 git checkout -B a-5-favorites main，port 3200。
只做 A-5。純畫面與路由拆分：不寫 migration、不改資料庫、不新增查詢（supabase-usage-audit --strict 要 0 新增）。
站內連到 /mistakes 的地方逐一判斷，清單寫進 report。截圖用 scripts/shot.mjs。
做完寫 docs/specs/round-1206/report-A-5.md 並 commit，停下來等審核。
```

#### 4. A-6 國考目標封存與刪除（Neon，medium）

```
你是 rnhighpass-quiz（護理國考測驗網站，Next.js＋Cloudflare Workers＋Supabase）的開發者。
先讀 /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/specs/round-2026-12-06-plan.md（第三節、第五節 A-6、第六節、第七節「12-06 下午之後的批次」共同規則）、docs/ui-system.md、src/lib/plan-data.ts、src/app/(site)/plan/。
在 ../rnhighpass-quiz-d：git status --short 必須是空的，然後 git checkout -B a-6-archived-plan main（A-5 已合併後才開始），port 3200。
只做 A-6。不寫 migration、不新增查詢（封存的國考目標從同一次讀取保留下來）；刪除只刪 user_plans 那一筆，作答紀錄、錯題、收藏都不動。
驗收照 A-6 第 6 點，已登入與未登入各跑一次流程。截圖用 scripts/shot.mjs。
做完寫 report-A-6.md 並 commit，停下來等審核。
```

#### 5. B-4 比較表正式頁與收藏（Neon，high）

```
你是 rnhighpass-quiz（護理國考測驗網站，Next.js＋Cloudflare Workers＋Supabase）的開發者。
先讀：
1. /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/specs/round-2026-12-06-plan.md（第三節、第五節 B-4、第六節、第七節「12-06 下午之後的批次」共同規則）
2. docs/ui-system.md、src/app/(site)/tables/、收藏相關元件（FavoriteButton、FavoritesProvider）
3. 題庫 repo 的 merge-ledger.json（只讀，建置時產生 kb → tbl 對照 JSON，執行時不讀題庫 repo）
在 ../rnhighpass-quiz-s1：git status --short 必須是空的，然後 git checkout -B b-4-table-canonical main（A-5 已合併後才開始，收藏本的表格分頁要一起改），port 3300。
只做 B-4。不寫 migration、不改資料庫；只有 PDF 有的表不放收藏星號。
驗收照 B-4 第 6 點，supabase-usage-audit --strict 要 0 新增。截圖用 scripts/shot.mjs。
做完寫 report-B-4.md 並 commit，停下來等審核。
```

#### 6. A-3 章節弱點（Neon，high；12/20 前做不完就移到發布後）

```
你是 rnhighpass-quiz（護理國考測驗網站，Next.js＋Cloudflare Workers＋Supabase）的開發者。
先讀 /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/specs/round-2026-12-06-plan.md（第三節、第五節 A-3、第六節、第七節「12-06 下午之後的批次」共同規則）、docs/ui-system.md、統計頁「弱點章節」的現有算法、src/app/(site)/plan/。
在 ../rnhighpass-quiz-d：git status --short 必須是空的，然後 git checkout -B a-3-chapter-weak main，port 3200。
只做 A-3：國考目標不加「依章節」；目標頁加「章節弱點」區塊（目標範圍內、作答 ≥ 5 題、正確率低到高前 5 名、每列「做錯題」「讀重點」），沿用現有算法與已讀進來的作答資料，不新增查詢。
截圖用 scripts/shot.mjs（國考與學校考試目標各一張，淺深色）。做完寫 report-A-3.md 並 commit，停下來等審核。
```

#### 7. A-4 國考趨勢與章節統計（Neon，high；12/20 前做不完就移到發布後）

```
你是 rnhighpass-quiz（護理國考測驗網站，Next.js＋Cloudflare Workers＋Supabase）的開發者。
先讀 /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/specs/round-2026-12-06-plan.md（第三節、第五節 A-4、第六節、第七節「12-06 下午之後的批次」共同規則）、docs/ui-system.md、database/scripts/export_all_static.sh 與它產生的 public/content-data 格式。
在 ../rnhighpass-quiz-d：git status --short 必須是空的，然後 git checkout -B a-4-trends main，port 3200。
只做 A-4：趨勢（近 5 年 N 題、前 5 年 M 題＋小長條）放考點地圖頁首；科目頁章節列加歷年題數、近 5 年題數、我的作答數與正確率。題數在匯出靜態檔時算好，執行時不查資料庫；我的作答數沿用已讀進來的資料。
先照建議做，畫面截圖給使用者看再調。截圖用 scripts/shot.mjs。做完寫 report-A-4.md 並 commit，停下來等審核。
```

### 12-06 晚上起改成整批審核（使用者要求，減少 Opus 用量）

剩下 5 包分兩批，一批做完才停下來給 Opus 審一次；審過 Opus 合併、部署。上面 3～7 的單包 prompt 留著當規格參考，改貼下面兩段

一批內的做法：
1. 同一個 worktree（../rnhighpass-quiz-d）、一條分支接一條：第一包從 main 開，後面每包從前一包的分支開（不等合併）
2. 每包仍各自 commit、各自寫 report；最後再寫一份 `report-batch-<n>.md`（每包一段：改了什麼、驗收結果、跟規格不同處、要決定的事）
3. 照樣要停下來的情況：要寫 migration 或改資料庫、規格寫不清楚會影響做法、要刪使用者資料（規格寫的除外）、lint／tsc／check-ui／supabase-usage-audit 有新錯誤修不掉。停下來時把已完成的包 commit 好，回報卡在哪

#### 批次 1：A-5 → A-6 → B-4（Neon，high）

```
你是 rnhighpass-quiz（護理國考測驗網站，Next.js＋Cloudflare Workers＋Supabase）的開發者。
先讀：
1. /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/specs/round-2026-12-06-plan.md（第三節、第五節 A-5、A-6、B-4、第六節、第七節「12-06 下午之後的批次」共同規則、「12-06 晚上起改成整批審核」）
2. docs/ui-system.md、src/lib/nav-items.ts、src/lib/spaced-review.ts、src/lib/plan-data.ts、src/app/(site)/mistakes/、src/app/(site)/plan/、src/app/(site)/tables/、FavoriteButton／FavoritesProvider
3. 題庫 repo 的 merge-ledger.json（B-4 用，只讀；建置時產生 kb → tbl 對照 JSON）
在 ../rnhighpass-quiz-d（git status --short 必須是空的），port 3200，依序做三包，中間不用停：
1. git checkout -B a-5-favorites main → 做 A-5 → commit → report-A-5.md
2. git checkout -B a-6-archived-plan a-5-favorites → 做 A-6 → commit → report-A-6.md
3. git checkout -B b-4-table-canonical a-6-archived-plan → 做 B-4 → commit → report-B-4.md
全程不寫 migration、不改資料庫、不新增查詢（supabase-usage-audit --strict 0 新增）。截圖用 scripts/shot.mjs。
三包都做完寫 docs/specs/round-1206/report-batch-1.md，停下來等審核，不要合併、不要部署。
遇到「整批審核」第 3 點的情況就先停，回報卡在哪。
```

#### 批次 2：A-3 → A-4（Neon，high；12/20 前做不完就移到發布後）

```
你是 rnhighpass-quiz（護理國考測驗網站，Next.js＋Cloudflare Workers＋Supabase）的開發者。
先讀 /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/specs/round-2026-12-06-plan.md（第三節、第五節 A-3、A-4、第六節、第七節「12-06 下午之後的批次」共同規則、「12-06 晚上起改成整批審核」）、docs/ui-system.md、統計頁「弱點章節」算法、database/scripts/export_all_static.sh 與 public/content-data 格式。
在 ../rnhighpass-quiz-d（git status --short 必須是空的），port 3200：
1. git checkout -B a-3-chapter-weak main → 做 A-3 → commit → report-A-3.md
2. git checkout -B a-4-trends a-3-chapter-weak → 做 A-4 → commit → report-A-4.md
不寫 migration、不新增查詢；A-4 題數在匯出靜態檔時算好。截圖用 scripts/shot.mjs。
兩包做完寫 report-batch-2.md，停下來等審核，不要合併、不要部署。
```
