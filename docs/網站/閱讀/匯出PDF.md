# 匯出PDF

> 對應程式：`src/app/(print)/`、`src/components/print/PrintToolbar.tsx`、`src/components/print/PrintQuestion.tsx`、`src/components/reading/ChapterActions.tsx`
> 改了要連帶更新：[比較表](比較表.md)、[歷年考題瀏覽](歷年考題瀏覽.md)、[跨章收錄](../題目/跨章收錄.md)
> 最後核對：2026-12-11（依程式 commit 4e2e5253）

## 是什麼

將試題或比較表整理成可列印的版面

## 出現在哪

- 章節與考卷工具列、比較表匯出入口

## 規則

- 匯出會開列印版，可從瀏覽器存成 PDF
- 章節匯出依畫面範圍與跨章選項取題
- 列印頁使用自己的外框和淺色呈現

## 資料存哪

- 來源仍是靜態題目與表格，PDF 由瀏覽器列印或存檔
- 3,000 人時的讀寫量：Supabase 讀寫 0 次
