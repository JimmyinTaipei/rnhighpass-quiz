import assert from "node:assert/strict";
import { parseNote, plainNote, serializeNote } from "../src/lib/notes/format.ts";

for (const source of ["", "段落\n\n換行", "- **一**\n- {紅|二**重要**}\n{藍|三}{綠|四}", "# <script>alert('test')</script>"]) {
  assert.equal(serializeNote(parseNote(source)), source);
}
for (const text of ["<img onerror=x>", "# <> ** {紅|", "****", "{紅|**字**}", "- 字", "\\🙂\\", "*".repeat(8192)]) {
  assert.equal(plainNote(serializeNote([{ bullet: false, runs: [{ text }] }])), text);
}
assert.equal(plainNote("**壞掉 {藍|a"), "**壞掉 {藍|a");
assert.equal(plainNote("- {綠|**粗體**}\n<>&"), "粗體\n<>&");
console.log("format: 13 checks passed");
