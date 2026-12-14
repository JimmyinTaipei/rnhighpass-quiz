# 製作回報：`audit-1-notes-guard`（筆記防跨帳號、防覆蓋、防丟稿、刪除文案與測試修復）

> 日期：2026-12-14
> 製作者：Antigravity Neon（B 製作）
> 分支：`audit-1-notes-guard`（從 `main` `a2a70ffa` 開出，worktree `../rnhighpass-quiz-d`）
> 審查要求：本包牽涉個人筆記寫入與跨帳號安全，**必由 A 獨立審查**；**0 migration**、**未更動 `src/lib/ai/config.ts`**（AI 問答維持關閉）、未 build、未 deploy

---

## 一、改了哪些檔

### 程式與測試修改（22 檔）
- `src/lib/account-guard.ts`：新增 `verifyExpectedNoteUser`、`ACCOUNT_CHANGED_NOTE_COPY`、`ACCOUNT_UNKNOWN_NOTE_COPY`，與作答／刪除共用帳號核對規則
- `src/lib/notes/access.ts`：`withNotes` 與 `withNotesAccount` 新增 `expectedUserId` 核對（比對伺服器認證 UID，不符回傳 `account_changed` 且不查 D1；SQL 仍永遠採伺服器認證 UID）
- `src/lib/notes/repo.ts`：`save` 與 `changeMeta` 加入 `expectedUpdatedAt` 條件更新與嚴格單調遞增 `updated_at`（`CASE WHEN ? > updated_at THEN ? ELSE updated_at + 1 END`），`appendAI` 改用 `Math.max(Date.now(), note.updated_at + 1)`，版本不符回傳 `conflict`
- `src/lib/notes/actions.ts`：寫入／轉存／刪改 action 一律強制核對 `expectedUserId`，一般編輯（`saveNote`、`saveFreeNote`）強制核對 `expectedUpdatedAt`，`updateNoteMeta` 支援 `expectedUpdatedAt`；所有讀取 action 支援 `expectedUserId` 並回傳伺服器認證 `owner`
- `src/components/notes/DraftGuards.tsx`（新增）：抽出共用元件 `DiscardDraftDialog`（統一「繼續編輯／捨棄草稿」確認）、`QuotaExceededAlert`（B04 超額保護：複製草稿＋新分頁 `另開收藏本清理`）、`DraftRescueAlert`（A01 換帳號／身分未明、A02 版本衝突保護：複製草稿＋重新載入最新內容）與 `useCopyDraft`
- `src/components/ui/controls.tsx`：`Tabs` 新增選用 `onBeforeNavigate` 攔截連結分頁點擊與左右鍵切換（保留修飾鍵開新分頁）
- `src/components/favorites/FavoritesTabShell.tsx`（新增）：提供 `NotesDraftGuardContext`，讓收藏本外層分頁切換與筆記「看原文／看表格／看題目」共用同一份未儲存狀態與防丟稿確認
- `src/app/(site)/favorites/page.tsx`：外層分頁改用 `FavoritesTabShell`
- `src/app/(site)/dev/favorites/page.tsx`：開發預覽收藏本同步改用 `FavoritesTabShell`
- `src/components/notes/Editor.tsx`：支援 `extraDirty`（標題／科目異動）與 `draftRef`（供一鍵複製草稿）；「取消」鈕依 `dirty` 決定直接退出或跳 `DiscardDraftDialog`；有未儲存修改時掛上 `beforeunload` 保護
- `src/components/notes/NotesProvider.tsx`：`makeStore` 讀取時傳入並核對 `owner`；新增 `reload(id, type)` 供 A02 衝突後重讀最新內容
- `src/components/notes/TargetNotesDrawer.tsx`：B01 `requestSwitch` 遇到 `active === id` 直接 `return` 且移除無條件 `setDirty(false)`；B03 改用共用 `DiscardDraftDialog`；`TargetNotes` key 補上 `actions.store.owner`
- `src/components/notes/QuestionNotes.tsx`：A01 開啟編輯時鎖定 `draftOwner`，身分未明暫停儲存、帳號不符保留草稿並提示；A02 編輯提交 `expectedUpdatedAt`，遇 `conflict` 保留草稿並提供「複製草稿／重新載入最新內容」；B04 超額改用 `QuotaExceededAlert`
- `src/components/notes/AskAI.tsx`：傳遞 `destination.owner`，B04 超額提示改用 `QuotaExceededAlert`（避免同頁導覽覆蓋未存 AI 回答）
- `src/components/notes/AnswerTransfer.tsx`：A01 追加與轉存自由筆記核對 `viewer` 與 `destination.owner`、讀取清單核對 `response.owner`；B04 超額改用 `QuotaExceededAlert`
- `src/components/notes/BookSection.tsx`：將伺服器認證 `summary.owner` 傳給 `NotesBook`
- `src/components/notes/NotesBook.tsx`：A01 固定 `draftOwner` 並核對所有讀寫擁有者；A02 編輯一般筆記、自由筆記（含僅改科目）提交 `expectedUpdatedAt` 並處理 `conflict` 重載；B03 `FreeEditor` 合併比對標題＋科目＋正文並同步 `FavoritesTabShell`，攔截「看原文／看表格／看題目」；B04 超額改用 `QuotaExceededAlert`
- `src/components/notes/SpaceManager.tsx`：傳入 `owner` 核對分類、最大筆記讀取與批次刪除擁有者
- `src/components/notes/ArchivedData.tsx`：傳入 `viewer.userId` 核對舊資料查詢擁有者
- `src/components/notes/SettingsQuota.tsx`：將 `summary.owner` 傳給 `QuotaDetails`
- `src/components/ui/DeleteMyData.tsx`：A11 移除依當下開關條件顯示的判斷，固定說明會刪除「若有儲存的個人筆記、AI 筆記與本機 AI 金鑰、預算與用量」
- `scripts/test-notes-targets.mjs`：A14 重寫為每案獨立記憶體 SQLite、獨立 session 與可注入全開／全關／部分開啟設定，更新 `tbl_生解Ch05_motor_neuron_and_posture` 已配對預期並補測純 PDF 表、部分開啟、A01 跨帳號拒收與 A02 版本衝突

### 文件與截圖
- `docs/網站/收藏/個人筆記.md`：同步更新跨帳號草稿核對、版本衝突保護、統一防丟稿確認、重按整篇筆記與超額草稿保護規則
- `docs/網站/收藏/收藏本.md`：同步更新對應程式（補 `FavoritesTabShell.tsx`）、外層分頁與原文連結防丟稿確認、衝突重載與超額保護
- `docs/網站/基本運作/刪除我的資料.md`：同步更新 A11 刪除確認視窗固定文案說明
- `docs/specs/checklist.md`：第九節第 1 包補寫待審狀態行（不打勾）
- `docs/specs/reports/audit1-quota-1440.png`、`audit1-quota-500.png`、`audit1-discard-1440.png`、`audit1-discard-500.png`：4 張 500／1440 關鍵互動截圖

---

## 二、驗收逐項結果

| 項目 | 驗收方式與結果 |
| --- | --- |
| **A01（跨帳號草稿防存錯帳號）** | `node scripts/test-notes-targets.mjs` 新增案例 `A01` 通過：帳號 A 草稿在 session 切換為 B 後呼叫 `saveNote`、`saveFreeNote`、`transferQuestionAnswer`、`appendAnswerToNote`、`updateNoteMeta`、`deleteNote`、`deleteSelectedNotes` 及缺少 `expectedUserId` 皆回 `account_changed` 且帳號 B 寫入 0 筆；所有讀取 action 回傳伺服器 `owner` 且不符預期 UID 時回 `account_changed`。前端於 `viewer.loading` 暫停儲存，不符時保留草稿並提供「複製草稿」 |
| **A02（一般編輯防覆蓋）** | `node scripts/test-notes-targets.mjs` 新增案例 `A02` 通過：同毫秒內 AI 追加或他機編輯皆嚴格遞增 `updated_at`，舊版本呼叫 `saveNote`、`saveFreeNote` 或僅改科目的 `updateNoteMeta` 均回 `conflict` 且不覆寫資料庫；帶最新 `updated_at` 才寫入成功。前端遇 `conflict` 保留草稿並提供「複製草稿」與確認後「重新載入最新內容」 |
| **B01（重按整篇筆記不清除 `dirty`）** | `TargetNotesDrawer.tsx` `requestSwitch` 新增 `if (active === id) return;` 並移除無條件 `setDirty(false)`；僅在儲存成功或確認「捨棄草稿」後清除 `dirty` |
| **B03（統一防丟稿確認）** | `Editor`「取消」、`TargetNotesDrawer` 切換／關閉、`FavoritesTabShell` 外層分頁切換與 `NotesBook`「看原文／看表格／看題目」共用 `DiscardDraftDialog`（預設聚焦「繼續編輯」）。`FreeEditor` 將標題、科目與正文納入比對；無修改直接退出，儲存中鎖定。實機截圖驗證：`audit1-discard-1440.png`、`audit1-discard-500.png`（`dialogOpen: true`、`title: "尚未儲存筆記"`、`activeText: "繼續編輯"`、`overflow: false`） |
| **B04（儲存超額保護草稿）** | `QuestionNotes`、`NotesBook`（含 `FreeEditor`）、`AskAI`、`AnswerTransfer` 超額提示統一使用 `QuotaExceededAlert`，提供「複製草稿」與 `target="_blank" rel="noopener noreferrer"` 的「另開收藏本清理」，並明說清理後可回到原頁再按「儲存」重試。實機截圖驗證：`audit1-quota-1440.png`、`audit1-quota-500.png`（`hasBlankLink: true`、`rel: "noopener noreferrer"`、`hasCopyBtn: true`、`overflow: false`） |
| **A11（刪除確認框固定文案）** | `DeleteMyData.tsx` 移除 `rights.canUseAnyNotes`／`rights.canUseAnyAi` 條件，固定說明「作答紀錄、錯題本、收藏、考試目標，以及若有儲存的個人筆記、AI 筆記與本機 AI 金鑰、預算與用量」 |
| **A14（整合測試修復）** | `node scripts/test-notes-targets.mjs` **14/14 通過**（原 12 項全數獨立 session／DB／設定注入通過，另加 `A01`、`A02` 兩項）；另跑 `test-notes-access.ts`（10/10）、`test-notes-book.ts`（5/5）、`test-notes-collection.ts`（通過）、`test-notes-format.mjs`／`test-notes-contrast.mjs`／`test-notes-titles.mjs`／`test-launch-hardening.ts`（4/4）皆通過 |

截圖檔（均位於 `docs/specs/reports/`，0 console error、0 exception、0 橫向溢出）：
- `audit1-quota-1440.png`（1440×900 淺色：滿額編輯時顯示 `QuotaExceededAlert` 複製草稿＋新分頁另開收藏本清理）
- `audit1-quota-500.png`（500×844 手機淺色：同上，排版換行正常不溢出）
- `audit1-discard-1440.png`（1440×900 淺色：修改草稿後按「取消」跳出共用 `DiscardDraftDialog`，預設聚焦「繼續編輯」）
- `audit1-discard-500.png`（500×844 手機淺色：同上）

---

## 三、靜態檢查結果

- **`npx next typegen && npx tsc --noEmit`**：通過（0 錯誤）
- **`npx eslint <22 個修改與新增檔>`**：通過（0 error、0 warning）
- **`node scripts/check-ui.mjs`**：通過（所有指標與基準一致，0 新增違規；深色模式兩組宣告一致）
- **`node scripts/supabase-usage-audit.mjs --strict`**：通過（總計 64 處呼叫，內容表 0、個人資料 42、管理 22，白名單外 0，**0 新增查詢**）

---

## 四、3,000 人時的讀寫量

- **Supabase**：0 新增資料表查詢（`supabase-usage-audit --strict` 維持 64 處）；Auth 仍沿用既有 `getCurrentUser()`，不新增額外 Auth 呼叫。
- **Cloudflare D1**：
  - 正常新增／編輯／讀取與既有查詢數完全相同（A01 帳號比對在 D1 查詢前完成，不符時反而省下寫入；A02 版本條件併入既有 `UPDATE ... WHERE ... AND updated_at = ?` 語句內）。
  - 僅在極少數發生版本衝突（UPDATE 回傳 0 列）時，沿用既有的單列 `SELECT updated_at` 分辨 `missing`／`conflict`／`quota`，且僅在使用者主動按「重新載入最新內容」時重讀該目標筆記，對 3,000 人日常讀寫量無顯著增加。

---

## 五、跟規格不同的地方與原因

- 無偏離規格處。
- 額外補強：
  1. `repo.ts` 針對同毫秒連續寫入加入 `CASE WHEN ? > updated_at THEN ? ELSE updated_at + 1 END`（與 `appendAI` `Math.max(Date.now(), note.updated_at + 1)`），在 **0 migration** 前提下確保版本號嚴格單調遞增，消除毫秒碰撞漏洞。
  2. `AskAI.tsx` 與 `AnswerTransfer.tsx` 的超額提示也同步升級為共用 `QuotaExceededAlert`，避免 AI 回答因同頁前往收藏本而丟失。
  3. `docs/網站/基本運作/刪除我的資料.md` 一併對齊 A11 刪除確認框固定文案。

---

## 六、需要 Opus 或使用者決定的事

- 無阻塞決策項。本包牽涉個人筆記寫入與跨帳號安全，請 A 獨立審查後決定合併。

---

## 七、`docs-sync-check` 輸出與已更新的說明頁

- 執行 `node scripts/docs-sync-check.mjs`：退出碼 0。
- 已同步更新說明頁：
  - `docs/網站/收藏/個人筆記.md`（標示「已更新」）
  - `docs/網站/收藏/收藏本.md`（標示「已更新」）
  - `docs/網站/基本運作/刪除我的資料.md`（標示「已更新」）
- 跨頁面功能未增減支援頁面，說明頁的「支援的頁面」表無須增刪。

---

## 審查

- **審查人**：A（2026-12-14，獨立審查）
- **結論**：**通過，已合併 `main`（`04c7cf4d`）**
- **逐項結果**：
  1. **A01（跨帳號防護）**：通過。`verifyExpectedNoteUser` 於 `withNotes`／`withNotesAccount` D1 查詢前即核對 `session.user.id === expectedUserId`，SQL 僅採伺服器認證 UID；測試涵蓋 7 個寫入／刪改 action。
  2. **A02（一般編輯防覆蓋）**：通過。0 migration 下嚴格單調遞增 `updated_at` 搭配 `AND updated_at = ?` 條件更新，衝突回 `conflict` 並保留草稿。
  3. **B01／B03／B04（防丟稿＋超額保護）**：通過。已抽查 `audit1-quota-1440.png`、`audit1-discard-500.png`，複製草稿＋新分頁另開收藏本與「繼續編輯／捨棄草稿」對話框均清楚到位。
  4. **A11／A14**：通過。刪除確認框固定文案完整；`test-notes-targets.mjs` 14/14 通過；確認 `src/lib/ai/` 0 異動。
