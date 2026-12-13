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
  calcSharePct,
  computeChapterRangeMetrics,
  computeSubjectRangeMetrics,
  formatDeltaDiff,
  formatDeltaPct,
  formatShareDeltaPp,
  formatSharePct,
  formatYearSpans,
  getEmergingChapters,
  heatLevel,
  loadExamTrends,
  rankRangeTrendChapters,
  rankTrendChapters,
  resolveTrendsRange,
  sortHeatmapChapters,
  sortRangeHeatmapChapters,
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

await test("佔比加總：同年度各科佔比合計 ≈ 100%、同科目各章佔比合計 ≈ 100%", () => {
  assert.ok(trends);
  const sub10 = computeSubjectRangeMetrics(trends, "10y");
  const ch10 = computeChapterRangeMetrics(trends, "10y");

  // 逐年 10 年：11 科佔當年全考卷合計 ≈ 100%
  for (let yIdx = 0; yIdx < trends.tenYears.length; yIdx++) {
    const yearSum = sub10.reduce((acc, m) => acc + m.rangeShares[yIdx], 0);
    assert.ok(
      Math.abs(yearSum - 100) < 0.01,
      `${trends.tenYears[yIdx]} 年各科佔比合計應 ≈ 100%，實得 ${yearSum}`,
    );
  }

  // 三種區間：各科區間佔比合計 ≈ 100%
  for (const range of ["5y", "3y", "10y"] as const) {
    const subMetrics = computeSubjectRangeMetrics(trends, range);
    const totalShare = subMetrics.reduce((acc, m) => acc + m.rangeShare, 0);
    assert.ok(
      Math.abs(totalShare - 100) < 0.01,
      `區間 ${range} 各科佔比合計應 ≈ 100%，實得 ${totalShare}`,
    );
  }

  // 11 科 × 逐年 10 年 & 區間合計：同科目各章佔比合計 ≈ 100%
  for (const s of trends.subjects) {
    const chs = ch10.filter((m) => m.chapter.subjectId === s.id);
    const rangeSum = chs.reduce((acc, m) => acc + m.rangeShare, 0);
    assert.ok(
      Math.abs(rangeSum - 100) < 0.01,
      `${s.id} 近 10 年各章佔比合計應 ≈ 100%，實得 ${rangeSum}`,
    );
    for (let yIdx = 0; yIdx < trends.tenYears.length; yIdx++) {
      if (s.byYear[yIdx] <= 0) continue;
      const yearSum = chs.reduce((acc, m) => acc + m.rangeShares[yIdx], 0);
      assert.ok(
        Math.abs(yearSum - 100) < 0.01,
        `${s.id} ${trends.tenYears[yIdx]} 年各章佔比合計應 ≈ 100%，實得 ${yearSum}`,
      );
    }
  }
});

await test("80→50 題改制下佔比穩定性：消除絕對題數全科負數的誤判", () => {
  assert.ok(trends);
  const sub5 = computeSubjectRangeMetrics(trends, "5y");
  // 驗證題數模式下 11 科全為負數（背景問題）
  assert.ok(sub5.every((m) => m.diffCount < 0), "題數模式下近 5 年 11 科預期皆為負數");
  // 佔比模式下有升有降、總百分點變化 ≈ 0，且各科幅度遠比題數穩定
  const hasPositive = sub5.some((m) => m.deltaPp > 0);
  const hasNegative = sub5.some((m) => m.deltaPp < 0);
  assert.ok(hasPositive && hasNegative, "佔比模式下各科變化應有正有負");
  const sumDeltaPp = sub5.reduce((acc, m) => acc + m.deltaPp, 0);
  assert.ok(Math.abs(sumDeltaPp) < 0.01, `各科百分點變化加總應 ≈ 0，實得 ${sumDeltaPp}`);
  for (const m of sub5) {
    assert.ok(Math.abs(m.deltaPp) < 2.0, `${m.subject.id} 佔比變化不應過大：${m.deltaPp}`);
  }
  // 內外在 106–110（80 題制）與 113–115（50 題制）每年皆為 20.0%
  const sub10 = computeSubjectRangeMetrics(trends, "10y");
  const ms = sub10.find((m) => m.subject.id === "07_內外");
  assert.ok(ms);
  assert.ok(Math.abs(ms.rangeShares[0] - 20) < 0.01, "106 年內外佔比應為 20%");
  assert.ok(Math.abs(ms.rangeShares[7] - 20) < 0.01, "113 年內外佔比應為 20%");
  assert.ok(Math.abs(ms.rangeShares[9] - 20) < 0.01, "115 年內外佔比應為 20%");
});

await test("三種年份區間切片與比較基準（5y / 3y / 10y）與排行排序正確", () => {
  assert.ok(trends);
  const r5 = resolveTrendsRange(trends.tenYears, "5y");
  assert.deepEqual(r5.years, [111, 112, 113, 114, 115]);
  assert.equal(r5.compareSpan, 5);
  assert.deepEqual(r5.recentYears, [111, 115]);
  assert.deepEqual(r5.prevYears, [106, 110]);

  const r3 = resolveTrendsRange(trends.tenYears, "3y");
  assert.deepEqual(r3.years, [113, 114, 115]);
  assert.equal(r3.compareSpan, 3);
  assert.deepEqual(r3.recentYears, [113, 115]);
  assert.deepEqual(r3.prevYears, [110, 112]);

  const r10 = resolveTrendsRange(trends.tenYears, "10y");
  assert.deepEqual(r10.years, [106, 107, 108, 109, 110, 111, 112, 113, 114, 115]);
  assert.equal(r10.compareSpan, 5);
  assert.deepEqual(r10.recentYears, [111, 115]);
  assert.deepEqual(r10.prevYears, [106, 110]);

  // 佔比與題數格式化（不把 10%→12.4% 誤寫成 +24%，且不出現 −0.0）
  assert.equal(formatSharePct(14.24), "14.2%");
  assert.equal(formatSharePct(0), "0.0%");
  assert.equal(formatSharePct(0, true), "0%");
  assert.equal(formatShareDeltaPp(2.4), "+2.4 個百分點");
  assert.equal(formatShareDeltaPp(-1.8), "−1.8 個百分點");
  assert.equal(formatShareDeltaPp(-0.01), "0.0 個百分點");

  // 區間熱度排序與升溫／降溫排行單調性
  const ch3 = computeChapterRangeMetrics(trends, "3y");
  assert.equal(ch3[0].rangeCounts.length, 3);
  assert.equal(ch3[0].rangeShares.length, 3);

  const msCh3 = ch3.filter((m) => m.chapter.subjectId === "07_內外");
  const sortedFreq = sortRangeHeatmapChapters(msCh3, "freq", "share");
  const sortedTrend = sortRangeHeatmapChapters(msCh3, "trend", "share");
  const sortedOrder = sortRangeHeatmapChapters(msCh3, "order", "share");
  for (let i = 1; i < sortedFreq.length; i++) {
    assert.ok(sortedFreq[i - 1].rangeShare >= sortedFreq[i].rangeShare);
  }
  for (let i = 1; i < sortedTrend.length; i++) {
    assert.ok(sortedTrend[i - 1].deltaPp >= sortedTrend[i].deltaPp);
  }
  for (let i = 1; i < sortedOrder.length; i++) {
    assert.ok(sortedOrder[i - 1].chapter.orderIndex <= sortedOrder[i].chapter.orderIndex);
  }

  const risingPp = rankRangeTrendChapters(ch3, "rising", "share", 10);
  const fallingPp = rankRangeTrendChapters(ch3, "falling", "share", 10);
  assert.equal(risingPp.length, 10);
  assert.equal(fallingPp.length, 10);
  for (let i = 1; i < risingPp.length; i++) {
    assert.ok(risingPp[i - 1].deltaPp >= risingPp[i].deltaPp && risingPp[i].deltaPp > 0);
  }
  for (let i = 1; i < fallingPp.length; i++) {
    assert.ok(fallingPp[i - 1].deltaPp <= fallingPp[i].deltaPp && fallingPp[i].deltaPp < 0);
  }
});

await test("分母為 0 不產生 NaN 或 Infinity", () => {
  assert.equal(calcSharePct(0, 0), 0);
  assert.equal(calcSharePct(5, 0), 0);
  assert.equal(calcSharePct(5, -10), 0);
  assert.equal(calcSharePct(Number.NaN, 10), 0);
  assert.equal(heatLevel(Number.NaN, 10), 0);
  assert.equal(formatSharePct(Number.NaN), "0.0%");
  assert.equal(formatShareDeltaPp(Number.NaN), "0.0 個百分點");

  const zeroData: TrendsMod.ExamTrendsData = {
    ...trends,
    yearDetails: trends.yearDetails.map((d) => ({ ...d, totalQuestions: 0 })),
    subjects: [
      {
        ...trends.subjects[0],
        byYear: trends.tenYears.map(() => 0),
        prev5: 0,
        recent5: 0,
        tenYearTotal: 0,
        diff: 0,
        pct: null,
      },
    ],
    chapters: [
      {
        ...trends.chapters[0],
        byYear: trends.tenYears.map(() => 0),
        prev5: 0,
        recent5: 0,
        tenYearTotal: 0,
        diff: 0,
        pct: null,
      },
    ],
  };

  for (const range of ["5y", "3y", "10y"] as const) {
    const subM = computeSubjectRangeMetrics(zeroData, range)[0];
    const chM = computeChapterRangeMetrics(zeroData, range)[0];
    assert.ok(Number.isFinite(subM.rangeShare) && subM.rangeShare === 0);
    assert.ok(Number.isFinite(subM.deltaPp) && subM.deltaPp === 0);
    assert.ok(subM.rangeShares.every((v) => Number.isFinite(v) && v === 0));
    assert.ok(Number.isFinite(chM.rangeShare) && chM.rangeShare === 0);
    assert.ok(Number.isFinite(chM.deltaPp) && chM.deltaPp === 0);
    assert.ok(chM.rangeShares.every((v) => Number.isFinite(v) && v === 0));
  }
});

console.log(`\n全部通過（${passed}/${passed}）`);
