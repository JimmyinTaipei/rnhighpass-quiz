// 批次 27 單元測試：長條圖數字放置規則（27c）、首頁「這週」對照（27b）
// 執行方式：node --experimental-strip-types scripts/test-bar-chart.ts

import assert from "node:assert/strict";
import fs from "node:fs";
import * as nodeModule from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as BarMod from "../src/lib/bar-chart";
import type * as DashMod from "../src/lib/dashboard";
import type { UserActivity } from "../src/lib/answer-state";

const SRC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");

type RegisterHooksFn = (hooks: {
  resolve: (
    specifier: string,
    context: { parentURL?: string },
    nextResolve: (specifier: string, context: { parentURL?: string }) => unknown,
  ) => unknown;
  load: (
    url: string,
    context: Record<string, unknown>,
    nextLoad: (url: string, context: Record<string, unknown>) => unknown,
  ) => unknown;
}) => void;

const registerHooks = (nodeModule as unknown as { registerHooks: RegisterHooksFn }).registerHooks;

registerHooks({
  resolve(specifier, context, nextResolve) {
    const tryResolve = (base: string) => {
      for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return { url: pathToFileURL(candidate).href, shortCircuit: true };
        }
      }
      return null;
    };
    if (specifier.startsWith("@/")) {
      const hit = tryResolve(path.join(SRC_DIR, specifier.slice(2)));
      if (hit) return hit;
    }
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !path.extname(specifier) &&
      context.parentURL?.startsWith("file://")
    ) {
      const hit = tryResolve(path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier));
      if (hit) return hit;
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith("file://") && url.endsWith(".json")) {
      return {
        format: "module",
        source: `export default ${fs.readFileSync(fileURLToPath(url), "utf8")};`,
        shortCircuit: true,
      };
    }
    return nextLoad(url, context);
  },
});

const {
  BAR_LABEL_MIN_PX,
  BAR_MIN_PX,
  BAR_ZERO_PX,
  BAR_PLOT_MIN_PX,
  barHeightPx,
  barLabelPlacement,
} = (await import("../src/lib/bar-chart")) as typeof BarMod;
const { computeWeekCompare } = (await import("../src/lib/dashboard")) as typeof DashMod;

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  ok  ${name}`);
}

// ===== 27c：數字放哪 =====
test("門檻＝數字 13px ＋上下各 2px = 17px", () => assert.equal(BAR_LABEL_MIN_PX, 17));
test("恰好 17px 放裡面，16px 放上方", () => {
  assert.equal(barLabelPlacement(17), "inside");
  assert.equal(barLabelPlacement(16), "above");
});
test("使用者例：最高 6 題、繪圖區 64px——2、1 放進長條，0 放上方", () => {
  const h = (v: number) => barHeightPx(v, 6, 64);
  assert.equal(h(6), 64);
  assert.equal(barLabelPlacement(h(6)), "inside");
  assert.equal(h(2), 21);
  assert.equal(barLabelPlacement(h(2)), "inside");
  assert.equal(h(1), 11);
  assert.equal(barLabelPlacement(h(1)), "above");
  assert.equal(h(0), BAR_ZERO_PX);
  assert.equal(barLabelPlacement(h(0)), "above");
});
test("判斷靠實際高度：同樣是 1，max 小時放裡面、max 大時放上方", () => {
  assert.equal(barLabelPlacement(barHeightPx(1, 2, 64)), "inside");
  assert.equal(barLabelPlacement(barHeightPx(1, 40, 64)), "above");
});
test("有值的長條不低於 BAR_MIN_PX，不超過繪圖區", () => {
  assert.equal(barHeightPx(1, 1000, 64), BAR_MIN_PX);
  assert.equal(barHeightPx(5, 3, 64), 64);
});
test("數字放上方也塞得進繪圖區", () => {
  // 放不下的長條最高 16px，上方再加 2px＋13px 數字
  assert.ok(16 + 2 + 13 <= BAR_PLOT_MIN_PX + 1);
});

// ===== 27b：這週對照 =====
const NOW = new Date("2026-12-09T12:00:00+08:00");
const TODAY = Math.floor((NOW.getTime() + 8 * 3_600_000) / 86_400_000);
const activity = (days: Record<number, [number, number]>): UserActivity => ({
  firstDay: TODAY - 30,
  lastDay: TODAY,
  activeDays: Object.keys(days).length,
  totalCorrect: 0,
  totalWrong: 0,
  days: new Map(Object.entries(days).map(([d, [c, w]]) => [Number(d), { correct: c, wrong: w }])),
});

test("這週與上週分開算，上週取再前 7 天", () => {
  const w = computeWeekCompare(
    activity({
      [TODAY]: [10, 5],
      [TODAY - 6]: [5, 5],
      [TODAY - 7]: [3, 7], // 上週最後一天
      [TODAY - 13]: [10, 0], // 上週第一天
      [TODAY - 14]: [99, 99], // 不算
    }),
    NOW,
  );
  assert.equal(w.answered, 25);
  assert.equal(w.accuracy, 60);
  assert.deepEqual(w.prev, { answered: 20, accuracy: 65 });
  assert.equal(w.daily.length, 7);
  assert.equal(w.daily[6].total, 15);
  assert.equal(w.daily[6].label, "12/9");
  assert.equal(w.daily[0].total, 10);
  assert.equal(w.daily[0].label, "12/3");
});
test("沒有上週資料時 prev 是 null（卡片只顯示這週）", () => {
  const w = computeWeekCompare(activity({ [TODAY]: [1, 1] }), NOW);
  assert.equal(w.prev, null);
  assert.equal(w.answered, 2);
});
test("這週沒作答：正確率 null，仍有上週", () => {
  const w = computeWeekCompare(activity({ [TODAY - 8]: [4, 0] }), NOW);
  assert.equal(w.answered, 0);
  assert.equal(w.accuracy, null);
  assert.deepEqual(w.prev, { answered: 4, accuracy: 100 });
});
test("沒有 activity：全 0、沒有上週", () => {
  const w = computeWeekCompare(null, NOW);
  assert.equal(w.answered, 0);
  assert.equal(w.prev, null);
  assert.equal(w.daily.every((d) => d.total === 0), true);
});

console.log(`\n${passed} tests passed`);
