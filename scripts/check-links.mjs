#!/usr/bin/env node
/**
 * 站內連結檢查（QA1 / 部署前可重跑）
 *
 * 從首頁與各主要頁面出發爬一層站內 <a href="...">，去重後全部請求一次，
 * 檢查 HTTP 狀態為 200 或 307（不跟隨 OAuth 外部轉址），並驗證 404 頁面回 404。
 *
 * 用法：
 *   node scripts/check-links.mjs
 *   node scripts/check-links.mjs --base=http://localhost:3200 --concurrency=8
 *   node scripts/check-links.mjs --json
 */

const args = process.argv.slice(2);
const baseArg = args.find((a) => a.startsWith("--base="))?.slice("--base=".length);
const concArg = args.find((a) => a.startsWith("--concurrency="))?.slice("--concurrency=".length);
const timeoutArg = args.find((a) => a.startsWith("--timeout="))?.slice("--timeout=".length);
const jsonMode = args.includes("--json");
const dryRun = args.includes("--dry-run");

const BASE_URL = (baseArg || process.env.CHECK_LINKS_BASE || "http://localhost:3200").replace(/\/+$/, "");
const CONCURRENCY = Math.max(1, Number(concArg) || 4);
const REQUEST_TIMEOUT_MS = Math.max(5_000, Number(timeoutArg) || 60_000);

/** 涵蓋全站主要功能與 QA 範圍的種子頁 */
const SEED_PATHS = [
  "/",
  "/subjects",
  "/subjects/03_%E8%97%A5%E7%90%86",
  "/chapters/359",
  "/chapters/359/quiz",
  "/quiz",
  "/quiz/03_%E8%97%A5%E7%90%86",
  "/quiz/review",
  "/quiz/paper/115-3/BM",
  "/learn",
  "/learn/diabetes",
  "/learn/adrenal-glands",
  "/learn/diabetes/quiz",
  "/k/diabetes",
  "/diseases",
  "/diseases/%E7%B3%96%E5%B0%BF%E7%97%85",
  "/tables",
  "/tables?source=kb",
  "/search",
  "/search?q=%E7%B3%96%E5%B0%BF%E7%97%85",
  "/mock-exam",
  "/mock-exam/select",
  "/mock-exam/115-3/BM",
  "/print/questions?source=chapter&chapter=359",
  "/print/tables?subject=07_%E5%85%A7%E5%A4%96",
  "/me",
  "/stats",
  "/mistakes",
  "/favorites",
  "/report",
  "/privacy",
  "/plan",
  "/plan/new",
];

const NOT_FOUND_PROBE = "/__qa-nonexistent-page-check";

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'");
}

function normalizeInternalHref(rawHref, pagePath) {
  if (!rawHref) return null;
  const trimmed = decodeHtmlEntities(rawHref).trim();
  if (!trimmed || trimmed.startsWith("#")) return null;
  if (/^(mailto:|tel:|javascript:|data:|blob:)/i.test(trimmed)) return null;
  if (trimmed.startsWith("//")) return null;

  let url;
  try {
    url = new URL(trimmed, `${BASE_URL}${pagePath}`);
  } catch {
    return null;
  }
  const baseOrigin = new URL(BASE_URL).origin;
  if (url.origin !== baseOrigin) return null;

  // 忽略 Next 內部資源與圖片代理，僅檢站內頁與路由連結
  if (url.pathname.startsWith("/_next/")) return null;
  // 忽略觸發登入/登出/下載動作的 auth callback
  if (url.pathname.startsWith("/auth/")) return null;

  return `${url.pathname}${url.search}`;
}

function extractInternalLinks(html, pagePath) {
  const links = new Set();
  // 抓 <a ... href="..."> 或 <a ... href='...'>
  const anchorRe = /<a\b[^>]*?\bhref=(?:"([^"]*)"|'([^']*)')/gi;
  let match;
  while ((match = anchorRe.exec(html)) !== null) {
    const raw = match[1] ?? match[2] ?? "";
    const normalized = normalizeInternalHref(raw, pagePath);
    if (normalized) links.add(normalized);
  }
  return [...links];
}

async function fetchUrl(path, attempt = 0) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const start = Date.now();
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      redirect: "manual",
      signal: controller.signal,
      headers: {
        "user-agent": "rnhighpass-check-links/1.0",
        accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    });
    const contentType = res.headers.get("content-type") || "";
    const location = res.headers.get("location") || null;
    const html = res.status === 200 && contentType.includes("text/html") ? await res.text() : "";
    const isSoftNotFound =
      res.status === 200 &&
      (html.includes('name="next-error" content="not-found"') || html.includes("NEXT_HTTP_ERROR_FALLBACK;404"));
    return {
      path,
      status: res.status,
      isSoftNotFound,
      location,
      contentType,
      ms: Date.now() - start,
      html,
      error: null,
    };
  } catch (err) {
    // next dev 在高記憶體時會自動重啟，短暫斷線重試一次
    if (attempt < 1) {
      clearTimeout(timer);
      await new Promise((r) => setTimeout(r, 2000));
      return fetchUrl(path, attempt + 1);
    }
    return {
      path,
      status: 0,
      isSoftNotFound: false,
      location: null,
      contentType: "",
      ms: Date.now() - start,
      html: "",
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    clearTimeout(timer);
  }
}

async function runPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (true) {
      const idx = cursor++;
      if (idx >= items.length) return;
      results[idx] = await fn(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
  return results;
}

async function main() {
  const startAll = Date.now();

  // 1. 抓全部種子頁
  const seedResults = await runPool(SEED_PATHS, CONCURRENCY, (p) => fetchUrl(p));

  const checked = new Map();
  /** @type {Map<string, Set<string>>} */
  const sourcesByLink = new Map();

  for (const r of seedResults) {
    checked.set(r.path, r);
    if (!sourcesByLink.has(r.path)) sourcesByLink.set(r.path, new Set(["<seed>"]));
    if (r.status === 200 && r.html) {
      const links = extractInternalLinks(r.html, r.path);
      for (const link of links) {
        if (!sourcesByLink.has(link)) sourcesByLink.set(link, new Set());
        sourcesByLink.get(link).add(r.path);
      }
    }
  }

  // 2. 爬一層：打所有尚未打過的去重站內連結
  const toCrawl = [...sourcesByLink.keys()].filter((p) => !checked.has(p)).sort();
  if (!jsonMode) {
    process.stderr.write(`種子頁完成（${SEED_PATHS.length} 頁），爬出一層去重連結 ${toCrawl.length} 個…\n`);
  }
  if (dryRun) {
    const byPrefix = new Map();
    for (const p of toCrawl) {
      const seg = "/" + (p.split("/")[1] || "").split("?")[0];
      byPrefix.set(seg, (byPrefix.get(seg) ?? 0) + 1);
    }
    console.log("Seed results:", seedResults.map((r) => `${r.status} ${r.path}${r.location ? " -> " + r.location : ""}`).join("\n"));
    console.log("Crawl counts by prefix:", Object.fromEntries([...byPrefix.entries()].sort((a, b) => b[1] - a[1])));
    return;
  }
  let done = 0;
  const crawlResults = await runPool(toCrawl, CONCURRENCY, async (p) => {
    const res = await fetchUrl(p);
    done++;
    if (!jsonMode && (done % 50 === 0 || done === toCrawl.length)) {
      process.stderr.write(`進度：${done}/${toCrawl.length}\n`);
    }
    return res;
  });
  for (const r of crawlResults) {
    checked.set(r.path, r);
  }

  // 3. 驗證 404 探針
  const notFoundResult = await fetchUrl(NOT_FOUND_PROBE);

  const allResults = [...checked.values()].map((r) => ({
    path: r.path,
    status: r.status,
    isSoftNotFound: r.isSoftNotFound,
    location: r.location,
    ms: r.ms,
    error: r.error,
    sources: [...(sourcesByLink.get(r.path) ?? [])],
  }));

  const ok200 = allResults.filter((r) => r.status === 200 && !r.isSoftNotFound);
  const ok307 = allResults.filter((r) => r.status === 307);
  const failed = allResults.filter((r) => (r.status !== 200 && r.status !== 307) || r.isSoftNotFound);
  const notFoundOk = notFoundResult.status === 404;

  const summary = {
    base: BASE_URL,
    durationMs: Date.now() - startAll,
    seedCount: SEED_PATHS.length,
    totalUniqueLinks: allResults.length,
    status200: ok200.length,
    status307: ok307.length,
    failedCount: failed.length,
    notFoundProbe: {
      path: NOT_FOUND_PROBE,
      status: notFoundResult.status,
      ok: notFoundOk,
    },
    redirects307: ok307.map((r) => ({ path: r.path, location: r.location, sources: r.sources })),
    failures: failed,
  };

  if (jsonMode) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(`站內連結檢查（${BASE_URL}）`);
    console.log(`==========================================`);
    console.log(`種子頁：${summary.seedCount} 頁｜去重總連結：${summary.totalUniqueLinks} 個｜耗時：${(summary.durationMs / 1000).toFixed(1)}s`);
    console.log(`200 OK：${summary.status200}｜307 Redirect：${summary.status307}｜異常：${summary.failedCount}`);
    console.log(`404 探針（${NOT_FOUND_PROBE}）：HTTP ${notFoundResult.status} ${notFoundOk ? "✓" : "✗"}`);

    if (ok307.length > 0) {
      console.log(`\n[307 轉址清單（${ok307.length}）]`);
      for (const r of ok307) {
        console.log(`  307 ${r.path} -> ${r.location}  (from: ${r.sources.slice(0, 3).join(", ")})`);
      }
    }

    if (failed.length > 0) {
      console.log(`\n[異常連結（${failed.length}）]`);
      for (const r of failed) {
        const detail = r.error
          ? `ERROR: ${r.error}`
          : r.isSoftNotFound
            ? "HTTP 200 (soft 404)"
            : `HTTP ${r.status}${r.location ? ` -> ${r.location}` : ""}`;
        console.log(`  ✗ ${r.path}  [${detail}]  (from: ${r.sources.slice(0, 5).join(", ")})`);
      }
    }
  }

  if (failed.length > 0 || !notFoundOk) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
