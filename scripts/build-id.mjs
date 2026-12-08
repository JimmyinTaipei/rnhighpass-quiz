// 固定 build ID（批次 17）：由「會影響建置輸出的輸入」算出雜湊，
// 內容沒變就得到同一個 ID，Cloudflare 上傳時沒變的靜態頁與預產生頁快取就會被跳過。
//
// 算進雜湊的輸入：
// 1. git 追蹤的檔案（含工作區未 commit 的改動與尚未 git add 的新檔），範圍見 INPUT_PATHS；讀檔案內容，不看 mtime
// 2. 會影響輸出的環境變數（SITE_MODE、CONTENT_SOURCE、NEXT_PUBLIC_*、NODE_ENV），主站與考場站因 SITE_MODE 不同而 ID 不同；
//    NEXT_SERVER_ACTIONS_ENCRYPTION_KEY 是 Server Action ID 的鹽，只把它的 SHA-256 算進去（不外洩金鑰本身）
// 3. 實際安裝的 next、@opennextjs/cloudflare、react 版本（lockfile 之外再保險一次）
//
// 下列情況退回 Next 預設（每次建置隨機 ID，等於批次 17 以前的行為），寧可多傳也不要錯用舊 ID：
// - 拿不到 git 檔案清單
// - 沒設 NEXT_SERVER_ACTIONS_ENCRYPTION_KEY：Next 會每次隨機產生金鑰，Server Action ID 與引用它的 js 檔名
//   每次都不同，輸出本來就不穩定，固定 build ID 也省不了上傳
// - production 建置以外（next dev 不需要）
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const INPUT_PATHS = [
  "src",
  "public",
  "content",
  "scripts/build-knowledge.mjs",
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "next.config.ts",
  "scripts/build-id.mjs",
  "open-next.config.ts",
  "wrangler.jsonc",
  "tsconfig.json",
  "postcss.config.mjs",
];

const ENV_KEYS = ["SITE_MODE", "CONTENT_SOURCE", "NODE_ENV"];

export function computeBuildId(root = process.cwd()) {
  if (process.env.NODE_ENV !== "production") return null;
  const actionKey = process.env.NEXT_SERVER_ACTIONS_ENCRYPTION_KEY ?? "";
  if (!actionKey) {
    console.warn("[build-id] 沒設 NEXT_SERVER_ACTIONS_ENCRYPTION_KEY，使用 Next 預設的隨機 build ID（每次全部重傳）");
    return null;
  }
  let files;
  try {
    const out = execFileSync(
      "git",
      ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", ...INPUT_PATHS],
      { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
    );
    files = [...new Set(out.split("\0").filter(Boolean))].sort();
  } catch {
    return null;
  }
  if (files.length === 0) return null;

  const hash = createHash("sha256");
  for (const file of files) {
    let content;
    try {
      content = readFileSync(path.join(root, file));
    } catch {
      continue; // 已在工作區刪除但還沒 commit 的檔案
    }
    hash.update(`file\0${file}\0${content.length}\0`);
    hash.update(content);
  }

  const envKeys = [
    ...ENV_KEYS,
    ...Object.keys(process.env).filter((k) => k.startsWith("NEXT_PUBLIC_")),
  ].sort();
  for (const key of envKeys) hash.update(`env\0${key}\0${process.env[key] ?? ""}\0`);
  hash.update(`actionKey\0${createHash("sha256").update(actionKey).digest("hex")}\0`);

  const require = createRequire(path.join(root, "package.json"));
  for (const pkg of ["next", "@opennextjs/cloudflare", "react", "react-dom"]) {
    try {
      hash.update(`pkg\0${pkg}\0${require(`${pkg}/package.json`).version}\0`);
    } catch {
      hash.update(`pkg\0${pkg}\0missing\0`);
    }
  }

  return hash.digest("hex").slice(0, 20);
}
