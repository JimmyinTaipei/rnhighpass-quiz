# 12b 回報：搜尋頁 CLS 修復與維運觀測（H-1、K-2、K-4）

- **日期**：2026-12-07
- **分支**：`r3-fix-12b`（自 `r3-fix-12a` `ce45af2` 開出）
- **Worktree**：`../rnhighpass-quiz-d`（port 3200）

---

## 1. 改了哪些檔

- `src/components/search/SearchApp.tsx`：將初次下載搜尋包的進度條移入結果區內的 `SearchLoadingPanel`（搭配 `Skeleton` 骨架並於 SSR 首幀即以固定預期包數呈現文案，避免行數跳動），並待 `search.complete` 後再一次性呈現完整結果與命中數字，徹底消除進度條插入／消失與知識庫分區後到插入考古題上方造成的嚴重版面位移（H-1）
- `wrangler.jsonc`：頂層與 `env.exam` 均補上 `"observability": { "enabled": true, "logs": { "enabled": true, "head_sampling_rate": 1 } }`，比照 `workers/backup/wrangler.jsonc`（K-2）
- `docs/agent-workflow.md`：於第五節「部署」補上 4 行緊急回復步驟（`npx wrangler versions list`、`npx wrangler rollback <version-id>`，考場站加 `--env exam`，及回復後 `curl` 抽查）（K-4）
- `docs/specs/reports/12b-search-1440-light.png`（新增）：`/search?q=心衰竭` 桌機 1440 寬載入完成畫面截圖（H-1）

---

## 2. 驗收逐項結果

1. **搜尋頁 `/search?q=%E5%BF%83%E8%A1%B0%E7%AB%AD` CLS 實測（Headless Chrome `PerformanceObserver({ type: "layout-shift", buffered: true })`，清除快取冷啟動）**：
   - **手機 390×844**：CLS = **`0.0077`**（修前 0.502 → 降幅 **98.5%**，遠低於 0.1 門檻；結果區 `<section>` 貢獻 **0**，僅剩科目膠囊數字出現造成的 0.0074 極微水平位移）
   - **桌機 1440×900**：CLS = **`0.0045`**（遠低於 0.1 門檻）
   - **載入結果完整度**：知識庫 `90 篇 · 253 處符合`、考古題 `114 筆`、表格 `89 筆` 完整顯示，切換「考古題」分頁與切回「全部」順暢無跳動，0 Console error、0 未捕捉例外。
   - 截圖：[12b-search-1440-light.png](12b-search-1440-light.png)
2. **`wrangler.jsonc` 語法與欄位檢查**：
   - 確認頂層與 `env.exam` 皆正確解析為 `{ enabled: true, logs: { enabled: true, head_sampling_rate: 1 } }`。
3. **`docs/agent-workflow.md` 緊急回復步驟**：
   - 確認第五節已補上 `npx wrangler versions list`、`npx wrangler rollback <version-id>`、`--env exam` 與回復後 `curl` 抽查流程。
4. **單元測試**：
   - `node --test scripts/lib/auth-redirects.test.mjs` → **21 / 21 通過**。

---

## 3. 靜態檢查

- `pnpm lint`：**0 errors、1 warning**（既有 `scripts/table-merge.mjs:34` unused `normalizeCell`）
- `npx tsc --noEmit`：**0 errors**
- `node scripts/check-ui.mjs`：**通過**（所有項目未增加，深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：**通過**（59 處呼叫，白名單外 0 新增查詢）

---

## 4. 3,000 人時的讀寫量

- **Supabase 讀寫增加量：0**。
  - 搜尋全走前端 Web Worker 讀取 Cloudflare 靜態檔（`public/search-data/`、`public/knowledge-data/search.json`），本次僅調整前端渲染時機。
  - `wrangler.jsonc` `observability` 為 Cloudflare Workers 內建日誌，不增加 Supabase 讀寫。

---

## 5. 跟規格不同的地方與原因

- 無偏離規格。

---

## 6. 需要 Opus 或使用者決定的事

- 無阻擋事項。日後上線若發現 Cloudflare Workers 日誌量過大，可將 `wrangler.jsonc` 的 `head_sampling_rate` 從 `1` 調低（例如 `0.2`）。
