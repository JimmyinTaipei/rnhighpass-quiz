# F-1 整卷作答方式與 38-1 考卷方格合一

2026-12-12，分支 `codex-f1`，基準 `main` 的 `bdfc23e8`，待 Opus 審查

## 功能提交

| 項目 | Commit | 內容 |
| --- | --- | --- |
| F1-1 | `4ee22949` | `?all=1` 依原卷題號出整卷，登入後可用。選填 `hideTimer` 控制 Runner 的計時介面 |
| F1-2 | `0490bd05` | 新增「寫整卷」對話框，提供一般作答、仿真國考及訪客登入回跳 |
| F1-3 | `136233e5` | 單卷頁與「這一卷都做完了」頁接上對話框 |
| 38-1 | `b4897d91` | 目標頁與歷年總覽共用考卷方格選單、進度與圖例，方格接上「寫整卷」 |

## 修改檔案

- `src/lib/plans.ts` 加入整卷一般作答的網址產生器
- `src/app/(site)/quiz/paper/[paper]/[group]/page.tsx` 依 `all=1` 決定整卷或未答題，並讓全做完頁可重寫
- `src/components/quiz/ChapterQuizRunner.tsx` 增加選填 `hideTimer`，隱藏計時顯示與開關。每題秒數、提交與暫存沿用既有流程
- `src/components/plan/PaperAttemptDialog.tsx` 組成有鍵盤操作與焦點歸位的桌機對話框和手機底部面板
- `src/app/(site)/exams/[paper]/[group]/page.tsx` 在單卷頁首放「寫整卷」，保留「只做還沒做的題」
- `src/components/plan/PaperGrid.tsx` 合併選單和格內顯示，選單掛在主站外框以避開手機橫滑表格裁切
- `src/components/plan/PlanDashboardView.tsx` 國考目標用共用選單，保留範圍與「繼續」提示格
- `src/components/exams/ExamsGridView.tsx` 歷年總覽使用相同選單，手機保留梯次卡
- `src/app/(site)/exams/page.tsx` 傳入登入狀態，訪客點格仍直接瀏覽
- `docs/網站/閱讀/歷年考題瀏覽.md` 更新選單、登入條件、續作與重寫
- `docs/網站/目標/國考目標.md` 更新方格內容與三種入口
- `docs/網站/作答/國考模擬.md` 更新「仿真國考」從哪些頁面進入
- `docs/網站/作答/作答秒數.md` 補充整卷一般作答中的計時介面及記錄口徑
- `docs/feature-backlog.md` 標記 F-1 製作完成、待審
- `docs/specs/checklist-2026-12-10.md` 補上 F-1、38-1 待審狀態及對應 commit
- `docs/specs/reports/report-f1.md` 彙整本次實作與驗收
- `docs/specs/reports/shots-f1/` 收錄下表 12 張截圖

## 驗收

| 指令 | 結果 |
| --- | --- |
| `pnpm exec tsc --noEmit` | 通過 |
| `pnpm lint` | 0 errors，1 個既有 warning，位於 `scripts/table-merge.mjs:34` 的 `normalizeCell` |
| `pnpm check:ui` | 通過，護欄計數無增加，兩組深色宣告一致 |
| `node scripts/docs-sync-check.mjs` | 文件對應 67 頁，0 項需修正。已同步歷年考題瀏覽、國考目標、國考模擬及作答秒數。其餘命中的相關頁已核對 |
| `node scripts/supabase-usage-audit.mjs --strict` | 通過，64 處既有呼叫，內容表 0 處，新增查詢 0 處 |
| `git diff --check` | 通過 |

本機 registry 無法解析。驗收用主 worktree 中與同一鎖檔相符的套件建立獨立副本，pnpm 指令以 `pnpm_config_verify_deps_before_run=ignore` 使用已安裝的套件

### 瀏覽器走查

- 依這次的作業限制，使用獨立 Headless Chrome 操作本機應用程式。登入、作答事件 RPC 與個人作答資料由 loopback 測試服務回應，狀態留在記憶體。瀏覽器實際走過路由、表單與既有 `submitAnswers`；正式 Google OAuth 與雲端入帳未驗
- `112-2 內外科` 的「寫整卷」→「一般作答」顯示 80 題，選交卷後對答、答前 3 題，按「離開並記錄已做的 3 題」回單卷頁，直接點「只做還沒做的題」看到 77 題。測試服務在既有作答事件端點收到 `112-2_MS_001`、`002`、`003` 三筆
- 再選一般作答，從原卷第 1 題開始，仍有 80 題。開啟全站計時偏好時，整卷頂列仍無計時器
- `112-1 內外科` 已答完 80 題。未答入口顯示「這一卷都做完了」，從該頁可開對話框並再寫 80 題，方格選單只顯示瀏覽和寫整卷
- `/plan` 與 `/exams` 在 1440、390 皆先聚焦「瀏覽這卷」。驗證方向鍵與 Home／End、從選單開對話框、Esc 關閉及焦點回到原格
- 訪客點 `/exams` 方格直接到單卷。一般作答顯示「登入後可用」，登入回跳保留 `?all=1`。選「仿真國考」後可用「先不登入，直接開始」，進到有倒數時間的考場

### 截圖

以 `scripts/shot.mjs --base http://127.0.0.1:3500 --out docs/specs/reports/shots-f1` 擷取。桌機為 1440 × 900，手機為 390 × 844。登入畫面使用本機測試帳號

| 畫面 | 1440 | 390 |
| --- | --- | --- |
| 歷年單卷對話框，訪客 | [桌機](shots-f1/exam-dialog-guest-1440.png) | [手機](shots-f1/exam-dialog-guest-390.png) |
| 歷年單卷對話框，已有 3 題紀錄 | [桌機](shots-f1/exam-dialog-signed-in-1440.png) | [手機](shots-f1/exam-dialog-signed-in-390.png) |
| 全部做完頁 | [桌機](shots-f1/paper-completed-1440.png) | [手機](shots-f1/paper-completed-390.png) |
| 國考目標方格浮層 | [桌機](shots-f1/plan-grid-menu-1440.png) | [手機](shots-f1/plan-grid-menu-390.png) |
| 歷年總覽方格浮層 | [桌機](shots-f1/exams-grid-menu-1440.png) | [手機](shots-f1/exams-grid-menu-390.png) |
| 整卷一般作答第一題 | [桌機](shots-f1/paper-full-first-1440.png) | [手機](shots-f1/paper-full-first-390.png) |

## 做法與規格差異

- 「寫整卷」使用 `components/ui/overlays.tsx` 的 `Dialog` 與 `Sheet`。768px 起用置中對話框，手機用底部面板，兩者沿用原生 `dialog` 的焦點鎖定、Esc 與歸位
- `PaperGrid` 移除 `mode`、`getCellLinks` 與 `getBrowseHref`。用 `isLoggedIn` 決定格內進度和點擊行為，`mobileLayout="cards"` 保留歷年總覽的手機梯次卡，國考目標保留可橫滑表格。兩頁在登入後一律顯示完成比例與底色
- 規格用 `115-1 內外科` 舉 80 題的例子，現有題庫該卷有 50 題。介面依實際題數顯示，80→77 題驗收使用 `112-2 內外科`

## 3,000 人時的讀寫量

方格與對話框使用所在頁面已有的作答進度，開選單新增 0 次 Supabase 讀寫。整卷題目來自靜態檔及題庫索引，整卷路由省略未答篩選所需的作答狀態讀取。若 3,000 人各新增一次 80 題作答，最多帶來 240,000 筆既有流程的作答事件，提交批次仍依原本的對答與送出方式

## 交接

交 Opus 審查，製作階段無待決事項。Port 3500 開發伺服器與本機測試服務已關閉
