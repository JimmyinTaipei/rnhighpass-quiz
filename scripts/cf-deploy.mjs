#!/usr/bin/env node
// 部署拆兩步（批次 17）：上傳預覽版 → 確認後切正式
//
//   pnpm cf:upload               建置並上傳主站預覽版（不影響正式站），印出 Version ID 與預覽網址
//   pnpm cf:publish <版本 ID>    把主站正式流量 100% 切到這個版本
//   pnpm cf:rollback             列出主站最近 5 個版本與退回指令（不自動執行）
//   pnpm cf:upload:exam／cf:publish:exam <版本 ID>／cf:rollback:exam   考場站（SITE_MODE=mock、--env exam）
//
// 舊的 pnpm cf:deploy（建置＋直接上線）保留不動。流程說明見 docs/deploy-size-plan.md「部署流程」。

import { execFileSync, spawn } from "node:child_process";
import { readFileSync } from "node:fs";

const ACCOUNT_ID = "966575298a7a680846a981e76ecbf7d4";
const [command, ...rest] = process.argv.slice(2);
const exam = rest.includes("--exam");
const positional = rest.filter((a) => !a.startsWith("--"));
const site = exam ? "考場站 rnhighpass-exam" : "主站 rnhighpass-quiz";
const envArgs = exam ? ["--env", "exam"] : ["--env="];

const childEnv = {
  ...process.env,
  CLOUDFLARE_ACCOUNT_ID: process.env.CLOUDFLARE_ACCOUNT_ID ?? ACCOUNT_ID,
  // 不加會在 next build 的 TypeScript 檢查 OOM；8 GB Mac 同時跑其他東西時可自行改成 6144
  NODE_OPTIONS: process.env.NODE_OPTIONS ?? "--max-old-space-size=8192",
  ...(exam ? { SITE_MODE: "mock" } : {}),
};

// 執行指令並同步顯示輸出，回傳完整輸出文字
function run(cmd, args) {
  return new Promise((resolve, reject) => {
    console.log(`\n$ ${cmd} ${args.join(" ")}`);
    const child = spawn(cmd, args, { env: childEnv, stdio: ["inherit", "pipe", "pipe"] });
    let output = "";
    child.stdout.on("data", (d) => { output += d; process.stdout.write(d); });
    child.stderr.on("data", (d) => { output += d; process.stderr.write(d); });
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve(output) : reject(new Error(`${cmd} 結束代碼 ${code}`))));
  });
}

const seconds = (start) => ((Date.now() - start) / 1000).toFixed(0);

function gitTag() {
  const sha = execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
  const dirty = execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trim() !== "";
  return dirty ? `${sha}-dirty` : sha;
}

// Server Action 加密金鑰固定才能讓沒變的頁面每次建置都一樣（見 scripts/build-id.mjs）；
// Next 會自己讀 .env.local，這裡只檢查有沒有設，沒設照樣上傳但提醒會全部重傳
function hasActionKey() {
  if (process.env.NEXT_SERVER_ACTIONS_ENCRYPTION_KEY) return true;
  for (const file of [".env.production.local", ".env.local", ".env.production", ".env"]) {
    try {
      if (/^\s*NEXT_SERVER_ACTIONS_ENCRYPTION_KEY\s*=\s*\S/m.test(readFileSync(file, "utf8"))) return true;
    } catch {
      // 檔案不存在
    }
  }
  return false;
}

async function upload() {
  const tag = gitTag();
  if (!hasActionKey()) {
    console.warn("⚠ 沒設 NEXT_SERVER_ACTIONS_ENCRYPTION_KEY（.env.local），這次會照舊全部重傳；設定方式見 docs/deploy-size-plan.md「部署流程」");
  }
  console.log(`上傳${site}預覽版，tag=${tag}（不會切正式）`);
  const t0 = Date.now();
  await run("opennextjs-cloudflare", ["build"]);
  const buildSec = seconds(t0);
  const t1 = Date.now();
  const out = await run("opennextjs-cloudflare", ["upload", "--", `--tag=${tag}`, ...envArgs]);
  const uploadSec = seconds(t1);

  const versionId = out.match(/Worker Version ID:\s*([0-9a-f-]{36})/i)?.[1];
  const previewUrl = out.match(/Version Preview URL:\s*(\S+)/i)?.[1];
  const found = out.match(/Found (\d+) new or modified static assets? to upload/i)?.[1];
  const done = out.match(/Uploaded (\d+) files? \((\d+) already uploaded\)/i);
  const noChange = /No updated asset files to upload|No files to upload/i.test(out);

  console.log("\n────────── 上傳完成 ──────────");
  console.log(`站台：${site}`);
  console.log(`建置 ${buildSec} 秒、上傳 ${uploadSec} 秒`);
  if (done) console.log(`靜態檔：上傳 ${done[1]} 個、沒變跳過 ${done[2]} 個`);
  else if (found) console.log(`靜態檔：有變的 ${found} 個`);
  else if (noChange) console.log("靜態檔：全部沒變，沒有上傳");
  console.log(`Version ID：${versionId ?? "（沒抓到，請看上面輸出）"}`);
  console.log(`預覽網址：${previewUrl ?? "（沒抓到，請看上面輸出）"}`);
  if (versionId) {
    console.log("\n預覽確認沒問題後切正式：");
    console.log(`  pnpm cf:publish${exam ? ":exam" : ""} ${versionId}`);
  }
}

async function publish() {
  const versionId = positional[0];
  if (!versionId || !/^[0-9a-f-]{8,36}$/i.test(versionId)) {
    console.log(`用法：pnpm cf:publish${exam ? ":exam" : ""} <版本 ID>`);
    console.log(`版本 ID 是 cf:upload${exam ? ":exam" : ""} 最後印出的 Version ID；不會自動選最新版`);
    console.log(`查最近版本：pnpm cf:rollback${exam ? ":exam" : ""}`);
    process.exit(1);
  }
  console.log(`把${site}正式流量 100% 切到 ${versionId}`);
  await run("wrangler", ["versions", "deploy", `${versionId}@100`, "-y", ...envArgs]);
}

async function rollback() {
  const out = execFileSync("wrangler", ["versions", "list", "--json", ...envArgs], { env: childEnv, encoding: "utf8" });
  const versions = JSON.parse(out.slice(out.indexOf("["))).slice(-5).reverse();
  console.log(`${site}最近 5 個版本（新到舊）：`);
  for (const v of versions) {
    const tag = v.annotations?.["workers/tag"] ?? "";
    const msg = v.annotations?.["workers/message"] ?? "";
    console.log(`  ${v.id}  ${v.metadata?.created_on ?? ""}  ${tag}  ${msg}`.trimEnd());
  }
  console.log("\n目前正式版本：");
  try {
    execFileSync("wrangler", ["deployments", "status", ...envArgs], { env: childEnv, stdio: "inherit" });
  } catch {
    console.log("  （查不到，請看 Cloudflare 後台）");
  }
  console.log("\n要退回時（不會自動執行）：");
  console.log(`  pnpm cf:publish${exam ? ":exam" : ""} <要退回的版本 ID>`);
}

const commands = { upload, publish, rollback };
if (!commands[command]) {
  console.log("用法：node scripts/cf-deploy.mjs <upload|publish|rollback> [版本 ID] [--exam]");
  process.exit(1);
}
await commands[command]();
