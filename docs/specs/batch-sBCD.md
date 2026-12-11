# Sonnet 批次 B、C、D：手機排版、錯題與統計、其他頁

- 規劃：Opus（2026-12-11）。項目編號對照 [checklist-2026-12-10.md](checklist-2026-12-10.md)，每項的原話與截圖說明都在那裡
- 製作：**Sonnet high**，B → C → D 一路做完再交 Opus 整批審（agent-workflow 第三節）
- 分支：worktree `../rnhighpass-quiz-h`，`git status --short` 要空 → `git checkout -B bsB-mobile main`；C 從 B 開 `bsC-stats`，D 從 C 開 `bsD-misc`
- 一項或幾項一個 commit，訊息 `sB-35-7：…` 這種格式；每批一份報告 `docs/specs/reports/report-sB.md`／`report-sC.md`／`report-sD.md`，最後 `report-batch-sBCD.md`
- 截圖：**手機 390 為主**，電腦 1440 確認沒有變壞即可；放 `docs/specs/reports/screens-sBCD/`
- **硬碟只剩 1–2 GB**：不跑 `next build`；開工前 `df -h /` 看可用空間，**低於 1 GB 不要開 dev server**，停下來回報。dev server 只開 port 3400 一個，收工關掉並刪 `.next`
- 檢查：`npx next typegen && npx tsc --noEmit`、`pnpm lint`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`
- 不碰 Supabase、不合併、不部署
- **不要改**：返回鍵相關（`use-back-link.ts`、`nav-history.ts`、`BackOverride.tsx`，Opus 剛改完）、作答前的「不確定／送出」流程（Opus 36-1 正在改 `QuestionCard.tsx` 的作答區與 `ChapterQuizRunner.tsx`）。若某項非動這兩個檔不可，只動排版 class，並在報告寫明
- 共通原則：
  1. 單選、選項多 → 下拉選單；多選或 2–4 個常用選項 → 膠囊。每換一處在報告列出
  2. 手機工具列要擠進一排時用短字（例：匯出、選取、展開、收合、答案），完整名稱放 `aria-label`／`title`
  3. 「標題＋右側數字」的列：數字 `whitespace-nowrap shrink-0`，標題自己換行
  4. 樣式只用 token（ui-system.md）

## 批次 B：手機排版（checklist 第 35 節，16 項）

照 checklist 35-1～35-16 做。補充：

- 35-1 目錄鈕與回頂端：找出兩者各自的顯示條件（`TocDrawer.tsx` 的 `hidden`、回頂端按鈕元件），改成捲動時兩個一起出現；停止捲動後回頂端先淡出、目錄鈕多留約 2 秒。不要讓兩顆鈕疊在一起
- 35-2／35-3／35-4 章節頁頂部：ViewControls／ChapterActions／ReadingControls 這幾個元件。手機版排成：第一排「考點｜題目」分段＋右側「展開、收合、答案、匯出」四個小按鈕；標題區 Ch 標題 → 科目・病理 → 右側「開始測驗」；「改範圍」「看全部」放在「範圍 XXX 到 XXX」同一行右邊。電腦版維持現在的全名
- 35-5 範圍選擇：起點預設最舊年度、終點預設最新年度；原生 `<select>` 做不到「打開時捲到某處」就算了，在報告說明
- 35-6 跨章收錄、題數斷行：TopicSection 與同類列表
- 35-8 「瀏覽分類」與疾病瀏覽：展開後 `max-h-[50dvh] overflow-y-auto overscroll-contain`
- 35-11 刷題頁底部「符合 XXX 題」：sticky 列貼齊底部導覽列上緣，捲到最底不可往上飄

## 批次 C：錯題管理、做題統計（checklist 第 40、41 節）

照 40-1～40-5、41-1～41-10 做。補充：

- 40-3／35-16：錯題本與收藏本的分科工具列共用同一種排法（選取 → 匯出 → 重做），重做鈕用該科深底色（`bg-subj-deep` 一類，跟「重做這幾題」一致）
- 41-5 連續學習換色：1–6 天現在的顏色、7–29 天橘（warning 系 token）、30 天以上紅（incorrect 系 token）；門檻寫成常數
- 41-6 ±百分點：變好 `text-correct-ink`、變差 `text-incorrect-ink`、持平灰；前面加 ▲▼ 符號，色盲也看得出
- 41-7 小目錄：頁首一排膠囊，點了捲到對應卡片（`scroll-margin-top` 扣頂列）；手機可左右滑
- 41-8 長條圖可滑：沿用批次 30 已做的「長條圖可滑」做法

## 批次 D：其他頁、收藏小修、學校考試、贊助頁

- checklist 42-1～42-8（42-9 由 Opus 查，不做）
- 37-2 取消收藏要能復原：用全站 toast（`ToastProvider`），帶「復原」鈕約 5 秒；按了就重新收藏。復原走跟收藏同一個函式，不新增資料庫查詢種類
- 37-4 收藏本日期看不出是日期 → 改「12/8 收藏」
- 37-5 收藏本卡片看不出能點開 → 加展開箭頭（跟章節頁的 ChevronRight 轉 90° 同一種）
- 38-2 新增學校考試的科目改下拉選單；報告列出全站其他單選卻用膠囊的地方（只列，不改）
- 33c 贊助頁：照 [batch-33.md](batch-33.md) 33c（文案從 `/Users/jimmy/Projects/多保命/sponsor.html` 搬，按鈕停用寫「贊助連結申請中」，連結做成一個常數）
- 42-5 設定頁一行放不下時，整齊排兩行

## 回報

每批照 agent-workflow 第四節；`report-batch-sBCD.md` 每批一段，最後列「需要 Opus 或使用者決定的事」。用中文回報
