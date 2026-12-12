# 33b-2 疾病標籤小卡片

- 製作者 Codex（B），程式 commit `6fad1c74`，分支 `codex-33b-2`

## 改動檔案

- `src/components/ui/overlays.tsx` 增加共用 `Popover`，處理滑鼠、點按、關閉與焦點
- `src/app/globals.css` 增加原生浮層的 CSS anchor 定位
- `src/components/dev/UiGallery.tsx` 增加 `/dev/ui` 的浮層示範
- `src/components/quiz/QuestionCard.tsx` 把詳解裡的疾病標籤改成小卡入口
- `src/components/quiz/DiseaseTagPopover.tsx` 顯示疾病名、歷年題數、知識面板與疾病題目入口
- `src/lib/disease-tag-index.ts` 重用標籤索引的題數載入，快取靜態知識頁對照的下載
- `src/lib/question-sets.ts` 提供「歷年 N 題」的共用格式
- `scripts/build-knowledge.mjs` 由知識索引的 `dzTags` 產生精簡對照，原匯出流程會執行此腳本
- `public/knowledge-data/disease-tag-articles.json` 提供載入小卡需要的知識頁資訊
- `docs/網站/UI/設計規範.md` 登記共用元件
- `docs/網站/UI/元件.md` 說明小卡操作
- `docs/網站/閱讀/疾病索引.md` 更新支援頁面與靜態資料來源

## 檢查結果

- `npx next typegen && npx tsc --noEmit` 通過
- `pnpm lint` 通過，保留 `scripts/table-merge.mjs` 的既有未使用變數警告
- `node scripts/check-ui.mjs` 通過，違規數沒有增加，深色模式宣告一致
- `node scripts/supabase-usage-audit.mjs --strict` 通過，靜態內容表查詢 0 處
- `node scripts/docs-sync-check.mjs` 檢查 67 頁，0 項需修正。已更新疾病索引、UI 元件與設計規範，並核對腳本列出的其他關聯頁
- 開工時磁碟可用 2.6 GiB，依規格跳過 build

## 用量與交接

- 3,000 人開小卡，Supabase 新增讀取 0 次、寫入 0 次。每個頁面載入共用兩份按需下載的靜態索引，疾病題數和索引側欄共用快取
- 沿用 19c 的既有題數及知識索引；小卡首次開啟時才讀對照。採用 [MDN 的原生 Popover 與 CSS 錨定行為](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using)
- 無規格偏差，無待決定事項

## 審查

自審，Codex（B），2026-12-12。驗收以本機無帳號、獨立 Headless Chrome 執行

| 規格 | 結果 |
| --- | --- |
| 桌機滑鼠停留 300ms 或點按、觸控點按開卡，原網址維持原樣 | 通過。1440px 驗證 180ms 時仍收合、300ms 後展開；390px 驗證觸控懸停收合、點按展開，兩種寬度小卡均在畫面內 |
| 點外部、Esc 關閉 | 通過。原生模式驗證 Esc；停用 CSS anchor 時驗證點外部關閉 |
| 顯示疾病名、歷年題數、藍色知識連結與看題按鈕 | 通過。氣喘顯示「歷年 52 題」，知識連結開氣喘知識面板，題目按鈕前往 `/diseases/氣喘` |
| 原生 Popover、CSS anchor、絕對定位備援、UiGallery | 通過。1440px 與 390px 使用原生模式；停用 CSS anchor 時驗證 `position: absolute`，`/dev/ui#overlays` 可開啟範例 |
| 資料只用既有靜態索引 | 通過。氣喘題數與 `disease-tags.json` 一致，知識頁取原索引的 `dzTags`，無新增 Supabase 呼叫 |

- [1440px 氣喘小卡](screens-33/33b-2-desktop-1440.png)
- [390px 氣喘小卡](screens-33/33b-2-mobile-390.png)
- [1440px UiGallery 浮層示範](screens-33/33b-2-gallery-1440.png)
