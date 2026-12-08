#!/usr/bin/env node
// 列出 .open-next/assets 底下每個檔案的路徑與 SHA-256，或比較兩份清單（批次 17）
//
// 產生清單：node scripts/asset-manifest.mjs [--dir .open-next/assets] [--no-cache] --out /tmp/a.json
//   （預設會把 .open-next/cache 也當成 cdn-cgi/_next_cache/ 列入，因為 upload 時會一起上傳）
// 比較清單：node scripts/asset-manifest.mjs --diff /tmp/a.json /tmp/b.json [--examples 3] [--list]
//
// 清單請放在 .open-next 外面（例如 /tmp），下次 build 會清掉 .open-next

import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};

async function walk(dir, base = dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, base, out);
    else if (entry.isFile()) out.push(path.relative(base, full).split(path.sep).join("/"));
  }
  return out;
}

// 分組：依批次 17 規格的類型
function groupOf(file) {
  if (file.startsWith("_next/static/")) {
    if (file.endsWith(".js")) return "_next/static js";
    if (file.endsWith(".css")) return "_next/static css";
    return "_next/static 其他";
  }
  if (file.startsWith("cdn-cgi/_next_cache/")) {
    if (file.endsWith(".cache")) return "預產生頁快取 .cache";
    return "預產生頁快取 其他";
  }
  if (file.endsWith(".html")) return ".html";
  if (file.endsWith(".rsc") || file.endsWith(".txt")) return ".rsc／.txt";
  if (file.startsWith("content-data/")) return "content-data";
  if (file.startsWith("knowledge-data/")) return "knowledge-data";
  if (file.endsWith(".json")) return "其他 json";
  if (/\.(png|jpe?g|gif|webp|avif|svg|ico)$/i.test(file)) return "圖片";
  return "其他";
}

async function makeManifest() {
  const dir = path.resolve(opt("--dir", ".open-next/assets"));
  const outFile = opt("--out");
  if (!outFile) {
    console.error("缺少 --out <檔案>");
    process.exit(1);
  }
  const sources = (await walk(dir)).map((f) => [f, path.join(dir, f)]);
  // 預產生頁快取在 build 時放在 .open-next/cache，upload／deploy 時 OpenNext 才複製到
  // assets/cdn-cgi/_next_cache（populate-cache.js），所以這裡照同樣路徑一起列入
  const cacheDir = path.resolve(opt("--cache-dir", path.join(path.dirname(dir), "cache")));
  if (!args.includes("--no-cache")) {
    try {
      for (const f of await walk(cacheDir)) sources.push([`cdn-cgi/_next_cache/${f}`, path.join(cacheDir, f)]);
    } catch {
      // 沒有 .open-next/cache
    }
  }
  // upload 之後 assets/cdn-cgi 已經有同一批檔案，同路徑只算一次
  const unique = [...new Map(sources).entries()].sort((x, y) => (x[0] < y[0] ? -1 : 1));
  sources.length = 0;
  sources.push(...unique);
  const files = sources.map(([f]) => f);
  const manifest = {};
  for (const [f, full] of sources) {
    manifest[f] = createHash("sha256").update(await readFile(full)).digest("hex");
  }
  let buildId = null;
  try {
    buildId = (await readFile(path.join(dir, "BUILD_ID"), "utf8")).trim();
  } catch {
    // 沒有 BUILD_ID
  }
  await writeFile(outFile, JSON.stringify({ dir, buildId, createdAt: new Date().toISOString(), files: manifest }, null, 1));
  console.log(`${files.length} 個檔案 → ${outFile}`);
}

async function diffManifests() {
  const i = args.indexOf("--diff");
  const [aFile, bFile] = [args[i + 1], args[i + 2]];
  const examples = Number(opt("--examples", 3));
  // 路徑裡的 build ID 換成 <BUILD_ID> 再對應，才看得出「同一頁內容有沒有變」
  const load = async (file) => {
    const m = JSON.parse(await readFile(file, "utf8"));
    const norm = (f) => (m.buildId ? f.split("/").map((s) => (s === m.buildId ? "<BUILD_ID>" : s)).join("/") : f);
    return { buildId: m.buildId, files: Object.fromEntries(Object.entries(m.files).map(([f, h]) => [norm(f), h])) };
  };
  const ma = await load(aFile);
  const mb = await load(bFile);
  const a = ma.files;
  const b = mb.files;
  // Cloudflare 依內容雜湊判斷要不要上傳（與路徑無關），所以另外算 B 有幾個內容在 A 裡沒出現過
  const aHashes = new Set(Object.values(a));
  const newContents = Object.values(b).filter((h) => !aHashes.has(h)).length;
  const groups = new Map();
  const bump = (file, key) => {
    const g = groupOf(file);
    if (!groups.has(g)) groups.set(g, { total: 0, changed: 0, added: 0, removed: 0, ex: [] });
    const s = groups.get(g);
    if (key === "total") s.total++;
    else {
      s[key]++;
      if (s.ex.length < examples) s.ex.push(key === "changed" ? file : `${file}（${key === "added" ? "新增" : "刪除"}）`);
    }
  };
  const changedFiles = [];
  for (const f of Object.keys(b)) {
    bump(f, "total");
    if (!(f in a)) { bump(f, "added"); changedFiles.push(f); }
    else if (a[f] !== b[f]) { bump(f, "changed"); changedFiles.push(f); }
  }
  for (const f of Object.keys(a)) if (!(f in b)) { bump(f, "removed"); changedFiles.push(f); }

  const rows = [...groups.entries()].sort((x, y) => y[1].total - x[1].total);
  const sum = rows.reduce((t, [, s]) => ({ total: t.total + s.total, changed: t.changed + s.changed, added: t.added + s.added, removed: t.removed + s.removed }), { total: 0, changed: 0, added: 0, removed: 0 });
  console.log(`A：${Object.keys(a).length} 檔（build ID ${ma.buildId}）　B：${Object.keys(b).length} 檔（build ID ${mb.buildId}）`);
  console.log(`B 的內容在 A 裡沒出現過（≈ 上傳時要真的傳的檔數）：${newContents}`);
  console.log(`不同：${sum.changed + sum.added + sum.removed}（內容不同 ${sum.changed}、新增 ${sum.added}、刪除 ${sum.removed}）\n`);
  console.log("| 類型 | B 檔數 | 內容不同 | 新增 | 刪除 | 例子 |");
  console.log("|---|---:|---:|---:|---:|---|");
  for (const [g, s] of rows) {
    console.log(`| ${g} | ${s.total} | ${s.changed} | ${s.added} | ${s.removed} | ${s.ex.map((e) => `\`${e}\``).join("<br>")} |`);
  }
  if (args.includes("--list")) {
    console.log("\n不同的檔案：");
    for (const f of changedFiles.sort()) console.log(f);
  }
}

if (args.includes("--diff")) await diffManifests();
else await makeManifest();
