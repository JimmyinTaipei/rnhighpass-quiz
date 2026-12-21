# 94a　目錄與定位

12-21 Astra，從 main 4659bb16 開始，待 A 與使用者審核。未合併、推送或部署。

## 02、07　觸控選節

原先先定位，Sheet 約 200ms 後卸載，解鎖、回焦及兩次 restoreScroll 把舊座標蓋回來。現在只有閱讀目錄選取才交由解鎖回呼處理。Esc 與背景取消保留原還原流程。大節與子節兩層，摘要獨立。知識第三層和 140px 跟讀線保留。落點用實際頂欄底部加 16px，直接定位後標題亮底約 1.8 秒，減少動態時不播動畫。

390×844，CDP touch。下表座標單位 px，固定頂欄 bottom 49。頁首均無 hash、scrollY 0。半頁以當時已載入頁長計，取消後 hash、選中列和座標均未改變，焦點回目錄。定位後選中列對應新 hash，舊考點的目錄鍵為同號 topic。

|頁面|頁首選取後 hash、Y、標題 top|半頁原 hash、Y、選中列、Esc 後 Y|半頁再選 hash、Y、標題 top|
|---|---|---|---|
|護理過程|#problem-solving，1130，64.63|#problem-solving，9078，planning，9078|#concepts，1072，64.63|
|390 讀本章|#cr-390-section-t-7295，1179，65.30|#cr-390-section-t-7295，1525，t-7296，1525|#cr-390-section-t-6006，1116，65.30|
|390 看考題|#topic-6007，2313，64.63|#topic-6007，1249，7294，1249|#topic-7294，504，64.69|
|441 考點總覽|#map-6251，543，65.25|#map-6251，454，6251，454|#map-6251，543，65.25|

全部收合再跳末列，知識 #questions 為 Y 1800、top 64.63。390 尚未載入的 t-7302 到頁底 Y 3686、top 406.05，20 個引用段仍收合。題組 #topic-7302 到頁底 Y 558、top 199.88。全部展開後再選第三列，皆回到 65±1。1440 感染控制 #hai 與精神 465 #cr-465-section-t-8266 的頂欄 bottom 0，標題分別 15.84、15.92。

## 03、05、06　操作與邊界

- 390 頂欄同列返回、目錄、登入。模擬 /api/me 的 403 和感染控制只見返回與目錄，攔截非 GET，不用正式帳號。每頁一個可見目錄。觸控命中 48px 頂欄與單列。將題卡星號捲到右下再點，命中 48px 收藏鈕並出現登入提示。回頂在底欄上方，與題卡操作碰撞時讓位。
- 搜尋分別指向 /search?scope=knowledge 和 /search?subject=06_行政。標題、搜尋、切章與展收在清單外，窄欄換列。切章保留考題模式、範圍與跨章。展收只改引用段或既有題組，未觸發精選題載入、作答或揭曉。無題組的舊考點無展收。
- 執行 `node scripts/test-reader-navigation.mjs --base http://localhost:3500 --out docs/specs/reports`，使用 shot.mjs 的獨立 Chrome。分組重跑，寬版橫溢以文件可用寬度計，扣掉瀏覽器捲軸。未測真機、正式登入與管理員私稿。截圖左下角可能有 Next 開發標記。

## 檢查與用量

- pnpm lint 0 錯誤，既有 13 警告（.review/shot-run 8、e3-zero-check 4、table-merge 1）。npx tsc --noEmit、node scripts/check-ui.mjs、node scripts/supabase-usage-audit.mjs --strict 通過，64 處呼叫，無新增。node --test scripts/test-chapter-reading-r7.mjs 6/6。
- node scripts/docs-sync-check.mjs --base main 結束碼 0，85 頁，既有 c3-30-gemini、c3-community-gemini、c3-gemini-技能缺對應程式。建置提示 403、410、428–440、472–486 來源異動，公開 67、預覽 2，未改稿或清單。
- 3,000 人新增 Supabase、D1 讀寫皆 0。章節片段沿用原本同版本檢查與按需載入。無待決規格，請複核頁尾可見落點與各尺寸。

1024 主側欄收起／展開時容器 941／769，常駐目錄 236、無浮鈕。手動限容器 700 時常駐寬 0，浮動入口 80。1440 直接進入 #cr-390-section-t-7302，Y 9703、共用大節標題 top 16.02，末列選中。各尺寸無橫溢。

## 變更清單

- `docs/網站/UI/動態效果.md`　同步操作說明
- `docs/網站/UI/設計規範.md`　同步操作說明
- `docs/網站/導覽/目錄.md`　同步操作說明
- `docs/網站/閱讀/知識頁.md`　同步操作說明
- `docs/網站/閱讀/章節頁.md`　同步操作說明
- `scripts/shot.mjs`　讓測試共用獨立 Chrome 與 CDP
- `scripts/test-reader-navigation.mjs`　觸控、焦點、定位與版寬回歸
- `src/app/(site)/chapters/[chapterId]/page.tsx`　更新目錄介面
- `src/app/(site)/learn/[slug]/page.tsx`　更新目錄介面
- `src/app/globals.css`　共用亮底與減少動態
- `src/components/learn/ArticleShell.tsx`　分離選取和取消，跟讀與亮底
- `src/components/learn/ArticleToc.tsx`　保留第三層並加大單列
- `src/components/reading/ChapterPassage.tsx`　新載段落沿用展收指令
- `src/components/reading/ChapterPicker.tsx`　保留範圍、模式與跨章
- `src/components/reading/ChapterReader.tsx`　懶載、引用段狀態與閱讀定位
- `src/components/reading/ReadingControls.tsx`　只切換題組，保留跨章與錨點處理
- `src/components/reading/ReadingFrame.tsx`　更新手機入口說明
- `src/components/reading/ReadingSidebar.tsx`　固定控制列與跟讀
- `src/components/reading/TopicTree.tsx`　大節與子節兩層，選取後定位
- `src/components/shell/FloatingItem.tsx`　沿用來源斷點並允許指定插槽
- `src/components/shell/MobileTopBar.tsx`　返回列目錄插槽
- `src/components/shell/ScrollTopButton.tsx`　讓開題卡可點操作
- `src/components/shell/TocDrawer.tsx`　選節等解鎖，統計保留原入口
- `src/components/shell/TocHeader.tsx`　共用搜尋與展收位置
- `src/components/ui/overlays.tsx`　提供選用的解鎖回呼
- `src/lib/reader-anchor.ts`　量測頂欄與目標，處理頁尾

## 截圖

- [astra-94a-anchor](astra-94a-anchor.png)
- [astra-94a-chapters](astra-94a-chapters.png)
- [astra-94a-closed](astra-94a-closed.png)
- [astra-94a-desktop](astra-94a-desktop.png)
- [astra-94a-drawer](astra-94a-drawer.png)
- [astra-94a-knowledge](astra-94a-knowledge.png)
- [astra-94a-map](astra-94a-map.png)
- [astra-94a-narrow](astra-94a-narrow.png)
- [astra-94a-open](astra-94a-open.png)
- [astra-94a-quiz](astra-94a-quiz.png)
- [astra-94a-reader](astra-94a-reader.png)
- [astra-94a-wide](astra-94a-wide.png)
