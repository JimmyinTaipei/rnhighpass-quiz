import assert from "node:assert/strict";
import { noteQuestionTitle } from "../src/lib/question-label.ts";

assert.equal(noteQuestionTitle("113-2_MS_012", "113-2-內外-12"), "113-2 內外 第 12 題");
assert.equal(noteQuestionTitle("106-2_makeup_BM_034", "106-2-補考-基醫-34"), "106-2 補考 基醫 第 34 題");
assert.equal(noteQuestionTitle("113-2_MS_012"), "113-2_MS_012");
assert.equal(noteQuestionTitle("missing", "格式不明"), "missing");
console.log("notes titles: 4 checks passed");
