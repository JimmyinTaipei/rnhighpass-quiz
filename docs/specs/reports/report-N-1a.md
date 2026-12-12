# N-1a　Markdown 與自訂色

2026-12-12　Codex B 製作，分支 codex-n1a，待 Opus 審查

## 檔案

- `package.json` 加入 ProseMirror input rules
- `pnpm-lock.yaml` 鎖定 prosemirror-inputrules 1.7.0
- `src/lib/notes/format.ts` 解析、序列化、取純文字及驗證色碼
- `src/lib/notes/contrast.ts` 對兩種卡片背景以 OKLCH 調整顯示亮度
- `src/lib/notes/export.ts` 匯出區塊、粗斜體與原始顏色，跳脫使用者文字
- `src/components/notes/Editor.tsx` 增加即時輸入、貼上、原文模式與窄版工具列
- `src/components/notes/ColorMenu.tsx` 提供預設色、色盤、hex 驗證與最近 6 色
- `src/components/notes/NoteBody.tsx` 編輯與閱讀共用標題、引用、列點和字色
- `src/components/notes/sample.ts` 集中兩個預覽頁共用的測試筆記
- `src/components/notes/DemoNotes.tsx` 題目示範使用新樣本
- `src/components/notes/PreviewBook.tsx` 收藏本與匯出使用同份樣本
- `scripts/test-notes-format.mjs` 測試格式、特殊字元、舊色、hex 和對比
- `docs/網站/收藏/個人筆記.md` 補輸入、字色及匯出規則
- `docs/網站/UI/設計規範.md` 補筆記自訂色的對比門檻
- `docs/網站/同步/只存這台裝置的資料.md` 登記色碼偏好鍵
- `docs/網站/同步/跟帳號走的資料.md` 說明最近色與內文字色的同步差異

## 驗收

- `npx wrangler d1 migrations apply rnhighpass-notes --local` 在新 worktree 套用既有 0001_init.sql，11 個指令成功。未改結構，使用本機預覽假資料，Supabase URL 指向回環位址
- `node --experimental-strip-types scripts/test-notes-format.mjs` 通過含所有列點、三級標題、粗斜體、引用、顏色、跳脫、長星號、HTML 和危險連結的測試。Node 提示未指定套件模組類型
- `node scripts/shot.mjs --base http://127.0.0.1:3200 --out docs/specs/reports --shots …` 在 /dev/notes 的 some、editing、empty 狀態驗收。Chrome 實際逐字輸入二級標題、無序及編號列點、引用、粗斜體均產生預期節點。貼上多行保留層次，script 和 javascript 連結為文字。選字套用 #aB0 後原文為 `{#AABB00|測試}`，最近色超過六個移除最舊，8,193 bytes 禁止儲存，改短後可模擬儲存。consoleErrors 及 exceptions 皆空
- 22 張圖。檔名 `N-1a-{body,editor,custom,invalid,raw}-{light,dark}-{1440,390}.png` 分別是閱讀、工具列、色盤與最近色、錯誤、原文。手機另有 `N-1a-more-{light,dark}-390.png`。已修正窄版編號句點折行並重拍
- 編輯器仍由 QuestionNotes 動態載入。dev Chrome Resource Timing 比對「新增筆記」前後 JS，取新增兩檔用 CompressionStream gzip 量測，142,904 + 12,225 = 155,129 bytes（151.5 KiB），比 U1-c 報告 145,103 bytes 多 10,026 bytes（9.8 KiB）。沒有執行正式 build
- 匯出與收藏本共用範例，VS Code 預覽以 N-1b 最終標題一併驗收

| 原色 | 淺色顯示及對比 | 深色顯示及對比 |
| --- | --- | --- |
| #000000 | #000000　21.0000 | #838383　4.5020 |
| #FFFF00 | #7F7900　4.5284 | #FFFF00　15.8938 |
| #1A73E8 | #1A73E8　4.5050 | #2B81F7　4.5399 |

## 檢查與用量

- `pnpm lint` 0 錯誤，僅 table-merge.mjs 的既有 warning。新 worktree 由 dev 產生路由型別後 `npx tsc --noEmit` 通過，`node scripts/check-ui.mjs` 無增加且兩組深色一致，`git diff --check` 通過
- `node scripts/supabase-usage-audit.mjs --strict` 通過，64 處既有呼叫，內容 0、個人 42、管理 22
- `node scripts/docs-sync-check.mjs` 共 68 頁，0 項需修正。已更新上列四頁，支援頁面、刪除及額度規則不變
- 3,000 人依 U1 假設，每日 60,000 次題號與額度、30,000 次展開、15,000 次增修刪、6,000 次開收藏本，合計約 2,030 萬列 D1 讀、3 萬列寫，索引及另行篩選、匯出未計。新格式計入原有 UTF-8 與 gzip 上限，最近色只存裝置，新增 DB 讀寫為 0

## 規格與待決

按第三節第 4 點保留紅、藍、綠名稱及主題 token，舊筆記重存仍用名稱。自訂色以六碼儲存，對比調整只供顯示。無其他待決事項，未使用線上帳號驗收
