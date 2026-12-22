#!/usr/bin/env node
/**
 * 匯出「題庫詳解審查包」給網頁版 Gemini（Muse 操作），只讀題庫、不改內容。
 * 範圍：還沒被選進章節精選題的題目，扣掉第 107 節已列的題；由新年度往舊年度排，中途停下也先查到近年題。
 * 用法：node scripts/export-sol-review-pack.mjs [每包題數=80]
 * 補漏：加 --rest，只匯出還沒進任何一包的題（扣掉第 107 節已修的），編號接在現有的後面，不動舊檔。
 * 輸出：../工作文件/審核包/詳解/詳解-<序號>-<年度範圍>.md 與 清單.json
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const rest = process.argv.includes("--rest");
const size = Number(process.argv.slice(2).find(a => !a.startsWith("--")) ?? 80);
if (!Number.isInteger(size) || size < 20 || size > 200) throw new Error("每包題數要在 20～200");
const ID = /\d{3}-\d(?:_makeup)?_[A-Z]{2}_\d+/g;
const out = path.resolve(root, "../工作文件/審核包/詳解");
if (!rest && fs.existsSync(out) && fs.readdirSync(out).length) throw new Error(`${out} 已有檔案，先確認再重產`);

function jsonFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? jsonFiles(p) : e.name.endsWith(".json") ? [p] : [];
  });
}
const questions = new Map();
function collect(node) {
  if (Array.isArray(node)) return node.forEach(collect);
  if (!node || typeof node !== "object") return;
  if (typeof node.id === "string" && "explanation_text" in node && "stem" in node) questions.set(node.id, node);
  Object.values(node).forEach(collect);
}
jsonFiles(path.join(root, "public/content-data")).forEach(f => collect(JSON.parse(fs.readFileSync(f, "utf8"))));

const skip = new Set();
const addIds = f => (fs.readFileSync(f, "utf8").match(ID) ?? []).forEach(id => skip.add(id));
const oldPacks = rest ? fs.readdirSync(out).filter(f => /^詳解-\d+-.*\.md$/.test(f)) : [];
if (rest) {
  for (const f of oldPacks)
    for (const m of fs.readFileSync(path.join(out, f), "utf8").matchAll(/^## (\d{3}-\d(?:_makeup)?_[A-Z]{2}_\d+)/gm)) skip.add(m[1]);
} else jsonFiles(path.join(root, "content/chapter-reading")).forEach(addIds);
const known = new Set(fs.readFileSync(path.join(root, "docs/specs/reports/sol-fix-list-107.md"), "utf8").match(ID));

const list = [...questions.values()].filter(q => !skip.has(q.id) && !known.has(q.id));
// 新梯次在前；同梯次依科目、題號，讓承前題的題組留在一起
const [sitting, num] = [q => q.id.split("_")[0], q => Number(q.id.split("_").at(-1))];
const paper = q => q.id.replace(/_\d+$/, "");
list.sort((a, b) => sitting(b).localeCompare(sitting(a)) || paper(a).localeCompare(paper(b)) || num(a) - num(b));

const line = (label, value) => (value ? `${label}：${String(value).trim()}\n` : "");
function render(q) {
  const picture = q.images?.length || /[下附]圖|如圖/.test(q.stem) ? "（有附圖，圖不在檔內）" : "";
  return `## ${q.id}${picture}\n題幹：${q.stem}\n` +
    ["a", "b", "c", "d"].map(k => `(${k.toUpperCase()}) ${q["option_" + k] ?? ""}`).join("\n") +
    `\n公布答案：${q.answer}\n` + line("考點", q.key_point) + line("正解說明", q.correct_reason) +
    line("其他選項", q.wrong_options_reason) + line("延伸提醒與備註", q.extra_notes) +
    (q.correct_reason ? "" : line("詳解", q.explanation_text));
}
fs.mkdirSync(out, { recursive: true });
const index = rest ? JSON.parse(fs.readFileSync(path.join(out, "清單.json"), "utf8")) : [];
if (rest && index.length !== oldPacks.length) throw new Error("清單.json 與現有包數不一致");
for (let i = 0; i < list.length; i += size) {
  const part = list.slice(i, i + size);
  const years = [part[0], part.at(-1)].map(q => sitting(q));
  const file = `詳解-${String(index.length + 1).padStart(2, "0")}-${years[0]}至${years[1]}.md`;
  const body = `# ${file.replace(".md", "")}（共 ${part.length} 題）\n\n${part.map(render).join("\n")}`;
  fs.writeFileSync(path.join(out, file), body);
  index.push({ file, count: part.length, chars: body.length, ids: part.map(q => q.id) });
}
fs.writeFileSync(path.join(out, "清單.json"), JSON.stringify(index, null, 1));
console.log(`題庫 ${questions.size}、已在精選 ${[...questions.keys()].filter(id => skip.has(id)).length}、107 另外扣 ${[...known].filter(id => questions.has(id) && !skip.has(id)).length}、匯出 ${list.length} 題 ${index.length} 包`);
const byYear = {};
for (const q of list) byYear[q.id.slice(0, 3)] = (byYear[q.id.slice(0, 3)] ?? 0) + 1;
console.log(byYear, "每包字數", Math.min(...index.map(x => x.chars)), "～", Math.max(...index.map(x => x.chars)));
