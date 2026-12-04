import test from "node:test";
import assert from "node:assert/strict";
import {
  diffTables,
  kbToPdf,
  lintCell,
  normalizeCell,
  parseKbTablesInText,
  pdfToKbLines,
  splitRow,
} from "./table-merge.mjs";

const titles = new Map([
  ["sglt2i", "SGLT2 抑制劑"],
  ["sglt2i#mechanism", "作用機轉"],
]);

test("splitRow：連結裡的 | 、跳脫的 | 、程式碼裡的 | 不切", () => {
  assert.deepEqual(splitRow("| A | [[sglt2i#mechanism|作用]] | a \\| b | `x|y` |"), [
    "A",
    "[[sglt2i#mechanism|作用]]",
    "a \\| b",
    "`x|y`",
  ]);
});

test("normalizeCell：粗體、連結、空白、換行不算差異", () => {
  assert.equal(normalizeCell("**慢性 B 型肝炎**（[[sglt2i|台灣]]）", titles), normalizeCell("慢性B型肝炎（台灣）", titles));
  assert.equal(normalizeCell("[[sglt2i]]", titles), "SGLT2抑制劑");
  assert.equal(normalizeCell("[[sglt2i#mechanism]]", titles), "作用機轉");
  assert.equal(normalizeCell("甲<br>乙", titles), normalizeCell("甲\n乙", titles));
  assert.notEqual(normalizeCell("甲乙", titles), normalizeCell("甲\n乙", titles));
  assert.equal(normalizeCell("a\\|b", titles), normalizeCell("a|b", titles));
});

const md = `# 頁

  :::table{#kb-demo-1 title="示範"}

  | 項目 | 說明 |
  |:---|---|
  | **甲** | 看 [[sglt2i]] |
  | 乙 | 第一行<br>第二行 |
  :::

後文
`;

test("parseKbTablesInText：縮排的容器、表頭、列、行號", () => {
  const [t] = parseKbTablesInText(md, "/x/disease/demo.md");
  assert.equal(t.id, "kb-demo-1");
  assert.equal(t.slug, "demo");
  assert.equal(t.indent, "  ");
  assert.deepEqual(t.headers, ["項目", "說明"]);
  assert.equal(t.rows.length, 2);
  assert.equal(t.tableStart, 4);
  assert.equal(t.tableEnd, 8);
  assert.equal(t.source, null);
});

test("kbToPdf → diffTables 相同；改一個字就不同並指出位置", () => {
  const [kb] = parseKbTablesInText(md);
  const pdf = kbToPdf(kb, titles);
  assert.deepEqual(pdf.rows[0], ["**甲**", "看 SGLT2 抑制劑"]);
  assert.deepEqual(pdf.rows[1], ["乙", "第一行<br>第二行"]);
  assert.equal(diffTables(pdf, kb, titles).same, true);

  const changed = { ...pdf, rows: [pdf.rows[0], ["乙", "第一行<br>第三行"]] };
  const d = diffTables(changed, kb, titles);
  assert.equal(d.same, false);
  assert.deepEqual(d.cellDiffs.map((c) => [c.row, c.col]), [["乙", "說明"]]);
});

test("列順序不同：same 為 false，orderDiff 為 true", () => {
  const [kb] = parseKbTablesInText(md);
  const pdf = kbToPdf(kb, titles);
  const d = diffTables({ ...pdf, rows: [pdf.rows[1], pdf.rows[0]] }, kb, titles);
  assert.equal(d.same, false);
  assert.equal(d.orderDiff, true);
});

test("pdfToKbLines：文字沒變的格保留原連結與粗體，變了的格列入 changed", () => {
  const [kb] = parseKbTablesInText(md);
  const pdf = { headers: ["項目", "說明"], rows: [["甲", "看 SGLT2 抑制劑"], ["丙", "a|b"]] };
  const { lines, changed } = pdfToKbLines(pdf, kb, titles);
  assert.equal(lines[0], "  | 項目 | 說明 |");
  assert.equal(lines[1], "  |:---|---|");
  assert.equal(lines[2], "  | **甲** | 看 [[sglt2i]] |");
  assert.equal(lines[3], "  | 丙 | a\\|b |");
  assert.deepEqual(changed.map((c) => c.text), ["丙", "a|b"]);
  // 寫回後再解析，與 PDF 相同
  const text = md.split("\n");
  text.splice(kb.tableStart, kb.tableEnd - kb.tableStart, ...lines);
  const [again] = parseKbTablesInText(text.join("\n"));
  assert.equal(diffTables(pdf, again, titles).same, true);
});

test("lintCell：抓出 PDF 寫法，知識庫寫法通過", () => {
  assert.deepEqual(lintCell("**告知型**(telling/directing)"), []);
  assert.deepEqual(lintCell("**M1/R1**（低）"), []);
  assert.deepEqual(lintCell("看 [[motivation-theories#techniques|激勵(技巧)]]"), []);
  assert.deepEqual(lintCell("高任務、低關係：制訂規則"), []);
  assert.ok(lintCell("命令型 (Telling)").includes("中文和括號之間有空白"));
  assert.ok(lintCell("輕度(暫時)").includes("括號內有中文卻用半形()"));
  assert.ok(lintCell("簡稱（BSC）").includes("括號內只有英數卻用全形（）"));
  assert.ok(lintCell("意願低/缺乏信心").includes("中文之間用半形 /（改「／」）"));
  assert.ok(lintCell("特徵:能力").includes("中文旁用半形 , ; :"));
  assert.ok(lintCell("完整的一句。").includes("句尾有「。」"));
  assert.ok(lintCell("上級 ➔ 下級").includes("有 ➔（知識庫用 →）"));
});
