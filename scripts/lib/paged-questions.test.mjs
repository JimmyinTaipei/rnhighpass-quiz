import assert from "node:assert/strict";
import { test } from "node:test";
import { groupAfterPageSizeChange, groupForQuestionIndex } from "../../src/lib/paged-questions.ts";

test("題目索引以 0 起算，切到正確的分組", () => {
  assert.equal(groupForQuestionIndex(0, 10), 1);
  assert.equal(groupForQuestionIndex(9, 10), 1);
  assert.equal(groupForQuestionIndex(10, 10), 2);
  assert.equal(groupForQuestionIndex(119, 50), 3);
});

test("換每頁題數後，以原本這組的第一題換算組別", () => {
  assert.equal(groupAfterPageSizeChange(3, 20, 10), 5);
  assert.equal(groupAfterPageSizeChange(3, 10, 20), 2);
  assert.equal(groupAfterPageSizeChange(3, 20, 50), 1);
  assert.equal(groupAfterPageSizeChange(3, 50, 20), 6);
  assert.equal(groupAfterPageSizeChange(1, 50, 10), 1);
});
