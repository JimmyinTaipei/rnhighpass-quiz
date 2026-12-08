# 8b 回報：安全回應標頭與 Supabase Cookie `Secure`（R1 A-2 縮減版）

- **分支**：`r1-fix-8b`（自 `r1-fix-8a` `fe7a043` 開出）
- **對應問題**：`docs/specs/reports/report-R1-2026-12-07.md` A-2（縮減版，不做完整 CSP）
- **日期**：2026-12-07

## 1. 改了哪些檔

- `src/proxy.ts`：於 `createServerClient` 加入 `cookieOptions: { secure: process.env.NODE_ENV === 'production' }`，讓正式環境由 proxy 刷新的 Supabase auth cookie 帶 `Secure`，本機 `next dev`（含 `.local`／LAN HTTP）維持 `false`。
- `src/lib/supabase-server.ts`：於 `createServerClient` 加入 `cookieOptions: { secure: process.env.NODE_ENV === 'production' }`，確保 Server Component／Route Handler（含 `/auth/callback`）寫入的 session cookie 在正式環境帶 `Secure`。
- `src/lib/supabase.ts`：於 `createBrowserClient` 加入 `cookieOptions: { secure: process.env.NODE_ENV === 'production' }`，確保瀏覽器端寫入的 PKCE verifier 與 auth cookie 在正式環境帶 `Secure`，本機開發維持 `false`。
- `next.config.ts`：加入 `poweredByHeader: false`，並於全站 `headers()`（`source: "/:path*"`）補上 `Strict-Transport-Security: max-age=86400`、`Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`、`Content-Security-Policy: frame-ancestors 'self'`，保留既有 `X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`、`X-Frame-Options: SAMEORIGIN`、`X-Robots-Tag: noindex, nofollow`。
- `scripts/lib/auth-redirects.test.mjs`：新增單元測試，驗證三處 Supabase client 建立點在 `NODE_ENV=development` 傳入 `cookieOptions.secure === false`、在 `NODE_ENV=production` 傳入 `cookieOptions.secure === true`。
- `docs/specs/reports/report-8b.md`：本回報文件。

## 2. 驗收逐項結果

### 2.1 本機主站標頭（`pnpm dev -p 3200`）
- `curl -sI http://localhost:3200/`（200 OK）：
  - 無 `X-Powered-By`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `X-Frame-Options: SAMEORIGIN`
  - `Strict-Transport-Security: max-age=86400`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`
  - `Content-Security-Policy: frame-ancestors 'self'`
  - `X-Robots-Tag: noindex, nofollow`
- `curl -sI http://localhost:3200/api/me`（200 OK）：上述 7 項安全標頭全數存在、無 `X-Powered-By`，且保留 `cache-control: private, no-store`。
- `curl -sI http://localhost:3200/learn/heart-failure`（200 OK）與 `curl -sI -H "Host: macbook-air.local:3200" http://localhost:3200/`（200 OK）：上述 7 項安全標頭全數存在、無 `X-Powered-By`。

### 2.2 模擬考站標頭（`SITE_MODE=mock pnpm dev -p 3200`）
- `curl -sI http://localhost:3200/mock-exam`（200 OK）：與主站完全相同之 7 項安全標頭全數存在、無 `X-Powered-By`。
- `curl -sI http://localhost:3200/`（307 Temporary Redirect → `/mock-exam`）：轉址回應亦套用完全相同之 7 項安全標頭、無 `X-Powered-By`。
- 註：`exam.rnhighpass.com` 使用同一份 `next.config.ts`，但部署為獨立 Worker 環境（`pnpm cf:deploy:exam`）；先前 R1 A-9 顯示線上 `exam` 站尚未重部署，本次合併後需一併執行 `pnpm cf:deploy:exam` 才會套用到線上考場站。

### 2.3 本機 Cookie 與登入驗證
- 單元測試（`node --test scripts/lib/*.test.mjs`）：**29/29 PASS**（含新增測試確認 `proxy.ts`、`supabase-server.ts`、`supabase.ts` 三處在 `development` 皆為 `cookieOptions.secure === false`，`production` 皆為 `true`）。
- 獨立 headless Chrome profile 實測本機 HTTP（`http://localhost:3200/` 與非 localhost 區網 HTTP `http://192.168.0.25:3200/`，同 `.local` HTTP 安全脈絡）：
  - 瀏覽器依 RFC 6797 在純 HTTP 忽略 HSTS，不強制跳轉 HTTPS。
  - 點擊「登入」後，`createBrowserClient` 成功寫入全部 3 個 Supabase PKCE verifier cookie（`sb-*-code-verifier`），屬性為 `secure: false`、`sameSite: "Lax"`、`path: "/"`，並正常導向 `https://accounts.google.com`。
- **尚未由本自動化流程完成項目**：完整 Google OAuth「真實帳號登入 → 重新整理維持登入 → 登出」因依規則不接使用者 Chrome profile 且無自動化測試用 Google 帳號憑證，未以真實 Google 帳號完成回調；建議審核或本機驗證時由使用者以 `localhost` 與 `.local` 手動點一次「登入 → 重整 → 登出」複驗。

### 2.4 部署後 Opus 要 curl 確認的標頭清單

部署主站（`pnpm cf:deploy`）與考場站（`pnpm cf:deploy:exam`）後，請執行下列 `curl -sI` 逐項核對：

```bash
# 1. 主站首頁（預期 200）
curl -sI https://quiz.rnhighpass.com/
# 2. 主站 API（預期 200，且保留 cache-control: private, no-store）
curl -sI https://quiz.rnhighpass.com/api/me
# 3. 主站公開知識頁（預先產生的靜態頁，確認 OpenNext 快取攔截也帶出標頭；預期 200）
curl -sI https://quiz.rnhighpass.com/learn/heart-failure
# 4. 考場站首頁與轉址（須先跑 pnpm cf:deploy:exam；分別預期 200 與 307 → /mock-exam）
curl -sI https://exam.rnhighpass.com/mock-exam
curl -sI https://exam.rnhighpass.com/
```

每個回應均須符合以下清單：

| 標頭 | 預期值 | 備註 |
|---|---|---|
| `x-powered-by` | **不得出現** | `poweredByHeader: false` |
| `strict-transport-security` | `max-age=86400` | 不含 `includeSubDomains`、不含 `preload`；穩定後再拉長 |
| `permissions-policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=()` | |
| `content-security-policy` | `frame-ancestors 'self'` | 僅此一條，不含 `script-src` 等 |
| `x-frame-options` | `SAMEORIGIN` | 保留既有 |
| `referrer-policy` | `strict-origin-when-cross-origin` | 保留既有 |
| `x-content-type-options` | `nosniff` | 保留既有 |
| `x-robots-tag` | `noindex, nofollow` | 保留既有（正式發布當天再與 `public/_headers` 一併移除） |

另外，請在正式站（`https://quiz.rnhighpass.com`）以瀏覽器 DevTools → Application → Cookies 檢查一次真實登入流程：
- 所有 `sb-*` auth cookie（含登入中寫入的 `*-code-verifier` 與登入後的 `*-auth-token*`）皆已勾選 **`Secure`**，且重新整理維持登入、登出可清除 cookie。

## 3. 靜態檢查

- `pnpm lint`：0 errors、1 warning（既有 `scripts/table-merge.mjs:34` `normalizeCell` unused）。
- `npx next typegen && npx tsc --noEmit`：0 errors。
- `node scripts/check-ui.mjs`：通過（全項目未超基準；深色模式兩組宣告一致）。
- `node scripts/supabase-usage-audit.mjs --strict`：通過（總計 59 處、0 新增、內容表 0 處）。
- `node --test scripts/lib/*.test.mjs`：29/29 通過。

## 4. 3,000 人時的讀寫量

本包僅調整 HTTP 回應標頭與 Supabase client cookie 屬性，未更動任何查詢或寫入；對 3,000 名使用者的 Supabase 讀寫量影響為 **0 新增**。

## 5. 跟規格不同的地方與原因

1. **完整 Google OAuth 登入→重整→登出未在無頭瀏覽器完成**：依工作流程規則不共用使用者 Chrome profile，且無測試用 Google 帳密可跑完 Google OAuth 同意頁；改以單元測試驗證三處 `cookieOptions.secure` 切換、並以無頭瀏覽器實測 `localhost:3200` 與 `192.168.0.25:3200`（同 `.local` 非 HTTPS 脈絡）點擊登入正常寫入 `secure: false` PKCE cookie 並導往 Google。
2. **補了一支單元測試**：於 `scripts/lib/auth-redirects.test.mjs` 新增測試鎖定三處 `cookieOptions.secure` 行為，避免後續重構遺漏。

## 6. 需要 Opus 或使用者決定的事

1. **本機實測登入→重整→登出**：請使用者或 Opus 在本機（`localhost` 與手機 `.local`）實際用 Google 帳號走一次「登入 → 重新整理 → 登出」確認無異狀。
2. **考場站同步部署**：合併後除 `pnpm cf:deploy` 外，請確認一併執行 `pnpm cf:deploy:exam` 讓 `exam.rnhighpass.com` 套用相同安全標頭。
3. **預渲染靜態知識頁與 `public/_headers`**：若部署後 `curl -sI https://quiz.rnhighpass.com/learn/heart-failure` 走 OpenNext `static-assets-incremental-cache` 攔截時標頭行為與預期不同（或希望純靜態檔案也帶安全標頭），請回報再評估是否補充 `public/_headers` 或 Cloudflare Response Header Transform Rules。
4. **HSTS 拉長時機**：目前依規格先設 `max-age=86400`，上線穩定後由 Opus 決定何時拉長。
