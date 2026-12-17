# U3c 題目留言驗收

2026-12-17 · `feat/comments-u3c` · 基底 `main efbc6b0a` · 程式 `22c88f56`、`7ee7a1fd` · 說明頁 `9506bc70`

**本機驗收完成，仍限 DEV**。未合併、未部署、未操作遠端 D1，未寫正式 Supabase。已還原開關與測試身分，確認 3200 無監聽程序、工作樹內的 `.next` 已移除

## 一、檔案與原因

| 檔案 | 原因 |
| --- | --- |
| `database/d1-notes/migrations/0007_comments_v3.sql` | 重建留言、互動外鍵與觸發器，轉換舊狀態、類型和代號，移除遮罩，加入停權與每題最大號 |
| `src/lib/comments/access.ts` | 留言操作只需登入編號與名稱來源，移除信箱參數 |
| `src/lib/comments/actions.ts` | 驗證題目、類型、匿名選擇及內容，加入改匿名與至多 100 題的批次查詢 |
| `src/lib/comments/config.ts` | 設定 300 字、兩種類型、三個子分類與回應欄位，開關維持 false |
| `src/lib/comments/blocklist.ts` | 伺服器正規化比對，保留護理用語 |
| `src/lib/comments/validation.ts` | 共用字數、連結、聯絡方式、道謝及名稱檢查 |
| `src/lib/comments/repo.ts` | 寫入時檢查限流、停權與代號，讀取時隔離身分，處理管理、篩選與側欄數字 |
| `src/lib/notes/db.ts` | 說明清除資料時保留的兩表與雙向互動的外鍵行為，原清除清單已涵蓋其餘資料 |
| `src/app/(site)/api/admin/comments/route.ts` | DEV 授權、同源驗證、單則動作、停權及備註檢查 |
| `src/app/(site)/api/me/route.ts` | 沿用登入資料提供安全的本人名稱預覽，無可用名稱時傳 null |
| `src/components/ui/UserStatus.tsx` | 無名稱仍顯示「已登入」 |
| `src/components/comments/CommentCounts.tsx` | 同頁登記、去重、延遲合併、分批及單題更新 |
| `src/components/notes/NotesProvider.tsx` | 共用 provider，分頁標籤顯示非零則數，傳入原題來源 |
| `src/components/comments/QuestionComments.tsx` | 顯示名稱、匿名偏好、規範、驗證、檢舉、改匿名和停權畫面 |
| `src/components/report/ReportButton.tsx` | 文字入口重用該題既有回報面板 |
| `src/components/comments/CommentReview.tsx` | 三分頁、篩選、隱藏原因、管理操作及容量提醒 |
| `src/app/(site)/privacy/page.tsx` | 說明公開範圍、匿名選擇、檢舉與刪除例外 |
| `scripts/test-comments-d1.mjs` | 擴充為 14 組，包含舊資料、跨帳號、隱私和限流邊界 |
| `scripts/supabase-usage-audit.mjs` | 顯示批次請求的 3,000 人估算 |
| `docs/網站/收藏/題目留言.md` | 更新支援頁、規範、管理、資料與容量 |
| `docs/網站/基本運作/未登入能做什麼.md` | 訪客則數與回報入口 |
| `docs/網站/基本運作/刪除我的資料.md` | 雙向清除與保留停權 |
| `docs/網站/基本運作/架構.md` | 區分主站 D1 與考場站 |
| `docs/網站/基本運作/登入.md` | 說明無名稱帳號 |
| `docs/網站/基本運作/額度與容量.md` | 補留言用量與警示門檻 |
| `docs/網站/管理/DEV模式.md` | 修正側欄待處理數定義 |
| `docs/網站/管理/問題回報處理.md` | 記錄題目留言共用入口 |
| `docs/網站/同步/跟帳號走的資料.md` | 敘明留言與通知的跨裝置行為 |
| `docs/網站/同步/只存這台裝置的資料.md` | 記錄分帳號匿名偏好 |
| `docs/網站/UI/元件.md` | 更新題卡 Tabs 非零則數規則 |
| `docs/網站/導覽/側欄與底部頁籤.md` | 說明側欄僅計已隱藏 |
| `docs/網站/導覽/我的.md` | 隱藏或刪除後不顯示回覆通知 |
| `docs/網站/收藏/個人筆記.md` | 註明更新則數不重掛題卡 |
| `docs/specs/reports/report-comments-u3c.md` | 本報告。下表逐一連結同目錄 28 張截圖 |

既有 `canModerate()`、管理頁、側欄和 `getReviewCounts()` 沿用 U3b 的 DEV 權限和更新時機。已隱藏則數集中由 `reviewCount()` 計算

## 二、驗收結果

瀏覽器使用獨立 Chrome profile，只有一台 `pnpm dev -p 3200 -H 127.0.0.1`。用暫時的本機 Supabase 測試替身提供管理員、一般帳號、無名稱帳號與訪客，連線設定指向本機。實際執行 Next 頁面、Server Actions、管理 API 和本機 D1，沒有走正式 OAuth。畫面中的名稱與資料全為測試值。測試替身與開關變更均未提交

截圖指令為 `node scripts/shot.mjs --base http://127.0.0.1:3200 --width 1440 --out docs/specs/reports --shots <本機情境 JSON>`。首輪 Chrome 啟動逾時，DEV 與待處理兩張用同腳本延長等待並開啟啟動紀錄的暫存副本重跑。網路圖以頁面載入前記錄 Chrome fetch 的請求、題號陣列、時間和回應狀態，將結果疊在原頁截圖，並與 Next 的 action 紀錄核對，未修改產品畫面或回應

| 項目 | 結果與證據 |
| --- | --- |
| 1 類型 | 通過。補充預設，選口訣後切疑問會隱藏，切回未選。三個子分類和疑問都檢查，管理頁篩補充及口訣剩 1 則。[預覽](u3c-preview.png) · [篩選](u3c-filtered.png) · [疑問](u3c-validation.png) |
| 2 回報 | 通過。登入者面板回報對象為 105-1-基醫-1。訪客沿用登入及外部表單提示，未實際送出回報。[登入](u3c-member-report.png) · [訪客](u3c-guest-report.png) |
| 3 即時公開 | 通過。送出顯示已發布，另一帳號重新讀到同一則。全庫 grep 舊詞只在文件命中，前後台 src 零筆。[送出](u3c-member.png) · [他人讀取](u3c-other.png) |
| 4 名稱與代號 | 通過。預設勾選、重新載入記住偏好，沒有名稱時停用。注入假名稱無效，改名不追溯，50 個字元截斷，別人不能改匿名。測試同題 A／B、刪後重發、換題重編與 AA／AB。公開資料不含 user_id、信箱標記或匿名者姓名，實名不附代號。跨分頁更改偏好不改寫既有草稿的選擇。[無名稱](u3c-no-name.png) · [改匿名](u3c-anonymous.png) · [草稿](u3c-draft.png) |
| 5 送出前檢查 | 通過。310 個 emoji 截至 300，伺服器拒絕空白及 301。網址、變形、信箱、手機、市話與純道謝均攔截。0.9% NaCl、Na+/K+、e.g.、i.e.、vs.、mmHg. 與有內容道謝通過。同題 59,999 ms 擋、60,000 ms 放行，跨台灣午夜仍累計 20，刪除後第 21 則被擋，滿一小時可再送。停權前後皆測。[深色提示](u3c-validation.png) · [停權](u3c-disabled.png) |
| 6 敏感詞 | 通過。全形、空白、標點拆字與名稱命中先隱藏，作者見待站長確認，訪客讀不到，管理員見原因。含解剖、精神科等 17 句正常內容均公開。[作者](u3c-hidden-member.png) · [管理員](u3c-hidden.png) |
| 7 檢舉 | 通過。自檢、重複與超額失敗。兩次仍公開，第三位觸發隱藏。恢復後舊帳號不能重報，兩位新帳號仍公開，第三位再隱藏。兩次均彙整不正確 1、其他 2。[未達門檻](u3c-approved.png) · [恢復公開](u3c-restored.png) |
| 8 後台 | 通過。待處理 2 與側欄相符。實點停權連同全刪、恢復權限、恢復公開、刪除及篩選。未勾全刪保留舊文，停權仍能按讚、檢舉。相同帳號前八碼不會誤刪。名稱依第零節，只列自願公開的該則名稱。[待處理](u3c-hidden.png) · [已公開](u3c-approved.png) · [停權確認](u3c-ban-dialog.png) · [已停用](u3c-banned.png) · [恢復權限](u3c-restore-rights.png) · [刪除](u3c-admin-delete.png) |
| 9 D1 | 通過。本機 Wrangler 遷移與 Node SQLite 重跑結果如下。另由 clearMyNotes 測雙向刪除、第三人互動隔離、保留停權與代號不重用 |
| 10 規範與提醒 | 通過。兩種身分皆可展開四條規範，各類留言都有「同學補充，未經查核」。[訪客](u3c-guest.png) · [登入](u3c-draft.png) |
| 11 品質與截圖 | 通過，既有警告見第三、七節。14 組測試全過。檢查 PNG 檔頭，28 張寬度皆為 1440。[DEV](u3c-dev.png) · [一般](u3c-member.png) · [訪客](u3c-guest.png) · 後台三頁見第 8 項 |
| 12 開放預演 | 通過。僅本機暫設 true。一般帳號送出，另一帳號按有幫助及檢舉，訪客只能讀。兩者管理 API 均 403，側欄無管理入口及數字，無 DEV 題卡工具，未讀管理數字。已復原 false。[公開閱讀](u3c-guest.png) · [互動](u3c-other.png) |
| 13 則數 | 通過。105-1_BM_001 至 020 共一次批次 POST，零則不顯示。送出由 1 到 2、刪除回 1，只重讀單題。隱藏不增加，檢舉門檻往返由測試核對。關閉時一般帳號留言批次 0 次。[20 題網路紀錄](u3c-network.png) · [關閉](u3c-closed.png) · [刪後](u3c-deleted.png) |
| 14 文件 | 通過。題目留言、四個連帶頁、隱私頁及其餘受影響說明已更新。範圍與文件檢查見第一、七節 |

### 共用筆記分頁回歸

- [直接點筆記](u3c-notes.png)能讀出預先放入本機 D1 的測試筆記
- [詳解點問 AI](u3c-ai.png)自動切到筆記且開啟提問區，使用假金鑰，沒有送出提問
- [收藏本題目筆記](u3c-book.png)的原文入口現稱「看題目」。實際點擊前往 `/exams/105-1/BM?returnTo=%2Ffavorites%3Ftab%3Dnotes#q-105-1_BM_001`，[自動揭曉並選中筆記](u3c-book-return.png)

### 本機 D1 實測

在此工作樹全新的本機資料庫中，串接 0001 至 0006 與四列假資料，依序執行下列指令。Wrangler 顯示 Resource location 為 local

```sh
pnpm exec wrangler d1 execute NOTES_DB --local --file /private/tmp/u3c-old.sql
pnpm exec wrangler d1 execute NOTES_DB --local --file database/d1-notes/migrations/0007_comments_v3.sql
pnpm exec wrangler d1 execute NOTES_DB --local --command "PRAGMA foreign_key_check"
```

- 0007 執行 33 句成功。原 pending、rejected、approved erratum、approved supplement 分別轉 deleted、deleted、approved question、approved supplement。前兩列內文清空，四列代號為 1、2、2、1，名稱全空。舊 email_mask 欄數 0，外鍵錯誤 0
- 保留按讚 2、檢舉 2、已用額度 2。對假帳號執行與清除功能相同的留言刪除 SQL 後，留言、雙向按讚及檢舉、本人額度均 0，停權 1。可重跑的遷移案例在 `scripts/test-comments-d1.mjs`
- D1 欄位依第二節。額外用 `comment_numbers(target_id,last_no)` 保留每題最大代號。停權表加隨機 `ban_id`，恢復時用該筆識別碼，避免傳出完整帳號或用前八碼定位。刪除操作不以帳號前綴做比對

## 三、檢查指令

| 指令 | 結果 |
| --- | --- |
| `node scripts/test-comments-d1.mjs` | 14 passed，0 failed，含舊資料、按讚排序、置頂、回覆已讀與改回覆 |
| `pnpm lint` | exit 0，0 errors，既有 5 warnings，分別在 scripts/e3-zero-check.mjs 四處及 scripts/table-merge.mjs 一處 |
| `npx tsc --noEmit` | 開發伺服器產生 Next 路由型別後重跑，exit 0。新工作樹第一次尚無 PageProps 和 LayoutProps |
| `node scripts/check-ui.mjs` | 無新增違規，兩組深色宣告一致 |
| `node scripts/supabase-usage-audit.mjs --strict` | 通過。與 main 同為 65 處，內容表 0、個人資料 43、管理 22 |
| `git grep -E '勘誤\|審核中\|未通過審核\|審核通過後公開' -- src` | 0 筆。整庫僅文件命中 |
| `git diff --check main` | 無空白問題 |

## 四、3,000 人用量

- 每天每人 30 頁，每頁最多 100 題時，則數約 90,000 次請求／日、270 萬次／30 日。這是則數單項估算，佔規格所列 Workers 每月 1,000 萬次的 27%。超過 100 題分批。D1 以題型、題號、狀態索引聚合，讀列量隨公開留言數變動
- 每次切入另一次查詢，含本人限制、代號、票數和互動狀態。實際讀到未讀回覆才寫已讀。若每人每天再展開 3 題，另約 9,000 次清單讀取／日
- 若每天 1% 各發一則，約 30 次寫入批次及 30 次單題重讀。每次寫一列留言，首次分配新代號時另更新每題最大號。按讚與取消各異動一列，檢舉同交易更新額度，達門檻另更新一列留言。清除與停權全刪依實際列數
- 每人 100 則約 30 萬則、300 MB，另計索引與互動。管理頁首次載入查一次總列數，含軟刪除，超過 200,000 才提醒，不擋寫入。只核對門檻程式及查詢行為，未建立 20 萬筆做壓測
- Supabase 資料表查詢新增 0。沿用既有登入驗證與 DEV 管理側欄的回報數查詢

## 五、規格解讀及差異

- 第零節優先於 H 和驗收 8 的「沒有姓名」。後台只顯示前八碼與該則本人自選公開的名稱，匿名留言不取帳號姓名。公開留言回應與 DOM 未見測試信箱標記、遮罩或 user_id 欄位。原站私人登入介面仍需要本人 userId 核對身分
- 檢查過名稱完整值才截到 50 字。無名稱或名稱含聯絡方式時不提供該名稱。站長回覆與停權備註也檢查聯絡方式與網址，備註限一行 200 字
- 無新增敏感詞。針對起始清單的「三小」「低能」「廢物」，略過完整的「三小時」「低能量」「代謝廢物」，避免正常內容被誤藏。同句其他命中仍會先隱藏
- 則數依規格保留同頁快取，外部檢舉或管理操作後，重新切入該題或換頁才同步。沒有輪詢

## 六、請 A 決定

- 是否接受上述三個護理用語例外，以及站長回覆和備註的連結限制
- 審核後決定正式套用 0007 及公開日期。資料庫需先完成遷移，舊版 schema 與新查詢不相容。這批不切正式開關

## 七、文件同步

`node scripts/docs-sync-check.mjs` 與 main 皆列出以下三個既有問題，未改動知識庫

```text
docs/知識庫/c3-30-gemini.md：缺少對應程式
docs/知識庫/c3-community-gemini.md：缺少對應程式
docs/知識庫/c3-gemini-技能.md：缺少對應程式
文件對應：共 85 頁，3 項需修正
```

更新第一節列出的 14 份說明頁。題目留言與四個指定連帶頁均標為已更新。文件工具另標示待檢查的元件橫向比較、設計規範、動態效果、深色模式、題數口徑、收藏本、登入提示、後台改題及離開與存檔，已核對，這些頁面的既有操作和規則不變
