import { CSP_ENFORCE, GEMINI_ORIGIN } from "./src/lib/ai/config";
import type { NextConfig } from "next";
import { hostname, networkInterfaces } from "node:os";
import { computeBuildId } from "./scripts/build-id.mjs";

import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

if (process.env.NODE_ENV === "development") {
  void initOpenNextCloudflareForDev({ remoteBindings: false });
}

const hostLabel = hostname().split(".")[0].toLowerCase();
const bonjourName = process.platform === "darwin" && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(hostLabel)
  ? `${hostLabel}.local`
  : null;

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // 內容沒變就用同一個 build ID，部署時沒變的頁面不用重傳（批次 17，說明見 scripts/build-id.mjs）；
  // 回傳 null 時用 Next 預設的隨機 ID
  generateBuildId: async () => computeBuildId(),
  // 確保搜尋引擎（含 Googlebot）與社群預覽爬蟲（LINE、Facebook、Discord、Twitter、Threads 等）
  // 都在 <head> 內收到完整 metadata，且 generateMetadata 的 notFound() 能直接送出真實 HTTP 404，
  // 不會因串流落到 <body> 或變成 200 soft-404（J-3、D-2）。
  htmlLimitedBots:
    /Googlebot|[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Linespider|line-poker|\bLine(?:\/|\b)|facebookexternalhit|facebookcatalog|meta-externalagent|\bThreads\b|Twitterbot|Discordbot|Discord|TelegramBot|Slackbot|WhatsApp|LinkedInBot|Bingbot|BingPreview|applebot|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|SkypeUriPreview|Yeti|googleweblight/i,
  // Allow this machine's current private IPv4 addresses for same-Wi-Fi phone testing.
  // Exact local addresses and this Mac's local hostname only; never allow every
  // LAN origin or affect production. A hostname is needed for OAuth callbacks.
  allowedDevOrigins: process.env.NODE_ENV === "development"
    ? [
      ...Object.values(networkInterfaces()).flatMap((entries) => (entries ?? [])
        .filter((entry) => !entry.internal && entry.family === "IPv4" && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(entry.address))
        .map((entry) => entry.address)),
      ...(bonjourName ? [bonjourName] : []),
    ]
    : [],
  // 知識庫全文與題目靜態檔放在 public/knowledge-data、public/content-data，
  // 執行時由 ASSETS 讀取(src/lib/public-data.ts)，不要被檔案追蹤複製進伺服器輸出
  outputFileTracingExcludes: {
    "**": ["public/knowledge-data/**/*", "public/content-data/**/*"],
  },
  // 「體液、電解質與酸鹼」併入泌尿系統(2026-10);舊網址永久轉址
  async redirects() {
    return [{ source: "/learn/system/fluid-acid-base", destination: "/learn/system/renal", permanent: true }];
  },
  // 基本的安全標頭：禁止 MIME sniffing、限制高風險權限、HSTS、禁止被其他網站嵌入 iframe
  async headers() {
    const project = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabase = project ? new URL(project) : null;
    const connect = [
      "connect-src 'self'",
      ...(supabase ? [supabase.origin, (supabase.protocol === "https:" ? "wss://" : "ws://") + supabase.host] : []),
      GEMINI_ORIGIN,
    ].join(" ");
    // 站內沒有 <object>、<base>，表單都送回本站；登入與綠界贊助是換頁，不受 form-action 影響
    const frame = "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";
    // 同名標頭會互相覆蓋。切到強制時把兩個指令放在同一條。
    const csp = "Content-Security-Policy";
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // 先設短週期（1 天），上線穩定後再拉長；不加 includeSubDomains、不加 preload
          { key: "Strict-Transport-Security", value: "max-age=86400" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          { key: csp, value: CSP_ENFORCE ? frame + "; " + connect : frame },
          ...(CSP_ENFORCE ? [] : [{ key: csp + "-Report-Only", value: connect }]),
        ],
      },
      // workers.dev（含預覽網址）與考場站不給搜尋引擎收錄。src/proxy.ts 也會加，
      // 但 /learn/<slug>、sitemap.xml 等路徑不經過 proxy，要靠這裡；靜態檔在 public/_headers
      {
        source: "/:path*",
        has: [{ type: "host", value: "(?:.+\\.workers\\.dev|exam\\.rnhighpass\\.com)" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
