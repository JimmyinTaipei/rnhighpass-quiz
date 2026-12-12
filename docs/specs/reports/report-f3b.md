# F-3b 與 39-B2 製作回報

2026-12-13，Codex B，分支 `codex-f3b`。兩包完成，待 A 抽查。[規格](../f3b.md)

## F-3b（92c62266）

- `src/lib/dashboard.ts` 用既有科目表與 subjectGroup 取得弱章、目前錯題的考科，找不到對應科目就不指定分組
- `src/components/dashboard/Dashboard.tsx` 逐列掛 data-group，弱章科名用 Badge，錯題長條用 ProgressBar 既有的 subject 樣式
- `src/components/home/HomeLoggedIn.tsx` 分開傳科名、考科與章名，保留「今天做這些」完整文字
- `src/components/home/HomeWeakCard.tsx` 逐列套考科色膠囊，保留章名、錯題數與原有連結
- `src/app/(site)/page.tsx` 補首頁三筆開發樣本的科名和考科
- `src/app/(site)/dev/stats/page.tsx` 以三個考科的弱章、五個考科的錯題展示配色
- `docs/網站/複習/做題統計.md` 補科目色與回退規則
- `docs/網站/複習/今天做這些.md` 補首頁寬版弱章卡的說明
- `docs/網站/管理/DEV模式.md` 補統計樣本預覽說明

## 39-B2（e9ab3a78）

- `src/lib/disease-filter.ts` 直接依題目既有 exam_group_id 在 EXAM_GROUP_ORDER 的位置排序，免解析 ID。只有梯次隨方向反轉
- `scripts/lib/disease-filter.test.mjs` 補五考科、未知科、同科與補考的雙向測試
- `docs/網站/閱讀/疾病索引.md` 更新排序規則與對應程式

### 糖尿病前 15 題

讀取靜態 tags.json 的糖尿病 120 題，從 papers 取原題，執行 sortDiseaseQuestions 後列出前 15 筆 source_text

| 序 | 舊到新 | 新到舊 |
|---|---|---|
| 1 | 105-1-內外-68 | 115-3-基護行政-8 |
| 2 | 105-1-內外-70 | 115-3-內外-30 |
| 3 | 105-1-精社-73 | 115-3-精社-49 |
| 4 | 105-1-精社-77 | 115-2-基醫-29 |
| 5 | 105-2-基醫-48 | 115-2-內外-46 |
| 6 | 105-2-基醫-77 | 115-2-內外-47 |
| 7 | 105-2-內外-5 | 115-2-產兒-22 |
| 8 | 105-2-精社-53 | 115-2-精社-36 |
| 9 | 105-2-精社-78 | 115-1-基醫-29 |
| 10 | 106-1-基醫-62 | 115-1-內外-45 |
| 11 | 106-1-基護行政-15 | 115-1-精社-49 |
| 12 | 106-1-基護行政-16 | 114-3-內外-45 |
| 13 | 106-1-內外-69 | 114-3-精社-50 |
| 14 | 106-1-內外-71 | 114-2-基醫-38 |
| 15 | 106-1-內外-73 | 114-2-內外-45 |

## 檢查與交接

- `pnpm lint` 通過，0 錯誤，僅 scripts/table-merge.mjs 第 34 行既有 normalizeCell 未使用警告
- `npx tsc --noEmit` 通過
- `node scripts/check-ui.mjs` 無新增違規，兩組深色宣告一致
- `node --experimental-strip-types --test scripts/lib/disease-filter.test.mjs` 5 項全過
- `node scripts/supabase-usage-audit.mjs --strict` 通過，白名單外無呼叫。3,000 人兩包合計新增 0 讀、0 寫
- `node scripts/docs-sync-check.mjs` 文件對應共 68 頁，0 項需修正。上列四頁已更新，支援頁面不變
- 截圖用 `node /private/tmp/f3b-shot.mjs --out docs/specs/reports --shots <清單>`。原 scripts/shot.mjs 兩次啟動 Chrome 逾時，暫存副本僅延長等待與顯示啟動訊息。獨立 Chrome 兩批均無 consoleErrors 或 exceptions
- 規格無功能差異。首頁用 `/?demo-dashboard=1&demo-plan=active`，手機依設計規範隱藏弱章卡。左色條比較圖以截圖工具在瀏覽器暫套 3px 色條，程式只保留膠囊
- `docs/specs/checklist-2026-12-10.md` 兩處寫待審，未勾選。3400 已關，.next 已刪。未合併、未部署，無待使用者決定事項

## 審查 自審

2026-12-13 Codex B 依規格逐項核對

1. 通過。統計弱章科名採膠囊，章名中性，錯題數保留錯誤色。與[左色條](f3b-stats-stripe.png)相比，[膠囊](f3b-stats-1440-light.png)讓科名與章名的界線更清楚。三種樣本科名實測最低對比淺色 9.76:1、深色 13.66:1
2. 通過。首頁寬版採同款[膠囊](f3b-home-1440-light.png)，附[左色條比較](f3b-home-stripe.png)。手機保留待辦弱章列
3. 通過。[各科目前錯題](f3b-stats-1440-dark.png)五組長條與科名依科上色。未分類以程式核對，查無科目時不掛 data-group，沿用品牌色，樣本未含未分類
4. 通過。下表核對兩頁寬窄版與淺深色，390 寬無水平溢出

| 頁面 | 1440 淺 | 1440 深 | 390 淺 | 390 深 |
|---|---|---|---|---|
| /dev/stats | [圖](f3b-stats-1440-light.png) | [圖](f3b-stats-1440-dark.png) | [圖](f3b-stats-390-light.png) | [圖](f3b-stats-390-dark.png) |
| 首頁 | [圖](f3b-home-1440-light.png) | [圖](f3b-home-1440-dark.png) | [圖](f3b-home-390-light.png) | [圖](f3b-home-390-dark.png) |

5. 通過。糖尿病舊到新在 105-2 先列基醫 48、77，再列內外 5。[1440 淺](39b2-1440-light.png)／[390 淺](39b2-390-light.png)
6. 通過。新到舊在 115-2 仍先列內外 46、47 再列產兒 22，未加分科小標。未知考科排在該梯次最後、同號按 id 由測試覆蓋。[1440 深](39b2-1440-dark.png)／[390 深](39b2-390-dark.png)
7. 通過。查核 `/diseases/[tag]/quiz` 使用 shuffled(scoped)，未呼叫清單排序，維持洗牌

## A 抽查

2026-12-13 Opus：抽看 diff（disease-filter 排序、dashboard 科目色）、前 15 題順序（基醫→基護行政→內外→產兒→精社，舊到新、新到舊都對）、f3b-stats-1440-dark 截圖，**通過**，合併 main
