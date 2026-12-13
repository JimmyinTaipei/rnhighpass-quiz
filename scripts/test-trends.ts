// 國考趨勢分析頁（/exams/trends）驗證測試：
// 1. public/content-data/trends.json 與 meta.json chapter_trends 162 章 × 近 10 年完全一致
// 2. 各科近 10 年逐年加總、全庫總題數、5 年增減與比例 0 誤差
// 3. src/lib/trends.ts 排序、熱度分級、升溫／降溫排行、新出現章節與梯次註記純函式
// 執行方式：node --experimental-strip-types scripts/test-trends.ts

import assert from "node:assert/strict";
import fs from "node:fs";
import * as nodeModule from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as TrendsMod from "../src/lib/trends";
import type { StaticMetaFile } from "../src/lib/content/types";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC_DIR = path.join(ROOT, "src");
const CONTENT_DIR = path.join(ROOT, "public", "content-data");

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
  formatDeltaDiff,
  formatDeltaPct,
  formatYearSpans,
  getEmergingChapters,
  heatLevel,
  loadExamTrends,
  rankTrendChapters,
  sortHeatmapChapters,
  summarizeYearSittings,
} = (await import("../src/lib/trends")) as typeof TrendsMod;

const fsReader = async <T,>(base: string, rel: string): Promise<T | null> => {
  const full = path.join(ROOT, "public", base.replace(/^\/+/, ""), rel);
  if (!fs.existsSync(full)) return null;
  return JSON.parse(fs.readFileSync(full, "utf8")) as T;
};

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed++;
  console.log(`✓ ${name}`);
}

const meta = JSON.parse(
  fs.readFileSync(path.join(CONTENT_DIR, "meta.json"), "utf8"),
) as StaticMetaFile;
const loadedTrends = await loadExamTrends(fsReader);
assert.ok(loadedTrends, "讀不到 trends.json");
const trends = loadedTrends;

await test("trends.json 存在且包含 11 科與 162 章近 10 年完整結構", () => {
  assert.ok(trends, "讀不到 trends.json");
  assert.equal(trends.subjects.length, meta.subjects.length);
  assert.equal(trends.chapters.length, meta.chapters.length);
  assert.equal(trends.tenYears.length, 10);
  assert.deepEqual(trends.recentYears, meta.chapter_trends!.recent_years);
  assert.deepEqual(trends.prevYears, meta.chapter_trends!.prev_years);
  assert.equal(trends.yearDetails.length, 10);
});

await test("全部 162 章逐年數字與 meta.json chapter_trends（考點地圖頁首資料源）0 誤差", () => {
  assert.ok(trends);
  const ct = meta.chapter_trends!;
  const tenIdx = ct.years
    .map((y, i) => ({ y, i }))
    .filter(({ y }) => y >= ct.prev_years[0] && y <= ct.recent_years[1]);

  const byId = new Map(trends.chapters.map((c) => [c.id, c]));
  for (const ch of meta.chapters) {
    const entry = ct.chapters[String(ch.id)];
    const row = byId.get(ch.id);
    assert.ok(entry && row, `缺少章節 ${ch.id}`);
    assert.equal(row.total, entry.total, `章節 ${ch.id} total 不符`);
    assert.equal(row.recent5, entry.recent5, `章節 ${ch.id} recent5 不符`);
    assert.equal(row.prev5, entry.prev5, `章節 ${ch.id} prev5 不符`);
    assert.equal(row.diff, entry.recent5 - entry.prev5, `章節 ${ch.id} diff 不符`);
    const expectedTen = tenIdx.map(({ i }) => entry.by_year[i]);
    assert.deepEqual(row.byYear, expectedTen, `章節 ${ch.id} byYear 不符`);
    assert.equal(
      row.tenYearTotal,
      expectedTen.reduce((a, b) => a + b, 0),
      `章節 ${ch.id} tenYearTotal 不符`,
    );
    assert.equal(row.tenYearTotal, row.prev5 + row.recent5, `章節 ${ch.id} prev5+recent5 不等於 tenYearTotal`);
  }
});

await test("各科彙總等於該科各章主章題相加，且全站合計等於全題庫", () => {
  assert.ok(trends);
  let sumAll = 0;
  let sumPrev5 = 0;
  let sumRecent5 = 0;
  for (const s of trends.subjects) {
    const chs = trends.chapters.filter((c) => c.subjectId === s.id);
    assert.equal(s.chapterCount, chs.length);
    assert.equal(s.total, chs.reduce((a, c) => a + c.total, 0));
    assert.equal(s.prev5, chs.reduce((a, c) => a + c.prev5, 0));
    assert.equal(s.recent5, chs.reduce((a, c) => a + c.recent5, 0));
    assert.equal(s.diff, s.recent5 - s.prev5);
    for (let i = 0; i < trends.tenYears.length; i++) {
      assert.equal(
        s.byYear[i],
        chs.reduce((a, c) => a + c.byYear[i], 0),
        `${s.id} 第 ${i} 年加總不符`,
      );
    }
    sumAll += s.total;
    sumPrev5 += s.prev5;
    sumRecent5 += s.recent5;
  }
  assert.equal(sumAll, trends.totalQuestions);
  assert.equal(sumPrev5, trends.prev5Total);
  assert.equal(sumRecent5, trends.recent5Total);
  assert.equal(
    sumAll,
    meta.chapter_question_counts.reduce((a, [, cnt]) => a + cnt, 0),
  );
});

await test("heatLevel 五階色階與格式化函式正確", () => {
  assert.equal(heatLevel(0, 20), 0);
  assert.equal(heatLevel(1, 20), 1);
  assert.equal(heatLevel(5, 20), 1);
  assert.equal(heatLevel(6, 20), 2);
  assert.equal(heatLevel(10, 20), 2);
  assert.equal(heatLevel(11, 20), 3);
  assert.equal(heatLevel(15, 20), 3);
  assert.equal(heatLevel(16, 20), 4);
  assert.equal(heatLevel(20, 20), 4);
  assert.equal(heatLevel(0, 0), 0);

  assert.equal(formatDeltaDiff(19), "+19 題");
  assert.equal(formatDeltaDiff(-27), "−27 題");
  assert.equal(formatDeltaDiff(0), "0 題");
  assert.equal(formatDeltaPct(0.5938), "+59%");
  assert.equal(formatDeltaPct(-0.3857), "−39%");
  assert.equal(formatDeltaPct(null), "新增");
  assert.equal(formatYearSpans([107, 108, 109, 110, 111]), "107–111");
  assert.equal(formatYearSpans([106, 108, 109]), "106、108–109");
});

await test("排序、升溫／降溫排行與新出現章節邏輯正確", () => {
  assert.ok(trends);
  const risingDiff = rankTrendChapters(trends.chapters, "rising", "diff", 10);
  const fallingDiff = rankTrendChapters(trends.chapters, "falling", "diff", 10);
  assert.equal(risingDiff.length, 10);
  assert.equal(fallingDiff.length, 10);
  assert.deepEqual(risingDiff.map((c) => c.id), trends.risingTopIds);
  assert.deepEqual(fallingDiff.map((c) => c.id), trends.fallingTopIds);
  for (let i = 1; i < risingDiff.length; i++) {
    assert.ok(risingDiff[i - 1].diff >= risingDiff[i].diff);
  }
  for (let i = 1; i < fallingDiff.length; i++) {
    assert.ok(fallingDiff[i - 1].diff <= fallingDiff[i].diff);
  }

  // 合成邊界測試：新出現章節（前 5 年 0 題、近 5 年 ≥ 2 題）
  const mockEmerging = getEmergingChapters([
    { ...trends.chapters[0], id: 9001, prev5: 0, recent5: 1, diff: 1, pct: null },
    { ...trends.chapters[0], id: 9002, prev5: 0, recent5: 2, diff: 2, pct: null },
    { ...trends.chapters[0], id: 9003, prev5: 0, recent5: 5, diff: 5, pct: null },
    { ...trends.chapters[0], id: 9004, prev5: 1, recent5: 4, diff: 3, pct: 3 },
  ]);
  assert.deepEqual(mockEmerging.map((c) => c.id), [9003, 9002]);

  // 熱度圖排序
  const msChs = trends.chapters.filter((c) => c.subjectId === "07_內外");
  const byTotal = sortHeatmapChapters(msChs, "total");
  assert.ok(byTotal[0].tenYearTotal >= byTotal[byTotal.length - 1].tenYearTotal);
  const byOrder = sortHeatmapChapters(msChs, "order");
  assert.ok(byOrder[0].orderIndex <= byOrder[byOrder.length - 1].orderIndex);
});

await test("各年梯次摘要正確抓出 106 補考與 112 起一年 3 梯次", () => {
  assert.ok(trends);
  const summary = summarizeYearSittings(trends.yearDetails);
  assert.equal(summary.makeupNotes.length, 1);
  assert.ok(summary.makeupNotes[0].includes("106-2 補"));
  assert.equal(summary.hasVariablePerYearTotals, true);
});

console.log(`\n全部通過（${passed}/${passed}）`);
