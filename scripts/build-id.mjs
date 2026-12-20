// 固定 build ID（批次 17）：由「會進到瀏覽器 js 與伺服器程式的輸入」算出雜湊，
// 程式沒變就得到同一個 ID，Cloudflare 上傳時沒變的預產生頁就會被跳過。
//
// 算進雜湊的輸入：
// 1. git 追蹤的程式與設定檔（含工作區未 commit 的改動與尚未 git add 的新檔），範圍見 CODE_PATHS；讀檔案內容，不看 mtime
//    1. src/ 含 build-knowledge 產生、會被 import 進 js 的 src/data/knowledge/*.json
//    2. 不含 public/ 與 content/：題目（public/content-data）、知識頁全文（public/knowledge-data）、圖片
//       都是執行時或預產生頁時才讀，不會進到 js；只改這些時 ID 不變，只有用到的頁面內容會變
//       （每個 Worker 版本有自己的靜態檔清單，新版不會讀到舊版的頁面，見 docs/archive/specs-2026-12/reports/report-17.md）
//    3. 保險：src/ 裡如果有檔案直接 import public/ 底下的檔案，就把 public/ 也算進去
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

const CODE_PATHS = [
  "src",
  "scripts/build-knowledge.mjs",
  "scripts/build-chapter-reading.mjs",
  "scripts/lib/chapter-sources.mjs",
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

// src/ 裡直接 import public/ 的寫法（例如 import x from "../../public/a.json"）
const IMPORTS_PUBLIC = /(?:from\s*|import\s*\(\s*|require\s*\(\s*)["'][^"']*\/public\//;

const ENV_KEYS = ["SITE_MODE", "CONTENT_SOURCE", "NODE_ENV"];

export function computeBuildId(root = process.cwd()) {
  if (process.env.NODE_ENV !== "production") return null;
  const actionKey = process.env.NEXT_SERVER_ACTIONS_ENCRYPTION_KEY ?? "";
  if (!actionKey) {
    console.warn("[build-id] 沒設 NEXT_SERVER_ACTIONS_ENCRYPTION_KEY，使用 Next 預設的隨機 build ID（每次全部重傳）");
    return null;
  }
  const listFiles = (paths) => {
    const out = execFileSync(
      "git",
      ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", ...paths],
      { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
    );
    return [...new Set(out.split("\0").filter(Boolean))].sort();
  };
  let files;
  try {
    // 私稿的摘要索引被 gitignore，內容單改也要失效，不能把私稿資訊寫進公開索引。
    files = [...listFiles(CODE_PATHS), "src/lib/chapter-reading/generated/index.json"];
    const srcImportsPublic = files.some((f) => /\.(?:[cm]?[jt]sx?)$/.test(f) && f.startsWith("src/") && readIfExists(root, f)?.toString("utf8").match(IMPORTS_PUBLIC));
    if (srcImportsPublic) {
      console.warn("[build-id] src/ 有 import public/ 的檔案，public/ 也算進 build ID");
      files = [...new Set([...files, ...listFiles(["public"])])].sort();
    }
  } catch {
    return null;
  }
  if (files.length === 0) return null;

  const hash = createHash("sha256");
  for (const file of files) {
    const content = readIfExists(root, file);
    if (!content) continue; // 已在工作區刪除但還沒 commit 的檔案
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

function readIfExists(root, file) {
  try {
    return readFileSync(path.join(root, file));
  } catch {
    return null;
  }
}
