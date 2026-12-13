# U2a-2 問 AI 提示詞與留白提問

2026-12-13，Codex B，分支 `codex-u2a2`，程式提交 `38c29c82`。依 [Neon 審查第 2～7 條](report-u2a.md#提示詞醫學面neon) 製作，待 A 抽查。

## 一、改動檔案

- `src/lib/ai/prompt.ts` 套用 Neon 原文，依既有答案解析產生預設問題，缺圖時標註 JSON。
- `src/components/notes/AskAI.tsx` 留白提示與送出共用同一個預設問題。
- `scripts/test-ai.ts` 驗證四題靜態題庫資料與缺圖條件。
- `docs/specs/checklist-2026-12-10.md` 在分工表下方記錄待審狀態。
- `docs/specs/reports/report-u2a2.md` 記錄驗收、自審與下列兩張截圖。

## 二、驗收

以下指令執行 15 項，全部通過，略過 0 項。另以相同打包方式直接呼叫 prompt(q, "") 核對摘要。

```sh
node_modules/.pnpm/esbuild@*/node_modules/esbuild/bin/esbuild scripts/test-ai.ts --bundle --platform=node --outfile=/private/tmp/u2a2-test.cjs
node --test /private/tmp/u2a2-test.cjs
```

四題的回傳 question 都與 JSON 的學生問題相同。下表省略題幹和選項文字，現有詳解列出字元數。

| ID | 題號 | 考選部答案 | 學生問題 | 附圖 | 現有詳解 |
|---|---|---|---|---|---:|
| 106-2_MS_027 | 106-2 內外 第 27 題 | 送分 | 請解釋這題為什麼送分 | 無此欄 | 765 |
| 106-2_makeup_OP_002 | 106-2 補考 產兒 第 2 題 | A or B | 請解釋這題為什麼這些選項都算正解 | 無此欄 | 660 |
| 115-3_BM_010 | 115-3 基醫 第 10 題 | D(原為C) | 請解釋這題為什麼選這個答案 | 無此欄 | 559 |
| 105-2_BM_024 | 105-2 基醫 第 24 題 | B | 請解釋這題為什麼選這個答案 | 系統未提供圖片 | 340 |

前三題保留四個原選項，末題保留 `{"A":"","B":"","C":"","D":""}`。另測題幹單獨提及「如圖」或「下圖」、四項僅含空白均有附圖欄，只有一項空白且題幹未提圖時省略。自訂問題仍優先。

以 `node scripts/shot.mjs --base http://127.0.0.1:3500 --out docs/specs/reports --shots /private/tmp/u2a2-shots.json` 擷取 1440 × 900 畫面。兩張提示均符合實際提問，無 console error 或例外。

![送分題 106-2_MS_027](u2a2-bonus-light-1440.png)

![一般題 106-2_MS_001](u2a2-normal-light-1440.png)

## 三、程式檢查

- `pnpm lint` 0 錯誤，僅 scripts/table-merge.mjs 原有 normalizeCell 未使用警告。
- 新工作樹初次缺 PageProps，執行 `pnpm exec next typegen` 後 `npx tsc --noEmit` 通過。
- `node scripts/check-ui.mjs` 無新增違規，深色模式宣告一致。

## 四、3,000 人用量

新增資料庫讀取 0、寫入 0。沿用已載入題目，無新增 Google 請求，系統文字變長會增加每次輸入 token。`node scripts/supabase-usage-audit.mjs --strict` 通過。

## 五、差異與限制

功能依規格完成。為避免接觸資料庫，使用暫存本機服務隔離渲染實際 AskAI、主站樣式及靜態試題，模擬管理員 DEV 身分與金鑰。未走完整登入流程、未向 Gemini 送題。截圖服務已關閉。

## 六、待決事項

無需使用者決定。待 A 抽查，未合併、未部署。

## 七、說明頁

`node scripts/docs-sync-check.mjs` 輸出「文件對應：共 68 頁，0 項需修正」。提示檢查個人筆記、只存這台裝置的資料，連帶收藏本、跟帳號走的資料、刪除我的資料、額度與容量、跨裝置數字更新、登入。支援頁面未變。依限定範圍未改說明頁，請 A 後續同步「個人筆記」第 49 行的留白說明，補上送分與多解情形。

## 審查 自審

2026-12-13，Codex B。

- 第 2 條通過。最終答案、當年依據、爭議與更新加註皆依原文。
- 第 3 條通過。兩種更正格式均明示以括號前為準，保留原始答案。
- 第 4 條通過。多解逐項說明，留白提問涵蓋全部正解。
- 第 5 條通過。送分優先說明一律給分與原因，提示和送出一致。
- 第 6 條通過。免責獨立成行，防編造涵蓋劑量、檢驗參考值、生命徵象標準與法規條文。
- 第 7 條通過。缺圖條件與禁止臆測均已核對。

## A 抽查

2026-12-13 Opus：diff 對照 Neon 第 2～7 條，文字照抄無改寫；預設提問依題型、附圖欄位、測試 15 項；**通過**，合併 main。說明頁 個人筆記.md 的留白文案由 A 同步
