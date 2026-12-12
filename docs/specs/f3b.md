# F-3b 弱點章節、各科錯題改科目色＋39-B2 疾病頁同梯次先分科

> 建立：2026-12-12 Opus；使用者同日決定（看過 F-3a 後）
> 製作：Codex Astra **medium**（照既有 token 與排序函式改，不動資料讀寫）；審查：可自審（只有樣式與排序），A 合併前抽看
> 分支：`codex-f3b`（從 main 開）；兩包各自 commit：`F-3b：…`、`39-B2：…`

## 使用者 12-12 決定

| 項目 | 決定 |
|---|---|
| F-3 C1 章節顏色 | **弱點章節、各科目前錯題改成科目色**；知識頁的章節出處、題卡跨章連結、比較表各章分佈先不做 |
| F-3 P2 刷題單排橫捲、E1 章節預設展開 | 先緩，不做 |
| 39-B 疾病頁同一梯次 | **先依科目分開**，再依題號 |

## F-3b 科目色

依 [元件橫向比較](../網站/UI/元件橫向比較.md) 第 6 節的建議規則：跨科清單**逐列**掛 `data-group`（`subjectGroup()`，`src/lib/subject-groups.ts`），挑一到兩處用 `subj-*` token（淺底配 `subj-ink`）。答錯、低正確率仍用語義色

1. **統計頁「弱點章節」**（`src/components/dashboard/Dashboard.tsx` 約 235 行）：每列依該章科目掛 `data-group`；科目名（現在是 `text-ink-muted` 的 `subjectName`）改 `text-subj-ink`，列左加 3px 科目色條或科目名做成科目淺底小膠囊（二選一，報告附兩種截圖選一個做）。「錯 N 題」維持 `text-incorrect-ink`
2. **首頁「最需要加強的章節」**（`src/components/home/HomeWeakCard.tsx`）：同 1，資料若沒有科目，從 `HomeLoggedIn`／`HomeDashboardView` 傳進來（只用已載入的章節資料，不加查詢）
3. **統計頁「各科目前錯題」**（`Dashboard.tsx` 約 299 行）：每列掛該科 `data-group`；長條從 `tone="blue"` 改成科目色（`ProgressBar` 若沒有科目色 tone，加一個讀 `--subj-*` 的 tone，不寫死色碼）；科目名可用 `text-subj-ink`
4. `/dev/stats`（`src/app/(site)/dev/stats/page.tsx`）要看得到同樣效果，截圖用它
5. 未分類（`UNCATEGORIZED`）用現在的品牌回退色

驗收：`/dev/stats` 與首頁（dev 樣本資料）1440＋390、淺色＋深色各一張；深色模式科目色對比要看得清楚

## 39-B2 疾病頁同梯次先分科

現在：`sortDiseaseQuestions`（`src/lib/disease-filter.ts`）排序鍵＝梯次 → 題號 → id，同梯次內五科題目交錯（基醫 3、基護 3、內外 3…）

改成：**梯次 → 考科（`EXAM_GROUP_ORDER`：基醫、基護、內外、產兒、精社）→ 題號 → id**

1. 「新到舊」只反轉梯次；同一梯次內兩種排序都是考科順序、題號遞增
2. 考科從題目 id 或題目欄位取（先看 `question-label.ts`、`plans.ts` 既有的解析函式，不要另寫一套）；取不到的放該梯次最後
3. 疾病測驗頁（`/diseases/[tag]/quiz`）如果也用同一個排序，一起生效；報告寫有沒有
4. 不加分科小標題（使用者只要求排序）

驗收：挑一個跨科多的疾病（例如糖尿病），截圖 1440＋390 各一張，報告列前 15 題的題號順序（舊到新、新到舊各一次）

## 不做

- C1 的其他項（比較表各章分佈、題卡跨章連結、知識頁出處）、C2、P2、E1
- 不改資料、不加查詢

## 3,000 人用量

0 讀／0 寫（只改樣式與前端排序）；`supabase-usage-audit --strict` 0 新增

## 回報

`docs/specs/reports/report-f3b.md`（agent-workflow 第四節格式），checklist「12-12 分工」表下方寫狀態行。lint、tsc、check-ui、docs-sync-check；有改到的說明頁（做題統計、疾病索引、首頁）要更新
