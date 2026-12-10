# 批次 33：詳解與章節頁小修、返回保留狀態、疾病標籤卡片、趨勢圖刻度

- 規劃：Opus（2026-12-10）。來源：使用者 12-10 走站回饋（5 張截圖）
- 分支：worktree `../rnhighpass-quiz-d`，從 main 開 `b33a-quick-fixes`，33b 從 33a 的分支接著開 `b33b-state-and-cards`（整批審核，見 agent-workflow 第三節）
- 製作：33a 改 **Sonnet high**（12-10 晚，併入 Sonnet 批次 A，見 checklist-2026-12-10）；33b **Neon high**（週日起）；33c 併入 Sonnet 批次 D
- 不碰 Supabase、不部署。報告 `docs/specs/reports/report-33a.md`、`report-33b.md`，截圖 `screens-33/`（1440 寬為主，iPad 1024 補一張即可）
- 硬碟 < 10 GB 不跑 build，只跑 `npx next typegen && npx tsc --noEmit`、eslint、`node scripts/check-ui.mjs`。收工關 dev server、刪 `.next`，中文回報

---

## 33a 小修（Sonnet high）

### 1. 章節下拉選單出現兩條捲軸

- 原因：`ReadingSidebar.tsx` 把 `ChapterPicker` 放在 `{body}` 裡，`body` 又在 `<nav className="overflow-y-auto">` 裡；下拉選單（`max-h-[60vh] overflow-y-auto`）撐大了 nav 的捲動範圍，所以選單自己一條、nav 一條
- 改法：把「放大鏡＋ChapterPicker」那一列移到 nav **外面**（放在 `BackButton` 下面、nav 上面，跟返回鍵一起固定），nav 只放目錄。選單的高度改成 `max-h-[min(60vh,calc(100dvh-var(--desk-bar)-8rem))]`，不超出畫面
- 手機版的 TocDrawer 也用同一個 `body`，確認抽屜裡選單一樣只有一條捲軸
- 驗收：1440、1024 打開章節選單，只看到選單自己的捲軸；目錄很長時目錄照常捲動

### 2. 「本章相關比較表」預設展開

- `chapters/[chapterId]/page.tsx` 約 231 行的 `<details data-topic>` 加 `open`
- 它有 `data-topic`，「全部收合」仍會收起它，這樣可以
- 驗收：進章節頁不用點就看得到比較表卡片

### 3. 詳解裡的表格改成【表格】一段

- `QuestionCard.tsx`：`tables` 目前接在四段詳解後面、沒有標題。改成跟四段一樣的 `<section className="px-3.5 py-1.5">`，標題 `【表格】`，內放 `TableModalLink`（inline）列
- 位置：在【延伸提醒】之後、「相關知識頁」之前；舊題只有 `explanation_text` 的 fallback 也一樣加在後面
- 沒有表格就不出現這段

### 4. 「相關知識點」改叫「相關知識頁」

- `QuestionCard.tsx` 第 446 行標題，及第 69 行註解
- 全站 grep「相關知識點」，同一個東西的文案一起改（`ChapterMap`、`TopicSection`、`DiseaseSidebar` 若有同義的標題也改；說明文件不用改）

### 5. 詳解底下三種連結膠囊統一大小

現在三種：表格（`rounded-btn min-h-8 text-meta`、圖示 14）、知識頁（`rounded-full min-h-9 text-ui`、圖示 16）、其他章節（`rounded-full py-1 text-meta`、圖示 12），當初沒有刻意區分，是不同批次各寫各的

- 統一成：`rounded-full`、`min-h-8`、`px-3 py-1`、`text-meta font-medium`、圖示 14，`gap-1.5`；三種都保留觸控延伸（`after:-inset-y-1.5`）
- 顏色照舊分類：表格＝考科色（subj），知識頁＝藍（deep／blue），其他章節＝ink，hover 各自用原本的色
- 抽成 `QuestionCard` 內一個小函式或常數（`LINK_PILL`），三處共用；`TableModalLink` 的 inline 外觀改成同一組 class（card 外觀不動）
- 驗收：截圖一題同時有表格、知識頁、其他章節的詳解

### 6. 表格彈窗的「看完整頁面」移到右下

- `TableModalLink.tsx` 底部那列加 `flex justify-end`，跟全站 Dialog 的動作鈕（`justify-end`）一致
- 當初放左邊沒有特別理由，只是預設對齊

### 7. 所有表格拿掉直線

- `ComparisonTableView.tsx` 第 67、80 行的 `border-r … last:border-r-0` 拿掉，只留橫線；跟知識頁 `.kb-table-wrap`（本來就只有橫線）一致
- 不分「PDF 來的表」和「知識頁的表」，全站同一種外觀
- 拿掉直線後欄與欄靠留白分開：儲存格 `px-3` 改 `px-4`；第一欄（項目名稱）`font-medium text-ink-strong`
- 驗收：比較表彈窗、`/tables/<id>` 完整頁、知識頁表格各一張截圖，寬表格（4 欄以上）也一張

---

## 33b 狀態保留、疾病標籤卡片、趨勢圖刻度（Neon high）

### 1. 從完整頁面返回時，展開狀態與位置不見

情境：章節頁 → 題目詳解的表格 → 看完整頁面（`/tables/<id>`）→ 返回。回來後展開的段落全收起、作答顯示的詳解不見、也不在原來位置

- 原因：章節頁的段落用原生 `<details>`、詳解顯示是元件 state；整頁離開再回來會重新渲染成預設值，段落收起後高度變了，瀏覽器的捲動還原也對不上
- 做法：寫一個共用 hook（例如 `useRestoreOnBack(key)`），只用 **sessionStorage**（不碰資料庫）
  1. 離開前（`pagehide`、點站內連結時）記下：開著的 `details` 的 id、已顯示詳解的題目 id（含選了哪個選項）、`scrollY`
  2. 回到同一個網址、而且是返回（`performance.getEntriesByType("navigation")[0].type === "back_forward"`，或 Next 的 popstate）時還原：先展開、再顯示詳解、最後捲到原位置
  3. 一般從別處點進來（不是返回）不還原，維持預設
  4. 只存最近 5 個網址，避免 sessionStorage 越堆越多
- 套用：章節頁（考點總覽與題目瀏覽兩種檢視）、疾病頁 `/diseases/[tag]`。其他頁先不套，回報裡列出還有哪些頁有同樣問題
- 已登入使用者的作答紀錄本來就會存；這裡只是「畫面還原」，不重新送出作答
- 驗收：照上面情境走一次，回來後展開的段落、詳解、位置都在；錄 2 張截圖（離開前、返回後）

### 2. 疾病標籤點了出現小卡片

- 現在 `QuestionCard` 第 481 行的疾病標籤是 `Badge`，不能點
- 改成按鈕：電腦版 hover 停 300ms 或點一下出現卡片；觸控點一下出現；**不直接跳頁**。點卡片外、Esc 關閉
- 卡片內容：
  1. 疾病名
  2. 歷年題數（「歷年 N 題」）
  3. 有對應知識頁就列（藍色連結，點了開知識面板，跟相關知識頁一樣）
  4. 按鈕「看這個疾病的題目」→ `/diseases/<tag>`
- 資料：用 19c 疾病索引已經有的靜態資料（題數、知識頁對照），不查 Supabase；若要新增靜態檔，在 `export_all_static.sh` 的流程裡產生
- 元件：全站目前沒有 popover，請在 `components/ui/overlays.tsx` 加一個 `Popover`（優先用原生 `popover` 屬性＋CSS anchor 定位，不支援時退回絕對定位），並加到 `/dev` 的 UiGallery
- 3,000 人：純靜態檔，0 新增查詢

### 3. 趨勢長條圖改成刻度線（像 Apple 健康）

- 現在每根長條裡都寫數字（截圖：2 2 1 1 1 0 1 1 1 1）。改成：
  1. 長條裡**不寫數字**
  2. 圖的**右側**放淺灰刻度數字（`text-ink-muted`、`text-meta` 再小一號亦可），每個刻度一條橫向**虛線**貫穿繪圖區（`border-dashed border-line`）
  3. 刻度取整：最大值 ≤ 2 → 0、1、2；≤ 5 → 0、5；≤ 10 → 0、5、10；之後用 1／2／5×10ⁿ 的步距，最多 3 條線（含 0）；最上面一條是「≥ 最大值的最小整齊數」
  4. 0 那條線用實線當底線
  5. 每根長條的實際題數放在 `title`／`aria-label`（「112 年 1 題」），hover 看得到，讀屏軟體也讀得到
- 範圍：`ChapterTrendBar` 和 `components/ui/bar-chart.tsx` 的所有使用處（章節頁頭、各考點區塊、科目頁的小圖）都改成同一種；請先 grep `BarColumn` 列出使用處寫進報告
- `ui-system.md`「圖表」那節同步改寫（數字放進長條的規則刪掉，改成刻度線規則）
- 驗收：截圖 3 種最大值（2、5、15 左右）的圖

---

## 33c 「更多」頁加贊助頁（待使用者回覆後開）

- 位置：「更多＆設定」頁加一列「贊助我們」→ 新頁 `/support`（未登入也能看）
- 內容草稿（數字只寫約略，標「約」）：
  1. 這個網站為什麼免費、誰在維護（一兩句）
  2. 每月固定花費：Cloudflare Workers 付費方案約 US$5／月（約 NT$160）、網域約 NT$350／年（以 Cloudflare 帳單為準）
  3. 考季：每年約 5–7 月（考前三個月）會開 Supabase 付費版，約 US$25／月（約 NT$800），讓考前人多時登入、存紀錄不會卡
  4. 贊助方式按鈕（**待使用者給連結**）
- UI 照 ui-system：一張花費表（項目／約多少／什麼時候），不做進度條、不放金額目標，除非使用者要
- 使用者 12-10：文案幾乎全部搬 `/Users/jimmy/Projects/多保命/sponsor.html`（金額選項 NT$100／300／500／1,000／自訂、永遠免費、上岸後回來贊助、沒閒錢可以貢獻知識口訣、Email／Threads／Instagram），再加上面的花費表；綠界連結還在申請，按鈕停用並寫「贊助連結申請中」，連結做成一個常數，之後只改一處
