# 第一階段規格：現有題目筆記完善與公開準備

> 建立：2026-12-13（A 審查與進度負責人）
> 上層規劃：[notes-roadmap-v2](../../specs/notes-roadmap-v2.md)｜公開開關細項：[launch-open-notes-ai](launch-open-notes-ai.md)
> 製作對象：Codex **Astra high**（`L-1`～`N-2d`）；`L-2` 由 A＋使用者＋外部檢測共同完成
> 獨立驗收：本階段完成後可單獨驗收並準備發布日開放題目筆記與題目 AI，不必等第二至五階段

---

## 一、目的

將已上線於 DEV 模式的題目筆記（U1／N-1）與題目 AI 問答（U2a／U2a-2）補齊按來源獨立公開控制、優化題卡內的 AI 與筆記操作體驗、讓收藏本可直接編輯與刪除筆記，並完成發布前的登入、權限、真金鑰與安全驗收。

---

## 二、範圍與分包（依序串接）

| 包 | 分支建議 | 內容摘要 | 獨立審查 |
| --- | --- | --- | --- |
| `L-1` | `codex-l1`（從 `main`） | 雙總開關＋按來源獨立公開控制、伺服器端強制驗證、U2b `/guide/ai-key` 金鑰教學頁、隱私頁（依開關顯示）。細項見 [launch-open-notes-ai](launch-open-notes-ai.md) | **必須 A 審**（登入與權限） |
| `N-2a` | `codex-n2a`（從 `codex-l1`） | 題目 AI 入口預設收合、與「新增筆記」並列，減少干擾閱讀 | 可自審＋A 抽查 |
| `N-2b` | `codex-n2b`（從 `codex-n2a`） | AI 回答複製全文、選取部分文字、編輯後儲存、只儲存選取內容 | 可自審＋A 抽查 |
| `N-2c` | `codex-n2c`（從 `codex-n2b`） | 已儲存個人筆記與 AI 筆記的編輯／刪除、刪除確認、來源標示與操作完善；確認已儲存 AI 筆記無獨立問 AI／追問／重新分析入口 | **必須 A 審**（刪除與資料寫入） |
| `N-2d` | `codex-n2d`（從 `codex-n2c`） | 收藏本「筆記」分頁（`NotesBook.tsx`）直接編輯與刪除筆記，同步更新額度與清單 | **必須 A 審**（資料寫入與刪除） |
| `L-2` | 不改功能碼（僅設定與報告） | 登入、權限、使用者真實 Gemini 金鑰實測、CSP 驗證（決定 `CSP_ENFORCE`）、未成年與條款確認、公開前總驗收 | **A＋使用者簽核** |

---

## 三、明確不做

- 不改 D1 schema（完全沿用 `0001_init.sql`）。
- 不做知識庫、表格、自由筆記（屬第二、三階段）。
- 不做「AI 回答追加到已有筆記」「AI 回答加入自由筆記」（屬第三階段 `U2-d1`、`U2-d2`）。
- 不對已儲存的 AI 筆記提供追問、重新分析或獨立問 AI 入口。
- 不對題幹、選項、原始詳解提供螢光筆。
- 模擬考站（`SITE_MODE=mock`）完全不出現筆記或 AI。
- 所有公開開關在 `L-1`～`N-2d` commit 時一律維持 `false`。

---

## 四、各包介面與操作設計

### 1. `L-1`：權限與開放準備
- 完整規格見 [launch-open-notes-ai](launch-open-notes-ai.md)。
- 確保 `NOTES_SCOPE_PUBLIC.question` 與 `AI_SCOPE_PUBLIC.question` 可各自獨立控制，且未開放的 `kb`、`table`、`free`、`highlight` 不會出現在正式站。

### 2. `N-2a`：題目 AI 預設收合、簡化入口
- **位置**：`src/components/notes/QuestionNotes.tsx` 與 `AskAI.tsx`。
- **操作列**：
  - 既有「＋新增筆記」按鈕旁並列「問 AI」按鈕（沿用 `Button variant="gray"` 搭配 `Sparkles` 圖示，觸控高度 ≥ 44px）。
  - 預設收合 `AskAI` 面板，避免每次點開「筆記」分頁就看到整塊輸入框與快捷膠囊干擾閱讀。
  - 點「問 AI」展開面板；若未設定金鑰，展開後顯示精簡引導（「先到設定頁貼上 Google AI Studio 金鑰」＋「前往設定」＋「怎麼申請金鑰」連結），未展開前不在清單下方佔空間。
  - 進入「新增筆記」或「編輯筆記」模式時，AI 入口暫時隱藏或收合，避免同時打開兩個表單。
  - 若 AI 正在回答或已有尚未儲存的回答，收合按鈕提示或保留暫存回答（切題／換帳號時仍清除）。

### 3. `N-2b`：AI 回答複製、編輯後儲存、部分儲存
- **位置**：`src/components/notes/AskAI.tsx`、`QuestionNotes.tsx`。
- **操作項目（AI 回答出現後）**：
  1. **複製全文**：一鍵複製純文字／Markdown 回答至剪貼簿，成功顯示 toast「已複製回答」（失敗提示手動複製）。
  2. **選取部分文字 → 儲存選取**：
     - 回答區（`NoteBody`）允許正常選字（不可設 `select-none`）。
     - 偵測回答區內的 `window.getSelection()`：當選取文字非空且位於回答區內時，操作列顯示／啟用「儲存選取」（或顯示「儲存選取（N 字）」）。
     - 按下後以 `**問：**<問題>\n\n<選取文字>`（或讓使用者選是否保留問題頭，預設保留）進入既有 `saveNote(..., aiGenerated = true)`，仍受 8 KiB 與 1 MiB 額度檢查。
  3. **編輯後儲存**：
     - 點「編輯後儲存」時，將 `**問：**<問題>\n\n<回答>` 預填進既有的所見即所得 `Editor`，讓使用者刪改、上色、加粗後按「儲存」存成一則新筆記（仍標記 `ai_generated = 1`）。
     - 此路徑同時解決手機上拉桿選字較不順手的情境，確保桌面與手機都能輕鬆只存需要的段落。
  4. **直接存進筆記**：保留原本一鍵「存進筆記」按鈕。

### 4. `N-2c`：個人及 AI 筆記刪除、來源及操作完善
- 檢查並統一 `QuestionNotes.tsx` 中所有筆記卡片的操作：
  - 一般筆記與 AI 筆記皆可透過右上選單（「…」或清晰操作鈕）進行**編輯**與**刪除**。
  - 刪除前一律跳出 `ConfirmDialog`（「刪除這則筆記？刪除後無法復原」），刪除後 toast「已刪除筆記」並即時更新「筆記 •」與額度。
  - 來源標示一致：AI 筆記顯示 `Badge`「AI 產生」（編輯後維持標記）；時間顯示「建立／更新於…」。
  - 明確確認：**已儲存的 AI 筆記卡上不放任何「再問一次」「追問」「重新分析」或「問 AI」按鈕**。
  - 保留所有既有題卡支援範圍（章節、疾病、歷年單卷、知識頁段落練習、刷題、錯題、收藏本題目、搜尋展開題卡）與「揭曉後才出現」規則；**不需修改 `QuestionCard.tsx`**（僅驗證）。

### 5. `N-2d`：收藏本直接編輯與刪除筆記
- **位置**：`src/components/notes/NotesBook.tsx`、`src/components/notes/BookSection.tsx`、`src/lib/notes/actions.ts`。
- 現行 `NotesBook.tsx` 展開後只能閱讀與點「看題目」，缺乏就地編刪：
  - 展開每題的筆記清單後，每則筆記（含一般與 AI 筆記）右側加上與 `QuestionNotes` 一致的「…」選單（編輯、刪除）。
  - **編輯**：動態載入既有 `Editor`（`dynamic(..., { ssr: false })`），不增加收藏本初始 JS；儲存走既有 `saveNote(row.id, body, note.id)`，成功後原地更新該則內文、更新時間與頂端 `Quota`，不整頁重載。
  - **刪除**：沿用 `Dialog` 刪除確認，走既有 `deleteNote(note.id)`；若該題最後一則筆記被刪除，立即從清單移除該列並更新總題數、科目計數與頂端 `Quota`。
  - 若使用者處於超過額度的唯讀狀態，允許刪除與改小，禁止改大（沿用伺服器端規則與錯誤提示）。

### 6. `L-2`：登入、權限、真實金鑰、安全及公開前驗收
- 不屬於單純前端改動，由 A 統籌以下檢核清單並留存報告 `docs/specs/reports/report-l2.md`：
  1. **權限矩陣實測**：未登入、一般登入帳號、管理員（DEV 開／關）、考場站 `exam.rnhighpass.com`，在各種開關組合下的 UI 與 server action 回應（含直接偽造呼叫測試）。
  2. **使用者真實 Gemini 金鑰實測**：由使用者本人以真實金鑰在 DEV 測一般題、比較題、更正題、送分題、多解題（Hydrogen MEDIUM／Neon HIGH），核對延遲、截斷率、估價準度與 403/429 處理。
  3. **CSP 驗證**：在正式站 `quiz.rnhighpass.com`（含 `exam.rnhighpass.com`）開 DevTools console 走完全站主要路線，確認 0 筆 `[Report Only] Refused to connect`（特別核對 Cloudflare beacon 與 Google OAuth），通過後由 A 決定是否將 `CSP_ENFORCE` 改 `true`。
  4. **安全與隱私複核**：確認金鑰永不出瀏覽器、登出與換帳號清除、跨帳號無法讀寫刪他人筆記、`deleteMyData` 清除 D1 與本機 AI 資料、隱私頁與教學頁內容一致、未成年／Gemini 條款由使用者拍板。
  5. **發布前程式檢測（Astra）與 E-3 操作走查（Neon）**回歸通過。

---

## 五、讀寫、權限與 3,000 人用量

- **讀寫與權限**：
  - 所有 notes server action 走 `withNotes("question", ...)` 或集合權限檢查；一律由伺服器 `getCurrentUser()` 取 `user_id`，SQL 全帶 `WHERE user_id = ?`。
  - `N-2d` 的編輯與刪除重用既有 `saveNote`、`deleteNote`，不新增 D1 查詢種類。
- **3,000 人用量**：
  - `L-1`：新增 D1 讀寫 0、Supabase 查詢 0。
  - `N-2a`、`N-2b`：純前端互動，新增 D1 讀寫 0、Supabase 查詢 0、AI 仍由瀏覽器直連 Google（本站 0 請求）。
  - `N-2c`、`N-2d`：沿用 U1/U2a 估算（3,000 人每日約 2,030 萬列讀、3.3 萬列寫）；收藏本就地編輯假設每人每日 1 次（3,000 次 × 寫 2 列＝6,000 列／日），總量仍遠低於 Cloudflare D1 Paid 額度（250 億讀／月、5,000 萬寫／月）。
  - `node scripts/supabase-usage-audit.mjs --strict` 必須為 0 新增查詢。

---

## 六、熱點檔與相依順序

- **熱點檔**：
  - `src/lib/notes/config.ts`、`src/lib/notes/access.ts`、`src/lib/notes/actions.ts`
  - `src/lib/ai/config.ts`
  - `src/components/notes/QuestionNotes.tsx`、`AskAI.tsx`、`NotesProvider.tsx`、`NotesBook.tsx`、`AISettings.tsx`、`SettingsQuota.tsx`
  - `src/components/ui/DeleteMyData.tsx`（與 Duet UT-0 共用，**L-1 先改**）
  - `src/app/(site)/privacy/page.tsx`、`src/app/(site)/favorites/page.tsx`、`src/app/(site)/guide/ai-key/page.tsx`（新檔）
- **原則不動**：`src/components/quiz/QuestionCard.tsx`（留給 Duet UT-2）、`src/app/globals.css`（留給 `neon-trends`）。
- **執行順序**：`L-1` → `N-2a` → `N-2b` → `N-2c` → `N-2d` → A 審查合併部署 → `L-2` 驗收。

---

## 七、驗收條件

1. 每包各自 commit、各寫 `docs/specs/reports/report-<包>.md`，整批寫 `report-batch-notes-p1.md`。
2. 必跑指令全過：`pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`、`node scripts/docs-sync-check.mjs`、`scripts/test-ai.ts`、`scripts/test-notes-access.ts`（L-1 新增）。
3. 截圖（`scripts/shot.mjs --out docs/specs/reports`，1440 與 390 寬，淺／深色）：
   - `L-1`：教學頁、隱私頁（開關 true）、一般帳號開／關開關對照。
   - `N-2a`：題目筆記分頁預設收合（並列「新增筆記」「問 AI」）、展開後面板。
   - `N-2b`：AI 回答操作列（複製、儲存選取、編輯後儲存、存進筆記）、編輯後儲存進入編輯器畫面。
   - `N-2c`：一般與 AI 筆記選單、刪除確認框（無獨立問 AI 按鈕）。
   - `N-2d`：收藏本展開筆記直接編輯中、刪除確認與刪除後額度更新。
4. 同步說明頁：`docs/網站/收藏/個人筆記.md`、`docs/網站/收藏/收藏本.md`、`docs/網站/基本運作/刪除我的資料.md`、`docs/網站/基本運作/未登入能做什麼.md`、`docs/網站/同步/只存這台裝置的資料.md`。

---

## 八、可直接交給 Codex Astra high 的第一階段製作單

> 使用方式：直接複製以下區塊開新 Codex Astra high 對話。

```text
你是 rnhighpass-quiz（護理國考測驗網站，Next.js＋Cloudflare Workers＋Supabase＋D1）的開發者，GPT-6.3 Astra high。

先讀：
1. /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/agent-workflow.md（全部，你是第八節的「B 製作」）
2. docs/specs/notes-roadmap-v2.md（全部）
3. docs/specs/launch-open-notes-ai.md（全部，L-1 細項）
4. docs/specs/notes-phase-1.md（全部，本批完整規格）
5. docs/網站/UI/設計規範.md、AGENTS.md；教學頁的 Google 操作步驟請核對 Google 官方文件（ai.google.dev、cloud.google.com）當下寫法，來源網址與查詢日期寫在頁尾

環境與工作方式：
- 開乾淨 worktree：git worktree add ../rnhighpass-quiz-h -b codex-l1 main
- ln -s 主資料夾的 .env.local 與 database/.env，再執行 pnpm install --frozen-lockfile --prefer-offline（node_modules 不可 symlink）
- port 3400；8 GB Mac 一次只開一個 dev server；不跑 build、不 deploy、不改 D1 schema、不改正式 Supabase
- 原則不修改 src/components/quiz/QuestionCard.tsx 與 src/app/globals.css（避免與其他線撞檔）

依序分支接分支製作（每包各自 commit、各寫 docs/specs/reports/report-<包>.md）：
1. 分支 codex-l1（從 main）：做 L-1（雙總開關＋按來源獨立公開控制、伺服器端強制驗證、權限單元測試 test-notes-access.ts、/guide/ai-key 金鑰教學頁、隱私頁依開關顯示）。所有公開開關 commit 時一律維持 false。
2. 分支 codex-n2a（從 codex-l1）：做 N-2a（題目 AI 預設收合，與「新增筆記」並列）。
3. 分支 codex-n2b（從 codex-n2a）：做 N-2b（AI 回答複製全文、選取部分文字後儲存選取、編輯後儲存，仍標 AI 產生）。
4. 分支 codex-n2c（從 codex-n2b）：做 N-2c（個人及 AI 筆記編輯／刪除／刪除確認／來源標示完善，確認已儲存 AI 筆記無獨立問 AI／追問／重新分析）。
5. 分支 codex-n2d（從 codex-n2c）：做 N-2d（收藏本 NotesBook 直接編輯與刪除筆記，動態載入編輯器、同步更新額度與清單）。

收尾要求：
- 整批完成後寫 docs/specs/reports/report-batch-notes-p1.md（每包一段：改了什麼、驗收、與規格差異、待決事項）。
- 執行 pnpm lint、npx tsc --noEmit、node scripts/check-ui.mjs、node scripts/supabase-usage-audit.mjs --strict、node scripts/docs-sync-check.mjs、test-ai.ts、test-notes-access.ts，結果與 1440／390 截圖寫入各報告。
- 在 docs/specs/checklist.md 寫狀態行（不打勾）。本批 L-1、N-2c、N-2d 牽涉權限與資料讀寫，不能自審，做完停下來等 A 審查，不要合併、不要部署。
- 遇到規格不清楚、需要改 schema、或有修不掉的新錯誤時，先 commit 已完成的包並停下來回報。
- 收工務必關閉 dev server 並刪除該 worktree 的 .next。
回報一律用中文。
```
