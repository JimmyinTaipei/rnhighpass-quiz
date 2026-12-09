# Cloudflare 基本反爬蟲設定（使用者自己在後台操作）

> 2026-12-09 Opus 整理。Cloudflare 後台選單名稱偶爾會改，找不到時用後台上方搜尋框搜關鍵字
> 目的：不讓別人輕易整站打包 `content-data/`、`search-data/`；**不能擋到 Googlebot 和正常學生**

## 先做（現在就可以，沒有副作用）

1. **擋 AI 爬蟲**：網域 `rnhighpass.com` → Security → Bots → 開啟「Block AI bots」（或 AI Crawl Control 裡的封鎖）。只擋 AI 訓練用爬蟲，Google 搜尋不受影響

## 發布後再做（先觀察一週正常流量）

2. **Bot Fight Mode**：Security → Bots → 開啟。會對可疑的自動化流量出驗證；已驗證的爬蟲（Googlebot 等）放行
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
