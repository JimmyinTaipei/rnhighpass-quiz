# 39-A／39-B 疾病頁：只看沒做過／做錯、新到舊排序

> 建立：2026-12-12（Opus；使用者 12-12 同意 [disease-index-39](disease-index-39.md) 第三節的 A、B）
> 製作：**Astra 6.3 medium**（試用，看品質再決定個人筆記要不要交給它）。審查：Opus
> worktree `../rnhighpass-quiz-c`、port 3500，分支 `astra-39ab`（從最新 main 開）；**不合併、不部署、不碰 Supabase、不寫 migration**
> 流程照 [agent-workflow](../agent-workflow.md) 第三、四節；回報 `reports/report-39ab.md`
> 熱點：不要動 `ChapterQuizRunner.tsx`、`answer-outbox.ts`、`PagedQuestionList.tsx`（39 剛改完，這包用不到它的內部）

## 一、現況

- `/diseases/[tag]`（`src/app/(site)/diseases/[tag]/page.tsx`）：題目依 `id` 排序（≈ 舊到新）；有梯次範圍篩選（`SittingFilterBar`，網址 `?from=&to=`）；登入者已經在伺服器算好 `statuses`（`answerStatusMap`：每題最近一次答對／答錯），只拿來給題號方格上色
- 「前往刷題」帶梯次範圍到 `/diseases/[tag]/quiz`

## 二、要做的事

### 39-A 只看沒做過／做錯的（登入者）

1. 在「範圍」那一列下面（或同一列右側，電腦版放得下就同列）加一個**分段控制**（`Segmented`，`components/ui/controls.tsx`）：`全部`｜`沒做過`｜`做錯的`
   - `沒做過`＝沒有作答紀錄（`statuses` 沒有這題）
   - `做錯的`＝最近一次答錯（`statuses[id] === "wrong"`），和題號方格紅色同一個定義
   - 每個選項後面帶題數：`沒做過 37`、`做錯的 5`（依目前梯次範圍算）
2. 網址參數 `?show=new`／`?show=wrong`，沒有＝全部；用連結切換（`Segmented` 的 `href`，`scroll={false}`），伺服器端篩，和梯次範圍可疊加
3. 篩完 0 題：顯示空狀態「這個範圍沒有還沒做過的題」／「這個範圍沒有做錯的題」＋「看全部」連結
4. 在篩選後的清單裡作答，題卡**不會**因此消失（只有重新進頁才重算），方格照常變色
5. 題數標籤（`countLabel`）跟著篩選結果，用 `scopeCountText`（「N／共 M 題」那種），用語以 `src/lib/question-sets.ts` 為準
6. **未登入**：不顯示這個控制（未登入沒有作答紀錄可篩；見 [未登入能做什麼](../網站/基本運作/未登入能做什麼.md)）。網址帶 `?show=` 進來也當全部
7. 「前往刷題」：帶上 `show`，讓刷題頁出同一批題。刷題頁 `/diseases/[tag]/quiz` 要接 `show` 參數並照同樣規則篩；若刷題頁目前沒有讀作答紀錄，**改用同一個 `getAnswerData()`（已有快取），不新增查詢**；做不到就不帶並在報告說明

### 39-B 新到舊排序

1. 同一列加一個小下拉（`Select`）：`舊到新`（預設）｜`新到舊`
2. 排序鍵：梯次鍵（`sittingKey(q)`，`lib/sitting-filter.ts`）＋同梯次內題號；`舊到新`要和現在的順序一致（先確認現在依 `id` 排的結果就是梯次＋題號順序，不一致就在報告列出差異，以「梯次＋題號」為準）
3. 網址 `?sort=new`；沒有＝舊到新。題卡序號（39-5 的「第 N 題」）跟著目前排序從 1 開始
4. 「前往刷題」也帶 `sort`；刷題頁照順序出題（若刷題頁本來就會打亂題序，維持打亂、不帶）

### 共通

- 換篩選或排序時 `PagedQuestionList` 要重設到第 1 組：把 `show`、`sort` 加進它現有的 `key`
- `RestoreOnBack` 的 `key` 也加上 `show`、`sort`（返回時回到同一個篩選）
- 手機 390：範圍、分段控制、排序三個控制不可擠成一團；放不下就分兩行（範圍一行、分段＋排序一行）
- 用量：不新增 Supabase 查詢（`node scripts/supabase-usage-audit.mjs --strict`）

## 三、驗收

- `pnpm exec next typegen`、`pnpm exec tsc --noEmit`、`pnpm lint`、`pnpm check:ui`、`node scripts/docs-sync-check.mjs` 通過
- 篩選與排序寫成純函式（放 `src/lib/`）附單元測試：沒做過、做錯的、和梯次範圍疊加、新到舊順序
- 截圖（1440＋390）放 `docs/specs/reports/shots-39ab/`：糖尿病頁的全部／沒做過／做錯的、新到舊、0 題空狀態、未登入（看不到分段控制）
- 登入狀態沒辦法真的登入時，照 F-1 的做法用本機測試服務，並在報告寫清楚
- 文件同步：[疾病索引](../網站/閱讀/疾病索引.md)

## 四、做完回報

`reports/report-39ab.md`：每項 commit、截圖、刷題頁有沒有接上 `show`／`sort`、和規格不同的地方。checklist 39 節加兩列 39-A、39-B（不打勾，寫「待審，分支 astra-39ab，commit xxx」）
