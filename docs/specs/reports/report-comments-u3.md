# U3 題目留言驗收報告

2026-12-16，從 `main`（`98d00a6d`）開 `feat/comments-u3`，worktree 為 `../rnhighpass-quiz-d`。保留 `COMMENTS_PUBLIC = false`，只完成本機驗收，未合併、未部署

## 1. 變更檔案

### D1 與授權

- `database/d1-notes/migrations/0005_comments.sql` 新增留言表、遮罩欄和三個索引
- `src/lib/comments/config.ts` 集中前台開關、字數、分頁和狀態型別
- `src/lib/comments/access.ts` 重用 DEV 身分驗證，擋考場站並核對預期帳號
- `src/lib/comments/actions.ts` 驗證題號和字數，處理前台讀取、送出與刪除
- `src/lib/comments/repo.ts` 將前後台欄位分開，處理原子限流、審核、單則回覆與狀態競爭
- `src/lib/notes/db.ts` 在原有清除交易加入本人全部留言
- `src/lib/actions.ts` 更新跨資料庫清除失敗時的重試說明

### 頁面與元件

- `src/components/quiz/QuestionCard.tsx` 揭曉後插入留言區，換人或換題時重置
- `src/components/comments/QuestionComments.tsx` 顯示匿名留言、站長回覆、本人狀態、字數及刪除確認
- `src/components/ui/primitives.tsx` 讓 Disclosure 可在展開時觸發讀取
- `src/app/(site)/admin/page.tsx` 新增管理首頁、管理工具連結與待審數
- `src/app/(site)/admin/comments/page.tsx` 檢查 DEV 後才顯示管理頁
- `src/app/(site)/api/admin/comments/route.ts` 分別驗證讀取及操作，未授權回 403，寫入核對來源
- `src/components/comments/CommentReview.tsx` 待審列表、題號定位、狀態與題號篩選、批次操作、回覆及下架
- `src/components/shell/AppSidebar.tsx` 側欄 DEV 工具加入管理首頁
- `src/app/(site)/me/page.tsx` 「我的」在 DEV 下加入管理首頁
- `src/app/(site)/privacy/page.tsx` 說明匿名公開、遮罩信箱、存放及刪除範圍
- `src/components/ui/DeleteMyData.tsx` 確認視窗明列題目留言與已公開內容

### 測試、說明與截圖

- `scripts/test-comments-d1.mjs` 新增記憶體 SQLite 測試，涵蓋授權、匿名、狀態、限流與跨日
- `scripts/test-ai-usage-d1.mjs` 清除流程使用新增的表，測試改套用全部本機 migration
- `scripts/test-highlights-d1.mjs` 驗證七表同批清除與其他人資料保留，關閉螢光的測試在獨立模組明確設定關閉
- `docs/網站/收藏/題目留言.md` 新增使用說明與支援的頁面表
- `docs/網站/收藏/README.md` 同一類別加入索引
- `docs/網站/基本運作/刪除我的資料.md` 更新隱私說明、七表與所有狀態清除範圍
- `docs/網站/基本運作/未登入能做什麼.md` 更新支援的頁面表與訪客讀取條件
- `docs/網站/同步/跟帳號走的資料.md` 補充跨裝置可見範圍
- `docs/網站/管理/DEV模式.md` 列出管理首頁與留言管理權限
- `docs/網站/導覽/側欄與底部頁籤.md` 記錄管理首頁入口
- `docs/網站/UI/元件.md` 說明 Disclosure 延後讀取
- [u3-guest.png](u3-guest.png) 訪客提示
- [u3-pending.png](u3-pending.png) 本人剛送出的待審狀態
- [u3-approved.png](u3-approved.png) 另一帳號看公開留言及站長回覆
- [u3-admin.png](u3-admin.png) 三筆待審與遮罩
- `docs/specs/reports/report-comments-u3.md` 記錄本次驗收與交接

## 2. 逐項驗收

只用一個 `pnpm dev -p 3200 -H 127.0.0.1`。以同一伺服器的臨時測試路由模擬 Supabase Auth、管理員名單與刪除 RPC，使用虛構帳號。留言使用真正的 Server Actions、後台 Route Handler 和本機 D1。前台開放情境暫將本機常數改為 true，完成後改回 false 並移除測試路由。沒有連正式 Supabase 寫資料，也沒有對遠端 D1 下指令

- `pnpm exec wrangler d1 migrations apply NOTES_DB --local` 顯示 Resource location 為 local，0001 至 0005 全數成功
- `node --experimental-strip-types --test scripts/test-{comments,highlights,ai-usage}-d1.mjs` 共 19 項通過，0 失敗
- `node scripts/shot.mjs --base http://127.0.0.1:3200 --width 1440 --out docs/specs/reports --shots /private/tmp/u3-shots.json` 使用獨立 Chrome profile，臨時清單逐次切換身分與操作。四張圖均以 `sips` 確認為 1440 × 900，另檢視 390 深色版，未發現橫向溢出

| 項目 | 結果 | 本機實測 |
| --- | --- | --- |
| 1. 先審後公開 | 通過 | 題號 105-1_BM_001，揭曉前沒有留言區，揭曉後預設關閉。送出顯示成功及「審核中」。另一帳號與訪客都讀到空陣列，跨帳號刪除被拒。見 u3-guest.png、u3-pending.png |
| 2. 公開與隱私 | 通過 | 批次公開 2 則，重複退回影響 0 列。本人、另一帳號與訪客都能讀到公開內容。檢查訪客 HTML、留言區 DOM、Server Action 回應及三方留言 JSON，無作者 ID、user_id、email 或遮罩。頁面既有的登入驗證資料不屬於留言回應 |
| 3. 站長回覆 | 通過 | 寫入、修改同一則回覆，另一帳號及訪客均顯示最新文字與「站長回覆」。見 u3-approved.png |
| 4. 退回與下架 | 通過 | 批次退回 2 則，僅本人可見「未通過審核」並能刪除。下架後本人與訪客均看不到，後續回覆影響 0 列 |
| 5. 後台驗權 | 通過 | 訪客、一般帳號（含帶 DEV cookie）、未開 DEV 的管理員對 GET／POST 都收到 403。管理員跨來源 POST 也回 403。同來源可操作。待審列表 3 則，題號篩選命中 1 則，公開 2 則後管理首頁顯示待審 1 則。見 u3-admin.png |
| 6. 頻率與長度 | 通過 | 貼 501 字只留 500，後端擋空白與 501 字，500 字可送。兩次並行同題僅成功一次，刪除後仍限流。第 20 則成功、第 21 則拒絕。另測台灣換日與 59,999／60,000 ms 邊界 |
| 7. 刪除所有紀錄 | 通過 | 由 /privacy 實際輸入「刪除」確認，畫面顯示已刪除。待審 17、公開 1、退回 1、已刪 1，共 20 筆變成 0，其他帳號保留。正式刪除 RPC 未執行 |
| 8. DEV 開關 | 通過 | false 時一般帳號揭曉仍看不到留言，直接讀取也被拒絕。DEV 管理員可讀留言及開後台 |
| 9. 檢查與截圖 | 完成，無新增問題 | 四張截圖如上。靜態檢查及文件既有提示見第 3、7 節 |

## 3. 靜態檢查

| 指令 | 輸出摘要 |
| --- | --- |
| `pnpm lint` | 0 errors、5 warnings，未改動的 scripts/e3-zero-check.mjs 4 項、scripts/table-merge.mjs 1 項 |
| `npx tsc --noEmit` | 通過，無輸出。新 worktree 需先用 next dev 或 next typegen 產生路由型別 |
| `node scripts/check-ui.mjs` | 沒有增加，深色模式兩組宣告一致 |
| `node scripts/supabase-usage-audit.mjs --strict` | 通過，與 main 同為 8 檔 64 處，內容 0、個人 42、管理 22 |
| `git diff --check` | 通過 |

## 4. 3,000 人時的讀寫量

- 收合 0 次。3,000 人每日各展開 30 次，約 90,000 次 D1 查詢。這是查詢次數，計費列數視各題符合的留言、掃描和索引而定。SQLite 的 EXPLAIN QUERY PLAN 確認題目列表走 `comments_target`，兩個限流條件都走 `comments_user`
- 1% 各留一則約每天新增 30 列，人人用滿則 60,000 列。每次送出或單則刪除成功後再讀一次列表。審核、回覆、下架各按實際異動筆數計，另有索引成本
- 管理首頁讀一次待審數。管理列表每次讀取用同一批查待審數、符合總數及分頁，每頁最多 30 則。題號部分比對可能掃描該狀態多列
- Supabase 新增查詢位置 0，沿用既有登入與 DEV 身分驗證。驗證仍會有請求，無逐筆查信箱或留言同步

## 5. 規格差異與實作選擇

- 經使用者確認，0005 增加 `email_mask`，只存信箱帳號前三碼加 ***，不存網域，只有後台投影此欄。原專案沒有 /admin，已確認新增首頁並沿用 DEV 入口和權限
- 退回選擇讓本人看見「未通過審核」。標題計數只含公開留言，首次展開前不顯示數字。自行刪除清空文字、回覆與遮罩，保留限流紀錄，整體清除時實體刪除。站長下架依規格標記 deleted
- 學生端使用 Server Actions，管理端使用 Route Handler 以回傳真正的 HTTP 403。回覆沿用回報管理的 2,000 字元上限
- 既有螢光拒絕測試假設螢光尚未開放。現在只在這項測試的獨立模組暫關該開關，正式螢光設定不變

## 6. 需要 A 或使用者決定

- 沒有待釐清的實作項目。A 安排 DEV 驗收前先套用 0005，再發布程式。即使前台關閉，刪除我的所有紀錄仍會存取 comments，缺表會使 D1 清除失敗。本次沒有執行遠端 migration
- 使用者試用 DEV 後再決定是否公開。可選後續功能為「只看尚未回覆」，讓站長找出已公開但尚未答覆的問題，這次未加入

## 7. 文件同步

`node scripts/docs-sync-check.mjs` 正常結束。main 同指令為 83 頁、3 項需修正，U3 新增 1 頁，提示未增加

```text
docs/知識庫/c3-30-gemini.md：缺少對應程式
docs/知識庫/c3-community-gemini.md：缺少對應程式
docs/知識庫/c3-gemini-技能.md：缺少對應程式
文件對應：共 84 頁，3 項需修正
```

對應結果已更新「題目留言」「刪除我的資料」「未登入能做什麼」「跟帳號走的資料」「DEV模式」「側欄與底部頁籤」「元件」，另補收藏索引。「題目留言」和「未登入能做什麼」均含支援的頁面表。共用題卡等檔案還命中既有作答、收藏與導覽說明，核對後原有支援範圍沒有改變
