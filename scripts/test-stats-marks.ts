/**
 * 批次 28 單元測試：做題統計「錯在哪」與「作答秒數」（stats-marks.ts）、錯題本 reason 網址參數（answer-marks.ts）
 *   1. 錯因計數：可複選、排除手滑、未標記、手滑題數
 *   2. 平均秒數：timedCount 為 0、跨期間、「全部」
 *   3. 答對／答錯分組平均（最後一次、期間內、秒數 > 0）
 *   4. 秒數格式
 *   5. reason 參數解析與還原
 *
 * 執行：node --experimental-strip-types scripts/test-stats-marks.ts
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as MarksMod from "../src/lib/answer-marks";
import type * as StatsMod from "../src/lib/stats-marks";
import type { QuestionState, UserActivity } from "../src/lib/answer-state";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function tryResolveTs(basePath: string): string | null {
  for (const candidate of [basePath, `${basePath}.ts`, `${basePath}.tsx`, path.join(basePath, "index.ts")]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

interface ResolveHookContext {
  parentURL?: string;
}
type NextResolve = (specifier: string, context: ResolveHookContext) => unknown;
interface ModuleWithRegisterHooks {
  registerHooks?: (hooks: { resolve: (s: string, c: ResolveHookContext, n: NextResolve) => unknown }) => void;
}
(module as unknown as ModuleWithRegisterHooks).registerHooks?.({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const hit = tryResolveTs(path.join(ROOT, "src", specifier.slice(2)));
      if (hit) return { url: pathToFileURL(hit).href, shortCircuit: true };
    }
    if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file://")) {
      const hit = tryResolveTs(path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier));
      if (hit) return { url: pathToFileURL(hit).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const load = <T,>(rel: string) => import(new URL(rel, import.meta.url).href) as Promise<T>;
const marks = await load<typeof MarksMod>("../src/lib/answer-marks.ts");
const stats = await load<typeof StatsMod>("../src/lib/stats-marks.ts");

const { MARK_CONCEPT, MARK_FORGOT, MARK_MISREAD, MARK_UNREAD, MARK_UNSURE, MARK_SLIP } = marks;

let n = 0;
let passed = 0;
function mk(over: Partial<QuestionState>): QuestionState {
  n += 1;
  return {
    questionId: `q${n}`,
    lastCorrect: false,
    streak: 0,
    wrongCount: 1,
    lastDay: 100,
    lastOption: "A",
    lastSeconds: 0,
    marks: 0,
    ...over,
  };
}
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}
const period = (from: number | null, to: number) => ({ range: "custom" as const, from, to });
const activity = (days: [number, number, number, number, number][]): UserActivity => ({
  firstDay: 1,
  lastDay: 100,
  activeDays: days.length,
  totalCorrect: 0,
  totalWrong: 0,
  days: new Map(days.map(([d, c, w, sec, t]) => [d, { correct: c, wrong: w, seconds: sec, timedCount: t }])),
});

console.log("批次 28 統計單元測試");

test("1. 錯因計數：複選、排除手滑、未標記", () => {
  const states = [
    mk({ marks: MARK_CONCEPT }),
    mk({ marks: MARK_CONCEPT | MARK_FORGOT }), // 複選：兩個原因都計
    mk({ marks: MARK_MISREAD | MARK_UNSURE }), // 不確定位元不算錯因
    mk({ marks: MARK_UNSURE }), // 只有不確定 → 未標記
    mk({ marks: 0 }),
    mk({ marks: MARK_SLIP }), // 手滑：不在錯題本
    mk({ marks: MARK_SLIP }),
    mk({ lastCorrect: true, marks: MARK_UNSURE }), // 答對：不在錯題本
    mk({ lastCorrect: true, marks: 0 }),
  ];
  const r = stats.computeMistakeReasons(states);
  assert.equal(r.total, 5);
  assert.equal(r.unmarked, 2);
  assert.equal(r.slip, 2);
  const by = Object.fromEntries(r.rows.map((x) => [x.bit, x.count]));
  assert.equal(by[MARK_CONCEPT], 2);
  assert.equal(by[MARK_FORGOT], 1);
  assert.equal(by[MARK_MISREAD], 1);
  assert.equal(by[MARK_UNREAD], 0);
  // 各列加總可大於錯題數
  assert.ok(r.rows.reduce((a, x) => a + x.count, 0) > r.total - r.unmarked);
  // 順序同 ERROR_REASON_OPTIONS
  assert.deepEqual(r.rows.map((x) => x.bit), marks.ERROR_REASON_OPTIONS.map((o) => o.bit));
});

test("1b. 沒有錯題／舊資料沒有 marks", () => {
  const empty = stats.computeMistakeReasons([]);
  assert.equal(empty.total, 0);
  assert.equal(empty.slip, 0);
  const old = stats.computeMistakeReasons([{ ...mk({}), marks: undefined }, mk({ lastCorrect: true })]);
  assert.equal(old.total, 1);
  assert.equal(old.unmarked, 1);
});

test("1c. 每個原因題數最多的科目（連結帶 subject）", () => {
  const a1 = mk({ marks: MARK_CONCEPT });
  const a2 = mk({ marks: MARK_CONCEPT });
  const b1 = mk({ marks: MARK_CONCEPT | MARK_FORGOT });
  const b2 = mk({ marks: 0 });
  const slipB = mk({ marks: MARK_SLIP });
  const subj = new Map([[a1.questionId, "S1"], [a2.questionId, "S1"], [b1.questionId, "S2"], [b2.questionId, "S2"], [slipB.questionId, "S2"]]);
  const r = stats.computeMistakeReasons([a1, a2, b1, b2, slipB], (id) => subj.get(id) ?? null, ["S1", "S2"]);
  const top = Object.fromEntries(r.rows.map((x) => [x.bit, x.top]));
  assert.deepEqual(top[MARK_CONCEPT], { subjectId: "S1", count: 2 });
  assert.deepEqual(top[MARK_FORGOT], { subjectId: "S2", count: 1 });
  assert.equal(top[MARK_UNREAD], null);
  assert.deepEqual(r.unmarkedTop, { subjectId: "S2", count: 1 }); // 手滑不算
  // 同數時取科目順序前面的
  const t = stats.computeMistakeReasons([a1, b1], (id) => subj.get(id) ?? null, ["S2", "S1"]);
  assert.deepEqual(t.rows.find((x) => x.bit === MARK_CONCEPT)?.top, { subjectId: "S2", count: 1 });
  // 沒給 subjectOf：top 都是 null
  assert.equal(stats.computeMistakeReasons([a1]).rows[0].top, null);
});

test("2. 平均秒數：timedCount 為 0 不顯示 0 秒", () => {
  const a = activity([[98, 10, 2, 0, 0], [99, 8, 1, 0, 0]]);
  const r = stats.computeAnswerSeconds([], a, period(90, 100));
  assert.equal(r.timedCount, 0);
  assert.equal(r.avgSeconds, null);
  assert.equal(stats.computeAnswerSeconds([], null, period(90, 100)).avgSeconds, null);
});

test("2b. 平均秒數：各日 seconds 總和 ÷ timedCount 總和，只算期間內", () => {
  const a = activity([
    [80, 5, 5, 1000, 10], // 期間外
    [95, 5, 5, 300, 10], // 30 秒／題
    [96, 5, 5, 0, 0], // 沒計時的日子不進分母
    [97, 5, 5, 900, 10], // 90 秒／題
  ]);
  const r = stats.computeAnswerSeconds([], a, period(90, 100));
  assert.equal(r.timedCount, 20);
  assert.equal(r.avgSeconds, 60);
  // 跨期間：包含 80 日 → (1000+300+900)/30
  const wide = stats.computeAnswerSeconds([], a, period(70, 100));
  assert.ok(Math.abs((wide.avgSeconds ?? 0) - 2200 / 30) < 1e-9);
  // 全部（from=null）
  assert.equal(stats.computeAnswerSeconds([], a, period(null, 100)).timedCount, 30);
  // 結束日之後的日子不算
  assert.equal(stats.computeAnswerSeconds([], a, period(70, 90)).timedCount, 10);
});

test("3. 答對／答錯分組平均：最後一次、期間內、秒數 > 0", () => {
  const states = [
    mk({ lastCorrect: true, lastSeconds: 20, lastDay: 95 }),
    mk({ lastCorrect: true, lastSeconds: 40, lastDay: 96 }),
    mk({ lastCorrect: true, lastSeconds: 0, lastDay: 96 }), // 沒計時
    mk({ lastCorrect: true, lastSeconds: 300, lastDay: 50 }), // 期間外
    mk({ lastCorrect: false, lastSeconds: 90, lastDay: 99 }),
    mk({ lastCorrect: false, lastSeconds: 0, lastDay: 99 }),
  ];
  const r = stats.computeAnswerSeconds(states, activity([]), period(90, 100));
  assert.deepEqual(r.correct, { avg: 30, count: 2 });
  assert.deepEqual(r.wrong, { avg: 90, count: 1 });
  // 沒有答錯資料時 avg 為 null
  const only = stats.computeAnswerSeconds([states[0]], activity([]), period(90, 100));
  assert.equal(only.wrong.avg, null);
  assert.equal(only.wrong.count, 0);
  // 全部：期間外的也算
  const all = stats.computeAnswerSeconds(states, activity([]), period(null, 100));
  assert.equal(all.correct.count, 3);
});

test("4. 秒數格式", () => {
  assert.equal(stats.formatSeconds(42), "42 秒");
  assert.equal(stats.formatSeconds(41.6), "42 秒");
  assert.equal(stats.formatSeconds(60), "60 秒");
  assert.equal(stats.formatSeconds(72), "1 分 12 秒");
  assert.equal(stats.formatSeconds(120), "2 分 0 秒");
  assert.equal(stats.formatSeconds(300), "5 分 0 秒");
});

test("5. reason 網址參數解析與還原", () => {
  const p = marks.parseMistakeReasonFilter;
  assert.equal(p("8"), MARK_CONCEPT);
  assert.equal(p("2"), MARK_UNREAD);
  assert.equal(p("4"), MARK_FORGOT);
  assert.equal(p("16"), MARK_MISREAD);
  assert.equal(p("unmarked"), "unmarked");
  // 不合法 → 全部（含 1、128、組合值、空字串、亂字、null）
  for (const bad of ["1", "128", "10", "0", "", "abc", "all", "8abc", null, undefined]) {
    assert.equal(p(bad as string | null | undefined), "all", String(bad));
  }
  assert.equal(marks.mistakeReasonParam("all"), null);
  assert.equal(marks.mistakeReasonParam("unmarked"), "unmarked");
  assert.equal(marks.mistakeReasonParam(MARK_CONCEPT), "8");
});

console.log(`\nALL ${passed} STATS TESTS PASSED`);
