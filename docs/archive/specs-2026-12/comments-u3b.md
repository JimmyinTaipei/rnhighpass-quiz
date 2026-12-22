# U3b 留言第二版（分頁、按讚、檢舉、回覆通知、類型、置頂）＋後台側欄

> 建立：2026-12-16 Opus（A）；使用者 12-16 試用 U3（`28741f54`）後決定。仍在 DEV（`COMMENTS_PUBLIC = false`）
> 前一版規格：[comments-u3](comments-u3.md)

## 一、要做的事

### A. 留言改成第三個分頁

- 題卡揭曉後的分頁列改成「詳解｜筆記｜留言」（`src/components/notes/NotesProvider.tsx` 的 `Panels` → `Tabs`），拿掉現在詳解區塊下方的 `Disclosure`
- 點「留言」分頁才讀資料（維持「點開才讀」，不在每題揭曉時打 D1）；分頁標籤不顯示數字（顯示數字要每題多一次讀取）
- **未登入**：`Explanation` 現在沒有 store 時只回傳詳解、沒有分頁列。改成未登入也有分頁列「詳解｜留言」（沒有筆記），留言分頁裡看已公開留言＋「登入後可以留言」
- `COMMENTS_PUBLIC = false` 且不是 DEV 時，完全不出現「留言」分頁（分頁列維持現狀）
- 模擬考、考場站不出現（同 U3）

### B. 後台入口

- 取消 `/admin` 管理首頁頁面（`src/app/(site)/admin/page.tsx` 刪除；`/admin` 轉到 `/admin/comments` 或回 404 擇一）
- 側欄 Dev 區：`使用統計`、`回報管理`、**`留言管理`**（新，排在回報管理下面）、`UI 對照庫`；拿掉「管理首頁」
- 順手修：側欄最後一項被左下使用者列蓋住（項目少一個可能就好了，仍要截圖確認）

### C. 側欄待處理數字（只有管理員）

- 「回報管理」旁顯示待處理回報數（`error_reports` 狀態 `new`），「留言管理」旁顯示待審＋被檢舉未處理的留言數；0 不顯示
- 一個 server action 一次回兩個數字；只在管理員且 DEV 模式時，側欄掛載時讀一次、之後換頁時最多每 60 秒更新一次；在審核頁做完動作後立即更新
- 非管理員完全不發這個請求

### D. 「有幫助」按讚

- 已公開留言每則一顆「有幫助」＋數字；登入者每則限按一次、可取消；不能按自己的；未登入按了提示登入
- 排序：置頂 → 有幫助數 → 新到舊

### E. 檢舉

- 已公開留言（不是自己的）有「檢舉」，選原因（不正確／不當內容／其他），每人每則一次、每天最多 20 次
- 被檢舉的留言**先維持公開**，後台「留言管理」多一個分頁「被檢舉」，列出原因與次數；動作：「維持公開」（清掉檢舉）或「下架」
- 檢舉者身分不對其他學生公開

### F. 回覆通知

- 站長回覆或改回覆後，留言作者在 `/me`（我的）看到「你的留言有 N 則新回覆」，列出題號與回覆摘要，點了到該題（目的地沿用收藏本題目筆記「看原文」的做法）
- 作者打開該題的留言分頁、或在列表點過，就算已讀
- 不寄 Email、不推播

### G. 留言類型

- 送出時選「疑問／補充／勘誤」（預設疑問），留言上顯示小標籤
- 後台可依類型篩選；「勘誤」在後台醒目一點，方便優先修題

### H. 站長精選置頂

- 後台已公開留言可「置頂／取消置頂」，置頂的排最上面並標「站長精選」

### I. 後台篩選「只看尚未回覆」

- 已公開分頁加篩選：只看還沒有站長回覆的

## 二、資料（D1 `0006_comments_v2.sql`）

```sql
ALTER TABLE comments ADD COLUMN kind TEXT NOT NULL DEFAULT 'question' CHECK (kind IN ('question','supplement','erratum'));
ALTER TABLE comments ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0;
ALTER TABLE comments ADD COLUMN reply_seen_at INTEGER;   -- 作者看過回覆的時間；reply_at > reply_seen_at 就是未讀
CREATE TABLE comment_votes (comment_id TEXT NOT NULL, user_id TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (comment_id, user_id));
CREATE TABLE comment_flags (comment_id TEXT NOT NULL, user_id TEXT NOT NULL, reason TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (comment_id, user_id));
CREATE INDEX comment_flags_user ON comment_flags(user_id, created_at);
CREATE INDEX comment_votes_user ON comment_votes(user_id);
CREATE INDEX comments_reply_unread ON comments(user_id, reply_at);
```

欄位名稱可調，但要寫在 report。`ALTER TABLE ADD COLUMN` 對既有資料相容

- **刪除我的資料**：`clearMyNotes` 的表清單加 `comment_votes`、`comment_flags`（依 user_id），另外刪掉「別人對這個人的留言」的按讚與檢舉（依 comment_id，避免孤兒列）
- 學生刪自己的留言、站長下架時，同一則的按讚與檢舉一起刪
- 公開讀取仍不回傳任何 user_id、email；按讚數用 `COUNT`，「我按過」用 `EXISTS ... user_id = ?` 只回布林

## 三、不做

- 後台 AI 起草回覆（使用者 12-16：記下來，暫時不做 → feature-backlog）
- 兩層討論串、知識頁留言、Email／推播通知、自動隱藏被檢舉留言

## 四、驗收

1. 三種身分（未登入、一般帳號、管理員 DEV）的分頁列截圖；`COMMENTS_PUBLIC = false` 時一般帳號沒有留言分頁
2. 按讚：一人一次、可取消、不能按自己的、排序正確
3. 檢舉：同一人重複檢舉不加次數、每日上限、後台「被檢舉」分頁兩個動作都正確
4. 回覆通知：回覆 → `/me` 出現 → 點進去 → 已讀後消失；改回覆會再出現
5. 類型、置頂、只看尚未回覆
6. 側欄：拿掉管理首頁、留言管理在回報管理下方、兩個數字正確且 0 不顯示；非管理員的 network 沒有這個請求
7. 刪除我的資料後，自己的留言、按讚、檢舉，以及別人對自己留言的按讚與檢舉都消失
8. HTML 與回應 JSON 沒有 user_id、email（公開讀取）
9. lint、tsc、check-ui、usage-audit、docs-sync-check；`scripts/test-comments-d1.mjs` 擴充並全過；1440 寬截圖

## 五、3,000 人用量

- 讀：留言分頁點開才讀，同 U3（一次查詢帶出按讚數與置頂）；`/me` 的未讀回覆一次索引查詢；側欄數字只有管理員
- 寫：按讚、檢舉每人每天少量；全部在 D1，Supabase 0 新增（側欄回報數只有管理員，每 60 秒最多一次）

## 六、熱點檔

- `src/components/notes/NotesProvider.tsx`（分頁列）、`src/components/quiz/QuestionCard.tsx`（拿掉下方留言）、`src/components/shell/AppSidebar.tsx`
- `src/lib/comments/*`、`src/components/comments/*`、`src/app/(site)/admin/`、`src/app/(site)/me/page.tsx`、`src/lib/notes/db.ts`（clearMyNotes）
- 說明頁：題目留言、DEV 模式、刪除我的資料、我的
