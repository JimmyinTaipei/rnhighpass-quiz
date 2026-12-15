import assert from "node:assert/strict";
import {
  indentPrefix,
  listPrefixInfo,
  MAX_INDENT_LEVEL,
  nextListPrefix,
  normalizeHex,
  parseNote,
  parseNoteBlocks,
  plainNote,
  serializeNote,
} from "../src/lib/notes/format.ts";
import { card, contrast, readable } from "../src/lib/notes/contrast.ts";

const roundTrips = [
  "",
  "段落\n\n換行",
  "- **一**\n- {紅|二**重要**}\n{藍|三}{綠|四}",
  "# <script>alert('test')</script>",
  "# 一\n## 二\n### 三",
  "*斜體*與**粗體**，***兩者***",
  "- 一\n  * 二\n    - 三\n      - 四\n        - 五",
  "1. 一\n  1. 一之一\n    1. 一之一之一\n      1. 四層\n        1. 五層\n2. 二",
  "| 藥物 | 機轉 | 副作用 |\n| :--- | :---: | ---: |\n| **NTG** | 擴張冠狀動脈 | 頭痛 |",
  "> 引用",
  "{#1A73E8|*藍*}{#000000|黑}",
  "{#abcdef|小寫}",
  "[x](javascript:alert(1))",
  "![x](image)",
  "`**code**`",
  "| **表格** |",
  "```\n# **code**\n```",
];
for (const source of roundTrips) assert.equal(serializeNote(parseNote(source)), source);
for (const text of [
  "<img onerror=x>",
  "# <> ** {紅|",
  "****",
  "{紅|**字**}",
  "- 字",
  "\\🙂\\",
  "*".repeat(8192),
  "> 引用",
  "  - 列點",
  "1. 編號",
  "## 標題",
  "* 字",
]) {
  assert.equal(plainNote(serializeNote([{ prefix: "", runs: [{ text }] }])), text);
}
assert.equal(plainNote("**壞掉 {藍|a"), "**壞掉 {藍|a");
assert.equal(plainNote("- {綠|**粗體**}\n<>&"), "粗體\n<>&");
assert.equal(plainNote("# 一\n## 二\n### 三\n> 四\n  * 五\n    1. 六"), "一\n二\n三\n四\n五\n六");
assert.equal(plainNote("{紅|紅}{藍|藍}{綠|綠}{#AABBCC|*紫*}"), "紅藍綠紫");
assert.equal(parseNote("{紅|**字**}")[0].runs[0].color, "紅");
assert.equal(parseNote("{#123456|*字*}")[0].runs[0].italic, true);
for (const s of [
  "<script>alert(1)</script>",
  "[x](javascript:alert(1))",
  "{#GG0000|字}",
  "![*x*](link)",
  "          - 層",
]) {
  assert.equal(plainNote(s), s);
  assert.equal(parseNote(s)[0].runs[0].color, undefined);
}
// E3-0 的比較符號與編號下的子列點。
const comparison = "（pH < 7.35），且是由二氧化碳滯留（$PaCO_2$ > 45 mmHg）所引起。";
const nested = "2. 判讀\n   * **重點**說明\n   * 第二項";
for (const parse of [parseNote, text => parseNoteBlocks(text).map(block => block.line)]) {
  const [{ runs }] = parse(comparison);
  assert.equal(runs.find(run => run.math === "inline")?.text, "$PaCO_2$");
  assert.equal(runs.map(run => run.text).join(""), comparison);
  assert.equal(parse('<span title="$x$">')[0].runs.some(run => run.math), false);
  const [, first, second] = parse(nested);
  assert.equal(first.prefix, "   * ");
  assert.equal(second.prefix, "   * ");
  assert.equal(first.runs[0].bold, true);
  assert.equal(first.runs.some(run => run.italic), false);
  assert.equal(first.runs.map(run => run.text).join(""), "重點說明");
}
assert.equal(serializeNote(parseNote(nested)), nested);
assert.deepEqual(listPrefixInfo("   * "), { level: 1, kind: "bullet", marker: "*" });
// 多層縮排（Tab / Shift+Tab）與有序清單 Enter 遞增測試
assert.equal(MAX_INDENT_LEVEL, 4);
assert.deepEqual(listPrefixInfo("      2. "), { level: 3, kind: "ordered", marker: "2." });
assert.deepEqual(listPrefixInfo("        - "), { level: 4, kind: "bullet", marker: "-" });
assert.equal(listPrefixInfo("# "), null);
assert.equal(indentPrefix("- ", 1), "  - ");
assert.equal(indentPrefix("  - ", 1), "    - ");
assert.equal(indentPrefix("    - ", 1), "      - ");
assert.equal(indentPrefix("      - ", 1), "        - ");
assert.equal(indentPrefix("        - ", 1), "        - ");
assert.equal(indentPrefix("        2. ", -1), "      2. ");
assert.equal(indentPrefix("2. ", -1), "2. ");
assert.equal(nextListPrefix("1. "), "2. ");
assert.equal(nextListPrefix("2. "), "3. ");
assert.equal(nextListPrefix("    1. "), "    2. ");
assert.equal(nextListPrefix("  - "), "  - ");
assert.equal(nextListPrefix("## "), "");
assert.equal(nextListPrefix("> "), "> ");

// Markdown 表格閱讀端解析（標準表格、對齊、行內樣式、跳脫、安全、圍欄內不解析）
const mdTable = [
  "比較重點：",
  "| 項目 | **機轉** | 數值 |",
  "| :--- | :---: | ---: |",
  "| A\\|B | {紅|抑制}<br>第二行 | *10* |",
  "| <script>x</script> | 一般 |",
].join("\n");
assert.equal(serializeNote(parseNote(mdTable)), mdTable);
const blocks = parseNoteBlocks(mdTable);
assert.equal(blocks.length, 2);
assert.equal(blocks[0].kind, "line");
assert.equal(blocks[1].kind, "table");
if (blocks[1].kind === "table") {
  assert.deepEqual(blocks[1].table.alignments, ["left", "center", "right"]);
  assert.equal(blocks[1].table.headers.length, 3);
  assert.equal(blocks[1].table.headers[1][0].bold, true);
  assert.equal(blocks[1].table.rows.length, 2);
  assert.equal(blocks[1].table.rows[0][0][0].text, "A|B");
  assert.equal(blocks[1].table.rows[0][1][0].color, "紅");
  assert.equal(blocks[1].table.rows[0][1][1].text, "\n第二行");
  assert.equal(blocks[1].table.rows[0][2][0].italic, true);
  assert.equal(blocks[1].table.rows[1][0].map((r) => r.text).join(""), "<script>x</script>");
  assert.deepEqual(blocks[1].table.rows[1][2], []);
}
// 單行管線（沒有分隔列）與程式碼框內管線不誤判為表格
assert.equal(parseNoteBlocks("| **單行** |").every((b) => b.kind === "line"), true);
assert.equal(
  parseNoteBlocks("```\n| A | B |\n|---|---|\n| 1 | 2 |\n```").every((b) => b.kind === "line"),
  true,
);
assert.equal(normalizeHex("#aB0"), "#AABB00");
assert.equal(normalizeHex("#1a73e8"), "#1A73E8");
for (const s of ["123456", "#1234", "#12Z", "#AABBCCDD", ""]) assert.equal(normalizeHex(s), undefined);
for (const hex of ["#000000", "#FFFF00", "#1A73E8"]) {
  for (const theme of ["light", "dark"]) {
    const result = readable(hex, theme);
    const ratio = contrast(result, card[theme]);
    assert(ratio >= 4.5);
    if (contrast(hex, card[theme]) >= 4.5) assert.equal(result, hex);
    console.log(theme, hex, result, ratio.toFixed(4));
  }
}
console.log("format, literal text and contrast passed");

// 原文中的筆記語法必須保留字面，不可把引用轉成格式指令。
for (const text of ["摘要 1", "**原文**", "{紅|原文}", "HCO₃⁻ 22–26"]) {
  const draft = serializeNote([{ prefix: "> ", runs: [{ text }] }]) + "\n";
  const lines = parseNote(draft);
  assert.equal(lines[0].prefix, "> ");
  assert.equal(plainNote(draft), text + "\n");
  assert.equal(lines[1].prefix, "");
}
