# H-1 回報：分頁標題補完與 12-06 追加三項

- 分支：`h-small`（worktree：`../rnhighpass-quiz-h`，基於 `main` `6c6e4be`）

---

## 一、改了哪些檔

- `src/app/(site)/@panel/(.)k/[slug]/page.tsx`：補上 `generateMetadata`，從 `knowledgeIndex.articles[slug]` 取 `title` 與 `summary`，讓站內開啟 `/k/[slug]` 知識面板時分頁標題顯示具體名稱（如「心衰竭｜多保命護理測驗」）。
- `src/app/(site)/k/[slug]/page.tsx`：補上 `generateMetadata`，與 `/learn/[slug]` 及知識面板一致。
- `src/lib/nav-items.ts`：側欄「我的」群組內的「國考目標」改名為「考試目標」。
- `src/app/(site)/me/page.tsx`：「學習紀錄」群組內的「國考目標」改名為「考試目標」。
- `src/components/plan/SchoolPlanForm.tsx`：「改全域範圍」連結由 `/me#scope` 改為 `/settings#scope`。
- `src/components/exams/ExamsGridView.tsx`：「調整範圍」連結由 `/me#scope` 改為 `/settings#scope`。
- `src/app/(site)/page.tsx`：首頁 hero 說明文字改為「分章考題＋知識庫＋線上測驗，答錯自動收錄到我的題本，可依章節查看正確率」。

（註：`src/app/(site)/subjects/[subjectId]/page.tsx` 既有 `generateMetadata` 已會回傳 `subject.name`，如 `<title>內外｜多保命護理測驗</title>`，本次無需再改。）

---

## 二、驗收逐項結果

以下於本機 `http://localhost:3400` 驗證 SSR HTML 輸出（註：本環境 Chrome 遠端偵錯 `DevToolsActivePort` 未開啟且沙盒內無法啟動無頭 Chrome，因此未附瀏覽器截圖）：

| 驗收項目 | 結果 | 輸出摘要 |
|---|---|---|
| `/subjects/[subjectId]` 分頁標題 | 通過 | `curl -s "http://localhost:3400/subjects/07_%E5%85%A7%E5%A4%96"` → `<title>內外｜多保命護理測驗</title>` |
| `/learn/[slug]` / `/k/[slug]` 分頁標題 | 通過 | `curl -s "http://localhost:3400/learn/heart-failure"` → `<title>心衰竭｜多保命護理測驗</title>`；`@panel/(.)k/[slug]/page.tsx` 已補上相同 `generateMetadata` |
| 側欄與 `/me` 改名「考試目標」 | 通過 | `/` 與 `/me` HTML 皆輸出「考試目標」，無「國考目標」 |
| 剩餘 `/me#scope` 改 `/settings#scope` | 通過 | `/exams` 與 `/plan/new?kind=school` HTML 皆輸出 `/settings#scope` |
| 首頁 hero 說明文字 | 通過 | `/` HTML 輸出「分章考題＋知識庫＋線上測驗，答錯自動收錄到我的題本，可依章節查看正確率」 |

---

## 三、指令檢查

```bash
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
npx next typegen && npx tsc --noEmit
pnpm lint
node scripts/check-ui.mjs
```

- `npx next typegen && npx tsc --noEmit`：通過（0 errors）
- `pnpm lint`：通過（0 errors；僅既有 `scripts/table-merge.mjs` line 34 warning）
- `node scripts/check-ui.mjs`：通過（沒有增加；色碼 21/21、任意字級 5/7、預設字級 92/94、圓角 6/6、shadow 1/1、預設色盤 27/27、pill 3/3、`<div onClick>` 0/0）

---

## 四、3,000 人時的讀寫量

- **Supabase 讀寫：0 次／人**（僅修改靜態 metadata、導覽與頁面文字、連結路徑，不新增任何資料庫查詢或寫入）。

---

## 五、跟本文件不同的地方與原因

- 無（僅因無法連線 Chrome 遠端偵錯，改以本機 dev server HTML 輸出驗證標題與文案，未產生瀏覽器截圖）。

---

## 六、需要 Opus 或使用者決定的事

- 無。
