# 章節閱讀空區塊檢查

分支 `astra-cr-empty-block` 從 main `2c8d7690` 建立。未修改章節稿、版次或放行清單。

## 目前阻擋 2 筆

`node scripts/check-chapter-reading.mjs --baseline` 結束碼為 1。精神稿 0 筆，以下兩筆同節雖已另列子節，父項目本身仍是空區塊。請 A 確認是否移除空父項目並保留子節。

| 章號 | 狀態 | 節 key | source |
|---|---|---|---|
| 391 | review | t-7303 | `pain-management#assessment` |
| 407 | approved | t-7490 | `leadership-theories#situational` |

## 判定與測試

`checkChapterReading` 逐項檢查編譯後的閱讀區塊，略過前置閱讀及回連（含 sharedAt）。當 `content.children` 和 `parts` 均為空陣列時，列出章號、節 key、source 及「改 includeChildren: true 或逐一列子節」。draft 警告，review 與 approved 彙整後報錯。保留共用的 `collect` 行為。

- Node 22.19.0 執行章節閱讀測試（略過 HTTP），75 項全過。涵蓋三種狀態、同節另有正文、直接列子節、展開子節與共讀回連。
- 先執行 `node scripts/build-chapter-reading.mjs` 產生公開分段。上述空區塊使 CLI 提前中止，另行執行 `auditBaseline` 固定樣本核帳通過。
- `npx next typegen`、`npx tsc --noEmit` 通過。
- `pnpm lint` 通過，0 錯誤、13 項既有警告，分布於 `.review/shot-run.mjs`、`scripts/e3-zero-check.mjs`、`scripts/table-merge.mjs`。

## 精神稿二審原列 11 筆

main 已含 Helium 修正 `e19d3617`。以 git show 讀取修正前 `6af94ee0` 的 459–471 章 JSON，在記憶體以 draft 模式搭配目前來源重新編譯，重現下列 11 筆。這些項目在本次 main 均已排除。

| 章號 | 節 key | source |
|---|---|---|
| 459 | t-8169 | `psychodynamic-theories#freud` |
| 459 | t-8170 | `community-mental-health#case-management` |
| 459 | t-8178 | `community-mental-health#resources` |
| 461 | t-8202 | `psychodynamic-theories#freud` |
| 463 | t-8229 | `antipsychotics#agents` |
| 463 | t-8230 | `mood-stabilizers#lithium` |
| 463 | t-8231 | `antidepressants#adverse-effects` |
| 465 | t-8268 | `schizophrenia#etiology` |
| 470 | t-8332 | `dementia#manifestations` |
| 470 | t-8336 | `substance-use-disorders#substances` |
| 471 | t-8364 | `family-violence#reporting` |
