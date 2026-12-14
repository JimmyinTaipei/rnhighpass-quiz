# K3-b3　標記操作　a9fdcada

- `src/components/notes/HighlightLayer.tsx`　命中原文開換色與清除，5 秒內重新驗額度重建，頁首開關與失效清單
- `src/components/ui/overlays.tsx`　toast 可單獨指定停留毫秒，其他功能預設不變

改名後復原以已確認位置重建。暫時隱藏只保留本頁狀態。失效標記保留資料，可複製原文，手動刪除另經確認，舊段已不存在時不能重新建檔。後續 b4 接抽屜。tsc、元件 lint 和 check-ui 通過。

3,000 人各 10 次異動按每次主表與用量共兩列估 6 萬列寫入，復原另算一次新增。隱藏、定位、複製均無查詢。

整批檢查指令、截圖與說明頁清單見 [第四階段總結](report-batch-phase4.md)。待 A 抽查，無其他待決事項。
