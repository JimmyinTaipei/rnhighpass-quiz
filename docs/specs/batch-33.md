# 批次 33：詳解與章節頁小修、返回保留狀態、疾病標籤卡片、趨勢圖刻度

- 規劃：Opus（2026-12-10）。來源：使用者 12-10 走站回饋（5 張截圖）
- 分支：worktree `../rnhighpass-quiz-d`，從 main 開 `b33a-quick-fixes`，33b 從 33a 的分支接著開 `b33b-state-and-cards`（整批審核，見 agent-workflow 第三節）
- 製作：33a 改 **Sonnet high**（12-10 晚，併入 Sonnet 批次 A，見 checklist-2026-12-10）；33b **Neon high**（週日起）；33c 併入 Sonnet 批次 D
- 不碰 Supabase、不部署。報告 `docs/specs/reports/report-33b.md`，截圖放 `docs/specs/reports/screens-33/`（1440 寬為主，iPad 1024 補一張即可；部署後刪）
- 硬碟 < 10 GB 不跑 build，只跑 `npx next typegen && npx tsc --noEmit`、eslint、`node scripts/check-ui.mjs`。收工關 dev server、刪 `.next`，中文回報

---

## 33a、33c 已完成

33a（Sonnet 批次 A）、33c 贊助頁（Sonnet 批次 D）已合併 main，細節見 git 歷史 3e19b0ae 之前的本檔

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
- `網站/UI/設計規範.md`「圖表」那節同步改寫（數字放進長條的規則刪掉，改成刻度線規則）
- 驗收：截圖 3 種最大值（2、5、15 左右）的圖
