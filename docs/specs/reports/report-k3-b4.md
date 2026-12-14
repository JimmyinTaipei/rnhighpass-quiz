# K3-b4　選字加入筆記　947e758a

- `src/components/notes/HighlightLayer.tsx`　選字與失效清單都可帶入引用，手機列調成單排
- `src/components/notes/highlight-dom.ts`　回傳命中的段落，省去畫線後再掃一遍文字
- `src/components/notes/TargetNotesDrawer.tsx`　複用段落抽屜，透過目錄決定引用目標
- `src/components/notes/QuestionNotes.tsx`　引用先進新草稿，切換和取消沿用捨棄確認
- `src/components/notes/Editor.tsx`　插入點在引用的下一行
- `src/components/notes/NotesProvider.tsx`　異動後以回傳大小更新抽屜的共用用量
- `src/components/notes/SpaceManager.tsx`　移除寫死為零的螢光列，註明分母是全部筆記用量
- `scripts/test-notes-format.mjs`　引用內含 Markdown 符號、字色標記及特殊字元的保真測試
- `scripts/test-spaced-review.ts`　既有斷言仍要求錯題管理位於刷題，依批次 30 的導覽程式及說明頁對齊「我的」，補驗 /quiz/review 歸屬。未改導覽程式
- `docs/知識庫/c2-*.md`　既有 14 份 C-2 查核文件各補一行對應的知識來源目錄，未改查核內容。和上一項獨立在 e18c64a5
- `docs/網站/`　11 份說明頁逐檔列於總結

`node scripts/docs-sync-check.mjs` 回報 82 頁、0 項需修正。四組畫面皆核對了 `abg#summary` 以及編輯器 blockquote 內容。選字不寫入，按儲存才走原筆記流程，3,000 人各開一個未快取的段落並存一則，約 3,000 次既有段落查詢和 6,000 列寫入，新增 Supabase 查詢零。

沿用段落筆記資料模型，頁首摘要及目錄中已消失的段落回整篇，合併的 exam-points 回 summary。未實作 K3-b5。

整批檢查指令、截圖與說明頁清單見 [第四階段總結](report-batch-phase4.md)。待 A 抽查，無其他待決事項。
