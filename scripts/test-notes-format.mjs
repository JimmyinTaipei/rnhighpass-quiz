import assert from "node:assert/strict";
import { normalizeHex, parseNote, plainNote, serializeNote } from "../src/lib/notes/format.ts";
import { card, contrast, readable } from "../src/lib/notes/contrast.ts";

const roundTrips = [
  "",
  "段落\n\n換行",
  "- **一**\n- {紅|二**重要**}\n{藍|三}{綠|四}",
  "# <script>alert('test')</script>",
  "# 一\n## 二\n### 三",
  "*斜體*與**粗體**，***兩者***",
  "- 一\n  * 二\n    - 三",
  "1. 一\n  1. 一之一\n2. 二",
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
  "      - 層",
]) {
  assert.equal(plainNote(s), s);
  assert.equal(parseNote(s)[0].runs[0].color, undefined);
}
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
