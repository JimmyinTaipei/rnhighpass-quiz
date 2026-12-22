# U3 題目留言（先審後公開）

> 建立：2026-12-16 Opus（A）；使用者 12-16 決定：先開在題目底下、單層、後台一頁批次審、1/1 前做好先上 DEV（不受 12/20 凍結限制）
> 長期原則見 [personal-notes-plan](../../specs/personal-notes-plan.md) 第 15、22 行：只給登入者、先審後公開、不設暱稱，一律顯示「同學」＋時間

## 目的

學生在題目詳解下方留下疑問或補充，站長審過才公開；站長可以在底下回覆（像補習班老師答疑）。之後可以擴到知識頁與兩層討論串，資料結構先留好

## 做法

### 資料（D1 `NOTES_DB`，新 migration `0005_comments.sql`；不用 Supabase）

```sql
create table comments (
  id text primary key,                 -- 隨機 id
  target_type text not null,           -- 'question'（之後 'kb'）
  target_id text not null,             -- 題號，例如 115-2_MS_050
  user_id text not null,               -- Supabase user id；不公開
  parent_id text,                      -- 先一律 null；之後兩層討論串用
  body text not null,                  -- 純文字，1～500 字
  status text not null default 'pending', -- pending／approved／rejected／deleted
  reply_body text,                     -- 站長回覆（一則，可改）
  reply_at integer,
  created_at integer not null,
  reviewed_at integer
);
create index comments_target on comments(target_type, target_id, status, created_at);
create index comments_status on comments(status, created_at);
create index comments_user on comments(user_id, created_at);
```

### 學生端（題目詳解下方，揭曉答案後才出現；考場站、模擬考作答中不出現）

1. 「同學留言（N）」區塊，列出 `approved` 的留言：「同學」＋日期＋內文；有站長回覆時在下方縮排顯示「站長回覆」＋內文
2. 登入者：輸入框（500 字上限、字數顯示）＋「送出留言」，送出後顯示「已送出，審核通過後公開」；自己的待審留言只有自己看得到，標「審核中」，可刪除
3. 未登入：顯示「登入後可以留言」（照 guest-scope 規則，不存本機）
4. 每人每天最多 20 則、同一題 1 分鐘內只能送一則（伺服器端檢查）
5. 留言內容只當純文字顯示（不轉 Markdown、不轉連結），防 XSS
6. 留言區預設收合，點開才讀資料（避免每題都打一次 D1）

### 後台 `/admin/comments`（只有 admins）

1. 預設列「待審」，每列：題號（連到題目）、內文、送出時間、送出者 email 前 3 碼＋***（只給站長辨識洗版）
2. 每列「公開」「退回」，可勾選多筆一次公開／退回
3. 已公開的可以「寫回覆」「改回覆」「下架」（status 改 deleted）
4. 後台頁首與 `/admin` 首頁顯示待審數字
5. 篩選：待審／已公開／已退回；依題號搜尋

### 刪除與隱私

- 「刪除我的資料」要一併刪除該使用者的留言（含已公開的）；隱私頁補一句「你的留言（審核通過後以『同學』身分公開）」
- 學生自己可刪除自己的留言（任何狀態）

### 開關

- 新增 `src/lib/comments/config.ts` 的 `COMMENTS_PUBLIC = false`：false 時只有管理員（DEV 模式）看得到留言區；後台一直可用
- 1/1 前上 DEV，使用者測過再決定開不開

## 不做

- 兩層討論串、學生互相回覆（`parent_id` 先留著）
- 知識頁留言（`target_type` 先留著）
- 按讚、檢舉、通知、Email
- AI 自動審核

## 驗收

1. 登入者送出 → 自己看到「審核中」，另一帳號與未登入都看不到
2. 後台公開 → 兩邊都看得到，顯示「同學」＋日期，不洩漏任何帳號資訊（檢查 HTML 與回應 JSON 都沒有 user_id、email）
3. 後台回覆 → 前台出現「站長回覆」
4. 退回、下架 → 前台消失；學生自己的退回留言顯示「未通過審核」或直接不顯示（擇一並寫在 report）
5. 非管理員打後台 API → 403
6. 頻率限制生效；500 字上限前後端都擋
7. 「刪除我的資料」後留言全部消失
8. `COMMENTS_PUBLIC = false` 時一般帳號看不到留言區
9. lint、tsc、check-ui、usage-audit、docs-sync-check；1440 寬截圖（前台三種狀態＋後台）

## 3,000 人用量

- 讀：留言區預設收合，假設 3,000 人每天展開 30 次 → 9 萬次 D1 讀／日（D1 免費額度每天 500 萬列讀，付費更多），單次查詢走 `comments_target` 索引
- 寫：每人每天上限 20 則，實際估 1% 的人留 1 則 → 30 列／日
- Supabase：0 新增查詢（只用既有登入驗證）

## 熱點檔

- `src/components/quiz/QuestionCard.tsx`（詳解下方插入區塊；只加一個元件，不重排）
- 新檔：`src/components/comments/*`、`src/lib/comments/*`、`src/app/(site)/admin/comments/`、`database/d1-notes/migrations/0005_comments.sql`
- 說明頁：新增一頁「題目留言」（放哪一類照 docs/網站/README.md，個人筆記的說明頁在哪就放同一類），更新刪除我的資料、隱私相關頁
