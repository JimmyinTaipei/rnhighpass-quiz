import assert from "node:assert/strict";
import { test } from "node:test";
import { getTopDiseaseTags } from "../../src/lib/content/disease-tags.ts";

test("依完整題數排序，同題數依繁體中文名稱，最後取前 N 個", () => {
  const byTag = {
    癌症: ["1", "2"],
    糖尿病: ["1", "2", "3"],
    高血壓: ["1", "2"],
    失眠: ["1"],
  };

  assert.deepEqual(getTopDiseaseTags(byTag, 3), [
    { tag: "糖尿病", questionCount: 3 },
    { tag: "高血壓", questionCount: 2 },
    { tag: "癌症", questionCount: 2 },
  ]);
  assert.deepEqual(getTopDiseaseTags(byTag, 0), []);
  assert.deepEqual(getTopDiseaseTags({}, 30), []);
});

test("上限大於標籤數時保留完整結果", () => {
  assert.deepEqual(getTopDiseaseTags({ 失眠: ["1"] }, 30), [
    { tag: "失眠", questionCount: 1 },
  ]);
});
