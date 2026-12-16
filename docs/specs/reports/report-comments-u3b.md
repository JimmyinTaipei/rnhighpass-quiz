# U3b 留言第二版

2026-12-16，feat/comments-u3b，基底 main 34159170。程式 c6a4e56f、62003da6。未合併、未部署

## 1. 異動檔案

- `database/d1-notes/migrations/0006_comments_v2.sql`　加入類型、置頂、已讀、互動表及刪除連動
- `docs/網站/UI/元件.md`　更新 Tabs 使用方式
- `docs/網站/同步/跟帳號走的資料.md`　說明跨裝置已讀和互動
- `docs/網站/基本運作/刪除我的資料.md`　補雙向刪除範圍
- `docs/網站/基本運作/未登入能做什麼.md`　說明公開模式訪客權限
- `docs/網站/導覽/README.md`　加入我的索引
- `docs/網站/導覽/側欄與底部頁籤.md`　更新管理入口和數字
- `docs/網站/導覽/我的.md`　新增回覆列表說明
- `docs/網站/收藏/個人筆記.md`　補看題目與切分頁行為
- `docs/網站/收藏/題目留言.md`　更新支援頁、規則及用量
- `docs/網站/管理/DEV模式.md`　說明 DEV 開關與待處理數
- `docs/網站/管理/問題回報處理.md`　補回報儲存後更新數字
- `scripts/test-comments-d1.mjs`　擴充九組資料測試
- `src/app/(site)/admin/page.tsx`　移除管理首頁
- `src/app/(site)/api/admin/comments/route.ts`　審核動作和篩選驗證
- `src/app/(site)/me/page.tsx`　掛載回覆列表及更換入口
- `src/app/(site)/privacy/page.tsx`　補互動隱私範圍
- `src/components/admin/ReportAdminRow.tsx`　回報處理後通知側欄
- `src/components/admin/review-counts.ts`　限制換頁刷新頻率
- `src/components/comments/CommentReview.tsx`　管理檢舉、篩選、精選
- `src/components/comments/QuestionComments.tsx`　按讚、檢舉與送出類型
- `src/components/comments/ReplyNotices.tsx`　顯示摘要並已讀跳題
- `src/components/notes/NotesProvider.tsx`　整合分頁與收藏本返回
- `src/components/quiz/QuestionCard.tsx`　傳入可見性並移除舊區塊
- `src/components/shell/AppSidebar.tsx`　補管理入口、數字和底部空間
- `src/components/ui/DeleteMyData.tsx`　補刪除確認文字
- `src/lib/comments/actions.ts`　新增互動和已讀操作
- `src/lib/comments/config.ts`　共用類型與原因
- `src/lib/comments/counts.ts`　DEV 驗證後取得兩數
- `src/lib/comments/repo.ts`　排序、限流、通知及後台查詢
- `src/lib/notes/db.ts`　清除本人的互動與額度

## 2. 驗收

`pnpm exec wrangler d1 migrations apply NOTES_DB --local` 通過 0001～0006，另以 `wrangler d1 execute NOTES_DB --local` 建立測試資料。瀏覽器使用本機 D1、模擬 Supabase 身分及回報數，未寫正式 Supabase、未操作遠端 D1。測試替身已移除

`node scripts/shot.mjs --base http://127.0.0.1:3200 --out docs/specs/reports --width 1440 --shots <批次 JSON>`，獨立 Chrome。以下圖檔均同目錄，除補充窄版外皆寬 1440

1. 通過。DEV 三分頁，關閉時一般帳號與訪客無留言。暫開後訪客只有詳解與留言，按讚提示登入，切入前無留言請求 [closed-guest](u3b-closed-guest.png) [member](u3b-member.png) [admin](u3b-admin.png) [guest](u3b-guest.png) [member-public](u3b-member-public.png)
2. 通過。重複按讚仍一票，可取消，自讚被拒，精選優先、票數次之、同票新到舊 [vote](u3b-vote.png)
3. 通過。重複不增、台灣日第 21 次被擋，跨日恢復。兩人檢舉同則計一則，維持公開清原因、下架清互動 [reason](u3b-reason.png) [reported](u3b-reported.png) [flagged](u3b-flagged.png) [keep](u3b-keep.png) [removed](u3b-removed.png)
4. 通過。回覆後我的顯示 1 則，點進原卷 #q-105-1_BM_001 後消失，改回覆重現，打開留言後再次消失 [review](u3b-review.png) [notice](u3b-notice.png) [destination](u3b-destination.png) [read](u3b-read.png) [edit](u3b-edit.png) [updated](u3b-updated.png) [tab-read](u3b-tab-read.png)
5. 通過。勘誤送出、依類型及未回覆篩選、置頂及取消皆符合 [submitted](u3b-submitted.png) [filter](u3b-filter.png)
6. 通過。側欄順序正確，3 筆回報及 2 則留言，處理後留言 2→1→0，零值隱藏。760 高捲到底末項底緣 686、帳號列起點 689。一般帳號網路紀錄無計數 action。換頁節流由程式核對，未實等 60 秒 [zero](u3b-zero.png)
7. 通過。測試呼叫 clearMyNotes，自己留言及雙向按讚、檢舉清零，第三人互動保留。未對正式帳號按刪除
8. 通過。訪客與一般帳號留言面板 HTML、讀取回應及測試 JSON 均未出現 user_id、email、遮罩或測試作者識別碼
9. 資料測試 9/9 通過。其他指令見下節。窄版另測 390 寬 [narrow](u3b-narrow.png)

筆記回歸全部通過。切筆記可看已存內容，詳解按問 AI 會選中筆記並展開提問區，未呼叫模型。收藏本按「看題目」自動定位並選中筆記。[notes](u3b-notes.png) [ai](u3b-ai.png) [book](u3b-book.png) [book-return](u3b-book-return.png)

## 3. 靜態檢查

- `pnpm lint` 0 errors，既有 5 warnings（e3-zero-check.mjs 4、table-merge.mjs 1）
- `npx tsc --noEmit` 退出碼 0
- `node scripts/check-ui.mjs` 無新增違規，深色宣告一致
- `node scripts/supabase-usage-audit.mjs --strict` 通過，白名單外內容表與未分類呼叫 0。新增一處管理員專用 error_reports 精確計數
- `node scripts/test-comments-d1.mjs` 9 過、0 失敗，記憶體 SQLite 跑全部 migration 和實際 action、API

## 4. 3,000 人用量

開放後每人每天開 30 次留言及一次我的，約 90,000 次 D1 留言查詢加 3,000 次未讀查詢。查詢次數不等於讀列數。若 1% 留言、10% 按讚、1% 檢舉各一次，約 30＋300＋30 筆互動及 30 次額度更新，另計操作後重讀、審核、已讀、刪除和索引。一般帳號 Supabase 新增資料查詢 0。DEV 管理員每次刷新另查一次回報數及一次 D1，沿用管理身分驗證

## 5. 規格差異

- /admin 選 404。原訪客已有筆記登入提示，關閉時保留，開放留言時按規格隱藏訪客筆記
- 欄位未改名。維持公開把 reason 清成 NULL，保留去重鍵。多一張 comment_flag_usage，每人僅一列最近檢舉日及次數，避免刪留言重置上限。外鍵處理實體刪除，trigger 處理自刪及下架
- 無獨立「我的」說明頁，新增在導覽。AI 起草回覆已在 backlog，本次未做

## 6. A 決定事項

無實作阻塞。公開時點及遠端 0006 套用由 A 安排，須先套用再上新版，包含清除資料流程。COMMENTS_PUBLIC 維持 false

## 7. 文件同步

`node scripts/docs-sync-check.mjs` 輸出「文件對應：共 85 頁，3 項需修正」。既有 docs/知識庫/ 下 c3-30-gemini.md、c3-community-gemini.md、c3-gemini-技能.md 缺少對應程式。本次更新的網站頁面逐檔見第 1 節，題目留言及我的已列支援頁面
