# 章節頁製作流程（第一版）

2026-12-20 晚 Opus 寫第一版，Astra medium 當晚展開並試跑。使用者 12-20 定案：分工、整科開放、科目順序。

相關文件：[基礎規格](chapter-reading-foundation.md)、[逐章分析](章節閱讀-分析-astra-2026-12-19.md)、專案上層 `工作文件/基護與行政-26章定案審閱單-2026-12-20.md`、[決定紀錄](../decisions.md)

## 一、定案事項

| 項目 | 決定 |
|---|---|
| 開放單位 | **整科**：一科所有章都通過，才一次加進 `approved.json`；使用者特別指定時才單章開放 |
| 科目順序 | 行政（8 章）→ 基護（18）→ 精神（13）→ 社區（15）→ 產科（13）→ 兒科（18）→ 內外（17）→ 生解、病理、藥理、微免 |
| 目標 | 行政 12/23 前上預覽；基護 12/31 前，1/1 公開時兩科完整；其餘 1 月起逐科 |
| 主製作 | **Helium high**（選段、章節檔、精選題、導讀、跑檢查） |
| 補缺口 | **Neon high**（知識庫沒寫到的小節，補進知識頁；缺口大的科可先由 Muse＋Gemini 寫草稿，Neon high 審） |
| 工具與試跑 | **Astra medium**（12-20 晚：腳本＋行政試跑；之後只在工具壞掉或要改格式時回來） |
| 第二審 | **Helium xhigh**，每科一次 |
| 收尾 | Opus 審 → 預覽站 → 使用者看過 → 整科加入開放名單 |

## 二、每章交付

1. `content/chapter-reading/<科目資料夾>/<chapterId>.json`：格式照 390.json、403.json（schemaVersion 1）
   - 每個題庫小節一個 section（`natural_key` 對題庫，順序可依教學調整，保留原位置對應）
   - `items[].source` 一律指知識庫原段 `slug#anchor`；同一段在章內只出現一次，其他位置用 `sharedAt` 指回
   - `practiceIds`：每節 0～3 題精選，同章不重複
   - `coverage`：`primary`（原段完整涵蓋）／`pending`（缺口，等補）；**整科開放前不能有 pending**
2. `<chapterId>/intro.md`：導讀 3～5 行，簡潔複習，不用情境故事開頭（[簡潔原則](../decisions.md)）
3. 缺口清單：哪些小節在知識庫找不到合適原段、建議補在哪一頁哪一段
4. 檢查全過：`node scripts/check-chapter-reading.mjs`（含 baseline）、`node scripts/build-knowledge.mjs`

## 三、流程

| 步驟 | 誰 | 產出 |
|---|---|---|
| 0 骨架 | 腳本（Astra 寫） | 輸入科目，依題庫小節樹＋知識頁 frontmatter `chapters` 對照，自動產生每章 JSON 骨架與缺口清單 |
| 1 選段排序 | Helium high | 修骨架：選段、排序、sharedAt、精選題、導讀 |
| 2 補缺口 | Neon high | 補在知識頁（一個內容一個來源），章節檔改成 primary |
| 3 第二審 | Helium xhigh | 整科抽查：漏節、重複、題目與段落對不上、導讀語氣 |
| 4 收尾 | Opus | 審 diff、跑檢查、上預覽 |
| 5 開放 | 使用者 | 預覽站看過 → 整科加入 `approved.json` |

流水線：A 科在步驟 1 時，B 科可先跑步驟 0、2；但 B 科不會先開放。

## 四、品質規則（全部沿用 12-20 決定）

- 主檔一律在知識庫，章節頁只排順序、挑題、串連結；正文要改就改知識頁那唯一一份
- 不標課本出處；國考答案主文、現行指引加註
- 清單同前綴分層；大節「一、」、子節「（一）」編號與考題頁一致
- 零題小節照讀；綜合題型不當教材

## 五、開放前程式條件

`src/lib/chapter-reading/config.ts` 目前 `CHAPTER_READING_PUBLIC=false`、`CHAPTER_READING_RENDERER_READY=false`。第一科開放前，第 48 節（章節頁照知識頁統一）要合併並經使用者看過，再由程式線把兩個開關打開；之後每科只改 `approved.json`。

## 六、待 Astra 展開（12-20 晚）

- 骨架腳本的輸入輸出、怎麼判斷「涵蓋」、缺口清單格式
- 給 Helium 的每章提示詞範本、給 Neon 的補缺口提示詞範本、給 Helium xhigh 的整科審查清單
- 每章與每科的驗收清單（機械檢查＋人工看什麼）
- 試跑結果：行政 Ch02～Ch08 骨架與缺口清單，Ch02 做到可審的完整稿，實際花費與卡關點
