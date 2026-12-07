# 8a 回報：升級核心套件與清理正式依賴弱點（R1 A-1）

- **分支**：`r1-fix-8a`（自 `main` `01ee705` 開出）
- **對應問題**：`docs/specs/reports/report-R1-2026-12-07.md` A-1
- **日期**：2026-12-07

## 1. 改了哪些檔

- `package.json`：將 `next` 與 `eslint-config-next` 自 `16.3.5` 升至 `16.4.6`，並將 `@opennextjs/cloudflare` 自 `^1.20.6` 升至 `^1.20.20`、`wrangler` 自 `^4.131.2` 升至 `^4.171.0` 以符合新版本 Next.js 的 OpenNext peerDependencies（`next >=16.4.5`、`wrangler ^4.148.0`）。
- `pnpm-workspace.yaml`：新增 `overrides` 鎖定 `sharp: '>=0.35.5'` 與 `source-map-js: '>=1.2.2'`（pnpm v12 已不讀取 `package.json` 的 `pnpm.overrides`，須寫於此檔）。
- `pnpm-lock.yaml`：由 `pnpm install` 更新鎖檔（`next@16.4.6`、`eslint-config-next@16.4.6`、`@opennextjs/cloudflare@1.20.20`、`wrangler@4.171.0`、`sharp@0.35.6`（prod）／`0.35.5`（dev）、`source-map-js@1.3.0`）。
- `AGENTS.md`：`next@16.4.6` 啟動 `next dev` 時自動將 Next.js 內建區塊標題由 `#` 改為 `##`（僅 1 行差異，一併納入避免工作樹反覆變髒）。
- `docs/specs/reports/report-8a.md`：本回報文件。

## 2. 驗收逐項結果

### 2.1 OpenNext 相容性與套件版本
- 升級前：`@opennextjs/cloudflare@1.20.6`（`peerDependencies.next: ">=15.5.24 <16 || >=16.3.3"`，`wrangler: "^4.125.0"`，發布於 2026-09-02，早於 Next.js 16.4）。
- 升級後：`@opennextjs/cloudflare@1.20.20`（發布於 2026-12-04，`peerDependencies.next: ">=15.5.29 <16 || >=16.4.5"`，`wrangler: "^4.148.0"`）搭配 `next@16.4.6`（16.4 系列最新修補版）、`eslint-config-next@16.4.6` 與 `wrangler@4.171.0`。
- `pnpm why sharp`：正式路徑 `next@16.4.6 -> sharp@0.35.6`，開發路徑 `wrangler@4.171.0 -> miniflare@5.20261201.0-beta -> sharp@0.35.5`（皆 `>=0.35.5`）。
- `pnpm why source-map-js`：`source-map-js@1.3.0`（統一解析為單一版本，`>=1.2.2`）。

### 2.2 `pnpm audit --prod` 前後比較
| 項目 | 升級前（`next@16.3.5`） | 升級後（`next@16.4.6` + overrides） |
|---|---:|---:|
| Critical | 3 | **0** |
| High | 4 | **0** |
| Moderate | 11 | **0** |
| Low | 1 | **0** |
| **總計** | **19** | **0（`No known vulnerabilities found`）** |

（附記：未加 `--prod` 的 devDependencies 仍有 `@opennextjs/aws`／`eslint` 等開發建置鏈提示 10 項，不影響線上執行期；依規格以 `pnpm audit --prod` 為驗收標準。）

### 2.3 單元與整合測試（Node `v22.19.0`）
- `node --experimental-strip-types scripts/test-answer-outbox.ts`：PASS（15/15）
- `node --experimental-strip-types scripts/test-archived-plan.ts`：PASS（3/3）
- `node --experimental-strip-types scripts/test-chapter-trends.ts`：PASS（3/3）
- `node --experimental-strip-types scripts/test-login-hints.ts`：PASS
- `node --experimental-strip-types scripts/test-quiz-utils.ts`：PASS（15/15）
- `node --experimental-strip-types scripts/test-spaced-review.ts`：PASS
- `node --experimental-strip-types scripts/test-table-canonical.ts`：PASS（5/5）
- `node --experimental-strip-types scripts/test-weak-chapters.ts`：PASS（4/4）
- `node --test scripts/lib/*.test.mjs`：PASS（28/28，fail 0）

### 2.4 本機 `pnpm dev -p 3200` 走訪驗證（獨立 headless Chrome profile）
所有路由全程 `consoleErrors: 0`、`exceptions: 0`、`badResponses(>=400): 0`，dev server log 無任何錯誤或 500：
- 首頁 `/`：正常載入（標題「多保命 護理國考題庫｜多保命護理測驗」）。
- 知識頁 `/learn/heart-failure`：正常載入全文與知識點（20,606 字）。
- 章節頁 `/chapters/411` 與受保護路由 `/chapters/411/quiz`：閱讀頁正常顯示；未登入進入 `/chapters/411/quiz` 正確 307 導回 `/?next=%2Fchapters%2F411%2Fquiz`。
- 章節做題（`/dev/quiz?chapter=411`，與正式做題共用 `ChapterQuizRunner`，`isLoggedIn={false}` 不寫入正式 Supabase）：
  - 立即對答案：點選選項後立即顯示「你的答案」「正解」與完整詳解。
  - 交卷：點「瀏覽作答情形」→「交卷」→ 確認視窗「交卷」→ 正確進入作答回顧與「重測一次／回到本章」畫面。
- 搜尋 `/search`：輸入「心衰竭」正常更新網址 `?q=%E5%BF%83%E8%A1%B0%E7%AB%AD` 並顯示知識庫與題目結果（90 篇／114 筆等）。
- 考試目標 `/plan`：正常載入未登入目標頁。
- 收藏本 `/favorites` 與 `/dev/favorites`：未登入 `/favorites` 正確導向 `/?next=%2Ffavorites`；`/dev/favorites` 題目、知識頁（`?tab=knowledge`）、表格（`?tab=tables`）三個分頁皆正常渲染。

（未執行 `build`／`deploy`，依規則交由 Opus 審核時跑 `pnpm cf:preview`。）

## 3. 靜態檢查

- `pnpm lint`：0 errors、1 warning（既有 `scripts/table-merge.mjs:34` `normalizeCell` unused）。
- `npx next typegen && npx tsc --noEmit`：0 errors。
- `node scripts/check-ui.mjs`：通過（全項目未超基準；深色模式兩組宣告一致）。
- `node scripts/supabase-usage-audit.mjs --strict`：通過（總計 59 處、0 新增、內容表 0 處）。

## 4. 3,000 人時的讀寫量

本包僅升級套件與更新鎖檔，未改動任何資料庫查詢、Server Action 或資料流；對 3,000 名使用者的 Supabase 讀寫量影響為 **0 新增**。

## 5. 跟規格不同的地方與原因

1. **`overrides` 寫在 `pnpm-workspace.yaml` 而非 `package.json` 的 `pnpm.overrides`**：專案使用 `pnpm@12.4.2`，實測若寫在 `package.json`，pnpm 會輸出 `[WARN] The "pnpm" field in package.json is no longer read by pnpm. The following keys were ignored: "pnpm.overrides"` 並忽略覆寫，導致 `source-map-js` 留在 `1.2.1`；改寫入既有的 `pnpm-workspace.yaml` 後覆寫生效且 `pnpm audit --prod` 歸零。
2. **`next` 選 `16.4.6` 而非 `16.5.0`**：規格指定「`>=16.4.5` 的最新修補版」，`16.4.6` 為 `16.4` 系列最新修補版且已完整清掉所有 prod 弱點（`16.5.0` 為 2026-12-02 剛釋出的新次版本，引入新套件 `@next/safe-image-optimization`，發布前風險較高）。
3. **未用正式帳號做題寫入**：章節做題流程以 `/dev/quiz?chapter=411`（同 `ChapterQuizRunner`，`isLoggedIn={false}`）驗證立即對答案與交卷，避免對正式 Supabase 寫入測試作答紀錄。

## 6. 需要 Opus 或使用者決定的事

1. **OpenNext 建置與預覽驗證**：本包依規則未跑 `build`／`deploy`，請 Opus 審核時執行 `pnpm cf:preview`（以及必要時 `pnpm cf:preview:exam`）確認 `next@16.4.6` + `@opennextjs/cloudflare@1.20.20` + `wrangler@4.171.0` 在 Cloudflare Workers 建置與預覽無異狀。
2. **`next@16.5.x` 升級時機**：目前 `16.4.6` 已將 `pnpm audit --prod` 清至 0，建議發布穩定後再另行評估升至 `16.5.x`。
