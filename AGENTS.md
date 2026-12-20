<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# 知識庫工作

做知識庫(content/knowledge/)相關工作前，先讀：

1. `docs/knowledge-progress.md`：目前輪次、進行中的篇、下一步、待使用者決定(暫停後從這裡接著做)
2. `docs/positioning.md`：定位、分類、寫作格式(分層列點)、各類型範本
3. `docs/knowledge-roadmap.md`：批次順序與資料需求
4. `content/knowledge/README.md`：語法與建置規則

每寫完一篇就更新 knowledge-progress.md。

**每輪開工前**先看 `docs/knowledge-roadmap.md`「跨輪移交清單」中移交給該輪的列，寫進該輪計畫；每輪收尾時把新的移交項目加進去。

## 寫作格式補充

- **句尾不加句號**：每一行最後的「。」都省略(列點、段落、方塊皆同)。一行內有兩句以上時，句間的「。」保留當分隔，但盡量拆成兩個列點。
- **括號**：括號內有中文(含中英混合)用全形「（）」；內容只有英文、縮寫、數字時用半形「()」。改全形時不留括號旁的空白。連結網址、`{#id}`、程式碼等語法處保留半形。中文旁的分號、逗號、冒號用全形。檢查或整理可跑 `python3 scripts/normalize-punctuation.py`(預設 dry-run，`--write` 寫入)

## 版權與來源規則(雲端 session 與本機 session 都要遵守)

- 內容以不碰版權為第一優先。UpToDate、原文書、國考書都只當參考，**用自己的話與結構重寫**，不貼原文、不逐句翻譯、不重製原圖或整張表。引用標注不等於取得複製授權。
- 圖片優先用公領域、CC0、CC BY 或原創；2026-10-06 起允許 CC BY-SA(credits.json 的 license 照實寫)，每輪結束跑 `python3 scripts/image-license-review.py` 更新 `docs/image-license-review.md`。NC、ND 與 OpenStax 的圖不可用。
- 事實在當行標注來源(篇名＋網址)；**課本與原文書只當參考、不在頁面標出處**(不寫「同書」、書名、章節、表號、頁碼，12-20 使用者決定)；數字、劑量、診斷切點至少一個權威來源，沒有就標「待核對」，不要用印象補。
- 使用者**不再自己去搜尋 UpToDate**：整輪結束列一次「需確認清單」(不限 5 項，但只列真的需要確認的)。
- `相關資源/`(UpToDate 匯出與書籍 PDF)只在使用者本機，不放進 repo。UpToDate 匯出檔含形似字元的防複製記號，若在頁面裡發現西里爾、亞美尼亞或與拉丁字母混用的希臘字元，就是貼上的痕跡，要改寫。
- 存檔前跑 `python3 scripts/source-scan.py`(結果在 `docs/uptodate-scan.md`)。
- 詳細原則見 `docs/knowledge-roadmap.md`「版權優先與 UpToDate 使用原則」。

