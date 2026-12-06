# H-4 登入提示時機（N3）回報

> 日期：2026-12-06｜分支：`h-4-login-hint`（自 `main` 切出）｜工作目錄：`../rnhighpass-quiz-h`
> 資料庫：不寫 migration、**0 新增 Supabase 查詢**；不跑 `pnpm build`／`cf:deploy`；收尾已關閉 port 3400 dev server 並刪除 `.next`

---

## 一、現有未登入提示盤點（grep 結果與去留）

盤點 `src/` 內「登入後…」與未登入提示後，依功能性質區分如下：

| 位置 | 原有文案 / 用途 | 處理 | 原因 |
|---|---|---|---|
| `src/app/(site)/page.tsx:206` | `登入後才會記錄作答與錯題` | **保留** | 規格明定保留首頁該行 |
| `src/components/quiz/ChapterQuizRunner.tsx:533` | `登入後作答會記錄下來，答錯的題目會自動收進題本。` | **改為 H-4** | 改用 `LOGIN_HINT_COPY.result`（`登入後會記住錯題，之後可以在錯題管理複習`），同裝置最多 3 次，第 4 次不渲染；**已登入的 S-2 儲存狀態文案完全未動** |
| `src/components/quiz/QuestionCard.tsx` | 原先未登入答錯無提示 | **新增 H-4** | 未登入且主動答錯時（排除純瀏覽 `browseMode`、偷看答案 `peek`、結果頁回顧 `revealAnswer`），於解析下方一行顯示 `LOGIN_HINT_COPY.wrong`（`登入後會記住這題，之後可以在錯題管理複習`），同頁面／同回合僅第一次答錯觸發，同裝置最多 3 次 |
| `src/app/(site)/page.tsx:174`、`me/page.tsx:87`、`privacy/page.tsx` | 被導回首頁提醒、個人頁帳號卡、隱私頁說明 | **保留** | 屬登入導向／帳號／隱私頁必要說明 |
| `src/components/plan/*`、`PaperGrid.tsx:204` | 目標 localStorage 暫存與同步說明、歷年方格完成比例說明 | **保留** | 解釋本機暫存與方格無進度的原因 |
| `src/components/favorites/FavoriteButton.tsx`、`ReportForm.tsx` | 點擊收藏／送出回報時的權限提示 | **保留** | 使用者主動點擊受限動作的即時回饋 |
| `src/components/learn/QuestionList.tsx:27` | 分段按鈕 tooltip（`可練習，作答不會儲存`） | **保留** | 說明「小測驗」與「看答案」差別的輔助提示 |

---

## 二、改了哪些檔

- `src/lib/login-hints.ts`（新增）：實作 `localStorage` 計數鍵 `login_hints:v1`（`{ result, wrong }`，各自上限 `LOGIN_HINT_MAX_SHOWS = 3`），提供 `claimLoginHint()` 與同頁防連錯重複耗盡額度的 `claimFirstWrongHintForScope()`，以及 `LOGIN_HINT_COPY`。
- `src/components/quiz/ChapterQuizRunner.tsx`：於 `submit()` 未登入時呼叫 `claimLoginHint("result")` 控制結果頁提示（第 4 次起整行不渲染，已登入部分維持 S-2 狀態文案不動）；於立即對答模式 `select()` 首次答錯時呼叫 `claimLoginHint("wrong")` 並將結果傳給 `QuestionCard`（`showWrongLoginHint`）。
- `src/components/quiz/QuestionCard.tsx`：非受控模式未登入首次答錯時於 `handleSelect()` 呼叫 `claimFirstWrongHintForScope(pathname)`；於詳解區塊底部（`!isLoggedIn && !showAll && revealAnswer === undefined && revealed && !isCorrect`）顯示 `LOGIN_HINT_COPY.wrong`（僅用 `border-card-border`、`text-meta`、`text-ink-muted` token）。
- `scripts/test-login-hints.ts`（新增）：H-4 計數上限（3 次後第 4 次回 `false`）、`result`/`wrong` 獨立計數、同頁 `scope` 去重與 `localStorage` 髒資料容錯單元測試。

---

## 三、驗收結果

### 1. 單元測試（`scripts/test-login-hints.ts`）

```bash
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
node --experimental-strip-types scripts/test-login-hints.ts
```

- 結果：**通過**（`ALL login-hints tests passed!`），涵蓋：
  - `claimLoginHint("result")` 第 1～3 次回 `true`、第 4 次回 `false`，`localStorage["login_hints:v1"]` 維持 `{"result":3,"wrong":0}`。
  - `claimLoginHint("wrong")` 獨立計數，第 1～3 次回 `true`、第 4 次回 `false`。
  - `claimFirstWrongHintForScope` 同頁連錯僅計 1 次，換頁可再觸發至第 3 次、第 4 次回 `false`。
  - `localStorage` 非 JSON 或負數／型別錯誤髒資料自動復原為 0。

### 2. 瀏覽器實測與截圖驗收（`shot.mjs`，port 3400，1440×900 淺色）

以本機 `pnpm dev -p 3400` 搭配 `shot.mjs` Headless Chrome CDP 於 `/dev/quiz?chapter=412`（未登入狀態）實測完成，全程 Console 錯誤 **0**、Uncaught 例外 **0**：

1. **立即對答首次答錯提示**：清空 `localStorage` 後選錯選項（`107-2-內外-52`），詳解下方正確顯示「登入後會記住這題，之後可以在錯題管理複習」，`login_hints:v1` 更新為 `{"result":0,"wrong":1}`（截圖：`h4-wrong-hint-light.png`）。
2. **結果頁提示**：清空 `localStorage` 後作答並交卷，結果卡片下方顯示「登入後會記住錯題，之後可以在錯題管理複習」，`login_hints:v1` 更新為 `{"result":1,"wrong":0}`（截圖：`h4-result-hint-light.png`）。
3. **達上限後不再出現**：將 `localStorage["login_hints:v1"]` 設為 `{"result":3,"wrong":3}` 後重測上述兩情境，答錯解析下方與結果頁皆不再渲染任何登入提示（截圖：`h4-suppressed-wrong-light.png`、`h4-suppressed-result-light.png`）。

#### 截圖清單（電腦版 1440 寬，位於 `docs/specs/round-1206/`）

- `h4-wrong-hint-light.png`：未登入立即對答答錯一題（解析下方顯示提示）
- `h4-result-hint-light.png`：未登入做完一組交卷後（結果頁顯示提示）
- `h4-suppressed-wrong-light.png`：`login_hints:v1 = {"result":3,"wrong":3}` 後答錯不顯示提示
- `h4-suppressed-result-light.png`：`login_hints:v1 = {"result":3,"wrong":3}` 後結果頁不顯示提示

---

## 四、靜態檢查結果

```bash
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
pnpm lint
npx next typegen && npx tsc --noEmit
node scripts/check-ui.mjs
```

- **`pnpm lint`**：通過（**0 errors**；僅餘既有 `scripts/table-merge.mjs` line 34 warning）
- **`npx tsc --noEmit`**：通過（**0 errors**）
- **`node scripts/check-ui.mjs`**：通過（全數護欄 `沒有增加`＋深色模式兩組宣告一致）

---

## 五、3,000 人時的讀寫量

- **Supabase 讀寫**：**0 新增**。計數完全存在瀏覽器 `localStorage["login_hints:v1"]`（`< 50 bytes`），不發出任何網路請求。

---

## 六、跟本文件不同的地方與原因

- 結果頁提示文案為「登入後會記住錯題，之後可以在錯題管理複習」（與「第一次答錯」單題解析下方的「登入後會記住這題，之後可以在錯題管理複習」區分「錯題／這題」，語意較貼合整組題目結束後的結果頁）。

---

## 七、需要 Opus 或使用者決定的事

1. 已透過 `shot.mjs` 補齊 `/dev/quiz?chapter=412` 瀏覽器實測與 4 張截圖，無待補驗項目。
2. 本包已 commit 於 `h-4-login-hint`，等待審核（未合併、未部署）。
