# 文件第三輪補強回報

- 程式核對基準為 `9ddd4ced`，工作分支為 `docs-detail-2`
- 66 頁均達「詳細說明」非空白行數下限，其中 58 頁至少 60 行、8 頁至少 35 行；每頁情況表至少 6 列
- 變更範圍是各頁「詳細說明」。精簡版、頁首對應欄、索引及知識庫總覽統計維持原樣；範本的詳細說明也補上取消操作與比較表驗證數字
- 13 個文件區各一個 commit，這份回報另有一個 commit

## 新發現的問題

以下重現方式由程式推導，尚未用瀏覽器、正式站或資料庫實測

| 頁面 | 程式位置 | 觸發條件與現況 |
| --- | --- | --- |
| [後台改題](../../網站/管理/後台改題.md) | `src/components/admin/QuestionEditForm.tsx`、`src/components/admin/TableEditForm.tsx` | 在編輯題目輸入文字，按「取消」後再開同題。同一元件只切換 open，未送出的 values 仍在。比較表的「取消」會重設欄位，兩個編輯器的取消行為不同 |
| [後台改題](../../網站/管理/後台改題.md) | `src/lib/table-fields.ts` | 表格整體上限的常數及註解以位元組命名，實際判斷是 `JSON.stringify(value).length`。中文表格的 UTF-8 位元組數可高於實際檢查的 200,000 個字串單位 |
| [離開與存檔](../../網站/作答/離開與存檔.md) | `src/components/quiz/ChapterQuizRunner.tsx` | 已登入用立即顯示，離線選一題後按「離開」。確認視窗依 autoSaveMode 顯示「作答已自動儲存」，沒有看該筆在 saving、queued 或 failed，提示可能比實際保存狀態早 |
| [登入](../../網站/基本運作/登入.md) | `src/components/ui/LogoutButton.tsx` | 模擬 Auth `signOut()` 回傳含 error 的結果後按「登出」。呼叫端沒有檢查回傳錯誤，finally 仍清共用活動、在選定時清裝置作答、廣播登出及重抓 viewer。需實測失敗後原工作階段與各分頁狀態 |
| [問題回報處理](../../網站/管理/問題回報處理.md) | `src/components/admin/ReportAdminRow.tsx`、`src/lib/actions.ts` 的 `updateReportStatus`、`database/migrations/0024_withdraw_report.sql` | 管理者先開待處理列，回報者再撤回，管理者在未重整的頁面按「儲存」。管理端只按回報 ID 更新，未以原狀態作條件，可能把「已撤回」寫回其他狀態 |
| [知識面板](../../網站/閱讀/知識面板.md) | `src/components/learn/KnowledgePanel.tsx` | 開面板時以 768px 媒體查詢初始化寬版旗標。面板掛載期間調整視窗越過寬度分界或旋轉平板，旗標沒有相應的監聽更新 |
| [與題目對照](../../知識庫/與題目對照.md) | `database/scripts/resolve_knowledge_questions.py`、`scripts/knowledge-status.mjs` | 若一個題槽的自動與手動候選全部被 excluded 排掉，resolver 的無題提醒仍用扣除前的聯集數判斷，知識庫統計則用扣除後的有效題槽 |
| [來源與授權](../../知識庫/來源與授權.md) | `scripts/source-scan.py` | 掃描列欄名「引用行數」，實際是在整篇用正規式算 uptodate 字樣出現次數。同一行含兩次會計 2 |

## 待確認

- 需以實機確認 iPhone／iPad 的主畫面捷徑資料保存、縮放與浮層手勢，以及 Android 各版本的瀏覽器選單
- 需由維護端核對正式站版本、已套用的 Supabase migration、備份最近成功日期與 R2 生命週期
- 跨分頁／跨帳號的登出失敗、撤回與管理更新交錯，以及離線作答提示，留待互動驗收
- 站外付款是否開放及平台實際用量，repo 只提供程式設定、估算和既有紀錄

## 檢查

| 檢查 | 結果 |
| --- | --- |
| `node scripts/docs-sync-check.mjs --base main` | 首行「文件對應：共 66 頁，0 項需修正」 |
| `node scripts/knowledge-status.mjs --check` | 「docs/知識庫/總覽.md：製作狀況已是最新」 |
| 第一輪 Python 相對連結檢查，加入本回報 | 指向已搬文件及交件範圍的失效相對連結均為 0 |
| 文件範圍與結構檢查 | 對比 main 驗證 66 頁的詳細說明行數、情況表列數、頁首與精簡版、既有標題、索引頁及句尾 |
| `git diff --check main` | 通過 |

## 規格的行數量測

```sh
for f in $(find docs/網站 docs/知識庫 -name "*.md" ! -name README.md ! -name 總覽.md); do echo "$(sed -n '/## 詳細說明/,$p' "$f" | grep -cv '^\s*$') $f"; done | sort -n
```

```text
35 docs/知識庫/新指引追蹤.md
35 docs/網站/UI/動態效果.md
35 docs/網站/基本運作/刪除我的資料.md
35 docs/網站/基本運作/加入主畫面.md
35 docs/網站/導覽/目錄.md
35 docs/網站/管理/DEV模式.md
35 docs/網站/管理/贊助頁.md
37 docs/網站/UI/深色模式.md
60 docs/知識庫/來源與授權.md
60 docs/知識庫/分類與頁型.md
60 docs/知識庫/圖片.md
60 docs/知識庫/寫作規範.md
60 docs/知識庫/與題目對照.md
60 docs/知識庫/表格.md
60 docs/網站/UI/元件.md
60 docs/網站/作答/不會看答案.md
60 docs/網站/作答/不確定.md
60 docs/網站/作答/作答秒數.md
60 docs/網站/作答/刷題設定.md
60 docs/網站/作答/國考模擬.md
60 docs/網站/作答/立即對答與交卷後對答.md
60 docs/網站/作答/錯在哪.md
60 docs/網站/作答/離開與存檔.md
60 docs/網站/同步/跟帳號走的資料.md
60 docs/網站/同步/跨裝置數字更新.md
60 docs/網站/基本運作/備份.md
60 docs/網站/基本運作/未登入能做什麼.md
60 docs/網站/基本運作/架構.md
60 docs/網站/基本運作/登入.md
60 docs/網站/基本運作/部署與回復.md
60 docs/網站/導覽/側欄與底部頁籤.md
60 docs/網站/導覽/返回規則.md
60 docs/網站/提示/操作提示與小卡.md
60 docs/網站/提示/操作結果通知.md
60 docs/網站/提示/更新紀錄與通知.md
60 docs/網站/提示/登入提示.md
60 docs/網站/收藏/收藏本.md
60 docs/網站/收藏/收藏知識頁.md
60 docs/網站/收藏/收藏表格.md
60 docs/網站/收藏/收藏題目.md
60 docs/網站/目標/國考目標.md
60 docs/網站/目標/學校考試.md
60 docs/網站/管理/使用統計.md
60 docs/網站/管理/問題回報處理.md
60 docs/網站/複習/今天做這些.md
60 docs/網站/複習/做題統計.md
60 docs/網站/複習/錯題管理.md
60 docs/網站/複習/間隔複習.md
60 docs/網站/閱讀/匯出PDF.md
60 docs/網站/閱讀/搜尋.md
60 docs/網站/閱讀/歷年考題瀏覽.md
60 docs/網站/閱讀/比較表.md
60 docs/網站/閱讀/疾病索引.md
60 docs/網站/閱讀/知識面板.md
60 docs/網站/閱讀/知識頁.md
60 docs/網站/閱讀/章節頁.md
60 docs/網站/題目/新梯次匯入.md
60 docs/網站/題目/考頻與趨勢.md
60 docs/網站/題目/跨章收錄.md
60 docs/網站/題目/題數口徑.md
60 docs/網站/題目/題目來源.md
60 docs/網站/題目/題目範圍.md
62 docs/網站/同步/只存這台裝置的資料.md
62 docs/網站/基本運作/額度與容量.md
78 docs/網站/管理/後台改題.md
243 docs/網站/UI/設計規範.md
```

本輪限本機程式閱讀、Markdown 編輯及靜態檢查。未操作 Supabase、未跑 build 或 dev server、未部署、未 push、未合併 main。保留 worktree 供 Opus 審查
