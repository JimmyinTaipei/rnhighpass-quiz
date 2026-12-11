# 規格 B：UI system

> 建立：2026-11-13（Fable 規劃）｜總規劃見 [launch-plan.md](../launch-plan.md)
> 參考：後醫 `postmed-qbank/docs/UI規範.md`、`postmed-qbank/app/src/ui/`（`tokens.css`、`primitives.tsx`、`overlays.tsx`、`shell.tsx`、`templates.tsx`、`pages/UiGallery.tsx`）
> 對應 backlog：備忘錄 4、P4、P9；既有的 [ui-library.md](../docs-2026-12/ui-library.md) 併入本系統
> 進度：**B1 完成、B2 第 1 組完成（2026-11-13）**，紀錄見 [docs/archive/docs-2026-12/ui-system.md](../docs-2026-12/ui-system.md) 第九、十一節；待使用者決定第十節 P1–P7 建議；下一步 B2 第 2 組
> 原則：**只換皮，不換骨**。路由、資料流程、操作方式都不改；這不是重構

## 一、要解決的問題

現況（2026-11-13 以 grep 粗估，181 個 `.tsx`）：

| 項目 | 現況 |
|---|---|
| 共用 UI 元件 | `src/components/ui/` 只有 10 個檔；按鈕是 `src/lib/ui.ts` 的 5 個 class 字串，被引用 42 次 |
| 字級 | Tailwind 預設字級（`text-xs`、`text-sm`…）603 處，任意值 `text-[…]` 35 處 |
| 顏色 | `.tsx` 裡直接寫色碼 24 處；預設色盤 3 處 |
| 陰影、圓角 | `shadow-*` 66 處、預設圓角 14 處 |
| 專用 CSS | `globals.css` 599 行、約 30 個 `.kb-*`、`.hb-*` 類別 |
| 對照庫 | `/dev/ui` 只有下拉選單 |

結果是每次新增畫面都要重新決定字多大、框多圓、按鈕長怎樣，不同模型做出來的頁面不一致

## 二、做完的樣子（仿後醫的五件事）

| # | 後醫 | 這裡要有的 |
|---|---|---|
| 1 | `tokens.css`：所有數值的唯一出處 | 語意 token，定義在 `globals.css` 的 `@theme`（或以 CSS `@import` 拆出 `src/ui/tokens.css`，拆之前先確認 utility 有產生） |
| 2 | `primitives.tsx` 等元件檔 | `src/components/ui/` 補齊元件，頁面只用元件組 |
| 3 | `/dev/ui` 展示頁 | 擴充現有 `/dev/ui`：每個元件的每種狀態、寬窄版並排 |
| 4 | `docs/UI規範.md` | `docs/archive/docs-2026-12/ui-system.md`：硬性規則、token 表、元件表、頁面樣板、文字規則、不准做的事 |
| 5 | 清掉 Tailwind 預設值，寫錯就沒效果 | 現有頁面太多，無法一次清掉；改用**護欄腳本**逐步收斂（第六節） |

## 三、和後醫不同、要保留的地方

| 項目 | 後醫 | 這裡 | 原因 |
|---|---|---|---|
| 科目色 | 禁止各科配色 | **保留五考科色**（`[data-group]` 的 `subj-*`） | 與 PDF 題本的五科顏色一致，是既有識別 |
| 按鈕形狀 | 8px 圓角方形 | **保留膠囊**（現有 `pill*`） | 使用者已驗收的 Apple 風格 |
| 圖示 | 自製 `icons.tsx` | 繼續用 `lucide-react` | 已全站使用 |
| 元件型態 | 全部 client（Vite SPA） | 沒有狀態的元件不加 `"use client"` | Next App Router，章節頁、知識頁是 server 元件 |
| 深色模式 | 有 | token 名稱預留，不開放 | backlog P1 暫緩；心電圖等白底圖要另外處理 |
| 歷年考題模擬 | — | **不套 UI system** | 刻意仿考選部電腦化測驗介面 |
| 首頁背景插畫 | 禁止插圖 | 保留現有 `HomeBackdrop` | 既有設計 |

## 四、Token

名稱盡量與後醫相同，方便兩邊互相參考。舊名先留作別名，套用完成後再刪

### 顏色

| 新 token（utility） | 用途 | 現有對應 | 備註 |
|---|---|---|---|
| `bg-page`、`bg-card`、`bg-sidebar` | 頁面底、卡片、側欄 | 同名 | 不變 |
| `bg-hover` | 滑過、按下 | `surface-hover` | 改名 |
| `bg-inset`、`bg-row` | 內嵌區塊底、列底 | `--surface-inset`、`--surface-row` | 補進 `@theme`，不再用 `bg-(--surface-inset)` |
| `border-line` | 分隔線、卡片邊線 | `card-border` | 改名 |
| `border-line-strong` | 輸入框、勾選框外框（對比 ≥ 3:1） | 無 | 新增，取後醫 `#868c99` |
| `text-ink-strong`、`text-ink`、`text-ink-muted` | 標題與題幹、一般文字、輔助字 | `strong`、`body`、`muted` | `muted` 現為 `#888780`（約 3.4:1），改用後醫 `#6b6b70` 以達 4.5:1 |
| `blue-light`、`blue-mid`、`blue-accent`、`blue-deep`、`blue-ink` | 品牌藍五階 | `light`、`mid`、`accent`、`deep`、`on-mid` | 改名；用法規則沿用現有註解（白字只放 deep 上） |
| `subj-light`…`subj-ink` | 考科色五階 | 同名 | 不變 |
| `correct`、`incorrect`、`warning` 各三件組（色塊、底、字） | 只代表答對、答錯、警示 | 現有 `correct-*`、`incorrect-*`；`warning` 缺底與字 | 補齊 `warning-bg`、`warning-ink` |
| `fill`、`fill-strong` | 灰底按鈕、分段控制 | 同名 | 不變 |
| `favorite` | 收藏星號黃 | 散在元件與 CSS | 新增，集中一處 |

### 字級、形狀、動態

| token | 值 | 用途 |
|---|---|---|
| `text-meta` | 13px | 來源、標籤、輔助說明 |
| `text-ui` | 15px | 按鈕、清單、表單 |
| `text-base` | 16px | 輸入框（低於 16px iOS 會放大頁面） |
| `text-body` | 17px | 題幹、詳解、知識頁內文 |
| `text-title` | 20px | 區塊標題 |
| `text-display` | 24px | 頁面標題、大數字 |
| `text-hero` | 30px | 只給首頁與章節頁大標（後醫沒有，這裡現有 `text-3xl`） |
| `rounded-card`、`rounded-btn`、`rounded-chip`、`rounded-full` | 12、8、6、膠囊 | `chip` 新增 |
| `--tap`、`--option-h` | 44（觸控 48）、56（觸控 60） | 可點區域、選項列高度 |
| `--measure` | 40rem | 內文欄寬 |
| `--dur-fast`、`--dur`、`--dur-slow` | 150、200、300ms | 已有，`dur-base`→`dur`、`dur-panel`→`dur-slow`；減少動態效果時歸零 |
| `shadow-pop` | 一種 | 只給浮層；卡片不加陰影 |

現有內文字級與上表不同的地方（例如詳解 14px）以上表為準，等同一併處理 UI 體檢的 M4

## 五、元件清單

放在 `src/components/ui/`，檔案分法比照後醫：`primitives.tsx`（無狀態）、`overlays.tsx`（client）、`page.tsx`（頁面骨架）

| 元件 | 取代現有的 | 備註 |
|---|---|---|
| `Button`、`LinkButton` | `pillGray`、`pillTint`、`pillSubject`、`pillSubjectSoft`、`buttonLarge` | `variant`：primary／subject／soft／gray／danger；`size`：md／lg。一個畫面只有一顆 primary |
| `IconButton` | 各處手寫的圖示按鈕 | `label` 必填；點擊範圍 44px |
| `FavoriteButton` | 已有 | 樣式改吃 token，行為不動 |
| `Badge` | 小兒標籤、類型標籤、草稿標記、來源標示 | |
| `Card` | 各處 `rounded-card bg-card border…` | 不套陰影、不卡片套卡片 |
| `ListCard`、`ListRow` | `ArticleRow`、章節格、錯題列、搜尋結果列的外框 | `href` 是連結、`onClick` 是按鈕 |
| `Disclosure` | 章節頁與知識頁大量手寫的 `details`＋`summary` | 原生 `details`，server 元件可用 |
| `OptionRow` | `QuestionCard` 的選項 | 狀態：未選／選中／答對／答錯／正解提示／淡化；除顏色外要有圖示 |
| `Segmented`、`Tabs` | 檢視切換、題本分頁、搜尋種類 | |
| `Chip` | 篩選膠囊、類型篩選 | |
| `Checkbox`、`Switch` | 出題設定、偏好設定 | |
| `Select` | `NativeSelect`（已選定原生白底） | 併入 |
| `TextField`、`SearchField` | `SearchBox` 的輸入框 | 一律 16px |
| `ProgressBar` | 無 | 目標進度用 |
| `Stat`、`SectionTitle` | 統計頁、首頁卡 | |
| `EmptyState`、`Notice` | 各處一句話的空狀態、提示條 | 空狀態要給下一步 |
| `Skeleton`、`PageLoader` | 已有 | |
| `Dialog`、`Sheet`、`Menu`、`Toast` | `ConfirmDialog`、`FilterSheet`、`Panel`、目錄抽屜 | 統一處理 Esc、焦點移轉、焦點限制、背景捲動，一併解決 backlog P9 |
| `Hint` | 已有 | |
| `PageHeader` | 各頁手寫的麵包屑＋標題＋動作列 | 標題、麵包屑、右側動作 |
| `CountLabel` | 各處手拼的「N 題」 | 文字從 `src/lib/question-sets.ts` 取，見 [question-sources](question-sources.md) |

內容類元件（`QuestionCard`、`ArticleRenderer`、`ScrollableTable`、`ChapterMap`）不重寫，只把內部的按鈕、標籤、框換成上表元件，`.kb-*` 類別裡的色碼與尺寸改吃 token

## 六、護欄腳本

`scripts/check-ui.mjs`：掃 `src/**/*.tsx`，統計下列項目，與 `scripts/ui-baseline.json` 比較，**任何一項增加就失敗**；減少時更新基準

| 項目 | 2026-11-13 基準（粗估，建檔時重算） |
|---|---|
| `.tsx` 內的色碼 | 24 |
| 任意字級 `text-[…]` | 35 |
| Tailwind 預設字級 | 603 |
| 預設圓角 | 14 |
| `shadow-*`（不含 `shadow-pop`） | 66 |
| 預設色盤 | 3 |
| 引用 `src/lib/ui.ts` 的 pill 字串 | 42 |
| `<div onClick`、`<span onClick` | 建檔時計算 |

排除 `src/components/mock-exam/`、`src/app/(exam)/`。每次部署前與每個 UI PR 都跑。全部歸零後，才考慮像後醫一樣把 Tailwind 預設值清掉

## 七、施工順序

### B1 基礎（一個 PR）

1. token：新增與改名，舊名留別名；畫面不應有可見變化（`muted` 加深除外）
2. 元件：依第五節建立，先不替換任何頁面
3. `/dev/ui`：色彩（含對比數字）、字級、每個元件的每種狀態、寬版與 390px 並排；保留現有下拉選單對照
4. `docs/archive/docs-2026-12/ui-system.md`：照後醫 `UI規範.md` 的章節寫（三條硬性規則、token 表、元件表、新畫面怎麼組、文字、不准做），並把 `ui-library.md` 的內容併入
5. `scripts/check-ui.mjs` 與基準檔

三條硬性規則（寫進 `docs/archive/docs-2026-12/ui-system.md` 開頭）：

1. 數值只出自 token；不寫色碼、px 字級、任意圓角
2. 畫面用 `src/components/ui/` 的元件組；缺元件時先加元件、加進 `/dev/ui`、在規範補一列，再拿去用
3. 顯示題數、來源的文字只從 `src/lib/question-sets.ts`、`question-label.ts` 取

### B2 逐頁套用（一組一個 PR，可分給不同模型）

| 組 | 頁面 | 注意 |
|---|---|---|
| 1 | 外框：側欄、手機頁籤、頂欄、返回列 | 先做，其他組都在它裡面 |
| 2 | 首頁、我的、統計、隱私、回報 | |
| 3 | 科目、章節（題目瀏覽、考點地圖、側欄樹） | 與 [chapter-notes-merge](chapter-notes-merge.md)、[question-sources](question-sources.md) 第六節同時做最省工 |
| 4 | 題卡、出題設定、作答、結果 | `OptionRow`；一併處理 UI 體檢 H2、H3、M3 中尚未完成的項目 |
| 5 | 知識庫列表、系統頁、類型頁 | |
| 6 | 知識頁、知識面板、延伸學習、表格 | `.kb-*` 改吃 token；不動排版邏輯 |
| 7 | 搜尋 | |
| 8 | 我的題本、收藏、比較表清單、列印頁 | 備忘錄 21 收藏庫整理在這一組討論 |

每組的交付：

1. 套用前後各一組截圖：390px 與 1440px，至少涵蓋有內容、空狀態、載入中
2. `check-ui` 的數字（只能減少）
3. 一句聲明並自我檢查：沒有改路由、資料查詢、server action、網址參數
4. 該組頁面的鍵盤操作走一遍（Tab 順序、Esc、焦點看得見）

### 新功能

國考模式、期中期末模式、首次引導等新畫面在 B1 之後才開工，直接用元件組，不再產生新的手寫樣式

## 八、驗收

- `/dev/ui` 能看到第五節每個元件的所有狀態
- `check-ui` 各項不高於基準；B2 全部完成後，色碼、任意字級、pill 字串三項為 0
- 任選兩個不同組的頁面，按鈕、卡片、清單列、標籤的外觀一致
- 文字與底色對比：正文 ≥ 4.5:1、輸入框外框 ≥ 3:1（`/dev/ui` 色彩區列出數字）
- 套用前後，同一頁的操作步驟與網址完全相同
