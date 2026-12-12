# U1-0 個人筆記底層

2026-12-12 Astra，astra-u1-0，待 Opus 審查

## 檔案

- wrangler.jsonc　主站 D1 佔位綁定，exam 不加
- cloudflare-env.d.ts　宣告本站使用的 D1 介面
- database/d1-notes/migrations/0001_init.sql　四表、索引及用量觸發器
- next.config.ts　開發時初始化本機綁定，停用遠端綁定
- src/lib/public-data.ts　開發時略過 ASSETS
- src/lib/notes/config.ts　預設關閉
- src/lib/notes/access.ts　每次 action 先檢查權限，再取伺服器身分
- src/lib/notes/db.ts　綁定、清除個人筆記
- src/lib/notes/repo.ts　靜態題目與科目驗證、壓縮、限額及按帳號讀寫
- src/lib/notes/actions.ts　查詢、增修刪與用量入口
- src/lib/notes/format.ts　安全解析及序列化
- src/lib/notes/quota.ts　依平均或實測短筆記估算
- src/lib/actions.ts　原 RPC 成功後清 D1
- src/app/(site)/privacy/page.tsx　刪除範圍列入筆記
- src/app/(site)/dev/notes/page.tsx　限開發預覽骨架
- src/app/globals.css　筆記專用色
- scripts/test-notes-format.mjs　格式測試
- scripts/test-notes-d1.ts　本機假帳號交易驗證
- docs/網站/基本運作/刪除我的資料.md　不同資料庫失敗重試
- docs/網站/基本運作/架構.md　主站綁定及開發環境
- docs/網站/UI/設計規範.md　新增筆記字色

## 驗收

- `npx wrangler d1 migrations apply rnhighpass-notes --local` 回報 local、11 commands executed successfully、0001_init.sql 成功
- 在本機 Next dev 暫時 POST route 執行 `testNotes()`，驗完已移除入口。只以假 ID 操作模擬 D1，正式 RPC 不執行，核對既有 guard 加 RPC 成功才呼叫清除函式。無綁定警告並略過，模擬 batch 失敗回指定錯誤
- 逐步核對實際 BLOB 總長與 note_usage，輸出如下

```
5 actions: not_allowed
count=1 bytes=36 OK
count=1 bytes=36 OK
cross-user read/edit/delete blocked
count=1 bytes=69 OK
count=0 bytes=0 OK
count=1 bytes=26 OK
too_long
bad_target
quota
quota
count=1 bytes=21 OK
count=0 bytes=0 OK
clear 3 tables / missing binding / error OK
sample 469 -> 397
```

- 同時兩次新增只容一則時僅一筆成功。調低到 1 byte 後仍能縮小或刪除。拒絕分支在 notesDb() 前返回，沒有 D1 查詢
- `node --experimental-strip-types scripts/test-notes-format.mjs` 輸出 format: 13 checks passed。淺色白底紅藍綠對比 6.49、7.02、6.13，深色卡底 8.32、9.08、10.51
- `node scripts/shot.mjs --out docs/specs/reports`，u10-{home,chapter,knowledge,search,baseline}-light-{1440,390}.png。首頁、411 章、abg、心臟搜尋（755 筆）及 /dev/quiz 基準正常，無 Chrome 例外
- `pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`、`node scripts/docs-sync-check.mjs` 通過。64 處既有 Supabase 呼叫，內容表 0。文件 67 頁 0 項需修正，相關更新見上表，收藏本及同步等整批於 U1-c 補齊

## 3,000 人用量及差異

開放後每天 60,000 次 ID 與用量各 3 個 SQL，30,000 次展開各 1 個，15,000 次異動各 3 個（失敗修改另查本人該列）。每次取設定與例外合併一個 SELECT，成功異動寫筆記及用量各一列，每日 30,000 列，另有索引成本。公開後每個 action 一次 Auth，無新增 Supabase 表查詢。DEV 有開關時既有 getDevMode 會額外驗 Auth 和 admins，正式未開啟者無筆記請求

用交易內觸發器依實際變更維護用量，防止同時寫入算錯，batch 取回更新後用量。設定為全站共用，只有例外按帳號查。編輯器隨 U1-a 做。沒有部署或變更正式資料

## 待決定

請 Opus 在學生開放前確認隱私草稿。「個人筆記保存在 Cloudflare D1，跟著登入帳號同步。為了讓多保命維持免費並順利運作，使用人數大幅增加時，可能會調整每個人的筆記空間。調整前至少 30 天公告，已存的筆記不會被刪除，超過新空間時仍可閱讀、匯出與刪除」
