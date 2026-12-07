// 整體作答進度顯示偏好與預設規則測試
// 執行：node --test scripts/lib/overall-progress.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import ts from "typescript";

function load(file) {
  const exports = {};
  runInNewContext(
    ts.transpileModule(readFileSync(new URL(`../../${file}`, import.meta.url), "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText,
    { exports },
  );
  return exports;
}

const p = load("src/lib/overall-progress.ts");

test("預設值為 auto", () => {
  assert.equal(p.DEFAULT_OVERALL_PROGRESS, "auto");
});

test("normalizeOverallProgress 接受有效值，無效值退回 auto", () => {
  assert.equal(p.normalizeOverallProgress("auto"), "auto");
  assert.equal(p.normalizeOverallProgress("show"), "show");
  assert.equal(p.normalizeOverallProgress("hide"), "hide");
  assert.equal(p.normalizeOverallProgress(undefined), "auto");
  assert.equal(p.normalizeOverallProgress(null), "auto");
  assert.equal(p.normalizeOverallProgress("always"), "auto");
  assert.equal(p.normalizeOverallProgress(123), "auto");
});

test("auto：從未建立過國考或期中期末目標時不顯示", () => {
  assert.equal(p.resolveShowOverallProgress("auto", false), false);
});

test("auto：已有任何目標（含進行中或已結束／已封存）時維持顯示", () => {
  assert.equal(p.resolveShowOverallProgress("auto", true), true);
});

test("show：不論是否建立過目標皆永遠顯示", () => {
  assert.equal(p.resolveShowOverallProgress("show", false), true);
  assert.equal(p.resolveShowOverallProgress("show", true), true);
});

test("hide：不論是否建立過目標皆永遠隱藏", () => {
  assert.equal(p.resolveShowOverallProgress("hide", false), false);
  assert.equal(p.resolveShowOverallProgress("hide", true), false);
});
