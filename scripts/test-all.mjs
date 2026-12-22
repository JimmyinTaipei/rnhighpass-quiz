#!/usr/bin/env node
/**
 * 一次跑完 scripts/test-*.{ts,mjs} 的獨立測試（不連網、不開伺服器）。需 Node 22+。
 *
 *   node scripts/test-all.mjs                 全部
 *   node scripts/test-all.mjs notes ai        只跑檔名含這些字的測試
 *   node scripts/test-all.mjs --verbose       通過的也印輸出
 *
 * 載入方式自動判斷：.ts 靜態匯入 ../src（沒有副檔名）的先用鎖檔內的 esbuild 打包，
 * 其餘直接用 --experimental-strip-types 執行。server-only 換成空模組，JSON 不需寫 type。
 * 最多同時 3 支（8 GB Mac）。
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MAX_PARALLEL = 3;
const TIMEOUT_MS = 180_000;

/** 不能單獨執行的測試：要先開網站，或只給開發頁呼叫 */
const NOT_STANDALONE = {
  "test-chapter-reading-http.mjs": "要先開網站",
  "test-fix-core-1.mjs": "要先開網站（獨立 Chrome）",
  "test-reader-header.mjs": "要先開網站（獨立 Chrome）",
  "test-reader-navigation.mjs": "要先開網站（獨立 Chrome）",
  "test-notes-d1.ts": "只匯出函式，要在有 D1 binding 的環境呼叫",
};

if (Number(process.versions.node.split(".")[0]) < 22) {
  console.error(`需要 Node 22 以上，目前是 ${process.version}`);
  process.exit(2);
}

const args = process.argv.slice(2);
const verbose = args.includes("--verbose");
const filters = args.filter((a) => !a.startsWith("--"));

const all = fs
  .readdirSync(path.join(ROOT, "scripts"))
  .filter((name) => /^test-.*\.(ts|mjs)$/.test(name) && name !== "test-all.mjs")
  .sort();
const picked = all.filter((name) => !filters.length || filters.some((f) => name.includes(f)));
const skipped = picked.filter((name) => name in NOT_STANDALONE);
const queue = picked.filter((name) => !(name in NOT_STANDALONE));

/** 只給測試用的載入設定：server-only 換成空模組、JSON 不需寫 import attributes */
const PRELOAD = `data:text/javascript,${encodeURIComponent(`
import module from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
module.registerHooks({
  resolve(specifier, context, next) {
    if (/^(server|client)-only$/.test(specifier)) {
      return { url: "rnh-empty:" + specifier, format: "commonjs", shortCircuit: true };
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.startsWith("rnh-empty:")) return { format: "commonjs", source: "", shortCircuit: true };
    if (url.startsWith("file:") && url.endsWith(".json") && context.conditions?.includes("import") && !context.importAttributes?.type) {
      const source = "export default " + readFileSync(fileURLToPath(url), "utf8");
      return { format: "module", source, shortCircuit: true };
    }
    return next(url, context);
  },
});
`)}`;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rnh-test-all-"));
let esbuild = null;
function loadEsbuild() {
  if (esbuild) return esbuild;
  const [dir] = fs.globSync("node_modules/.pnpm/esbuild@*/node_modules/esbuild", { cwd: ROOT });
  if (!dir) throw new Error("找不到 esbuild，請先安裝套件");
  esbuild = createRequire(import.meta.url)(path.join(ROOT, dir));
  return esbuild;
}

async function argsFor(name) {
  const file = path.join(ROOT, "scripts", name);
  const needsBundle =
    name.endsWith(".ts") &&
    /^(import (?!type)|\} )[^;]*?from "\.\.\/src\/[^"]*(?<!\.ts)"/m.test(fs.readFileSync(file, "utf8"));
  if (!needsBundle) return ["--experimental-strip-types", file];
  const outfile = path.join(tmp, name.replace(/\.ts$/, ".mjs"));
  await loadEsbuild().build({
    entryPoints: [file],
    outfile,
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node22",
    logLevel: "silent",
    // 打包進來的 CommonJS 套件會呼叫 require
    banner: {
      js: `import { createRequire as __rnhRequire } from "node:module"; const require = __rnhRequire(${JSON.stringify(path.join(ROOT, "package.json"))});`,
    },
    external: ["server-only", "client-only"],
  });
  return [outfile];
}

function run(nodeArgs) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ["--no-warnings", "--import", PRELOAD, ...nodeArgs], {
      cwd: ROOT,
      env: { ...process.env, FORCE_COLOR: "0" },
    });
    let output = "";
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));
    const timer = setTimeout(() => {
      output += `\n超過 ${TIMEOUT_MS / 1000} 秒，已中止`;
      child.kill("SIGKILL");
    }, TIMEOUT_MS);
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? 1, output });
    });
  });
}

const failed = [];
async function worker() {
  for (;;) {
    const name = queue.shift();
    if (!name) return;
    const started = Date.now();
    let result;
    try {
      result = await run(await argsFor(name));
    } catch (err) {
      result = { code: 1, output: err instanceof Error ? err.message : String(err) };
    }
    const seconds = ((Date.now() - started) / 1000).toFixed(1);
    console.log(`${result.code === 0 ? "✓" : "✗"} ${name}（${seconds} 秒）`);
    if (result.code !== 0) failed.push(name);
    if (result.code !== 0 || verbose) console.log(result.output.trimEnd().replace(/^/gm, "    "));
  }
}

const total = queue.length;
try {
  await Promise.all(Array.from({ length: MAX_PARALLEL }, worker));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
for (const name of skipped) console.log(`- ${name} 略過：${NOT_STANDALONE[name]}`);
console.log(`\n${total - failed.length}／${total} 支通過${failed.length ? `，失敗：${failed.join("、")}` : ""}`);
process.exit(failed.length || !total ? 1 : 0);
