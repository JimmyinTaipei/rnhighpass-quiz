# 文件第二輪交件回報

- 核對日期為 2026-12-11，程式基準為 `7714c758`
- 工作分支為 `docs-detail`，worktree 為 `../rnhighpass-quiz-c`
- 新增 65 頁的詳細說明，另更新 16 頁索引與總覽，合計 81 頁。`後台改題.md` 沿用範本原文，結構檢查有涵蓋，頁數與平均行數不計入
- 平均行數含 Markdown 標題、表格與空行，四捨五入到一位小數

## 各區完成頁數

| 區 | 詳細說明頁 | 索引及總覽 | 詳細頁平均行數 | 全區平均行數 |
| --- | ---: | ---: | ---: | ---: |
| 基本運作 | 8 | 1 | 62.4 | 57.0 |
| 題目 | 6 | 1 | 59.5 | 52.7 |
| 作答 | 8 | 1 | 59.1 | 54.1 |
| 複習 | 4 | 1 | 57.8 | 48.2 |
| 收藏 | 4 | 1 | 55.8 | 46.6 |
| 同步 | 3 | 1 | 73.7 | 57.5 |
| 目標 | 2 | 1 | 58.5 | 41.7 |
| 閱讀 | 8 | 1 | 56.8 | 52.0 |
| 導覽 | 3 | 1 | 60.3 | 47.5 |
| 提示 | 4 | 1 | 61.8 | 51.4 |
| UI | 4 | 1 | 128.5 | 104.8 |
| 管理 | 4 | 1 | 57.8 | 48.4 |
| 知識庫 | 7 | 2 | 57.9 | 57.8 |
| 網站根目錄 | 0 | 2 | — | 41.5 |
| 合計 | 65 | 16 | | |

## 發現的問題

重現方式依程式推導。這輪只做靜態核對，畫面、併發與線上環境情形留待驗收

| 說明頁 | 程式位置 | 現況與重現方式 |
| --- | --- | --- |
| [後台改題](../../網站/管理/後台改題.md) | `src/lib/actions.ts` 的 `readPendingContentEdit`、`writePendingContentEdit`、`updateQuestion`；`database/migrations/0019_content_edits.sql` | 範本寫兩位管理者同時修改會合併。唯一索引只保證同一目標最多一筆未套用。若兩人同讀舊版待套用欄位後，各存不同欄位，後存的整份 JSON 可能蓋掉先存者的新欄位。若兩人都讀到尚無待套用列，其中一次新增可能因唯一索引被拒絕 |
| [後台改題](../../網站/管理/後台改題.md) | `src/lib/actions.ts` 的 `logAdminEdit`、`writePendingContentEdit` | 修改紀錄先獨立寫入。若紀錄寫成後，待套用列碰到上述新增衝突或更新已套用的列，仍可能留下一筆此次操作的紀錄，但畫面回儲存失敗 |
| [後台改題](../../網站/管理/後台改題.md)、[DEV模式](../../網站/管理/DEV模式.md) | `src/components/quiz/QuestionCard.tsx`、`src/components/shell/AppSidebar.tsx` | 管理者開 DEV 再看待套用題卡，會看到「已手動編輯 N 個欄位」及同步不覆蓋的舊說法；側欄也仍寫「編輯會直接寫入正式資料庫」。目前正式內容需經來源寫回及重新匯出 |
| [匯出PDF](../../網站/閱讀/匯出PDF.md)、[章節頁](../../網站/閱讀/章節頁.md) | `src/components/reading/ChapterActions.tsx` 的 `ExportChapterPdf`；`src/app/(print)/print/questions/page.tsx` | 把章節縮到只看部分梯次，按「匯出本章 PDF」。測驗網址會帶 `from`、`to`，匯出只帶章號及跨章旗標，列印頁沒有依閱讀梯次篩題；第一輪匯出文件寫會沿用範圍 |
| [歷年考題瀏覽](../../網站/閱讀/歷年考題瀏覽.md) | `src/app/(site)/exams/[paper]/[group]/page.tsx` | 第一輪提到考卷工具列匯出；開任一單卷時，頁首提供「整卷模擬」和「只做還沒做的題」，未接整卷 PDF 按鈕 |
| [考頻與趨勢](../../網站/題目/考頻與趨勢.md) | `database/scripts/export_static_content.py` 的 `build_chapter_trends`、`src/components/reading/ChapterTrendBar.tsx` | 第一輪概稱章節考頻含跨章。開有借列題的章節，考點地圖可包含跨章題，頁首「國考趨勢」則依主章題，兩處題數不同 |
| [側欄與底部頁籤](../../網站/導覽/側欄與底部頁籤.md) | `src/lib/nav-items.ts` 的 `NAV_SECTIONS`、`sectionOf`、`activeItemHref` | 第一輪稱「讀書」，目前頁籤為「學習」。另在 `/quiz/review`，分區判斷先命中「刷題」的 `/quiz`，側欄子項卻以最長前綴選到「我的」底下的「錯題管理」；可比對同一路徑的手機底欄與桌機側欄 |
| [設計規範](../../網站/UI/設計規範.md)、[操作結果通知](../../網站/提示/操作結果通知.md) | `src/app/(site)/layout.tsx`、`src/components/favorites/FavoriteButton.tsx`、`src/components/ui/overlays.tsx` | 舊設計細則說 Provider 還沒掛主站；現在已掛載。收藏元件註解寫復原通知約 5 秒，實際帶動作的通知為 6 秒。登入後取消一筆收藏即可看到「復原」通知 |
| [寫作規範](../../知識庫/寫作規範.md) | `content/knowledge/README.md`、`src/lib/basics-mode.ts`、`src/components/learn/BasicsModeSetting.tsx` | 原稿說明列兩種基礎顯示模式並稱沒有切換按鈕。進設定的「基礎補充段落」可選「收合」「全部展開」「隱藏」三種 |
| [加入主畫面](../../網站/基本運作/加入主畫面.md) | `src/app/(site)/guide/home-screen/page.tsx` | 教學寫主畫面版本不會遇到所述的 7 天資料清除。這段是裝置行為描述，repo 無測試可證實適用的版本及條件 |

## 待確認清單

- 實際上線的主站、考場與備份 Worker 版本、正式站 Supabase 套用的 migration、R2 保留 30 天及排程最近成功狀態，需要維護端資料才能確認
- Supabase 目前用量、Pro 付費月份、正式帳單及站外贊助連結實際開放狀態，需要管理端或帳務資料。容量頁用 repo 內的量測日期與門檻
- 章節 PDF 是否應跟著閱讀梯次、單卷瀏覽是否仍需要整卷匯出、`/quiz/review` 應亮哪個行動頁籤，待產品確認
- iPhone／iPad 從主畫面開啟時的登入及瀏覽器資料保存，以及 Android 不同版本的捷徑選單文字，需實機查看
- 前一輪留下的 AI 金鑰與登出行為：這次已核對登出清理的鍵，不從現有登入流程推斷外部金鑰或第三方帳號設定
- 待審圖片的實際教學內容、標籤位置與待製作候選狀態由人工審查，以[需確認總表](../../review-checklist.md#二圖片待審核)及[知識庫進度](../../knowledge-progress.md)為準

## 驗收檢查

| 檢查 | 結果 |
| --- | --- |
| `node scripts/docs-sync-check.mjs --base main` | 首行「文件對應：共 66 頁，0 項需修正」 |
| `node scripts/knowledge-status.mjs --check` | `docs/知識庫/總覽.md` 的製作狀況已是最新，腳本區塊與 main 完全相同 |
| 第一輪回報的 Python 相對連結檢查 | 保留原路徑檢查規則並把本回報加入範圍。指向已搬文件的失效連結 0；交件文件失效的相對連結 0 |
| 結構與對應程式檢查 | 66 頁各有一個「精簡版」和一個「詳細說明」，且有情況表；`對應程式` 列出的路徑存在 |
| `git diff --check main` | 通過 |
| 提交範圍 | 14 個文件區各一個 commit，交件回報另有一個 commit。原範本與主分支保持原狀 |

執行範圍限本機 Markdown 編輯、程式閱讀與靜態檢查；未操作 Supabase、未跑 build 或 dev server、未部署、未 push、未合併 main。保留 worktree 供 Opus 審查
