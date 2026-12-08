# 批次 8 總回報（8a、8b）

- Worktree：`../rnhighpass-quiz-d`
- 分支鏈：`main`（`01ee705`）→ `r1-fix-8a`（`fe7a043`，8a）→ `r1-fix-8b`（`217f465`，8b，目前所在分支）
- 狀態：已完成並全部通過 `pnpm audit --prod`（0 弱點）、`pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`、全部 8 支 `scripts/test-*.ts` 與 29 項 `scripts/lib/*.test.mjs`；已停止本機伺服器並刪除 `.next`，等待 Opus 審核，未合併、未部署。

---

## 8a：升級核心套件與清理正式依賴弱點（`r1-fix-8a`）

- **改了什麼**：
  - `package.json`：`next` 與 `eslint-config-next` 自 `16.3.5` 升至 `16.4.6`；同步將 `@opennextjs/cloudflare` 自 `^1.20.6` 升至 `^1.20.20`（peerDependencies：`next >=15.5.29 <16 || >=16.4.5`、`wrangler ^4.148.0`）、`wrangler` 自 `^4.131.2` 升至 `^4.171.0`。
  - `pnpm-workspace.yaml` 與 `pnpm-lock.yaml`：新增 `overrides`（`sharp: '>=0.35.5'`、`source-map-js: '>=1.2.2'`）並更新鎖檔，解析為 `sharp@0.35.6`（prod）／`0.35.5`（dev）與 `source-map-js@1.3.0`。
  - `AGENTS.md`：納入 `next@16.4.6` 啟動 `next dev` 時自動更新的 1 行標題格式差異。
- **驗收**：
  - `pnpm audit --prod`：自 **19 項**（3 Critical、4 High、11 Moderate、1 Low）降至 **0 項**（`No known vulnerabilities found`）。
  - 全部靜態檢查（`pnpm lint`、`npx next typegen && npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`）、8 支 `scripts/test-*.ts` 與 28 項 `scripts/lib/*.test.mjs` 全數通過。
  - `pnpm dev -p 3200` 以獨立 headless Chrome 走訪 `/`、`/learn/heart-failure`、`/chapters/411`、`/chapters/411/quiz`（未登入導向）、`/dev/quiz?chapter=411`（立即對答案＋交卷）、`/search`（輸入「心衰竭」）、`/plan`、`/favorites`（未登入導向）與 `/dev/favorites`（三項分頁），全程 0 console error、0 uncaught exception、0 錯誤回應，server log 無錯誤。
  - 詳見 [report-8a.md](report-8a.md)。
- **跟規格不同處**：
  - 專案使用 `pnpm@12.4.2`，已忽略 `package.json` 的 `pnpm.overrides`，故將 `overrides` 寫於既有 `pnpm-workspace.yaml`。
  - 依「`>=16.4.5` 最新修補版」選用 `16.4.6`（未跳升剛發布的新次版本 `16.5.0`）。
  - 章節做題以 `/dev/quiz?chapter=411`（同 `ChapterQuizRunner`，`isLoggedIn={false}`）測試，避免寫入正式 Supabase。
- **需要決定的事**：
  - 本包未跑 `build`／`deploy`，請 Opus 審核時執行 `pnpm cf:preview` 驗證 OpenNext 1.20.20 + Next.js 16.4.6 建置與執行期表現；是否升 `16.5.x` 建議發布後再另行評估。

---

## 8b：安全回應標頭與 Supabase Cookie `Secure`（`r1-fix-8b`）

- **改了什麼**：
  - `src/proxy.ts`、`src/lib/supabase-server.ts`、`src/lib/supabase.ts`：三處建立 Supabase client 皆加入 `cookieOptions: { secure: process.env.NODE_ENV === 'production' }`。
  - `next.config.ts`：設 `poweredByHeader: false`，並於全站 `headers()` 加入 `Strict-Transport-Security: max-age=86400`、`Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`、`Content-Security-Policy: frame-ancestors 'self'`，保留既有 `X-Content-Type-Options`、`Referrer-Policy`、`X-Frame-Options`、`X-Robots-Tag`。
  - `scripts/lib/auth-redirects.test.mjs`：補上三處 Supabase client 於 `development`／`production` 的 `cookieOptions.secure` 單元測試。
- **驗收**：
  - `curl -sI http://localhost:3200/`、`/api/me`、`/learn/heart-failure` 與 `.local` Host 皆無 `X-Powered-By` 且完整回傳 7 項安全標頭。
  - `SITE_MODE=mock pnpm dev -p 3200` 實測 `/mock-exam`（200）與 `/`（307 → `/mock-exam`）皆套用完全相同的 7 項安全標頭且無 `X-Powered-By`。
  - 單元測試 29/29 通過；獨立 headless Chrome 實測 `http://localhost:3200/` 與區網純 HTTP `http://192.168.0.25:3200/` 點擊登入皆寫入 `secure: false` PKCE verifier cookie 並導往 Google OAuth。
  - 部署後 Opus 須 `curl -sI` 確認的完整標頭清單寫於 [report-8b.md](report-8b.md) 第 2.4 節。
- **跟規格不同處**：
  - 因依規則不接使用者 Chrome profile 且無測試用 Google 帳密，完整 Google OAuth「登入 → 重新整理 → 登出」無法於無頭瀏覽器走完，改以單元測試＋本機 HTTP PKCE cookie 實測覆蓋。
- **需要決定的事**：
  - 請使用者或 Opus 在本機（含手機 `.local`）與正式部署後實測一次 Google「登入 → 重新整理 → 登出」，並確認正式環境 `sb-*` cookie 皆已勾選 `Secure`。
  - 合併部署主站（`pnpm cf:deploy`）時，請一併執行 `pnpm cf:deploy:exam` 讓 `exam.rnhighpass.com` 套用最新標頭，並依 `report-8b.md` 第 2.4 節執行 `curl -sI` 確認（特別留意預渲染知識頁走 OpenNext 快取攔截後的標頭）。
  - HSTS 目前為 `max-age=86400`，上線穩定後由 Opus 決定何時拉長。
