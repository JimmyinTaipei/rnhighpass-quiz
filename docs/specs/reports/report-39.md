# 39 疾病索引回報

2026-12-12，`codex-39`，基準 `b8ba1c55`，待審

## 功能提交

| 項目 | Commit | 結果 |
| --- | --- | --- |
| 39-1 | `533a25e6` | 依完整索引計算「常見疾病」，入口轉到思覺失調症 |
| 39-2 | `63671f5e` | 桌機與手機可展開全部 1,155 個疾病，依題數分五段，清空搜尋後回到原清單 |
| 39-3 | `ae632a45` | 分組控制移到題號方格上方，手機方格預設收起，各組底部可往前、往後，末組可回第一組 |
| 39-4 | `72e18be5` | 每頁可選 10、20、50 題，疾病頁與歷年單卷共用瀏覽器偏好，換題數保留題卡作答 |
| 39-5 | `e8163aea` | 兩種清單的題卡出處前顯示序號，只有一組時也顯示 |

## 修改檔案

- `src/lib/content/disease-tags.ts` 以純函式依題數、繁體中文名稱排名
- `src/lib/content/static-source.ts` 從 `by_tag` 取全量題數
- `src/lib/content/types.ts` 更新內容來源介面的方法名稱
- `src/lib/data.ts` 對外提供 `getTopDiseaseTags`
- `src/app/(site)/diseases/layout.tsx` 取題數前 30 個供常見疾病側欄使用
- `src/app/(site)/diseases/page.tsx` 轉到題數最多的疾病
- `src/app/(site)/diseases/[tag]/page.tsx` 同步清單分組的程式註解
- `src/components/reading/DiseaseSidebar.tsx` 加上目前疾病、完整清單、題數分段及各自的展開狀態
- `src/lib/disease-tag-index.ts` 同步延遲載入與共用快取的註解
- `src/components/quiz/PagedQuestionList.tsx` 加入分組控制、頁大小偏好、題卡掛載保留及序號 context
- `src/lib/paged-questions.ts` 定義題數偏好和純函式分組換算
- `src/lib/chain-store.ts` 跨頁承上題連結用題號錨點定位
- `src/app/(site)/exams/[paper]/[group]/page.tsx` 同步單卷分組的程式註解
- `src/components/quiz/QuestionCard.tsx` 加上選填 `listNumber`，報讀時連同出處一起念
- `src/app/(site)/guide/page.tsx` 更新學生版裝置資料清單
- `scripts/lib/disease-tags.test.mjs` 測試題數、同數排序與筆數上限
- `scripts/lib/paged-questions.test.mjs` 測試題目落組及換題數的組別換算
- `scripts/verify-static-content.mjs` 改驗證全量疾病排序，移除對樣本欄位的讀取
- `docs/網站/UI/設計規範.md` 更新第十五節第 1 點
- `docs/網站/閱讀/疾病索引.md` 更新索引來源、全部疾病與分組操作
- `docs/網站/閱讀/歷年考題瀏覽.md` 更新共用分組控制與題卡序號
- `docs/網站/同步/只存這台裝置的資料.md` 記錄 `rnh:pagedPageSize` 與支援頁面
- `docs/specs/checklist-2026-12-10.md` 標記第 39 節各項待審
- `docs/specs/reports/report-39.md` 記錄提交與驗收

## 驗收

| 指令 | 結果 |
| --- | --- |
| `pnpm exec tsc --noEmit` | 通過 |
| `pnpm lint` | 0 errors，1 個既有 warning（`scripts/table-merge.mjs:34` 的 `normalizeCell`） |
| `pnpm check:ui` | 通過，護欄計數無增加，兩組深色宣告一致 |
| `node scripts/docs-sync-check.mjs` | 文件對應 67 頁，0 項需修正。已同步設計規範、疾病索引、歷年考題瀏覽、裝置資料及學生版使用說明 |
| `node --test scripts/lib/disease-tags.test.mjs scripts/lib/paged-questions.test.mjs` | 4 組全通過 |
| `node scripts/verify-static-content.mjs --data-only --quick` | 112/112 組通過，其中 `getTopDiseaseTags` 3/3 |
| `node scripts/supabase-usage-audit.mjs --strict` | 通過，新增查詢 0 處 |

以 `node scripts/shot.mjs --base http://localhost:3500` 拍攝，桌機用 `--width 1440`，手機用 `--mobile`。檔案在 `docs/specs/reports/shots-39/`

| 畫面 | 桌機 1440 | 手機 390 |
| --- | --- | --- |
| 1. 糖尿病首屏 | [首屏](shots-39/01-diabetes-1440.png) | [首屏](shots-39/01-diabetes-390.png) |
| 2. 題號方格 | [預設展開](shots-39/01-diabetes-1440.png) | [點開後](shots-39/02-grid-390.png) |
| 3. 第二組底部 | [上一組、下一組](shots-39/03-group-two-bottom-1440.png) | [上一組、下一組](shots-39/03-group-two-bottom-390.png) |
| 4. 每頁 50 題 | [50 題](shots-39/04-page-size-50-1440.png) | [50 題](shots-39/04-page-size-50-390.png) |
| 5. 常見與全部疾病 | [常見前三名](shots-39/05a-common-1440.png) · [全部](shots-39/05b-all-1440.png) · [分段](shots-39/05c-sections-1440.png) | [常見前三名](shots-39/05a-common-390.png) · [全部](shots-39/05b-all-390.png) · [分段](shots-39/05c-sections-390.png) |
| 6. 題卡序號 | [糖尿病](shots-39/06a-disease-number-1440.png) · [115-2 內外科](shots-39/06b-paper-number-1440.png) | [糖尿病](shots-39/06a-disease-number-390.png) · [115-2 內外科](shots-39/06b-paper-number-390.png) |

### 瀏覽器走查

- `/diseases` 開啟思覺失調症。思覺失調症 167 題、糖尿病 120 題、癌症 109 題都與各疾病頁的「標籤 N 題」一致
- 糖尿病第 3 組以每頁 20 題作答第 41、42 題，分別答對、答錯。改成每頁 10 題後落在第 5 組，兩張題卡保留原選項，方格仍分別是綠色與紅色
- 接著切到第 6 組、從側欄開思覺失調症，再用瀏覽器返回，糖尿病回到第 6 組且每頁仍為 10 題
- 手機以 `?g=2#q-108-1_BM_063` 進糖尿病頁，依錨點切到第 4 組並捲到第 39 題
- 從常見清單外的鼻炎頁確認「目前」列。不分頁時保留題卡序號；展開全部後，輸入「糖尿病」會顯示搜尋結果，清除後恢復全部，再收起回常見
- Safari 的操作介面逾時，走查改用 `shot.mjs` 在獨立 Chrome 逐步觸發頁面控制、以選項與方格狀態及瀏覽器歷史驗證，使用本機訪客環境

## 資料盤點

- `tags.json.sample` 原先另被 `scripts/verify-static-content.mjs` 讀取。該驗證改用 `by_tag` 後，程式與驗證腳本已無讀取端，欄位仍在靜態檔、匯出程式及其型別中
- 序號與卷內題號不一致的清單：沒有。依單卷頁同樣的排序核對 135 卷共 9,210 題，逐筆比對清單序號、`question_no` 和 `source_text` 末尾題號
- 3,000 位使用者時，這包新增 Supabase 讀取 0 次、寫入 0 次。每個瀏覽工作階段首次開全部或搜尋時，可共用一次 24,578 bytes 的公開靜態檔下載。若 3,000 位都首次讀取，約 74 MB 靜態檔流量。每頁題數由瀏覽器於掛載時讀取，改選時寫入本機

## 做法與規格差異

- 曾經顯示的題卡按題號保留在同一個容器。換題數時按新範圍控制顯示，避免題卡因換到不同組別容器而重新掛載
- 跨頁承上題連結只帶 `#q-` 錨點，組別由目的頁用目前題數計算
- 常見疾病額外顯示的「目前」列在完整索引下載後補上題數。首次瀏覽一般疾病時可維持延遲載入
- 手機每組底部保留回到頂端浮鈕所需的空間，換組按鈕可直接點按
- 套件 registry 在一般沙盒內無法解析。使用主 worktree 依同一鎖檔安裝的套件建立獨立副本，使用 `pnpm_config_verify_deps_before_run=ignore` 執行本機驗證

## 交接

待 Opus 審查。Port 3500 的 dev server 已關閉
