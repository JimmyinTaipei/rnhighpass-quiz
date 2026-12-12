import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

// Node 原生 TypeScript 載入器需要補上 Next 專案內相對匯入的副檔名。
const hooks = registerHooks({
  resolve(specifier, context, next) {
    return next(/^\.\/[\w-]+$/.test(specifier) ? specifier + ".ts" : specifier, context);
  },
});
const { diseaseQuestionSets, diseaseShow, sortDiseaseQuestions } = await import("../../src/lib/disease-filter.ts");
hooks.deregister();

const q = (id, exam_sitting, question_no, is_makeup = false) => ({ id, exam_sitting, question_no, is_makeup });
const questions = [q("a", "106-2", 2), q("b", "106-2", 1), q("c", "106-2", 8, true), q("d", "107-1", 4)];
const statuses = { a: "wrong", b: "correct", d: "wrong" };
const ids = (items) => items.map((item) => item.id);

test("分段按最近一次對錯計算，沒紀錄才算沒做過", () => {
  const sets = diseaseQuestionSets(questions, { from: null, to: null }, statuses);
  assert.deepEqual(ids(sets.all), ["a", "b", "c", "d"]);
  assert.deepEqual(ids(sets.new), ["c"]);
  assert.deepEqual(ids(sets.wrong), ["a", "d"]);
});

test("先限梯次再算各分段，補考可獨立篩選", () => {
  const sets = diseaseQuestionSets(questions, { from: "106-2m", to: "106-2m" }, statuses);
  assert.deepEqual(ids(sets.all), ["c"]);
  assert.deepEqual(ids(sets.new), ["c"]);
  assert.deepEqual(sets.wrong, []);
});

test("只接受單一合法的 show 值", () => {
  for (const value of [undefined, "correct", ["new", "wrong"]]) assert.equal(diseaseShow(value), "all");
  for (const value of ["new", "wrong"]) assert.equal(diseaseShow(value), value);
});

test("新到舊只反轉梯次，補考在正式考之後，同梯次按題號再按 id", () => {
  const input = [...questions, q("e", "106-2", 1)];
  assert.deepEqual(ids(sortDiseaseQuestions(input, true)), ["d", "c", "b", "e", "a"]);
  assert.deepEqual(ids(sortDiseaseQuestions(input, false)), ["b", "e", "a", "c", "d"]);
  assert.deepEqual(ids(input), ["a", "b", "c", "d", "e"]);
});
