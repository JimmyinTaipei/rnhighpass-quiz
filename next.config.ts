import type { NextConfig } from "next";
import { hostname, networkInterfaces } from "node:os";

const hostLabel = hostname().split(".")[0].toLowerCase();
const bonjourName = process.platform === "darwin" && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(hostLabel)
  ? `${hostLabel}.local`
  : null;

const nextConfig: NextConfig = {
  poweredByHeader: false,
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
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          // 【發布當天拿掉】封測期間不讓搜尋引擎收錄（public/_headers 也要一起刪）
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default nextConfig;
