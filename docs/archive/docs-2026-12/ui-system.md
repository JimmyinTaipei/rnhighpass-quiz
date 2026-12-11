# UI system 規範

> 建立：2026-11-13（B1 基礎）｜規格與施工順序：[specs/ui-system.md](../specs-2026-12/ui-system.md)｜仿後醫 `postmed-qbank/docs/UI規範.md`
> 給之後接手做畫面的模型看。讀完這份，再開本機 `/dev/ui` 看一遍，就能做出和現有畫面一致的新頁面
> 舊的 [ui-library.md](ui-library.md)（下拉選單對照）已併入本文件第八節

## 一、三條硬性規則

1. **數值只出自 token**。顏色、字級、圓角、陰影、動畫時間都用 `src/app/globals.css` 的 `@theme` 代碼；不寫色碼、px 字級、任意圓角（`text-[15px]`、`rounded-[10px]`、`#3A3A3C`），不用 Tailwind 預設色盤（`bg-red-500`、`text-white`）
2. **畫面用 `src/components/ui/` 的元件組**。不要自己刻長得像的按鈕、卡片、清單列。缺元件時：先加進 `src/components/ui/`、加到 `/dev/ui`、在本文件第三節補一列，再拿去用
3. **題數、來源的文字只從 `src/lib/question-sets.ts`、`src/lib/question-label.ts` 取**（後者由規格 A 建立）。畫面上不自己拼「N 題」

護欄：`pnpm check:ui`（`node scripts/check-ui.mjs`）。和 `scripts/ui-baseline.json` 比，**任何一項增加就失敗**；減少後跑 `node scripts/check-ui.mjs --update` 更新基準；`--files <代號>` 列出處。每次部署前、每個 UI 改動都跑

**未登入規則（批次 26）**：未登入只能看、只能試答；凡是會「存下來」的（目標、做題模式、錯題本、收藏、筆記）都要登入；外觀、字級、閱讀位置、提示看過沒這類裝置偏好例外；歷年考題模擬考是唯一能存檔的例外（開始前提示可登入）

不套 UI system 的地方：歷年考題模擬（`src/components/mock-exam/`、`src/app/(exam)/`，刻意仿考選部介面）、首頁背景插畫 `HomeBackdrop`（但首頁的卡片用第十六節的 `DashCard`）

## 二、Token

主站外框是 `[data-ui="apple"]`（`src/app/(site)/layout.tsx`），裡面的值是 Apple 風格（卡片圓角 12；頁面底 `#F7F8FB`、側欄 `#F1F3F8`，2026-12-03 起改用後醫的值）。新名稱用 `@theme inline` 指回舊變數，所以在主站外框底下自動拿到 Apple 值；浮層一律掛在外框底下（`overlays.tsx` 已處理），掛到 `body` 會變回全域預設值

### 顏色

| 用途 | 寫法 | 說明 |
|---|---|---|
| 頁面底／卡片／側欄 | `bg-page` `bg-card` `bg-sidebar` | |
| 滑過、按下 | `bg-hover` | |
| 卡片裡的內嵌區塊／列 | `bg-inset` `bg-row` | 自動和外層反差（`.on-white`、`.surface-white` 會翻轉）。不再寫 `bg-(--surface-inset)` |
| 灰底按鈕、標籤 | `bg-fill` `bg-fill-strong` | |
| 分隔線、卡片邊線 | `border-line` `divide-line` | 裝飾用 |
| 輸入框、勾選框外框 | `border-line-strong` | 白底 3.4:1 |
| 標題、題幹 | `text-ink-strong` | |
| 一般文字 | `text-ink` | 2026-11-13 由舊的 `text-body` 改名（`text-body` 現在是 17px 字級） |
| 輔助字 | `text-ink-muted` | `#6B6B70`：白底 5.3、頁面灰 4.75 |
| 品牌藍五階 | `blue-light` `blue-mid` `blue-accent` `blue-deep` `blue-ink` | 白字（`text-on-deep`）只放 `bg-blue-deep`；淺藍底上只放 `text-blue-ink` 或 `text-blue-deep` |
| 考科色五階 | `subj-light` `subj-mid` `subj-accent` `subj-deep` `subj-ink` | 依最近的 `[data-group]`（BM／FA／MS／OP／PC），沒有時是品牌藍。**淺色底上的字用 `subj-ink`**：`subj-deep` 在 BM／FA／MS 的 `subj-light` 上只有 4.2–4.5:1 |
| 答對／答錯／警示 | `correct`、`correct-bg`、`correct-ink`；`incorrect`、`incorrect-bg`、`incorrect-strong`、`incorrect-ink`；`warning`、`warning-bg`、`warning-ink` | 只代表這三種意思；一定搭配圖示或文字。色塊色（`correct`、`incorrect`、`warning`）不單獨當文字 |
| 收藏星號 | `text-favorite` | |
| 圖片與燈箱 | `bg-figure` `text-figure-ink` `bg-figure-line` `ring-figure-ring`；`bg-lightbox` `text-lightbox-ink` | 白底醫學圖（心電圖、解剖圖、掃描附圖）在深色模式下維持淺色底圓角框，不反轉圖片；燈箱一律深底白字 |

深色模式（C-2，2026-12-06）：主站 `[data-ui="apple"]` 透過 `[data-theme="dark"]` 與 `@media (prefers-color-scheme: dark)` 搭配 `:root:not([data-theme="light"])` 提供同一份深色 token（`(print)` 列印頁與 `(exam)` 模擬考場維持淺色）。深色模式下 `--color-on-accent`（`text-on-deep`）改為深墨色 `#0B111C`，與提亮後的品牌藍／五考科 `deep` 皆達 WCAG AA 以上對比。元件一律只寫 token，禁止 `bg-white`、`text-black`（由 `check-ui.mjs` 護欄攔截）。

舊名（`text-strong`、`text-muted`、`bg-light`、`text-deep`、`bg-surface-hover`、`border-card-border`、`text-correct-text`、`text-on-mid`、`text-on-accent`…）還能用，B2 逐頁套用時換成新名，全部換完再刪

### 字級、形狀、尺寸、動態

| 用途 | 寫法 | 值 |
|---|---|---|
| 來源、標籤、輔助說明 | `text-meta` | 13px |
| 按鈕、清單、表單 | `text-ui` | 15px |
| 輸入框 | `text-base` | 16px（低於 16px iOS 會放大頁面） |
| 題幹、詳解、知識頁內文 | `text-body` | 17px |
| 區塊標題 | `text-title` | 20px |
| 頁面標題、大數字 | `text-display` | 24px |
| 首頁、章節頁、疾病題目頁、知識頁大標；作答結果頁的正確率數字 | `text-hero` | 30px |
| 字重 | `font-normal` `font-medium` `font-semibold`；頁面標題 `font-bold` | |
| 圓角 | `rounded-card`（主站 16）`rounded-btn`（主站 10）`rounded-chip`（6）`rounded-full`（按鈕、膠囊） | |
| 陰影 | `shadow-pop` | 只給浮層；卡片不加陰影 |
| 可點區域 | `min-h-(--tap)` `size-(--tap)` | 44px，觸控裝置 48px |
| 選項列、清單列 | `min-h-(--option-h)` | 56px，觸控裝置 60px |
| 頂端安全區與霧化帶 | `pt-(--chrome-top)`、`top-(--desk-bar)` | iPad 加到主畫面（standalone 且無 hover）時包含狀態列＋24px 系統霧化帶（`--chrome-top`）；一般瀏覽器等於 `env(safe-area-inset-top)`。md 以上的 `--desk-bar` 等於 `--chrome-top`；**所有貼頂元件（sticky、fixed、浮層與全螢幕面板）一律用 `--chrome-top` 讓開並鋪實心底色**（見本文件第十二節） |
| 內文欄寬 | `max-w-(--measure)` | 40rem |
| 動畫時間 | `duration-(--dur-fast)` 150、`duration-(--dur)` 200、`duration-(--dur-slow)` 300；`ease-(--ease-out)`、`ease-(--ease-drawer)` | 舊名 `--dur-base`、`--dur-panel` 是別名 |

間距用 Tailwind 的 4px 級距（`gap-2`、`p-4`、`space-y-6`）。卡片內距 `p-4 sm:p-6`（`<Card>` 預設），區塊之間 `space-y-6`

`cn()`（`src/lib/utils.ts`）已登記自訂字級、圓角、陰影，`cn("text-meta", "text-ink")` 兩個都會留下

改顏色的流程：改 `globals.css` → 開 `/dev/ui`「色彩與對比」，確認全部合格 → 更新本節表格

## 三、元件（`src/components/ui/`）

| 元件 | 檔案 | 用在 |
|---|---|---|
| `Button` `LinkButton` | primitives.tsx | `variant`：`primary`（深藍底白字主要，2026-12-03 起）、`strong`（同 primary）、`subject`（深考科色底白字主要）、`soft`（科目淡色）、`gray`（次要）、`danger`（刪除、清除）、`plain`（取消、文字按鈕）；`size`：`md`（32px 膠囊，點擊範圍 44）、`lg`（首頁、空狀態）。**一個畫面只有一顆 primary 或 subject**。動作用 `Button`、跳頁用 `LinkButton`；要套在別的元素上用 `buttonClass()` |
| `IconButton` | primitives.tsx | 只有圖示的按鈕，`label` 必填；切換型用 `pressed` |
| `FavoriteButton` | favorites/FavoriteButton.tsx | 收藏星號，行為不變 |
| `Badge` | primitives.tsx | 不能點的短詞：小兒、類型、草稿、來源。`tone`：neutral／blue／subject／correct／incorrect／warning／outline |
| `Card` | primitives.tsx | 白底＋細框線 `border-line`（2026-12-03 頁面底改淺後一律加框，手寫的白卡也要加）；`padding` none／sm／md |
| `SectionTitle` | primitives.tsx | 區塊小標，右側可放動作 |
| `ListCard` + `ListRow` | primitives.tsx | 清單。`href` 是連結、`onClick` 是按鈕、都不給是純顯示；`current` 標目前所在。`ListRow` 自己會包 `<li>` |
| `Disclosure` | primitives.tsx | 原生 `details`＋`summary`，server 元件可用 |
| `OptionRow` | primitives.tsx | 題目選項，外觀同後醫（2026-12-03）：白底細框；`selected` 品牌藍框＋實心字母；`correct`／`incorrect` 綠／紅框＋右邊「✓ 正解」「✕ 你的答案」；`missed`（沒選到的正解）綠框空心字母；`dimmed` 淡化。`multi` 複選、`locked` 作答後。`QuestionCard` 已改用它 |
| `Chip` | primitives.tsx | 篩選膠囊。`href` 用網址篩選（server 頁面），`onToggle` 是按鈕 |
| `Checkbox` `Switch` | primitives.tsx | 原生 `input`，表單送出、server action 都能用 |
| `TextField` `Textarea` `SearchField` `Select` | primitives.tsx | `label` 必填（放不下用 `hideLabel`），錯誤用 `error`。`Select` 是使用者選定的原生白底選單（取代 `NativeSelect` 加外框 label 的寫法；只要一個欄位不要 label 時仍可用 `NativeSelect`） |
| `ProgressBar` `Stat` `Spinner` | primitives.tsx | 進度；大數字；按鈕內的等待 |
| `EmptyState` | primitives.tsx | 空白、錯誤（`tone="error"`）、尚未開放。一定給下一步（`action`） |
| `Notice` | primitives.tsx | 頁面內提示條：blue／warning／incorrect／correct |
| `Segmented` `Tabs` | controls.tsx | 分段控制（2–5 個互斥選項）、並列檢視。選項可給 `href` 用網址切換；左右方向鍵可移動 |
| `Dialog` | overlays.tsx | 需要使用者決定才能繼續（交卷、清除、刪除）。主要動作放最右 |
| `Sheet` | overlays.tsx | 面板：手機從底部、md 以上從右側。目錄、出題設定、篩選 |
| `Menu` | overlays.tsx | ⋯ 選單；還不能用的項目給 `disabledReason` |
| `ToastProvider` `useToast` | overlays.tsx | 短暫的結果回報，可帶「復原」。**Provider 還沒掛進 `(site)/layout`**（B2 第 1 組掛），在那之前 `useToast()` 什麼都不做 |
| `PageHeader` | page.tsx | 每頁頂端：麵包屑、h1、說明、`meta`、右側動作。`size="hero"` 只給首頁與章節頁 |
| `CountLabel` | page.tsx | 題數文字：`<CountLabel count={47} cross={103} />` →「主章 47 題・跨章收錄 103 題」；`set="S6"` →「相關考題 N 題」 |
| `Skeleton` `SkeletonCard` `PageLoader` | Skeleton.tsx、PageLoader.tsx | 載入（已有） |
| `Hint` | Hint.tsx | 名詞解釋、操作提示（已有，見 [hint-system.md](hint-system.md)） |

元件分檔：`primitives.tsx`、`page.tsx` 沒有 `"use client"`，章節頁、知識頁這類 server 元件可以直接用；`controls.tsx`、`overlays.tsx` 是 client 元件

`Dialog`、`Sheet` 用原生 `<dialog>.showModal()`：Esc 關閉、焦點移進去並鎖在裡面、關閉後焦點回到觸發的按鈕、背景不捲動（計數式鎖定，兩個浮層同時關也不會卡住）、點背景關閉、Esc 不會傳到知識面板

內容類元件（`QuestionCard`、`ArticleRenderer`、`ScrollableTable`、`ChapterMap`）不重寫，B2 時只把內部的按鈕、標籤、框換成上表元件，`.kb-*` 類別裡的色碼與尺寸改吃 token

## 四、新畫面怎麼組

```tsx
import { PageHeader, CountLabel } from "@/components/ui/page";
import { Card, EmptyState, LinkButton, ListCard, ListRow } from "@/components/ui/primitives";

export default async function MistakesPage() {
  const list = await getMistakes();                       // 資料流程照舊
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6">
      <PageHeader title="錯題本" meta={<CountLabel set="P1" count={list.length} />} />
      {list.length === 0 ? (
        <Card padding="none">
          <EmptyState title="還沒有錯題" action={<LinkButton href="/quiz" variant="primary">去做題</LinkButton>}>
            答錯的題目會自動收進這裡
          </EmptyState>
        </Card>
      ) : (
        <ListCard label="錯題">
          {list.map((q) => <ListRow key={q.id} href={`/q/${q.id}`} title={q.stem} meta={q.source} />)}
        </ListCard>
      )}
    </main>
  );
}
```

每個畫面都要處理四種狀態：載入中（`loading.tsx` 或 `Skeleton`）、空白、錯誤（說明原因與下一步）、有內容

## 五、文字

- 繁體中文，標點用全形；句尾不加句號
- 按鈕用動詞：「開始測驗」「匯出 PDF」「再試一次」。不用「確定」「OK」
- 錯誤訊息說發生什麼事＋接下來怎麼辦：「讀不到題目。請確認網路連線，或稍後再試」。不寫「發生錯誤」
- 題數與來源用語依 [question-sources](../../specs/question-sources.md) 第三節；數字旁一律有單位
- 空狀態給下一步，不只寫「沒有資料」

## 六、什麼不准做

- 不寫色碼、px 字級、任意圓角；不用 Tailwind 預設色盤、預設字級（`text-sm`、`text-xs`…）、預設圓角與陰影
- 卡片不加陰影、不卡片套卡片；陰影只有浮層（`shadow-pop`）
- 綠、紅、橘只代表答對、答錯、警示；考科色只用來表示考科
- 一個畫面不放兩顆主要按鈕
- 可點的東西不小於 44×44px（外觀可以小，用 `::after` 外擴）；不用 `<div onClick>`、`<span onClick>`
- 不用 `100vh`（用 `dvh`）；不關閉縮放；輸入框不小於 16px
- 動畫只用在換題、面板開合、作答回饋，150–300ms，只動 transform 與 opacity（[motion-audit](motion-audit-2026-10-28.md)）
- 不改路由、資料查詢、server action、網址參數來配合外觀

## 七、`/dev/ui`

本機 `pnpm dev` 後開 `http://localhost:3000/dev/ui`（正式環境回 404）

- 「全部」：色彩（即時算出的對比數字與合格標記）、字級、形狀、每個元件的每種狀態
- 「淺／深並排」：左右兩個 iframe 分別鎖定淺色與深色，各自即時量測對比
- 「390px 並排」：同一頁放進 390px 與寬版兩個 iframe，媒體查詢照各自寬度生效
- `?frame=1`：不含標題與目錄，給 iframe 用；`?theme=light|dark` 強制預覽框的外觀模式
- `?style=outlined|soft|toolbar|searchable`：舊的下拉選單對照（第八節）

新增元件時在 `src/components/dev/UiGallery.tsx` 加一個區塊，所有狀態都要擺出來

## 八、下拉選單對照（原 ui-library.md，2026-11-02）

四款都以同一組科目／梯次資料比較，選單與套用按鈕採相同控制高度；可切窄版、停用狀態及實際套用預覽選擇

| 樣式 | 入口 | 設計方向 | 取捨 |
|---|---|---|---|
| 原生白底 | `/dev/ui?style=outlined` | 獨立白底欄位、細框線，搭配白底套用按鈕 | 開啟後使用裝置原生選單，展開樣式依系統而異 |
| 柔和填色 | `/dev/ui?style=soft` | 灰底圓潤欄位、淡藍主要按鈕 | 邊界較輕，需要留出欄位間距 |
| 整合工具列 | `/dev/ui?style=toolbar` | 選單與動作集中在一組連續工具列 | 窄版改為垂直排列，適合一組共同套用的條件 |
| 可搜尋清單 | `/dev/ui?style=searchable` | 展開後可打字找選項，選取後收合 | 互動較多，手機不呼叫系統原生選取器 |

- 2026-11-02 使用者選定**原生白底**，已套用搜尋頁科目與梯次；可搜尋清單暫不全站套用
- 正式元件：`Select`（本文件第三節）；`NativeSelect` 與對照庫共用 `src/lib/ui.ts` 的 `nativeSelectClass`
- 新增樣式：在 `src/lib/ui-library.ts` 的 `SELECT_STYLES` 加一列，在 `src/components/dev/SelectLibrary.tsx` 加外觀；使用者選定後才移進正式元件

## 九、B1 驗收紀錄（2026-11-13）

- token、元件、`/dev/ui`、本文件、護欄腳本完成；尚未替換任何頁面（B2 才逐頁套用）
- 可見變化只有兩處：`text-ink-muted`（舊 `text-muted`）由 `#6E6E73` 加深為 `#6B6B70`；收藏提示泡泡改用 token（字 12→13px、陰影改 `shadow-pop`）
- `text-body` 色名全站改為 `text-ink`（73 檔、148 處），瀏覽器量測舊頁面顏色不變
- 浮層以 Chrome DevTools Protocol 實測：開啟時焦點進入、Tab 不離開、Esc 關閉後焦點回到按鈕、背景解鎖；Menu 上下鍵與 Esc 正常
- `/dev/ui` 的對比表抓到的既有問題（B2 處理）：
  1. `pillSubjectSoft` 的 `subj-deep` 字在 BM／FA／MS 淺色底上 4.15–4.46:1（新 `soft` 按鈕已改用 `subj-ink`）
  2. 題卡選錯的 ✕ 圖示 `text-incorrect` 在 `incorrect-strong` 底上 2.87:1（新 `OptionRow` 已改用 `incorrect-ink`）
- 與規格不同的決定：
  1. 減少動態效果時 `--dur-*` 不歸零：沿用 [motion-audit](motion-audit-2026-10-28.md) 的決定（保留淡入淡出，只拿掉位移）
  2. `rounded-card`／`rounded-btn` 在主站維持 Apple 值 16／10（規格表寫後醫的 12／8，但要求「畫面不應有可見變化」）；2026-11-13 採用 P1 後改成 12／8
  3. 多一個 `controls.tsx`（Segmented、Tabs 需要鍵盤處理，必須是 client 元件）；`Checkbox`、`Switch` 用原生 input 放在 primitives，server 頁面的表單也能用
  4. 護欄基準是實測值（色碼 31、任意字級 31、預設字級 524、預設圓角 49、shadow 41、預設色盤 40、pill 字串 26、div onClick 0），規格的數字是粗估

## 十、建議修改與決定（2026-11-13 全部採用）

使用者在比對頁（claude.ai artifact，現在／建議並排）逐項選擇：P1–P7 全部採用，第 1 組已套用的可見變化（側欄字級、手機登入鈕、404 頁、DEV 色帶、輔助文字色）全部保留。`/dev/ui` 的比對區已移除

| # | 建議 | 理由 | 影響範圍 | 決定 |
|---|---|---|---|---|
| P1 | 圓角收小：卡片 16→12、按鈕與選項列 10→8 | 規格與後醫用 12／8；比較方正、資訊密度感高。按鈕仍是膠囊 | 全站，只改 `globals.css` 兩個值 | ✅ `[data-ui="apple"]` 的兩個值改 12／8 |
| P2 | 題幹 16→17px、詳解 15→17px（選項維持 15） | 規格的 `text-body` 給題幹、詳解、知識頁內文；同時處理 UI 體檢 M4 | 題卡、知識頁內文（B2 第 4、6 組） | ✅ 題卡題幹、詳解改 `text-body`；知識頁內文留到第 6 組 |
| P3 | 側欄目前所在：深藍底白字 → 淺藍底深藍字 | 深藍實心塊會和頁面裡的主要按鈕搶注意力；後醫與 iPadOS 側欄做法 | 側欄（B2 第 1 組，改一行） | ✅ `bg-blue-light text-blue-ink` |
| P4 | 淡色科目按鈕的字由 `subj-deep` 改 `subj-ink` | 對比修正：基醫、基護、內外只有 4.15–4.46:1 | 所有 `pillSubjectSoft`（換成 `Button variant="soft"` 時自動套用） | ✅ `pillSubjectSoft` 與 9 處淺科目底的選中、標籤字一起改 |
| P5 | 選錯的 ✕ 圖示由 `incorrect` 改 `incorrect-ink` | 對比修正：2.87:1 低於圖示的 3:1 | 題卡（B2 第 4 組，換成 `OptionRow` 時自動套用） | ✅ 題卡 `XCircle` 改 `text-incorrect-ink` |
| P6 | 頁面大標 30px 只留首頁與章節頁，其他頁 24px | 知識庫、系統、類型、比較表頁的標題和首頁同級 | 約 8 頁的 h1（換成 `PageHeader` 時） | ✅ 30px 保留首頁、章節頁、疾病題目頁、知識頁（`text-hero`），其餘 20 處 h1 改 `text-display` |
| P7 | 白色面板（`Panel`）拿掉極淡陰影 | 規格：卡片不加陰影，只有浮層有 | 知識頁、出題頁的白色面板 | ✅ `Panel`、`ReadingFrame`、`ArticleView`、`ArticleCard`；可點的連結卡（科目、章節、比較表）保留 hover 浮起陰影 |

## 十一、B2 套用紀錄

### 第 1 組：外框（2026-11-13）

範圍：側欄 `AppSidebar`、手機頁籤 `MobileTabBar`、手機頂欄 `MobileTopBar`、電腦返回列 `DesktopBackBar`、回到頂端 `ScrollTopButton`、帳號區（`UserStatus`、`GoogleLoginButton`、`LogoutButton`）、DEV 色帶與開關、主站 404 頁；`ToastProvider` 掛進 `(site)/layout`

- 新增 token `text-caption`（11px），只給手機底部頁籤文字（iOS tab bar 的字級，原本寫 `text-[0.6875rem]`）
- 側欄收合鈕改用 `IconButton`；404 頁改用 `EmptyState`＋`LinkButton`
- 可見變化：
  1. 側欄連結 14→15px、群組小標 12→13px、品牌字 18→20px；手機頂欄標題 18→17px
  2. 圓角 `rounded-lg`（8）→ `rounded-btn`（主站 10）；側欄浮層與回到頂端按鈕的陰影改 `shadow-pop`；側欄浮層的暗幕由 20% 黑改 `--scrim`（40%，與其他浮層一致）
  3. 手機右上「登入」按鈕由約 36px 高的膠囊改成標準 `Button`（32px，點擊範圍 44）
  4. DEV 色帶與開關由橘底白字（2.1:1）改淺橘底深字（`warning-bg`／`warning-ink`），只有管理者看得到
  5. 404 頁拿掉大字「404」，改成圖示＋標題＋說明＋兩顆按鈕
- 沒有改路由、資料查詢、server action、網址參數
- `check-ui`：任意字級 31→28、預設字級 524→511、圓角 49→43、shadow 41→38、預設色盤 40→37、pill 字串 26→24（之後護欄排除 `/dev` 展示頁，基準重算）
- 截圖：首頁、科目、章節、知識頁、我的、404，各 1440 與 390，套用前後並排比對
- 鍵盤：側欄收合鈕、頁籤、返回列都可用 Tab 到達，焦點框可見；Esc 不適用（外框沒有浮層，側欄浮層維持原行為）

### 作答頁與刷題頁（2026-12-03，仿後醫）

- 選項改用 `OptionRow`（`QuestionCard`）；作答頁右上角設定改 ⋯，其他作答功能不動
- 刷題頁 `/quiz`（`src/components/quiz/PracticeSetup.tsx`）：科目膠囊＋可收合條件（章節、考試範圍、題目來源）＋即時「符合 N 題」（寬螢幕右側、窄螢幕黏在底部）＋記住上次條件。題數來自靜態檔 `public/quiz-index.json`（`database/scripts/export_quiz_index.py`），不查 Supabase；「沒做過／曾答錯」選到時才呼叫 `listAnswerStatus`。舊網址 `/quiz/[subjectId]` 轉到 `/quiz?subject=`。本機預覽 `/dev/practice`
- 頁面底改後醫 `#F7F8FB`／側欄 `#F1F3F8`，白卡一律加 `border-line`

### 元件對照決定（2026-12-03）

逐項決定紀錄在元件對照表（claude.ai artifact「測驗網元件對照」）。已套用：

- 主要按鈕全站深藍底白字（`primary`、`pillTint`、`buttonLarge` 與手寫的 bg-mid 按鈕）；考科色主要按鈕改深考科色底白字（`subject`、`pillSubject`）
- 卡片不加陰影（只有浮層用 `shadow-pop`），hover 改底色
- 作答頁、刷題頁按鈕一律 `size="lg"`（44px，觸控 48）
- 作答設定面板的開關改用 `Switch`
- 送分題、爭議題用 `Badge tone="warning"`，疾病標籤用 `Badge tone="outline"`
- 不改：字級、膠囊按鈕形狀、文字／刪除／圖示按鈕、Chip、勾選框、輸入框、考試範圍選單、題卡外框、詳解旁「正解 A」

## 十二、頂端霧化帶（`--chrome-top`，2026-12-07）

iPad 從主畫面（standalone）開啟網站時，系統會在狀態列下方疊約 24px 的霧化帶；貼頂的工具列、按鈕捲進去會變模糊、不易點按。

- **Token**：`src/app/globals.css` 定義 `--chrome-top`：一般瀏覽器為 `env(safe-area-inset-top, 0px)`；`@media (display-mode: standalone) and (hover: none)` 時為 `calc(env(safe-area-inset-top, 0px) + 24px)`。`--safe-top` 為相容別名；`md` 以上的 `--desk-bar` 等於 `--chrome-top`
- **硬性規則**：
  1. 貼頂的元件（`MobileTopBar`、`AppSidebar`、作答頁工具列、知識頁浮動返回鍵 `TitleBack`、`Sheet`／`Dialog`、表格閱讀器 `.kb-table-reader-*`、知識面板 `KnowledgePanel`、燈箱 `ZoomableFigureImage`、模擬考頁首、列印工具列）一律以 `--chrome-top`（或 `md` 以上的 `--desk-bar`）讓開
  2. 頂端讓開的區塊必須用**實心不透明底色**（`bg-page`、`bg-card`、`bg-sidebar`、`bg-lightbox`，不用半透明加 `backdrop-blur`），避免捲動文字透過系統霧化帶透出
  3. 底部浮層與容器內捲動的黏性列維持依各自容器定位，不加 `--chrome-top`
- **開發模擬**：本機開發環境網址加上 `?sim=standalone` 會設定 `data-sim-standalone`（記在 `localStorage`，站內跳頁持續；`?sim=off` 關閉），將 `--chrome-top` 設為 `calc(20px + 24px)` 並在畫面最上端疊一條同高、可點穿的半透明霧化層。驗收以 `1180×820` 與 `820×1180` 檢查各貼頂元件是否完整落在霧化帶下方

## 十三、按鈕位置（批次 21a，2026-12-08）

1. **同一組按鈕裡，主要動作（深色、實心）放右邊**，次要（淺色、文字鈕、取消）放左邊
   - 理由：Apple HIG 與 Material 都把主要動作放在後側（右）、取消在前側（左），視線由左往右讀完選項才落到「確定」
2. **表單送出鈕放表單右下角**，取消或「返回」放它左邊（編輯模式若有「刪除目標」等破壞性按鈕，放表單左下角與送出組拉開距離）
3. **確認視窗**：確定在右、取消在左；**刪除、清除、撤回這類動作**位置不變，但按鈕改紅色（`danger`），且按 Enter 的預設焦點放在「取消」
4. **方向性的成對按鈕照方向**：「上一題」在左、「下一題」在右；「返回」在左上。這不算違反第 1 條
5. **例外需寫明理由**：寫不出理由的就照第 1 條改
   - 例外：模擬考作答中的「上一題／下一題／取消作答」為仿考選部電腦化測驗排版
   - ~~例外：首頁 Hero 主要動作放左~~：批次 24b 首頁改成 Dashboard（小標題列＋「今天做這些」待辦卡），每列的按鈕靠右、第一列是主要動作，這個例外取消
6. **卡片內直接移除資料的刪除鈕，一律先跳確認視窗**：取消在左（預設焦點）、刪除（紅色）在右；文字寫清楚刪了什麼、能不能復原（已套用：無法儲存的作答、模擬考未存進帳號的作答）
7. **確認視窗的取消鈕一律用 `plain`**（作答頁的「繼續作答」也一樣；作答頁底部面板的「繼續作答」不是確認視窗，維持 `gray`）

## 十四、搜尋框（批次 21b，2026-12-08）

全站搜尋只分三種，各有固定外觀，讓使用者看外觀就知道按下會發生什麼：

| 種類 | 做什麼 | 外觀 | 用在 |
|---|---|---|---|
| **送出型**（`SearchBox`／`/search`） | 跳到搜尋結果頁或在結果頁送出 | 放大鏡＋框＋**「搜尋」按鈕**；框上方一行「搜尋範圍：XX」 | 全站搜尋 `/search`、知識庫首頁與系統／類型頁、比較表考題分頁 |
| **篩選型**（`SearchField`） | 在這一頁的清單裡即時篩，不跳頁 | **漏斗圖示**＋框，沒有按鈕；placeholder 用「篩選…」開頭；框下顯示「共 N 筆」；有字時右邊出現 × | 疾病索引側欄、知識庫表格分頁 |
| **圖示型** | 空間不夠時的入口 | 只有放大鏡鈕 | 章節頁與知識頁目錄頂端（手機頂欄待決定） |

- **篩選型不放按鈕的理由**：結果邊打邊出現，放按鈕反而讓人以為會跳頁；改用漏斗圖示和「篩選」字樣，和送出型清楚區分
- **送出型窄寬縮排**：寬度不足 360px 時，「搜尋」按鈕可只保留放大鏡圖示，但仍是一顆送出按鈕
- **圖示型帶範圍與返回**：按下圖示型搜尋一律帶入目前範圍（例如某科或知識庫）前往 `/search`，並靠 `/search` 標題上方的「← 返回」回到原頁（直接打網址或從側欄／底部頁籤「搜尋」進入時不顯示返回）
- **手機頂欄不加放大鏡**：底部頁籤第 2 格已常駐「搜尋」，頂欄右側留給登入鈕與 DEV 標記，重複放反而擠
- **`/search` 即時搜尋與「搜尋」按鈕並存**：送出型在結果頁可以同時即時更新；按鈕是給習慣按 Enter 或按鈕的人，按下立刻套用並收起鍵盤

## 十五、長清單（批次 22b，2026-12-08）

使用者希望**除了知識頁、科目（章節）頁之外，其他頁盡量不用一直往下捲**。長清單一律照下面五點處理：

1. **題目清單超過 20 題**：每 20 題一組分頁籤（1–20、21–40…）＋上方題號方格；點題號自動切到那一組並捲到該題
   - 題號方格沿用測驗結束頁答案方格的上色（答對綠、答錯紅、沒作答灰），登入者作答後即時變色
   - 不用「收合成一行」的理由：這兩頁是要邊看邊作答的，收合會打斷作答；測驗結束頁是回顧，所以用收合
   - 看過的組只是隱藏、不卸載，切來切去已作答的題卡不會被重置
   - 元件：`PagedQuestionList`（`src/components/quiz/`），題卡用 `TrackedQuestionCard` 包；用在疾病頁、歷年單卷
2. **卡片或連結清單的分組超過 5 項**：先顯示前 5 項＋「展開其餘 N 項」（`ExpandableRows`）；章節弱點、各章正確率這類同理（「顯示更多」「展開全部 N 章」）
3. **很多分組的頁面**：上方給一個篩選（系統下拉 `SystemDropdown`，或分頁籤），預設看「全部」但各組照第 2 點收起（速查頁、兒科專區用 `OrganSystemSelect`）
4. **有搜尋或篩選文字時，符合的組自動展開**（知識庫表格分頁；選了系統或類型的分組直接全展開）
5. **展開狀態不用存**；網址參數記住目前分組或分頁籤（`?g=` 題目組別、`?sys=` 系統、`?d=` 裝置分頁籤），用 `replaceState`／`router.replace` 寫入，離開再按返回會回到同一處

套用頁面與改前改後高度見 `docs/specs/reports/report-22b.md`。

## 十六、Dashboard 卡片（批次 24b，2026-12-09）

首頁（電腦、iPad）改成 Dashboard：資訊濃縮成一格一格的卡片，一眼看完，點進去才看細節（參考 iPadOS 小工具、健康 App「摘要」、健身 App 活動摘要）。

**何時用**：只用在背景有插畫或會變色的頁面（目前只有首頁）。一般頁面仍然用 `Card`（白底、不透明），不要為了好看到處換成材質底

**元件**：`DashCard`、`DashCardTitle`（`src/components/ui/dash-card.tsx`，展示在 `/dev/ui` 的「卡片與清單」）

| 項目 | 規則 |
|---|---|
| 材質底 | `bg-card/94` ＋ `backdrop-blur-md`。94% 是量過的：夜晚天空（最深的 `#121E3A`）上 `text-ink-muted` 對比 4.5:1，再透明就不過 WCAG AA。深色模式同一份寫法。「降低透明度」偏好由 `globals.css` 統一改成實心、拿掉模糊 |
| 數量 | **一個畫面最多 8 張模糊卡**（每張都是一層 backdrop-filter）。首頁已登入版電腦、iPad 剛好 5 張（目標、今天做這些、這週、弱點章節、快速前往；批次 27 把三張數字卡與長條圖合成一張「這週」），手機 3 張，要加新卡就得先合併掉一張。頁尾的隱私說明／更新紀錄用實心 `bg-card/94`，不加模糊 |
| 大小 | 欄寬 12 格：目標 5＋今天做這些 7（md 各 6）；「這週」整列 12；弱點章節 7＋快速前往 5。手機（<md）單欄：今天做這些 → 目標 → 快速前往，**不放數字、長條圖與弱點章節**（批次 27a，快速前往在 iPhone 13 不用捲就看得到） |
| 整張可點 | 標題用 `DashCardTitle href`：標題旁出現 ›，連結用 `::after` 撐滿整張卡；焦點外框畫在整張卡上；滑過時只有標題變藍，**整張卡不變底色**（12-10 使用者：不需要，且會變半透明）。卡片裡獨立的按鈕、連結要放在標題**之後**（DOM 順序），而且自己要 `relative`（`LinkButton`、`buttonClass` 已經是）；右上動作放 `DashCardTitle action`。整張卡的連結只能有一個，裡面再有連結要各自去不同的頁 |
| 按鈕 | 主要動作在右（見第十三節）。一個畫面一顆 primary：「今天做這些」第一列是 primary，其餘 `soft` |
| 標題列 | 縮小靠左（`text-display`），右邊放日期（md 以上）。**手機**（批次 27a）：頂欄已寫「多保命護理測驗」，標題列只留 `sr-only` 的 h1，日期移到「今天做這些」（未登入是「開始讀書」）卡標題右邊；字色用 `--hb-ink`／`--hb-ink-muted`（`globals.css` `.home-stage`），夜晚天空上自動改淺色 |
| 背景 | `HomeBackdrop` 是 `position: fixed`，外層 `.home-stage` 用 `clip-path: inset(0)` 剪回內容欄；海浪貼在畫面底（手機在底部頁籤上方，用 `--chrome-bottom`）。內容底部留 `--hb-wave-h`。不用 `background-attachment: fixed`（iOS Safari 不支援）。電腦、平板不放漂浮封面（會被卡片蓋住），只留手機從海裡探頭的兩本 |
| 天空 | 淺色模式依台灣時間分四段（早晨 05–10、白天 11–15、傍晚 16–18、夜晚 19–04），`HomeBackdrop` 加 `data-sky`；顏色變數用 `@property` 註冊，換段時 600ms 漸變。深色模式不套。預覽：`?demo-sky=morning|day|dusk|night`（只在 `next dev`） |
| 「這週」卡 | 批次 27b，電腦、iPad 才有。左：近 7 天每日作答長條（數字放長條裡，見第十七節）；右：作答題數、正確率，各附「上週」與 ▲▼ 差（▲ `text-correct-ink`、▼ `text-incorrect-ink`，一定帶符號與數字；持平不上色）。上週用 `user_activity.days` 再前 7 天（`computeWeekCompare`），不新增查詢；沒有上週資料只顯示這週；這週與上週都沒作答時整張不出現。不放「答錯題次」（和「今天該複習」重複） |
| 預覽 | `?demo-dashboard=1` 用假資料填滿「今天做這些」與「這週」卡（可與 `?demo-plan=active|mixed|empty` 併用）；只在 `next dev` 有效 |

## 十七、圖表（批次 27，2026-12-09）

**長條上的數字**（`src/components/ui/bar-chart.tsx` 的 `BarColumn`；規則函式在 `src/lib/bar-chart.ts`，測試 `scripts/test-bar-chart.ts`）

1. **數字放在長條裡面（貼底，使用者 12-09：不管幾題，數字都在同一高度）**；長條實際高度小於「數字高度＋上下各 2px」（13px 字級 → 17px）時，才放在長條上方。例：最高 6 題、繪圖區 64px，2 題（21px）、1 題（11px → 放上方）、0 題（2px 細線，放上方）
2. **判斷用長條實際高度**（依 `value / max × 繪圖區 px` 算出來），不靠數值大小猜；同一個 1，最大值是 2 時在裡面、最大值是 40 時在上方
3. 有值的長條最矮 4px，0 畫成 2px 細線；繪圖區高度不小於 `BAR_PLOT_MIN_PX`（放上方的數字也塞得進去）
4. **對比**：數字用 `text-ink`（使用者 12-09 要淺一點）。2026-12-09 量過：淺色（`#3A3A3C`）對灰色長條 9.5:1、各考科與品牌 accent 3.5–5.0:1；深色（`#D3D8E2`）對灰色 7.6:1、accent 3.6–3.8:1，皆 ≥ 3:1（數字是輔助，值也在 title／螢幕閱讀器）。不要用 `text-ink-muted`（彩色長條上只有 1.7–2.3:1）或 `text-on-deep`
5. 套用：考點地圖逐年小長條（`ChapterTrendBar`）、首頁「這週」。**沒有在長條上標數字**的圖不套這條：`DailyChart`、`UsageChart`、管理頁使用統計只有軸上刻度，數值在 hover 提示與螢幕閱讀器表格，維持原樣

新增有數字的長條圖一律用 `BarColumn`，不要自己算高度與位置

## 十八、返回鍵（批次 27d 補寫，2026-12-09）

- **一般規則：回上一頁**（點進來之前的那一頁）。站內有上一頁就用瀏覽器上一頁（保留捲動位置），從外部連結直接進來才走 `parentOf` 的上一層。手機頂欄（`MobileTopBar`）與電腦版標題左邊（`TitleBack`／`BackButton`）共用 `useBackLink`；按鈕文字寫「返回」，不寫上一層的名稱。分區首頁沒有返回鍵
- **例外：章節閱讀頁（`/chapters/<id>`）一律回該科的科目頁**（章節列表），不看瀏覽紀錄。理由：章節頁用下拉換章會累積很多歷史，回上一頁只會在章與章之間來回
  - 做法：`ReadingSidebar` 用 `useRegisterBackOverride`（`src/components/shell/BackOverride.tsx`）登記 `{ href: /subjects/<科目>, label }`；`useBackLink` 讀到時 `fixed` 為 true、不攔截成上一頁；電腦版與手機頂欄的按鈕改寫成 label。頁面離開時自動清除
  - 文字：「← <科名>全部章節」（例：← 藥理全部章節；2026-12-09 使用者選定，`ReadingSidebar` 的 `useRegisterBackOverride` 呼叫）
  - 章節測驗頁（`/chapters/<id>/quiz`）不在此例外，仍回上一頁／本章
- 新增其他例外時：寫理由、在這裡列一行，並用 `useRegisterBackOverride` 登記，不要在各頁自己攔截 `history.back()`

**章節頁的學校考試標記**：◎期中考（`SchoolPlanChapterBadge`）放在右邊內容區的章標題右側；目錄欄的章名下拉鈕不放。下拉選單的選項仍保留 ◎ 圖示（`iconOnly`），切換時看得出哪些章要考。手機抽屜目錄同規則
