# Cloudflare 基本反爬蟲設定（使用者自己在後台操作）

> 2026-12-09 Opus 整理。Cloudflare 後台選單名稱偶爾會改，找不到時用後台上方搜尋框搜關鍵字
> 目的：不讓別人輕易整站打包 `content-data/`、`search-data/`；**不能擋到 Googlebot 和正常學生**

## 先做（現在就可以，沒有副作用）

1. **擋 AI 訓練用爬蟲、放行 AI 搜尋用爬蟲**：網域 `rnhighpass.com` → AI Crawl Control（或 Security → Bots），逐個設定
   - 擋（拿內容去訓練模型）：ClaudeBot、GPTBot、Google-Extended、CCBot、Bytespider、Meta-ExternalAgent 等
   - 放行（學生用 AI 搜尋時能找到網站並附連結）：Claude-SearchBot、OAI-SearchBot、PerplexityBot、Googlebot、Bingbot、Applebot
   - 12-09 後台看到 Claude-SearchBot 12-06 一次抓約 4,700 次：是 Anthropic 的搜尋索引爬蟲，不是這邊的對話在抓（這邊只連 workers.dev 預覽網址，而且用 curl）
   - 發布前網站有 noindex，搜尋引擎不會收錄，但爬蟲還是會來抓

## 發布後再做（先觀察一週正常流量）

2. **Bot Fight Mode**：**使用者 12-09 確認早就開著**（Security → Bots）。會對可疑的自動化流量出驗證；已驗證的爬蟲（Googlebot 等）放行
   - 開了以後自己用手機、電腦各走一次：搜尋、做題、模擬考、登入，確認沒有被跳驗證
   - 注意：Bot Fight Mode 不能用規則排除特定路徑，出問題就直接關掉
3. **頻率限制（Rate limiting rule）**：Security → WAF → Rate limiting rules → 新增一條（免費方案只能一條）
   - 條件：URI Path 開頭是 `/content-data/` **或** `/search-data/`
   - 依：IP；期間：10 秒；門檻：**100 次**；動作：Block（封鎖 10 秒）
   - 門檻設高的原因：**學校、宿舍很多人共用同一個對外 IP**，一整班同時開題目也不能被擋
   - 開了以後看 Security → Events 一週，有正常使用者被擋就把門檻調高
4. **關掉 workers.dev 網址**：反爬蟲設定只保護 `quiz.rnhighpass.com`，`rnhighpass-quiz.jimmyni312.workers.dev` 不受保護、等於後門。發布、確認正式網域都正常後，`wrangler.jsonc` 把 `workers_dev` 改 false（預覽網址 `preview_urls` 要保留給部署前預覽，Opus 部署時處理）

## 不建議

- 「Under Attack Mode」：所有人都要等 5 秒驗證，只在真的被攻擊時短暫開
- 擋整個國家或 ASN：會誤傷用 VPN、海外的學生
