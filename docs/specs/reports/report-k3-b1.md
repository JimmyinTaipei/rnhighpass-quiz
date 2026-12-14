# K3-b1　正文螢光原型　a1d3c32a

- `src/app/globals.css`　獨立四色和 ::highlight 前景
- `src/components/dev/UiGallery.tsx`　對照庫四列
- `scripts/test-notes-contrast.mjs`　色票對比與深色一致性
- `src/components/learn/ArticleView.tsx`　只在主站知識頁掛載，標記摘要
- `src/components/learn/ArticleRenderer.tsx`　標出正文與嵌入、考題排除邊界
- `src/components/notes/highlight-dom.ts`　文字位移對應 DOM Range，選取和回標都檢查排除區
- `src/components/notes/HighlightLayer.tsx`　管理員 DEV 才啟動，使用 IconButton 與 U2-c3 插槽

`node --experimental-strip-types scripts/test-notes-contrast.mjs` 奶黃、薄荷、霧藍、粉紅淺色依序 13.82、12.54、12.60、11.99，深色 6.84、7.33、7.54、7.94。字色固定為正文強調色。typegen 後 tsc、UI 護欄通過。

3,000 人新增讀寫零。使用 CSS Custom Highlight API，不改動 React 文字節點，舊瀏覽器無此能力時不提供畫線。僅完整知識頁提供，考題旁知識面板不啟動。

整批檢查指令、截圖與說明頁清單見 [第四階段總結](report-batch-phase4.md)。待 A 抽查，無其他待決事項。
