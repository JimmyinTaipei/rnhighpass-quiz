#!/usr/bin/env node
// UI system 護欄(docs/ui-system.md 第六節、docs/specs/ui-system.md 第六節)。
// 掃 src/**/*.tsx，統計沒有用 token 的寫法，和 scripts/ui-baseline.json 比：任何一項增加就失敗。
//
//   node scripts/check-ui.mjs            比對基準(部署前、每個 UI PR 都跑)
//   node scripts/check-ui.mjs --update   數字減少後，把基準更新成目前的值
//   node scripts/check-ui.mjs --files hex  列出某一項的出處(項目代號見下方 RULES)
//
// 排除歷年考題模擬(刻意仿考選部介面，不套 UI system)與 /dev 展示頁(要並排示範舊寫法)。

import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const SRC = join(ROOT, "src");
const BASELINE = join(ROOT, "scripts", "ui-baseline.json");
const EXCLUDE = ["src/components/mock-exam/", "src/app/(exam)/", "src/components/dev/", "src/app/(site)/dev/"];

const PALETTE = "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const PREFIX = "bg|text|border(?:-[trblxyse])?|ring|ring-offset|from|via|to|fill|stroke|outline|decoration|divide|shadow|accent|caret|placeholder";

/** 每一項：代號、說明、正規式(全域比對) */
const RULES = [
  { id: "hex", label: ".tsx 內的色碼", re: /(?<![&\w])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g },
  { id: "arbitraryText", label: "任意字級 text-[…]", re: /(?<![\w-])text-\[(?:length:)?[\d.]+(?:px|rem|em)?\]/g },
  { id: "defaultText", label: "Tailwind 預設字級(text-xs／sm／lg／xl…)", re: /(?<![\w-])text-(?:xs|sm|lg|xl|[2-9]xl)(?![\w-])/g },
  { id: "defaultRadius", label: "預設或任意圓角(rounded、rounded-md、rounded-[…]…)", re: /(?<![\w-])rounded(?:-(?:[tblr]|[tb][lr]|[se]|s[se]|e[se]))?(?:(?:-(?:xs|sm|md|lg|xl|2xl|3xl|4xl))?(?![\w-])|-\[[^\]]+\])/g },
  { id: "shadow", label: "shadow-*(不含 shadow-pop、shadow-none)", re: /(?<![\w-])shadow(?:-(?:2xs|xs|sm|md|lg|xl|2xl|inner))?(?:(?![\w-])|-\[[^\]]+\])/g },
  { id: "palette", label: "Tailwind 預設色盤(含 white、black)", re: new RegExp(`(?<![\\w-])(?:${PREFIX})-(?:(?:${PALETTE})-\\d{2,3}|white|black)(?![\\w-])`, "g") },
  { id: "hardcodedBW", label: "寫死白底／黑字(bg-white、text-black)", re: /(?<![\w-])(?:bg-white|text-black)(?![\w-])/g },
  { id: "pill", label: "引用 src/lib/ui.ts 的按鈕字串", re: /(?<![\w-])(?:pillGray|pillTint|pillSubjectSoft|pillSubject|buttonLarge)(?![\w-])/g, skipImports: true },
  { id: "clickDiv", label: "<div onClick>、<span onClick>", re: /<(?:div|span)\b[^>]*?\sonClick=/g },
];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith(".tsx")) out.push(p);
  }
  return out;
}

function count() {
  const totals = Object.fromEntries(RULES.map((r) => [r.id, 0]));
  const where = Object.fromEntries(RULES.map((r) => [r.id, []]));
  for (const file of walk(SRC)) {
    const rel = relative(ROOT, file).split(sep).join("/");
    if (EXCLUDE.some((e) => rel.startsWith(e))) continue;
    const text = readFileSync(file, "utf8");
    for (const rule of RULES) {
      const body = rule.skipImports ? text.replace(/^import[^;]*;$/gm, "") : text;
      for (const m of body.matchAll(rule.re)) {
        totals[rule.id]++;
        const line = body.slice(0, m.index).split("\n").length;
        where[rule.id].push(`${rel}:${line}  ${m[0]}`);
      }
    }
  }
  return { totals, where };
}

const args = process.argv.slice(2);
const { totals, where } = count();

if (args[0] === "--files") {
  const id = args[1];
  if (!where[id]) {
    console.error(`沒有這一項：${id}。可用：${RULES.map((r) => r.id).join("、")}`);
    process.exit(2);
  }
  console.log(where[id].join("\n"));
  process.exit(0);
}

if (args[0] === "--update") {
  writeFileSync(BASELINE, JSON.stringify({ updated: new Date().toISOString().slice(0, 10), counts: totals }, null, 2) + "\n");
  console.log("已更新 scripts/ui-baseline.json");
  for (const r of RULES) console.log(`  ${String(totals[r.id]).padStart(5)}  ${r.label}`);
  process.exit(0);
}

let baseline;
try {
  baseline = JSON.parse(readFileSync(BASELINE, "utf8")).counts;
} catch {
  console.error("找不到 scripts/ui-baseline.json，先跑 node scripts/check-ui.mjs --update 建立基準");
  process.exit(2);
}

let failed = false;
let lowered = false;
console.log("UI system 護欄(目前／基準)");
for (const r of RULES) {
  const now = totals[r.id];
  const base = baseline[r.id] ?? 0;
  const mark = now > base ? "✗ 增加" : now < base ? "↓ 減少" : "";
  if (now > base) failed = true;
  if (now < base) lowered = true;
  console.log(`  ${String(now).padStart(5)} / ${String(base).padEnd(5)} ${r.label} ${mark}`);
}
if (failed) {
  console.error("\n有項目比基準多：改用 token 與 src/components/ui/ 的元件(docs/ui-system.md)。出處：node scripts/check-ui.mjs --files <代號>");
  process.exit(1);
}
if (lowered) console.log("\n有項目減少了，跑 node scripts/check-ui.mjs --update 更新基準");
else console.log("\n沒有增加");
