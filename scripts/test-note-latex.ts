import assert from "node:assert/strict";
import { renderToString } from "katex";

// Node 22 --experimental-strip-types，不從網站或資料庫讀資料。
const path = "../src/lib/notes/format.ts";
const { parseNote, parseNoteBlocks, mathText, notePreview, serializeNote, escapeOutsideMath }:
  typeof import("../src/lib/notes/format") = await import(path);

const cases = [
  ["$TXA_2$", "inline"], ["$PGI_2$", "inline"], ["$Ca^{2+}$", "inline"],
  ["$HCO_3^-$", "inline"], ["$PaCO_2$", "inline"], ["$\\frac{1}{2}$", "inline"],
  ["$$K^+ > 5.5$$", "display"], ["NT$300", "text"], ["$300", "text"],
  ["價格 $5 和 $10", "text"], ["\\$", "escape"],
  ["$\\frac{1$", "error"], ["$", "text"], ["$ x$", "text"], ["$x $", "text"],
] as const;

for (const [input, kind] of cases) {
  const lines = parseNote(input);
  assert.equal(serializeNote(lines), input);
  const equations = lines[0].runs.filter(r => r.math);
  if (kind === "text" || kind === "escape") {
    assert.equal(equations.length, 0);
    assert.equal(notePreview(input), kind === "escape" ? "$" : input);
  } else {
    assert.equal(equations.length, 1);
    const run = equations[0];
    assert.equal(run.math, kind === "display" ? "display" : "inline");
    const tex = mathText(run);
    assert.equal(notePreview(input), tex);
    const html = renderToString(tex, { throwOnError: false, trust: false, displayMode: run.math === "display" });
    assert.equal(html.includes("katex-error"), kind === "error");
    assert.equal(html.includes("katex-display"), kind === "display");
    assert.equal(escapeOutsideMath(input, () => ""), input);
  }
  console.log(input, kind);
}
assert.equal(notePreview("**$TXA_2$**"), "TXA_2");
assert.equal(notePreview("```\n$x$\n```"), "```\n$x$\n```");
assert.equal(notePreview("| 指標 |\n| --- |\n| $Ca^{2+}$ |"), "指標\nCa^{2+}");
assert.equal(parseNoteBlocks("**$a*b$**")[0].kind, "line");
assert.equal(parseNote("**$a*b$**")[0].runs[0].bold, true);
assert.equal(escapeOutsideMath("$<img>$", t => t.replaceAll("<", "&lt;")), "$&lt;img>$");
console.log(cases.length, "samples passed");

const wrapped = "`$H^+$`、$CO_2$、`code`";
assert.equal(serializeNote(parseNote(wrapped)), wrapped);
assert.equal(notePreview(wrapped), "H^+、CO_2、`code`");
for (const literal of ["`price $x$`", "`$x$ $y$`", "`$$x$$`", "```\n`$x$`\n```"]) {
  assert.equal(notePreview(literal), literal);
}
