#!/usr/bin/env node
// C2 表格合併驗收(docs/archive/specs-2026-12/table-merge-playbook.md 第五節)
//
//   node scripts/table-merge-accept.mjs --subject 07_內外     驗一個科目
//   node scripts/table-merge-accept.mjs --all                 驗對照表裡出現過的所有科目
//   加 --no-build 略過 build-knowledge 與工作區檢查(只想快速看對照表與表格時)
//
// 失敗(✗)要修到 0 才算完成；警告(△)寫進該科的回報，不擋驗收。結束碼：有失敗 1、否則 0

import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import {
  CHAPTER_ROOT,
  PAIRS_PATH,
  QUIZ_ROOT,
  SNAPSHOT_DIR,
  WORK_DIR,
  loadKbTables,
  loadLedger,
  lintCell,
  loadPdfTables,
} from "./lib/table-merge.mjs";

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? (args[i + 1] ?? true) : null;
};
const FINAL = new Set(["merged", "rejected", "keep"]);
const CJK = "\\u3400-\\u9fff";

const ledger = loadLedger();
const pdfTables = loadPdfTables();
const kbTables = loadKbTables();
const subjects = flag("--all")
  ? [...new Set(ledger.pairs.map((p) => pdfTables.get(p.pdf)?.subject).filter(Boolean))].sort()
  : [flag("--subject") || die("用法：--subject 07_內外 或 --all")];
const runBuild = !args.includes("--no-build");

function die(msg) {
  console.error(msg);
  process.exit(2);
}

const fails = [];
const warns = [];
const fail = (where, msg) => fails.push(`${where}：${msg}`);
const warn = (where, msg) => warns.push(`${where}：${msg}`);

function lintKbTable(where, k) {
  const seen = new Map();
  const cells = [...k.headers.map((c) => ["表頭", c]), ...k.rows.flatMap((r, i) => r.map((c) => [`第 ${i + 1} 列`, c]))];
  for (const [pos, c] of cells) {
    for (const p of lintCell(c)) {
      if (!seen.has(p)) seen.set(p, []);
      seen.get(p).push(`${pos}「${c.length > 24 ? `${c.slice(0, 24)}…` : c}」`);
    }
  }
  for (const [p, list] of seen) fail(where, `${p}：${list.slice(0, 3).join("、")}${list.length > 3 ? ` 等 ${list.length} 格` : ""}`);
  if (new RegExp(`[${CJK}] [${CJK}]`).test(cells.map((c) => c[1]).join("|"))) warn(where, "中文字之間有空白（PDF 常見的「A 且 B」寫法），確認是否要拿掉");
}

const fixLog = fs.existsSync(path.join(CHAPTER_ROOT, "analysis/題目修正紀錄.md"))
  ? fs.readFileSync(path.join(CHAPTER_ROOT, "analysis/題目修正紀錄.md"), "utf8")
  : "";

for (const subject of subjects) {
  const tables = [...pdfTables.entries()].filter(([, p]) => p.subject === subject);
  if (!tables.length) die(`找不到科目 ${subject} 的 PDF 表`);
  const counts = {};
  for (const [id, p] of tables) {
    const pair = ledger.pairs.find((x) => x.pdf === id);
    const where = `${subject}/${id}`;
    // 1. 每張 PDF 表都有最終狀態
    if (!pair) {
      fail(where, "對照表沒有這張表（沒有候選也要記 keep＋reason）");
      continue;
    }
    counts[pair.status] = (counts[pair.status] ?? 0) + 1;
    if (!FINAL.has(pair.status)) {
      fail(where, `狀態是 ${pair.status}，要做完變成 merged／rejected／keep`);
      continue;
    }
    if (pair.status !== "merged") {
      if (!pair.reason?.trim()) fail(where, `${pair.status} 要寫 reason（為什麼不合併）`);
      if (pair.status === "rejected" && pair.kb && !kbTables.has(pair.kb)) fail(where, `rejected 對到的網頁表 ${pair.kb} 不存在`);
      if (pair.review) warn(where, `標了 review：${pair.review === true ? "" : pair.review}`);
      continue;
    }
    // 2. merged 的欄位
    if (!pair.note?.trim()) fail(where, "merged 要寫 note（做了什麼調整、刪了什麼）");
    if (!["kb", "pdf"].includes(pair.primary)) fail(where, `primary 要是 kb 或 pdf：${pair.primary}`);
    if (pair.review) warn(where, `標了 review：${pair.review === true ? "" : pair.review}`);
    const k = kbTables.get(pair.kb);
    if (!k) {
      fail(where, `對到的網頁表 ${pair.kb} 不存在`);
      continue;
    }
    // 3. 快照與題目
    const snapFile = path.join(SNAPSHOT_DIR, `${id}.json`);
    if (!fs.existsSync(snapFile)) fail(where, "沒有合併前快照（要用 apply --write 寫入，不要手改 JSON）");
    else {
      const snap = JSON.parse(fs.readFileSync(snapFile, "utf8"));
      if (snap.pdf.table_id !== p.data.table_id) fail(where, "table_id 被改了");
      const before = new Set(snap.pdf.apply_to_ids ?? []);
      const after = new Set(p.data.apply_to_ids ?? []);
      const added = [...after].filter((q) => !before.has(q));
      const removed = [...before].filter((q) => !after.has(q));
      if (added.length) warn(where, `apply_to_ids 新增 ${added.join("、")}（確認題目檔的 table: 欄位也有加）`);
      for (const q of removed) if (!fixLog.includes(q)) fail(where, `apply_to_ids 移除了 ${q}，但 analysis/題目修正紀錄.md 沒有記錄`);
    }
    if (!(p.data.apply_to_ids ?? []).length) warn(where, "apply_to_ids 是空的：這張 PDF 表沒有題目會用到");
    // 4. 表格形狀與寫作規則
    const cols = k.headers.length;
    if (cols > 5) warn(where, `${cols} 欄，PDF 版面可能太擠，重出 PDF 時抽看`);
    if (k.rows.length > 16) warn(where, `${k.rows.length} 列，PDF 可能跨頁`);
    if (k.rows.some((r) => r.length !== cols)) fail(where, "網頁表有列的格數和表頭不同");
    lintKbTable(`${where} ↔ ${k.id}`, k);
  }
  console.log(`${subject}：${tables.length} 張 PDF 表｜${Object.entries(counts).map(([s, n]) => `${s} ${n}`).join("、") || "沒有記錄"}`);
}

// 5. 逐格一致(全站)
const chk = spawnSync(process.execPath, [path.join(QUIZ_ROOT, "scripts/table-merge.mjs"), "check"], { encoding: "utf8" });
if (chk.status !== 0) fail("check", (chk.stderr || chk.stdout).trim());

// 6. table-pairs.json 是最新的
const expected = {};
for (const p of ledger.pairs) {
  if (p.status !== "merged") continue;
  expected[p.pdf] = { kb: p.kb, primary: p.primary, questions: pdfTables.get(p.pdf)?.data?.apply_to_ids?.length ?? 0 };
}
const actual = fs.existsSync(PAIRS_PATH) ? JSON.parse(fs.readFileSync(PAIRS_PATH, "utf8")) : {};
if (JSON.stringify(expected) !== JSON.stringify(actual)) fail("table-pairs.json", "和對照表不一致，跑 node scripts/table-merge.mjs pairs");

// 7. 對照報告存在
for (const s of subjects) {
  if (!fs.existsSync(path.join(WORK_DIR, `report-${s}.html`))) fail(s, `沒有對照報告，跑 node scripts/table-merge.mjs report --subject ${s}`);
}

// 8. 建置與工作區
if (runBuild) {
  const build = spawnSync(process.execPath, [path.join(QUIZ_ROOT, "scripts/build-knowledge.mjs")], { cwd: QUIZ_ROOT, encoding: "utf8" });
  if (build.status !== 0) fail("build-knowledge", (build.stderr || build.stdout).trim().split("\n").slice(-5).join(" / "));
  const test = spawnSync(process.execPath, ["--test", path.join(QUIZ_ROOT, "scripts/lib/table-merge.test.mjs")], { encoding: "utf8" });
  if (test.status !== 0) fail("單元測試", "node --test scripts/lib/table-merge.test.mjs 沒過");
  for (const [name, root] of [["rnhighpass-quiz", QUIZ_ROOT], ["多保命護理分章", CHAPTER_ROOT]]) {
    const dirty = execFileSync("git", ["status", "--porcelain", "--", ...(name === "rnhighpass-quiz" ? ["content", "public/knowledge-data", "src/data", "scripts"] : ["tables", "analysis/table-merge", "analysis/題目修正紀錄.md"])], { cwd: root, encoding: "utf8" }).trim();
    if (dirty) fail(name, `有沒 commit 的變更（重新建置後才出現的代表忘了跑 build-knowledge 或 pairs）：\n    ${dirty.split("\n").slice(0, 8).join("\n    ")}`);
  }
}

console.log("");
for (const w of warns) console.log(`△ ${w}`);
for (const f of fails) console.log(`✗ ${f}`);
console.log(`\n${fails.length ? "✗ 驗收沒過" : "✓ 驗收通過"}：失敗 ${fails.length}、警告 ${warns.length}`);
process.exit(fails.length ? 1 : 0);
